import { KEYS, PLATFORMS, type PlatformKey, type PlatformReport, type PostRow } from './format.ts';

export type Column = { key: string; label: string; values: Partial<Record<PlatformKey, number | null>> };

export function median(values: number[]) {
  if (!values.length) return null;
  const list = [...values].sort((a, b) => a - b), half = list.length >> 1;
  return list.length % 2 ? list[half] : (list[half - 1] + list[half]) / 2;
}
/** 1.7L for lakhs and 30k for thousands, so an axis stays narrow. */
export function short(value: number) {
  const trim = (n: number) => String(Number(n.toFixed(1)));
  return value >= 1e7 ? `${trim(value / 1e7)}Cr` : value >= 1e5 ? `${trim(value / 1e5)}L` : value >= 1e3 ? `${trim(value / 1e3)}k` : trim(value);
}
const india = (seconds: number) => new Date((seconds + 19_800) * 1000);
export const publishedDay = (seconds: number) => india(seconds).toISOString().slice(0, 10);
const addDay = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);

/** Every calendar day in the range. A day a platform has not released is null, never zero. */
export function calendar(source: Partial<Record<PlatformKey, [string, number][]>>, last: string): Column[] {
  const starts = KEYS.flatMap(key => source[key]?.[0]?.[0] ?? []).sort();
  const maps = Object.fromEntries(KEYS.map(key => [key, new Map(source[key] ?? [])])) as Record<PlatformKey, Map<string, number>>;
  const out: Column[] = [];
  for (let day = starts[0]; day && day <= last; day = addDay(day))
    out.push({ key: day, label: day, values: Object.fromEntries(KEYS.map(key => [key, maps[key].get(day) ?? null])) });
  return out;
}

/** Views so far, placed on the day each video was published. Every platform has this. */
export function byPublishDay(videos: PostRow[]): Partial<Record<PlatformKey, [string, number][]>> {
  return Object.fromEntries(KEYS.map(key => {
    const days = new Map<string, number>();
    for (const row of videos) if (row.platform === key && row.views != null) days.set(publishedDay(row.published), (days.get(publishedDay(row.published)) ?? 0) + row.views);
    return [key, [...days].sort(([a], [b]) => a < b ? -1 : 1)];
  }));
}

const STEPS = [0, 100, 300, 1000, 3000, 10_000, Infinity];
export function spread(videos: PostRow[]): Column[] {
  return STEPS.slice(1).map((to, i) => {
    const from = STEPS[i], label = to === Infinity ? 'Over 10k' : `${short(from)}–${short(to)}`;
    return { key: label, label, values: Object.fromEntries(KEYS.map(key => [key, videos.filter(row => row.platform === key && row.views != null && row.views >= from && row.views < to).length])) };
  });
}

export type Cell = { typical: number | null; n: number };
const cell = (rows: PostRow[]): Cell => {
  const views = rows.flatMap(row => row.views ?? []);
  return { typical: median(views), n: views.length };
};
export const bySeries = (videos: PostRow[]) => KEYS.map(platform => ({ platform,
  mahabharata: cell(videos.filter(row => row.platform === platform && row.series === 'Mahabharata')),
  ramayana: cell(videos.filter(row => row.platform === platform && row.series === 'Ramayana')) }));

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const byWeekday = (videos: PostRow[]) => WEEK.map((name, i) => ({ name,
  cells: KEYS.map(platform => ({ platform, ...cell(videos.filter(row => row.platform === platform && (india(row.published).getUTCDay() + 6) % 7 === i)) })) }));

export const top = (videos: PostRow[], field: 'views' | 'gain24', n: number) =>
  videos.filter(row => (row[field] ?? 0) > 0).sort((a, b) => b[field]! - a[field]!).slice(0, n);

/** Adds one figure across platforms, and says which platforms had none. */
export function sum(report: PlatformReport, value: (item: PlatformReport['platforms'][number]) => number | null | undefined) {
  const parts = report.platforms.map(item => ({ platform: item.platform, value: value(item) ?? null }));
  const known = parts.filter(part => part.value != null);
  return { total: known.length ? known.reduce((all, part) => all + part.value!, 0) : null, parts,
    known: known.map(part => PLATFORMS[part.platform]), missing: parts.filter(part => part.value == null).map(part => PLATFORMS[part.platform]) };
}
