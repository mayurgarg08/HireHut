import ApiCache from "../../models/ApiCache.js";

const memory = new Map(); // key -> { data, fetchedAt }
const inFlight = new Map(); // key -> Promise, so concurrent requests share one fetch

const HOUR = 60 * 60 * 1000;
export const hours = (n) => n * HOUR;
const FAILURE_BACKOFF = 30 * 60 * 1000;

// Returns cached data while fresh; otherwise fetches, stores and returns it.
// If the fetch fails, falls back to stale data (or [] if there is none).
export const cached = async (key, ttlMs, fetcher) => {
  let entry = memory.get(key);
  if (!entry) {
    try {
      const doc = await ApiCache.findOne({ key }).lean();
      // Ignore cached empty results so a newly added key takes effect immediately
      if (doc && !(Array.isArray(doc.data) && doc.data.length === 0)) {
        entry = { data: doc.data, fetchedAt: new Date(doc.fetchedAt).getTime() };
        memory.set(key, entry);
      }
    } catch (err) {
      console.error(`Cache read failed for ${key}:`, err.message);
    }
  }

  if (entry && Date.now() - entry.fetchedAt < ttlMs) return entry.data;

  if (!inFlight.has(key)) {
    inFlight.set(
      key,
      (async () => {
        try {
          const data = await fetcher();
          const fresh = { data, fetchedAt: Date.now() };
          memory.set(key, fresh);
          // Only persist real results; an empty answer is retried after the next restart
          if (Array.isArray(data) && data.length === 0) return data;
          ApiCache.updateOne(
            { key },
            { data, fetchedAt: new Date(fresh.fetchedAt) },
            { upsert: true }
          ).catch((err) => console.error(`Cache write failed for ${key}:`, err.message));
          return data;
        } finally {
          inFlight.delete(key);
        }
      })()
    );
  }

  try {
    return await inFlight.get(key);
  } catch (err) {
    const detail = err.response?.data?.error || err.response?.data?.message || "";
    if (err.disabled) {
      if (!entry) console.warn(`ℹ ${err.message}`);
    } else {
      console.error(`❌ ${key} failed: ${err.response?.status || ""} ${err.message} ${typeof detail === "string" ? detail : ""}`);
    }
    // Back off: don't retry a failing source (bad key, quota exceeded…) on every page view
    const fallback = entry?.data || [];
    memory.set(key, { data: fallback, fetchedAt: Date.now() - ttlMs + Math.min(ttlMs, FAILURE_BACKOFF) });
    return fallback;
  }
};

// Run several source fetches; one failing source never breaks the rest.
export const collect = async (promises) => {
  const results = await Promise.allSettled(promises);
  return results.flatMap((r) => (r.status === "fulfilled" && Array.isArray(r.value) ? r.value : []));
};

// The visitor's IP and browser, for APIs that require them (Render sits behind a proxy)
export const visitorOf = (req) => ({
  ip: String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim(),
  userAgent: req.headers["user-agent"],
});

// Drop duplicates of the same posting listed by several sources
export const dedupe = (items, keyOf) => {
  const seen = new Set();
  return items.filter((item) => {
    const key = keyOf(item).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
