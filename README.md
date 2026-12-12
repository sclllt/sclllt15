# SCLLLT15 website

## Run it on your computer

**Windows:** double-click `run-dev.bat`.

**Mac or Linux:** run `./run-dev.sh` in a terminal.

Either way, the site builds, your browser opens at http://localhost:8080, and the page reloads by itself whenever you save a change in `src/`. Close the window (or press Ctrl+C) to stop it.

If you prefer the terminal: `npm run dev`.

You need Node.js 18 or newer (the LTS version from nodejs.org). There are no packages to install, so `npm install` isn't needed.

**Unzip into a new, empty folder.** Don't unzip over an older copy of the site. Files left over from an older version can end up in the build, and running `npm run dev` in an old folder shows the old site.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Build, serve on port 8080, open the browser, rebuild and reload on every change |
| `npm run build` | Build the finished site into `dist/` |
| `npm start` | Serve `dist/` without watching for changes |
| `node dev.mjs 3000` | Same as dev, on another port |
| `npm test` | Load every page and report script errors (run `npm install --no-save jsdom@24` once first) |
| `python3 tools/check-links.py dist` | Check links, alt text and missing styles |

If port 8080 is busy, the next free port is used, and the terminal shows which one.

## Where things are

- `src/pages/`: one file per page. The `<!--meta ...-->` line at the top holds the page title, description and scripts.
- `src/partials/layout.html`: the header, footer and menu shared by every page.
- `src/data/site.json`: names, dates, email, department, and the `siteUrl` to fill in before going live.
- `src/data/programme.json`: the programme. Set `published` to true once it's ready.
- `src/assets/`: styles, scripts, fonts, images and downloads.
- `src/assets/img/photos/`: drop real photos here. `PHOTOS.md` lists each one by file name and what it should show; until a photo is in, its spot shows a marked panel. `tools/prep-photos.py` resizes a photo, makes a phone copy and adds a credit (see `AGENTS.md`).
- `dist/`: the finished site. Upload this folder to the web host. You can also open `dist/index.html` straight from disk.

- `tools/`: the page test, the link check and the photo tool. Not part of the site.
- `src/studio/`: the conference design studio, published at `/tools/`, linked from the footer and kept out of the main menu and search. Open `http://localhost:8080/tools/` while `run-dev.bat` is running. See `AGENTS.md`.

`AGENTS.md` explains how the code fits together, for AI coding agents and developers (`CLAUDE.md` points to it). `SCLLLT15_website_guide.pdf`, delivered with this version, describes every page and lists ideas for later. `CHANGES.md` lists what changed in each version.
