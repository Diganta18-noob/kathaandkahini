import type { Report } from '../app/admin/youtube/format.ts';
import { readSignedReport, signedReportApi } from './signed-report.ts';
import type { Database } from './workflow-api.ts';

function valid(data: Report) {
  return data?.kind === 'youtube-report' && Number.isSafeInteger(data.at) && typeof data.channel?.views === 'number'
    && Array.isArray(data.days) && Array.isArray(data.findings) && Array.isArray(data.videos)
    && data.videos.every(video => /^[\w-]{11}$/.test(video?.id));
}

export const youtubeReportApi = (database: () => Database | undefined, publicKey: string, now = Date.now) =>
  signedReportApi<Report>({ table: 'youtube_report', valid, at: data => data.at, sent: data => data.at }, database, publicKey, now);

export const readReport = (db: Database) => readSignedReport<Report>(db, 'youtube_report');
