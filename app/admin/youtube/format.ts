type Line = { hindi: string; visual: string; number: number };
export type Moment = { point: number; second: number; lost: number; line: Line | null };
export type Shares = [name: string, share: number][];
export type Video = {
  id: string; title: string; label: string; series: string | null; published: string; duration: number;
  live: { views: number; likes: number; comments: number }; gain1: number | null; gain24: number | null;
  deep_day: string | null; views: number | null; engaged: number | null; avg_pct: number | null; avg_seconds: number | null;
  stay: number | null; shares: number | null; gained: number | null; lost: number | null; playlists: number | null;
  first_days: number | null; days: [day: string, views: number][]; timed: boolean;
  retention: {
    opening_loss: number; end: number; versus_similar: number | null;
    drops: Moment[]; rewatched: Moment[]; curve: [second: number, watching: number][];
  } | null;
  traffic: Shares; countries: Shares; cities: Shares; devices: Shares; followers: Shares; ages: Shares; genders: Shares;
  search: [term: string, views: number][];
  verdict: { problem: string; evidence: string; change: string; confidence: 'none' | 'low' | 'medium' | 'high' };
};
export type Finding = {
  topic: string; text?: string; best?: string; best_value?: string; best_n?: number;
  other?: string; other_value?: string; other_n?: number; unit?: string;
};
export type Report = {
  kind: string; at: number; channel: { views: number; subscribers: number };
  gains: { hour: number | null; day: number | null }; latest: string | null; usual: number | null;
  days: { day: string; views: number; subscribersGained?: number }[]; findings: Finding[]; focus: string | null; videos: Video[];
};

export const count = (value: number | null | undefined) => value == null ? '–' : Math.round(value).toLocaleString('en-IN');
export const change = (value: number | null | undefined) =>
  value == null ? '–' : value === 0 ? '0' : (value > 0 ? '+' : '−') + count(Math.abs(value));
export const percent = (value: number | null | undefined) =>
  value == null ? '–' : value > 0 && value < 0.005 ? 'under 1%' : `${Math.round(value * 100)}%`;
export const watched = (video: Video) => video.avg_pct == null ? '–' : `${Math.round(video.avg_pct)}%`;

export function ageOf(then: number, now: number) {
  const minutes = Math.max(0, Math.round((now - then) / 60_000));
  return minutes < 60 ? `${minutes} min ago` : minutes < 48 * 60 ? `${Math.floor(minutes / 60)} hr ago` : `${Math.floor(minutes / 1440)} days ago`;
}
/** YouTube's days are plain dates, so they must not shift with a time zone. */
export const day = (value: string) =>
  new Date(value + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const moment = (value: string | number) =>
  new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export const evidenceOf = (text: string) => /[.?!”]$/.test(text) ? text : text + '.';

const NAMES: Record<string, string> = {
  SHORTS: 'Shorts feed', YT_SEARCH: 'YouTube search', YT_CHANNEL: 'Channel pages', EXT_URL: 'Other apps and websites',
  SUBSCRIBER: 'Home and subscriptions', RELATED_VIDEO: 'Suggested videos', NOTIFICATION: 'Notifications',
  NO_LINK_OTHER: 'Direct or unknown', YT_OTHER_PAGE: 'Other YouTube pages', PLAYLIST: 'Playlists', SOUND_PAGE: 'Sound pages',
  HASHTAGS: 'Hashtag pages', TV: 'TV', SUBSCRIBED: 'Subscribed', UNSUBSCRIBED: 'Not subscribed',
  female: 'Female', male: 'Male', user_specified: 'User-specified',
};
const countries = new Intl.DisplayNames('en', { type: 'region', fallback: 'code' });

function nameOf(name: string, kind: string) {
  if (kind === 'ages') return name.replace('age', '').replace('65-', '65+');
  if (kind === 'countries') return /^[A-Z]{2}$/.test(name) ? countries.of(name)! : name;
  if (kind === 'cities') return name;
  return NAMES[name] ?? capital(name.toLowerCase().replaceAll('_', ' '));
}
export const shares = (rows: Shares, kind: string, limit = 6) =>
  rows.filter(([, share]) => share > 0).slice(0, limit).map(([name, share]) => ({ name: nameOf(name, kind), share }));

export const seriesOf = <T extends { series: string | null }>(videos: T[], series: string | undefined) =>
  !series ? videos : videos.filter(video => (video.series?.toLowerCase() ?? 'other') === series);
