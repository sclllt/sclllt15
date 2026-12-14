/* SCLLLT15 Motion: the timeline. A project is a list of scenes; each scene is a still-studio layout (or a
   photo) with a motion style, a camera, a length and a transition into the next. renderFrame(ctx, project, t)
   draws any moment, so the preview and the exported video are made by the same function. When music is
   given (opts.music), entrances can land on the beat and the picture can answer the music. */
(function (G) {
  'use strict';
  const SCL = G.SCL, M = G.MOTION = {};
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  const E = {
    out: t => 1 - Math.pow(1 - clamp(t), 3),
    soft: t => 1 - Math.pow(1 - clamp(t), 2),
    inOut: t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    expo: t => { t = clamp(t); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
    // a small overshoot, then settle: used by Pop only
    back: t => { t = clamp(t); const c1 = 1.35, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  };
  M.E = E;

  M.FORMATS = {
    story: { w: 1080, h: 1920, sfmt: 'story', label: 'Reel or Story', note: '9:16' },
    post: { w: 1080, h: 1350, sfmt: 'ig45', label: 'Feed post', note: '4:5' },
    square: { w: 1080, h: 1080, sfmt: 'ig11', label: 'Square', note: '1:1' },
    land: { w: 1920, h: 1080, sfmt: 'slide', label: 'Landscape', note: '16:9' }
  };
  M.STYLES = [
    ['calm', 'Calm', 'Each part fades in and settles, one after another'],
    ['rise', 'Rise', 'Lines of words rise from behind a mask'],
    ['words', 'Words', 'The headline arrives one word at a time'],
    ['type', 'Typewriter', 'Words are typed out, with a gold cursor'],
    ['wipe', 'Wipe', 'Words and shapes are drawn on, in reading direction'],
    ['blur', 'Focus pull', 'Everything comes out of a blur, like a lens finding focus'],
    ['pop', 'Pop', 'Parts grow in with a small overshoot: lively, for social posts'],
    ['focus', 'Count up', 'Everything comes into focus; numbers count up'],
    ['still', 'Still', 'The words stay put and only the background moves (good for loops)']
  ];
  M.TRANSITIONS = [['fade', 'Fade'], ['slide', 'Slide up'], ['push', 'Push'], ['wipe', 'Wipe'], ['iris', 'Iris'], ['zoom', 'Zoom'], ['blinds', 'Blinds'], ['flash', 'Flash'], ['cut', 'Cut']];
  M.CAMERAS = [['none', 'Still', 'The frame does not move'], ['push', 'Push in', 'The whole scene slowly moves closer'], ['drift', 'Drift', 'The frame floats sideways a little'], ['parallax', 'Depth', 'Background and words move at different speeds, for depth']];

  /* ---------- the plan: when each scene starts, and the overlaps that transitions need ---------- */
  M.plan = function (project) {
    const out = []; let t = 0;
    project.scenes.forEach((s, i) => {
      const prev = out[i - 1];
      const tin = prev && prev.scene.trans !== 'cut' ? Math.min(prev.scene.transDur ?? 0.7, s.dur * 0.45, prev.scene.dur * 0.45) : 0;
      const start = Math.max(0, t - tin);
      out.push({ scene: s, start, end: start + s.dur, tin, i });
      t = start + s.dur;
    });
    // when each scene's way out begins (the start of the transition into the next)
    out.forEach((it, i) => { it.outAt = (out[i + 1] ? out[i + 1].start : it.end) - it.start; it.cut = out[i + 1] ? out[i + 1].start + out[i + 1].tin / 2 : null; });
    return { items: out, total: Math.max(0.1, t), cuts: out.map(it => it.cut).filter(c => c !== null) };
  };

  /* ---------- a scene's design, built once and kept until the scene changes ---------- */
  const docs = new WeakMap();
  M.stateOf = function (project, scene) {
    const f = M.FORMATS[project.fmt] || M.FORMATS.story;
    return { ...scene.state, fmt: f.sfmt, lang: project.lang || 'en', ...(project.theme ? { theme: project.theme, palette: null } : {}) };
  };
  M.docOf = function (project, scene) {
    const key = project.fmt + '|' + (project.lang || 'en') + '|' + (project.theme || '') + '|' + (scene._v || 0);
    const c = docs.get(scene); if (c && c.key === key) return c.doc;
    const doc = scene.kind === 'photo' ? photoDoc(project, scene) : SCL.build(M.stateOf(project, scene));
    const f = M.FORMATS[project.fmt] || M.FORMATS.story;
    doc._k = f.w / doc.w;
    doc._fg = order(doc, project.lang);
    docs.set(scene, { key, doc });
    return doc;
  };
  M.touch = scene => { scene._v = (scene._v || 0) + 1; };

  function photoDoc(project, scene) {
    const f = M.FORMATS[project.fmt] || M.FORMATS.story, W = f.w, H = f.h, u = Math.min(W, H) / 100, m = u * 7.5;
    const theme = SCL.themeById(project.theme || scene.state.theme || 'navy'), pair = SCL.pairById(scene.state.pair || 'house');
    const doc = { w: W, h: H, fmt: f.sfmt, theme, pair, bg: '@bg', els: [] };
    const c = scene.state.content || {}, ar = project.lang === 'ar';
    doc.els.push({ id: 'photo', type: 'image', src: (scene.state.photos || {}).photo, x: 0, y: 0, w: W, h: H, zoom: 1, px: 0.5, py: 0.45, bleed: true, filter: 'none', photo: 1 });
    doc.els.push({ id: 'shade', type: 'shape', x: 0, y: H * 0.42, w: W, h: H * 0.58, bleed: true, fill: { angle: 90, stops: [[0, '@bg/0'], [0.55, '@bg/0.7'], [1, '@bg/0.94']] } });
    const T = (id, o) => { const el = { id, type: 'text', x: m, w: W - 2 * m, color: '@ink', lh: 1.15, align: ar ? 'right' : 'left', ...o }; const L = SCL.measure(doc, { ...el, h: o.maxH || 0, fit: o.maxH ? 'shrink' : 'none' }); el.size = L.size; el.h = L.h; doc.els.push(el); return el; };
    const cap = c.caption ?? (ar ? 'المؤتمر الطلابي الخامس عشر' : 'SCLLLT15, a day of student research'), sub = c.sub ?? (ar ? 'جامعة السلطان قابوس' : 'Sultan Qaboos University');
    const s = T('sub', { text: sub, size: u * 2.6, font: pair.label || 'readex', wt: 500, color: '@ink2', y: 0 });
    const t = T('caption', { text: cap, size: Math.min(W * 0.085, H * 0.07), maxH: H * 0.3, font: pair.head, wt: pair.headWt, y: 0 });
    s.y = H - m - s.h; t.y = s.y - u * 2 - t.h;
    // a library photo carries its credit, small, in the top corner
    const lib = SCL.photoInfo && SCL.photoInfo((scene.state.photos || {}).photo);
    if (lib && !/CC0/.test(lib.licence) && c.credit !== false) doc.els.push({ id: 'credit', type: 'text', text: lib.credit, x: m, y: m + u * 5, w: W - 2 * m, size: u * 1.45, font: 'readex', wt: 400, color: '@ink', op: 0.7, align: ar ? 'left' : 'right', h: u * 2.2, lh: 1.2 });
    doc.els.push({ id: 'wm', type: 'text', text: 'SCLLLT*15*', x: m, y: m, w: W - 2 * m, size: u * 3.2, font: 'readex', wt: 600, ls: 60, color: '@ink', accentColor: '@acc', align: ar ? 'right' : 'left', h: u * 4 });
    return doc;
  }

  const BIG = ['title', 'titleAr', 'num', 'name', 'quote', 'talk', 'caption', 'room', 'dest'];
  function isBack(doc, e) {
    const area = (e.w * (e.h || 0)) / (doc.w * doc.h);
    if (e.type === 'art') return area > 0.18 || e.bleed;
    if (e.type === 'image') return area > 0.6;
    if (e.type === 'shape') return e.bleed || area > 0.35;
    return false;
  }
  function order(doc, lang) {
    const fg = doc.els.filter(e => !e.hidden && !isBack(doc, e));
    const row = Math.min(doc.w, doc.h) * 0.06, rtl = lang === 'ar';
    fg.sort((a, b) => Math.round(a.y / row) - Math.round(b.y / row) || (rtl ? b.x - a.x : a.x - b.x));
    return new Map(fg.map((e, i) => [e, i]));
  }

  /* ---------- music: where the beats are, and how hard the music hits at a moment ---------- */
  // opts.music = { beats: [seconds of the video], env: Float32Array (60 a second, 0..1), react: 0..1, sync: bool }
  const pulseAt = (mu, t) => { if (!mu || !mu.env || !mu.react) return 0; const i = Math.floor(t * 60); return (mu.env[i] || 0) * mu.react; };
  function snapToBeat(mu, t0, local) {
    if (!mu || !mu.sync || !mu.beats || mu.beats.length < 2) return local;
    const half = (mu.beats[1] - mu.beats[0]) / 2; if (!(half > 0.04)) return local;
    const first = mu.beats.find(b => b >= t0 - 1e-6); const ref = (first ?? mu.beats[0]) - t0;
    const k = Math.round((local - ref) / half); return Math.max(0.05, ref + k * half);
  }

  /* ---------- how one part looks at a moment of its entrance ---------- */
  function timing(doc, el, style, mu, t0) {
    const n = doc._fg.size, i = doc._fg.get(el);
    let stag = { calm: 0.11, rise: 0.09, words: 0.12, type: 0.14, wipe: 0.1, blur: 0.12, pop: 0.08, focus: 0.13, still: 0 }[style] ?? 0.1;
    if (n * stag > 1.7) stag = 1.7 / n;
    const big = BIG.includes(el.id);
    return { start: snapToBeat(mu, t0, 0.25 + i * stag), dur: (big ? 1.15 : 0.85) * (style === 'focus' || style === 'blur' ? 1.2 : 1) };
  }

  function drawPart(ctx, doc, el, tr, opts) {
    if (tr.a <= 0.002) return;
    ctx.save();
    if (tr.clip) { ctx.beginPath(); ctx.rect(tr.clip[0], tr.clip[1], tr.clip[2], tr.clip[3]); ctx.clip(); }
    const cx = el.x + el.w / 2, cy = el.y + (el.h || 0) / 2;
    ctx.translate(cx + (tr.dx || 0), cy + (tr.dy || 0)); if (tr.s && tr.s !== 1) ctx.scale(tr.s, tr.s); if (tr.rot) ctx.rotate(tr.rot); ctx.translate(-cx, -cy);
    if (tr.blur && HAS_FILTER) ctx.filter = `blur(${tr.blur.toFixed(2)}px)`;
    SCL.drawEl(ctx, doc, { ...(tr.el || el), op: (el.op ?? 1) * tr.a }, opts);
    ctx.restore();
  }
  const HAS_FILTER = (() => { try { const c = SCL.env.canvas(2, 2).getContext('2d'); c.filter = 'blur(1px)'; return c.filter === 'blur(1px)'; } catch (e) { return false; } })();

  /* the text's lines and, for each line, where each word sits (left to right on the page) */
  function lineBoxes(doc, el) {
    const L = SCL.measure(doc, el), H = el.h || L.h, y0 = el.y + (el.va === 'bottom' ? H - L.h : el.va === 'middle' ? (H - L.h) / 2 : 0);
    const align = el.align || 'left';
    return { L, y0, lines: L.lines.map((ln, i) => {
      const a = align === 'start' ? (L.ar ? 'right' : 'left') : align === 'end' ? (L.ar ? 'left' : 'right') : align;
      const x0 = el.x + (a === 'left' ? 0 : a === 'right' ? el.w - ln.w : (el.w - ln.w) / 2);
      const words = []; let x = 0;
      for (const w of ln.ws) { if (!w.sp) words.push({ x: L.ar ? x0 + ln.w - x - w.w : x0 + x, w: w.w, n: w.s.length }); x += w.w; }
      return { x0, w: ln.w, top: y0 + i * L.lineH, words };
    }) };
  }

  const bandOf = (lines, i, lineH) => { const ln = lines[i], top = i === 0 ? ln.top - lineH * 0.35 : ln.top, bot = i === lines.length - 1 ? ln.top + lineH * 1.45 : ln.top + lineH; return [top, bot - top]; };
  /* text arrives line by line: each line in its own band, so Arabic stays joined as a whole line */
  function drawLines(ctx, doc, el, lt, t0, d, style, rtl, opts) {
    const { L, lines } = lineBoxes(doc, el), n = Math.max(1, lines.length);
    const per = Math.min(0.16, 0.6 / n);
    if (lt >= t0 + d + per * (n - 1)) { drawPart(ctx, doc, el, { a: 1 }, opts); return; }
    lines.forEach((ln, i) => {
      const p = clamp((lt - t0 - i * per) / d); if (p <= 0) return;
      const top = i === 0 ? ln.top - L.lineH * 0.35 : ln.top, bot = i === n - 1 ? ln.top + L.lineH * 1.45 : ln.top + L.lineH;
      const band = [el.x - L.size, top, el.w + L.size * 2, bot - top];
      if (style === 'wipe') {
        const e = E.inOut(p), w = band[2] * e;
        drawPart(ctx, doc, el, { a: 1, clip: [rtl ? band[0] + band[2] - w : band[0], band[1], w, band[3]] }, opts);
      } else {
        const e = E.expo(p), dy = (1 - e) * L.lineH * 0.95;
        if (band[3] - dy > 0.5) drawPart(ctx, doc, el, { a: Math.min(1, p * 2.2), dy, clip: [band[0], band[1] + dy, band[2], band[3] - dy] }, opts);
      }
    });
  }

  /* one word at a time (Latin) or one line at a time (Arabic, which must stay joined) */
  function drawWords(ctx, doc, el, lt, t0, d, style, rtl, opts) {
    const { L, lines } = lineBoxes(doc, el);
    if (L.ar || SCL.isArabic(el.text || '')) return drawLines(ctx, doc, el, lt, t0, d, style === 'type' ? 'wipe' : 'rise', rtl, opts);
    const all = lines.flatMap((ln, li) => ln.words.map(w => ({ ...w, ln, li })));
    const chars = all.reduce((a, w) => a + w.n, 0) || 1;
    if (style === 'type') {
      // a steady typing speed, the line revealed up to the cursor
      const cps = Math.max(14, chars / Math.max(0.6, d * 1.4)), typed = (lt - t0) * cps;
      if (typed >= chars + 6) { drawPart(ctx, doc, el, { a: 1 }, opts); return; }
      let used = 0, cur = null;
      for (const [li, ln] of lines.entries()) {
        const lnChars = ln.words.reduce((a, w) => a + w.n, 0) + Math.max(0, ln.words.length - 1);
        const got = clamp((typed - used) / Math.max(1, lnChars)); used += lnChars;
        if (got <= 0) break;
        const w = ln.w * got, [bt, bh] = bandOf(lines, li, L.lineH), band = [ln.x0 - L.size * 0.1, bt, w + L.size * 0.1, bh];
        drawPart(ctx, doc, el, { a: 1, clip: band }, opts);
        cur = { x: ln.x0 + w, y: ln.top + L.lineH * 0.14, h: L.lineH * 0.72 };
        if (got < 1) break;
      }
      if (cur && Math.floor(lt * 2.4) % 2 === 0) { ctx.fillStyle = SCL.col(doc, '@acc'); ctx.fillRect(cur.x + L.size * 0.04, cur.y, Math.max(2, L.size * 0.06), cur.h); }
      return;
    }
    const per = Math.min(0.11, (d * 0.9) / Math.max(1, all.length));
    if (lt >= t0 + d + per * all.length) { drawPart(ctx, doc, el, { a: 1 }, opts); return; }
    all.forEach((w, i) => {
      const p = clamp((lt - t0 - i * per) / (d * 0.75)); if (p <= 0) return;
      const e = E.expo(p), dy = (1 - e) * L.lineH * 0.7, [top, hh] = bandOf(lines, w.li, L.lineH);
      if (hh - dy > 0.5) drawPart(ctx, doc, el, { a: Math.min(1, p * 2), dy, clip: [w.x - L.size * 0.06, top + dy, w.w + L.size * 0.12, hh - dy] }, opts);
    });
  }

  function drawScene(ctx, project, scene, lt, opts, it) {
    const doc = M.docOf(project, scene), style = scene.motion || 'calm', rtl = project.lang === 'ar';
    const u = Math.min(doc.w, doc.h) / 100, dur = scene.dur, k = doc._k, t0 = it ? it.start : 0, mu = opts.music;
    const pulse = pulseAt(mu, t0 + lt), cam = scene.camera || 'none', cp = clamp(lt / dur);
    ctx.save(); ctx.scale(k, k);
    ctx.fillStyle = SCL.col(doc, doc.bg || '@bg'); ctx.fillRect(0, 0, doc.w, doc.h);
    ctx.beginPath(); ctx.rect(0, 0, doc.w, doc.h); ctx.clip();
    // the camera: the whole scene moves a little, so even still words feel alive
    if (cam === 'push') { const s = 1 + 0.06 * E.inOut(cp) + pulse * 0.01; ctx.translate(doc.w / 2, doc.h / 2); ctx.scale(s, s); ctx.translate(-doc.w / 2, -doc.h / 2); }
    else if (cam === 'drift') { ctx.translate((cp - 0.5) * -u * 3 * (rtl ? -1 : 1), (cp - 0.5) * -u * 0.8); }
    const o = { ...opts, scale: (opts.scale || 1) * k, clean: true };
    const outAt = it ? it.outAt : dur, exitP = scene.exit ? clamp((lt - (outAt - 0.55)) / 0.5) : 0;
    const blurK = (opts.scale || 1) * k;
    for (const el of doc.els) {
      if (el.hidden) continue;
      const fgIndex = doc._fg.get(el), depth = fgIndex === undefined ? 0 : 0.35 + 0.65 * (fgIndex / Math.max(1, doc._fg.size - 1));
      const par = cam === 'parallax' ? { dx: (cp - 0.5) * u * (fgIndex === undefined ? -2 : 3 * depth) * (rtl ? -1 : 1), dy: (cp - 0.5) * u * (fgIndex === undefined ? 1 : -1.5 * depth) } : { dx: 0, dy: 0 };
      if (fgIndex === undefined) {
        // the background breathes for the whole scene: artwork drifts, a photo slowly pushes in, the beat nudges it
        const p = clamp(lt / dur), loop = scene.loop || style === 'still';
        const s = (loop ? 1.04 + 0.03 * Math.sin(p * Math.PI * 2) : 1 + 0.07 * E.soft(p)) + pulse * 0.035;
        const fadeIn = lt < 0.6 && !scene._noFade ? E.out(lt / 0.6) : 1;
        if (el.type === 'image' && el.src && (!el.filter || el.filter === 'none')) {
          drawPart(ctx, doc, el, { a: fadeIn, dx: par.dx, dy: par.dy, el: { ...el, zoom: (el.zoom || 1) * s, px: (el.px ?? 0.5) + (loop ? 0.02 * Math.sin(p * Math.PI * 2) : 0.04 * p - 0.02) } }, o);
        } else if (el.type === 'art' || el.type === 'image') {
          ctx.save(); ctx.beginPath(); ctx.rect(el.x, el.y, el.w, el.h || 0); ctx.clip();
          drawPart(ctx, doc, el, { a: el.type === 'art' ? fadeIn : 1, s, dx: (loop ? Math.sin(p * Math.PI * 2) : p - 0.5) * u * 1.2 + par.dx, dy: par.dy }, o);
          ctx.restore();
        } else drawPart(ctx, doc, el, { a: 1 }, o);
        continue;
      }
      // the way out: parts leave in reading order just before the transition
      const ex = exitP > 0 ? E.inOut(clamp(exitP * 1.6 - (fgIndex / Math.max(1, doc._fg.size)) * 0.6)) : 0;
      const exitTr = ex > 0 ? { a: 1 - ex, dy: -ex * u * 2.5 } : null;
      const big = BIG.includes(el.id), beatS = big ? 1 + pulse * 0.018 : 1;
      if (style === 'still') { drawPart(ctx, doc, el, { a: exitTr ? exitTr.a : 1, dx: par.dx, dy: par.dy + (exitTr ? exitTr.dy : 0), s: beatS }, o); continue; }
      const { start, dur: d } = timing(doc, el, style, mu, t0);
      const p = clamp((lt - start) / d); if (p <= 0) continue;
      const wrap = (tr) => { tr.dx = (tr.dx || 0) + par.dx; tr.dy = (tr.dy || 0) + par.dy + (exitTr ? exitTr.dy : 0); if (exitTr) tr.a *= exitTr.a; if (beatS !== 1) tr.s = (tr.s || 1) * beatS; return tr; };
      if (el.type === 'text') {
        const num = /^\d{1,4}$/.test(String(el.text || '').trim()) && el.id !== 'time' ? +el.text : null;
        if (num !== null && (style === 'focus' || big)) {
          const e = E.expo(clamp((lt - start) / (d * 1.4)));
          drawPart(ctx, doc, el, wrap({ a: Math.min(1, p * 3), s: 1.04 - 0.04 * E.out(p), el: { ...el, text: String(Math.round(num * e)) } }), o);
          continue;
        }
        // line and word entrances draw the whole text themselves once they are done; the camera and the
        // beat are applied around them, and the way out takes over at the end
        const mode = exitTr ? null : (style === 'words' || style === 'type') && big ? 'words'
          : style === 'rise' || style === 'wipe' || ((style === 'calm' || style === 'words' || style === 'type') && big) ? 'lines' : null;
        if (mode) {
          ctx.save(); ctx.translate(par.dx, par.dy);
          if (beatS !== 1) { const cx = el.x + el.w / 2, cy = el.y + (el.h || 0) / 2; ctx.translate(cx, cy); ctx.scale(beatS, beatS); ctx.translate(-cx, -cy); }
          if (mode === 'words') drawWords(ctx, doc, el, lt, start, d, style, rtl, o); else drawLines(ctx, doc, el, lt, start, d, style === 'wipe' ? 'wipe' : 'rise', rtl, o);
          ctx.restore(); continue;
        }
      }
      const e = E.out(p);
      if (style === 'wipe' && (el.type === 'shape' || el.type === 'line' || el.type === 'path' || el.type === 'art')) {
        const w = (el.w + 2) * E.inOut(p);
        drawPart(ctx, doc, el, wrap({ a: 1, clip: [rtl ? el.x + el.w - w : el.x - 1, el.y - 2, w, (el.h || 0) + 4] }), o);
      } else if (style === 'blur') {
        drawPart(ctx, doc, el, wrap({ a: E.soft(p), s: 1.03 - 0.03 * e, blur: (1 - e) * u * 1.6 * blurK }), o);
      } else if (style === 'pop') {
        const b = E.back(clamp((lt - start) / (d * 0.8)));
        drawPart(ctx, doc, el, wrap({ a: Math.min(1, p * 2.5), s: 0.82 + 0.18 * b }), o);
      } else if (style === 'focus' || el.type === 'mark' || el.type === 'crest') {
        drawPart(ctx, doc, el, wrap({ a: e, s: (el.type === 'mark' ? 0.9 : 1.05) + (el.type === 'mark' ? 0.1 : -0.05) * e }), o);
      } else {
        drawPart(ctx, doc, el, wrap({ a: e, dy: (1 - e) * u * (style === 'rise' ? 5 : 3) }), o);
      }
    }
    ctx.restore();
  }

  /* ---------- one frame of the whole project ---------- */
  let offA = null, offB = null;
  const off = (c, w, h) => { if (!c) c = SCL.env.canvas(w, h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
  M.renderFrame = function (ctx, project, t, opts = {}) {
    const f = M.FORMATS[project.fmt] || M.FORMATS.story, s = opts.scale || 1, P = opts.plan || M.plan(project);
    const live = P.items.filter(it => t >= it.start && t < it.end + 1e-6);
    if (!live.length && P.items.length) live.push(P.items[t <= 0 ? 0 : P.items.length - 1]);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(s, s);
    if (live.length === 1) {
      const it = live[0]; drawScene(ctx, project, it.scene, clamp(t - it.start, 0, it.scene.dur), opts, it);
    } else {
      const [a, b] = live.slice(-2), p = clamp((t - b.start) / Math.max(0.01, b.tin)), kind = a.scene.trans || 'fade';
      const W = Math.round(f.w * s), H = Math.round(f.h * s);
      offA = off(offA, W, H); offB = off(offB, W, H);
      const xa = offA.getContext('2d'), xb = offB.getContext('2d');
      xa.setTransform(1, 0, 0, 1, 0, 0); xb.setTransform(1, 0, 0, 1, 0, 0); xa.clearRect(0, 0, W, H); xb.clearRect(0, 0, W, H);
      xa.scale(s, s); xb.scale(s, s);
      drawScene(xa, project, a.scene, t - a.start, opts, a);
      b.scene._noFade = true; drawScene(xb, project, b.scene, t - b.start, opts, b); b.scene._noFade = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      composite(ctx, offA, offB, kind, p, W, H, project, b, opts);
    }
    ctx.restore();
  };

  function composite(ctx, A, B, kind, p, W, H, project, b, opts) {
    const e = E.inOut(p), rtl = project.lang === 'ar', acc = SCL.col(M.docOf(project, b.scene), '@acc');
    // motion blur for the moves: a few faint copies along the path, strongest in the middle of the move
    const smear = (img, x, y, vx, vy) => { const n = opts.fast ? 1 : 9, speed = Math.sin(p * Math.PI) * 0.6;
      if (n === 1 || speed < 0.15) { ctx.drawImage(img, x, y); return; }
      for (let i = 0; i < n; i++) { const k = (i / (n - 1) - 0.5) * speed; ctx.globalAlpha = i === 0 ? 1 : 1 / (i + 1); ctx.drawImage(img, x + vx * k, y + vy * k); } ctx.globalAlpha = 1; };
    if (kind === 'push') { const d = rtl ? 1 : -1; smear(A, d * e * W, 0, W * 0.05, 0); smear(B, -d * (1 - e) * W, 0, W * 0.05, 0); }
    else if (kind === 'slide') { smear(A, 0, -e * H * 0.35, 0, H * 0.04); ctx.save(); ctx.fillStyle = 'rgba(0,0,0,' + (0.35 * e) + ')'; ctx.fillRect(0, 0, W, H); ctx.restore(); smear(B, 0, (1 - e) * H, 0, H * 0.05); }
    else if (kind === 'wipe') { ctx.drawImage(A, 0, 0); ctx.save(); ctx.beginPath(); const w = W * e; ctx.rect(rtl ? W - w : 0, 0, w, H); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore();
      if (p < 1) { const bw = Math.max(2, W * 0.006); ctx.fillStyle = acc; ctx.fillRect(rtl ? W - w - bw / 2 : w - bw / 2, 0, bw, H); } }
    else if (kind === 'iris') { ctx.drawImage(A, 0, 0); const R = Math.hypot(W, H) / 2 * E.out(p); ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore();
      if (p > 0 && p < 1) { ctx.strokeStyle = acc; ctx.lineWidth = Math.max(2, W * 0.005); ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, Math.PI * 2); ctx.stroke(); } }
    else if (kind === 'blinds') { ctx.drawImage(A, 0, 0); const n = 8, bh = H / n; ctx.save(); ctx.beginPath();
      for (let i = 0; i < n; i++) { const q = E.out(clamp(p * 1.6 - i / n * 0.6)); ctx.rect(0, i * bh, W, bh * q + 0.5); } ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore(); }
    else if (kind === 'flash') { ctx.drawImage(p < 0.5 ? A : B, 0, 0); ctx.save(); ctx.globalAlpha = Math.sin(p * Math.PI) * 0.92; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = Math.sin(p * Math.PI) * 0.25; ctx.fillStyle = acc; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    else if (kind === 'zoom') { ctx.save(); ctx.globalAlpha = 1 - e; ctx.translate(W / 2, H / 2); ctx.scale(1 + 0.18 * e, 1 + 0.18 * e); ctx.drawImage(A, -W / 2, -H / 2); ctx.restore();
      ctx.save(); ctx.globalAlpha = e; ctx.translate(W / 2, H / 2); ctx.scale(0.9 + 0.1 * e, 0.9 + 0.1 * e); ctx.drawImage(B, -W / 2, -H / 2); ctx.restore(); }
    else { ctx.drawImage(A, 0, 0); ctx.globalAlpha = e; ctx.drawImage(B, 0, 0); ctx.globalAlpha = 1; }
  }

  /* the moments that deserve a sound: transitions, typed letters, popped parts, numbers landing.
     Worked out with the same timing as the picture, so the sound lands exactly on what you see. */
  M.cues = function (project, opts = {}) {
    const P = opts.plan || M.plan(project), out = [], mu = opts.music;
    for (const it of P.items) {
      const sc = it.scene, doc = M.docOf(project, sc), style = sc.motion || 'calm';
      if (it.tin > 0) out.push({ t: it.start + it.tin * 0.18, kind: 'whoosh', len: it.tin, trans: P.items[it.i - 1].scene.trans });
      if (style === 'still') continue;
      let pops = 0;
      for (const el of doc._fg.keys()) {
        const big = BIG.includes(el.id), { start, dur: d } = timing(doc, el, style, mu, it.start), t0 = it.start + start;
        if (t0 >= it.end) continue;
        const num = el.type === 'text' && /^\d{1,4}$/.test(String(el.text || '').trim()) && el.id !== 'time';
        if (num && (style === 'focus' || big)) { out.push({ t: t0 + d * 1.25, kind: 'ding' }); continue; }
        if (style === 'type' && big && el.type === 'text' && !SCL.isArabic(el.text || '')) {
          const chars = String(el.text || '').replace(/\*/g, '').length, cps = Math.max(14, chars / Math.max(0.6, d * 1.4));
          for (let c = 0; c < chars; c++) { const tt = t0 + c / cps; if (tt < it.end && String(el.text)[c] !== ' ') out.push({ t: tt, kind: 'key', i: c }); }
        }
        if (style === 'pop' && pops < 6 && (big || el.type === 'mark' || el.type === 'shape')) { out.push({ t: t0, kind: 'pop', i: pops++ }); }
      }
    }
    return out.sort((a, b) => a.t - b.t);
  };

  M.prepare = async function (project) {
    const srcs = new Set(['crest']);
    for (const s of project.scenes) for (const e of M.docOf(project, s).els) if (e.type === 'image' && e.src) srcs.add(e.src);
    await SCL.preload([...srcs]);
    if (G.document && G.document.fonts) await G.document.fonts.ready;
  };

  M.sceneFrom = function (tplId, o = {}) {
    const st = SCL.defaultState(tplId);
    if (o.content) st.content = { ...st.content, ...o.content };
    if (o.theme) st.theme = o.theme; if (o.art) st.art = o.art; if (o.pair) st.pair = o.pair; if (o.seed) st.seed = o.seed;
    if (o.opt) st.opt = { ...st.opt, ...o.opt };
    return { id: 's' + Math.random().toString(36).slice(2, 9), kind: 'layout', state: st, dur: o.dur || 4, motion: o.motion || 'calm', trans: o.trans || 'fade', transDur: o.transDur ?? 0.7, loop: !!o.loop, camera: o.camera || 'none', exit: !!o.exit };
  };
  M.photoScene = function (o = {}) {
    const st = { theme: o.theme || 'navy', pair: 'house', content: { ...(o.content || {}) }, photos: { photo: o.photo || null } };
    return { id: 's' + Math.random().toString(36).slice(2, 9), kind: 'photo', state: st, dur: o.dur || 3, motion: o.motion || 'rise', trans: o.trans || 'fade', transDur: 0.6, camera: o.camera || 'push', exit: !!o.exit };
  };
})(window);
