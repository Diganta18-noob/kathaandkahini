import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { duration, moveBetween, parseEpisode, view } from '../app/making/workflow.ts';
import { workflowApi } from '../lib/workflow-api.ts';

const episode = { series: 'ramayana', number: 33, step: 'music', state: 'running', since: 1000 };
const keys = generateKeyPairSync('ed25519');
const publicKey = keys.publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
const NOW = 5_000_000;

function fakeD1() {
  const db = new DatabaseSync(':memory:');
  const statement = (sql, values = []) => ({
    bind: (...next) => statement(sql, next),
    run: async () => db.prepare(sql).run(...values),
    all: async () => ({ results: db.prepare(sql).all(...values) }),
  });
  return { prepare: sql => statement(sql) };
}
function post(data, { at = NOW / 1000, key = keys.privateKey, change = '' } = {}) {
  const body = typeof data === 'string' ? data : JSON.stringify({ at, ...data });
  return new Request('https://x/api/workflow', { method: 'POST', body: body + change,
    headers: { 'X-Signature': sign(null, Buffer.from(body), key).toString('base64') } });
}

test('only the five public facts are accepted', () => {
  assert.deepEqual(parseEpisode(episode), episode);
  for (const bad of [{ ...episode, note: 'x' }, { ...episode, series: 'x' }, { ...episode, number: 0 }, { ...episode, number: 1.5 },
    { ...episode, step: 'x' }, { ...episode, state: 'x' }, { ...episode, since: '1' }, [], 'x', undefined]) {
    assert.equal(parseEpisode(bad), undefined);
  }
  assert.equal(parseEpisode(null), null);
});

test('an update is stored and read back', async () => {
  const db = fakeD1(), api = workflowApi(() => db, publicKey, () => NOW);
  assert.equal((await api.GET()).status, 503);
  assert.equal((await api.POST(post({ episode }))).status, 204);
  assert.deepEqual(await (await api.GET()).json(), { episode, updated: NOW, now: NOW });
  assert.equal((await api.POST(post({ episode: null }))).status, 204);
  assert.equal((await (await api.GET()).json()).episode, null);
});

test('unsigned, altered, private and broken updates are refused', async () => {
  const db = fakeD1(), api = workflowApi(() => db, publicKey, () => NOW);
  const other = generateKeyPairSync('ed25519').privateKey;
  assert.equal((await api.POST(post({ episode }, { key: other }))).status, 403);
  assert.equal((await api.POST(post({ episode }, { change: ' ' }))).status, 403);
  assert.equal((await api.POST(new Request('https://x', { method: 'POST', body: JSON.stringify({ at: 5000, episode }) }))).status, 403);
  assert.equal((await api.POST(post({ episode: { ...episode, note: 'private' } }))).status, 400);
  assert.equal((await api.POST(post({ episode, at: 'x' }))).status, 400);
  assert.equal((await api.POST(post('{'))).status, 400);
  assert.equal((await api.POST(post('null'))).status, 400);
  assert.equal((await api.POST(post('x'.repeat(600)))).status, 413);
  assert.equal((await api.GET()).status, 503, 'nothing was stored');
  assert.equal((await workflowApi(() => undefined, publicKey, () => NOW).GET()).status, 503);
  assert.equal((await workflowApi(() => undefined, publicKey, () => NOW).POST(post({ episode }))).status, 503);
});

test('an old update cannot be sent again', async () => {
  const db = fakeD1(), api = workflowApi(() => db, publicKey, () => NOW);
  assert.equal((await api.POST(post({ episode }, { at: NOW / 1000 - 301 }))).status, 403);
  await api.POST(post({ episode: { ...episode, step: 'video' } }));
  await api.POST(post({ episode }, { at: NOW / 1000 - 60 }));
  assert.equal((await (await api.GET()).json()).episode.step, 'video');
});

test('Live is shown only for a running episode with a fresh update', () => {
  const now = 2_000_000;
  const at = (changes, updated = now) => view({ episode: { ...episode, since: 1880, ...changes }, updated, now }, now);
  assert.deepEqual(at({}), { badge: 'Live', live: true, title: 'Ramayana Episode 33', text: 'Choosing the background music · 2 min' });
  assert.equal(at({}, now - 16 * 60_000).live, false);
  assert.equal(at({}, now - 16 * 60_000).badge, 'Last update');
  assert.equal(at({ state: 'finished', step: 'done' }).badge, 'Finished');
  assert.equal(at({ state: 'finished', step: 'done' }).live, false);
  assert.equal(at({ state: 'hold', step: 'booking' }).badge, 'On hold');
  assert.equal(view({ episode: null, updated: now, now }, now).live, false);
});

test('durations read naturally', () => {
  assert.equal(duration(20), 'just started');
  assert.equal(duration(-5), 'just started');
  assert.equal(duration(12 * 60), '12 min');
  assert.equal(duration(3 * 3600 + 60), '3 hr');
  assert.equal(duration(50 * 3600), '2 days');
});

test('the spark moves forward, takes the return line, and stays put for another episode', () => {
  assert.deepEqual(moveBetween(episode, { ...episode, step: 'video' }), { from: 1, to: 2 });
  assert.deepEqual(moveBetween({ ...episode, step: 'check' }, { ...episode, step: 'video' }), { from: 3, to: 2 });
  assert.equal(moveBetween(episode, episode), null);
  assert.equal(moveBetween({ ...episode, step: 'booking' }, { ...episode, step: 'music' }), null);
  assert.equal(moveBetween(episode, { ...episode, number: 34, step: 'video' }), null);
  assert.equal(moveBetween(null, episode), null);
});
