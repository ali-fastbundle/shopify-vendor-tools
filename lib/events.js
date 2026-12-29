/*
 * Events.
 *
 * The fifth catalogue and the fifth shape. An event is not a tool, a
 * newsletter or a podcast with different words in it: it is judged on when it
 * is, where it is, who is actually in the room, and who is selling what to
 * whom while you are there. Most of what an app developer wants to know about a
 * conference is in that last clause, which is why `watch` matters here as much
 * as anywhere.
 *
 * Shared with every other kind, because it is the directory's editorial
 * contract: `id`, `name`, `url`, `one`, `watch`, `social`, `updated`, `draft`.
 *
 * ------------------------------------------------------------------
 *  Shape
 * ------------------------------------------------------------------
 *  id            permanent, and per series rather than per edition, so the
 *                next edition is an edit to the dates and not a new entry.
 *  name          as the organiser calls it, edition year included where the
 *                organiser includes it.
 *  organizer     who runs it.
 *  dateRaw       the date as the organiser states it. It is the label for an
 *                imprecise date, so it is never reformatted into something
 *                that looks more certain than it is.
 *  datePrecision "exact" | "month" | "season" | "year" | "unknown".
 *  startDate     YYYY-MM-DD for exact, YYYY-MM for month and season (the
 *                season's first month), YYYY for year, null for unknown.
 *  endDate       YYYY-MM-DD, exact only. Absent on a one-day event.
 *  lastHeld      optional, YYYY-MM-DD. The last edition whose date is known,
 *                for an entry whose next date is not. It is what an inferred
 *                placement is computed from, and it is always shown next to it.
 *  annual        optional. At least two consecutive yearly editions were found,
 *                or the organiser has said there will be another. Only an
 *                annual series gets an inferred date: a meetup that runs
 *                several times a year has no anniversary to infer from, and
 *                a one-off has no next edition at all.
 *  discontinued  optional. The organiser has stopped running it. Listed as
 *                past, never as unscheduled: "no date yet" and "no more
 *                dates" are different answers.
 *  launched      the first edition of the series, from the organizer's own
 *                pages: "YYYY-MM-DD", "YYYY-MM", "YYYY" or "unknown". Shown as
 *                "First held 2016". Never computed from an edition count.
 *                lib/launched.js.
 *  city, country, venue
 *  audience      who it is for, in the organiser's words.
 *  attendees     optional. The organiser's own claim, stated as one.
 *  relevance     "high" | "medium" | "low": for an app developer, checked
 *                against the event's own site rather than imported.
 *  focus         what the programme is about.
 *  url, one, watch, social, updated, draft
 *  domain        optional. The site whose favicon stands in for a logo. Set by
 *                hand, never derived from `url`, because a good share of these
 *                are listed on Eventbrite or Luma and the favicon of the
 *                ticketing platform is not the event's mark. Absent means
 *                straight to the lettermark.
 *  logo          optional path under /public/logos/, from the organiser's own
 *                site. Same chain as tools: logo, favicon, lettermark.
 *  performers    optional. [{ name, type? }] where the event's own page names
 *                its speakers or host. Never the organizer as a stand-in.
 *                Emitted as the Event schema's performer (lib/seo.js).
 *  tickets       optional. { price, currency, url, checked } where the event's
 *                own page publishes a ticket price, read on `checked`. Emitted
 *                as an Offer only for an edition still ahead and read within
 *                120 days; otherwise nothing.
 *  calendarUrl   optional. The organiser's own page listing its current events,
 *                declared by hand and never guessed. The monthly refresh
 *                (lib/eventRefresh.js) checks the event is still on it.
 *  format        optional: "in-person", "online" or "hybrid". Absent reads as
 *                in-person. An online event reaches every region of the
 *                monthly digest (lib/eventRegions.js).
 *  notes         internal research notes. Never rendered.
 *
 * There is deliberately no `status` field. Past, imminent and upcoming are a
 * function of the date and today, and a stored status is wrong from the day
 * after it is written: the spreadsheet these came from had a Status column
 * that was already wrong for six of them. `placeEvent` derives it at render.
 */

import { published } from "./drafts";
import { EVENT_COORDS as COORDS } from "./eventCoords";

export const ALL_EVENTS = [
  /* ---------------------------------------------------------------- */
  /*  Built for people who build on Shopify                            */
  /* ---------------------------------------------------------------- */
  {
    id: "dotdev",
    name: "DotDev",
    organizer: "Shopify",
    ownership: { id: "shopify", name: "Shopify" },
    dateRaw: "Next edition not announced. Last held 21 to 22 July 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-07-21",
    annual: true,
    city: "Toronto",
    country: "Canada",
    venue: "105 Princes' Blvd",
    audience: "Shopify developers, app builders and partners",
    relevance: "high",
    focus: "Shopify's developer conference",
    url: "https://dotdev.shopify.com/",
    domain: "dotdev.shopify.com",
    one: "shopify's own developer conference, attended by the platform's engineering teams",
    watch: "Tickets were $499, and the 2026 edition sold out with a waitlist. So the hard part is getting a ticket, not the price. No date for the next one yet. The site only offers a sign-up for news about it.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-13",
    notes: "2026: Jul 21-22, sold out. Third parties report a cap of six tickets per partner org and that it replaced Editions.dev; neither is on Shopify's page.",
  },
  {
    id: "the-wide-event",
    name: "The Wide Event",
    organizer: "Mat De Sousa",
    /* He runs The Wide Company (lib/owners.js), which makes WideBundle and
       AppstorePulse. The event is his, so the line names him and the owner
       page states the relationship. Checked 2026-10-23. */
    ownership: { id: "the-wide-company", name: "Mat De Sousa", verb: "organized by",
      note: "Organized by Mat De Sousa, who runs The Wide Company." },
    dateRaw: "Next edition not announced. Last held 18 May 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-05-18",
    annual: true,
    city: "Paris",
    country: "France",
    venue: "",
    audience: "Shopify merchants, app founders, agencies and developers",
    attendees: "250",
    relevance: "high",
    focus: "Shopify partner meetup",
    url: "https://www.eventbrite.fr/e/the-wide-event-2026-a-shopify-partner-event-for-merchants-and-partners-tickets-1730972929629",
    one: "a paris meetup for people who build shopify apps or sell on shopify, run by an app developer",
    watch: "Run by Mat De Sousa, whose company makes WideBundle, a bundle app, and AppstorePulse, an App Store tracker listed here. So a bundle app or a rank tracker who attends is at a competitor's event. It is announced through Eventbrite and his personal X account, so the next date is usually announced late. Held in May in 2024, 2025 and 2026, at a different venue each year.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "2024-05-27 Le Salon des Miroirs; 2025-05-12 Espace Saint Martin (200, organiser X); 2026-05-18 Kimpton St Honore (250 tickets).",
  },
  {
    id: "shop-quest",
    name: "Shop Quest",
    organizer: "FoxSell",
    dateRaw: "Next edition not announced. Last held 3 October 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-10-03",
    annual: true,
    city: "Bengaluru",
    country: "India",
    venue: "JW Marriott Bengaluru",
    audience: "Shopify developers, founders, agencies, freelancers and commerce builders",
    relevance: "high",
    focus: "Shopify developer and builder event, India",
    url: "https://foxsell.com/pages/shop-quest",
    domain: "shop-quest.com",
    one: "india's shopify builder event, for developers, agencies and app founders",
    watch: "Run by FoxSell, which sells a Shopify bundle app. A bundle app developer who attends is attending a competitor's event. The 2026 edition sold out, and no ticket price was shown.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "2026-10-03 JW Marriott (organiser page, shop-quest.com). 2025 reportedly 2025-09-27 Ritz-Carlton Bangalore, search snippet only. Sponsors included STOQ, Shopify, Tiny SEO, Zapiet, Appmaker.",
  },
  {
    id: "nexfal-freelancers-meetup",
    name: "Shopify Freelancers Meetup by Nexfal",
    organizer: "Nexfal",
    ownership: { id: "webcontrive", name: "Nexfal (WebContrive LLP)", verb: "organized by" },
    dateRaw: "Sunday 25 October 2026, 10:00 to 12:00",
    datePrecision: "exact",
    startDate: "2026-10-25",
    endDate: "2026-10-25",
    city: "Surat",
    country: "India",
    venue: "",
    audience: "Shopify freelance developers, who get first priority for seats",
    relevance: "low",
    focus: "Shopify freelancer meetup, Surat",
    url: "https://luma.com/4xug5i4e",
    domain: "nexfal.com",
    one: "a free two-hour morning meetup for shopify freelance developers in surat, run by an app developer",
    watch: "Run by Nexfal, which sells the Shopify apps Rivyo, Wishlist Club and Editly. Its partner program pays developers and agencies up to 20% commission for referrals. So the people in the room are the people Nexfal wants to sign up. Seats need the host's approval, and the address is shown only after you register.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-17",
    notes: "From the Luma event data on 2026-10-17: start_at 2026-10-25T04:30Z, end 06:30Z, Asia/Kolkata (10:00 to 12:00 local), offline, Naginawadi, Surat, Gujarat. Free, require_approval true, 5 going. Host Nexfal, website nexfal.com, instagram thenexfal. Page calls it private and invite-only. Nexfal apps and partner program (up to 20% commission, 20% lifetime affiliate) from nexfal.com and nexfal.com/pages/partner, same day. No earlier editions found on the page. domain is the organiser's own site, since the event has none.",
  },

  {
    id: "shopify-partner-town-hall",
    name: "Shopify Partner Town Hall",
    organizer: "Shopify",
    ownership: { id: "shopify", name: "Shopify" },
    dateRaw: "Thursday 5 November 2026, 10:00 to 11:00 ET",
    datePrecision: "exact",
    startDate: "2026-11-05",
    endDate: "2026-11-05",
    city: "Online",
    country: "",
    venue: "Livestream",
    format: "online",
    audience: "Shopify partners: app developers, agencies and freelancers",
    relevance: "high",
    focus: "Shopify leaders on partner priorities and on data protection and app security, with a live AMA",
    performers: [
      { name: "Atlee Clark" },
      { name: "Eytan Seidman" },
      { name: "Andrew Dunbar" },
    ],
    url: "https://www.shopify.com/webinar/partnertownhall-h2-2026",
    domain: "shopify.com",
    one: "a one-hour livestream where shopify leaders talk to partners, with a live ama",
    watch: "Shopify speaking about its own plans, so it says what Shopify wants partners to hear. The useful part for an app developer is the section on data protection and app security, which says what is changing for apps. The recording is behind a sign-up form that asks for your details. Shopify calls this the second Town Hall of 2026, but no page for the first one could be found, so the series has no public history yet.",
    social: {},
    launched: "unknown", /* the page calls this the second Partner Town Hall of 2026; no earlier edition is published (checked 2026-11-06) */
    updated: "2026-11-06",
    notes: "shopify.com/webinar/partnertownhall-h2-2026 read 2026-11-06 (link arrived via TheSaaSHub newsletter with utm parameters, stripped). Page data: 'See you on November 5.', '10:00 AM ET', start 2026-11-05T15:00Z, end 16:00Z. Livestream on Brandlive; registration form (leadSource Webinar); after the event the button reads 'Watch the recording' and opens the same form ('Check your email for the recording'). Speakers: Atlee Clark (VP of Partnerships), Eytan Seidman (VP of Product), Andrew Dunbar (Chief Information Security Officer). Topics: what Shopify is building and its priorities for partners; 'Protecting merchant data, together', what is changing in data protection and app security; live AMA. 'our second Partner Town Hall of 2026'. /webinar/partnertownhall-h1-2026, /partnertownhall, -2025 and -h2-2025 all 404. Twice a year, so not annual: no anniversary to infer from.",
  },

  {
    id: "shopify-partner-meetup-warsaw",
    name: "Shopify Partner Meetup Warsaw",
    organizer: "Shopify",
    ownership: { id: "shopify", name: "Shopify" },
    dateRaw: "Wednesday 21 October 2026, 14:00 to 17:00",
    datePrecision: "exact",
    startDate: "2026-10-21",
    endDate: "2026-10-21",
    city: "Warsaw",
    country: "Poland",
    venue: "Google Campus, Plac Konesera 10",
    audience: "Shopify partners in Warsaw",
    relevance: "high",
    focus: "Shopify partner meetup with a keynote and networking",
    url: "https://shopifypartnermeetupwarsaw.splashthat.com/",
    domain: "shopify.com",
    one: "an afternoon meetup in warsaw for shopify partners, run by shopify",
    watch: "Sign-up is a waitlist, so a place is not confirmed. The one partner talk is Synerise, on its own Shopify integration. The page gives no price and no size. Its page description still says Montréal, so the page was copied from another city's meetup.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-20",
    notes: "Splash page read 2026-10-20 in a browser. 21 Oct 2026, doors 13:30, keynote with Shopify 14:00, Synerise x Shopify Integration 14:30, break 15:15, networking 15:45, close 17:00. Google Campus, Plac Konesera 10, Warszawa. RSVP button reads Add To Waitlist. Meta description: 'Montreal's partner community is building something special' (template reuse). No year-on-year history found, so not annual.",
  },

  /* ---------------------------------------------------------------- */
  /*  Shopify merchant events with app developers in the room             */
  /* ---------------------------------------------------------------- */
  {
    id: "dtc-aperitivo",
    name: "The DTC Aperitivo",
    organizer: "Zipchat",
    dateRaw: "Wednesday 23 September 2026, 17:30 to 20:00",
    datePrecision: "exact",
    startDate: "2026-09-23",
    endDate: "2026-09-23",
    city: "London",
    country: "UK",
    venue: "The Cocktail Club Canary Wharf, 9 Cabot Square",
    audience: "Ecommerce brands, agencies, and apps and software, including Shopify app teams",
    attendees: "150",
    relevance: "medium",
    focus: "An evening drinks event during eCommerce Expo London, no talks",
    url: "https://dtcaperitivo.com/",
    domain: "dtcaperitivo.com",
    one: "a free evening drinks event in london during ecommerce expo, hosted by app and service companies",
    watch: "Run by the vendors who sell to the people in the room: Zipchat and ABsolutely host it, with Omnisend, Thrivelia, hypefill and FForder as co-hosts. It names Shopify app teams in its audience. There are no talks, so the value is who turns up. The site gives no earlier edition and does not say it will run again.",
    social: {},
    launched: "unknown", /* no earlier edition on the site (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "dtcaperitivo.com read 2026-10-23. 'Wednesday 23 September 2026', 5:30pm to 8pm, The Cocktail Club Canary Wharf, 9 Cabot Square, London E14 4EB. Free, 'Drinks and finger food are on the hosts'. Expo pass not required. RSVP, capacity 150, confirmed by email. Footer: 'Hosted by Zipchat and ABsolutely', during eCommerce Expo London 23 to 24 September 2026, ExCeL. Co-hosts Omnisend (stand E10), Thrivelia, hypefill (E12), FForder. Audience: brands, agencies, 'Apps and software (Shopify app teams, ecommerce software vendors)'. No social links for the event itself. Not annual: no past edition stated.",
  },
  {
    id: "holiday-a-list",
    name: "The Holiday A-List",
    organizer: "Shoplift",
    ownership: { id: "shoplift", name: "Shoplift" },
    dateRaw: "Tuesday 8 December 2026, 19:00 to 22:00 EST",
    datePrecision: "exact",
    startDate: "2026-12-08",
    endDate: "2026-12-08",
    city: "New York",
    country: "USA",
    venue: "Zero Bond, 0 Bond St",
    audience: "Founders, senior brand and ecommerce leaders, influencer marketers, creators and partners",
    attendees: "50 to 60",
    relevance: "medium",
    focus: "Holiday gala with audience-voted ecommerce awards",
    url: "https://luma.com/gaext4tb",
    /* "Free Standard ticket", approval required, on the Luma page read
       2026-10-23 (notes). */
    tickets: { price: 0, currency: "USD", url: "https://luma.com/gaext4tb", checked: "2026-10-23" },
    domain: "shoplift.ai",
    one: "a small new york holiday gala for brand and ecommerce leaders, with audience-voted awards, run by a shopify app",
    watch: "Run by Shoplift, which sells an A/B testing app for Shopify. The room is 50 to 60 guests, and every request needs the host's approval. An app developer gets in mainly as a sponsor, one per category, with two guest places. The 15 awards are for brands and people, voted by the audience, and none is for an app. This is the first edition, and the date has already moved once, from 11 to 8 December.",
    social: {},
    launched: "2026", /* first edition. holiday-a-list.fondfly1.chatgpt.site/: "THE 2026 FOUNDING CLASS ... the inaugural class" (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "Luma event data read again 2026-10-23: start 2026-12-09T00:00Z, end 03:00Z, America/New_York, so Tuesday 2026-12-08 19:00-22:00 EST (it was Friday 2026-12-11 18:30-21:30 on 2026-10-21; the page had said the date might move within the second week of December). Gala site (holiday-a-list.fondfly1.chatgpt.site) read 2026-10-21. Zero Bond, 0 Bond St, NYC 10012. Free Standard ticket, approval required. Host on Luma: Raynee Henderson (Raynee@Shoplift.ai). 50-60 invited guests. 15 audience-voted awards in Brands, People, Standout work, plus a Golden 'Ecommerce Leader of the Year'; self-nomination allowed; 'Sponsors receive visibility, not influence over the results.' Sponsorship is category-exclusive (wanted: creators and affiliates, subscriptions, marketing, analytics, CX, commerce, fulfillment), with two guest places. 'Founding Class of 2026', so the first edition; not annual. Shoplift (shoplift.ai): Shopify A/B testing, Shopify Plus Certified App, claims 2,000+ Plus brands. Shoplift's partner events page (snapshot October 29, 2026, read 2026-11-10) names Tie, PostPilot and OuterSignal as sponsors and DTCMVP as community partner, one per category. Not added to awards: no category an app developer can enter.",
  },
  {
    id: "shopify-meetup-dublin",
    name: "Shopify Meetup Dublin 2026",
    organizer: "Vevol Media",
    dateRaw: "Thursday 22 October 2026, 18:00 to 21:00",
    datePrecision: "exact",
    startDate: "2026-10-22",
    endDate: "2026-10-22",
    annual: true,
    city: "Dublin",
    country: "Ireland",
    venue: "Liberties Suite, Aloft Dublin City",
    audience: "Merchants, agencies, software providers and freelancers working on Shopify stores in Ireland",
    relevance: "medium",
    focus: "Evening Shopify meetup with partner talks and a panel",
    url: "https://www.eventbrite.ie/e/shopify-meetup-dublin-2026-tickets-1984486042173",
    domain: "vevolmedia.com",
    one: "an evening shopify meetup in dublin for merchants, agencies and app developers, run by an agency",
    watch: "Run by Vevol Media, a Shopify Plus agency that also builds apps and sells a theme. Growave gives the keynote as its premier partner. eDesk, ServeApps and Omniconvert give the lightning talks. One panelist runs a brand listed in Vevol Media's own portfolio. Tickets are 20 to 77 euros with no refunds.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-17",
    notes: "Eventbrite event data read 2026-10-17: 2026-10-22 18:00 to 21:00 +01:00, Liberties Suite at Aloft Dublin City, 1 Mill Street, D08 XK58. AggregateOffer EUR 20 to 77, no refunds. FAQ: for merchants, agencies, software providers and freelancers; others may be cancelled. Says it 'returns' and links last year's edition (YouTube eoB9hhq9_R4), so annual. Host Dan Nistor, co-founder and CEO. Lineup: Growave (premier partner), Shopify, Mollie, Clustie, StoreHero, IPERA, Hugh Maguire Butchers (in vevolmedia.com's project list). Giveaway by Slash Themes (BundleBox). Afterparty at The Camden. vevolmedia.com: Certified Shopify Plus Partners, Shopify apps, Noblesse theme; no separate event page.",
  },
  {
    id: "shopify-partners-north",
    name: "Shopify Partners North Dev Meetup",
    organizer: "Pimsical",
    dateRaw: "Tuesday 23rd Feb 2027 - 6pm",
    datePrecision: "exact",
    startDate: "2027-02-23",
    endDate: "2027-02-23",
    lastHeld: "2026-10-27",
    city: "Leeds",
    country: "UK",
    venue: "The Midnight Bell, Holbeck",
    audience: "Shopify developers, agencies, founders and anyone else in the ecosystem",
    relevance: "high",
    focus: "Evening meetup for Shopify developers: two talks, then drinks",
    url: "https://partnersnorthmeetup.uk/products/tuesday-23rd-feb-2027-6pm",
    calendarUrl: "https://partnersnorthmeetup.uk/collections/all",
    domain: "partnersnorthmeetup.uk",
    one: "a free evening meetup in a leeds pub for shopify developers, held a few times a year",
    watch: "The hosts sell to Shopify developers or merchants. Pimsical builds Shopify apps for stock and retail, and Hookdeck sells webhook tools to app developers. The home page also names The Support Heroes, which sells support services to app companies and is listed here. The February page named no speakers or talks on 28 December.",
    social: {},
    tickets: { price: 0, currency: "GBP", url: "https://partnersnorthmeetup.uk/products/tuesday-23rd-feb-2027-6pm", checked: "2026-12-28" },
    launched: "unknown", /* first edition not stated by the organizer; its oldest listed one is 24 September 2024 (checked 2026-12-28) */
    updated: "2026-12-28",
    notes: "partnersnorthmeetup.uk home, ticket page and product list read 2026-12-28. 23 Feb 2027, doors 18:00, two talks TBC, announcements, networking from 19:30. The Midnight Bell, 101 Water Ln, Holbeck, Leeds LS11 5QN. Ticket free. 'Always in a pub, never online.' Past: 24 Sep 2024, 28 Jan, 29 Apr, 29 Jul and 28 Oct 2025, 27 Jan, 28 Apr, 30 Jun and 27 Oct 2026. Not annual: several a year. Pimsical is the one host on every edition and its founder is the contact; co-hosts change (Evoluted, Digital Velocity, IDHL, Craft & Work, Hookdeck, The Support Heroes). Past talks came from Shopify, Zapiet, Hookdeck and Epsifund.",
  },
  {
    id: "wecanfly-flight-club",
    name: "Flight Club: E-commerce Retention Meetup",
    organizer: "wecanfly",
    dateRaw: "22 October 2026, 15:00 to 20:00",
    datePrecision: "exact",
    startDate: "2026-10-22",
    endDate: "2026-10-22",
    city: "Warsaw",
    country: "Poland",
    venue: "Mysia 3",
    audience: "Founders, CEOs, heads of ecommerce and CTOs of brands on Shopify Plus, mid-migration or on another platform",
    relevance: "medium",
    focus: "Ecommerce retention: loyalty, subscriptions, checkout and fulfilment",
    url: "https://retention.wecanflyagency.com/en-pl",
    domain: "wecanflyagency.com",
    one: "an afternoon meetup in warsaw on ecommerce retention, for merchants, run by a shopify plus agency",
    watch: "Run by wecanfly, a Shopify Plus agency, for its merchant community. The four talks are given by vendors: Shopify with wecanfly, Love Loyalty, Juo and Base.com, with Klaviyo on the panel. A loyalty or subscription app developer would watch a competitor on stage. Vendor seats are capped at about 10, cost 1,399 zł and were sold out on 19 October 2026. Merchant seats are 99 zł.",
    social: {
      linkedin: "https://www.linkedin.com/company/wecanfly-shopify",
    },
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "Organiser page read 2026-10-19 in a browser (plain fetches get a Cloudflare 429). 22/10/2026 15:00-20:00, Mysia 3, 00-496 Warszawa. Agenda: Shopify (Apsara Chidambaram) and wecanfly (Kamil Frejlich) on checkout; Love Loyalty (Marton Kosdi-Kovacs); Juo (Alina Prelicz) on subscriptions in Poland; Base.com (Wojciech Jedral) on fulfilment; panel with Love Loyalty, Juo and Klaviyo. Tickets: Merchant 99 PLN, 16 seats only; Vendor 1,399 PLN, sold out; applications company-verified. Flight Club is wecanfly's closed Shopify Plus community (flightclub.wecanfly.pl); earlier editions were Shopify Plus VIP dinners in Warsaw, Krakow, Wroclaw and Warsaw again. Several a year, no anniversary, so not annual. Footer says (c) 2026 mohi.to.",
  },
  {
    id: "successify",
    name: "Successify",
    organizer: "Pixel Kicks",
    dateRaw: "Next date not announced. Last held 15 October 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-10-15",
    city: "Manchester",
    country: "UK",
    venue: "",
    audience: "Merchants, agencies and technology partners on Shopify in Manchester and the North of England",
    relevance: "medium",
    focus: "Shopify meetup with short talks and networking",
    url: "https://www.pixelkicks.co.uk/successify/",
    domain: "pixelkicks.co.uk",
    one: "a free afternoon shopify meetup in manchester for merchants, agencies and technology partners",
    watch: "Run by Pixel Kicks, a Shopify agency in Manchester and part of the PushON Commerce Group. Most of the room is the merchants an agency wants as clients. It started in 2025 and meets a few times a year, so there is no annual date to expect. The page names no date after 15 October 2026.",
    social: {},
    launched: "2025", /* first edition. www.pixelkicks.co.uk/successify/: "Successify was launched in 2025 by Pixel Kicks" (checked 2026-10-23) */
    updated: "2026-10-17",
    notes: "Organiser page read 2026-10-17: Thursday 15 October 2026, 13:00 to 16:00, Social Refuge, Ancoats, free, Eventbrite registration (eventbrite.co.uk/e/...-tickets-1997677462065). Launched 2025, 'will continue to run throughout 2026', plans to expand into London. Past speakers it names: Shopify, DotDigital, Mark Leach, Chris Buckley, Conor Jafaari. 'Proudly part of the PushON Commerce Group' is in the site footer.",
  },
  {
    id: "merchant-inspiration-talks",
    name: "Merchant Inspiration Talks",
    organizer: "Merchant Inspiration UG",
    dateRaw: "9 September 2027",
    datePrecision: "exact",
    startDate: "2027-09-09",
    lastHeld: "2026-09-17",
    annual: true,
    city: "Berlin",
    country: "Germany",
    venue: "Festsaal Kreuzberg",
    audience: "E-commerce decision makers at Shopify brands in the DACH region, with agencies as partners",
    attendees: "About 500",
    relevance: "medium",
    focus: "DACH Shopify merchant conference",
    url: "https://merchantinspirationtalks.com/",
    domain: "merchantinspirationtalks.com",
    one: "a german-language conference for shopify merchants in the dach region",
    watch: "Mainly a merchant conference. Agencies and vendors take part as paying partners, so an app developer is there to meet buyers, not peers. The program is in German.",
    social: {},
    launched: "2019", /* first edition. merchantinspirationtalks.com/pages/uber-uns: "MIT19 Das erste Mal" (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "Absorbs the sheet's separate 'Merchant Inspiration (Registration page)' row: merchantinspiration.com/anmeldung redirects here and then 404s.",
  },
  {
    id: "shopx",
    name: "ShopX",
    organizer: "GemCommerce",
    dateRaw: "Next edition not announced. Last held 17 September 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-09-17",
    annual: true,
    city: "Ho Chi Minh City",
    country: "Vietnam",
    venue: "New World Saigon Hotel",
    audience: "Founders, operators and builders in the APAC Shopify ecosystem: merchants, agencies, apps and SaaS",
    relevance: "medium",
    focus: "APAC Shopify and AI commerce summit",
    url: "https://2026.shopxevent.com/",
    domain: "shopxevent.com",
    one: "an apac shopify summit in ho chi minh city, mostly merchants, with apps and agencies named in the audience",
    watch: "Organized by GemCommerce, the company behind the GemPages page builder. GemCommerce also sponsored the $149 delegate pass, which made the pass free. An app developer in page building is a guest at a competitor's event.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "2025 edition: 250+ operators, 18 speakers, 17 sponsors (organiser's claim). Co-organiser EFE appears only in third-party sources.",
  },

  {
    id: "nxt-commerce-summit",
    name: "NXT:Commerce Summit 2026",
    organizer: "Ask Phill",
    dateRaw: "Nov 5, 2026",
    datePrecision: "exact",
    startDate: "2026-11-05",
    annual: true,
    city: "Amsterdam",
    country: "Netherlands",
    venue: "Felix Meritis",
    audience: "Brand founders and owners, heads of ecommerce, marketers and CMOs, heads of tech and CTOs",
    relevance: "medium",
    focus: "Commerce summit for fashion, lifestyle and beauty brands",
    url: "https://nxtcommercesummit.com/",
    domain: "nxtcommercesummit.com",
    one: "an amsterdam summit for fashion, lifestyle and beauty brands, run by a shopify agency",
    watch: "Run by Ask Phill, a Shopify agency in Amsterdam, for the kind of brands it builds stores for. The site shows no ticket price, no speaker names and no sponsor names. It says 2,600+ people have attended over seven years, which is a few hundred per edition.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-15",
    notes: "2026 is the 8th edition per the site. Formerly the D2C Summit. 2024: 7 Nov, De Rode Hoed, about 400 visitors (Emerce). 2025: 7 Nov (Gorgias and Elevar event listings, both Shopify apps). askphill.com answered 429 on 2026-10-15; 'Shopify Plus partner, Platinum since 2025, fashion, lifestyle and beauty brands' is from search results quoting askphill.com/pages/about.",
  },

  /* Drafts added 2026-11-26 from the editor's list, each read on its
     organizer's own page that day. Draft until reviewed on /admin. */
  {
    id: "shopify-meetup-cee",
    name: "Shopify Meetup Central & Eastern Europe",
    organizer: "Vevol Media",
    dateRaw: "Next edition not announced. Last held 28 May 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-05-28",
    annual: true,
    city: "Bucharest",
    country: "Romania",
    venue: "Grand Hotel Bucharest (formerly InterContinental)",
    audience: "Shopify merchants, agencies, app developers and partners",
    attendees: "200+",
    relevance: "medium",
    focus: "Shopify meetup with talks, workshops and networking",
    url: "https://www.meetup.com/central-eastern-european-shopify-meetup/",
    one: "a one-day shopify meetup in bucharest for merchants, agencies and app developers",
    watch: "Run by Vevol Media, a Shopify Plus agency in Bucharest, so most of the room is the merchants an agency wants as clients. The organizer says the first edition sold out and seats are limited. No date for 2027 yet. It was held in April 2025 and May 2026. The 200+ figure is the organizer's own.",
    social: {},
    launched: "2025-04-03", /* first edition. meetup.com/central-eastern-european-shopify-meetup/events/305901557: "Join us for the first-ever Shopify Meetup Central & Eastern Europe 2025" (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "Meetup group read 2026-11-26: 168 members. 2025: Thu 3 Apr, Hotel Caro, Bucharest, tickets via Eventbrite. 2026: Thu 28 May, 08:30 to 18:30, 'Grand Hotel Bucharest (ex-Intercontinental)', 4 Bulevardul Nicolae Balcescu; '2nd edition', 'The 1st edition sold out', '200+ Shopify merchants, agencies, app developers & partners', lunch and afterparty included. Calls itself 'the biggest official Shopify Meetup in Europe', a claim not repeated here. Ticket price not on the Meetup page. vevolmedia.com: 'Certified Shopify Plus Partners', Shopify development, migration and apps.",
  },
  {
    id: "ecommerce-agency-summit-manchester",
    name: "Ecommerce Agency Summit UK 2027",
    organizer: "Ecommerce Agency Summit",
    dateRaw: "Late June 2027",
    datePrecision: "month",
    startDate: "2027-06",
    city: "Manchester",
    country: "UK",
    venue: "",
    audience: "Ecommerce agency owners and leaders",
    relevance: "medium",
    focus: "Agency summit: talks, workshops and networking",
    url: "https://www.ecommerceagencysummit.com/",
    domain: "ecommerceagencysummit.com",
    one: "a two-day summit for ecommerce agency leaders, with shopify apps among the sponsors",
    watch: "Built for agencies, and tickets are free for them. The site does not say whether an app developer can buy a ticket or what one costs. The apps it lists, such as Klaviyo, Gorgias and Rebuy, are there as sponsors. The organizer gives the month only. The 2026 UK edition was in Edinburgh in July.",
    social: {},
    launched: "unknown", /* first edition not stated on the pages read (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "ecommerceagencysummit.com read in a browser 2026-11-26 (client-rendered; plain fetch is an empty shell). 2027 list: Austin 2 and 3 March; 'Manchester UK Late June 2027'; 'Nordics Northern Europe Late August 2027'; each 'Free tickets for agencies, registration required'. 2026 editions: Austin, Sydney, Edinburgh (27 to 28 Jul 2026, ukecommerceagencysummit.eventify.io) and Seville (30 Sep 2026). Sponsors listed: Klaviyo (headline), Channable, Clearer.io, Inventory Planner, Gorgias, Athos Commerce, Dataships, Rivo, GoKwik, Shopware, Kimonix, Tapcart, Shopify, Hiro, Klar, Rebuy, Orita, Patchworks, Polar Analytics, Swap, Alia, Brij. Archive links back to Canada 2023.",
  },
  {
    id: "ecommerce-agency-summit-nordics",
    name: "Ecommerce Agency Summit Nordics 2027",
    organizer: "Ecommerce Agency Summit",
    dateRaw: "Late August 2027",
    datePrecision: "month",
    startDate: "2027-08",
    city: "",
    country: "",
    venue: "",
    audience: "Ecommerce agency owners and leaders",
    relevance: "medium",
    focus: "Agency summit: talks, workshops and networking",
    url: "https://www.ecommerceagencysummit.com/",
    domain: "ecommerceagencysummit.com",
    one: "the nordic edition of the summit for ecommerce agency leaders",
    watch: "Built for agencies, and tickets are free for them. The site does not say whether an app developer can buy a ticket or what one costs. The organizer gives the month only and says Northern Europe, with no city. It is a new location: the 2026 European edition was in Seville.",
    social: {},
    launched: "unknown", /* first Nordic edition; series start not stated on the pages read (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "Same page as the Manchester entry, read 2026-11-26: 'Nordics Northern Europe Late August 2027'. No city, so no coordinates and no region beyond Europe until one is named.",
  },
  {
    id: "miami-ecommerce-week",
    name: "Miami Ecommerce Week 2027",
    organizer: "", /* the site names no organizer (read 2026-11-30); the watch says so. Never a placeholder here: it is rendered and emitted as a name */
    dateRaw: "February 2-6, 2027",
    datePrecision: "exact",
    startDate: "2027-02-02",
    endDate: "2027-02-06",
    city: "Miami",
    country: "USA",
    venue: "Several venues, one per event",
    audience: "Brands and retailers, agencies, tech providers and investors",
    relevance: "medium",
    focus: "A week of separate ecommerce events in Miami, each with its own pass or RSVP",
    url: "https://miamiecommerceweek.com/",
    domain: "miamiecommerceweek.com",
    calendarUrl: "https://miamiecommerceweek.com/",
    one: "a week of ecommerce events in miami, built around the eee conference",
    watch: "A listing page, not one event: each event has its own host, pass and RSVP. The site names no organizer, but its social links are EEE Miami's, and EEE's host, the agency Absolute Web, also runs the closing yacht event. Three events are listed so far, all on 2 to 5 February, though the week is dated to the 6th. Tech providers are named as welcome, and most of the hosts and sponsors are vendors selling to the brands in the room.",
    social: {},
    launched: "unknown", /* its own page gives no first year. Commerce Conversations' past-events page mentions "Miami Ecommerce Week 2025" (checked 2026-11-30) */
    updated: "2026-11-30",
    notes: "miamiecommerceweek.com read 2026-11-30, one page. Title 'Miami Ecommerce Week — February 2-6, 2027'. 'This is a directory of all events happening during February 2-6, 2027 in Miami.' 'Each event requires a separate Pass or RSVP.' 'a series of events hosted by leading ecommerce tech companies, brands, and thought leaders'. Who can attend: Brands & Retailers, Agencies, Tech Providers, Investors. Events: Feb 2 'A Seat at HER Table: The Lunch Before EEE' (HER In Focus with EEE, 20 seats, by application); Feb 3 to 5 EEE Miami 2027, The Ritz-Carlton, Key Biscayne; Feb 5 Commerce Conversations at Sea 5.0 (Absolute Web), 3PM to 7:30PM. Footer social links are all eeemiami (facebook, instagram, x, linkedin ecommerce-experience-evolution-miami), so left off this entry. Nothing on the page says who runs the site.",
  },
  {
    id: "eee-miami",
    name: "EEE Miami 2027",
    organizer: "Absolute Web",
    ownership: { id: "absolute-web", name: "Absolute Web" },
    dateRaw: "February 3-5, 2027",
    datePrecision: "exact",
    startDate: "2027-02-03",
    endDate: "2027-02-05",
    annual: true,
    city: "Key Biscayne",
    country: "USA",
    venue: "The Ritz-Carlton Key Biscayne",
    audience: "Senior leaders at DTC and omnichannel brands with $25M to $500M+ in annual revenue, plus selected tech and service partners",
    attendees: "600, about 70% of them brand operators, by the organizer's count",
    relevance: "medium",
    focus: "Two days of sessions on growth, retention and AI for large ecommerce brands, with hosted meetings and a sponsor marketplace",
    url: "https://eeemiami.com/",
    domain: "eeemiami.com",
    tickets: { price: 3600, currency: "USD", url: "https://eeemiami.com/#secure-your-pass", checked: "2026-11-30" },
    one: "an annual conference in miami for leaders of large ecommerce brands, run by an agency",
    watch: "Run by Absolute Web, an ecommerce agency, so the brands in the room are also the agency's prospects. An app developer pays the Industry Partners rate, $3,600 now and rising to $4,500, against $2,500 for a brand. Most 2027 sponsors are Shopify apps, among them Rebuy, Recharge, AfterSell, Intelligems, Elevar, Stay AI, Swym and Route. The 600 attendees and the 70% share of brands are the organizer's own figures.",
    social: {
      li: "https://www.linkedin.com/company/ecommerce-experience-evolution-miami/",
      x: "https://twitter.com/eeemiami",
    },
    launched: "2022-02-23", /* absoluteweb.com recap: "On February 23rd, 2022, Absolute Web hosted its first annual conference" (checked 2026-11-30) */
    updated: "2026-11-30",
    notes: "eeemiami.com read in a browser 2026-11-30 (plain fetches get 403; its subpages show a Cloudflare check and were not read). Hero '3-5 FEBRUARY, 2027', 'THE RITZ-CARLTON KEY BISCAYNE, MIAMI'. Passes: Brands & Retailers current $2,500 (Oct 1 $2,300 to last chance $3,200); Industry Partners 'For technology companies, solution providers, agencies, investors' current $3,600 (Oct 1 $3,300 to last chance $4,500). FAQ: 'intentionally curated for brands operating at an 8–9 figure scale', 'leaders from ecommerce brands generating $25M–$500M+ in annual revenue', 'Around 70% of attendees are brand operators'. '600 Attendees vs 2,000+ Attendees'. Agenda: Wed 3 Feb welcome reception, Thu 4 Feb sessions and afterparty, Fri 5 Feb sunrise walk and workshops. 2027 sponsors linked with utm_source=eeemiami: Tie, AfterSell, Intelligems, Elevar, Stay AI, Route, Universal Ads, Absolute Web, Shoplift, Kase, TestParty, Celigo, Amazon Supply Chain, Brightpearl, Justworks, TaxCloud, TrustedSite, Alia, Swym, PostPilot, Kodif, Rebuy, Recharge. No speakers named for 2027. Past editions: 2022 to 2026 recaps linked; absoluteweb.com calls 2027 'EEE Miami VI'. Footer '© 2021-2026', 'HOSTED BY' Absolute Web. Social from the footer: linkedin, instagram, twitter.com/eeemiami. Tickets price is the Industry Partners rate, the one an app developer pays.",
  },
  {
    id: "commerce-conversations-at-sea",
    name: "Commerce Conversations at Sea 5.0",
    organizer: "Absolute Web",
    ownership: { id: "absolute-web", name: "Absolute Web" },
    dateRaw: "February 5, 2027, boarding 3:00 PM, back by 7:30 PM",
    datePrecision: "exact",
    startDate: "2027-02-05",
    annual: false,
    city: "Miami",
    country: "USA",
    venue: "A private yacht, Key Biscayne",
    audience: "Ecommerce brands only, registration subject to host approval",
    relevance: "low",
    focus: "An afternoon networking sail with talks, food and live music, at the close of Miami Ecommerce Week",
    url: "https://commerceconversations.com/upcoming-events/",
    domain: "commerceconversations.com",
    calendarUrl: "https://commerceconversations.com/upcoming-events/",
    one: "an agency's networking sail for ecommerce brands, at the end of miami ecommerce week",
    watch: "Run by Absolute Web, an ecommerce agency, as part of its Commerce Conversations series, so the guests are brands an agency wants as clients. Only brands are admitted, and the host approves each registration. An app developer gets in as a co-host: the October 2025 sail was hosted with Klaviyo, Tie and Okendo. No ticket price or co-host price is published.",
    social: {
      li: "https://www.linkedin.com/company/commerce-conversations",
    },
    launched: "2024-02-23", /* the first sail on commerceconversations.com/past-events/: "Commerce Conversations at Sea Miami, FL February 23, 2024" (checked 2026-11-30) */
    updated: "2026-11-30",
    notes: "commerceconversations.com /, /upcoming-events/, /past-events/ and /at-sea-part-four/ read 2026-11-30. Upcoming: 'Commerce Conversations at Sea is back for its fifth edition, closing out Miami Ecommerce Week aboard a private yacht.' 'exclusively for ecommerce brands', 'Boarding starts at 3:00 PM, we set sail at 4:00 PM, and we are back at the marina by 7:30 PM. Registration is subject to host approval.' RSVP luma.com/commerceconversations. Venue 'Private Yacht, Key Biscayne, Miami' from miamiecommerceweek.com. Sails: 23 Feb 2024, 11 Dec 2024 (2.0), 27 Feb 2025 (3.0, during Miami Ecommerce Week 2025), 23 Oct 2025 (4.0, hosted by Klaviyo, Tie, Okendo and Absolute Web). Not annual: irregular dates. The wider series (dinners in NYC, Las Vegas, LA, Atlanta, Scottsdale; a Shopify co-hosted suite night at Kaseya Center on 18 Dec 2026 for 16) is on the same site; only the sail recurs, so the entry is the sail. Footer: 'Copyright © 2026 Absolute Web'. Contact goes to absoluteweb.com/contact-us/.",
  },
  {
    id: "visions-summit",
    name: "VISIONS Summit 2027",
    organizer: "Future Commerce",
    ownership: { id: "future-commerce", name: "Future Commerce" },
    dateRaw: "February 10, 2027",
    datePrecision: "exact",
    startDate: "2027-02-10",
    city: "New York",
    country: "USA",
    venue: "The Museum of Modern Art, Roy and Niuta Titus Theater",
    audience: "Leaders in commerce, brand, design, agencies and marketing",
    relevance: "low",
    focus: "One day of talks and panels on culture, AI and retail, with museum tours, a bookshop and an afterparty",
    url: "https://visions.futurecommerce.com/",
    domain: "futurecommerce.com",
    calendarUrl: "https://visions.futurecommerce.com/",
    tickets: { price: 549, currency: "USD", url: "https://luma.com/VISIONSNYC2026", checked: "2026-12-04" },
    one: "a one-day summit on commerce and culture at moma in new york, run by future commerce",
    watch: "Built for brand and retail leaders, not for app developers. The 2027 speakers come from Etsy, Hermès, MoMA, PwC and WGSN, and none from Shopify or an app company. The one sponsor named is Klaviyo. A Full-Day pass is $549 at the early-bird price and $749 after it, and every pass includes a year of FC+, the organizer's own paid membership. The summit was moved to 10 February 2027, and session times are not published yet.",
    social: {
      li: "https://www.linkedin.com/company/futurecommercemedia",
      x: "https://x.com/futurecommerce",
    },
    launched: "2023", /* the year only, from a post written before the date: futurecommerce.com, "ANNOUNCING: The Visions Summit, June 15, 2023 in Chicago" (17 Mar 2023): "our first Visions Summit" (checked 2026-12-04) */
    updated: "2026-12-04",
    notes: "visions.futurecommerce.com read 2026-12-04, one page. 'New date. Same great lineup. February 10, 2027.' 'Leaders in commerce, brand, design, agencies and marketing gather to envision what comes next.' Venue: MoMA, Roy and Niuta Titus Theater, 11 West 53rd Street. 10 AM start, 1 to 3 PM lunch and museum tours, afterparty. Passes on Luma (luma.com/VISIONSNYC2026): Full-Day $549 early bird ($749), VIP $999 ($1,199), FC+ annual subscribers $200 off; one year of FC+ included; no livestream, recordings for FC+ members. Keynotes Carlos Gutierrez (book signing, Sheer Will) and Sheehan Quirke (The Cultural Tutor). Sessions: Etsy (Rafe Colburn), Westfield Rise and Hello Sunshine, MoMA Design Store, Hermès and OUI the People, U.N.N.A.M.E.D., Syncopy Labs, 11:11 Media and WPP Media, PwC, WGSN and EMARKETER, Peri, Barrière and M7 Innovations. 'Our sponsor': Klaviyo. 'Presented by Future Commerce', '© 2026 Future Commerce'. Past editions from futurecommerce.com's sitemap: Chicago (announced for 15 Jun 2023), Los Angeles, NYC at MoMA 2024 and 2025. Not marked annual: the cities and months vary.",
  },
  {
    id: "panagora-shopify-dinner",
    name: "Panagora Shopify Dinner",
    organizer: "Panagora",
    dateRaw: "Dates not announced. Invitation by direct message",
    datePrecision: "unknown",
    startDate: null,
    annual: false,
    city: "Stockholm",
    country: "Sweden",
    venue: "Soho House Stockholm",
    audience: "Invited Shopify merchants and ecosystem guests",
    relevance: "low",
    focus: "Invite-only dinner hosted by a Shopify agency",
    url: "https://www.linkedin.com/posts/moonsuck_panagora-shopify-ecommerce-share-7531615397582692353-Hw27/",
    domain: "panagora.agency",
    one: "an invite-only shopify dinner in stockholm, hosted by the agency panagora",
    watch: "Hosted by Panagora, a Shopify Platinum agency, so the guests are mostly the brands an agency wants as clients. There are no tickets and no public page. You get a seat by sending a direct message on LinkedIn. No dates are published. The only source is a LinkedIn post by the organizer.",
    social: { li: "https://www.linkedin.com/company/panagora-agency/" },
    launched: "2022-05", /* LinkedIn post by Moon-Suck Song, 2026-11-26: "we started Panagora Shopify Dinner may 2022" (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "From the editor's link (lnkd.in/p/e6wgPDdg), a LinkedIn post by Moon-Suck Song read 2026-11-26: 'Welcome to Panagora Shopify Dinner - Edition #6!', 'See you at Panagora Shopify Dinner - Soho House Stockholm!', 'DM and we'll aim to get you a seat at the next dinner.' Edition 6 looks like it ran on or around 2026-11-26, but the post gives no date, so lastHeld is not set. Six editions since May 2022, so not annual. panagora.agency (from Shopify's Partner Directory, Platinum, Stockholm) mentions no dinner; its footer says 'since 2005'. Check with the organizer for the next date and who is invited before publishing.",
  },
  {
    id: "shopify-connect-europe",
    name: "Shopify Connect Europe",
    organizer: "Shopify",
    ownership: { id: "shopify", name: "Shopify" },
    dateRaw: "2027 dates not announced. In 2026: Frankfurt on 29 January and London on 10 February",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-02-10",
    city: "",
    country: "",
    venue: "",
    audience: "Merchants and commerce leaders",
    relevance: "medium",
    focus: "Shopify's European event series: AI and global expansion",
    url: "https://www.shopify.com/",
    domain: "shopify.com",
    one: "shopify's own series of one-day events in european cities",
    watch: "Shopify has not announced a 2027 edition or its cities, and the 2026 pages are gone. The 2026 edition had Frankfurt on 29 January and London on 10 February. The London page said places were limited. It did not say who qualifies. It was written for merchants, not app developers.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-11-26) */
    updated: "2026-12-27",
    notes: "Renamed from the unpublished draft shopify-connect-london on 2026-12-27, one entry for the series. shopify.com/event and the London, Frankfurt and Spain Connect pages all answer 404 that day, so url is the home page. shopify.com/event/connect-uk answers 404 on 2026-11-26. Wayback copy of 2026-01-04: 'Join us in London at Shopify's European event series on Tuesday, 10 February, 2026 at 180 Broadcast Studios, The Strand. Register now ... Places are limited.' No statement that it is invite-only. Same series ran in Frankfurt (29 Jan 2026), Sydney and Melbourne. Only one London edition found, so not annual and no inferred date. url points at Shopify's events index until a 2027 page exists.",
  },

  /* ---------------------------------------------------------------- */
  /*  Merchant, retail and general events                              */
  /* ---------------------------------------------------------------- */
  {
    id: "retail-tech-summit",
    name: "Retail Tech Summit 2026",
    organizer: "The Retail Bulletin",
    ownership: { id: "retail-bulletin", name: "The Retail Bulletin" },
    dateRaw: "Wednesday 4 November 2026, from 09:15",
    datePrecision: "exact",
    startDate: "2026-11-04",
    endDate: "2026-11-04",
    city: "London",
    country: "UK",
    venue: "Cavendish Conference Centre, 22 Duchess Mews",
    audience: "Retail leaders. Free places are for retailers and brands only",
    attendees: "150+",
    relevance: "low",
    focus: "AI and unified commerce for UK retailers",
    url: "https://www.theretailbulletin.com/retail-events/retail-technology-summit/",
    domain: "theretailbulletin.com",
    one: "a one-day london summit on retail technology for uk retailers, run by a retail trade publication",
    watch: "Free for retailers and brands only. The organizer voids registrations from anyone else, so an app developer gets in as a paying partner through its partnerships team. The speakers are UK high-street retailers, not ecommerce software people. Registering means agreeing that sponsors may contact you after the event.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "Event and register pages read 2026-10-21. 4 Nov 2026, start 09:15, Cavendish Conference Centre, 22 Duchess Mews, London W1G 9DT. '150+ retail leaders', elsewhere 'up to 200 retail professionals at each event'. Retailer ticket free; 'Registrations from non-retailers will be voided. If you are a vendor and wish to join the event, please contact our partnerships team'. Consent box: event partners may contact delegates. Speakers include ASOS, Central Co-op, Victorinox, Specsavers, Lincolnshire Co-op, Matalan, Footasylum. Highlighted on theretailbulletin.com's homepage. Sponsorship contact Karen Howard (MD). No prior-year date found, so not annual.",
  },
  {
    id: "ongefilterd",
    name: "Ongefilterd: De feed die je webshop opvreet",
    organizer: "De Nieuwe Zaak",
    dateRaw: "Thursday 19 November 2026, 10:00 to 18:00",
    datePrecision: "exact",
    startDate: "2026-11-19",
    endDate: "2026-11-19",
    city: "Amsterdam",
    country: "Netherlands",
    venue: "Heineken Experience, Stadhouderskade 78",
    audience: "People who lead marketing or ecommerce at brands, retailers and wholesalers",
    relevance: "low",
    focus: "Social commerce and agentic AI in how customers buy",
    url: "https://www.denieuwezaak.nl/ongefilterd/de-feed-die-je-webshop-opvreet",
    /* From the organizer's page, read 2026-10-20 (notes). Speakers and the
       host as the page names them. */
    performers: [
      { name: "John Lin" }, { name: "Howard Saunders" }, { name: "Jasper Koekoek" },
      { name: "Kristina Pototska" }, { name: "Geri Kirovska" }, { name: "Christ Coolen" },
    ],
    /* "Free, limited places" on the organizer's page, read 2026-10-20. The
       EUR 50 no-show fee is in watch, not a price. */
    tickets: { price: 0, currency: "EUR", url: "https://www.denieuwezaak.nl/ongefilterd/de-feed-die-je-webshop-opvreet", checked: "2026-10-20" },
    domain: "denieuwezaak.nl",
    one: "a free one-day dutch event for brands and retailers on social commerce and ai shopping agents, run by an agency",
    watch: "Run by De Nieuwe Zaak, a Dutch agency that builds on BigCommerce, Shopify Plus and Intershop. The main sponsor is Commerce, the company behind BigCommerce, and one talk is theirs. It is for brands and retailers. The organizer says it may cancel sign-ups from outside that group, so an app developer may be turned away. Entry is free, but a no-show costs €50. Signing up means agreeing to marketing email from both companies. The page is in Dutch.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "Organiser page read 2026-10-20. Thu 19 Nov 2026, 10:00-18:00 incl. networking drinks, Heineken Experience, Stadhouderskade 78, 1072 AE Amsterdam. Free, limited places; EUR 50 no-show fee unless cancelled 24h before. Sign-ups outside the target group (marketing or ecommerce leads at brands, retailers, wholesalers) may be cancelled. Consent to marketing email from De Nieuwe Zaak and Commerce is required to register. Speakers: John Lin, Howard Saunders, Jasper Koekoek (DNZ), Kristina Pototska (Commerce), Geri Kirovska (Google), host Christ Coolen. Main sponsor Commerce; partners United Playgrounds, Spotler, Utonomy. A recap video was uploaded 2026-06-16, so there was an earlier edition; cadence not stated, so not annual. DNZ lists BigCommerce, Shopify Plus and Intershop as its platforms.",
  },
  {
    id: "ecommerce-warsaw-expo",
    name: "E-commerce Warsaw Expo 2026",
    organizer: "Infoguru",
    dateRaw: "Friday 23 October 2026",
    datePrecision: "exact",
    startDate: "2026-10-23",
    endDate: "2026-10-23",
    city: "Warsaw",
    country: "Poland",
    venue: "EXPO XXI, Prądzyńskiego 12/14",
    audience: "Online store owners and staff, and ecommerce, marketing and sales managers",
    attendees: "3,000",
    relevance: "low",
    focus: "Polish ecommerce trade fair with an expo floor and talks",
    url: "https://ecommercewarsaw.com/visit",
    domain: "ecommercewarsaw.com",
    one: "a one-day ecommerce trade fair in warsaw for polish online stores, with about 100 exhibitors",
    watch: "A general trade fair for the Polish market. Most exhibitors sell marketplaces, logistics and payments, and few are Shopify apps. Klaviyo and the agency wecanfly are among them. A standard ticket is 196 zł plus VAT. It drops to 49 zł if you pick an exhibitor as patron, and that exhibitor then gets your contact details. The 3,000 visitors figure is the organizer's own.",
    social: {
      linkedin: "https://www.linkedin.com/showcase/ecommercewarsaw/",
    },
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-20",
    notes: "ecommercewarsaw.com/visit and en.ecommercewarsaw.com read 2026-10-20. 30th edition, 23.10.2026, EXPO XXI Warszawa, Pradzynskiego 12/14. Organiser per visitor rules: Infoguru Sp. z o.o., Poznan, KRS 0000452046. Claims 3K visitors, 100 exhibitors, 40 speakers, 20 masterclasses, 'largest e-commerce event in the CEE region'. Tickets net of 23% VAT: standard 196 PLN, 49 PLN with an exhibitor as patron (the patron's logo goes on your badge and they are told who you are), VIP / provider 1,000 PLN for non-exhibiting vendors. Exhibitors include Allegro, Base.com, Klaviyo, IdoSell, TikTok, PayU, GetResponse, wecanfly (stand S4). Speakers include Mateusz Witkowski and Tomasz Runowicz of wecanfly. Editions per year not confirmed, so not annual.",
  },
  {
    id: "shoptalk-us",
    name: "Shoptalk Spring 2027",
    organizer: "Shoptalk (Hyve Group)",
    ownership: { id: "shoptalk", name: "Shoptalk (Hyve Group)" },
    dateRaw: "Mar 22 to 24, 2027",
    datePrecision: "exact",
    startDate: "2027-03-22",
    endDate: "2027-03-24",
    city: "Las Vegas",
    country: "USA",
    venue: "Mandalay Bay",
    audience: "Retailers, brands and retail technology providers",
    attendees: "10,000+",
    relevance: "low",
    focus: "Retail and ecommerce",
    url: "https://shoptalk.com/",
    domain: "shoptalk.com",
    one: "the large us retail conference, where brands attend and vendors pay to meet them",
    watch: "Qualifying retailers and brands can attend free, and technology providers pay. That is the business model: as an app developer, you are the one paying for access. Not about Shopify apps. Worth it only if enterprise brands are your buyer.",
    social: {},
    launched: "2016-05", /* first edition. hyve.group/news/2019/acquisition-of-shoptalk-and-groceryshop/: "Shoptalk was launched in May 2016" (checked 2026-10-23) */
    updated: "2026-11-06",
  },
  {
    id: "shoptalk-europe",
    name: "Shoptalk Europe 2027",
    organizer: "Shoptalk (Hyve Group)",
    ownership: { id: "shoptalk", name: "Shoptalk (Hyve Group)" },
    dateRaw: "Jun 1 to 3, 2027",
    datePrecision: "exact",
    startDate: "2027-06-01",
    endDate: "2027-06-03",
    city: "Barcelona",
    country: "Spain",
    venue: "Fira Gran Via",
    audience: "Senior retail executives, brands, investors and technology providers",
    attendees: "4,500+",
    relevance: "low",
    focus: "Retail and ecommerce",
    url: "https://europe.shoptalk.com/",
    domain: "europe.shoptalk.com",
    one: "shoptalk's european edition, for senior retail and brand executives",
    watch: "Same model as the US edition: free for qualifying retailers, paid for vendors, and the vendor price is not published. The audience is enterprise retail, not the Shopify app ecosystem.",
    social: {},
    launched: "2017", /* first edition. hyve.group/news/2019/acquisition-of-shoptalk-and-groceryshop/: "Shoptalk Europe in 2017" (checked 2026-10-23) */
    updated: "2026-10-07",
  },
  {
    id: "shoptalk-luxe",
    name: "Shoptalk Luxe 2027",
    organizer: "Shoptalk (Hyve Group)",
    ownership: { id: "shoptalk", name: "Shoptalk (Hyve Group)" },
    dateRaw: "Feb 2 to 4, 2027",
    datePrecision: "exact",
    startDate: "2027-02-02",
    endDate: "2027-02-04",
    city: "Abu Dhabi",
    country: "UAE",
    venue: "Emirates Palace Mandarin Oriental",
    audience: "Luxury and premium retailers and brands, technology providers and investors",
    attendees: "2,500+",
    relevance: "low",
    focus: "Luxury retail",
    url: "https://luxe.shoptalk.com/home",
    domain: "luxe.shoptalk.com",
    one: "shoptalk's luxury retail edition in abu dhabi",
    watch: "Built for luxury brands. Vendors pay to attend, at a price that is not published. Only relevant if luxury merchants are who you sell to.",
    social: {},
    launched: "2026-01", /* first edition. hyve.group/news/2026/shoptalk-luxe-debuts-in-abu-dhabi-as-hyve-accelerates-global-growth-through-geo-cloning/: "the successful debut of Shoptalk Luxe" (checked 2026-10-23) */
    updated: "2026-10-13",
  },
  {
    id: "web-summit",
    name: "Web Summit 2026",
    organizer: "Web Summit",
    dateRaw: "Nov 9 to 12, 2026",
    datePrecision: "exact",
    startDate: "2026-11-09",
    endDate: "2026-11-12",
    city: "Lisbon",
    country: "Portugal",
    venue: "",
    audience: "Tech companies, startups, investors and media",
    relevance: "low",
    focus: "General technology",
    url: "https://websummit.com/",
    domain: "websummit.com",
    one: "General tech conference in Lisbon, for startups, investors and media",
    watch: "Nothing on the program is about Shopify or ecommerce apps specifically. At this size, you will not meet your buyers by chance. Go for investors or press, not merchants.",
    social: {},
    launched: "2009", /* first edition. websummit.com/careers: "Since starting out in 2009" (checked 2026-10-23) */
    updated: "2026-10-13",
  },
  {
    id: "worldef-antalya",
    name: "WORLDEF Prime Antalya 2026",
    organizer: "WORLDEF (Incmice)",
    ownership: { id: "worldef", name: "WORLDEF (Incmice)" },
    dateRaw: "Dec 8 to 10, 2026",
    datePrecision: "exact",
    startDate: "2026-12-08",
    endDate: "2026-12-10",
    city: "Antalya",
    country: "Türkiye",
    venue: "Kremlin Palace",
    audience: "Retail and ecommerce decision makers, with AI-driven meeting matchmaking",
    attendees: "3,000+",
    relevance: "low",
    focus: "Ecommerce matchmaking summit",
    url: "https://prime.worldef.com/",
    domain: "prime.worldef.com",
    one: "a resort-hosted ecommerce summit built around pre-matched meetings",
    watch: "The Summit Pass is $540, or $740 with a stay. Partnership packages cost from $5,990 to $51,990, so vendors pay a lot for the meetings. Ecommerce in general, not Shopify.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-13",
  },
  {
    id: "worldef-dubai",
    name: "WORLDEF Dubai 2027",
    organizer: "WORLDEF (Incmice)",
    ownership: { id: "worldef", name: "WORLDEF (Incmice)" },
    dateRaw: "Jan 26 to 28, 2027",
    datePrecision: "exact",
    startDate: "2027-01-26",
    endDate: "2027-01-28",
    city: "Dubai",
    country: "UAE",
    venue: "Dubai CommerCity",
    audience: "Marketplace operators, retail brands, technology and logistics companies",
    attendees: "18,000+",
    relevance: "low",
    focus: "Ecommerce and marketplaces, Middle East",
    url: "https://worldef.com/events/worldef-dubai-2027/",
    domain: "worldef.com",
    one: "a middle east ecommerce expo with a free general pass",
    watch: "General entry is free, with Executive passes from $199 and VIP from $999. Marketplace-led, with Amazon, Alibaba and noon among the partners, so Shopify's share of the attendees is small.",
    social: {},
    launched: "2024", /* first edition. worldef.com/events/worldef-dubai-2027/: "2024 First edition" (checked 2026-10-23) */
    updated: "2026-10-13",
  },
  {
    id: "worldef-istanbul",
    name: "WORLDEF Istanbul 2027",
    organizer: "WORLDEF (Incmice)",
    ownership: { id: "worldef", name: "WORLDEF (Incmice)" },
    dateRaw: "Jun 17 to 19, 2027",
    datePrecision: "exact",
    startDate: "2027-06-17",
    endDate: "2027-06-19",
    city: "Istanbul",
    country: "Türkiye",
    venue: "WOW Istanbul",
    audience: "Ecommerce sellers, marketplaces, retail brands and technology companies",
    attendees: "30,000+",
    relevance: "low",
    focus: "Ecommerce expo",
    url: "https://worldef.com/events/worldef-global-summit-2026/",
    domain: "worldef.com",
    one: "worldef's flagship istanbul expo for sellers, marketplaces and their suppliers",
    watch: "The business is selling exhibitor and sponsor places. The 30,000 figure is the organizer's. It focuses on sellers and marketplaces, not Shopify, so most attendees do not run a Shopify store.",
    social: {},
    launched: "2015", /* first edition. worldef.com/about/: "Since 2015 ... What started as a small conference in Istanbul" (checked 2026-10-23) */
    updated: "2026-10-13",
    notes: "2026 edition Jun 11-13 at Yenikapi. 2027 dates and venue from the same organiser page.",
  },
  {
    id: "webwinkel-vakdagen",
    name: "Webwinkel Vakdagen 2027",
    organizer: "Organisatie Groep Zuid",
    dateRaw: "Apr 7 to 8, 2027",
    datePrecision: "exact",
    startDate: "2027-04-07",
    endDate: "2027-04-08",
    annual: true,
    city: "Utrecht",
    country: "Netherlands",
    venue: "Jaarbeurs Utrecht",
    audience: "Ecommerce managers, webshop owners, retailers, wholesalers and logistics partners",
    attendees: "13,000+",
    relevance: "low",
    focus: "Digital commerce trade fair",
    url: "https://www.webwinkelvakdagen.nl/en/",
    domain: "webwinkelvakdagen.nl",
    one: "the largest dutch ecommerce trade fair, free to visit, with 290+ exhibitors",
    watch: "Free for visitors because the exhibitors pay for stands. Most conversations on the floor are sales pitches. Shopify itself had a stand in 2026, but the visitors run webshops on every platform. Tickets for 2027 are not open yet.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-15",
    notes: "Known as WWV. Runs for 18+ years per the site. 2026 exhibitor list: 334 named exhibitors, Shopify among them. 200+ speakers. Students only on a separate student afternoon.",
  },
  {
    id: "ecommerce-live",
    name: "E-commerce Live! 2027",
    organizer: "Emerce",
    dateRaw: "Jun 10, 2027",
    datePrecision: "exact",
    startDate: "2027-06-10",
    annual: true,
    city: "Rotterdam",
    country: "Netherlands",
    venue: "WTC Rotterdam",
    audience: "Ecommerce professionals and brands",
    attendees: "2,000+",
    relevance: "low",
    focus: "Ecommerce conference: AI, search and social commerce",
    url: "https://www.ecommercelive.nl/",
    domain: "ecommercelive.nl",
    one: "a one-day dutch ecommerce conference in rotterdam, run by emerce",
    watch: "Tickets are €195 to €295 before 21% VAT, and the price goes up as the date gets closer. The site and most session titles are in Dutch. Speakers come from Dutch retail and travel brands, and Shopify is not mentioned anywhere on the site.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-15",
    notes: "Organizer is not named on the page. Every contact address is at emerce.nl and the hashtag is #EmerceECL. 100+ speakers claimed. Ticket tiers: early bird to 5 May, regular to 2 June, late to 10 June.",
  },
  {
    id: "ecommerce-berlin-expo",
    name: "eCommerce Berlin Expo 2027",
    organizer: "eCommerce Berlin Expo",
    dateRaw: "Feb 17 to 18, 2027",
    datePrecision: "exact",
    startDate: "2027-02-17",
    endDate: "2027-02-18",
    city: "Berlin",
    country: "Germany",
    venue: "Messe Berlin",
    audience: "Ecommerce professionals, brands, agencies and SaaS vendors",
    attendees: "14,000+",
    relevance: "low",
    focus: "Ecommerce expo",
    url: "https://ecommerceberlin.com/",
    domain: "ecommerceberlin.com",
    one: "a large berlin ecommerce trade show, mostly brands and their suppliers",
    watch: "The site does not say which company runs it, and ticket prices are not shown. A general ecommerce show where Shopify is one platform among many.",
    social: {},
    launched: "2016", /* first edition. ecommerceberlin.com/about: "E-commerce Berlin Expo launched in 2016" (checked 2026-10-23) */
    updated: "2026-10-13",
  },
  {
    id: "ecommerce-expo-london",
    name: "eCommerce Expo 2027",
    organizer: "CloserStill Media",
    dateRaw: "Sep 22 to 23, 2027",
    datePrecision: "exact",
    startDate: "2027-09-22",
    endDate: "2027-09-23",
    city: "London",
    country: "UK",
    venue: "ExCeL London",
    audience: "B2B and B2C ecommerce professionals",
    attendees: "10,000+",
    relevance: "low",
    focus: "Ecommerce expo",
    url: "https://www.ecommerceexpo.co.uk/",
    domain: "ecommerceexpo.co.uk",
    one: "a free-to-visit london ecommerce trade show",
    watch: "Free for visitors because exhibitors pay. Expect to hear as many sales pitches as you give. General ecommerce, not Shopify apps.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-13",
    notes: "2026 edition Sep 23-24.",
  },
  {
    id: "dmexco",
    name: "DMEXCO 2027",
    organizer: "Koelnmesse", /* dmexco.com/imprint names Koelnmesse GmbH (read 2026-12-01); also the venue, which is a coincidence of fact, not a stand-in */
    dateRaw: "Sep 22 to 23, 2027",
    datePrecision: "exact",
    startDate: "2027-09-22",
    endDate: "2027-09-23",
    city: "Cologne",
    country: "Germany",
    venue: "Koelnmesse",
    audience: "Digital marketing, media, agencies and commerce technology",
    relevance: "low",
    focus: "Digital marketing",
    url: "https://dmexco.com/",
    domain: "dmexco.com",
    one: "europe's large digital marketing trade fair",
    watch: "A marketing and media show rather than a commerce one. Relevant to an app developer only through the agencies that attend.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-11-06",
    notes: "2026 edition Sep 23-24; exact days from third-party listings, the organiser confirms September.",
  },
  {
    id: "ecomexpo-vilnius",
    name: "EcomExpo 2027",
    organizer: "APG Media",
    dateRaw: "Sep 30, 2027",
    datePrecision: "exact",
    startDate: "2027-09-30",
    endDate: "2027-09-30",
    city: "Vilnius",
    country: "Lithuania",
    venue: "Samsung Conference Center, Tech Zity",
    audience: "E-shop owners, marketing leaders, marketplace teams, agencies and technology providers",
    attendees: "700+",
    relevance: "low",
    focus: "Baltic ecommerce",
    url: "https://www.ecomexpo.eu/",
    domain: "ecomexpo.eu",
    one: "a one-day baltic ecommerce conference in vilnius",
    watch: "Early bird is €150 plus VAT, and the 2026 price reached €300. A regional merchant audience, few of them on Shopify.",
    social: {
      linkedin: "https://www.linkedin.com/company/ecomexpovilnius",
      x: "https://x.com/ecomexpoVln",
      youtube: "https://www.youtube.com/@ecomexpovilnius-y9i",
    },
    launched: "2013", /* first edition. www.ecomexpo.eu/: "held in Vilnius, Lithuania since 2013" (checked 2026-10-23) */
    updated: "2026-10-07",
    notes: "2026 edition Oct 1.",
  },
  {
    id: "accelerate",
    name: "Accelerate 27",
    organizer: "Pattern",
    dateRaw: "Apr 19 to 21, 2027",
    datePrecision: "exact",
    startDate: "2027-04-19",
    endDate: "2027-04-21",
    city: "Salt Lake City",
    country: "USA",
    venue: "",
    audience: "Brand leaders selling on Amazon, Walmart and TikTok Shop",
    relevance: "low",
    focus: "Marketplace selling",
    url: "https://pattern.com/accelerate",
    domain: "pattern.com",
    one: "a marketplace-selling summit run by pattern, mostly about amazon",
    watch: "Run by Pattern, which sells marketplace management to the brands attending, so the program is partly its sales pitch. Marketplaces rather than Shopify.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-13",
    notes: "Sheet had 'Accelerate 26, Shenzhen, Sep 21-22'; only in a search snippet. The 2026 flagship was May 21-22 at the Salt Palace (Pattern press release).",
  },
  {
    id: "acquiror-conference",
    name: "The Acquiror Conference",
    organizer: "The Fortia Group",
    dateRaw: "2027, date not announced. Last held 9 March 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-03-09",
    annual: true,
    city: "New York",
    country: "USA",
    venue: "1 Liberty Street",
    audience: "Acquirers of ecommerce brands: corporates, private equity, family offices and aggregators, plus selected brands",
    attendees: "100 to 150",
    relevance: "low",
    focus: "Ecommerce M&A",
    url: "https://thefortiagroup.com/2026-the-acquiror-conference/",
    domain: "thefortiagroup.com",
    one: "a small new york gathering of people who buy ecommerce brands",
    watch: "Run by a sell-side M&A advisory firm. The event is where its deal flow comes from. About buying merchants, not apps. Useful only if you are thinking about who would buy you.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-13",
  },
  {
    id: "camp-commerce",
    name: "Camp Commerce 2026",
    organizer: "Shoplift",
    ownership: { id: "shoplift", name: "Shoplift" },
    dateRaw: "Aug 7, 2026",
    datePrecision: "exact",
    startDate: "2026-08-07",
    endDate: "2026-08-07",
    city: "Southampton, NY",
    country: "USA",
    venue: "",
    audience: "Senior founders, operators and decision makers from consumer brands, by invitation",
    attendees: "200+",
    relevance: "low",
    focus: "Invite-only brand executive retreat",
    url: "https://www.campcommerce.nyc/",
    domain: "campcommerce.nyc",
    one: "an invite-only day for consumer brand executives in the hamptons",
    watch: "Powered by Shoplift, a Shopify A/B testing app, with Northbeam and Attentive as partners. It is an app developer's own marketing event, so another app developer attends as its guest. No sign yet of another edition.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-11-06",
  },
  {
    id: "shoplift-supper-club",
    name: "The Supper Club: Zero Bond",
    organizer: "Shoplift",
    ownership: { id: "shoplift", name: "Shoplift" },
    dateRaw: "Tuesday 3 November 2026, 18:00 to 21:00 EST",
    datePrecision: "exact",
    startDate: "2026-11-03",
    endDate: "2026-11-03",
    city: "New York",
    country: "USA",
    venue: "Zero Bond, 0 Bond St",
    audience: "Ecommerce and marketing leaders, by approval",
    attendees: "24",
    relevance: "low",
    focus: "Private dinner for brand ecommerce and marketing leaders",
    url: "https://luma.com/zh2gol02",
    domain: "shoplift.ai",
    one: "a private five-course dinner in new york for brand ecommerce leaders, run by a shopify app",
    watch: "Run by Shoplift, which sells an A/B testing app for Shopify, to meet the brands it sells to. Seats are by approval. The sponsors were Customers.ai, Faves and Queen One, so an app developer gets in mainly by paying to sponsor. Shoplift's partner page counts 24 guests. It does not say whether the dinner will run again.",
    social: {},
    launched: "unknown", /* not stated. Shoplift's partner page also lists a "Supper Club Sessions Nashville" on 30 September 2026, under a different name (checked 2026-11-10) */
    updated: "2026-11-10",
    notes: "Luma event data read 2026-11-10: start 2026-11-03T23:00Z, end 2026-11-04T02:00Z, America/New_York, so 18:00-21:00 EST. Zero Bond, 0 Bond St, New York, NY 10012. Presented by Shoplift, hosted by Raynee Henderson. 'Private Event', Standard ticket, approval required, now a waitlist. 'Five courses, an open bar'. 'Sponsored by Customers.ai, Faves & Queen One'. Shoplift's partner events page (shoplift-partner-events.rayneehenderson.chatgpt.site, snapshot October 29, 2026) gives 24 brands and 24 guests. Its named guest list is not copied here.",
  },
  {
    id: "department-store-after-dark",
    name: "Department Store After Dark",
    organizer: "Shoplift",
    ownership: { id: "shoplift", name: "Shoplift" },
    dateRaw: "Monday 11 January 2027, 20:00 to 23:00 EST",
    datePrecision: "exact",
    startDate: "2027-01-11",
    endDate: "2027-01-11",
    city: "New York",
    country: "USA",
    venue: "Zero Bond",
    audience: "DTC founders, CMOs and ecommerce leaders, by invitation",
    attendees: "40",
    relevance: "low",
    focus: "After-hours product preview evening for brand executives during NRF week",
    url: "https://department-store-after-dark-nrf.fondfly1.chatgpt.site/",
    domain: "shoplift.ai",
    one: "an invitation-only evening in new york during nrf week, where three brands preview products for retail executives",
    watch: "Run by Shoplift, which sells an A/B testing app for Shopify. Attendance is by invitation. An app developer gets in as a paying partner: $15,000 to present, with 3 team invitations, or $7,500 to support, with 2. Shoplift calls these proposed packages, and says availability is confirmed by email. There is no public sign-up page yet.",
    social: {},
    launched: "unknown", /* first edition not stated (checked 2026-11-10) */
    updated: "2026-11-10",
    notes: "Event page read 2026-11-10: 'January 11, 2027 · 8–11 p.m. ET', 'Zero Bond · New York City', 'By invitation', 'An independent Shoplift event during NRF week.' Presenting partner 1 spot $15,000, 3 team invitations; supporting partner 2 spots $7,500, 2 invitations; featured brand 3 spots $2,500, for consumer brands. 'Proposed package structure and total allocations'. Guest count 40 from Shoplift's partner events page (snapshot October 29, 2026). Contact by email only, no ticket page.",
  },
  {
    id: "ecom-elevated",
    name: "Ecom Elevated, Fall 2026",
    organizer: "Commerce Catalyst",
    dateRaw: "Aug 24 to 25, 2026",
    datePrecision: "exact",
    startDate: "2026-08-24",
    endDate: "2026-08-25",
    city: "Salt Lake City",
    country: "USA",
    venue: "Hilton Salt Lake City Center",
    audience: "Ecommerce brand founders and operators, plus selected vendors",
    relevance: "low",
    focus: "Brand operator event",
    url: "https://www.ccatalyst.co/events/ecom-elevated-fall-2026/",
    domain: "ccatalyst.co",
    one: "a two-day brand operator event in salt lake city, run twice a year",
    watch: "Funded by sponsors. Vendors are admitted by selection, not with an open ticket. Runs in spring and fall, and the spring 2027 date is not published.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-13",
    notes: "Spring 2026 was Apr 15-16 per the organiser's spring page in search results.",
  },
  {
    id: "a-new-era",
    name: "A New Era '26",
    organizer: "Charle",
    dateRaw: "Sep 17, 2026",
    datePrecision: "exact",
    startDate: "2026-09-17",
    endDate: "2026-09-17",
    city: "London",
    country: "UK",
    venue: "",
    audience: "Founders, operators and brand teams, by invitation",
    relevance: "low",
    focus: "Agency evening event",
    url: "https://www.charle.co.uk/new-era/",
    domain: "charle.co.uk",
    one: "a free invite-led evening for brand founders, hosted by a shopify agency",
    watch: "Charle's own marketing event, which included an announcement about the agency's future. The venue was shared only with confirmed guests.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-07",
  },
  {
    id: "suitetalks-shoptalk",
    name: "SUITETALKS at Shoptalk",
    organizer: "Avex",
    ownership: { id: "avex", name: "Avex" },
    dateRaw: "During Shoptalk, March 2024",
    datePrecision: "month",
    startDate: "2024-03",
    city: "Las Vegas",
    country: "USA",
    venue: "Mandalay Bay",
    audience: "Merchants looking for networking and consultations",
    relevance: "low",
    focus: "Agency suite at a retail conference",
    url: "https://www.avexdesigns.com/blog/suitetalks-exclusive-onsite-networking-event/",
    domain: "avexdesigns.com",
    one: "a shopify plus agency's hospitality suite running alongside shoptalk",
    watch: "A client-acquisition suite run by Avex with Shopify, Loop, Gorgias and Rebuy. The organiser's page gives no exact day, only that it ran during Shoptalk 2024.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-07",
  },
  {
    id: "ecomm-connect-denver",
    name: "EComm Connect Denver",
    organizer: "Avex",
    ownership: { id: "avex", name: "Avex" },
    dateRaw: "June 2023",
    datePrecision: "month",
    startDate: "2023-06",
    city: "Denver",
    country: "USA",
    venue: "Ocean Prime",
    audience: "Ecommerce merchants",
    relevance: "low",
    focus: "Agency networking dinner",
    url: "https://www.avexdesigns.com/blog/ecomm-connect-denvers-dining-and-networking/",
    domain: "avexdesigns.com",
    one: "a dinner for merchants hosted by a shopify plus agency",
    watch: "A one-off client dinner run by Avex with EcoCart and Retention.com, with no sign of a repeat. The write-up gives the month but not the day.",
    social: {},
    launched: "2023", /* first edition. www.avexdesigns.com/blog/ecomm-connect-denvers-dining-and-networking/: "organize its first event in Denver (post of June 2023)" (checked 2026-10-23) */
    updated: "2026-10-07",
  },
  {
    id: "shopify-unite",
    name: "Shopify Unite",
    organizer: "Shopify",
    ownership: { id: "shopify", name: "Shopify" },
    dateRaw: "2022",
    datePrecision: "year",
    startDate: "2022",
    discontinued: true,
    city: "",
    country: "",
    venue: "",
    audience: "Shopify developers and partners",
    focus: "Shopify's former partner and developer conference",
    url: "https://unite.shopify.com/",
    one: "shopify's old partner and developer conference, replaced by editions and now dotdev",
    watch: "Discontinued in practice, not by announcement. The last single Unite was a livestream in June 2021. In 2022 it was a series of two-day events in London, Toronto and Melbourne. Its old address was returning errors when checked.",
    social: {},
    launched: "2016-03", /* first edition. www.shopify.com/partners/blog/99860422-here-s-what-happened-at-unite-shopify-s-first-partner-and-developer-conference: "Last week we kicked-off our inaugural Partner and Developer Conference (post of 30 March 2016)" (checked 2026-10-23) */
    updated: "2026-10-13",
  },
  {
    id: "ecom-collab-club",
    name: "eCom Collab Club",
    organizer: "eCom Collab Club",
    dateRaw: "Next date not announced. Last held 9 September 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-09-09",
    city: "London",
    country: "UK",
    venue: "",
    audience: "UK ecommerce professionals",
    relevance: "low",
    focus: "Morning panels and speed networking",
    url: "https://ecomcollabclub.com/",
    one: "a recurring uk morning meetup of panels and speed networking for ecommerce people",
    watch: "Dates are published only as Eventbrite listings, not on its own site, and the site does not say who runs it. It meets several times a year, so there is no annual date to expect.",
    social: {},
    launched: "2022-01", /* first edition. ecomcollabclub.com/about: "In January 2022, eCom Collab Club launched" (checked 2026-10-23) */
    updated: "2026-10-07",
    notes: "Last verified edition 2026-09-09, ODEON Luxe West End. Third parties say Blend Commerce's founders run it; not on the organiser's pages.",
  },
  {
    id: "dtc-dines-salt-lake-city",
    name: "DTC Dines Salt Lake City",
    organizer: "DTC Media",
    ownership: { id: "dtc-media", name: "DTC Media" },
    dateRaw: "Thursday, January 21, 2027",
    datePrecision: "exact",
    startDate: "2027-01-21",
    endDate: "2027-01-21",
    city: "Salt Lake City",
    country: "USA",
    venue: "",
    audience: "Founders, operators and senior marketers at DTC brands doing over $1M in annual revenue",
    relevance: "low",
    focus: "Private dinner for DTC brand founders and operators",
    url: "https://luma.com/94vjfswz",
    domain: "directtoconsumer.co",
    one: "a free, application-only dinner for dtc brand operators in salt lake city",
    watch: "Free: the hosts and sponsors pay for dinner and drinks. This one is held with Klaviyo and the agency Pilothouse. The venue is sent only to approved guests. Seats are for people at DTC brands doing over $1M in annual revenue, and the organizer reviews every application. An app developer can get in by sponsoring: the page offers partner spots for 2027, with no price.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-12-28) */
    updated: "2026-12-28",
    notes: "directtoconsumer.co/dtc-dines read 2026-12-28. Luma event data agrees: 18:30 to 21:30 America/Denver, approval required, address for guests only.",
  },
  {
    id: "dtc-dines-miami",
    name: "DTC Dines Miami",
    organizer: "DTC Media",
    ownership: { id: "dtc-media", name: "DTC Media" },
    dateRaw: "Thursday, February 18, 2027",
    datePrecision: "exact",
    startDate: "2027-02-18",
    endDate: "2027-02-18",
    city: "Miami",
    country: "USA",
    venue: "",
    audience: "Founders, operators and senior marketers at DTC brands doing over $1M in annual revenue",
    relevance: "low",
    focus: "Private dinner for DTC brand founders and operators",
    url: "https://luma.com/3xafjqwh",
    domain: "directtoconsumer.co",
    one: "a free, application-only dinner for dtc brand operators in miami",
    watch: "Free: the hosts and sponsors pay for dinner and drinks. This one is held with Klaviyo and the agency Pilothouse. The venue is sent only to approved guests. Seats are for people at DTC brands doing over $1M in annual revenue, and the organizer reviews every application. An app developer can get in by sponsoring: the page offers partner spots for 2027, with no price.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-12-28) */
    updated: "2026-12-28",
    notes: "directtoconsumer.co/dtc-dines read 2026-12-28. Luma event data agrees: 18:30 to 21:30 America/New_York.",
  },
  {
    id: "dtc-dines-los-angeles",
    name: "DTC Dines Los Angeles",
    organizer: "DTC Media",
    ownership: { id: "dtc-media", name: "DTC Media" },
    dateRaw: "Wednesday, March 3, 2027",
    datePrecision: "exact",
    startDate: "2027-03-03",
    endDate: "2027-03-03",
    city: "Los Angeles",
    country: "USA",
    venue: "",
    audience: "Founders, operators and senior marketers at DTC brands doing over $1M in annual revenue",
    relevance: "low",
    focus: "Private dinner for DTC brand founders and operators",
    url: "https://luma.com/6os1xqyq",
    domain: "directtoconsumer.co",
    one: "a free, application-only dinner for dtc brand operators in los angeles",
    watch: "Free: the hosts and sponsors pay for dinner and drinks. This one is held with Klaviyo and the agency Pilothouse. The venue is sent only to approved guests. Seats are for people at DTC brands doing over $1M in annual revenue, and the organizer reviews every application. An app developer can get in by sponsoring: the page offers partner spots for 2027, with no price.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-12-28) */
    updated: "2026-12-28",
    notes: "directtoconsumer.co/dtc-dines read 2026-12-28. Luma event data agrees: 18:30 to 21:30 America/Los_Angeles. An earlier dinner here on May 20, 2026 at Firstborn, with Tapcart.",
  },
  {
    id: "dtc-dines-nyc",
    name: "DTC Dines NYC",
    organizer: "DTC Media",
    ownership: { id: "dtc-media", name: "DTC Media" },
    dateRaw: "Spring 2027",
    datePrecision: "season",
    startDate: "2027-03",
    city: "New York",
    country: "USA",
    venue: "",
    audience: "Founders, operators and senior marketers at DTC brands doing over $1M in annual revenue",
    relevance: "low",
    focus: "Private dinner for DTC brand founders and operators",
    url: "https://www.directtoconsumer.co/dtc-dines",
    domain: "directtoconsumer.co",
    one: "a free, application-only dinner for dtc brand operators in new york",
    watch: "Not open for applications yet, and the organizer has announced only spring 2027. Seats are for people at DTC brands doing over $1M in annual revenue, and the organizer reviews every application. An app developer can get in by sponsoring: the page offers partner spots for 2027, with no price.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-12-28) */
    updated: "2026-12-28",
    notes: "directtoconsumer.co/dtc-dines read 2026-12-28. 'New York, Spring 2027', join the list. This entry used to show Sep 15, 2026 in Brooklyn from the sheet, with a Luma link that 404s. The page's list of past dinners has no New York dinner, so that date is dropped.",
  },
  {
    id: "dtc-dines-san-francisco",
    name: "DTC Dines San Francisco",
    organizer: "DTC Media",
    ownership: { id: "dtc-media", name: "DTC Media" },
    dateRaw: "Spring 2027",
    datePrecision: "season",
    startDate: "2027-03",
    city: "San Francisco",
    country: "USA",
    venue: "",
    audience: "Founders, operators and senior marketers at DTC brands doing over $1M in annual revenue",
    relevance: "low",
    focus: "Private dinner for DTC brand founders and operators",
    url: "https://www.directtoconsumer.co/dtc-dines",
    domain: "directtoconsumer.co",
    one: "a free, application-only dinner for dtc brand operators in san francisco",
    watch: "Not open for applications yet, and the organizer has announced only spring 2027. Seats are for people at DTC brands doing over $1M in annual revenue, and the organizer reviews every application. An app developer can get in by sponsoring: the page offers partner spots for 2027, with no price.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-12-28) */
    updated: "2026-12-28",
    notes: "directtoconsumer.co/dtc-dines read 2026-12-28. 'San Francisco, Spring 2027', join the list.",
  },
  {
    id: "dtc-dines-vancouver",
    name: "DTC Dines Vancouver",
    organizer: "DTC Media",
    ownership: { id: "dtc-media", name: "DTC Media" },
    dateRaw: "Summer 2027",
    datePrecision: "season",
    startDate: "2027-06",
    lastHeld: "2026-10-29",
    city: "Vancouver",
    country: "Canada",
    venue: "",
    audience: "Founders, operators and senior marketers at DTC brands doing over $1M in annual revenue",
    relevance: "low",
    focus: "Private dinner for DTC brand founders and operators",
    url: "https://www.directtoconsumer.co/dtc-dines",
    domain: "directtoconsumer.co",
    one: "a free, application-only dinner for dtc brand operators in vancouver",
    watch: "Not open for applications yet, and the organizer has announced only summer 2027. Seats are for people at DTC brands doing over $1M in annual revenue, and the organizer reviews every application. An app developer can get in by sponsoring: the page offers partner spots for 2027, with no price.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-12-28) */
    updated: "2026-12-28",
    notes: "directtoconsumer.co/dtc-dines read 2026-12-28. 'Vancouver, Summer 2027', join the list. Held here before on January 22, 2026 (Water St. Cafe) and October 29, 2026 (Acqua Farina, close to 40 guests, with Klaviyo and Data Ships).",
  },

  /* Drafts added 2026-11-26 from the editor's list, each read on its
     organizer's own page that day. Draft until reviewed on /admin. */
  {
    id: "etrade-show",
    name: "eTrade Show 2027",
    organizer: "Ptak Warsaw Expo",
    dateRaw: "26 to 28 January 2027",
    datePrecision: "exact",
    startDate: "2027-01-26",
    endDate: "2027-01-28",
    city: "Warsaw",
    country: "Poland",
    venue: "Ptak Warsaw Expo, Hall E, Al. Katowicka 62, Nadarzyn",
    audience: "Online sellers, ecommerce managers and service providers in Central and Eastern Europe",
    relevance: "low",
    focus: "International ecommerce trade fair with an expo floor and a congress",
    url: "https://etradeshow.pl/",
    domain: "etradeshow.pl",
    one: "a three-day ecommerce trade fair near warsaw for the polish and cee market",
    watch: "A general trade fair, not a Shopify event. Visitor tickets are free and exhibitors pay for stands, so much of the floor is sales pitches. The site is mostly in Polish. It is a different event from the E-commerce Warsaw Expo listed here, which has another organizer and runs in October.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer; 2027 is the "10. edycja" (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "etradeshow.pl read 2026-11-26: '10. edycja Miedzynarodowe Targi Branzy E-commerce 26 - 28 stycznia 2027 Warszawa', 10:00-17:00, Hala E, Al. Katowicka 62, 05-830 Nadarzyn, free parking, 'Odbierz darmowy bilet' (free ticket). PWE in the exhibitor menu = Ptak Warsaw Expo. Visitor and exhibitor counters render as 0 in static HTML, so no figure is used. Not the same series as ecommerce-warsaw-expo (Infoguru, EXPO XXI, 30th edition in Oct 2026); no 'formerly' statement found on either site.",
  },
  {
    id: "omr-festival",
    name: "OMR Festival 2027",
    organizer: "OMR",
    dateRaw: "May 3 to 5, 2027",
    datePrecision: "exact",
    startDate: "2027-05-03",
    endDate: "2027-05-05",
    annual: true,
    city: "Hamburg",
    country: "Germany",
    venue: "Hamburg Messe",
    audience: "Online marketers, digital and ecommerce decision makers",
    attendees: "70,000",
    relevance: "low",
    focus: "Digital marketing festival: talks, masterclasses and an expo",
    url: "https://omr.com/en/events/festival/",
    domain: "omr.com",
    one: "a very large digital marketing festival in hamburg, with over 1,000 exhibitors and partners",
    watch: "A broad marketing crowd, not a Shopify event. The first day is masterclasses and side events only, and the main stages run on days two and three. A ticket is €649, with a €569 offer for a limited time when read on 27 December. The 70,000 figure for 2026 is the organizer's own.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-11-26) */
    updated: "2026-12-27",
    notes: "Read again 2026-12-27: 'Get your ticket for EUR569 instead of EUR649 - only for a short time'. Dates unchanged. The page dates its Expo, not the festival, to 2015. omr.com/en/events/festival/ read 2026-11-26: 'May 3-5, 2027, Hamburg Messe'; 'The first of the three days is all about professional development, featuring Masterclasses and Side Events only'; '800+ speakers & over 1.000 exhibitors and partners'; '2026 edition that drew 70,000 attendees'; 'Get your ticket for EUR539 instead of EUR649 - only until December 4'. Annual per the OMR26 to OMR27 numbering.",
  },
  {
    id: "k5-konferenz",
    name: "K5 Konferenz 2027",
    organizer: "K5",
    dateRaw: "22. und 23. Juni 2027",
    datePrecision: "exact",
    startDate: "2027-06-22",
    endDate: "2027-06-23",
    city: "Berlin",
    country: "Germany",
    venue: "Estrel Berlin",
    audience: "Commerce decision makers in the German-speaking market",
    attendees: "5,000+",
    relevance: "low",
    focus: "Commerce conference with five stages and an expo",
    url: "https://k5.de/",
    domain: "k5.de",
    one: "a two-day commerce conference in berlin for the german-speaking market",
    watch: "The site and most of the program are in German, and the crowd is DACH retail and brands on every platform, not Shopify in particular. Ticket prices are not on the home page. The 5,000 attendees figure is the organizer's own.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-11-26) */
    updated: "2026-12-27",
    notes: "Read again 2026-12-27: 22. + 23. Juni 2027, unchanged. k5.de read 2026-11-26: 'K5 Konferenz 2027 22. & 23. Juni 2027 Estrel, Berlin'; '5.000 Teilnehmende, ueber 250 Speaker, 5 Buehnen'; '200+ Partner & Aussteller'; '100% Fokus auf Commerce'. K5 also runs podcasts (ChefTreff) and smaller community events.",
  },
  {
    id: "dx3",
    name: "DX3",
    organizer: "DX3",
    dateRaw: "Next edition not announced. Last held 23 to 24 February 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-02-23",
    annual: true,
    city: "Toronto",
    country: "Canada",
    venue: "Hilton Toronto",
    audience: "Retail and marketing leaders in Canada",
    relevance: "low",
    focus: "Retail and marketing conference",
    url: "https://dx3canada.com/",
    domain: "dx3canada.com",
    one: "a two-day canadian retail and marketing conference in toronto",
    watch: "Built for retail and marketing teams, not app developers, and not about Shopify. The site still shows the 2026 edition and names no 2027 date.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "dx3canada.com read 2026-11-26: 'Canada's Leading Retail and Marketing Conference February 23-24, 2026 Hilton Toronto', 'Thank you for joining'. Mentions DX3 2025 attendees, so annual. Also runs DX3 Montreal.",
  },
  {
    id: "etail-toronto",
    name: "eTail Toronto",
    organizer: "WBR (Worldwide Business Research)",
    dateRaw: "Next edition not announced. Last held 4 to 5 May 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-05-04",
    city: "Toronto",
    country: "Canada",
    venue: "Hyatt Regency Toronto",
    audience: "Ecommerce and omnichannel retail leaders",
    relevance: "low",
    focus: "Ecommerce and omnichannel retail conference",
    url: "https://etailcanada.wbresearch.com/",
    one: "a two-day retail conference in toronto for ecommerce and omnichannel leaders",
    watch: "Built for retailers. Technology companies come in as paying sponsors. No 2027 date yet, and the season has moved: 2026 was in May, while Retail Insider reported the 2025 edition in the autumn. So no date is inferred here.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-11-26) */
    updated: "2026-12-27",
    notes: "Still blocked and still titled 2026 on 2026-12-27. etailcanada.wbresearch.com sits behind a human check (405 to curl, challenge in a browser) on 2026-11-26. Wayback copy of 2026-10-16: 'eTail Toronto 2026 May 4 - 5, 2026'. Hyatt Regency Toronto from the editor's list and event aggregators (Tradefest), not seen on the organizer page. 2025 in September per retail-insider.com/retail-insider/2025/09/why-etail-toronto-2025-is-the-event-retail-leaders-cant-afford-to-miss/. Not marked annual because the date moves, so an anniversary would mislead.",
  },
  {
    id: "web-summit-vancouver",
    name: "Web Summit Vancouver 2027",
    organizer: "Web Summit",
    dateRaw: "May 25 to 28, 2027",
    datePrecision: "exact",
    startDate: "2027-05-25",
    endDate: "2027-05-28",
    city: "Vancouver",
    country: "Canada",
    venue: "Vancouver Convention Centre",
    audience: "Tech companies, startups, investors and media",
    relevance: "low",
    focus: "General technology",
    url: "https://vancouver.websummit.com/",
    domain: "vancouver.websummit.com",
    one: "web summit's north american edition, a general tech conference in vancouver",
    watch: "Nothing on the program is about Shopify or ecommerce apps. At this size you will not meet your buyers by chance. Go for investors or press, not merchants.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-11-26) */
    updated: "2026-12-27",
    notes: "Read again 2026-12-27: May 25-28, 2027, unchanged. vancouver.websummit.com read 2026-11-26: 'Web Summit Vancouver | May 25-28, 2027', 'Join us at the Vancouver Convention Center, May 25-28, 2027'. The editor's note that the city's hosting deal covers 2025 to 2027 was not found on the organizer's page, so the caveat does not say it.",
  },
  {
    id: "rcc-store",
    name: "RCC STORE Conference",
    organizer: "Retail Council of Canada",
    dateRaw: "Next edition not announced. Last held 2 to 3 June 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-06-02",
    annual: true,
    city: "Toronto",
    country: "Canada",
    venue: "Toronto Congress Centre",
    audience: "Canadian retailers",
    relevance: "low",
    focus: "Retail industry conference and awards",
    url: "https://storeconference.ca/",
    domain: "storeconference.ca",
    one: "the retail council of canada's yearly conference for canadian retailers",
    watch: "Run by the retail trade association for its members, and much of the program is about physical stores. Not about Shopify or apps.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-11-26) */
    updated: "2026-12-27",
    notes: "2026-12-27: no 2027 date on storeconference.ca. Annual: 30-31 May 2023 (Retail Insider), 3-4 June 2025 (hardlines.ca and RCC's own 2025 event page title), 2-3 June 2026, so placed around June and marked unconfirmed. storeconference.ca read 2026-11-26: 'Canada's retail community convened on June 2-3, 2026 at the Toronto Congress Centre'. A testimonial names 'RCC STORE 24'. A 2025 edition was not confirmed on the page, so not marked annual and no date is inferred.",
  },
  {
    id: "netcomm-forum",
    name: "Netcomm Forum 2027",
    organizer: "Netcomm",
    dateRaw: "April 21/22 2027",
    datePrecision: "exact",
    startDate: "2027-04-21",
    endDate: "2027-04-22",
    annual: true,
    city: "Milan",
    country: "Italy",
    venue: "Allianz MiCo Nord",
    audience: "Ecommerce and digital retail companies in Italy",
    attendees: "30,000+",
    relevance: "low",
    focus: "Ecommerce and digital retail: a conference with an expo",
    url: "https://www.netcommforum.it/eng/",
    domain: "netcommforum.it",
    one: "the italian ecommerce association's yearly trade show and conference in milan",
    watch: "An Italian market event for ecommerce on every platform, with nothing on the page about Shopify or apps. No ticket or stand price is on the home page. The figures of 30,000 attendees and 344 exhibitors and sponsors are the organizer's own, for an earlier edition.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-12-27) */
    updated: "2026-12-27",
    notes: "netcommforum.it/eng read 2026-12-27: 'April 21/22 2027 Allianz MiCo Nord, Milano XXII EDITION', 'May 6/7 2026 XXI EDITION'. '+344 Exhibitors and sponsor, +456 Speakers, +225 Conference Sessions, +30k Attendees'. Run by the Netcomm consortium, founded 2005, over 480 member companies. An edition count is not a first year.",
  },
  {
    id: "retail-technology-show",
    name: "Retail Technology Show 2027",
    organizer: "Nineteen Group",
    dateRaw: "21-22 April 2027",
    datePrecision: "exact",
    startDate: "2027-04-21",
    endDate: "2027-04-22",
    annual: true,
    city: "London",
    country: "UK",
    venue: "ExCeL London",
    audience: "Retailers, consumer brands, and leisure and hospitality companies",
    attendees: "15,000",
    relevance: "low",
    focus: "Retail technology: an expo with six conference tracks",
    url: "https://www.retailtechnologyshow.com/",
    domain: "retailtechnologyshow.com",
    one: "a two-day retail technology expo and conference in london, free for retailers",
    watch: "Free for retailers and brands. Technology and service providers must buy a pass or take a stand, and the home page gives neither price. Much of the show is about physical stores: tills, loss prevention and store operations. The 15,000 visitors figure is the organizer's own.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-12-27) */
    updated: "2026-12-27",
    notes: "retailtechnologyshow.com read 2026-12-27: 'Wednesday 21 and Thursday 22 April 2027 at ExCeL London', 'Technology solution providers and students must buy a pass', 'Join 15,000 Retail Leaders'. 125 speakers in 2026.",
  },
  {
    id: "eshow-madrid",
    name: "E-SHOW Madrid 2027",
    organizer: "CloserStill Media",
    dateRaw: "27-28 octubre 2027",
    datePrecision: "exact",
    startDate: "2027-10-27",
    endDate: "2027-10-28",
    annual: true,
    city: "Madrid",
    country: "Spain",
    venue: "IFEMA Madrid, halls 7 to 9",
    audience: "Ecommerce and digital marketing professionals in Spain",
    attendees: "29,000",
    relevance: "low",
    focus: "Ecommerce and digital marketing trade fair, inside Tech Show Madrid",
    url: "https://www.techshowmadrid.es/e-show",
    domain: "techshowmadrid.es",
    one: "spain's ecommerce and digital marketing trade fair, held inside tech show madrid",
    watch: "The site is in Spanish, and the fair covers ecommerce on every platform. The 29,000 visitors figure is the organizer's own for 2026 and counts all of Tech Show Madrid, not E-SHOW alone. No 2027 date was found for the Barcelona edition, and the old E-SHOW address now opens the Madrid page.",
    social: { linkedin: "https://www.linkedin.com/company/eshowcloserstillmedia/" },
    launched: "unknown", /* first edition not stated on the page read (checked 2026-12-27) */
    updated: "2026-12-27",
    notes: "techshowmadrid.es/e-show read 2026-12-27: '27 -28 OCTUBRE 2027', 'IFEMA MADRID, PABELLONES 7 - 9', '500 empresas expositoras y patrocinadoras, 450 ponentes, 29.000 profesionales' for the 2026 Tech Show Madrid. the-eshow.com, its /barcelona/ path and eshow.es/barcelona all redirect here. The editor's list had the date as not announced.",
  },
  {
    id: "etail-uk",
    name: "eTail UK 2027",
    organizer: "WBR (Worldwide Business Research)",
    dateRaw: "15 - 16 June 2027",
    datePrecision: "exact",
    startDate: "2027-06-15",
    endDate: "2027-06-16",
    annual: true,
    city: "Liverpool",
    country: "UK",
    venue: "",
    audience: "Ecommerce and omnichannel retail leaders",
    relevance: "low",
    focus: "Ecommerce and omnichannel retail conference",
    url: "https://etailuk.wbresearch.com/",
    one: "a two-day uk retail conference for ecommerce leaders, in liverpool in 2027",
    watch: "Built for senior people at retailers, not for app developers. The event moves: 2026 was in Manchester. Other pages on the organizer's site still show older dates, so check the date before you book travel.",
    social: {},
    launched: "unknown", /* first edition not stated on the organizer's pages that could be read (checked 2026-12-27) */
    updated: "2026-12-27",
    notes: "The site answers 403 to every direct read on 2026-12-27. Date and city are the organizer's own home page as shown by a search engine that day: '15 - 16 June 2027 / Liverpool'. Its venue page gave '16-17 June, 2026 Emirates Old Trafford Cricket Ground'. Listings name the Titanic Hotel for 2027, not seen on the organizer's page, so no venue is recorded.",
  },
  {
    id: "retail-technology-stockholm",
    name: "Retail Technology 2027",
    organizer: "Live Expo",
    dateRaw: "24-25 augusti 2027",
    datePrecision: "exact",
    startDate: "2027-08-24",
    endDate: "2027-08-25",
    annual: true,
    city: "Stockholm",
    country: "Sweden",
    venue: "Stockholmsmässan",
    audience: "Swedish retail and ecommerce companies",
    relevance: "low",
    focus: "Retail technology and ecommerce trade fair, formerly with E-Commerce Expo",
    url: "https://www.retailexpostockholm.se/",
    domain: "retailexpostockholm.se",
    one: "a free two-day retail technology and ecommerce fair in stockholm, formerly also called e-commerce expo",
    watch: "It moved for 2027, from May at Kistamässan to August at Stockholmsmässan, beside the design fair Formex. Some listings still show E-Commerce Expo on 25 and 26 May, which are now the dates of Stockholm Tech Show. The site is in Swedish. Entry is free for visitors because exhibitors pay for stands.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-12-27) */
    updated: "2026-12-27",
    notes: "ecommerceexpo.se redirects here. Read 2026-12-27: '24-25 AUGUSTI 2027', 'flyttar Retail Technology till Stockholmsmassan', 'tillsammans med Formex 2027', over 150 exhibitors, free for all visitors. A news item names 'Retail Technology & E-Commerce Expo 2025', over 5,000 visitors at Kistamassan. stockholmtechshow.se: '25-26 MAY 2027 KISTAMASSAN', also Live Expo. The editor's list had 25-26 May.",
  },
  {
    id: "comex-oman",
    name: "COMEX 2027",
    organizer: "OITE Global",
    dateRaw: "1 to 4 February 2027",
    datePrecision: "exact",
    startDate: "2027-02-01",
    endDate: "2027-02-04",
    annual: true,
    city: "Muscat",
    country: "Oman",
    venue: "Oman Convention & Exhibition Centre",
    audience: "Government, enterprises, startups, investors and students in Oman",
    relevance: "low",
    focus: "General technology, with a paid summit and an exhibition",
    url: "https://comex-global.com/",
    domain: "comex-global.com",
    one: "oman's yearly technology exhibition in muscat, with government and enterprise buyers",
    watch: "A general technology show. Ecommerce is not one of the themes on its site. The Oman E-Commerce Forum was held as part of COMEX in 2025, and nothing on the site confirms it for 2027. Summit tickets are OMR 39 for one day and OMR 119 for all four.",
    social: { linkedin: "https://www.linkedin.com/company/comex-global/" },
    launched: "1990", /* comex-global.com: "Oman's technology home since 1990." (checked 2026-12-27) */
    updated: "2026-12-27",
    notes: "comex-global.com read 2026-12-27: '1 - 4 February 2027', '10:00 - 20:00 daily', 'OCEC, Muscat', '35th edition', 'One day OMR 39, all four days OMR 119', footer 'OITE Global'. Oman E-Commerce Forum: 2nd edition 9 September 2025, 'as part of the COMEX exhibition', organized by the Ministry of Commerce, Industry and Investment Promotion (Times of Oman).",
  },
  /* Five retail and ecommerce shows Talon.One lists on talon.one/events that
     were not here yet, each dated from its own organizer except eTail (see
     its notes). Its own dinners, webinars and customer summit are left out,
     and so are general marketing events such as Braze's Forge and CRMC. */
  {
    id: "nrf-big-show",
    name: "NRF 2027: Retail's Big Show",
    organizer: "National Retail Federation (NRF)",
    dateRaw: "January 10 to 12, 2027",
    datePrecision: "exact",
    startDate: "2027-01-10",
    endDate: "2027-01-12",
    lastHeld: "2026-01-11",
    annual: true,
    city: "New York",
    country: "USA",
    venue: "Jacob K. Javits Convention Center",
    audience: "Retailers, brands and the technology companies that sell to them",
    relevance: "low",
    focus: "Retail industry conference and expo",
    url: "https://nrfbigshow.nrf.com/",
    domain: "nrfbigshow.nrf.com",
    one: "the national retail federation's yearly conference and expo in new york",
    watch: "Expensive if you are not a retailer. For a company that is neither a retailer nor an NRF member, the expo pass is $3,500 from 31 December and the full pass is $3,800. Such a company can send two people at most. Retailers pay $100 for the expo from the same day. The audience is large retail, not the Shopify app ecosystem.",
    social: {},
    launched: "unknown", /* first edition not stated on the organizer's pages read (checked 2026-12-29) */
    updated: "2026-12-29",
    notes: "nrfbigshow.nrf.com and /register read 2026-12-29. Registration hours Sunday Jan. 10 to Tuesday Jan. 12, Javits. Non-retail non-members: expo $3,200 by 12/30/2026 then $3,500, all-access $3,800, 'Limited to 2 total individuals per company regardless of pass type'. Non-retail members: $2,100 and $2,600, limited to 5. Retail Expo Pass free by 12/30, then $100. All-access for retail non-members $2,300 by 1/7, then $2,400. The European edition is nrf-europe. lastHeld is the date Talon.One's page gives for NRF 2026.",
  },
  {
    id: "etail-palm-springs",
    name: "eTail Palm Springs 2027",
    organizer: "WBR (Worldwide Business Research)",
    dateRaw: "February 22 to 25, 2027",
    datePrecision: "exact",
    startDate: "2027-02-22",
    endDate: "2027-02-25",
    lastHeld: "2026-02-23",
    annual: true,
    city: "Palm Desert",
    country: "USA",
    venue: "JW Marriott Desert Springs Resort",
    audience: "Ecommerce and omnichannel retail leaders",
    relevance: "low",
    focus: "Ecommerce and omnichannel retail conference",
    url: "https://etailwest.wbresearch.com/",
    one: "a four-day us retail conference for ecommerce leaders, in the california desert",
    watch: "Built for senior people at retailers, not for app developers. The venue is in Palm Desert, not in Palm Springs itself. Its home page advertised registration at $899 on 20 December, without saying who gets that price. Ask what a technology company pays before you plan the trip.",
    social: {},
    launched: "unknown", /* the organizer's site could not be read directly (checked 2026-12-29) */
    updated: "2026-12-29",
    notes: "etailwest.wbresearch.com sits behind a human check on 2026-12-29. An archived copy of its home page from 2026-12-20 reads 'eTail Palm Springs 2027 / February 22 - 25, 2027 / JW Marriott Desert Springs Resort, CA' and 'Register today for only $ 899'. The archived pricing page did not load, so the vendor price is unknown and no ticket is recorded. Retail Dive's list of 2027 trade shows and Quirk's give the same dates. lastHeld is the date on Talon.One's page for the 2026 edition. Sister events: etail-uk, etail-toronto.",
  },
  {
    id: "kbos",
    name: "K:BOS",
    organizer: "Klaviyo",
    dateRaw: "Next edition not announced. Last held 9 to 10 September 2026",
    datePrecision: "unknown",
    startDate: null,
    lastHeld: "2026-09-09",
    annual: true,
    city: "Boston",
    country: "USA",
    venue: "Hynes Convention Center",
    audience: "Marketers, operators and ecommerce leaders at consumer brands",
    relevance: "medium",
    focus: "Klaviyo's customer conference",
    url: "https://www.klaviyo.com/events",
    domain: "klaviyo.com",
    one: "klaviyo's two-day customer conference in boston, for ecommerce marketers and brand operators",
    watch: "One vendor's conference, and the program is about its product. Klaviyo sells email, SMS, reviews and helpdesk software, so an app in those areas is going to a competitor's event. It suits an app that integrates with Klaviyo. No 2027 date was found on its site on 29 December.",
    social: {},
    launched: "unknown", /* first edition not stated on the pages read (checked 2026-12-29) */
    updated: "2026-12-29",
    notes: "klaviyo.com/newsroom/kbos-2026-preview: 'its flagship customer conference, will return to the Hynes Convention Center in Boston on September 9-10, 2026', 'expected to welcome thousands of attendees'. 2025 edition 25-26 September, same venue. klaviyo.com/events and the 2026 takeaways post give no 2027 date on 2026-12-29. The 2026 ticket price differs between pages, so none is recorded.",
  },
  {
    id: "tech-for-retail",
    name: "Tech for Retail 2027",
    organizer: "Tech for Retail",
    dateRaw: "22-23 novembre 2027",
    datePrecision: "exact",
    startDate: "2027-11-22",
    endDate: "2027-11-23",
    lastHeld: "2026-11-30",
    annual: true,
    city: "Paris",
    country: "France",
    venue: "Paris Expo, Porte de Versailles",
    audience: "European retailers and brands, and the technology companies that sell to them",
    attendees: "16,000+",
    relevance: "low",
    focus: "Retail technology trade show",
    url: "https://www.techforretail.com/",
    domain: "techforretail.com",
    one: "a two-day trade show in paris for retail technology, with 480+ exhibitors in 2026",
    watch: "Large retail and luxury groups fill the main stage: Carrefour, LVMH, Chanel and Adeo spoke in 2026. Small Shopify merchants are not the audience. The visitor and exhibitor counts are the organizer's own. Its home page does not say what a visitor or an exhibitor pays.",
    social: {},
    launched: "unknown", /* first edition not stated on its own pages read (checked 2026-12-29) */
    updated: "2026-12-29",
    notes: "techforretail.com read 2026-12-29: 'Rendez-vous les 22-23 novembre 2027 !', '22-23 novembre 2027, Paris Expo, Porte de Versailles', 480+ exposants, 16000+ participants, 200+ conferences. An aggregator (FHT Events) lists 'november 31st & december 1st 2027', which is not a real date; the organizer's page wins. 2026 edition 30 November to 1 December. Siecle Digital says it was created in 2021, third party only.",
  },
  {
    id: "groceryshop",
    name: "Groceryshop 2027",
    organizer: "Shoptalk (Hyve Group)",
    ownership: { id: "shoptalk", name: "Shoptalk (Hyve Group)" },
    dateRaw: "Sept. 13-15, 2027",
    datePrecision: "exact",
    startDate: "2027-09-13",
    endDate: "2027-09-15",
    annual: true,
    city: "Las Vegas",
    country: "USA",
    venue: "Mandalay Bay",
    audience: "Grocery retailers, consumer goods brands and technology providers",
    relevance: "low",
    focus: "Grocery and consumer goods retail, online and in store",
    url: "https://groceryshop.com/",
    domain: "groceryshop.com",
    one: "shoptalk's grocery edition in las vegas, for grocers and consumer goods brands",
    watch: "Grocery chains and large consumer brands, not Shopify merchants in general. Useful only if you sell to food and household brands. Ticket prices for 2027 are not published yet, and the site says they rise every few weeks once they are.",
    social: {},
    launched: "2018", /* first edition. hyve.group/news/2019/acquisition-of-shoptalk-and-groceryshop/: "Groceryshop was launched in the US in 2018" (checked 2026-12-29) */
    updated: "2026-12-29",
    notes: "groceryshop.com home, about, FAQ and general attendees pages read 2026-12-29: 'September 13 - 15 2027 Mandalay Bay, Las Vegas', '2027 ticket prices are not live yet', '1,300+ Retailer and Brand Teams'. The same site lists Shoptalk Fall, Nashville, 5 to 7 October 2027, which is not in the directory.",
  },
  {
    id: "nrf-europe",
    name: "NRF 2028: Retail's Big Show Europe",
    organizer: "NRF and Comexposium",
    dateRaw: "Late September 2028",
    datePrecision: "month",
    startDate: "2028-09",
    lastHeld: "2026-09-15",
    city: "Amsterdam",
    country: "Netherlands",
    venue: "",
    audience: "European retailers and the technology companies that sell to them",
    relevance: "low",
    focus: "Retail industry conference and expo",
    url: "https://www.nrfbigshoweurope.com/en",
    domain: "nrfbigshoweurope.com",
    one: "the european edition of nrf's retail show, next held in amsterdam in late september 2028",
    watch: "There is no 2027 edition. The organizer says it is redesigning the show and will return in late September 2028 in Amsterdam, with no exact date yet. The first two editions were in Paris. The audience is large retail, not the Shopify app ecosystem.",
    social: {},
    launched: "2025", /* nrf.com/blog/nrf-retails-big-show-europe-signals-a-new-chapter-for-global-retail-innovation: "we launched the inaugural NRF 2025: Retail’s Big Show Europe" (checked 2026-12-27) */
    updated: "2026-12-27",
    notes: "Archived copy of nrfbigshoweurope.com/en from 2026-12-16, read 2026-12-27 (the live site blocks this machine): 'Retail's Big Show Europe will return to Amsterdam in late September 2028', 'there will not be a Retail's Big Show Europe in 2027'. 2026 edition 15-17 September, Paris.",
  },
  {
    id: "deliver-middle-east",
    name: "DELIVER Middle East 2027",
    organizer: "DELIVER",
    dateRaw: "20 and 21 January 2027",
    datePrecision: "exact",
    startDate: "2027-01-20",
    endDate: "2027-01-21",
    city: "Dubai",
    country: "UAE",
    venue: "Hilton Dubai Al Habtoor City",
    audience: "Retail, ecommerce and supply chain leaders, and solution providers",
    relevance: "low",
    focus: "Logistics and supply chain: pre-arranged meetings and talks",
    url: "https://www.deliver.events/middle-east",
    domain: "deliver.events",
    one: "a two-day dubai event that pairs retailers with logistics and supply chain providers",
    watch: "Built around logistics and supply chain, not apps. Senior retailers and brands apply for a hosted pass. Providers pay as sponsors to get the pre-arranged meetings, and the price is not published.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "deliver.events/middle-east read 2026-11-26: '20+21 January 2027, Hilton Dubai Al Habtoor City, Dubai'; 'brings retailers, brands and solution providers together for pre-arranged business meetings'; 'Senior leaders from retailers and brands can apply for a hosted pass'. Apply to attend or Become a sponsor are the two routes.",
  },
  {
    id: "web-summit-qatar",
    name: "Web Summit Qatar 2027",
    organizer: "Web Summit",
    dateRaw: "January 31 to February 3, 2027",
    datePrecision: "exact",
    startDate: "2027-01-31",
    endDate: "2027-02-03",
    city: "Doha",
    country: "Qatar",
    venue: "",
    audience: "Tech companies, startups, investors and media",
    relevance: "low",
    focus: "General technology",
    url: "https://qatar.websummit.com/",
    domain: "qatar.websummit.com",
    one: "web summit's middle east edition, a general tech conference in doha",
    watch: "Nothing on the program is about Shopify or ecommerce apps. At this size you will not meet your buyers by chance. Go for investors or press, not merchants.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "qatar.websummit.com read 2026-11-26: 'Web Summit Qatar | Doha | January 31 - February 3, 2027', 'Returning to Doha'. Venue not named on the home page.",
  },
  {
    id: "seamless-middle-east",
    name: "Seamless Digital Commerce Middle East 2027",
    organizer: "Terrapinn",
    dateRaw: "25 to 26 May 2027",
    datePrecision: "exact",
    startDate: "2027-05-25",
    endDate: "2027-05-26",
    city: "Dubai",
    country: "UAE",
    venue: "Dubai World Trade Centre",
    audience: "Retailers, brands, online sellers and their suppliers in the Middle East",
    attendees: "25,000",
    relevance: "low",
    focus: "Digital commerce expo, co-located with Seamless Fintech and Shop Arabia",
    url: "https://www.terrapinn.com/exhibition/seamless-middle-east/",
    domain: "terrapinn.com",
    one: "a large dubai digital commerce expo, held beside a fintech show and a physical retail show",
    watch: "A general retail and payments expo, not a Shopify event, and the exhibitors pay for the floor. The date can move: the 2026 edition ran 22 to 24 September instead of May. The 25,000 visitors and 750 exhibitors are the organizer's figures, across the co-located shows.",
    social: {},
    launched: "unknown", /* the page says "27 Years" without a first year; not computed (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "terrapinn.com/exhibition/seamless-middle-east/ read 2026-11-26: 'Seamless Digital Commerce ME 2027 25 - 26 May Dubai World Trade Centre'; '27 Years 25,000 Visitors 750 Exhibitors 3,000 VIP Buyers'; co-located with Seamless Fintech and Shop Arabia. Some listings say 24 to 26 May; the organizer page says 25 to 26. Wayback 2026-07-25: 'Seamless Digital Commerce ME 2026 22 - 24 September', 'REGISTER FOR FREE' (2026 visitor entry was free; 2027 visitor price not stated).",
  },
  {
    id: "affiliate-world-dubai",
    name: "Affiliate World Global: Dubai",
    organizer: "Affiliate World (VCEGH (HK) Limited)",
    dateRaw: "Spring 2027, postponed from 4 to 5 March 2026. Dates not announced",
    datePrecision: "season",
    startDate: "2027-03",
    city: "Dubai",
    country: "UAE",
    venue: "",
    audience: "Affiliate marketers, media buyers, affiliate networks and traffic sources",
    attendees: "7,000+",
    relevance: "low",
    focus: "Performance and affiliate marketing conference",
    url: "https://affiliateworldconferences.com/dubai",
    domain: "affiliateworldconferences.com",
    one: "a large affiliate and media buying conference in dubai, postponed to 2027",
    watch: "The crowd is media buyers and affiliate networks, not Shopify app developers or merchants. The March 2026 edition was postponed because of the regional conflict, and the organizer says only spring 2027, with dates still to come. The 7,000 figure is the organizer's own.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "affiliateworldconferences.com/dubai read in a browser 2026-11-26: notice 'we have made the incredibly difficult decision to postpone Affiliate World Global: Dubai Edition 2026 to Spring 2027 ... We will share the confirmed Spring 2027 dates ... as soon as venue and operational scheduling are finalized'; footer '2027 Dates Coming Soon!'. Original dates 4 and 5 March 2026, sold out. '7,000+ Attendees ... 180+ Affiliate Networks'. A Russian aggregator (partnerkin.com) says 9 March 2027; not used.",
  },
  {
    id: "middle-east-retail-forum",
    name: "Middle East Retail Forum 2027",
    organizer: "IMAGES Group",
    dateRaw: "15 September 2027",
    datePrecision: "exact",
    startDate: "2027-09-15",
    endDate: "2027-09-15",
    annual: true,
    city: "Dubai",
    country: "UAE",
    venue: "JW Marriott Hotel Marina",
    audience: "Retail leaders in the Middle East",
    relevance: "low",
    focus: "Retail leadership forum and the IMAGES RetailME Awards",
    url: "https://middleeastretailforum.com/",
    domain: "middleeastretailforum.com",
    one: "a one-day retail leadership forum in dubai, with a retail awards night",
    watch: "Built for senior retailers in the region, not app developers, and not about Shopify. Delegates buy a pass, and the price is not on the home page. Partners pay to be in the room.",
    social: {},
    launched: "unknown", /* first edition not stated on the page read (checked 2026-11-26) */
    updated: "2026-11-26",
    draft: true,
    notes: "middleeastretailforum.com read 2026-11-26: 'Middle East Retail Forum (MRF) 15 September 2027 JW Marriott Hotel Marina, Dubai', 'Buy Your Delegate Pass', 'About IMAGES Group', IMAGES RetailME Awards. Wayback 2026-08-11: '16 September 2026 JW Marriott Marina, Dubai', so annual.",
  },

  /* ---------------------------------------------------------------- */
  /*  Drafts: could not be verified on a live organiser page            */
  /* ---------------------------------------------------------------- */
  {
    id: "dotdigital-summit",
    name: "Dotdigital Summit",
    organizer: "Dotdigital",
    dateRaw: "TBD",
    datePrecision: "unknown",
    startDate: null,
    city: "London",
    country: "UK",
    venue: "",
    audience: "Marketers and Dotdigital customers",
    relevance: "low",
    focus: "Email and SMS marketing",
    url: "https://dotdigital.com/",
    one: "an email and sms platform's customer conference",
    watch: "A vendor's own customer event. The roadshow page is gone and the summit page redirects to the homepage.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-10",
    notes: "UNVERIFIED: /summit-roadshow/ 404s. Search shows a single Summit 2026-07-02 at Old Billingsgate, not a roadshow; not confirmed on a live organiser page.",
  },
  {
    id: "retailfest-connect",
    name: "RetailFest Connect",
    organizer: "NORA",
    dateRaw: "N/A",
    datePrecision: "unknown",
    startDate: null,
    city: "",
    country: "Australia",
    venue: "",
    audience: "Australian retail decision makers",
    relevance: "low",
    focus: "Retail membership event",
    url: "https://www.nora.org.au/",
    one: "an australian retail association's member event",
    watch: "Not on the association's current events page, and the old listing is gone.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-07",
    draft: true,
    notes: "UNVERIFIED: nora.org.au/event/retailfestconnect-4/ 404s; search title says 'Retail Reboot: 2025 Kick-Off Celebration'.",
  },
  {
    id: "digital-commerce-today-boston",
    name: "Digital Commerce Today Live, Boston Spring Summit 2023",
    organizer: "Trellis",
    dateRaw: "Spring 2023",
    datePrecision: "season",
    startDate: "2023-03",
    city: "Boston",
    country: "USA",
    venue: "",
    audience: "Digital commerce professionals",
    relevance: "low",
    focus: "Agency-run ecommerce summit",
    url: "https://trellis.co/",
    one: "an ecommerce agency's spring summit in boston",
    watch: "Trellis's own event, and its pages now redirect to Zaelab and 404.",
    social: {},
    launched: "unknown", /* first edition not stated by the organizer (checked 2026-10-23) */
    updated: "2026-10-10",
    notes: "UNVERIFIED: May 17-18, 2023 from search snippets only. If verified, this becomes exact rather than season.",
  },
];

/** The published list. Every consumer imports this name. */
export const EVENTS = published(ALL_EVENTS);

/* ------------------------------------------------------------------ */
/*  Dates                                                              */
/* ------------------------------------------------------------------ */

/** How far ahead "imminent" reaches. */
export const IMMINENT_DAYS = 30;

/*
 * An inferred date is only offered for an `annual` series that still looks
 * alive. One whose last known edition is more than two years old has skipped
 * at least a year, and projecting it forward again would be presenting a guess
 * about a series that has probably stopped. Those go to "Dates not announced",
 * where the last date is still shown.
 */
const INFER_WITHIN_DAYS = 730;

const DAY = 86400000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Today as YYYY-MM-DD in UTC. One clock for the whole render. */
export const todayISO = (now = new Date()) => now.toISOString().slice(0, 10);

const toTime = (iso) => Date.parse(`${iso}T00:00:00Z`);
const addDays = (iso, n) => new Date(toTime(iso) + n * DAY).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((toTime(b) - toTime(a)) / DAY);
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
const isMonth = (s) => /^\d{4}-\d{2}$/.test(String(s || ""));

/** Last day of a YYYY-MM month. */
const monthEnd = (ym) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};

export const monthLabel = (ym) => {
  const [y, m] = String(ym).split("-");
  return `${MONTHS_LONG[Number(m) - 1]} ${y}`;
};
export const monthShort = (ym) => MONTHS[Number(String(ym).split("-")[1]) - 1];

/** "2 June 2025" */
export const dayLabel = (iso) => {
  if (!isDay(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS_LONG[m - 1]} ${y}`;
};

const weekday = (iso) => WEEKDAYS[new Date(toTime(iso)).getUTCDay()];

/** "9 to 12 Nov 2026", "17 Sep 2026", "30 Nov to 2 Dec 2026". No dashes. */
export function rangeLabel(start, end) {
  if (!isDay(start)) return "";
  const [y1, m1, d1] = start.split("-").map(Number);
  if (!isDay(end) || end === start) return `${d1} ${MONTHS[m1 - 1]} ${y1}`;
  const [y2, m2, d2] = end.split("-").map(Number);
  if (y1 !== y2) return `${d1} ${MONTHS[m1 - 1]} ${y1} to ${d2} ${MONTHS[m2 - 1]} ${y2}`;
  if (m1 !== m2) return `${d1} ${MONTHS[m1 - 1]} to ${d2} ${MONTHS[m2 - 1]} ${y1}`;
  return `${d1} to ${d2} ${MONTHS[m1 - 1]} ${y1}`;
}

/*
 * Status over a span of days. Past once the last day is behind us, imminent
 * from thirty days before the first day until the last, upcoming otherwise. An
 * event that is on today is imminent: it is the most actionable state there is.
 */
function statusOf(first, last, today) {
  if (last < today) return "past";
  if (first <= addDays(today, IMMINENT_DAYS)) return "imminent";
  return "upcoming";
}

/*
 * The next anniversary of a known date that is still ahead of today. "Last
 * held 2 June 2025" read on 7 October 2026 lands on 2 June 2027: the coming
 * edition, not the one that has already gone by unannounced.
 */
function nextAnniversary(iso, today) {
  const [, m, d] = iso.split("-");
  let y = Number(today.slice(0, 4));
  let candidate = `${y}-${m}-${d}`;
  if (!isDay(candidate) || candidate <= today) candidate = `${y + 1}-${m}-${d}`;
  /* 29 February in a year without one. */
  if (Number.isNaN(toTime(candidate))) candidate = `${candidate.slice(0, 4)}-02-28`;
  return candidate;
}

/*
 * Where an event sits on the calendar, and how sure we are about it.
 *
 *  mode "exact"        on its days.
 *  mode "approx"       in its month, labelled with the organiser's own words.
 *  mode "inferred"     at the anniversary of the last known edition, and
 *                      labelled as not confirmed. Never presented as
 *                      scheduled.
 *  mode "year"         discontinued, and only the year of the last edition
 *                      is known.
 *  mode "unscheduled"  nowhere on the calendar: "Dates not announced".
 *
 * `date` is the sort key, `month` the agenda bucket, `status` derived here and
 * nowhere else. A discontinued event is past whatever its dates say.
 */
export function placeEvent(e, today = todayISO()) {
  const p = e.datePrecision;

  if (e.discontinued) {
    if (isDay(e.lastHeld)) {
      return {
        mode: "exact", date: e.lastHeld, end: e.lastHeld, month: e.lastHeld.slice(0, 7),
        status: "past", discontinued: true, weekday: weekday(e.lastHeld),
        label: `Discontinued, last held ${dayLabel(e.lastHeld)}`,
      };
    }
    /* Only the year is known. Sorted to the start of it and labelled with it,
       never given a month nobody announced. */
    const y = /^\d{4}/.exec(String(e.startDate || e.dateRaw || ""));
    return {
      mode: "year", date: y ? `${y[0]}-01-01` : "0000-01-01", month: y ? `${y[0]}-01` : null,
      year: y ? y[0] : "", status: "past", discontinued: true,
      label: y ? `Discontinued, last held in ${y[0]}` : "Discontinued",
    };
  }

  if (p === "exact" && isDay(e.startDate)) {
    const end = isDay(e.endDate) ? e.endDate : e.startDate;
    return {
      mode: "exact", date: e.startDate, end, month: e.startDate.slice(0, 7),
      status: statusOf(e.startDate, end, today),
      label: rangeLabel(e.startDate, end),
      days: daysBetween(today, e.startDate),
      weekday: weekday(e.startDate),
    };
  }

  if ((p === "month" || p === "season") && isMonth(e.startDate)) {
    const first = `${e.startDate}-01`;
    /* A season spans three months, and a past one should not read as
       imminent because its first month has gone by. */
    const lastMonth = p === "season"
      ? new Date(Date.UTC(Number(e.startDate.slice(0, 4)), Number(e.startDate.slice(5)) + 1, 1)).toISOString().slice(0, 7)
      : e.startDate;
    return {
      mode: "approx", date: first, month: e.startDate,
      status: statusOf(first, monthEnd(lastMonth), today),
      label: e.dateRaw,
    };
  }

  if (e.annual && isDay(e.lastHeld) && daysBetween(e.lastHeld, today) <= INFER_WITHIN_DAYS) {
    const at = nextAnniversary(e.lastHeld, today);
    return {
      mode: "inferred", date: at, month: at.slice(0, 7),
      status: statusOf(at, at, today),
      label: `Date not confirmed, last held ${dayLabel(e.lastHeld)}`,
      lastHeld: e.lastHeld,
    };
  }

  return {
    mode: "unscheduled", date: null, month: null, status: "unscheduled",
    label: isDay(e.lastHeld) ? `Last held ${dayLabel(e.lastHeld)}` : e.dateRaw && !/^(n\/a|tbd)/i.test(e.dateRaw) ? e.dateRaw : "",
    lastHeld: e.lastHeld || null,
  };
}

/*
 * The events with their placement attached, so a render reads one object.
 * `notes` is research scaffolding and leaves here: the index hands these to a
 * client island, and anything on them is in the page source.
 */
export const placed = (events = EVENTS, today = todayISO()) =>
  events.map(({ notes, ...e }) => ({ ...e, ...coordsFor(e), at: placeEvent(e, today) }));

/*
 * City-level `lat` and `lng`, from lib/eventCoords.js, which
 * scripts/geocode-events.mjs writes once and which is committed. Applied only
 * while the entry's city and country still match the ones the row was looked
 * up from: an event that moves city loses its coordinates until the script is
 * run again, rather than being shown at the distance of the old one.
 *
 * Returns {} when there is nothing to add, so callers can spread it.
 */
export function coordsFor(e) {
  const c = COORDS[e.id];
  if (!c || c.city !== String(e.city || "").trim() || c.country !== String(e.country || "").trim()) return {};
  return { lat: c.lat, lng: c.lng };
}

const byDate = (a, b) => (a.at.date < b.at.date ? -1 : a.at.date > b.at.date ? 1 : a.name.localeCompare(b.name));

/*
 * Everything the index renders, in one pass:
 *
 *  strip       the next twelve months starting with this one, each with a
 *              count of dated events and, apart, of unconfirmed ones,
 *              including the zeros. The zeros are the point: a strip that
 *              skipped empty months would hide exactly what it is for.
 *  timeline    every event with a place on the calendar, past and future, in
 *              one chronological run of month groups, oldest first. Past
 *              events stay in their months rather than moving to a list of
 *              their own: the calendar is one timeline you scroll back
 *              through, not a split between what happened and what has not.
 *              A discontinued event known only to the year groups under the
 *              year, never under a month nobody announced.
 *  nowMonth    this month's key, which is where the timeline opens.
 *  unscheduled no date and no recent edition to infer one from.
 */
export function agenda(events = EVENTS, today = todayISO()) {
  const all = placed(events, today);

  const dated = all.filter((e) => e.at.status !== "unscheduled").sort(byDate);
  const ahead = dated.filter((e) => e.at.status === "imminent" || e.at.status === "upcoming");
  const unscheduled = all.filter((e) => e.at.status === "unscheduled")
    .sort((a, b) => a.name.localeCompare(b.name));

  const timeline = [];
  for (const e of dated) {
    const key = e.at.mode === "year" ? e.at.year : e.at.month;
    let g = timeline[timeline.length - 1];
    if (!g || g.key !== key) {
      timeline.push(g = { key, label: e.at.mode === "year" ? e.at.year : monthLabel(key), items: [] });
    }
    g.items.push(e);
  }

  const strip = [];
  const [y0, m0] = today.split("-").map(Number);
  for (let i = 0; i < 12; i++) {
    const ym = new Date(Date.UTC(y0, m0 - 1 + i, 1)).toISOString().slice(0, 7);
    const inMonth = ahead.filter((e) => e.at.month === ym);
    /* An inferred date is not a scheduled one, so it is counted apart and
       never folded into the figure that says how busy a month is. */
    strip.push({
      month: ym,
      count: inMonth.filter((e) => e.at.mode !== "inferred").length,
      unconfirmed: inMonth.filter((e) => e.at.mode === "inferred").length,
    });
  }

  return {
    today, strip, timeline, unscheduled,
    nowMonth: today.slice(0, 7),
    imminent: ahead.filter((e) => e.at.status === "imminent").length,
  };
}

/** "In 12 days", "Today", "Tomorrow", "On now". Exact dates only. */
export function countdown(at, today = todayISO()) {
  if (at.mode !== "exact" || at.status !== "imminent") return "";
  const n = daysBetween(today, at.date);
  if (n > 1) return `In ${n} days`;
  if (n === 1) return "Tomorrow";
  if (n === 0) return "Today";
  return "On now";
}

/*
 * Relevance is ours, checked against each event's own site, not imported from
 * the sheet these came from. It is a statement about who the event is built
 * for, not about whether it is a good event.
 */
export const RELEVANCE_LABEL = {
  high: "Built for people who build on Shopify",
  medium: "A Shopify merchant event with app developers in the room",
  low: "Not built for app developers. Worth it only to meet the people who are there",
};
