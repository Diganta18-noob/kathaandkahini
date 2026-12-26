import { KEYS, type PlatformKey, type PlatformReport, type PostRow } from './format.ts';
import { median } from './insights.ts';

export type HourRow = [day: string, hour: number, views: number, likes: number, comments: number];
export type Hour = { hour: number; share: number | null; views: number | null; likes: number | null };
export type Profile = { hours: Hour[]; days: number; peak: { from: number; to: number; share: number } | null };
export type Slot = { hour: number; typical: number | null; n: number };
export type Timing = { platform: PlatformKey | 'all'; profile: Profile; grid: { day: string; cells: (number | null)[] }[]; slots: Slot[]; best: Slot | null };

const CLOCK = Array.from({ length: 24 }, (_, i) => i);
const SPAN = 3; // The busiest stretch is always three hours long.
export const FEW = 5; // An upload hour with fewer videos is shown but never called the best.
export const clock = (hour: number) => `${(hour + 23) % 12 + 1} ${(hour + 24) % 24 < 12 ? 'am' : 'pm'}`;
export const span = (from: number, to: number) => (from < 12) === (to % 24 < 12) ? `${clock(from).split(' ')[0]}–${clock(to)}` : `${clock(from)} – ${clock(to)}`;
/** Days decide the strength, because one viral day can bend a short record. */
export const strength = (days: number) => days < 7 ? 'weak' : days < 21 ? 'medium' : 'strong';

/** The busiest three hours in a row. Midnight does not break the stretch. */
function busiest(hours: Hour[]) {
  if (hours.some(item => item.share == null)) return null;
  const sums = CLOCK.map(from => CLOCK.slice(0, SPAN).reduce((all, i) => all + hours[(from + i) % 24].share!, 0));
  const share = Math.max(...sums), from = sums.indexOf(share);
  return { from, to: from + SPAN, share };
}

/** Each full day counts the same, so a viral day cannot decide the answer alone. */
export function profile(rows: HourRow[]): Profile {
  const days = Map.groupBy(rows, row => row[0]);
  const full = [...days.values()].filter(list => list.length === 24 && list.reduce((all, row) => all + Math.max(0, row[2]), 0) > 0);
  const hours = CLOCK.map(hour => {
    const at = rows.filter(row => row[1] === hour), views = at.reduce((all, row) => all + Math.max(0, row[2]), 0);
    const shares = full.map(list => Math.max(0, list.find(row => row[1] === hour)![2]) / list.reduce((all, row) => all + Math.max(0, row[2]), 0));
    return { hour, share: shares.length ? shares.reduce((a, b) => a + b, 0) / shares.length : null, views: at.length ? views / at.length : null,
      likes: views >= 100 ? Math.max(0, at.reduce((all, row) => all + row[3], 0)) / views * 1000 : null };
  });
  return { hours, days: full.length, peak: busiest(hours) };
}

/** Every platform that has full days counts the same. */
function together(profiles: Profile[]): Profile {
  const ready = profiles.filter(item => item.days);
  const mean = (values: (number | null)[]) => {
    const known = values.filter(value => value != null);
    return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
  };
  const hours = CLOCK.map(hour => ({ hour, share: mean(ready.map(item => item.hours[hour].share)), likes: mean(ready.map(item => item.hours[hour].likes)),
    views: ready.length ? ready.reduce((all, item) => all + (item.hours[hour].views ?? 0), 0) : null }));
  return { hours, days: ready.length ? Math.max(...ready.map(item => item.days)) : 0, peak: ready.length ? busiest(hours) : null };
}

/** Typical views by the IST hour of upload. */
export function slots(videos: PostRow[]): Slot[] {
  return CLOCK.map(hour => {
    const views = videos.filter(row => new Date((row.published + 19_800) * 1000).getUTCHours() === hour).flatMap(row => row.views ?? []);
    return { hour, typical: median(views), n: views.length };
  });
}
export const bestSlot = (list: Slot[]) => list.filter(item => item.n >= FEW).sort((a, b) => b.typical! - a.typical!)[0] ?? null;

function grid(rows: HourRow[]) {
  return [...Map.groupBy(rows, row => row[0])].sort(([a], [b]) => a < b ? 1 : -1).slice(0, 14)
    .map(([day, list]) => ({ day, cells: CLOCK.map(hour => list.find(row => row[1] === hour)?.[2] ?? null) }));
}

export function timings(report: Pick<PlatformReport, 'hours' | 'videos'>): Timing[] {
  const each = KEYS.map(platform => {
    const rows = report.hours?.[platform] ?? [], list = slots(report.videos.filter(row => row.platform === platform));
    return { platform, profile: profile(rows), grid: grid(rows), slots: list, best: bestSlot(list) };
  });
  const sums = new Map<string, HourRow>();
  for (const key of KEYS) for (const [day, hour, ...values] of report.hours?.[key] ?? []) {
    const old = sums.get(day + hour) ?? [day, hour, 0, 0, 0];
    sums.set(day + hour, [day, hour, old[2] + values[0], old[3] + values[1], old[4] + values[2]]);
  }
  const list = slots(report.videos);
  // Typical views differ too much between platforms to name one best upload hour for all of them.
  return [{ platform: 'all', profile: together(each.map(item => item.profile)), grid: grid([...sums.values()]), slots: list, best: null }, ...each];
}
