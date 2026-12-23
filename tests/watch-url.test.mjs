import test from 'node:test';
import assert from 'node:assert/strict';
import { embedUrl, withWatch } from '../app/watch-url.ts';

test('opening an episode keeps other parameters', () => {
  assert.equal(withWatch('/?a=1', 'ramayana-31'), '/?a=1&watch=ramayana-31');
});
test('switching episode replaces the old one', () => {
  assert.equal(withWatch('/?watch=part-2', 'part-3'), '/?watch=part-3');
});
test('closing removes the parameter and keeps the section link', () => {
  assert.equal(withWatch('/?watch=ramayana-31', null), '/');
  assert.equal(withWatch('/?watch=ramayana-31#episodes', null), '/#episodes');
});
test('YouTube films use the privacy-enhanced player', () => {
  assert.ok(embedUrl('AmtSgjNanvw').startsWith('https://www.youtube-nocookie.com/embed/AmtSgjNanvw?'));
});

test('old section links such as /#part-3 become episode links', async () => {
  const { fromOldLink } = await import('../app/watch-url.ts');
  assert.equal(fromOldLink('#part-3', id => id === 'part-3'), '/?watch=part-3');
  assert.equal(fromOldLink('#episodes', () => false), null);
  assert.equal(fromOldLink('', () => true), null);
});
