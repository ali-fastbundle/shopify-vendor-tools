/*
 * Request every URL in the sitemap, and its Markdown version, and report
 * anything that does not answer 200.
 *
 *   node scripts/sitemap-check.mjs [https://watchfor.tools]
 *
 * Run it after a deploy. A cached page that reads the store uncached builds,
 * passes locally and answers 500 only in production, and an index page can
 * work while every page under it does not. About a minute, eight at a time.
 */
const base = (process.argv[2] || "https://watchfor.tools").replace(/\/$/, "");
const get = async (u) => {
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(12000), headers: { "User-Agent": "watchfor.tools sitemap check" } });
      return { status: r.status, text: await r.text() };
    } catch { await new Promise((ok) => setTimeout(ok, 400)); }
  }
  return { status: 0, text: "" };
};
const map = await get(`${base}/sitemap.xml`);
const pages = [...map.text.matchAll(/<loc>([^<]+)/g)].map((m) => base + new URL(m[1]).pathname.replace(/\/$/, ""));
if (map.status !== 200 || !pages.length) { console.log(`sitemap.xml answered ${map.status} with ${pages.length} URLs`); process.exit(1); }
const md = pages.filter((u) => /\/(tools|categories|newsletters|podcasts|communities|events|owners|blog)\/[^/]+$/.test(u)).map((u) => `${u}.md`);
const queue = [...pages, ...md];
const total = queue.length, bad = [];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (queue.length) { const u = queue.shift(); const { status } = await get(u); if (status !== 200) bad.push(`${status || "no answer"}  ${u}`); }
}));
console.log(bad.sort().join("\n"));
console.log(`${total - bad.length} of ${total} answered 200`);
process.exit(bad.length ? 1 : 0);
