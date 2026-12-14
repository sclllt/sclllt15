## 1. Lessons

1. **Never gate a goal-directed site behind a splash screen or forced scroll narrative.** Visitors to event sites arrive with concrete questions (when, where, how to submit); forcing them through a timed intro or multi-screen scroll-locked story imposes high interaction cost and triggers vestibular/control issues. *(Source: Nielsen Norman Group on splash screens & scrolljacking; web.dev & A11y Project on `prefers-reduced-motion`.)*
2. **Start with visitor needs in task order, not institutional self-expression.** A student author needs eligibility, cost, format, deadline (with timezone), and review criteria; an attendee needs date, registration/walk-in status, schedule shape, and arrival logistics; faculty need institutional credibility and past standards. *(Source: GOV.UK Government Design Principles — "Start with user needs" & "Do the hard work to make it simple".)*
3. **Specifics and past-edition archives create credibility; generic descriptions create hollowness.** Small recurring events feel alive when they show real cohorts, sample past talk titles, venue photography, and named people—not abstract slogans. **Eyeo Festival** keeps permanent yearly sub-archives (`/2019`, `/2018`) and talk documentation; **ATypI** and **TypeCon** surface multi-year edition histories and past recordings. *(Source: Eyeo Festival, ATypI, TypeCon.)*
4. **Empty placeholder grids damage trust more than honest brevity.** Showing walls of "Photo to come" boxes and dashed "Name · Role" cards signals an unfinished template; a single concise announcement ("Keynotes announced February 2027") reads as deliberate and calm. *(Source: GOV.UK "Do less"; academic conference UX best practices.)*
5. **Hierarchy comes from tonal, structural, and typographic contrast—not repeating one motif.** Repeating the same dark banner, concentric rings, and logo mark on every page flattens hierarchy and makes a site feel one-note. Deep neutral scales (warm paper + crisp white + ink) with restrained accents let photography and typography carry character. *(Source: Refactoring UI; Butterick's Practical Typography; Every Layout.)*
6. **Respect universal navigation conventions and audience pathways.** Clicking a site logo must return immediately to the homepage without replaying an intro; primary audience pages must be reachable on desktop, not hidden inside a mobile-only drawer; search chrome should match site scale. *(Source: Nielsen Norman Group navigation conventions.)*
7. **In Gulf/Arab bilingual contexts, purposeful Arabic beats decorative glyphs.** Cultural and academic institutions like **Sharjah Art Foundation** and **NYU Abu Dhabi** treat Arabic as functional information (names, venue addresses, bilingual summaries with proper `lang="ar" dir="rtl"` and matched line-height), not just ornament. *(Source: Sharjah Art Foundation, NYU Abu Dhabi.)*

---

## 2. Recommendations for SCLLLT15 (ranked by impact)

### 1. Kill the auto-playing splash, stop the logo click hijack, and collapse the 485svh pinned `.story`
- **Where:** [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L2-L68), [home.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/home.js#L1-L139), [hero.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/hero.js#L1-L120), [site.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/site.js#L31-L35), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L268-L288).
- **What:** Remove the `#splash` overlay on load and remove the `.hdr .brand` listener that forces `?splash=1`. Replace the 8-step, 485svh scroll-pinned `.story` (and its floating `.motion-toggle` pill) with either a static, scannable 1-screen editorial intro or direct transition from the hero to dates and real photos. If keeping WebGL in the hero, confine it to the hero viewport only.
- **Why:** First-time visitors currently wait 6 seconds *and* scroll through ~5 viewports of abstract slogans ("Every idea starts unspoken") before seeing a single date, submission rule, or photo of SQU students. Directly addresses Lessons 1 & 6 and the owner's verdict ("too focused on one thing").
- **Effort:** M.
- **Jank risk:** Removing `.story` requires checking that `.after::before` gradient fade and `.hdr.solid` scroll thresholds still transition cleanly without a flash of dark background.

### 2. Surface real SCLLLT 14 photography and concrete past-edition substance near the top
- **Where:** [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L126-L154), [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html#L41-L57), [submit.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html#L48-L84).
- **What:** Move the existing SCLLLT 14 photo mosaic (`past-hall.webp`, `past-talk.webp`, `past-posters.webp`—already in `src/assets/img/photos/`) into the top half of `index.html` (right after the hero/key-dates strip) or pair one strong photo directly in the hero. On `about.html#history` and `submit.html#themes`, replace generic one-liners ("How English works and how people use it") and identical date-only rows with concrete specifics: past keynote names, real sample student talk/poster/translation titles from SCLLLT 12–14, and approximate presenter/attendee numbers (marked `.ph-note` only where committee verification is still needed).
- **Why:** The site already has real human photos of SQU students on stage and in the courtyard, but buries them ~700vh down the page. Concrete examples demystify what a good undergraduate abstract or annotated translation looks like (Lesson 3).
- **Effort:** S–M.
- **Jank risk:** Leading with photography on `index.html` means the first visible photo should omit `loading="lazy"` and set `fetchpriority="high"` so LCP does not regress.

### 3. Break the one-note navy/rings/mark formula across inner pages and surfaces
- **Where:** [build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L84-L95), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L30-L37), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L180-L188), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L580-L645).
- **What:**
  - Stop auto-injecting `PHERO_ART` (concentric rings + animated mark) onto every `<section class="phero">` (`build.mjs:169`).
  - Differentiate page headers by page type: keep dark navy for `index.html` and `programme.html`, use a **light editorial paper header** (ink on warm off-white, hairline rule, no rings) for utility/reading pages (`submit.html`, `venue.html`, `faq.html`), and a **photo-led split header** for `about.html` (`past-courtyard.webp`) and `presenters.html` (`past-talk.webp`).
  - Introduce a warm paper neutral (`#F8F6F1` / `#EFECE4` with warm border `#DDD8CE`) to alternate with `#fff` and `--pale`, reserving `--deep` navy for intentional anchors rather than every hero and CTA.
  - Strip `.cta::before` radial rings and `.photo-rings`/`.photo-mark` from empty photo states.
- **Why:** Directly fixes the owner's core critique ("the look is one-note: navy, rings, the mark everywhere") and applies Lesson 5.
- **Effort:** M.
- **Jank risk:** Switching some `.phero` bands to light backgrounds requires updating `.hdr` initial state on those pages (`hdr.solid` from `y=0`, e.g., via a `body.light-hero` class) so white header links do not disappear against a light hero.

### 4. Fill the critical academic & student UX gaps on Call for Papers, Venue, and FAQ
- **Where:** [submit.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html), [venue.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/venue.html), [faq.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/faq.html), [programme.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/programme.html).
- **What:** Add a concise **"At a glance" fact strip** on `submit.html` and answer the missing high-priority student/faculty questions (using `.ph-note` only for unconfirmed items):
  - **Fees & eligibility:** Is attendance/submission free? Can students outside SQU submit or attend? Is audience registration required or walk-in?
  - **CFP specifics:** Exact talk split (e.g., 15 min talk + 5 min Q&A, or 20 + Q&A), co-authorship policy, blind vs. open review criteria, creative writing word/page limit, and whether presenters receive certificates.
  - **Honest pre-form CTA:** While `site.json` has `submitUrl: ""`, stop labeling the header/hero buttons "Submit" / "Open the form" only to dump users onto a yellow placeholder box and a `mailto:` link ([submit.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/submit.js#L8)). Label them "Call for papers" / "Prepare your abstract" until `submitUrl` is set.
  - **Venue practicality (`venue.html`):** Delete the 3× repetition of "eastern side of campus, next to Economics and Political Sciences" and add real arrival info: nearest SQU campus gate, main hall/courtyard name, step-free access, and an Arabic venue card (`كلية الآداب والعلوم الاجتماعية — جامعة السلطان قابوس`) visitors can show drivers.
- **Why:** Applies Lessons 2 & 7; removes the exact friction that stops first-time student authors from submitting.
- **Effort:** S.
- **Jank risk:** Low; keep unconfirmed operational facts clearly marked `.ph-note` per house rules so nothing is fabricated.

### 5. Replace walls of empty placeholders on Programme and About with calm, honest states
- **Where:** [programme.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/programme.html#L67-L74), [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html#L59-L73).
- **What:** Replace the 3 full-height "Photo to come / Coming soon" speaker arch cards on `programme.html#speakers` with a single compact, well-typeset announcement block (plus a brief note on past keynotes if available). On `about.html#team`, replace the empty `about-team` photo box and 13 dashed `"Name · Role"` pills with a concise 3-line committee structure description and one `.ph-note` until names are confirmed.
- **Why:** Applies Lesson 4; eliminates the "unfinished template" feel while preserving the `.ph-note` convention.
- **Effort:** S.
- **Jank risk:** Low; check `build.mjs` `PHOTOS.md` generation—if `<x-photo>` tags are temporarily removed or commented out, keep a note in `PHOTOS.md` or leave them documented so the committee still knows which portraits to collect.

### 6. Fix desktop IA for Presenters and simplify header chrome
- **Where:** [build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L40-L41), [layout.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/partials/layout.html#L62-L72), [submit.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html#L11-L13).
- **What:** Surface **For presenters** cleanly for desktop users—either as a top-level item (`About | Submit | Presenters | Programme | Venue | FAQ`, dropping the redundant right-hand `Submit` pill when `Submit` is in the nav, or linking it prominently from the `submit.html` subnav and hero). Remove the Cmd+K `Search` button from the top header (keep keyboard `Ctrl/Cmd+K` and the footer link, plus the existing local search inputs on `faq.html` and `programme.html`).
- **Why:** Currently desktop users (>960px) cannot reach `presenters.html` from the header at all, while a 7-page site spends prime header space on a SaaS-style Cmd+K button (Lesson 6).
- **Effort:** S.
- **Jank risk:** Check header wrap width between 961px and 1100px so 6 nav items never collide with the brand mark.

### 7. Add purposeful Arabic bilingual touches without building a full second site
- **Where:** [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html), [venue.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/venue.html), [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css).
- **What:** Add the official Arabic conference title/subtitle (if confirmed, else mark `.ph-note`), an Arabic address/directions card on `venue.html`, and a short Arabic overview paragraph on `about.html` (`lang="ar" dir="rtl"` with `line-height: 1.75` for Readex Pro Arabic). This complements the existing SQU bilingual lockup and Translation track.
- **Why:** Grounds the site in Muscat and SQU rather than feeling like a generic Western template with two decorative Arabic letters (Lesson 7).
- **Effort:** S.
- **Jank risk:** Ensure `dir="rtl"` is scoped strictly to Arabic blocks so punctuation and mixed-direction strings don't reorder inside LTR paragraphs.

---

### Things to REMOVE or simplify
- **Remove** the 6-second auto-playing `#splash` intro ([index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L2-L32), [home.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/home.js#L1-L139)) and the `.hdr .brand` `?splash=1` click hijack ([site.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/site.js#L31-L35)).
- **Remove or collapse** the 485svh pinned 8-step `.story` section ([index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L54-L67)) and the floating `.motion-toggle` pill ([index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L68)).
- **Remove** auto-injected `PHERO_ART` rings+mark on every inner page ([build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L93-L95)), `.cta::before` radial rings ([site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L642)), and `.photo-rings`/`.photo-mark` on empty photo placeholders ([build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L87)).
- **Remove** the header Cmd+K `Search` button ([layout.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/partials/layout.html#L67))—keep search in the footer and on `faq.html` / `programme.html`.
- **Remove** the 3 empty speaker portrait placeholders ([programme.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/programme.html#L70-L74)) and 13 dashed `"Name · Role"` slots ([about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html#L64-L71)) until real data is ready.
- **Simplify** `venue.html` by cutting the 3× repeated campus description, and deduplicate the identical 5-theme blurbs repeated verbatim across `index.html` and `submit.html`.

---

## 3. Reference list

### Opened directly (local repository files)
- `AGENTS.md`, `PHOTOS.md`, `build.mjs`, `src/data/site.json`, `src/partials/layout.html`
- `src/pages/index.html`, `about.html`, `submit.html`, `programme.html`, `venue.html`, `faq.html`, `presenters.html`
- `src/assets/css/site.css`, `src/assets/js/site.js`, `home.js`, `hero.js`, `submit.js`, `programme.js`, `faq.js`

### Retrieved via web search summaries (grounding summaries read; full pages not directly fetched)
- **Nielsen Norman Group** (`https://www.nngroup.com/`) — splash screen anti-patterns, scrolljacking usability/control findings, and strategic FAQ design.
- **GOV.UK Government Design Principles** (`https://www.gov.uk/guidance/government-design-principles`) — "Start with user needs", "Do less", "Do the hard work to make it simple".
- **Eyeo Festival** (`https://eyeofestival.com/`) — lean community navigation, permanent yearly URL archives (`/2019`, `/2018`), and documented talk index.
- **ATypI** (`https://atypi.org/`) & **TypeCon** (`https://www.typecon.com/`) — multi-decade past-edition archives, clear CFP portals, and public talk recordings.
- **OFFF** (`https://www.offf.barcelona/`) — filterable multi-year "Time Capsule" archive by year and media format.
- **Butterick's Practical Typography** (`https://practicaltypography.com/`) — hierarchy via weight/spacing/measure (45–85 chars) and readable contrast over decorative rules.
- **Sharjah Art Foundation** (`https://sharjahart.org/`) & **NYU Abu Dhabi** (`https://nyuad.nyu.edu/`) — bilingual Arabic/English event metadata, matched Arabic typography, and RTL layout conventions.
- **web.dev** (`https://web.dev/`) & **The A11y Project** (`https://www.a11yproject.com/`) — `prefers-reduced-motion`, WCAG 2.2.2/2.3.3, and safe non-blocking motion alternatives.

### Inferred / from memory (not opened in this session)
- **Refactoring UI** (Wathan & Schoger) — deep neutral/brand color scales and building hierarchy via weight/color/whitespace instead of borders.
- **Every Layout** (Bell & Pickering) — intrinsic spacing primitives (`Stack`, `Cluster`) over rigid layout repetition.
- **Figma Config** (`config.figma.com`), **Design Indaba**, **TED** — proof grids (past-event photos/stats near the top) and post-event transition from registration to archive.
