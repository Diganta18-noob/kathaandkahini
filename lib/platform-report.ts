import { PLATFORMS, type PlatformReport } from '../app/admin/analytics/format.ts';
import { readSignedReport, signedReportApi } from './signed-report.ts';
import type { Database } from './workflow-api.ts';

const HOSTS = ['www.youtube.com', 'www.instagram.com', 'www.facebook.com'];
export function safeLink(url: unknown) {
  try {
    const link = new URL(String(url));
    return link.protocol === 'https:' && HOSTS.includes(link.hostname);
  } catch {
    return false;
  }
}

/** Pictures come only from Meta's own picture servers. */
function safeCover(url: unknown) {
  if (url == null) return true;
  try {
    const link = new URL(String(url));
    return link.protocol === 'https:' && ['.cdninstagram.com', '.fbcdn.net'].some(host => link.hostname.endsWith(host));
  } catch {
    return false;
  }
}

function valid(data: PlatformReport) {
  return data?.kind === 'platform-report' && Number.isSafeInteger(data.at) && Number.isSafeInteger(data.from) && Number.isSafeInteger(data.sent)
    && Array.isArray(data.platforms) && data.platforms.every(item => item?.platform in PLATFORMS)
    && Array.isArray(data.videos) && data.videos.every(video => video?.platform in PLATFORMS && /^[\w-]{1,40}$/.test(video.id) && safeLink(video.url) && safeCover(video.cover))
    && Array.isArray(data.reports) && Array.isArray(data.recommendations) && [data.daily, data.totals, data.weeks, data.comparison].every(item => item && typeof item === 'object');
}

export const platformReportApi = (database: () => Database | undefined, publicKey: string, now = Date.now) =>
  signedReportApi<PlatformReport>({ table: 'platform_report', valid, at: data => data.at, sent: data => data.sent }, database, publicKey, now);

export const readPlatformReport = (db: Database) => readSignedReport<PlatformReport>(db, 'platform_report');
