export const PLATFORMS = { youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook' } as const;
export type PlatformKey = keyof typeof PLATFORMS;
export const KEYS = Object.keys(PLATFORMS) as PlatformKey[];
type Num = number | null;
type Rates = { like_rate: Num; engagement_rate: Num; like_to_audience: Num };
export type Growth = { views: Num; likes: Num; comments: Num; followers: Num; growth: Num; hours: number };
export type Window = Growth & Rates;
export type Platform = {
  platform: PlatformKey; ok: boolean; note: string; read_at: Num; videos?: number; followers?: Num;
  totals?: Rates & { views: Num; likes: Num; comments: Num; shares: Num; saves: Num };
  typical?: Num; recent_typical?: Num; recent_n?: number; earlier_typical?: Num; earlier_n?: number; trend?: Num;
  uploads?: { id: string; title: string; series: string | null; episode: Num; published: number }[] | null;
  window?: Window | null; periods?: Record<'day' | 'week' | 'month', Growth | null>;
};
export type PostRow = Rates & {
  platform: PlatformKey; id: string; title: string; series: string | null; episode: Num; published: number; duration: Num; url: string;
  views: Num; likes: Num; comments: Num; shares: Num; saves: Num; reach: Num; avg_seconds: Num; avg_percent: Num; skip_rate: Num;
  engaged: Num; gained: Num; gain24: Num; trail: [day: string, views: number][]; cover?: string | null;
};
export type Advice = { title: string; why: string; action: string; evidence: string; n: number };
export type Analysis = {
  date: string; headline: string; basis: string; findings: { title: string; text: string }[];
  recommendations: { priority: number; title: string; action: string; measure: string; evidence: string }[]; limits: string[];
};
export type PlatformReport = {
  kind: string; at: number; from: number; sent: number; platforms: Platform[]; videos: PostRow[]; recommendations: Advice[];
  comparison: {
    leader: PlatformKey | null; leader_typical: PlatformKey | null; leader_engagement: PlatformKey | null;
    fastest: PlatformKey | null; fastest_period: 'day' | 'week' | null; fastest_missing: PlatformKey[]; rising: PlatformKey | null; rising_missing: PlatformKey[];
  };
  daily: Partial<Record<PlatformKey, [day: string, views: number][]>>;
  totals: Partial<Record<PlatformKey, [day: string, views: number, followers: Num, videos: number][]>>;
  hours?: Partial<Record<PlatformKey, [day: string, hour: number, views: number, likes: number, comments: number][]>>;
  weeks: Partial<Record<PlatformKey, [week: string, typical: number, n: number][]>>;
  analysis: Analysis | null;
  reports: { at: number; from: number; platforms: { platform: PlatformKey; ok: boolean; uploads: Num; window: Window | null }[] }[];
};

/** Rates need a decimal, because most of them are below 5%. */
export const rate = (value: Num | undefined) => value == null ? '–' : `${(value * 100).toFixed(value !== 0 && Math.abs(value) < 0.001 ? 2 : 1)}%`;
/** Likes for each follower or subscriber. */
export const times = (value: Num | undefined) => value == null ? '–' : value < 1 ? rate(value) : `${value.toFixed(1)}×`;
export const signedRate = (value: Num | undefined) => value == null ? '–' : `${value < 0 ? '−' : '+'}${Math.abs(value * 100).toFixed(1)}%`;
export const names = (keys: PlatformKey[]) => keys.map(key => PLATFORMS[key]).join(' and ');
export const episodeName = (row: { series: string | null; episode: Num }) => row.series && row.episode ? `${row.series} ${row.episode}` : null;
export const nameOf = (row: { series: string | null; episode: Num; title: string }) => episodeName(row) ?? row.title;

export const SORTS = {
  newest: ['Published', row => row.published], views: ['Views', row => row.views], gain24: ['24 hours', row => row.gain24],
  like_rate: ['Like rate', row => row.like_rate], engagement_rate: ['Engagement', row => row.engagement_rate], avg_seconds: ['Watch time', row => row.avg_seconds],
} as const satisfies Record<string, readonly [string, (row: PostRow) => Num]>;
export type SortKey = keyof typeof SORTS;

/** Videos without the chosen figure go last. They are never treated as zero. */
export function pick(rows: PostRow[], { platform, series, sort }: { platform?: string; series?: string; sort: SortKey }) {
  const value: (row: PostRow) => Num = SORTS[sort][1];
  return rows.filter(row => (!platform || row.platform === platform) && (!series || (row.series?.toLowerCase() ?? 'other') === series))
    .sort((a, b) => (value(b) ?? -1) - (value(a) ?? -1));
}

/** Round axis top and steps for a chart. */
export function scale(top: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(top, 1)));
  const step = [0.5, 1, 2, 5, 10].map(n => n * power / 2).find(n => top / n <= 4) ?? power * 5;
  const count = Math.max(1, Math.ceil(top / step));
  return { top: step * count, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) };
}
