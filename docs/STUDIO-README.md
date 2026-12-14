# SCLLLT15 Studio

A private design studio for the 15th Student Conference on Language, Linguistics, Literature & Translation. It works like a small Canva made for the conference: pick a layout, change the words, colours, type and artwork, then download a PNG, JPG or a print-ready PDF.

Everything runs in the browser on your computer. Photos you add are not uploaded anywhere. Designs save themselves in the browser as you work.

## Open it

- Run `npm run dev` in the website folder, then open `http://localhost:8080/studio/` (the library) and pick Static (or use the "Design studio" link in the footer).
- You need Node.js 18 or newer (the LTS version from nodejs.org). Nothing else to install.
- Opening the file straight from the folder also works, but the browser then blocks the fonts, so use `npm run dev`.

On the website it lives at `/studio/static/`, reached from the library at `/studio/`, linked only from the footer, with a `noindex` tag. The source is `src/studio/`; see `AGENTS.md` in the root.

## Videos

The **Motion** button at the top opens the animation studio, which turns these same layouts into Reels,
Stories and hall-screen loops with music. See `docs/ANIMATION-STUDIO.md`.

## What it makes

92 layouts in 17 kinds:

| Kind | Layouts | Sizes |
|---|---|---|
| Posters | 12 | A3, A4, A2, A3 landscape, roll-up banner |
| Instagram posts | 12 | 4:5, 1:1, 16:9 |
| Stories | 12 | 9:16 |
| Website and email banners | 8 | 3:1 header, email header, roll-up, 16:9 |
| Deadline reminders | 6 | post, Story |
| Countdowns | 4 | post, Story, slide (counts the days by itself) |
| Speaker cards | 4 | post, Story, slide (with photo) |
| Presenter cards ("I'm presenting at SCLLLT15") | 3 | post, Story |
| Quote cards | 4 | post, Story |
| Thank-you posts | 3 | post, Story, slide |
| Slides and hall screens | 6 | 16:9 (title, welcome, section, up next, break, questions) |
| Room and direction signs | 4 | A4 and A3 landscape |
| Name badges | 3 | A6, 4 × 3 in |
| Table tents | 2 | A4, folds in half |
| Certificates | 5 | A4 landscape |
| Programme sheets | 3 | A4, A3 |
| Story highlight covers | 1 | 9:16 |

Every layout can be shown in **12 colour themes**, **12 type pairings** (each with an Arabic font), **20 kinds of generated artwork**, in English, Arabic (mirrored right to left) or both. Any layout can be resized to any of the 17 sizes.

## New in version 12

- **Ideas** (the sparkle button, or V): ideas open in their own drawer and never move the page. Pick a kind (All, Colours, Type, Layouts, Artwork, Bold mixes). Click one to use it, and the next set shows ideas near your pick. **New set** (Shift+V) brings fresh ones; every set has a number you can type in again later. Star an idea with ☆ to keep it in **Starred** for any design.
- **Right-click** anything (or **press and hold** on an iPad or phone) for its menu: copy, cut, paste, duplicate, copy style and paste style, layer order, lock in place, hide. On empty space: paste here, select all, add text here, ideas, colours and type, fit the page, the hand tool, undo, download.
- **Brand**: the SCLLLT15 mark (colour, navy, white, gold), its three pieces, the SQU crest at 1024 and 2048 px, ornaments, brand colours and fonts. Click to add, drag onto the page, or download all the files as one ZIP. The SQU crest belongs to the university; use it only for university work.
- **Hand tool** (H) for moving around the page with one finger or the mouse.
- **History** goes back to any earlier step, and **Saved versions** keeps named copies of a design.

## What to try first

1. Pick **Instagram posts → Arch window**, then open **Ideas** (the sparkle button) and click an idea you like. The next set grows from your pick.
2. Open **Style** and click through the colour themes and type pairings. Turn on **Keep this style** and pick other templates: the look follows you.
3. Click **العربية** at the top to see the same design in Arabic.
4. Pick **Name badges**, open **Many at once**, paste a list of names from Excel, and download A4 sheets with cut marks.
5. **Download → Every size** gives one design as a post, a Story, a WhatsApp image, a website header and an A4 poster in one ZIP.

## Finding your way

- The studio opens in **light mode**. The sun and moon button at the top switches to dark, and it remembers your choice.
- **New** opens the start screen: pick the kind of thing you need, or carry on with a recent design.
- **Ctrl+K** (or the search box at the top) finds anything: a layout, a size, a colour theme, a font pairing, an action, or a field such as "Change the date". Type a few letters and press Enter.
- A short guide walks you through the first design: pick a layout, change the words, check it, download it. It shows once; **?** brings back all the shortcuts and the guide.
- **Check** looks over the design before it goes out: words that are too small for the size, words running off the page, words on top of each other, colours too close to read, text where Instagram puts its own buttons on a Story, sample words still in place and empty photo frames. Most notes have a **Fix it** button. The number on the button shows how many things need a look.

## Editing

- Click to select. A small bar appears above it with the things you use most (bigger, smaller, line up, duplicate, layer order, delete).
- Drag to move. It snaps to the page centre and to other elements; hold Alt to stop snapping. Arrows nudge (Shift for 10).
- Drag a corner handle to resize, the round handle above to turn (Shift for 15° steps).
- Double-click words to type on the page. Put `*stars*` around words to set them in the accent italic. For long words, set **Fit** to "Shrink long words to fit the box".
- Ctrl+Z / Ctrl+Y undo and redo, Ctrl+D duplicates, `[` and `]` change layer order, Ctrl+[ and Ctrl+] change text size, Ctrl+S saves, Ctrl+E downloads.
- Drop or paste a photo onto the page. The right-hand panel has duotone, black and white, crop, zoom and frame shapes.

## Picking several things

- **Shift-click** adds or removes things one at a time. **Drag a box** on an empty part of the page to pick everything it touches. **Ctrl+A** picks everything.
- Drag any of them to move them all together, or drag a corner of the group box to resize them together (words grow with it).
- The panel on the right lines them up (left, centre, right, top, middle, bottom), spaces three or more out evenly, makes them bigger or smaller together, duplicates or deletes them.
- Escape lets go.

## Moving around the page

- Hold **Space** and drag, or drag with the middle mouse button, to move around. A trackpad's two-finger scroll moves too.
- **Ctrl + scroll** (or a trackpad pinch) zooms at the pointer. Ctrl+0 fits the page to the screen, Ctrl+1 shows it at 100%, Ctrl+= and Ctrl+- zoom in and out.
- Click the zoom number at the bottom for Fit, Fill the width, 50%, 100% and 200%.
- On an iPad or phone: drag on empty space with one finger to move around, pinch with two to zoom, double-tap empty space to fit, tap to select, and press and hold for the menu.
- **H** turns on the hand tool, so any drag moves around the page.

## Printing

- Print sizes download as PDF at the true paper size (300 dpi; very large banners drop a little so the browser can manage them).
- Tick "3 mm bleed and crop marks" if the print shop asks for bleed.
- Scan every QR code with a phone before printing.

## Please check

- The Arabic wording, beyond the department and university names, is a first draft written for the studio.
- The programme rows, speaker names and badge names are placeholders until you type the real ones.
- The Instagram handle and hashtag come from the website's `site.json`.

## Files

- `src/studio/static/` – the studio itself (with `src/studio/shared/` for what both studios use). The website build copies it to `dist/studio/` and fills in `js/site-data.js` from `site.json`.
- `docs/STUDIO-CREDITS.md` – fonts, code and licences. The font licence texts are in `src/studio/shared/fonts/licences/`.
