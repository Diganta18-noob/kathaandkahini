type Store = { get(key: string): Promise<unknown>; set(key: string, value: unknown, options: { ttl: number }): Promise<void>; delete(key: string): Promise<void> };
type Copy<T> = { value: T; at: number };
const DAY = 86_400;

/**
 * Keeps an answer beside the website, so nobody waits for the database.
 * `get` serves the copy at once. After `fresh` seconds it also renews it, once the visitor has the answer. After `limit` seconds the copy is not shown.
 * `renew` puts the newest answer in place as soon as something changes. Failures and empty answers are never kept.
 */
export const keeper = (store: () => Store, later: (task: () => Promise<void>) => void, now = Date.now) =>
  <T>(key: string, read: () => Promise<T>, { fresh = 300, limit = DAY } = {}) => {
    async function fetchNew() {
      const value = await read();
      if (value != null) await store().set(key, { value, at: now() }, { ttl: limit }).catch(() => {});
      return value;
    }
    /** When the database cannot be read, the old copy goes, so an outdated answer never stays. */
    async function renew() {
      await fetchNew().catch(() => store().delete(key).catch(() => {}));
    }
    async function get(): Promise<T> {
      const copy = await store().get(key).catch(() => undefined) as Copy<T> | null | undefined;
      const age = copy ? (now() - copy.at) / 1000 : Infinity;
      if (!copy || age > limit) return fetchNew();
      if (age > fresh) later(async () => { await fetchNew().catch(() => {}); });
      return copy.value;
    }
    return { get, renew };
  };
