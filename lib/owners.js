/*
 * Owners: the companies and people behind listed entries.
 *
 * An entry points at its owner with a structured reference instead of free
 * text:
 *
 *   ownership: { id: "dark-ecommerce-labs", name: "Dark Ecommerce Labs, LLC",
 *                verb?: "part of", note?: "acquired from Union Works" }
 *
 * `id` is a key into OWNERS. `name` is how this entry's line shows it, which
 * may be the full legal name where the owner's own name is shorter. `verb`
 * replaces the default ("by" for a tool, "published by" for a newsletter,
 * "organized by" for an event). `note` is the one fact about this
 * relationship worth stating on the owner's page.
 *
 * Three rules carry over from invariant 32 and they hold here too:
 *  - an owner equal to the entry's own name is not information, so the
 *    entry's ownership line says nothing (it still lists its siblings, and it
 *    is still on the owner's page, as the owner's own product)
 *  - matching is on equality after normalising, never substring
 *  - nothing here is inferred: an owner is recorded only where the
 *    catalogue's own text states it
 *
 * An owner gets a page at /owners/<id> only when it controls two or more
 * published entries. A page about one entry would repeat that entry's page,
 * which is the duplicate-content problem in another shape. With one entry the
 * ownership line is plain text.
 *
 * A row may also carry `logo` (a path under /public/logos/, from the owner's
 * own site) and `domain` (whose favicon stands in for a logo; without it the
 * host of `url` is used). Neither is required: the mark falls back to
 * initials.
 *
 * `apps` (2026-11-06) is that owner's apps as its developer page listed them on
 * `appsRead`: [{ handle, name }], read from apps.shopify.com/partners/<handle>,
 * never guessed. Shown on /owners and the owner's page beside the listings,
 * because an owner that sells apps to the merchants an app developer sells to is
 * the conflict a reader needs to weigh. Refresh by reading the page again.
 *
 * `appStore` marks an owner that publishes apps on the Shopify App Store: the
 * address of its developer page there (apps.shopify.com/partners/<handle>).
 * The page renders an "App developer" badge and the link. It matters because
 * an app developer selling tools to app developers may compete with the
 * people using them. Set only from the App Store itself: the handle is read
 * off one of the owner's own app listings, and the developer page's name or
 * apps have to match what the catalogue already says about the owner. A
 * handle is never guessed from a name.
 *
 * Pure and client-safe: no catalogue imports. What an owner controls is
 * worked out in lib/ownerIndex.js, which reads the catalogues.
 */
import { isVacuousOwner } from "./tools";

export const OWNERS = [
  /* ---- shared owners: each controls two or more listings ---- */
  {
    id: "dark-ecommerce-labs", name: "Dark Ecommerce Labs", type: "Organization", url: "",
    notes: "The company behind AppJubilee and StoreCensus. AppJubilee publishes comparison pages against rival tools, so those pages and StoreCensus come from one vendor, not two independent sources.",
  },
  /* ReferralCandy's App Store listing links apps.shopify.com/partners/anafore,
     titled "Apps by ReferralCandy", which lists the ReferralCandy app (read
     2026-11-22). The privacy policy names Anafore Pte. Ltd., Singapore. */
  {
    id: "referralcandy", name: "ReferralCandy", type: "Organization", url: "https://www.referralcandy.com",
    appStore: "https://apps.shopify.com/partners/anafore",
    notes: "A referral and affiliate app for Shopify merchants, operated by Anafore Pte. Ltd. in Singapore. It also publishes a free Shopify app detector.",
  },
  {
    id: "marmeto", name: "Marmeto", type: "Organization", url: "https://marmeto.com",
    notes: "A Shopify Platinum Partner founded in 2017, and the team behind Return Prime and Recurpay. It moved from services to products in 2026 and offers a suite of partner tools. Most of them are free only to approved Marmeto partners.",
  },
  {
    id: "mantle", name: "Mantle", type: "Organization", url: "https://heymantle.com",
    notes: "An app billing and analytics platform that announced its wind-down in June 2026. It acquired SASI from Union Works, together with a separate product, App Store Analytics, which is not listed here.",
  },
  {
    id: "thesaashub", name: "TheSaaSHub", type: "Organization", url: "https://thesaashub.com",
    notes: "Builds PartnerDock, an affiliate platform for app developers, runs SaaSOri, a paid app directory for merchants, and publishes the Shopify App Founders Edition newsletter. The newsletter has covered tools listed here, so read it as a vendor writing about its own market.",
  },
  {
    id: "shopexperts", name: "ShopExperts", type: "Organization", url: "https://shopexperts.com",
    notes: "Formerly HeyCarson. It runs the ShopExperts marketplace and App Store Research, and publishes the ShopOps Weekly newsletter. The research panel and the marketplace do different jobs and do not compete with each other.",
  },
  {
    id: "beckett-oliphant", name: "Beckett Oliphant", type: "Person", url: "",
    appStore: "https://apps.shopify.com/partners/sunlight-dev",
    apps: [{ handle: "affilitrak", name: "Affilitrak Affiliate Marketing" }], appsRead: "2026-11-06", /* checked 2026-10-31: the developer of the Affilitrak app */
    notes: "A solo Shopify app developer. He publishes the Becketto Rank Tracker and Affilitrak, an affiliate app on the Shopify App Store. Anyone in the affiliate category who tracks keywords in his tracker is sharing them with a competitor.",
  },
  /* Checked 2026-11-15: partnerjam.com says it is "developed and managed by
     fellow Shopify app developers from Digismoothie" (footer "© 2026
     Digismoothie"); the Candy Rack listing names Digismoothie as developer. */
  {
    id: "digismoothie", name: "Digismoothie", type: "Organization", url: "https://www.digismoothie.com",
    appStore: "https://apps.shopify.com/partners/digismoothie",
    apps: [{ handle: "candyrack", name: "Candy Rack" }], appsRead: "2026-11-15",
    notes: "A team of Shopify app developers. It builds PartnerJam, an affiliate platform for apps, and publishes merchant apps including Candy Rack, an upsell, cross-sell and bundles app.",
  },
  {
    id: "future-commerce", name: "Future Commerce", type: "Organization", url: "https://www.futurecommerce.com",
    notes: "A commerce media and research company founded in 2016 by Phillip Jackson and Brian Lange. It publishes the Future Commerce podcast and VISIONS, and runs the VISIONS Summit.",
  },
  {
    id: "dtc-media", name: "DTC Media", type: "Organization", url: "",
    notes: "Publishes the DTC Newsletter and The DTC Podcast and runs DTC Dines dinners. The newsletter's watch note names Pilothouse, an agency, as the business behind it.",
  },
  {
    id: "avex", name: "Avex", type: "Organization", url: "https://www.avexdesigns.com",
    notes: "A Shopify agency that runs small dining and networking events for ecommerce operators.",
  },
  {
    id: "worldef", name: "WORLDEF (Incmice)", type: "Organization", url: "https://worldef.com",
    notes: "Runs ecommerce trade events in several cities under the WORLDEF name.",
  },
  {
    id: "shoptalk", name: "Shoptalk (Hyve Group)", type: "Organization", url: "https://shoptalk.com",
    notes: "Retail conferences in the US and Europe, plus luxury and grocery editions. Owned by Hyve Group.",
  },
  {
    id: "shopify", name: "Shopify", type: "Organization", url: "https://www.shopify.com",
    notes: "Shopify's own events for developers and partners, and its In Stock newsletter. This directory is not affiliated with Shopify.",
  },

  /* Checked 2026-10-30: findniche.com's terms and privacy policy name HANDHUNT
     HONGKONG LIMITED, and the Chrome Web Store verifies the Shopify Raise
     publisher as the owner of findniche.com. SellerCenter's listing already
     named it. */
  {
    id: "handhunt", name: "HANDHUNT HONGKONG LIMITED", type: "Organization", url: "https://findniche.com",
    notes: "Hong Kong company behind FindNiche, a dropshipping research site, and the tools listed here.",
  },

  /* ---- single-entry owners: a structured name, no page ---- */
  /* Checked 2026-11-06: trendtrack.io/legal/terms-of-service says the service
     is "operated by HVSCALE SERVICES - FZCO", licence 001 - 55425, IFZA
     Business Park, Dubai Digital Park, Dubai Silicon Oasis. Its mission page
     names Vincent Alonzi as CEO and co-founder. */
  { id: "hvscale", name: "HVSCALE SERVICES FZCO", type: "Organization", url: "https://www.trendtrack.io", notes: "The Dubai free zone company that runs TrendTrack, an ad and store research tool for ecommerce brands." },
  /* Checked 2026-11-06: scalingapps.co/privacy-policy says "Scaling Apps is a
     marketing consultancy operated by Boldshift LLC" and that Boldshift LLC
     "operates from Turkey". The about page names Oyku Sorgun as founder. */
  { id: "boldshift", name: "Boldshift LLC", type: "Organization", url: "https://www.scalingapps.co", notes: "The company that runs Scaling Apps, Oyku Sorgun's marketing consultancy for Shopify apps, from Turkey." },
  /* Checked 2026-10-23: honestecommerce.com links "Shopify Experts" to
     electriceye.io, and electriceye.io's footer links "Podcast" back to the
     show. */
  /* Checked 2026-11-30: eeemiami.com's footer says "HOSTED BY" Absolute Web
     and its testimonials thank Absolute Web for EEE Miami 2025; absoluteweb.com's
     own recap says it "hosted its first annual conference" on 23 Feb 2022.
     commerceconversations.com is "Presented by Absolute Web", copyright
     Absolute Web, and its homepage says "Since our establishment in 1999". */
  { id: "absolute-web", name: "Absolute Web", type: "Organization", url: "https://absoluteweb.com",
    notes: "An ecommerce agency, working since 1999, that builds and runs stores on Shopify, Magento and BigCommerce. It runs the EEE Miami conference and the Commerce Conversations events." },
  { id: "electric-eye", name: "Electric Eye", type: "Organization", url: "https://electriceye.io", notes: "Shopify agency in Columbus, Ohio, that runs the Honest Ecommerce podcast." },
  /* Checked 2026-10-23: AppstorePulse's terms name The Wide Company in
     Pierrelaye, France, with a contact address on matdesousa.com, and the
     WideBundle listing on the Shopify App Store names Mat De Sousa as its
     developer at the same address. */
  { id: "the-wide-company", name: "The Wide Company", type: "Organization", url: "",
    appStore: "https://apps.shopify.com/partners/mathieuds",
    apps: [{ handle: "widebundle", name: "Wide Bundles - Quantity Breaks" }, { handle: "widereview-carousel-reviews", name: "WideReview Reviews Testimonial" }], appsRead: "2026-11-06",
    notes: "Mat De Sousa's company, in France. It makes WideBundle, a bundle app on the Shopify App Store, and AppstorePulse. Mat De Sousa also runs The Wide Event in Paris." },
  /* Checked 2026-10-31: the developer named Omega on the App Store; its
     listings' help pages are on help.omegatheme.com, and letsmetrix.com
     carries the OmegaTheme logo and link. */
  /* Checked 2026-11-15: omegatheme.com lists apps for Shopify, Wix and
     Shopline and no themes ("Copyright 2026 © Omegatheme"). letsmetrix.com now
     shows the OmegaTheme logo only among "the teams behind these Shopify apps"
     it says trust it, and its privacy policy names Cyber Software Joint Stock
     Company, Vietnam, as operator. The tie to LetsMetrix rests on the
     2026-10-31 check above and is weaker than it was. */
  { id: "omegatheme", name: "OmegaTheme", type: "Organization", url: "https://omegatheme.com",
    notes: "A Shopify app developer that also publishes apps for Wix and Shopline, among them Omega Pixels, Synctrack, Blockify, Trustify and Pareto. No Shopify theme of its own was found on 15 November 2026.",
    appStore: "https://apps.shopify.com/partners/omegaapps",
    apps: [{ handle: "facebook-multi-pixels", name: "Omega Facebook Pixel, Meta Ads" }, { handle: "tiktok-multi-pixels", name: "Omega for your TikTok pixel" }, { handle: "instafeed-instagram-feed-1", name: "Omega InstaFeed Instagram Feed" }, { handle: "trakpilot-google-ads-tracking", name: "Omega Google Ads, GA4 & GTM" }, { handle: "twitter-multi-pixels", name: "Omega Twitter Pixel,Conversion" }, { handle: "omega-openai-ads-tracking", name: "Omega OpenAI ChatGPT Ads Pixel" }, { handle: "omega-multi-snapchat-pixels", name: "Omega - Multi Snapchat Pixels" }, { handle: "pinterest-multi-pixels", name: "Omega - Pinterest Pixels, CAPI" }, { handle: "our-team-by-omega", name: "Omega Team Showcase" }], appsRead: "2026-11-06" },
  /* Checked 2026-10-31: the developer page is named Craftshift and lists the
     three apps Rankbase's watch names. */
  { id: "craftshift", name: "Craftshift", type: "Organization", url: "", notes: "",
    appStore: "https://apps.shopify.com/partners/craftshift",
    apps: [{ handle: "rubik-variant-images", name: "Rubik Variant Images & Swatch" }, { handle: "rubik-combined-listings", name: "Rubik Combined Listings Swatch" }, { handle: "asset-export", name: "CS - Export Product Images" }, { handle: "smart-image-upload", name: "CS - Smart Bulk Image Upload" }, { handle: "bulk-delete-products", name: "CS - Bulk Delete Products" }, { handle: "octolift", name: "Octolift: AI Visibility & AEO" }], appsRead: "2026-11-06" },
  { id: "jan-ther", name: "Jan Thér", type: "Person", url: "", notes: "" },
  { id: "retail-bulletin", name: "The Retail Bulletin", type: "Organization", url: "https://www.theretailbulletin.com", notes: "Published by Retail Bulletin Events Limited (company 06136675), Bagshot, Surrey, led by managing director Karen Howard. Runs a daily UK retail newsletter and a programme of retail summits, roundtables and the People in Retail Awards." },
  /* Checked 2026-10-31: the developer of the OptiDress app. */
  { id: "arthur-renard", name: "Arthur Renard", type: "Person", url: "",
    appStore: "https://apps.shopify.com/partners/optidress",
    apps: [{ handle: "optidress", name: "OptiDress: AI Virtual Try On" }], appsRead: "2026-11-06", notes: "Publisher of luseri.com, a private individual per its legal notice. Also makes the Shopify app OptiDress (luseri.com/en/about)." },
  { id: "ok-digital", name: "OK Digital LTD", type: "Organization", url: "", notes: "Operator of shopthemedetector.com, per its privacy policy." },
  { id: "bloggle", name: "Bloggle", type: "Organization", url: "https://bloggle.app", notes: "Makes Bloggle, a blog builder app for Shopify merchants, from Maisons-Laffitte, France, per its App Store listing.",
    appStore: "https://apps.shopify.com/partners/bloggle" },
  { id: "firegroup-technology", name: "FireGroup Technology JSC", type: "Organization", url: "https://trueprofit.io", notes: "Ho Chi Minh City company behind TrueProfit, per the TrueProfit App Store listing.",
    appStore: "https://apps.shopify.com/partners/true-profit" },
  { id: "ai-systems-club", name: "AI Systems Club", type: "Organization", url: "", notes: "Store Detector's terms say it is run from New Mexico, USA, by the team behind AI Systems Club." },
  { id: "craez", name: "Craez LLC", type: "Organization", url: "", notes: "Operator of Shopblips, in Montana, USA, per its about page and terms." },
  { id: "reeves-and-sons", name: "Reeves and Sons Limited", type: "Organization", url: "https://ecommerce-platforms.com", notes: "Operator of ecommerce-platforms.com, per its footer." },
  { id: "ezfycode", name: "EzfyCode", type: "Organization", url: "https://ezfycode.com", notes: "Sells Shopify speed work and browser extensions, per its own site." },
  { id: "webcontrive", name: "WebContrive LLP", type: "Organization", url: "https://webcontrive.com", notes: "A Shopify Plus partner agency in Surat, India. It trades as Nexfal for its Shopify apps, per Nexfal's terms of service.",
    /* Checked 2026-12-29: nexfal.com links this developer page, and its terms name WebContrive LLP, trading as Nexfal. */
    appStore: "https://apps.shopify.com/partners/nexfal" },
  { id: "nexusmedia", name: "NexusMedia", type: "Organization", url: "", notes: "Maker of PickYourApp and TrackYourApp, per the disclosure on pickyourapp.com." },
  { id: "extlab", name: "Extlab", type: "Organization", url: "", notes: "Named in the footer of shopify-spy.com." },
  { id: "mehboob-shaikh", name: "Mehboob Shaikh", type: "Person", url: "", notes: "Named as founder on techleads.fyi/about." },
  { id: "deque-lab", name: "Deque Lab", type: "Organization", url: "", notes: "Operator of Alliances PRO, per its terms of service (alliances.pro/terms, checked 2026-11-13). Its about page names Nafeeur Rahman as founder and CEO." },
  { id: "convert2x", name: "Convert2x", type: "Organization", url: "https://convert2x.com", notes: "Shopify app growth agency founded by Boaz Lantsman in 2018. Prys grew out of it." },
  { id: "appdirect", name: "AppDirect", type: "Organization", url: "", notes: "" },
  { id: "builtwith-founders", name: "Andrew Rogers and Gary Brewer", type: "Person", url: "", notes: "" },
  { id: "ready-innovations", name: "Ready Innovations Inc.", type: "Organization", url: "", notes: "" },
  { id: "garner-labs", name: "Garner Labs LLC", type: "Organization", url: "", notes: "" },
  /* Checked 2026-10-30: the Shoper Spy listing names ReConvert LTD of Ramat Gan
     as developer and trader, and links upsell.com's privacy policy, which is
     ReConvert Ltd's, "registered in Israel". */
  { id: "reconvert", name: "ReConvert Ltd", type: "Organization", url: "https://upsell.com", notes: "",
    /* Checked 2026-10-31: "Upsell.com ex ReConvert", the developer of the ReConvert app. */
    appStore: "https://apps.shopify.com/partners/stilyo",
    apps: [{ handle: "reconvert-upsell-cross-sell", name: "ReConvert Post Purchase Upsell" }, { handle: "shipping-tags", name: "Shipping Tags - Shipping Rules" }], appsRead: "2026-11-06" },
  /* Organizers and publishers named in the catalogue that also publish apps.
     Each was checked on 2026-10-31 from the app's own listing, which links its
     developer page; the developer page names the company. FoxSell's developer
     account is epsi technologies OU, the developer of the FoxSell app. */
  { id: "gemcommerce", name: "GemCommerce", type: "Organization", url: "", notes: "",
    appStore: "https://apps.shopify.com/partners/getshoplaunch",
    apps: [{ handle: "gempages", name: "GemPages Landing Page Builder" }, { handle: "gemx-cro", name: "GemX: CRO & A/B Testing" }], appsRead: "2026-11-06" },
  { id: "zipchat", name: "Zipchat", type: "Organization", url: "", notes: "",
    appStore: "https://apps.shopify.com/partners/fbh-technologies-pte-ltd",
    apps: [{ handle: "zipchat", name: "Zipchat AI Chatbot & Live Chat" }], appsRead: "2026-11-06" },
  /* Corrected 2026-11-06: the developer page was recorded as partners/etech31,
     which is epsi technologies OU, whose slider app happens to use the handle
     "foxsell". FoxSell's own page is partners/smooth-code ("Apps by FoxSell"),
     reached from its app's listing, apps.shopify.com/foxsell-bundles-plus
     (Developer: FoxSell). */
  { id: "foxsell", name: "FoxSell", type: "Organization", url: "", notes: "",
    appStore: "https://apps.shopify.com/partners/smooth-code",
    apps: [{ handle: "foxsell-bundles-plus", name: "FoxSell Bundle Builder" }], appsRead: "2026-11-06" },
  { id: "shoplift", name: "Shoplift", type: "Organization", url: "", notes: "",
    appStore: "https://apps.shopify.com/partners/shoplift3",
    apps: [{ handle: "shoplift", name: "Shoplift - CRO & A/B Testing" }], appsRead: "2026-11-06" },
  { id: "autods", name: "AutoDS", type: "Organization", url: "", notes: "",
    appStore: "https://apps.shopify.com/partners/autods",
    apps: [{ handle: "autods", name: "Auto DS: AI Dropshipping & POD" }], appsRead: "2026-11-06" },
  { id: "efoli", name: "EFOLI, LLC", type: "Organization", url: "", notes: "" },
  { id: "idube", name: "Idube Pte. Ltd.", type: "Organization", url: "", notes: "" },
  /* Added 2026-11-14 on the editor's word, with this profile as the source.
     Ranksy's own site names nobody, so it is not the source here. */
  { id: "goran-culibrk", name: "Goran Culibrk", type: "Person", url: "https://www.linkedin.com/in/goranculibrk/",
    notes: "Owns Ranksy. Ranksy's own site does not name him or any company." },
  /* Added 2026-11-09. Nobody is named: search results show the site and its
     posts bylined "Talk Shop", and the site itself was not readable. */
  { id: "talk-shop", name: "Talk Shop", type: "Organization", url: "https://www.letstalkshop.com", notes: "One publisher runs the Talk Shop Discord, its daily ecommerce newsletter and a blog, plus the subreddit r/talkshopify. States it is not affiliated with Shopify." },
];

/** An owner's App Store developer page, or "" when it has none or the value is not one. */
export const appStoreOf = (o) => /^https:\/\/apps\.shopify\.com\/partners\/[a-z0-9-]+$/.test(String(o?.appStore || "")) ? o.appStore : "";

export const ownerById = (id) => OWNERS.find((o) => o.id === id) || null;

/* Equality after normalising, never substring (invariant 32). */
const bare = (v) => String(v ?? "").toLowerCase()
  .replace(/^https?:\/\//, "").replace(/^www\./, "")
  .replace(/\b(inc|llc|ltd|limited|pte|gmbh|co|corp|corporation|company)\b\.?/g, "")
  .replace(/[^a-z0-9]/g, "");

/** The key two spellings of one owner's name share (invariant 32: equality, never substring). */
export const ownerKey = (name) => bare(name);

/** The site an owner's mark is looked up on: a `domain` set by hand, else its own url's host. */
export const ownerDomain = (o) => String(o?.domain || String(o?.url || "")
  .replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0]).toLowerCase();

/** The OWNERS row a free-text name means, or null. Exact after normalising. */
export function findOwner(name) {
  const b = bare(name);
  if (!b) return null;
  return OWNERS.find((o) => bare(o.name) === b || bare(o.id) === b) || null;
}

/** A structured reference from a free-text name: a known owner, or a new one with no page. */
export function ownershipFromName(name) {
  const n = String(name || "").replace(/\s+/g, " ").trim().slice(0, 160);
  if (!n) return null;
  const o = findOwner(n);
  return { id: o ? o.id : "", name: n };
}

const DEFAULT_VERB = { tool: "by", newsletter: "published by", event: "organized by", podcast: "published by", group: "run by" };

/**
 * An entry's ownership, resolved: { id, name, verb, note, own } or null.
 *
 * Reads `ownership` first, and falls back to a legacy free-text `owner`
 * (stored overrides and published entries written before this field), so
 * nothing already in Redis loses its owner. `own` is true when the owner is
 * the entry itself, in which case the line says nothing.
 */
export function ownershipOf(entry = {}, kind = "tool") {
  const raw = entry.ownership && typeof entry.ownership === "object"
    ? entry.ownership
    : entry.owner ? ownershipFromName(entry.owner) : null;
  if (!raw || !(raw.id || raw.name)) return null;
  const known = raw.id ? ownerById(raw.id) : null;
  const name = String(raw.name || known?.name || "").trim();
  if (!name) return null;
  /*
   * A reference written in the file (it has an id) is compared with the
   * entry's name and id only. The domain check in isVacuousOwner is for free
   * text from the monitor, where "appjubilee.io" means AppJubilee; here it
   * would hide a real parent, because Elevate and Orbit live on marmeto.com
   * and Marmeto is exactly what their line should say.
   */
  const self = raw.id ? { name: entry.name, id: entry.id } : entry;
  const own = isVacuousOwner(name, self) || Boolean(known && isVacuousOwner(known.name, self));
  return {
    id: known ? known.id : "",
    name,
    verb: raw.verb || DEFAULT_VERB[kind] || "by",
    note: raw.note || "",
    own: Boolean(own),
  };
}

/** The display line for an entry's ownership, or "" (none, or its own name). */
export function ownershipLine(entry, kind = "tool") {
  const o = ownershipOf(entry, kind);
  return o && !o.own ? `${o.verb} ${o.name}` : "";
}
