import test from 'node:test';
import assert from 'node:assert/strict';
import { byPublishDay, bySeries, byWeekday, calendar, median, publishedDay, short, spread, sum, top } from '../app/admin/analytics/insights.ts';

const at = text => Date.parse(text) / 1000;
const rows = [
  { id: 'a', platform: 'youtube', series: 'Mahabharata', views: 100, gain24: 5, published: at('2026-12-20T20:00:00Z') },
  { id: 'b', platform: 'youtube', series: 'Ramayana', views: 2999, gain24: null, published: at('2026-12-21T10:00:00Z') },
  { id: 'c', platform: 'facebook', series: 'Mahabharata', views: 10_000, gain24: 0, published: at('2026-12-23T10:00:00Z') },
  { id: 'd', platform: 'facebook', series: null, views: null, gain24: null, published: at('2026-12-23T10:00:00Z') },
];

test('days follow Indian time, and a day without a figure is null, not zero', () => {
  assert.equal(publishedDay(rows[0].published), '2026-12-21');
  const days = calendar(byPublishDay(rows), '2026-12-24');
  assert.deepEqual(days.map(item => item.key), ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']);
  assert.deepEqual(days[0].values, { youtube: 3099, instagram: null, facebook: null });
  assert.equal(days[1].values.youtube, null);
  assert.deepEqual(calendar({}, '2026-12-24'), []);
});
test('videos are grouped by views, series and weekday, and unknown views are left out', () => {
  assert.deepEqual(spread(rows).map(item => item.values.youtube), [0, 1, 0, 1, 0, 0]);
  assert.equal(spread(rows).at(-1).values.facebook, 1);
  assert.deepEqual(bySeries(rows)[0].mahabharata, { typical: 100, n: 1 });
  const monday = byWeekday(rows)[0];
  assert.deepEqual([monday.name, monday.cells[0].typical, monday.cells[0].n], ['Mon', 1549.5, 2]);
});
test('rankings skip missing and zero figures, and totals name what is missing', () => {
  assert.deepEqual(top(rows, 'gain24', 5).map(row => row.id), ['a']);
  assert.deepEqual(top(rows, 'views', 2).map(row => row.id), ['c', 'b']);
  const report = { platforms: [{ platform: 'youtube', followers: 5 }, { platform: 'facebook', followers: null }] };
  const all = sum(report, item => item.followers);
  assert.deepEqual([all.total, all.known, all.missing], [5, ['YouTube'], ['Facebook']]);
  assert.equal(sum(report, () => null).total, null);
  assert.equal(median([]), null);
  assert.deepEqual([short(950), short(1500), short(150_000)], ['950', '1.5k', '1.5L']);
});
