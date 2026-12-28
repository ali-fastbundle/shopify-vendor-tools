/*
 * Storage layer.
 *
 * Uses Upstash Redis when UPSTASH_REDIS_REST_URL / _TOKEN are set (that is what
 * Vercel provisions for a Redis integration). Falls back to an in-process map so
 * `npm run dev` works with no env at all — that fallback is NOT durable and
 * resets on every cold start, so set the env vars before you share the URL.
 */

const memory = new Map();

/*
 * Reads made from inside a cached reader (lib/pageData.js, toolCounts and the
 * other unstable_cache callbacks) run in this context, and their Redis fetch
 * carries no `cache: "no-store"`.
 *
 * Why: while Next generates a page statically (the build, and every ISR
 * re-render on Vercel), a no-store fetch throws its "dynamic server usage"
 * error. Inside an unstable_cache callback that error is recorded on a copy of
 * the page's state, so the page is not made dynamic, and read() below caught
 * it and returned its fallback. The page was then built, and cached, from an
 * empty store: no overrides, no claims, no queue entries. Without the flag the
 * callback's own fetchCache setting already keeps the call out of Next's fetch
 * cache, so nothing is cached twice. Every other read keeps no-store, so a
 * page that reads the store directly is still rendered per request rather
 * than frozen.
 */
/* Next puts AsyncLocalStorage on globalThis on the server. It is read from
   there rather than imported from node:async_hooks because this file also
   reaches a client bundle (components/Admin.jsx through lib/tallies.js), and
   plain node (the test scripts) simply has no context, so it keeps no-store. */
const ALS = globalThis.AsyncLocalStorage;
const cachedContext = typeof ALS === "function" ? new ALS() : null;
export const inCachedRead = (fn) => (...args) => (cachedContext ? cachedContext.run(true, () => fn(...args)) : fn(...args));
const fetchCacheMode = () => (cachedContext?.getStore() ? {} : { cache: "no-store" });

/*
 * Cache tags, one per store key, cleared by every write to that key.
 *
 * Public pages read a few store keys through unstable_cache (lib/pageData.js)
 * so a crawler fetching the same tool page twenty times does not parse the
 * catalogue twenty times. The invalidation lives here, in the one place every
 * write goes through, rather than in each route: a route that forgets to clear
 * a tag would leave a page stale, and there are more than forty write paths.
 * Only the keys a page caches are listed, so a rate-limit window or a stat
 * bump costs no cache call.
 *
 * Write paths never read through the cache: Next applies a revalidation after
 * the request, so a read-modify-write on a cached value would lose an update.
 */
export const CACHED_KEYS = new Set([
  "svt:entries", "svt:overrides", "svt:claims", "svt:interest", "svt:editoruse",
  "svt:structured", "svt:media", "svt:reviews", "svt:feed", "svt:discovery", "svt:qa",
  "svt:lists", "svt:comments",
]);
export const storeTag = (key) => `store:${key}`;

async function invalidate(key) {
  if (!CACHED_KEYS.has(key)) return;
  try {
    const { revalidateTag } = await import("next/cache");
    revalidateTag(storeTag(key));
  } catch { /* outside a request (a script, a test): the cache's own window covers it */ }
}

/*
 * Vercel injects different names depending on which Marketplace provider you
 * pick. Upstash gives UPSTASH_REDIS_REST_*, the KV-compatible ones give
 * KV_REST_API_*. Accept either so you are not locked to one provider.
 */
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
export const usingRedis = Boolean(url && token);

async function redis(command) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    ...fetchCacheMode(),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}: ${await res.text()}`);
  const { result } = await res.json();
  return result;
}

export async function read(key, fallback) {
  try {
    if (!usingRedis) return memory.has(key) ? memory.get(key) : fallback;
    const raw = await redis(["GET", key]);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.error("store.read", key, e.message);
    /* Inside a cached reader a failed read must not become a cached empty
       value: throwing leaves nothing in the data cache, and an ISR re-render
       that throws keeps serving the last good page. */
    if (cachedContext?.getStore()) throw e;
    return fallback;
  }
}

/* `ttlMs` makes the key expire on its own, for anything that should not
   outlive its purpose (the rate-limit windows). The memory fallback ignores
   it: it is gone on the next cold start anyway. */
export async function write(key, value, { ttlMs = 0 } = {}) {
  if (!usingRedis) { memory.set(key, value); await invalidate(key); return value; }
  await redis(ttlMs > 0 ? ["SET", key, JSON.stringify(value), "PX", Math.ceil(ttlMs)] : ["SET", key, JSON.stringify(value)]);
  await invalidate(key);
  return value;
}

export const KEYS = {
  votes: "svt:votes",
  reviews: "svt:reviews",
  suggestions: "svt:suggestions",
  subscribers: "svt:subscribers",
  reports: "svt:reports",
  accounts: "svt:accounts",
  stats: "svt:stats",
  queries: "svt:stats:queries",
  maillog: "svt:maillog",
  entries: "svt:entries",
  dedupelog: "svt:dedupelog",
  changelog: "svt:changelog",
  /* Dismissals live beside the log rather than in it: the log is a capped
     append-only list and rewriting a row inside it would mean reading and
     rewriting all 500. */
  changesSeen: "svt:changes:seen",
  /* When each admin last opened the inbox, so "since your last visit" means
     something. Per admin, because two editors do not share an attention span. */
  adminSeen: "svt:admin:seen",
  /* What the monitor has written, and what it replaced, so Undo is exact. */
  changesApplied: "svt:changes:applied",
  /* Which findings have become public feed entries. Independent of applied and
     of dismissed, because one finding can rightly be both published and
     applied: the feed records that it happened, the listing says what is true
     now. */
  changesPublished: "svt:changes:published",
  /* Findings whose listing was rewritten with AI, and what each rewrite
     replaced, so Undo puts back exactly what was there. */
  changesRewritten: "svt:changes:rewritten",
  /* Findings whose listing an editor changed by hand: through the edit form
     opened from the finding (via "form", with the fields saved), or anywhere
     else and recorded with "Edited by hand" (via "hand"). A destination like
     the three above, so Resolve accepts it. */
  changesEdited: "svt:changes:edited",
  /* Overrides a file marker cleared (lib/overrideClears.js): what, why, when. */
  overridesCleared: "svt:overrides:cleared",
  /* Every AI rewrite saved or undone, with the finding that prompted it, the
     model's proposal, what was actually saved and by whom. Capped, newest
     first. A bad edit is traceable to its source from here. */
  rewriteLog: "svt:rewritelog",
  /* Findings an editor marked as the monitor being mistaken, with the
     snapshot pair that produced each and the reason. Capped, newest first.
     Distinct from dismissed: dismissed means not worth acting on, this means
     the monitor read the page wrong. Fed back into the compare prompt. */
  monitorErrors: "svt:monitor_errors",
  /* Every question asked of the directory (lib/matchLog.js): the words, what
     came back by section, the gap the model named, which path answered. No
     address, IP or session. Newest 1,000. */
  matchLog: "svt:match:log",
  /* Findings an editor dismissed or marked wrong, by what they say rather
     than by row id (findingPrint in lib/monitor.js), so the weekly run does
     not raise the same one again when the model rewords a page it already
     read. Capped at the newest 2,000. */
  monitorDeclined: "svt:monitor:declined",
  /* The before/after snapshot pair behind each run's findings, keyed by a hash
     of the pair, so a finding marked wrong carries the evidence it came from
     and is never reported again from the same pair. Pruned to the newest 300. */
  monitorPairs: "svt:monitor:pairs",
  /* What the following run found about each finding: the new state read again
     (confirmed) or not (not-repeated). Confidence 0.9 means this said so. */
  changesVerified: "svt:changes:verified",
  /* When each scheduled endpoint last fired, and how. */
  cronLast: "svt:cron:last",
  /* Per-item subscriptions on newsletters and events: confirmed addresses
     only, what the daily run last saw, and digests not yet delivered. */
  follows: "svt:follows",
  followState: "svt:follows:state",
  followQueue: "svt:follows:queue",
  /* The monthly events digest: the month each form last went out
     (lib/eventDigest.js). */
  eventDigest: "svt:events:digest",
  /* The monthly event refresh (lib/eventRefresh.js): what each event's page
     last said and how each fetch went, and the findings waiting for a person. */
  eventRefresh: "svt:events:refresh",
  eventFindings: "svt:events:findings",
  /* Mentions of listed domains on free sources (lib/mentions.js): the items,
     each with its status, and when each domain was last searched. */
  mentions: "svt:mentions",
  /* Feeds and changelogs found per listing (lib/feedDiscovery.js): where,
     how, whether it is alive, and what the monitor has read of it. */
  feeds: "svt:feeds",
};

/*
 * Several commands, one round trip. Upstash exposes this at /pipeline; the
 * memory fallback just runs them in order.
 */
async function pipeline(commands) {
  if (!commands.length) return [];
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    ...fetchCacheMode(),
  });
  if (!res.ok) throw new Error(`Redis pipeline ${res.status}: ${await res.text()}`);
  return res.json();
}

/*
 * Directory counters live in one hash, incremented with HINCRBY rather than
 * read-modify-written, so two instances counting at once cannot lose each
 * other's increments. The whole batch is a single request.
 *
 * Queries are a capped list beside it — a list is the right shape for "the last
 * 50 of something", and LTRIM keeps it that size without a read.
 */
export async function bumpStats(fields = {}, queries = []) {
  const entries = Object.entries(fields).filter(([, n]) => Number.isFinite(n) && n > 0);
  if (!entries.length && !queries.length) return;
  try {
    if (!usingRedis) {
      const stats = memory.get(KEYS.stats) || {};
      for (const [f, n] of entries) stats[f] = (stats[f] || 0) + n;
      memory.set(KEYS.stats, stats);
      if (queries.length) {
        memory.set(KEYS.queries, [...queries.slice().reverse(), ...(memory.get(KEYS.queries) || [])].slice(0, 50));
      }
      return;
    }
    const cmds = entries.map(([f, n]) => ["HINCRBY", KEYS.stats, f, n]);
    if (queries.length) {
      cmds.push(["LPUSH", KEYS.queries, ...queries]);
      cmds.push(["LTRIM", KEYS.queries, 0, 49]);
    }
    await pipeline(cmds);
  } catch (e) {
    console.error("store.bumpStats", e.message);
  }
}

/*
 * The mail audit trail. A capped list, newest first: LPUSH then LTRIM keeps it
 * at 500 without a read, and without two instances racing to rewrite an array.
 *
 * Every attempt lands here, successful or not. Delivery that fails silently is
 * the failure mode this whole mechanism exists to end, so the log is not a
 * debugging aid to switch on later — it is part of sending.
 */
const MAILLOG_MAX = 500;

export async function pushMailLog(entries = []) {
  const rows = entries.filter(Boolean).map((e) => JSON.stringify(e));
  if (!rows.length) return;
  try {
    if (!usingRedis) {
      memory.set(KEYS.maillog, [...rows.slice().reverse(), ...(memory.get(KEYS.maillog) || [])].slice(0, MAILLOG_MAX));
      return;
    }
    await pipeline([
      ["LPUSH", KEYS.maillog, ...rows],
      ["LTRIM", KEYS.maillog, 0, MAILLOG_MAX - 1],
    ]);
  } catch (e) {
    // Never throws: failing to record a send must not fail the send.
    console.error("store.pushMailLog", e.message);
  }
}

export async function readMailLog(limit = 100) {
  try {
    const raw = !usingRedis
      ? (memory.get(KEYS.maillog) || []).slice(0, limit)
      : (await pipeline([["LRANGE", KEYS.maillog, 0, limit - 1]]))[0]?.result || [];
    return raw.map((r) => { try { return JSON.parse(r); } catch { return null; } }).filter(Boolean);
  } catch (e) {
    console.error("store.readMailLog", e.message);
    return [];
  }
}

/*
 * A capped newest-first list, the same shape as the mail log above and for the
 * same reason: LPUSH then LTRIM keeps it bounded without a read, and without
 * two instances racing to rewrite an array.
 *
 * Used for the suggestion dedup log, where the question is always "why did
 * this get merged into that" and the answer has to survive long enough to be
 * asked. Never throws: failing to record a decision must not fail the request
 * that made it.
 */
export async function pushCapped(key, entries = [], max = 200) {
  const rows = entries.filter(Boolean).map((e) => JSON.stringify(e));
  if (!rows.length) return;
  try {
    if (!usingRedis) {
      memory.set(key, [...rows.slice().reverse(), ...(memory.get(key) || [])].slice(0, max));
      return;
    }
    await pipeline([["LPUSH", key, ...rows], ["LTRIM", key, 0, max - 1]]);
    await invalidate(key);
  } catch (e) {
    console.error("store.pushCapped", key, e.message);
  }
}

export async function readCapped(key, limit = 100) {
  try {
    const raw = !usingRedis
      ? (memory.get(key) || []).slice(0, limit)
      : (await pipeline([["LRANGE", key, 0, limit - 1]]))[0]?.result || [];
    return raw.map((r) => { try { return JSON.parse(r); } catch { return null; } }).filter(Boolean);
  } catch (e) {
    console.error("store.readCapped", key, e.message);
    return [];
  }
}

/*
 * Delete a key outright.
 *
 * Writing an empty value and deleting the key are not the same thing. An
 * override's absence means "whatever the file says" and an empty string pins it
 * to nothing (invariant 32), and the same distinction matters wherever a
 * default is read through a missing key. The housekeeping actions in
 * lib/inventory.js want the key gone.
 */
export async function del(key) {
  try {
    if (!usingRedis) { memory.delete(key); await invalidate(key); return true; }
    await redis(["DEL", key]);
    await invalidate(key);
    return true;
  } catch (e) {
    console.error("store.del", key, e.message);
    return false;
  }
}

/*
 * Replace a capped list's contents wholesale.
 *
 * The lists here are append-only by design: LPUSH then LTRIM keeps them bounded
 * without a read and without two writers racing. That is right for writing and
 * useless for removing one row out of the middle, which is what deleting a
 * single mail-log entry is. So this is the deliberate exception, and it is
 * read-modify-write: it is only ever called by a person pressing a button in
 * /admin, never on a request path, so there is nothing to race with.
 *
 * Newest first, matching the order readCapped returns.
 */
export async function writeCapped(key, rows = [], max = 500) {
  const kept = rows.filter(Boolean).slice(0, max).map((e) => JSON.stringify(e));
  try {
    if (!usingRedis) { memory.set(key, kept); return kept.length; }
    /* LPUSH prepends, so pushing the reverse leaves the list newest-first. */
    const cmds = [["DEL", key]];
    if (kept.length) cmds.push(["LPUSH", key, ...kept.slice().reverse()]);
    await pipeline(cmds);
    await invalidate(key);
    return kept.length;
  } catch (e) {
    console.error("store.writeCapped", key, e.message);
    return -1;
  }
}

/**
 * A real round trip, for the admin health strip.
 *
 * `read()` swallows its errors on purpose, which is right for a page that
 * should degrade rather than 500, and useless for answering "is the store
 * actually reachable". This one reports the failure instead of hiding it.
 */
export async function ping() {
  if (!usingRedis) {
    return { ok: true, store: "memory", note: "No UPSTASH_* or KV_* env, so this is the in-process fallback. It forgets everything on a cold start." };
  }
  const started = Date.now();
  try {
    await redis(["PING"]);
    return { ok: true, store: "redis", ms: Date.now() - started };
  } catch (e) {
    return { ok: false, store: "redis", ms: Date.now() - started, error: String(e.message).slice(0, 160) };
  }
}

/** Counters and recent queries, shaped for the admin console. */
export async function readStats() {
  try {
    if (!usingRedis) {
      return { fields: memory.get(KEYS.stats) || {}, queries: memory.get(KEYS.queries) || [] };
    }
    const [hash, list] = await pipeline([
      ["HGETALL", KEYS.stats],
      ["LRANGE", KEYS.queries, 0, 49],
    ]);
    // HGETALL comes back as a flat [field, value, field, value, ...] array.
    const flat = hash?.result || [];
    const fields = {};
    for (let i = 0; i < flat.length; i += 2) fields[flat[i]] = Number(flat[i + 1]) || 0;
    return { fields, queries: list?.result || [] };
  } catch (e) {
    console.error("store.readStats", e.message);
    return { fields: {}, queries: [] };
  }
}

