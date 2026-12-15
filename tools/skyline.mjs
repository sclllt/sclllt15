// An Omani skyline, drawn by rule from a seed: fort walls with stepped battlements (shurfat), round
// watchtowers, domes on drums, minarets, gates with pointed arches, and date palms in front. Two layers
// (a paler one behind) give it depth. Every page gets its own from its name, the same on every build.
// The silhouette is filled with currentColor, so CSS gives it the colour of the section below it.

const rng = seed => { let a = 0; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) >>> 0; a = a || 1;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const f = n => +n.toFixed(1);

/* the battlement tile is drawn at 5/3 of its old size: fewer, larger steps that stay crisp from afar */
const BIG = 5 / 3;
/* tallest point a battlement reaches above its wall top */
const crenH = s => 11.5 * s * BIG;

/* battlements along a wall top at height y from x0 to x1: the stepped shurfa tile, repeated */
function crenels(x0, x1, y, s) {
  const w = 18 * s * BIG, n = Math.max(1, Math.floor((x1 - x0) / w)), off = (x1 - x0 - n * w) / 2; let d = `L${f(x0)},${f(y)} `;
  for (let i = 0; i < n; i++) {
    const x = x0 + off + i * w, u = s * BIG;
    d += `L${f(x)},${f(y)} L${f(x + 2 * u)},${f(y)} L${f(x + 2 * u)},${f(y - 3 * u)} L${f(x + 4 * u)},${f(y - 3 * u)} L${f(x + 4 * u)},${f(y - 6 * u)} L${f(x + 6 * u)},${f(y - 6 * u)} L${f(x + 6 * u)},${f(y - 9 * u)} L${f(x + 9 * u)},${f(y - 11.5 * u)} L${f(x + 12 * u)},${f(y - 9 * u)} L${f(x + 12 * u)},${f(y - 6 * u)} L${f(x + 14 * u)},${f(y - 6 * u)} L${f(x + 14 * u)},${f(y - 3 * u)} L${f(x + 16 * u)},${f(y - 3 * u)} L${f(x + 16 * u)},${f(y)} L${f(x + 18 * u)},${f(y)} `;
  }
  return d + `L${f(x1)},${f(y)} `;
}
/* a pointed (Omani) arch opening, as a hole */
const archHole = (cx, base, w, h) => `M${f(cx - w / 2)},${f(base)} L${f(cx - w / 2)},${f(base - h * 0.62)} Q${f(cx - w / 2)},${f(base - h * 0.92)} ${f(cx)},${f(base - h)} Q${f(cx + w / 2)},${f(base - h * 0.92)} ${f(cx + w / 2)},${f(base - h * 0.62)} L${f(cx + w / 2)},${f(base)} Z `;

/* the buildings of one layer, left to right: one closed path along the ground, plus holes */
function buildings(r, W, H, s, tall) {
  let x = -10, d = `M-10,${H} `, holes = '';
  const wallY = () => H - (16 + r() * 14) * s * tall;
  while (x < W + 10) {
    const k = r();
    if (k < 0.34) { // a stretch of wall
      const w = (70 + r() * 160) * s, y = wallY(); d += `L${f(x)},${f(y)} ` + crenels(x, x + w, y, s * 0.9); x += w;
    } else if (k < 0.58) { // a round watchtower, wider at the foot, with its own battlements and a slit
      const w = (34 + r() * 26) * s, top = Math.max(H - (46 + r() * 30) * s * tall, crenH(s * 0.7) + 3), lean = w * 0.08;
      d += `L${f(x)},${f(H - 10 * s)} L${f(x + lean)},${f(top)} ` + crenels(x + lean, x + w - lean, top, s * 0.7) + `L${f(x + w - lean)},${f(top)} L${f(x + w)},${f(H - 10 * s)} `;
      holes += `M${f(x + w / 2 - 1.6 * s)},${f(top + 14 * s)} h${f(3.2 * s)} v${f(9 * s)} h${f(-3.2 * s)} Z `; x += w;
    } else if (k < 0.74) { // a dome on a drum, with a finial
      const w = (44 + r() * 30) * s, dr = (16 + r() * 10) * s * tall, base = wallY(), drumTop = base - dr, R = Math.min(w * 0.42, (drumTop - 7 * s - 3) / 1.45), cx = x + w / 2;
      d += `L${f(x)},${f(base)} L${f(x + w * 0.08)},${f(base)} L${f(x + w * 0.08)},${f(drumTop)} L${f(cx - R)},${f(drumTop)} C${f(cx - R)},${f(drumTop - R * 1.15)} ${f(cx - R * 0.18)},${f(drumTop - R * 1.05)} ${f(cx)},${f(drumTop - R * 1.45)} L${f(cx)},${f(drumTop - R * 1.45 - 7 * s)} L${f(cx + 0.8 * s)},${f(drumTop - R * 1.45)} C${f(cx + R * 0.18)},${f(drumTop - R * 1.05)} ${f(cx + R)},${f(drumTop - R * 1.15)} ${f(cx + R)},${f(drumTop)} L${f(x + w * 0.92)},${f(drumTop)} L${f(x + w * 0.92)},${f(base)} L${f(x + w)},${f(base)} `;
      x += w;
    } else if (k < 0.84) { // a minaret: a slim shaft, a balcony, a pointed cap
      const w = (9 + r() * 4) * s, h = Math.min((74 + r() * 26) * s * tall, H - 6 * s - 3), top = H - h, b = H - h * 0.72;
      d += `L${f(x)},${f(wallY())} L${f(x)},${f(b)} L${f(x - 3 * s)},${f(b)} L${f(x - 3 * s)},${f(b - 4 * s)} L${f(x)},${f(b - 4 * s)} L${f(x)},${f(top + 8 * s)} L${f(x + w / 2)},${f(top - 6 * s)} L${f(x + w)},${f(top + 8 * s)} L${f(x + w)},${f(b - 4 * s)} L${f(x + w + 3 * s)},${f(b - 4 * s)} L${f(x + w + 3 * s)},${f(b)} L${f(x + w)},${f(b)} L${f(x + w)},${f(wallY())} `;
      x += w;
    } else { // a gate: a block of wall with a pointed arch through it
      const w = (54 + r() * 26) * s, h = Math.min((36 + r() * 16) * s * tall, H - crenH(s * 0.8) - 3), top = H - h;
      d += `L${f(x)},${f(top)} ` + crenels(x, x + w, top, s * 0.8) + `L${f(x + w)},${f(top)} `;
      holes += archHole(x + w / 2, H, w * 0.4, h * 0.68); x += w;
    }
  }
  return d + `L${f(W + 10)},${H} Z ` + holes;
}

/* a date palm: a gently curved trunk that narrows, rings on it, and a crown of drooping fronds */
function palm(r, x, H, h, s) {
  const lean = (r() - 0.5) * h * 0.35, top = [x + lean, H - h], tw = 3.4 * s;
  const parts = [];
  let d = `M${f(x - tw)},${H} Q${f(x - tw * 0.6 + lean * 0.2)},${f(H - h * 0.5)} ${f(top[0] - tw * 0.45)},${f(top[1])} L${f(top[0] + tw * 0.45)},${f(top[1])} Q${f(x + tw * 0.6 + lean * 0.2)},${f(H - h * 0.5)} ${f(x + tw)},${H} Z`; parts.push(d);
  const n = 8 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    // fronds fan out from the crown; the lower ones droop further
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * Math.PI * 1.55 + (r() - 0.5) * 0.18;
    const len = (22 + r() * 12) * s * (0.75 + 0.25 * (h / (90 * s)));
    const droop = (Math.abs(Math.cos(a)) * 0.9 + 0.15) * len * 0.55;
    const ex = top[0] + Math.cos(a) * len, ey = top[1] + Math.sin(a) * len * 0.55 + droop;
    const mx = top[0] + Math.cos(a) * len * 0.55, my = top[1] + Math.sin(a) * len * 0.5 - len * 0.12;
    const nx = -Math.sin(a), ny = Math.cos(a), wd = (3.2 + r() * 1.4) * s;
    parts.push(`M${f(top[0])},${f(top[1])} Q${f(mx + nx * wd)},${f(my + ny * wd)} ${f(ex)},${f(ey)} Q${f(mx - nx * wd * 0.6)},${f(my - ny * wd * 0.6)} ${f(top[0])},${f(top[1])} Z`);
  }
  // dates under the crown
  parts.push(`M${f(top[0] - 3 * s)},${f(top[1] + 2 * s)} a${f(3 * s)},${f(4 * s)} 0 1 0 ${f(6 * s)},0 a${f(3 * s)},${f(4 * s)} 0 1 0 ${f(-6 * s)},0 Z`);
  return parts;
}


/* Shorten a path for the page: drop repeated points, and write straight runs as H and V. The shape is the same. */
function tight(d) {
  const ARGS = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, Z: 0, h: 1, v: 1, a: 7 };
  let out = '', px = 0, py = 0, sx = 0, sy = 0;
  for (const [, c, args] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (!(c in ARGS) || n.length !== ARGS[c]) return d;   // anything unexpected: keep the path as drawn
    if (c === 'L' || c === 'H' || c === 'V') {
      const x = c === 'V' ? px : n[0], y = c === 'H' ? py : c === 'V' ? n[0] : n[1];
      if (x !== px || y !== py) out += y === py ? `H${x}` : x === px ? `V${y}` : `L${x},${y}`;
      px = x; py = y; continue;
    }
    out += c + (c === 'Z' ? '' : args.trim());
    if (c === 'M') { px = sx = n[0]; py = sy = n[1]; }
    else if (c === 'Q' || c === 'C') { px = n[n.length - 2]; py = n[n.length - 1]; }
    else if (c === 'h') px += n[0]; else if (c === 'v') py += n[0];
    else if (c === 'a') { px += n[5]; py += n[6]; }
    else if (c === 'Z') { px = sx; py = sy; }
  }
  return out;
}

export function skyline(seed, o = {}) {
  const W = o.width || 2400, H = o.height || 120, s = o.scale || 1.15, r = rng(seed);
  const back = buildings(rng(seed + ':back'), W, H, s * 1.08, 1.25), front = buildings(r, W, H, s, 0.8);
  // palms: in clusters of one to three, more of them near the edges, kept off the middle third a little
  const palms = [];
  for (let x = 30 + r() * 120; x < W; x += 180 + r() * 340) {
    const k = 1 + Math.floor(r() * 3);
    for (let j = 0; j < k; j++) palms.push(...palm(r, x + j * (16 + r() * 14) * s, H, Math.min((58 + r() * 40) * s, H - 26 * s), s));   // the crown stays inside the drawing
  }
  return `<svg class="skyline" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">` +
    `<path d="${tight(back)}" fill="currentColor" fill-rule="evenodd" opacity=".38"/>` +
    `<path d="${tight(front)}" fill="currentColor" fill-rule="evenodd"/><g fill="currentColor">${palms.map(p => `<path d="${tight(p)}"/>`).join('')}</g></svg>`;
}
