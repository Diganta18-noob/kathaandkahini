import test from 'node:test';
import assert from 'node:assert/strict';
import { keeper } from '../lib/kept.ts';

function setup() {
  const items = new Map(), later = [], clock = { now: 1_000_000 }, calls = { reads: 0 };
  const source = { value: { views: 1 } };
  const store = { get: async key => items.get(key), set: async (key, value) => void items.set(key, value), delete: async key => void items.delete(key) };
  const keep = keeper(() => store, task => later.push(task), () => clock.now);
  const read = async () => { calls.reads++; if (source.fail) throw new Error('down'); return source.value; };
  return { items, later, clock, calls, source, store, keep, copy: keep('live', read) };
}

test('the first read asks the database and later reads do not', async () => {
  const { copy, calls } = setup();
  assert.deepEqual(await copy.get(), { views: 1 });
  assert.deepEqual(await copy.get(), { views: 1 });
  assert.equal(calls.reads, 1);
});

test('a new report is ready before anybody asks', async () => {
  const { copy, calls, source } = setup();
  await copy.get();
  source.value = { views: 2 };
  await copy.renew();
  calls.reads = 0;
  assert.deepEqual(await copy.get(), { views: 2 });
  assert.equal(calls.reads, 0, 'the reader never waits for the database');
});

test('an ageing copy is served at once and renewed afterwards', async () => {
  const { copy, clock, later, source } = setup();
  await copy.get();
  source.value = { views: 2 };
  clock.now += 301_000;
  assert.deepEqual(await copy.get(), { views: 1 });
  assert.equal(later.length, 1);
  await later[0]();
  assert.deepEqual(await copy.get(), { views: 2 });
});

test('a copy past its limit is not shown', async () => {
  const { keep, clock, source } = setup();
  const plays = keep('plays', async () => source.value, { fresh: 60, limit: 600 });
  await plays.get();
  source.value = { views: 2 };
  clock.now += 601_000;
  assert.deepEqual(await plays.get(), { views: 2 });
});

test('failures and missing reports are never kept, and a failed renewal drops the old copy', async () => {
  const { copy, items, source } = setup();
  source.value = null;
  assert.equal(await copy.get(), null);
  assert.equal(items.size, 0);
  source.value = { views: 1 };
  await copy.get();
  source.fail = true;
  await copy.renew();
  assert.equal(items.size, 0);
  await assert.rejects(copy.get());
});

test('a broken store falls back to the database', async () => {
  const { store, copy } = setup();
  store.get = store.set = async () => { throw new Error('store down'); };
  assert.deepEqual(await copy.get(), { views: 1 });
});
