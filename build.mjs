// SCLLLT15 site build. No dependencies: run `node build.mjs` (Node 18 or newer).
// Reads src/pages/*.html, wraps each in src/partials/layout.html, fills {{site.*}}
// from src/data/site.json and writes the finished site to dist/.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { skyline } from './tools/skyline.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = join(here, 'src'), OUT = join(here, 'dist');
const read = p => readFileSync(join(SRC, p), 'utf8');
const site = JSON.parse(read('data/site.json'));

// Display forms of the key dates, derived from site.dates so a date is changed in one place only.
// Pages use them as {{site.deadlineDate}} etc.; scripts read them from window.SITE.
const dateOf = id => site.dates.find(d => d.id === id)?.date;
// Written out by hand rather than with toLocaleDateString, whose punctuation changes between Node versions.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
for (const key of ['deadline', 'notice', 'conference']) {
  const iso = dateOf(key);
  if (!iso) throw new Error(`site.json: dates is missing "${key}"`);
  const [y, m, d] = iso.split('-').map(Number), wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  site[key + 'Short'] = `${d} ${MONTHS[m - 1]}`;              // 12 January
  site[key + 'Long'] = `${d} ${MONTHS[m - 1]} ${y}`;          // 12 January 2027
  site[key + 'Date'] = `${wd} ${d} ${MONTHS[m - 1]} ${y}`;    // Tuesday 12 January 2027
  site[key + 'Weekday'] = wd;                               // Tuesday
}
const programme = JSON.parse(read('data/programme.json'));
const layout = read('partials/layout.html');
const v = Date.now().toString(36);

const escAttr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escText = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// JSON inside a <script>: keep "</script>" and "<!--" from closing or confusing the tag.
const scriptJson = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const siteUrl = (site.siteUrl || '').replace(/\/+$/, '');

// The menu. Five pages in the header; the full-screen menu adds Home and the page for presenters.
// A page can light up a menu item that isn't its own with "nav" in its meta (presenters.html lights "Call for papers").
const NAV = [['index.html', 'Home'], ['about.html', 'About'], ['submit.html', 'Call for papers'], ['programme.html', 'Programme'], ['venue.html', 'Venue'], ['faq.html', 'FAQ']];
const DRAWER = [['index.html', 'Home'], ...NAV, ['presenters.html', 'For presenters']];
const cur = (href, page, section) => href === page ? ' aria-current="page"' : href === section ? ' class="sec"' : '';

// ---------- photo spots ----------
// <x-photo name="home-hall" ratio="3/2" want="What the photo should show" alt="..." caption="..." class="..."></x-photo>
// If src/assets/img/photos/<name>.(webp|jpg|jpeg|png|avif) exists, the build puts that photo in.
// If not, it draws a marked "Photo to come" panel in the conference colours, so nothing looks broken.
// Every spot is listed in PHOTOS.md (rewritten by each build), which is the list of photos to ask for.
// Set "_photoNotes": false in site.json to hide the wording inside the empty panels (they stay as plain colour).
const PHOTO_DIR = join(SRC, 'assets/img/photos');
const PHOTO_EXT = ['webp', 'jpg', 'jpeg', 'png', 'avif'];
const photoSpots = new Map();
const PHOTO_META = join(PHOTO_DIR, 'photos.json');
const photoMeta = existsSync(PHOTO_META) ? JSON.parse(readFileSync(PHOTO_META, 'utf8')) : {};
const unesc = s => String(s).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function photos(html, file) {
  let n = 0;
  return html.replace(/<x-photo\b([^>]*)>\s*<\/x-photo>/g, (_, attrs) => {
    const a = Object.fromEntries([...attrs.matchAll(/([a-z-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
    if (/\snocredit\b/.test(attrs) && a.nocredit === undefined) a.nocredit = '';
    if (/\squiet\b/.test(attrs) && a.quiet === undefined) a.quiet = '';
    if (!/^[a-z0-9-]+$/.test(a.name || '')) throw new Error(`${file}: <x-photo> needs a name made of a-z, 0-9 and -`);
    if (!a.want) throw new Error(`${file}: <x-photo name="${a.name}"> needs want="..." (what the photo should show)`);
    const ratio = a.ratio || '3/2';
    if (!/^\d+(\.\d+)?\/\d+(\.\d+)?$/.test(ratio)) throw new Error(`${file}: <x-photo name="${a.name}"> ratio must look like 3/2`);
    const ext = PHOTO_EXT.find(e => existsSync(join(PHOTO_DIR, `${a.name}.${e}`)));
    const spot = photoSpots.get(a.name) || { want: unesc(a.want), uses: [], file: ext ? `${a.name}.${ext}` : '' };
    if (!spot.uses.some(u => u.file === file && u.ratio === ratio)) spot.uses.push({ file, ratio });
    photoSpots.set(a.name, spot);
    const cls = ['photo', ext ? '' : 'photo-empty', ext ? '' : `tone-${'abc'[n++ % 3]}`, a.class || ''].filter(Boolean).join(' ');
    const cap = a.caption ? `<figcaption>${a.caption}</figcaption>` : '';
    if (ext) {
      // photos.json (written by tools/prep-photos.py) adds size, an 800 px copy for phones, a credit and a focus point
      const pm = photoMeta[a.name] || {};
      const src = `assets/img/photos/${a.name}.${ext}?v=${v}`;
      const set = pm.small && pm.w ? ` srcset="assets/img/photos/${a.name}-${pm.small}.webp?v=${v} ${pm.small}w, ${src} ${pm.w}w" sizes="${a.sizes || '(max-width: 760px) 100vw, 70vw'}"` : '';
      const dims = pm.w && pm.h ? ` width="${pm.w}" height="${pm.h}"` : '';
      const pos = pm.pos ? `;--pos:${pm.pos}` : '';
      // the credit joins the caption, or sits on the photo when there is none; nocredit="" leaves it to the page
      // credits are kept in docs/CREDITS.md, not printed on the pages
      const showCredit = false;
      const capC = a.caption ? `<figcaption>${a.caption}${showCredit ? ` <span class="photo-by">${pm.source ? `<a href="${escAttr(pm.source)}" target="_blank" rel="noopener">${pm.credit}</a>` : pm.credit}</span>` : ''}</figcaption>` : '';
      const by = pm.source ? `<a href="${escAttr(pm.source)}" target="_blank" rel="noopener">${pm.credit}</a>` : pm.credit;
      const credit = showCredit && !a.caption ? `<small class="photo-credit">${by}</small>` : '';
      return `<figure class="${cls}" style="--ar:${ratio}${pos}"><img src="${src}"${set}${dims} alt="${a.alt || ''}" loading="lazy" decoding="async">${credit}${capC}</figure>`;
    }
    // no photo yet: a quiet="" spot shows nothing; others show a calm panel. What is wanted, and the file
    // name, go to PHOTOS.md for the committee, never onto the public page.
    if (a.quiet !== undefined) return '';
    const notes = site._photoNotes === false ? '' : `<span class="photo-label">Photo to come</span>`;
    return `<figure class="${cls}" style="--ar:${ratio}" data-photo="${a.name}"><div class="photo-ph" role="img" aria-label="Photo to come">${notes}</div>${cap}</figure>`;
  });
}

// Every inner page heading (<section class="phero">) ends on a line of stepped battlements, the shurfa
// of Omani forts (drawn in site.css). One quiet motif, once per page.
// the Omani skyline under each page's hero: drawn by rule (tools/skyline.mjs), a different one per page
const PHERO_ART = seed => `<div class="phero-art" aria-hidden="true">${skyline(seed)}</div>`;

// A page whose meta has "redirect" is an old address kept working: a tiny page that sends visitors on.
const redirectPage = (to, title) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escText(title)} | SCLLLT15</title><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${escAttr(to)}">
<script>var t=${scriptJson(to)},h=t.indexOf('#');location.replace(h<0?t+location.search+location.hash:t.slice(0,h)+location.search+t.slice(h));</script>
<style>body{font:17px/1.6 system-ui,sans-serif;background:#0B2232;color:#E6F0F7;display:grid;place-items:center;min-height:100vh;margin:0}a{color:#90BEDF}</style>
</head><body><p>${escText(title)} has moved. <a href="${escAttr(to)}">Go there now</a>.</p></body></html>
`;

// {{site.key}} anywhere in a page or the layout. Text-escaped, since values may hold "&".
const fillSite = s => s.replace(/\{\{site\.([a-zA-Z]+)\}\}/g, (m, k) => k in site ? escText(site[k]) : m);

// GitHub Pages resolves /about to about.html. Keep explicit filenames for offline builds.
const pages = readdirSync(join(SRC, 'pages')).filter(f => f.endsWith('.html')).sort();
const publishing = process.argv.includes('--pages');
const pagePath = file => file === 'index.html' ? '' : publishing ? file.slice(0, -5) : file;
function cleanLinks(text) {
  if (!publishing) return text;
  return text.replace(/(["']|; url=)([\w-]+\.html)(?=["'?#])/g, (match, prefix, file) =>
    pages.includes(file) ? prefix + (pagePath(file) || './') : match);
}

const publicSite = Object.fromEntries(Object.entries(site).filter(([k]) => !k.startsWith('_')));
publicSite.submitHref = site.submitUrl || pagePath('submit.html') + '#how';
publicSite.submitLabel = site.submitUrl ? 'Open the submission form' : 'The link to the form will be added here soon.';

const ld = {
  '@context': 'https://schema.org', '@type': 'Event',
  name: `${site.fullName} (${site.name})`,
  startDate: site.dates.find(d => d.id === 'conference')?.date, endDate: site.dates.find(d => d.id === 'conference')?.date,
  eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled',
  location: { '@type': 'Place', name: `${site.college}, ${site.university}`, address: site.city },
  organizer: { '@type': 'Organization', name: `${site.department}, ${site.university}`, email: site.email },
  description: 'An annual student conference for undergraduate and postgraduate research, annotated translation and creative writing.',
  ...(siteUrl ? { url: siteUrl + '/', image: siteUrl + '/assets/img/og.jpg' } : {})
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// <x-squ></x-squ>: the SQU lockup as crest plus live text, so it stays sharp at any size. Add class="light" on dark bands.
const squLock = html => html.replace(/<x-squ(?: class="([^"]*)")?><\/x-squ>/g, (_, c) =>
  `<span class="squ-lock${c ? ' ' + c : ''}"><img src="assets/img/squ-crest-sm.webp?v=${v}" alt="" width="80" height="100" loading="lazy"><span class="squ-txt"><span lang="ar" dir="rtl">جامعة السلطان قابوس</span><span>Sultan Qaboos University</span></span></span>`);

// search: every page, every section with an id, and every question on the FAQ, as plain text.
// Written to assets/js/search-index.js and loaded the first time someone opens the search.
const searchIndex = [];
const plain = h => h.replace(/<figure class="photo photo-empty[\s\S]*?<\/figure>/g, ' ').replace(/<(script|style|svg|select)\b[\s\S]*?<\/\1>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
function collect(file, meta, body) {
  if (file === '404.html') return;
  const page = fillSite(meta.title).split(' | ')[0];
  searchIndex.push({ t: page, u: file, s: fillSite(meta.description), x: plain(body).slice(0, 1200) });
  for (const m of body.matchAll(/<section\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)) {
    const h = m[2].match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/);
    if (!h || m[1] === 'today') continue;
    searchIndex.push({ t: plain(h[1]), p: page, u: `${file}#${m[1]}`, x: plain(m[2].replace(h[0], '')).slice(0, 600) });
  }
  for (const m of body.matchAll(/<details id="([^"]+)"><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g))
    searchIndex.push({ t: plain(m[2]), p: page, u: `${file}#${m[1]}`, x: plain(m[3]).slice(0, 500) });
}

const urls = [];
for (const file of pages) {
  let body = read(join('pages', file));
  const m = body.match(/^<!--meta (\{[\s\S]*?\})-->\n?/);
  if (!m) throw new Error(`${file}: missing <!--meta {...}--> header`);
  const meta = JSON.parse(m[1]);
  if (meta.redirect) { writeFileSync(join(OUT, file), cleanLinks(redirectPage(meta.redirect, meta.title || file))); continue; }
  body = squLock(photos(fillSite(body.slice(m[0].length)), file));
  collect(file, meta, body);
  body = body.replace(/<section class="phero"([^>]*)>/, m => m + PHERO_ART(file));
  // campus photos behind the home hero, faint and tinted, cross-fading (see .hero-photos in site.css)
  body = body.replace(/<x-hero-photos names="([a-z0-9,-]+)"><\/x-hero-photos>/g, (_, names) => `<div class="hero-photos" aria-hidden="true">${names.split(',').map((n, i) => {
    if (!existsSync(join(SRC, 'assets/img/photos', n + '.webp'))) throw new Error(`${file}: hero photo ${n} is missing`);
    // only the first photo loads with the page; hero.js fetches each of the others just before its chapter
    return i ? `<i data-bg="assets/img/photos/${n}.webp" style="--i:${i}"></i>` : `<i style="background-image:url(assets/img/photos/${n}.webp);--i:${i}"></i>`; }).join('')}</div>`);
  body = body.replace(/<x-skyline(?: class="([a-z-]+)")?><\/x-skyline>/g, (_, cls, i) => `<div class="${cls || 'hero-sky'}" aria-hidden="true">${skyline(file + ':' + (cls || 'hero') + i, cls ? { height: 110, scale: 1.1, width: 1400 } : { height: 140, scale: 1.3 })}</div>`);
  // Classic deferred scripts (not modules), so the site also works when dist/index.html is opened straight from disk.
  const scripts = (meta.scripts || []).map(s => `<script src="assets/js/${s}.js?v=${v}" defer></script>\n`).join('');
  const path = pagePath(file);
  const seo = siteUrl
    ? `<link rel="canonical" href="${escAttr(siteUrl + '/' + path)}">\n<meta property="og:url" content="${escAttr(siteUrl + '/' + path)}">\n<meta property="og:image" content="${escAttr(siteUrl)}/assets/img/og.jpg">\n<meta name="twitter:image" content="${escAttr(siteUrl)}/assets/img/og.jpg">\n`
    : `<!-- Set siteUrl in src/data/site.json to add canonical links and an absolute social image. -->\n<meta property="og:image" content="assets/img/og.jpg">\n`;
  const vars = {
    title: escAttr(fillSite(meta.title)), description: escAttr(fillSite(meta.description)), bodyClass: escAttr(meta.bodyClass || ''),
    v, seo, scripts, content: body,
    nav: NAV.map(([h, t]) => `<a href="${h}"${cur(h, file, meta.nav)}>${t}</a>`).join(''),
    drawer: DRAWER.map(([h, t]) => `<li><a href="${h}"${cur(h, file, meta.nav)}>${t}</a></li>`).join(''),
    siteJson: scriptJson(publicSite), ldJson: scriptJson(ld),
    programmeScript: meta.programme ? `<script>window.PROGRAMME=${scriptJson(programme)};</script>\n` : ''
  };
  let html = layout.replace(/\{\{(title|description|bodyClass|v|seo|scripts|content|nav|drawer|siteJson|ldJson|programmeScript)\}\}/g, (_, k) => vars[k]);
  html = squLock(fillSite(html));
  if (/\{\{[a-zA-Z.]+\}\}/.test(html)) throw new Error(`${file}: unfilled ${html.match(/\{\{[a-zA-Z.]+\}\}/)[0]}`);
  writeFileSync(join(OUT, file), cleanLinks(html));
  if (file !== '404.html') urls.push(path);
}

// assets, copied as they are. Scripts in assets/js are wrapped in their own strict function scope,
// so names in one file can't clash with another now that they load as classic scripts.
function copyDir(from, to) {
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from)) {
    const a = join(from, f), b = join(to, f);
    if (statSync(a).isDirectory()) copyDir(a, b);
    else if (f.endsWith('.js') && from.endsWith(join('assets', 'js'))) writeFileSync(b, `(() => {\n'use strict';\n${cleanLinks(readFileSync(a, 'utf8'))}\n})();\n`);
    else copyFileSync(a, b);
  }
}
copyDir(join(SRC, 'assets'), join(OUT, 'assets'));
// the stylesheet ships without its comments (src/ keeps them for people)
{ const css = join(OUT, 'assets/css/site.css'); writeFileSync(css, readFileSync(css, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n+/g, '\n')); }
mkdirSync(join(OUT, 'data'), { recursive: true });
writeFileSync(join(OUT, 'data/site.json'), JSON.stringify(publicSite, null, 2));
writeFileSync(join(OUT, 'data/programme.json'), JSON.stringify(programme, null, 2));
writeFileSync(join(OUT, 'assets/js/search-index.js'), `window.SEARCH_INDEX=${cleanLinks(scriptJson(searchIndex))};\n`);

// the private design studio at /studio/ (library) and /studio/static/ (the studio), sharing
// /studio/shared/: copied as it is (its scripts are not wrapped), with this build's conference facts.
// It is not in the menus, the search index or the sitemap, and its page carries a noindex tag.
if (existsSync(join(SRC, 'studio'))) {
  copyDir(join(SRC, 'studio'), join(OUT, 'studio'));
  writeFileSync(join(OUT, 'studio/shared/js/site-data.js'), `window.SITE=${scriptJson(publicSite)};\nwindow.PROGRAMME=${scriptJson(programme)};\n`);
  // the shared photo library (Wikimedia Commons, credited): each photo is an asset 'photo:<name>', so saved
  // designs keep working wherever the studio is served from
  const photoMeta = join(SRC, 'studio/shared/photos/photos.json');
  if (existsSync(photoMeta)) {
    const list = Object.entries(JSON.parse(readFileSync(photoMeta, 'utf8'))).map(([id, m]) => ({ id: 'photo:' + id, name: id, ...m }));
    writeFileSync(join(OUT, 'studio/shared/js/photos.js'), `/* written by build.mjs from shared/photos/photos.json */\n(function (G) { const SCL = G.SCL = G.SCL || {}; SCL.ASSETS = SCL.ASSETS || {};\n  const base = new URL('../photos/', document.currentScript.src).href;\n  SCL.PHOTOS = ${scriptJson(list)}.map(p => ({ ...p, src: base + p.name + '.webp', thumb: base + p.name + '-600.webp' }));\n  for (const p of SCL.PHOTOS) SCL.ASSETS[p.id] = p.src;\n  SCL.photoInfo = id => SCL.PHOTOS.find(p => p.id === id);\n})(window);\n`);
  }
  // the motion studio is retired (kept outside the site as a zip): its old addresses lead to the library
  for (const [dir, to] of [['studio/animated', '../'], ['animation-studio', '../studio/']]) {
    mkdirSync(join(OUT, dir), { recursive: true });
    writeFileSync(join(OUT, dir, 'index.html'), redirectPage(to, 'SCLLLT15 Studio').replace('<meta name="robots" content="noindex">', '<meta name="robots" content="noindex, nofollow">'));
  }
}
for (const f of ['photos.json', 'README.txt']) rmSync(join(OUT, 'assets/img/photos', f), { force: true });

if (siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${escText(siteUrl + '/' + u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
} else {
  // No address yet: ask search engines to stay away from previews.
  writeFileSync(join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
}
// PHOTOS.md: every photo spot on the site, what it should show, and whether its file is in yet.
const spots = [...photoSpots.entries()].sort((a, b) => a[0].localeCompare(b[0]));
const missing = spots.filter(([, s]) => !s.file);
const shape = r => { const [w, h] = r.split('/').map(Number); return w > h ? `landscape ${r.replace('/', ':')}` : w < h ? `portrait ${r.replace('/', ':')}` : 'square'; };
writeFileSync(join(here, 'PHOTOS.md'), `# Photos for the SCLLLT15 website

This file is written by the build (\`npm run build\`), so edit the \`<x-photo>\` tags in \`src/pages/\`, not this list.

The site has ${spots.length} photo spots. ${missing.length ? `${missing.length} still show a marked "Photo to come" panel.` : 'All of them have a photo.'}

**To add a photo:** save it as \`src/assets/img/photos/<file name>.jpg\` (\`.webp\` or \`.png\` also work), then run \`npm run build\` or restart \`npm run dev\`. The panel is replaced by the photo, cropped to the shape below.

**Good photos for the web:** at least 1600 pixels on the long side, under about 500 KB (export as JPEG at 80% quality, or WebP), sharp, and with the main subject near the middle so the crop keeps it. Only use photos where the people in them are happy to appear on the website.

| Spot | File name | What it should show | Shape | Used on | In yet? |
|---|---|---|---|---|---|
${spots.map(([name, s], i) => `| ${i + 1} | \`${s.file || name + '.jpg'}\` | ${s.want.replace(/\|/g, '/')} | ${[...new Set(s.uses.map(u => shape(u.ratio)))].join(', then ')} | ${s.uses.map(u => u.file).join(', ')} | ${s.file ? 'Yes' : 'Not yet'} |`).join('\n')}

A spot used on two pages with two shapes is cropped from the same photo, so leave some space around the subject.
`);
if (missing.length) console.log(`Photo spots still waiting for a photo: ${missing.map(([n]) => n).join(', ')} (see PHOTOS.md)`);

console.log(`Built ${pages.length} pages into dist/ (v=${v})${siteUrl ? '' : '. siteUrl is empty, so no sitemap and robots.txt blocks indexing.'}`);
if (!existsSync(join(OUT, 'assets/js/hero.js'))) console.warn('Warning: assets/js/hero.js is missing.');
