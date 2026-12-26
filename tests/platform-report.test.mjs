import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { platformReportApi, readPlatformReport } from '../lib/platform-report.ts';
import { pick, rate, scale, signedRate, times } from '../app/admin/analytics/format.ts';
import { studioPath } from '../app/admin/studio-path.ts';

const keys = generateKeyPairSync('ed25519');
const publicKey = keys.publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
const NOW = 5_000_000_000;
const video = { platform: 'facebook', id: '12', url: 'https://www.facebook.com/reel/12/' };
const report = { kind: 'platform-report', at: NOW / 1000 - 600, from: 1, sent: NOW / 1000, platforms: [{ platform: 'facebook' }], videos: [video],
  reports: [], recommendations: [], daily: {}, totals: {}, weeks: {}, comparison: {}, analysis: null };

function setup() {
  const db = new DatabaseSync(':memory:');
  const statement = (sql, values = []) => ({ bind: (...next) => statement(sql, next), run: async () => db.prepare(sql).run(...values),
    all: async () => ({ results: db.prepare(sql).all(...values) }) });
  const fake = { prepare: sql => statement(sql) };
  return { db: fake, api: platformReportApi(() => fake, publicKey, () => NOW) };
}
function post(data, key = keys.privateKey) {
  const body = JSON.stringify(data);
  return new Request('https://x/api/platform-report', { method: 'POST', body, headers: { 'X-Signature': sign(null, Buffer.from(body), key).toString('base64') } });
}

test('a signed platform report is stored, and an older one does not replace it', async () => {
  const { db, api } = setup();
  assert.equal(await readPlatformReport(db), null);
  assert.equal((await api.POST(post({ ...report, videos: [{ ...video, cover: 'https://scontent-x.cdninstagram.com/a.jpg?b=1' }] }))).status, 204);
  await api.POST(post({ ...report, at: report.at - 60, videos: [] }));
  assert.equal((await readPlatformReport(db)).videos.length, 1);
  assert.deepEqual(Object.keys(api), ['POST'], 'it cannot be read through the public address');
});

test('unsigned, stale and unsafe platform reports are refused', async () => {
  const { db, api } = setup();
  assert.equal((await api.POST(post(report, generateKeyPairSync('ed25519').privateKey))).status, 403);
  assert.equal((await api.POST(post({ ...report, sent: report.sent - 301 }))).status, 403);
  for (const bad of [{ kind: 'youtube-report' }, { platforms: [{ platform: 'tiktok' }] }, { videos: [{ ...video, url: 'javascript:alert(1)' }] },
    { videos: [{ ...video, url: 'https://evil.com/' }] }, { videos: [{ ...video, id: '../x' }] }, { videos: [{ ...video, cover: 'https://evil.com/a.jpg' }] }, { weeks: null }]) {
    assert.equal((await api.POST(post({ ...report, ...bad }))).status, 400, JSON.stringify(bad));
  }
  assert.equal(await readPlatformReport(db), null);
});

test('rates read naturally and missing ones are not zero', () => {
  assert.deepEqual([rate(null), times(null), signedRate(undefined)], ['–', '–', '–']);
  assert.deepEqual([rate(0), rate(0.0245), rate(0.0004)], ['0.0%', '2.5%', '0.04%']);
  assert.deepEqual([times(30.89), times(0.5)], ['30.9×', '50.0%']);
  assert.deepEqual([signedRate(0.48), signedRate(-0.1)], ['+48.0%', '−10.0%']);
});

test('sorting puts missing figures last, and filters combine', () => {
  const rows = [{ id: 'a', platform: 'youtube', series: 'Ramayana', published: 3, gain24: null }, { id: 'b', platform: 'youtube', series: null, published: 2, gain24: 0 },
    { id: 'c', platform: 'facebook', series: 'Ramayana', published: 1, gain24: 9 }];
  assert.deepEqual(pick(rows, { sort: 'gain24' }).map(row => row.id), ['c', 'b', 'a']);
  assert.deepEqual(pick(rows, { sort: 'newest', platform: 'youtube', series: 'ramayana' }).map(row => row.id), ['a']);
  assert.deepEqual(pick(rows, { sort: 'newest', series: 'other' }).map(row => row.id), ['b']);
});

test('chart scales are round and always contain the highest value', () => {
  for (const top of [0, 1, 7, 99, 1929.5, 2821, 128243]) { const result = scale(top); assert.ok(result.top >= top && result.ticks.length <= 6, String(top)); }
  assert.deepEqual(scale(2821).ticks, [0, 1000, 2000, 3000]);
});

test('sign-in can return to the platform pages only', () => {
  for (const good of ['/admin/analytics', '/admin/analytics/facebook/1508446338136779']) assert.equal(studioPath(good), good);
  for (const bad of ['/admin/analytics/tiktok/1', '/admin/analytics/facebook/../x', '/admin/analytics//evil.com']) assert.equal(studioPath(bad), '/admin');
});
