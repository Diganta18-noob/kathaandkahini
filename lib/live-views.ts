import { KEYS, PLATFORMS } from '../app/admin/analytics/format.ts';
import type { LiveViews } from '../app/admin/analytics/live/live.ts';
import { safeLink } from './platform-report.ts';
import { readSignedReport, signedReportApi } from './signed-report.ts';
import type { Database } from './workflow-api.ts';

const figure = (value: unknown) => value === null || Number.isSafeInteger(value);

function valid(data: LiveViews) {
  return data?.kind === 'live-views' && Number.isSafeInteger(data.at) && Number.isSafeInteger(data.sent)
    && Array.isArray(data.platforms) && data.platforms.length === KEYS.length
    && data.platforms.every(item => item?.platform in PLATFORMS && typeof item.ok === 'boolean' && [item.read_at, item.views, item.videos, item.five, item.hour, item.today, item.since].every(figure))
    && Array.isArray(data.buckets) && data.buckets.length <= 48 && data.buckets.every(row => Array.isArray(row) && row.length === KEYS.length + 1 && row.every(figure))
    && Array.isArray(data.rising) && data.rising.length <= 20
    && data.rising.every(row => row?.platform in PLATFORMS && /^[\w-]{1,40}$/.test(row.id) && typeof row.title === 'string' && safeLink(row.url) && figure(row.views) && figure(row.hour));
}

export const liveViewsApi = (database: () => Database | undefined, publicKey: string, now = Date.now) =>
  signedReportApi<LiveViews>({ table: 'live_views', valid, at: data => data.at, sent: data => data.sent }, database, publicKey, now);

export const readLiveViews = (db: Database) => readSignedReport<LiveViews>(db, 'live_views');
