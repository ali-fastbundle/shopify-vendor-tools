/*
 * A page with `export const revalidate` may read the store only through a
 * cached reader (CLAUDE.md, Page caching and CPU). A raw read is a no-store
 * fetch: the page turns dynamic at run time and answers 500, with no build
 * error and nothing to see locally, where there is no Redis.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = join(d, e.name);
  return e.isDirectory() ? (e.name === "api" ? [] : walk(p)) : /^page\.jsx?$/.test(e.name) ? [p] : [];
});
/* Functions that reach the store without a cache. */
const RAW = ["listedEntity", "isListedId", "isVotableId", "catalogueTools", "getClaims", "getOverrides", "read",
  "mergedTools", "mergedNewsletters", "mergedEvents", "mergedPodcasts", "mergedCommunities", "readLists", "readQA", "feedEntries"];

let failed = 0;
const pages = walk("app").filter((p) => /export const revalidate\s*=/.test(readFileSync(p, "utf8")));
if (pages.length < 10) { failed++; console.log(`  FAIL  expected ten or more cached pages, found ${pages.length}`); }
for (const p of pages) {
  const src = readFileSync(p, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^import .*$/gm, "");
  const hits = RAW.filter((f) => new RegExp(`(?<![\\w.])${f}\\(`).test(src));
  if (hits.length) failed++;
  console.log(`  ${hits.length ? "FAIL" : "ok  "}  ${p}${hits.length ? `  calls ${hits.join(", ")}` : ""}`);
}
console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
