/* SCLLLT15 Motion: the words and shapes of each scene, drawn on a transparent 2D canvas that the GPU lays
   over the living background. A scene is a kind (a hook, a title, a date, a countdown, a list, a photo, a
   speaker, a quote, the mark, the call to action) with its words; this file lays it out for the shape of
   the video and moves it in time: letters that swirl into place, words that punch in on the beat, one word
   at a time, a trailer title that breathes, a gold sweep, a typewriter. Time 0 of a scene is its cut, which
   sits on a downbeat of the music, so entrances land with the music. Arabic moves by word or line only, so
   its letters always stay joined. */
(function (G) {
  'use strict';
  const SCL = G.SCL, K = G.MOTION_KINETIC = {};
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const E = {
    out: t => 1 - Math.pow(1 - clamp(t), 3),
    expo: t => { t = clamp(t); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
    inOut: t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    back: t => { t = clamp(t); const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    soft: t => 1 - Math.pow(1 - clamp(t), 2)
  };
  K.E = E;
  const rand = seed => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  /* ---------- shapes of video, with the margins that platforms cover (Reels: top bar, caption) ---------- */
  K.FORMATS = {
    story: { w: 1080, h: 1920, label: 'Reel or Story', note: '9:16', safe: [90, 260, 90, 380] },
    post: { w: 1080, h: 1350, label: 'Feed post', note: '4:5', safe: [84, 96, 84, 104] },
    square: { w: 1080, h: 1080, label: 'Square', note: '1:1', safe: [84, 84, 84, 84] },
    land: { w: 1920, h: 1080, label: 'Landscape', note: '16:9', safe: [150, 96, 150, 110] }
  };

  /* ---------- type: a display face for the big words, a plain one for the rest, an Arabic one ---------- */
  K.FONTSETS = {
    trailer: { label: 'Trailer', head: 'anton', hw: 400, caps: true, body: 'gsans', bw: 500, ar: 'lalezar', arw: 400 },
    modern: { label: 'Modern', head: 'unbounded', hw: 700, body: 'gsans', bw: 500, ar: 'readex', arw: 700 },
    editorial: { label: 'Editorial', head: 'fraunces', hw: 600, body: 'gsans', bw: 500, ar: 'messiri', arw: 700 },
    elegant: { label: 'Elegant', head: 'cormorant', hw: 600, body: 'gsans', bw: 400, ar: 'amiri', arw: 700 },
    bold: { label: 'Bold', head: 'bricolageN', hw: 800, body: 'gsans', bw: 500, ar: 'kufi', arw: 700 },
    expressive: { label: 'Expressive', head: 'syne', hw: 800, body: 'grotesk', bw: 500, ar: 'kufi', arw: 700 },
    classic: { label: 'Classic serif', head: 'instrument', hw: 400, body: 'gsans', bw: 500, ar: 'ruqaa', arw: 700 },
    grotesk: { label: 'Grotesk', head: 'grotesk', hw: 700, body: 'gsans', bw: 500, ar: 'plexar', arw: 600 },
    heavyserif: { label: 'Heavy serif', head: 'fraunces', hw: 900, body: 'gsans', bw: 500, ar: 'messiri', arw: 700 }
  };
  const fam = k => (SCL.FONTS[k] || SCL.FONTS.gsans).fam;
  const hasIt = k => !!(SCL.FONTS[k] && SCL.FONTS[k].it);
  const fontStr = (k, wt, px, it) => `${it && hasIt(k) ? 'italic ' : ''}${wt} ${Math.max(1, px).toFixed(1)}px "${fam(k)}", "SCL Readex", sans-serif`;

  /* ---------- the animations a block of words can have ---------- */
  K.ANIMS = [
    ['rise', 'Rise', 'Lines rise from behind a mask'],
    ['swirl', 'Swirl in', 'Letters spiral into place'],
    ['punch', 'Punch on the beat', 'Each word lands on a beat'],
    ['stack', 'One word at a time', 'Big single words on the beat, then the whole line'],
    ['assemble', 'Assemble', 'Letters fly in from everywhere and lock together'],
    ['trailer', 'Trailer', 'Fades up, wide and breathing, like a film title'],
    ['sweep', 'Gold sweep', 'A gold bar sweeps across and leaves the words'],
    ['words', 'Words', 'Word by word, softly'],
    ['type', 'Typewriter', 'Typed out with a gold cursor'],
    ['flicker', 'Flicker', 'Letters flicker on, like a sign'],
    ['wave', 'Wave', 'Letters rise in a ripple, left to right'],
    ['drop', 'Drop', 'Letters fall into place and bounce'],
    ['split', 'Split', 'Words slide in from both sides and meet'],
    ['zoom', 'Zoom in', 'The whole line flies in from close to the camera']
  ];
  const LETTERS = { swirl: 1, assemble: 1, trailer: 1, type: 1, flicker: 1, wave: 1, drop: 1 };

  /* ---------- text: emphasis (*gold*), wrapping and fitting ---------- */
  let mctx = null; const mc = () => mctx || (mctx = SCL.env.canvas(8, 8).getContext('2d'));
  /* words, each made of runs of plain and gold (*starred*) letters: SCLLLT*15* is one word, half gold */
  function tokens(text) {
    const out = []; let emph = false, cur = null;
    const end = () => { if (cur) { cur.s = cur.segs.map(g => g.s).join(''); cur.emph = cur.segs.every(g => g.emph); out.push(cur); cur = null; } };
    for (const ch of String(text || '')) {
      if (ch === '*') { emph = !emph; continue; }
      if (ch === '\n') { end(); out.push({ br: true }); continue; }
      if (/\s/.test(ch)) { end(); continue; }
      if (!cur) cur = { segs: [] };
      const last = cur.segs[cur.segs.length - 1];
      if (last && last.emph === emph) last.s += ch; else cur.segs.push({ s: ch, emph });
    }
    end();
    return out;
  }
  function layout(text, o) {
    const ctx = mc(), ar = SCL.isArabic(text), k = ar ? o.arFont : o.font, wt = ar ? o.arWt : o.wt;
    const caps = !ar && o.caps, size = o.size, tr = ar ? 0 : (o.track || 0) * size;
    const toks = tokens(caps ? String(text).toUpperCase() : text);
    const sp = (() => { ctx.font = fontStr(k, wt, size); return ctx.measureText(' ').width + tr; })();
    const lines = []; let cur = { words: [], w: 0 };
    for (const t of toks) {
      if (t.br) { lines.push(cur); cur = { words: [], w: 0 }; continue; }
      let w = 0; const segs = t.segs.map(g => { ctx.font = fontStr(k, wt, size, g.emph && o.it); const gw = ctx.measureText(g.s).width + tr * g.s.length; w += gw; return { ...g, w: gw }; }); w -= tr;
      const need = cur.words.length ? cur.w + sp + w : w;
      if (cur.words.length && need > o.maxW) { lines.push(cur); cur = { words: [], w: 0 }; }
      cur.words.push({ s: t.s, emph: t.emph, segs, w }); cur.w = cur.words.length > 1 ? cur.w + sp + w : w;
    }
    if (cur.words.length) lines.push(cur);
    const lh = size * (ar ? (o.arLh || 1.45) : (o.lh || 1.08));
    return { lines, size, lineH: lh, h: lines.length * lh, ar, font: k, wt, sp, tr, caps, it: o.it, widest: Math.max(0, ...lines.flatMap(l => l.words.map(w => w.w))) };
  }
  function fit(text, o) {
    let lo = o.min || 10, hi = o.max, best = layout(text, { ...o, size: lo });
    for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2, L = layout(text, { ...o, size: mid }); if (L.h <= o.maxH && L.widest <= o.maxW && L.lines.length <= (o.maxLines || 9)) { best = L; lo = mid; } else hi = mid; }
    return best;
  }

  /* where every word (and every letter, when asked) sits */
  function place(B) {
    const L = B.L, out = [], ctx = mc();
    L.lines.forEach((ln, li) => {
      const top = B.y + li * L.lineH;
      const x0 = B.align === 'left' ? (L.ar ? B.x + B.w - ln.w : B.x) : B.align === 'right' ? (L.ar ? B.x : B.x + B.w - ln.w) : B.x + (B.w - ln.w) / 2;
      let x = L.ar ? x0 + ln.w : x0;
      ln.words.forEach((w, wi) => {
        const wx = L.ar ? x - w.w : x;
        const word = { s: w.s, emph: w.emph, segs: w.segs, x: wx, y: top, w: w.w, li, wi, letters: null };
        if (B.letters && !L.ar) {
          word.letters = []; let gx = wx;
          for (const g of w.segs) { ctx.font = fontStr(L.font, L.wt, L.size, g.emph && L.it);
            for (let i = 0; i < g.s.length; i++) { const lx = ctx.measureText(g.s.slice(0, i)).width + L.tr * i, lw = ctx.measureText(g.s[i]).width; word.letters.push({ c: g.s[i], x: gx + lx, w: lw, emph: g.emph }); }
            gx += g.w; }
        }
        out.push(word);
        x = L.ar ? x - w.w - L.sp : x + w.w + L.sp;
      });
    });
    return out;
  }

  /* ---------- the parts of a scene, laid out once for its shape and words ---------- */
  K.TYPES = {
    hook: { label: 'Big statement', fields: [['line', 'Words', 'area']], anim: 'stack' },
    title: { label: 'Title', fields: [['kicker', 'Small label'], ['title', 'Title', 'area'], ['sub', 'Line under it', 'area']], anim: 'swirl' },
    date: { label: 'Date', fields: [['label', 'Label'], ['date', 'Date', 'date'], ['note', 'Line under it']], anim: 'trailer' },
    countdown: { label: 'Countdown', fields: [['label', 'Label'], ['date', 'Count down to', 'date'], ['unit', 'Under the number']], anim: 'punch' },
    list: { label: 'List', fields: [['kicker', 'Heading'], ['items', 'Items (one per line)', 'area']], anim: 'rise' },
    photo: { label: 'Photo', fields: [['kicker', 'Small label'], ['caption', 'Caption', 'area']], anim: 'rise' },
    speaker: { label: 'Speaker', fields: [['kicker', 'Small label'], ['name', 'Name'], ['role', 'Role or affiliation'], ['talk', 'Talk title', 'area']], anim: 'rise' },
    quote: { label: 'Quote', fields: [['quote', 'Quote', 'area'], ['author', 'Who said it']], anim: 'words' },
    logo: { label: 'The mark', fields: [['title', 'Name'], ['sub', 'Line under it']], anim: 'trailer' },
    cta: { label: 'Call to action', fields: [['line', 'What to do', 'area'], ['detail', 'When or how'], ['link', 'Link or handle']], anim: 'punch' },
    layout: { label: 'Still-studio layout', fields: [], anim: 'rise' }
  };

  const cache = new WeakMap();
  K.touch = sc => { sc._v = (sc._v || 0) + 1; };
  function build(project, sc) {
    const F = K.FORMATS[project.fmt] || K.FORMATS.story, fs = K.FONTSETS[project.fontset] || K.FONTSETS.modern;
    const key = [project.fmt, project.fontset, project.lang, sc._v || 0, sc.type, sc.anim, JSON.stringify(sc.text)].join('|');
    const c = cache.get(sc); if (c && c.key === key) return c.L;
    const L = layoutScene(F, fs, sc, project); cache.set(sc, { key, L }); return L;
  }
  K.layoutOf = build;

  function layoutScene(F, fs, sc, project) {
    const W = F.w, H = F.h, [sl, st, sr, sb] = F.safe, u = Math.min(W, H) / 100, land = W > H, tall = H / W > 1.5;
    const box = { x: sl, y: st, w: W - sl - sr, h: H - st - sb }, T = sc.text || {}, anim = sc.anim || K.TYPES[sc.type]?.anim || 'rise';
    const blocks = [], extra = {};
    const base = { font: fs.head, wt: fs.hw, caps: fs.caps, arFont: fs.ar, arWt: fs.arw, it: false, lh: (SCL.FONTS[fs.head] || {}).lh || 1.05 };
    const body = { font: fs.body, wt: fs.bw, arFont: fs.ar === 'lalezar' ? 'readex' : fs.ar, arWt: 500, lh: 1.25 };
    const small = { ...body, wt: 600, track: 0.16, caps: true };
    // a block: fitted words, placed in a box
    const add = (id, text, o) => {
      if (!text) return null;
      const L = fit(text, { ...o, maxW: o.w, maxH: o.maxH, max: o.max, min: o.min || u * 1.6 });
      const B = { id, text, L, x: o.x, y: o.y, w: o.w, align: o.align || 'center', color: o.color || 'ink', anim: o.anim || 'words', delay: o.delay || 0, letters: !!LETTERS[o.anim], big: !!o.big };
      B.h = L.h; blocks.push(B); return B;
    };
    const stackV = (bs, gap, cy) => { const hs = bs.filter(Boolean); const tot = hs.reduce((a, b) => a + b.h, 0) + gap * (hs.length - 1); let y = (cy ?? box.y + box.h / 2) - tot / 2; for (const b of hs) { b.y = y; y += b.h + gap; } };
    const center = land ? 'center' : 'center';
    switch (sc.type) {
      case 'hook': {
        const B = add('line', T.line, { ...base, x: box.x, w: box.w, y: 0, maxH: box.h * (tall ? 0.5 : 0.62), max: u * (tall ? 19 : 15), anim, big: true });
        stackV([B], 0); break;
      }
      case 'title': {
        const k = add('kicker', T.kicker, { ...small, x: box.x, w: box.w, y: 0, maxH: u * 6, max: u * 3.1, color: 'acc', anim: 'words' });
        const t = add('title', T.title, { ...base, x: box.x, w: box.w, y: 0, maxH: box.h * (tall ? 0.36 : 0.44), max: u * (tall ? 17 : 14), anim, big: true });
        const s = add('sub', T.sub, { ...body, x: box.x + box.w * 0.06, w: box.w * 0.88, y: 0, maxH: box.h * 0.2, max: u * 3.4, color: 'ink2', anim: 'words', delay: 0.5 });
        stackV([k, t, s], u * 3.2); extra.rule = k && t ? { y: (k.y + k.h + t.y) / 2, w: Math.min(box.w * 0.3, u * 18) } : null; break;
      }
      case 'date': case 'countdown': {
        const isC = sc.type === 'countdown', d = T.date || '';
        const num = isC ? String(SCL.daysTo(d)) : String(+((d.split('-')[2]) || 0) || '');
        const ar = project.lang === 'ar';
        const month = isC ? (T.unit || (ar ? 'يومًا' : (num === '1' ? 'day to go' : 'days to go'))) : (SCL.fmtDate(d, ar ? 'arShort' : 'short').replace(/^\d+\s*/, '') + ' ' + (d.split('-')[0] || ''));
        const k = add('label', T.label, { ...small, x: box.x, w: box.w, y: 0, maxH: u * 6, max: u * 3.2, color: 'acc', anim: 'words' });
        const n = add('num', num, { ...base, caps: false, x: box.x, w: box.w, y: 0, maxH: box.h * (tall ? 0.34 : 0.42), max: u * (tall ? 44 : 34), anim: anim === 'stack' ? 'punch' : anim, big: true });
        const m = add('month', month, { ...base, font: base.font, x: box.x, w: box.w, y: 0, maxH: u * 9, max: u * (tall ? 7.5 : 6.5), anim: 'trailer', delay: 0.35, color: 'ink' });
        if (m) m.L = fit(month, { ...base, track: 0.08, maxW: box.w, maxH: u * 9, max: u * (tall ? 7.5 : 6.5), min: u * 2 });
        const note = add('note', T.note, { ...body, x: box.x, w: box.w, y: 0, maxH: u * 10, max: u * 3.2, color: 'ink2', anim: 'words', delay: 0.7 });
        if (n) {
          // the ring goes round the number only: the label sits above it and the month below, never across it
          const gap = u * 2.8; let r = Math.max(n.L.widest * 0.58, n.h * 0.56) + u * 2;
          const rest = (k ? k.h + gap : 0) + (m ? m.h + gap : 0) + (note ? note.h + u * 1.6 : 0);
          const rMax = Math.min(box.w * 0.46, (box.h - rest) / 2 - u);
          if (r > rMax) { const f = rMax / r; n.L = layout(num, { ...base, caps: false, size: n.L.size * f * 0.96, maxW: box.w }); n.h = n.L.h; r = rMax; }
          let y = box.y + (box.h - rest - 2 * r) / 2;
          if (k) { k.y = y; y += k.h + gap; }
          const cy = y + r; n.y = cy - n.h * 0.5; y += 2 * r + gap;
          if (m) { m.y = y; y += m.h + u * 1.6; } if (note) note.y = y;
          n.count = +num; extra.ring = { cx: W / 2, cy, r, frac: isC ? clamp(1 - (+num) / 120, 0.08, 1) : 1 };
        } else stackV([k, m, note], u * 2.6);
        break;
      }
      case 'list': {
        const items = String(T.items || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 7);
        const k = add('kicker', T.kicker, { ...small, x: box.x, w: box.w, y: 0, maxH: u * 6, max: u * 3.2, color: 'acc', anim: 'words', align: 'left' });
        const per = Math.min(u * (tall ? 13 : 10), (box.h * 0.72) / Math.max(1, items.length));
        const arL = project.lang === 'ar' || items.some(x => SCL.isArabic(x));
        const its = items.map((s, i) => add('item' + i, s, { ...base, caps: base.caps, x: arL ? box.x : box.x + u * 9, w: box.w - u * 9, y: 0, maxH: per * 0.82, max: u * (tall ? 8.5 : 6.8), anim: anim === 'stack' ? 'rise' : anim, align: 'left', delay: 0 }));
        // all items share one size, so the list reads as one
        const sz = Math.min(...its.filter(Boolean).map(b => b.L.size));
        its.forEach((b, i) => { if (!b) return; b.L = layout(items[i], { ...base, size: sz, maxW: b.w }); b.h = b.L.h; b.item = i; b.letters = !!LETTERS[b.anim]; });
        stackV([k, ...its], u * 2.4); if (k) k.x = box.x;
        extra.items = its.filter(Boolean).map(b => ({ x: box.x, y: b.y, h: b.L.lineH, i: b.item }));
        break;
      }
      case 'photo': {
        const k = add('kicker', T.kicker, { ...small, x: box.x, w: box.w, y: 0, maxH: u * 6, max: u * 3, color: 'acc', anim: 'words', align: 'left' });
        const c = add('caption', T.caption, { ...base, x: box.x, w: box.w * 0.94, y: 0, maxH: box.h * 0.3, max: u * (tall ? 11 : 8.5), anim, align: 'left', big: true });
        const bs = [k, c].filter(Boolean); const tot = bs.reduce((a, b) => a + b.h, 0) + u * 2 * (bs.length - 1); let y = box.y + box.h - tot;
        for (const b of bs) { b.y = y; y += b.h + u * 2; }
        break;
      }
      case 'speaker': {
        let aw = land ? box.h * 0.62 : box.w * (tall ? 0.62 : 0.5), ah = aw * 1.22;
        const k = add('kicker', T.kicker, { ...small, x: box.x, w: box.w, y: 0, maxH: u * 6, max: u * 3, color: 'acc', anim: 'words' });
        const n = add('name', T.name, { ...base, x: box.x, w: land ? box.w * 0.5 : box.w, y: 0, maxH: u * 16, max: u * (tall ? 9.5 : 7.5), anim, big: true });
        const r = add('role', T.role, { ...body, x: box.x, w: land ? box.w * 0.5 : box.w, y: 0, maxH: u * 8, max: u * 3.2, color: 'ink2', anim: 'words', delay: 0.4 });
        const tk = T.talk ? T.talk.replace(/^["“«]|["”»]$/g, '') : '', t = add('talk', tk ? (SCL.isArabic(tk) ? '«' + tk + '»' : '“' + tk + '”') : '', { ...body, it: true, font: hasIt(fs.head) ? fs.head : fs.body, wt: hasIt(fs.head) ? 400 : 500, x: box.x + box.w * 0.05, w: land ? box.w * 0.45 : box.w * 0.9, y: 0, maxH: u * 14, max: u * 4.2, anim: 'words', delay: 0.6 });
        if (land) {
          const arch = { x: box.x + box.w * 0.62, y: box.y + (box.h - ah) / 2, w: aw, h: ah }; extra.arch = arch;
          [k, n, r, t].filter(Boolean).forEach(b => { b.x = box.x; b.w = box.w * 0.55; b.align = 'left'; });
          stackV([k, n, r, t], u * 2.2);
        } else {
          const arch = { x: (W - aw) / 2, y: 0, w: aw, h: ah }; extra.arch = arch;
          const hs = [k, n, r, t].filter(Boolean), words = hs.reduce((a, b) => a + b.h, 0) + u * 1.8 * (hs.length - 1) + (k ? u * 2 : 0);
          // a shorter shape: the arch gives way so the words always fit
          if (ah > box.h - words - u * 4) { ah = Math.max(box.h * 0.22, box.h - words - u * 4); aw = ah / 1.22; arch.w = aw; arch.h = ah; arch.x = (W - aw) / 2; }
          const tot = ah + u * 4 + words;
          let y = box.y + (box.h - tot) / 2; if (k) { k.y = y; y += k.h + u * 2; } arch.y = y; y += ah + u * 4;
          for (const b of hs) if (b !== k) { b.y = y; y += b.h + u * 1.8; }
        }
        break;
      }
      case 'quote': {
        const q = add('quote', T.quote, { ...base, it: hasIt(fs.head), x: box.x + box.w * 0.04, w: box.w * 0.92, y: 0, maxH: box.h * 0.5, max: u * (tall ? 9 : 7.5), anim, big: true });
        const a = add('author', T.author ? '— ' + T.author : '', { ...body, x: box.x, w: box.w, y: 0, maxH: u * 8, max: u * 3.2, color: 'acc', anim: 'words', delay: 0.5 });
        stackV([q, a], u * 4, box.y + box.h * 0.54); if (q) extra.qmark = { x: W / 2, y: q.y - u * 4, s: u * 26 };
        break;
      }
      case 'logo': {
        const mh = Math.min(box.h * (tall ? 0.26 : 0.38), box.w * 0.5), mw = mh * 284 / 344;
        const t = add('title', T.title || 'SCLLLT*15*', { ...base, caps: true, x: box.x, w: box.w, y: 0, maxH: u * 14, max: u * (tall ? 12 : 9.5), anim: 'trailer', delay: 0.15, big: true });
        if (t) t.L = fit(T.title || 'SCLLLT*15*', { ...base, caps: true, track: 0.06, maxW: box.w, maxH: u * 14, max: u * (tall ? 12 : 9.5), min: u * 3 });
        const s = add('sub', T.sub, { ...body, x: box.x + box.w * 0.08, w: box.w * 0.84, y: 0, maxH: u * 12, max: u * 3.3, color: 'ink2', anim: 'words', delay: 0.7 });
        const mark = { w: mw, h: mh, x: (W - mw) / 2, y: 0 };
        const hs = [t, s].filter(Boolean); const tot = mh + u * 5 + hs.reduce((a, b) => a + b.h, 0) + u * 2 * (hs.length - 1);
        let y = box.y + (box.h - tot) / 2; mark.y = y; y += mh + u * 5; for (const b of hs) { b.y = y; y += b.h + u * 2; }
        extra.mark = mark; break;
      }
      case 'cta': {
        const l = add('line', T.line, { ...base, x: box.x, w: box.w, y: 0, maxH: box.h * 0.36, max: u * (tall ? 13 : 10), anim, big: true });
        const d = add('detail', T.detail, { ...body, x: box.x, w: box.w, y: 0, maxH: u * 10, max: u * 4, color: 'ink2', anim: 'words', delay: 0.4 });
        const k = add('link', T.link, { ...body, wt: 600, x: box.x + box.w * 0.1, w: box.w * 0.8, y: 0, maxH: u * 6, max: u * 3.6, color: 'acc', anim: 'words', delay: 0.75 });
        stackV([l, d, k], u * 3.4); if (k) extra.pill = { b: k };
        extra.markSmall = { s: u * 11, y: box.y + box.h - u * 2 };
        break;
      }
    }
    // the climax: the big words are already arriving in the transition, and land on the downbeat
    if (sc.hero) for (const b of blocks) if (b.big && !/punch|stack/.test(b.anim)) b.delay -= b.anim === 'trailer' ? 0.85 : 0.6;
    return { W, H, u, box, blocks, extra, anim, placed: new Map(blocks.map(b => [b, place(b)])) };
  }

  /* ---------- drawing a block of words in time ---------- */
  function setFont(ctx, B, w) { ctx.font = fontStr(B.L.font, B.L.wt, B.L.size, w.emph && B.L.it); }
  const baseY = (B, y) => y + (B.L.lineH - B.L.size) / 2 + B.L.size * (B.L.ar ? 0.78 : 0.82);
  function glyph(ctx, B, w, text, x, y, tr, S) {
    // x,y: the top-left of the word or letter at rest; tr: {a, dx, dy, s, rot, blur}
    if (!tr || tr.a <= 0.003) return;
    ctx.save(); ctx.globalAlpha = clamp(tr.a) * (S.fade ?? 1);
    const cw = tr.cw ?? w.w, cx = x + cw / 2, cy = y + B.L.lineH / 2;
    ctx.translate(cx + (tr.dx || 0), cy + (tr.dy || 0)); if (tr.rot) ctx.rotate(tr.rot); if (tr.s != null && tr.s !== 1) ctx.scale(tr.s, tr.s); ctx.translate(-cx, -cy);
    const by = baseY(B, y), run = (str, x0, em) => { ctx.font = fontStr(B.L.font, B.L.wt, B.L.size, em && B.L.it); if (B.L.tr && str.length > 1) { let xx = x0; for (const ch of str) { ctx.fillText(ch, xx, by); xx += ctx.measureText(ch).width + B.L.tr; } } else ctx.fillText(str, x0, by); };
    if (tr.em != null) { ctx.fillStyle = tr.em ? S.col('acc') : S.col(B.color); run(text, x, tr.em); }
    else if (text === w.s && w.segs && w.segs.length > 1) {
      // Arabic runs right to left: the first run sits at the right of the word
      let xx = B.L.ar ? x + w.w : x;
      for (const g of w.segs) { ctx.fillStyle = g.emph ? S.col('acc') : S.col(B.color); if (B.L.ar) { xx -= g.w; run(g.s, xx, g.emph); } else { run(g.s, xx, g.emph); xx += g.w; } }
    }
    else { setFont(ctx, B, w); run(text, x, w.emph); }
    ctx.restore();
  }
  function colorOf(S, B, w) { return w.emph ? S.col('acc') : S.col(B.color); }
  const beatAfter = (S, t, k) => { const bs = S.beats.filter(b => b >= t - 0.02); return bs[k] ?? (t + k * (S.beat || 0.5)); };

  function drawBlock(ctx, B, lt, S, placed) {
    const t0 = B.delay, anim = B.anim, L = B.L, n = placed.length, rtl = L.ar;
    const d = S.dur;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    // the way out, for scenes that cut without a transition
    const out = S.exitAt != null && lt > S.exitAt ? E.inOut((lt - S.exitAt) / 0.32) : 0;
    const withOut = tr => { if (out > 0 && tr) { tr.a *= 1 - out; tr.dy = (tr.dy || 0) - out * L.size * 0.25; tr.s = (tr.s ?? 1) * (1 + out * 0.06); } return tr; };
    const pulseS = B.big ? 1 + S.pulse * 0.02 : 1;
    if (lt < t0 - 1.5) return;
    const lt0 = lt - t0;
    for (const w of placed) {
      ctx.fillStyle = colorOf(S, B, w);
      const ix = w.li * 3 + w.wi; // reading order
      if (anim === 'rise') {
        const p = (lt0 - w.li * 0.09) / 0.75; if (p <= 0) continue;
        const e = E.expo(p), dy = (1 - e) * L.lineH * 0.95;
        ctx.save(); ctx.beginPath(); ctx.rect(w.x - L.size, w.y - L.lineH * 0.25, w.w + L.size * 2, L.lineH * 1.35); ctx.clip();
        glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: Math.min(1, p * 2.4), dy, s: pulseS }), S); ctx.restore();
      } else if (anim === 'words') {
        const p = (lt0 - ix * 0.07) / 0.6; if (p <= 0) continue; const e = E.out(p);
        glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: e, dy: (1 - e) * L.size * 0.35, s: pulseS }), S);
      } else if (anim === 'punch') {
        // one word per beat (two to a beat when there are many words)
        const per = n > 6 ? 0.5 : 1, at = beatAfter(S, t0, 0) + ix * (S.beat || 0.45) * per - 0.03, p = (lt - at) / 0.42;
        if (p <= 0) continue; const b = E.back(p);
        glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: Math.min(1, p * 4), s: (1.9 - 0.9 * b) * pulseS, rot: (1 - E.out(p)) * ((ix % 2 ? 1 : -1) * 0.12) }), S);
      } else if (anim === 'stack') {
        drawStack(ctx, B, lt, S, placed, withOut); return;
      } else if (anim === 'trailer') {
        const p = lt0 / 1.1; if (p <= 0) continue; const e = E.soft(p);
        const breathe = 1 + 0.035 * clamp(lt0 / Math.max(1, d)) ;
        if (w.letters) {
          const cx = B.x + B.w / 2;
          w.letters.forEach((l, i) => {
            const spread = (1 - e) * 0.25 + 0.04 * clamp(lt0 / Math.max(1, d));
            const dx = (l.x + l.w / 2 - cx) * spread;
            glyph(ctx, B, w, l.c, l.x, w.y, withOut({ a: e * (0.6 + 0.4 * Math.min(1, p * 1.5)), dx, s: (1.08 - 0.08 * e) * breathe * pulseS, cw: l.w, em: l.emph }), S);
          });
        } else glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: e, s: (1.08 - 0.08 * e) * breathe * pulseS }), S);
      } else if (anim === 'swirl' || anim === 'assemble') {
        if (!w.letters) { const p = (lt0 - ix * 0.08) / 0.9; if (p <= 0) continue; const e = E.expo(p); glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: Math.min(1, p * 2), s: (0.5 + 0.5 * e) * pulseS, rot: (1 - e) * (rtl ? 0.6 : -0.6) }), S); continue; }
        const cx = B.x + B.w / 2, cy = B.y + B.h / 2, r = S.rnd(w.li * 97 + w.wi * 13 + 5);
        w.letters.forEach((l, i) => {
          const k = (w.li * 40 + w.wi * 9 + i), stag = anim === 'swirl' ? k * 0.022 : r() * 0.45;
          const p = (lt0 - stag) / (anim === 'swirl' ? 1.15 : 0.95); if (p <= 0) return; const e = E.expo(p), q = 1 - e;
          const lx = l.x + l.w / 2, ly = w.y + L.lineH / 2;
          let dx, dy, rot;
          if (anim === 'swirl') { const ang = q * (2.4 + 0.6 * Math.sin(k)), rr = 1 + q * 1.6; const vx = (lx - cx) * rr, vy = (ly - cy) * rr; dx = (vx * Math.cos(ang) - vy * Math.sin(ang)) + cx - lx; dy = (vx * Math.sin(ang) + vy * Math.cos(ang)) + cy - ly; rot = q * 3.2; }
          else { const R = S.W * 0.7; dx = (r() - 0.5) * R * q * 2; dy = (r() - 0.5) * R * q * 2.4; rot = (r() - 0.5) * 6 * q; }
          glyph(ctx, B, w, l.c, l.x, w.y, withOut({ a: Math.min(1, p * 2.2), dx, dy, rot, s: (0.35 + 0.65 * e) * pulseS, cw: l.w, em: l.emph }), S);
        });
      } else if (anim === 'sweep') {
        // a gold bar grows across the line, then slides away and leaves the words
        const p = (lt0 - w.li * 0.12) / 0.9; if (p <= 0) continue;
        const lnW = L.lines[w.li].w, lnX = rtl ? w.x : (placed.find(x => x.li === w.li && x.wi === 0) || w).x;
        const x0 = B.align === 'center' ? B.x + (B.w - lnW) / 2 : rtl ? B.x + B.w - lnW : B.x;
        const grow = E.inOut(clamp(p * 2)), leave = E.inOut(clamp(p * 2 - 1));
        if (w.wi === 0) { ctx.save(); ctx.fillStyle = S.col('acc'); const a = rtl ? x0 + lnW * (1 - grow) : x0 + lnW * leave, b = rtl ? x0 + lnW * (1 - leave) : x0 + lnW * grow; if (b - a > 0.5 && leave < 1) ctx.fillRect(a, w.y + L.lineH * 0.12, b - a, L.lineH * 0.8); ctx.restore(); }
        if (leave > 0) { ctx.save(); ctx.beginPath(); const rx = rtl ? x0 + lnW * (1 - leave) : x0; ctx.rect(rx - 2, w.y - L.lineH * 0.2, lnW * leave + 4, L.lineH * 1.4); ctx.clip(); glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: 1, s: pulseS }), S); ctx.restore(); }
        void lnX;
      } else if (anim === 'type') {
        if (!w.letters) { const p = (lt0 - w.li * 0.25) / 0.6; if (p <= 0) continue; ctx.save(); ctx.beginPath(); const ww = (w.w + 4) * E.inOut(p); ctx.rect(rtl ? w.x + w.w - ww : w.x - 2, w.y - L.lineH * 0.2, ww, L.lineH * 1.4); ctx.clip(); glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: 1 }), S); ctx.restore(); continue; }
        const cps = Math.max(16, B.text.length / 1.6), before = placed.slice(0, placed.indexOf(w)).reduce((a, x) => a + x.s.length + 1, 0);
        w.letters.forEach((l, i) => { const at = (before + i) / cps; if (lt0 >= at) glyph(ctx, B, w, l.c, l.x, w.y, withOut({ a: 1, cw: l.w, em: l.emph }), S); });
        const total = B.text.length / cps, typed = lt0 * cps;
        if (lt0 < total + 0.8 && typed >= before && typed < before + w.s.length + 1 && Math.floor(lt * 2.6) % 2 === 0) { const i = Math.min(w.letters.length - 1, Math.floor(typed - before)); const l = w.letters[Math.max(0, i)]; ctx.fillStyle = S.col('acc'); ctx.fillRect(l.x + l.w + 3, w.y + L.lineH * 0.15, Math.max(3, L.size * 0.06), L.lineH * 0.72); }
      } else if (anim === 'flicker') {
        const r = S.rnd(w.li * 31 + w.wi * 7 + 1);
        (w.letters || [{ c: w.s, x: w.x, w: w.w }]).forEach(l => {
          const at = r() * 0.6, p = lt0 - at; if (p <= 0) return;
          const on = p > 0.28 || (Math.floor(p * 40) % 3 !== 1);
          if (on) glyph(ctx, B, w, l.c, l.x, w.y, withOut({ a: p > 0.28 ? 1 : 0.55, cw: l.w, em: l.emph, s: pulseS }), S);
        });
      } else if (anim === 'wave' || anim === 'drop') {
        const units = w.letters || [{ c: w.s, x: w.x, w: w.w }];
        units.forEach((l, i) => {
          const k = w.li * 30 + w.wi * 6 + i, p = (lt0 - k * (anim === 'wave' ? 0.035 : 0.045)) / (anim === 'wave' ? 0.7 : 0.75); if (p <= 0) return;
          const tr = anim === 'wave' ? { a: Math.min(1, p * 2), dy: (1 - E.expo(p)) * L.size * 0.9, rot: (1 - E.out(p)) * 0.25 * Math.sin(k), s: pulseS }
            : { a: Math.min(1, p * 3), dy: -(1 - E.back(p)) * L.lineH * 1.4, s: pulseS };
          if (w.letters) { tr.cw = l.w; tr.em = l.emph; }
          glyph(ctx, B, w, l.c, l.x, w.y, withOut(tr), S);
        });
      } else if (anim === 'split') {
        const p = (lt0 - w.li * 0.08) / 0.85; if (p <= 0) continue; const e = E.expo(p);
        const mid = B.x + B.w / 2, side = (w.x + w.w / 2) < mid ? -1 : 1;
        glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: Math.min(1, p * 2.5), dx: side * (1 - e) * S.W * 0.45, s: pulseS }), S);
      } else if (anim === 'zoom') {
        const p = lt0 / 0.9; if (p <= 0) continue; const e = E.expo(p), sc = 1 + (1 - e) * 1.6;
        const cx = B.x + B.w / 2, cy = B.y + B.h / 2, wx = w.x + w.w / 2, wy = w.y + L.lineH / 2;
        glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: Math.min(1, p * 2.2), dx: (wx - cx) * (sc - 1), dy: (wy - cy) * (sc - 1), s: sc * pulseS }), S);
      } else {
        const p = lt0 / 0.6; if (p > 0) glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: E.out(p) }), S);
      }
    }
  }
  /* one big word at a time on the beat, then the whole line lands */
  function drawStack(ctx, B, lt, S, placed, withOut) {
    const words = placed, n = words.length, beat = S.beat || 0.5;
    const per = n > 5 ? 0.5 : 1, first = beatAfter(S, B.delay, 0), endAt = first + n * beat * per;
    if (lt >= endAt) {
      const p = (lt - endAt) / 0.4;
      for (const w of words) { ctx.fillStyle = colorOf(S, B, w); glyph(ctx, B, w, w.s, w.x, w.y, withOut({ a: Math.min(1, 0.4 + p * 2), s: (1 + 0.12 * (1 - E.out(p))) * (1 + S.pulse * 0.02) }), S); }
      return;
    }
    const i = Math.floor((lt - first) / (beat * per)); if (i < 0) return;
    const w = words[Math.min(n - 1, i)], p = (lt - first - i * beat * per) / (beat * per);
    const big = Math.min(B.w / Math.max(1, w.w), (S.H * 0.22) / B.L.lineH, 3.2);
    const cx = S.W / 2, cy = B.y + B.h / 2, sx = cx - (w.x + w.w / 2), sy = cy - (w.y + B.L.lineH / 2);
    ctx.fillStyle = colorOf(S, B, w);
    glyph(ctx, B, w, w.s, w.x, w.y, { a: 1, dx: sx, dy: sy, s: big * (1.12 - 0.12 * E.expo(p * 3)) }, S);
  }

  /* ---------- the scene's shapes ---------- */
  function drawExtras(ctx, X, lt, S, sc) {
    const u = X.u;
    if (X.extra.rule) { const r = X.extra.rule, p = E.inOut((lt - 0.25) / 0.7); if (p > 0) { ctx.fillStyle = S.col('acc'); ctx.globalAlpha = S.fade ?? 1; ctx.fillRect(S.W / 2 - r.w / 2 * p, r.y - u * 0.18, r.w * p, u * 0.36); ctx.globalAlpha = 1; } }
    if (X.extra.ring) {
      const R = X.extra.ring, p = E.inOut((lt - 0.1) / 1.4); if (p > 0) {
        ctx.save(); ctx.globalAlpha = S.fade ?? 1; ctx.lineCap = 'round';
        ctx.strokeStyle = S.col('line'); ctx.lineWidth = u * 0.5; ctx.beginPath(); ctx.arc(R.cx, R.cy, R.r, 0, Math.PI * 2); ctx.globalAlpha *= 0.5; ctx.stroke(); ctx.globalAlpha = S.fade ?? 1;
        ctx.strokeStyle = S.col('acc'); ctx.lineWidth = u * 0.9; ctx.beginPath(); ctx.arc(R.cx, R.cy, R.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * R.frac * p); ctx.stroke();
        // a tick on every beat, around the ring
        ctx.fillStyle = S.col('acc');
        S.beats.forEach((b, i) => { if (b < 0 || lt < b) return; const a = -Math.PI / 2 + (i / 16) * Math.PI * 2; const q = E.out((lt - b) / 0.3); ctx.globalAlpha = (S.fade ?? 1) * 0.8 * q; ctx.beginPath(); ctx.arc(R.cx + Math.cos(a) * (R.r + u * 2.2), R.cy + Math.sin(a) * (R.r + u * 2.2), u * 0.45 * q, 0, Math.PI * 2); ctx.fill(); });
        ctx.restore();
      }
    }
    if (X.extra.items) {
      for (const it of X.extra.items) {
        const B = X.blocks.find(b => b.item === it.i); if (!B) continue;
        const at = beatAfter(S, 0.2, 0) + it.i * (S.beat || 0.5) * (X.extra.items.length > 4 ? 1 : 2) - 0.2;
        B.delay = at;
        const p = E.back((lt - at - 0.05) / 0.45); if (p <= 0) continue;
        ctx.save(); ctx.globalAlpha = (S.fade ?? 1) * clamp((lt - at) * 4); ctx.fillStyle = S.col('acc');
        ctx.font = fontStr('mono', 500, it.h * 0.36); ctx.textBaseline = 'middle';
        const lab = String(it.i + 1).padStart(2, '0'); const rtl = B.L.ar;
        ctx.translate(rtl ? X.box.x + X.box.w - u * 4 : X.box.x + u * 3, it.y + it.h / 2); ctx.scale(p, p); ctx.textAlign = 'center'; ctx.fillText(lab, 0, 0); ctx.restore();
      }
    }
    if (X.extra.arch) {
      const A = X.extra.arch, p = E.expo((lt + 0.1) / 1.1), img = S.img(sc.photo);
      ctx.save(); ctx.globalAlpha = S.fade ?? 1;
      const lift = (1 - p) * u * 6, s = 0.94 + 0.06 * p;
      ctx.translate(A.x + A.w / 2, A.y + A.h / 2 + lift); ctx.scale(s, s); ctx.translate(-(A.x + A.w / 2), -(A.y + A.h / 2));
      SCL.archPath(ctx, A.x, A.y, A.w, A.h, 0.62); ctx.save(); ctx.clip();
      ctx.fillStyle = S.col('bg2'); ctx.globalAlpha = (S.fade ?? 1) * clamp(p * 2); ctx.fillRect(A.x, A.y, A.w, A.h);
      if (img) { const ia = img.naturalWidth / img.naturalHeight, ba = A.w / A.h, z = 1.04 + 0.06 * clamp(lt / S.dur); let w = A.w, h = A.h; if (ia > ba) w = h * ia; else h = w / ia; w *= z; h *= z; ctx.drawImage(img, A.x + (A.w - w) / 2, A.y + (A.h - h) * 0.3, w, h); }
      else { ctx.globalAlpha = 0.5 * (S.fade ?? 1); ctx.fillStyle = S.col('ink2'); ctx.textAlign = 'center'; ctx.font = fontStr('gsans', 500, u * 2.6); ctx.fillText(S.lang === 'ar' ? 'أضف صورة' : 'Add a photo', A.x + A.w / 2, A.y + A.h * 0.6); }
      ctx.restore();
      // the gold arch line draws itself around the photo
      const q = E.inOut((lt - 0.1) / 1.3); if (q > 0) { ctx.strokeStyle = S.col('acc'); ctx.lineWidth = u * 0.55; ctx.setLineDash([A.h * 3.2 * q, A.h * 4]); SCL.archPath(ctx, A.x - u * 1.6, A.y - u * 1.6, A.w + u * 3.2, A.h + u * 1.6, 0.62); ctx.stroke(); ctx.setLineDash([]); }
      ctx.restore();
    }
    if (X.extra.qmark) {
      const Q = X.extra.qmark, p = E.back((lt + 0.05) / 0.7); if (p > 0) { ctx.save(); ctx.globalAlpha = (S.fade ?? 1) * clamp(p); ctx.fillStyle = S.col('acc'); ctx.font = fontStr('fraunces', 700, Q.s); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.translate(Q.x, Q.y); ctx.rotate((1 - p) * -0.8); ctx.scale(p, p); ctx.fillText(S.lang === 'ar' ? '”' : '“', 0, Q.s * 0.55); ctx.restore(); }
    }
    if (X.extra.mark) drawMark(ctx, X.extra.mark, lt, S, 'hero');
    if (X.extra.markSmall) { const m = X.extra.markSmall, h = m.s, w = h * 284 / 344; drawMark(ctx, { x: S.W / 2 - w / 2, y: m.y - h, w, h }, lt - 0.9, S, 'small'); }
    if (X.extra.pill) {
      const B = X.extra.pill.b, p = E.out((lt - B.delay) / 0.6); if (p > 0) { const L = B.L, w = L.lines[0] ? L.lines[0].w : 0, padX = L.size * 0.9, x = B.x + (B.w - w) / 2 - padX, y = B.y - L.size * 0.35, ww = w + padX * 2, hh = L.lineH + L.size * 0.7;
        ctx.save(); ctx.globalAlpha = (S.fade ?? 1) * p; ctx.strokeStyle = S.col('acc'); ctx.lineWidth = u * 0.3; SCL.roundRect(ctx, x + ww / 2 * (1 - p), y, ww * p, hh, hh / 2); ctx.stroke(); ctx.restore(); }
    }
  }
  /* the SCLLLT mark: its three pieces spiral in and lock on the downbeat; a gold ring flies out from it */
  function drawMark(ctx, M, lt, S, mode) {
    const k = M.h / 344, cx = M.x + M.w / 2, cy = M.y + M.h / 2, shapes = SCL.markShapes(ctx);
    const cols = [S.col('m1'), S.col('m2'), S.col('m3')];
    ctx.save(); ctx.globalAlpha = S.fade ?? 1;
    shapes.forEach((f, i) => {
      const at = mode === 'hero' ? -0.55 + i * 0.12 : i * 0.08, p = (lt - at) / (mode === 'hero' ? 0.62 : 0.5); if (p <= 0) return;
      const e = mode === 'hero' ? E.expo(p) : E.back(p), q = 1 - e;
      const ang = q * (mode === 'hero' ? 2.6 : 0.6) * (i % 2 ? -1 : 1), rr = q * M.h * (mode === 'hero' ? 0.9 : 0.1);
      ctx.save(); ctx.translate(cx + Math.cos(i * 2.1 + 0.6) * rr, cy + Math.sin(i * 2.1 + 0.6) * rr); ctx.rotate(ang); const s = (mode === 'hero' ? 0.4 + 0.6 * e : e) * (1 + S.pulse * 0.03); ctx.scale(s, s);
      ctx.translate(-cx, -cy); ctx.translate(M.x, M.y); ctx.scale(k, k);
      ctx.globalAlpha = (S.fade ?? 1) * clamp(p * 2.5); ctx.fillStyle = cols[i]; f(ctx); ctx.fill(); ctx.restore();
    });
    if (mode === 'hero' && lt > 0 && lt < 1.4) {
      const p = lt / 1.4; ctx.strokeStyle = S.col('acc'); ctx.globalAlpha = (S.fade ?? 1) * (1 - p) * 0.9; ctx.lineWidth = M.h * 0.02 * (1 - p) + 1;
      ctx.beginPath(); ctx.arc(cx, cy, M.h * (0.5 + 2.4 * E.out(p)), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- the whole scene at a moment: lt is seconds since its cut ---------- */
  // info: { W, H, scale, beats (scene time), beat, dur, outAt, pulse, intensity, theme, lang, exitAt }
  K.draw = function (ctx, project, sc, lt, info) {
    const F = K.FORMATS[project.fmt] || K.FORMATS.story, s = info.scale || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    if (sc.type === 'layout') return drawLayout(ctx, project, sc, lt, info);
    const X = build(project, sc), th = SCL.themeById(project.theme || 'navy');
    const S = { ...info, W: F.w, H: F.h, lang: project.lang, col: r => th[r] || th.ink, rnd: k => rand((sc.seed || 1) * 131 + k), img: src => src ? SCL.image(src) : null };
    // the brand line, small, top: the conference's name on every frame
    if (project.brand !== false && sc.type !== 'logo') {
      const a = clamp((lt + 0.3) / 0.6) * (S.fade ?? 1); if (a > 0) { ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = S.col('ink'); ctx.font = fontStr('gsans', 700, X.u * 2.4); ctx.textBaseline = 'top'; const rtl = project.lang === 'ar';
        ctx.textAlign = 'left'; const y = F.h > F.w * 1.5 ? F.safe[1] - X.u * 7 : F.safe[1] * 0.55;
        const w = ctx.measureText('SCLLLT').width, w2 = ctx.measureText('15').width + X.u * 0.4, x = rtl ? F.w - F.safe[0] - w - w2 : F.safe[0];
        ctx.fillText('SCLLLT', x, y); ctx.fillStyle = S.col('acc'); ctx.fillText('15', x + w + X.u * 0.4, y); ctx.restore(); }
    }
    drawExtras(ctx, X, lt, S, sc);
    for (const B of X.blocks) drawBlock(ctx, B, lt, S, X.placed.get(B));
  };
  /* a still-studio layout, moving the way the older motion engine moves it */
  function drawLayout(ctx, project, sc, lt, info) {
    const M = G.MOTION; if (!M || !sc.legacy) return;
    const p = { fmt: project.fmt, lang: project.lang, theme: project.legacyTheme ? project.theme : '', scenes: [{ ...sc.legacy, dur: Math.max(0.5, info.dur + 1), trans: 'cut' }] };
    if (!sc._lp || sc._lpKey !== JSON.stringify([p.fmt, p.lang, p.theme, sc._v || 0])) { sc._lp = p; sc._lpKey = JSON.stringify([p.fmt, p.lang, p.theme, sc._v || 0]); }
    sc._lp.scenes[0].dur = Math.max(0.5, info.dur + 1);
    M.renderFrame(ctx, sc._lp, Math.max(0, lt), { scale: info.scale || 1, music: info.music });
  }

  /* ---------- the background each scene asks for ---------- */
  K.bgOf = function (project, sc, lt, info) {
    const th = SCL.themeById(project.theme || 'navy'), bg = sc.bg || {};
    const colors = [th.bg, th.bg2, th.acc, th.dark ? th.m2 : th.m1].map(G.MOTION_GL.hex);
    if (sc.type === 'layout') return { opaque: true, colors };
    const kind = bg.kind || 'swirl', k = clamp(lt / Math.max(0.5, info.dur));
    const out = { kind, seed: (bg.seed || 1) * 1.37, colors, t: (info.time || 0) + (bg.seed || 1) * 7, k, intensity: info.intensity, pulse: info.pulse, amt: 1 };
    if (kind === 'photo' || sc.type === 'photo') {
      const img = sc.photo ? SCL.image(sc.photo) : null;
      if (img) { const r = rand((bg.seed || 1) * 7); const dir = r() > 0.5 ? 1 : -1; Object.assign(out, { kind: 'photo', img, zoom: 1.03 + 0.1 * E.soft(k * 0.9 + 0.1), px: dir * 0.03 * (k - 0.5), py: (r() - 0.5) * 0.02, tone: bg.tone ? 1 : 0, shade: sc.type === 'photo' ? 1 : 0.6, top: sc.type === 'photo' ? 0.8 : 0.3 }); }
      else if (kind === 'photo') out.kind = 'ink';
    }
    return out;
  };

  /* ---------- the moments in a scene that deserve a sound (scene time) ---------- */
  K.cues = function (project, sc, info) {
    if (sc.type === 'layout') return [];
    const X = build(project, sc), out = [], S = { beats: info.beats, beat: info.beat };
    for (const B of X.blocks) {
      const placed = X.placed.get(B), n = placed.length;
      if (B.anim === 'punch') { const per = n > 6 ? 0.5 : 1; placed.forEach((w, i) => { const at = beatAfter(S, B.delay, 0) + (w.li * 3 + w.wi) * (S.beat || 0.45) * per; if (at < info.dur) out.push({ t: at, kind: 'pop', i }); }); }
      else if (B.anim === 'stack') { const per = n > 5 ? 0.5 : 1, first = beatAfter(S, B.delay, 0); for (let i = 0; i < n; i++) { const at = first + i * (S.beat || 0.5) * per; if (at < info.dur) out.push({ t: at, kind: 'tick', i }); } out.push({ t: first + n * (S.beat || 0.5) * per, kind: 'pop', i: 0 }); }
      else if (B.anim === 'type' && !B.L.ar) { const cps = Math.max(16, B.text.length / 1.6); for (let i = 0; i < B.text.length; i++) if (B.text[i] !== ' ' && B.text[i] !== '*' && B.delay + i / cps < info.dur) out.push({ t: B.delay + i / cps, kind: 'key', i }); }
    }
    if (X.extra.items) X.extra.items.forEach((it, i) => { const at = beatAfter(S, 0.2, 0) + it.i * (S.beat || 0.5) * (X.extra.items.length > 4 ? 1 : 2) - 0.2; if (at < info.dur) out.push({ t: at + 0.05, kind: 'tick', i }); });
    if (X.extra.ring && sc.type === 'countdown') out.push({ t: 1.5, kind: 'ding', i: 0 });
    return out;
  };

  /* the photos a project needs, so they can be loaded before it plays */
  K.photos = project => [...new Set(project.scenes.map(s => s.photo).filter(Boolean))];
})(window);
