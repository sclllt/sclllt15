/* SCLLLT15 Studio: the idea engine.
   An idea is a small "style change" (layout, colours, type, artwork) laid over the design you have, so your
   words, photos and added elements always stay. Ideas come in sets from a seed: the same seed and the same
   design always give the same set, so a set can be found again.
   Methods (no code copied): palettes are built from the brand colours with WCAG 2 contrast checks for every
   text role (as in Adobe Leonardo and the Material colour system); variety comes from picking the next idea
   that is furthest from the ones already chosen (farthest-point sampling, as in Poisson-disc style pickers);
   "More like this" is a small random walk around the idea you liked (as in Picbreeder-style breeding). */
(function (G) {
  'use strict';
  const SCL = G.SCL = G.SCL || {};
  const C = SCL.color, contrast = (a, b) => C.contrast(a, b), mix = (a, b, t) => C.mix(a, b, t);

  /* the keys an idea may change; everything else in the design is left alone */
  const STYLE = ['tpl', 'cat', 'theme', 'palette', 'pair', 'arFont', 'art', 'seed', 'artP', 'artOp', 'grain'];
  const pickStyle = st => { const o = {}; for (const k of STYLE) if (st[k] !== undefined) o[k] = st[k]; return JSON.parse(JSON.stringify(o)); };
  const styleKey = st => JSON.stringify(STYLE.map(k => st[k] === undefined ? null : st[k]));

  /* lay an idea over a design. A new layout keeps added elements and their changes, and lets the
     layout's own elements go back to their places. */
  function apply(state, diff) {
    const n = JSON.parse(JSON.stringify(state));
    const newTpl = diff.tpl && diff.tpl !== state.tpl;
    for (const k of STYLE) if (k in diff) { if (diff[k] === undefined || diff[k] === null) delete n[k]; else n[k] = JSON.parse(JSON.stringify(diff[k])); }
    if ('theme' in diff && !('palette' in diff)) delete n.palette;
    if (newTpl) {
      const keep = {}; for (const x of n.extra || []) if (n.over[x.id]) keep[x.id] = n.over[x.id];
      n.over = keep; delete n.order;
      const t = SCL.tplById(n.tpl); n.cat = t.cat;
    }
    return n;
  }

  /* ---------- palettes made from the brand colours ---------- */
  const B = { navy: '#0B2232', night: '#07192A', deep: '#19435B', mid: '#2C6994', blue: '#3E7EAA', sky: '#90BEDF', mist: '#DCEAF5', snow: '#F3F7FA', white: '#FFFFFF',
    paper: '#F6F1E7', sand: '#CBB592', dune: '#E9DFC9', gold: '#C9A227', bright: '#E0B83A', falaj: '#123B47', clay: '#9C5A3C', palm: '#22392F', ink: '#121519' };
  const GROUNDS = [
    ['navy', 'Navy'], ['night', 'Night'], ['deep', 'Deep sea'], ['mid', 'Gulf blue'], ['blue', 'Conference blue'], ['sky', 'Sky'], ['mist', 'Mist'],
    ['snow', 'Snow'], ['white', 'White'], ['paper', 'Paper'], ['dune', 'Dune'], ['sand', 'Sand'], ['gold', 'Gold'], ['falaj', 'Falaj', 1], ['clay', 'Fort clay', 1], ['palm', 'Palm', 1], ['ink', 'Ink']
  ];
  const ACCENTS = [['gold', 'gold'], ['bright', 'bright gold'], ['sky', 'sky'], ['blue', 'blue'], ['sand', 'sand'], ['navy', 'navy'], ['deep', 'deep blue'], ['white', 'white'], ['paper', 'paper']];
  function ensure(c, bg, min, toward) { let t = 0, x = c; while (contrast(x, bg) < min && t < 1) { t += 0.08; x = mix(c, toward, Math.min(1, t)); } return x; }
  /* a full theme from a ground and an accent; returns null when it cannot be made readable */
  function palette(gk, ak, opt) {
    opt = opt || {};
    const bg = B[gk] || gk, accIn = B[ak] || ak, dark = C.lum(bg) < 0.2;
    const inkA = dark ? '#F4F1EA' : B.navy, inkB = dark ? '#FFFFFF' : '#06131E';
    const ink = contrast(inkA, bg) >= 7 ? inkA : inkB; if (contrast(ink, bg) < 4.5) return null;
    let ink2 = mix(ink, bg, 0.34); ink2 = ensure(ink2, bg, 4.5, ink);
    if (contrast(accIn, bg) < 2.2) return null;
    const acc = ensure(accIn, bg, 3, ink);
    const bg2 = dark ? mix(bg, '#FFFFFF', 0.06) : mix(bg, C.lum(bg) > 0.8 ? B.navy : '#FFFFFF', C.lum(bg) > 0.8 ? 0.035 : 0.45);
    const line = mix(bg, ink, dark ? 0.2 : 0.16), pale = dark ? mix(ink, bg, 0.08) : '#FFFFFF';
    // the mark's three pieces: two blues and the accent, each kept visible on the ground
    const pool = [B.sky, B.blue, acc, ink, B.deep, B.sand, B.paper].filter(c => contrast(c, bg) >= 1.5);
    const m = [pool[0] || ink, pool.find((c, i) => i > 0 && c !== pool[0]) || ink, contrast(acc, bg) >= 1.6 ? acc : ink];
    const a1 = mix(bg, m[1], dark ? 0.55 : 0.45), a2 = mix(bg, m[0], 0.7), a3 = mix(bg, ink, dark ? 0.07 : 0.06);
    const g = GROUNDS.find(x => x[0] === gk), a = ACCENTS.find(x => x[0] === ak);
    return { name: opt.name || ((g ? g[1] : 'Custom') + (a ? ' & ' + a[1] : '')), dark: dark ? 1 : 0, bg, bg2, ink, ink2, acc, line, pale, m1: m[0], m2: m[1], m3: m[2], a1, a2, a3, a4: acc };
  }
  /* is a theme readable? (text, quiet text and accent against the page) */
  function readable(th) { return contrast(th.ink, th.bg) >= 4.5 && contrast(th.ink2, th.bg) >= 3.2 && contrast(th.acc, th.bg) >= 2; }
  const themeOf = st => st.palette ? { ...SCL.themeById('navy'), ...st.palette } : SCL.themeById(st.theme);

  /* how different two ideas look, for choosing a varied set */
  function rgb(c) { return C.hex(c); }
  function dist(a, b) {
    const ta = themeOf(a), tb = themeOf(b);
    const cd = (x, y) => { const p = rgb(x), q = rgb(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / 441; };
    return cd(ta.bg, tb.bg) * 2 + cd(ta.acc, tb.acc) * 0.6 + (a.pair !== b.pair ? 0.7 : 0) + (a.art !== b.art ? 0.6 : 0) + (a.tpl !== b.tpl ? 1 : 0) + (a.seed !== b.seed ? 0.1 : 0);
  }
  function spread(cands, n, base) {
    const out = [], ref = [base];
    while (out.length < n && cands.length) {
      let best = -1, bi = 0;
      for (let i = 0; i < cands.length; i++) { const d = Math.min(...ref.map(r => dist(cands[i].st, r))) + (cands[i].bonus || 0); if (d > best) { best = d; bi = i; } }
      const c = cands.splice(bi, 1)[0]; out.push(c); ref.push(c.st);
    }
    return out;
  }

  const SERIF = ['house', 'literary', 'modern', 'classic', 'calligraphic'];
  const PROMO = ['poster', 'post', 'story', 'banner'];
  const kinds = () => SCL.art.kinds.filter(k => !k.id.startsWith('_')).map(k => k.id);
  const arts = () => SCL.art.labels;

  /* the candidates for one kind of idea */
  function cands(kind, base, r, locks, near) {
    const out = [], th = themeOf(base), t = SCL.tplById(base.tpl);
    const push = (diff, why, bonus) => { const st = apply(base, diff); if (styleKey(st) === styleKey(base)) return; if (!readable(themeOf(st))) return; out.push({ diff, why, kind, st, bonus }); };
    if (kind === 'colour' && !locks.colour) {
      for (const x of SCL.THEMES) if (x.id !== base.theme || base.palette) push({ theme: x.id, palette: undefined }, 'Colours: ' + x.name);
      const gs = GROUNDS.filter(g => !g[2] || near === false), n = near ? 10 : 22;
      for (let i = 0; i < n; i++) {
        let g, a;
        if (near) { // a near ground: same family as the current page colour
          const darkNow = C.lum(th.bg) < 0.2; const fam = GROUNDS.filter(x => (C.lum(B[x[0]]) < 0.2) === darkNow);
          g = r.pick(fam); a = r.pick(ACCENTS);
        } else { g = r.pick(gs); a = r.pick(ACCENTS); }
        const p = palette(g[0], a[0]); if (p) push({ palette: p }, 'Colours: ' + p.name, 0.15);
      }
      // the same colours, turned around: a light page for a dark one and the other way
      if (!near) { const flip = palette(C.lum(th.bg) < 0.2 ? 'paper' : 'navy', 'gold', { name: C.lum(th.bg) < 0.2 ? 'Turned light' : 'Turned dark' });
      if (flip) push({ palette: flip }, 'Colours: ' + flip.name, 0.4); }
    }
    if (kind === 'type' && !locks.type) {
      const pool = near ? SCL.PAIRS.filter(p => (SERIF.includes(p.id) === SERIF.includes(base.pair))) : SCL.PAIRS;
      for (const p of pool) if (p.id !== base.pair) push({ pair: p.id }, 'Type: ' + p.name.split(':')[0]);
      if (base.lang !== 'en') for (const f of SCL.AR_FONTS) if (f !== base.arFont) push({ arFont: f }, 'Arabic type: ' + SCL.FONTS[f].label);
    }
    if (kind === 'layout' && !locks.layout) {
      for (const s of SCL.TEMPLATES) {
        if (s.id === base.tpl) continue;
        const sameCat = s.cat === t.cat, cat = SCL.CATEGORIES.find(c => c.id === s.cat);
        if (!sameCat && (near || !PROMO.includes(s.cat) || !PROMO.includes(t.cat) || !cat.fmts.includes(base.fmt))) continue;
        push({ tpl: s.id, cat: s.cat }, 'Layout: ' + s.name, sameCat ? 0.3 : 0);
      }
    }
    if (kind === 'art' && !locks.art) {
      const ks = kinds(), n = near ? 14 : 24;
      for (let i = 0; i < n; i++) {
        const k = near ? base.art : r.pick(ks), P = base.artP || {};
        const artP = near
          ? { density: clamp((P.density ?? 0.5) * r.range(0.75, 1.3), 0.08, 1), scale: clamp((P.scale ?? 1) * r.range(0.8, 1.25), 0.4, 2.5), weight: clamp((P.weight ?? 1) * r.range(0.8, 1.3), 0.3, 3), fx: clamp((P.fx ?? 0.5) + r.range(-0.2, 0.2), 0, 1), fy: clamp((P.fy ?? 0.5) + r.range(-0.2, 0.2), 0, 1) }
          : { density: round(r.range(0.25, 0.85)), scale: round(r.range(0.7, 1.6)), weight: round(r.range(0.6, 1.8)), fx: round(r.pick([0.2, 0.5, 0.8, r()])), fy: round(r.pick([0.2, 0.5, 0.8, r()])) };
        for (const q in artP) artP[q] = round(artP[q]);
        push({ art: k, seed: 1 + Math.floor(r() * 9999), artP }, 'Artwork: ' + arts()[k] + (near ? ', a variation' : ''));
      }
    }
    if (kind === 'bold') {
      for (let i = 0; i < 26; i++) {
        const d = {}, why = [];
        if (!locks.colour) { const g = r.pick(GROUNDS), a = r.pick(ACCENTS), p = palette(g[0], a[0]); if (!p) continue; d.palette = p; why.push(p.name); }
        if (!locks.type) { const p = r.pick(SCL.PAIRS); d.pair = p.id; why.push(p.name.split(':')[0]); }
        if (!locks.art) { const k = r.pick(kinds()); d.art = k; d.seed = 1 + Math.floor(r() * 9999); d.artP = { density: round(r.range(0.3, 0.95)), scale: round(r.range(0.6, 2)), weight: round(r.range(0.6, 2.2)) }; why.push(arts()[k]); }
        if (!locks.layout && r.chance(0.6)) { const sib = SCL.TEMPLATES.filter(s => s.cat === t.cat && s.id !== base.tpl); if (sib.length) { const s = r.pick(sib); d.tpl = s.id; d.cat = s.cat; why.push(s.name); } }
        if (Object.keys(d).length < 2) continue;
        push(d, 'Bold mix: ' + why.join(', '), 0.5);
      }
    }
    return out;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const round = v => Math.round(v * 100) / 100;

  /* a set of ideas. cat: all | colour | type | layout | art | bold. near: ideas close to the base. */
  const MIX = { all: [['colour', 3], ['layout', 3], ['type', 2], ['art', 2], ['bold', 2]] };
  function generate(base, o) {
    o = o || {}; const n = o.n || 12, locks = o.locks || {}, r = SCL.rng((o.seed || 1) * 7919 + 101);
    let list = [];
    if (o.near) {
      const plan = [['colour', 3], ['type', 2], ['art', 4], ['layout', 3]];
      for (const [k, m] of plan) list.push(...spread(cands(k, base, r, locks, true), m, base));
    } else if (o.cat && o.cat !== 'all') list = spread(cands(o.cat, base, r, locks, false), n, base);
    else for (const [k, m] of MIX.all) list.push(...spread(cands(k, base, r, locks, false), m, base));
    // top up from any kind if locks left the set short
    if (list.length < n && !o.near) { const more = ['bold', 'art', 'colour', 'type', 'layout'].flatMap(k => cands(k, base, r, locks, false)).filter(c => !list.some(x => styleKey(x.st) === styleKey(c.st))); list.push(...spread(more, n - list.length, base)); }
    const seen = new Set(); list = list.filter(x => { const k = styleKey(x.st); if (seen.has(k)) return false; seen.add(k); return true; });
    return list.slice(0, n).map(x => ({ diff: x.diff, why: x.why, kind: x.kind, key: styleKey(x.st) }));
  }

  SCL.ideas = { STYLE, pickStyle, styleKey, apply, palette, readable, generate, themeOf, BRAND: B, GROUNDS, ACCENTS };
})(typeof window !== 'undefined' ? window : globalThis);
