/**
 * Minimal in-memory TTL cache. Not distributed/persistent — sufficient for
 * de-duplicating repeated Nominatim lookups within a single server process,
 * as required by the Nominatim usage policy's caching expectation.
 */
export function createTtlCache({ ttlMs, maxEntries = 500 }) {
  const store = new Map();

  const get = (key) => {
    const entry = store.get(key);
    if (!entry) return undefined;

    if (Date.now() > entry.expiresAt) {
      store.delete(key);
      return undefined;
    }

    return entry.value;
  };

  const set = (key, value) => {
    if (store.size >= maxEntries) {
      const oldestKey = store.keys().next().value;
      store.delete(oldestKey);
    }
    store.set(key, { value, expiresAt: Date.now() + ttlMs });
  };

  const clear = () => store.clear();

  return { get, set, clear };
}
