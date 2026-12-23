import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readReport, youtubeReportApi } from '../lib/youtube-report.ts';
import { ageOf, change, evidenceOf, percent, seriesOf, shares } from '../app/admin/youtube/format.ts';
import { studioPath } from '../app/admin/studio-path.ts';

const keys = generateKeyPairSync('ed25519');
const publicKey = keys.publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
const NOW = 5_000_000_000;
const report = { kind: 'youtube-report', at: NOW / 1000, channel: { views: 1, subscribers: 2 }, days: [], findings: [], videos: [{ id: 'DDR5vdOFqyE' }] };

function fakeD1() {
  const db = new DatabaseSync(':memory:');
  const statement = (sql, values = []) => ({
    bind: (...next) => statement(sql, next),
    run: async () => db.prepare(sql).run(...values),
    all: async () => ({ results: db.prepare(sql).all(...values) }),
  });
  return { prepare: sql => statement(sql) };
}
function post(data, { key = keys.privateKey, change: extra = '' } = {}) {
  const body = typeof data === 'string' ? data : JSON.stringify(data);
  return new Request('https://x/api/youtube-report', { method: 'POST', body: body + extra,
    headers: { 'X-Signature': sign(null, Buffer.from(body), key).toString('base64') } });
}
const setup = () => { const db = fakeD1(); return { db, api: youtubeReportApi(() => db, publicKey, () => NOW) }; };

test('a signed report is stored, and only the newest is kept', async () => {
  const { db, api } = setup();
  assert.equal(await readReport(db), null, 'nothing has arrived yet');
  assert.equal((await api.POST(post(report))).status, 204);
  assert.equal((await readReport(db)).videos[0].id, 'DDR5vdOFqyE');
  await api.POST(post({ ...report, at: report.at - 60, videos: [] }));
  assert.equal((await readReport(db)).videos.length, 1, 'an older report does not replace a newer one');
});

test('unsigned, altered, old, foreign and broken reports are refused', async () => {
  const { db, api } = setup();
  const other = generateKeyPairSync('ed25519').privateKey;
  assert.equal((await api.POST(post(report, { key: other }))).status, 403);
  assert.equal((await api.POST(post(report, { change: ' ' }))).status, 403);
  assert.equal((await api.POST(post({ ...report, at: report.at - 301 }))).status, 403);
  assert.equal((await api.POST(post({ at: report.at, episode: null }))).status, 400, 'a public progress update is not a report');
  assert.equal((await api.POST(post({ ...report, videos: [{ id: '../x' }] }))).status, 400);
  assert.equal((await api.POST(post('null'))).status, 400);
  assert.equal((await api.POST(post('{'))).status, 400);
  assert.equal((await api.POST(post('x'.repeat(1_500_001)))).status, 413);
  assert.equal(await readReport(db), null, 'nothing was stored');
  assert.equal((await youtubeReportApi(() => undefined, publicKey, () => NOW).POST(post(report))).status, 503);
});

test('the report cannot be read through the public address', () => {
  assert.deepEqual(Object.keys(setup().api), ['POST']);
});

test('sign-in returns only to studio pages', () => {
  for (const good of ['/admin', '/admin/publishing', '/admin/youtube', '/admin/youtube/DDR5vdOFqyE']) assert.equal(studioPath(good), good);
  for (const bad of ['//evil.com', '/admin/youtube/../../x', '/admin/youtube//evil.com', 'https://evil.com', undefined, ['/admin/youtube']]) assert.equal(studioPath(bad), '/admin');
});

test('numbers read naturally, and missing ones are not shown as zero', () => {
  assert.equal(change(92), '+92');
  assert.equal(change(-3), '−3');
  assert.equal(change(0), '0');
  assert.equal(change(null), '–');
  assert.equal(percent(0.4711), '47%');
  assert.equal(percent(0.004), 'under 1%');
  assert.equal(percent(0), '0%');
  assert.equal(percent(null), '–');
  assert.equal(ageOf(NOW, NOW + 30 * 60_000), '30 min ago');
  assert.equal(ageOf(NOW, NOW + 5 * 3_600_000), '5 hr ago');
  assert.equal(ageOf(NOW, NOW + 50 * 3_600_000), '2 days ago');
});

test('YouTube names become plain words and tiny shares are dropped', () => {
  assert.deepEqual(shares([['SHORTS', 0.98], ['NEW_THING', 0.02], ['PLAYLIST', 0]], 'traffic'),
    [{ name: 'Shorts feed', share: 0.98 }, { name: 'New thing', share: 0.02 }]);
  assert.deepEqual(shares([['IN', 1]], 'countries'), [{ name: 'India', share: 1 }]);
  assert.deepEqual(shares([['age65-', 0.1]], 'ages'), [{ name: '65+', share: 0.1 }]);
  assert.deepEqual(shares([['Patna', 0.1]], 'cities'), [{ name: 'Patna', share: 0.1 }]);
});

test('videos can be filtered by series', () => {
  const list = [{ series: 'Ramayana' }, { series: 'Mahabharata' }, { series: null }];
  assert.equal(seriesOf(list, 'ramayana').length, 1);
  assert.equal(seriesOf(list, 'other').length, 1);
  assert.equal(seriesOf(list, undefined).length, 3);
});

test('a quote keeps its closing mark', () => {
  assert.equal(evidenceOf('The first line is “राम?”'), 'The first line is “राम?”');
  assert.equal(evidenceOf('17% are gone by 3s'), '17% are gone by 3s.');
});
