import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { liveViewsApi, readLiveViews } from '../lib/live-views.ts';
import { ago, busiest, clockTime, columnsOf, spacing, together } from '../app/admin/analytics/live/live.ts';
import { studioPath } from '../app/admin/studio-path.ts';

const keys = generateKeyPairSync('ed25519');
const publicKey = keys.publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
const NOW = 1_798_300_000;
const part = (platform, more) => ({ platform, ok: true, read_at: NOW, views: 100, videos: 2, five: 1, hour: 5, today: 9, since: NOW - 900, ...more });
const live = { kind: 'live-views', at: NOW, sent: NOW, platforms: [part('youtube'), part('instagram', { five: null }), part('facebook', { views: 50 })],
  buckets: [[NOW - 300, 1, null, 3]], rising: [{ platform: 'youtube', id: 'abc', title: 'A', series: null, episode: null, url: 'https://www.youtube.com/shorts/abc', views: 3, hour: 2 }] };

function setup() {
  const db = new DatabaseSync(':memory:');
  const statement = (sql, values = []) => ({ bind: (...next) => statement(sql, next), run: async () => db.prepare(sql).run(...values),
    all: async () => ({ results: db.prepare(sql).all(...values) }) });
  const fake = { prepare: sql => statement(sql) };
  return { db: fake, api: liveViewsApi(() => fake, publicKey, () => NOW * 1000) };
}
function post(data, key = keys.privateKey) {
  const body = JSON.stringify(data);
  return new Request('https://x/api/live-views', { method: 'POST', body, headers: { 'X-Signature': sign(null, Buffer.from(body), key).toString('base64') } });
}

test('a signed live reading is stored and cannot be read at the public address', async () => {
  const { db, api } = setup();
  assert.equal(await readLiveViews(db), null);
  assert.equal((await api.POST(post(live))).status, 204);
  assert.equal((await api.POST(post({ ...live, at: NOW - 60, rising: [] }))).status, 204);
  assert.equal((await readLiveViews(db)).rising.length, 1, 'an older reading does not replace a newer one');
  assert.deepEqual(Object.keys(api), ['POST']);
});

test('unsigned, stale and malformed live readings are refused', async () => {
  const { db, api } = setup();
  assert.equal((await api.POST(post(live, generateKeyPairSync('ed25519').privateKey))).status, 403);
  assert.equal((await api.POST(post({ ...live, sent: NOW - 301 }))).status, 403);
  for (const bad of [{ kind: 'platform-report' }, { platforms: live.platforms.slice(1) }, { platforms: [part('tiktok'), part('youtube'), part('facebook')] },
    { platforms: [part('youtube', { views: '1' }), part('instagram'), part('facebook')] }, { buckets: [[1, 2]] }, { rising: [{ ...live.rising[0], url: 'javascript:alert(1)' }] }, { rising: null }]) {
    assert.equal((await api.POST(post({ ...live, ...bad }))).status, 400, JSON.stringify(bad));
  }
  assert.equal(await readLiveViews(db), null);
});

test('totals name what is missing and never count it as zero', () => {
  assert.deepEqual(together(live.platforms, 'views'), { value: 250, missing: [] });
  assert.deepEqual(together(live.platforms, 'five'), { value: 2, missing: ['instagram'] });
  assert.equal(together(live.platforms.map(item => ({ ...item, five: null })), 'five').value, null);
  assert.deepEqual(columnsOf(live.buckets)[0].values, { youtube: 1, instagram: null, facebook: 3 });
});

test('times read in India time', () => {
  assert.equal(clockTime(Date.UTC(2026, 11, 26, 18, 30) / 1000), '12:00 am');
  assert.deepEqual([ago(100, 130), ago(0, 150), ago(0, 7300)], ['less than a minute ago', '2 min ago', '2 hr ago']);
  assert.equal(studioPath('/admin/analytics/live'), '/admin/analytics/live');
});

test('dots on the map stand closer when more views arrive, and only for real gains', () => {
  assert.equal(busiest(live), 3, 'the busiest 5 minutes of the last 2 hours sets the scale');
  assert.equal(spacing(3, 3), 14);
  assert.ok(spacing(1, 3) > spacing(2, 3));
  assert.equal(spacing(9, 3), 14, 'never closer than the limit');
  for (const none of [null, 0, -2]) assert.equal(spacing(none, 3), null);
});
