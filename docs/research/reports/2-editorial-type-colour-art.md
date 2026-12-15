### 1. Lessons (general, reusable)

1. **Draw colour from real materials, not a single brand swatch.** Grounding a palette in the subject’s physical environment—such as Omani white-plaster and limestone architecture rather than cold slate or monochrome navy—prevents an identity from feeling synthetic or one-note. *(Source: `design/frontend-design-gemini`; Omani civic architecture via search)*
2. **Replace pure white and cool grey with warm neutral surface layers.** Using a 3-step warm paper/stone surface stack (`--bg`, `--surface`, `--surface-warm`) with deep charcoal-ink text instead of `#FFFFFF` and cool blue-grey tints creates print-like calm and reduces visual fatigue while preserving WCAG AA contrast. *(Source: IBM Carbon layering model & Warm Editorial OpenDesign tokens via search)*
3. **Give serif and sans-serif distinct jobs instead of pairing two similar sans-serifs.** In editorial and museum design, an expressive serif carries voice, history, and display titles while a pragmatic sans-serif handles UI, navigation, and metadata (“the museum label rule”); pairing two neutral sans-serifs flattens hierarchy. *(Source: Fonts In Use / Typewolf editorial patterns via search)*
4. **Harmonise Arabic and Latin by optical colour, not identical geometry.** Arabic reads smaller than Latin at the same nominal size and breaks if letter-spaced or faux-italicised; it needs a slight scale bump (`+1–2 px`), generous line-height (`1.6–1.8`), zero tracking, and can pair a higher-contrast Arabic face with a humanist Latin sans for equal visual density. *(Source: Khatt Foundation, 29LT, Louvre Abu Dhabi / TPTQ Arabic via search)*
5. **Match the opening screen to the page’s job.** Utility, archive, and reference pages (programmes, FAQs, directories) should open directly on usable content or a light typographic masthead rather than repeating a heavy dark hero banner across every route. *(Source: `design/frontend-design-gemini`)*
6. **Budget brand motifs so repetition signals craft, not laziness.** A logo mark or geometric ornament loses authority when stamped onto every hero, placeholder, divider, and footer; restricting each motif to one or two deliberate appearances makes the rest of the page breathe. *(Source: `design/frontend-design-gemini`—anti-ornament/kicker restraint)*
7. **Consolidate ad-hoc `clamp()` sizes into a fluid modular type and space scale.** Defining 5–6 `rem + vw` fluid steps (the Utopia method) eliminates random sizing jumps across pages, preserves vertical rhythm, and remains WCAG zoom-compliant. *(Source: Utopia `utopia.fyi` via search)*
8. **Separate content with whitespace, hairlines, and asymmetric grids before reaching for boxed cards.** Repeating uniform 3-column bordered cards makes cultural and academic sites read like SaaS templates; ruled lists, typographic columns, and asymmetric splits create editorial pace. *(Source: `design/frontend-design-gemini`; Tate / MoMA / The Paris Review patterns via search)*
9. **Match image container aspect ratios to the actual photograph.** Forcing a wide architectural shot into a tall portrait mask destroys the composition and signals low-effort templating; match `aspect-ratio` to the source framing or reshoot for the slot. *(Source: `design/frontend-design-gemini`)*

---

### 2. Recommendations for SCLLLT15 (ranked by impact)

#### 1. Shift the light surfaces from cold ice-blue to Muscat limestone & paper warm neutrals
- **What to change:** Replace `--pale: #F3F7FA`, `#fff`, `--mist: #DCEAF5`, and `--line: #D3E1EC` with a warm Omani limestone/paper surface stack (e.g., `--paper: #F7F4EE`, `--surface: #FCFBF8`, `--stone: #ECE6DB`, `--line: #DCD5C9`, `--line2: #C5BCAE`). Keep `--deep: #0B2232` and `--navy: #19435B` for primary ink, the home hero/footer, and key interactive controls, and add one muted earthy secondary accent (e.g., warm sandstone/terracotta `#9A5B3A`, checked for ≥4.5:1 on `--paper`) for subtle editorial distinction alongside `--gold-ink`.
- **Where:** [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L30-L37) (`:root` tokens, `.band`, `.white`, `.card`, `.hdr.solid`).
- **Why:** Directly solves the “one-note navy/blue” verdict (Lessons 1–2) by anchoring the conference in SQU and Muscat’s luminous white/limestone architectural identity without adding any new effects or breaking house rules.
- **Effort:** S
- **Jank risk:** Low. Risk is contrast regression on muted text (`--ink2`) or `--gold-ink` against `#F7F4EE`/`#ECE6DB`, or clashing with the cool sky-blue `#90BEDF` pills. Verify every text/surface pair at ≥4.5:1 AA and desaturate `.pill` / `.tag` backgrounds to `--stone` with `--deep` ink.

#### 2. Introduce an editorial serif (already self-hosted in `src/studio/fonts/`) for display voice and literary character
- **What to change:** Copy `serif.woff2` + `serif-italic.woff2` (Source Serif 4, SIL OFL) or `fraunces.woff2` + `fraunces-italic.woff2` (SIL OFL) and `amiri-400.woff2` (SIL OFL) from [src/studio/fonts/](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/studio/fonts) into `src/assets/fonts/`. Use the serif for `h1`, `h2`, `.it`/`em` display accents, pull quotes, and large edition/countdown numerals (`font-variant-numeric: tabular-nums`), keeping Readex Pro for UI/nav/labels/buttons and Google Sans for body paragraphs. Pair `Amiri` for Arabic literary/specimen moments while keeping Readex Pro for Arabic UI lockups.
- **Where:** [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L17-L41) (`@font-face`, `--display`, `h1`/`h2`, `.it`, `.digit b`, `.eds-line b`, `.facts b`), [layout.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/partials/layout.html#L24-L25) (preload).
- **Why:** A conference on *Language, Linguistics, Literature & Translation* currently uses two neutral sans-serifs (`Readex Pro` + `Google Sans`), making `.it` accents feel timid (Lesson 3). The repo already carries OFL-licensed serifs with zero CDN or dependency cost.
- **Effort:** S
- **Jank risk:** Medium. Adding a third font family can cause FOUT/CLS or bloat first load if unsubsetted. Subset/preload only the display serif regular+italic `woff2` (keep total font payload tight), set `font-display: swap`, and test Arabic fallback so `Amiri` never receives negative `letter-spacing`.

#### 3. Differentiate inner page headers by function instead of stamping one dark `.phero` everywhere
- **What to change:** Stop injecting the identical dark `#0B2232` `.phero` + `PHERO_ART` on all 6 inner pages. Introduce 3 header registers:
  1. **Light typographic masthead** (`.phero.light`, warm `--paper` ground, crisp `1px` bottom rule, compact top padding) for utilitarian pages: [faq.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/faq.html), [programme.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/programme.html), [presenters.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/presenters.html).
  2. **Editorial split opener** (headline + lede beside a real photograph on `--paper`) for [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html) and [venue.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/venue.html).
  3. **Deep navy hero** reserved *only* for [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html) and optionally [submit.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html) (Call for Papers), without the concentric rings/mark stamp.
- **Where:** [build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L93-L95) & [L169](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L169), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L131-L139) & [L180-L188](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L180-L188), [site.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/site.js#L38-L49), and inner `src/pages/*.html`.
- **Why:** Opening every page with the same dark navy + rings + mark block is the #1 driver of the “cloned, low-effort” impression (Lessons 5 & 6).
- **Effort:** M
- **Jank risk:** Medium. `.hdr` currently assumes white text over a dark hero until `scrollY > 64` turns it `.solid`. On light-hero pages, `.hdr` must start in dark-ink mode (e.g. via `bodyClass: "light-hero"`) so nav links are never invisible white-on-cream at `y = 0`.

#### 4. Enforce a strict motif budget (retire rings, mark watermarks, tri-rules, and diamonds from chrome)
- **What to change:** Keep the SCLLLT mark strictly in the navbar, footer, home WebGL stage, and presenter templates. Keep concentric rings *only* in the home `.stage`. Replace `.head::before` (52px tri-rule), `.kicker::before` (gold diamond), and `.photo figcaption::before` (gold diamond) with clean full-width `1px` hairlines and plain editorial typography.
- **Where:** [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L565-L600), [L615-L625](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L615-L625), [L642](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L642); [layout.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/partials/layout.html#L85); [build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L86-L87).
- **Why:** Removing decorative stamps/kickers and over-repeated brand marks immediately raises editorial maturity and makes the few remaining gold/mark moments feel intentional (Lesson 6; `design/frontend-design-gemini`).
- **Effort:** S
- **Jank risk:** Low. Check that removing `.head.rv::before` leaves no orphaned `.reduced .head.rv::before` CSS rules or visual flatness—compensate with stronger type scale contrast between section `h2` and body.

#### 5. Replace repetitive `.grid.g3` bordered cards with varied editorial patterns and a real “human voice” band
- **What to change:** Convert boxed card grids on [submit.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html#L40-L44) & [L75-L82](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html#L75-L82), [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html#L33-L37), [venue.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/venue.html#L38-L42), and [presenters.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/presenters.html#L69-L73) into varied editorial structures:
  - Ruled 3-column typographic strips (like `.kinds` and `.day`, which already read far better than `.card` grids).
  - A two-column editorial index for the 5 themes on `submit.html#themes` (eliminating the forced 6th `card-dark` box) with a brief plain-text language note underneath.
  - A calm **editorial pull-quote / student voice** band on [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html) (and optionally [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html)) using a large serif blockquote with hanging punctuation (marked with `.ph-note` until a real past presenter quote is supplied by the committee).
- **Where:** [submit.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html), [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html), [venue.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/venue.html), [presenters.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/presenters.html), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css).
- **Why:** Varied pacing (ruled lists, asymmetric splits, pull quotes) breaks the repetitive “header + 3 white boxes” rhythm and gives a student humanities conference genuine editorial soul (Lesson 8).
- **Effort:** M
- **Jank risk:** Low. Watch mobile stacking on ruled columns (`.kinds`, `.day`, `.facts`) so vertical borders switch cleanly to horizontal top borders at `@media (max-width: 760px)` without double borders.

#### 6. Fix photo aspect-ratio mismatches and redesign unfilled photo panels as quiet architectural folios
- **What to change:**
  - On [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L128), `venue-building` is `1180×500` (2.36:1 wide landscape per [photos.json](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/img/photos/photos.json#L30-L35)) but forced into `ratio="5/6"` portrait arch—cropping out ~65% of the building. Change the slot to `ratio="16/10"` or `ratio="3/2"` (without clipping the arch mask across a wide shot), or request a true vertical portrait photo of the CASS entrance arch in `PHOTOS.md`.
  - Redesign `.photo-ph` ([site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L615-L624)) from heavy navy gradients (`tone-a/b/c`) with rings and mark to a calm warm-stone frame (`background: var(--stone); border: 1px solid var(--line2); color: var(--ink2)`) with quiet typographic metadata.
- **Where:** [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L128), [build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L84-L88), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L602-L625).
- **Why:** Fixes destructive cropping (Lesson 9) and stops unfilled speaker/committee slots on `programme.html` and `about.html` from injecting three huge blue-gradient blocks into light pages.
- **Effort:** S
- **Jank risk:** Low. Ensure `photos.json` focus points (`pos`) are re-checked after changing `ratio` on `venue-building`, and keep `alt`/ARIA labels intact on `.photo-ph`.

#### 7. Elevate bilingual Arabic–English typography from an afterthought to a considered editorial detail
- **What to change:** Add optical rules for `.ar` / `[lang=ar]` in [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L87): `letter-spacing: 0`, `line-height: 1.7`, and `font-size: 1.06em` when inline beside Latin. Introduce restrained bilingual editorial touches where they belong naturally—e.g. a small Arabic colophon or subtitle in the conference lockup / About history / Translation theme row using `Amiri` (already in `src/studio/fonts/`), while keeping all primary conference copy in English as required.
- **Where:** [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L87) & [L664-L677](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L664-L677), [index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L104) & [L119](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L119), [about.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/about.html).
- **Why:** Grounded in Khatt Foundation, 29LT, and Louvre Abu Dhabi principles (Lesson 4); gives the site unmistakable Omani/Arabic-English scholarly identity without cluttering navigation or adding a full translated mirror.
- **Effort:** S
- **Jank risk:** Low. Never apply negative `letter-spacing` inherited from `h1`/`h2` (`-.03em`) to Arabic spans—explicitly reset `letter-spacing: 0` on `.ar, [lang="ar"]`.

#### 8. Consolidate ad-hoc `clamp()` values into a Utopia fluid type & spacing token scale
- **What to change:** Replace the ~18 one-off `clamp()` font sizes and ~10 one-off padding `clamp()` expressions in `site.css` with 6 semantic fluid type tokens (`--step--1` through `--step-4`) and 5 fluid space tokens (`--space-xs` through `--space-xl`) computed between `360px` and `1240px` viewports.
- **Where:** [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L30-L83).
- **Why:** Creates consistent print-like scale ratios and vertical rhythm across all pages while guaranteeing browser-zoom accessibility (Lesson 7).
- **Effort:** M
- **Jank risk:** Medium. Changing global `h2`/`h3` tokens can affect wrapping on `.themes .nm`, `.hero h1`, and `.ftr .big`; visually check desktop (`1440×900`) and mobile (`390×844`) viewports after swapping tokens.

#### 9. Optional curated open-licensed assets (only if visual enrichment is needed beyond photography)
- **What to use:**
  - **Typography:** Already bundled SIL OFL fonts in `src/studio/fonts/` (Source Serif 4, Fraunces, Amiri, IBM Plex Mono).
  - **Icons:** Keep the lean hand-authored SVG sprite in [layout.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/partials/layout.html#L38-L60); if more icons are needed, draw individual SVGs from **Phosphor Icons** (MIT licence) rather than adding a library.
  - **Editorial/archival plates (optional):** If the committee wants subtle literary/manuscript imagery before real photos arrive, **The Met Open Access** (CC0) and **Smithsonian Open Access** (CC0) offer public-domain Arabic/English calligraphy, botanical/manuscript plates, and typography specimens that can be cropped cleanly into `src/assets/img/photos/`—no attribution barriers, no CDN links.

---

### Things to REMOVE or simplify

1. **Remove `PHERO_ART` auto-injection** in [build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L93-L95) & [L169](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L169) (stops stamping identical rings + mark onto every inner page).
2. **Remove `.photo-rings` and `.photo-mark`** from empty `<x-photo>` placeholders in [build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs#L86-L87), and remove `repeating-radial-gradient` from `.cta::before` in [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L642).
3. **Remove repetitive micro-ornaments:** `.head::before` tri-rule ([site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L567-L569)), `.tri` in the footer ([layout.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/partials/layout.html#L85)), and `.kicker::before` / `.photo figcaption::before` gold diamonds ([site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L571) & [L608](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L608)).
4. **Simplify or remove the 6-second home splash** ([index.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/index.html#L2-L32), [home.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/home.js#L1-L139)) and the navbar logo’s forced `?splash=1` replay ([site.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/site.js#L31-L35)). A 6-second curtain before usable content reinforces the “over-focused on one trick” feel; landing directly on the hero + WebGL letter field (or keeping only a brief 1.2 s non-blocking entrance) feels calmer and more confident.
5. **Remove the filler 6th `card-dark` (“English only”)** in [submit.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/pages/submit.html#L81)—it exists only to pad 5 themes into a 3×2 grid.
6. **Simplify sticker presentation on `presenters.html`** ([site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css#L534)): if stickers have light lettering, keep a single calm dark tray rather than four heavy navy tiles, or frame them on a muted slate/stone surface.

---

### 3. Reference list

#### Opened (directly read in this session)
- Local codebase: [AGENTS.md](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/AGENTS.md), [build.mjs](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/build.mjs), [layout.html](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/partials/layout.html), [site.css](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/css/site.css), [site.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/site.js), [home.js](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/js/home.js), [site.json](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/data/site.json), [photos.json](file:///C:/Users/Muhanad/Desktop/Projects/SCLLLT15-SITE/src/assets/img/photos/photos.json), and `src/pages/{index,about,submit,programme,venue,faq,presenters}.html`.
- Provided distilled reference notes (verified 2026-12-09 in prompt):
  - Google Gemini `gemini-frontend-design` SKILL.md: `https://github.com/google-gemini/demolab/blob/482f4ef68d6faf4daca4443aca7a63d073f8f21d/skills/gemini-frontend-design/SKILL.md` (opening-screen fit, 3-step body scale, anti-ornament/kicker rules, material-grounded colour).
  - Design galleries & font/token references from `design/resources`: `https://fontshare.com/` (OFL/FFL fonts), `https://styles.refero.design/` (colour tokens & type scales), `https://navbar.gallery/` (navigation patterns), `https://www.cta.gallery/` (CTA/section pacing).

#### Search-grounded / Inferred (via `search_web` summaries; pages not directly loaded)
- **Utopia Fluid Type & Space** (`https://utopia.fyi/`): CSS `clamp()` modular type/space scales (`--step-*`, `--space-*`) that stay WCAG zoom-safe.
- **Louvre Abu Dhabi / TPTQ Arabic** (search-grounded via `tptq-arabic.com`): pairs humanist Latin sans (Frutiger) with a higher-contrast modern Arabic face calibrated for equal optical density.
- **Ithra / Tarek Atrissi** (search-grounded via `arabictypography.com`): Fatimid-Kufic-inspired geometric Arabic identity paired with a quiet neutral Latin sans for programme/archive clarity.
- **Khatt Foundation & 29LT** (search-grounded via `khtt.net`, `29lt.com`): *Typographic Matchmaking* and bi-script Arabic–Latin pairing metrics (optical size bump, generous line-height, zero tracking on Arabic).
- **National Museum of Oman, Bait Al Zubair & SQU Architecture** (search-grounded via `nm.gov.om`, `omanobserver.om`, `experienceoman.om`): white-plaster, warm limestone, deep-shadow pointed arches, and understated stone materiality.
- **IBM Carbon, GOV.UK Design System & Open Props** (search-grounded via `carbondesignsystem.com`, `service.gov.uk`, `open-props.style`, `open-design.ai`): semantic surface layering tokens and warm-neutral editorial palettes replacing pure white/black.
- **Tate, MoMA, Rijksmuseum, The Paris Review, Yale University Press, Typewolf & Fonts In Use** (search-grounded via `tate.org.uk`, `typewolf.com`, `blazetype.eu`): serif-led editorial voice paired with utilitarian sans-serif metadata (“museum label rule”) and asymmetric print-inspired pacing.
- **Open-licensed asset repositories** (search-grounded via `metmuseum.org`, `si.edu`, `wikimedia.org`, `phosphoricons.com`): Met Museum Open Access (CC0), Smithsonian Open Access (CC0), Wikimedia Commons (mixed—verify per file), Phosphor Icons (MIT).
