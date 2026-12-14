// SCLLLT15 home page scene, version 5.
// Thousands of letters (Latin, Arabic and IPA) on the opening screen. While the page arrives they circle in
// three arms and gather into the SCLLLT mark. Then they tell the day, in three dimensions, a chapter every
// few seconds: the SQU clock tower turning in the light, a lecture hall with its rows of listeners facing
// the screen, an open book turning a page, "language" becoming لغة, an eight-point khatam medallion, the
// fifteen of SCLLLT15, and the mark again. The pointer pushes letters aside; a tap sends a ring through them.
// Version 5.1: the tower is modelled in 3D and lit; a syntax tree and the schwa /ə/ join the story;
// shapes have depth; between shapes the letters swirl round the vertical axis. Plain WebGL 1, no library. Each particle carries its place in every shape as an attribute, and the
// vertex shader morphs between two shapes, so the CPU sends only a handful of numbers per frame.

const root = document.documentElement;
const stageEl = document.querySelector('.stage');
const canvas = stageEl && stageEl.querySelector('canvas');
const hero = document.querySelector('.hero');
// the chapters: a shape (see stagePos) and how long it holds, in seconds
const CHAPTERS = [
  { s: 0, hold: 3.6 },   // the mark
  { s: 10, hold: 8 },    // SCLLLT15 as a star, the five fields orbiting it
  { s: 1, hold: 7 },     // the clock tower: the place
  { s: 2, hold: 5.5 },   // the lecture hall: the conference
  { s: 3, hold: 4.6 },   // a syntax tree: linguistics
  { s: 4, hold: 3.6 },   // /ə/, the schwa: the sounds of language
  { s: 5, hold: 5.5 },   // the book: literature
  { s: 6, hold: 5.6 },   // translation: "language" passes through a portal and comes out as لغة
  { s: 9, hold: 3.4 }    // 15
];

function noGL() {
  root.classList.add('no-gl');
  root.classList.remove('gl-on');
  if (canvas) canvas.style.display = 'none';
}

if (!canvas || root.classList.contains('reduced')) noGL();
else start().catch(err => { console.warn('SCLLLT15 scene off:', err && err.message || err); noGL(); });

// ---------- tiny matrix helpers (column-major, as WebGL expects) ----------
function perspective(fovDeg, aspect, near, far) {
  const f = 1 / Math.tan(fovDeg * Math.PI / 360), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
  return o;
}
function modelView(rx, ry, camZ) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
  const R = mul(new Float32Array([1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]), new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]));
  R[14] -= camZ;
  return R;
}

const VERT = `
precision highp float;
uniform mat4 uMV, uP;
uniform float uTime, uFrom, uTo, uMix, uDpr, uSize, uIntro, uShow, uDim, uPortalT, uPortalV;
uniform vec2 uView;
uniform vec3 uPortal, uMouse, uRipple, uLogo, uTower, uBook, uEn, uAr, uStar, uNum, uBox, uTree, uIPA, uOrb;
attribute vec4 aLogo, aRand, aTower;
attribute vec3 aBook, aEn, aAr, aStar, aNum, aNeb, aTowerN, aTree, aIPA, aOrb;
attribute float aGlyph;
varying vec3 vColor; varying float vAlpha, vGlyph, vBig;
float towerLight = 1.;
float portalK = 0.;
vec3 place(vec3 p, vec3 t){ return vec3(p.xy * t.z + t.xy, p.z * t.z); }
vec3 rotY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
vec3 rotX(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
// the opening: three arms circling the screen, one for each piece of the mark, leaving the middle clear
vec3 galaxy(){
  float arm = aLogo.w, rn = .62 + .55 * pow(aRand.y, .8);
  float ang = arm * 2.0944 + rn * 3.1 - uTime * (.16 + .2 / rn) + (aRand.z - .5) * .5;
  vec2 xy = vec2(cos(ang), sin(ang)) * rn * vec2(uView.x * .5, uView.y * .46) + (vec2(aRand.z, aRand.w) - .5) * .5 * rn;
  return vec3(xy, (aRand.x - .5) * 2.);
}
// the lecture hall: raked rows of listeners on an arc, facing a lit screen and the podium
vec3 hall(){
  float t = uTime; vec3 q;
  if (aRand.w > .9) {                                   // the screen behind the stage, with a slide on it
    q = vec3((aRand.y - .5) * 1.2, .12 + aRand.z * .5, -.95);
    q = rotX(q - vec3(0., 0., -.95), -.62) + vec3(0., 0., -.95);     // stands up, facing the room
  } else if (aRand.w > .87) {                           // the podium and the speaker at it
    float k = aRand.z;
    q = k < .6 ? vec3(.38 + (aRand.y - .5) * .12, k * .3, -.7) : vec3(.38 + (aRand.y - .5) * .05, .18 + (k - .6) * .3, -.72);
  } else {                                              // the audience: one head per seat, rows rising away from the stage
    float row = floor(aRand.x * 9.), seats = 9. + row * 2.2;
    float seat = floor(aRand.y * seats);
    float a = ((seat + .5) / seats - .5) * 1.9, rad = .42 + row * .105;
    vec2 jit = (vec2(fract(aRand.z * 37.), fract(aRand.z * 91.)) - .5) * .028;
    q = vec3(sin(a) * rad + jit.x, row * .045 + jit.y, -.7 + cos(a) * rad);
  }
  q = rotY(q + vec3(0., 0., .2), sin(t * .22) * .35);
  q = rotX(q, .78);
  return place(q - vec3(0., .1, 0.), uBox);
}
// the book: one geometry for everything. A page is a rectangle from the spine (u = 0) to its edge (u = 1)
// with a border and lines of text; the two open pages rise gently from the spine; one sheet at a time lifts
// off the right page, curls over and lands exactly on the left page, then the next one follows.
vec2 pageInk(float r1, float r2){
  if (r2 < .8) { float row = floor(r2 / .8 * 12.); float len = row == 0. ? .5 : row == 11. ? .45 : .8 - .08 * mod(row, 3.);
    return vec2(.1 + r1 * len, .5 - row * .085); }
  float e = r1 * 4.;
  if (e < 1.) return vec2(e, .62); if (e < 2.) return vec2(1., .62 - (e - 1.) * 1.24); if (e < 3.) return vec2(3. - e, -.62); return vec2(.0, -.62 + (e - 3.) * 1.24);
}
float rest(float u){ return .13 * sqrt(u); }
vec3 sheet(vec2 uv, float th){
  float u = uv.x, a = th + sin(th) * (u - .35) * .6;           // the free edge lags behind: the sheet curls
  return vec3(cos(a) * u, uv.y, sin(a) * u + rest(u) * abs(cos(th)) + sin(th) * .04);
}
vec3 book(){
  float t = uTime, role = aRand.x;
  vec2 uv = pageInk(aRand.y, aRand.z);
  vec3 p;
  if (role < .22) { float ph = fract(t * .3), th = 3.14159 * smoothstep(.0, .72, ph); p = sheet(uv, th); }   // the turning sheet
  else if (role < .61) p = sheet(uv, 3.14159);                                                               // the left page
  else p = sheet(uv, 0.);                                                                                    // the right page
  p = rotX(rotY(p, sin(t * .25) * .2), -.55);
  return place(p, uBook);
}
// the fields' solar system: the SCLLLT mark at the centre, five planets on tilted orbits (slower further out), each with its name
float orbR(float i){ return .44 + i * .16; }
vec3 planetAt(float i){ float r = orbR(i), a = uTime * .2 + i * 1.2566 + .5; return rotX(vec3(cos(a) * r, 0., sin(a) * r), .78); }
vec3 orbit(){
  float role = aRand.x; vec3 q;
  if (role < .2) q = rotY(aLogo.xyz * vec3(1., 1., 2.5), sin(uTime * .5) * .5) * .42 + vec3(0., .02, 0.);   // the SCLLLT mark at the centre
  else if (role < .38) { float i = floor(fract(role * 13.) * 5.), a = aRand.y * 6.2832; q = rotX(vec3(cos(a), 0., sin(a)) * orbR(i), .78); }   // the orbits
  else if (role < .58) { float i = floor(fract(role * 17.) * 5.); q = planetAt(i) + aNeb * (.04 + i * .006); }                                 // the planets
  else { float k = aOrb.z; vec3 c = planetAt(k) + vec3(0., .09, .05); q = c + vec3(aOrb.xy * (k > 4.5 ? .11 : .075), 0.); } // their names
  return place(q, uOrb);
}
// translation: the English word flows through a turning gold ring and comes out as the Arabic word,
// the letters nearest the ring first. uPortal: the ring's centre and radius; uPortalV: 1 when the words
// are stacked (phones), so the ring lies flat between them
vec3 portal(){
  vec3 c = vec3(uPortal.xy, 0.); float R = uPortal.z;
  if (aRand.x < .13) {
    float a = aRand.y * 6.2832 + uTime * .9, th = (aRand.z - .5) * .06;
    vec2 e = uPortalV > .5 ? vec2(cos(a) * R, sin(a) * R * .3) : vec2(cos(a) * R * .32, sin(a) * R);
    portalK = 2.; return c + vec3(e * (1. + th), sin(a) * R * .35);
  }
  vec3 A = place(aEn, uEn), B = place(aAr, uAr);
  float ord = uPortalV > .5 ? clamp(.5 - aEn.y, 0., 1.) : clamp(.5 + aEn.x / 4.6, 0., 1.);
  float st = .8 + (1. - ord) * 1.7 + aRand.y * .45;
  float k = clamp((uPortalT - st) / 1.3, 0., 1.); portalK = k;
  vec3 mid = c + aNeb * R * .16;
  if (k < .5) { float f = smoothstep(0., 1., k * 2.); vec3 p = mix(A, mid, f); vec2 d = p.xy - c.xy; return p + vec3(-d.y, d.x, 0.) * sin(f * 3.14159) * .35; }
  float f = smoothstep(0., 1., k * 2. - 1.); vec3 p = mix(mid, B, f); vec2 d = p.xy - c.xy; return p + vec3(d.y, -d.x, 0.) * sin(f * 3.14159) * .25;
}
vec3 sway(vec3 p, float k, float amt){ return rotX(rotY(p, sin(uTime * .45 + k) * .38 * amt), sin(uTime * .3 + k) * .12 * amt); }
vec3 stagePos(int s){
  float t = uTime;
  if (s == 1) {
    // the tower turns; light from the upper left gives it form (front faces bright, the far side dim)
    float a = t * .38 - .6; vec3 n = rotY(aTowerN, a);
    towerLight = .32 + .78 * max(dot(n, normalize(vec3(-.55, .45, .7))), 0.) + .25 * pow(1. - abs(n.z), 3.);
    return place(rotX(rotY(aTower.xyz, a), .1), uTower);
  }
  if (s == 10) return orbit();
  if (s == 2) return hall();
  if (s == 3) return place(sway(aTree, 0., .35), uTree);
  if (s == 4) return place(sway(aIPA, 1., .35), uIPA);
  if (s == 5) return book();
  if (s == 6) return portal();
  if (s == 8) return place(rotX(rotY(aStar, sin(t * .5) * .75), .3 + sin(t * .4) * .18), uStar);   // sways, never edge-on
  if (s == 9) return place(sway(aNum, 4., 1.), uNum);
  return place(sway(aLogo.xyz, 5., .6) , uLogo);
}
float W(int s, int s0, int s1, float w0, float w1){ return (s0 == s ? w0 : 0.) + (s1 == s ? w1 : 0.); }
void main(){
  int s0 = int(uFrom + .5), s1 = int(uTo + .5);
  float e = clamp((uMix - aRand.w * .45) / .55, 0., 1.);
  e = e * e * (3. - 2. * e);
  vec3 pa = stagePos(s0); float la = towerLight; towerLight = 1.;
  vec3 pb = stagePos(s1); float lb = towerLight;
  vec3 p = mix(pa, pb, e);
  // between two shapes the letters swirl round the shapes' vertical axis, rising a little, then settle
  float sw = sin(e * 3.14159);
  vec3 c = vec3(uBox.x, uBox.y, 0.), d = p - c;
  p = c + rotY(d, sw * (1.4 + aRand.z * 1.6)) + vec3(0., sw * (aRand.y - .4) * .9, 0.) + aNeb * sw * .35;
  float w0 = 1. - e, w1 = e;
  p += vec3(sin(uTime * .6 + aRand.x * 40.), cos(uTime * .5 + aRand.y * 40.), sin(uTime * .4 + aRand.z * 40.)) * .005;
  vec2 dm = p.xy - uMouse.xy; float rm = length(dm);
  p.xy += normalize(dm + 1e-4) * exp(-rm * rm / .5) * .75 * uMouse.z;
  float age = uTime - uRipple.z; vec2 dr = p.xy - uRipple.xy; float rr = length(dr);
  float rq = rr - age * 3.2; float band = exp(-rq * rq * 6.) * exp(-age * 1.1);
  p.xy += normalize(dr + 1e-4) * band * .35; p.z += band * .9;
  float eI = clamp((uIntro - aRand.w * .4) / .6, 0., 1.); eI = eI * eI * (3. - 2. * eI);
  p = mix(galaxy(), p, eI) + aNeb * sin(eI * 3.14159) * vec3(.9, .9, 1.6);
  vec4 mv = uMV * vec4(p, 1.);
  gl_Position = uP * mv;
  float wo = W(10, s0, s1, w0, w1);
  // letters show as letters while they fly (the opening and between shapes); settled, they are crisp dots
  float flying = max(1. - eI, sw);
  vBig = step(.93, aRand.w) * smoothstep(.15, .6, flying);
  float size = uSize * (.78 + aRand.y * .32) * mix(1., 3.2, vBig);
  gl_PointSize = size * uDpr * (12. / max(.5, -mv.z));
  vGlyph = aGlyph;
  // colour: sky and white letters; gold where the shape says so (the clock and the dome, the screen,
  // the khatam's lines, the Arabic word), the mark in its own three blues
  vec3 sky = vec3(.565, .745, .875), white = vec3(.93, .96, 1.), mid = vec3(.36, .58, .78), gold = vec3(.9, .74, .34);
  vec3 col = mix(sky, white, aRand.y * aRand.y); col = mix(col, mid, step(.82, aRand.x) * .6);
  float wl = W(0, s0, s1, w0, w1);
  vec3 lc = aLogo.w < .5 ? white : aLogo.w < 1.5 ? sky : mid * 1.15;
  col = mix(col, lc, wl);
  float wt = W(1, s0, s1, w0, w1);
  vec3 glass = mix(vec3(.25, .62, .78), vec3(.95, .74, .3), fract(aRand.x * 7.));
  col = mix(col, aTower.w > 2.5 ? vec3(1., .97, .9) : aTower.w > 1.5 ? glass : aTower.w > .5 ? gold : vec3(.92, .86, .78), wt * .92);
  col *= mix(1., mix(la, lb, e), wt);
  col = mix(col, mix(white, gold, .55), W(2, s0, s1, w0, w1) * step(.9, aRand.w));
  col = mix(col, gold, W(6, s0, s1, w0, w1) * (portalK > 1.5 ? 1. : smoothstep(.35, .7, portalK)) * .75 + W(8, s0, s1, w0, w1) * .55 + W(4, s0, s1, w0, w1) * step(.7, aRand.x) * .5);
  col = mix(col, mix(sky, gold, clamp(aNum.y + .5, 0., 1.)), W(9, s0, s1, w0, w1) * .7);
  vec3 pc = aRand.x < .2 ? (aLogo.w < .5 ? white : aLogo.w < 1.5 ? sky : mid * 1.15) : aRand.x < .38 ? sky * .8 : aRand.x < .58 ? (fract(aRand.x * 17.) < .2 ? sky : fract(aRand.x * 17.) < .4 ? gold : fract(aRand.x * 17.) < .6 ? vec3(.45, .8, .78) : fract(aRand.x * 17.) < .8 ? white : mid * 1.3) : white;
  col = mix(col, pc, wo);
  vColor = col;
  // shapes seen from the side: the far half dims, which makes them read as solid
  float depthDim = 1. - .45 * clamp(-mv.z - 12., -1., 1.) * .5;
  vAlpha = .8 * mix(1., aRand.x < .38 && aRand.x >= .2 ? .45 : 1., wo) * mix(.5 * uShow, 1., eI) * mix(1., .9, vBig) * mix(1., uDim, wl) * depthDim;
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uAtlas;
varying vec3 vColor; varying float vAlpha, vGlyph, vBig;
void main(){
  vec2 uv = gl_PointCoord;
  float disc = smoothstep(.5, .12, length(uv - .5));
  vec2 cell = vec2(mod(vGlyph, 8.), floor(vGlyph / 8.));
  float g = texture2D(uAtlas, vec2((cell.x + uv.x) / 8., (cell.y + uv.y) / 8.)).a;
  float a = mix(disc, g, vBig) * vAlpha;
  if (a < .01) discard;
  gl_FragColor = vec4(vColor * a, a);
}`;

async function start() {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]shot/.test(location.search) });
  if (!gl) throw new Error('no webgl');
  if (gl.getParameter(gl.MAX_VERTEX_ATTRIBS) < 14) throw new Error('too few vertex attributes');
  const small = innerWidth < 760;
  const cores = navigator.hardwareConcurrency || 4;
  const N = small ? 7000 : cores >= 8 ? 16000 : 11000;
  const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);

  await Promise.all([
    document.fonts.load('700 100px "Noto Sans"', 'Sabc15'),
    document.fonts.load('500 100px "Noto Sans"', '/ə/'),
    document.fonts.load('italic 600 100px "Noto Sans"', 'language'),
    document.fonts.load('400 100px "Rakkas"', 'لغة')
  ]).catch(() => {});

  // ---------- glyph atlas: 8 x 8 cells of 64 px ----------
  const GLYPHS = [...'abcdefghiklmnoprstuwy', ...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي', ...'əðŋæɔɛ&'];
  const atlas = document.createElement('canvas'); atlas.width = atlas.height = 512;
  const ag = atlas.getContext('2d'); ag.fillStyle = '#fff'; ag.textAlign = 'center'; ag.textBaseline = 'middle';
  GLYPHS.forEach((ch, i) => { const x = (i % 8) * 64 + 32, y = Math.floor(i / 8) * 64 + 34; ag.font = /[؀-ۿ]/.test(ch) ? '600 44px "Noto Sans Arabic", sans-serif' : '600 44px "Noto Sans", sans-serif'; ag.fillText(ch, x, y); });

  // ---------- shape samplers: draw on a 2D canvas, keep the filled pixels (with their red and green) ----------
  function raster(w, h, draw, step = 2) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    draw(g, w, h);
    const d = g.getImageData(0, 0, w, h).data, pts = [];
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
      const k = (y * w + x) * 4;
      if (d[k + 3] > 140) { pts.push(x, y, d[k], d[k + 1]); if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    if (!pts.length) throw new Error('empty shape');
    const H = Math.max(1, maxY - minY);
    return { pts, aspect: (maxX - minX) / H, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, H, minY, maxY };
  }
  // flat shapes, with a little depth
  function fillAttr(shape, size, depth = .12, part) {
    const a = new Float32Array(N * size), { pts, cx, cy, H } = shape, n = pts.length / 4;
    for (let i = 0; i < N; i++) {
      const j = (Math.random() * n | 0) * 4;
      a[i * size] = (pts[j] - cx) / H + (Math.random() - .5) * .0015;
      a[i * size + 1] = -(pts[j + 1] - cy) / H + (Math.random() - .5) * .0015;
      // a solid with a face: most letters on the front and back faces, the rest along the depth
      const r = Math.random(); a[i * size + 2] = (r < .45 ? .5 : r < .7 ? -.5 : Math.random() - .5) * depth;
      if (part) a[i * size + 3] = part(pts[j + 2], pts[j + 3]);
    }
    return a;
  }
  // the SQU clock tower, modelled: a stepped plinth, four flared fins round a square shaft with tall
  // stained-glass windows, the clock stage with a face on every side, the cornice, an octagonal drum, the
  // latticed gold dome and its finial. Points sit on the surfaces, each with its normal for the light.
  function towerModel() {
    const P = new Float32Array(N * 4), Nn = new Float32Array(N * 3), R = Math.random;
    const parts = [];
    const add = (w, f) => parts.push([w, f]);
    const box = (hw, y0, y1, flag) => () => { const f = R() * 4 | 0, u = (R() * 2 - 1) * hw, y = y0 + R() * (y1 - y0); const n = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]][f]; const x = n[0] ? n[0] * hw : u, z = n[2] ? n[2] * hw : u; return [x, y, z, n, flag]; };
    // the plinth: two round steps
    add(1.2, () => { const st = R() < .5 ? 0 : 1, r = st ? .17 : .23, y = -.5 + st * .025; const a = R() * 6.283; if (R() < .55) { const rr = r * Math.sqrt(R()); return [Math.cos(a) * rr, y + .03, Math.sin(a) * rr, [0, 1, 0], 0]; } return [Math.cos(a) * r, y + R() * .03, Math.sin(a) * r, [Math.cos(a), 0, Math.sin(a)], 0]; });
    // four fins, on the diagonals, flaring out towards the ground
    add(3.2, () => { const k = R() * 4 | 0, ang = Math.PI / 4 + k * Math.PI / 2, u = R(), y = -.44 + u * .52, out = .06 + .15 * Math.pow(1 - u, 1.8), r = .06 + R() * (out - .06), side = R() < .5 ? 1 : -1, th = .018;
      const dx = Math.cos(ang), dz = Math.sin(ang), px = -dz, pz = dx; const edge = R() < .2;
      if (edge) return [dx * out, y, dz * out, [dx, .3, dz], 0];
      return [dx * r + px * th * side, y, dz * r + pz * th * side, [px * side, 0, pz * side], 0]; });
    // the shaft, with a tall pointed window on each face (stained glass)
    add(2.2, () => { const q = box(.075, -.44, .18, 0)(); const n = q[3], u = n[0] ? q[2] : q[0], y = q[1];
      const inWin = Math.abs(u) < .036 && y > -.3 && (y < .02 || (y < .08 && Math.abs(u) < .036 * (1 - (y - .02) / .06))); if (inWin) q[4] = 2; return q; });
    // the clock stage: a face on each side (a gold ring and hands)
    add(1.2, () => { const q = box(.088, .18, .31, 0)(); const n = q[3], u = n[0] ? q[2] : q[0], v = q[1] - .245, r = Math.hypot(u, v);
      if (r < .055 && (r > .042 || Math.abs(u) < .005 && v > 0 && v < .035 || Math.abs(v) < .005 && u > 0 && u < .028)) q[4] = 1; return q; });
    add(.7, () => { const q = box(.108, .31, .332, 0)(); if (R() < .45) { q[1] = .332; q[3] = [0, 1, 0]; } return q; });       // the cornice
    add(.55, () => { const a = (R() * 8 | 0) * Math.PI / 4 + Math.PI / 8, b = a + Math.PI / 4, f = R(), r = .062; const x = Math.cos(a) * r * (1 - f) + Math.cos(b) * r * f, z = Math.sin(a) * r * (1 - f) + Math.sin(b) * r * f, m = (a + b) / 2; return [x, .332 + R() * .05, z, [Math.cos(m), 0, Math.sin(m)], 0]; });  // the drum
    add(.9, () => { // the dome: a lattice of gold on a ribbed hemisphere
      for (let tries = 0; tries < 6; tries++) { const u = R() * 6.283, v = Math.acos(R()) , x = Math.sin(v) * Math.cos(u), y = Math.cos(v), z = Math.sin(v) * Math.sin(u);
        const lat = Math.abs(Math.sin(u * 8)) < .3 || Math.abs(Math.sin(v * 9)) < .28;
        if (lat || tries === 5) return [x * .07, .382 + y * .085, z * .07, [x, y, z], lat ? 3 : 0]; } });
    add(.25, () => { if (R() < .35) { const u = R() * 6.283, v = Math.acos(R() * 2 - 1); return [Math.sin(v) * Math.cos(u) * .011, .488 + Math.cos(v) * .011, Math.sin(v) * Math.sin(u) * .011, [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)], 1]; }
      const f = R(), y = .465 + f * .085, r = .005 * (1 - f), a = R() * 6.283; return [Math.cos(a) * r, y, Math.sin(a) * r, [Math.cos(a), 0, Math.sin(a)], 1]; });  // the finial: a slim spire with a ball
    const tot = parts.reduce((a, b) => a + b[0], 0);
    for (let i = 0; i < N; i++) {
      let r = R() * tot, k = 0; while (r > parts[k][0] && k < parts.length - 1) { r -= parts[k][0]; k++; }
      const [x, y, z, n, flag] = parts[k][1](); const l = Math.hypot(...n) || 1;
      P[i * 4] = x; P[i * 4 + 1] = y; P[i * 4 + 2] = z; P[i * 4 + 3] = flag;
      Nn[i * 3] = n[0] / l; Nn[i * 3 + 1] = n[1] / l; Nn[i * 3 + 2] = n[2] / l;
    }
    return { P, Nn };
  }

  const logo = raster(568, 688, g => {
    g.scale(2, 2);
    g.fillStyle = 'rgb(170,170,170)'; g.fill(new Path2D('M16,91 A166,166 0 0 1 182,257 L16,257 Z'));
    g.fillStyle = 'rgb(85,85,85)'; g.fill(new Path2D('M100,257 L182,257 A82,83 0 0 1 100,340 Z'));
    g.fillStyle = 'rgb(255,255,255)'; g.fill(new Path2D('M108,90 L189,16 L268,90 Q204,149 180,212 Q168,139 108,90 Z'));
  });
  // a syntax tree: an idea finds language
  const tree = raster(1100, 620, g => {
    const S = [550, 60], NP = [270, 200], VP = [830, 200], D = [140, 350], Nn = [400, 350], V = [700, 350], NP2 = [960, 350];
    g.lineWidth = 6; const ln = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1] + 34); g.lineTo(b[0], b[1] - 34); g.stroke(); };
    [[S, NP], [S, VP], [NP, D], [NP, Nn], [VP, V], [VP, NP2]].forEach(([a, b]) => ln(a, b));
    g.setLineDash([4, 12]); [[D, [140, 500]], [Nn, [400, 500]], [V, [700, 500]], [NP2, [960, 500]]].forEach(([a, b]) => ln(a, b)); g.setLineDash([]);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 56px "Noto Sans", sans-serif';
    [['S', S], ['NP', NP], ['VP', VP], ['Det', D], ['N', Nn], ['V', V], ['NP', NP2]].forEach(([t, p]) => g.fillText(t, p[0], p[1]));
    g.font = 'italic 600 52px "Noto Sans", sans-serif'; [['an', 140], ['idea', 400], ['finds', 700], ['language', 960]].forEach(([t, x]) => g.fillText(t, x, 555));
  });
  // the schwa, the commonest vowel in English and the sign of phonetics, between its slashes
  const ipa = raster(1200, 640, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '500 470px "Noto Sans", sans-serif'; g.fillText('/ə/', 600, 300); });
  const NAMES = ['Language', 'Linguistics', 'Literature', 'Translation', 'Education', ''];
  const names = NAMES.map((w, k) => !w ? { pts: [0, 0, 0, 0], cx: 0, cy: 0, H: 1 } : raster(k === 5 ? 1400 : 1100, 220, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = (k === 5 ? '700 ' : '600 ') + '150px "Noto Sans", sans-serif'; g.fillText(w, k === 5 ? 700 : 550, 110); }, 2));
  function orbAttr() {
    const a = new Float32Array(N * 3), wts = names.map((n, k) => k === 5 ? 0 : n.pts.length), tot = wts.reduce((x, y) => x + y, 0);
    for (let i = 0; i < N; i++) { let r = Math.random() * tot, k = 0; while (r > wts[k] && k < 4) { r -= wts[k]; k++; }
      const sh = names[k], j = (Math.random() * (sh.pts.length / 4) | 0) * 4; a[i * 3] = (sh.pts[j] - sh.cx) / sh.H; a[i * 3 + 1] = -(sh.pts[j + 1] - sh.cy) / sh.H; a[i * 3 + 2] = k; }
    return a;
  }
  const book = raster(1100, 640, g => {
    const page = s => {
      g.lineWidth = 7; g.beginPath();
      g.moveTo(550, 120); g.bezierCurveTo(550 - s * 150, 60, 550 - s * 330, 70, 550 - s * 480, 110);
      g.lineTo(550 - s * 480, 560); g.bezierCurveTo(550 - s * 330, 520, 550 - s * 150, 510, 550, 580); g.closePath(); g.stroke();
      for (let r = 0; r < 9; r++) { const y = 170 + r * 42, inset = r === 0 ? 120 : 70, len = r === 8 ? 180 : 320 - (r % 3) * 30; g.beginPath(); g.lineWidth = r === 0 ? 12 : 6; const x0 = 550 - s * (len + inset), x1 = 550 - s * inset; g.moveTo(Math.min(x0, x1), y); g.lineTo(Math.max(x0, x1), y); g.stroke(); }
    };
    page(1); page(-1); g.lineWidth = 7; g.beginPath(); g.moveTo(550, 120); g.lineTo(550, 580); g.stroke();
  });
  const en = raster(1500, 420, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 600 280px "Noto Sans", sans-serif'; g.fillText('language', 750, 200); });
  const ar = raster(1000, 600, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = '400 430px "Rakkas", "Noto Sans Arabic", sans-serif'; g.fillText('لغة', 500, 300); });
  // the khatam: two squares crossed into an eight-point star, an octagon inside, a ring around
  const star = raster(900, 900, g => {
    const c = 450, R = 330; g.lineWidth = 12;
    for (const a0 of [0, Math.PI / 4]) { g.beginPath(); for (let k = 0; k < 4; k++) { const a = a0 + k * Math.PI / 2 + Math.PI / 4; g[k ? 'lineTo' : 'moveTo'](c + Math.cos(a) * R, c + Math.sin(a) * R); } g.closePath(); g.stroke(); }
    g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; g[k ? 'lineTo' : 'moveTo'](c + Math.cos(a) * R * .52, c + Math.sin(a) * R * .52); } g.closePath(); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.arc(c, c, R * 1.18, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(c, c, R * .22, 0, Math.PI * 2); g.stroke();
  });
  const num = raster(900, 620, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 560px "Noto Sans", sans-serif'; g.fillText('15', 450, 320); });

  // ---------- program ----------
  function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  gl.useProgram(prog);

  const rand = new Float32Array(N * 4), neb = new Float32Array(N * 3), glyph = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 4; k++) rand[i * 4 + k] = Math.random();
    const u = Math.random(), v = Math.random(), r = Math.cbrt(Math.random()), th = u * Math.PI * 2, ph = Math.acos(2 * v - 1);
    neb[i * 3] = r * Math.sin(ph) * Math.cos(th); neb[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th); neb[i * 3 + 2] = r * Math.cos(ph);
    glyph[i] = Math.random() * GLYPHS.length | 0;
  }
  const buffers = [];
  function attr(name, data, size) {
    const loc = gl.getAttribLocation(prog, name); if (loc < 0) return;
    const b = gl.createBuffer(); buffers.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }
  attr('aLogo', fillAttr(logo, 4, .12, r => r > 200 ? 0 : r > 130 ? 1 : 2), 4);
  const TW = towerModel(); attr('aTower', TW.P, 4); attr('aTowerN', TW.Nn, 3);
  attr('aTree', fillAttr(tree, 3, .1), 3);
  attr('aOrb', orbAttr(), 3);
  attr('aIPA', fillAttr(ipa, 3, .1), 3);
  attr('aBook', fillAttr(book, 3, .05), 3);
  attr('aEn', fillAttr(en, 3, .12), 3);
  attr('aAr', fillAttr(ar, 3, .12), 3);
  attr('aStar', fillAttr(star, 3, .08), 3);
  attr('aNum', fillAttr(num, 3, .28), 3);
  attr('aNeb', neb, 3);
  attr('aRand', rand, 4);
  attr('aGlyph', glyph, 1);

  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const loc = {};
  ['uMV', 'uP', 'uTime', 'uFrom', 'uTo', 'uMix', 'uDpr', 'uSize', 'uIntro', 'uShow', 'uDim', 'uView', 'uMouse', 'uRipple',
   'uLogo', 'uTower', 'uBook', 'uEn', 'uAr', 'uStar', 'uNum', 'uBox', 'uTree', 'uIPA', 'uOrb', 'uPortal', 'uPortalT', 'uPortalV', 'uAtlas'].forEach(n => { loc[n] = gl.getUniformLocation(prog, n); });
  gl.uniform1i(loc.uAtlas, 0); gl.uniform1f(loc.uDpr, dpr); gl.uniform1f(loc.uSize, small ? 2.3 : 2.6);
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);

  // ---------- layout ----------
  const FOV = 35, CAMZ = 12;
  let visW = 10, visH = 6, portrait = false, proj;
  const v3 = (n, a) => gl.uniform3f(loc[n], a[0], a[1], a[2]);
  const fit = (shape, boxW, boxH, x, y) => [x, y, Math.min(boxW / shape.aspect, boxH)];
  function layout() {
    const w = stageEl.clientWidth || innerWidth, h = stageEl.clientHeight || innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    proj = perspective(FOV, w / h, .1, 100); gl.uniformMatrix4fv(loc.uP, false, proj);
    visH = 2 * CAMZ * Math.tan(FOV * Math.PI / 360); visW = visH * w / h;
    portrait = w < 820 || w / h < 1.05;
    gl.uniform2f(loc.uView, visW, visH);
    // landscape: the shapes sit in the right half, beside the words; portrait: in the top third, above them
    // phones: the shapes fill the band between the header and the words (see .home .hero in site.css)
    const bx = portrait ? 0 : visW * .27, by = portrait ? visH * .27 : visH * .02;
    const bw = portrait ? visW * .8 : Math.min(visW * .3, 8.5), bh = visH * (portrait ? .2 : .38);
    v3('uLogo', portrait ? [0, by, Math.min(bh * .95, visW * .45)] : [bx, by, Math.min(visH * .5, visW * .28)]);
    gl.uniform1f(loc.uDim, portrait ? .6 : 1);
    v3('uTower', [bx, by - (portrait ? 0 : visH * .03), bh * (portrait ? 1.2 : 1.35)]);
    v3('uTree', fit(tree, bw, bh * .85, bx, by));
    v3('uOrb', portrait ? [0, by, Math.min(visW * .96 / 2.45, bh / 1.55)] : [visW * .25, by, Math.min(visW * .44 / 2.5, bh / 1.45)]);
    v3('uIPA', fit(ipa, bw * .85, bh * .7, bx, by));
    v3('uBook', [bx, by, Math.min(bw / 2.3, bh / 1.3)]);
    // the portal: the words either side of the ring (stacked on phones)
    if (portrait) { v3('uEn', fit(en, bw * .9, bh * .32, bx, by + bh * .42)); v3('uAr', fit(ar, bw * .7, bh * .4, bx, by - bh * .4)); v3('uPortal', [bx, by, bw * .3]); gl.uniform1f(loc.uPortalV, 1); }
    else { v3('uEn', fit(en, bw * .5, bh * .32, bx - bw * .36, by)); v3('uAr', fit(ar, bw * .34, bh * .5, bx + bw * .4, by)); v3('uPortal', [bx + bw * .02, by, bh * .3]); gl.uniform1f(loc.uPortalV, 0); }
    v3('uStar', [bx, by, Math.min(bw, bh) * .95]);
    v3('uNum', fit(num, bw, bh * .9, bx, by));
    v3('uBox', [bx, by, Math.min(bw * .42, bh * .72)]);
  }

  // ---------- chapters ----------
  let from = 0, to = 0, mix = 1, chap = 0, nextAt = CHAPTERS[0].hold + 1.2, running = true;
  let portalAt = -99;
  function go(i) { const c = CHAPTERS[i]; from = mix < .5 ? from : to; to = c.s; mix = 0; chap = i; nextAt = time + c.hold + 1.6; if (c.s === 6) portalAt = time; }
  if (hero && 'IntersectionObserver' in window) new IntersectionObserver(es => { running = es[0].isIntersecting; }, { threshold: .02 }).observe(hero);

  // ---------- pointer ----------
  let mx = 0, my = 0, mStr = 0, lastMove = 0, rot = [0, 0], time = 0;
  const ripple = [0, 0, -99];
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const r = stageEl.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width) * 2 - 1; my = -((e.clientY - r.top) / r.height) * 2 + 1; lastMove = performance.now();
  }, { passive: true });
  addEventListener('pointerdown', e => {
    if (e.target.closest('a,button,input,textarea,select,label,summary')) return;
    const r = stageEl.getBoundingClientRect(); if (e.clientY > r.bottom) return;
    ripple[0] = ((e.clientX - r.left) / r.width * 2 - 1) * visW / 2; ripple[1] = (-((e.clientY - r.top) / r.height) * 2 + 1) * visH / 2; ripple[2] = time;
  }, { passive: true });

  let resizeT = 0, laidW = innerWidth, laidH = innerHeight;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (innerWidth === laidW && Math.abs(innerHeight - laidH) / laidH < .2) return; laidW = innerWidth; laidH = innerHeight; layout(); }, 120); });
  layout();
  if ('ResizeObserver' in window) { let lw = 0, lh = 0; new ResizeObserver(() => { const w = stageEl.clientWidth, h = stageEl.clientHeight; if (Math.abs(w - lw) > 2 || Math.abs(h - lh) / Math.max(1, lh) > .2) { lw = w; lh = h; layout(); } }).observe(stageEl); }
  root.classList.add('gl-on');
  if (/[?&]debug/.test(location.search)) window.__hero = { gl, N, go, get chapter() { return chap; } };

  // ---------- loop ----------
  const t0 = performance.now();
  let prev = t0, raf = 0, intro = 0, show = 0, lost = false;
  let showOn = !root.classList.contains('splashing'), gatherOn = showOn;
  addEventListener('sclllt:swirl', () => { showOn = true; });
  addEventListener('sclllt:gather', () => { showOn = gatherOn = true; });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); noGL(); });
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (lost || document.hidden || !running) { prev = now; return; }
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (!root.classList.contains('splashing')) showOn = gatherOn = true;
    if (showOn) show = Math.min(1, show + dt * .7);
    if (gatherOn) intro = Math.min(1, intro + dt * .62);
    time = (now - t0) / 1000;
    if (intro >= 1 && time > nextAt) go((chap + 1) % CHAPTERS.length);
    mix = Math.min(1, mix + dt * .5);
    const moving = now - lastMove < 1200 ? 1 : 0;
    mStr += (moving - mStr) * Math.min(1, dt * 3);
    rot[1] += (mx * .12 - rot[1]) * dt * 2; rot[0] += (-my * .07 - rot[0]) * dt * 2;
    gl.uniform1f(loc.uIntro, intro); gl.uniform1f(loc.uShow, show * show * (3 - 2 * show));
    gl.uniform1f(loc.uFrom, from); gl.uniform1f(loc.uTo, to); gl.uniform1f(loc.uMix, mix); gl.uniform1f(loc.uTime, time); gl.uniform1f(loc.uPortalT, time - portalAt);
    gl.uniform3f(loc.uMouse, mx * visW / 2, my * visH / 2, mStr); v3('uRipple', ripple);
    gl.uniformMatrix4fv(loc.uMV, false, modelView(rot[0], rot[1], CAMZ));
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
  }
  raf = requestAnimationFrame(frame);

  window.SCLLLT_stopScene = () => {
    cancelAnimationFrame(raf);
    buffers.forEach(b => gl.deleteBuffer(b)); gl.deleteTexture(tex); gl.deleteProgram(prog);
    const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
    lost = true; noGL();
  };
}
