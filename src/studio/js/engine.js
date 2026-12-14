/* SCLLLT15 Studio: the drawing engine. Turns a design (a list of elements) into pixels on a 2D canvas.
   Runs in the browser and, for the render tests, in Node with @napi-rs/canvas (see test/render.cjs).
   Colours written '@ink', '@acc' ... and fonts written '@head', '@body', '@ar' are resolved from the
   design's theme and type pairing at draw time, so a theme change never needs a rebuild. */
(function (G) {
  'use strict';
  const SCL = G.SCL = G.SCL || {};

  /* ---------- environment (Node replaces these) ---------- */
  SCL.env = SCL.env || {
    canvas(w, h) { const c = G.document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; },
    loadImage(src) { return new Promise((ok, no) => { const i = new G.Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
  };

  /* ---------- seeded randomness and noise ---------- */
  function rng(seed) { let a = (seed >>> 0) || 1; const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    r.range = (a, b) => a + r() * (b - a); r.int = (a, b) => Math.floor(a + r() * (b - a + 1)); r.pick = arr => arr[Math.floor(r() * arr.length)]; r.chance = p => r() < p; return r; }
  function noise2(seed) {
    const p = new Uint8Array(512), r = rng(seed * 7 + 3), perm = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const g = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + t * (b - a);
    const dot = (h, x, y) => { const v = g[h & 7]; return v[0] * x + v[1] * y; };
    const n = (x, y) => { const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
      const u = fade(x), v = fade(y), a = p[X] + Y, b = p[X + 1] + Y;
      return lerp(lerp(dot(p[a], x, y), dot(p[b], x - 1, y), u), lerp(dot(p[a + 1], x, y - 1), dot(p[b + 1], x - 1, y - 1), u), v) * 0.7071 + 0.5 - 0.5; };
    n.fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * n(x * f, y * f); a *= 0.5; f *= 2; } return s; };
    return n;
  }
  SCL.rng = rng; SCL.noise2 = noise2;
  SCL.hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* ---------- colour ---------- */
  const hex = c => { c = String(c).trim(); if (c[0] !== '#') return [0, 0, 0]; if (c.length === 4) c = '#' + [...c.slice(1)].map(x => x + x).join(''); const n = parseInt(c.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  SCL.color = {
    hex, toHex,
    mix: (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); },
    alpha: (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; },
    lum: c => { const [r, g, b] = hex(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; },
    contrast(a, b) { const x = this.lum(a), y = this.lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  };

  /* ---------- fonts ----------
     key: family name for CSS; w: weights the file covers; it: has a true italic; ar: draws Arabic.
     dy nudges the optical centre of a line (fraction of the size). lh: suggested line height for display. */
  SCL.FONTS = {
    readex: { fam: 'SCL Readex', label: 'Readex Pro', file: ['readex.woff2'], w: [200, 700], ar: true, lh: 1.08, kind: 'sans' },
    serif: { fam: 'SCL Source Serif', label: 'Source Serif 4', file: ['serif.woff2'], itFile: 'serif-italic.woff2', w: [300, 800], it: true, lh: 1.06, kind: 'serif' },
    fraunces: { fam: 'SCL Fraunces', label: 'Fraunces', file: ['fraunces.woff2'], itFile: 'fraunces-italic.woff2', w: [300, 900], it: true, lh: 1.0, kind: 'serif' },
    instrument: { fam: 'SCL Instrument Serif', label: 'Instrument Serif', file: ['instrument.woff2'], itFile: 'instrument-italic.woff2', w: [400, 400], it: true, lh: 0.98, kind: 'serif' },
    cormorant: { fam: 'SCL Cormorant', label: 'Cormorant Garamond', file: ['cormorant.woff2'], itFile: 'cormorant-italic.woff2', w: [300, 700], it: true, lh: 1.02, kind: 'serif' },
    unbounded: { fam: 'SCL Unbounded', label: 'Unbounded', file: ['unbounded.woff2'], w: [300, 900], lh: 1.06, kind: 'display' },
    anton: { fam: 'SCL Anton', label: 'Anton', file: ['anton.woff2'], w: [400, 400], lh: 1.0, kind: 'display', caps: true },
    grotesk: { fam: 'SCL Space Grotesk', label: 'Space Grotesk', file: ['grotesk.woff2'], w: [300, 700], lh: 1.02, kind: 'sans' },
    bricolage: { fam: 'SCL Bricolage', label: 'Bricolage Grotesque', file: ['bricolage.woff2'], w: [300, 800], lh: 1.0, kind: 'sans' },
    bricolageN: { fam: 'SCL Bricolage Narrow', label: 'Bricolage Narrow', file: ['bricolage-narrow.woff2'], w: [400, 800], lh: 0.96, kind: 'display' },
    syne: { fam: 'SCL Syne', label: 'Syne', file: ['syne.woff2'], w: [400, 800], lh: 1.04, kind: 'display' },
    gsans: { fam: 'SCL Google Sans', label: 'Google Sans Flex', file: [['gsans-400.woff2', 400], ['gsans-500.woff2', 500], ['gsans-700.woff2', 700]], w: [400, 700], lh: 1.08, kind: 'sans' },
    mono: { fam: 'SCL Plex Mono', label: 'IBM Plex Mono', file: [['mono-400.woff2', 400], ['mono-500.woff2', 500]], w: [400, 500], lh: 1.2, kind: 'mono' },
    amiri: { fam: 'SCL Amiri', label: 'Amiri (naskh)', file: [['amiri-400.woff2', 400], ['amiri-700.woff2', 700]], w: [400, 700], ar: true, arOnly: true, lh: 1.5 },
    ruqaa: { fam: 'SCL Aref Ruqaa', label: 'Aref Ruqaa (ruqʿa)', file: [['ruqaa-400.woff2', 400], ['ruqaa-700.woff2', 700]], w: [400, 700], ar: true, arOnly: true, lh: 1.45 },
    kufi: { fam: 'SCL Reem Kufi', label: 'Reem Kufi (kufi)', file: ['kufi.woff2'], w: [400, 700], ar: true, arOnly: true, lh: 1.35 },
    messiri: { fam: 'SCL El Messiri', label: 'El Messiri', file: ['messiri.woff2'], w: [400, 700], ar: true, arOnly: true, lh: 1.4 },
    plexar: { fam: 'SCL Plex Arabic', label: 'IBM Plex Sans Arabic', file: [['plexar-400.woff2', 400], ['plexar-600.woff2', 600]], w: [400, 600], ar: true, arOnly: true, lh: 1.45 },
    lalezar: { fam: 'SCL Lalezar', label: 'Lalezar (display)', file: ['lalezar.woff2'], w: [400, 400], ar: true, arOnly: true, lh: 1.3 }
  };
  const AR_RE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
  const AR_G = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/g, LAT_G = /[A-Za-zÀ-ɏ]/g;
  SCL.isArabic = s => AR_RE.test(s || '');
  SCL.arDominant = s => ((s || '').match(AR_G) || []).length > ((s || '').match(LAT_G) || []).length;

  /* load the font files (browser). base: folder that holds them. */
  SCL.loadFonts = async function (base, keys) {
    if (!G.FontFace || !G.document) return;
    const jobs = [];
    for (const k of keys || Object.keys(SCL.FONTS)) {
      const f = SCL.FONTS[k];
      for (const it of f.file) {
        const [file, wt] = Array.isArray(it) ? it : [it, null];
        jobs.push(new G.FontFace(f.fam, `url(${base}${file})`, { weight: wt ? String(wt) : `${f.w[0]} ${f.w[1]}`, style: 'normal' }));
      }
      if (f.itFile) jobs.push(new G.FontFace(f.fam, `url(${base}${f.itFile})`, { weight: `${f.w[0]} ${f.w[1]}`, style: 'italic' }));
    }
    await Promise.all(jobs.map(ff => ff.load().then(x => G.document.fonts.add(x)).catch(e => console.warn('font', ff.family, e))));
  };

  /* ---------- resolving theme roles and font roles ---------- */
  function col(doc, c) {
    if (!c) return 'rgba(0,0,0,0)';
    if (typeof c !== 'string' || c[0] !== '@') return c;
    const [role, a] = c.slice(1).split('/');
    const v = (doc.theme && doc.theme[role]) || '#ff00ff';
    return a ? SCL.color.alpha(v, +a) : v;
  }
  SCL.col = col;
  function fontKey(doc, f) {
    if (!f) f = '@body';
    if (f[0] === '@') { const p = doc.pair || {}; return p[f.slice(1)] || (f === '@ar' ? 'readex' : 'readex'); }
    return f;
  }
  SCL.fontKey = fontKey;
  function fontStr(doc, el, size, ar, italic) {
    const lk = fontKey(doc, el.font), ak = fontKey(doc, el.afont || '@ar');
    const L = SCL.FONTS[lk] || SCL.FONTS.readex, A = SCL.FONTS[ak] || SCL.FONTS.readex;
    const wt = Math.round(el.wt || 400);
    const it = italic && !ar ? 'italic ' : '';
    const fams = ar ? `"${A.fam}", "${L.fam}"` : `"${L.fam}", "${A.fam}"`;
    return { str: `${it}${wt} ${Math.max(1, size).toFixed(2)}px ${fams}, sans-serif`, L, A };
  }

  /* ---------- text ----------
     Text may hold *words in stars*: drawn in the italic of the accent font (doc.pair.accent),
     an editorial touch used by the templates. Arabic lines are drawn whole, right to left, never tracked. */
  function tokens(text) {
    const out = []; let it = false;
    for (const part of String(text).split(/(\*)/)) { if (part === '*') { it = !it; continue; } if (part) out.push({ s: part, it }); }
    return out;
  }
  const hasLS = (() => { try { const c = SCL.env.canvas(2, 2).getContext('2d'); return 'letterSpacing' in c; } catch (e) { return false; } })();
  SCL.layoutText = function (ctx, doc, el, size) {
    const raw = el.upper ? upperKeep(el.text || '') : (el.text || '');
    const ar = SCL.arDominant(raw.replace(/\*/g, ''));
    const lh = (el.lh || 1.15) * (ar ? (el.lhAr || 1.22) : 1);
    const ls = ar ? 0 : (el.ls || 0) / 1000 * size;
    const base = fontStr(doc, el, size, ar, false), acc = { ...el, font: el.accent || (doc.pair && doc.pair.accent) || el.font, wt: el.accentWt || el.wt };
    const itF = fontStr(doc, acc, size, false, true);
    const fstr = t => t.it ? itF.str : base.str;
    const measure = (s, t) => { ctx.font = fstr(t); if (hasLS) ctx.letterSpacing = ls + 'px'; return ctx.measureText(s).width; };
    const maxW = el.w;
    const lines = [];
    for (const para of raw.split('\n')) {
      const toks = tokens(para); const words = [];
      for (const t of toks) for (const w of t.s.split(/(\s+)/)) if (w) words.push({ s: w, it: el.it ? !t.it : t.it, sp: /^\s+$/.test(w) });
      let line = [], lw = 0;
      const push = () => { while (line.length && line[line.length - 1].sp) { lw -= line.pop().w; } lines.push({ ws: line, w: lw }); line = []; lw = 0; };
      for (const w of words) {
        w.w = measure(w.s, w);
        if (!w.sp && line.length && lw + w.w > maxW + 0.5 && !el.nowrap) push();
        if (w.sp && !line.length) continue;
        line.push(w); lw += w.w;
      }
      push();
    }
    if (el.maxLines && lines.length > el.maxLines) lines.length = el.maxLines;
    const lineH = size * lh;
    return { lines, size, lineH, h: lines.length * lineH, w: Math.max(0, ...lines.map(l => l.w)), ar, ls, base, itF, fstr };
  };
  function upperKeep(s) { return s.replace(/[a-zà-ÿ]/g, c => c.toUpperCase()); }
  /* size the text: shrink until it fits the box (fit:'shrink') or grow to fill the width (fit:'fill') */
  SCL.fitText = function (ctx, doc, el) {
    let size = el.size || 40;
    let L = SCL.layoutText(ctx, doc, el, size);
    if (el.fit === 'fill' && L.w > 0) { size = Math.min(size * 4, size * el.w / L.w * 0.995); L = SCL.layoutText(ctx, doc, el, size); }
    if (el.fit === 'shrink' || el.fit === 'fill') {
      let n = 0;
      while (n++ < 40 && (L.w > el.w + 0.5 || (el.h && L.h > el.h + 0.5)) && size > (el.size || 40) * 0.3) { size *= 0.95; L = SCL.layoutText(ctx, doc, el, size); }
    }
    return L;
  };
  function drawText(ctx, doc, el) {
    const L = SCL.fitText(ctx, doc, el);
    el._lay = L;
    const H = el.h || L.h;
    let y = el.va === 'bottom' ? H - L.h : el.va === 'middle' ? (H - L.h) / 2 : 0;
    const color = col(doc, el.color || '@ink');
    const align = el.align || 'left';
    for (const ln of L.lines) {
      const cy = y + L.lineH / 2 + (el.dy || 0) * L.size;
      const lineTxt = ln.ws.map(w => w.s).join('');
      const a = align === 'start' ? (L.ar ? 'right' : 'left') : align === 'end' ? (L.ar ? 'left' : 'right') : align;
      let x0 = a === 'left' ? 0 : a === 'right' ? el.w - ln.w : (el.w - ln.w) / 2;
      if (el.hl) { const p = (el.hlPad || 0.18) * L.size; ctx.fillStyle = col(doc, el.hl); roundRect(ctx, x0 - p, cy - L.lineH / 2 + L.lineH * 0.06, ln.w + p * 2, L.lineH * 0.9, el.hlR || 0); ctx.fill(); }
      ctx.fillStyle = color; ctx.textBaseline = 'middle';
      if (L.ar || SCL.isArabic(lineTxt)) {
        ctx.font = L.base.str; if (hasLS) ctx.letterSpacing = '0px';
        ctx.direction = L.ar ? 'rtl' : 'ltr'; ctx.textAlign = L.ar ? 'right' : 'left';
        ctx.fillText(lineTxt.replace(/\*/g, ''), L.ar ? x0 + ln.w : x0, cy);
        ctx.direction = 'ltr';
      } else {
        ctx.textAlign = 'left'; ctx.direction = 'ltr';
        let x = x0;
        for (const w of ln.ws) {
          ctx.font = L.fstr(w); if (hasLS) ctx.letterSpacing = L.ls + 'px';
          if (w.it && el.accentColor) ctx.fillStyle = col(doc, el.accentColor);
          if (!w.sp) ctx.fillText(w.s, x, cy);
          ctx.fillStyle = color; x += w.w;
        }
      }
      if (el.under) { ctx.fillStyle = col(doc, el.under); ctx.fillRect(x0, cy + L.size * 0.55, ln.w, Math.max(1, L.size * 0.05)); }
      y += L.lineH;
    }
    if (hasLS) ctx.letterSpacing = '0px';
  }

  /* ---------- shapes ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  SCL.roundRect = roundRect;
  /* SQU's arch: straight sides, a gently pointed head (the same curve as the site's --arch) */
  function archPath(ctx, x, y, w, h, head) {
    const hh = Math.min(h, w * (head || 0.75));
    const s = hh * 0.74;
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + s);
    ctx.bezierCurveTo(x, y + s * 0.5, x + w * 0.22, y + s * 0.11, x + w / 2, y);
    ctx.bezierCurveTo(x + w * 0.78, y + s * 0.11, x + w, y + s * 0.5, x + w, y + s);
    ctx.lineTo(x + w, y + h); ctx.closePath();
  }
  SCL.archPath = archPath;
  function starPath(ctx, cx, cy, R, r, n, rot) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath();
  }
  SCL.starPath = starPath;
  function shapePath(ctx, el) {
    const { w, h } = el;
    switch (el.shape || 'rect') {
      case 'ellipse': ctx.beginPath(); ctx.ellipse(w / 2, h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2); break;
      case 'arch': archPath(ctx, 0, 0, w, h, el.head); break;
      case 'star8': starPath(ctx, w / 2, h / 2, Math.min(w, h) / 2, Math.min(w, h) / 2 * (el.inner || 0.76), 8, -Math.PI / 2 + Math.PI / 8); break;
      case 'diamond': ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w, h / 2); ctx.lineTo(w / 2, h); ctx.lineTo(0, h / 2); ctx.closePath(); break;
      case 'quarter': ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, 0); ctx.ellipse(0, h, w, h, 0, -Math.PI / 2, 0); ctx.closePath(); break;
      case 'half': ctx.beginPath(); ctx.ellipse(w / 2, h, w / 2, h, 0, Math.PI, 0); ctx.closePath(); break;
      case 'tri': ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w / 2, 0); ctx.lineTo(w, h); ctx.closePath(); break;
      case 'pill': roundRect(ctx, 0, 0, w, h, Math.min(w, h) / 2); break;
      default: roundRect(ctx, 0, 0, w, h, el.r || 0);
    }
  }
  SCL.shapePath = shapePath;
  function paint(ctx, doc, el, c) {
    if (c && typeof c === 'object' && c.stops) {
      const a = (c.angle || 90) * Math.PI / 180, L = Math.abs(el.w * Math.cos(a)) + Math.abs(el.h * Math.sin(a));
      const cx = el.w / 2, cy = el.h / 2, dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2;
      const g = c.radial ? ctx.createRadialGradient(el.w * (c.cx ?? 0.5), el.h * (c.cy ?? 0.5), 0, el.w * (c.cx ?? 0.5), el.h * (c.cy ?? 0.5), Math.max(el.w, el.h) * (c.r || 0.75))
        : ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      for (const [o, s] of c.stops) g.addColorStop(o, col(doc, s));
      return g;
    }
    return col(doc, c);
  }
  function drawShape(ctx, doc, el) {
    shapePath(ctx, el);
    if (el.fill) { ctx.fillStyle = paint(ctx, doc, el, el.fill); ctx.fill(); }
    if (el.stroke && el.sw) { ctx.strokeStyle = col(doc, el.stroke); ctx.lineWidth = el.sw; if (el.dash) ctx.setLineDash(el.dash); ctx.stroke(); ctx.setLineDash([]); }
  }
  function drawLine(ctx, doc, el) {
    ctx.strokeStyle = col(doc, el.stroke || '@ink'); ctx.lineWidth = el.sw || 2; ctx.lineCap = el.cap || 'butt';
    if (el.dash) ctx.setLineDash(el.dash);
    ctx.beginPath(); if (el.vertical) { ctx.moveTo(el.w / 2, 0); ctx.lineTo(el.w / 2, el.h); } else { ctx.moveTo(0, el.h / 2); ctx.lineTo(el.w, el.h / 2); } ctx.stroke(); ctx.setLineDash([]);
  }

  /* ---------- the SCLLLT mark (three shapes, from mark.svg, 284 x 344) ---------- */
  const MARK = ['M16,91 A166,166 0 0 1 182,257 L16,257 Z', 'M100,257 L182,257 A82,83 0 0 1 100,340 Z', 'M108,90 L189,16 L268,90 Q204,149 180,212 Q168,139 108,90 Z'];
  SCL.MARK = MARK;
  function markShapes(ctx) {
    const s = [];
    s.push(c => { c.beginPath(); c.moveTo(16, 91); c.ellipse(16, 257, 166, 166, 0, -Math.PI / 2, 0); c.lineTo(16, 257); c.closePath(); });
    s.push(c => { c.beginPath(); c.moveTo(100, 257); c.lineTo(182, 257); c.ellipse(100, 257, 82, 83, 0, 0, Math.PI / 2); c.closePath(); });
    s.push(c => { c.beginPath(); c.moveTo(108, 90); c.lineTo(189, 16); c.lineTo(268, 90); c.quadraticCurveTo(204, 149, 180, 212); c.quadraticCurveTo(168, 139, 108, 90); c.closePath(); });
    return s;
  }
  function drawMark(ctx, doc, el) {
    const s = Math.min(el.w / 284, el.h / 344), ox = (el.w - 284 * s) / 2, oy = (el.h - 344 * s) / 2;
    const cs = el.colors || ['@m1', '@m2', '@m3'];
    ctx.translate(ox, oy); ctx.scale(s, s);
    markShapes(ctx).forEach((f, i) => {
      f(ctx);
      if (el.outline) { ctx.strokeStyle = col(doc, cs[i]); ctx.lineWidth = (el.sw || 3) / s; ctx.lineJoin = 'round'; ctx.stroke(); }
      else { ctx.fillStyle = col(doc, cs[i]); ctx.fill(); }
    });
  }
  SCL.markShapes = markShapes;

  /* ---------- images ---------- */
  const imgCache = new Map(); let onImage = null;
  SCL.onImageLoad = f => { onImage = f; };
  SCL.image = function (src) {
    if (!src) return null;
    if (SCL.ASSETS && SCL.ASSETS[src]) src = SCL.ASSETS[src];
    const c = imgCache.get(src);
    if (c && c.img) return c.img;
    if (!c) { const e = { img: null }; imgCache.set(src, e); SCL.env.loadImage(src).then(i => { e.img = i; onImage && onImage(); }).catch(() => { e.err = true; }); }
    return null;
  };
  SCL.preload = async function (srcs) {
    await Promise.all(srcs.filter(Boolean).map(async s0 => { let s = SCL.ASSETS && SCL.ASSETS[s0] ? SCL.ASSETS[s0] : s0; if (imgCache.get(s)?.img) return; try { imgCache.set(s, { img: await SCL.env.loadImage(s) }); } catch (e) { imgCache.set(s, { err: true }); } }));
  };
  const fxCache = new Map();
  /* duotone / mono / tint: recolour by brightness. Cached per image, size and colours. */
  function filtered(img, el, doc, w, h) {
    const f = el.filter || 'none'; if (f === 'none') return img;
    const cw = Math.min(1600, Math.max(8, Math.round(w))), ch = Math.min(1600, Math.max(8, Math.round(h)));
    const c1 = col(doc, el.duo?.[0] || '@bg'), c2 = col(doc, el.duo?.[1] || '@pale');
    const key = [img.src || img.width + 'x' + img.height, f, c1, c2, cw, ch, el.zoom, el.px, el.py, el.fit, el.bright || 0, el.contrast || 0].join('|');
    if (fxCache.has(key)) return fxCache.get(key);
    const cv = SCL.env.canvas(cw, ch), x = cv.getContext('2d');
    coverDraw(x, img, cw, ch, el);
    let d; try { d = x.getImageData(0, 0, cw, ch); } catch (e) { return img; }
    const A = hex(c1), B = hex(c2), D = d.data, k = 1 + (el.contrast || 0), br = (el.bright || 0) * 255;
    for (let i = 0; i < D.length; i += 4) {
      let l = 0.299 * D[i] + 0.587 * D[i + 1] + 0.114 * D[i + 2]; l = Math.max(0, Math.min(255, (l - 128) * k + 128 + br)) / 255;
      if (f === 'mono') { D[i] = D[i + 1] = D[i + 2] = l * 255; }
      else if (f === 'duotone') { D[i] = A[0] + (B[0] - A[0]) * l; D[i + 1] = A[1] + (B[1] - A[1]) * l; D[i + 2] = A[2] + (B[2] - A[2]) * l; }
      else if (f === 'tint') { D[i] = (D[i] * 0.45 + B[0] * 0.55 * l + A[0] * 0.3 * (1 - l)); D[i + 1] = (D[i + 1] * 0.45 + B[1] * 0.55 * l + A[1] * 0.3 * (1 - l)); D[i + 2] = (D[i + 2] * 0.45 + B[2] * 0.55 * l + A[2] * 0.3 * (1 - l)); }
      else if (f === 'silhouette') { D[i] = B[0]; D[i + 1] = B[1]; D[i + 2] = B[2]; }
    }
    x.putImageData(d, 0, 0);
    cv._baked = true;
    if (fxCache.size > 60) fxCache.delete(fxCache.keys().next().value);
    fxCache.set(key, cv); return cv;
  }
  function coverDraw(ctx, img, w, h, el) {
    const iw = img.width, ih = img.height; if (!iw || !ih) return;
    const fit = el.fit || 'cover', z = el.zoom || 1;
    let s = fit === 'contain' ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih); s *= z;
    const dw = iw * s, dh = ih * s;
    const px = el.px ?? 0.5, py = el.py ?? 0.5;
    const x = fit === 'contain' && z <= 1 ? (w - dw) / 2 : (w - dw) * px, y = fit === 'contain' && z <= 1 ? (h - dh) / 2 : (h - dh) * py;
    ctx.drawImage(img, x, y, dw, dh);
  }
  function drawImage(ctx, doc, el, opts) {
    const img = SCL.image(el.src);
    ctx.save();
    if (el.mask && el.mask !== 'rect') { shapePath(ctx, { ...el, shape: el.mask === 'circle' ? 'ellipse' : el.mask, r: el.r }); ctx.clip(); }
    else if (el.r) { roundRect(ctx, 0, 0, el.w, el.h, el.r); ctx.clip(); }
    else { ctx.beginPath(); ctx.rect(0, 0, el.w, el.h); ctx.clip(); }
    if (!img) {
      // an empty photo spot: a quiet panel that says what goes there (never exported in "clean" mode)
      ctx.fillStyle = col(doc, el.ph || '@bg2'); ctx.fillRect(0, 0, el.w, el.h);
      ctx.strokeStyle = col(doc, '@line'); ctx.lineWidth = Math.max(1, el.w / 300);
      for (let i = -el.h; i < el.w; i += Math.max(14, el.w / 18)) { ctx.beginPath(); ctx.moveTo(i, el.h); ctx.lineTo(i + el.h, 0); ctx.stroke(); }
      if (!(opts && opts.clean)) {
        const s = Math.max(12, Math.min(el.w, el.h) / 12);
        ctx.fillStyle = col(doc, '@ink2'); ctx.font = `500 ${s}px "SCL Readex", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(el.label || 'Add a photo', el.w / 2, el.h / 2);
      }
    } else {
      const f = filtered(img, el, doc, el.w * (opts?.scale || 1), el.h * (opts?.scale || 1));
      if (f !== img) ctx.drawImage(f, 0, 0, el.w, el.h); else coverDraw(ctx, img, el.w, el.h, el);
      if (el.shade) { const g = ctx.createLinearGradient(0, 0, 0, el.h); g.addColorStop(0, col(doc, el.shade[0])); g.addColorStop(1, col(doc, el.shade[1])); ctx.fillStyle = g; ctx.fillRect(0, 0, el.w, el.h); }
    }
    ctx.restore();
    if (el.stroke && el.sw) { ctx.save(); shapePath(ctx, { ...el, shape: el.mask === 'circle' ? 'ellipse' : (el.mask || 'rect') }); ctx.strokeStyle = col(doc, el.stroke); ctx.lineWidth = el.sw; ctx.stroke(); ctx.restore(); }
  }
  /* the SQU crest, in colour or recoloured to one ink */
  function drawCrest(ctx, doc, el, opts) {
    const img = SCL.image('crest'); if (!img) return;
    const s = Math.min(el.w / img.width, el.h / img.height), dw = img.width * s, dh = img.height * s, x = (el.w - dw) / 2, y = (el.h - dh) / 2;
    if (!el.tint) { ctx.drawImage(img, x, y, dw, dh); return; }
    const sc = opts?.scale || 1, cw = Math.max(4, Math.round(dw * sc)), ch = Math.max(4, Math.round(dh * sc)), c = col(doc, el.tint);
    const key = 'crest|' + c + '|' + cw;
    let cv = fxCache.get(key);
    if (!cv) { cv = SCL.env.canvas(cw, ch); const x2 = cv.getContext('2d'); x2.drawImage(img, 0, 0, cw, ch);
      // one colour, keeping the drawing: dark lines stay solid, light fills drop away
      try { const id = x2.getImageData(0, 0, cw, ch), px = id.data, rgb = SCL.color.hex(c); for (let i = 0; i < px.length; i += 4) { const L = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255; px[i + 3] = Math.round(px[i + 3] * Math.min(1, Math.max(0, (0.56 - L) / 0.2))); px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; } x2.putImageData(id, 0, 0); }
      catch (err) { x2.globalCompositeOperation = 'source-in'; x2.fillStyle = c; x2.fillRect(0, 0, cw, ch); } fxCache.set(key, cv); }
    ctx.drawImage(cv, x, y, dw, dh);
  }

  /* ---------- QR (uses the vendored qrcode-generator) ---------- */
  function drawQR(ctx, doc, el) {
    const make = G.qrcode; if (!make || !el.data) { ctx.strokeStyle = col(doc, '@ink2'); ctx.strokeRect(0, 0, el.w, el.h); return; }
    let q; try { q = make(0, el.ecl || 'M'); q.addData(unescape(encodeURIComponent(el.data))); q.make(); } catch (e) { return; }
    const n = q.getModuleCount(), quiet = el.quiet ?? 2, s = Math.min(el.w, el.h) / (n + quiet * 2);
    if (el.bg) { ctx.fillStyle = col(doc, el.bg); roundRect(ctx, 0, 0, el.w, el.h, el.r || 0); ctx.fill(); }
    ctx.fillStyle = col(doc, el.fg || '@ink');
    const dots = el.style === 'dots';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) {
      const x = (c + quiet) * s, y = (r + quiet) * s;
      const finder = (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
      if (dots && !finder) { ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.42, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(x - 0.02, y - 0.02, s + 0.04, s + 0.04);
    }
  }

  /* ---------- line icons (drawn on a 24-unit grid) ---------- */
  const ICONS = {
    calendar: c => { c.rect(3.5, 5, 17, 15); c.moveTo(3.5, 10); c.lineTo(20.5, 10); c.moveTo(8, 3); c.lineTo(8, 7); c.moveTo(16, 3); c.lineTo(16, 7); },
    pin: c => { c.moveTo(12, 21); c.bezierCurveTo(12, 21, 5, 14.5, 5, 9.5); c.arc(12, 9.5, 7, Math.PI, 0); c.bezierCurveTo(19, 14.5, 12, 21, 12, 21); c.moveTo(14.5, 9.5); c.arc(12, 9.5, 2.5, 0, Math.PI * 2); },
    clock: c => { c.arc(12, 12, 8.5, 0, Math.PI * 2); c.moveTo(12, 7); c.lineTo(12, 12); c.lineTo(15.5, 14); },
    mic: c => { c.moveTo(15, 11); c.arc(12, 11, 3, 0, Math.PI); c.lineTo(9, 6); c.arc(12, 6, 3, Math.PI, 0); c.closePath(); c.moveTo(6, 11); c.arc(12, 11, 6, Math.PI, 0, true); c.moveTo(12, 17); c.lineTo(12, 21); },
    mail: c => { c.rect(3.5, 6, 17, 12); c.moveTo(3.5, 7); c.lineTo(12, 13); c.lineTo(20.5, 7); },
    arrow: c => { c.moveTo(4, 12); c.lineTo(20, 12); c.moveTo(14, 6); c.lineTo(20, 12); c.lineTo(14, 18); },
    pen: c => { c.moveTo(4, 20); c.lineTo(5, 15.5); c.lineTo(16, 4.5); c.lineTo(19.5, 8); c.lineTo(8.5, 19); c.closePath(); c.moveTo(14, 6.5); c.lineTo(17.5, 10); },
    book: c => { c.moveTo(12, 6.5); c.bezierCurveTo(9.5, 4.8, 6.5, 4.5, 3.5, 5); c.lineTo(3.5, 18.5); c.bezierCurveTo(6.5, 18, 9.5, 18.3, 12, 20); c.bezierCurveTo(14.5, 18.3, 17.5, 18, 20.5, 18.5); c.lineTo(20.5, 5); c.bezierCurveTo(17.5, 4.5, 14.5, 4.8, 12, 6.5); c.lineTo(12, 20); },
    globe: c => { c.arc(12, 12, 8.5, 0, Math.PI * 2); c.moveTo(3.5, 12); c.lineTo(20.5, 12); c.moveTo(12, 3.5); c.bezierCurveTo(8, 8, 8, 16, 12, 20.5); c.moveTo(12, 3.5); c.bezierCurveTo(16, 8, 16, 16, 12, 20.5); },
    quote: c => { c.moveTo(10, 7); c.bezierCurveTo(6, 8, 4.5, 11, 4.5, 15); c.lineTo(9, 15); c.lineTo(9, 11); c.lineTo(6, 11); c.moveTo(19, 7); c.bezierCurveTo(15, 8, 13.5, 11, 13.5, 15); c.lineTo(18, 15); c.lineTo(18, 11); c.lineTo(15, 11); },
    star: c => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.8 : 8.5; const x = 12 + Math.cos(a) * r, y = 12.5 + Math.sin(a) * r; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); },
    users: c => { c.moveTo(12, 8); c.arc(9, 8, 3, 0, Math.PI * 2); c.moveTo(3, 19); c.bezierCurveTo(3, 15, 6, 13.5, 9, 13.5); c.bezierCurveTo(12, 13.5, 15, 15, 15, 19); c.moveTo(18, 9); c.arc(16, 9, 2, 0, Math.PI * 2); c.moveTo(17, 13.5); c.bezierCurveTo(19.5, 13.8, 21, 15.5, 21, 18); },
    coffee: c => { c.moveTo(4, 9); c.lineTo(16, 9); c.lineTo(15, 19); c.lineTo(5, 19); c.closePath(); c.moveTo(16, 11); c.bezierCurveTo(20, 11, 20, 16, 15.5, 16); c.moveTo(8, 3.5); c.bezierCurveTo(7, 5, 9, 5.5, 8, 7); c.moveTo(12, 3.5); c.bezierCurveTo(11, 5, 13, 5.5, 12, 7); },
    info: c => { c.arc(12, 12, 8.5, 0, Math.PI * 2); c.moveTo(12, 11); c.lineTo(12, 16.5); c.moveTo(12, 7.6); c.lineTo(12, 7.8); },
    wifi: c => { c.moveTo(3, 9.5); c.bezierCurveTo(8, 5, 16, 5, 21, 9.5); c.moveTo(6, 12.8); c.bezierCurveTo(9.5, 9.8, 14.5, 9.8, 18, 12.8); c.moveTo(9, 16); c.bezierCurveTo(10.8, 14.6, 13.2, 14.6, 15, 16); c.moveTo(12, 19); c.lineTo(12, 19.2); },
    camera: c => { c.moveTo(3.5, 8); c.lineTo(7.5, 8); c.lineTo(9, 5.5); c.lineTo(15, 5.5); c.lineTo(16.5, 8); c.lineTo(20.5, 8); c.lineTo(20.5, 19); c.lineTo(3.5, 19); c.closePath(); c.moveTo(15.5, 13); c.arc(12, 13, 3.5, 0, Math.PI * 2); },
    award: c => { c.moveTo(17.5, 9); c.arc(12, 9, 5.5, 0, Math.PI * 2); c.moveTo(8.5, 13.5); c.lineTo(7, 21); c.lineTo(12, 18.5); c.lineTo(17, 21); c.lineTo(15.5, 13.5); },
    translate: c => { c.moveTo(3.5, 6); c.lineTo(12, 6); c.moveTo(7.8, 4); c.lineTo(7.8, 6); c.moveTo(10, 6); c.bezierCurveTo(9, 10, 7, 12.5, 4, 14); c.moveTo(6, 9); c.bezierCurveTo(7, 11, 9, 12.5, 11, 13.5); c.moveTo(12.5, 20); c.lineTo(16.25, 11); c.lineTo(20, 20); c.moveTo(13.8, 17); c.lineTo(18.7, 17); },
    speech: c => { c.moveTo(4, 5); c.lineTo(20, 5); c.lineTo(20, 16); c.lineTo(10, 16); c.lineTo(6, 20); c.lineTo(6, 16); c.lineTo(4, 16); c.closePath(); },
    door: c => { c.moveTo(5, 20.5); c.lineTo(19, 20.5); c.moveTo(7, 20.5); c.lineTo(7, 3.5); c.lineTo(17, 3.5); c.lineTo(17, 20.5); c.moveTo(14, 12); c.lineTo(14, 12.2); },
    stairs: c => { c.moveTo(3.5, 20); c.lineTo(8, 20); c.lineTo(8, 15.5); c.lineTo(12.5, 15.5); c.lineTo(12.5, 11); c.lineTo(17, 11); c.lineTo(17, 6.5); c.lineTo(20.5, 6.5); },
    prayer: c => { c.moveTo(4, 20.5); c.lineTo(20, 20.5); c.moveTo(6, 20.5); c.lineTo(6, 12); c.bezierCurveTo(6, 8, 12, 7, 12, 3.5); c.bezierCurveTo(12, 7, 18, 8, 18, 12); c.lineTo(18, 20.5); c.moveTo(10, 20.5); c.lineTo(10, 16); c.arc(12, 16, 2, Math.PI, 0); c.lineTo(14, 20.5); }
  };
  SCL.ICONS = ICONS;
  function drawIcon(ctx, doc, el) {
    const s = Math.min(el.w, el.h) / 24; ctx.translate((el.w - 24 * s) / 2, (el.h - 24 * s) / 2); ctx.scale(s, s);
    if (el.flip) { ctx.translate(24, 0); ctx.scale(-1, 1); }
    ctx.beginPath(); (ICONS[el.icon] || ICONS.info)(ctx);
    ctx.strokeStyle = col(doc, el.color || '@ink'); ctx.lineWidth = el.sw || 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }

  /* ---------- art blocks (drawn by art.js, cached as bitmaps) ---------- */
  const artCache = new Map();
  function drawArt(ctx, doc, el, opts) {
    if (!SCL.art) return;
    const sc = Math.min(opts?.scale || 1, 4096 / Math.max(el.w, el.h));
    const cols = (el.colors || ['@a1', '@a2', '@a3', '@a4']).map(c => col(doc, c));
    const key = JSON.stringify([el.kind, el.seed, cols, Math.round(el.w * sc), Math.round(el.h * sc), el.p || {}, col(doc, '@bg')]);
    let cv = artCache.get(key);
    if (!cv) {
      cv = SCL.env.canvas(el.w * sc, el.h * sc);
      const x = cv.getContext('2d'); x.scale(sc, sc);
      try { SCL.art.draw(x, el.kind, el.w, el.h, cols, el.seed || 1, el.p || {}, doc, sc); } catch (e) { console.warn('art', el.kind, e); }
      if (artCache.size > 40) artCache.delete(artCache.keys().next().value);
      artCache.set(key, cv);
    }
    if (el.mask && el.mask !== 'rect') { shapePath(ctx, { w: el.w, h: el.h, shape: el.mask === 'circle' ? 'ellipse' : el.mask, r: el.r }); ctx.clip(); }
    ctx.drawImage(cv, 0, 0, el.w, el.h);
  }
  SCL.clearCaches = () => { artCache.clear(); fxCache.clear(); };

  /* ---------- the render ---------- */
  /* a vector path (brand pieces, ornaments). d is drawn in a vw x vh box and stretched to the element */
  function drawPath(ctx, doc, el) {
    if (typeof Path2D === 'undefined' || !el.d) return;
    const vw = el.vw || el.w, vh = el.vh || el.h || el.w; ctx.scale(el.w / vw, (el.h || el.w) / vh);
    const p = new Path2D(el.d);
    if (el.fill) { ctx.fillStyle = col(doc, el.fill); ctx.fill(p, el.rule || 'nonzero'); }
    if (el.stroke && el.sw) { ctx.lineWidth = el.sw * vw / el.w; ctx.strokeStyle = col(doc, el.stroke); ctx.lineJoin = 'round'; ctx.stroke(p); }
  }
  const DRAW = { path: drawPath, text: drawText, shape: drawShape, line: drawLine, mark: drawMark, image: drawImage, crest: drawCrest, qr: drawQR, icon: drawIcon, art: drawArt };
  SCL.drawEl = function (ctx, doc, el, opts) {
    if (el.hidden) return;
    ctx.save();
    ctx.globalAlpha = el.op ?? 1;
    if (el.blend) ctx.globalCompositeOperation = el.blend;
    ctx.translate(el.x + el.w / 2, el.y + (el.h || 0) / 2);
    if (el.rot) ctx.rotate(el.rot * Math.PI / 180);
    if (el.flipX) ctx.scale(-1, 1);
    ctx.translate(-el.w / 2, -(el.h || 0) / 2);
    if (el.shadow) { ctx.shadowColor = col(doc, el.shadow.c || '@ink/0.25'); ctx.shadowBlur = el.shadow.b || 30; ctx.shadowOffsetY = el.shadow.y || 10; }
    if (el.clip) { ctx.beginPath(); ctx.rect(0, 0, el.w, el.h); ctx.clip(); }
    try { (DRAW[el.type] || (() => { }))(ctx, doc, el, opts); } catch (e) { console.warn('draw', el.type, e); }
    ctx.restore();
  };
  /* opts.scale: pixels per design unit; opts.clean: leave out guides and empty-photo labels; opts.bleed: extra design units around the page */
  SCL.render = function (ctx, doc, opts = {}) {
    const s = opts.scale || 1, b = opts.bleed || 0;
    ctx.save();
    ctx.scale(s, s); ctx.translate(b, b);
    ctx.fillStyle = col(doc, doc.bg || '@bg'); ctx.fillRect(-b, -b, doc.w + 2 * b, doc.h + 2 * b);
    if (!b) { ctx.beginPath(); ctx.rect(0, 0, doc.w, doc.h); ctx.clip(); }
    for (const el of doc.els) {
      // full-bleed elements stretch into the bleed so trimming leaves no white edge
      if (b && el.bleed) SCL.drawEl(ctx, doc, { ...el, x: el.x - b, y: el.y - b, w: el.w + 2 * b, h: (el.h || 0) + 2 * b }, opts);
      else SCL.drawEl(ctx, doc, el, opts);
    }
    if (doc.grain && !opts.noGrain) grain(ctx, doc, opts);
    ctx.restore();
  };
  /* a fine paper grain for print pieces (off by default) */
  function grain(ctx, doc, opts) {
    const n = 256, cv = SCL.env.canvas(n, n), x = cv.getContext('2d'), d = x.createImageData(n, n), r = rng(7);
    for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 18 * doc.grain; }
    x.putImageData(d, 0, 0);
    const pat = ctx.createPattern(cv, 'repeat'); ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = pat;
    const s = 1 / (opts.scale || 1); ctx.scale(s, s); ctx.fillRect(0, 0, doc.w * (opts.scale || 1), doc.h * (opts.scale || 1)); ctx.restore();
  }
  /* a fresh canvas with the design drawn at a pixel width (or a scale) */
  SCL.toCanvas = function (doc, o = {}) {
    const s = o.scale || (o.width ? o.width / doc.w : 1), b = o.bleed || 0;
    const cv = SCL.env.canvas((doc.w + 2 * b) * s, (doc.h + 2 * b) * s);
    SCL.render(cv.getContext('2d'), doc, { scale: s, clean: true, bleed: b, ...o });
    return cv;
  };
  /* measure without drawing (templates use this to stack text) */
  let mctx = null;
  SCL.measure = function (doc, el) {
    if (!mctx) mctx = SCL.env.canvas(8, 8).getContext('2d');
    return SCL.fitText(mctx, doc, el);
  };
})(typeof window !== 'undefined' ? window : globalThis);
