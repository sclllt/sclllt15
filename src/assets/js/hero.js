// SCLLLT15 home page scene, version 5.
// Thousands of letters (Latin, Arabic and IPA) on the opening screen. While the page arrives they circle in
// three arms and gather into the SCLLLT mark. Then they tell the day, in three dimensions, a chapter every
// few seconds: the SQU clock tower turning in the light, a lecture hall with its rows of listeners facing
// the screen, an open book turning a page, "language" becoming لغة, an eight-point khatam medallion, the
// fifteen of SCLLLT15, and the mark again. The pointer pushes letters aside; a tap sends a ring through them.
// Plain WebGL 1, no library. Each particle carries its place in every shape as an attribute, and the
// vertex shader morphs between two shapes, so the CPU sends only a handful of numbers per frame.

const root = document.documentElement;
const stageEl = document.querySelector('.stage');
const canvas = stageEl && stageEl.querySelector('canvas');
const hero = document.querySelector('.hero');
// the chapters: a shape (see stagePos) and how long it holds, in seconds
const CHAPTERS = [
  { s: 0, hold: 3.6 },   // the mark
  { s: 1, hold: 6.5 },   // the clock tower
  { s: 2, hold: 6 },     // the lecture hall
  { s: 3, hold: 6 },     // the book
  { s: 4, hold: 3.4 },   // language
  { s: 5, hold: 3.8 },   // لغة
  { s: 6, hold: 5.5 },   // the khatam medallion
  { s: 7, hold: 3.6 }    // 15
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
uniform float uTime, uFrom, uTo, uMix, uDpr, uSize, uIntro, uShow, uDim;
uniform vec2 uView;
uniform vec3 uMouse, uRipple, uLogo, uTower, uBook, uEn, uAr, uStar, uNum, uBox;
attribute vec4 aLogo, aRand, aTower;
attribute vec3 aBook, aEn, aAr, aStar, aNum, aNeb;
attribute float aGlyph;
varying vec3 vColor; varying float vAlpha, vGlyph, vBig;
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
// the book: two pages with lines of text, and one page that keeps turning over the spine
vec3 book(){
  vec3 p = aBook;
  p.z += -.18 * (1. - min(1., abs(p.x) / .9)) ;          // pages curve down into the spine
  if (aRand.x < .2) {
    float ph = fract(uTime * .16 + .15), th = 3.14159 * smoothstep(.12, .62, ph);
    float u = .05 + aRand.y * .82, v = (aRand.z - .5) * .78;
    p = vec3(cos(th) * u, v, sin(th) * u * .85 + .02);
  }
  p = rotX(rotY(p, sin(uTime * .3) * .25), -.22);
  return place(p, uBook);
}
vec3 stagePos(int s){
  float t = uTime;
  if (s == 1) return place(rotY(aTower.xyz, t * .42), uTower);
  if (s == 2) return hall();
  if (s == 3) return book();
  if (s == 4) return place(aEn, uEn);
  if (s == 5) return place(aAr, uAr);
  if (s == 6) return place(rotX(rotY(aStar, t * .55), .35 + sin(t * .4) * .2), uStar);
  if (s == 7) return place(rotY(aNum, sin(t * .5) * .35), uNum);
  return place(aLogo.xyz, uLogo);
}
float W(int s, int s0, int s1, float w0, float w1){ return (s0 == s ? w0 : 0.) + (s1 == s ? w1 : 0.); }
void main(){
  int s0 = int(uFrom + .5), s1 = int(uTo + .5);
  float e = clamp((uMix - aRand.w * .45) / .55, 0., 1.);
  e = e * e * (3. - 2. * e);
  vec3 p = mix(stagePos(s0), stagePos(s1), e);
  p += aNeb * sin(e * 3.14159) * vec3(1.2, 1.2, 2.4);                   // arc out and back between shapes
  float w0 = 1. - e, w1 = e;
  p += vec3(sin(uTime * .6 + aRand.x * 40.), cos(uTime * .5 + aRand.y * 40.), sin(uTime * .4 + aRand.z * 40.)) * .016;
  vec2 dm = p.xy - uMouse.xy; float rm = length(dm);
  p.xy += normalize(dm + 1e-4) * exp(-rm * rm / .5) * .75 * uMouse.z;
  float age = uTime - uRipple.z; vec2 dr = p.xy - uRipple.xy; float rr = length(dr);
  float rq = rr - age * 3.2; float band = exp(-rq * rq * 6.) * exp(-age * 1.1);
  p.xy += normalize(dr + 1e-4) * band * .35; p.z += band * .9;
  float eI = clamp((uIntro - aRand.w * .4) / .6, 0., 1.); eI = eI * eI * (3. - 2. * eI);
  p = mix(galaxy(), p, eI) + aNeb * sin(eI * 3.14159) * vec3(.9, .9, 1.6);
  vec4 mv = uMV * vec4(p, 1.);
  gl_Position = uP * mv;
  vBig = step(.9, aRand.w);
  float size = uSize * (.55 + aRand.y * .8) * mix(1., 3.4, vBig);
  gl_PointSize = size * uDpr * (12. / max(.5, -mv.z));
  vGlyph = aGlyph;
  // colour: sky and white letters; gold where the shape says so (the clock and the dome, the screen,
  // the khatam's lines, the Arabic word), the mark in its own three blues
  vec3 sky = vec3(.565, .745, .875), white = vec3(.93, .96, 1.), mid = vec3(.36, .58, .78), gold = vec3(.9, .74, .34);
  vec3 col = mix(sky, white, aRand.y * aRand.y); col = mix(col, mid, step(.82, aRand.x) * .6);
  float wl = W(0, s0, s1, w0, w1);
  vec3 lc = aLogo.w < .5 ? white : aLogo.w < 1.5 ? sky : mid * 1.15;
  col = mix(col, lc, wl);
  col = mix(col, gold, W(1, s0, s1, w0, w1) * aTower.w * .9);
  col = mix(col, mix(white, gold, .55), W(2, s0, s1, w0, w1) * step(.9, aRand.w));
  col = mix(col, gold, W(5, s0, s1, w0, w1) * .6 + W(6, s0, s1, w0, w1) * .55);
  col = mix(col, mix(sky, gold, clamp(aNum.y + .5, 0., 1.)), W(7, s0, s1, w0, w1) * .7);
  vColor = col;
  // shapes seen from the side: the far half dims, which makes them read as solid
  float depthDim = 1. - .45 * clamp(-mv.z - 12., -1., 1.) * .5;
  vAlpha = .8 * mix(.5 * uShow, 1., eI) * mix(1., .9, vBig) * mix(1., uDim, wl) * depthDim;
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
  if (gl.getParameter(gl.MAX_VERTEX_ATTRIBS) < 10) throw new Error('too few vertex attributes');
  const small = innerWidth < 760;
  const cores = navigator.hardwareConcurrency || 4;
  const N = small ? 7000 : cores >= 8 ? 16000 : 11000;
  const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);

  await Promise.all([
    document.fonts.load('700 100px "Noto Sans"', 'Sabc15'),
    document.fonts.load('italic 600 100px "Noto Sans"', 'language'),
    document.fonts.load('700 100px "Noto Sans Arabic"', 'لغة')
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
      a[i * size] = (pts[j] - cx) / H + (Math.random() - .5) * .004;
      a[i * size + 1] = -(pts[j + 1] - cy) / H + (Math.random() - .5) * .004;
      a[i * size + 2] = (Math.random() - .5) * depth;
      if (part) a[i * size + 3] = part(pts[j + 2], pts[j + 3]);
    }
    return a;
  }
  // a solid of revolution from a silhouette: each row's width is the radius; points sit on the surface
  function revolve(shape) {
    const a = new Float32Array(N * 4), { pts, cx, cy, H } = shape, n = pts.length / 4, rows = new Map();
    for (let j = 0; j < pts.length; j += 4) { const y = pts[j + 1], r = rows.get(y) || [1e9, -1e9]; r[0] = Math.min(r[0], pts[j]); r[1] = Math.max(r[1], pts[j]); rows.set(y, r); }
    for (let i = 0; i < N; i++) {
      const j = (Math.random() * n | 0) * 4, x = pts[j], y = pts[j + 1], r = rows.get(y), mid = (r[0] + r[1]) / 2, hw = Math.max(1, (r[1] - r[0]) / 2);
      const dx = x - mid, surf = Math.random() < .82, zz = Math.sqrt(Math.max(0, hw * hw - dx * dx)) * (surf ? 1 : Math.random());
      const gold = pts[j + 3] < 200;
      a[i * 4] = (x - cx) / H; a[i * 4 + 1] = -(y - cy) / H;
      a[i * 4 + 2] = (gold ? 1 : Math.random() < .5 ? 1 : -1) * zz / H;   // the clock faces look out to the front
      a[i * 4 + 3] = gold ? 1 : 0;
    }
    return a;
  }

  const logo = raster(568, 688, g => {
    g.scale(2, 2);
    g.fillStyle = 'rgb(170,170,170)'; g.fill(new Path2D('M16,91 A166,166 0 0 1 182,257 L16,257 Z'));
    g.fillStyle = 'rgb(85,85,85)'; g.fill(new Path2D('M100,257 L182,257 A82,83 0 0 1 100,340 Z'));
    g.fillStyle = 'rgb(255,255,255)'; g.fill(new Path2D('M108,90 L189,16 L268,90 Q204,149 180,212 Q168,139 108,90 Z'));
  });
  // the SQU clock tower: a flared base on its plinth, the shaft with its tall pointed window, the clock
  // stage, the cornice, the drum and the latticed dome with its finial. Gold parts are drawn orange.
  const tower = raster(600, 1200, g => {
    const W2 = 300, body = '#fff', gold = 'rgb(255,150,0)';
    g.fillStyle = body;
    g.beginPath(); g.ellipse(W2, 1150, 230, 26, 0, 0, Math.PI * 2); g.fill();                     // the plinth
    g.beginPath(); g.moveTo(W2 - 200, 1135); g.bezierCurveTo(W2 - 120, 1040, W2 - 80, 820, W2 - 70, 560); // the flared legs
    g.lineTo(W2 + 70, 560); g.bezierCurveTo(W2 + 80, 820, W2 + 120, 1040, W2 + 200, 1135); g.closePath(); g.fill();
    g.fillRect(W2 - 72, 330, 144, 240);                                                         // the clock stage
    g.fillRect(W2 - 92, 310, 184, 26);                                                          // the cornice
    g.fillRect(W2 - 46, 260, 92, 52);                                                           // the drum
    g.fillStyle = gold;
    g.beginPath(); g.ellipse(W2, 262, 58, 70, 0, Math.PI, 0); g.fill();                          // the dome
    g.fillRect(W2 - 3, 150, 6, 50); g.beginPath(); g.arc(W2, 150, 7, 0, Math.PI * 2); g.fill();  // the finial
    g.beginPath(); g.arc(W2, 420, 44, 0, Math.PI * 2); g.fill();                                 // the clock face
    g.fillStyle = body; g.beginPath(); g.arc(W2, 420, 33, 0, Math.PI * 2); g.fill();
    g.fillStyle = gold; g.fillRect(W2 - 3, 392, 6, 30); g.fillRect(W2, 417, 24, 6);             // its hands
    g.beginPath(); g.moveTo(W2 - 30, 960); g.lineTo(W2 - 30, 680); g.quadraticCurveTo(W2, 600, W2 + 30, 680); g.lineTo(W2 + 30, 960); g.closePath(); g.fill(); // the window
  }, 2);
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
  const ar = raster(1000, 600, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = '700 400px "Noto Sans Arabic", sans-serif'; g.fillText('لغة', 500, 270); });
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
  attr('aTower', revolve(tower), 4);
  attr('aBook', fillAttr(book, 3, .05), 3);
  attr('aEn', fillAttr(en, 3), 3);
  attr('aAr', fillAttr(ar, 3), 3);
  attr('aStar', fillAttr(star, 3, .06), 3);
  attr('aNum', fillAttr(num, 3, .3), 3);
  attr('aNeb', neb, 3);
  attr('aRand', rand, 4);
  attr('aGlyph', glyph, 1);

  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const loc = {};
  ['uMV', 'uP', 'uTime', 'uFrom', 'uTo', 'uMix', 'uDpr', 'uSize', 'uIntro', 'uShow', 'uDim', 'uView', 'uMouse', 'uRipple',
   'uLogo', 'uTower', 'uBook', 'uEn', 'uAr', 'uStar', 'uNum', 'uBox', 'uAtlas'].forEach(n => { loc[n] = gl.getUniformLocation(prog, n); });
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
    const bx = portrait ? 0 : visW * .27, by = portrait ? visH * .3 : visH * .02;
    const bw = portrait ? visW * .66 : Math.min(visW * .3, 8.5), bh = visH * (portrait ? .19 : .38);
    v3('uLogo', portrait ? [0, visH * .3, Math.min(visH * .18, visW * .4)] : [bx, by, Math.min(visH * .5, visW * .28)]);
    gl.uniform1f(loc.uDim, portrait ? .6 : 1);
    v3('uTower', [bx, by - (portrait ? 0 : visH * .02), bh * (portrait ? 1.15 : 1.25)]);
    v3('uBook', fit(book, bw, bh, bx, by));
    v3('uEn', fit(en, bw, bh * .5, bx, by));
    v3('uAr', fit(ar, bw * .8, bh * .75, bx, by));
    v3('uStar', [bx, by, Math.min(bw, bh) * .95]);
    v3('uNum', fit(num, bw, bh * .9, bx, by));
    v3('uBox', [bx, by, Math.min(bw * .42, bh * .72)]);
  }

  // ---------- chapters ----------
  let from = 0, to = 0, mix = 1, chap = 0, nextAt = CHAPTERS[0].hold + 1.2, running = true;
  function go(i) { const c = CHAPTERS[i]; from = mix < .5 ? from : to; to = c.s; mix = 0; chap = i; nextAt = time + c.hold + 1.6; }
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
    gl.uniform1f(loc.uFrom, from); gl.uniform1f(loc.uTo, to); gl.uniform1f(loc.uMix, mix); gl.uniform1f(loc.uTime, time);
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
