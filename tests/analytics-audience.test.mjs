import test from 'node:test';
import assert from 'node:assert/strict';
import { bestSlot, clock, profile, slots, span, strength, timings } from '../app/admin/analytics/audience.ts';
import { studioPath } from '../app/admin/studio-path.ts';

const dayOf = (day, at) => Array.from({ length: 24 }, (_, hour) => [day, hour, at(hour), 0, 0]);

test('clock labels cross noon and midnight', () => {
  assert.deepEqual([clock(0), clock(12), clock(23), clock(-1), clock(24)], ['12 am', '12 pm', '11 pm', '11 pm', '12 am']);
  assert.deepEqual([span(9, 12), span(18, 21), span(23, 26), span(21, 24)], ['9 am – 12 pm', '6–9 pm', '11 pm – 2 am', '9 pm – 12 am']);
});

test('each full day counts the same, and a part day decides nothing', () => {
  const quiet = dayOf('2026-12-20', hour => hour === 18 ? 10 : 0), viral = dayOf('2026-12-21', hour => hour === 9 ? 9000 : 0);
  const both = profile([...quiet, ...viral, ['2026-12-22', 3, 50_000, 0, 0]]);
  assert.equal(both.days, 2);
  assert.equal(both.hours[18].share, 0.5);
  assert.equal(both.hours[3].share, 0);
  assert.deepEqual(profile([['2026-12-22', 3, 5, 0, 0]]).peak, null);
  assert.deepEqual(profile([]).hours[0], { hour: 0, share: null, views: null, likes: null });
});

test('the busiest stretch can run past midnight', () => {
  assert.deepEqual(profile(dayOf('2026-12-20', hour => [23, 0, 1].includes(hour) ? 100 : 0)).peak, { from: 23, to: 26, share: 1 });
});

test('upload hours use Indian time and need five videos to be the best', () => {
  const at = Date.parse('2026-12-20T12:30:00Z') / 1000; // 6 PM IST
  const list = slots([...Array.from({ length: 5 }, (_, i) => ({ published: at, views: 10 + i })), { published: at + 3600, views: 9999 }]);
  assert.deepEqual([list[18].typical, list[18].n, list[19].n], [12, 5, 1]);
  assert.equal(bestSlot(list).hour, 18);
});

test('a platform without hours stays empty and is left out of the combined view', () => {
  const [all, youtube, instagram] = timings({ videos: [], hours: { youtube: dayOf('2026-12-20', () => 10) } });
  assert.deepEqual([all.profile.days, youtube.profile.days, instagram.profile.days, instagram.profile.peak], [1, 1, 0, null]);
  assert.equal(timings({ videos: [] })[0].profile.peak, null);
  const early = Date.parse('2026-12-20T12:30:00Z') / 1000;
  const [every, one] = timings({ videos: Array.from({ length: 5 }, () => ({ platform: 'youtube', published: early, views: 10 })) });
  assert.deepEqual([every.best, one.best.hour], [null, 18]);
  assert.deepEqual([strength(3), strength(7), strength(21)], ['weak', 'medium', 'strong']);
});

test('sign-in returns to the new pages only', () => {
  for (const path of ['', '/audience', '/compare', '/advice', '/videos', '/facebook', '/youtube/7sEUKGjp0r4']) assert.equal(studioPath('/admin/analytics' + path), '/admin/analytics' + path);
  for (const path of ['/other', '/audience/x', '/../x']) assert.equal(studioPath('/admin/analytics' + path), '/admin');
});
