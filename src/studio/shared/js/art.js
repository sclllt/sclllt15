/* SCLLLT15 Studio: generative artwork. Every pattern is drawn from a seed, so the same seed always gives
   the same picture and "Shuffle" gives a new one. c = colours [a1, a2, a3, a4] (a4 is the gold accent).
   p = { density 0..1, scale 0.5..2, fx, fy focus 0..1, weight }.
   Methods credited in CREDITS.md: Hankin's polygons-in-contact (Kaplan), flow fields (Hobbs),
   marching squares, Perlin noise. All code here is written for this project. */
(function (G) {
  'use strict';
  const SCL = G.SCL = G.SCL || {};
  const TAU = Math.PI * 2;
  const A = SCL.art = { kinds: [], draw };
  const add = (id, label, fn, note) => { A.kinds.push({ id, label, note }); K[id] = fn; };
  const K = {};
  function draw(x, kind, w, h, c, seed, p, doc, sc) {
    p = { density: 0.5, scale: 1, fx: 0.5, fy: 0.5, weight: 1, ...p };
    const r = SCL.rng(seed), n = SCL.noise2(seed);
    x.lineCap = 'round'; x.lineJoin = 'round';
    (K[kind] || K.gradient)(x, w, h, c, r, n, p, doc, sc || 1);
  }
  const U = (w, h) => Math.min(w, h) / 100;   // one percent of the short side
  const bgOf = doc => SCL.col(doc, '@bg');
  const al = SCL.color.alpha;

  /* ---- rings: the site's ripples ---- */
  add('rings', 'Ripples', (x, w, h, c, r, n, p) => {
    const u = U(w, h), cx = w * (p.fx !== 0.5 ? p.fx : r.pick([0.15, 0.85, 0.5, 0.2])), cy = h * (p.fy !== 0.5 ? p.fy : r.pick([0.2, 0.8, 0.85]));
    const step = u * (3.2 - p.density * 1.8) * p.scale, max = Math.hypot(w, h);
    let i = 0;
    for (let R = step; R < max; R += step * (0.7 + r() * 0.6), i++) {
      x.strokeStyle = i % 9 === 4 ? c[3] : i % 3 ? c[0] : c[1]; x.lineWidth = u * (0.12 + (i % 5 === 0 ? 0.35 : 0.08)) * p.weight;
      x.globalAlpha = 0.35 + 0.65 * (1 - R / max);
      x.beginPath();
      if (r.chance(0.3)) { const a0 = r() * TAU; x.arc(cx, cy, R, a0, a0 + TAU * r.range(0.3, 0.9)); } else x.arc(cx, cy, R, 0, TAU);
      x.stroke();
    }
    x.globalAlpha = 1;
  });

  /* ---- moire: two ripple centres crossing ---- */
  add('moire', 'Interference', (x, w, h, c, r, n, p) => {
    const u = U(w, h), step = u * (2.4 - p.density * 1.2) * p.scale, max = Math.hypot(w, h);
    const C = [[w * r.range(0.1, 0.4), h * r.range(0.15, 0.5)], [w * r.range(0.6, 0.9), h * r.range(0.5, 0.9)]];
    C.forEach(([cx, cy], k) => { x.strokeStyle = k ? c[1] : c[0]; x.lineWidth = u * 0.16 * p.weight; x.globalAlpha = 0.7;
      for (let R = step; R < max; R += step) { x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.stroke(); } });
    x.globalAlpha = 1; x.fillStyle = c[3]; x.beginPath(); x.arc(C[0][0], C[0][1], u * 1.1, 0, TAU); x.fill();
  });

  /* ---- glyphs: letters of many scripts gathering into language ---- */
  const GLYPHS = 'AaBbEeGgKkLlMmRrSsTtŊŋðþæßÆœ¶§&?!«»ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
  add('glyphs', 'Letters', (x, w, h, c, r, n, p, doc) => {
    const u = U(w, h), cell = u * (11 - p.density * 6) * p.scale;
    const cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
    const fonts = ['"SCL Fraunces"', '"SCL Readex"', '"SCL Instrument Serif"', '"SCL Amiri"', '"SCL Source Serif"'];
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = n.fbm(i * 0.18, j * 0.18, 3) + 0.5; if (v < 0.45 + (1 - p.density) * 0.12) continue;
      const g = GLYPHS[Math.floor(r() * GLYPHS.length)], s = cell * (0.4 + v * 0.9);
      x.font = `${r.chance(0.3) ? 'italic ' : ''}${r.pick([300, 400, 500])} ${s}px ${r.pick(fonts)}, "SCL Amiri", "SCL Readex", sans-serif`;
      x.fillStyle = r.chance(0.04) ? c[3] : r.chance(0.5) ? c[0] : c[1];
      x.globalAlpha = Math.min(1, (v - 0.4) * 1.6);
      x.fillText(g, i * cell + (r() - 0.5) * cell * 0.3, j * cell + (r() - 0.5) * cell * 0.3);
    }
    x.globalAlpha = 1;
  });

  /* ---- lattice: an eight-pointed star pattern by Hankin's method on the 4.8.8 tiling ---- */
  add('lattice', 'Star lattice', (x, w, h, c, r, n, p, doc) => {
    const u = U(w, h), e = u * (13 - p.density * 7) * p.scale, a = e * (1 + Math.SQRT2);
    const theta = (p.angle ?? r.pick([62, 67.5, 72])) * Math.PI / 180;
    const segs = [];
    const poly = (cx, cy, R, k, rot) => { const v = []; for (let i = 0; i < k; i++) { const t = rot + i * TAU / k; v.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R]); } return v; };
    const hankin = (V, cx, cy) => {
      const k = V.length;
      for (let i = 0; i < k; i++) {
        const P0 = V[(i - 1 + k) % k], P1 = V[i], P2 = V[(i + 1) % k];
        const M1 = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2], M2 = [(P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2];
        let d = [P1[0] - P0[0], P1[1] - P0[1]]; const L = Math.hypot(...d); d = [d[0] / L, d[1] / L];
        const rot = s => [d[0] * Math.cos(s * theta) - d[1] * Math.sin(s * theta), d[0] * Math.sin(s * theta) + d[1] * Math.cos(s * theta)];
        let dir = rot(1); const t1 = [M1[0] + dir[0], M1[1] + dir[1]];
        if (Math.hypot(t1[0] - cx, t1[1] - cy) > Math.hypot(M1[0] + rot(-1)[0] - cx, M1[1] + rot(-1)[1] - cy)) dir = rot(-1);
        // meet the line from the centre to the vertex P1
        const vx = P1[0] - cx, vy = P1[1] - cy, den = dir[0] * vy - dir[1] * vx; if (Math.abs(den) < 1e-9) continue;
        const t = ((cx - M1[0]) * vy - (cy - M1[1]) * vx) / den;
        const P = [M1[0] + dir[0] * t, M1[1] + dir[1] * t];
        segs.push([M1, P], [M2, P]);
      }
    };
    const Ro = e / (2 * Math.sin(Math.PI / 8)), Rs = e / Math.SQRT2;
    for (let j = -1; j <= Math.ceil(h / a) + 1; j++) for (let i = -1; i <= Math.ceil(w / a) + 1; i++) {
      const ox = i * a, oy = j * a; hankin(poly(ox, oy, Ro, 8, Math.PI / 8), ox, oy);
      hankin(poly(ox + a / 2, oy + a / 2, Rs, 4, 0), ox + a / 2, oy + a / 2);
    }
    const path = () => { x.beginPath(); for (const [s0, s1] of segs) { x.moveTo(s0[0], s0[1]); x.lineTo(s1[0], s1[1]); } };
    const lw = u * 1.3 * p.weight;
    x.lineCap = 'butt'; x.lineJoin = 'miter';
    path(); x.strokeStyle = c[0]; x.lineWidth = lw; x.stroke();
    if (p.strap !== false) { path(); x.strokeStyle = bgOf(doc); x.lineWidth = lw * 0.42; x.stroke(); }
    // a few gold stars in the octagon centres
    x.fillStyle = c[3];
    for (let j = 0; j <= Math.ceil(h / a); j++) for (let i = 0; i <= Math.ceil(w / a); i++) if (r.chance(0.12 * (0.5 + p.density))) {
      SCL.starPath(x, i * a, j * a, e * 0.28, e * 0.28 * 0.7, 8, Math.PI / 8); x.fill(); }
  });

  /* ---- flow: lines following a noise field (after Tyler Hobbs' essay on flow fields) ---- */
  add('flow', 'Flow lines', (x, w, h, c, r, n, p) => {
    const u = U(w, h), M = Math.min(w, h), count = Math.round(260 + p.density * 900);
    const turn = r.range(1.2, 2.6), steps = 90, stepL = u * 0.7;
    for (let k = 0; k < count; k++) {
      let px = r() * w * 1.2 - w * 0.1, py = r() * h * 1.2 - h * 0.1;
      x.beginPath(); x.moveTo(px, py);
      for (let s = 0; s < steps; s++) { const a = n.fbm(px / M * 1.6 / p.scale, py / M * 1.6 / p.scale, 2) * TAU * turn; px += Math.cos(a) * stepL; py += Math.sin(a) * stepL; x.lineTo(px, py); }
      const pick = r(); x.strokeStyle = pick < 0.03 ? c[3] : pick < 0.55 ? c[0] : pick < 0.85 ? c[1] : c[2];
      x.globalAlpha = r.range(0.35, 0.9); x.lineWidth = u * r.range(0.06, 0.28) * p.weight; x.stroke();
    }
    x.globalAlpha = 1;
  });

  /* ---- arches: SQU arches, nested or in a row ---- */
  add('arches', 'Arches', (x, w, h, c, r, n, p, doc) => {
    const u = U(w, h);
    if (r.chance(0.5) || p.mode === 'nested') {
      const cx = w * (p.fx !== 0.5 ? p.fx : r.pick([0.5, 0.7, 0.3])), base = h * 1.02, k = Math.round(7 + p.density * 10);
      for (let i = k; i >= 1; i--) {
        const aw = w * 1.1 * i / k * p.scale, ah = h * 0.95 * i / k * p.scale;
        SCL.archPath(x, cx - aw / 2, base - ah, aw, ah, 0.7);
        x.fillStyle = i % 2 ? c[0] : c[1]; x.globalAlpha = 0.18 + 0.5 * (1 - i / k); x.fill();
        x.globalAlpha = 1; x.strokeStyle = i === Math.ceil(k / 3) ? c[3] : c[2]; x.lineWidth = u * 0.15 * p.weight; x.stroke();
      }
    } else {
      const k = Math.round(4 + p.density * 6), aw = w / k, ah = Math.min(h * 0.9, aw * 2.1) * p.scale;
      for (let row = 0; row < 3; row++) for (let i = 0; i < k; i++) {
        const g = aw * 0.12, yy = h - ah * (1 - row * 0.28) + row * u * 2;
        SCL.archPath(x, i * aw + g, yy, aw - g * 2, ah, 0.8);
        x.globalAlpha = 0.25 + row * 0.25; x.fillStyle = row === 2 ? c[1] : c[0]; x.fill();
        x.globalAlpha = 1; x.strokeStyle = r.chance(0.1) ? c[3] : c[2]; x.lineWidth = u * 0.12 * p.weight; x.stroke();
      }
    }
    x.globalAlpha = 1;
  });

  /* ---- halftone: dots that grow toward a focus ---- */
  add('halftone', 'Halftone', (x, w, h, c, r, n, p) => {
    const u = U(w, h), step = u * (4.2 - p.density * 2.4) * p.scale;
    const fx = w * (p.fx !== 0.5 ? p.fx : r.pick([0.2, 0.8, 0.9])), fy = h * (p.fy !== 0.5 ? p.fy : r.pick([0.15, 0.85]));
    const max = Math.hypot(w, h) * 0.8, angle = Math.PI / 4;
    const ca = Math.cos(angle), sa = Math.sin(angle), span = Math.hypot(w, h);
    for (let j = -span / step; j < span / step; j++) for (let i = -span / step; i < span / step; i++) {
      const gx = i * step, gy = j * step, px = w / 2 + gx * ca - gy * sa, py = h / 2 + gx * sa + gy * ca;
      if (px < -step || py < -step || px > w + step || py > h + step) continue;
      const d = Math.hypot(px - fx, py - fy) / max, v = Math.max(0, 1 - d) * 0.8 + n(px / step * 0.15, py / step * 0.15) * 0.4;
      const rr = step * 0.5 * Math.max(0, Math.min(1, v)); if (rr < step * 0.06) continue;
      x.fillStyle = v > 0.92 && r.chance(0.08) ? c[3] : c[0]; x.beginPath(); x.arc(px, py, rr, 0, TAU); x.fill();
    }
  });

  /* ---- dots: a calm grid of points ---- */
  add('dots', 'Dot grid', (x, w, h, c, r, n, p) => {
    const u = U(w, h), step = u * (6 - p.density * 3) * p.scale, rr = u * 0.4 * p.weight;
    for (let y = step / 2; y < h; y += step) for (let xx = step / 2; xx < w; xx += step) {
      x.fillStyle = r.chance(0.015) ? c[3] : c[0]; x.globalAlpha = Math.max(0.35, Math.min(1, 0.7 + n(xx / step * 0.2, y / step * 0.2) * 1.5));
      x.beginPath(); x.arc(xx, y, rr, 0, TAU); x.fill();
    }
    x.globalAlpha = 1;
  });

  /* ---- contours: wadi-like topographic lines (marching squares over noise) ---- */
  add('contours', 'Contours', (x, w, h, c, r, n, p) => {
    const u = U(w, h), cell = u * 1.4, cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
    const f = 0.012 / p.scale * (cell / u), F = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) F[j * cols + i] = n.fbm(i * cell / Math.min(w, h) * 2.4 / p.scale, j * cell / Math.min(w, h) * 2.4 / p.scale, 4);
    const levels = Math.round(10 + p.density * 18), lo = -0.35, hi = 0.35;
    for (let L = 0; L < levels; L++) {
      const t = lo + (hi - lo) * L / levels;
      x.beginPath();
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = F[j * cols + i], b = F[j * cols + i + 1], cc = F[(j + 1) * cols + i + 1], d = F[(j + 1) * cols + i];
        const idx = (a > t) | (b > t) << 1 | (cc > t) << 2 | (d > t) << 3; if (idx === 0 || idx === 15) continue;
        const X = i * cell, Y = j * cell, lp = (v0, v1) => (t - v0) / (v1 - v0);
        const top = [X + cell * lp(a, b), Y], right = [X + cell, Y + cell * lp(b, cc)], bot = [X + cell * lp(d, cc), Y + cell], left = [X, Y + cell * lp(a, d)];
        const S = { 1: [left, top], 2: [top, right], 3: [left, right], 4: [right, bot], 5: [left, top, right, bot], 6: [top, bot], 7: [left, bot], 8: [left, bot], 9: [top, bot], 10: [top, right, left, bot], 11: [right, bot], 12: [left, right], 13: [top, right], 14: [left, top] }[idx];
        for (let s = 0; s < S.length; s += 2) { x.moveTo(S[s][0], S[s][1]); x.lineTo(S[s + 1][0], S[s + 1][1]); }
      }
      x.strokeStyle = L === Math.floor(levels * 0.62) ? c[3] : L % 4 === 0 ? c[1] : c[0];
      x.lineWidth = u * (L % 4 === 0 ? 0.22 : 0.11) * p.weight; x.stroke();
    }
  });

  /* ---- mesh: soft colour fields ---- */
  add('mesh', 'Soft mesh', (x, w, h, c, r, n, p) => {
    const k = Math.round(4 + p.density * 4);
    x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < k; i++) {
      const cx = w * r.range(-0.1, 1.1), cy = h * r.range(-0.1, 1.1), R = Math.max(w, h) * r.range(0.3, 0.7) * p.scale;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, R), cc = i === k - 1 ? c[3] : c[i % 3];
      g.addColorStop(0, al(cc, i === k - 1 ? 0.35 : 0.75)); g.addColorStop(1, al(cc, 0));
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
  });

  /* ---- gradient: a plain two-tone wash with a soft light ---- */
  add('gradient', 'Gradient', (x, w, h, c, r, n, p) => {
    const g = x.createLinearGradient(0, 0, w * 0.3, h); g.addColorStop(0, al(c[0], 0.9)); g.addColorStop(1, al(c[1], 0.15));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const R = Math.max(w, h), gr = x.createRadialGradient(w * p.fx, h * 0.1, 0, w * p.fx, h * 0.1, R * 0.8);
    gr.addColorStop(0, al(c[2], 0.35)); gr.addColorStop(1, al(c[2], 0)); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  });

  /* ---- rays: a sunburst of soft wedges ---- */
  add('rays', 'Rays', (x, w, h, c, r, n, p) => {
    const cx = w * (p.fx !== 0.5 ? p.fx : r.pick([0.5, 0, 1])), cy = h * (p.fy !== 0.5 ? p.fy : r.pick([1.05, 0.5, 0])), k = Math.round(18 + p.density * 40), R = Math.hypot(w, h) * 1.2;
    for (let i = 0; i < k; i++) { if (i % 2) continue; const a0 = i * TAU / k, a1 = (i + 1) * TAU / k;
      x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, a0, a1); x.closePath(); x.fillStyle = al(i % 6 === 0 ? c[1] : c[0], 0.45); x.fill(); }
    const u = U(w, h); x.fillStyle = c[3]; x.beginPath(); x.arc(cx, cy, u * 6 * p.scale, 0, TAU); x.fill();
  });

  /* ---- grid: a Swiss modular grid with a few filled modules ---- */
  add('grid', 'Swiss grid', (x, w, h, c, r, n, p) => {
    const u = U(w, h), m = u * (10 - p.density * 4) * p.scale, cols = Math.ceil(w / m), rows = Math.ceil(h / m);
    x.strokeStyle = c[0]; x.lineWidth = u * 0.08 * p.weight; x.globalAlpha = 0.6; x.beginPath();
    for (let i = 0; i <= cols; i++) { x.moveTo(i * m, 0); x.lineTo(i * m, h); }
    for (let j = 0; j <= rows; j++) { x.moveTo(0, j * m); x.lineTo(w, j * m); } x.stroke(); x.globalAlpha = 1;
    const k = Math.round(3 + p.density * 8);
    for (let q = 0; q < k; q++) {
      const i = r.int(0, cols - 1), j = r.int(0, rows - 1), sw = r.int(1, 3), sh = r.int(1, 3), t = r();
      x.fillStyle = q === 0 ? c[3] : r.pick([c[0], c[1], c[2]]);
      if (t < 0.4) x.fillRect(i * m, j * m, sw * m, sh * m);
      else if (t < 0.75) { x.beginPath(); x.arc(i * m + m / 2, j * m + m / 2, m / 2, 0, TAU); x.fill(); }
      else { x.beginPath(); x.moveTo(i * m, j * m + m); x.arc(i * m, j * m + m, m, -Math.PI / 2, 0); x.closePath(); x.fill(); }
    }
  });

  /* ---- waves: stacked lines lifted by noise, each hiding the one behind ---- */
  add('waves', 'Ridges', (x, w, h, c, r, n, p, doc) => {
    const u = U(w, h), gap = u * (3.4 - p.density * 1.8) * p.scale, k = Math.ceil(h / gap) + 6, bg = bgOf(doc);
    for (let j = 0; j < k; j++) {
      const y0 = j * gap; x.beginPath(); x.moveTo(-10, h + 10); x.lineTo(-10, y0);
      for (let xx = 0; xx <= w + 10; xx += u) {
        const mid = Math.exp(-((xx / w - 0.5) ** 2) / 0.09), v = n.fbm(xx / w * 3, j * 0.13, 3) + 0.12;
        x.lineTo(xx, y0 - Math.max(0, v) * mid * u * 70 * p.scale);
      }
      x.lineTo(w + 10, h + 10); x.closePath(); x.fillStyle = bg; x.fill();
      x.strokeStyle = j % 11 === 5 ? c[3] : c[0]; x.lineWidth = u * 0.16 * p.weight; x.stroke();
    }
  });

  /* ---- dunes: layered sand, light behind and dark in front ---- */
  add('dunes', 'Dunes', (x, w, h, c, r, n, p) => {
    const k = Math.round(4 + p.density * 5), u = U(w, h);
    for (let j = 0; j < k; j++) {
      const t = j / (k - 1), y0 = h * (0.3 + 0.62 * t), amp = u * (14 - t * 8) * p.scale;
      x.beginPath(); x.moveTo(0, h);
      for (let xx = 0; xx <= w; xx += u * 0.8) x.lineTo(xx, y0 - (n.fbm(xx / w * 2 + j * 3.1, j * 0.7, 3) + 0.5) * amp * 2);
      x.lineTo(w, h); x.closePath();
      x.fillStyle = SCL.color.mix(c[1], c[0], t); x.fill();
      if (j === Math.floor(k / 2)) { x.strokeStyle = c[3]; x.lineWidth = u * 0.25 * p.weight; x.stroke(); }
    }
    x.fillStyle = c[3]; x.beginPath(); x.arc(w * r.range(0.6, 0.85), h * 0.2, u * 5 * p.scale, 0, TAU); x.fill();
  });

  /* ---- bauhaus: tiles cut from the mark's own shapes (quarter circles, halves, diamonds) ---- */
  add('bauhaus', 'Mark tiles', (x, w, h, c, r, n, p) => {
    const u = U(w, h), m = u * (22 - p.density * 12) * p.scale, cols = Math.ceil(w / m), rows = Math.ceil(h / m);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (r.chance(0.2 + (1 - p.density) * 0.3)) continue;
      const X = i * m, Y = j * m, t = r.int(0, 5), rot = r.int(0, 3) * Math.PI / 2;
      x.save(); x.translate(X + m / 2, Y + m / 2); x.rotate(rot); x.translate(-m / 2, -m / 2);
      const col = r.chance(0.06) ? c[3] : r.pick([c[0], c[1], c[2]]); x.fillStyle = col;
      x.beginPath();
      if (t === 0) { x.moveTo(0, m); x.arc(0, m, m, -Math.PI / 2, 0); x.closePath(); }
      else if (t === 1) { x.arc(m / 2, m, m / 2, Math.PI, 0); x.closePath(); }
      else if (t === 2) { x.arc(m / 2, m / 2, m * 0.42, 0, TAU); }
      else if (t === 3) { x.moveTo(m / 2, 0); x.lineTo(m, m / 2); x.lineTo(m / 2, m); x.lineTo(0, m / 2); x.closePath(); }
      else if (t === 4) { x.moveTo(0, 0); x.lineTo(m, 0); x.lineTo(0, m); x.closePath(); }
      else { x.rect(0, 0, m, m / 2); }
      x.fill(); x.restore();
    }
  });

  /* ---- marks: the SCLLLT mark repeated, outlined, with a few filled ---- */
  add('marks', 'Mark pattern', (x, w, h, c, r, n, p) => {
    const u = U(w, h), m = u * (20 - p.density * 10) * p.scale, cols = Math.ceil(w / m) + 1, rows = Math.ceil(h / (m * 1.2)) + 1;
    const shapes = SCL.markShapes();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const s = m / 344 * 0.8; x.save(); x.translate(i * m + (j % 2) * m / 2 - m * 0.3, j * m * 1.2 - m * 0.3); x.scale(s, s);
      const fill = r.chance(0.12);
      shapes.forEach((f, k) => { f(x); if (fill) { x.fillStyle = c[k] || c[0]; x.fill(); } else { x.strokeStyle = k === 2 && r.chance(0.08) ? c[3] : c[0]; x.lineWidth = u * 0.14 / s * p.weight; x.stroke(); } });
      x.restore();
    }
  });

  /* ---- words: the four fields of the conference, set as a texture ---- */
  add('words', 'Word texture', (x, w, h, c, r, n, p) => {
    const W = ['language', 'linguistics', 'literature', 'translation', 'لغة', 'لسانيات', 'أدب', 'ترجمة'];
    const u = U(w, h), size = u * (7 - p.density * 3) * p.scale, lh = size * 1.12;
    x.textBaseline = 'middle';
    for (let j = 0, y = size * 0.4; y < h + lh; j++, y += lh) {
      let xx = -r() * size * 4;
      while (xx < w) {
        const word = r.pick(W), ar = SCL.isArabic(word), it = !ar && r.chance(0.35);
        x.font = `${it ? 'italic ' : ''}${ar ? 500 : r.pick([300, 400])} ${size}px ${ar ? '"SCL Amiri"' : it ? '"SCL Fraunces"' : '"SCL Readex"'}, sans-serif`;
        x.fillStyle = r.chance(0.04) ? c[3] : r.chance(0.7) ? c[0] : c[1]; x.globalAlpha = 0.5 + r() * 0.5;
        x.direction = ar ? 'rtl' : 'ltr'; x.textAlign = ar ? 'right' : 'left';
        const ww = x.measureText(word).width; x.fillText(word, ar ? xx + ww : xx, y); x.direction = 'ltr';
        xx += ww + size * 0.5;
      }
    }
    x.globalAlpha = 1; x.textAlign = 'left';
  });

  /* ---- stripes: fine diagonal hatching ---- */
  add('stripes', 'Hatching', (x, w, h, c, r, n, p) => {
    const u = U(w, h), gap = u * (2.6 - p.density * 1.4) * p.scale, ang = r.pick([-45, 45, 60, -30]) * Math.PI / 180, L = w + h;
    x.save(); x.translate(w / 2, h / 2); x.rotate(ang);
    for (let i = -L; i < L; i += gap) { x.strokeStyle = Math.round(i / gap) % 17 === 0 ? c[3] : c[0]; x.lineWidth = u * 0.16 * p.weight; x.beginPath(); x.moveTo(i, -L); x.lineTo(i, L); x.stroke(); }
    x.restore();
  });

  /* ---- orbits: rings of beads, like a tasbih or a programme timeline ---- */
  add('orbits', 'Orbits', (x, w, h, c, r, n, p) => {
    const u = U(w, h), cx = w * (p.fx !== 0.5 ? p.fx : r.pick([0.5, 0.85, 0.15])), cy = h * (p.fy !== 0.5 ? p.fy : r.pick([0.5, 0.15, 0.85]));
    const k = Math.round(6 + p.density * 10);
    for (let i = 1; i <= k; i++) {
      const R = i * u * 6 * p.scale, beads = Math.round(R / (u * 2.2)), off = r() * TAU;
      x.strokeStyle = c[1]; x.lineWidth = u * 0.06 * p.weight; x.globalAlpha = 0.6; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.stroke(); x.globalAlpha = 1;
      for (let b = 0; b < beads; b++) { if (r.chance(0.4)) continue; const a = off + b * TAU / beads;
        x.fillStyle = r.chance(0.04) ? c[3] : c[0]; x.beginPath(); x.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, u * r.range(0.25, 0.7), 0, TAU); x.fill(); }
    }
  });

  /* ---- marbling: ebru, the marbled paper inside old manuscripts. Bands of colour dragged by a comb and swirled ---- */
  add('marbling', 'Marbled paper', (x, w, h, c, r, n, p, doc) => {
    const u = U(w, h), bands = Math.round(10 + p.density * 22), step = u * 1.2, f = 0.006 / p.scale;
    const swirls = Array.from({ length: r.int(1, 3) }, () => ({ x: w * r.range(0.15, 0.85), y: h * r.range(0.15, 0.85), R: Math.min(w, h) * r.range(0.18, 0.4), k: r.range(1.6, 3.2) * (r.chance(0.5) ? 1 : -1) }));
    const comb = r.range(0.5, 1.6), combF = TAU / (u * r.range(14, 30));
    const warp = (px, py) => {
      // a comb drawn across the bath, then the stylus swirls: each point turns around the swirl centre, less with distance
      py += Math.sin(px * combF) * u * 2.2 * comb + n.fbm(px * f, py * f, 3) * u * 26;
      for (const s of swirls) { const dx = px - s.x, dy = py - s.y, d2 = dx * dx + dy * dy, a = s.k * Math.exp(-d2 / (s.R * s.R)), co = Math.cos(a), si = Math.sin(a); px = s.x + dx * co - dy * si; py = s.y + dx * si + dy * co; }
      return [px, py];
    };
    const pal = [c[0], c[1], c[2], c[0], c[1]];
    x.fillStyle = c[2]; x.fillRect(0, 0, w, h);
    for (let i = -2; i <= bands + 2; i++) {
      const y0 = (i / bands) * h, gold = r.chance(0.07);
      x.fillStyle = gold ? c[3] : pal[(i + 10) % pal.length];
      x.beginPath(); let first = true;
      for (let px = -u * 10; px <= w + u * 10; px += step) { const [a, b] = warp(px, y0); first ? x.moveTo(a, b) : x.lineTo(a, b); first = false; }
      const th = gold ? u * 0.6 : h / bands;
      for (let px = w + u * 10; px >= -u * 10; px -= step) { const [a, b] = warp(px, y0 + th); x.lineTo(a, b); }
      x.closePath(); x.fill();
    }
  }, 'Ebru: bands of colour combed and swirled, like the endpapers of old books');

  /* ---- kufic: a square-Kufic maze. One unbroken path fills the grid, the way square Kufic fills a tile ---- */
  add('kufic', 'Square Kufic maze', (x, w, h, c, r, n, p) => {
    const u = U(w, h), s = u * (9 - p.density * 5) * p.scale, cols = Math.max(2, Math.ceil(w / s)), rows = Math.max(2, Math.ceil(h / s));
    const seen = new Uint8Array(cols * rows), edges = [], stack = [[r.int(0, cols - 1), r.int(0, rows - 1)]];
    seen[stack[0][1] * cols + stack[0][0]] = 1;
    // a depth-first walk that prefers to keep its direction, so the corridors run long like letter strokes
    let dir = 0; const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1];
      const opts = [0, 1, 2, 3].filter(k => { const nx = cx + D[k][0], ny = cy + D[k][1]; return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx]; });
      if (!opts.length) { stack.pop(); continue; }
      const k = opts.includes(dir) && r.chance(0.72) ? dir : r.pick(opts); dir = k;
      const nx = cx + D[k][0], ny = cy + D[k][1]; seen[ny * cols + nx] = 1; edges.push([cx, cy, nx, ny, stack.length]); stack.push([nx, ny]);
    }
    const ox = (w - cols * s) / 2 + s / 2, oy = (h - rows * s) / 2 + s / 2;
    x.lineCap = 'square'; x.lineJoin = 'miter'; x.lineWidth = s * 0.42 * p.weight;
    const deep = Math.max(...edges.map(e => e[4]));
    for (const [a, b, c2, d, depth] of edges) {
      x.strokeStyle = depth > deep * 0.985 ? c[3] : depth % 97 < 6 ? c[0] : c[1];
      x.beginPath(); x.moveTo(ox + a * s, oy + b * s); x.lineTo(ox + c2 * s, oy + d * s); x.stroke();
    }
  }, 'One path that fills a grid, the way square Kufic fills a tile');

  /* ---- truchet: quarter circles on a grid; some cells split in four for a second, finer scale ---- */
  add('truchet', 'Truchet arcs', (x, w, h, c, r, n, p) => {
    const u = U(w, h), s0 = u * (16 - p.density * 8) * p.scale;
    const tile = (tx, ty, s, depth) => {
      if (depth < 2 && r.chance(0.22)) { const t = s / 2; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) tile(tx + i * t, ty + j * t, t, depth + 1); return; }
      const flip = r.chance(0.5), lw = s * 0.16 * p.weight;
      x.lineWidth = lw; x.lineCap = 'butt';
      const arc = (cx, cy, a0) => { x.beginPath(); x.arc(cx, cy, s / 2, a0, a0 + Math.PI / 2); x.stroke(); };
      x.strokeStyle = r.chance(0.05) ? c[3] : depth ? c[0] : c[1];
      if (flip) { arc(tx, ty, 0); arc(tx + s, ty + s, Math.PI); } else { arc(tx + s, ty, Math.PI / 2); arc(tx, ty + s, -Math.PI / 2); }
    };
    for (let ty = 0; ty < h; ty += s0) for (let tx = 0; tx < w; tx += s0) tile(tx, ty, s0, 0);
  }, 'Quarter circles that join into endless paths');

  /* ---- packing: beads of many sizes that never touch, the largest first ---- */
  add('packing', 'Bead packing', (x, w, h, c, r, n, p) => {
    const u = U(w, h), maxR = u * 11 * p.scale, minR = u * 0.7, gap = u * 0.5, cs = maxR * 2 + gap, gw = Math.ceil(w / cs) + 1, grid = new Map(), all = [];
    const near = (px, py) => { const gx = Math.floor(px / cs), gy = Math.floor(py / cs), out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const b = grid.get((gy + j) * gw + gx + i); if (b) out.push(...b); } return out; };
    const tries = Math.round(2500 + p.density * 5000);
    for (let t = 0; t < tries; t++) {
      const px = r() * w, py = r() * h, lim = maxR * (1 - t / tries) ** 1.6 + minR;
      let R = lim;
      for (const q of near(px, py)) { const d = Math.hypot(px - q[0], py - q[1]) - q[2] - gap; if (d < R) R = d; if (R < minR) break; }
      if (R < minR) continue;
      const k = Math.floor(px / cs) + Math.floor(py / cs) * gw; (grid.get(k) || grid.set(k, []).get(k)).push([px, py, R]); all.push([px, py, R]);
    }
    for (const [px, py, R] of all) {
      const big = R > maxR * 0.45, gold = r.chance(0.04);
      x.fillStyle = gold ? c[3] : big ? c[1] : r.chance(0.5) ? c[0] : c[2];
      x.beginPath(); x.arc(px, py, R, 0, TAU); x.fill();
      if (big && r.chance(0.6)) { x.strokeStyle = c[2]; x.lineWidth = Math.max(u * 0.12, R * 0.04); for (let k = 0.72; k > 0.2; k -= 0.18) { x.beginPath(); x.arc(px, py, R * k, 0, TAU); x.stroke(); } }
    }
  }, 'Circles packed tight, largest first, like beads on a cloth');

  /* ---- phyllotaxis: seeds set at the golden angle, as in a sunflower head or a rosette ---- */
  add('phyllo', 'Rosette', (x, w, h, c, r, n, p) => {
    const u = U(w, h), cx = w * (p.fx !== 0.5 ? p.fx : r.pick([0.5, 0.78, 0.22])), cy = h * (p.fy !== 0.5 ? p.fy : r.pick([0.5, 0.3, 0.7]));
    const k = u * 2.1 * p.scale, Rmax = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)), N = Math.min(6000, Math.ceil((Rmax / k) ** 2));
    const GA = Math.PI * (3 - Math.sqrt(5)), arms = r.int(8, 21);
    for (let i = 1; i < N; i++) {
      const R = k * Math.sqrt(i), a = i * GA, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
      if (px < -u * 3 || py < -u * 3 || px > w + u * 3 || py > h + u * 3) continue;
      const size = k * (0.26 + 0.36 * p.density) * (0.6 + Math.min(1, R / (Rmax * 0.6)) * 0.7) * p.weight;
      x.fillStyle = i % arms === 0 ? c[3] : i % 3 === 0 ? c[1] : c[0];
      x.globalAlpha = 0.45 + 0.55 * (1 - R / Rmax);
      x.beginPath(); x.arc(px, py, size, 0, TAU); x.fill();
    }
    x.globalAlpha = 1;
  }, 'Seeds at the golden angle, as in a sunflower');

  /* ---- mosaic: Voronoi cells with a lead line between them, like stained glass or a mashrabiya screen ---- */
  add('mosaic', 'Mosaic', (x, w, h, c, r, n, p, doc) => {
    const u = U(w, h), s = u * (13 - p.density * 7) * p.scale, cols = Math.ceil(w / s) + 2, rows = Math.ceil(h / s) + 2, pts = [];
    for (let j = -1; j < rows - 1; j++) for (let i = -1; i < cols - 1; i++) pts.push([(i + 0.5 + r.range(-0.42, 0.42)) * s, (j + 0.5 + r.range(-0.42, 0.42)) * s, i, j]);
    const at = (i, j) => pts[(j + 1) * cols + (i + 1)];
    // each cell starts as a square and is cut by the half-plane towards every neighbour (Sutherland-Hodgman)
    const clip = (poly, ax, ay, bx, by) => { const mx = (ax + bx) / 2, my = (ay + by) / 2, nx = bx - ax, ny = by - ay, inside = q => (q[0] - mx) * nx + (q[1] - my) * ny <= 0, out = [];
      for (let k = 0; k < poly.length; k++) { const P = poly[k], Q = poly[(k + 1) % poly.length], ip = inside(P), iq = inside(Q);
        if (ip) out.push(P); if (ip !== iq) { const t = ((mx - P[0]) * nx + (my - P[1]) * ny) / ((Q[0] - P[0]) * nx + (Q[1] - P[1]) * ny); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } }
      return out; };
    x.lineWidth = u * 0.55 * p.weight; x.strokeStyle = bgOf(doc); x.lineJoin = 'round';
    for (const [px, py, i, j] of pts) {
      let poly = [[px - s * 2, py - s * 2], [px + s * 2, py - s * 2], [px + s * 2, py + s * 2], [px - s * 2, py + s * 2]];
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; const q = at(i + di, j + dj); if (q) poly = clip(poly, px, py, q[0], q[1]); }
      if (poly.length < 3) continue;
      const t = n(px / w * 2.2, py / h * 2.2) + 0.5;
      x.fillStyle = r.chance(0.03) ? c[3] : t > 0.62 ? c[1] : t > 0.42 ? c[0] : c[2];
      x.beginPath(); poly.forEach((q, k) => k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill(); x.stroke();
    }
  }, 'Cells with a line between them, like stained glass or a mashrabiya');

  /* ---- riso: a few soft shapes printed over each other, as a risograph does ---- */
  add('riso', 'Riso shapes', (x, w, h, c, r, n, p, doc) => {
    const u = U(w, h), dark = doc && doc.theme && doc.theme.dark, k = r.int(3, 5);
    x.globalCompositeOperation = dark ? 'screen' : 'multiply';
    for (let i = 0; i < k; i++) {
      const cx = w * r.range(0.1, 0.9), cy = h * r.range(0.1, 0.9), R = Math.min(w, h) * r.range(0.2, 0.42) * p.scale, seed = r() * 100, wob = 0.18 + p.density * 0.3;
      x.fillStyle = i === k - 1 && r.chance(0.6) ? c[3] : c[i % 3]; x.globalAlpha = dark ? 0.55 : 0.8;
      x.beginPath();
      for (let a = 0; a <= TAU + 0.01; a += TAU / 120) { const rr = R * (1 + wob * n(Math.cos(a) * 0.9 + seed, Math.sin(a) * 0.9 + seed) * 2); const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; a ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.closePath(); x.fill();
    }
    // the misregistered dot screen a riso print leaves on its flat colour
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.12; x.fillStyle = dark ? '#FFFFFF' : '#000000';
    const st = u * 1.1; for (let yy = 0; yy < h; yy += st) for (let xx = (yy / st) % 2 ? st / 2 : 0; xx < w; xx += st) { x.beginPath(); x.arc(xx, yy, u * 0.14, 0, TAU); x.fill(); }
    x.globalAlpha = 1;
  }, 'Soft shapes printed over each other, as a risograph prints');

  /* ---- tree: a language family tree, branching from one root into many tongues ---- */
  add('tree', 'Language tree', (x, w, h, c, r, n, p) => {
    const u = U(w, h), depthMax = Math.round(7 + p.density * 3), up = true;
    const root = up ? [w * (p.fx !== 0.5 ? p.fx : 0.5), h * 1.02] : [w * -0.02, h * (p.fy !== 0.5 ? p.fy : 0.5)], base = up ? -Math.PI / 2 : 0;
    const L0 = Math.min(h * 0.2, w * 0.16) * p.scale, leaves = [];
    const grow = (px, py, a, L, d) => {
      const ex = px + Math.cos(a) * L, ey = py + Math.sin(a) * L;
      x.strokeStyle = c[0]; x.lineWidth = Math.max(u * 0.12, u * 0.9 * (1 - d / depthMax) ** 1.5) * p.weight;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * L * 0.5 + n(px * 0.01, py * 0.01) * L * 0.3, py + Math.sin(a) * L * 0.5, ex, ey); x.stroke();
      if (d >= depthMax || L < u * 1.2) { leaves.push([ex, ey]); return; }
      const kids = d < 2 ? 2 : r.chance(0.3) ? 3 : 2, spread = d < 3 ? r.range(0.62, 0.95) : r.range(0.32, 0.55);
      for (let k = 0; k < kids; k++) grow(ex, ey, a + (k - (kids - 1) / 2) * spread + r.range(-0.12, 0.12), L * r.range(0.68, 0.8), d + 1);
    };
    grow(root[0], root[1], base, L0, 0);
    for (const [lx, ly] of leaves) { x.fillStyle = r.chance(0.05) ? c[3] : c[1]; x.beginPath(); x.arc(lx, ly, u * r.range(0.5, 1.1), 0, TAU); x.fill(); }
  }, 'One root branching into many tongues, like a language family tree');

  /* ================= Omani and SQU motifs, drawn as paper cut-outs and patterns ================= */
  /* one date palm: a gently curved, ringed trunk and a crown of arching fronds (leaflets along each spine) */
  function palm(x, px, py, H, col, r, o = {}) {
    const lean = (o.lean ?? r.range(-0.18, 0.18)) * H, topX = px + lean, topY = py - H, tw = H * 0.035;
    x.fillStyle = col; x.strokeStyle = col;
    x.beginPath(); x.moveTo(px - tw, py); x.quadraticCurveTo(px + lean * 0.2 - tw * 0.6, py - H * 0.55, topX - tw * 0.55, topY);
    x.lineTo(topX + tw * 0.55, topY); x.quadraticCurveTo(px + lean * 0.2 + tw * 0.6, py - H * 0.55, px + tw, py); x.closePath(); x.fill();
    const n = o.fronds || r.int(9, 13), L = H * (o.crown || 0.42);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * Math.PI * 1.55 + r.range(-0.08, 0.08), droop = L * (0.25 + 0.55 * Math.abs(Math.cos(a)));
      const ex = topX + Math.cos(a) * L, ey = topY + Math.sin(a) * L * 0.55 + droop, cx = topX + Math.cos(a) * L * 0.55, cy = topY + Math.sin(a) * L * 0.6 - L * 0.12;
      x.lineWidth = Math.max(1, H * 0.006); x.beginPath(); x.moveTo(topX, topY); x.quadraticCurveTo(cx, cy, ex, ey); x.stroke();
      // leaflets: short strokes along the spine, longer in the middle, falling away from it
      for (let k = 2; k < 15; k++) {
        const t = k / 15, qx = (1 - t) * (1 - t) * topX + 2 * (1 - t) * t * cx + t * t * ex, qy = (1 - t) * (1 - t) * topY + 2 * (1 - t) * t * cy + t * t * ey;
        const ll = L * 0.16 * Math.sin(t * Math.PI) + L * 0.03, dir = Math.atan2(ey - cy, ex - cx);
        for (const s of [-1, 1]) { const aa = dir + s * 0.9 + 0.35; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(aa) * ll, qy + Math.sin(aa) * ll); x.stroke(); }
      }
    }
    if (o.dates) { x.fillStyle = o.dates; for (let k = 0; k < 2; k++) { const dx = topX + (k ? 1 : -1) * L * 0.12, dy = topY + L * 0.12; for (let j = 0; j < 9; j++) { x.beginPath(); x.arc(dx + r.range(-1, 1) * L * 0.05, dy + j * L * 0.018, L * 0.022, 0, TAU); x.fill(); } } }
  }
  function ridge(x, w, h, y0, amp, n, seed, col, step = 6) {
    x.fillStyle = col; x.beginPath(); x.moveTo(-10, h + 10);
    for (let xx = -10; xx <= w + 10; xx += step) x.lineTo(xx, y0 - Math.abs(n.fbm(xx / w * 2.2 + seed, seed * 0.7, 4)) * amp * 2.2 - n(xx / w * 9 + seed, 1) * amp * 0.12);
    x.lineTo(w + 10, h + 10); x.closePath(); x.fill();
  }

  add('palms', 'Palm grove', (x, w, h, c, r, n, p) => {
    const u = U(w, h), base = h * (0.98 - 0.1 * (1 - p.fy));
    ridge(x, w, h, base - h * 0.32, h * 0.12, n, 3, c[2]);
    const layers = [[0.55, c[2], 0.5], [0.78, c[0], 0.75], [1, c[1], 1]];
    for (const [k, col, sc] of layers) {
      const count = Math.round((3 + p.density * 6) * (k < 1 ? 1.3 : 1)), y = base - (1 - k) * h * 0.18;
      for (let i = 0; i < count; i++) palm(x, (i + r.range(0.1, 0.9)) / count * w, y + r.range(0, h * 0.04), h * r.range(0.32, 0.5) * sc * p.scale, col, r, { dates: k === 1 && r.chance(0.5) ? c[3] : null });
      x.fillStyle = col; x.fillRect(0, y + h * 0.02, w, h);
    }
  }, 'Date palms in layers, the oasis of every Omani village');

  add('fort', 'Fort and mountains', (x, w, h, c, r, n, p, doc) => {
    const u = U(w, h), g = h * 0.74;
    x.fillStyle = c[3]; x.globalAlpha = 0.9; x.beginPath(); x.arc(w * r.range(0.62, 0.85), h * 0.2, Math.min(w, h) * 0.07, 0, TAU); x.fill(); x.globalAlpha = 1;
    ridge(x, w, h, g - h * 0.18, h * 0.16, n, 7, c[2]); ridge(x, w, h, g - h * 0.06, h * 0.08, n, 13, c[0]);
    const col = c[1], fw = Math.min(w * 0.86, h * 1.3) * p.scale, fx = (w - fw) / 2 + (p.fx - 0.5) * w * 0.4, base = g + h * 0.02;
    // stepped battlements (shurfa) along a top edge
    const crown = (x0, x1, y, s) => { const n2 = Math.max(2, Math.round((x1 - x0) / (s * 2.2))), sw = (x1 - x0) / n2; x.beginPath(); x.moveTo(x0, y);
      for (let i = 0; i < n2; i++) { const a = x0 + i * sw, m = sw * 0.18; x.lineTo(a + m, y); x.lineTo(a + m, y - s * 0.45); x.lineTo(a + m * 2, y - s * 0.45); x.lineTo(a + sw / 2, y - s); x.lineTo(a + sw - m * 2, y - s * 0.45); x.lineTo(a + sw - m, y - s * 0.45); x.lineTo(a + sw - m, y); }
      x.lineTo(x1, y); x.closePath(); x.fill(); };
    x.fillStyle = col;
    const wallH = h * 0.2, tw = fw * 0.16, towers = [[fx, h * 0.33], [fx + fw - tw, h * 0.29], [fx + fw * 0.42, h * 0.4]];
    x.fillRect(fx, base - wallH, fw, wallH + h); crown(fx, fx + fw, base - wallH, u * 2.2);
    for (const [tx, th] of towers) { // round towers, a little wider at the foot
      x.beginPath(); x.moveTo(tx - tw * 0.06, base); x.lineTo(tx + tw * 0.04, base - th); x.lineTo(tx + tw * 0.96, base - th); x.lineTo(tx + tw * 1.06, base); x.closePath(); x.fill();
      crown(tx + tw * 0.04, tx + tw * 0.96, base - th, u * 2.4);
      x.fillStyle = c[2]; for (let k = 0; k < 2; k++) { const wy = base - th * (0.35 + k * 0.3), wx = tx + tw * 0.5, ww = tw * 0.14; x.beginPath(); x.moveTo(wx - ww, wy); x.lineTo(wx - ww, wy - ww * 1.4); x.quadraticCurveTo(wx, wy - ww * 2.6, wx + ww, wy - ww * 1.4); x.lineTo(wx + ww, wy); x.closePath(); x.fill(); } x.fillStyle = col;
    }
    // the gate: a tall pointed arch
    x.fillStyle = c[2]; const gx = fx + fw * 0.7, gw = fw * 0.06; x.beginPath(); x.moveTo(gx - gw, base); x.lineTo(gx - gw, base - wallH * 0.55); x.quadraticCurveTo(gx, base - wallH * 0.95, gx + gw, base - wallH * 0.55); x.lineTo(gx + gw, base); x.closePath(); x.fill();
    x.fillStyle = col; for (let i = 0; i < 5; i++) palm(x, r.range(0, w), base + h * 0.03, h * r.range(0.14, 0.24), c[0], r);
    x.fillStyle = c[0]; x.fillRect(0, base + h * 0.03, w, h);
  }, 'An Omani fort with round towers and stepped battlements, mountains behind');

  add('shurfat', 'Battlements', (x, w, h, c, r, n, p) => {
    const u = U(w, h), s = u * (9 - p.density * 4) * p.scale, rows = Math.ceil(h / (s * 1.6)) + 1, n2 = Math.ceil(w / (s * 1.4)) + 2;
    for (let j = 0; j < rows; j++) {
      const y = j * s * 1.6 + s, off = j % 2 ? s * 0.7 : 0;
      x.fillStyle = j % 3 === 1 ? c[1] : c[0];
      for (let i = -1; i < n2; i++) { const a = i * s * 1.4 + off, m = s * 0.14;
        x.beginPath(); x.moveTo(a, y); x.lineTo(a + m, y); x.lineTo(a + m, y - s * 0.4); x.lineTo(a + m * 2.2, y - s * 0.4); x.lineTo(a + s * 0.7, y - s); x.lineTo(a + s * 1.4 - m * 2.2, y - s * 0.4); x.lineTo(a + s * 1.4 - m, y - s * 0.4); x.lineTo(a + s * 1.4 - m, y); x.closePath(); x.fill(); }
      x.fillStyle = c[2]; x.fillRect(0, y, w, s * 0.16);
      if (j % 4 === 2) { x.fillStyle = c[3]; for (let i = 0; i < n2; i++) { x.beginPath(); x.arc(i * s * 1.4 + off + s * 0.7, y + s * 0.34, s * 0.07, 0, TAU); x.fill(); } }
    }
  }, 'The stepped battlements (shurfa) of Omani forts, as a pattern');

  add('studs', 'Studded door', (x, w, h, c, r, n, p) => {
    const u = U(w, h), m = Math.min(w, h) * 0.06;
    x.fillStyle = c[0]; x.fillRect(0, 0, w, h);
    // carved panels with an arched top, rows of brass studs between them
    const cols = Math.max(1, Math.round(w / (h * 0.45))), pw = (w - m * (cols + 1)) / cols, ph = h - m * 2;
    for (let i = 0; i < cols; i++) {
      const px = m + i * (pw + m), py = m;
      x.fillStyle = c[1]; x.beginPath(); x.moveTo(px, py + ph); x.lineTo(px, py + pw * 0.55); x.quadraticCurveTo(px, py, px + pw / 2, py); x.quadraticCurveTo(px + pw, py, px + pw, py + pw * 0.55); x.lineTo(px + pw, py + ph); x.closePath(); x.fill();
      // eight-petal rosettes carved down the panel
      const rs = pw * 0.22, count = Math.max(2, Math.floor((ph - pw * 0.6) / (rs * 3)));
      for (let k = 0; k < count; k++) { const cx = px + pw / 2, cy = py + pw * 0.7 + k * (ph - pw * 0.8) / count + rs;
        x.fillStyle = c[2]; for (let q = 0; q < 8; q++) { const a = q * TAU / 8; x.beginPath(); x.ellipse(cx + Math.cos(a) * rs * 0.55, cy + Math.sin(a) * rs * 0.55, rs * 0.42, rs * 0.18, a, 0, TAU); x.fill(); }
        x.fillStyle = c[3]; x.beginPath(); x.arc(cx, cy, rs * 0.16, 0, TAU); x.fill(); }
    }
    const stud = (sx, sy, rr) => { x.fillStyle = c[3]; x.beginPath(); x.arc(sx, sy, rr, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.arc(sx - rr * 0.3, sy - rr * 0.3, rr * 0.35, 0, TAU); x.fill(); };
    const sr = u * 0.9 * p.weight, gap = u * (6 - p.density * 2.5);
    for (let yy = m / 2; yy < h; yy += gap) { stud(m / 2, yy, sr); stud(w - m / 2, yy, sr); for (let i = 1; i < cols; i++) stud(m / 2 + i * (pw + m), yy, sr); }
    for (let xx = m / 2; xx < w; xx += gap) { stud(xx, m / 2, sr); stud(xx, h - m / 2, sr); }
  }, 'A carved Omani door: brass studs, rosettes and arched panels');

  add('dhows', 'Dhows', (x, w, h, c, r, n, p) => {
    const u = U(w, h), sea = h * (0.55 + (p.fy - 0.5) * 0.3);
    x.fillStyle = c[3]; x.beginPath(); x.arc(w * (0.2 + r() * 0.6), sea - h * 0.12, Math.min(w, h) * 0.06, 0, TAU); x.fill();
    const boats = Math.round(1 + p.density * 3);
    for (let i = 0; i < boats; i++) {
      const s = h * r.range(0.1, 0.22) * p.scale, bx = (i + 0.5) / boats * w + r.range(-0.1, 0.1) * w, by = sea + s * 0.08 * i;
      x.fillStyle = i % 2 ? c[0] : c[1];
      // the hull: a long curve rising to a high stern
      x.beginPath(); x.moveTo(bx - s * 1.1, by - s * 0.18); x.quadraticCurveTo(bx - s * 0.3, by + s * 0.22, bx + s * 0.9, by - s * 0.06); x.lineTo(bx + s * 1.05, by - s * 0.32); x.lineTo(bx + s * 0.7, by - s * 0.2); x.lineTo(bx - s * 0.9, by - s * 0.2); x.closePath(); x.fill();
      // the lateen sail: a tilted yard and a triangle hung from it
      x.lineWidth = Math.max(1, s * 0.025); x.strokeStyle = x.fillStyle; x.beginPath(); x.moveTo(bx - s * 0.1, by - s * 0.2); x.lineTo(bx - s * 0.05, by - s * 1.25); x.stroke();
      x.globalAlpha = 0.92; x.beginPath(); x.moveTo(bx - s * 0.95, by - s * 0.55); x.lineTo(bx + s * 0.75, by - s * 1.55); x.quadraticCurveTo(bx + s * 0.35, by - s * 0.8, bx + s * 0.25, by - s * 0.3); x.closePath(); x.fill(); x.globalAlpha = 1;
    }
    for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? c[2] : c[0]; x.globalAlpha = 0.35 + k * 0.1; x.beginPath(); x.moveTo(0, h);
      for (let xx = 0; xx <= w; xx += u) x.lineTo(xx, sea + k * h * 0.07 + Math.sin(xx / (u * 7) + k * 1.7) * u * 0.8 + n(xx / w * 3, k) * u * 2); x.lineTo(w, h); x.closePath(); x.fill(); }
    x.globalAlpha = 1;
  }, 'Dhows under lateen sails, as they still sail from Sur');

  add('khatam', 'Eight-point stars', (x, w, h, c, r, n, p) => {
    const u = U(w, h), s = u * (14 - p.density * 6) * p.scale, cols = Math.ceil(w / s) + 2, rows = Math.ceil(h / s) + 2;
    x.lineJoin = 'miter';
    for (let j = -1; j < rows; j++) for (let i = -1; i < cols; i++) {
      const cx = i * s + s / 2, cy = j * s + s / 2, R = s * 0.42, gold = (i * 7 + j * 3) % 11 === 0;
      // two squares, one turned 45 degrees: the khatam
      x.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, rr = k % 2 ? R * 0.765 : R; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath();
      x.fillStyle = gold ? c[3] : (i + j) % 2 ? c[1] : c[0]; x.fill();
      x.strokeStyle = c[2]; x.lineWidth = s * 0.05 * p.weight; x.stroke();
      x.fillStyle = c[2]; x.beginPath(); x.arc(cx, cy, s * 0.09, 0, TAU); x.fill();
      // the cross between four stars
      x.fillStyle = c[2]; x.globalAlpha = 0.55; const q = s * 0.12; x.fillRect(cx + s / 2 - q / 2, cy + s / 2 - s * 0.2, q, s * 0.4); x.fillRect(cx + s / 2 - s * 0.2, cy + s / 2 - q / 2, s * 0.4, q); x.globalAlpha = 1;
    }
  }, 'The eight-point star (khatam) of Islamic geometry, tiled');

  add('fronds', 'Palm fronds', (x, w, h, c, r, n, p) => {
    const u = U(w, h), s = u * (22 - p.density * 10) * p.scale;
    for (let j = -1; j * s * 0.75 < h + s; j++) for (let i = -1; i * s * 0.9 < w + s; i++) {
      const cx = i * s * 0.9 + (j % 2 ? s * 0.45 : 0), cy = j * s * 0.75, a = (j % 2 ? 0.5 : -0.5) + Math.PI / 4 + r.range(-0.1, 0.1), L = s * 0.9;
      x.strokeStyle = (i + j) % 5 === 0 ? c[3] : (i + j) % 2 ? c[1] : c[0]; x.lineWidth = Math.max(1, u * 0.25 * p.weight);
      const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L, mx = (cx + ex) / 2 - Math.sin(a) * L * 0.15, my = (cy + ey) / 2 + Math.cos(a) * L * 0.15;
      x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
      for (let k = 1; k < 12; k++) { const t = k / 12, qx = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * mx + t * t * ex, qy = (1 - t) * (1 - t) * cy + 2 * (1 - t) * t * my + t * t * ey, ll = L * 0.22 * Math.sin(t * Math.PI) + L * 0.04;
        for (const sd of [-1, 1]) { const aa = a + sd * 0.75; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(aa) * ll, qy + Math.sin(aa) * ll); x.stroke(); } }
    }
  }, 'Palm fronds laid like a woven textile');

  add('luban', 'Frankincense smoke', (x, w, h, c, r, n, p) => {
    const u = U(w, h), bx = w * (p.fx !== 0.5 ? p.fx : 0.5), by = h * 0.86;
    // smoke: many thin lines rising from the burner, curling through noise
    const lines = Math.round(30 + p.density * 60);
    for (let i = 0; i < lines; i++) {
      let px = bx + r.range(-1, 1) * u * 2, py = by - u * 6, ang = -Math.PI / 2; x.beginPath(); x.moveTo(px, py);
      x.strokeStyle = i % 9 === 0 ? c[3] : i % 2 ? c[0] : c[1]; x.lineWidth = u * 0.12 * p.weight; x.globalAlpha = 0.25 + r() * 0.5;
      for (let k = 0; k < 160; k++) { ang += (n(px / w * 3 * p.scale + i * 0.03, py / h * 3 * p.scale) - 0) * 0.35; ang += (-Math.PI / 2 - ang) * 0.04; px += Math.cos(ang) * u * 0.7; py += Math.sin(ang) * u * 0.7; x.lineTo(px, py); if (py < 0) break; }
      x.stroke();
    }
    x.globalAlpha = 1;
    // the mabkhara: a footed square burner
    const s = u * 10; x.fillStyle = c[1];
    x.beginPath(); x.moveTo(bx - s * 0.7, by - s * 0.55); x.lineTo(bx + s * 0.7, by - s * 0.55); x.lineTo(bx + s * 0.5, by); x.lineTo(bx + s * 0.6, by + s * 0.5); x.lineTo(bx - s * 0.6, by + s * 0.5); x.lineTo(bx - s * 0.5, by); x.closePath(); x.fill();
    x.fillStyle = c[3]; x.fillRect(bx - s * 0.7, by - s * 0.62, s * 1.4, s * 0.12); x.beginPath(); x.arc(bx, by - s * 0.15, s * 0.12, 0, TAU); x.fill();
  }, 'Frankincense (luban) smoke curling up from a mabkhara');

  add('oasis', 'Oasis and falaj', (x, w, h, c, r, n, p) => {
    const u = U(w, h);
    ridge(x, w, h, h * 0.42, h * 0.2, n, 5, c[2]); ridge(x, w, h, h * 0.56, h * 0.12, n, 11, c[0]);
    for (let i = 0; i < Math.round(5 + p.density * 6); i++) palm(x, r() * w, h * 0.72 + r() * h * 0.03, h * r.range(0.22, 0.34) * p.scale, c[1], r, { dates: r.chance(0.3) ? c[3] : null });
    x.fillStyle = c[1]; x.fillRect(0, h * 0.73, w, h);
    // the falaj: a narrow stone channel of water running across the ground, in perspective
    const y0 = h * 0.8, y1 = h * 1.02;
    // a gentle S across the ground: stone edges, a bright line of water
    const path = (o, t0) => { x.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40, yy = y0 + (y1 - y0) * t, xx = w * (0.5 + 0.18 * Math.sin(t * 3 + 0.6)) + o * (0.25 + t * 1.6) * u; k ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } };
    x.lineCap = 'round'; x.strokeStyle = c[2]; x.lineWidth = u * 2.6; path(0); x.stroke();
    x.strokeStyle = c[3]; x.lineWidth = u * 0.9; path(0); x.stroke();
  }, 'An oasis under the mountains, its falaj carrying water through the palms');

  A.labels = Object.fromEntries(A.kinds.map(k => [k.id, k.label]));
})(typeof window !== 'undefined' ? window : globalThis);
