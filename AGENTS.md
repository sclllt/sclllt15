# AGENTS.md: working on the SCLLLT15 site

Guide for AI coding agents (and people) changing this site. Read it before editing.
SCLLLT15 is the 15th Student Conference on Language, Linguistics, Literature & Translation,
Sultan Qaboos University, Muscat. The site is static: plain HTML, CSS and JavaScript, built by one
small Node script, with no frameworks and no npm dependencies.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Builds, serves `dist/` on http://localhost:8080 (next free port if busy), opens the browser, rebuilds and reloads on every change in `src/`. |
| `npm run build` | Builds once into `dist/` (`node build.mjs`). About a second. |
| `npm start` | Serves the last build, no watching. |
| `npm test` | Loads every built page in jsdom, runs its scripts, reports script errors and leftover status markers. Needs `npm install --no-save jsdom@24` once. |
| `python3 tools/check-links.py dist` | Broken links and anchors, images without alt text, classes missing from the CSS. |

Node 18 or newer.
After any change: `npm run build`, then `npm test` and the link check. All three must be clean
(`issues: 0`, `problems: 0`; the empty `data-now` and programme `data-list` lines are expected
until the programme is published; `gl-on` and `pin` are set by scripts and need no CSS rule).

## Layout of the repository

```
build.mjs            the whole build (about 120 lines; read it, it is commented)
dev.mjs              dev server: build, serve, live reload over /__reload (server-sent events)
src/pages/*.html     one file per page: a meta header, then the page's <main> content
src/partials/layout.html   the shell every page is wrapped in (head, header, menu, footer, search palette, icons)
src/data/site.json   names, email, dates, links: the single source for facts shown on the site
src/data/programme.json    the conference schedule (empty and unpublished for now)
src/assets/css/site.css    all styles, one file
src/assets/js/*.js   page scripts (see below)
src/assets/img/photos/   real photos go here, named as in PHOTOS.md (see "Photos" below)
src/assets/fonts, img, downloads   copied as they are
src/studio/          the studios: index.html is the library (/studio/), static/ the still studio, animated/ the
                     animation studio, shared/ what both use (engine, artwork, layouts, fonts, brand, photos)
PHOTOS.md            written by every build: each photo spot, its file name, what it should show, whether it is in yet
tools/               smoke test, link check and photo prep (not part of the site)
docs/                changelog, studio guide and studio credits
dist/                build output; never edit by hand, it is deleted on every build
```

## How a page is built

1. Each `src/pages/x.html` starts with one line:
   `<!--meta {"title": "...", "description": "...", "scripts": ["programme"], "bodyClass": "...", "programme": true}-->`
   Only `title` and `description` are required. `scripts` lists files in `src/assets/js` without `.js`
   (`site` is always loaded by the layout). `programme: true` inlines `programme.json` as `window.PROGRAMME`.
   `nav: "submit.html"` marks another menu item as this page's section (used by For presenters).
   `redirect: "programme.html#today"` makes the page a small forwarding stub, left out of the sitemap
   (kept for old links: `speakers.html`, `committee.html`, `live.html`).
2. The rest of the file is placed into `{{content}}` in `layout.html`.
3. `{{site.key}}` anywhere in a page or the layout is replaced from `site.json` (text-escaped).
   The build also derives date strings from `site.dates`, so dates are written once:
   `{{site.deadlineShort}}` = 12 January, `{{site.deadlineLong}}` = 12 January 2027,
   `{{site.deadlineDate}}` = Tuesday 12 January 2027, `{{site.deadlineWeekday}}` = Tuesday; the same
   for `notice` and `conference`.
   An unknown `{{...}}` left in a page stops the build with an error, which is intended.
4. The public part of `site.json` (keys not starting with `_`), plus the derived dates, is written into
   every page as `window.SITE`. Scripts read facts from there, never from hard-coded text.
5. Scripts are emitted as classic `<script defer>` tags, not modules, so `dist/index.html` also works
   opened straight from disk. The build wraps each file in `(() => { 'use strict'; ... })();`, so each
   file has its own scope; do not add `import`/`export` to them.
6. `layout.html` has a 4-second fallback that removes the `js` and `splashing` classes if `site.js`
   never ran, so content is never left hidden.

## Scripts

| File | Loaded on | Does |
| --- | --- | --- |
| `site.js` | every page | header, menu drawer, search (header button, Ctrl/Cmd+K or /; loads `search-index.js` the first time it opens), scroll reveals (`.rv`), countdown, timeline, calendar menu (.ics, Google, Outlook), motion switch, toasts. Exposes `window.SCLLLT = { toast, download, esc }` for the other scripts. |
| `hero.js` | home | WebGL letter scene (no library) inside the home page's opening screen. On arrival the letters swirl in three arms and gather into the mark (about 1.6 s, while the words rise; nothing blocks the page). Then it plays chapters by itself (voice, syntax tree, book, meaning, معنى, five fields, the mark), each with a caption in `[data-chapter]`; the `[data-shape]` buttons (Language, Linguistics...) jump to a field's shape on hover, focus or tap. The chapters and their captions are `CHAPTERS` at the top. Without WebGL, or with reduced motion, it hides the canvas. `?debug` exposes `window.__hero.go(i)`. |
| `submit.js` | call for papers | points the form button at `submitUrl`, or at the committee email until it is set |
| `programme.js` | programme | filters, search, starred agenda, .ics export, labelled demo data, and the "Today" panel (now and next on the day, thanks after). Add `?at=2027-03-16T10:30` to the address to preview any moment. |
| `presenters.js` | for presenters page | "I'm presenting" story image maker (canvas, 1080x1920 PNG) |
| `faq.js` | FAQ | search with highlights, open all, deep links |

Browser storage keys (localStorage only, nothing leaves the device): `sclllt-motion`, and one key per
tool, named in the `KEY` constant at the top of each script.

## Site structure (v7)

Header menu: About, Call for papers, Programme, Venue, FAQ. The drawer adds Home and For presenters.
- Programme holds the sessions, How the day runs, Speakers (`#speakers`) and, on the day, Today (`#today`).
- About holds the history, the team (`#team`) and contact (`#contact`).
- For presenters (`presenters.html`) holds templates, the story image maker, the hashtag and tips.
- Venue holds directions, the Google map (`#where`, an `<iframe>` with `loading="lazy"` and a link
  underneath for when it cannot load) and parking.

## Search

The search button sits in the header on every page. The build writes `dist/assets/js/search-index.js`
(`window.SEARCH_INDEX`): one entry per page, per `<section id>` with an `<h2>`, and per FAQ question,
with plain text taken from the page. `site.js` loads that file the first time search opens (or when
the button is hovered or focused) and merges it with the short hand-written list in `site.js`, which
keeps the best titles. Nothing to update by hand when a page changes; rebuild.

## Photos

Empty photo spots never show file names or wish-lists on the public page: they show a quiet "Photo to come"
panel, or nothing at all with the `quiet` attribute (the spot is still listed in `PHOTOS.md`). Photos from
Wikimedia Commons carry their credit (author, licence) as a link to the file page; see `docs/CREDITS.md`.

Write a photo spot as `<x-photo name="past-hall" ratio="21/9" want="What the photo should show"></x-photo>`
(optional `alt`, `caption`, `class`, `sizes`, and `nocredit` to hide the photo credit on that spot). The build looks for `src/assets/img/photos/past-hall.(webp|jpg|jpeg|png|avif)`.
If the file is there it becomes a real `<img>`; if not, a marked panel says "Photo to come", what is
wanted, and the file name. Every build rewrites `PHOTOS.md` with the full list. Reuse a name to show the
same photo in two places. Set `"_photoNotes": false` in `site.json` to hide the text on empty panels.

To prepare a photo (resize, crop, WebP, a smaller 800px copy for phones, credit line), run
`python3 tools/prep-photos.py source.jpg past-hall --crop L,T,R,B --credit "Photo: ..." --pos "50% 40%"`
(needs Pillow). It writes `photos/past-hall.webp`, `photos/past-hall-800.webp` and an entry in
`photos/photos.json` (size, credit, focus point). The build then gives the `<img>` a `srcset`, real
width and height, and the credit. A plain `.jpg` dropped in without the tool also works, without those extras.

## SQU lockup

Write `<x-squ></x-squ>` (optional class `light` on dark backgrounds, `big`) for the SQU crest with the
university name in Arabic and English beside it. The build turns it into the crest image
(`img/squ-crest-sm.webp`) plus live text, so the name stays sharp at any size. The full crest
(`img/squ-crest.webp`, 480x600) is used on the home splash.

## Type

**Now: Noto Sans for everything Latin (and IPA), Noto Sans Arabic for everything Arabic**, both self-hosted
under the SIL Open Font License (`noto-sans*.woff2`, `noto-sans-arabic.woff2`, `OFL-noto.txt`). `--body`, `--head`,
`--display`, `--arabic` and `--ar-display` all point at them. The notes below describe the earlier faces.

Two families, both self-hosted under the SIL Open Font License (licences in `assets/fonts`):
- **Readex Pro** (`--head`, also `--sans` and `--arabic`): headings, labels, menus, buttons, forms,
  captions, and every Arabic word. One family covers Latin and Arabic, so both scripts match.
- **Google Sans** (`--body`): reading text (the body default), captions and notes, italic accents
  inside headings (`.it`, `em`), and large figures (countdown, dates, numbers), set in tabular
  figures. It has a true italic. Its IPA set is small (ə ð ŋ æ ɔ ɛ); other symbols fall back to the
  system font.
Readex Pro has no italic: put italic words in `.it` or `em` so they use Google Sans italic, never
fake-slanted Readex. Google Sans only goes from 400 to 700, so never ask it for a lighter weight.
Body is 17px/1.62 (16.5px on phones).

## Identity (version 13)

Warm paper (`--pale` #F5F1E8, `--paper2`, `--stone`) replaced the icy blue-grey; navy stays for the home
opening, the closing call and the footer. Headings and big figures are in **Fraunces** (`--display`), Arabic
display lines in **Amiri** (`--ar-display`), both OFL in `assets/fonts`. One Omani motif, the stepped
battlements of forts (`--shurfa`), runs along the foot of every inner page heading; the rings, the tri-rule
and the gold diamonds are retired. Kickers are small gold capitals. Unconfirmed facts stay out of the page:
say what is coming in a calm sentence (`.quiet-note`) and keep notes for the committee in HTML comments.
The splash and the pinned scroll story are gone; the logo always simply goes home.

Earlier identity notes, for reference:


Navy and blues are the conference's; gold (`--gold`, `--gold-ink` for text on light) is SQU's and is
used sparingly: rules, the diamond in the mark, small accents. Each inner page header draws the SCLLLT
mark (outline, then fill) over faint rings; section heads grow a short rule. Keep new motion in that
family: slow, eased, drawn lines, no bouncing.

## Design studio (/studio/)

- Source: `src/studio/` (static, no packages), copied to `dist/studio/` unwrapped. `/studio/` is the library of every project (both kinds, kept in the browser's IndexedDB, with backups as `.sclllt.json`); `/studio/static/` is the still studio and `/studio/animated/` the animation studio; both load `shared/`. The build writes `shared/js/site-data.js` (from `site.json` and `programme.json`) and `shared/js/photos.js` (from `shared/photos/photos.json`), so neither exists in `src/`. `/animation-studio/` redirects.
- Projects: one IndexedDB store (`scllt15-studio` / `designs`), records with `kind: 'static' | 'animated'`; studios open `?id=` and start fresh with `?new`. People's own music goes in the `media` store. `shared/js/ui.js`: dialogs close on an outside click unless busy or holding typed words; long press acts as right-click.
- Photos: `shared/photos/` (22 from Wikimedia Commons, credits in `photos.json`), used as assets `photo:<name>`. Music: `animated/music/` (23 CC0 tracks from FreePD, `catalog.json` with tempo and first beat). Sound effects: `animated/sfx/` (CC0, Kenney and artisticdude). See `docs/CREDITS.md`.
- Linked only from the footer ("Design studio", `rel=nofollow`, in `src/partials/layout.html`). Keep it out of the main menu, search and the sitemap, and never add it to robots.txt. `src/studio/index.html` carries the noindex meta.
- The header logo (site.js) opens `index.html?splash=1`, which replays the opening; with `.reduced` the inline script adds `splash-calm` and home.js plays a fade-only version.
- Scripts load in order: `vendor/qrcode.js`, `site-data.js`, `assets.js`, `engine.js`, `art.js`, `templates.js`, `io.js`, `ideas.js`, `studio.js`. Templates live in `templates.js`, artwork generators in `art.js`, the idea generator (colours, type, layouts, artwork, bold mixes, ideas near a pick, numbered sets) in `ideas.js`.
- `src/studio/brand/` holds the brand drawer's files (SCLLLT mark in four colours and its three pieces as SVG, the SQU crest at 1024 and 2048 px). The drawer can download them all as one ZIP with a README of colours and fonts.
- Touch: one finger on empty space pans, two fingers pinch (zoom wins once the distance changes by 24 px, pan once the midpoint moves 16 px), a long press opens the same menu as a right-click. The menu ignores the lifting finger's click so it does not close at once. Check phone, iPad and laptop after any change to `studio.js` pointer code.
- It reads `name`, `fullName`, `department`, `university`, `college`, `email`, `siteUrl`, `hashtag` and `dates` from `site.json`; renaming one of these keys breaks the studio.
- Font licences: `src/studio/shared/fonts/licences/`; credits: `docs/STUDIO-CREDITS.md` and `docs/CREDITS.md`; how to use it: `docs/STUDIO-README.md`.

## Animation studio (/studio/animated/)

- Source: `src/studio/animated/`. It loads the shared scripts and fonts from `../shared/`, so renaming those files or the `SCL` API breaks it.
- Same rules as the studio: linked only from the studio's header ("Motion"), noindex, not in menus, search or the sitemap.
- A wizard writes each video from a purpose and a feel; `gl.js` (WebGL2 backgrounds, transitions, glow), `kinetic.js` (words and shapes), `render.js` (timeline and frames), `audio.js` (the music library and the bar-by-bar remix), `director.js` (purposes, feels, scripts), `app.js` (wizard and editor), `export.js` + `mp4.js` (MP4). `motion.js` is the first engine, kept for old projects. See `docs/ANIMATION-STUDIO.md`.
- No libraries, no synthesised music. The music is real recordings (CC BY or CC0, credited in `docs/STUDIO-CREDITS.md`), each with a map from `tools/music/analyze.py`; add tracks through `tools/music/manifest.json`. Scripts must not invent facts (numbers, names): use the site's facts or neutral words.

## Common changes

- **A fact (date, email, name, link):** edit `src/data/site.json` only. Dates live in `site.dates`
  as ISO `YYYY-MM-DD`; every page and script picks them up.
- **The schedule:** fill `src/data/programme.json` (the `_howTo` key shows the shape), set
  `"published": true`. The programme page and its Today panel switch from the demo automatically.
- **Add a page:** create `src/pages/name.html` with the meta line; add it to `NAV` (header) and/or
  `DRAWER` (menu) in `build.mjs`; add a row to the search palette list in `site.js` (search for
  `'about.html'` to find it); run the build and both checks.
- **A new script:** add `src/assets/js/name.js`, list `"name"` in the page's meta `scripts`. Start the
  file with a one-line comment saying what it does. Use helpers from `window.SCLLLT`; read facts
  from `window.SITE`.

## Conventions

- No dependencies, no build tools beyond `build.mjs`, no CDNs. Fonts are self-hosted in `assets/fonts`.
- Styles go in `site.css`, never in `style=""` attributes or script templates. Colours come from the
  custom properties in `:root` (`--deep`, `--navy`, `--mid`, `--sky`, `--pale`, `--mist`, `--ink`, ...).
- Spacing utilities: `.mt-1`..`.mt-4` and `.mb-1`..`.mb-4` = 8, 16, 24, 32 px. Use them instead of
  one-off margins.
- Design: calm and editorial. Do not add status dots, pulsing or blinking badges, "live" chips,
  tickers, noise textures, gradient text or emoji. `npm test` flags most of these.
- Anything not yet confirmed stays visibly marked with the yellow `.ph-note` box
  (`<p class="ph-note">...<b>To fill in.</b> ...</p>`). Do not invent names, dates, rooms or links.
- Accessibility: every image has `alt`, icon-only buttons have `aria-label`, motion respects
  `prefers-reduced-motion` and the site's own motion switch, focus outlines stay visible.
- Escape anything that comes from data before putting it in HTML (`esc()` from `window.SCLLLT`).
- Keep comments short and about why, not what.

## Still placeholders (do not fill without the committee)

- `siteUrl` and `submitUrl` in `site.json` are empty (no live address or form yet).
- The Instagram handle `sclllt.engl` is unconfirmed.
- Photos still wanted: see `PHOTOS.md` (committee group, keynote portraits, invited speakers).
- Speakers, committee names, and the programme itself.

## Ideas not built yet

`SCLLLT15_website_guide.pdf` (delivered alongside this code) describes possible additions: paper
voting, certificates, registration and check-in, live questions with upvotes and a moderator view,
feedback, and more. Most need a small backend or form service and a privacy notice; none exist in
this code.
