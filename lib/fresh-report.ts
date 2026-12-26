import { revalidateTag, unstable_cache } from 'next/cache';
import type { Database } from './workflow-api.ts';

type Table = 'youtube_report' | 'platform_report' | 'live_views';
const SAFETY = 300; // Seconds. A new report replaces the copy at once. This only covers a missed signal.

/** Keeps the newest report beside the website, so a page does not wait for the database. Callers check the sign-in first. Failures are never kept. */
export const kept = <T>(table: Table, read: (db: Database) => Promise<T>, database: () => Database | undefined) =>
  unstable_cache(() => read(database()!), ['report', table], { tags: [table], revalidate: SAFETY });

/** Drops the kept copy as soon as Oracle's signed report is stored. */
export const renewing = (table: Table, post: (request: Request) => Promise<Response>) => async (request: Request) => {
  const response = await post(request);
  if (response.status === 204) revalidateTag(table, { expire: 0 });
  return response;
};
