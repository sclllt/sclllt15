// Home hero: the scene from the first site, now playing by itself instead of following the scroll.
// A field of Latin, Arabic and IPA letters. During the splash it circles the stage in three arms, one for each
// piece of the SCLLLT mark, then gathers into the mark; after that it moves on its own through the old story:
// the mark -> unspoken -> voice -> pattern -> story -> meaning / معنى -> many fields -> the mark again,
// with the story's line for each shape as a caption.
// Plain WebGL 1 with no library. Each particle carries its place in every shape as an attribute; the vertex
// shader morphs between two shapes, so the CPU only sends a handful of numbers per frame.

const root = document.documentElement;
const stageEl = document.querySelector('.hero .stage');
const canvas = stageEl && stageEl.querySelector('canvas');
const capEl = stageEl && stageEl.querySelector('.stage-cap');

// [shape, caption, seconds at rest, campus photo behind the hero]
const STORY = [
  [0, 'SCLLLT15: where ideas become language.', 3.6, 0],
  [1, 'Every idea begins as a quiet thought.', 1.6, 0],
  [2, 'Give it your voice, and let it be heard.', 3.2, 1],
  [3, 'Find the structure that makes it strong.', 3.4, 1],
  [4, 'Shape it into a story worth telling.', 3.6, 2],
  [5, 'Let its meaning travel further than you.', 2.4, 2],
  [6, 'Carry it across languages and cultures.', 3, 2],
  [7, 'Five fields, one conversation. Join it.', 4, 3]
].map(([shape, caption, hold, photo]) => ({ shape, caption, hold, photo }));
const MORPH = 2.4;   // seconds from one shape to the next

function noGL() {
  root.classList.add('no-gl');
  root.classList.remove('gl-on');
  if (canvas) canvas.hidden = true;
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
uniform float uTime, uA, uB, uMix, uDpr, uSize, uIntro, uShow;
uniform vec2 uView;
uniform vec3 uMouse, uRipple, uLogo, uTree, uBook, uEn, uAr;
attribute vec4 aLogo, aRand;
attribute vec3 aTree, aBook, aEn, aAr, aNeb;
attribute float aGlyph;
varying vec3 vColor; varying float vAlpha, vGlyph, vBig;
vec3 place(vec3 p, vec3 t){ return vec3(p.xy * t.z + t.xy, p.z * t.z); }
// how much of shape k is showing: the shape being left fades as the next one comes
float wt(float k){ return (abs(uA - k) < .5 ? 1. - uMix : 0.) + (abs(uB - k) < .5 ? uMix : 0.); }
// the opening: three arms circling the edges of the stage, one for each piece of the mark
vec3 galaxy(){
  float arm = aLogo.w;
  float rn = .62 + .55 * pow(aRand.y, .8);
  float ang = arm * 2.0944 + rn * 3.1 - uTime * (.16 + .2 / rn) + (aRand.z - .5) * .5;
  vec2 xy = vec2(cos(ang), sin(ang)) * rn * vec2(uView.x * .5, uView.y * .46);
  xy += (vec2(aRand.z, aRand.w) - .5) * .5 * rn;
  return vec3(xy, (aRand.x - .5) * 2.);
}
vec3 stagePos(float s){
  float t = uTime;
  if (s < .5) return place(aLogo.xyz, uLogo);       // the SCLLLT mark
  if (s < 1.5) {                                    // unspoken: a slow cloud
    vec3 q = aNeb; float c = cos(t*.05), n = sin(t*.05);
    q.xz = mat2(c, -n, n, c) * q.xz;
    return q * vec3(uView.x * .5, uView.y * .52, 4.);
  }
  if (s < 2.5) {                                    // voice: thirty strands of a sound wave
    float x = (aRand.x * 2. - 1.) * uView.x * .46;
    float ln = floor(aRand.y * 30.);
    float xq = x / (uView.x * .24); float env = exp(-xq * xq);
    float y = sin(x * 1.3 - t * 1.3 + ln * .1) * uView.y * .14 * env
            + sin(x * 3.2 + t * .9 + ln * .05) * .07 * env
            + (ln - 15.) * .011 * (1. + env * 2.5);
    return vec3(x, y, (aRand.z - .5) * .5);
  }
  if (s < 3.5) return place(aTree, uTree);          // pattern: a syntax tree
  if (s < 4.5) return place(aBook, uBook);          // story: an open book
  if (s < 5.5) return place(aEn, uEn);              // meaning
  if (s < 6.5) return place(aAr, uAr);              // the Arabic for it
  float c = floor(aRand.z * 5.);                    // five fields, circling
  float R = min(uView.x * .27, uView.y * .27);
  float ang = c * 1.2566 + t * .12;
  vec2 ctr = vec2(cos(ang), sin(ang)) * R;
  float a2 = aRand.x * 6.2832 + t * (.35 + aRand.y * .5);
  float r2 = R * .38 * sqrt(aRand.y);
  return vec3(ctr + vec2(cos(a2), sin(a2)) * r2, (aRand.w - .5) * .8);
}
void main(){
  float e = clamp((uMix - aRand.w * .45) / .55, 0., 1.);   // each particle leaves at its own moment
  e = e * e * (3. - 2. * e);
  vec3 p = mix(stagePos(uA), stagePos(uB), e);
  p += aNeb * sin(e * 3.14159) * vec3(1.1, 1.1, 2.2);       // arc out and back between shapes
  float nebW = wt(1.);
  p += vec3(sin(uTime * .6 + aRand.x * 40.), cos(uTime * .5 + aRand.y * 40.), sin(uTime * .4 + aRand.z * 40.)) * (.018 + nebW * .09);
  vec2 dm = p.xy - uMouse.xy; float rm = length(dm);       // the pointer pushes letters aside
  p.xy += normalize(dm + 1e-4) * exp(-rm * rm / .5) * .75 * uMouse.z;
  float age = uTime - uRipple.z; vec2 dr = p.xy - uRipple.xy; float rr = length(dr);
  float rq = rr - age * 3.2; float band = exp(-rq * rq * 6.) * exp(-age * 1.1);   // a tap sends a ring
  p.xy += normalize(dr + 1e-4) * band * .35; p.z += band * .9;
  float eI = clamp((uIntro - aRand.w * .4) / .6, 0., 1.);   // gather from the arms, each letter at its own moment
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
  vColor = mix(col, lc, wt(0.));
  vColor = mix(vColor, sky * 1.1, wt(6.) * .6);
  vAlpha = (.78 - nebW * .38) * mix(.5 * uShow, 1., eI) * mix(1., .9, vBig);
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
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl');
  const small = innerWidth < 760;
  const cores = navigator.hardwareConcurrency || 4;
  const N = small ? 6000 : cores >= 8 ? 15000 : 10000;
  const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);

  // ---------- fonts for the canvas samplers ----------
  await Promise.all([
    document.fonts.load('600 100px "Open Sans"', 'Sabcəŋ'),
    document.fonts.load('400 100px "Rakkas"', 'meaning'),
    document.fonts.load('400 100px "Rakkas"', 'معنى')
  ]).catch(() => {});
  if (root.classList.contains('reduced')) return noGL();
  // The scene prepares while the splash plays: give the browser its frames back between the heavy steps
  // (drawing and reading back each shape, building the particles, compiling the shaders).
  const breathe = () => new Promise(r => 'requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 120 }) : setTimeout(r, 16));

  // ---------- glyph atlas: 8 x 8 cells of 64 px ----------
  const GLYPHS = [...'abcdefghiklmnoprstuwy', ...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي', ...'əðŋæɔɛ&ʃ'];
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 512;
  const ag = atlas.getContext('2d');
  ag.fillStyle = '#fff'; ag.textAlign = 'center'; ag.textBaseline = 'middle';
  GLYPHS.forEach((ch, i) => {
    const x = (i % 8) * 64 + 32, y = Math.floor(i / 8) * 64 + 34;
    ag.font = /[؀-ۿ]/.test(ch) ? '600 44px "Noto Sans Arabic", sans-serif' : '600 44px "Open Sans", sans-serif';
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
  await breathe();
  const tree = raster(1100, 600, g => {
    const S = [550, 60], NP = [270, 200], VP = [830, 200], D = [140, 350], Nn = [400, 350], V = [700, 350], NP2 = [960, 350];
    g.lineWidth = 5;
    const ln = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1] + 34); g.lineTo(b[0], b[1] - 34); g.stroke(); };
    [[S, NP], [S, VP], [NP, D], [NP, Nn], [VP, V], [VP, NP2]].forEach(([a, b]) => ln(a, b));
    g.setLineDash([4, 10]);
    [[D, [140, 500]], [Nn, [400, 500]], [V, [700, 500]], [NP2, [960, 500]]].forEach(([a, b]) => ln(a, b));
    g.setLineDash([]);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 54px "Open Sans", sans-serif';
    [['S', S], ['NP', NP], ['VP', VP], ['Det', D], ['N', Nn], ['V', V], ['NP', NP2]].forEach(([t, p]) => g.fillText(t, p[0], p[1]));
    g.font = '600 50px "Open Sans", sans-serif';
    [['an', 140], ['idea', 400], ['finds', 700], ['language', 960]].forEach(([t, x]) => g.fillText(t, x, 548));
  });
  await breathe();
  const book = raster(1240, 800, g => {
    const C = 620, TOP = 150, BOT = 660, W = 500;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // a page's outline: the top and bottom curve up from the spine and level out towards the edge
    const page = (s, w, dy, lw) => {
      g.lineWidth = lw; g.beginPath();
      g.moveTo(C, TOP + 30 + dy); g.bezierCurveTo(C - s * w * .3, TOP - 30 + dy, C - s * w * .66, TOP - 20 + dy, C - s * w, TOP + dy);
      g.lineTo(C - s * w, BOT + dy);
      g.bezierCurveTo(C - s * w * .66, BOT - 18 + dy, C - s * w * .3, BOT - 26 + dy, C, BOT + 34 + dy);
      g.stroke();
    };
    // where a line of text sits: it dips as it runs into the gutter
    const lineY = (y, x) => y + 22 * Math.pow(1 - Math.min(1, Math.abs(x - C) / W), 3);
    const words = (s, y, x0, x1) => {           // a line of words from x0 to x1 (distances from the spine)
      let x = x0;
      while (x < x1) {
        const len = Math.min(x1 - x, 26 + rnd() * 70);
        g.beginPath();
        for (let k = 0; k <= 6; k++) { const xx = x + len * k / 6, px = C - s * xx; k ? g.lineTo(px, lineY(y, px)) : g.moveTo(px, lineY(y, px)); }
        g.stroke();
        x += len + 16;
      }
    };
    g.lineCap = 'round';
    for (const s of [1, -1]) {
      page(s, W + 26, 16, 4);                   // the cover, just larger than the pages
      for (let k = 3; k >= 1; k--) page(s, W - k * 7, k * 5, 2);   // the page block's thickness
      page(s, W, 0, 6);                         // the open pages
    }
    // the gutter: the spine and the soft fold either side of it
    g.lineWidth = 6; g.beginPath(); g.moveTo(C, TOP + 30); g.lineTo(C, BOT + 34); g.stroke();
    g.lineWidth = 2;
    for (const d of [-22, 22]) { g.beginPath(); g.moveTo(C + d, TOP + 40); g.quadraticCurveTo(C + d * 1.3, (TOP + BOT) / 2, C + d, BOT + 22); g.stroke(); }
    // the left page: a drop capital, then paragraphs
    g.save(); g.font = '400 150px "Rakkas", serif'; g.textBaseline = 'alphabetic'; g.fillText('W', C - 450, TOP + 160); g.restore();
    g.lineWidth = 7;
    for (let r = 0; r < 12; r++) {
      const y = TOP + 52 + r * 38, end = r === 5 || r === 11 ? 190 + rnd() * 80 : 440;
      if (r === 6) continue;                    // a paragraph break
      words(1, y, 70, r < 3 ? 300 : end);
    }
    // the right page: a heading, an ornament, the text
    g.lineWidth = 12; words(-1, TOP + 56, 170, 380);
    g.lineWidth = 4; g.beginPath();
    const ox = C + 275, oy = lineY(TOP + 104, C + 275);
    g.moveTo(ox - 60, oy); g.lineTo(ox - 16, oy); g.moveTo(ox + 16, oy); g.lineTo(ox + 60, oy); g.stroke();
    g.beginPath(); g.moveTo(ox, oy - 11); g.lineTo(ox + 11, oy); g.lineTo(ox, oy + 11); g.lineTo(ox - 11, oy); g.closePath(); g.fill();
    g.lineWidth = 7;
    for (let r = 0; r < 10; r++) {
      const y = TOP + 150 + r * 38, end = r === 4 || r === 9 ? 200 + rnd() * 90 : 440;
      if (r === 5) continue;
      words(-1, y, 70, end);
    }
    // a ribbon marker hanging from the foot of the spine, with a forked end
    g.lineWidth = 4; g.beginPath();
    g.moveTo(C + 4, BOT + 30); g.bezierCurveTo(C + 18, BOT + 70, C + 6, BOT + 100, C + 26, BOT + 128);
    g.moveTo(C + 22, BOT + 26); g.bezierCurveTo(C + 36, BOT + 66, C + 24, BOT + 98, C + 44, BOT + 122);
    g.moveTo(C + 26, BOT + 128); g.lineTo(C + 33, BOT + 112); g.lineTo(C + 44, BOT + 122); g.stroke();
  });
  await breathe();
  const en = raster(1600, 640, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 300px "Rakkas", serif'; g.fillText('meaning', 800, 320);
  });
  await breathe();
  const ar = raster(1300, 900, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.font = '400 400px "Rakkas", "Noto Sans Arabic", sans-serif'; g.fillText('معنى', 650, 450);
  });

  // ---------- program ----------
  await breathe();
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
    const at = gl.getAttribLocation(prog, name);
    if (at < 0) return;
    const b = gl.createBuffer(); buffers.push(b);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
  }
  await breathe();
  attr('aLogo', fillAttr(logo, 4, true), 4);
  attr('aTree', fillAttr(tree, 3), 3);
  await breathe();
  attr('aBook', fillAttr(book, 3), 3);
  attr('aEn', fillAttr(en, 3), 3);
  attr('aAr', fillAttr(ar, 3), 3);
  await breathe();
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
  ['uMV', 'uP', 'uTime', 'uA', 'uB', 'uMix', 'uDpr', 'uSize', 'uIntro', 'uShow', 'uView', 'uMouse', 'uRipple',
   'uLogo', 'uTree', 'uBook', 'uEn', 'uAr', 'uAtlas'].forEach(n => { loc[n] = gl.getUniformLocation(prog, n); });
  gl.uniform1i(loc.uAtlas, 0);
  gl.uniform1f(loc.uDpr, dpr);
  gl.uniform1f(loc.uSize, small ? 2.3 : 2.6);
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);          // additive
  gl.clearColor(0, 0, 0, 0);

  // ---------- layout: everything is measured from the stage, not the window ----------
  const FOV = 35, CAMZ = 12;
  let visW = 10, visH = 6, sw = 1, sh = 1;
  const v3 = (n, a) => gl.uniform3f(loc[n], a[0], a[1], a[2]);
  const fit = (shape, boxW, boxH, x, y) => [x, y, Math.min(boxW / shape.aspect, boxH)];
  function layout() {
    sw = stageEl.clientWidth || 1; sh = stageEl.clientHeight || 1;
    canvas.width = Math.round(sw * dpr); canvas.height = Math.round(sh * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniformMatrix4fv(loc.uP, false, perspective(FOV, sw / sh, .1, 100));
    visH = 2 * CAMZ * Math.tan(FOV * Math.PI / 360);
    visW = visH * sw / sh;
    gl.uniform2f(loc.uView, visW, visH);
    const by = visH * .05;                         // a little above the middle: the caption sits below
    const bw = visW * .84, bh = visH * .56;
    v3('uLogo', [0, by, Math.min(visH * .6, visW * .5)]);
    v3('uTree', fit(tree, bw, bh, 0, by));
    v3('uBook', fit(book, bw, bh, 0, by));
    v3('uEn', fit(en, bw, bh * .55, 0, by));
    v3('uAr', fit(ar, bw * .7, bh * .75, 0, by));
  }

  // ---------- the story clock ----------
  let at = 0, next = 1, clock = 0, mix = 0;   // resting on STORY[at]; then morphing towards STORY[next]
  const photos = document.querySelectorAll('.hero-photos i');
  function showPhoto() {
    const want = [STORY[at].photo, STORY[next].photo];
    photos.forEach((el, i) => {
      if (want.includes(i) && el.dataset.bg) { el.style.backgroundImage = `url(${el.dataset.bg})`; delete el.dataset.bg; }
      el.classList.toggle('hero-current', i === STORY[mix > .5 ? next : at].photo);
    });
  }
  let shownCap = '';
  function caption(text) {
    if (!capEl || text === shownCap) return;
    shownCap = text;
    capEl.classList.remove('on');
    setTimeout(() => { capEl.textContent = text; capEl.classList.add('on'); }, 380);
  }
  function go(i) {
    if (!Number.isInteger(i) || !STORY[i]) return;
    const fromMid = mix > .5 ? next : at;   // start from whichever shape is mostly showing
    at = fromMid; next = i; clock = STORY[at].hold; mix = 0;
  }

  // ---------- pointer ----------
  let mx = 0, my = 0, mStr = 0, lastMove = 0, rot = [0, 0], time = 0;
  const ripple = [0, 0, -99];
  const toStage = e => { const r = stageEl.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1, r]; };
  const events = new AbortController(), sig = { passive: true, signal: events.signal };
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;          // on phones a finger scrolls; it shouldn't shove letters
    [mx, my] = toStage(e); lastMove = performance.now();
  }, sig);
  // while the page is being scrolled the scene draws every other frame, leaving the GPU to the scroll
  let lastScroll = -1e9, odd = false;
  addEventListener('scroll', () => { lastScroll = performance.now(); }, sig);
  addEventListener('pointerdown', e => {
    if (e.target.closest('a,button,input,textarea,select,label,summary')) return;
    const [x, y] = toStage(e);
    if (Math.abs(x) > 1 || Math.abs(y) > 1) return;
    ripple[0] = x * visW / 2; ripple[1] = y * visH / 2; ripple[2] = time;
  }, sig);
  // the left and right arrow keys step through the story (deliberately not mentioned anywhere on the page)
  addEventListener('keydown', e => {
    if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (root.classList.contains('splashing') || document.querySelector('.cmdk[open], dialog[open], .menu-open') || stageEl.getBoundingClientRect().bottom < 0) return;
    const cur = mix > .5 ? next : at;
    go((cur + (e.key === 'ArrowRight' ? 1 : STORY.length - 1)) % STORY.length);
  }, { signal: events.signal });

  // phones change the height while the address bar slides; only real size changes lay out again
  let laidW = 0, laidH = 0;
  const relayout = () => {
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (w === laidW && Math.abs(h - laidH) / Math.max(1, laidH) < .2) return;
    laidW = w; laidH = h; layout();
  };
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(relayout) : null;
  resize ? resize.observe(stageEl) : addEventListener('resize', relayout, sig);
  relayout();
  // nothing to draw while the hero is off screen
  let onScreen = true;
  const vis = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => { onScreen = es[0].isIntersecting; root.classList.toggle('hero-off', !onScreen); }) : null;
  vis?.observe(stageEl);
  root.classList.add('gl-on');
  if (/[?&]debug/.test(location.search)) window.__hero = { gl, N, go, get at() { return at; } };

  // ---------- loop ----------
  const t0 = performance.now();
  let prev = t0, raf = 0, intro = 0, show = 0, lost = false;
  // the splash (splash.js) says when the arms appear and when they gather; with no splash both start at once
  let showOn = !root.classList.contains('splashing'), gatherOn = showOn;
  addEventListener('sclllt:swirl', () => { showOn = true; }, { signal: events.signal });
  addEventListener('sclllt:gather', () => { showOn = gatherOn = true; }, { signal: events.signal });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); }, { once: true });
  caption(STORY[0].caption); showPhoto();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (lost || document.hidden || !onScreen) return;
    if (now - lastScroll < 180 && (odd = !odd)) { prev -= dt * 1000; return; }   // skip this frame; its time carries over
    if (!root.classList.contains('splashing')) showOn = gatherOn = true;
    if (showOn) show = Math.min(1, show + dt * .7);
    if (gatherOn) intro = Math.min(1, intro + dt * .62);
    // the story waits for the gathering to finish, then rests on each shape and morphs to the next
    if (intro >= 1) {
      clock += dt;
      const hold = STORY[at].hold;
      if (clock > hold) {
        mix = Math.min(1, (clock - hold) / MORPH);
        if (mix > .35) caption(STORY[next].caption);
        if (mix >= 1) { at = next; next = (at + 1) % STORY.length; clock = 0; mix = 0; }
        showPhoto();
      }
    }
    time = (now - t0) / 1000;
    const moving = now - lastMove < 1200 ? 1 : 0;
    mStr += (moving - mStr) * Math.min(1, dt * 3);
    rot[1] += (mx * .12 - rot[1]) * dt * 2;
    rot[0] += (-my * .07 - rot[0]) * dt * 2;
    gl.uniform1f(loc.uIntro, intro);
    gl.uniform1f(loc.uShow, show * show * (3 - 2 * show));
    gl.uniform1f(loc.uA, STORY[at].shape);
    gl.uniform1f(loc.uB, STORY[next].shape);
    gl.uniform1f(loc.uMix, mix);
    gl.uniform1f(loc.uTime, time);
    gl.uniform3f(loc.uMouse, mx * visW / 2, my * visH / 2, mStr);
    v3('uRipple', ripple);
    gl.uniformMatrix4fv(loc.uMV, false, modelView(rot[0], rot[1], CAMZ));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, N);
  }
  raf = requestAnimationFrame(frame);

  // Pause button (WCAG 2.2.2): stops the scene and shows the still version.
  function stop() {
    if (lost) return;
    lost = true;
    cancelAnimationFrame(raf);
    events.abort(); resize?.disconnect(); vis?.disconnect();
    buffers.forEach(b => gl.deleteBuffer(b)); gl.deleteTexture(tex); gl.deleteProgram(prog);
    noGL();
  }
  window.SCLLLT_stopScene = stop;
}
