## 1. Lessons (Critique Heuristics)

1. **Brand motif saturation reads as template filler, not identity.** Repeating one mark, one palette, and one geometric ornament (rings) across every hero, placeholder, CTA, and canvas turns an identity into wallpaper; restraint is what makes a mark feel earned (observed across `sclllt.github.io/sclllt15/` vs. [CSS Day](https://cssday.nl/), where the mark appears once in the masthead).
2. **Evidence of real people must outrank brand theatre.** When a conference hides real photographs of its room and participants 7,000 px down behind a splash screen and scroll-hijacking, visitors read it as an unlived-in mockup rather than an active community ([FFConf](https://ffconf.org/) opens with three real audience/stage photos above the fold).
3. **Inner-page heroes should orient in under 35% of the viewport.** A 600–700 px dark hero slab plus a sticky subnav pushes actual content completely below a 900 px desktop fold, forcing a wasted scroll on every navigation click ([Hay Festival](https://www.hayfestival.com/home) starts on light paper with live editorial content immediately visible).
4. **Never expose scaffolding to the public.** Placeholder boxes that print filenames (`photos/about-team.jpg`), repo paths (`src/pages/about.html`), or rows of dashed `Name · Role` chips destroy institutional credibility; unreleased sections should collapse into honest, brief prose until real data exists (observed on `about.html` and `programme.html`).
5. **Motion that blocks first paint or hijacks scroll costs more than it gives.** A 6-second splash gate, `opacity: 0` first-paint hero animations (blank navy screen on mobile), and an 8-step pinned scroll story (`485svh`) tax returning and task-oriented visitors (students checking a deadline or room) to serve a single visual trick (`src/pages/index.html`, `src/assets/js/home.js`, `src/assets/js/hero.js`).
6. **Copy that defines the acronym instead of the work sounds institutional.** Explaining "Language gives it a voice / Literature makes it a story" tells an English-department student nothing they do not already know; concrete past paper titles, student quotes, and practical answers build trust ([CSS Day](https://cssday.nl/) speaks directly: *"Make friends, not followers? Then come."*).
7. **Don't build tools ahead of the conference's actual stage.** Offering a canvas Instagram-story generator and an interactive agenda builder while the submission form URL, committee names, speakers, and schedule are all missing makes the site feel over-engineered in the wrong places.
8. **Bilingual context deserves editorial presence, not decorative glyphs.** Using single Arabic letters (`ت`, `ع`) as abstract ornaments while keeping Arabic out of welcome copy, bilingual headings, or campus wayfinding misses an authentic source of warmth and place (contrast with [Hay Festival](https://www.hayfestival.com/home)'s visible language affordance and [Beyond Tellerrand](https://beyondtellerrand.com/)'s local-place framing).

---

## 2. Recommendations for SCLLLT15

### Patterns behind "polished yet soulless"
- **The 9x Ring-and-Mark Stamp:** The SCLLLT mark and/or concentric rings appear in (1) header, (2) splash halo, (3) WebGL stage + 30 SVG rings, (4) story finale, (5) home CTA radial gradient, (6) all six inner `.phero` banners, (7) all four `.photo-ph` missing-photo boxes, (8) the presenter story canvas, and (9) the footer.
- **Identical Dark-Slab Inner Heroes:** All six inner pages share the exact same full-width `#0B2232` slab (`padding: clamp(132px,14vw,184px) 0 clamp(52px,6vw,88px)`), faint rings, and slowly drawing mark—visually indistinguishable from one another.
- **Ghost-Town Scaffolding:** Public visitors see developer filenames (`photos/about-team.jpg`), source paths (`src/pages/about.html`), 13 dashed `Name · Role` boxes, three giant arched navy "Coming soon" speaker silhouettes, and a `Submit` CTA that silently turns into `Ask the committee` (`mailto:`).
- **Editorial-Template Rhythm:** Every section follows the same formula: hairline + tri-rule `.head`, 2- or 3-column `.card` grid, alternating `--pale` / `#fff` / `--deep` bands, and `.rv` upward fades—clean, predictable, and interchangeable with a SaaS template.
- **Voice Without People:** Zero student quotes, zero past talk titles, zero named faculty/student organisers, and zero specifics about what happens in the room.

### Page-by-page critique

1. **Home ([index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html), [home.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/home.js), [hero.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/hero.js))**
   - *Works:* Crisp typography (Readex Pro + Google Sans), clear countdown/timeline with Muscat GMT+4 timezone, `.ics`/Google/Outlook calendar menu, and genuine SCLLLT 14 photography in the `.mosaic`.
   - *Fails:* First visit forces a ~6 s splash (and clicking the header logo replays `?splash=1` instead of simply going home!). Mobile first paint shows an empty navy screen with rings while `.split .w` waits to animate. Below the hero sits a `485svh` (8-step) pinned WebGL story whose copy is generic Hallmark-style platitudes (*"Every idea starts unspoken"*). Real photos of SCLLLT 14 are buried ~7,300 px down.
   - *First-time student struggle:* "Is this even open to undergrads at my college? What does a real SCLLLT talk look like? Why am I scrolling through 8 screens of particles to find the deadline?"

2. **About ([about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html))**
   - *Works:* Warm courtyard photo (`past-courtyard.webp`), concise 3-paragraph explanation, honest 4-number facts bar.
   - *Fails:* "What the name stands for" repeats the acronym breakdown already animated in the splash and written in the hero. `#history` claims "Fifteen editions" but lists only 12–15 with identical venue strings and a yellow `.ph-note`. `#team` is the worst section on the site: a giant navy-and-rings missing-photo box printing `photos/about-team.jpg`, a yellow box naming `src/pages/about.html`, and 13 empty `Name · Role` dashed boxes.
   - *Student struggle:* Looks unfinished; gives no sense of who runs it or what past editions felt like.

3. **Call for papers ([submit.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html), [submit.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/submit.js))**
   - *Works:* Clear 4-step list, comparison tables for Talk vs. Poster, per-date calendar dropdowns.
   - *Fails:* Giant dark `.phero` + `.subnav` hides all four steps below the 900 px fold. Themes are duplicated almost verbatim from Home, with a weird 6th dark card (`English only`) just to fill a 3×2 grid. Because `submitUrl` is empty, the primary form box shows a placeholder note and rewrites the button to `Ask the committee` (`mailto:`).
   - *Student struggle:* Missing critical student questions: *Can I co-present? Are non-SQU students eligible? What does a good 250-word abstract look like? Is there a fee? Do presenters get a certificate?*

4. **Programme ([programme.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/programme.html), [programme.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/programme.js))**
   - *Works:* Well-built client-side filter/search/star/export architecture and `?at=` day-of preview.
   - *Fails:* Before publication, the page opens with a giant dark hero, a sticky subnav, a yellow "not published yet" notice (with the demo button `hidden`), a generic 5-column "How the day runs" strip, and **three massive 4:5 arched navy-rings-mark placeholder slabs** for unannounced speakers. On mobile, scrolling through three giant empty arches feels bleak.
   - *Student struggle:* No typical start/end time (e.g., morning vs. full day) to plan around classes, and no sample past talks to show what the day is actually like.

5. **Venue ([venue.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/venue.html))**
   - *Works:* Embedded Google Map with fallback link, Copy Address button, real entrance photo (`venue-building.webp`).
   - *Fails:* Thin content padded out by a 700 px dark hero, a 2-link sticky subnav (`Where` / `Getting there`) for a 2-section page, and three 1-sentence cards (`Driving`, `Institution transport`, `Parking`) that repeat the exact sentence from the lede ("eastern side of campus", "right behind the college building") three times on the same page.
   - *Student struggle:* Which SQU gate is closest? Which hall/floor inside CASS? Where are prayer rooms, coffee/lunch, and wheelchair access?

6. **FAQ ([faq.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/faq.html))**
   - *Works:* Fast, clean native `<details>` accordion with search and deep links.
   - *Fails:* Giant dark hero pushes the questions down. Several answers are curt (`As a poster.`) or dodge real student anxieties. Missing: attendance/registration for non-presenters, certificates, co-authors, external universities, printing A0 posters, dress code/accessibility.

7. **For presenters ([presenters.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/presenters.html), [presenters.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/presenters.js))**
   - *Works:* Real downloadable PPTX and A0 PDF templates with previews, real panel photo (`past-talk.webp`).
   - *Fails:* Buried out of the main nav (drawer/footer only), yet elevated with a full dark hero and a 4-link subnav. The "I'm presenting" story maker dominates the middle of the page with another rings-and-navy canvas, while practical presenter needs (AV/HDMI/USB setup, poster board dimensions & mounting pins, check-in time, Q&A moderation) are reduced to three generic high-school slide tips (*"One idea per slide"*).

### Four real sites that do it better (opened)
1. **[FFConf](https://ffconf.org/)** — Leads with a 3-photo strip of real speakers and smiling attendees in the actual room, paired with a direct human statement (*"a room full of people who still give a damn"*) and immediate next-date link. Zero splash, zero dark-slab filler.
2. **[CSS Day](https://cssday.nl/)** — Uses a light, editorial, domain-native layout (a CSS block for date/venue, crisp green accent on warm paper) and puts what the conference is, when it is, and why people attend above the fold on first paint.
3. **[Beyond Tellerrand](https://beyondtellerrand.com/)** — Pairs bold, singular display typography with a tactile, printed-ticket date card and elevates community proof (`Friends`, `Photos`) to top-level navigation.
4. **[Hay Festival](https://www.hayfestival.com/home)** — Literary/language festival that skips dark hero banners entirely: light paper, strong editorial serif/sans hierarchy, immediate photography of people with books, and a clear language toggle (`ESP`) in the utility bar.

### Prioritized cut list (REMOVE or simplify)
1. **Remove the 8-step pinned WebGL story (`.story`, `485svh`)** from [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html) and trim [hero.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/hero.js) to a calm, single-state hero visual (or replace it with a real editorial photo hero). *Eliminates the biggest source of "style over substance" fatigue.*
2. **Remove the mandatory 6-second opening splash (`.splash`)** and stop hijacking the header logo click (`?splash=1` in [site.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/site.js#L31-L35)). Clicking a logo must always go home cleanly.
3. **Remove rings and the SCLLLT mark from all inner `.phero` banners, `.photo-ph` placeholders, and `.cta::before`** ([site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L579-L643)). Keep the mark in the header, footer, and (optionally) one hero moment.
4. **Remove public developer scaffolding:** strip `photos/*.jpg` filenames and `src/pages/about.html` instructions from public HTML ([about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html#L62-L71), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L615-L624)); collapse unannounced speaker arches and 13 empty `Name · Role` boxes into compact, dignified "To be announced" notes until real names/photos exist.
5. **Remove redundant sections:** cut "What the name stands for" on [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html#L30-L39), cut the 2-link sticky `.subnav` on [venue.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/venue.html#L11), and deduplicate the repeated themes list between Home and Call for papers.

### Prioritized fix list (ranked by impact)

1. **Replace the giant dark `.phero` on all 6 inner pages with a compact, light editorial page header**
   - *Where:* [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L180-L198) (`.phero`, `.phero-art`) and all 6 inner pages in `src/pages/`.
   - *What:* Use warm off-white paper (`#F7F5F0` or `--pale`), a crisp top rule, compact padding (`~110px 0 36px`), no `.pa-rings`/`.pa-mark`, and let real content begin above the 900 px fold.
   - *Why:* Breaks the one-note dark-navy monotony (Lesson 1 & 3) and matches [Hay Festival](https://www.hayfestival.com/home) and [CSS Day](https://cssday.nl/).
   - *Effort:* **M** | *Jank risk:* Header contrast—`.hdr` currently assumes a dark hero behind it at `scrollY=0`; inner pages must start with `.hdr.solid` so nav text never turns invisible on light paper.

2. **Rebuild the Home page around real SCLLLT 14 photography and immediate student orientation**
   - *Where:* [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html), [home.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/home.js), [hero.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/hero.js), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L218-L291).
   - *What:* Cut the splash and 8-step `.story`. Open with a clear, instant-paint editorial hero pairing the title, date, and submission CTA with a real SCLLLT 14 hall/panel photograph (like [FFConf](https://ffconf.org/)), followed directly by Key Dates, real examples of student work/themes, and the SCLLLT 14 photo essay. Remove `opacity: 0` initial state on `.split .w` so mobile first paint is never blank.
   - *Why:* Puts real community evidence above the fold and eliminates scroll/splash friction (Lessons 2 & 5).
   - *Effort:* **L** | *Jank risk:* Removing `.story` and `.splash` requires updating `home.js`, `hero.js`, `site.js` (`.motion-toggle` story measurement), and `npm test` checks so no dead listeners or missing DOM nodes throw errors.

3. **Introduce a warm paper surface and a restrained editorial serif/ink warmth alongside SQU gold**
   - *Where:* [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L30-L50).
   - *What:* Shift `--pale` from cool clinical blue-grey (`#F3F7FA`) toward warm archival paper (e.g., `#F7F6F2`), reserve `--deep` navy for one strong anchor band (footer + one feature band) rather than every hero and alternating section, and use hairline printed-programme typography (catalogue numbers, dates, marginalia) instead of repeating `.card` boxes.
   - *Why:* Fixes the "one-note navy" diagnosis while staying calm and scholarly (Lesson 1; [CSS Day](https://cssday.nl/), [Hay Festival](https://www.hayfestival.com/home)).
   - *Effort:* **S** | *Jank risk:* Contrast regressions on `--mid-ink` and `--gold-ink` against warmer paper—verify WCAG AA (4.5:1) on all ink/surface pairs.

4. **Replace public placeholders with dignified pre-release states and real past-edition specifics**
   - *Where:* [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html), [programme.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/programme.html), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L601-L625).
   - *What:* Hide the 3 giant speaker arches and 13 dashed committee slots until populated (show a clean single-column announcement card + Instagram/email note instead). Add 3–4 real highlights from SCLLLT 14 (e.g., sample student talk titles, number of presenters, or a short quote from a past student presenter—marked clearly for committee confirmation).
   - *Why:* Eliminates the "half-finished template" impression and injects real human voice (Lessons 4 & 6).
   - *Effort:* **S** | *Jank risk:* Don't invent facts—keep any unconfirmed copy out or clearly scoped to committee sign-off per `AGENTS.md`.

5. **Rewrite Call for papers, FAQ, Venue, and Presenters for anxious first-time student presenters**
   - *Where:* [submit.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html), [faq.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/faq.html), [venue.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/venue.html), [presenters.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/presenters.html).
   - *What:* Answer real student questions (eligibility for non-SQU students, co-presenting, certificates, attendance registration, A0 printing, AV/HDMI setup, which SQU gate to enter, prayer rooms/refreshments). On `submit.html`, add a brief annotated example of a 250-word abstract structure. On `presenters.html`, put practical day-of logistics and templates above the Instagram story maker.
   - *Why:* Turns brochure copy into genuine utility (Lessons 6 & 7).
   - *Effort:* **M** | *Jank risk:* Guessing university logistics (e.g., whether external students can submit or where to print) would introduce false facts—confirm each operational detail with the committee before publishing.

6. **Give Arabic an authentic editorial role instead of ornamental single letters**
   - *Where:* [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html), [venue.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/venue.html), [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html).
   - *What:* Use proper `lang="ar" dir="rtl"` bilingual pairing where it genuinely belongs: the conference title/university subtitle, the CASS building name on Venue (matching the Arabic sign over the glass doors in `venue-building.webp`), and a short Arabic welcome/overview note for visiting families and Omani institutions—replacing decorative lone glyphs (`ت`, `ع`).
   - *Why:* Anchors the site in Muscat and SQU rather than looking like a generic Western conference template (Lesson 8).
   - *Effort:* **S** | *Jank risk:* Mixed-direction line wrapping and Readex Pro optical sizing—test RTL/LTR alignment at 390 px mobile width.

---

## 3. Reference List

### Opened (loaded and visually inspected in Chrome)
- `https://sclllt.github.io/sclllt15/` (and `/about`, `/submit`, `/programme`, `/venue`, `/faq`, `/presenters` at 1440×900 and 390×844) — live SCLLLT15 site under critique.
- [FFConf](https://ffconf.org/) — immediate real-room photography strip and warm, community-first opening above the fold.
- [CSS Day](https://cssday.nl/) — light paper editorial layout, domain-native date/location block, zero splash, direct human copy.
- [Beyond Tellerrand](https://beyondtellerrand.com/) — tactile ticket/date card, expressive type, top-level community proof (`Friends`, `Photos`).
- [Hay Festival](https://www.hayfestival.com/home) — light literary/editorial hierarchy without dark hero slabs, real reader photography, explicit language toggle.
- [Stripe Press](https://stripe.press/) — opened (rendered minimal header + atmospheric gradient while books loaded; not relied on for recommendations).

### Inferred (from memory / reference note only; not opened)
- None required for the critique; all external design comparisons above were directly opened and verified.
