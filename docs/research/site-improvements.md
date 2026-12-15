# Site improvements: what the research says

Four agents studied the site from different angles (conference sites and conventions, editorial design,
motion, and a page-by-page critique). They worked separately and reached the same diagnosis. This file
merges their recommendations, ranked, with a few observations of our own from the running site.
Full reports are in `reports/`. Nothing here is built yet.

## The diagnosis

"Polished but soul-less" comes from five patterns:

1. **One motif, stamped everywhere.** The SCLLLT mark and the rings appear in nine places: header,
   splash, the WebGL stage, the story finale, the home call-to-action, all six inner page heroes, every
   empty photo panel, the presenter story maker and the footer. Repeated that much, it stops being an
   identity and becomes wallpaper.
2. **Every page opens the same way.** All six inner pages begin with the same 600 to 700 px dark slab,
   rings and drawn mark, so the content starts below the fold and the pages look cloned.
3. **The scaffolding shows.** Empty photo panels print file names (`photos/about-team.jpg`), a note names
   `src/pages/about.html`, 13 dashed "Name · Role" boxes and three huge "coming soon" speaker arches.
   The Submit button quietly turns into "Ask the committee".
4. **Gates before content.** A 6-second splash, a logo that replays it, and an 8-step story pinned over
   nearly five screen heights, so the real SCLLLT 14 photos sit about 7,000 px down.
5. **No people, no voice.** No quotes, no past talk titles, no named organisers, nothing about what the
   day is like. The copy explains the acronym instead.

Our own notes from the running site: the rounded geometric sans with pill buttons reads like a fintech
landing page rather than a literature and translation conference; sections are separated by large empty
bands; the "5 fields / 2 ways / 250 words / 1 day" facts row is a startup-metrics trope.

## Ranked changes

| # | Change | Where | Effort | Watch out for |
|---|---|---|---|---|
| 1 | **Cut the gates.** Remove the timed splash, make the logo simply go home, and replace the pinned 8-step story with one calm screen. If the letter field stays, keep it inside the hero (it is the site's most original idea: Latin, Arabic and IPA letters) and pause it when off screen. | `index.html`, `home.js`, `hero.js`, `site.js` | M | Remove listeners with the DOM they belong to; `npm test` must stay clean; first paint must never be a blank navy screen. |
| 2 | **Lead with people.** Put a real SCLLLT 14 photo in or right under the hero (not lazy-loaded), then key dates, then what the day looks like. | `index.html` | S to M | LCP: first photo `fetchpriority="high"`. |
| 3 | **Three page-header types instead of one.** A light paper masthead for utility pages (FAQ, Programme, Presenters), a photo split for About and Venue, and the dark hero only on Home (and perhaps Call for papers). Stop injecting the rings and mark into every header. | `build.mjs` (`PHERO_ART`), `site.css` `.phero`, pages | M | The header is white-on-dark until scroll; light headers need it dark from the top (a body class). |
| 4 | **Warm the palette.** Move light surfaces from icy blue-grey to paper and limestone (about `#F7F4EE`, `#FCFBF8`, `#ECE6DB`, lines `#DCD5C9`), keep navy for the footer and one feature band, add one muted earthy accent next to SQU gold. | `site.css :root` | S | Re-check 4.5:1 on every text and surface pair, especially `--gold-ink`. |
| 5 | **Give it a literary voice in type.** Add an editorial serif for display, quotes and big numerals (Source Serif 4 or Fraunces, both OFL, already in `src/studio/fonts/`), keep Readex Pro for UI and labels, and use Amiri for Arabic titles beside English. | `site.css`, `layout.html` | S | Preload only regular and italic; never negative tracking on Arabic. |
| 6 | **Replace scaffolding with calm, honest states.** One line ("Keynotes announced in February") instead of three empty arches; a short note instead of 13 empty name boxes; quiet stone panels instead of navy gradients for missing photos; no file names in public. Label buttons for what they do today ("Prepare your abstract" until the form exists). | `programme.html`, `about.html`, `build.mjs`, `submit.js` | S | Keep `PHOTOS.md` listing the wanted photos even when the panel is hidden. |
| 7 | **Answer the questions students actually have.** Fee, eligibility beyond SQU, co-authors, certificates, talk length and Q&A, review criteria, an annotated example abstract, which gate to enter, where to park and pray, step-free access, A0 printing, HDMI and clickers. | `submit.html`, `faq.html`, `venue.html`, `presenters.html` | M | **Do not invent answers.** Every operational fact needs the committee; mark the rest `.ph-note`. |
| 8 | **Vary the rhythm.** Swap repeated three-card grids for ruled lists, a two-column themes index (drop the filler sixth card), asymmetric photo splits and one pull-quote band from a past presenter. | `submit.html`, `about.html`, `venue.html`, `presenters.html` | M | Mobile stacking of ruled columns. |
| 9 | **Budget the ornaments.** Keep the mark in header and footer and one hero moment; rings only on Home. Retire the tri-rule before headings, the gold diamonds before kickers and captions, and the `.cta` rings. | `site.css`, `layout.html` | S | Compensate with stronger type contrast between `h2` and body. |
| 10 | **Retune motion.** UI 150 to 300 ms (drawer 320 ms, not 990), reveals about 0.4 s and 10 px only on section heads and media, `scaleX` instead of animating `width`, the timeline bar fills when it comes into view, smooth `<details>` in the FAQ, starring a session updates in place, one consistent reduced-motion state. | `site.css`, `site.js`, `programme.js`, `faq.html` | S | Use view transitions on filter clicks only, never on keystrokes. |
| 11 | **Arabic with a job.** The Arabic conference title, an Arabic venue card visitors can show a driver, a short Arabic welcome on About; drop the lone decorative letters. | `index.html`, `venue.html`, `about.html` | S | Arabic wording needs a native reader before it goes live. |
| 12 | **Fix the header.** Put For presenters in the desktop menu; drop the large Search button (keep Ctrl+K and the footer link); keep the menu from colliding between 961 and 1100 px. | `build.mjs` NAV, `layout.html` | S | Header width at the breakpoint. |
| 13 | **Fix the venue photo crop.** The 2.36:1 building photo is forced into a 5:6 arch, losing most of it; use 16:10 or 3:2, or ask for an upright photo. | `index.html`, `photos.json` | S | Re-check the focus point. |
| 14 | **Tidy type and space tokens.** Replace about 18 one-off `clamp()` sizes with 6 fluid steps and 5 space steps (Utopia method). | `site.css` | M | Re-check wrapping on the hero, themes and footer at 390 and 1440 px. |

## Cut list

- The splash, and the logo's `?splash=1` replay.
- The pinned 8-step story and its floating Pause pill.
- `PHERO_ART` on every inner page, the rings and mark in empty photo panels, the `.cta` rings.
- "What the name stands for" on About (the hero and the splash already say it).
- The 2-link sticky sub-menu on Venue, and the campus description repeated three times there.
- The filler sixth "English only" card on Call for papers, and the themes text copied word for word on two pages.
- The empty speaker arches and empty committee boxes, until there is something to show.

## Needs the committee before it can be written

Fee and eligibility, co-authorship, certificates, talk length, review criteria, gate and hall names,
parking, prayer rooms, accessibility, printing, a past presenter's quote, past talk titles and numbers,
organiser names, the Arabic title and welcome text.

## Reference sites worth opening

- FFConf (ffconf.org): real people in the room above the fold, a human sentence, the next date.
- CSS Day (cssday.nl): light editorial page, what, when and why on first paint.
- Beyond Tellerrand (beyondtellerrand.com): one bold type voice, a ticket-like date card, photos in the main menu.
- Hay Festival (hayfestival.com): a literary festival on light paper with real readers and a language switch.
