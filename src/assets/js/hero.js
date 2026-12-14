// SCLLLT15 home page scene, version 4.
// A field of Latin, Arabic and IPA letters inside the home page's opening screen. On arrival it circles
// in three arms, one for each piece of the SCLLLT mark, and gathers into the mark (the opening, about
// 1.6 s, never in the way). Then it tells its story by itself, a chapter every few seconds: voice ->
// pattern -> story -> meaning / معنى -> many fields -> the mark again. Hovering or tapping a field's
// name ("Language", "Linguistics"...) takes the letters straight to that field's shape.
// Plain WebGL 1 with no library (version 1 shipped three.js, about 490 KB; this file is about 21 KB unminified).
// Each particle carries its place in every shape as an attribute; the vertex shader morphs
// between two neighbouring shapes, so the CPU only sends a handful of numbers per frame.

const root = document.documentElement;
const stageEl = document.querySelector('.stage');
const canvas = stageEl && stageEl.querySelector('canvas');
const hero = document.querySelector('.hero');
const captionEl = document.querySelector('[data-chapter]');
const fieldBtns = [...document.querySelectorAll('[data-shape]')];
// the chapters: a shape (see stagePos below), the line under the fields, and the field it belongs to
const CHAPTERS = [
  { s: 0, line: 'Where ideas <em>become</em> language.' },
  { s: 2, key: 'language', line: 'Language gives an idea a <em>voice</em>.' },
  { s: 3, key: 'linguistics', line: 'Linguistics finds its <em>pattern</em>.' },
  { s: 4, key: 'literature', line: 'Literature makes it a <em>story</em>.' },
  { s: 5, key: 'translation', line: 'Translation carries <em>meaning</em> across&hellip;' },
  { s: 6, key: 'translation', line: '&hellip;into <span lang="ar" dir="rtl">معنى</span>.' },
  { s: 7, key: 'education', line: 'Many fields. <em>One conversation.</em>' }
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
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
// view (camera 12 units back) x rotateX x rotateY, the same order three.js used for the points
function modelView(rx, ry, camZ) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
  const R = mul(new Float32Array([1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]),
                new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]));
  R[14] -= camZ;
  return R;
}

const VERT = `
precision highp float;
uniform mat4 uMV, uP;
uniform float uTime, uFrom, uTo, uMix, uDpr, uSize, uIntro, uShow, uDim;
uniform vec2 uView;
uniform vec3 uMouse, uRipple, uLogoA, uLogoB, uTree, uBook, uEn, uAr, uBox;
attribute vec4 aLogo, aRand;
attribute vec3 aTree, aBook, aEn, aAr, aNeb;
attribute float aGlyph;
varying vec3 vColor; varying float vAlpha, vGlyph, vBig;
vec3 place(vec3 p, vec3 t){ return vec3(p.xy * t.z + t.xy, p.z * t.z); }
// the opening: three arms circling the edges of the screen, one for each piece of the mark
// (aLogo.w says which piece a letter belongs to), leaving the middle clear for the words
vec3 galaxy(){
  float arm = aLogo.w;
  float rn = .62 + .55 * pow(aRand.y, .8);
  float ang = arm * 2.0944 + rn * 3.1 - uTime * (.16 + .2 / rn) + (aRand.z - .5) * .5;
  vec2 xy = vec2(cos(ang), sin(ang)) * rn * vec2(uView.x * .5, uView.y * .46);
  xy += (vec2(aRand.z, aRand.w) - .5) * .5 * rn;
  return vec3(xy, (aRand.x - .5) * 2.);
}
vec3 stagePos(int s){
  float t = uTime;
  if (s <= 0) return place(aLogo.xyz, uLogoA);
  if (s == 1) {                                     // unspoken: a slow cloud
    vec3 q = aNeb; float c = cos(t*.05), n = sin(t*.05);
    q.xz = mat2(c, -n, n, c) * q.xz;
    return q * vec3(uView.x * .6, uView.y * .62, 4.);
  }
  if (s == 2) {                                     // voice: thirty strands of a sound wave
    float x = (aRand.x * 2. - 1.) * uBox.z * .62;              // inside the shapes' box (uBox: centre x, y and width)
    float ln = floor(aRand.y * 30.);
    float xq = x / (uBox.z * .28); float env = exp(-xq * xq);   // squared by hand: pow() of a negative is undefined in GLSL
    float y = sin(x * 1.6 - t * 1.3 + ln * .1) * uView.y * .11 * env
            + sin(x * 3.4 + t * .9 + ln * .05) * .07 * env
            + (ln - 15.) * .011 * (1. + env * 2.5);
    return vec3(x + uBox.x, y + uBox.y, (aRand.z - .5) * .5);
  }
  if (s == 3) return place(aTree, uTree);           // structure: a syntax tree
  if (s == 4) return place(aBook, uBook);           // story: an open book
  if (s == 5) return place(aEn, uEn);               // meaning
  if (s == 6) return place(aAr, uAr);               // معنى
  if (s == 7) {                                     // five fields, circling
    float c = floor(aRand.z * 5.);
    float R = min(uBox.z * .32, uView.y * .22);
    float ang = c * 1.2566 + t * .12;
    vec2 ctr = vec2(cos(ang), sin(ang)) * R;
    float a2 = aRand.x * 6.2832 + t * (.35 + aRand.y * .5);
    float r2 = R * .36 * sqrt(aRand.y);
    return vec3(ctr + vec2(cos(a2), sin(a2)) * r2 + uBox.xy, (aRand.w - .5) * .8);
  }
  return place(aLogo.xyz, uLogoB);                  // SCLLLT15
}
void main(){
  // from one chapter's shape to any other: each particle leaves at its own moment
  int s0 = int(uFrom + .5), s1 = int(uTo + .5);
  float e = clamp((uMix - aRand.w * .45) / .55, 0., 1.);
  e = e * e * (3. - 2. * e);
  vec3 p = mix(stagePos(s0), stagePos(s1), e);
  p += aNeb * sin(e * 3.14159) * vec3(1.1, 1.1, 2.2);    // arc out and back between shapes
  float w0 = 1. - e, w1 = e;
  float nebW = (s0 == 1 ? w0 : 0.) + (s1 == 1 ? w1 : 0.);
  p += vec3(sin(uTime * .6 + aRand.x * 40.), cos(uTime * .5 + aRand.y * 40.), sin(uTime * .4 + aRand.z * 40.)) * (.018 + nebW * .09);
  vec2 dm = p.xy - uMouse.xy; float rm = length(dm);    // the pointer pushes letters aside
  p.xy += normalize(dm + 1e-4) * exp(-rm * rm / .5) * .75 * uMouse.z;
  float age = uTime - uRipple.z; vec2 dr = p.xy - uRipple.xy; float rr = length(dr);
  float rq = rr - age * 3.2; float band = exp(-rq * rq * 6.) * exp(-age * 1.1);   // a tap sends a ring
  p.xy += normalize(dr + 1e-4) * band * .35; p.z += band * .9;
  float eI = clamp((uIntro - aRand.w * .4) / .6, 0., 1.);            // gather from the arms, each letter at its own moment
  eI = eI * eI * (3. - 2. * eI);
  p = mix(galaxy(), p, eI) + aNeb * sin(eI * 3.14159) * vec3(.9, .9, 1.6);
  vec4 mv = uMV * vec4(p, 1.);
  gl_Position = uP * mv;
  vBig = step(.9, aRand.w);
  float size = uSize * (.55 + aRand.y * .8) * mix(1., 3.4, vBig);
  gl_PointSize = size * uDpr * (12. / max(.5, -mv.z));
  vGlyph = aGlyph;
  vec3 sky = vec3(.565, .745, .875), white = vec3(.93, .96, 1.), mid = vec3(.36, .58, .78);
  vec3 col = mix(sky, white, aRand.y * aRand.y);
  col = mix(col, mid, step(.82, aRand.x) * .6);
  vec3 lc = aLogo.w < .5 ? white : aLogo.w < 1.5 ? sky : mid * 1.15;
  float logoW = (s0 == 0 || s0 == 8 ? w0 : 0.) + (s1 == 0 || s1 == 8 ? w1 : 0.);
  vColor = mix(col, lc, logoW);
  float arW = (s0 == 6 ? w0 : 0.) + (s1 == 6 ? w1 : 0.);
  vColor = mix(vColor, vec3(.86, .72, .32), arW * .55);   // the Arabic word glows a little gold
  vAlpha = (.78 - nebW * .38) * mix(.5 * uShow, 1., eI) * mix(1., .9, vBig) * mix(1., uDim, logoW);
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
  gl_FragColor = vec4(vColor * a, a);   // premultiplied, added on top: letters glow where they crowd
}`;

async function start() {
  // ---------- context ----------
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]shot/.test(location.search) });
  if (!gl) throw new Error('no webgl');
  const small = innerWidth < 760;
  const cores = navigator.hardwareConcurrency || 4;
  const N = small ? 6000 : cores >= 8 ? 15000 : 10000;
  const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);

  // ---------- fonts for the canvas samplers (faces come from site.css) ----------
  await Promise.all([
    document.fonts.load('600 100px "Google Sans"', 'Sabcəŋ'),
    document.fonts.load('italic 600 100px "Google Sans"', 'meaning'),
    document.fonts.load('600 100px "Readex Pro"', 'معنى')
  ]).catch(() => {});

  // ---------- glyph atlas: 8 x 8 cells of 64 px ----------
  const GLYPHS = [...'abcdefghiklmnoprstuwy', ...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي', ...'əðŋæɔɛ&']; // IPA letters that Google Sans draws
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 512;
  const ag = atlas.getContext('2d');
  ag.fillStyle = '#fff'; ag.textAlign = 'center'; ag.textBaseline = 'middle';
  GLYPHS.forEach((ch, i) => {
    const x = (i % 8) * 64 + 32, y = Math.floor(i / 8) * 64 + 34;
    ag.font = /[؀-ۿ]/.test(ch) ? '600 44px "Readex Pro", "Noto Sans Arabic", sans-serif' : '600 44px "Google Sans", sans-serif';
    ag.fillText(ch, x, y);
  });

  // ---------- shape samplers: draw on a 2D canvas, keep the filled pixels, normalise to height 1 ----------
  function raster(w, h, draw, step = 2) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    draw(g, w, h);
    const d = g.getImageData(0, 0, w, h).data, pts = [];
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
      const k = (y * w + x) * 4;
      if (d[k + 3] > 140) {
        pts.push(x, y, d[k]);
        if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (!pts.length) throw new Error('empty shape');
    const H = Math.max(1, maxY - minY);
    return { pts, aspect: (maxX - minX) / H, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, H };
  }
  function fillAttr(shape, size, withPart) {
    const a = new Float32Array(N * size), { pts, cx, cy, H } = shape, n = pts.length / 3;
    for (let i = 0; i < N; i++) {
      const j = (Math.random() * n | 0) * 3;
      a[i * size] = (pts[j] - cx) / H + (Math.random() - .5) * .004;
      a[i * size + 1] = -(pts[j + 1] - cy) / H + (Math.random() - .5) * .004;
      a[i * size + 2] = (Math.random() - .5) * .12;
      if (withPart) a[i * size + 3] = pts[j + 2] > 200 ? 0 : pts[j + 2] > 130 ? 1 : 2;
    }
    return a;
  }
  const logo = raster(568, 688, g => {
    g.scale(2, 2);
    g.fillStyle = 'rgb(170,170,170)'; g.fill(new Path2D('M16,91 A166,166 0 0 1 182,257 L16,257 Z'));
    g.fillStyle = 'rgb(85,85,85)'; g.fill(new Path2D('M100,257 L182,257 A82,83 0 0 1 100,340 Z'));
    g.fillStyle = 'rgb(255,255,255)'; g.fill(new Path2D('M108,90 L189,16 L268,90 Q204,149 180,212 Q168,139 108,90 Z'));
  });
  const tree = raster(1100, 600, g => {
    const S = [550, 60], NP = [270, 200], VP = [830, 200], D = [140, 350], Nn = [400, 350], V = [700, 350], NP2 = [960, 350];
    g.lineWidth = 5;
    const ln = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1] + 34); g.lineTo(b[0], b[1] - 34); g.stroke(); };
    [[S, NP], [S, VP], [NP, D], [NP, Nn], [VP, V], [VP, NP2]].forEach(([a, b]) => ln(a, b));
    g.setLineDash([4, 10]);
    [[D, [140, 500]], [Nn, [400, 500]], [V, [700, 500]], [NP2, [960, 500]]].forEach(([a, b]) => ln(a, b));
    g.setLineDash([]);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 54px "Google Sans", sans-serif';
    [['S', S], ['NP', NP], ['VP', VP], ['Det', D], ['N', Nn], ['V', V], ['NP', NP2]].forEach(([t, p]) => g.fillText(t, p[0], p[1]));
    g.font = 'italic 600 50px "Google Sans", sans-serif';
    [['an', 140], ['idea', 400], ['finds', 700], ['language', 960]].forEach(([t, x]) => g.fillText(t, x, 548));
  });
  const book = raster(1100, 640, g => {
    const page = s => {
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(550, 120); g.bezierCurveTo(550 - s * 150, 60, 550 - s * 330, 70, 550 - s * 480, 110);
      g.lineTo(550 - s * 480, 560); g.bezierCurveTo(550 - s * 330, 520, 550 - s * 150, 510, 550, 580); g.closePath(); g.stroke();
      for (let r = 0; r < 9; r++) {                 // lines of text, a heading on top
        const y = 170 + r * 42, inset = r === 0 ? 120 : 70, len = r === 8 ? 180 : 320 - (r % 3) * 30;
        g.beginPath(); g.lineWidth = r === 0 ? 12 : 6;
        const x0 = 550 - s * (len + inset), x1 = 550 - s * inset;
        g.moveTo(Math.min(x0, x1), y); g.lineTo(Math.max(x0, x1), y); g.stroke();
      }
    };
    page(1); page(-1);
    g.lineWidth = 7; g.beginPath(); g.moveTo(550, 120); g.lineTo(550, 580); g.stroke();
  });
  const en = raster(1400, 420, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 600 300px "Google Sans", sans-serif'; g.fillText('meaning', 700, 200);
  });
  const ar = raster(1100, 560, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.font = '600 380px "Readex Pro", "Noto Sans Arabic", sans-serif'; g.fillText('معنى', 550, 250);
  });

  // ---------- program ----------
  function shader(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  gl.useProgram(prog);

  // ---------- per-particle attributes ----------
  const rand = new Float32Array(N * 4), neb = new Float32Array(N * 3), glyph = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 4; k++) rand[i * 4 + k] = Math.random();
    const u = Math.random(), v = Math.random(), r = Math.cbrt(Math.random());
    const th = u * Math.PI * 2, ph = Math.acos(2 * v - 1);
    neb[i * 3] = r * Math.sin(ph) * Math.cos(th); neb[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th); neb[i * 3 + 2] = r * Math.cos(ph);
    glyph[i] = Math.random() * GLYPHS.length | 0;
  }
  const buffers = [];
  function attr(name, data, size) {
    const loc = gl.getAttribLocation(prog, name);
    if (loc < 0) return;
    const b = gl.createBuffer(); buffers.push(b);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }
  attr('aLogo', fillAttr(logo, 4, true), 4);
  attr('aTree', fillAttr(tree, 3), 3);
  attr('aBook', fillAttr(book, 3), 3);
  attr('aEn', fillAttr(en, 3), 3);
  attr('aAr', fillAttr(ar, 3), 3);
  attr('aNeb', neb, 3);
  attr('aRand', rand, 4);
  attr('aGlyph', glyph, 1);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const loc = {};
  ['uMV', 'uP', 'uTime', 'uFrom', 'uTo', 'uMix', 'uDpr', 'uSize', 'uIntro', 'uShow', 'uDim', 'uView', 'uMouse', 'uRipple',
   'uLogoA', 'uLogoB', 'uTree', 'uBook', 'uEn', 'uAr', 'uBox', 'uAtlas'].forEach(n => { loc[n] = gl.getUniformLocation(prog, n); });
  gl.uniform1i(loc.uAtlas, 0);
  gl.uniform1f(loc.uDpr, dpr);
  gl.uniform1f(loc.uSize, small ? 2.3 : 2.6);
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);          // additive
  gl.clearColor(0, 0, 0, 0);

  // ---------- layout ----------
  const FOV = 35, CAMZ = 12;
  let visW = 10, visH = 6, portrait = false, proj;
  const v3 = (n, a) => gl.uniform3f(loc[n], a[0], a[1], a[2]);
  const fit = (shape, boxW, boxH, x, y) => [x, y, Math.min(boxW / shape.aspect, boxH)];
  function layout() {
    // the scene fills the opening screen, which can be taller than the window on a phone
    const w = stageEl.clientWidth || innerWidth, h = stageEl.clientHeight || innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    proj = perspective(FOV, w / h, .1, 100);
    gl.uniformMatrix4fv(loc.uP, false, proj);
    visH = 2 * CAMZ * Math.tan(FOV * Math.PI / 360);
    visW = visH * w / h;
    portrait = w < 820 || w / h < 1.05;
    gl.uniform2f(loc.uView, visW, visH);
    // landscape: every shape sits in the right half, beside the words; portrait: in the top third, above them
    const bx = portrait ? 0 : visW * .28, by = portrait ? visH * .27 : -visH * .02;
    const bw = portrait ? visW * .86 : Math.min(visW * .38, 10.5), bh = visH * (portrait ? .24 : .5);
    v3('uLogoA', portrait ? [0, visH * .28, Math.min(visH * .2, visW * .42)] : [visW * .3, -visH * .02, Math.min(visH * .56, visW * .3)]);
    gl.uniform1f(loc.uDim, portrait ? .6 : 1);
    v3('uLogoB', portrait ? [0, visH * .28, Math.min(visH * .2, visW * .42)] : [visW * .3, -visH * .02, Math.min(visH * .56, visW * .3)]);
    v3('uTree', fit(tree, bw, bh, bx, by));
    v3('uBook', fit(book, bw, bh, bx, by));
    v3('uEn', fit(en, bw, bh * .55, bx, by));
    v3('uAr', fit(ar, bw, bh * .7, bx, by));
    shapeOffset = [bx, by]; v3('uBox', [bx, by, bw]);
  }

  // ---------- chapters: the scene tells its own story; the fields' names take it anywhere ----------
  let shapeOffset = [0, 0], from = 0, to = 0, mix = 1, chap = 0, nextAt = 3.8, held = 0, running = true;
  function go(i, byHand) {
    if (i === chap && mix >= 1) return;
    const c = CHAPTERS[i];
    from = mix < .5 ? from : to; to = c.s; mix = 0; chap = i;
    nextAt = time + (byHand ? 9 : 5.2); held = byHand ? time + 9 : 0;
    if (captionEl) { captionEl.classList.add('swap'); setTimeout(() => { captionEl.innerHTML = c.line; captionEl.classList.remove('swap'); }, 260); }
    fieldBtns.forEach(b => b.setAttribute('aria-pressed', String(!!c.key && b.dataset.shape === c.key)));
  }
  fieldBtns.forEach(b => {
    const jump = () => { const i = CHAPTERS.findIndex(c => c.key === b.dataset.shape); if (i >= 0) go(i, true); };
    b.addEventListener('pointerenter', jump); b.addEventListener('focus', jump); b.addEventListener('click', jump);
  });
  // only while the opening screen is on view
  if (hero && 'IntersectionObserver' in window) new IntersectionObserver(es => { running = es[0].isIntersecting; }, { threshold: .02 }).observe(hero);

  // ---------- pointer ----------
  let mx = 0, my = 0, mStr = 0, lastMove = 0, rot = [0, 0], time = 0;
  const ripple = [0, 0, -99];
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;          // on phones a finger scrolls; it shouldn't shove letters
    const r = stageEl.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width) * 2 - 1; my = -((e.clientY - r.top) / r.height) * 2 + 1; lastMove = performance.now();
  }, { passive: true });
  addEventListener('pointerdown', e => {
    if (e.target.closest('a,button,input,textarea,select,label,summary')) return;
    const r = stageEl.getBoundingClientRect(); if (e.clientY > r.bottom) return;
    ripple[0] = ((e.clientX - r.left) / r.width * 2 - 1) * visW / 2;
    ripple[1] = (-((e.clientY - r.top) / r.height) * 2 + 1) * visH / 2;
    ripple[2] = time;
  }, { passive: true });

  let resizeT = 0;
  // Phones change the window height whenever the address bar slides in or out while scrolling.
  // Re-laying out the scene then would make the letters jump, so height-only changes under 20%
  // are left to the browser's stretch; real rotations and width changes still lay out again.
  let laidW = innerWidth, laidH = innerHeight;
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      if (innerWidth === laidW && Math.abs(innerHeight - laidH) / laidH < .2) return;
      laidW = innerWidth; laidH = innerHeight; layout();
    }, 120);
  });
  layout();
  // the opening screen changes height as fonts arrive and on rotation: lay the scene out again
  if ('ResizeObserver' in window) { let lw = 0, lh = 0; new ResizeObserver(() => { const w = stageEl.clientWidth, h = stageEl.clientHeight; if (Math.abs(w - lw) > 2 || Math.abs(h - lh) / Math.max(1, lh) > .2) { lw = w; lh = h; layout(); } }).observe(stageEl); }
  root.classList.add('gl-on');
  if (/[?&]debug/.test(location.search)) window.__hero = { gl, N, go, get chapter() { return chap; } };

  // ---------- loop ----------
  const t0 = performance.now();
  let prev = t0, raf = 0, intro = 0, show = 0, lost = false;
  // The splash (home.js) says when the arms appear and when they gather; with no splash both start at once.
  let showOn = !root.classList.contains('splashing'), gatherOn = showOn;
  addEventListener('sclllt:swirl', () => { showOn = true; });
  addEventListener('sclllt:gather', () => { showOn = gatherOn = true; });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); noGL(); });
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (lost || document.hidden || !running) { prev = now; return; }
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (!root.classList.contains('splashing')) showOn = gatherOn = true;   // also covers the 4-second safety net
    if (showOn) show = Math.min(1, show + dt * .7);
    if (gatherOn) intro = Math.min(1, intro + dt * .62);
    time = (now - t0) / 1000;
    if (intro >= 1 && time > nextAt) go((chap + 1) % CHAPTERS.length, false);
    mix = Math.min(1, mix + dt * .55);
    const moving = now - lastMove < 1200 ? 1 : 0;
    mStr += (moving - mStr) * Math.min(1, dt * 3);
    rot[1] += (mx * .12 - rot[1]) * dt * 2;
    rot[0] += (-my * .07 - rot[0]) * dt * 2;
    gl.uniform1f(loc.uIntro, intro);
    gl.uniform1f(loc.uShow, show * show * (3 - 2 * show));
    gl.uniform1f(loc.uFrom, from); gl.uniform1f(loc.uTo, to); gl.uniform1f(loc.uMix, mix);
    gl.uniform1f(loc.uTime, time);
    gl.uniform3f(loc.uMouse, mx * visW / 2, my * visH / 2, mStr);
    v3('uRipple', ripple);
    gl.uniformMatrix4fv(loc.uMV, false, modelView(rot[0], rot[1], CAMZ));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, N);
  }
  raf = requestAnimationFrame(frame);

  // Pause button (WCAG 2.2.2): stops the scene and shows the still version.
  window.SCLLLT_stopScene = () => {
    cancelAnimationFrame(raf);
    buffers.forEach(b => gl.deleteBuffer(b)); gl.deleteTexture(tex); gl.deleteProgram(prog);
    const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
    lost = true; noGL();
  };
}
