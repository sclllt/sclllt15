/* SCLLLT15 Motion: the timeline. A project is a list of scenes; each scene is a still-studio layout (or a
   photo) with a motion style, a length and a transition into the next. renderFrame(ctx, project, t) draws
   any moment, so the preview and the exported video are made by the same function. */
(function (G) {
  'use strict';
  const SCL = G.SCL, M = G.MOTION = {};
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  /* the site's motion family: slow, eased out, nothing bounces */
  const E = {
    out: t => 1 - Math.pow(1 - clamp(t), 3),
    soft: t => 1 - Math.pow(1 - clamp(t), 2),
    inOut: t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    expo: t => { t = clamp(t); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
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
    ['wipe', 'Wipe', 'Words and shapes are drawn on, in reading direction'],
    ['focus', 'Focus', 'Everything comes into focus; numbers count up'],
    ['still', 'Still', 'The words stay put and only the artwork moves (good for loops)']
  ];
  M.TRANSITIONS = [['fade', 'Fade'], ['wipe', 'Wipe'], ['push', 'Push'], ['zoom', 'Zoom'], ['cut', 'Cut']];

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
    return { items: out, total: Math.max(0.1, t) };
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
    // the still layouts work in their own units; scale them to the video's pixels
    doc._k = f.w / doc.w;
    doc._fg = order(doc, project.lang);
    docs.set(scene, { key, doc });
    return doc;
  };
  M.touch = scene => { scene._v = (scene._v || 0) + 1; };

  /* a photo scene: the picture full-bleed, a soft shade, a caption and the wordmark */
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
    doc.els.push({ id: 'wm', type: 'text', text: 'SCLLLT*15*', x: m, y: m, w: W - 2 * m, size: u * 3.2, font: 'readex', wt: 600, ls: 60, color: '@ink', accentColor: '@acc', align: ar ? 'right' : 'left', h: u * 4 });
    return doc;
  }

  /* reading order for the parts that move in; the background parts are set apart */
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

  /* ---------- how one part looks at a moment of its entrance ---------- */
  function timing(doc, el, style) {
    const n = doc._fg.size, i = doc._fg.get(el);
    let stag = { calm: 0.11, rise: 0.09, wipe: 0.1, focus: 0.13, still: 0 }[style] ?? 0.1;
    if (n * stag > 1.7) stag = 1.7 / n;
    const big = BIG.includes(el.id);
    return { start: 0.25 + i * stag, dur: (big ? 1.15 : 0.85) * (style === 'focus' ? 1.2 : 1) };
  }

  function drawPart(ctx, doc, el, tr, opts) {
    if (tr.a <= 0.002) return;
    ctx.save();
    if (tr.clip) { ctx.beginPath(); ctx.rect(tr.clip[0], tr.clip[1], tr.clip[2], tr.clip[3]); ctx.clip(); }
    const cx = el.x + el.w / 2, cy = el.y + (el.h || 0) / 2;
    ctx.translate(cx + (tr.dx || 0), cy + (tr.dy || 0)); if (tr.s && tr.s !== 1) ctx.scale(tr.s, tr.s); ctx.translate(-cx, -cy);
    SCL.drawEl(ctx, doc, { ...(tr.el || el), op: (el.op ?? 1) * tr.a }, opts);
    ctx.restore();
  }

  /* text arrives line by line: each line in its own band, so Arabic stays joined as a whole line */
  function drawLines(ctx, doc, el, lt, t0, d, style, rtl, opts) {
    const L = SCL.measure(doc, el), n = Math.max(1, L.lines.length), H = el.h || L.h;
    const y0 = el.y + (el.va === 'bottom' ? H - L.h : el.va === 'middle' ? (H - L.h) / 2 : 0);
    const per = Math.min(0.16, 0.6 / n);
    if (lt >= t0 + d + per * (n - 1)) { drawPart(ctx, doc, el, { a: 1 }, opts); return; }
    for (let i = 0; i < n; i++) {
      const p = clamp((lt - t0 - i * per) / d); if (p <= 0) continue;
      const top = i === 0 ? y0 - L.lineH * 0.35 : y0 + i * L.lineH, bot = i === n - 1 ? y0 + (i + 1) * L.lineH + L.lineH * 0.45 : y0 + (i + 1) * L.lineH;
      const band = [el.x - L.size, top, el.w + L.size * 2, bot - top];
      if (style === 'wipe') {
        const e = E.inOut(p), w = band[2] * e;
        drawPart(ctx, doc, el, { a: 1, clip: [rtl ? band[0] + band[2] - w : band[0], band[1], w, band[3]] }, opts);
      } else {
        // the whole text is shifted down; showing only where the band meets its own shifted copy keeps
        // the line above from sliding through this line's mask
        const e = E.expo(p), dy = (1 - e) * L.lineH * 0.95;
        if (band[3] - dy > 0.5) drawPart(ctx, doc, el, { a: Math.min(1, p * 2.2), dy, clip: [band[0], band[1] + dy, band[2], band[3] - dy] }, opts);
      }
    }
  }

  function drawScene(ctx, project, scene, lt, opts) {
    const doc = M.docOf(project, scene), style = scene.motion || 'calm', rtl = project.lang === 'ar';
    const u = Math.min(doc.w, doc.h) / 100, dur = scene.dur, k = doc._k;
    ctx.save(); ctx.scale(k, k);
    ctx.fillStyle = SCL.col(doc, doc.bg || '@bg'); ctx.fillRect(0, 0, doc.w, doc.h);
    ctx.beginPath(); ctx.rect(0, 0, doc.w, doc.h); ctx.clip();
    const o = { ...opts, scale: (opts.scale || 1) * k, clean: true };
    for (const el of doc.els) {
      if (el.hidden) continue;
      if (!doc._fg.has(el)) {
        // the background breathes for the whole scene: artwork drifts, a photo slowly pushes in
        const p = clamp(lt / dur), loop = scene.loop || style === 'still';
        const s = loop ? 1.04 + 0.03 * Math.sin(p * Math.PI * 2) : 1 + 0.07 * E.soft(p);
        const fadeIn = lt < 0.6 && !scene._noFade ? E.out(lt / 0.6) : 1;
        if (el.type === 'image' && el.src && (!el.filter || el.filter === 'none')) {
          drawPart(ctx, doc, el, { a: fadeIn, el: { ...el, zoom: (el.zoom || 1) * s, px: (el.px ?? 0.5) + (loop ? 0.02 * Math.sin(p * Math.PI * 2) : 0.04 * p - 0.02) } }, o);
        } else if (el.type === 'art' || el.type === 'image') {
          ctx.save(); ctx.beginPath(); ctx.rect(el.x, el.y, el.w, el.h || 0); ctx.clip();
          drawPart(ctx, doc, el, { a: el.type === 'art' ? fadeIn : 1, s, dx: (loop ? Math.sin(p * Math.PI * 2) : p - 0.5) * u * 1.2 }, o);
          ctx.restore();
        } else drawPart(ctx, doc, el, { a: 1 }, o);
        continue;
      }
      if (style === 'still') { drawPart(ctx, doc, el, { a: 1 }, o); continue; }
      const { start, dur: d } = timing(doc, el, style);
      const p = clamp((lt - start) / d); if (p <= 0) continue;
      const big = BIG.includes(el.id);
      if (el.type === 'text') {
        // a number counts up to itself
        const num = /^\d{1,4}$/.test(String(el.text || '').trim()) && el.id !== 'time' ? +el.text : null;
        if (num !== null && (style === 'focus' || big)) {
          const e = E.expo(clamp((lt - start) / (d * 1.4)));
          drawPart(ctx, doc, el, { a: Math.min(1, p * 3), s: 1.04 - 0.04 * E.out(p), el: { ...el, text: String(Math.round(num * e)) } }, o);
          continue;
        }
        if (style === 'rise' || style === 'wipe' || (style === 'calm' && big)) { drawLines(ctx, doc, el, lt, start, d, style === 'calm' ? 'rise' : style, rtl, o); continue; }
      }
      const e = E.out(p);
      if (style === 'wipe' && (el.type === 'shape' || el.type === 'line' || el.type === 'path' || el.type === 'art')) {
        const w = (el.w + 2) * E.inOut(p);
        drawPart(ctx, doc, el, { a: 1, clip: [rtl ? el.x + el.w - w : el.x - 1, el.y - 2, w, (el.h || 0) + 4] }, o);
      } else if (style === 'focus' || el.type === 'mark' || el.type === 'crest') {
        drawPart(ctx, doc, el, { a: e, s: (el.type === 'mark' ? 0.9 : 1.05) + (el.type === 'mark' ? 0.1 : -0.05) * e }, o);
      } else {
        drawPart(ctx, doc, el, { a: e, dy: (1 - e) * u * (style === 'rise' ? 5 : 3) }, o);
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
      const it = live[0]; drawScene(ctx, project, it.scene, clamp(t - it.start, 0, it.scene.dur), opts);
    } else {
      const [a, b] = live.slice(-2), p = clamp((t - b.start) / Math.max(0.01, b.tin)), kind = a.scene.trans || 'fade';
      const W = Math.round(f.w * s), H = Math.round(f.h * s);
      offA = off(offA, W, H); offB = off(offB, W, H);
      const xa = offA.getContext('2d'), xb = offB.getContext('2d');
      xa.setTransform(1, 0, 0, 1, 0, 0); xb.setTransform(1, 0, 0, 1, 0, 0); xa.clearRect(0, 0, W, H); xb.clearRect(0, 0, W, H);
      xa.scale(s, s); xb.scale(s, s);
      drawScene(xa, project, a.scene, t - a.start, opts);
      b.scene._noFade = true; drawScene(xb, project, b.scene, t - b.start, opts); b.scene._noFade = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const e = E.inOut(p), rtl = project.lang === 'ar';
      if (kind === 'push') { ctx.drawImage(offA, (rtl ? 1 : -1) * e * W, 0); ctx.drawImage(offB, (rtl ? -1 : 1) * (1 - e) * W, 0); }
      else if (kind === 'wipe') { ctx.drawImage(offA, 0, 0); ctx.save(); ctx.beginPath(); const w = W * e; ctx.rect(rtl ? W - w : 0, 0, w, H); ctx.clip(); ctx.drawImage(offB, 0, 0); ctx.restore();
        ctx.fillStyle = SCL.col(M.docOf(project, b.scene), '@acc'); ctx.fillRect((rtl ? W - w : w) - (rtl ? 0 : Math.max(2, W * 0.004)), 0, Math.max(2, W * 0.004) * (p < 1 ? 1 : 0), H); }
      else if (kind === 'zoom') { ctx.save(); ctx.globalAlpha = 1 - e; ctx.translate(W / 2, H / 2); ctx.scale(1 + 0.12 * e, 1 + 0.12 * e); ctx.drawImage(offA, -W / 2, -H / 2); ctx.restore();
        ctx.save(); ctx.globalAlpha = e; ctx.translate(W / 2, H / 2); ctx.scale(0.94 + 0.06 * e, 0.94 + 0.06 * e); ctx.drawImage(offB, -W / 2, -H / 2); ctx.restore(); }
      else { ctx.drawImage(offA, 0, 0); ctx.globalAlpha = e; ctx.drawImage(offB, 0, 0); ctx.globalAlpha = 1; }
    }
    ctx.restore();
  };

  /* everything a frame needs before it can be drawn exactly: fonts and pictures */
  M.prepare = async function (project) {
    const srcs = new Set(['crest']);
    for (const s of project.scenes) for (const e of M.docOf(project, s).els) if (e.type === 'image' && e.src) srcs.add(e.src);
    await SCL.preload([...srcs]);
    if (G.document && G.document.fonts) await G.document.fonts.ready;
  };

  /* a new scene from a still layout */
  M.sceneFrom = function (tplId, o = {}) {
    const st = SCL.defaultState(tplId);
    if (o.content) st.content = { ...st.content, ...o.content };
    if (o.theme) st.theme = o.theme; if (o.art) st.art = o.art; if (o.pair) st.pair = o.pair; if (o.seed) st.seed = o.seed;
    if (o.opt) st.opt = { ...st.opt, ...o.opt };
    return { id: 's' + Math.random().toString(36).slice(2, 9), kind: 'layout', state: st, dur: o.dur || 4, motion: o.motion || 'calm', trans: o.trans || 'fade', transDur: o.transDur ?? 0.7, loop: !!o.loop };
  };
  M.photoScene = function (o = {}) {
    const st = { theme: o.theme || 'navy', pair: 'house', content: { ...(o.content || {}) }, photos: { photo: o.photo || null } };
    return { id: 's' + Math.random().toString(36).slice(2, 9), kind: 'photo', state: st, dur: o.dur || 3, motion: o.motion || 'rise', trans: o.trans || 'fade', transDur: 0.6 };
  };
})(window);
