import { KEYS, type PlatformKey } from '../format.ts';
import type { Column } from '../insights.ts';

type Num = number | null;
export type LivePlatform = { platform: PlatformKey; ok: boolean; read_at: Num; views: Num; videos: Num; five: Num; hour: Num; today: Num; since: Num };
export type Rising = { platform: PlatformKey; id: string; title: string; series: string | null; episode: Num; url: string; views: number; hour: number };
export type LiveViews = { kind: string; at: number; sent: number; platforms: LivePlatform[]; buckets: [start: number, ...gains: Num[]][]; rising: Rising[] };

export const STOPPED = 5 * 60; // Oracle sends every minute.

/** The sum of what is known, and which platforms are missing from it. */
export function together(platforms: LivePlatform[], field: 'views' | 'five' | 'hour' | 'today') {
  const known = platforms.filter(item => item[field] !== null);
  return { value: known.length ? known.reduce((all, item) => all + item[field]!, 0) : null, missing: platforms.filter(item => item[field] === null).map(item => item.platform) };
}

/** The most views one platform gained in any 5 minutes shown, so a quiet time looks quiet. */
export const busiest = (data: LiveViews) =>
  Math.max(1, ...data.platforms.map(item => item.five ?? 0), ...data.buckets.flatMap(([, ...gains]) => gains.map(gain => gain ?? 0)));

/** Pixels between two dots on the map: 14 at the busiest, 90 for a trickle, none without new views. */
export const spacing = (views: Num, most: number) => views === null || views <= 0 ? null : Math.round(90 - 76 * Math.sqrt(Math.min(1, views / most)));

export const clockTime = (seconds: number) =>
  new Date(seconds * 1000).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });

export function ago(seconds: number, now: number) {
  const passed = Math.max(0, now - seconds);
  return passed < 60 ? 'less than a minute ago' : passed < 7200 ? `${Math.floor(passed / 60)} min ago` : `${Math.floor(passed / 3600)} hr ago`;
}

export const columnsOf = (buckets: LiveViews['buckets']): Column[] =>
  buckets.map(([start, ...gains]) => ({ key: String(start), label: clockTime(start), values: Object.fromEntries(KEYS.map((key, i) => [key, gains[i]])) as Column['values'] }));
