import { CLOCK, empty, signed, type Database } from './workflow-api.ts';

const LIMIT = 1_500_000; // One D1 row holds 2 MB.
type Kind<T> = { table: 'youtube_report' | 'platform_report' | 'live_views'; valid: (data: T) => boolean; at: (data: T) => number; sent: (data: T) => number };

/** Receives a report signed by Oracle and keeps the newest one. There is no GET: only the signed-in studio pages read it. */
export function signedReportApi<T>(kind: Kind<T>, database: () => Database | undefined, publicKey: string, now = Date.now) {
  return {
    async POST(request: Request) {
      const body = await request.text();
      if (body.length > LIMIT) return empty(413);
      let data: T;
      try {
        if (!signed(body, request.headers.get('x-signature') ?? '', publicKey)) return empty(403);
        data = JSON.parse(body);
      } catch {
        return empty(400);
      }
      if (!kind.valid(data)) return empty(400);
      if (Math.abs(now() - kind.sent(data) * 1000) > CLOCK) return empty(403);
      try {
        const db = database()!;
        await db.prepare(`CREATE TABLE IF NOT EXISTS ${kind.table} (
          id INTEGER PRIMARY KEY CHECK (id = 1), report TEXT NOT NULL, updated_at INTEGER NOT NULL)`).run();
        await db.prepare(`INSERT INTO ${kind.table} (id, report, updated_at) VALUES (1, ?, ?)
          ON CONFLICT (id) DO UPDATE SET report = excluded.report, updated_at = excluded.updated_at
          WHERE excluded.updated_at >= ${kind.table}.updated_at`).bind(body, kind.at(data)).run();
        return empty(204);
      } catch {
        return empty(503);
      }
    },
  };
}

/** The latest report, or null before the first one arrives. Throws when the database cannot be reached. */
export async function readSignedReport<T>(db: Database, table: Kind<T>['table']): Promise<T | null> {
  try {
    const { results: [row] } = await db.prepare(`SELECT report FROM ${table}`).all<{ report: string }>();
    return row ? JSON.parse(row.report) : null;
  } catch (error) {
    const { results: tables } = await db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='${table}'`).all();
    if (!tables.length) return null;
    throw error;
  }
}
