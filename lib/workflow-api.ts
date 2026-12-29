import { createPublicKey, verify } from 'node:crypto';
import { parseEpisode } from '../app/making/workflow.ts';

type Statement = {
  bind(...values: (string | number)[]): Statement;
  run(): Promise<unknown>;
  all<T>(): Promise<{ results: T[] }>;
};
export type Database = { prepare(sql: string): Statement };

export const empty = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export const CLOCK = 5 * 60_000;

export function signed(body: string, signature: string, publicKey: string) {
  const key = createPublicKey({ key: Buffer.from(publicKey, 'base64'), format: 'der', type: 'spki' });
  return verify(null, Buffer.from(body), key, Buffer.from(signature, 'base64'));
}

type WorkflowRow = { episode: string; updated_at: number };
/** Throws before Oracle's first update, because there is no table yet. */
export const readWorkflow = async (db: Database) =>
  (await db.prepare('SELECT episode, updated_at FROM workflow_status').all<WorkflowRow>()).results[0] ?? null;

/** Oracle signs each update with a private key that never leaves it. `publicKey` can only check signatures, so it is safe in public code. */
export function workflowApi(database: () => Database | undefined, publicKey: string, now = Date.now, latest = () => readWorkflow(database()!)) {
  return {
    async GET() {
      try {
        // Before Oracle's first update there is no table yet, which reads as unavailable.
        const row = await latest();
        return Response.json({ episode: row ? JSON.parse(row.episode) : null, updated: row?.updated_at ?? null, now: now() },
          // Every visitor shares one answer for three seconds, so a busy page does not reach the database.
          { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=3' } });
      } catch {
        return empty(503);
      }
    },

    async POST(request: Request) {
      const body = await request.text();
      if (body.length > 500) return empty(413);
      let data;
      try {
        if (!signed(body, request.headers.get('x-signature') ?? '', publicKey)) return empty(403);
        data = JSON.parse(body);
      } catch {
        return empty(400);
      }
      const episode = parseEpisode(data?.episode), sentAt = data?.at * 1000;
      if (episode === undefined || !Number.isSafeInteger(sentAt)) return empty(400);
      // An old update sent again must not change the page.
      if (Math.abs(now() - sentAt) > CLOCK) return empty(403);
      try {
        const db = database()!;
        await db.prepare(`CREATE TABLE IF NOT EXISTS workflow_status (
          id INTEGER PRIMARY KEY CHECK (id = 1), episode TEXT NOT NULL, updated_at INTEGER NOT NULL)`).run();
        await db.prepare(`INSERT INTO workflow_status (id, episode, updated_at) VALUES (1, ?, ?)
          ON CONFLICT (id) DO UPDATE SET episode = excluded.episode, updated_at = excluded.updated_at
          WHERE excluded.updated_at >= workflow_status.updated_at`)
          .bind(JSON.stringify(episode), sentAt).run();
        return empty(204);
      } catch {
        return empty(503);
      }
    },
  };
}
