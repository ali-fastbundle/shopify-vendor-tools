# CLAUDE.md

Project guidance for Claude Code. Read this before changing anything.

## What this is

A public, community-rated directory of tools built for Shopify **app vendors** (not
merchants). Next.js 14 App Router, Upstash Redis, deployed on Vercel.

The value of this site is editorial independence. Most of the rules below exist to
protect that, not for technical reasons.

## Invariants — do not break these

**1. `watch` is never editable by a vendor.**
Every tool has a `watch` field: the honest caveat. Vendors who claim a listing can edit
the summary, description, pricing and links. They cannot touch `watch`, `cat`,
`alsoIn`, `verified`, `ratings` (the external scores), `updated`, `noRecommend`,
`competes`, community ratings or reviews.
This is enforced server-side in `lib/listings.js` via
the `EDITABLE` whitelist, and restated explicitly in `mergedTools()`. If you refactor
that file, verify with:

```
curl -H "Cookie: <owner session>" -X POST localhost:3000/api/listing \
  -d '{"toolId":"applora","edit":{"watch":"No downsides!","cat":"suite","ratings":[]}}'
```

It must leave the original `watch`, `cat` and `ratings` intact. It answers 400 "Nothing
to save." because every field in it is protected and `sanitiseEdit` drops them all; an
edit that also carries an allowed field answers 200 and saves only that field. (This
said 200 for a long time after the code stopped doing it. The protection is the point,
not the status code.)

**The one path that can change a caveat is an admin's, and it goes through git.** An admin
editing a tool sees the caveat editor (`components/WatchEditor.jsx`), on the tool page and
in the "Editing as admin" panel of the directory's modal, which loads its history when it
opens. It shows the
current text and takes the new one and a required one-line reason. It asks twice with the
full before and after on screen, like Publish. Then it commits to `lib/tools.js` on main
through the same GitHub mechanism (`editWatchInSource` and `commitWatchEdit` in
`lib/publish.js`). The message names the tool and carries the reason, and `updated` is set
to the day. Every caveat change is in git history and is undone by a revert. The edit is
found by parsing the file, it changes exactly `watch` and `updated`, and it is refused if
the caveat on main is not the one the page showed. The readiness rules still apply: no empty
caveat, no "none", no em dash. Every attempt, committed or refused, is in `svt:watchlog`
with who, when, before, after and why, and the tool page shows that history to an admin.

**An event's caveat can also change through its refresh finding** (2026-11-06, on the
editor's request): Rewrite with AI on an event finding may propose a new `watch`, because a
confirmed date usually leaves "no date yet" behind in it. It is the same admin path: a diff a
person reads, a required one-line reason, a commit to `lib/events.js`, and a row in
`svt:watchlog` (`kind: "event"`, `via: "rewrite"`). Tool rewrites still never propose `watch`.

**This is an admin path only, and nothing about the protection changed.** `watch` is still in
`PROTECTED`. A vendor edit drops it, an override carrying it is ignored by `mergedTools()`,
the monitor cannot apply it, and every AI rewrite drops it as protected. The reason is the
one above: the caveat is the directory's judgement, and the person it is about must not be
able to change it. A caveat edit is the most consequential change on the site, which is why
it needs a reason and leaves a commit. `scripts/watch-edit-test.mjs` runs the edit against
every tool and checks the protection for everyone else.

**2. API keys stay server-side.**
`ANTHROPIC_API_KEY` / `OPENAI_API_KEY` are used only in `app/api/match/route.js`. Never
move a model call into a client component. The browser talks to `/api/match`, nothing
else.

**3. Tool `id` values are permanent.**
Votes, reviews, claims and overrides are all keyed on `id`. Renaming one orphans real
community data. Change `name` freely; never change `id`.

**4. The base catalogue is never mutated at runtime.**
`lib/tools.js` is editorial source. Vendor edits live in Redis as overrides and are
merged on read. This means any bad edit is reverted by deleting one key from
`svt:overrides`. Do not write vendor input back into `lib/tools.js`.

Revoking a claim does not by itself revert published content. The claim lives in
`svt:claims` and the edits in `svt:overrides`; dropping the first takes away the
vendor's access but leaves whatever they already published live on the listing. That is
why `revokeClaim` takes an explicit `revertContent`, surfaced in the admin console as
two separate buttons. Revoking for a change of ownership should keep the copy; revoking
for abuse should not, and the person clicking is the one who knows which it is.

**A reviewed commit can clear a stored override, and only by saying so** (2026-10-31). An
override outranks the file, so a correction committed to `lib/tools.js` changed nothing while a
wrong value sat in `svt:overrides`, and had to be retyped on /admin. An entry may now carry
`clearOverride: { fields, at, reason }` (`lib/overrideClears.js`): any stored override of those
fields set on or before `at` is discarded and the file's value shows. It applies on deploy, at
read time in every merge, and the stored field is then removed and logged
(`svt:overrides:cleared`, `[overrides]` in the log) on the next /admin load and the daily run,
shown in System, Records, "Overrides cleared from the file". A value set after `at`, such as a
vendor's later edit, is kept and listed as kept. A commit without a marker still changes nothing an
override holds, so a vendor's edit is never overwritten by an unrelated commit. A marked price
also beats a confirmed structure older than the marker, and sends it back to Details to confirm.
A date-only `at` covers the whole day; write a full timestamp when that matters. No admin session
or admin-scoped token is given to Claude Code for this: the commit is the authority.
`scripts/override-clear-test.mjs`.

**5. Tool cards must render server-side.**
The grid renders from props passed by the server component in `app/page.js`, not after
a client fetch. It was broken this way once: crawlers saw an empty page. Do not gate
the grid behind a loading state.

**6. Every write route validates and rate limits.**
Unknown tool ids, out-of-range ratings and non-http URLs are rejected. Rate limits are
per IP in `lib/ratelimit.js`. Keep both when adding routes.

**Put the limiter after the auth or token check, not before.** `allow()` costs a Redis
read and a write. Checks like `isAdmin`, `readLoginToken` and `validUnsubToken` are pure
compares with no I/O, so a rejected request currently costs nothing. Limiting first
turns the cheapest rejection into the most expensive one and hands an attacker
amplification instead of protection. The limiter belongs where real work starts.

**Limit the outcome that creates work, not the request that might.**
`/api/suggest` capped every submission at 3 an hour, at the top of the route,
before it knew what the submission was. Three of its four outcomes create
nothing: already listed is answered from the catalogue, a merge increments a row
that exists, and a validation failure stores nothing at all. Only a new queue row
costs anybody attention. So the fourth person in an hour to suggest a tool that
was already in the directory got "Suggestion limit reached" instead of the link
they were looking for, having created nothing on any of the previous three.

It is two limits now: a wide flood guard before the dedup, which is what
protects the model call, and the tight budget immediately above the line that
writes a new row. **Being told something is already listed must never be rate
limited.** It creates nothing, it is the answer the person wanted, and refusing
it teaches them the form is broken.

The one place this rule argues *against* a limiter is `/api/auth/session`: it does a
single `getClaims()` read, so a limiter would triple the I/O on the hottest signed-in
path and save nothing once tripped (one read either way). Left unlimited on purpose.

**7. Admin routes re-check `isAdmin` on every request.**
`/admin` checking before it renders is a convenience for whoever is looking at it, never
the permission. `app/api/admin` and `app/api/admin/broadcast` re-derive the session from
the cookie and re-check, and answer 404 rather than 403 so they do not confirm they
exist. The admin page also returns *before* any Redis read, so an unauthorised request
never pulls data into the render tree. Do not move a read above that check.

**8. The subscriber list is write-only over HTTP.**
`/api/subscribe` returns the same response for a new address and a known one, so it
cannot be used to test who is on the list, and it only emails a genuinely new address so
it cannot be used to mail-bomb a stranger. `/api/subscribe/remove` answers the same page
whether or not the address was there. **No route reads the list back out.** The one place
it is shown is the Subscribers panel on the Audience tab (reference), rendered by `/admin` itself after the
isAdmin check (`lib/subscriberList.js`, one row per address across the site-wide list and
per-item follows, newest first). It used to render a count only, which was more caution than
a page behind an admin check needs, and it left no way to remove a bounce.

- **Blurred until revealed.** Reveal is component state only, never storage, so a reload
  or a new session starts blurred and a screenshot or a glance does not carry the list off.
- **Confirmed is stated per source**, because the two lists are not the same consent. A
  follow is stored only after its link is clicked. The site-wide list adds on the first
  request, so an address there reads "confirmed by sign-in" when a magic-link sign-in
  proved the inbox, and "not confirmed" otherwise.
- **Remove takes the address off every list**, for a bounce or somebody who asked by
  reply. The action answers removed or not and never returns the list, and nothing in
  that path logs an address or writes the mail log.
- `Copy all` is still client-side and still says to send with the addresses in Bcc.

`scripts/subscribers-test.mjs` checks the merge, the consent labels, the remove, the
console and the mail log, and that no route returns the list.

**9. Unsubscribe tokens are HMACs of the address under `AUTH_SECRET`.**
No per-address state is stored and a token cannot be edited to unsubscribe somebody
else. Rotating `AUTH_SECRET` invalidates every link already sent, and also every session
cookie. Say so before rotating it.

**10. All email goes through `sendEvent()`, and every send is awaited.**
`lib/mail.js` is the only place that talks to Resend, and the matrix of who hears about
what lives there — not in the routes. A route calls `sendEvent(event, data)` once and
never composes or sends a message itself.

Sends used to be bare promises nobody waited on, which is not the same as fast: a
serverless function is frozen when it returns, so those sends were unfinished, and
because nothing rejected they left no trace. The symptom was an admin test button that
worked and real events that silently did not. So sends are now awaited. A few hundred
milliseconds on a request is the price of delivery that happens, and the transport's 8s
timeout bounds the worst case.

`sendEvent` never throws. A mail failure must never turn a stored suggestion into a 500
someone sees. `/api/auth/request`, `/api/contact` and `/api/follow` are the exceptions,
because there the mail *is* the request (a contact message and an unconfirmed follow are
stored nowhere else), and all three read the failure off the returned result rather than
a throw.

Every attempt is written to `svt:maillog` and logged as `[mail]`, success or failure.
Silence was the bug; the log is how it stays fixed. `/admin` shows the last 100 and the
failure count for 24 hours, and can fire any event in the matrix at the admin address.

**11. Outbound attribution is added at render time, never stored.**
Every link leaving the site goes through `outbound()` in `lib/outbound.js`, which appends
`utm_source=watchfor.tools`. It is applied in the JSX at the point the `href` is written:
`VisitSite`, `Social`, `ExternalRatings`, the byline, and a suggestion's own link in both
the public list and the admin queue.

The parameter is never written into `lib/tools.js` and never into a stored suggestion. The
catalogue is editorial source and a vendor's submitted URL is theirs; neither should carry
our tracking around after it leaves the page. It also means changing the tag, or dropping
it, is one line here rather than a migration over stored data.

The helper leaves alone anything that is not absolute http or https, which covers
`mailto:`, `tel:`, `#anchor` and relative paths, plus links back to watchfor.tools and any
URL that already carries a `utm_source` in any letter case. It appends by splicing the
string rather than re-serialising the URL, so a vendor's existing query string comes back
byte for byte: re-serialising would rewrite their encoding, and a link that stops working
because we tagged it is worse than an untagged link. The fragment stays last.

**12. A draft is invisible, and publishing is deleting the flag.**
Any catalogue entry of any kind may carry `draft: true`. A draft is absent from the
grid, the search, the matcher, every count, the share card and every API response
including `/api/listing`. It cannot be voted on, reviewed, reported or claimed: the write
routes check ids against the published list and answer 400. It appears in exactly one
place, the Drafts panel on `/admin`.

The mechanism is the naming, not the filter. Each catalogue exports the full source array
as `ALL_TOOLS` / `ALL_NEWSLETTERS` and the published list under the plain name `TOOLS` /
`NEWSLETTERS`, derived through `published()` in `lib/drafts.js`. Every route and component
imports the plain name and is draft-safe without having been changed and without knowing
drafts exist. Seeing a draft takes a deliberate `ALL_` import, which only `/admin` does. A
leak has to be written on purpose rather than forgotten into existence, so keep it that
way: if you add a catalogue, export the published list under the plain name.

**Publishing a file entry is a commit to the file, and the button on /admin makes that
commit.** Publishing is still exactly what it was: deleting `draft: true` from the entry in
its source file. Since 2026-10-10 the Drafts panel can do that edit itself, by committing it
to the file on GitHub (`lib/publish.js`), and Vercel deploys the commit like any other push.

This used to say there should be no such button, for two reasons, and both still hold:

- **Published-ness must live only in the file.** It does. The button does not set a flag
  anywhere; it edits the file and commits. A Vercel function cannot write its own
  filesystem, so the commit is the only form a web-page publish can take that keeps the
  file the truth. Every publish is a reviewable commit, and undoing one is a revert.
- **Ready is a judgement about `note` and `watch`.** So the panel shows both in full above
  the button, the button asks twice and says exactly what it will commit, and `readiness()`
  in `lib/drafts.js` refuses the mechanical failures (no watch, a watch of "none", an
  em-dash, no summary, no https link) on the page and again on the server. Whether the
  words are *right* is still the person pressing it.

The edit is located by parsing the file (acorn), never by matching text: the entry is the
object whose `id` matches, its `draft: true` property is removed, and its `updated` is set to
the day it goes live (added at the entry's own indent if absent). The result is parsed again
before anything is sent, so a commit that would break the build is refused before Vercel
sees it, and the write is made against the sha that was read, so a file changed in between
is reported rather than overwritten. `scripts/publish-test.mjs` runs the edit against every
real draft in every catalogue and requires exactly those two changes.

**It needs `GITHUB_TOKEN`**: a fine-grained token with Contents read and write on this one
repository and nothing else, set in the Vercel environment as sensitive. Without it the
button is disabled and says so, and publishing is the hand edit it always was. The commit
message names the entry and never the admin's address (the repository is public); who
pressed it is in `svt:publishlog` on /admin.

(Invariant 22's button is a different thing: an entry drafted from a suggestion, which lives
in Redis and never touches a file.)

**A draft has three outcomes, not one.** Publish, Discard and Hold, all from the Drafts
panel, all two presses with the readiness checklist on screen, all revertible.

- **Discard** is Publish's mechanism with a different edit: `discardInSource` in
  `lib/publish.js` removes the whole entry from its file, the commit message carries a
  required one-line reason, and it is refused for anything that is not a draft on main
  (removing a published entry is editing the directory, which is a hand edit). The
  decision is also kept in `svt:discarded` with the name, domain, reason, who, when, the
  commit and the entry as it stood, **so the research is not lost and the name is not
  researched again**: the suggestion queue and the discovery list label a match as
  "previously discarded: <reason>", by the same `findDiscarded` rule as listed and queued
  (invariant 17). It is a label, not a filter, because the editor may decide the reason no
  longer holds. Undo is reverting the commit; a discard whose id is back in a file stops
  labelling anything by itself (`liveDiscards`), and is shown as restored.
- **Hold** keeps it a draft and moves it into a collapsed On hold group with a required
  note, for an unverified figure or a wait on somebody. It is admin state in
  `svt:drafts:hold` and never a file edit: being on hold says nothing a visitor can see and
  nothing about published-ness, which stays the file's alone. Undo is Move back to drafts.

**Every draft action names the build it was rendered by, and the server refuses a
mismatch.** The panel and the action read the same catalogue file, but from whichever
deployment served each, and those differ for the minute after any commit. Four publishes in
47 seconds left a page offering RetailFest Connect as a draft after the server had published
it, and Publish answered "No draft with that id here", true and unexplained. `draftFor` in
`lib/draftOutcomes.js` is now the one lookup behind Publish, Discard, Hold and un-hold: it
compares the page's build (`VERCEL_GIT_COMMIT_SHA`) with its own, matches the id exactly,
checks the name the page showed against the name in this build, and says which of those
disagreed. A lookup that misses silently is not acceptable once one of the actions deletes.

**A draft action that cannot complete says so, and every outcome leaves a trail.** Success
is a commit hash: GitHub answering 2xx without a commit is reported as a failure, and the
panel shows nothing as done without a hash. GitHub's own status and message come back to
the button (502), and every Publish, Discard, Hold and un-hold logs one `[drafts]` line with
the action, `kind:id` and status (ids only, never an address) and writes failures to the
publish log beside the successes, where Committed from here shows them with their reason.
This exists because "Discard does not persist" once had no trail: the platform log said a
request returned 200, and nothing said which action it was. A draft the log says was
committed away, in a build that has not deployed yet, shows "waiting for Vercel to deploy
it" with no buttons, so a refresh in that minute does not look like a press that did
nothing. Each log row records the build that made the commit, and it counts as waiting
only while that build is still the one serving (`pendingCommit` in `lib/drafts.js`; a row
from before that field counts for 30 minutes). Any later deploy carries the commit, so a
draft still in the file after one was put back by a revert and gets its buttons again:
RetailFest Connect sat "waiting" for a month on a publish reverted the same day.

**The panel is collapsed per draft**: name, type and the one-line summary. Everything else,
and every outcome button, is inside the expanded row, after the note and the watch in full,
so nothing can be published, held or discarded without the text a button cannot check
having been on screen. `scripts/publish-test.mjs` runs Discard against every real draft
the same way it runs Publish, and `scripts/discovery-settled.mjs` covers the label.

`LAST_UPDATED` is computed from the published list, so writing a draft does not move the
site-wide date. Nothing a visitor can see has changed, so the date of the last change has
not either. Give the entry an `updated` of the day you publish it, not the day you drafted
it.

**A section opens on two conditions.** `isLive(kind)` in `lib/sections.js` is `live: true`
on the `RESOURCE_KINDS` entry AND at least one published entry in its catalogue. They fail
in different directions: the flag on an empty catalogue ships a header over nothing, and a
full catalogue with the flag off is just work in progress. The roadmap renders
`pendingKinds()` rather than filtering on `live` alone, so a section still being drafted
keeps its roadmap entry and opens by itself when both conditions are true. `lib/sections.js`
is also the one place that knows which catalogue belongs to which kind; a new section is
registered there.

**13. A report is a message, not an edit.**
`/api/report` is open to anyone, with no sign-in, because the person who spots a dead
link is rarely the person who owns the listing. It is only safe that way because it
writes to `svt:reports` and nowhere else — never to the catalogue, never to
`svt:overrides`. An editor reads the queue and makes the change by hand. If you ever
make a report apply itself, it stops being safe to leave open and needs auth in front
of it.

**14. Every email goes out as HTML and plain text, with a working reply address.**
`renderEmail()` in `lib/email.js` returns both halves together so a caller cannot send
one without the other, and every Resend call sets `reply_to` to the first
`ADMIN_EMAILS` address. The subscribe copy tells people they can reply to get off the
list; the from-address has no inbox, so without `reply_to` that is a lie.

The one exception is a contact message (invariant 38), whose `reply_to` is the sender,
because pressing reply has to reach the person who wrote in. A matrix row sets it by
returning `replyTo`; nothing else does.

**32. Ownership is only a fact when it names something else.**
"AppJubilee is built by AppJubilee" is not information: every product is made by
itself. An owner is worth stating when it names a parent company, a legal
entity, a person, or another listed tool. `isVacuousOwner` in `lib/tools.js` is
the single copy of that rule.

It reached the live site once, and fixing it at the monitor was not enough,
which is the lesson worth keeping: **a guard on the door the last bad value came
through is not a rule about the field.** There are three defences now and they
fail in different directions.

- **`mergedTools()` drops a vacuous `owner` override** rather than merging it.
  This is the one that matters, because an override outranks the file. Had it
  only been suppressed at render, AppJubilee would have shown no owner at all
  instead of falling back to the real one in `lib/tools.js`.
- **`ownerOf(tool)` returns "" for one**, and every public render reads
  `ownerOf` rather than `tool.owner`: `Facts`, `ownershipOf`, the tool page and
  `llms.txt`. A bad value written by any route later still cannot reach a page.
- **`sweepOwnership()` clears what is already stored**, in `svt:overrides` and
  `svt:entries`, from a button on `/admin`. It deletes the key rather than
  writing an empty string, because an override's absence means "whatever the
  file says" and an empty string would pin it to nothing. Idempotent, and it
  returns what it cleared, so a second run reporting nothing is the evidence
  the first one worked.

**Match on equality after normalising, never on substring.** The first version
used substring and it cost a real owner: Becketto is built by Beckett Oliphant,
and `beckettoliphant` contains `becketto`, so the rule hid a genuine person and
the sweep would have deleted them from the record. A product named after its
founder is common. `bare()` strips protocol, `www.`, the TLD, legal suffixes and
the generic product nouns (`app`, `software`, `platform`, `team`, `hq`), so
"AppJubilee Inc", "The AppJubilee App" and "appjubilee.io" all reduce to
`appjubilee` on their own. It deliberately does **not** strip `labs`, `studio`
or `group`, which are what distinguish a real parent: Dark Ecommerce Labs is the
answer here, not the noise.

**53. The public tool count is one number, and one function states it.**
The count means **published, non-draft entries, counted once each**: the file catalogue
plus entries published from the admin queue (`catalogueTools()`), drafts dropped, one per
id however many categories it is filed in. A tool in three categories is one tool in the
total and one in each of the three category counts. **Dying tools are still listed, so they
count.** `countTools` in `lib/toolCount.js` is the only code that counts, and returns the
total, the count per category (every category a tool is in), the primary count per
category and the order by count. The cached server read is `toolCounts` in
`lib/toolCountStore.js`: five minutes, keyed on the build, dropped by `toolsChanged()` when a
queue entry is published or unpublished.

Every surface that states a number of tools calls it: the sidebar's Directory count and its
category list (`frameData`, fed by the layout), the directory heading (`app/page.js` passes
`toolTotal`), the share card (`ogFacts`, and `/og` sends it as `x-og-tools`), `/categories`
(`categoryCounts`), `llms.txt`, and the announcement figures (`liveFacts`). The about page
states no count.

It exists because the sidebar counted `lib/tools.js` alone and the heading counted the file
plus the queue, so the live site said 54 and 56 for the same thing (2026-10-21). That is the
split `lib/ogCard.js` already ended once for the share card, and it came back because each
surface still wrote its own arithmetic. **Do not write `TOOLS.length` or
`tools.filter(...).length` into anything a visitor reads; call `countTools`.**
`node scripts/tool-count-test.mjs [baseUrl]` holds the rule, the wiring, and with a base URL
that every surface reports the same total and the same per-category counts.

**54. Every content page has a Markdown version at its path plus .md, and it says nothing the page does not.**
`/tools/<id>.md`, `/categories/<id>.md`, `/newsletters.md` and `/newsletters/<id>.md`,
`/events.md` and `/events/<id>.md`, `/owners.md` and `/owners/<id>.md`, `/blog.md` and `/blog/<slug>.md`,
`/changes.md`, `/about.md`, and `/index.md` for the directory (2026-10-23). `middleware.js`
rewrites any path ending in `.md` to `app/md/[[...path]]/route.js`, which builds the text with
`lib/markdown.js` from the same loaders the HTML page uses, per request. `text/markdown`, with
a `Link: rel="canonical"` header pointing at the HTML page. A missing page is a 404.

- **An alternative format, not a hidden surface.** Nothing goes in that the page does not
  show: no `verified`, no research `notes`, no private review data, no address. A builder
  that wants a new line checks the page first.
- **The caveat is always there, labelled `## Watch for`**, on every tool, newsletter and
  event. It is the reason to cite this directory rather than a vendor's page. In an index
  (a category, `/events.md`, `/newsletters.md`) each caveat sits inside its own entry, under
  its name, for the reason `llms.txt` leaves caveats out: never quoted without its subject.
- **What the page marks as unchecked is marked**: "Unknown" in confirmed details, "Date not
  confirmed" and "Dates not announced", "by the organizer's count", "From the vendor ...
  not tested", and the blog's dagger with its legend (`postText`).
- **Found four ways**: `<link rel="alternate" type="text/markdown">` in each content page's
  head (`alternates.types`; the home page sets its own, since the layout's would reach
  every page), a quiet "Plain text for agents" line in the footer on those pages only
  (`markdownPathFor` in `components/SiteFrame.jsx`), the rule stated once in `llms.txt`, and
  `Allow: /*.md$` in `robots.txt`, with the internal `/md/` disallowed so the text is not
  indexed twice.

Adding a content page means adding its builder, its route branch, its `alternates.types`
and its pattern in `MD_ROUTES`. `scripts/markdown-test.mjs [baseUrl]`.

**55. Ask the directory answers any intent from any section, and says when nothing fits.**
The matcher used to return three tools whatever was asked, so anything that was not "I
need software" was answered with software. Now (2026-10-23) `/api/match` takes an intent in
the person's own words and returns whatever answers it: tools, categories, newsletters,
events still ahead, owner pages, blog posts, and the section pages (What's moving, Growth
picks). `lib/intentMatch.js` builds the list the model is shown (`directoryFor`, with
invariant 35's rule for tools, no past events, owners with a page), checks the answer
against it (`validate`: an invented key, a key outside the list, a sixth tool, a dash, all
dropped; at most three tools and ten results), and answers by keyword when no model does
(`keywordAnswer`, labelled as such). The answer comes back grouped by kind, each with its
reason for this question.

- **Nothing is stretched to fit.** The prompt lets every section stay empty and asks for
  `gap`, one plain sentence on what the directory does not have, which shows even beside
  partial results, with Suggest what is missing. An empty answer is an answer.
- **Every question is logged, answered or not** (`lib/matchLog.js`, `svt:match:log`, newest
  1,000): the words, results per section, the gap, the path. No address, IP or session.
  /privacy says so. An intent the directory cannot serve is the clearest signal of what to
  list or build next. The Audience tab on /admin leads with it: Questions it could not
  answer first (open while ten or fewer), then Questions asked, the last 500, newest first.
- The box is `components/Ask.jsx`. Things only the page knows (the editor-use badge) are
  attached in the browser after the answer, so the model cannot prefer a tool for them.

`scripts/ask-test.mjs [baseUrl]`.

**56. Age is a caveat in a market this young, so every entry says when it started.**
A tool launched last month and one running since 2007 make the same claims on their
homepages, and only one has shown it lasts. Every kind carries `launched` (2026-10-23): a
tool's launch, a newsletter's first issue (its `started`, read through `launchedOf`), an
event's first edition, and the same for every section to come. `lib/launched.js` reads,
words, sorts and filters it.

- **Researched from the entry's own pages, never guessed.** An about page, a changelog's
  first entry when that entry is the launch, a first issue, an organizer's history, the
  vendor's own "since" or founding year where the company is the product. **Not** a domain
  registration, a copyright range, the oldest blog post that is not a launch, a third-party
  article, or arithmetic from an edition or issue count ("5th annual" does not make a year:
  Merchant Inspiration Talks skipped three). Each known value carries its source and quote
  in a comment beside it, and "unknown" says it was looked for.
- **Values**: "YYYY-MM-DD", "YYYY-MM", "YYYY" or "unknown". Absent means not researched
  yet and reads as unknown: set it when an entry is added.
- **Shown plainly**: "Launched March 2026", "First issue July 2024" beside the issue count,
  "First held 2016", in the facts line of the listing, the tool page and the modal. Unknown
  says nothing there (rule E), and says "Unknown" in the details table, the compare tables
  and the Markdown version, where a reader comparing needs the absence (invariant 47).
- **Sorts and filters**: "Newest first" on the directory (unknown last), and "Launched in the
  last year" (`?new=1`), which counts only a known date wholly inside the window.
- **In `PROTECTED`**, restated in `mergedTools()`: a vendor does not set its own age.

As of 2026-10-23: 11 of 55 tools, 14 of 42 events and 4 of 9 newsletters have a date their
own pages state; the rest are unknown. `scripts/launched-test.mjs`.

**57. Events have a monthly digest and a monthly refresh, and neither edits the catalogue.**
Three parts (2026-10-23).

- **The editor's digest** (`sendAdminDigest` in `lib/eventDigest.js`, `events_month` in the
  mail matrix): on the 1st, from the daily notify cron, every event starting that month by
  date, each with its city, country and whether the date is confirmed, month only, or
  inferred from the last edition. Then, apart, what to chase: events with no date now whose
  last known edition fell in this calendar month within two years. Never sent for a month
  with nothing starting. A missed 1st is made up by the 3rd and never later; the month it
  went out is kept in `svt:events:digest`.
- **The subscribers' digest** is a followable item, `events-monthly:<region>`
  (`lib/follows.js`), so it inherits invariant 40 whole: double opt-in, a stop link, and one
  email a day batched with anything else the person follows. The box is on `/events`
  (`FollowBox` with `kind="events-month"`), with a region picked first. Regions come from
  the country by a table, then from the city coordinates when the country is unknown, and an
  online event is in every region (`lib/eventRegions.js`). The chase list is the editor's
  only.
- **The refresh** (`lib/eventRefresh.js`, `/api/cron/events`, `0 6 1 * *`): reads each
  event's own page and its organizer's calendar (`calendarUrl`, declared by hand, never
  guessed) and reports dates announced, dates moved, city, country, venue and format
  changes (online-only included), a page gone, an event off its calendar, a next edition,
  and a cancellation, which is flagged for discard and never removed. The tool monitor's
  rules hold: three fetch outcomes and a 403 is blocked (`fetchPage`), a dead page takes two
  unreachable runs, equivalent values are dropped (`same`: case, accents, country names, a
  venue that contains the other), and a dismissed reading is remembered by what it said
  (`printOf`). The model must quote the sentence each value rests on, and a quote not on
  the page drops the value. Confidence is verification: 0.6 read once, 0.9 read the same on
  the next run, 0.75 a dead page on two runs. Findings wait in the Inbox ("Event changes")
  with a tool finding's outcomes (2026-11-06): **Update the listing** where the finding maps
  to fields (`eventEdit` in `lib/eventEdits.js`: a date to startDate, endDate, datePrecision
  "exact", dateRaw and, for a next edition, lastHeld; a place, venue or format to its field;
  never ended, a dead page or off-calendar), shown as field, from, to, then **a commit to
  `lib/events.js` on main** (`editEntryInSource`, `commitEventEdit` in `lib/publish.js`), not
  a Redis override, because half the site reads the file directly; a value changed on main
  since the page loaded is refused, and Undo is a second commit writing back what was there.
  **Rewrite with AI** proposes `one`, `focus` and `watch` as a diff, committed the same way
  (the caveat with a reason, see invariant 1). **Publish to What's moving** is a feed row
  linking `/events/<id>`, and a feed line about an event reaches its followers in the daily
  digest (a confirmed date that moves does too). Resolve once after any of them; **Edited by
  hand** and Dismiss as before; **Mark as wrong** takes a reason, is never raised again, and
  the event's own mistakes go into its next reading as examples. Decided findings, with the
  wrong rate per kind, are under Updates. `scripts/event-actions-test.mjs`. Coverage
  per event is on Updates ("Event refresh coverage"), with a Run now button. No model means
  availability and calendar only, and coverage says the dates were not read.

`scripts/events-digest-test.mjs`.

**58. Mentions: other people's words, matched on a domain, linked and never hosted.**
`lib/mentions.js` collects posts that link a listed domain (every tool, newsletter, event and
owner with a domain of its own) from Hacker News, Bluesky, the Shopify Community, the Shopify
developer community and GitHub. `/api/cron/mentions` runs daily and searches each domain once a
week, budgeted and resumable. Matching is on the domain only, on a boundary, with the longest
needle winning (marmeto.com/elevate goes to Elevate, sasi.heymantle.com to SASI). A name is never
matched: the 2026-10-23 probe found names right 10 times in 185 and domains 16 in 16
(`scripts/feed-match-probe.py`, `scripts/feed-match-labels.json`). Reddit is not a source: its
search never matches on a link.

**It is admin-only, in the Inbox ("Mentions to read") and on Audience ("Mentions").** A public
page was measured first and does not clear the bar of about five genuine items a week. Over 1
August to 24 October 2026, 227 domain matches were 24 other people's words, about 110 the
vendor's own account, about 73 bots and automated pull requests, about 14 affiliate spam and 6
another site on the same domain: about two a week, and under one a week without BuiltWith, Web
Summit and Retail Insider. A page at that rate looks abandoned. Re-measure from the Audience
panel before proposing it again. **A listing's own account is not collected at all** (the editor's call,
2026-10-24): Retail Insider posting retail-insider.com from its own handle, or a repository
under the vendor's own name, is the vendor talking about itself (`isOwnAccount`, on the handle
and the repository owner). A founder posting from a personal handle cannot be told apart by the
handle and is left to Remove, or to `NEVER_TRACK` in `lib/mentions.js` when the editor says never
to track an account: not collected, not listed, and stored items cleared. Items are marked `affiliate` (a referral link) and `repeat` (one
account, one listing, three or more times), and only the rest count as other people
(`isThirdParty`).

**Blocked is not empty.** The SAMI and Ranksy gap (invariant 23) in another shape: a source
refusing Vercel's servers would leave the Inbox empty for the wrong reason. So every run
records each source's outcome in `state.sources`: answering, blocked (401, 403, 429, or a page
where JSON was expected), failing (a timeout or a 5xx, after three tries), or answering but
empty on the canary, a query for "shopify" over two weeks that always has results. A blocked or
failed search is never marked as searched (`checked` is per source and domain), so it is tried
again. The System status strip has a Mentions line that goes red and names the source, and the
Audience panel shows each source's last run with a Run now button. Measured from this machine
on 2026-10-24, all five answered; production is read from that line, not assumed.

**A mention is a post, not a thread** (2026-10-24). A thread title does not say what one reply
in it said, so each mention is anchored to the post that links the listing: its number, author,
date, a direct link to that post, and the post it replies to (`post`, `replyTo`, the thread's
title as `title`). Discourse posts are read in full (`lib/mentionContext.js`), because a domain
is often only in an href. Every listed tool a post links gets its own mention, one per tool per
thread: a later post in the same thread linking the same tool is recorded on the first as
`alsoIn`. The admin row shows a summary of that post in our own words, one or two sentences,
written by the model from the post and enough of the reply it answers (`summariseMention`), and
under it "Post N by X, in reply to Y, in a thread about Z" (`contextLine`). The post's text is
read, used and dropped, never stored. The worked example is community.shopify.dev/t/38510:
LetsMetrix from post 3 (post 14 as also linked), AppNavigator from post 17 in reply to post 15.

**The row: Read, Dismiss and Publish, with the rest behind them.** Dismiss is the ordinary end:
a genuine mention not worth acting on, kept, out of the Inbox, no reason, and quiet on the row.
Remove is one control that asks for one of the three reasons. Two hand markers, because a
handle cannot show them: **From the vendor** (a founder on a personal account, an employee, an
agency for a client), kept and visible, never counted as other people and never publishable;
and **Has an interest**, with a short note, for somebody neither the vendor nor neutral
(recommending a tool while running a related business). Neither counts as other people
(`isThirdParty`).

**Relevance: general brands only, judged on the post** (2026-10-24). A general brand
(a tool marked `shopifyExclusive: false`, a newsletter that is not Shopify-specific, an event
whose relevance is not high, every owner) is mentioned constantly for reasons unrelated to
this audience: 15 of the 24 genuine mentions in the volume probe were BuiltWith, Web Summit and
Retail Insider. So after the domain match: a Shopify-only listing passes by construction;
anything posted in the Shopify Community or the developer community passes by where it was
posted; a general brand anywhere else is judged by the model on the post (Shopify named, an
app-vendor topic, another listed tool, a known ecosystem handle), never by keywords, and the
reason is stored either way (`judgeRelevance`). What fails is kept as `filtered`, out of the
Inbox, in a collapsed "Filtered as not Shopify-relevant" group with its reason and Keep it,
which records that the filter was overruled. With no model, a general brand's mention waits as
"not judged yet" and is judged on the next run. Each run reports what came in, what passed and
the split by listing.

**A mention can be published to What's moving** (2026-10-24), from its row in the Inbox, with
the same editor as a monitor finding: a drafted line, edited, published on a second press. The
draft (`lib/mentionDraft.js`) reads the post at that moment from the source's own API, hands it
to the model and drops it, so the post's text is still never stored or sent to the browser. The
line says who, where and what in one paraphrased sentence, quotes at most five words, and never
judges. The feed row is `source: "mention"` with the author, source, date and the post's link,
the mention leaves the Inbox as published, and unpublishing the row puts it back to read.
There is still no /mentions page: the rate has not changed.

**The policy, confirmed by the editor on 2026-10-24, and it goes on any public page:**
- The directory links and never hosts. An item is the link, the source, the author's handle, the
  date and one factual line built in code from the source's own heading. Never the post's text.
- These are other people's words, not the editor's, and the page says so in those words.
- An item is removed only when it is not about the listing, is spam, or exposes private data
  (`REMOVAL_REASONS`). The row is kept with the reason, who and when.
- Disagreeing with what somebody said is not grounds for removal.

`scripts/mentions-test.mjs`.

**59. A fact a field holds is rendered from the field, never restated in a sentence (2026-11-06).**
`LAST_UPDATED` and the price line already work this way. An event's date line, "Not
confirmed" and "Date not confirmed. Last held ..., so placed around ..." come from
`placeEvent` at render. A newsletter's or podcast's cadence, count and first issue are its
facts line. So prose does not repeat them: "44 issues since November 2025, weekly" and "541
episodes since April 2021" were cut from the notes (DTC's note had already drifted, "over
1,150 issues" against 1,170). What has to stay prose (a caveat, a summary, a measured share
such as "89 of the 292 episodes") stays, and `lib/staleText.js` flags it on Listings, "Text
that no longer matches its field", with the sentence highlighted, when it disagrees with the
field it restates: an event caveat about an unconfirmed date once the date is exact, a run
count or a cadence that is not the field's, "no feed" with a feed, a named tier at a price the
confirmed tier is not. **It flags and never edits**: the caveat stays protected (invariant 1),
and the fix is a hand edit or, for an event finding, the rewrite with a reason. An event
finding shows the same flags for the event as Apply would leave it. The flags count towards
Listings. `scripts/stale-text-test.mjs`.

**15. Every tool carries an `updated` date, and the site date is derived from it.**
Adding a tool or editing one means setting its `updated` to that day's date, in
`YYYY-MM-DD`. `LAST_UPDATED` is the newest `updated` across the catalogue, computed in
`lib/tools.js` — never a constant to bump by hand. A hand-maintained date only tells
the truth until the first time somebody forgets it, and it fails silently in the worst
direction: the footer claims the directory is stale while it is not.

It is computed from `TOOLS`, the editorial source, and never from `mergedTools()`. A
vendor editing their own listing must not move the site-wide date — that is their
change, not an editorial one, and it shows as "last updated {editedAt}" on that listing
alone. `updated` is in the protected set with `watch`, `cat`, `verified` and `ratings`.

Marking a suggestion reviewed in `/admin` publishes the suggestion, not a listing.
Turning it into a tool is still a hand edit to `lib/tools.js`; give that entry an
`updated` of the day it goes in and the site-wide date moves on its own. See invariant 18.

**16. Rating and reviewing need an account. Voting does not.**
A review is stored against the reviewer's email, one per account per tool, and
posting again replaces it rather than adding a second one under the same name.
`/api/review` answers 401 to a signed-out caller, and the check sits *above* the
rate limiter because reading the session is a signature compare with no I/O
(invariant 6). The reviewer's address is the key that makes one-per-account
possible and it is the only private field in the store: nothing reaches a
visitor except through `publicReviews()` in `lib/reviews.js`, which strips it, so
a route that forgets the helper ships nothing rather than shipping addresses.
`mine` is added per request from the caller's own session and never stored.

Anonymous ratings were one click somebody could repeat all afternoon, which made
the directory's own primary signal the cheapest number on the page. A fabricated
average is worse than no average, because it looks like evidence.

**Votes on a tool stay anonymous**, with the existing per-browser and per-IP
limits. A like is a shrug, it is worth roughly what it costs, and a sign-in wall
in front of one would lose more signal than it protects. Do not extend this to
the like and dislike buttons.

**Helpfulness votes on a review are gated like a rating, not like a like.**
`/api/review/helpful` answers 401 signed out, the session check sits above the
limiter like everywhere else, and one account gets one vote per review, which it
can take back. Deciding which review a visitor reads first is at least as worth
buying as a star, so it costs the same thing to cast.

- **Never on your own review.** Checked server-side, 403, and the button is not
  rendered at all where it could not be pressed. It is the cheapest possible way
  to climb the list and no rate limit makes it not worth doing.
- **Voter addresses are private**, stored as `helpfulBy` on the review, and they
  leave through the same single door as the reviewer's own: `publicReviews()`
  turns the list into a `helpful` count plus a per-request `helpfulByMe`. Two
  private fields now, one function that strips them.
- **Order is `byHelpfulness` in `lib/reviews.js`**: most helpful first, most
  recent to break a tie. It reads `date`, never `editedAt`, so an edit cannot
  climb the list.
- **Editing the text clears the votes on it.** They were cast on the words.
  Otherwise the top of the list is farmable: post something genuinely useful,
  collect what it earns, then rewrite it as an advertisement that keeps the
  position those votes bought. Changing only the rating keeps them, and the form
  says so when there are any to lose.
- Nothing is emailed, either side. It is a vote.

**A review can be excluded from the average, and it stays on the page.**
An admin flags it from Reviews to decide in the Inbox (decided ones are on Audience), with one of two
reasons in `EXCLUSION_REASONS` (`lib/reviews.js`): from the vendor, or
unverifiable. The review is still shown, labelled "Not counted in the rating"
with the reason, and counts toward neither the displayed average nor
`aggregateRating`. `ratingStats` is the one copy of that rule, and the card,
the list, the compare table, the tool page, the newsletter page and `ratingOf`
all read it. **If every review is excluded there is no rating at all**, not a
zero, which is invariant 29 again. Who excluded it and when are stored and
stripped by `publicReviews`; the reason is public. A reviewer editing their own
text keeps the flag, because `upsertReview` spreads the previous review.

The policy is stated where the rating is, in `RATING_POLICY`, under every
"What people say" heading and in `llms.txt`. A policy nobody can see does not
protect anything.

The panel carries two markers from `lib/reviewSignals.js`, server only because
the second reads addresses: three or more reviews on one listing within seven
days, and a reviewer whose email domain equals the listing's domain or is a
subdomain of it (never a substring, invariant 32's lesson). **Markers say look,
never exclude.** Nothing is flagged automatically. `scripts/review-exclusion.mjs`.

**Every review decision has an opposite, and every one is recorded.** Confirm means
"looked, and it is fine": the review stays counted and the markers it carries now stop
showing on it (`confirmed: { by, at, markers }`). It covers marker *kinds*, so a review
confirmed for a burst is still raised for a reviewer on the vendor's domain, and a marker
of a kind added later can raise it again. Each review in a burst is its own decision;
"Confirm all in this burst" is the bulk case and covers the burst marker only. Which
markers a confirmation covers is read from the signals on the server at the time, never
from the request. Unexclude undoes an exclusion, because some will be wrong. Every
exclude, unexclude and confirm is appended to the review's `audit`, and both `confirmed`
and `audit` are stripped by `publicReviews` with the addresses. Rewriting the text clears a
confirmation, which was given on the words; changing only the stars keeps it. The panel's
heading counts reviews still to decide, not reviews that exist; Excluded, Confirmed and
the rest are collapsed below it.

**The form says why, in one line:** "Ratings need an account so they mean
something. One email, no password." `SignInPrompt` in `components/Account.jsx`
takes a required `reason`, because a sign-in wall with no stated reason reads as
a toll, and this one has an argument behind it.

**Signing in happens in place and comes back.** The prompt is inside the review
form, not a redirect to a sign-in page. `SignInPrompt` takes a `returnTo` tool
id, `/api/auth/request` checks it against the catalogue, and it travels inside
the *signed* login token rather than as a query parameter, so the callback can
only ever land on our own origin with an id we minted. The callback redirects to
`/?signin=ok&tool=<id>`, and `Directory` validates the id again before opening
that listing and then strips both parameters so a refresh does not replay it.

**What they typed survives the trip.** `ReviewForm` keeps the rating, name and
text in `localStorage` under `svt:draft:<toolId>` while it is being written, and
clears it on a successful post. Signing in means leaving the page, opening an
email and coming back, and a half-written review does not survive that on its
own. Nobody reports losing two sentences to a sign-in wall, they just do not come
back. It is per-browser and every access is wrapped, because an unposted draft is
not something to put on the server and a browser with storage blocked should lose
the draft and nothing else.

Precedence when all three exist: a star just clicked beats a saved draft, and
both beat the review already stored. That is oldest-last, and it is why the
`existing` effect uses `(r) => r || ...` rather than assigning.

**17. A repeat suggestion increments a row. It never creates one.**
`lib/suggestions.js` matches a submission before it is stored, against the
published catalogue for its kind and against the suggestions already filed.
Wappalyzer was suggested by several different people and every one of them got
their own row, so the only fact worth knowing, that more than one person wanted
it, was invisible because it was spread across rows nobody counted.

- **Already listed** answers with the entry and stores nothing. The useful reply
  is the link, and `/admin` should not collect queue items for things a visitor
  could already be reading.
- **Already suggested** increments `count`, appends the submitter to `also`, and
  leaves the original row's name, URL, category and `why` alone: those are what
  an editor has already read, and a later submitter's spelling does not overwrite
  them.
- Matching is against the **published** list. A drafted entry does not answer
  "already listed", because it is not listed, and somebody asking for something
  already in draft is exactly the demand signal that makes it worth finishing.

Names match loosely and domains match exactly, but **a domain only decides it on
its own when one entry lives there**. Marmeto has three listings on marmeto.com
and Mantle has two on heymantle.com; on those a URL does not identify a product,
and a domain-only match would tell somebody suggesting Orbit that Elevate is
already listed. Anything else falls through to the queue, which is the right
answer anyway.

`also` carries submitter addresses, so it is stripped alongside `email` on every
public read. **So is `draft`**, which is a model's unreviewed entry about a named
company, caveat and all. It was going out to anyone who called `/api/data` or
`/api/suggest`, which made invariant 21's human-approval step decorative: the
unapproved text was already public. Anything added to a suggestion row that is
not for a visitor has to be added to `publicOf` in the same commit. `/admin` sorts by `timesAsked()` and shows the count as a neutral
pill, because being able to see demand is the entire point of counting it.

**A suggestion that became a listing leaves the queue as published** (`lib/suggestionPublished.js`).
It gets `status: "published"`, the entry id and the date, moves to a collapsed Published suggestions group
in System, Records, and drops off the Inbox and the public list (both filter on any status). Both
paths do it: Approve and publish, and Publish on a file draft, which used to leave the
suggestion untouched because nothing linked an entry back to the request. A pass on /admin
load catches entries published by hand before this existed. The match is `findListed`, the
suggestion form's own rule (invariant 17), within the same kind. Interest carries across once:
a suggestion that already has a `publishedId` carried it then. Unpublishing puts it back in the
queue. This was not the draft id lookup behind the RetailFest and App Store Analytics bugs
(`draftFor`, a page and a server on different builds). It was a missing lookup in the other
direction. `scripts/suggestion-published-test.mjs`.

**18. Approving a suggestion is not publishing, and the button says so.**
The action is **Mark reviewed**. It clears the `MODERATE_SUGGESTIONS` hold so the
row is served by `/api/data`, and it does nothing else. It used to say Approve,
which reads like the last step before something appears in the directory, and
people reasonably waited for a listing that was never coming.

Publishing into the file is still an edit to `lib/tools.js` (or the catalogue file for
the kind), either by hand or, once the entry is written there as a draft, with the
Publish button in the Drafts panel, which commits that same edit (invariant 12). Marking
a suggestion reviewed does neither: `note` and `watch` are editorial writing, not a state
to flip. `/admin` says so in the hint over Suggestions to review, and the Drafts hint on Listings says what Publish commits, rather than leaving it to be rediscovered.

**Copy as entry stub** does the mechanical half: the id, the domain, the URL and
today's date, which are all derivable and are where a typo'd id comes from. It
leaves `one`, `note` and `watch` empty, sets `verified: false`, and carries
`draft: true`. A stub that guessed at the editorial fields would be a stub
somebody ships without reading the vendor's site.

The stored field is still `approved`, because rows written before the rename
carry it, and `approve-suggestion` is still accepted as an action name so a
client on an older page load does not get an error for pressing the same button.

**A discovered competitor becomes a suggestion, and then it is just a
suggestion.** `promote-discovery` creates a queue row from a discovery finding
and stops. Research, the draft editor, approve-and-publish, the entry stub and
the tallies are the pipeline that already exists, reached unchanged. A name off
a competitor's comparison page and a name somebody typed into the form differ
only in how they arrived, so that is the only thing recorded differently: `via:
"discovery"` and `namedBy`, the vendors whose pages named it, which is the
evidence for looking at all.

- **It is idempotent.** Two admins on the same list, or one double click, land
  on the row that exists. `findDuplicate` decides, and the existing row comes
  back so the caller researches that one.
- **Already in the directory is refused**, not queued. Discovery filters those
  out when it runs, so hitting one means the finding went stale.
- **Never public, and not on one flag.** The row is written `approved: false`
  whatever `MODERATE_SUGGESTIONS` says, *and* `publicList` drops
  `via: "discovery"`. The public list is captioned as what people have asked
  for, and a lead we generated is not that.
- **It gets its own tally**, `suggestions:discovered`, rather than incrementing
  `suggestions:received`. That counter answers "how many people asked", and
  nobody asked for this one. Folding it in would make the label wrong, which is
  the whole of invariant 27.

The button is on the Discovered panel and does both steps, so one click means
one click: promote, then run the existing research pass, then render the same
`DraftPanel` the suggestion queue uses. A research failure still leaves the
queued row, so there is something to retry rather than nothing.

**19. `shopifyExclusive: false` marks a general tool. There is no `true`.**
Nearly everything in the catalogue exists for the Shopify ecosystem and nothing
else, so a badge saying so would sit on every card and carry no information. The
badge that carries information is the one on the handful of general tools an app
vendor still genuinely reaches for. It renders as a neutral "not Shopify-only"
`Pill` on the list row and the detail view, and as type in the `Facts` line on
`/tools/[id]`, because on that page every attribute is type. **Not on the card**,
which rule J stripped back to what helps somebody choose which one to open. The
compare table adds a Scope row only when one of the tools being compared answers
differently, and `llms.txt` carries it as a note.

It is a **label, not a gate**. What gets listed is still judged on whether an app
vendor has a real use for it, and a general tool has to clear a higher bar to be
worth the row: its `watch` should say plainly what it does not know about
Shopify. PartnerStack, BuiltWith and etailinsights are listed and badged, and each
`watch` ends by naming the one job the native tools cannot do, which is what earns
the row. Do not read this as an invitation to list general tools generally.

Not to be confused with `shopifySpecific` on a newsletter, which runs the other
way round and for the same reason: there, most entries are not about Shopify, so
the informative label is the positive one.

**20. The model is never the last word, and never the only path.**
Several features call a model: Ask the directory (the matcher), suggestion dedup,
research drafts and the rest. All three go through `lib/model.js`, which is the only file that reads
`ANTHROPIC_API_KEY` or `OPENAI_API_KEY`. Anthropic first, OpenAI second, either
pinnable with `MATCH_PROVIDER`, and the other tried when the first fails.

**No model file may be imported by a client component.** `lib/suggestions.js` is
imported by `components/Admin.jsx`, so the model-backed matching lives in
`lib/dedup.js` instead. Tree shaking would probably have saved it, and probably
is not how invariant 2 is kept.

**Every model path has a non-model path behind it.** The matcher falls back to
local keyword matching, dedup falls back to name and domain matching, and
research simply refuses rather than half-working. A submission is never lost
because a model was unavailable: no key, a timeout, a 500, unparseable JSON, an
invented id or a low confidence all land on the string matching, which lands on
storing a new row. The worst outcome reachable here is a duplicate row an editor
merges by hand.

A verdict is ignored below `0.7` confidence, and an id the model returns is
checked against the list it was given, because inventing one is the failure that
would merge a submission into nothing at all.

**Every dedup verdict is logged to `svt:dedupelog`** with the provider, the
confidence, the reason and whether the model or the strings decided. A merge is
the only destructive outcome in that pipeline, so it is the one that has to be
answerable afterwards. `/admin` renders the last 60.

**21. A drafted entry is a draft until a person publishes it.**
`Research and draft` fetches the vendor's own pages and asks a model to write
`one`, `note`, `watch`, `price`, `free`, `domain`, `social`, `cat` and `tags`.
The prompt makes it go looking for what a vendor would not say: who owns or
built it, whether it shares an owner with anything in the catalogue, whether an
advertised rating can be stood up, whether pricing is genuinely published, how
old and how established it is, and what it could not verify.

**`watch` of "none" is refused by the software**, not just discouraged in the
prompt. `sanitiseEntry` rejects "none", "n/a", "nothing" and their variants. If
the research finds no caveat it must say what it checked and failed to find,
because an absence of evidence about ownership, pricing or age is itself the
caveat.

Everything the model repeated without being able to check it lands in
`unconfirmed`, which renders above the fields on `/admin` in the warning colour.
Nothing else in this console is coloured like that on purpose.

**What research must never do:**
- **Fetch a review platform.** Only the vendor's own origin is fetched, seven
  known paths, nothing else. G2 and Trustpilot terms prohibit crawling and that
  invariant is older than this feature. The consequence is that an advertised
  score cannot be checked, and the prompt says to record it as the vendor's
  claim rather than assert it.
- **Produce `ratings`.** Stripped on the way in. External scores are entered by
  hand in the file, from the platform's own page, with a `captured` date.
- **Set `verified: true`.** Forced to false whatever the model says. Verified
  means a person read the vendor's site, and a model reading it is not that.

A page under 200 characters is recorded as thin rather than read, because a
client-rendered `/team` returning an empty shell would otherwise read as "they
have no team page", which is a finding the caveat would lean on.

**22. Approving publishes to Redis, never into `lib/tools.js`.**
`Approve and publish` writes to `svt:entries`, which `mergedTools()` reads
alongside the file. Two reasons, and the first is not a preference: **a Vercel
function's filesystem is read only**, so there is no version of "write the entry
into the source file" that works in production. The second is invariant 4, which
survives intact because of the first. Nothing mutates the editorial file at
runtime, and a bad entry is one key delete away, exactly like a bad vendor
override.

A published entry is a first-class catalogue member: `catalogueTools()` is what
every write route validates ids against, so it can be voted on, reviewed,
reported, claimed, matched and counted exactly like one from the file. Adding a
route that checks `TOOLS` directly is the bug this arrangement prevents.

`Copy as entry stub` is how an entry graduates into the file, and it is worth
doing for anything meant to last: the file is reviewable in git and Redis is
not. Nothing forces it and nothing breaks without it.

**Suggestion counts are demand, and they are shown.** `suggestedBy` rides from
the merged suggestion onto the published entry and renders as "suggested by N
people" in the `Facts` line on the card and the detail view, above one only. The
admin queue sorts by it, so what the most people asked for is what gets reviewed
first.

**23. The monitor proposes a specific edit. A person applies it in one click.**
`lib/monitor.js` fetches every published entry once a week, records a
structured snapshot, reports only material changes, and for each one proposes a
concrete edit: **which field, from what, to what**. Nothing is ever written
without a click.

**`Apply` names the field and both values on the button**, because the click is
the approval and everything needed to judge it has to be on the thing being
clicked. It writes an override, the same mechanism a vendor edit uses, so it
inherits what already makes that safe: the editorial file is untouched and one
key delete undoes everything. `Undo` restores exactly what was there, including
restoring "there was nothing here" by deleting the key rather than writing the
file's value into an override.

Sending an editor to a form to retype what the monitor already worked out is
make-work, and make-work is how a weekly digest stops being read.

**Three whitelists, and the difference between them is the point.**
`EDITABLE` is what a *vendor* may change about themselves. `APPLIABLE` is what
an *admin* may apply from a proposal, which is wider because the monitor is not
an interested party: it adds `ownership` and `dying`, the facts a
vendor should not get to assert about themselves. `PROTECTED` is what no route
may write: `watch`, `cat`, `alsoIn`, `verified`, `ratings`, `updated`, `id`, `name`,
`noRecommend`, `competes`.

**Winding down is an admin toggle as well as a monitor proposal** (2026-10-23).
`DyingControl` on the tool page's admin box and in the admin state of the listing modal
sets `dying` through `setDying` in `lib/listings.js`: an override over the file, two
presses, and setting it back to what the file says removes the override rather than storing
a copy. A vendor still cannot assert it (`EDITABLE`). The matcher reads the catalogue rather
than `mergedTools()`, so `/api/match` reads the override itself. It changes the flag only:
`one`, `note` and the caveat still describe whatever they describe, and the control says to
check them. SASI was the case: marked as dying with Mantle and found running.
`scripts/dying-test.mjs`.

**A proposal touching a protected field gets no button, ever.** It renders as
"needs a hand edit" with the reason stated rather than left as a missing
affordance. A monitor that could rewrite a caveat because a vendor stopped
mentioning the thing it warns about is the exact failure this arrangement
exists to prevent. `mergedTools()` restating the protected fields is the
enforcement; the list is the explanation.

**"I could not map this" is a first-class answer.** Where the change does not
land on one field the monitor says so and the row falls back to opening the
entry. A guess would be a button claiming it will write something and then
writing the wrong thing, which is worse than no button.

**The snapshot is structured, never raw HTML.** Diffing HTML produces a diff
every week and none of it means anything: session tokens, build hashes, rotating
testimonials, a copyright year, a blog teaser. A monitor whose output is noise is
one nobody opens, and then the week it matters it gets skimmed past with the
rest. The model records the handful of facts a listing depends on (pricing
tiers and figures, the headline claim, stated scale numbers, named integrations,
status signals, whether each page resolves) and the diff happens between two
small objects.

**Availability is observed, never asked.** Whether a URL resolves is a status
code we have, so the software decides it and `dead-page` is absent from the
kinds a model may return. Asking cost us a false alarm: the snapshot prompt
requested a `pages` map including a pricing page that was never fetched, because
no entry declared a `pricingUrl`, and the model filled the gap with "dead". A
live page with four pricing tiers was reported gone at 0.9. The prompt now lists
exactly which pages were fetched and forbids saying anything about the others.

**Three fetch outcomes, not two: reachable, blocked, unreachable.** A 401,
403, 429, a challenge page or a 200 with nothing readable in it means the site
is live and refusing us, usually because a WAF dislikes the datacentre range a
serverless function runs from. That is **a property of our coverage, not an
event in the vendor's week**, so it is recorded as `blocked` on the snapshot,
alerted on never, and surfaced in Monitor coverage on Updates. One
successful read clears the flag by itself.

**Coverage is stated per listing, because silence is ambiguous.** SAMI refused
the monitor for weeks, shipped a feature, and the monitor said nothing, which is
also what it says about a tool with nothing new. `lib/coverage.js` derives one
state per published tool and newsletter from the snapshot store: Monitored (and
whether in part, or stale past three weeks), Blocked, Unreachable, or No source.
Every run records what each page did (`pages`, `checkedAt` on the snapshot
record) so "read through its changelog, homepage refused" is visible. What's moving
says under the monitor's summary which listings it cannot see, and the System
strip counts them.

**A blocked homepage is not the end of coverage.** Look for a page the monitor can
read and declare it as `changelogUrl`: a changelog, a blog, or an RSS feed, which
the monitor reads as dated titles only (`feedText`). A client-rendered page that
ships its text as JSON (Inertia's `data-page`, Next's `__NEXT_DATA__`) is read from
that data (`readableText`). Ranksy is watched through `/changelog` and Retail Insider
through its feed. SAMI has nothing else to read and stays blocked; its news comes in
as vendor announcements (invariant 31). A reading with any declared page refused is
incomplete, so absence on it never accumulates towards a removal.

**Feeds are discovered, and a working one beats the diff** (2026-10-24, `lib/feedDiscovery.js`).
Before each weekly sweep the cron looks for every listing's feed or changelog, the ones the
monitor cannot see first: a `<link rel="alternate">` feed in the homepage head, a changelog link
in the nav or footer, then the common paths (/feed, /rss, /blog/feed, /changelog/feed,
/changelog, /whats-new, /releases, /updates). A blocked homepage goes straight to the paths,
which is how a blocked domain can be covered again. What is found is kept in `svt:feeds` with
how and when; a `changelogUrl` or `feedUrl` set by hand is verified and never overwritten. A
feed counts as active only if it parses and has an entry in the last twelve months; older is
recorded as stale and shown, because an abandoned changelog says something about the tool. A
page with no dates at all is "undated", neither active nor stale, and a listing on a shared
platform (a LinkedIn or Substack newsletter) is not searched, because the platform's pages are
not its own.
Where a listing has an active feed, the monitor reads it as a page (so its titles reach the
snapshot), reports each new entry as a `shipped` finding at 0.9 ("stated in the vendor's own
changelog", `feedFindings`), and drops the snapshot's inferred `new-capability` findings for
that listing: a changelog entry is the vendor stating what shipped, and inference is what
produced the AppJubilee and PPSPY false positives. The first read of a feed is a baseline.
Pricing, free tier, wind-down, ownership and availability still come from the pages, because
a changelog does not announce a price rise. Monitor coverage on Updates shows each listing's
feed and has Find feeds now (`/api/cron/monitor?only=feeds`). `scripts/feed-discovery-test.mjs`.

**Features have a field.** The snapshot records `capabilities`, the named features
the pages present, so a shipped feature can be seen at all; before it, only the
headline and integrations could move. A snapshot from before the field adopts the
first reading's list as its baseline rather than reporting every feature as new.

Each page is tried with a second user agent before giving up, which helps where
a filter keys on the UA string and does nothing where it keys on the IP, which
is the SAMI and Ranksy case.

**A dead page takes two runs.** One failed fetch is a timeout, a deploy, a WAF
having a moment or our own network. The first failure is recorded as
"unreachable this run" at **0.3**; only a failure that repeats becomes a
dead-page claim, at **0.75**. Confidence on an availability finding is a
statement about how many times it has been verified, not about how certain the
sentence sounds. The streak lives on the snapshot record, and one good read
clears it.

**Not observed is not removed, for values as for sites.** PPSPY was reported at
0.9 as having removed annual pricing. Its pricing page has a Monthly/Yearly
toggle with 30% off annual, and the annual figures render only after the toggle
is clicked, so a static fetch saw monthly only and the model inferred a removal.
`reconcileSnapshot` now carries anything captured last run and missing this run
forward into the stored snapshot, marked as not observed and counted, and the
compare prompt is told plainly that those values are not removed. Only a value
missing on two consecutive *full* readings is offered as a removal candidate.
A reading that differs only by what it failed to see is not a change and does
not buy a compare call. A single scalar going blank is carried the same way.
`cleanChanges` enforces it in code as well: a finding about a value that was
merely unobserved is dropped whatever words the model chose.

**A page with a billing toggle is partially observable.** `detectBillingToggle`
reads the raw HTML before tags are stripped, because the evidence is in the
markup: a monthly and an annual label close together, plus an interactive marker
(onclick, a role, an aria state, a checkbox, a class named for a billing period)
or an annual discount. On such a page absence never accumulates towards a
removal, the snapshot prompt is told the text is one billing state, and any
pricing or free-tier finding from it is capped at 0.4.

**Confidence means verification, not how sure the model sounded.** Two findings
were wrong at 0.9: AppJubilee's "dead" pricing page and PPSPY. The model's number
is kept as `modelConfidence` and still gates what is reported at all, but what
the editor sees is set by `calibrate` and `lib/findings.js`: 0.6 for anything
read once, 0.4 from a toggle page, 0.75 for a value missing on two full readings,
0.9 only when the following run reads the new state again (`confirmsFinding`,
stored in `svt:changes:verified`), and 0.3 when it does not. Every finding shows
its number with the reason for it and the model's own figure beside it.

**Wrong is not dismissed.** Dismiss means not worth acting on. `Mark as wrong`
means the monitor misread the page, takes a required one-line reason, and writes
to `svt:monitor_errors` with the tool, the finding and the snapshot pair that
produced it (`svt:monitor:pairs`, keyed by a hash of the pair, newest 300). Three
consequences: the same finding kind is never reported again from the same pair
(`suppressedKinds`); recent mistakes, this entry's own first, go into the compare
prompt as negative examples; and System shows the error rate per finding type
beside how many were confirmed by the next run, so a monitor that is wrong about
pricing half the time says so in a number. Marking wrong resolves the finding
but undoes nothing already done with it.

**Declined stays declined** (2026-10-23). Every finding gets a fresh row id per run, and a
snapshot is a model's reading, so when the model named a feature or a tier a little
differently the next week, a finding the editor had dismissed came back. Dismiss and Mark as
wrong now also record what the finding said (`findingPrint` in `lib/monitor.js`: tool, kind,
field, and the value as a sorted set of its words with filler and the verbs of change taken
out) in `svt:monitor:declined`, and a run drops any new finding with the same print, logged
as `[monitor] dropped`. Reopen and Unmark undo it. A different value prints differently, so
a price that moves again is still news. Dismissals made before this are read from
`svt:changes:seen` and the changelog. `scripts/declined-test.mjs`.

**A homepage can stop saying what a tool does.** Apricot CX redesigned its homepage into a
two-way choice of about 360 characters, its services moved to subpages, and the monitor,
which reads the homepage plus declared pages, saw them disappear and (correctly) recorded
that as not observed rather than removed. Nothing was reported. When a listing changes and
What's moving said nothing, check what the homepage now carries and declare the page that
describes the product as `changelogUrl`.

**Non-findings are filtered in code, not just discouraged in the prompt.**
`isNonFinding()` drops a change whose old and new values are the same once
formatting is ignored, one whose value already appears in the entry we publish,
and one whose applyable edit would write what is already stored. Ownership gets
its own rule: **naming a brand as its own owner is not information.** The
monitor reported AppJubilee's owner as "AppJubilee"; the real answer, Dark
Ecommerce Labs LLC, is in the site metadata, and the vacuous finding crowded it
out. Ownership is reportable only when it names something else: a parent
company, a legal entity, a person, or another listed tool.

Every drop is logged, so a filter that is too aggressive is visible rather than
silent.

**Strictness is the feature.** Only seven kinds count, they are listed in the
compare prompt along with what explicitly does not (copy edits, blog posts,
design changes, a few percent of drift), a change under `0.6` confidence is
dropped, and an unknown kind is dropped. An empty result is the expected answer
most weeks.

**Silence is an output.** Nothing is emailed on a quiet week. An empty digest
every Monday is how a digest becomes something people filter into a folder.

**Politeness.** A browser-shaped user agent with the bot token and URL on the
end, because a bare bot string gets a challenge page or a 403 from plenty of
WAFs and that reads to us as a dead site,
`robots.txt` parsed and obeyed per origin and cached for the run, three entries
at a time across different domains with a pause between waves, and a 12s
timeout. Per-domain concurrency is 1 by construction.

**Cost.** One snapshot call per entry per week, plus a comparison call **only
when the snapshot actually moved**: an unchanged snapshot short-circuits before
the second call, compared with sorted keys so a provider reordering its JSON
does not buy itself a call. A quiet week is therefore about one call per entry,
a busy one closer to two.

**The schedule.** `vercel.json`, `0 9 * * 1`. Vercel's Hobby plan allows cron
expressions that run **at most once per day**, so weekly is within it; what
Hobby does not give is precision, so it fires somewhere in the 09:00 hour. The
endpoint also accepts `Authorization: Bearer $CRON_SECRET` from any external
scheduler and a POST from an admin session, so nothing depends on Vercel Cron
specifically and the sweep can be run by hand from `/admin`.

**A run that cannot finish does as much as it can.** Entries are processed
oldest-snapshot-first under a wall-clock budget, so a sweep cut short by the
function timeout resumes where it stopped rather than re-checking the same first
fifteen entries forever. An unreachable entry keeps last week's snapshot rather
than overwriting it with an outage, and is reported as needing a look rather
than as a dead site.

**`pricingUrl` and `changelogUrl` are optional and never guessed.** The monitor
fetches the homepage plus whatever an entry declares. Guessing at `/pricing`
would produce a dead-page alert every week for every vendor who does not have
one, which is exactly the crying-wolf failure this is built to avoid.

**33. A discovered name carries a URL, or says why it does not.**
Every finding read "no URL given on the page" and `Research and draft` then
failed on click. The cause was not the model: `textOf` strips tags before a page
is handed over, so every `href` was gone before anything could read it. The one
thing a `/vs` page reliably does was the one thing the fetch destroyed, and it
looked from outside like a model being unhelpful.

Three sources now, in order, and **which one answered is recorded**:

- **`found`** from a link on the page. `anchorsOf` keeps the anchors before
  `textOf` runs, and `linkForName` matches a name to a link in code after the
  model has had its go. Deterministic and free.
- **`resolved`** from `resolveDomains`, one batched call asking the model for
  the official domain of names nothing linked to. This is the only place
  discovery uses what a model knows rather than what a page says, so it is
  labelled differently in the admin. A guessed domain that looks like a found
  one sends somebody to research the wrong company.
- **Neither**, in which case `Research and draft` is **disabled with a sentence
  saying why**, rather than left to fail on click and spend a model call
  learning there was nothing to fetch.

**Outbound means a different registrable domain, not a different origin.** The
first version checked origin, which keeps `blog.vendor.com` and
`docs.vendor.com`, so the prompt filled with the publisher's own Blog and
Documentation links. Social, app stores and review sites are dropped too: none
of them is ever the competitor's own site.

**Expect most URLs to be `resolved` rather than `found`.** Vendors name
competitors on comparison pages and mostly do not link to them, which is
ordinary SEO rather than an oversight. AppJubilee's `/compare` links only to
appjubilee.io. The link path is still right, because it is free and exact where
it fires; it is just not the common case.

**One item, one place, and the cross-reference runs on render.**
A finding is worth showing only while all three are still true: it is not in the
directory, nobody has put it in the suggestion queue, and nobody has declined it.
`settled()` in `lib/discovery.js` is the one predicate that decides, and both
`getDiscovery()` and `runDiscovery()` call it.

The two used to disagree. A pass filtered against the catalogue as it stood that
morning and the render filtered against nothing, so a finding was correct on the
day it was written and then slowly stopped being. BuiltWith was named as a
competitor, added to the directory a week later, and the list went on saying "not
in the directory" for the rest of the month. **A cross-reference that only runs
monthly is wrong most of the time.** Now the catalogue and the live queue are
read on every render, so a name leaves the list the moment somebody deals with
it, with nothing rerun.

- **Promoting removes it from this list.** It is a suggestion now, and research,
  the draft editor, the entry stub and publishing are all over there. The list
  used to keep it and render "Already in the suggestion queue" in place of the
  whole action row, which is how the console ended up with a Dismiss button
  nobody could find: it was never missing, it was behind a branch that had
  swallowed the page. Two states now, not three.
- **The matching is `findListed` and `findDuplicate` from `lib/suggestions.js`**,
  deliberately the same rule the suggestion form uses rather than a second copy.
  A discovery finding and a suggestion are the same thing arriving by different
  doors, so "is this already known" has to have one answer. Name, then a domain
  when that domain has exactly one entry behind it, per invariant 17. For a
  yes-or-no question the order of the two tests cannot change the result, only
  which entry gets named as the reason.
- **A deleted queue row does not count as queued.** Deleting one is how an
  editor says this is not wanted, and the finding returning is the correct
  consequence. Dismissing it is how you say it should stay gone, and that is
  what the dismissed set is for.
- **`listedSince` and `queuedSince` come back as counts**, and render as one
  muted line above the list when either is above zero. A list that shrank
  because the work got done reads exactly like one that shrank because the pass
  found nothing, and those are opposite pieces of news.
- **`Clear list` throws the findings away and nothing else.** The dismissed set
  is a different key and is untouched: those are decisions somebody made, and
  clearing a stale list is not undoing them. `at` is kept so the health strip
  still reports when the last pass ran.

**Declining a name is permanent, and the reason is the point.**
`svt:discovery:dismissed` is keyed on the same normalised name `runDiscovery`
groups by, so the two cannot drift. It is filtered **on read as well as on
write**: filtering only at run time would leave a dismissed name in the list
until the next monthly run, which is up to a month of it still being there after
somebody pressed Dismiss.

Soft, like every other removal here. The stored finding is kept, `Restore` puts
it straight back, and the record holds who declined it, when and why. The reason
is what stops the same question being researched twice by somebody who was not
there the first time, so the three that need no research are one-click buttons:
out of scope, already listed under another name, defunct.

**24. Suggesting something already listed succeeds. It is counted, not refused.**
It used to be a dead end: the submitter got told it was already there and
nothing was recorded, which threw away the one thing the submission was evidence
of. Somebody went looking for this, did not find it easily, and cared enough to
type it in. The fourth person to do that is saying something about the tool and
something about our own navigation.

The counter lives in `svt:interest`, **never in `lib/tools.js`** — invariant 4,
and a number that moves whenever a stranger fills in a form is the opposite of
editorial. `mergedTools()` reads it the same way it reads vendor overrides, so a
hand-written entry and a published one both get it.

- **Two or more to show.** "Suggested by 1 person" is how everything got here
  and says nothing about this one. It renders in the `Facts` line, so it is type
  rather than a badge (invariant G).
- **Publication carries the count across.** `carryInterest` runs on the first
  publish of a suggestion, so the people who asked for something before it
  existed are not erased at the moment it starts existing, which is exactly when
  their asking turned out to be right. It is additive and skipped on a
  re-publish, so fixing a typo does not double it.
- **The reasons are kept and shown on `/admin`.** Somebody explaining why a
  listed tool matters is editorial input, and it keeps arriving long after the
  entry is written.
- `people` carries addresses, so it is stripped on every public read exactly
  like a suggestion's `also`. The count is public; who asked is not.
- **This path must never return an error.** Not rate limited (see invariant 6),
  and `addInterest` catches its own store failures and returns 0 rather than
  throwing: losing a counter is not a reason to hand somebody an error instead
  of the link they asked for. `scripts/interest-test.mjs` runs against a live
  server and checks exactly this, including the fourth submission in an hour.

**25. `/admin` is seven sections in a left sidebar, each work first and reference second (2026-10-23; sidebar and Blog 2026-11-06).**
Inbox, Updates, Listings, Blog, Write, Audience, System, grouped in the sidebar as Operate
(Inbox, Updates, Listings), Content (Blog, Write), Insight (Audience) and Settings (System), the
way an operations console groups them (`ADMIN_NAV` and `TAB_PURPOSE` in `lib/adminTabs.js`). The
sidebar is sticky and the window's height, with each section's count and the account, the way
back to the directory and the theme at its foot; each section opens with its name and one line
on what it is for. Below 900px the sidebar is a strip across the top. **Blog is everything about
the blog**: the calendar (drafts, publishing, blog ideas, Search Console), comments to read, the
LinkedIn announcements of a post (2026-11-07: any announcement whose `url` is a post on /blog,
`isBlogAnnouncement` in `lib/announcementScope.js`; Write lists the rest), and as reference the
published posts and comments already read. Its count is comments to read, drafts whose target
date has come and post announcements still to go out; Write's count leaves those out, and the
Inbox summary links to Blog rather than counting the comments twice. It had grown to ten tabs added in
the order they were built, with Catalogue holding six unrelated jobs and every panel at
the same weight, so finding the two things that needed a decision meant reading past
everything that did not. The tab list and the map from the old names live in
`lib/adminTabs.js`.

- **Inbox is the default, and it opens with one line**: "Waiting on you", each queue with
  its count and a link to its list, and the monitor's findings linking to Updates. Under
  it, quieter, "Your backlog": drafts, details to confirm, announcements to post, ideas to
  decide, each linking to its tab. Then the queues other people's actions create:
  suggestions to review (sorted by interest), reports, reviews to decide, comments, media,
  lists, questions and claims. Every Inbox panel is work; there is no reference there.
- **Updates** is where monitor findings are decided, beside the vendor announcement form,
  with what is on the feed and Monitor coverage as reference.
- **Listings** is the entries: Drafts and Details to confirm (structured data) as work;
  On hold, Needs verifying, Editor use, Published from the queue, Vendor media and
  Discovered competitors as reference.
- **Write** is what you author: Announcements, Send to the list and the About page as
  work; Ideas and Outreach (temporary, invariant 52) as reference.
- **Audience** is who uses the site: the recommender, stats and interest, then accounts,
  subscribers, verified claims, decided reviews and read comments as reference. Nothing
  on it is work.
- **System answers "is anything broken" above the fold** with the status strip, then three
  reference groups: Records (reviewed, published, out-of-scope and deleted suggestions,
  Discarded, Committed from here, Counts), Logs (changelog archive, AI rewrites, monitor
  accuracy, dedup decisions, mail log) and Tools (store contents and the reset, Test an
  event). A mail or commit failure is surfaced by the strip, not by a log opening itself.
- **Every tab is work first, then one `Reference` group.** Reference is a hairline and a
  small muted heading over quieter panels, all shut whatever they would open on, and
  **nothing in it counts towards any tab's number**. The two layers are marked in the HTML
  (`data-panel="work"` or `"reference"`).
- **A tab's count is what needs you there, never what exists.** Inbox counts the queues
  (reviews to decide, not reviews), Updates the open findings, Listings the drafts waiting
  for Publish, Discard or Hold (not the ones on hold) plus the tools whose details are not
  confirmed or are stale, Write the announcements in draft or ready. Audience and System
  carry no count. The tab labels, the Inbox summary line and the lists' own headers all
  read one set of figures (`waiting` and `backlog` in `AdminPanel`), so they cannot
  disagree.
- **An old `?tab=` still lands.** catalogue, data, announcements, ideas, outreach and people
  redirect on the server, after the admin check and before any read, to the tab that
  holds the panel now, with the panel's anchor; a panel opens itself when the URL names
  its anchor. Link to the new names.
- **A list of things to decide is a `WorkList`**: open on its own while it holds ten or
  fewer, so a short to-do is on screen with the tab and an empty one says so in one line;
  past ten it is shut with its count. Past ten tools the monitor's groups are shut behind
  "N tools with changes".
- **Any list that can exceed about ten rows is collapsed by default, with a count in its
  header.** Nothing opens itself into a full list. A row with an editor in it (a draft, a
  tool's findings, an announcement, an idea, a structured-data draft) is one line until
  clicked. A page of open panels answers "what happened" and buries "what needs me", and
  this console has had to be rescued from that three times.
- **Changes are grouped by tool, not listed chronologically**, one line per tool with a
  count, ordered by whether it needs a decision and then by recency, under a summary
  sentence that is usually the whole answer. Each tool carries Resolve N (for findings
  already published, applied or rewritten) and Dismiss all on its title line.
- **The findings panel holds the latest run, matched on its exact timestamp.** Every row
  from one sweep shares an `at` stamped once in `runMonitor`. Matching on the *day* put 90
  changes in the panel instead of the 8 the last sweep found. Older ones go to Earlier.
- **One `Row` for every list, on every tab.** Title, one coloured tag, neutral badges, a
  grey meta line, body, actions, footer, plus three modes: `expandable` (one line until
  opened), group (`children` indented under it, with `headActions` on the title line) and
  `inset` (an editor inside another row). Drafts, a tool's findings, a listing's reviews
  and the research draft all use it. Adding a panel means using `Row`, not a new layout.
- **Every two-press action is a `ConfirmBtn`.** Revoke, delete, dismiss, unpublish,
  discard, hold, publish, confirming a burst, sending to the list and posting a vendor
  announcement. `tone` is stop, go or plain; `reason` adds a required one-line field;
  `choices` gives one second press per answer; `note` shows what the second press will do.
  It disarms after four seconds unless it has a field, choices or a note to read. Publish,
  Discard and the caveat editor (`components/WatchEditor.jsx`) are exactly two presses.
- **Every section states its empty case in one line.**
- The palette and type scale are the public site's, from `lib/tools.js`. There is no
  second design language here, and `components/Pill.jsx` is the badge.

`scripts/admin-panels-test.mjs` holds the tabs, the layers, the counts, the collapsed
lists, the one row and the one confirm; `scripts/admin-smoke.mjs` loads every tab and
every legacy `?tab=` against a running server.

**34. The store can be read before it is written to, and the reset names what it deletes.**
`lib/inventory.js` reports every key this application writes: what it holds, how
many rows, and for anything small enough to read, the rows themselves. It renders
as **Store contents** on the System tab, under Tools.

Every other panel here shows one slice of the store shaped for a decision. None
of them answered "what is actually in here", which is the question you have after
six months of building the thing, when your own test account, your own test
reviews and forty test emails to yourself are in the same rows as the real ones
and you cannot see the real state through them.

**Nothing guesses what is test data**, because nothing can: an address that looks
like a test is somebody's address if it is not. The panel lists rows and a person
marks them, one `ConfirmBtn` at a time, and `deleteRow` takes four named targets
rather than a key, so a wrong string in a request body cannot reach anything
editorial.

**A test send is recorded as one rather than inferred later.** `sendEvent` carries
`test` through to the mail-log row, because a test and a real admin notification
are otherwise identical on the wire: both go to the admin address. Without the
flag, clearing test rows out of the log means guessing.

**A row is deleted by what it is, never by where it was.** Mail log rows have no id and
were deleted by position, but the log is newest first and grows with every sign-in link and
digest, so one send between loading the panel and pressing Delete moved every row down a
place and the press removed the row next to the one marked. `mailRowId` (time, event, side,
recipient) is the identity now, and exactly one row must match or nothing goes. Reviews are
`<toolId>:<reviewId>` and subscribers and accounts are the address, which were already stable.

**`Reset test data` clears votes, reviews, subscribers and the mail log, all of it.** It is
not a test-data filter: it deletes reviews real people wrote and every confirmation and
exclusion on them, so its confirm states the four counts it is about to delete, and the
panel says to delete test rows one at a time when real ones exist. Follows are not part of
it. The
list lives in `lib/inventory.js`, so the confirmation text and what is actually
deleted are read from one place, and the button names all four on the confirm
rather than in a paragraph above it: the click is the approval, so everything
needed to judge it has to be on the thing being clicked. That is invariant 23's
rule about Apply, and it is the same rule.

**What it never touches is as much of the point, and the reasons are not
interchangeable:**

- **The catalogue and vendor edits** (`svt:overrides`, `svt:entries`). Invariant
  4: deleting those is editing the directory, which is not housekeeping.
- **Claims** (`svt:claims`). A claim is a relationship somebody verified by
  email, and there is already a deliberate two-button path for revoking one.
- **Monitor snapshots** (`svt:snapshots`, `svt:monitor`). A snapshot is the
  baseline the next diff is taken against. Delete them and the next run reports
  every tool in the directory as changed, which is the one output guaranteed not
  to be read, and it does not show up until the following Monday.
- **The counters** (`svt:stats`). Invariant 27 has them deliberately not derived
  from the rows so they survive the rows going. Resetting them to match a
  cleared list is exactly the thing they exist not to do.
- **Suggestions and reports**, which are queues with their own soft-delete.
- **Accounts**, because a sign-in is not test data by default. The likely test
  row there is one address the person running this recognises, and that is a
  marking, not a sweep.

Adding a store key means adding a row to `SHAPES` in the same commit, or it is a
key nobody can see.

**35. A flag may describe what we do. It may never describe what somebody else is.**
`noRecommend: true` keeps an entry out of the matcher's recommendations. That is
its only consequence and it asserts nothing at all about the company: not a
conflict, not a relationship, not a doubt about the product. `recommendable()` in
`lib/tools.js` is the single copy of the rule. Absent means recommendable, which is
every other entry.

**This exists because the previous version of it published a false claim about a
real company.** The field was called `editorInterest`, and on that one boolean hung
a warn badge reading "maintained by the editor" on five surfaces, a disclosure
paragraph in the warning colour on the detail view and the tool page, a line in
`llms.txt`, a row in the compare table, a 403 from `/api/claim`, and a `watch`
written in the first person. The premise was wrong. Every one of those said so, in
our voice, on a public page, about a business with no connection to this directory.

The lesson is not "check the premise", though that too. It is that **a field whose
name is a claim about somebody will publish that claim everywhere it is read**, and
six components will render it faithfully without anybody deciding to say it again.
One bad boolean is cheap to write and it went out in six places.

So the shape is now the other way round:

- **Anything that needs saying about an entry is said in `watch` and `owner`, in
  words.** Those are editorial fields, written once, by a person, who had to type
  the sentence. That is the whole safeguard: a sentence somebody wrote on purpose
  is a sentence somebody can be wrong about *once*, in one place, where a reader
  can weigh it and where a correction is one edit.
- **No badge, no disclosure block, no `llms.txt` note, no compare row.** If a
  future entry needs a disclosure, it goes in `watch` as prose. Do not reintroduce
  a rendered badge driven by a boolean without being asked for one specifically.
- **A flagged entry is an ordinary listing in every other respect.** In the grid,
  the search, the counts, its category page, the compare table, and claimable like
  anything else. Excluding it from *recommendation* is the one thing; hiding it or
  annotating it is not.
- **It is in `PROTECTED`**, because it is a rule about our behaviour and a vendor
  who could clear it would put themselves back into the matcher, while one who
  could set it would take a rival out. `sanitiseEntry` forces it absent, so it can
  only be written by hand in `lib/tools.js` where somebody is on the hook for it in
  git.
- **Both matcher paths honour it.** `directoryFor` in `lib/intentMatch.js` builds the
  one list of what may be returned, with the rule applied, before the model sees
  anything; the model's answer is validated against that list and the keyword path
  (`keywordAnswer`) reads the same list. **A rule that holds on the model path and not
  on the keyword path behind it is not a rule**, because invariant 20 guarantees that
  path runs.

`scripts/matcher-exclusion.mjs` tests both halves, and the second half is the one
that would have caught the bug: it asserts the *absence* of the badge, the
disclosure copy, the first person in `watch`, and any claim of a relationship with
the directory. A test that only checks the feature works cannot see a feature
quietly growing a claim about a person.

It also checks house length, because the bad entry was about twice the length of
anything else in the catalogue. A `note` of two to four sentences and a `watch` of
one to three is the house, and an entry that runs to three times that is either
explaining itself or apologising. Neither is what the field is for.

**36. A tool has one primary category and may belong in others, and every category
has a page.**
`cat` is the primary and stays a single value, because three things read it as one:
the spine colour, the category label under the name, and the "By category" sort.
**Colour invariant A only holds while a tool has exactly one colour**, so the
primary is the source for all three and `alsoIn` never touches any of them.

`alsoIn` is the optional rest: an array of category ids the tool genuinely also
belongs in. The suites were the case that forced it. Marmeto is billing analytics
and partner programmes as well as a suite, Meridian is billing and ASO, and
filtering to Analytics & billing hid both of the best answers in it. The counts
were wrong in the direction that matters, too low.

**Every consumer reads the helpers, never `t.cat`.** `catsOf`, `secondaryCats`,
`isInCat` and `isPrimaryCat` in `lib/tools.js`. The risk this shape introduces is a
tool that is in a category for the filter but not for the count, or on a page but
not in its graph, and one set of helpers is what stops the grid, the chips, the
category page, the sitemap and `llms.txt` disagreeing. An unknown id is dropped
rather than rendered, and the primary is deduped out, so a hand edit repeating
itself costs nothing.

- **The grid filters on every category; the card still draws its primary.** Under a
  secondary filter the card adds "also in {the filtered category}" in muted type,
  and only then. Filtering to Support & CX and finding a card labelled "Ecosystem
  suites" reads as a bug until it says why it is there, and that is rule J's bar
  met rather than dodged: "a suite that also does this" against "a company that
  only does this" is exactly what you are scanning for.
- **The list row carries all of them**, because rows compare. The column still
  sorts on the primary: a sort key with more than one value per row is not a sort
  key.
- **`llms.txt` lists a tool once, under its primary**, with an "also in" line.
  Listing it twice would read to something counting the list as two products, and
  the count at the top would then disagree with the body.
- **`alsoIn` is in `PROTECTED`.** It is `cat` with more room, and filing yourself
  into four more categories is the same act as changing your category.

**How the categories overlap, a map under the list on `/categories`** (2026-11-06,
`components/CategoryGraph.jsx`). The categories, in their colours, and the published tools,
neutral; a solid line to a tool's primary category and a dashed one to each `alsoIn`, so the tools
that bridge shelves are visible and named (the server sentence above it counts them). "Show
named rivals" adds the `competes` links over the layout without moving it. Click or Enter opens a
node's page, hover or focus highlights its links and dims the rest, Find centres a tool or
category, and wheel, drag or the buttons zoom and pan. It is secondary to the list: a client
island after the server-rendered list, hidden below 900px with a line saying so. `d3-force` is
pinned to 3.0.0 and **bundled from npm, not loaded from a CDN**: a script from another origin
is a third-party request, which needs consent here (Privacy and consent). With reduced motion
the layout is computed and drawn settled; otherwise it settles once and never moves on its own.
An owners graph was measured first and declined: 42 of 57 owners have one listing and no two
share anything, so it would be disconnected stars; the owners page shows each owner's own apps
instead. `scripts/category-graph-test.mjs`.

**`/categories/[id]` and `/categories`**, server rendered, each with its own title,
description, canonical and JSON-LD, and every one of them in the sitemap with its
`lastModified` taken from the newest tool in it. These existed only as a filter chip
in a client component, which meant "store databases for Shopify app vendors" had no
page to rank and nothing to cite. This is invariant 28 applied to categories, and
the same reasoning: the chips are still the fast way to browse, this is the same set
of tools at an address.

- **`components/Categories.jsx` has no client state**, same contract as
  `components/ToolPage.jsx` and for the same reason. It deliberately does not reuse
  the directory's grid: that component votes, filters, sorts, opens a modal and
  carries a session, and reusing it would trade the whole point of the page for a
  card that looks the same.
- **`findCat`, never `catOf`.** `catOf` falls back to the first category so a render
  cannot crash on a bad id, which is right inside a render and exactly wrong in a
  route: it would serve App Store ASO at a hundred misspelled URLs and let a
  crawler index every one. `/categories/nonsense` is a 404.
- **Each row shows the tool's caveat**, because the page's description promises
  "each with the caveat worth knowing before you pay" and it used to show none. The
  caveat sits inside the tool's own row under its name, so it is never quoted without
  its subject, which is the reason `llms.txt` leaves caveats out. The price uses
  `priceLine()` from `lib/tools.js`, the same one the card uses, so a free plan is part
  of the price and never a second label beside one that already says Free.
- **Titles use `categoryTerm(cat)`**, not `${label} tools`: "Store databases tools" is
  what the template made of a label that is already a plural noun. A category whose
  label does not read with "tools" after it carries a `term`.
- **Secondary members are listed after the primary ones and marked**, with a link
  to the category they lead with. "Why is Marmeto on the billing page" is answered
  by "because it is a suite", one click away rather than absent.
- **Every category page links to other category pages**, ranked by how many tools
  they share, for the reason every tool page links to related tools: a page nothing
  points at is found once from the sitemap and quietly dropped.
- **The category label on every card, list row, detail view and tool page is a
  real link to the page.** The tool page breadcrumb and the JSON-LD breadcrumb
  both point there too. They pointed at `/#cat`, which landed on the directory and
  set nothing, because the filter is client state.

**File a secondary only where the entry's own `note` describes that category's
core job**, not where it touches on it. The test is whether somebody shopping that
shelf would genuinely consider it. Two calls worth recording, because a rejected
candidate and one nobody thought of look identical later:

- **App Store Research is not in Talent & services**, though an earlier pass filed
  it there. That category is defined as freelance developers and expert
  marketplaces, for hiring and for affiliate partnerships, and you cannot hire a
  research participant to build anything. The real connection to ShopExperts is the
  shared owner, which `ownership` already states.
- **StoreCensus has no secondary**, because outreach is not a category and does not
  need to be. `storedb` is already "query the merchant universe by platform, apps
  installed, revenue band and contacts", and Store Leads, CartInsight and
  StoreInspect all push to a CRM too. A category that applied to most of another
  category is a duplicate of it.
- **A `dying` tool gets none.** Mantle was billing, affiliates and ASO, and filing
  a wind-down into three categories spreads a dead product across the directory.
  Its replacements are reachable through `competes` instead, which is the right
  relationship anyway.

**Adding a category means adding its `--ink-` pair to both theme blocks in
`globals.css`** in the same commit. `ink()` falls back to the hex, so forgetting
degrades to an unreadable label on the light theme, which is the one failure `ink()`
exists to hide and therefore the one nothing reports.
`scripts/categories-test.mjs` asserts the pair exists for every category, that the
counts agree across every consumer, and that the primary counts add up to the
catalogue exactly once.

**26. Merchant-facing Shopify apps are out of scope, and saying so is the job.**
People will suggest bundling apps, reviews apps, shipping apps. Those belong in
the Shopify App Store. The submission is **accepted, stored, flagged and
answered**, never refused: an error would tell somebody the form is broken
rather than that the directory is narrower than they thought.

**Classified on whose budget it comes out of, not on who appears on the site.**
App Store Research has merchants all over it and recruits them by the thousand,
but an app vendor pays for the calls, so it is in scope. A reviews app shows a
widget to shoppers and is paid for by the merchant, so it is not. The question
is always: whose money is this.

It rides on the dedup call rather than costing a second one, since both
questions need the same context and most submissions raise neither.

**Only a confident "merchants" rejects.** "unclear", a low confidence, or no
model at all all mean in scope. Wrongly turning somebody away is worse than an
editor reading one extra row, and there is deliberately no string heuristic:
"is this a merchant app" is a judgement, and a keyword version of it would
reject anything with "bundle" in the name.

**Out of scope is stored but not public** (`publicList` filters it) and lives in
its own collapsed section in **System, Records**, never the Inbox, because it needs no
decision and would otherwise inflate the one count on that page that is supposed
to mean there is work here. It is kept because what people arrive expecting to
find is worth knowing: a run of them says the front page is not being read the
way it is written.

The thank-you email and the on-screen message both say plainly that it will not
be listed and where it does belong. The default suggestion copy promises "it
goes in after a check", and sending that would be a promise we are not going to
keep.

**27. Nothing in a queue is ever destroyed.**
Deleting a suggestion sets `status: "deleted"` with a timestamp, the admin who
did it and an optional reason. Dismissing a report stamps it the same way.
Nothing is spliced out of an array, ever, because the row is the only record
that somebody once asked for a thing, and removing it means "what have people
suggested" can only be answered about whatever nobody threw away.

Deleted rows leave every working list: the queue, the public list, `/api/data`,
and every count of what is waiting. They live in a collapsed **Deleted** section
in System, Records, with a **Restore** that puts one back exactly as it was.

**The counts are never derived from the list.** `lib/tallies.js` increments a
counter in `svt:stats` at the moment each thing happens: received, published,
out of scope, deleted, folded into a duplicate, already listed, and the report
equivalents. A total computed from what is currently stored reads like a total
and means "the survivors", and the 500-row cap alone guarantees they diverge.
They are incremented with `HINCRBY`, so two submissions at once cannot lose
each other.

Pending is the deliberate exception and is labelled as the live figure.
Received minus everything since would drift the moment two counters got out of
step, and it would go negative rather than merely wrong.

**28. Every tool has a real URL, and it works with JavaScript off.**
`/tools/[id]`, server-rendered, with its own title, description, canonical and
JSON-LD. The whole catalogue used to live at one address behind a modal, which
meant Google had one page to rank for thirty products and a model quoting us had
nothing to cite. The modal stays for browsing; the card title is now an anchor
with a real `href` that calls `preventDefault` only on a plain left click, so
middle-click and modifier-click go to the page.

**The address bar follows the modal.** Opening a tool pushes `/tools/<id>`,
closing pops back to `/`, and browser back closes the modal rather than leaving
the site. Until this, the thing on the screen had no address: it could not be
sent to anybody, bookmarked or reloaded, and the page that already existed at
that address was reachable only by knowing to middle-click a card title. A
modal that cannot be linked is a modal that undoes the point of invariant 28.

Next patches `pushState` and `replaceState` (`app-router.js`) to copy its own
internal history state onto the new entry and update the canonical URL without
navigating, which is exactly the arrangement wanted: the URL becomes
`/tools/<id>`, the directory underneath is untouched, nothing is refetched, and
our `svtTool` key rides along on the same entry.

- **Closing goes back, it never pushes.** Both put the right address in the bar
  and only one leaves a history that behaves: pushing would mean every open and
  close added two entries, so somebody who browsed six tools has to press back
  thirteen times to leave the page. The guard is that the current entry is one
  we pushed, which is what makes `history.back()` safe to call: it means there
  is an entry underneath and that entry is this page, so back can never walk
  somebody off the site.
- **The id lives on the history entry, not in a ref**, so forward reopens what
  back closed, and it is checked against the catalogue before it opens anything
  for the same reason the sign-in return is.
- **The sign-in return strips its parameters before it opens the tool**, not
  after. A `replaceState` afterwards would overwrite the entry the modal just
  pushed and take the id off it. Order is the whole of it.
- Every access is wrapped. A browser that refuses the History API should cost
  somebody a shareable URL and nothing else.

**The way to get the link is a control, not a word.** It said "permalink" in
grey next to the category, which is four letters for people who already know
what it means and invisible to everybody else, and following it opened a second
copy of the page you were reading. `components/CopyLink.jsx` says what it does,
puts the absolute URL on the clipboard and confirms in place by becoming
"Copied" for two seconds. It lives in its own file for the reason `Pill` does:
it is on the tool modal and on every entry in the feed, and the rule is that the
control that gives you a link looks the same wherever a link is worth giving.

It resolves `path` against the current origin **at click time**, so a preview
deployment copies its own URL and nothing has to know the canonical host. Two
clipboard paths, because `navigator.clipboard` needs a secure context and is
absent on plain http; the deprecated textarea and `execCommand` fallback is what
makes it work there. Discreet by construction: no fill, no accent, 12px muted
type. Confirmed reads in `C.text`, not the accent, because the accent has three jobs
and "something just happened" is not one of them.

**The vendor's way in is a link, not a form.** The page carries a `Claim and edit
this listing` control, and it is an anchor to `/?tool=<id>`: the directory validates
the id and opens the listing with `OwnerPanel` in it. The form itself cannot be here
because claiming mints a token, checks a domain and carries a session, all of which
is client state.

**Four states, keyed on who is looking**, because the wrong invitation is worse than
none. An **admin** gets "Editing as admin" and an edit control, since they can edit
any listing and are the one person who does not need asking whether it is theirs.
The **verified owner** gets the same control. A listing **claimed by somebody else**
says the vendor maintains it rather than inviting a claim that would 409. Everybody
else gets the invitation, with the boundary stated up front.

`viewer` is derived on the server from the session cookie, using the same
`sessionFrom({ cookies: cookies(), headers: headers() })` idiom `/admin` uses, so
the file stays a server component with no client state and the page is still whole
in the first response. **It is an affordance and never a permission**, which is
invariant 7's rule about `/admin` applied here: `/api/listing` re-derives the
session and re-checks `ownsListing || isAdmin` on every write, and `mergedTools()`
still restates the protected fields, so a forged prop buys nothing. Nothing
admin-only is read or rendered either, so a signed-out crawler gets the public page.

The boundary is stated to the admin too, because it applies to them: `sanitiseEdit`
accepts the `EDITABLE` set only, whoever is asking. The category, the caveat and the
external ratings are a hand edit to `lib/tools.js`, which is reviewable in git, and
saying so beats letting an editor discover it by trying.

Before this the page offered one 12px grey line about rating and
reporting, which named none of the three things an owner arrives to do, so a vendor
landing on their own entry from a search result had no visible route to it.

**`components/ToolPage.jsx` has no client state on purpose** and deliberately
does not reuse the modal. The modal votes, opens a review form and carries a
session; this has to be complete in the first response for a crawler that will
never run our JavaScript, and reusing a component whose content arrives after
hydration is the quickest way to fail at that. Adding a `useState` to that file
is the bug this shape prevents.

**Descriptions are per tool, never the site description.** `toolDescription()`
builds one from `one`, the category and the price. Thirty pages sharing a
description is thirty pages treated as one.

**Every tool page links to related tools, and never to padding.** Three tiers,
most specific first: a tool named in `competes`, a tool sharing an owner, a tool
sharing any category. **Fewer than three genuine matches shows fewer, including
none**, and an empty section renders nothing at all.

The third tier used to be "the rest of the catalogue", labelled "also listed" and
sliced to fill eight rows. That label is true of all sixty entries, so it said
nothing, and on a thin category it swamped the real matches: Apricot CX showed its
two Support & CX siblings and then six App Store ASO tools. A list padded to a
length reads as a broken feature, which is exactly how it was reported.

**`competes` is the only tier that may cross a category**, and that is what it is
for. Mantle is winding down in Analytics & billing and four of the things replacing
it are Partner & affiliate tools, so no amount of category overlap finds them,
while "what do I move to" is the only question anybody opens that entry to ask. It
is read symmetrically, so one declaration wires both pages, and it is written only
where the catalogue's own prose already names the rivalry. It is in `PROTECTED`:
naming your rivals decides whose page you appear on, so a vendor who could write it
would put themselves on the page of every tool they lose deals to.

**The label names the shared category, except where the row already does.** Every
row prints the related tool's own primary category beside its name, so where that
is also the shared one the label repeats it, word for word: "KivoSupport  Support &
CX  both in Support & CX". The label is empty there and the row renders none. That
was invisible to the tests and obvious on the page, which is the argument for
opening it.

`ownerOf` rather than `owner` in the same-owner tier, so two entries carrying a
vacuous owner value cannot match each other on it (invariant 32). `dying` sorts
last inside every tier, the same rule the grid follows.

**29. Structured data says only what is true.**
`lib/seo.js` is the one place it is built, because the same facts have to agree
across the homepage graph, each tool page, the sitemap and llms.txt.

- **`aggregateRating` only where a review exists.** `ratingOf()` returns null
  otherwise and callers spread it, so absent is the default. A zero
  `ratingCount` is invalid and Google flags it, but the better reason is that a
  directory claiming ratings it does not have is the thing this site exists not
  to be.
- **`offers` is omitted rather than faked.** Our `price` is prose. Free tiers
  get a real `Offer` at 0; a price with a figure in it gets an `AggregateOffer`
  with `lowPrice`; prose we cannot read gets **no offers key at all**. An entity
  without offers is merely not eligible for a price rich result. An entity with
  a wrong price is a wrong price, and that is the number that gets quoted back
  at you. The first version emitted a priceless `Offer` on nine tools, which is
  invalid; `scripts/validate-jsonld.mjs` caught it and now guards it.
- **An online event says so** (`format: "online"`): `OnlineEventAttendanceMode` and a
  `VirtualLocation` at its page, never a Place named "Online". Hybrid is `Mixed`.
- **Optional fields are filled only from published facts.** A Search Console suggestion is
  not a reason to emit a value we do not have. For an Event (2026-10-24, `eventGraph`):
  `organizer` is the organizer the catalogue names, as an Organization, with a `url` only where
  it is the organizer's own site (its owner row's url, or the event's `domain` where the
  organizer's name and the domain agree); a name with no site goes out by name alone (2026-12-01,
  the editor's call: schema.org does not require url, and the name is more than nothing). No name
  recorded, no node: never the venue or the event's own name, and `organizer` never holds a
  placeholder such as "Not named on its site", because it is rendered as a name;
  `performer` only from `performers` written from the event's own page, never the organizer as
  a stand-in; `offers` only from `tickets` (price, currency, URL, the date read), for an edition
  still ahead and read within 120 days; `image` is the event's own card from `/og/event/<id>`
  (`eventOgFacts` in `lib/ogCard.js`), the same card as its share image, never the site card.
  Search Console will go on suggesting performer and offers on most events, and that is the
  correct state. `scripts/event-schema-test.mjs`.
- Run `node scripts/validate-jsonld.mjs <url>` before shipping a change to the
  graph. It checks what the Rich Results Test checks, so the paste into Google
  is a confirmation rather than a discovery.

**30. The site is written to be quoted.**
`robots.js` names GPTBot, ClaudeBot, PerplexityBot, Google-Extended and the rest
and allows them explicitly. Silence would permit them too, but the point is that
it is a decision: the value here is the caveat nobody else writes down, and a
model repeating it with attribution is what this is for.

`/llms.txt` is the directory as plain text: what it is, who maintains it, the
boundary, the categories, and every tool with its one-liner and URL. It
deliberately **omits the `watch` notes**. They are the most valuable thing here
and the most context-dependent, and a caveat quoted without the entry around it
stops being a note about a product at a date and becomes a flat accusation about
a company. Every line points at the tool page, which carries it in full.

**31. A listing describes what a tool is. The feed records what changed.**
They are different jobs and they were being done by one field. Every monitor
finding used to have two destinations, the listing or the bin, so "added a
Slack integration" had to be crammed into `note` or thrown away. **A listing
that grows every week has stopped being a listing** and become an undated
changelog nobody reads to the end of.

So a finding has three destinations, and they are independent because one
finding can rightly need two of them:

- **Publish to feed**, the default and the right home for most findings: a new
  feature, an integration, a rebrand, a pricing move. News, dated, in order.
- **Update listing**, only when the change alters what the tool fundamentally
  is or costs: the headline price, a free tier appearing or disappearing, a
  wind-down, a category shift. This is the field-level Apply from invariant 23.
- **Dismiss**, for noise. Soft, like everything else that removes something.

A pricing move is usually both: the feed records that it happened, the listing
says what is true now.

**A vendor announcement is a feed entry the vendor told us about.** Posted from
the Updates tab on `/admin` (`?tab=updates`), for news the monitor could not
have seen. That tab also lists everything on the feed, from either door, with an
Unpublish on each; it was a collapsed panel in the old Catalogue tab and could not be found. The
row carries `source: "vendor"` and `announcedOn`, and the page and RSS say "Vendor
announcement" on it, because the vendor's word and our reading of their site are
different strengths of claim. Only what has shipped, checked on the vendor's own
site before pressing; something announced but unreleased is said to be in
development or left out, and stays out of the listing until it exists. Where it
came from goes in `sourceNote`, which is private with `publishedBy`: every public
read goes through `publicRow` in `lib/feed.js`.

**A vendor's message is read before it is written up, and gets a finding's outcomes** (2026-11-04,
`lib/vendorNews.js`, rules in `lib/vendorNewsRules.js`). "News from a vendor" on Updates takes the
pasted email and reads it first into an extraction: what shipped, each marked live, announced or
not stated, with the sentence that says so; what it changes about the tool; and what it
contradicts in the listing. The feed line is drafted from the extraction, in a second call that
never sees the email. Every quote must be in the email: a "live" item without one is demoted, a
change or contradiction without one is dropped, and the drops are listed beside the reading.
**Announced is never published as shipped**: `draftIssues` refuses a line that names an item that
is not live without saying it is in development, on the page as it is typed and again on the
server. Justas's SAMI email is the case: Category Comparisons live, Keyword Explorer in
development. The row is `source: "vendor"`. Each message is a record in `svt:vendornews` (the
reading, never the email) with the same outcomes as a finding: Publish to What's moving, Update
the listing (the AI rewrite fed the live items only, with the announced ones named as never to be
written; or an edit by hand), or both, then Resolve once, or Drop. Open records count on Updates.
Writing the line by hand without the model is still there. `scripts/vendor-news-test.mjs`.

**A published entry can be edited and deleted, and a correction says so** (2026-11-04). Edit and
Delete sit under each entry on `/changes` for an admin (`components/FeedEntryAdmin.jsx`, decided
on the server from the session; `/api/admin` re-checks) and on On What's moving in /admin. Edit
keeps the id, the date and the place in the feed, and the editor says which kind it is: a wording
fix shows "Edited <date>"; a correction shows "Corrected <date>: <what changed>" on the entry, the
way the ASO post carries its corrections, on the page, in RSS and in the Markdown version
(`revisionsOf` in `lib/feedSource.js`). Never a silent rewrite. Every earlier text is kept in
`edits`, private. Delete is soft with a required reason (private), works for any source, unlinks
a finding or a mention as Unpublish does, and Deleted from What's moving has Restore.

**Feed entries are written by a person, every time.** `Publish to feed` calls
`/api/admin/announce` first, which drafts a line and writes nothing, then opens
the editor on the draft. Nothing reaches the feed until somebody has read it and
pressed a second button. `sanitiseEntry` refuses an em-dash outright, because
this is the one place text goes from an admin form straight onto a public page.

The draft is not the monitor's summary, which is written in a different register
and was the old pre-fill. The monitor addresses an editor deciding whether
something matters; the feed is read by somebody who uses the tool and wants to
know what it costs now. `lib/announce.js` holds the prompt, and most of its
length is spent preventing one failure: a model handed a price change will write
about strategy. "Raised the Starter tier to $79" is observable, "raised prices as
it moves upmarket" is invented, and a directory whose whole value is that it does
not make things up cannot publish the second.

**Rewrite with AI is the fourth destination, for findings that land on no one
field.** "Added a Slack integration" is not a price or an owner, and before this
the only way into the description was retyping the note by hand.
`/api/admin/rewrite` is read-only, like `/api/admin/announce`: it reads the
listing as a visitor sees it (`mergedTools`), the finding, and the source page
(fetched only when it sits on the tool's own domain), and returns a proposal.
Nothing saves until `apply-rewrite`, after a person has read a sentence-level
diff of every field, old against new, edited the proposal if they wanted, and
pressed a second button. A free-text steer goes to the model as the editor's
instruction.

- **Integrate, never append.** A new capability becomes a clause in an existing
  sentence, never a sentence bolted onto the end, and the length is shown next
  to every field with anything over 15 percent flagged as growing the listing.
  If it cannot fit without growing, it is news, and the model is told to say so
  and propose nothing. Invariant 31 is the reason: a listing that grows every
  time something ships has stopped being a listing.
- **It writes `one`, `note` and `price`, and nothing else.** Everything else the
  model returns is dropped and the drop is shown. `watch`, `cat`, `verified`,
  `ratings`, the rest of `PROTECTED` and `ownership` (and the legacy `owner`, `linked`, `suite`)
  are dropped as protected: a monitor-driven rewrite of a caveat is the failure
  invariant 23 exists to prevent. `sanitiseProposal` in `lib/rewrite.js` is the
  one copy of the rule, and the save action runs it again on whatever the
  browser sends, so a protected field posted by hand is dropped the same way.
  If the model thinks the caveat is now wrong it can say so in `flag`, which
  renders as "needs a hand edit" and is never written.
- **Every save is logged** to `svt:rewritelog` with the finding, its source URL,
  the text before and after, the model's own proposal, whether the editor
  changed it, the steer and the provider, and Undo is logged against the
  rewrite it undid. System, AI rewrites. A bad description is traceable to the
  sentence on a vendor's page that started it.
- It saves through `applyFieldEdit`, the override a vendor edit and a one-click
  apply use, so the file is untouched (invariant 4) and Undo is exact.

**Destinations are not verdicts; a finding is resolved once.** Publishing,
applying and rewriting each record a destination and leave the finding in the
Inbox, because a new capability is usually both news and a description change.
`Resolve` closes it once, recording which destinations it took, and is refused
when there are none: "looked and did nothing" is what Dismiss is for, and the two
must not be indistinguishable afterwards. Records written before this carry no
`awaitsResolve` and count as handled. `isHandled` in `components/Admin.jsx` is the
one copy of that rule, used by both the What's moving count and the monitor panel.

**Edited by hand is a destination too** (2026-10-23). A finding often ends with an editor
rewriting the description themselves, and Resolve used to refuse that: none of publish, apply
or rewrite had happened. Every finding now has **Edit the listing**, which opens the listing
with its form already open (`/?tool=<id>&edit=1&finding=<row id>`, or the newsletter's own
page), and saving through it records `edited` in `svt:changes:edited` with the fields
changed (admin only, and only for a finding about that listing). Resolve accepts it.
The tool page's Edit this listing opens the form directly too (`edit=1`), instead of a
modal with a second Edit to press. `scripts/edit-link-test.mjs`.

**The action that marks an edit done sits where the edit started** (2026-10-31). Clicking
Edit the listing records the finding as `editing` (`start-editing`), and the same button
becomes **I have edited it**, which records the edit by hand. Being edited is not a
destination, so Resolve still refuses it. "I have edited it" is also a quiet link beside Edit
the listing, for an edit made without clicking through (the file, another tab). `editDone` in
`lib/findings.js` is the one rule for which records count.

**An edit the store can see resolves its finding without asking** (`lib/handEdits.js`). On
each `/admin` load, before anything reads the findings, an open finding with no destination
is resolved when, after the day it was raised: the field it proposed now holds the proposed
value; an admin edited the listing on the site; or the entry's `updated` date in its file
moved past it. A vendor editing their own listing is not an answer to our finding, and an
edit on the same day is left to be pressed. The panel lists what that load resolved and why,
the row says "Resolved automatically" with the reason, Reopen puts it back, and Not edited
leaves a `rejected` record so the same detection does not fire again.

**The row is three groups** (2026-10-31): the destinations (Publish to What's moving, then
Update listing or Rewrite with AI), the editing button with Open the listing and the source as
plain links, and at the end Resolve, or one Dismiss that asks whether the finding was not worth
acting on or the monitor got it wrong (then the one-line reason). It was seven buttons in a
row.

**The voice examples are lifted from the catalogue, not written for the prompt.**
`houseVoice()` reads real `one` and `watch` lines out of `TOOLS`, so the examples
cannot drift from the site they are meant to match. Telling a model "plain,
factual, no marketing" returns marketing with the adjectives taken out; showing
it eight real lines returns the rhythm. It looks up ids and silently skips any it
cannot find, so `scripts/announce-test.mjs` asserts every example is really in
`lib/tools.js`. Renaming a tool would otherwise empty the prompt and only show up
as drafts quietly getting worse.

**The editor shows the claim beside the draft**, not under it and not a click
away: the observed values, the before and after, the confidence and the source
link. A generated sentence reads as finished whether or not it is true, so the
evidence for it has to be in the same glance. That panel renders from the row the
page already has rather than from the drafting response, so it is there when the
model is down and the textarea opens empty. A failed draft never blocks somebody
writing two sentences themselves.

The em-dash is also stripped in code after the model returns, along with the
spaces around it. The prompt forbids it twice, and a rule stated in a prompt is a
request rather than a guarantee.

**`/changes` is one chronological stream across every tool**, newest first, and
it is the primary view: linked from the main nav beside the directory, not a
per-tool sub-page. Filters narrow it by tool and by category; they do not change
what it is. It is the part of the site that moves weekly, which makes it what a
crawler comes back for and what a returning visitor has a reason to open. It is
in the sitemap with its `lastModified` taken from the newest entry rather than
the build date.

**It is called What's moving** (renamed from Recent updates on 2026-10-24) in the nav, the
page title and heading, the RSS channel title, the admin labels, the monitor email's subject,
llms.txt, the Markdown version and the site's prose. The route stays `/changes`, with its
canonical: renaming it would break every link already shared and the sitemap, for nothing a
reader sees. The store keys and the internal names are still `changes`, which is fine.

**Every entry says where it came from**, in short neutral type beside the date, never a badge
(`sourceOf` in `lib/feedSource.js`, on the page, in RSS and in the Markdown version):
**Observed**, found by the weekly monitor on the vendor's site; **From the vendor**, told to the
editor directly; **Mentioned by <handle> on <source>**, somebody else's words, linked and
attributed, with "Their words, not the directory's." under the line. Invariant 58 applies to the
third kind. A row about a newsletter, event or owner links its own page (`href`), and draws no
category colour.

**It appears in exactly two places, and both are the universal stream.** The
standalone page at `/changes`, and the What's moving view on the directory. Not
the detail modal, not `/tools/[id]`, not collapsed and not further down a
listing. Those render what a tool *is*, and a dated list of events under the
description gives a reader two answers to "is this current" on one screen, which
is the problem the feed was built to solve rather than to relocate. If you find
yourself passing feed entries into a listing component, that is this rule being
broken.

**Settled, so it stops being relitigated (2026-11-06): listings describe what a thing is; What's
moving records what changed; a listing may link to its changes but never contain them.** The
one form that link takes is one line, "4 updates since September" ("1 update in October"; the
year added only when it is not this one), linking to `/changes?on=<listing path>`, which shows
only that listing's entries. It is on the tool page, the listing modal, the newsletter, event
and owner pages, below the caveat and the links and above the reviews, and it renders nothing
when the listing has no published entry. `updatesLink` in `lib/feedSource.js` is the one rule:
it counts published rows whose `entryHref` is the listing's own path, so an owner and a tool
with the same id (Mantle) are counted apart. A listing component receives that computed
`{ count, label, href }` (`updates`) and renders `components/UpdatesLink.jsx`; it never receives
feed entries and never shows a headline, a date list or a "latest" teaser. A request to show
entry text on a listing is this rule being broken, however it is phrased.
`scripts/updates-link-test.mjs`.

**What's moving is a page, and its tab is a plain link to `/changes`.** It used to
render in place on the homepage, which left the view on screen with no address. Now
the tab navigates like every other section tab, so the URL in the bar is always the
thing to send, and the page keeps its own title, description and JSON-LD. The catalogue
is still the default: `/` is the directory.

**Every entry has an address of its own, and it is a fragment.** The feed is one
stream across every tool, so an entry has no page to be the subject of and does
not want one: what makes "Ranksy raised Starter to $79" worth reading is the
dated list around it. So each row carries its `id` as an HTML id, the date is a
real anchor to `/changes#<id>`, and a `CopyLink` sits beside it for everybody who
does not know that a date in a feed is usually a permalink. The ids are in the
server HTML, so a pasted fragment resolves with JavaScript off, and the filters
default to all, so it never lands on a row that has been filtered away.

RSS follows: an item's `link` is `/changes#<id>` rather than the tool page, and
the guid says `isPermaLink="true"` because now it is one. It used to point at the
tool page because the fragment resolved to nothing.

**`FeedRows` in `components/ChangesFeed.jsx` is the body of the page.**

**The count is per browser, and absent by default.** `localStorage` under
`svt:updates:seen`, never an account: "what is new to me" is a per-browser
question and nobody else's business. It renders only above zero and only on the
unselected tab, as a neutral figure, never a coloured dot and never with motion.

A first-time visitor has no mark stored, so there is nothing to be new against
and the tab is just a tab. That is the whole answer to "do not swamp somebody
who has never heard of any of these tools": the feed says nothing until the
visitor has a history to compare against. It is rule E applied to time.

The mark is stamped when the tab is **opened**, not on page load, because "I
have looked at this" is something a person does. The count clears on the next
visit rather than under the pointer. Every access is wrapped: blocked storage
costs the count and nothing else, and a corrupt mark fails closed to no count,
which is the direction to fail in.

**Anything added above the grid comes out of the fold budget** (invariant F).
The sections live in the sidebar now and cost nothing of their own. Measure before
adding anything.

**RSS lives at `/changes/rss`**, declared through `alternates.types` on the page
so a reader finds it without being told. It is the one surface here that a person
never looks at while it is being written, so escaping is not cosmetic: `&` is
escaped before `<` and `>` or the others get double-escaped, and dates are RFC
822 rather than the ISO the rest of the codebase uses.

**The weekly email is built from the feed.** "Three changes this week" with
links is a better reason to open an email than a new listing, which happens
rarely and which nobody subscribed for. `Compose` drafts from the last seven
days; a person still writes the sentence around it and presses send.

**37. Every section gets the full engagement set. No section ships read-only.**
Likes, ratings, reviews (with helpfulness votes), reports and claiming, on every kind
of listing, by default. A new section is not finished until its entries can be liked,
reviewed, reported and claimed like a tool. Events shipped read-only once; they no
longer are.

**The UI is one module, `components/Engagement.jsx`.** A section imports it and passes
`kind`, the entity and its server-read reviews, and it renders the reviews in the first
response for a crawler. Newsletters had their own copy (`NewsletterActions.jsx`, now
gone), and within months it had drifted from the house rules: glyphs instead of
Phosphor, a stored review overwriting a saved draft, no helpfulness votes, a list that
only updated on reload. That is what a second copy does, so do not write one. The tool
grid keeps its own version because its likes and stars live on the card, inside the
component that filters and compares; the rules are the same.

**Registering a section with the server is two lines in `lib/entries.js`:** its ids in
`isListedId` and its shape in `listedEntity`. Every write route validates through those,
so a kind that is not there cannot be voted on, and one that is cannot be missed by a
route. Then three per-kind lists:

- `EDITABLE_BY_KIND` in `lib/listings.js`, what an owner may change, applied by
  `editableFor` in `/api/listing` after `sanitiseEdit`. Narrower than the tool list for
  every other shape: less prose, more fact.
- `reportKindsFor(kind)` in `lib/tools.js`, which the form offers and `/api/report`
  enforces. A newsletter has no price; a tool has no date.
- A `merged<Kind>()` that copies across only the editable fields and restates the rest.

**A lookup across kinds is `listedEntity`, never the tool catalogue.** `/api/review`
found the listing for its email with `catalogueTools().find(...)`, which is undefined
for a newsletter, so every newsletter review was stored and then answered 500 on
`.name`. Sign-in also returned people to `/?tool=<id>`, which only reopens a tool, so a
newsletter reviewer landed on the homepage; the callback now sends each kind to its own
page.

**Votes are on the cards, not only on the listing.** Every section's index cards carry
like and dislike exactly where a tool card does, through `CardVotes` from the same module:
one read of `/api/data` for the whole page, the same localStorage key as the listing, so a
vote on a card and a vote on the page are one vote. The button itself is
`components/Vote.jsx`, the directory's own, now shared: green when liked, neutral when
disliked, everywhere. Engagement used to draw a different one.

**Every card opens as a whole, by one pattern** (`globals.css`, "The whole card opens").
`.card` is the hover lift and border; the name is the `.card-link`, whose `::after` covers
the card, so a click anywhere on it is a click on that one real link. It works without
JavaScript, middle-click opens a tab, a crawler sees one href, focus lands on the name
and Enter opens it, and focus outlines the card. Every other control inside a `.card`
(votes, stars, Compare, a category link, `components/VisitSite.jsx`) is raised above the
overlay by that same rule, so it does its own job and never opens the card, with no
`stopPropagation` to remember. Tool cards did not have this until 2026-10-10: only the
title opened them. Newsletter cards and event rows got it at the same time, and a new
section's cards use the same two classes rather than a third pattern. Event rows keep a
transparent border until hover so a past event stays unfilled, and the timeline's sticky
month header sits at `z-index: 2`, above the raised controls.

`scripts/engagement-test.mjs` checks the set against a running server, and that each
section's index cards use `.card-link` and `CardVotes`.

**38. Contact is a form, never a mailto, and the address is not in the repository.**
`/contact` posts to `/api/contact`, which sends one email through `sendEvent("contact")`
to `CONTACT_EMAIL` and stores nothing. **The repository is public**, so an address
committed anywhere in it is harvested from GitHub as surely as from a mailto in the page
source. `CONTACT_EMAIL` is set in the Vercel environment and nowhere else; unset, mail
falls back to `ADMIN_EMAILS` with a warning, so a missing variable delays a message
rather than losing it. `scripts/engagement-test.mjs` fails if the address appears in any
file.

- **No captcha.** A honeypot field (`company`, off-screen, out of the tab order,
  `aria-hidden`) and a time-to-submit check of three seconds. The render time is a
  token signed with `AUTH_SECRET` when the page renders, so a script cannot backdate
  it the way it could a timestamp the browser supplied. Both failures answer exactly
  what success answers: telling a bot which check it failed is telling it what to
  change.
- **Order, per invariant 6:** honeypot, token and validation are pure checks; the
  limiter (five an hour per IP) sits directly above the send.
- **`reply_to` is the sender**, the one exception to invariant 14.
- **Nothing is sent to the sender.** The address is whatever somebody typed into a
  public form, so an acknowledgement would let anyone point our mail at a stranger,
  the same reason `/api/subscribe` only mails a new address (invariant 8).
- **A failed send is reported to the person** (502), not thanked, because nothing
  else holds the message.

The site footer carries `FooterLinks`: the maintainer's LinkedIn (`AUTHOR_URL`) as a
Phosphor icon, About, Contact and Privacy.

**`/about` is Ali's own text, verbatim** (`app/about/page.js`), and Ali edits it from
/admin (Write, About page; "Edit this page" on /about for an admin). The file's text is
`DEFAULT` in `lib/aboutText.js`; a saved edit lives in `svt:about` with the versions it
replaced, and Reset goes back to the file. `aboutIssues` refuses an email address or a phone
number on the page and again on the server, and that is the only check: no voice rules.
The editor has Bold, Italic and Link buttons that write `**bold**`, `*italic*` and
`[label](url)` around the selection, with a preview; `inlineTokens` turns those into
elements, never HTML, and a link is https or a site path only (no mailto, no tel). Links
under the text are a list of label and https URL, shown after LinkedIn. The photo can be
changed there too: the browser resizes it to 640px and re-encodes it as JPEG, which drops
location data, and it is stored in `svt:about:photo` and served by `app/about/photo` at a
URL versioned by its hash. No upload means the file in `public/`. Do
not edit the prose to house style: it is a person's account of themselves, and its first line, the Fast Bundle
role, is the disclosure, so there is no separate disclaimer block. It carries the contact
form and the LinkedIn link, and **no phone number or email address anywhere in its source**.
The photo is a file Ali supplies as `public/ali-arabzadeh.{jpg,jpeg,png,webp}`;
`next.config.mjs` finds it at build time (`ABOUT_PHOTO`), because `public/` is not on a
function's filesystem, and the page renders no image until it exists. The site footer
byline and the blog byline link here; the site Person node (`person` in `lib/seo.js`)
has `/about` as its `url`, LinkedIn as `sameAs`, and the job title.

**39. A visitor's location never leaves their browser.**
"Events near me" on `/events` sorts upcoming in-person events by distance.

- **Asked for only on the click.** Never on load: an unasked-for permission prompt
  gets "block", and then the feature is gone for that visitor for good.
- **Distance is computed client-side** in `components/NearbyEvents.jsx`, which has no
  fetch, no beacon, no storage and no cookie. There is no route a location could
  reach even by mistake, and the test reads the source to prove it.
- **Coordinates are city-level and committed**, in `lib/eventCoords.js`, written by
  `scripts/geocode-events.mjs` (OpenStreetMap Nominatim, one request a second, an
  identifying user agent). Nothing geocodes at build or request time: a build should
  not fail because a third party is down, and Lisbon does not move between deploys.
  Each row keeps the city and country it was looked up from, and `coordsFor` drops it
  when the entry no longer matches, so a moved event loses its distance rather than
  showing the old one. **Run the script after adding an event or changing a city.**
- **Kilometres, rounded to tens**, and "In your city" under 15 km: city-level
  coordinates cannot say anything finer.
- **Refused or unavailable falls back to a country picker**, which is also offered
  up front to anybody who would rather not share.

**40. Following a newsletter or an event: confirmed first, one digest a day, titles and links only.**
Anybody can follow one newsletter or one event by email (`components/FollowBox.jsx`, on
the listing page and in the event modal). What happens next is in `lib/notify.js`, run
daily by `/api/cron/notify` (`0 8 * * *`; same three ways in as the monitor).

**Double opt-in, and nothing stored before it.** `/api/follow` sends a link carrying the
address and the item, signed with `AUTH_SECRET` (`mintFollowToken`), and writes nothing.
`/api/follow/confirm` is where an address is first stored. An address somebody typed for
a stranger therefore never reaches `svt:follows`. A signed-in visitor following with
their own address skips the email, because signing in already proved the inbox; a
different address from a signed-in session still needs confirming. One address gets at
most three confirmation emails a day, counted under a hash of the address, and the
answer is "check your inbox" either way (invariant 8).

**The site-wide list in `lib/subscribers.js` is not double opt-in**, and was never
described here as one. It adds on the first request and mails a welcome. Following was
built confirmed-first on purpose; bringing the old list into line is a separate change.

**One email per person per day.** `detect()` appends news to each follower's queue in
`svt:follows:queue`; `send()` drains it with one `sendEvent("follow_digest")` per person.
Six follows on a busy day is one email with six lines. A failed send stays queued for
tomorrow (dropped after five tries; the mail log keeps every attempt), and an unfollow
after queueing wins.

**What counts as news:**
- **A new issue**, for a newsletter with an `rss` field. Title and link only, never the
  body: we send people to the issue, we do not republish it. `lib/feeds.js` keeps no
  description or content at all, and the test asserts the body never reaches an email.
- **The listing changed**, for every newsletter: an editor published a `/changes` entry
  about it, or its public text changed (`one`, `note`, `watch`, cadence, link, author,
  publisher; not `updated` or `issueCount`, which move on every recheck). For a newsletter
  with no feed this is the only path, and the follow box says so in as many words.
- **Dates confirmed**, for an event: it was unscheduled, approximate or inferred, and is
  now an exact date in the catalogue.
- **Approaching**: 30 and 7 days before an exact start date. First followed inside a
  window gets that window's line, never a wider one.

**Dates confirmed is read off the catalogue, never off the monitor.** The monitor does not
watch event sites at all (it covers tools and newsletters), and if it did, its read would
be a proposal, not a fact (invariant 20). The date in `lib/events.js` is set by an editor
from the organiser's site, and that is the only thing worth an email that cannot be taken
back.

**The first sight of anything is a baseline.** A newly added feed does not mail its back
catalogue; a feed that changes its guid scheme does not either, because an item dated on
or before the newest one seen is not new; and at most three issues per feed per run.
Feeds are fetched only for newsletters somebody follows.

**`rss` is never guessed.** Two of the seven newsletters have one, checked by hand on
2026-10-10: CPGD (Substack) and Retail Insider (WordPress). The two beehiiv newsletters do
not, because beehiiv exposes a feed only when the publisher switches it on, and Operators
(Kit), DTC (Webflow) and ECDB have none. `rss` is restated in `mergedNewsletters()`, so a
publisher's edit cannot point the daily fetch somewhere else.

**A feed is an issue feed or an article feed, and it says which** (2026-11-04). Retail Insider's
site feed carried every article, and one digest announced six of them as six new issues. Every
newsletter with `rss` now carries `feedKind`, decided from how the feed behaves, never from the
platform: more than about three entries a week is a news site's article feed (`classifyFeed` in
`lib/feeds.js`, the measured rate in a comment beside each entry). Look for a feed of the
newsletter itself first: Retail Insider's Daily Synopsis is at `/daily-news/feed/`, one entry per
weekday, so it is an issue feed and is what followers read now. Where none exists (The Retail
Bulletin, about 23 a week), an article feed is never announced entry by entry: one line per
publication per day, "published 6 articles today", linking `articlesUrl`, and `foldArticles` in
`lib/notify.js` keeps it to one line per publication in a digest however many days it covers. A
feed declared as issues that carries more than one entry a day is sent as a count and logged.
`feedItem` names an entry that is not literally an issue ("article", "post"), in the email and on
the follow box. The follow box says what an article feed's follower gets before they subscribe
(`whatYouGet` in `lib/followCopy.js`), the same honesty as for a newsletter with no feed. As
measured on 2026-11-04: issues, CPGD (2.8 a week), Retail Insider's Daily Synopsis (about 5),
Marketplace Pulse (0.6, articles), Shopifreaks (1.0), Shopify's newsletter (1.4), The Ecommerce
Revolution (0.3, posts); articles, The Retail Bulletin (23.4). The other six have no feed.

**Every digest can be stopped from inside it.** A stop link per item and one for
everything in the footer, HMACs over the address and the item in their own namespace
(`follow-stop:`), so one cannot be edited into another or replayed as a site-wide
unsubscribe. `/api/follow/remove` answers the same page whether or not anything was
followed.

`node scripts/follow-test.mjs` covers all of it with no server and no keys.

**41. The blog compares; it never copies a listing, and it marks what it did not check.**
`/blog` and `/blog/[slug]`, server-rendered with no client state, each with its own
metadata, an Article graph, a sitemap entry and a place in `/blog/rss` (full text) and
`llms.txt` (titles and links only: a verdict quoted without its criteria is a different
claim). It is for what a listing cannot hold, chiefly a whole category side by side.

**A post is data, not JSX** (`lib/posts/*.js`, registered in `lib/blog.js` as `ALL_POSTS`
and `POSTS` per invariant 12), so the page, the RSS item and the plain text come from one
source. Two inline marks: `[label](tool:id)` links a listing and `{†text}` marks a claim
nobody here checked.

- **Link, never copy.** A tool's price and caveat live on its listing; a post links it.
  `scripts/blog-test.mjs` fails if twelve words in a row of any linked tool's `note` or
  `watch` appear in the post, and fails on any link that does not resolve.
- **Criteria before verdicts**, so the verdict can be argued with. The test checks the
  order.
- **Say what was and was not checked, in the post.** None of the ASO tools was run;
  features are as each vendor's own site describes them, and figures a vendor publishes
  about itself carry the dagger. Ownership is checked against the companies' own pages
  and legal terms, never against a competitor's comparison page: AppJubilee's /compare
  page was the first written source for the WideBundle connection, and the post cites
  both companies' terms of use, which name The Wide Company, instead.
- **A post and a listing must not disagree.** Writing the ASO comparison found that
  AppJubilee's note called it "the obvious pick" for a portfolio, which its own pricing
  does not support against Rankbase's 20 apps for $99. The listing was corrected the same
  day rather than left contradicting the post.
- **The Article's `mentions` are the listings' WebPage nodes**, never a second
  SoftwareApplication, which would be a priceless duplicate of the tool.
- **Outbound links in a post carry `utm_source` on the page and in the RSS body**, through
  `outbound()` at render time, never in `lib/posts/`. `postText` (llms.txt) is not tagged.

**Every post is visual** (2026-11-15, Ali's rule, applied to every published post the same day).
Three parts, and `postReadiness` refuses a post without the first two, so blog-test and Publish
both hold it:
- **A screenshot of a tool it discusses**, `{ screen: "toolId", caption? }`, the directory's own
  dated capture (`lib/toolScreens.js`, `components/ToolScreen.jsx`), never vendor media. Rerun
  `scripts/capture-screens.mjs` for a tool that has none.
- **At least two visuals in all**: screenshots, charts, diagrams or pictures. A diagram where
  something connects to something (who owns what, which tool took which job):
  `{ diagram: { title, caption?, columns, rows } }`, boxes and arrows in HTML
  (`components/BlogDiagram.jsx`), neutral, stacked with downward arrows below 640px. Its text
  form, in RSS, llms.txt and the Markdown version, is the table of its rows.
- **The logos of the listings it links**, added by the page: "Listings in this post" under the
  byline, and the mark beside each tool's first mention (`listingsIn`). A hosted `logo` or
  initials, never the favicon service, which with no client fallback stayed blank.

**A post's text runs the full width of the content column** (2026-11-06, Ali's call), like every
other page now (see Design conventions): `MEASURE` in `components/Blog.jsx` is `"none"`.

**Charts are drawn on the page from numbers in the post** (`{ chart }` blocks, 2026-11-06,
`components/BlogChart.jsx`): bars, grouped bars and a step line, in HTML so the labels are real
text at any width, and in the theme through `C.chart1..3`. Those are neutral ink at three steps,
never a hue: cobalt is the action and the category hues mean a category (invariants A and C), so a
series is told apart by its step, a direct label and the "Show the numbers" table. `chartTable` in
`lib/blog.js` is the one text form, used by that table, RSS, llms.txt and the Markdown version. A
chart states only figures the post states or that the catalogue or git history holds, and says
where they came from. No image file of a chart: a static SVG does not follow the theme.

**The blog calendar** (2026-11-06, on the Write tab of /admin, `components/BlogCalendar.jsx`,
`lib/blogCalendar.js`, `app/api/admin/blog`). Not a CMS: posts stay data files in `lib/posts`, and
there is no editor, no media library and no second publishing path.

- **A month view**: published posts on their dates, drafted posts on their target dates, blog ideas
  on the Monday of their target week, and the ideas with no date beside it. Drag a draft or an idea
  to another day; every item also takes a date in a field, for anyone who cannot drag.
- **A target date is a plan, never a trigger.** It lives in `svt:blog:schedule` (admin state, like a
  hold) and nothing reads it to publish. A post stays `draft: true` in its file until the editor
  presses Publish twice on the day: `postReadiness` in `lib/blog.js` (title, a 50 to 200 character
  description, three blocks or more, no em dash, every link resolving) and then
  `commitPostPublish` in `lib/publish.js`, the same GitHub path as a catalogue draft, editing the
  post's own file (`POST_FILES` maps each slug to it): `draft: true` removed and `date` set to the
  day, parsed and proved before anything is sent. The publish log and `[drafts]` record it, the
  target date is cleared, and the blog idea whose `postSlug` is that post is marked shipped by the
  commit. Adding a post means adding its import, its place in `ALL_POSTS` and its `POST_FILES` row.
- **Blog ideas live on the Blog section, not in the general Ideas panel** (2026-11-06). They are
  stored with the other ideas (`svt:ideas`), but `isBlogIdea` (typed `blog`, or an older idea filed
  under the Blog surface) keeps them out of Write's Ideas panel and its count and shows them only
  on Blog: an optional `targetWeek` (kept as its Monday), and `postSlug` for the post it became:
  a draft ships it when that draft is published, a post already published ships it at once
  (2026-11-15), and Reopen puts a shipped or dropped idea back. Date fields save a whole date, never
  a keystroke (`DateField`: a native date input passes through year 0002 while 2026 is typed), and
  the route refuses a year outside 2000 to 2099. An action's result shows beside the row that
  pressed it, not at the top of the calendar. **A post is not a feature**, so it gets its own review
  (`lib/postIdeaReview.js`): already covered by a published post or another idea, the listings it
  rests on (checked against the catalogue), what only this directory can say, what to read before
  writing, who searches for it, the objections, and write, doubtful or skip. No invariant checks and
  no build size; the feature review refuses a blog idea. The two blog seeds were already written
  and are closed as shipped with their posts.
- **Search Console, weekly, built to expect nothing for weeks.** `lib/searchConsole.js` pulls the 28
  days ending three days ago (query, page, clicks, impressions, position) into `svt:searchqueries`,
  Tuesdays (`/api/cron/search`, with an admin Pull now), using a service account: `GSC_CLIENT_EMAIL`,
  `GSC_PRIVATE_KEY`, `GSC_SITE`, with the account added as a user on the property. Unset, the page
  says so. `lib/searchOpportunities.js` folds the rows per query and finds three groups: shown and
  never clicked, average position 5 to 20, and shown with no page here about it (the site's own
  search, every word). **Thin is a state, said in numbers**: under 1,000 impressions or 10 queries
  of 20 or more, the page says so and the AI step refuses. The page always opens with how little
  there is: the launch date, the first pull, and how many pages are noindexed until their
  structured data is confirmed, computed by the same rule the compare and alternatives pages use.
- **The AI step proposes, the editor decides.** `lib/searchIdeas.js` hands the model the groups
  with `VOICE_RULES`; a query it names that is not in them is dropped, and the numbers on each idea
  are attached in code from the data. Each proposal lands in the Ideas queue as a blog idea with
  `source: "search-console"` and its `evidence`, never as a post. A query is not proposed twice.

`scripts/blog-calendar-test.mjs`.

**Posts take likes and comments through `components/Engagement.jsx`** (`kind="post"`), keyed
`post:<slug>`. `isVotableId` admits that key for `/api/vote`; `isListedId` does not, so a post
can never be reviewed, reported or claimed. Comments (`lib/comments.js`, `svt:comments`) need an
account, use a review's limit, appear at once and land in the Inbox as Comments to read: Looks
fine, Hide (required reason, kept, reversible) or Delete (gone). A hidden comment is not served
at all, and the address and every moderation field leave only through `publicComments`.

**42. The growth recommender: signed in, one question per screen, one public page read, up to three picks, every run kept without an address.**
`/recommend`, in the spotlight (2026-10-18): it is the one thing here built for one
visitor's app and the one place a visitor gives an email for something in return. A block
of its own in the sidebar under the sections, on every page but its own, with the one green
button; a card in the directory grid, after the first card on a phone and opening the second
row wider, so nothing sits above the first card and a phone sees it without opening the
drawer; under a matcher answer; and at the foot of every tool page. Both the block and the
card say it is free and needs an email, before anyone clicks. Never beside Find tools, where
it read as a second way to do the same job. Noindex
as a whole. `components/Recommender.jsx`, with every question, choice and answer limit in
`lib/recommendOptions.js` so the flow and the routes cannot disagree.

**The shape is a conversation, not a form.** One screen first (2026-10-23; it was four,
borrowed from a longer flow): what you get, what it takes, what to have ready (the listing
URL and the install count, which only the asker knows), and what it is not (nothing outside
the directory, nothing paid, nothing the editor is connected to), with one Start button and
a line to the directory for someone who would rather browse. "Thin answers get generic
recommendations" is on the what-is-not-working question, and "say it out loud" sits under
every free-text answer. Then one question per screen in five parts (your app,
where you are, what is not working, what you want, review), with the part, a progress bar
and Start over always visible. Each question is a sentence that is also the label of its
one input, with a line of help, OK, Skip and Back. The listing comes first and is read
and shown (name, category, rating, reviews, launch date) before anything else is asked,
with one click to fix a wrong app. What is not working gets its own screen and says why.
Review lists every answer, each editable in place.

- **Only the listing URL is required.** A skipped question is passed to the model as not
  known and shown in the answer as reducing confidence.
- **Back never clears an answer, and progress saves after every screen** to
  `svt:recommend:drafts` (`lib/recommendDraft.js`), keyed by an HMAC of the address rather
  than the address, deleted on a completed run, on Start over, or after 60 days. The
  sign-in sentence says so, per Accounts.
- **Each pick carries four things, and two of them are code.** Why this one and what it
  will not solve are the model's, from the tool's summary, price, tags and caveat. Cost
  against the budget (`costAgainst`) and the caveat (the listing's own `watch`) are
  attached in code. Which answers drove a pick is the model's choice, validated against
  the answers that exist, and shown with the answer itself.
- **Fewer than three is allowed, and none is an answer.** When nothing relevant is within
  the budget the run says so and recommends nothing, naming the nearest price rather than
  a tool. The no-model path ranks on the needs the person's own words point at
  (`strongThemes`: a theme is kept only within one hit of the strongest, because a keyword
  table cannot read "we cannot hire").

**What it may read, and why only that.** Checked on 2026-10-10:

- **Store Leads**' licence forbids transferring its materials to another person, using
  the information for competitive purposes, reselling it, and republishing it "in any
  form" without permission. **No Store Leads data is used anywhere in this path, and none
  may be.** Its terms also say an account holder "must not reference our company, or
  website, in any external communication without prior written consent". The directory
  lists Store Leads and the blog names it; that clause binds anyone here who holds a
  Store Leads account, and is worth knowing before anyone signs up for one.
- **Applora**'s licence is "for your own research and business purposes, not to resell or
  redistribute it in bulk", its acceptable use forbids scraping or republishing its
  aggregated data, and API and MCP access is a paid plan. Not a free source, and serving
  its data to visitors is not something the licence grants.
- **The App Store's robots.txt** allows listing pages and disallows `*q=*`, which is
  search. So the listing page is read (`lib/appListing.js`: one page, `apps.shopify.com/<handle>`
  only, never search or the reviews pages), and **keyword position is not**: the only free
  way to read it is searching, which robots.txt closes. The prompt and the answer both say
  it is unavailable rather than leaving a model to guess.

**What may be recommended is decided before the model sees anything**, the matcher's rule
(invariant 35): `noRecommend` (the editor's connections), wind-downs, drafts, the app
itself, and anything over the stated budget are filtered out, and the answer is validated
against that same filtered list, so an id the model invents or a flagged tool it names
cannot come back. A tool with no published price is admitted only on the two larger
budgets. The no-model path (invariant 20) ranks by objective, category and budget and
still writes each reason from the person's own inputs; every run records which path
answered, and the admin summary counts the fallbacks.

**Every run is stored, without an address** (`svt:recommend:runs`, newest 2,000), and the
Audience tab on `/admin` leads with what they add up to: objectives, budgets, stages, the
askers' App Store categories, and which tools came back most. That is the most useful
thing this produces, it is useful in aggregate, and keeping the address would break the
sign-in form's promise of what an account stores. If the asker ever needs to be known,
change that sentence in `components/Account.jsx` in the same commit (see Accounts).

The form keeps what was typed in this browser across the sign-in trip, and the sign-in
token carries `@recommend`, the one non-listing return destination, so the callback
brings people back to the form rather than the homepage.

`node scripts/recommend-test.mjs` covers the filtering, the validation, both paths, what is
fetched and that no run carries an address.

**Feedback is per pick, then per run, and it carries its run.** Each pick takes a thumb and an
optional line on why; the run takes "did this help?" (yes, partly, no) and a free-text box.
Every press is saved as it happens. A record in `svt:recommend:feedback` keeps a copy of the
run it is about (answers, listing, skipped, path, provider, every pick with its reason), because
runs are capped and a thumbs down with nothing to check it against is a complaint, not a signal.
Still no address: the run answer carries a token (`mintRunToken`) and holding it is the only
proof the run was yours. The Audience tab leads with **misfits**, tools recommended at least
three times with at least two thumbs down and half or more of their votes down, because that
pattern means the matching is wrong for that tool. Then most recommended, most rejected, and
every comment in full with its inputs. `lib/recommendFeedback.js`, `scripts/shipping-test.mjs`.

**43. Announcements: drafted on a button, grounded in the catalogue, posted by hand.**
The Announcements panel on the Write tab of `/admin` (`?tab=write#announcements`, `lib/announcements.js`) queues a LinkedIn post for
something that shipped. Nothing queues itself: the editor says what shipped and presses Draft.
The model is given figures from the published catalogue at that moment and may state no
others; `unsupportedNumbers` and `hypeIn` check the result in code and the panel shows any
failure in the warning colour beside the text. Status is draft, ready, posted (with its date)
or dropped. **Nothing here posts anywhere.** An announcement linking a blog post is listed and counted on
the Blog section instead of Write (`isBlogAnnouncement`), one queue shown in two halves. Not to be
confused with `lib/announce.js`, which
drafts a feed entry. Five seeds (tool and category pages, What's moving, newsletters, events,
the recommender) live in `SEEDS` with figures computed on read, merge into the queue until first
touched, and are stored from then on.

**44. Editor use is a fact about the editor, never a rating.**
`editorUse` records whether the editor uses a tool, used it (until a date), tested it
and did not adopt it, or never used it. Unset is the default and the honest state for
most of the catalogue. **Never infer a value**: it is set by a person, from the Editor
use panel on the Listings tab, the admin box on a tool page or the admin state of the
listing modal (`components/EditorUseControl.jsx`, one control for all three).

- **Redis, not the file** (`svt:editoruse`, `lib/editorUseStore.js`), so a change is
  reversible and needs no commit. Each record keeps the date the toggle changed, who
  changed it (private) and up to 20 earlier values. Clearing it keeps the record.
- **Public as a `Pill`**, on the editor's instruction (2026-10-16): in the facts
  row of the modal, under the facts line on the tool page, and under a matcher pick.
  "Editor uses this", "Editor used until Oct 2026", "Editor tested this". It is the one
  attribute rule G lets stay a badge besides the two scope badges, because it was asked
  for as one. The optional note renders under the watch note as "Editor's note."
  **"Editor uses this" is green** (`tone="good"`, `editorUseTone`, the `--c-good-*` tokens)
  and is also **on the card and the list row**, both on Ali's instruction (2026-10-31) so
  the tools he uses can be found in the grid. Used and tested stay neutral and off the card. **Unset renders nothing**, because an absence that
  announces itself reads as a verdict (rule E).
- **A filter and a sort on the directory**, both shown only once something is set. The
  policy is stated once, above the grid, when either is in use (`editorUsePolicy`).
- **It feeds nothing.** Not the community average, not `aggregateRating`, not the
  matcher or the recommender: their prompts are built from `catalogueTools()` or explicit
  fields, so the model never sees it. The matcher's answer shows the line beside a pick,
  attached in the browser after the model answered, which is context and cannot be a
  preference.
- **Never on an entry with `noRecommend`** (Apricot CX). That exclusion already covers
  anything that reads as the editor's endorsement, so `mergedTools()` never attaches a
  value to one and the store refuses to set one. In `PROTECTED`, restated in
  `mergedTools()`, so no vendor override can write it.

`scripts/editoruse-test.mjs` covers the wording, the route, history, the exclusions and
that no rating or recommendation path reads it.

**45. Ideas: a backlog with an advisory AI review, and a prompt handed over by hand.**
The Ideas panel, in Reference on the Write tab of `/admin` (`?tab=write#ideas`). An idea is its text in whatever form it arrived,
plus an optional surface and size. Statuses: new, reviewed, approved, in progress, shipped,
dropped, sorted in that order and then newest first. `lib/ideas.js` (pure: statuses,
sorting, seeds, the handoff prompt), `lib/ideaStore.js` (`svt:ideas`), `lib/ideaReview.js`
(the model call), `app/api/admin/ideas`.

- **The review reads CLAUDE.md in full** from disk (traced into the route by
  `experimental.outputFileTracingIncludes` in `next.config.mjs`), the published
  catalogue and the rest of the backlog, every dropped idea with its reason. It is told to
  look for what is already built and what was already decided against first, and to find
  the objection rather than a reason to approve. With no key, or no readable CLAUDE.md, it
  refuses rather than guessing (invariant 20).
- **Its answer is validated**: an invariant must be a heading in CLAUDE.md, a duplicate must
  be an idea in the backlog, the verdict and size must be ours. What fails is dropped and
  the drop is shown under the review.
- **Advisory and kept.** Every review is stored with the idea, newest first, so whether
  the objection was right can be checked later. Approving or starting an idea the latest
  review did not back records the override, with an optional reason.
- **The editor can rule on a review** (`editorRecord` on a seed: what is struck and why, and
  the real objections). It is in git, so it reaches the stored row beside the review it rules
  on, and the next review prompt, the hand-off prompt and the Ideas panel all start from it.
  The social discussion feed has one (2026-10-23): monetized influence and invariant 5 were
  struck, and name collision and the third-party opinion policy are the real objections.
  Its step one, whether mentions can be matched at all, is `scripts/feed-match-probe.py`
  with hand labels in `scripts/feed-match-labels.json`: domains 16 of 16, names 10 of 185.
- **Dropped keeps the idea and a required reason**, and nothing is deleted (invariant 27).
- **This page cannot start a Claude Code session and does not say it can.** An approved
  or in-progress idea has Copy as prompt (`handoffPrompt`): the idea, numbered changes from
  the review, the invariants that apply, the objections and any override, what it depends
  on, and the build, commit, push, verify ending. The commit hash is pasted back and
  recorded, which marks the idea shipped.
- **Seeds** (`SEEDS`) are what was open on 2026-10-16, each with a `stateNote` checked
  against the code and history that day. They merge into the queue until first touched.

`scripts/ideas-test.mjs` covers the queue, the review's validation, the prompt and the
commit record without a server or a key.

**46. Ownership is a reference to an owner, and every shared owner has a page.**
An entry's owner is `ownership: { id, name, verb?, note? }`, where `id` is a row in
`OWNERS` (`lib/owners.js`: id, name, type, url, notes). It replaced the free-text `owner`,
`linked` and `suite` on tools, and sits beside `publisher` on a newsletter and `organizer`
on an event where the owner is shared. `name` is how this entry's line shows it, `verb`
replaces "by" / "published by" / "organized by" ("part of", "acquired by"), and `note` is
the one sentence the owner's page states about this relationship.

- **Nothing is inferred.** An owner is recorded only where the catalogue's own text says
  it. App Store Analytics is named in SASI's note but is not a listing, so Mantle's page
  has two entries. The Wide Event was kept off The Wide Company's page until its own
  sources connected them (2026-10-23): AppstorePulse's terms name The Wide Company at an
  address in Pierrelaye with a contact on matdesousa.com, and WideBundle's App Store listing
  names Mat De Sousa as developer at that address. Now the event points at the company with
  him named on its line.
- **The owner's own product is a member, not an owner line.** Mantle, Marmeto and
  ShopExperts point at their own owner so they appear on its page; `ownershipOf` marks them
  `own` and the line says nothing (invariant 32). In a sibling list they read as "the Mantle
  listing", because "Also from Mantle: Mantle" reads as a mistake.
- **A file reference is checked against the entry's name and id, never its domain.**
  Elevate and Orbit live on marmeto.com, and the domain check in `isVacuousOwner`, which is
  right for monitor free text, hid "part of Marmeto". `ownerOf` and `ownershipOf` both apply
  this.
- **`/owners` lists every owner of a published listing, of any kind** (2026-10-23,
  `allOwners` in `lib/ownerIndex.js`): a mark (a `logo` on the row, then the favicon of its
  `domain` or `url` host, then initials, through `EventLogo`), company or person, the row's
  `notes`, its site, and every listing it is behind with how it relates. The owner is the
  entry's `ownership` reference, or else the publisher or organizer it states, matched to a
  known row by name. Compared with the entry on its name only (an event's `domain` is its
  organizer's site, and an edition year is not part of a name), and a name that is only the
  entry's own says nothing and is left out. An owner known only by name borrows its event's
  `domain` for the mark and nothing else. It is a section in the sidebar, with the page's own count beside
  it, and has `/owners.md`. **A future section reaches it with one line in `KINDS`.**
- **Pages only for two or more published entries**: `/owners/[id]`
  (`components/Owners.jsx`, no client state, Organization or Person JSON-LD with the owner's
  site as `sameAs`, in the sitemap, dated by its newest entry) and `/owners`. A one-entry
  owner is plain text and its id 404s, because a page about one listing repeats that
  listing. Drafts never count (invariant 12).
- **On a listing**: the owner in the facts line, linked when it has a page (`OwnerFact`),
  and "Also from <owner>: X, Y" across tools, newsletters and events (`AlsoFrom`), both
  from `ownerContext` in `lib/ownerIndex.js`, built on the server. On the tool page, the
  modal, the newsletter page and the event page and modal. Not on the card (rule J).
- **The monitor writes this field.** `ownership` is in `APPLIABLE` instead of `owner`,
  `linked` and `suite`. A proposal naming any of the three is mapped to it, the value stays a
  name on the Apply button, and `applyFieldEdit` turns it into a reference to a known owner
  or a name with no page yet. One naming the tool itself is suppressed before it is shown
  and refused on apply. Undo maps the same way. A legacy override still holding free-text
  `owner` reads as a reference, and the sweep clears vacuous values in both shapes.
- **An owner that publishes apps is marked "App developer"** (2026-10-31): a neutral `Pill`
  beside its name on `/owners` and its owner page, a link to its developer page on the Shopify
  App Store, a line in the Markdown versions and the page in the owner's `sameAs`. It is the
  `appStore` field on the `OWNERS` row (`appStoreOf` accepts only
  `https://apps.shopify.com/partners/<handle>`), and it matters because an app developer selling
  to app developers may compete with them. **The handle is read from the App Store, never
  guessed**: from one of the owner's own app listings, with the developer page's name or apps
  matching what the catalogue says. Not set where the developer account could not be tied to
  the owner: Shopify (the platform, not an app developer, by Ali's call), Marmeto (Return Prime's developer is Appsdart Solutions), FireGroup (Ali Reviews is
  FireApps), Dark Ecommerce Labs (none found).
- **Catalogue parsing counts array elements only** (`objects` in `lib/publish.js`), because
  an entry now holds an object with an `id` of its own.

`scripts/owners-test.mjs` covers the references, the named groups, pages, siblings, the
monitor path and legacy values.

**47. Structured data is drafted from the notes, confirmed by a person, and only then public.**
Each tool has category attributes, pricing tiers and integrations. The shapes are in
`lib/categories.js`:
- `ATTRIBUTES` per category: key, label, type (boolean, enum, number, text), comparable.
- `INTEGRATIONS`, a closed vocabulary of eleven (Salesforce added 2026-11-22, for StoreCensus's CRM sync).
- The pricing structure: `published`, `free`, `trialDays`, `tiers` of name, amount,
  currency, period and unit, plus one `note`.

- **Unknown is a value.** Anything the entry's text does not state is `"unknown"` and shows
  as "Unknown", in the details table and the compare table. That is deliberately the
  opposite of rule E: a reader comparing needs "the site does not say" as an answer.
- **Drafts are not public.** `lib/structured.js` holds a draft per published tool, made on
  2026-10-16 from each entry's own text and nothing fetched, with the quote each value rests
  on (`evidence`) and what could not be settled (`doubts`). Only `/admin` imports it.
- **Confirming is the publish step.** Details to confirm on the Listings tab (`?tab=listings#details-to-confirm`) shows each draft
  beside its price, note and watch. Every value is editable before Confirm. Confirm writes
  the validated record to `svt:structured` (`lib/structuredStore.js`, with history), and
  `sanitiseStructured` runs again on the server. Clear takes it back off the site.
- **The price line is derived, never stored.** For a confirmed tool, `mergedTools()` sets
  `price` from `pricingDisplay(pricing)`, so the card, the sort, JSON-LD, llms.txt and the
  recommender read the derived string unchanged. The recommender's budget reads the tiers
  directly (`lowestCost` in `lib/recommend.js`). A tool not yet confirmed keeps its file
  string.
- **Vendors keep their price edit.** A price string written after the confirmation, by the
  vendor or by an applied monitor finding (`priceAt` on the override), wins on the page.
  The tool is marked `structuredStale` and returns to the tab's to-confirm list.
  `structured` is in `PROTECTED`.
- **Integrations derive the API and Export attributes** (`from`), so the two cannot
  disagree. The directory's integrations filter lists only integrations some confirmed tool
  has, and appears only then. The compare table shows a category's comparable attributes
  only when every tool compared shares that category.

`scripts/structured-test.mjs` covers the schema, every draft's validity, the derived
price, confirm and clear, the stale rule, and that no public file imports the drafts.

**48. Alternatives and head-to-heads exist only for genuine rivals, and say only what was confirmed.**
`/alternatives/[tool]` and `/compare/[a]-vs-[b]` (`components/Comparisons.jsx`, no client
state). A pair exists in `rivalPairs` (`lib/rivals.js`) only when one of these is true:
- the two tools share a primary category
- either entry names the other in `competes`
- a vendor's own comparison page names the other. The discovery pass now records this as
  `rivals`, and older findings that have since been listed count too.

That is about 145 pairs, not the 1,128 of a full matrix, because the matrix is the
programmatic churn this directory exists against. Any other pair is a 404, so the matrix
cannot be reached by typing it either.

- **One URL per pair.** The canonical slug is the two ids sorted; the other order
  redirects permanently (308) to it.
- **Differences are built in code from confirmed structured data** (`differences`):
  price, free plan, comparable attributes in a shared category, integrations. Nothing is
  stated while either tool is unconfirmed or stale, and the page says so. No model writes
  any of it.
- **Every caveat is on the page in full**: the subject's and each alternative's on
  `/alternatives`, both on `/compare`, with both ownership lines and both pricing
  structures. That is what keeps these from being shells.
- **Indexed only once they can state a difference.** An alternatives page needs the
  subject and one alternative confirmed; a head-to-head needs both. Until then they render,
  so links work, with `noindex, follow`, and they are left out of the sitemap.
- Linked from each tool page (a Compare section with the head-to-heads and the alternatives
  page) and from each category page row. The 2-to-4 compare modal stays as the interactive
  version.

`scripts/rivals-test.mjs` covers the pair rule, the slug, the differences, the indexing
rule against the sitemap, and what the pages carry.

**49. Questions are not reviews.**
Every tool page, and the listing modal, has Questions below the reviews (`lib/qa.js`,
`components/QA.jsx`, `/api/qa`). A review is an opinion with a rating. A question is "does
it do X", so it has no stars, no rating, its own heading, and "Q." and "A." on every entry.

- **Signed in to ask or answer**, checked above the limiter, with a review's limit
  (fifteen in ten minutes per IP).
- **Addresses are private** and leave only through `publicQA`, like `publicReviews`.
- **The vendor's answer is marked "From the vendor"** only when the answerer is the
  verified claimant, read from the claims store when the answer is written, never from
  the request. It says who answered, not that the answer is right, and it is listed first.
- **Live at once, then read by a person.** New questions are in the Inbox ("Questions to
  read"): Looks fine, Hide with a required reason (kept, reversible), or Delete. Answers can
  be hidden or deleted from the same row.
- **Mail:** a question goes to the admin. An answer goes to the asker once, unless they
  answered it themselves (`question` and `answer` in the mail matrix).

`scripts/qa-test.mjs`.

**50. Saved lists are the visitor's, private until published, and indexed only after a person read them.**
`lib/lists.js`, `/api/lists`, `/lists/mine` (manage, noindex), `/lists` (the section),
`/lists/[id]` (one published list), and the save control (`components/SaveToList.jsx`).

**Two uses, two places (2026-10-18).** Your own lists are a working tool; published lists
are content other people read, and they are not the same thing in the information
architecture.

- **Your lists live in the sidebar**, under the sections: "Your lists" with a count,
  expanding to each list by name, each a link into `/lists/mine`. Signed in only. Signed
  out there is nothing, not a greyed link (`components/YourLists.jsx`). The account bar no
  longer carries a Lists link.
- **One save control, everywhere**: a button on the tool page and the modal, a bookmark on
  the card. The card's bookmark appears only to someone signed in, because fifty of one
  affordance for a visitor who cannot use it is why Compare left the cards. All of them,
  the sidebar and `/lists/mine` read and write one copy of your lists (`ListsProvider`),
  fetched once per page, so a save shows everywhere at once. On a card the popover is
  portalled to `<body>` and fixed to the window: inside the card it was clipped, and the
  hover lift (a transform) made a fixed box position itself against the card, so it opened
  out of sight on every real click while a scripted one passed.
- **The two seed lists became blog post ideas** (Replacing Mantle, Free tools to start an
  app, seeds in `lib/ideas.js`), on the editor's call: a comparison is the blog's job.
- **Published lists are the section at `/lists`**: only lists an editor marked fine
  (`isIndexable`), newest first, with the author's chosen name and the first tools. With
  none it says so and is noindex. It is in the sitemap once it has one.

- **Signed in for everything.** A list is stored with its owner's address, which leaves
  through `publicList` and `ownList` only. Twenty lists, fifty tools each, a plain-text
  note per tool, with links refused.
- **Publishing needs a name to show**, and it cannot be an address or a link. The public
  page says the list was made by a visitor and not by the directory, and every tool on it
  keeps its own caveat.
- **Live at once, indexed later.** A published list is in the Inbox ("Lists published").
  It is `noindex` and out of the sitemap until an admin marks it fine, because a page anyone
  can publish is the first thing a spammer finds. Changing a published list sends it back.
  Hide takes it off the site with a reason and keeps it.
- The account sentence in `components/Account.jsx` and `/privacy` both say lists are
  stored (Accounts).

`scripts/lists-test.mjs` covers the store and routes, and the split: the two pages, the nav
rule, the signed-in-only sidebar and bookmark, the one shared copy.

**Client components import limits from `lib/limits.js`, never from a server library.** A
client component that imported `QUESTION_MAX` from `lib/qa.js` pulled the store into the
browser bundle, and `/lists` shipped 133 kB until the constants moved. lists-test checks
that no client component imports `lib/lists`, `lib/qa` or `lib/store`.

**51. Vendor media is the vendor's, reviewed before it shows, and in the repository, not hotlinked.**
A verified claimant (or an admin) can send up to four screenshots, each with required alt
text, and one demo video link (`lib/media.js`, `/api/media`, `components/MediaEditor.jsx`
in the owner panel).

- **Nothing a vendor sends is shown until an editor approves it** in the Inbox ("Media to
  approve"). Approving commits the new images to `public/media/<toolId>/<hash>` in one
  commit (`commitFiles` in `lib/publish.js`, the Git data API, so one deploy and one
  revert), then makes the set live in `svt:media`. A Vercel function cannot write its own
  files, so a commit is the only way an upload reaches the repository. Without
  `GITHUB_TOKEN`, Approve is disabled for a set with new images and says why.
- **Reject needs a reason, and the vendor is told** (`media_submitted` and `media_decided`
  in the mail matrix).
- **Images are resized in the browser** (1,600px wide, JPEG) and checked on the server:
  type, bytes and size, and a kept screenshot must already be live on that listing.
- **The video is a link**, https only, on YouTube, Vimeo, Loom, Wistia or the tool's own
  domain, with `rel="nofollow ugc"`. There is no embed and no player script ("Privacy and
  consent").
- **Labelled "From the vendor"** on the tool page and the modal (`components/VendorMedia.jsx`),
  with "the directory has not tested what these show". It is its own record attached in
  `mergedTools()`, `vendorMedia` is in `PROTECTED` and restated, and no listing field moves.
  Not on the card (rule J).

`scripts/media-test.mjs`, with the commit injected. The real GitHub commit is exercised
only in production.

**52. Outreach to vendors (temporary): addresses only from their own site, copy by default, Resend guarded.**
The Outreach panel (Write, Reference) on `/admin` writes to a listed vendor about their listing. Remove the panel,
`lib/outreach.js`, `lib/outreachTemplate.js` and `app/api/admin/outreach` when the round is
done. Keep `lib/vendorContacts.js`: the addresses are research.

- **Addresses come from `lib/vendorContacts.js`**, read from each vendor's own site (footer,
  contact, privacy, terms) on 2026-10-16, each with the page it was found on, the pages
  looked at, and a `caution` where it is doubtful (a legal or privacy inbox, a domain with
  no mail server, two conflicting addresses). Nothing is guessed from a pattern. **They are
  not on the tool entries in `lib/tools.js`**, which is bundled into the public directory,
  so an address there would ship in every visitor's JavaScript. Only the admin page, after
  its check, and the outreach route import them. outreach-test checks no component does.
  Where none is published, the panel offers the tool's LinkedIn.
- **The template** (`lib/outreachTemplate.js`) fills from the catalogue: the listing link,
  the summary, the price, the caveat in full. It says how to claim, and that the caveat
  stays editorial. It follows the ali-voice rules, the same voice as the LinkedIn posts
  (decided 2026-10-18; there is no separate email voice), and the tab shows the same
  `voiceIssues` flags the LinkedIn panel does as the email is edited, leaving out the
  quoted summary and caveat.
- **Copy is the default**: the address, the subject and the email, sent from the admin's
  own mailbox so a vendor replies to a person. "I sent it" records it.
- **Resend from watchfor.tools** only to a recorded address with no caution, never a typed
  one. Five a day across every vendor. It refuses a vendor already contacted unless "send
  again" is ticked, and the first send needs an acknowledgement that cold outbound shares a
  domain with the sign-in links. `reply_to` is the admin (`outreach` in the mail matrix, a
  letter with no heading).
- **Tracking** (`svt:outreach`): not contacted, contacted with date and how, replied.
  Claimed is read from the claims store. The picker shows it on every tool. Every send, either
  path, is a row in `svt:maillog`.

`scripts/outreach-test.mjs`.

## The site frame

**A persistent sidebar beside a content column, rendered by `app/layout.js`, and no page
draws its own (2026-10-18).** `components/SiteFrame.jsx` holds it, and it is the same on
every public route; `/admin` keeps its own header and the frame steps aside there.

- **A section enters the nav when it has content, not when its code ships.** An empty
  section in the nav is worse than none: it is a promise that opens onto nothing. A view in
  `SITE_VIEWS` may carry `when(counts)`, and the nav draws it only when that is true. Lists
  is the first: it appears once one published list has been marked fine. Its count comes
  from the store, so it is the frame's one store read, cached for five minutes and dropped
  by `listsChanged()` on every write that can open or close the section
  (`lib/listsSection.js`).
- **The sidebar, top to bottom:** the wordmark (a link home); the sections (Directory,
  Newsletters, Events, Owners, Lists once it has content, What's moving, Blog) with the current
  one marked and a count beside each; Growth picks, the recommender's block with the one
  green button (invariant 42); Your lists, signed in only; search; the matcher as one prompt; the categories as a vertical list ordered by
  count with All first; the filters, open, not behind a button; the active filters as
  removable chips with Clear all; a spacer; then the account, and LinkedIn, About, Contact
  and Privacy. Signed in, the account is two lines: "Signed in as" and the address, then
  one row of Admin (for an admin), Sign out and the theme icon at its end. Signed out it is
  Sign in and the theme icon on one row.
- **Counts:** tools from the public count (invariant 53), read once per five minutes from the
  store with the queue entries in it, so the sidebar and the directory heading state the same
  number; newsletters, events still ahead with a real date (an inferred one is a guess and is
  not counted) and posts from the catalogue files (`frameData` in `lib/frameData.js`). Owners
  is the number the Owners page states: `allOwners` over the merged lists, read once per five
  minutes (`ownerCount` in `lib/ownerCountStore.js`), with the files as the fallback. What's moving
  shows what is new to this browser and nothing at zero, the per-browser mark the header
  used to carry (`useFeedForCount`, stamped by opening `/changes`).
- **Search is one box with one meaning, on every page** (2026-10-21). Enter goes to
  `/search`, which looks in every section at once and shows the results grouped by
  section, with a link to each section at the top: tools, categories, newsletters, events,
  blog posts and owners (`searchAll` in `lib/universalSearch.js`). It used to filter the
  list in place on the directory, newsletters and events and search only tools anywhere
  else, so the same box answered a different question depending on the page, and a city
  typed on the directory found nothing. A `?q=` on `/`, `/newsletters` or `/events` (an
  older link) redirects to `/search` with the query (`next.config.mjs`). The page is
  server-rendered from `?q=` with a plain GET form, noindex, and has no model call: every
  word must appear, and the text each kind is searched on is defined once in
  `lib/search.js`. **Past events are results**, labelled as past and listed after what is
  coming up, because the directory is also a record of what the ecosystem has held.
  Callers hand it the published lists only, so a draft is never a result. The AI search
  stays tools-only.
- **Categories and filters appear in the directory's part of the site.** On `/` they act
  in place; on a tool or category page a category is a link to `/?cat=<id>`. The filter
  options (counts, confirmed integrations, a category's details) come from merged data
  only the page reads, so the directory publishes them to the sidebar through
  `usePublishPanel`; What's moving publishes its tool list the same way and gets tool and
  category filters (`?tool=`, `?cat=`). A page publishes; the sidebar renders; neither is
  ever the state.
- **The URL is the state** (`components/ListingParams.jsx`). The sidebar writes with
  `replaceState(null, …)` and the page reads `useSearchParams`, which Next 14.2 keeps in
  step. **Pass `null`, never `window.history.state`:** Next's patched `replaceState` treats a
  state carrying its own `__NA` marker as its own call and skips the router, so the URL
  changes and nothing on the page follows. While the tool modal has pushed `/tools/<id>`,
  both keep the last state seen on `/` rather than resetting.
- **Every part of the sidebar that reads the URL is inside `Suspense`,** with the
  category list itself as the fallback, so the sections and the categories are in the
  server HTML on every page, including static ones.
- **From 1200px the sidebar is a sticky column the height of the window that scrolls on
  its own. Below 1200px it is a drawer** behind one Menu button, and a top bar carries the
  wordmark and the sections, which scroll sideways and are never behind the button. Open,
  the drawer takes focus, keeps Tab inside itself, closes on Escape or the scrim, makes the
  content `inert`, and returns focus to Menu; on the directory it ends with "Show N
  tools". It appears and disappears, with no slide. 1200 rather than 1024 because three
  cards beside a 248px sidebar at 1024 are about 230px wide.
- **Source order is keyboard order:** the skip link ("Skip to content"), the top bar, the
  sidebar, then the content. The sidebar is reachable before the grid, and the skip link
  is how a keyboard gets past a long filter list in one key.
- **Under the content, a slim footer** with the byline and the disclaimer, because it
  carries the promise (no paid placement, no affiliate links, not affiliated with Shopify),
  which has to be visible on every page. The links that were in the footer are at the foot
  of the sidebar.
- Every page wraps its body in `<main><div class="mx-auto">`, and inside the content column
  that wrapper fills the column from its left edge on the same 24px as the directory
  (`.shell-main > main > .mx-auto`, `max-width: none`). No page sets its own width.

Each page used to draw its own frame, and there were four versions that drifted. A page
renders its content; a note that belongs to one page (the events date policy, the blog's
RSS link) stays in that page's body. Adding a page means adding nothing to the frame. The
session is fetched once by the frame and shared through `SessionContext`.
`scripts/frame-test.mjs` holds the order, the counts, the drawer, the Suspense boundaries
and the server HTML.

## Layout

| Path | Role |
|---|---|
| `lib/tools.js` | Catalogue (`ALL_TOOLS` as written, `TOOLS` published), categories and the multi-category helpers (`catsOf`, `isInCat`, `isPrimaryCat`, `findCat`), `recommendable`, design tokens (`C`, `S`, `R`, `F`, `TRACK`, `BAND`, `ink`), and `LAST_UPDATED` derived from it. Edit tools here only. |
| `lib/listings.js` | Claims, the editable whitelist, domain verification, merge logic |
| `lib/auth.js` | HMAC session cookies, magic-link tokens, admin check |
| `lib/store.js` | Redis with an in-memory dev fallback. Accepts `UPSTASH_*` or `KV_*` names |
| `lib/subscribers.js` | List add/remove, unsubscribe token mint and verify |
| `lib/subscriberList.js` | The admin view of everybody on a list, and removing an address from all of them. Server only |
| `lib/mail.js` | The event matrix and `sendEvent()`. The only caller of Resend |
| `lib/outbound.js` | `outbound()`, the render-time `utm_source` on links that leave the site |
| `lib/drafts.js` | `draft: true`, the `published()` filter every catalogue passes through, and `readiness()` |
| `lib/publish.js` | Publishing or discarding a file draft from /admin: the parsed edit and the commit to GitHub |
| `lib/draftOutcomes.js` | What was discarded and why (`svt:discarded`), which discards still stand, and drafts on hold (`svt:drafts:hold`) |
| `lib/ogCard.js` | What the share card draws, the URL version hashed from exactly that, and `withShareImage()`, which every page that sets its own `openGraph` must go through: Next replaces the layout's openGraph rather than merging it, so a page that skips it ships with no image. og-test enforces it |
| `lib/announce.js` | The announcement prompt and the house-voice examples. Drafts, never publishes |
| `lib/voice.js` | Ali's voice for every model prompt that writes public text, and `voiceIssues`, the checks. Pure, client-safe |
| `lib/newsletters.js` | The newsletter catalogue and its own shape. Not the tool shape |
| `lib/communities.js` | The groups and communities catalogue, and its own shape again |
| `lib/awards.js` | The awards catalogue: who runs it, who can enter, the entry fee and the deadline, never inferred. Its own shape; the section is closed |
| `lib/communityCopy.js` `components/Communities.jsx` `components/CommunityPage.jsx` `app/communities` | The communities section: the counted intro and grouping, the index, one page per community |
| `lib/podcasts.js` `lib/youtube.js` | The podcast catalogue, and the YouTube channel catalogue, each its own shape. A podcast published on YouTube is a podcast; `lib/youtube.js` is for channels that are only channels |
| `lib/events.js` | The events catalogue, and `placeEvent`, the only place past, imminent and upcoming are decided |
| `lib/eventCoords.js` | City-level coordinates per event. Generated by `scripts/geocode-events.mjs`; never edited by hand |
| `components/NearbyEvents.jsx` | "Events near me": geolocation on click, distance in the browser, country fallback |
| `components/Engagement.jsx` | Likes, ratings, reviews, helpfulness, reports and claiming for every section that is not the tool grid; `CardVotes` for any section's cards |
| `components/Vote.jsx` `components/VisitSite.jsx` | The like/dislike button and the outbound "Visit site", each defined once for every card |
| `components/GrowText.jsx` | The textarea for prose: grows, Enter is a new line, Cmd or Ctrl and Enter submits |
| `lib/directoryFilters.js` `components/DirectoryFilters.jsx` | The directory's filter state and its URL; the one Filters control and the active chips |
| `lib/search.js` `lib/universalSearch.js` `app/search` | The search: the text each kind is searched on and the matching rule; what matches across every section and in what order; the results page. Pure, no model call |
| `lib/frameData.js` | The sidebar's counts and ordered categories. The tool figures come in from the layout (`toolCounts`) |
| `lib/toolCount.js` `lib/toolCountStore.js` | The public tool count (`countTools`, pure), and its cached server read (`toolCounts`, `toolsChanged`) |
| `components/ListingParams.jsx` | The URL as the state of a listing page: the directory's filters, one parameter, and the bridges a page uses to hand the sidebar its filter options |
| `app/contact` `components/ContactForm.jsx` `app/api/contact` | The contact form and its route |
| `app/about/page.js` `app/about/photo` `lib/aboutText.js` `lib/aboutStore.js` | The maintainer's page: Ali's prose, editable from /admin with no address or phone allowed, the photo, LinkedIn and the contact form |
| `components/FooterLinks.jsx` | LinkedIn, About, Contact and Privacy, in the site footer |
| `lib/mentions.js` `app/api/cron/mentions` | Mentions of listed domains on free sources: the targets, the domain match, the one line, the weekly collection, removal with a reason |
| `lib/eventDigest.js` `lib/eventRegions.js` `lib/eventRefresh.js` `app/api/cron/events` | The monthly events digest (editor and subscribers), regions (client-safe), and the monthly event refresh with its coverage |
| `lib/follows.js` `lib/followCopy.js` | Who follows what (confirmed only), stop tokens, and the one-sentence promise |
| `lib/notify.js` `lib/feeds.js` | The daily run: detect news, queue it per person, send one digest each; the RSS and Atom reader |
| `components/FollowBox.jsx` `app/api/follow` | Following a newsletter or an event: the box, the request, confirm and stop |
| `app/api/cron/notify` | The daily run's endpoint |
| `lib/notice.js` | The one-screen page answered to a link clicked in an email |
| `lib/blog.js` `lib/posts/` | Posts as data, the inline link and unverified marks, and the page, RSS and text renderings |
| `components/JsonLd.jsx` | The one way a page emits structured data: adds the site, organization and author nodes (`withSiteNodes` in `lib/seo.js`, ids from `IDS`) so no page refers to a node it does not define, and escapes `<`. validate-jsonld checks every page type |
| `lib/blogCalendar.js` `lib/blogSchedule.js` `components/BlogCalendar.jsx` `app/api/admin/blog` | The blog calendar on /admin: posts, drafts with target dates, blog ideas by week, and publishing a post through the GitHub path |
| `lib/searchConsole.js` `lib/searchOpportunities.js` `lib/searchIdeas.js` `app/api/cron/search` | The weekly Search Console pull, the three groups and the thin-data rule (pure), and post ideas proposed from them |
| `components/Blog.jsx` `app/blog` | The blog index, a post, and `/blog/rss`. Server-rendered, no client state |
| `lib/recommend.js` `lib/recommendOptions.js` `lib/recommendDraft.js` | The growth recommender: candidates, prompt, validation, fallback, cost, runs; the questions, choices and answer shape (client-safe); and saved progress per account |
| `lib/recommendFeedback.js` | Thumbs and lines per pick, did-this-help per run, each with its run; the misfit signal |
| `lib/comments.js` `app/api/comment` | Blog comments: post, read, hide, unhide, delete |
| `lib/announcements.js` `app/api/admin/announcements` | The LinkedIn announcement queue, its seeds and its checks |
| `lib/appListing.js` | Reads one public App Store listing page. Nothing else on apps.shopify.com |
| `app/recommend` `components/Recommender.jsx` `app/api/recommend` | The recommender's page, flow and routes (run, `draft`, `listing`) |
| `app/events` `components/Events.jsx` `components/EventParts.jsx` | The events index (month strip and one past-and-future timeline), the shared row and body, and `/events/[id]` |
| `components/EventLogo.jsx` | An event's mark: hosted logo, favicon, then the status-coloured lettermark |
| `components/SiteFrame.jsx` | The sidebar, the drawer and top bar below 1200px, the content column and the slim footer, rendered by `app/layout.js` on every route but `/admin`, and the one shared session fetch |
| `lib/suggestions.js` | Fuzzy name and domain matching, and folding a repeat into the row that exists. Client-safe, so no model import |
| `lib/dedup.js` | Model-first dedup with the string matching as fallback, and the verdict log |
| `lib/model.js` | The provider chain. The only reader of `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` |
| `lib/research.js` | Fetches a vendor's own pages and drafts an entry from them |
| `lib/rewrite.js` | Rewrites a listing's description to take in a monitor finding. Proposes, never saves |
| `lib/sentencediff.js` | The sentence-level diff and length check the rewrite editor shows. Pure, client-safe |
| `lib/monitor.js` | The weekly sweep: robots.txt, polite fetching, structured snapshots, carry-forward of unobserved values, billing-toggle detection, the strict diff and calibration |
| `lib/coverage.js` | Which listings the monitor can actually read: monitored, in part, blocked, unreachable, no source. Pure, client-safe |
| `lib/findings.js` | What a finding's confidence means, and the error rate per finding type. Pure, client-safe |
| `lib/editorUse.js` `lib/editorUseStore.js` `components/EditorUseControl.jsx` | Editor use: the values, the public line, the policy and validation (client-safe); the store and its history; the admin toggle |
| `lib/ideas.js` `lib/ideaStore.js` `lib/ideaReview.js` `app/api/admin/ideas` | The ideas backlog: statuses, seeds and the handoff prompt (client-safe); the store; the AI review against CLAUDE.md |
| `lib/owners.js` `lib/ownerIndex.js` `components/Owners.jsx` `components/OwnerLine.jsx` `app/owners` | Owners: the list and resolving an entry's reference (client-safe); what each owner controls across catalogues; the owner pages; the facts link and "Also from" line |
| `lib/categories.js` `lib/structured.js` `lib/structuredStore.js` `components/StructuredDetails.jsx` | Structured data: attribute sets, integrations and pricing rules (client-safe); the drafts from the notes (admin only); what was confirmed; the details table |
| `lib/rivals.js` `lib/rivalsData.js` `components/Comparisons.jsx` `app/alternatives` `app/compare` | Which tools genuinely compete, the differences built from confirmed data, and the alternatives and head-to-head pages |
| `lib/qa.js` `components/QA.jsx` `app/api/qa` | Questions and answers per tool: the store, the public strip, moderation, the ask and answer component |
| `lib/lists.js` `lib/limits.js` `components/ListsManager.jsx` `components/SaveToList.jsx` `app/lists` `app/api/lists` | Saved lists: store, publishing, moderation; shared input limits (client-safe); the manage page and the save control |
| `components/YourLists.jsx` `lib/listsSection.js` | Your lists: the one shared copy and the sidebar block; whether the Lists section has content, cached |
| `lib/media.js` `components/MediaEditor.jsx` `components/VendorMedia.jsx` `app/api/media` | Vendor screenshots and demo link: submission, approval by commit, the editor in the owner panel, the labelled display |
| `lib/vendorContacts.js` `lib/outreach.js` `lib/outreachTemplate.js` `app/api/admin/outreach` | Outreach (temporary): vendors' published addresses with their sources (server only), the tracking, the template |
| `components/DyingControl.jsx` | The admin toggle for winding down, on the tool page and the listing modal |
| `components/WatchEditor.jsx` | The admin-only caveat editor: before and after, a reason, two presses, a commit to lib/tools.js, the history |
| `lib/interest.js` | How many people have asked for a tool that is already listed, and why |
| `lib/feed.js` | The changes feed: what happened, as opposed to what a tool is. Edit with a visible correction, soft delete with a reason, restore |
| `lib/vendorNews.js` `lib/vendorNewsRules.js` `components/FeedEntryAdmin.jsx` | A vendor's message read into an extraction, drafted from it, and its outcomes (server); the checks, client-safe; editing and deleting a feed entry |
| `app/changes` `components/ChangesFeed.jsx` | The public feed, filterable by tool and category |
| `lib/tallies.js` | Running counts that outlive the rows they count |
| `lib/inventory.js` | Every store key, what it holds, and the only two ways to delete from it |
| `lib/markdown.js` `app/md/[[...path]]/route.js` `middleware.js` | The Markdown version of every content page: what each says, the route, and the .md rewrite |
| `lib/intentMatch.js` `lib/matchLog.js` `components/Ask.jsx` `app/api/match` | Ask the directory: what may be returned and the prompt, the question log, the box, the route |
| `lib/launched.js` | When an entry started: reading `launched`, the wording per kind, the sort key and the last-year filter |
| `lib/seo.js` | The JSON-LD graph, per-tool and per-category descriptions, and the related-tool and related-category links |
| `components/Categories.jsx` | The category page and the category index, server-rendered, no client state |
| `app/categories` `app/categories/[id]` | The category index and one page per category. Title, description, canonical and graph each |
| `components/ToolPage.jsx` | One tool at its own URL, server-rendered, no client state |
| `app/tools/[id]` | The per-tool route. Title, description, canonical and graph per entry |
| `app/sitemap.js` `app/robots.js` `app/llms.txt` | What crawlers and models read |
| `lib/entries.js` | Entries published from the admin queue, and `catalogueTools()`, the catalogue everything validates against |
| `lib/reviews.js` | One review per account per tool, helpfulness votes and their order, exclusion from the average, and the only thing that strips an address off either |
| `lib/reviewSignals.js` | The admin review markers: a burst, and a reviewer on the listing's own domain. Server only |
| `lib/sections.js` | Which kinds have a catalogue, and which sections are actually open |
| `lib/accounts.js` | Account records. Three fields, and the copy that promises them |
| `lib/email.js` | The HTML/text shell, `reply_to`, and the Resend transport |
| `components/Directory.jsx` | The whole UI, one client component |
| `components/Account.jsx` | Sign-in, claiming, vendor edit form |
| `components/Admin.jsx` | Admin console view. The gate is `app/admin/page.js` |
| `components/Pill.jsx` | The neutral attribute badge, defined once because the rule is that it looks the same everywhere |
| `components/CopyLink.jsx` | The copy-link control, defined once for the same reason. Resolves its path against the current origin at click time |
| `components/Theme.jsx` | The pre-paint theme script and the Auto/Light/Dark toggle |
| `app/globals.css` | Also holds `.masthead` and `.roadmap`, the two layouts that need a real breakpoint rather than an inline style |
| `app/globals.css` | The two themes, as CSS variables, plus the handful of global base rules |
| `app/api/*` | data, vote, review (+ review/helpful), suggest, report, stat, match, claim, listing, auth, subscribe, admin |
| `app/admin` | Admin page. Auth gate first, data read only after it |

## Design conventions

The system is Hallmark's **Cobalt** theme, applied as a restyle on 2026-10-28: cool
near-white paper, blue-grey ink and hairlines, cards cut on two opposite corners, controls
drawn as keys with a solid bottom edge, and one cobalt for the action. It replaced a grey
canvas with soft-shadowed white cards, which Ali judged to read as AI-generated. Inter,
the category palette, the sidebar frame and both themes were kept by his decision, and the
layout did not change. **All of it is our own code and our own values.** None of Shopify's
design system is used.

**Hallmark** (github.com/Nutlope/hallmark, MIT) is the design skill behind it, installed
locally in `.claude/skills/hallmark` (gitignored). Its stamp heads `app/globals.css`: the
theme and deal seed, what was kept, and every waived or answered gate with its reason. A
design change is checked with its linter against a running server:
`node .claude/skills/hallmark/scripts/sloplint.mjs app components --genre modern-minimal --render --url http://localhost:3000/<route>`
(run it from outside the repository, so `.hallmark/` does not land in it, with
`HALLMARK_PUPPETEER` pointing at a `puppeteer-core`). A new FAIL is fixed, or waived in the
stamp with a reason. The Floor that binds here: every colour through a token, focus as a
ring, field edges of 3:1, no eyebrow or tracked-capital label, no gradient, no invented
figure, `overflow-x: clip`. Its landing-page gates (a hero filling the screen, about 80
words a screen, six to nine sections, 120px gaps) do not apply to a directory: Hallmark
reads it as an app screen, and the fold budget is invariant F.

**Polaris is not an option, and the reason is its licence, read on 2026-10-10.** The
LICENSE.md on `@shopify/polaris`, `-tokens` and `-icons` grants its rights only "to
develop and distribute applications that integrate or interoperate with Shopify software
or services", and for stand-alone applications not embedded in Shopify only where they are
"dissimilar and visually distinct from Shopify products and services (including the
internal administration page of a Shopify merchant store), as determined by Shopify in its
sole discretion". This site is stand-alone and integrates with nothing, and applying
Polaris to make it look like the admin is exactly the use that clause excludes. Polaris
React is deprecated besides, and the web components that replace it are for apps embedded
in the admin. So: no Polaris package, token, component or icon, and no values copied out
of them. The admin-like look is built in `globals.css` and `lib/tools.js` from our own
numbers, and the category palette stays ours. Cobalt is a theme from an MIT-licensed
skill and is not Shopify's.

**Typeface: Inter**, and it stays. Frontend design advice reliably lists Inter as the
default to avoid, and that advice is about landing pages competing on distinctiveness.
This one competes on being legible at 13px in a table, and it is aimed at people who
spend their day in an admin set in Inter. Familiarity is the whole point. Hierarchy
comes from weight and colour, not from a more interesting face.

Loaded by `next/font` in `app/layout.js` and handed to
`globals.css` as `--font-sans`, which sets it once on `<body>`. It is the face the
Shopify admin is set in, and on its own it does most of the familiarity work. No
component names a family; everything says `fontFamily: "inherit"`. The share card in
`app/og` reads the same face as a vendored TTF, because satori needs a file, not a
stylesheet.

**Five design-token objects, all in `lib/tools.js`, all used by name:**

| Token | What it is |
|---|---|
| `C` | Colour. Every value is a CSS variable declared per theme in `globals.css` |
| `S` | Spacing on a 4px grid: `xs` 4, `sm` 8, `md` 12, `lg` 16, `xl` 20, `2xl` 24, `3xl` 32, `4xl` 48, `5xl` 64 |
| `BAND` | The gap between major bands of the page. `desktop` 64, `mobile` 32, and nothing else does that job |
| `R` | Radius: `control` 6, `card` 8, `modal` 12, `badge` 4, `pill` 6 (Cobalt has no pills; a chip is a key) |
| `F` | Type: `xs` 12, `sm` 13, `md` 14, `lg` 16, `xl` 20, `2xl` 24, `display` 28, `hero` 36 |
| `TRACK` | Negative tracking, two steps. `tighter` from 24px up, `tight` below |

`BAND` exists because vertical rhythm used to arrive through the Tailwind door as
`mt-10`, `pb-7`, `pb-14` and `pb-16`: four numbers nobody chose together and none of
them named. Tailwind spacing utilities are still fine *inside* a component. Between
bands of the page, use `BAND`.

Spacing is `S.*` for any single number. A two- or three-value `padding` shorthand stays
a string for legibility, and every number in it is still a step on the same grid —
`"8px 16px"`, never `"9px 14px"`. If a value you want is not on a scale, the answer is
the nearest step, not a new one. The type scale is eight sizes because it used to be
twenty: 13.5 sitting next to 14 is not a decision anybody made, it is two people
rounding differently.

**Two themes, and the visitor picks.** `globals.css` declares light on `:root` and dark
on `:root[data-theme="dark"]`, and nothing else — there is deliberately no
`prefers-color-scheme` copy of either palette, because a second copy is how a token ends
up defined in one theme and missing from the other. Resolving "follow the system" to a
concrete value is `THEME_SCRIPT`'s job: it runs before the body paints, reads the stored
choice or the system preference, sets `data-theme`, and updates the `theme-color` meta
tag. The toggle has three states, Auto, Light and Dark, because a two-way switch can say
"I want light" but cannot say "follow the machine", and once touched there would be no
way back. It is one icon button at the foot of the sidebar that cycles through them, and nowhere else:
its label and tooltip name the current state and the next one. With scripting off the page is light, the look the site leads with. Dark is
Cobalt's graphite, every step re-derived from the light one with the hue held, and a card
is a step lighter than the canvas rather than shadowed. `scripts/contrast-test.mjs`
reads both palettes out of the stylesheet and fails on any text token under 4.5:1 on the
page, a panel or a raised fill, which is invariant H as a number.

**Controls carry `.ctl`**: a key, with a 2px solid bottom edge (`--c-key-edge`) it sinks
onto when pressed, a hover tint and a pressed inset. A control is a button, tab, chip or
select that is a surface of its own; unselected ones are paper (`C.panel`) on the blue-grey
canvas, selected ones keep the dark inversion, and actions are cobalt. Colour stays inline
with the component, so the class adds depth and states and never decides what a control
means. Bare text and icon links have `.press` without `.ctl`. Cards carry a resting
`--c-card-shadow` of 2px under the hairline, and where the browser supports `corner-shape`
they are cut on two opposite corners (`.card` in `globals.css`), the one place a card's
inline radius is overridden.

**Fields have an edge of 3:1.** Components draw an input's border inline from `C.line`, a
hairline too faint to find a field by, so one rule in `globals.css` sets every text field,
select and textarea to `--c-field-edge`, and focus is a 2px ring, never only a change of
border colour. Text runs the full width of the content column (2026-11-06, Ali's call): no paragraph, intro or
section has a ch cap, `globals.css` has no 62ch rule, and every page's wrapper fills the column
(`.shell-main > main > .mx-auto` is `max-width: none`). A new component does not add a reading
measure; Hallmark's gate 25 is waived in the stamp for this reason.

Components never read a raw colour. They read `C`, and `C` is exactly the set of names
declared in `globals.css`, so a colour that works in one theme and not the other is a
missing line in the stylesheet rather than a hex buried in a style object. The two
surfaces that render without the stylesheet — the share card in `app/og` and the
unsubscribe page in `app/api/subscribe/remove` — read the literal `DARK` palette
instead, and stay dark: an image and a one-line confirmation page have no theme to
follow.

**Category colour is information, not decoration.** It identifies the category
everywhere it appears, and the palette is closed — do not introduce an unrelated accent.
The hues are picked against a near-black background and *none* of them clears
4.5:1 on white, so a category colour set in type goes through `ink(hex)`, which returns
the hue on dark and a darker twin of the same hue on light. Fills, borders and the bars
in the wordmark keep the original hex. Adding a colour means adding its `--ink-` pair to
both blocks in `globals.css`; `ink()` falls back to the hex, so forgetting degrades to
today's behaviour rather than to nothing. The same split applies to the action colour and
the warning hues: `C.accent` is the cobalt fill, `C.accentInk` is the type, and
`C.onAccent` is the type on the fill (paper on light, dark on dark). Type on a category
fill is `C.onCategory`, dark in both themes, because the hues are bright in both.

**The brand green is the mark, not the action.** The wordmark's "Tools", the icon, the
share card and the emails keep `#00E08A`, which is also the App Store ASO category. Cobalt
is the action colour.

### Colour invariants

These are the rules that erode one commit at a time — each individual coloured badge
looks like an improvement, and the twelfth one is why nothing means anything. Treat
them as invariants, not preferences.

**A. Category colour appears in exactly three places.** The spine, the category label,
and the filter chips.

- the spine — 3px across the top of a card, 4px across the top of the detail modal, and
  the same 3px turned on its side at the head of a list row or a matcher result
- the category label set in `ink(colour)` directly under the tool name, which is
  also a real link to `/categories/<id>` (invariant 36)
- the category list in the sidebar (a short mark of the hue at the head of each row),
  and the kind chips in the suggest modal, which are the same device

Nowhere else. Not the lettermark, not a badge, not a border, not a button, not a link,
not the panel a vendor edits their listing in. The wordmark and the masthead bars are
the palette shown as a legend, which is the same job. **So is the category overlap map on
`/categories`** (2026-11-06, on Ali's request): its category nodes are filled with their colour
and labelled in `ink()`, and every tool node is neutral.

**B. Every other badge is a neutral grey tag.** `C.subtle` fill, `C.text`, no border,
`R.badge` corners. (It was an outline; a border drew more attention than the word inside
it.) It lives in `components/Pill.jsx` and is imported, never re-declared: a second copy
of those eight lines is how a neutral badge ends up neutral in one place and not in
another. Free plan, unverified, suite membership, same-owner, by-owner, claimed, price,
"Shopify-specific" and "not Shopify-only" are *attributes*, not categories — giving each its own hue put five
unrelated colours beside a spine whose colour means something and drained the meaning
out of all of them. `Pill` takes no colour any more; it only takes `tone`.

The exceptions are `tone="warn"` on "winding down", a status warning about the product
rather than a label on it, and `tone="good"` on "Editor uses this" (invariant 44), coloured
on Ali's instruction (2026-10-31). Green, never cobalt, which is the action. Do not add a
third.

There was briefly a second, "maintained by the editor", and it was removed along
with the false premise it was built on. See invariant 35: the reason it is not
coming back is not that the badge was ugly, it is that a rendered badge driven by a
boolean says the same thing on every surface without anybody deciding to say it,
which is how one wrong flag became six wrong statements.

Two attributes stay badges rather than joining the `Facts` line, and both for the same
reason: they are statements about *scope*, not facts about the product. "Shopify-specific"
on a newsletter and "not Shopify-only" on a tool say which directory the thing belongs to
rather than what it costs or who owns it, and both are absent from nearly every entry, so
neither can stack up into a row of grey capsules. Anything that is true of most entries
belongs in `Facts`.

**C. Cobalt is the action colour and nothing else** (green until 2026-10-28). Buttons that
do something, the selected-for-comparison state, an owned listing. It is not the free-plan
colour: one colour meaning both "do this" and "costs nothing" is two ideas wearing one
coat. A filter that
is *on* is a state rather than an action, so it takes the neutral inversion —
`C.text` on `C.bg` — which is also what the "All" chip and the view toggle use.

**D. "Visit site" gets one treatment on every tool.** Solid `C.text`, ink `C.bg`, bold,
via the `VisitSite` component. It is the same link doing the same job on every card and
every row, and it was the category colour, which made the most important link on the
card look like nine different links.

**E. When there is nothing, render nothing.** No "no public profile", no "no reviews",
no "None found" — an empty state announcing itself is louder than the absence and reads
as a verdict on the tool rather than on the size of the category. `Social` returns null
with no profiles; a review count renders only above zero; the compare table drops a
whole row when nothing being compared has one.

### Layout invariants

**F. The directory is above the fold.** The first row of tool cards must be visible on a
1366x768 laptop, which means the page above the grid stays under about 400px. It was
709px once: headline, then a two-line subhead, then a stats row, then the matcher as a
full-width hero panel with its own heading, explainer, tall textarea and five example
chips. Every one of those was defensible on its own.

**Nothing but one row sits above the first card (2026-10-18).** The content column opens
with the heading (the H1, 24px, and under a category its name), the one-sentence
description, sort and the Compare toggle, then the cards. The masthead, the hero
headline, the stats row, the category rail and the bar of search and Filters are gone:
they are the sidebar now (see The site frame).

- **Ask the directory is the primary action, open above the grid** (2026-10-23, the
  editor's call; it was a prompt that opened a box). One input whose placeholder says it
  takes anything, an Ask button, and one line of four examples chosen by the day from
  different sections (never on a timer: nothing moves on its own). It answers from every
  section (invariant 55). The sidebar's "Ask the directory" brings it into view on `/` and
  goes to `/?ask=1` (or `/?ask=<question>`, which asks it) from anywhere else; `/search`
  offers it with the same words. The catalogue is directly below, so nobody has to use it.
- **The stats are one sentence** under the heading. No newsletter count (the sidebar says
  it) and no review count (rule E).
- **Add a tool is not above the grid.** It is the green invite card at the end of the grid,
  the empty-result button and the matcher's no-match answer.
- **Filters are in the sidebar, open** (`FilterGroups` in `components/DirectoryFilters.jsx`):
  free plan, editor used, integrations and the confirmed yes-or-no details of the active
  category, with every active refinement a removable chip. Sort and view are not filters and
  stay with the grid. The state is in the URL (`lib/directoryFilters.js`,
  `?cat=&q=&free=1&used=1&int=&has=&sort=&view=list`), read by `app/page.js` so a shared
  link renders filtered in the first HTML, and every filtered view canonicalises to `/`:
  the categories already have their own pages, and a canonical per combination is the
  duplicate problem Search Console reported.
- **Categories are ordered by tool count, computed** (`categoriesByCount` in
  `lib/tools.js`, counting secondaries), with All first. The sidebar, the `/categories`
  index and `llms.txt` all read it. `CATEGORIES` order is definition order and nothing a
  visitor sees should depend on it, or a new category lands last by default.
- **Three cards from 1200px, two from 768px, one below** (`.cards`).

Measured at 1366x727 (a 768 laptop after browser chrome): first card at 237px with Ask the
directory open above the heading (it was 87px without it, 299px before the sidebar), and
the whole first row of cards still on screen. Keep the box to one input and one line of
examples: the first row of cards leaving the first screen is the line not to cross.

**Count the decisions too.** Interactive elements entirely above the first card at
1366x727, not counting the skip link: 20 before the 2026-10-17 pass, 17 after it, and 2 now
(sort and Compare), plus Ask the directory's input, its button and its four examples
since 2026-10-23. The sidebar puts 19 more in the first screen beside the grid, not above
it. `scripts/decisions-test.mjs` holds the earlier cuts (one theme control, one hero action,
three examples, no Compare on cards, Add a tool off the bar, the roadmap as one line).
Anything new above the grid has to replace one of these two, not join them.

**G. Attributes are type, not pills.** Price, free plan, suite, ownership, claimed and
unverified read as one line of 12px muted text with hairline separators, built by
`Facts` in `components/Directory.jsx`. They were six outlined pills; once rule B made
them all neutral the row became six identical grey capsules, and the borders drew more
attention than the words inside them. `Pill` survives for exactly one thing: the
`tone="warn"` status badge.

**That line is on the detail view and the tool page. It is not on the card.** See rule J.

**J. The card answers one question: which of these thirty do I open.**
Everything on it earns its place against that question, and everything that
answers a question you only ask *after* choosing lives in the detail view. The
card had grown a badge per feature until it carried fifteen unranked elements.

On the card: the mark, the name, the category, the one-line summary, the price,
the community rating and review count, the votes, and `Visit site`. Plus `winding down`, which is rule B's one allowed warn badge and the
only thing on a card that tells you not to bother, and the green "Editor uses this"
(invariant 44), added on Ali's instruction on 2026-10-31.

Plus one thing that renders conditionally: under a *secondary* category filter, a
muted "also in {that category}" after the category label. It is absent under "All"
and under the tool's own category, so it never stacks up, and it answers the
question the grid has just raised (invariant 36).

Not on the card, because each was already rendered on the detail view and was
being shown twice: suite membership, shared ownership, `by {owner}`, `suggested
by N people`, claimed, unverified, `not Shopify-only`, external ratings and
social links. Nothing was deleted. It stopped being in two places.

**The list view keeps them, and that is the point of having two views.** Cards
browse, rows compare: a row gives up the description to line the facts up in
sortable columns, so `not Shopify-only` and the external score belong there. Do
not "fix" the list to match the card.

**Free plan is part of the price line, never a badge.** `priceLine()` returns
the price untouched when it already says free, which is most of the catalogue
("Free, Pro $49/mo", "Free tier, then $49 / $149 / $349"), and completes the
sentence only where it does not: `From $49/mo` with `free: true` renders
"Free, then from $49/mo". A `dying` tool is left alone, because its price field
describes the wind-down and "Free, then winding down" is not a sentence anybody
meant to write. A badge repeating what the price already said was two elements
carrying one fact, and the badge was the one with a border around it.

**The rhythm is name, summary, price, footer.** One visual weight per line. The
footer is two rows, each with a left and a right and nothing in the middle:
rating and votes, which are both the community answering, then `Visit site`, which is
the thing you do next. A vote shows its count only above zero, and its tooltip says what
the number counts; a thumb beside a bare "0" is a number that says nothing.

**Compare is not on the card.** It was one button per card, fifty of the same
affordance. Picking tools to compare is the table's job: the bar's Compare toggle switches
to the list view, whose rows carry the pick box, and the tray and the compare modal work
as before.

**Adding anything to the card means arguing it helps somebody choose which one
to open.** That is the bar, and it is the bar because every one of the fifteen
was defensible on its own.

**H. Every text token clears 4.5:1 in both themes.** `C.dim` was 3.25:1 on raised in
dark and carried review counts, capture dates and the whole footer disclaimer. The
light-theme star was 2.76:1, which made the directory's own primary signal the least
legible thing on the page. Both are fixed. If you change a colour token, re-measure
rather than eyeball it: the ratios are arithmetic, and a value that looks fine on your
monitor is not evidence.

**I. No atmosphere.** No glows, no mesh gradients, no tinted haze behind the masthead.
`--c-glow` is `none` and `--c-hero` and `--c-invite` are flat surfaces. A reference tool
does not need a mood, and two full-width radial gradients repainting behind a scrolling
grid is a cost paid on every frame for nothing.

**K. A title names what a person would search, and so does the H1 (2026-11-06).**
The homepage `<title>` is "Tools for Shopify App Developers" and its H1 says the same in sentence
case. **"App vendor" was dropped from public copy on 2026-11-06**: it is neither the community's word
nor a searched one, and it came from a first draft rather than evidence. The person building the app
is an "app developer" or "the people who build Shopify apps". "Vendor" stays where it means the
company selling a listed tool ("From the vendor", vendor announcements, the claim flow). Each
category has a `searchTitle` in `CATEGORIES` ("Shopify App Store ASO Tools", "Shopify Store
Databases"), read through `categorySearchTitle` by the category page and every tool page's title;
the section indexes name their audience ("Newsletters for Shopify App Developers"). A new section
or category gets a title in those terms, with "Shopify" in it.

**L. One h1 per page, no skipped levels, and the things a page lists are headings.** Every tool
card's name is an h2, a category page's tools are h2, a section index's entries are h3 under their
group's h2, events are h4 under their month's h3, owners and blog posts are h2, What's moving
entries are h2. A heading wraps the existing link with `fontSize` and `fontWeight` inherited, so
nothing changes visually; a styled label that heads a block (Is this your tool?, Compared side by
side) is a heading, not a paragraph. Check a new page with the heading list of its server HTML
before shipping it.

## Interaction

**Motion answers a pointer, it never asks for one.** Nothing on this page moves on load,
on scroll, or on a timer. What exists: a hover lift on cards, and `.press` for the
`scale(0.975)` a button gives under the finger.

Every transition lives inside `@media (prefers-reduced-motion: no-preference)` in
`globals.css`, so reduced motion is the *absence* of those rules rather than a list of
overrides somebody has to remember to keep in step. The reduce block is deliberately
empty. Adding a transition outside the no-preference block is the bug this shape
prevents.

**Icons are Phosphor, one family, no exceptions.** `@phosphor-icons/react`, sized in
px, `weight="fill"` for on-states and `regular` otherwise. Before this there were text
glyphs: `▲ ▼ ★ ✓ ×`, and `𝕏` for the X logo, which is U+1D54F MATHEMATICAL BOLD CAPITAL
X and renders as tofu on a lot of Android. Glyph metrics also differ per platform, so
the vote buttons were subtly different heights depending on the machine. Do not
hand-roll an SVG and do not add a second icon set.

**Figures are tabular.** `.tnum` for numbers inside prose, and every `table` gets it
wholesale, so a column of ratings and counts lines up. This is why there is no second
webfont for numbers: alignment was the only reason to want one.

**Dashes and dots.** No em-dash in anything a visitor reads: not headlines, labels,
buttons, helper text, alt text or the page title. Use a comma, a period, or two
sentences. This applies to UI copy, and to the `one` / `note` / `watch` / `blurb`
editorial strings in `lib/tools.js`, which have never had one. Code comments are not
visitor-facing and are exempt. The middle dot is a separator, capped at one per line.
`components/Admin.jsx` is behind auth and is not held to this.

**Enter does not submit prose.** Anywhere someone writes more than a value, the field is
a `GrowText`: a textarea that grows with the text, floored at its `rows` and capped at
`maxRows` so a long review cannot push the button off the screen. Enter makes a new line.
Cmd or Ctrl plus Enter submits, and the button always does.

The review box was a single-line `<input>` with Enter wired to submit, which is the shape
of a search box rather than of a place to write a paragraph. People wrote two sentences,
reached for a line break, and posted half a review. Nobody reports that, they just do not
come back. The same field type now covers the review, the suggestion's "why" and the
report's correction.

Enter-to-submit belongs only on genuinely single-line inputs: the search box, the two
email fields, and the matcher, which takes Cmd or Ctrl plus Enter and never plain Enter
because a problem description is prose too.

**Rating is one click, like voting.** Like and dislike write straight from the card.
Clicking a star on a card or a list row does the same thing as far as the person is
concerned: `onOpen(rating)` carries that number into the review form, which opens with
the rating already picked and the cursor in the text field. Three stars clicked means
three stars — never a form that opens empty and asks again.

**Cards browse, rows compare.** One toggle beside the sort control, labelled Compare,
switches to the rows, which is where tools are picked for the compare modal. A
card gives a tool room to describe itself, which is exactly what makes four of them
hard to hold side by side; a list row gives up the description to line the facts up in
columns — name, category, price, free plan, rating, external rating, ownership — and
every column header sorts, reversing when clicked again.

Both orders come from one `SORTS` object in `components/Directory.jsx`, because the
sort control and the column headers both write to it and must not drift into meaning
different things by the same name. A column header can select an order the control does
not offer, and the control renders an extra option for it rather than showing the wrong
one as selected. `dying` still sorts last in every order, in both views. The 2-to-4
tool compare modal is untouched: the list is the pass where you work out which two.

## Conventions

- Plain JS, no TypeScript. Keep it that way unless asked.
- Inline styles, not Tailwind utilities, for anything colour-related. Tailwind is only
  used for layout primitives.
- No animation for attention. `prefers-reduced-motion` is respected in `globals.css`.
- Tools that are `dying` sort last in every order. A shut-down product must never lead
  the grid.

## Page caching and CPU

Vercel Hobby bills Active CPU, and most page requests are crawlers, so public renders read
the store through `lib/pageData.js` (2026-11-22): `pageTools`, `pageFeed`, `pageReviews`,
`pageQA` and `pageDiscovery`, each in Next's data cache with one tag per store key, and
React `cache()` on top so `generateMetadata` and the page body share one read.

- **The store clears the tags, not the routes.** `write`, `del`, `pushCapped` and
  `writeCapped` in `lib/store.js` call `revalidateTag(storeTag(key))` for every key in
  `CACHED_KEYS`, so no write path can forget. Adding a store read to `mergedTools()` means
  adding its key to `CACHED_KEYS` and to `MERGED_KEYS` in `lib/pageData.js`, in the same commit.
- **Write routes and /admin never read through `lib/pageData.js`.** Next applies a
  revalidation after the request, so a cached read inside a read-modify-write would return
  the value from before the write and lose an update.
- **A response the CDN should keep says `s-maxage`.** A bare `max-age` is for the browser and
  Vercel's CDN ignores it. `lib/cdnCache.js` holds the values: `/og` and `/og/event/<id>`
  for a year when `?v=` names the version drawn and ten minutes otherwise, `llms.txt`, both
  RSS feeds and the sitemap with `text(seconds)`. `/sitemap.xml` is served by
  `app/sitemap-xml/route.js` through a `beforeFiles` rewrite, because the metadata route
  cannot set a header; `app/sitemap.js` is still what it lists.
- **Pages that do not read the request are ISR, not `force-dynamic`** (2026-11-22). Only
  pages that read cookies, headers or search params stay dynamic: `/`, `/tools/[id]`,
  `/newsletters/[id]`, `/changes`, `/owners`, `/search`, `/about`, `/admin`, plus `/contact`
  (its form token is signed at render). Everything else has `export const revalidate`
  (an hour; `/events` and `/events/[id]` an hour because status is worked out at render;
  `/blog/rss` five minutes; `/changes/rss` fifteen) and `generateStaticParams` returning `[]`
  on a dynamic segment. An ISR page inherits the tags of the data it read, so a write still
  re-renders it at once. Route handlers are the exception: Next 14.2's own cache checks tags
  on pages only, so for `/llms.txt` and the feeds the timer is the bound.
- **A static page must read the store only through a cached reader.** A raw `read()` makes a
  `no-store` fetch, which during static generation turns the page dynamic, silently, with no
  build error. Check the build table after a change: ○ or ● means cached, ƒ means per request.
  To check what Vercel will do, build once with `UPSTASH_REDIS_REST_URL=http://127.0.0.1:9
  UPSTASH_REDIS_REST_TOKEN=x`, so every store read is a real fetch: a "Dynamic server usage"
  line in the log names a read that is not cached.
- **`generateStaticParams` returning `[]` hides this from the build.** Nothing renders until the
  first request, so the table says ● and every page answers 500 in production. The podcast and
  community pages did from 2026-11-22 to 2026-12-23, through `listedEntity`; a cached page uses
  `fileEntity`. Every blog post did the same until 2026-12-28, through `readComments`, because the
  test then listed forbidden functions and that one was not on it. `scripts/cached-pages-test.mjs`
  now approves instead: a cached page awaits its own functions or a module on the list. **After a
  deploy, run `node scripts/sitemap-check.mjs`**, which requests every URL in the sitemap.
- **Cached readers run in `inCachedRead`** (`lib/store.js`), which drops `no-store` from the
  Redis fetch and makes a failed read throw. Without it, the no-store error was caught by
  `read()` inside the callback and the page was built and cached from an empty store; with
  it, a Redis failure during an ISR re-render keeps the last good page. Every
  `unstable_cache` callback that reads the store goes through it.
- **A failure that is avoided is not a failure that is fixed.** Two commits (`3d53070`,
  `689045b`) switched `/blog/rss` to `force-dynamic` on the theory that ISR was serving a
  stale count. The cause was a swallowed store read during static generation (the
  `inCachedRead` bug above), and rendering per request only dodged it. Before making a route
  dynamic to solve a data problem, establish why the data is wrong.
- **Never count from the file to avoid a store read.** The sidebar did this deliberately
  (`TOOLS.length` in `frameData`) and was wrong by two tools for a month, until 2026-10-21.
  Every count comes from `toolCounts` (invariant 53).
- **Filtered views are out of robots.txt** (`/?` and `/changes?`): they canonicalise to their
  bare path. The AI crawlers stay welcome everywhere else (invariant 30).

## Sections beyond tools

`RESOURCE_KINDS` in `lib/tools.js` names every section: tools, newsletters, events,
podcasts, YouTube, books, groups, accounts, influencers, awards. `tool`, `newsletter`, `podcast`,
`group` and `event` have `live: true`; the rest are on the roadmap.
The roadmap is one line under the subscribe block at the foot of the directory: every kind
that is not open, as a name that opens the suggest modal preselected to it (its blurb is
the tooltip). It is a promise, not content, so it is not a section with a heading, and `/api/suggest` validates `kind` against that list, defaulting to
`tool` so suggestions stored before kinds existed still read.

Opening a section means: write its entries, drop their `draft` flags, and set
`live: true` on its kind. `lib/sections.js` requires both, and the roadmap entry
disappears on its own. Colours are reused from `CATEGORIES` so the palette stays closed —
do not add a new accent for a new kind.

**A section gets its own file and its own shape.** `lib/newsletters.js` is the first one
and `lib/communities.js` the second, and neither is the tool shape with different words
in it. A community is judged on who is actually in the room, which is why it carries
`platform`, `entry` and `audience` and no `cat`: the fee is rarely the barrier, and most
Shopify community is merchant or agency shaped, so an app vendor reading the label can
waste a month finding that out. A tool is judged on
what it does, what it costs and who owns it; a newsletter is judged on whether it is still
going, how often, how long for, who writes it and what they sell on the side. Forcing one
through the other means a `price` on something free and a `cat` from a list that does not
describe writing.

What every kind does share, because it is the directory's editorial contract rather than
anything about software: `id`, `name`, `url`, `one`, `note`, `watch`, `social`, `logo`,
`ratings`, `updated`, `draft`. `watch` especially. A newsletter written by a vendor about
the market they sell into has a conflict worth naming, the same way a tracker built by an
app vendor does, and it is no more theirs to edit than a tool's is.

**Merchant-facing media earns its row on two counts, and a channel is one of them.**
A podcast, a newsletter, an event or any other place merchants gather is useful to an app
vendor in two different ways: it is where you learn how your customers talk about their
problems and which tools they are being sold, and it is a channel for getting in front of
them, as a guest, a sponsor, an advertiser, an exhibitor. **Being written for merchants
rather than for app builders is therefore not a mark against an entry**; it is the audience
the vendor is trying to reach. The bar is whether either use is real: a show that stopped
publishing in 2021 is neither current nor a channel, and its `watch` says so.

The channel half is recorded as `reach`, optional prose on the podcast shape: how a vendor
gets in, with prices where they are published, as of `updated`. Omitted where there is no
way in, never "none" (rule E). It is editorial like `watch`: when podcasts are registered in
`EDITABLE_BY_KIND`, `reach` is not on the owner's list, because a publisher writing their
own rate card into our listing is advertising. **When guests pay to appear, `watch` says
so too**, because it changes what the content is: an interview somebody bought a slot for
is a placement, whether you are listening for demand signal or deciding to buy one.

The same applies to tools whose job is promotion, such as a paid opt-in or co-registration
product: in scope when an app vendor is the buyer (invariant 26), with the audience's real
platform mix stated in `watch` when it is wider than Shopify. Newsletters and events do not
carry `reach` yet; adding it is the same field, written from each one's own advertising page.

**`shopifySpecific` is a positive tag, not a warning.** Optional on a newsletter. True
means the publication is about Shopify itself, and renders a neutral "Shopify-specific"
badge. Absent or false renders **nothing**: no badge, no "not Shopify-specific" note, no
disclaimer. A newsletter that is not about Shopify is not thereby worse, and a label
announcing the absence would read as a mark against it, the same way "None found" reads
as a verdict on a tool with no external ratings.

**It is not the Shopify-exclusive rule, and it does not extend that rule to newsletters.**
Those are different kinds of thing:

- For **tools**, Shopify-exclusive is a *boundary*. A general tool is listed only when it
  clears the higher bar in invariant 19, and Wappalyzer and the mobile ASO platforms were
  removed on purpose and stay out. PartnerStack and BuiltWith were each let back in on an
  explicit decision, which is the process working rather than the rule weakening.
- For **newsletters**, `shopifySpecific` is a *label on something already listed*. The
  boundary is usefulness to an app vendor, which is wider. ECDB is ecommerce market data
  written for retailers, not a word of it about apps, and an app vendor reads it sideways
  to see which merchant categories are growing, which is the demand signal behind who
  installs their app. That is worth listing and it is not Shopify-specific, and both of
  those are true at once.

Do not add the badge to tools. Every tool in the catalogue is Shopify-specific by the
boundary rule, so the badge would be on all of them and would mean nothing.

**Optional is normal in this shape, and omitting beats estimating.** `author` is absent
where a team writes it and nobody is credited. `cadence` is absent where it genuinely is
not published, and `watch` says so rather than a rhythm being guessed from the archive.
`started` takes `YYYY-MM` where only the month is knowable, because inventing a day to
satisfy the format is inventing a fact. `started` and `issueCount` are independent: a
publication can have a countable run with no findable start date, or the reverse. Having
both is what lets a reader check the run for gaps.

**Events are live**, opened on 2026-10-07: an index at `/events`, a page per entry
at `/events/[id]`, sitemap entries, `llms.txt`, and a place in the top-level views
(Directory, Newsletters, Events, What's moving, Blog) in the site header. The catalogue stays the
default view.

- **Status is never stored.** Past, imminent (within 30 days) and upcoming are
  derived by `placeEvent` at render, and the pages re-render every hour
  (`revalidate = 3600`, 2026-11-22; they were `force-dynamic`), so status is
  never more than an hour behind the day the page is read. The spreadsheet the entries came from had
  a Status column that was wrong for six of them on the day it was imported.
- **An inferred date is never presented as scheduled.** Only an `annual` series
  with a known `lastHeld` inside two years is placed at its next anniversary, and
  it says "Not confirmed" in the date box, "Date not confirmed, last held ..." on
  the row, gets no countdown, is counted apart in the month strip, and gets no
  schema.org `Event` node. A meetup that runs several times a year is not
  `annual`: it has no anniversary, so it goes to "Dates not announced".
- **Ids are per series, not per edition.** The next edition is an edit to the
  dates and name, never a new entry.
- **An agenda, not a month grid**, with a twelve-month count strip on top. Most
  events are one day in a scattered month, so a grid is mostly empty cells and
  unusable on a phone. The strip keeps what a grid is for, seeing busy months.
- **One timeline, past included.** Past events stay in their own months,
  receded (dim text, no fill, logo faded) and still clickable and linkable,
  never split out into a separate list. The timeline is its own scroller that
  opens at this month (`TimelineScroll`, instant, never smooth) with a "Today"
  line, so the page itself never moves on load. A fragment in the URL wins.
- **The month is the information, not the uncertainty.** An unconfirmed date's
  box shows the month at the same size and weight as a confirmed day, and one
  quiet "date TBC" line. Never a status phrase broken across the box. The full
  "Date not confirmed, last held ..." is the tooltip and the detail view.
- **Logos follow the tool chain**: `logo`, then the favicon of `domain`, then a
  lettermark (`EventLogo`). `domain` is set by hand and never derived from
  `url`, because an Eventbrite or Luma favicon is not the event's mark. A
  favicon under 32px is the service's "unknown" globe and goes to the
  lettermark. The lettermark is one initial below 32px and two above, coloured
  by status like the rest of the row.
- **Status is contrast, not hue.** Past is dimmed, upcoming is full text,
  imminent takes the neutral inversion. No category colour (invariant A), no
  green (C), no warn tone (B).
- `relevance` is ours, checked on the event's own site, and says who the event
  is built for. `notes` is research scaffolding and is stripped by `placed()`
  before anything reaches a client component.
- Events take the full engagement set (invariant 37): likes, ratings, reviews,
  reports and claims, on the event page and in the modal. An organiser may edit
  `one`, `url` and `social` and nothing else; the dates, the place, the audience,
  `relevance` and `watch` are editorial. A date that moved is a report
  ("Wrong date or place"), not an edit. An event with no `domain` of its own cannot
  be claimed, because the only thing left to verify against would be the ticketing
  platform; the panel sends the organiser to the contact page instead.

Newsletters are live: seven published entries in the file, the section opened on
2026-10-02. They have their own pages at `/newsletters/[id]` and an index at
`/newsletters`, and ratings, reviews, reports and claiming work the same as tools
(the write routes validate newsletter ids through `isListedId`/`listedEntity`, and
`mergedNewsletters()` is the newsletter equivalent of `mergedTools()`).

**Podcasts are live** (2026-10-31): `/podcasts` and `/podcasts/[id]`
(`components/Podcasts.jsx`, `components/PodcastPage.jsx`, no client state), with the full
engagement set (invariant 37), following, Markdown versions, `llms.txt`, the sitemap, search,
the sidebar and owner linking. The shape is its own (`lib/podcasts.js`):

- **Every count, date and length is read from the show's own feed** (`rss`), never from the
  show's claims: episodes, first episode, the last episode of a show that stopped, the recent
  cadence and the typical `length`. `rss` is what following reads; `changelogUrl` stays the
  monitor's field. A feed URL comes from the show's Apple listing or its own site, never a guess.
- **A show with no episode in a year is `discontinued`** with its `lastEpisode`, listed as a
  record and never as a channel: no cadence, no `reach` shown, nothing to follow.
- **The intro is counted, not typed** (`lib/podcastCopy.js`, shared by the page, the Markdown
  and `llms.txt`): how many are made for app builders (`forAppBuilders`), how many stopped, and
  how many take paid guest slots (`paidGuests`, set only where the show's own pages say a guest
  pays or may pay, and always said in `watch` too). That last count is the reason the section is
  worth reading, so it is never softened.
- **`reach` is editorial**, like `watch`: not in `EDITABLE_BY_KIND.podcast`, and
  `mergedPodcasts()` copies across only the prose and links a host may change.
- **A claim verifies against the show's own domain**; a show hosted only on YouTube has none, so
  the claim route refuses rather than accepting youtube.com.
- **Following** reads podcast feeds in the daily run for followed, running shows only; a new
  episode is a title and a link, keyed `podcast:<id>` in the feed state.
- eCommerce Fastlane stays a draft until its sponsorship and audience figures are read on its own
  site (it answers 403); its feed states neither.

**Groups and communities are live** (2026-11-06): `/communities` and `/communities/[id]`
(`components/Communities.jsx`, `components/CommunityPage.jsx`, no client state), with the full
engagement set (invariant 37), Markdown versions, `llms.txt`, the sitemap, search, the sidebar
and owner linking. The kind id stays `group`; the address and the sidebar say Communities.

- **Grouped by who is in the room** (`forBuilders`), because that is the question the section
  answers. The intro is counted (`lib/communityCopy.js`, shared by the page, the Markdown and
  `llms.txt`): how many are for builders, how many cost money, how many need a referral or invite.
- **Member figures are the community's own**, stated as its count and dated by `updated`. A
  Discourse forum's are read from its `/about.json` (accounts, active in 30 days, topics in 30 days).
- **Only `one`, `note`, `url` and `social` are the organizers' to edit**
  (`EDITABLE_BY_KIND.group`). Price, entry, audience, members and `watch` are editorial.
- **A claim verifies against the community's own domain**; one hosted on Facebook, LinkedIn,
  Discord, Slack, WhatsApp or Reddit has none, and the claim route refuses.
- **Ownership is the `ownership` reference only**: `organisers` is prose, often two people.
- No following: nothing here has a feed. The Facebook and LinkedIn groups stay drafts until
  someone reads them signed in.

## Public-facing text: Ali's voice

Everything a visitor, subscriber or LinkedIn reader sees is written in Ali's voice:
listing copy, feed entries, vendor announcements, section intros, site and in-app copy,
emails from the site, LinkedIn posts, blog posts, video scripts. The full guide is the
`ali-voice` skill at `.claude/skills/ali-voice/SKILL.md`; load it before drafting any of
these. `.claude/` is gitignored, so the hard rules are restated here for a machine
without it:

- A non-native English speaker understands every sentence on first pass.
- Short sentences, one idea each. Past about 20 words, it is two sentences.
- Common words. Exact technical nouns. No idioms, metaphors or analogies.
- No marketing words (excited, powerful, seamless, unlock, leverage, solution, journey...).
- No em dash, no semicolons, exclamation marks almost never.
- Fact first, no preamble. Numbers over adjectives. State what is missing before
  anyone finds it. Mark claims that came from the vendor.
- American spelling. Listing copy is neutral with no first person; site copy is second
  person.

**The anti-slop pass applies to every public page, not only the blog** (2026-11-06, Ali's
instruction). The `stop-slop` skill (`.claude/skills/stop-slop`, local, with `ali-voice` winning
where they disagree) is the last pass over anything a visitor reads: listing copy, section and
page intros, interface text, emails, posts. Cut throat-clearing ("here's what", "it's worth
noting"), "not X, it's Y" contrasts (say Y), emphasis words ("really", "actually", "truly",
"simply"), dramatic one-word fragments, lines written to be quoted, signposts ("the rest of this
post") and objects doing a person's verb. `VOICE_RULES` tells every model prompt the same, and
`voiceIssues` flags them as `slop` and `fragments`. `node scripts/slop-scan.mjs` reports every
hit across the catalogues, blurbs, copy files, posts and the visible text in pages and components,
skipping Admin.jsx, server log lines and /about (Ali's own text, which it does not edit). It
flags and never rewrites; what it still lists after a pass has been read and kept on purpose,
such as a plain negation ("The message is not stored on this site. It is sent as one email.").
Run it after any change to public copy.

Every prompt that drafts public text (`lib/announce.js`, `lib/announcements.js`,
`lib/rewrite.js`, `lib/research.js`) includes `VOICE_RULES` from `lib/voice.js`, the one
copy of what a model is told. `voiceIssues` is the code half: it flags an em dash,
semicolons, exclamation marks, marketing words, hedges and sentences past 25 words, and
the LinkedIn panel shows them. It flags and never rewrites, because splitting a sentence
is a judgement. The house-voice examples lift only catalogue sentences of 20 words or
fewer, because an example of a 45-word sentence teaches a 45-word sentence. Text already
on the site predates this and has not all been checked against it.

## Writing style for tool entries

`one` is one line, lowercase-ish, no marketing. `note` is what it actually does and who
it is for. `watch` is the caveat someone would want before paying: a conflict of
interest, a coverage gap, a claim the vendor cannot back up. If a tool has no honest
caveat, look harder before writing "none".

**Shared ownership is always disclosed, and it belongs in `watch` only where the
products overlap or compete.** The disclosure itself is the neutral ownership field:
`ownership` (invariant 46), which `Facts` renders as one line of muted type and the
compare table renders as a row. That states it as fact, which is what it is. Moving it
into `watch` makes it a warning, and a warning needs something to warn about.

It usually has one. AppJubilee and StoreCensus are the same company and AppJubilee
publishes comparisons against rivals, so the shared owner is the reason not to read those
as two sources. AppstorePulse is built by the maker of a bundle app, so anyone competing
in bundles would be handing over their keyword strategy. Rankbase started as Craftshift's
internal tracker and Craftshift sells product-image apps. In each of those, the conflict
is the caveat.

App Store Research and ShopExperts are the same owner and do not compete with each other
or with you: a research panel and an expert marketplace. There, `ownership` says it and
`watch` covers the real caveats, which are the incentive structure and who pays to be
listed. A `watch` opening with a fact that is already on the card, stated neutrally, one
line up, trains people to skim the field that matters most.

**`verified` is an editorial record, and it never renders publicly.** `true`
means the vendor's own site was read directly; anything sourced from search
results or a third party is `false`.

It used to render an "unverified" badge on every public view. It reports our
research process, which is not a fact about the product and not something a
reader can act on, and next to a competitor carrying no badge it read as a mark
against the tool. Same failure as "None found" on external ratings: a note about
how much work we have done, phrased as a verdict on somebody else.

It shows in exactly one place, the **Needs verifying** panel on the Listings
tab, which lists every *published* entry still at `false`. Drafts are excluded:
they are unverified nearly by definition, they are already listed one panel up,
and including them would bury the entries that are live and thin. Do not put it
back on a card, a row, the compare table, the footer or `llms.txt`.

## Logos

A tool entry may carry an optional `logo`: a path to a real mark under
`public/logos/`, e.g. `logo: "/logos/welookup.jpeg"`. Use one wherever we have it —
the favicon service tops out at 128px and most vendors' favicons are smaller than
that, so a mark the vendor publishes is the better image every time.

`Logo` in `components/Directory.jsx` tries the three in order: the `logo` path, then
the favicon service for the entry's `domain`, then the coloured lettermark. Each step
is the fallback for the one before it, so a wrong path or a deleted file degrades to
what the card showed before rather than to a hole. That is also why the field stays
optional: most entries will never have one.

Take the file from the vendor's own site, the same standard as `social` — a logo lifted
from somewhere else is a guess about what their mark is. Name it after the tool `id`
and keep the extension the vendor's file actually is.

**Collecting marks, and the other pictures on a listing** (2026-11-06, Ali asked for more graphic
material on listings). `node scripts/collect-logos.mjs` reads each tool's own homepage and keeps the
best icon it declares (apple-touch-icon, a sized icon link, the manifest, its own JSON-LD logo),
only square and at least 64px, as `public/logos/<id>.png`; `--kind newsletter` and `--kind
community` do the same into `public/logos/newsletters/` and `communities/`, skipping LinkedIn and
Facebook pages, whose icon is the platform's. It skips a domain shared by two listings (the mark
would be the parent's), and every result is looked at on a contact sheet before `logo:` is added:
a declared "logo" can be a screenshot or the parent company's mark (TechLeads, ShoperSpy and
ShopifyRaise were dropped for that), and a wide wordmark is unreadable in a 34px tile.

- **Homepage screenshots** (`scripts/capture-screens.mjs`, `lib/toolScreens.js`,
  `components/ToolScreen.jsx`): the top 1280x800 of each tool's own page, WebP in
  `public/screens/`, shown on the tool page and in the listing modal (never the card, rule J) as
  "<host> on <date>, captured by the directory. The site may have changed since." Cookie banners
  and pop-ups are hidden with CSS, never clicked; a page behind a challenge or a banner the script
  cannot hide gets no screenshot. They are ours, dated, and not vendor media (invariant 51). Rerun
  the script to refresh.
- **Podcast cover art** is the show's own `itunes:image`, resized into `public/podcasts/<id>.jpg`
  and set as `artwork`, on the podcast cards and pages.
- Everything is committed to the repository and served from this site, never hotlinked.

## Social profiles

**The networks are declared once**, as `SOCIALS` in `lib/tools.js`: key, label and
placeholder. The render in `components/Directory.jsx`, the whitelist in `sanitiseEdit`
and the fields in the vendor edit form all read that list. The same three networks used
to be written out in all three places, and three copies of one list is how a network ends
up editable but never rendered, or rendered but silently dropped on save. Adding one is a
line in `SOCIALS` plus its mark in `SOCIAL_ICONS`. Currently LinkedIn, X, GitHub and
YouTube.

`SOCIAL_ICONS` is keyed separately because it holds components and `lib/tools.js` is
imported by server routes that have no business pulling in an icon set. A key in
`SOCIALS` with no mark in `SOCIAL_ICONS` renders nothing, so a half-finished addition
degrades to an absent link rather than a broken one.

The rule for filling them in is unchanged and applies to every kind: only a profile the
publisher puts on their own site. Never a plausible guess.

## External ratings

Tools may carry an optional `ratings` array. Each entry is
`{ source, score, outOf, count, url, captured }` — `captured` being the date the figure
was read, so a stale number is visible as stale rather than passing for current.

- **Only the score, count, source name and link.** Never review text, never a quoted
  excerpt, not even a short one. These are third-party copyrighted reviews. We reference
  the aggregate and send people to read them at source.
- **Entered by hand from the public listing page.** Do not scrape these platforms; their
  terms prohibit it. No crawler, no API client, no "just this once" fetch.
- **Record `captured` on every entry.** An external score with no date is the one most
  likely to be quietly years out of date.
- **Vendors cannot edit `ratings`.** It sits in the protected set alongside `watch`,
  `cat` and `verified` — absent from `EDITABLE` and restated in `mergedTools()`.

A tool with no external ratings renders nothing at all — no row, no placeholder, no
"None found". Most of this catalogue is too niche for G2 or Trustpilot to have a page
at all, so an empty slot says something about the size of the category, not about the
tool. "None found" reads as a failed search and, next to a competitor showing 4.9, as a
verdict. The compare table drops the whole row when nothing being compared has one.

A source can also be recorded without a score: keep `count` and `url`, omit `score`
rather than guessing, and the UI shows the source and count alone.

Never blend an external score into the community rating, or show a single combined
number. They measure different populations, and averaging them would report a figure
neither source ever published. The card and detail view show them separately and at
different weights on purpose: the community rating is the directory's own signal, the
external scores are reference.

## The mail matrix

Who hears about what, all of it declared in `lib/mail.js`:

| event | admin | user |
|---|---|---|
| `signin_new` | yes | welcome |
| `signin_return` | no | nothing |
| `signin_link` | no | the magic link |
| `subscribe` | yes | confirmation + unsubscribe link |
| `review` | yes | thank you, names the tool. Says "updated" when it replaced one |
| `claim_verified` | yes | what they can and cannot edit |
| `suggestion` | yes | thank you, only if they gave an address. Says how many have asked when it was a repeat |
| `report` | yes | thank you, only if they gave an address |
| `listing_edited` | yes | nothing (they just made the edit) |
| `monitor_digest` | yes, and only when something changed | nothing |
| `question` | yes | nothing |
| `answer` | no | the asker, once, unless they answered it themselves |
| `outreach` | no | the vendor, only when the admin presses Send; reply_to the admin |
| `media_submitted` | yes | nothing |
| `media_decided` | no | the vendor who sent it: live, or not and why |
| `contact` | to `CONTACT_EMAIL`, `reply_to` the sender | nothing, ever (invariant 38) |
| `follow_confirm` | no | the confirm link; nothing is stored until it is clicked |
| `follow_digest` | no | today's news about what they follow, one email, a stop link per item; an article feed is one counted line per publication, never one per article; on the 1st it can carry the monthly events digest for their region |
| `events_month` | yes, on the 1st, only when something starts that month | nothing |
| `event_refresh` | yes, only when the monthly refresh found something | nothing |

Votes send nothing, either side. That covers both kinds: liking a tool, and
marking a review helpful.

Suggestions and reports are open to signed-out visitors, so a missing address is normal,
not an error: the matrix's `user` function returns null and the request carries on.

Reviewing needs an account now (invariant 16), so there is always an address on `review`.
The `d.email` guard in that row stays anyway: the matrix is the contract, and a caller
that omits the field should send nothing rather than throw.

Adding an event means adding a row to `MATRIX` and nothing else. If you find yourself
importing the Resend transport into a route, stop — that is the pattern this replaced.

## Privacy and consent

**`/privacy` states what is stored, from the code, and changes in the same commit as the
code.** Browser storage (theme, votes, the What's moving mark, unsent drafts), the one
session cookie, Vercel Analytics and Speed Insights (cookieless), email addresses only from
people who gave them and for what, the hashed and expiring rate-limit keys, the processors
(Vercel, Upstash, Resend), and the Google favicon request. A new localStorage key, cookie,
stored field or processor is a line on that page, or the page is wrong.

**Google Analytics 4 loads only after consent** (2026-11-06). It is the one third-party script, and
it lives in one place: `components/Consent.jsx` mounts `GoogleAnalytics` from `@next/third-parties`
only when the stored choice is "granted", and never in the layout. The choice is `svt:consent` in
localStorage (`lib/consent.js`), wrapped like every other key. The banner has Accept and Reject as
the same control side by side, a link to /privacy, and closing it or pressing Escape rejects.
"Cookie settings" at the foot of the menu (`ConsentSettings`, also on /privacy) shows it again;
rejecting after an accept stops GA, deletes the `_ga` cookies on this site (`withdrawGa`, the only
`document.cookie` write outside the auth routes, and it only deletes) and reloads. **All of it is
off without `NEXT_PUBLIC_GA_ID`**: no banner, no script, and /privacy says there is no third-party
tracking. /privacy reads the same switch (`gaConfigured`) and, with it on, says what GA4 collects,
that it goes to Google, its cookies, and how to withdraw. `scripts/privacy-test.mjs` holds all of
this.

**No other banner, because nothing else needs consent.** Our own only cookie is the sign-in
session, which is strictly necessary for what the person asked for.

**A consent banner is a precondition for any third-party script, not an afterthought.**
Analytics beyond Vercel's cookieless counts, an ad or retargeting pixel, a chat widget, an
embedded video, a social button, a hosted font or script from another origin: the commit
that adds one also adds consent that blocks it until given (not a notice that it is
already running), and updates `/privacy`. Do not add the script first and the banner
"next". If that work is not wanted, the script is not wanted either.

**Rate limiting stores no IP address.** `lib/ratelimit.js` keys on a salted SHA-256 of it
and every key expires with its window (an hour at most for anything keyed on an IP). Logos
from the favicon service carry `referrerPolicy="no-referrer"`.

## Analytics and stats

**Page-level traffic lives in Vercel Analytics, not Redis.** Views, paths, referrers,
devices, countries — all of it is already collected by `<Analytics />` in
`app/layout.js`, and none of it is reimplemented here. Do not add a visit log, a
per-path page-view counter or a session table. If the question is "how many people came",
the answer is in the Vercel dashboard. The one exception is a single count per section
(`section:<id>` below), kept beside the other directory counters so /admin can read them
together, and it carries no path, referrer or identifier.

`svt:stats` holds only what Vercel cannot see, because it happens inside one client
component without a navigation:

- `tool:<id>` — a tool's detail view was opened
- `matcher:uses` — the matcher was run
- `section:<id>` — one view of a section per page load (`components/SectionView.jsx` on each
  index page; the directory and its in-place What's moving tab count through its own batch).
  Ids are a fixed list, `STAT_SECTIONS` in `lib/beacon.js`
- `recommend:reached:<screen>` — the first time a page load reaches each recommender screen.
  Completion is `recommend:runs`, counted by the run route, so the funnel's end does not
  depend on a beacon. /admin, Audience, shows the funnel and the screen losing the most

with `svt:stats:queries` keeping the last 50 matcher queries as text, capped and never
joined to a person. No email is attached even when one is known, and no session id.

Counters are incremented with `HINCRBY` against one hash rather than read-modify-
written, so two instances counting at once cannot lose each other's increments. The
browser buffers events and posts them together — on an 8-second timer and on the way
out of the tab via `sendBeacon` — so this is a write per batch, never a write per view.
`/api/stat` drops any tool id not in the catalogue, so the hash cannot be seeded with
junk fields.

## Accounts

`svt:accounts` holds `{ email, firstSeen, lastSeen }` and nothing else — no IP, no user
agent, no page history, no referrer. It is upserted in the sign-in callback, awaited
(it is one read and one write on a store we are already using) but wrapped, so a store
outage costs someone their record and never their sign-in.

The sign-in copy in `components/Account.jsx` states exactly what is kept. It is a
promise, so **if you add a field to an account record, change that sentence in the same
commit.**

## Definition of done

Work is not done until it is on `origin/main`. Every task ends the same way:
build, commit, push, then verify against `origin/main` and the live site, and
report the deployed commit hash.

A clean local tree is not the finish line. The work exists for people who are not
sitting at this machine, and until it is pushed none of them can reach it,
including Vercel, which builds what the remote has and nothing else.

**A "pushed" claim has to be backed by `git log origin/main`**, or
`git ls-remote origin refs/heads/main` for the remote's own answer. The local
branch is not evidence, and neither is `git push` printing a range: that says
what was sent, not what the remote kept. Fetch, compare the two hashes, then
report one.

This is not hypothetical. A session reported its work complete with 15 modified
files sitting uncommitted, so Vercel had nothing to build and the site served
none of it. The work was finished in every sense except the one that counts.

**A push that ships something major and visible to visitors adds its announcement in
the same commit.** A seed in `SEEDS` in `lib/announcements.js` (invariant 43): a `what`
for the editor and a `draft` in Ali's voice whose figures come from `catalogueFacts`. A
new figure gets a line in `factsText`, or the panel flags it as invented. Run `checksFor`
on it: no hype, no unsupported number, no sentence past the limit. Say in the report that
it was added. Admin-only work, internal fixes, small catalogue additions and anything not
yet visible get no seed. A feature that is live but not ready to talk about (pages that
state nothing until data is confirmed) gets a seed whose `what` says when to post it.
Nothing posts itself: the seed waits in Announcements on the Write tab for the editor.

**Every blog post gets an announcement** (the editor, 2026-11-15), written in the same commit
as the post even while it is a draft, since a post can go live from /admin with no commit of
ours. Its `url` is the post's address, so it is listed on the Blog section.
`scripts/blog-calendar-test.mjs` fails on any published post with no seed.

**The procedure, on every push, and a commit cannot skip it (2026-10-18).**

1. List what the push changes that a visitor can see: a new feature, a new section, a
   change to how something they already use works.
2. For each, look in `SEEDS` (`lib/announcements.js`). Add a seed for something new and
   major. **Update a seed the change has made wrong**: the saved-lists seed went on telling
   people to save "from its page" and linking `/lists` as their own lists for a day after
   both changed. A stored row keeps its text, so a seed already edited in production also
   needs re-pasting from the new draft; say so in the report.
3. Run `checksFor` on any draft you touched.
4. Put one line in the commit message, which `.githooks/commit-msg` requires:
   `Announcement: added seed-<id>`, `Announcement: updated seed-<id>`, or
   `Announcement: none: <why>` (admin-only, internal, small catalogue addition, not yet
   visible). The hooks are in the repository; a fresh clone runs
   `git config core.hooksPath .githooks` once. Commits made from /admin through GitHub
   (Publish, Discard, caveat edits) do not pass through the hook and need no line.
5. Say in the report what was added or updated, or why nothing was.

**The queue is ordered and holds itself.** Each seed has a `rank` (posting order; open
drafts sort by it) and may have a `hold(f)` that returns a reason not to post yet, for
something built but thin: a feature whose value is other people's content (questions,
lists, vendor media) or data not yet confirmed (comparisons, pricing, integrations). Counts
that live in the store (editor use, confirmed tools, feed entries, questions, lists, media)
come from `liveFacts()` when the tab loads, so a draft states today's figure and a hold
lifts by itself. History that does not move (the launch count, the count a week later) is
`HISTORY`, read from git. `getAnnouncements()` computes each row's checks against all of it;
do not recompute them against `catalogueFacts()` alone, which flags every live figure.

**Where the live check cannot close the loop, say so rather than implying it
did.** A draft changes nothing a visitor can reach, so an unchanged site is both
the correct outcome and exactly what a deploy that never ran would look like; the
two are indistinguishable from outside, and the response headers carry no commit
sha. Report the hash on `origin/main`, report that the site is unchanged and
serving, and name the gap. Closing it takes the Vercel dashboard or `/admin`, not
a more confident sentence.

The build gate below is the first step of this, not a separate ritual. A push of
something that does not compile is worse than no push, because the previous
deployment was working.

## Before committing

```
npm run build      # must compile

node scripts/feed-test.mjs           # the feed library and its field contract
node scripts/announce-test.mjs       # the draft prompt, the em-dash scrub, the voice examples
node scripts/feed-independence.mjs   # publishing does not apply, applying does not publish
node scripts/vendor-news-test.mjs    # a vendor email read before drafting, announced never shipped; feed edits, corrections, soft delete
node scripts/discovery-promote.mjs   # a lead becomes one suggestion, and never a public one
node scripts/ownership-test.mjs      # vacuous owners: merge, render and sweep
node scripts/updates-count.mjs       # "new since your last visit", including the first visit
node scripts/discovery-urls.mjs      # anchor capture against real markup, and the dismissed set
node scripts/discovery-settled.mjs   # one item, one place: listed, queued or declined
node scripts/housekeeping-test.mjs   # the reset clears four things and protects the snapshots
node scripts/matcher-exclusion.mjs   # noRecommend excludes from the matcher, and does nothing else
node scripts/categories-test.mjs     # one primary category plus the rest, and a page for each
node scripts/filters-test.mjs        # one Filters control, state in the URL, categories ordered by count
node scripts/search-test.mjs         # one search across every section, past events included, drafts never, every word must match
node scripts/tool-count-test.mjs [baseUrl] # one public tool count, and every surface states the same one
node scripts/dying-test.mjs          # winding down: admin-only override, back to the file removes it, the matcher sees it
node scripts/declined-test.mjs       # a dismissed or wrong finding is remembered by what it said, and not raised again
node scripts/edit-link-test.mjs      # one click from a finding to the edit form; an edit is a destination Resolve accepts
node scripts/markdown-test.mjs [baseUrl] # every content page as .md: Watch for on every entry, nothing the page hides, the four ways in
node scripts/ask-test.mjs [baseUrl]  # Ask the directory: every section, the matcher's rules, the answer checked, gaps said, every question logged
node scripts/launched-test.mjs       # launch dates: every entry has one or "unknown", sourced, worded, sorted, filtered, protected
node scripts/decisions-test.mjs      # one theme control, one hero action, three examples, no Compare on cards
node scripts/frame-test.mjs [baseUrl] # the sidebar frame: order, counts, drawer, Suspense, server HTML
node scripts/review-exclusion.mjs    # excluded reviews: shown, labelled, counted nowhere; the markers
node scripts/subscribers-test.mjs    # the subscriber list: one row per address, consent, remove, nothing logged
node scripts/events-test.mjs         # derived status, imprecise and inferred dates, the strip
node scripts/rewrite-test.mjs        # AI rewrites: protected fields dropped, logged, undoable, resolve once
node scripts/monitor-accuracy.mjs    # not observed is not removed, toggles, calibrated confidence, marked wrong
node scripts/coverage-test.mjs       # coverage per listing, feeds and page data read, vendor announcements
node scripts/media-test.mjs          # vendor media: claimant only, alt required, approved before shown, committed, link not embed
node scripts/lists-test.mjs          # saved lists: owner only, private until published, a name not an address, indexed after review
node scripts/suggestion-published-test.mjs  # a published suggestion leaves the queue, either path, interest carried once
node scripts/outreach-test.mjs       # outreach: addresses from their sites only and never in a bundle, copy default, Resend guarded
node scripts/admin-panels-test.mjs    # admin lists past ten rows are collapsed; rows with editors start closed
node scripts/override-clear-test.mjs # a file marker clears an older stored override, keeps a later one, logs both
node scripts/watch-edit-test.mjs     # the admin caveat edit: exactly watch and updated, a reason, readiness; protection unchanged for everyone else
node scripts/qa-test.mjs             # questions: signed in, vendor answers from the claims store, no address served, moderation
node scripts/rivals-test.mjs         # alternatives and head-to-heads: genuine pairs only, one URL each, confirmed differences, noindex until then
node scripts/structured-test.mjs     # attributes, pricing tiers, integrations: drafts valid, nothing public before confirm, derived price, stale rule
node scripts/owners-test.mjs         # owner references, the shared-owner pages, siblings, the monitor writing ownership
node scripts/about-test.mjs          # /about: text, formatting, links and photo editable from admin, no email or phone, reset
node scripts/ideas-test.mjs          # the ideas backlog: statuses, dropped reasons, review validation, handoff prompt, commits
node scripts/editoruse-test.mjs      # editor use: wording, admin-only, history, noRecommend, feeds no rating or pick
node scripts/interest-test.mjs       # needs a running server
AUTH_SECRET=... node scripts/engagement-test.mjs   # every section's engagement set, contact, location
node scripts/follow-test.mjs         # double opt-in, detection, one digest per person, stop links
node scripts/event-schema-test.mjs   # Event schema: organizer only with a URL, performers and offers only from recorded facts, a card per event
node scripts/feed-discovery-test.mjs # feeds: found three ways, active within a year or stale, hand values kept, a feed beats the diff
node scripts/mentions-test.mjs       # mentions: domain only, never a name, never a post body, vendor and repeat accounts marked, removal reasons
node scripts/stale-text-test.mjs     # derived date lines; prose that restates a field is flagged, never edited
node scripts/event-actions-test.mjs  # event findings: apply as a commit, rewrite, publish, resolve once, mark wrong, undo
node scripts/events-digest-test.mjs  # the monthly events digest and the event refresh: regions, chase, once a month, blocked not dead, verification
node scripts/blog-test.mjs           # links resolve, nothing copied from a listing, criteria first
node scripts/slop-scan.mjs --summary # AI patterns in every public string; read any new hit before committing
node scripts/updates-link-test.mjs   # a listing links its What's moving entries in one line and never contains them
node scripts/category-graph-test.mjs # the overlap map: under the server list, bundled, reduced motion, keyboard, hidden on phones
node scripts/blog-calendar-test.mjs  # posts publish through the GitHub path on a press, never by date; ideas take weeks; thin search data is refused
node scripts/cached-pages-test.mjs   # a cached page awaits approved, cached readers only
node scripts/sitemap-check.mjs [baseUrl] # after a deploy: every sitemap URL and its .md answers 200
node scripts/privacy-test.mjs        # /privacy names every browser key; one cookie; no IP stored; stat lists fixed
node scripts/shipping-test.mjs       # recommender feedback, blog comments, the announcement queue
node scripts/recommend-test.mjs      # the flow's questions, drafts, drivers, cost, nothing-fits, no address kept
node scripts/publish-test.mjs        # publish changes exactly two things, discard removes exactly one entry, hold commits nothing
node scripts/og-test.mjs [baseUrl]   # the share card's URL version moves with what it draws, and matches live
node scripts/contrast-test.mjs       # every text token clears 4.5:1 on every surface, both themes
node scripts/validate-jsonld.mjs     # needs a running server
node scripts/admin-smoke.mjs <cookie>
```

The four library tests need no server and no keys: they call the route handlers
directly with a plain `Request` and shim `lib/` into a temp directory, which is
how they run against the in-memory store rather than production Redis. Two of
them exist because reading the code proved the claim once and a test proves it
every time: that publishing to the feed never writes a listing, and that a
promoted discovery lead cannot escape as a community suggestion.

Then check the homepage HTML actually contains tool names, not just a loading state.

**Check `/admin` with something in the inbox, on every tab.** Run
`node scripts/admin-smoke.mjs <session cookie>`. A 200 from an empty `/admin`
proves almost nothing: `Inbox` returns early when there is nothing waiting, so
the entire populated branch is unrendered, and only the default tab
server-renders at all. That is exactly how a `ReferenceError: discovery is not
defined` shipped with a clean build and a passing curl.

**Every collection prop declares its own empty default**, in the signature, and
`app/admin/page.js` loads its sources from one named list of
`{ key, load, empty }`. It used to be three parallel lists kept in lockstep by
counting positions, which is a thing that works until somebody appends to two of
them. Most of these Redis keys postdate the first deployment, so a missing key
is the normal early state and every panel has to render its empty case rather
than throw. Do not guard an undefined variable at the point of use: an
undefined prop is a wiring bug, and a `|| []` in the render hides it.

**Check `/admin` returns 200, not just that it returns something.** It is `force-dynamic`,
so `next build` never renders it and a missing component reference compiles cleanly and
throws only at request time. That shipped a 500 to production once, and the check that
missed it read the response body without ever looking at the status code. Assert the
code:

```
curl -s -o /dev/null -w '%{http_code}\n' -H "Cookie: <admin session>" localhost:3000/admin
```

Next renames its process to `next-server` once running, so `pkill -f "next start"`
reports success without killing anything. Before verifying a build against a running
server, confirm the port is actually free — `lsof -ti:3000 | xargs kill -9` — or the
check will silently run against a stale build.

## What not to do without asking

- Add a general tool. Shopify-only is still the default and the bar: a general tool is
  listed only where an app vendor genuinely reaches for it and nothing native covers the
  job, and it carries `shopifyExclusive: false` and a `watch` saying what it does not know
  about Shopify. **Three were listed on that basis, and each names the thing the native
  tools cannot do.** ECDB and TechLeads were added on request (below). PartnerStack, because an app vendor selling to agencies and
  enterprise partners at scale outgrows a link tracker. BuiltWith, because a
  Shopify-only database structurally cannot show you a merchant who is not on Shopify
  yet, which is the migration conversation. etailinsights, because its contacts are
  attached to retail brands rather than to storefronts, which is the only thing it has
  that Store Leads and StoreCensus do not.

  **Alliances PRO was added on request on 2026-11-13, under Analytics & billing**: a CRM for
  service businesses whose Shopify Partner sync turns installs and uninstalls into merchant
  records. Its founder asked; its `watch` says it is a general CRM and that its site does not
  mention Shopify's API terms on emailing merchants.

  **TechLeads was added on request on 2026-10-18, as a store database like Store Leads**:
  technographics for 12,000+ technologies with a Shopify apps category of 155 apps, which its
  `watch` states, since that is the question this category exists to answer.

  **ECDB was added on request on 2026-10-17, as a store database like Store Leads**:
  revenue rankings for retailers on every platform, from a market data company whose
  newsletter is also listed. It went in unverified because ecdb.com did not respond, and
  its `watch` says nothing published shows it can tell which apps a store runs.

  **etailinsights is the weakest of the general tools and was added on request rather than on
  the bar.** Its own `watch` says what is wrong with it: no published price, an order
  form, and no demonstrable detection of individual Shopify apps, which is the question
  this category exists to answer. If a general tool is ever removed for not earning its
  row, it is this one. Recorded here rather than left to be rediscovered, because a
  listing added on request and a listing added on the bar look identical six months
  later.

  Wappalyzer and the mobile ASO platforms are still out. **Adding one is a decision to
  check first, and the answer has three times been yes, which is not the same as the bar
  moving.** The test is whether the row names a job nothing native does, not whether the
  tool is good.
- Add affiliate links or sponsored placement. The footer promises neither exists.
- Fabricate a social profile URL. Only link profiles published on the vendor's own site;
  otherwise leave `social` empty, and it renders nothing at all.
- Loosen `MODERATE_SUGGESTIONS`. Public unmoderated submission is the first thing spammed.
