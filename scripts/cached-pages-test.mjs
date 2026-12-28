/*
 * A page with `export const revalidate` may read the store only through a
 * cached reader (CLAUDE.md, Page caching and CPU). A raw read is a no-store
 * fetch: the page turns dynamic at run time and answers 500, with no build
 * error and nothing to see locally, where there is no Redis.
 *
 * Approved, never forbidden. The first version listed the functions a page
 * may not call. It missed readComments, and every blog post answered 500 for
 * five more days. So everything a cached page awaits must be a function of its
 * own or come from a module below, and a new reader fails until it is one.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = join(d, e.name);
  return e.isDirectory() ? (e.name === "api" ? [] : walk(p)) : /^page\.jsx?$/.test(e.name) ? [p] : [];
});
/* Modules whose async functions are cached, or read nothing. */
const CACHED = new Set(["@/lib/pageData", "@/lib/toolCountStore", "@/lib/ownerCountStore", "@/lib/listsSection", "@/lib/rivalsData", "@/lib/ogCard"]);
/* A store read is wrong in a cached page whether or not it is awaited there. */
const RAW = ["listedEntity", "isListedId", "isVotableId", "catalogueTools", "getClaims", "getOverrides", "read", "readComments",
  "mergedTools", "mergedNewsletters", "mergedEvents", "mergedPodcasts", "mergedCommunities", "readLists", "readQA", "feedEntries"];

let failed = 0;
const say = (good, text) => { if (!good) failed++; console.log(`  ${good ? "ok  " : "FAIL"}  ${text}`); };
const pages = walk("app").filter((p) => /export const revalidate\s*=/.test(readFileSync(p, "utf8")));
say(pages.length >= 10, `${pages.length} cached pages found`);
for (const p of pages) {
  const src = readFileSync(p, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const from = {};
  for (const m of src.matchAll(/^import\s+([^;]+?)\s+from\s+"([^"]+)"/gm)) {
    for (const n of m[1].replace(/[{}]/g, ",").split(",")) { const name = n.trim().split(/\s+as\s+/).pop(); if (name) from[name] = m[2]; }
  }
  const body = src.replace(/^import .*$/gm, "");
  const calls = [...new Set([...body.matchAll(/(?<![\w.])([A-Za-z_$][\w$]*)\(/g)].map((m) => m[1]))];
  const awaited = [...new Set([...body.matchAll(/await\s+(?:\(\s*await\s+)?([A-Za-z_$][\w$]*)\(/g)].map((m) => m[1]))];
  const bad = [...new Set([
    ...calls.filter((f) => RAW.includes(f)),
    ...awaited.filter((f) => from[f] && !CACHED.has(from[f])),
    ...(/await\s+import\(/.test(body) ? ["a dynamic import"] : []),
  ])];
  say(!bad.length, `${p}${bad.length ? `  reads through ${bad.join(", ")}` : ""}`);
}

/* The approved modules must earn it: every store read in them goes through inCachedRead. */
for (const f of ["lib/toolCountStore.js", "lib/ownerCountStore.js", "lib/listsSection.js", "lib/pageData.js"]) {
  say(/inCachedRead/.test(readFileSync(f, "utf8")), `${f} reads through inCachedRead`);
}
const rivals = readFileSync("lib/rivalsData.js", "utf8");
say(/pageData"/.test(rivals) && !/from "\.\/(store|listings|entries)"/.test(rivals), "lib/rivalsData.js reads through lib/pageData.js");

console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
