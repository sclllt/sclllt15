# Open Sans, calmer type, a smoother translation scene, and a still-only studio (December 2026)

- **Type:** Open Sans for all Latin text, Noto Sans Arabic for Arabic (subset, 135 KB instead of 166 KB),
  Rakkas only in the home animation. Fraunces, Amiri, Google Sans, Readex and the Latin Noto files are gone.
- **No italics, no accent-coloured words** inside headings or sentences; only SCLLLT / 15 keeps two colours.
- **Home animation, language → لغة:** each letter follows one smooth curve through the brass ring (English leaves
  left to right, Arabic lands right to left, with a glint as each letter lands); no more blink or ring pop.
- **Motion:** the page title glides between pages (View Transitions), reveals are scroll-driven in CSS where
  supported, countdown digits roll, the battlements build in from the left. All of it stops for reduced motion.
- **Lighter pages:** the skyline SVG is written with H/V runs (home page HTML 81 KB → 59 KB); the hero and closing
  photos are recompressed at 1600 px (a 184 KB tower photo now loads as 71 KB) and shown more strongly.
- **Studio:** the motion studio is retired (kept outside the repository as `SCLLLT15-motion-studio.zip`); the
  library is still-only, with a layout picker by category. Old addresses redirect to it.
- **Launch:** `docs/TODO-LAUNCH-SEO.md` lists what to do for the live address, sitemap and Search Console.

# A new motion studio: a wizard, real music remixed to the picture, and the GPU (December 2026)

- **Wizard:** what the video is for (ten purposes), shape and length, words and photos (already
  written from the conference's facts), and a feel (Epic, Uplifting, Omani heritage, Energetic, Calm).
  It writes the scenes and plays the finished video in a few seconds. **Remix** draws a new take.
- **Music:** the FreePD edits are gone. 39 real tracks (Kevin MacLeod, Alexander Nakarada, OpenGameArt
  composers; CC BY and CC0), each mapped offline for beats, bars, energy and seamless joins
  (`tools/music/analyze.py`). Every scene lasts whole bars; the track is remixed bar by bar to the
  video's length, rises to the scene marked as the climax, lands on it with a reversed swell and an
  impact, and ends on its own ending. Your own music is mapped the same way in the browser.
- **Picture:** WebGL2 backgrounds (swirl, gold galaxy, silk, light rays, ink, aurora, dunes, a tunnel of
  eight-point stars, breathing photos), shader transitions (swirl, liquid, gold burn, zoom punch, whip
  pan, ripple, star iris, kaleidoscope, glitch, flash), glow, grain and a punch on the beat. Kinetic
  type: letters that swirl or assemble, words that punch in on the beat, one word at a time, trailer
  titles, a gold sweep, a typewriter.
- **Editor:** a dark editor with scene thumbnails, a timeline over the waveform with bars, joins and the
  climax, and Scene / Look / Music panels; projects made with the first motion studio still open.

# Studio from version 12, and a tidier repository (December 2026)

Only the design studio was taken from version 12. The site stays on its own line, which already had
extensionless page links and the live `siteUrl`.

- **Studio v12:** Ideas drawer (V; Shift+V for a new set; numbered sets; starred ideas), right-click
  and long-press menus, a Brand drawer (the SCLLLT mark in four colours and its three pieces, the SQU
  crest at 1024 and 2048 px, ZIP download), the hand tool (H), history and saved versions. See
  `docs/STUDIO-README.md`.
- **The studio moved from `/tools/` to `/studio/`.** The footer link follows it, and `/studio` without
  the last slash still redirects.
- **Repository:** the changelog and the studio guide and credits moved to `docs/`. `run-dev.bat`
  and `run-dev.sh` were removed (use `npm run dev`), along with the stale hand-kept
  `src/studio/js/site-data.js`, which the build writes. `tools/check-links.py` now reads files as
  UTF-8, so it also runs on Windows.

---

# SCLLLT15 website, version 11

Start with `README.md`. Unzip into a new, empty folder, not over an older copy.

## The design studio at /tools/

Version 11 is version 10 with the conference design studio added, the logo replaying the opening, and a pass for tablets.

- **Where:** run `run-dev.bat` (or `npm run dev`) and open `http://localhost:8080/tools/`. Typing `/tools` without the last slash also works. On the real website it is `yoursite/tools/`.
- **What it is:** a small design tool for the conference, with 92 layouts in 17 kinds (posters, Instagram posts, Stories, banners, countdowns, speaker and presenter cards, slides, signs, badges, table tents, certificates, programme sheets and more), 12 colour themes, 12 type pairings with an Arabic font each, and English, Arabic or both. It downloads PNG, JPG or print-ready PDF. Photos you add stay in your browser.
- **Conference facts come from the site:** the name, date, deadline, department, email and hashtag are filled in from `src/data/site.json` on every build, so a change there reaches the studio as well.
- **How people find it:** a quiet "Design studio" link in the footer, beside "Search the site". It is not in the main menu, the site search or the sitemap, and its page tells search engines not to list it (the footer link carries `nofollow` too). It is not listed in robots.txt, because that file is public. Anyone can open it from the footer, so treat it as open, not locked.
- **Easier to use (second version of the studio):** it opens in light mode (a sun and moon button switches to dark and remembers it); a start screen picks the kind of thing you need or a recent design; Ctrl+K finds any layout, size, theme, font pairing or action; a short guide walks through the first design; **Check** looks a design over before it goes out (words too small or off the page, colours too close, sample words left in, empty photo frames) and most notes have a **Fix it** button; picking and moving several things at once; zoom and pan with the mouse, trackpad, or fingers on an iPad. Its own guide is `STUDIO-README.md`.
- **Where it lives in the code:** `src/studio/` (copied to `dist/tools/` by `build.mjs`, its scripts left as they are). The fonts' licences are in `src/studio/fonts/licences/`, the credits are in `STUDIO-CREDITS.md`, and its own guide is `STUDIO-README.md`.

## The logo plays the opening again

Click or tap the SCLLLT15 logo at the top left, on any page, and the home page opens with the full opening playing again (crest, the name spelt out, the letters landing in the heading). It can be skipped the same ways as before. With reduced motion (the system setting, or "Pause animations"), the logo plays a calm version that only fades: the crest and names, then the spelt-out name, then the page, with nothing moving. A click with Ctrl or Cmd, or opening the logo in a new tab, opens the home page as usual. The address is tidied straight away, so reloading the page afterwards doesn't play it again.

## Tablets (iPad)

- **Menu:** the full menu now shows from 961px wide, so an iPad on its side (1024px and wider) gets the real menu instead of the menu button. Upright iPads (768 to 834px) keep the menu button, because the five links and the Submit button don't fit in one row there.
- **Home page, iPad held upright:** the moving mark already sat at the top of the screen on any screen taller than wide, but the page heading was still laid out for a laptop and could cross it. Upright tablets now get the same arrangement as phones: the mark at the top, the heading and buttons low on the screen. The heading is larger than on a phone (up to 150px), and the buttons keep their own width instead of stretching.
- **Footer:** the "Design studio" link sits with the other small links and wraps onto its own line on narrow screens.
- Checked, by working through the layout rules at 768, 810, 820, 834, 1024, 1180 and 1366px: the opening (its text is sized by both the screen's width and height, so it fits all of these), the home story, the inner page headings, the grids and the footer. Nothing else needed changing.

### Checks

The logo replay and its calm version were run by script: both play to the end, leave the page in its normal state, and tidy the address. The site builds, `npm test` passes, the link check finds no problems, and the search test passes. With the dev server running, `/tools` redirects to `/tools/`, the page and all 9 of its scripts and styles load, and all 29 fonts it uses load. The footer link opens it. A test load of the page starts the studio with its 92 layouts and the conference facts. I could not check how it looks in a real browser here, so please open `/tools/` once on your laptop.

# Version 10

Start with `README.md`. Unzip into a new, empty folder, not over an older copy.

## A new opening

The opening splash was rebuilt from scratch. It now tells what SCLLLT is, and it hands over into the page instead of covering it and lifting away.

1. **The university.** The SQU crest rises inside a gold ring that draws itself round it. Under it are the university's name in Arabic and English, then the college and the department.
2. **The name, spelt out.** S, C, L, L, L and T rise one after another down the middle of the screen, and each one opens into its word: **S**tudent, **C**onference, **L**anguage, **L**inguistics, **L**iterature, **T**ranslation. Behind them, the letters of the home scene (Latin, Arabic and IPA) circle the edges of the screen in three arms, one for each piece of the SCLLLT mark. A small line underneath reads "The fifteenth edition · 16 March 2027".
3. **Into the page.** The words fold back into their capitals. The six capitals fly and grow into the big SCLLLT heading of the home page and become it, with no cut. At the same moment, the three arms gather into the three pieces of the mark. Then the 15, the tag line and the buttons rise in, and the header fades in.

- **How long:** the first visit in a browser gets the full intro, about 6 seconds. Later visits get a short one, about 2.5 seconds: just the six capitals rising and flying into place. Opening the home page again in the same tab, following a link to a section (such as `index.html#dates`), reduced motion, or `?splash=0` skips it.
- **Skipping:** the "Skip intro" button, a click or tap anywhere, a scroll, or Escape, Enter or Space. Skipping fades the splash out at once and the page comes in as usual.
- **Phones:** the stack of words is sized to the screen (it fits a 360px wide phone), the skip button sits at the bottom centre, and the capitals fly to the heading at the bottom of the hero, where it sits on phones. Only transform and opacity are animated, so it stays smooth.

## The home story, rewritten

The scroll story keeps its eight steps and the shapes the letters make, but now follows the five fields one by one:

1. "Every idea starts *unspoken.*"
2. "Language gives it a *voice.*" Sounds become words, and words become sentences someone can answer.
3. "Linguistics finds its *pattern.*" Phonology, syntax, discourse: the order beneath every sentence.
4. "Literature makes it a *story.*" Poems, novels and plays, read closely and written anew.
5. "Translation carries it *across.*" From one language, and one culture, to another. (The letters turn "meaning" into "معنى".)
6. "Many fields. *One conversation.*" Language · Linguistics · Literature · Translation · English education
7. "This is SCLLLT*15*." Where ideas become language.

- Each line's words now rise one after another as it comes in, then the small note and the buttons follow. Lines leave together, quickly.
- Without JavaScript, or with WebGL off, all the lines show as a plain list, as before. Reduced motion shows them without movement.

## Removed

- The old splash: the crest sliding sideways, the divider line, the small mark and the rings behind it.

## Checked

- By script, not by eye in a browser. The splash was run in jsdom with a stand-in for the browser's animation engine, in three ways (first visit, later visit, skipped). Each time it ended with the splash gone, the heading showing and no errors, and the six capitals were each given a flight onto their letter of the heading. Link check 0 problems, every page runs with no errors today and on conference day, site search works, and every character is covered by the two fonts.
- Not checked: how it looks and feels in a real browser and on a real phone. Please open the home page once on a laptop and once on a phone. To see the full intro again, open it in a private window. The short one shows in a new tab.

# SCLLLT15 website, version 9

Start with `README.md`. Unzip into a new, empty folder, not over an older copy.

## Google Sans for reading text

- **Body text, captions, notes and italic accents: Google Sans.** Google released it under the SIL Open Font License in 2025, so it is free to use and to host with the site (the licence is in `assets/fonts/OFL-google-sans.txt`). It has a true italic, so the tag line "Where ideas become language.", the *15* in SCLLLT 15 and the italic words in headings use real Google Sans italic, not a slanted copy.
- Readex Pro stays for headings, menus, buttons, labels and all Arabic.
- Retuned for a sans body: body text 17px (16.5px on phones), lede text a little smaller, italic accents at a medium weight, and large numbers (countdown, dates, times) set in even-width figures so they don't shift as they change.
- The home page letter animation and the story image maker on For presenters use Google Sans too.
- **Removed:** Source Serif 4 (three files) and Noto Serif (the IPA fill-in). The fonts the site downloads are now about 200 KB in total, roughly half of version 8.

## Calmer, smoother animation

- Nothing blurs in any more. Section reveals, the home story lines and photos now rise a short way and fade, with one long, soft ease.
- The opening splash: the SCLLLT mark pieces and letters slide into place without rotating or overshooting, the crest scales in gently, and the shine that swept across the crest is gone.
- The home story section needs less scrolling (each line takes about half a screen, not three quarters).
- Photos open with a smaller, slower wipe.
- Page-to-page cross-fades, the Pause motion button and the system "reduce motion" setting all work as before.

## Simpler to use

- **One clear way to take part:** every main button now says "Submit an abstract" and goes straight to How to submit (home page hero, the story section, the closing call, and the Programme page). It used to be four different labels.
- **Call for papers page reordered:** How to submit comes first, then Key dates, What you can submit and Themes. The sub-menu follows the same order.
- **Programme page:** the "Preview how it will work" demo button is hidden from visitors. The committee can still see the demo at `programme.html#example`.
- **Home page venue button** now reads "Directions and map".
- **Header search** no longer shows the "Ctrl K" hint, which meant nothing to most visitors (the shortcut still works).

## Design polish

- Lists, captions and notes now break their lines evenly, so no line ends with a single word left alone.
- Links inside paragraphs show a soft underline that becomes solid on hover.
- Long email addresses and links wrap instead of running off the screen on phones.

## The design studio at /tools

- The private design studio is being built separately. It will be added at `/tools`, with no link in the menus and hidden from search engines, once it is ready.

## Checked

- By script, not by eye in a browser: all scripts load, link check 0 problems, every page runs with no errors today and on conference day, site search works, and every character on the site is covered by Readex Pro or Google Sans. No status markers, no leftover references to the old fonts.

# SCLLLT15 website, version 8

Start with `README.md`. Unzip into a new, empty folder, not over an older copy.

## New type pairing

- **Headings, menus, buttons and labels: Readex Pro.** Calm, open and very legible, and it covers Arabic and English in one family, so the university name and the Arabic words now match the English around them.
- **Reading text: Source Serif 4.** A text serif drawn for long reading on screen, with true italics and proper figures. It gives paragraphs an academic, printed feel next to the clean headings. Italic words in headings (like *presenters* or the *15* in SCLLLT 15) are set in the serif italic as an accent.
- Sizes, weights, line spacing and letter spacing retuned for both: body text is 18px on laptops and 17px on phones, headings are a little smaller and tighter, and labels and captions use Readex Pro so small text stays crisp.
- The story image maker on For presenters and the home page letter animation use the new fonts too.

## Removed

- Inter (the old body font) and Amiri (the old Arabic font). Readex Pro covers both jobs, and the total font download stays about the same.

## Checked

- By script in jsdom, not by eye in a browser: no script errors, no status markers, link check 0 problems. Every character used on the site was checked against the new fonts; only the arrow keys and the Mac key symbol in the search box fall back to the system font.

# SCLLLT15 website, version 7

Start with `README.md`. Unzip into a new, empty folder, not over an older copy.

## Removed

- **Day-of checklist** on the Venue page, with its script (`venue.js`), its link in the Venue sub-menu, and the "Day-of checklist" link in the footer.
- **Abstract checker** and the **"which category fits me" path finder** on the Call for papers page, with their sub-menu links and the FAQ and footer links that pointed to them.
- **The "What can I submit?" chooser** on the home page. The three kinds of work are now a plain three-column list with a "How to submit" button.
- **The drawn venue sketch**, replaced by the real Google map.
- **The old SQU logo images** (`squ-lockup.png`, `squ-lockup-white.png`).
- **The "Check my abstract" button** in the home page's closing call, now "Questions" (to the FAQ).

## Added and changed

- **Search button in the header** on every page, on phones too (icon only on small screens). It now searches the full text of every page, section and FAQ answer, and shows the matching line.
- **Real photos:** four from SCLLLT 14 (the hall, a student panel, the posters, the courtyard), cropped from the college's posts and credited "Photo: College of Arts and Social Sciences, SQU", and the CASS entrance on the home and Venue pages. Each comes as WebP in a full size and an 800px size for phones.
- **New SQU crest** from the high-resolution file, with the university name as live text beside it (sharp at any size). It is on the splash, in the footer, on About and in the home closing call.
- **Google map** of the College of Arts and Social Sciences on the Venue page. It loads only when scrolled to, and has a link to Google Maps underneath.
- **SCLLLT 13 date:** 26 February 2025.
- **Department name** is now "Department of English and Translation" everywhere (from `site.json`).
- `tools/prep-photos.py` prepares a new photo (crop, resize, WebP, credit). `PHOTOS.md` lists the 4 photos still wanted.

## Checked

- By script in jsdom, not by eye in a browser: no script errors and no status markers on any page, today and on the conference morning. Search tested with sample words. Link check: 0 problems. The map itself could not load here (no internet in the build machine), so it was checked as code only.

# SCLLLT15 website, version 6

Start with `README.md`. Unzip into a new, empty folder, not over an older copy.

## Simpler to find your way

- **Five items in the menu:** About, Call for papers, Programme, Venue, FAQ. The drawer adds Home and For presenters.
- **Speakers and "On the day" now live on the Programme page.** Programme has three parts (Sessions, How the day runs, Speakers) and, on the conference day only, a Today panel at the top with what is on now and next.
- **Committee moved into About**, as "The team", next to the history and contact.
- **Presenter toolkit is now "For presenters"**, kept whole (templates, story image maker, tips) and joined by the hashtag and story stickers. It sits under Call for papers in the menu.
- **Home is shorter.** "How the day runs" moved to Programme. "Past editions" became "Fourteen editions so far": three photos and a short line of past dates.
- Old addresses (`speakers.html`, `committee.html`, `live.html`) still work and forward to the new place.

## Photos

Eight photo spots, each a marked panel until the real photo is added. `PHOTOS.md` lists them: the file name, what the photo should show and its shape. Save a photo with that name in `src/assets/img/photos/` and the next build uses it.

## Identity and motion

- **SQU gold** joins the conference navy and blues, used sparingly: a diamond in the mark, the rule over each section head, the current edition, the Today label.
- **Every inner page header draws the SCLLLT mark:** the outline traces in, then fills, over faint rings.
- Section heads grow a short rule as they come into view; photos open with a soft wipe; the closing call to action has slow rings.
- The home scroll story is about a quarter shorter, so it reads without dragging.
- All motion still stops with the Pause button or the system's reduce motion setting.

## Fixes and tidying

- Email and Instagram written in pages now come from `site.json`, like the dates. Weekdays too (`{{site.deadlineWeekday}}`).
- The last inline styles in pages moved into `site.css`.
- Removed CSS left over from the old live page and past editions block.

## Checked

- By script in jsdom, not by eye in a browser: no script errors and no status markers on any page, today and on the conference morning. The Today panel was tested before, during and after the day with a sample programme. Link check: 0 problems.

# SCLLLT15 website, version 5

Start with `README.md`. Unzip into a new, empty folder, not over an older copy.

## New

- `AGENTS.md`, with a short `CLAUDE.md` that points to it: how the build works, the commands, where content and data live, the conventions, and the steps for adding a page. Written for AI coding agents and developers.
- `npm test` loads every built page, runs its scripts and reports errors or leftover status markers (it needs `npm install --no-save jsdom@24` once). `tools/check-links.py` checks links, alt text and missing styles.
- `SCLLLT15_website_guide.pdf` (delivered with the zip): every page and feature explained, plus ideas for later. The ideas are not built.

## Changed

- **Dates are written once.** Every date shown on a page now comes from `src/data/site.json` through `{{site.deadlineDate}}`, `{{site.conferenceShort}}` and similar. Scripts read the same values from `window.SITE`. Before, 29 copies of the dates were typed into pages and scripts.
- **No styles inside scripts.** Colours and spacing that the page scripts wrote into `style=""` attributes moved into `site.css`.
- **Quieter "On now" label** in the programme: dark instead of green, in line with the calmer design.
- **Less code:** unused helpers dropped from `window.SCLLLT`, which now holds only `toast`, `download` and `esc`.

## Checked

- All 11 pages run without script errors and with no status markers, both today and on the conference morning (by script in jsdom, not by eye in a browser). Link check: 0 problems.
- Apart from the dates now coming from one place, the built pages read the same as version 4.

# Version 4

Start with `README.md`: double-click `run-dev.bat` (Windows) or run `npm run dev`. Unzip into a new, empty folder, not over an older copy.

## Why the old site was still showing

The first version of the site, from the main chat, had a `package.json` with `npm run dev`. Versions 2 and 3 didn't. So running `npm run dev` in that old folder built and served the first version, with its live dots. Version 4 has its own `npm run dev`. The private preview link was serving version 3; it now serves version 4.

## New: run it with one click

- `run-dev.bat` (Windows) and `run-dev.sh` (Mac, Linux) build the site, open the browser and reload the page whenever a file in `src/` is saved.
- `npm run dev`, `npm run build` and `npm start` work the same way. No packages to install.
- The local server never caches, so the browser always shows the latest build. If port 8080 is taken, it moves to the next free port.

## Fixed

- **Pages stayed blank when opened straight from disk.** The scripts loaded as JavaScript modules, which browsers block on `file://` addresses. On the home page the intro screen then never went away, and on every page the sections that fade in stayed invisible. Scripts now load as ordinary deferred scripts, each in its own scope. If a script ever fails to load, the page shows everything after four seconds anyway.
- **Remaining dots and markers removed:**
  - the column of dots on the right of the home page's scrolling story
  - the "3 / 8" step counter in its corner
  - the "Today" dot on the timeline; the filled line now shows how far along we are, with thin ticks for the three dates
  - the green "on now" highlight in the programme, now in the site's own blue
- **Ring patterns** removed from the top of every inner page, the "On the day" page and the closing band on the home page. The home page's opening scene keeps them, since they belong to the letter animation.
- **Spacing:** 76 one-off gaps written into the pages (4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28 and 34 px) now use one scale of 8, 16, 24 and 32 px, so related items sit at the same distances on every page.
- **"On the day" page:** its layout moved out of the page into the stylesheet.

## How the dots were confirmed gone

- Searched the source, the built site and the zip for dot, pulse, blink, badge, chip, pill, status, ticker and "today" markers in the HTML, CSS and scripts. None are left.
- Ran every page's scripts in a simulated browser (jsdom), for today, the day after the abstract deadline, conference morning and the week after. No script errors, no marker elements created, the intro screen clears, and every fade-in section shows.
- Checked that the files the preview serves match the version 4 build, file by file.

## Still not checked

There is no real browser here, so the letter animation, scrolling and layout at phone and laptop widths still need one look on your side. `run-dev.bat` makes that a double-click.

---

# Version 3

Same setup as before: `dist/` is the finished site, and `node build.mjs` rebuilds it from `src/` (Node 18 or newer, no packages). Version 2 is still in `SCLLLT15_website_v2.zip`, unchanged.

## The header no longer jitters

**Cause.** The header slid away when you scrolled down and came back when you scrolled up. It decided that on every scroll event using a 4-pixel threshold. A trackpad or phone flick sends many small, uneven scroll steps, so the header kept flipping between hidden and shown, each time with a half-second slide. On top of that, its frosted-glass blur sat over the moving letter animation, which forced the browser to repaint it constantly.

**Fix.**
- The header now stays put. It doesn't hide on scroll.
- It turns solid once you pass 64 px and turns clear again only near the top (16 px). The gap between those two points stops it flickering at the boundary.
- The check runs at most once per frame.
- The header has an opaque background and no blur. Only its colour and shadow change, and nothing in it moves.
- Two other scroll handlers were reading layout on every event. They now measure once and update once per frame.

## Markers that made the site read as machine-made

These came from patterns that designers and open-source "AI slop" checklists flag again and again (sources below). Removed:

- Pulsing "live" dots, status pills and the "On now" badge. The live page is now called "On the day".
- Small labels above every heading ("About SCLLLT", "Call for papers") and numbered section labels (01, 02 …). Headings now say plainly what the section is, for example "What you can submit", "How the day runs", "Key dates".
- The scrolling ticker band of the five themes.
- Paper-grain texture, floating letters behind page titles, and spinning rings on the page headers.
- Round icon tiles above card headings (venue, committee, submit pages).
- The seconds digit in the countdowns. Days, hours and minutes are enough, and nothing ticks every second.
- The reading-progress line under the header, the scroll-down cue on the home page and the "You are here" badge on past editions.
- The giant outlined SCLLLT15 at the bottom of the footer.
- Word-by-word headline reveals, the numbered menu items, and the search button in the header. Search still opens with Ctrl/⌘ K or "/", and a plain "Search the site" link sits in the footer.
- The home hero's chips became one plain sentence: "Abstracts close on 12 January 2027, in N days." It counts days in Muscat time.

## Alignment and layout fixes

- The header's content was wider than the page (1400 px against 1240 px), so the logo and menu didn't line up with the text below. They now share one column.
- The timeline's date dots didn't sit over their dates. They are now centred over each date, and the "today" marker moves between them in proportion. It no longer runs off the edge near the start or end. On phones the timeline becomes a simple list.
- Narrowed sections (FAQ, the "Which category fits" helper) were centred while everything else starts at the left. They now share the left edge.
- The day plan's icons overlapped headings on some widths, and its first column was indented. Fixed.
- The countdown grid, the live page's big count and the theme list were re-spaced for three columns and plainer numbers.
- The closing call to action on the home page is smaller and wraps cleanly, with "12 January" kept on one line.
- On phones, the letter animation no longer jumps when the browser's address bar slides in or out.

## Smaller refinements

- Theme list: no tilt or colour sweep on hover; the line just changes colour.
- Step lists use plain "1." numbers.
- Sticker previews lift a little on hover instead of tilting.
- Leftover styles for removed pieces were taken out of the stylesheet.

## Left as it was

- **Department name** still reads "Department of English Language and Literature" until you confirm it. It is the `department` field in `src/data/site.json`.
- The Instagram handle, the empty `siteUrl` and the marked placeholders from version 2 are unchanged.

## Checks run

- The site builds, all scripts parse, and every link, anchor and image on the 11 pages checks out.
- The timeline maths was tested for dates before, between and after the key dates.

## Not checked

There is still no browser in this environment, so I couldn't take screenshots, watch the header while scrolling, run the letter animation or read the browser console. Please scroll through the site once on a phone and a laptop before sharing it.

## Sources consulted

- pixelslop, "ai-slop-patterns" checklist (GitHub, via jsDelivr)
- "Impeccable: 59 tells" write-up on AI-looking interfaces
- The ux-skill wiki on GitHub
- Utsubo and 925 Studios articles on generic AI web design
- Chrome for Developers, "Building a shrinking header": animate only transform and opacity, never layout

---

# Version 2

The site is static. `dist/` is the finished site: open `dist/index.html` or copy the folder to any web host.
To rebuild after editing anything in `src/`, run `node build.mjs` (Node 18 or newer, no packages needed).

## Please confirm before publishing

1. **Department name.** The site now says "Department of English Language and Literature". The first version said "English Language and Translation". I changed it because the university's news page on SCLLLT 12 uses "Literature". It is one field, `department` in `src/data/site.json`, if it needs to go back.
2. **Instagram handle** `sclllt.engl` has not been checked.
3. **Live address.** `siteUrl` in `src/data/site.json` is empty, so search engines are asked not to index the site and no sitemap is made. Set it to the real address before going live.
4. **Placeholders still marked on the pages** (pencil notes): committee names and roles, the submission form link, the SCLLLT 13 date, and the programme, which is a clearly labelled example until the real one exists. Nothing was made up.

## What was wrong and is now fixed

- **Build script crashed.** Two invisible line-break characters broke a regular expression in `build.mjs`. Fixed.
- **Broken download.** The Presenters page linked a slide template that was missing from the folder. Added.
- **Heavy home page.** The letter animation loaded a 490 KB 3D library. It is rewritten in plain WebGL (about 21 KB), with the same shapes and stages. It now copes with the graphics context being lost, stops cleanly, ignores finger drags on phones, and frames the mark properly on tall phone screens.
- **Two shader lines** used `pow()` on negative numbers, which some graphics cards draw as black or nothing. Rewritten.
- **Menu on phones** was marked as a dialog but didn't behave like one. It is now a proper disclosure: the page behind can't be tabbed into, Escape closes it, focus returns to the button, and it closes itself on wide screens.
- **Search (Ctrl/⌘ K)** had wrong roles and Enter didn't close it. Fixed, and ⌘ is shown on Macs.
- **Add-to-calendar menu** now works with arrow keys, Home, End and Escape.
- **Countdown** jumped to the next date at midnight on the day itself. It now has a "today" state (conference day links to the live page and programme) and an "over" state.
- **Symbols that the fonts don't have** (✎ ✓ ◠ θ ؟ →) fell back to random system fonts. Replaced with drawn icons or letters from the site's own fonts.
- **SCLLLT 12 date** corrected to 27 February 2024 on the home and About pages.
- **Share image** cut off the mark. Redrawn at 1200 × 630.
- **Presenters page canvas** drew before fonts loaded. It now redraws when they arrive.

## Design and motion upgrade

- New stylesheet: numbered section labels, hairline rules, finer serif numerals in the countdown, paper grain, sharper cards, pill buttons with a rising fill, drawn arrows.
- Headlines reveal word by word; a slow ticker band of the five themes; the footer ends with a large outlined SCLLLT15.
- Smooth page-to-page transitions in browsers that support them, and a reading-progress line in the header.
- Everything moving switches off for people who ask for reduced motion, through the system setting or the site's own motion button.
- Print styles kept.

## Checks run

- Every link, anchor, icon reference, image alt text and external link on all 11 pages: no problems.
- All scripts parse; the data files are valid.
- Every character on the pages checked against the fonts that load.
- Text colour contrast meets WCAG AA (lowest pair 5.5 : 1).

## Not checked

This environment has no browser, so I could not take screenshots at phone, tablet or desktop widths, run the letter animation or page transitions, or read the browser console. Please open the site once on a phone and a laptop before sharing it.
