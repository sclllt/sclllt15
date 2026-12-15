// Home hero. Each chapter owns its incoming motion and its time at rest.
const root = document.documentElement;
const stageEl = document.querySelector('.hero .stage');
const canvas = stageEl?.querySelector('canvas');
const PLAYBACK_RATE = .72;
const CHAPTERS = [
  // name, arrival, hold, campus photo
  ['mark', 2.45, 1.65, 0],
  ['fields', 1.5, 3.2, 0],
  ['tower', 1.95, 2.65, 1],
  ['hall', 1.55, 2.25, 1],
  ['voice', 1.15, 1.65, 2],
  ['sound', 1.1, 1.3, 2],
  ['syntax', 1.45, 2.8, 2],
  ['book', 1.55, 2.65, 3],
  ['language', 1.25, 1.65, 3],
  ['translation', 2.7, 1.65, 3],
  ['khatam', 1.45, 1.7, 0],
  ['fifteen', 1.55, 2.1, 0]
].map(([name, arrive, hold, photo]) => ({ name, arrive, hold, photo }));

function noGL() {
  root.classList.add('no-gl');
  root.classList.remove('gl-on');
  if (stageEl) stageEl.querySelectorAll('canvas').forEach(c => c.hidden = true);
}
if (!canvas || root.classList.contains('reduced')) noGL();
else start().catch(err => { console.warn('SCLLLT15 scene off:', err); noGL(); });

const VERT = `
precision highp float;
attribute vec4 aFrom, aTo, aInk, bInk, aRand;
uniform vec2 uScale;
uniform vec3 uMouse, uRipple;
uniform float uTime, uScene, uPrev, uAge, uLast, uMix, uSize, uDpr, uIntro;
varying vec3 vColor;
varying float vAlpha, vGlyph, vBig;
const float PI = 3.14159265;
const vec3 gold = vec3(1., .79, .39);
vec2 turn(vec2 p, float a) {
  return mat2(cos(a),sin(a),-sin(a),cos(a))*p;
}
float ease(float x){ return smoothstep(0.,1.,x); }
vec2 circle(float a){ return vec2(cos(a),sin(a)); }

// Animate both endpoints on their own clocks so a turning object never snaps at the cut.
vec3 pose(float id, vec4 point, float age, inout vec4 ink){
  vec3 p = point.xyz;
  float k = point.w;
  if(id == 1.){
    if(k > 0.) p.xy *= 1. + .018*sin(age*2.+k);
  } else if(id == 2.){
    float yaw = .48*sin((age-2.8)*.65);
    p.xz = turn(p.xz,yaw);
    p.yz = turn(p.yz,.14-.24*ease(age/3.));
    vec2 n = turn(circle(k),yaw);
    float light = .57 + .49*max(0.,dot(n,vec2(-.55,.835)));
    ink.rgb *= light + .38*exp(-65.*pow(abs(p.y+1.-age*.62),2.));
    ink.a *= mix(.14,1.,smoothstep(-.1,.4,n.y));
  } else if(id == 3.){
    if(k < 0.){
      // The arch recedes behind the speaker as the room opens up.
      p.z -= .42*ease((age-.5)/1.65);
      ink.a *= 1.-.54*ease((age-1.)/1.6);
    } else if(k > 0.){
      float pulse = sin(age*2.6-k*.85);
      ink.rgb = mix(ink.rgb,gold,.6*smoothstep(.6,1.,pulse));
      p.y += .006*pulse;
    }
  } else if(id == 4.){
    if(k == 1.) return p;
    float phase = age*2.5 + p.z*3.;
    float amp = .045 + .26*exp(-25.*p.x*p.x);
    p.y += amp*(sin(16.*p.x-phase)+.2*sin(18.*p.x+phase));
    p.yz = turn(p.yz,.24*sin(age*1.4));
    p.y = p.y*(1.-smoothstep(.1,.38,abs(p.x))*.85)-.05;
  } else if(id == 5.){
    p.y += .004*sin(p.x*17.-age*4.);
  } else if(id == 6.){
    // Unfold each level from the ends of the previous branches.
    float growth = ease((age-1.52-k*.34)/.48);
    p.y = mix(-.54,p.y,ease((age-1.42)/1.12));
    ink.a *= growth;
  } else if(id == 7.){
    if(k >= 4.){
      // The nib follows the top line. Release the drop before the page lifts.
      float write = ease((age-1.4)/2.35);
      p.x += .44*write;
      p.y += .018*sin(write*18.);
      if(k == 5.){
        float drop = ease((age-3.25)/.68);
        p.y -= .16*drop;
        p.x += .1*drop*cos(aRand.x*PI*2.);
      }
      return p;
    }
    float u = abs(p.x);
    float phase = k == 1. ? ease((age-1.48-u*.24)/1.62) : k == 2. ? ease((age-3.85-u*.2)/1.32) : 0.;
    float a = PI*phase + .64*sin(PI*phase)*(u-.38);
    p.xz = turn(p.xz,a);
    p.z += .13*sqrt(u);
    p.xz = turn(p.xz,.17*sin(age*1.25));
    p.yz = turn(p.yz,-.42);
    p.y -= .12;
    p *= .94;
  } else if(id == 10.){
    if(k > 0.){
      float open = ease(age/1.8);
      p.xy = turn(p.xy,k*(open-1.)*.63);
      p.z += .25*(1.-open);
    }
    p.xy = turn(p.xy,.16*sin(age*1.25));
    p.xz = turn(p.xz,.34*sin(age*1.5));
  } else if(id == 11.){
    p.xz = turn(p.xz,.29*cos(age*1.06));
    ink.rgb *= .8+p.z*.85;
  }
  return p;
}
void main(){
  vec4 ca = aInk, cb = bInk;
  vec3 a = pose(uPrev,aFrom,uLast,ca), b = pose(uScene,aTo,uAge,cb);
  float r = aRand.x, s = aRand.y, h = aRand.z;
  float t = uMix;
  float lag = r*.075;
  vec3 arc = vec3(0.);
  float id = uScene;
  if(uIntro > .5){
    // Two currents cross in depth. Keep the fine dust with its ribbon.
    float side = aTo.x + .18*(r-.5) < 0. ? -1. : 1.;
    float stream = floor(s*4.);
    float strand = (stream-1.5)*.094;
    float mist = (fract(s*4.)-.5)*(.035+.16*h*h);
    lag = .24*r+.032*stream+.04*aTo.w;
    float x = side*(1.18+.32*r)/uScale.x;
    a = vec3(x,side*(.18+strand)+mist,.48*side+.2*h);
    ca = vec4(mix(vec3(.52,.8,1.),gold,step(.83,h)),ease(t*7.));
    arc = vec3(-side*.36,side*(.38+strand),side*.52);
  } else if(id == 1.){
    lag += .22*length(b.xy);
    arc = vec3(turn(b.xy,1.57)*.38, .24*sin(aTo.w*1.257));
  } else if(id == 2.){
    lag += .4*clamp(.5+b.y*.52,0.,1.);
    arc = vec3(.26*sin(aFrom.w*1.257),-.16,.26*cos(aFrom.w*1.257));
  } else if(id == 3.){
    lag += .32*(.5-a.y*.5);
    arc = vec3(.27*b.x,.12*a.y,.35-b.y*.3);
  } else if(id == 4.){
    lag += .38*length(a.xy-vec2(.25,.2));
    arc = vec3(-.2*a.x,.32*sin(b.x*5.),.24*b.x);
    if(aTo.w == 1.) lag *= .48;
  } else if(id == 5.){
    lag += .36*abs(a.x);
    arc = vec3(turn(a.xy,1.57)*.34,.2);
  } else if(id == 6.){
    lag += .24*(a.x+.95);
    arc = vec3(.06,-.32,.18);
  } else if(id == 7.){
    lag += .26*(.85-a.y);
    arc = vec3(.12*b.x,.3*abs(b.x),.4*abs(a.x));
  } else if(id == 8.){
    lag += .27*(.95-a.x);
    arc = vec3(-.08,.46*(1.-abs(a.x)),.35);
    if(aFrom.w >= 4.) lag = .05 + .14*r;
  } else if(id == 10.){
    lag += .3*length(b.xy);
    arc = vec3(turn(b.xy,1.57)*.64,.17);
  } else if(id == 11.){
    lag += .35*(.6-b.y*.72);
    arc = vec3(.31*sign(b.x),.1*sin(b.y*5.),.23);
  } else {
    lag += .14*aTo.w;
    arc = vec3(-.45*a.x,.15*b.y,.44*abs(a.x));
  }
  // Reserve a long deceleration even for the last particle in a group.
  lag = min(.43,lag);
  float e = ease((t-lag)/(1.-lag));
  float fly = max(0.,sin(PI*e));
  vec3 p = mix(a,b,e) + arc*fly*.62;
  if(uIntro > .5){
    float side = sign(a.x);
    float sweep = sin(PI*e);
    p.y += sweep*(side*.27*sin(e*5.7+floor(s*4.)*.38)+.12*(r-.5));
    p.x += side*sweep*.14*cos(PI*e);
    ca.a *= smoothstep(0.,.22,1.-abs(p.x*uScale.x));
  }
  if(id == 9.){
    // One unbroken curve per particle: it leaves "language" in reading order (left to right), swings
    // through the brass ring and lands in the Arabic word right to left; the dots come last.
    float u = clamp(.5+a.x*.55,0.,1.), v = clamp(.5-b.x*.85,0.,1.);
    float go = aTo.w > .5 ? .52+.08*r : .2*u+.24*v+.05*r;
    float k = smoothstep(0.,1.,clamp((t-go)/(1.-go),0.,1.));
    k = k*k*(3.-2.*k);
    vec2 mid = .5*(a.xy+b.xy);
    // the ring turns as they pass, and draws them towards the viewer through it
    vec3 c = vec3(.62*circle(atan(mid.y,mid.x+.001)+1.15+.9*t+(s-.5)*.5),.34+.2*(h-.5));
    p = (1.-k)*(1.-k)*a + 2.*(1.-k)*k*c + k*k*b;
    e = k;
    fly = sin(PI*k);
  }
  // Small eddies stay local to each stream.
  p += fly*.016*vec3(sin(7.*p.y+5.*t),cos(9.*p.x+6.*t),h-.5);
  vec4 ink = mix(ca,cb,e);
  // each letter catches the light as it lands, so the Arabic is written from right to left
  if(id == 9.) ink.rgb = mix(ink.rgb,vec3(1.,.94,.78),.55*exp(-55.*(e-.94)*(e-.94))*step(.5,e));
  if(id == 6. && t < 1.) ink.a = max(ink.a,.55*fly);
  if(id == 11. && r > .955){
    float burst = ease((uAge-1.35)/.8);
    p.xy *= 1.+.19*burst;
    ink.a *= 1.-burst;
  }
  if(uPrev == 11. && r > .955) ink.a *= e;
  vec2 d = p.xy-uMouse.xy;
  p.xy += d*exp(-24.*dot(d,d))*.4*uMouse.z;
  vec2 dr = p.xy-uRipple.xy;
  float age = uTime-uRipple.z, band = length(dr)-age*1.52;
  p.z += .32*exp(-80.*band*band-2.*age);
  p.xy += dr*.13*exp(-80.*band*band-2.*age);
  float depth = 1.-p.z*.19;
  gl_Position = vec4(p.xy*uScale,0.,depth);
  float motion = max(fly,uIntro*(1.-e));
  float pageText = (id == 7. && aTo.w == 3. ? e : 0.)
                 + (uPrev == 7. && aFrom.w == 3. ? 1.-e : 0.);
  float glyph = max(pageText,step(uIntro > .5 ? .968 : .7,h)*smoothstep(.06,.38,motion));
  float large = step(.95,h);
  float scale = mix(1.,mix(3.8,7.,large),max(pageText,smoothstep(.2,.92,motion)*glyph));
  vBig = glyph;
  vGlyph = aRand.w;
  gl_PointSize = uDpr*uSize*scale*(.83+.32*s)/depth;
  vColor = ink.rgb;
  vAlpha = ink.a*mix(1.,.42,motion)*mix(1.,.48,glyph)/depth;
  if(uIntro > .5) vAlpha *= .32+.68*e;
  if(id == 9.) vAlpha *= 1.-.35*fly;
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uAtlas;
varying vec3 vColor; varying float vAlpha, vGlyph, vBig;
void main(){
  vec2 uv = gl_PointCoord;
  float disc = 1. - smoothstep(.12, .5, length(uv - .5));
  vec2 cell = vec2(mod(vGlyph, 8.), floor(vGlyph / 8.));
  float g = texture2D(uAtlas, vec2((cell.x + uv.x) / 8., (cell.y + uv.y) / 8.)).a;
  float a = mix(disc, g, vBig) * vAlpha;
  if (a < .01) discard;
  gl_FragColor = vec4(vColor * a, a);
}`;

async function start() {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl');
  let seed = 15;
  const random = () => ((seed = (Math.imul(1664525,seed)+1013904223) >>> 0) / 4294967296);
  const small = innerWidth < 760;
  const cores = navigator.hardwareConcurrency || 4;
  const N = small ? 7000 : cores >= 8 ? 16000 : 11000;
  const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);

  await Promise.all([
    document.fonts.load('700 100px "Open Sans"', 'Sabc15'),
    document.fonts.load('500 100px "Open Sans"', '/ə/'),
    document.fonts.load('400 100px "Rakkas"', 'language'),
    document.fonts.load('400 100px "Rakkas"', 'لغة')
  ]).catch(() => {});

  if (root.classList.contains("reduced")) return noGL();
  // ---------- glyph atlas: 8 x 8 cells of 64 px ----------
  const GLYPHS = [...'abcdefghiklmnoprstuwy', ...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي', ...'əðŋæɔɛ&ʃʒɪɑ.,?'];
  const atlas = document.createElement('canvas'); atlas.width = atlas.height = 512;
  const ag = atlas.getContext('2d'); ag.fillStyle = '#fff'; ag.textAlign = 'center'; ag.textBaseline = 'middle';
  GLYPHS.forEach((ch, i) => { const x = (i % 8) * 64 + 32, y = Math.floor(i / 8) * 64 + 34; ag.font = /[؀-ۿ]/.test(ch) ? '600 44px "Noto Sans Arabic", sans-serif' : '600 44px "Open Sans", sans-serif'; ag.fillText(ch, x, y); });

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
  // the SQU clock tower, modelled: a stepped plinth, four flared fins round a square shaft with tall
  // stained-glass windows, the clock stage with a face on every side, the cornice, an octagonal drum, the
  // latticed gold dome and its finial. Points sit on the surfaces, each with its normal for the light.
  function towerModel() {
    const P = new Float32Array(N * 4), Nn = new Float32Array(N * 3), R = random;
    const parts = [];
    const add = (w, f) => parts.push([w, f]);
    const box = (hw, y0, y1, flag) => () => { const f = R() * 4 | 0, u = (R() * 2 - 1) * hw, y = y0 + R() * (y1 - y0); const n = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]][f]; const x = n[0] ? n[0] * hw : u, z = n[2] ? n[2] * hw : u; return [x, y, z, n, flag]; };
    // the plinth: two round steps
    add(1.2, () => { const st = R() < .5 ? 0 : 1, r = st ? .17 : .23, y = -.5 + st * .025; const a = R() * 6.283; if (R() < .55) { const rr = r * Math.sqrt(R()); return [Math.cos(a) * rr, y + .03, Math.sin(a) * rr, [0, 1, 0], 0]; } return [Math.cos(a) * r, y + R() * .03, Math.sin(a) * r, [Math.cos(a), 0, Math.sin(a)], 0]; });
    // four fins, on the diagonals, flaring out towards the ground
    add(3.2, () => { const k = R() * 4 | 0, ang = Math.PI / 4 + k * Math.PI / 2, u = R(), y = -.44 + u * .52, out = .06 + .15 * Math.pow(1 - u, 1.8), r = .06 + R() * (out - .06), side = R() < .5 ? 1 : -1, th = .018;
      const dx = Math.cos(ang), dz = Math.sin(ang), px = -dz, pz = dx; const edge = R() < .38;
      if (edge) return [dx * out, y, dz * out, [dx, .3, dz], 0];
      return [dx * r + px * th * side, y, dz * r + pz * th * side, [px * side, 0, pz * side], 0]; });
    // the shaft, with a tall pointed window on each face (stained glass)
    add(2.2, () => { const q = box(.075, -.44, .18, 0)(); const n = q[3], u = n[0] ? q[2] : q[0], y = q[1];
      const inWin = Math.abs(u) < .036 && y > -.3 && (y < .02 || (y < .08 && Math.abs(u) < .036 * (1 - (y - .02) / .06))); if (inWin) q[4] = 2; return q; });
    // the clock stage: a face on each side (a gold ring and hands)
    add(1.2, () => { const q = box(.088, .18, .31, 0)(); const n = q[3], u = n[0] ? q[2] : q[0], v = q[1] - .245, r = Math.hypot(u, v);
      if (r < .055 && (r > .042 || Math.abs(u) < .005 && v > 0 && v < .035 || Math.abs(v) < .005 && u > 0 && u < .028)) q[4] = 1; return q; });
    add(.56, () => {
      const face = (R()*4|0)*Math.PI/2, a = R()*Math.PI*2;
      const rim = R()<.7, hand = R()<.55 ? .55 : -1.1;
      const r = rim ? .051 : R()*.046, u = r*Math.sin(rim ? a : hand);
      return [u*Math.cos(face)+.09*Math.sin(face),.245+r*Math.cos(rim ? a : hand),
        .09*Math.cos(face)-u*Math.sin(face),[Math.sin(face),0,Math.cos(face)],1];
    });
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
    // Sample the same paths as the static mark, with a separate ID per piece.
    g.scale(2,2);
    stageEl.querySelectorAll('.fallback path').forEach((path,i) => {
      g.fillStyle = ['#aaaaaa','#555555','#ffffff'][i];
      g.fill(new Path2D(path.getAttribute('d')));
    });
  });
  // Split both axes at their medians. Equal ranks identify neighbouring points
  // across silhouettes, even when their widths and densities differ.
  function match(points, lo = 0, hi = points.length - 1, axis = 1) {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    let left = lo, right = hi;
    while (left < right) {
      const pivot = points[(left + right) >> 1][axis];
      let i = left, j = right;
      while (i <= j) {
        while (points[i][axis] < pivot) i++;
        while (points[j][axis] > pivot) j--;
        if (i <= j) {
          const temp = points[i]; points[i++] = points[j]; points[j--] = temp;
        }
      }
      if (mid <= j) right = j;
      else if (mid >= i) left = i;
      else break;
    }
    match(points, lo, mid - 1, 1 - axis);
    match(points, mid + 1, hi, 1 - axis);
  }

  const white = [.93,.97,1], blue = [.52,.79,.98], indigo = [62/255,126/255,170/255];
  const gold = [1,.78,.36], cream = [1,.92,.73], teal = [.42,.89,.88];
  const TAU = 2 * Math.PI, { sin, cos } = Math;
  const point = (x,y,z,role,color,alpha = .86) => [x,y,z,role,...color,alpha];
  function sample(shape, width, height, depth = .025) {
    const j = Math.floor(random() * shape.pts.length / 4) * 4;
    const scale = Math.min(width / shape.aspect, height) / shape.H;
    return [(shape.pts[j]-shape.cx)*scale, (shape.cy-shape.pts[j+1])*scale,
      (random()-.5)*depth, shape.pts[j+2]];
  }
  function mark(scale = 1, y = 0) {
    const [x,v,z,c] = sample(logo,1.3,1.48,0);
    const part = c > 200 ? 0 : c > 130 ? 1 : 2;
    return point(x*scale,y+v*scale,z*scale,part,[[1,1,1],[144/255,190/255,223/255],indigo][part]);
  }
  const petals = [gold,blue,teal,cream,white];
  function fields() {
    if (random() < .17) return mark(.21);
    const k = Math.floor(random()*5), a = k*TAU/5;
    const t = random(), inner = random() < .36;
    const radius = .19 + t*(inner ? .33 : .46);
    const edge = random()<.24;
    const side = (random()<.5 ? -1 : 1)*sin(Math.PI*t)*(inner ? .066 : .136)*
      (edge ? 1 : Math.sqrt(random())) + (random()-.5)*.013;
    return point(radius*sin(a)+side*cos(a),radius*cos(a)-side*sin(a),
      .1*sin(t*Math.PI),k+1,petals[k],edge ? .76 : .16 + .5*random());
  }

  const tower = towerModel();
  function architecture(i) {
    const [x,y,z,flag] = tower.P.subarray(4*i,4*i+4);
    const [nx,,nz] = tower.Nn.subarray(3*i,3*i+3);
    return point(x*1.69,(y-.025)*1.69,z*1.69,Math.atan2(nz,nx || .0001),
      [white,gold,teal,cream][flag],flag ? .98 : .75);
  }
  function hall() {
    const r = random(), u = random(), v = random();
    if (r < .06) {
      // Paired recessed mouldings, inspired by the arches on campus.
      const side = random()<.5 ? -1 : 1, span = random()<.5 ? .92 : .87;
      const up = u<.28, t = (u-.28)/.72;
      const x = up ? span : span*cos(t*Math.PI/2);
      const y = up ? .04+u*1.55 : .474+.39*sin(t*Math.PI/2)+.085*t**6;
      return point(side*x,y,-.14,-1,cream,.67);
    }
    if (r < .13) {
      const p = mark(.235,.475); p[0] -= .19; p[2] -= .24; p[3] = 0;
      return p;
    }
    if (r < .22) {
      const x = u < .5 ? v-.69 : u < .75 ? -.69 : .31;
      const y = u < .5 ? u < .25 ? .72 : .23 : .23+v*.49;
      return point(x,y,-.24,0,blue);
    }
    if (r < .29) {
      // Head, shoulders and sleeves behind the lectern.
      if (u < .29) return point(.48+.052*cos(TAU*v),.434+.066*sin(TAU*v),0,0,cream);
      const x = (v-.5)*.255;
      return point(.48+x,.36-.1*random()-3.8*x*x,0,0,white);
    }
    if (r < .36) {
      const x = u < .25 ? .48+(v-.5)*.32 : .48+(u<.5 ? -1 : 1)*(.085+.022*v);
      return point(x,u<.25 ? .278 : .065+v*.21,.02,0,gold);
    }
    if (r < .43) return point(.48+(v-.5)*(.045+.4*u),.83-.8*u,-.07,0,gold,.12);
    if (r < .52) return point((u-.5)*1.78,.01+.12*(u-.5)**2,-.05,0,gold,.72);
    const row = Math.floor(u*5), seats = 8+row*2;
    const seat = Math.floor(v*seats), left = seat < seats/2;
    const angle = ((seat+.5)/seats-.5)*1.68+(left ? -.07 : .07);
    const radius = .73+row*.12, x = .86*radius*sin(angle), y = .49-radius*cos(angle);
    const a = TAU*random();
    const head = random() < .46;
    return point(x+(head ? .024 : .046)*cos(a),y+(head ? .027*sin(a) : -.062+.027*Math.abs(sin(a))),
      .08*row,row+1,head ? cream : blue, .76);
  }
  // Draw the faces separately, with a fine second weight for contours in shadow.
  function portrait(left) {
    return raster(480,800,g => {
      g.scale(4,4);
      const line = (path,weight,lit=true) => {
        g.strokeStyle = lit ? '#fff' : '#777';
        g.lineWidth = weight;
        g.stroke(new Path2D(path));
      };
      line('M12 185 Q26 176 43 169 C54 162 51 145 47 133 C34 115 24 90 28 62 C32 20 80 6 99 46 Q105 55 104 69 Q102 74 106 81 L114 94 Q115 97 105 98 L104 104 Q110 108 103 110 Q107 114 102 117 Q100 119 101 124 C103 136 92 135 80 133 C72 134 70 153 78 164 L105 184',1.5);
      line('M80 72 Q89 66 99 71 M85 78 Q92 81 98 76 M98 95 Q101 93 104 96 M92 108 Q98 106 104 109 M51 91 C41 70 65 73 61 92 Q56 111 51 98 M46 167 Q68 182 78 164',1.25);
      line('M60 114 Q65 126 82 133 M93 83 Q87 86 79 84 M53 89 Q58 80 57 91 M65 99 Q77 90 89 91 M78 140 L65 161 M31 181 L58 193 L86 172',.85,false);
      if(left){
        line('M30 86 C14 65 20 33 45 26 C56 9 96 11 103 41 C85 34 74 53 58 53 Q46 61 47 80 M29 85 Q30 109 45 120',1.8);
        line('M27 70 Q22 39 63 30 M34 66 Q38 43 83 30 M43 61 Q61 39 93 36 M31 92 L41 79 M56 113 Q66 138 99 130',1,false);
      } else {
        line('M99 46 C91 10 46 4 25 39 C3 78 26 112 6 154 Q32 148 47 131 M100 49 Q74 43 49 84',1.7);
        line('M93 35 Q60 25 39 68 C23 96 43 116 18 143 M86 30 Q40 17 26 80 Q23 124 14 147 M41 82 Q46 125 25 136 M42 131 Q39 153 19 161',1,false);
      }
    },1);
  }
  const profiles = [portrait(true),portrait(false)];
  function voice() {
    if(random()<.56){
      const side = random()<.5 ? 1 : -1;
      const [x,y,z,light] = sample(profiles[side===1 ? 0 : 1],.62,1.12,.045);
      return point(side*(x-.675),y,z,1,side===1 ? cream : blue,light>180 ? .86 : .32);
    }
    const x = random()*.68-.34, z = Math.floor(random()*15)/14-.5;
    return point(x,z*.42,z,0,Math.abs(z)<.06 ? gold : z>0 ? white : blue,.56);
  }
  const ipa = raster(1200,640,g => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '500 470px "Open Sans"'; g.fillText('/ə/',600,300);
  });
  function sound() {
    const [x,y,z] = sample(ipa,1.64,.89,.09);
    return point(x,y,z,0,Math.abs(x)>.44 ? gold : white);
  }

  // Bottom-up edges, leaving room for live type at the nodes.
  const levels = [
    [[-.75,-.25,.25,.75],-.58,['an','idea','finds','language']],
    [[-.75,-.25,.25,.75],-.16,['Det','N','V','NP']],
    [[-.5,.5],.24,['NP','VP']],
    [[0],.64,['S']]
  ];
  const branches = levels.slice(0,-1).flatMap(([xs,y],k) => xs.map((x,i) =>
    [x,y,levels[k+1][0][k ? i>>1 : i],levels[k+1][1],k]));
  function syntax(){
    const [x,y,X,Y,k] = branches[Math.floor(random()*branches.length)];
    const t = .24+.52*random();
    return point(x+(X-x)*t+(random()-.5)*.008,y+(Y-y)*t,0,k,
      k===2 ? gold : blue, .32);
  }
  function quill(){
    // A curved feather tapering to a cylindrical gold ferrule and split nib.
    const t = random(), side = random()<.5 ? 1 : -1;
    const x = .16+t*.41, y = .42+t*.53;
    if(t<.05) return point(.15+.025*cos(t*40*Math.PI),.394+.031*sin(t*40*Math.PI),.12,5,gold);
    if(t<.27){
      const a = random()*TAU, width = t<.19 ? (t-.05)*.29 : .028;
      const d = width*cos(a);
      return point(x-d,y+d,.12+width*sin(a),4,t<.19 ? gold : cream);
    }
    const f = (t-.27)/.73, rib = Math.floor(f*21)/21;
    const spread = random()<.18 ? 0 : random()*side*.097*sin(Math.PI* Math.sqrt(rib));
    return point(x-spread+.085*f*(1-f),y+spread+Math.abs(spread)*.73,
      .12+.04*sin(f*Math.PI),4,spread ? white : gold,.76);
  }
  function book(){
    if(random()<.115) return quill();
    const u = random(), v = random(), r = random();
    const side = r < .38 ? -1 : 1;
    const role = r > .88 ? 1 : r > .76 ? 2 : 0;
    if (v < .05 && !role) return point(0,(u-.5)*1.26,0,0,gold);
    if (v < .4) {
      const z = role ? 0 : -.016*Math.floor(random()*4);
      return point(side*(v<.24 ? u*.88 : .88),v<.24 ? (v<.145 ? -.62 : .62) : (u-.5)*1.24,
        z,role,role ? white : gold,.69);
    }
    const line = Math.floor((v-.4)*15);
    const len = line===8 ? .4 : .67-.045*(line%3);
    const letter = Math.floor(u*15);
    const x = .1 + (letter+random()*.73)*len/15;
    return point(side*x,.47-line*.117,0,role || (random()<.027 ? 3 : 0),line ? blue : cream,.62);
  }

  const en = raster(1500,470,g => {
    g.textAlign='center'; g.textBaseline='middle'; g.font='400 275px "Rakkas"';
    g.fillText('language',750,210);
  });
  const ar = raster(1100,780,g => {
    g.textAlign='center'; g.textBaseline='middle'; g.direction='rtl';
    g.font='400 435px "Rakkas", "Noto Sans Arabic"'; g.fillText('لغة',550,390);
  });
  function word(arabic) {
    const [x,y,z] = sample(arabic ? ar : en,arabic ? 1.18 : 1.82,.89);
    const dot = arabic && (x<-.22 && y>.22 || x>-.22 && x<.18 && y>.075);
    return point(x,y,z,dot ? 1 : 0,arabic ? gold : white,.83);
  }
  function khatam(){
    const u = random(), v = random(), k = Math.floor(8*random());
    const angle = k*TAU/8;
    if (u < .13) {
      // Eight small manuscript leaves unfold inside the khatam.
      const side = random()<.5 ? -1 : 1;
      const d = .057*side*sin(Math.PI*v), r = .045+.25*v;
      return point(r*cos(angle)-d*sin(angle),r*sin(angle)+d*cos(angle),
        .04*sin(v*Math.PI),k+1,cream,.67);
    }
    if (u < .32) {
      const r = u < .22 ? .84 : u < .29 ? .79 : .31;
      return point(r*cos(TAU*v),r*sin(TAU*v),0,0,gold,.74);
    }
    const inner = u < .61, a = angle+(inner ? TAU/16 : 0);
    const b = a+TAU*(inner ? 3 : 2)/8, r = inner ? .57 : .74;
    return point(r*(cos(a)*(1-v)+cos(b)*v),r*(sin(a)*(1-v)+sin(b)*v),
      .085*sin(v*TAU),0,inner ? gold : white);
  }
  const num = raster(900,660,g => {
    g.textAlign='center'; g.textBaseline='middle'; g.font='700 560px "Open Sans"';
    g.fillText('15',450,330);
  });
  function fifteen(){
    const [x,y,z] = sample(num,1.54,1.06,.32);
    const face = random()<.61;
    return point(x,y,face ? .16 : z,0,face ? white : gold);
  }
  const models = [() => mark(), fields, architecture, hall, voice, sound, syntax,
    book, () => word(false), () => word(true), khatam, fifteen];

  // ---------- program ----------
  function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  gl.useProgram(prog);

  // Cache interleaved geometry on the GPU. Only the two active models are bound.
  const buffers = [];
  function upload(data) {
    const buffer = gl.createBuffer();
    buffers.push(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return buffer;
  }
  const cache = [];
  function model(id){
    if (!cache[id]){
      const pts = Array.from({length:N},(_,i) => models[id](i));
      match(pts);
      const packed = new Float32Array(N*8);
      pts.forEach((p,i) => packed.set(p,8*i));
      cache[id] = upload(packed);
    }
    return cache[id];
  }
  function bind(name,buffer,stride,offset=0){
    const index = gl.getAttribLocation(prog,name);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index,4,gl.FLOAT,false,stride,offset);
  }
  const noise = new Float32Array(N*4);
  for (let i=0; i<N; i++){
    noise.set([random(),random(),random(),Math.floor(random()*GLYPHS.length)],4*i);
  }
  bind('aRand',upload(noise),16);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const loc = {};
  for (const name of ['uScale','uSize','uTime','uScene','uPrev','uAge','uLast','uMix','uIntro','uDpr','uMouse','uRipple']){
    loc[name] = gl.getUniformLocation(prog,name);
  }
  gl.uniform1f(loc.uDpr,dpr);
  const labels = document.createElement('canvas');
  stageEl.append(labels);
  const ctx = labels.getContext('2d');
  let w,h,unit;
  function layout(){
    w = stageEl.clientWidth || 1; h = stageEl.clientHeight || 1;
    unit = Math.min(w*.47,h*.487);
    canvas.width = labels.width = Math.round(w*dpr);
    canvas.height = labels.height = Math.round(h*dpr);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(loc.uScale,2*unit/w,2*unit/h);
    gl.uniform1f(loc.uSize,Math.min(3.45,Math.max(1.48,unit*.0125)*Math.sqrt(16000/N)));
    ctx.setTransform(dpr,0,0,dpr,canvas.width/2,canvas.height/2);
    ctx.textBaseline='middle'; ctx.textAlign='center';
  }
  const ease = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
  function label(text,x,y,size,opacity,color='#fff'){
    if (opacity<=0) return;
    ctx.globalAlpha=opacity;
    ctx.font='600 '+size+'px "Open Sans",sans-serif';
    ctx.fillStyle=color;
    ctx.fillText(text,x*unit,-y*unit);
  }
  function overlay(id,age,opacity){
    const size = Math.max(11,Math.min(19,unit*.075));
    const brass = '#ffda86';
    if (id===1){
      ['Language','Linguistics','Literature','Translation','Education'].forEach((name,i) => {
        const a = i*TAU/5;
        const x = sin(a)*(i===1 || i===4 ? .72 : .55);
        const y = cos(a)*.82+(i===1 || i===4 ? .13 : 0);
        label(name,x,y,size,opacity*ease((age-1.12-i*.085)/.55));
      });
    } else if (id===4){
      ['ŋ','ð','æ','ə','ɔ','ɛ','ʃ'].forEach((ch,i) => {
        label(ch,(i-3)*.26,.085*sin(age*1.6+i)+.72,size*1.36,
          opacity*ease((age-.56-i*.09)/.4),i===3 ? brass : '#fff');
      });
    } else if (id===6){
      levels.forEach(([xs,y,words],k) => xs.forEach((x,i) => {
        const open = ease((age-1.34)/1.2);
        const alpha = ease((age-(k ? 1.52+k*.35 : .62+i*.11))/.44);
        label(words[i],x*(.9+.1*open),k ? y : -.58*open,
          k ? size : Math.min(size*1.08,w*.033),opacity*alpha,k ? brass : '#fff');
      }));
    } else if (id===9){
      // the ring opens while the letters cross it and closes as لغة settles
      const aperture = ease((age-.15)/.75)*(1-ease((age-1.95)/.85));
      if (aperture<=0) return;
      ctx.save();
      ctx.globalAlpha=.7*aperture*opacity;
      ctx.scale(unit*(.86+.14*aperture),unit*(.86+.14*aperture));
      ctx.rotate(-age*.3);
      ctx.lineWidth=1.1/unit;
      ctx.strokeStyle=brass;
      for (let i=0;i<8;i++){
        ctx.rotate(TAU/8);
        ctx.beginPath();
        ctx.moveTo(.74,0); ctx.lineTo(.5,.21); ctx.lineTo(.32,0); ctx.lineTo(.5,-.21);
        ctx.closePath(); ctx.stroke();
      }
      for (const radius of [.3,.75,.78]){
        ctx.beginPath(); ctx.arc(0,0,radius,0,TAU); ctx.stroke();
      }
      ctx.restore();
    }
  }

  const photos = document.querySelectorAll('.hero-photos i');
  const mouse = [0,0,0], target = [0,0], ripple = [0,0,-99];
  let time=0, age=0, current=0, previous=0, lastAge=0, intro=true;
  let raf, running=true, stopped=false, lastMove=-99;
  const events = new AbortController();
  const passive = {passive:true,signal:events.signal};
  function pointer(e,out){
    const rect=stageEl.getBoundingClientRect();
    if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) return false;
    out[0]=(e.clientX-rect.left-w/2)/unit;
    out[1]=(rect.top+h/2-e.clientY)/unit;
    return true;
  }
  addEventListener('pointermove',e=>{
    if (e.pointerType!=='touch' && pointer(e,target)) lastMove=time;
  },passive);
  addEventListener('pointerdown',e=>{
    if (!e.target.closest('a,button,input,textarea,select,label,summary') && pointer(e,ripple)) ripple[2]=time;
  },passive);
  layout();
  const resize = typeof ResizeObserver==='function' ? new ResizeObserver(layout) : null;
  resize?.observe(stageEl);
  addEventListener('resize',layout,passive);
  let prevTime;
  const visibility = typeof IntersectionObserver==='function' ? new IntersectionObserver(entries=>{
    running=entries[0].isIntersecting;
    prevTime=undefined;
  }) : null;
  visibility?.observe(stageEl);
  function activate(){
    const a=model(previous), b=model(current);
    bind('aFrom',a,32); bind('aInk',a,32,16);
    bind('aTo',b,32); bind('bInk',b,32,16);
    gl.uniform1f(loc.uPrev,previous);
    gl.uniform1f(loc.uScene,current);
    photos.forEach((el,i)=>el.classList.toggle('hero-current',i===CHAPTERS[current].photo));
    // Prepare the next shape between frames, away from the actual cut.
    const next=(current+1)%CHAPTERS.length;
    if(!cache[next]){
      const warm=()=>{ if(!stopped) model(next); };
      if(window.requestIdleCallback) window.requestIdleCallback(warm,{timeout:950});
      else setTimeout(warm,240);
    }
  }
  function go(id,offset=0){
    if (!Number.isInteger(id) || !CHAPTERS[id]) return;
    previous=current; lastAge=age; current=id; age=offset; intro=false;
    activate();
  }
  if (new URLSearchParams(location.search).has('debug')){
    window.__hero={gl,N,go,get chapter(){return current;}};
  }
  activate();
  root.classList.add('gl-on');
  function frame(now){
    if (stopped) return;
    raf=requestAnimationFrame(frame);
    const dt=prevTime===undefined ? 0 : Math.min(.1,(now-prevTime)/1000);
    prevTime=now;
    if(document.hidden || !running) return;
    time+=dt; age+=dt*PLAYBACK_RATE;
    const duration=CHAPTERS[current].arrive+CHAPTERS[current].hold;
    if(age>=duration) go((current+1)%CHAPTERS.length,age-duration);
    const mix=Math.min(1,age/CHAPTERS[current].arrive);
    // Ease the disturbance across the surface even with a fast mouse.
    const follow=1-Math.exp(-9*dt);
    mouse[0]+=(target[0]-mouse[0])*follow;
    mouse[1]+=(target[1]-mouse[1])*follow;
    mouse[2]+=((time-lastMove<.85 ? 1 : 0)-mouse[2])*(1-Math.exp(-4*dt));
    gl.uniform3fv(loc.uMouse,mouse);
    gl.uniform3fv(loc.uRipple,ripple);
    gl.uniform1f(loc.uIntro,intro ? 1 : 0);
    gl.uniform1f(loc.uTime,time);
    gl.uniform1f(loc.uAge,age);
    gl.uniform1f(loc.uLast,lastAge+age);
    gl.uniform1f(loc.uMix,mix);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS,0,N);
    ctx.clearRect(-w/2,-h/2,w,h);
    if(mix<1 && !intro) overlay(previous,lastAge+age,1-ease(mix*2.6));
    overlay(current,age,1);
  }
  raf=requestAnimationFrame(frame);
  function stop(){
    stopped=true;
    cancelAnimationFrame(raf);
    events.abort(); resize?.disconnect(); visibility?.disconnect();
    buffers.forEach(b=>gl.deleteBuffer(b)); gl.deleteTexture(tex); gl.deleteProgram(prog);
    noGL();
  }
  canvas.addEventListener('webglcontextlost',stop,{once:true});
  window.SCLLLT_stopScene=stop;
}
