import type { Report } from '../app/admin/youtube/format.ts';
import { CLOCK, empty, signed, type Database } from './workflow-api.ts';

const LIMIT = 1_500_000; // One D1 row holds 2 MB.

function valid(data: Report) {
  return data?.kind === 'youtube-report' && Number.isSafeInteger(data.at) && typeof data.channel?.views === 'number'
    && Array.isArray(data.days) && Array.isArray(data.findings) && Array.isArray(data.videos)
    && data.videos.every(video => /^[\w-]{11}$/.test(video?.id));
}

/** Receives the hourly analysis from Oracle. There is no GET: only the signed-in studio pages read it. */
export function youtubeReportApi(database: () => Database | undefined, publicKey: string, now = Date.now) {
  return {
    async POST(request: Request) {
      const body = await request.text();
      if (body.length > LIMIT) return empty(413);
      let data: Report;
      try {
        if (!signed(body, request.headers.get('x-signature') ?? '', publicKey)) return empty(403);
        data = JSON.parse(body);
      } catch {
        return empty(400);
      }
      if (!valid(data)) return empty(400);
      if (Math.abs(now() - data.at * 1000) > CLOCK) return empty(403);
      try {
        const db = database()!;
        await db.prepare(`CREATE TABLE IF NOT EXISTS youtube_report (
          id INTEGER PRIMARY KEY CHECK (id = 1), report TEXT NOT NULL, updated_at INTEGER NOT NULL)`).run();
        await db.prepare(`INSERT INTO youtube_report (id, report, updated_at) VALUES (1, ?, ?)
          ON CONFLICT (id) DO UPDATE SET report = excluded.report, updated_at = excluded.updated_at
          WHERE excluded.updated_at >= youtube_report.updated_at`).bind(body, data.at).run();
        return empty(204);
      } catch {
        return empty(503);
      }
    },
  };
}

/** The latest analysis, or null before the first one arrives. Throws when the database cannot be reached. */
export async function readReport(db: Database): Promise<Report | null> {
  const { results: tables } = await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='youtube_report'").all();
  if (!tables.length) return null;
  const { results: [row] } = await db.prepare('SELECT report FROM youtube_report').all<{ report: string }>();
  return row ? JSON.parse(row.report) : null;
}
