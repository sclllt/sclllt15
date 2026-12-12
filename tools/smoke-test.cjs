// Loads every page of a built site in jsdom, runs its scripts, and reports script errors and leftover markers.
// Usage: npm run build, then `node tools/smoke-test.cjs dist [ISO time]` (the time fakes "now" to test date states,
// e.g. 2027-03-16T10:30:00+04:00 for the conference day). Needs jsdom, which the site itself does not:
// install it once with `npm install --no-save jsdom@24`.
let jsdom;
try { jsdom = require('jsdom'); } catch { console.log('smoke-test needs jsdom: run  npm install --no-save jsdom@24  then try again.'); process.exit(1); }
const { JSDOM, VirtualConsole, ResourceLoader } = jsdom;
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const dist = path.resolve(process.argv[2] || 'dist');
const fakeNow = process.argv[3]; // optional ISO time to test date states
const pages = fs.readdirSync(dist).filter(f => f.endsWith('.html'));
const BAD = /\b(dot|dots|pulse|blink|badge|chip|chips|pill|status|live-dot|story-dots|story-step|tl-now|ticker|grain|kbtn)\b/;

process.on('unhandledRejection', e => console.log('  UNHANDLED: ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')));
process.on('uncaughtException', e => console.log('  UNCAUGHT: ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')));
(async () => {
  let total = 0;
  for (const f of pages) {
    const errs = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', e => { const m = String(e.message || e); if (!/Not implemented: (HTMLCanvasElement|window\.scrollTo|navigation)|Could not load iframe: "https:/.test(m)) errs.push(m.split('\n')[0]); });
    vc.on('error', (...a) => errs.push('console.error: ' + a.join(' ').slice(0, 200)));
    const dom = await JSDOM.fromFile(path.join(dist, f), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc, url: pathToFileURL(path.join(dist, f)).href,
      beforeParse(w) {
        if (fakeNow) { const T = Date.parse(fakeNow), D = w.Date, off = T - D.now(); w.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off); } static now() { return D.now() + off; } }; }
        w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
        w.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe(el) { this.cb([{ target: el, isIntersecting: true, intersectionRatio: 1 }], this); } unobserve() {} disconnect() {} };
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        w.scrollTo = () => {}; w.Path2D = class { constructor() {} }; w.HTMLElement.prototype.scrollIntoView = () => {};
        w.document.fonts = { ready: Promise.resolve(), load: () => Promise.resolve([]), check: () => true, addEventListener() {} };
        const fake = () => new Proxy(function () {}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) : k === 'canvas' ? null : fake(), set: () => true, apply: () => fake() });
        w.HTMLCanvasElement.prototype.getContext = function (k) { return k === '2d' ? fake() : null; };
        w.HTMLCanvasElement.prototype.toBlob = function (cb) { cb(null); }; w.HTMLCanvasElement.prototype.toDataURL = () => 'data:,';
        w.HTMLDialogElement && (w.HTMLDialogElement.prototype.showModal = function () { this.open = true; });
      }
    });
    const w = dom.window;
    await new Promise(r => w.addEventListener('load', r));
    await new Promise(r => setTimeout(r, 5000));
    const d = w.document;
    const marks = [...d.querySelectorAll('[class]')].filter(e => BAD.test(e.getAttribute('class'))).map(e => e.tagName.toLowerCase() + '.' + e.getAttribute('class'));
    const hidden = [...d.querySelectorAll('.rv')].filter(e => !e.classList.contains('in')).length;
    const info = `SCLLLT:${!!w.SCLLLT} js:${d.documentElement.classList.contains('js')} splashing:${d.documentElement.classList.contains('splashing')} rvNotShown:${hidden}`;
    const empties = [...d.querySelectorAll('[data-next-label],[data-days],[data-timeline] .tl-pts,[data-now],[data-list]')].filter(e => !e.textContent.trim()).map(e => e.outerHTML.slice(0, 60));
    console.log(`${f}: ${info}${errs.length ? '\n  ERRORS: ' + [...new Set(errs)].join('\n  ERRORS: ') : ''}${marks.length ? '\n  MARKERS: ' + marks.join(', ') : ''}${empties.length ? '\n  EMPTY: ' + empties.join(' | ') : ''}`);
    total += errs.length + marks.length;
    w.close();
  }
  console.log('issues:', total);
  process.exit(0);
})();
