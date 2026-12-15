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
  ['hall', 1.6, 3.1, 1],
  ['voice', 1.15, 1.65, 2],
  ['sound', 1.1, 1.3, 2],
  ['syntax', 1.45, 2.8, 2],
  ['book', 1.55, 8.6, 3],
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
uniform vec4 uPivot;   // the speaker's elbow (xy) and mouth (zw), measured from the drawing
varying vec3 vColor;
varying float vAlpha, vGlyph, vBig;
const float PI = 3.14159265;
const vec3 gold = vec3(1., .79, .39);
vec2 turn(vec2 p, float a) {
  return mat2(cos(a),sin(a),-sin(a),cos(a))*p;
}
float ease(float x){ return smoothstep(0.,1.,x); }
vec2 circle(float a){ return vec2(cos(a),sin(a)); }

// The book's handwriting: four lines of cursive, the same curve as hand() in the script, so the nib follows the ink.
float handLen(float L){ return L < .5 ? .64 : L < 1.5 ? .6 : L < 2.5 ? .66 : .42; }
vec2 hand(float L, float s){
  float len = handLen(L), w = len*150., ph = L*1.7;
  return vec2(-(.1+len)+s*len-.005*cos(w*s+ph),
    .4-L*.15+.018*sin(w*s+ph)*(.65+.35*sin(len*23.*s+L*2.3))+.03*pow(max(0.,sin(len*31.*s+L*4.1)),8.));
}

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
      // the arch settles back as the hall opens
      p.z -= .25*ease((age-.4)/1.4);
    } else if(k > .5 && k < 5.5){
      // the audience, row by row: a slight, unsynchronised sway; the rims of the heads catch the stage light
      p.x += .004*sin(age*1.1+k*1.7+p.x*9.);
      ink.a *= .75+.25*sin(age*.9-k*.8+p.x*3.);
    } else if(k > 9.5 && k < 10.5){
      // the speaker's head: a small nod and turn while speaking
      p.y += .007*sin(age*3.1);
      p.x += .006*sin(age*1.3);
    } else if(k > 10.5 && k < 11.5){
      // the hand: an open, unhurried gesture about the elbow
      p.xy = uPivot.xy+turn(p.xy-uPivot.xy,.04+.16*sin(age*1.2-1.2));
    } else if(k > 11.5 && k < 12.95){
      // the voice: arcs leave the speaker on both sides, widen and fade
      float f = fract(age*.42+(k-12.)*1.11);
      vec2 d = p.xy-uPivot.zw;
      p.xy = uPivot.zw+d/max(length(d),.001)*(.06+.22*f);
      ink.a *= .85*sin(PI*f)*ease((age-.7)/.6);
    } else if(k > 12.95 && k < 13.35){
      // the slide: the title, then each line, written left to right
      float line = floor((k-13.)*10.+.5);
      float grow = ease((age-.9-line*.45)/.6);
      ink.a *= step(p.x,-.68+.4*grow)*grow;
    } else if(k > 13.35 && k < 13.5){
      // the slide's little chart rises
      float grow = ease((age-2.7)/.7);
      ink.a *= step(p.y,.16+.18*grow)*grow;
    } else if(k > 13.5 && k < 14.5){
      // dust drifting in the spotlight
      p.x += .02*sin(age*.7+p.y*9.);
      p.y += .015*sin(age*.5+p.x*7.);
      ink.a *= .55+.45*sin(age*1.7+p.y*13.);
    } else if(k > 14.5 && k < 15.5){
      // the spotlight comes up
      ink.a *= .3+.7*ease((age-.3)/1.1);
    } else if(k > 16.5 && k < 17.5){
      // the projector comes on: the beam and the screen brighten, with a faint flicker
      ink.a *= ease((age-.35)/.7)*(.85+.15*sin(age*9.+p.x*23.));
    } else if(k > 17.5){
      // the projector's lens
      ink.a *= .3+.7*ease((age-.3)/.5);
    } else if(k > 15.5){
      // near the end, someone in the front row raises a hand: a question
      float rise = ease((age-2.9)/.7);
      p.y -= .2*(1.-rise);
      ink.a *= rise;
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
    // Each piece of the tree carries the moment it appears (k, in scene time): the root first, then each
    // branch drawn downwards from its parent, the node rings as the branches reach them, the words last.
    float grow = ease((age-k)/.22);
    ink.a *= grow;
    p.y += .03*(1.-grow);
    p.z += .02*sin(age*1.2+p.x*3.);
    // the grains never sit quite still
    p.xy += .005*vec2(sin(age*2.3+aRand.y*40.),cos(age*1.9+aRand.z*40.));
  } else if(id == 7.){
    // The scribe writes four lines on a fresh left-hand page, very slowly, left to right, then lifts the pen.
    // The pen is part of the book: it moves with the page, its nib on the curve it is drawing, and each
    // stroke of ink appears only as the nib passes over it (k = 20 + line + .9 * place along the line).
    float pen = clamp((age-.9)/2.15,0.,3.999);
    float L = floor(pen), f = fract(pen);
    float q = clamp(f/.88,0.,1.);
    q = mix(q,ease(q),.35);
    float back = L < 2.5 ? ease((f-.88)/.12) : 0.;
    // the pen glides along the line: it follows the ink's slow rise and fall, not every small wiggle
    vec2 nib = mix(hand(L,q),hand(L+1.,0.),back);
    float base = .4-L*.15-back*.15;
    nib.y = base+.21*(nib.y-base);
    nib.x += .4*.005*cos(handLen(L)*150.*q+L*1.7)*(1.-back);
    float done = ease((age-9.55)/.7);
    float down = ease((age-.45)/.45);
    if(k >= 20.){
      float line = floor(k-20.), sp = fract(k-20.)/.9;
      float wrote = line < L ? 1. : line > L ? 0. : step(sp,q);
      float fresh = line == L ? exp(-90.*max(0.,q-sp)*handLen(L)) : 0.;
      ink.a *= wrote;
      ink.rgb = mix(ink.rgb,gold,.75*fresh);
    } else if(k >= 4.){
      // the pen sways only gently, and rises off the page between lines
      vec2 tip = vec2(.15,.37);
      p.xy = turn(p.xy-tip,.012*sin(age*.9))*.8;
      p.z = .012+.3*max(0.,p.y)+.08*sin(PI*back)+.1*(1.-down)+.26*done;
      p.xy += nib+vec2(.1,.09)*done;
    }
    float u = abs(p.x);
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
    if(aFrom.w >= 4. && aFrom.w < 10.) lag = .05 + .14*r;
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
  float lit = 1.;
  if(id == 9.){
    // The word turns like a card about its centre: "language" swings edge-on, its letters slide into
    // their new order along the thin edge, and the card opens again as the Arabic. It never grows wider
    // than the word, so nothing leaves the frame. The top leads a little, a gentle twist.
    float u = clamp((t-.1*(.5-clamp(a.y,-.5,.5))-.04*r)/.86,0.,1.);
    float za = a.z+.6*a.x, zb = b.z-.6*b.x;
    if(u < .42){
      float th = 1.5708*pow(u/.42,2.);
      p = vec3(a.x*cos(th)+.03*(h-.5)*sin(th),a.y,a.z+.6*a.x*sin(th));
      lit = .5+.5*cos(th);
    } else if(u < .58){
      float m = ease((u-.42)/.16);
      p = vec3(.06*(h-.5)*sin(PI*m+.5),mix(a.y,b.y,m),mix(za,zb,m));   // the card's edge has a little thickness
      lit = 1.35;
    } else {
      float th = 1.5708*pow(1.-(u-.58)/.42,2.);
      p = vec3(b.x*cos(th)+.03*(h-.5)*sin(th),b.y,b.z-.6*b.x*sin(th));
      lit = .5+.5*cos(th);
    }
    e = smoothstep(.42,.58,u);
    fly = .2*sin(PI*u);
  }
  // Small eddies stay local to each stream.
  p += fly*.016*vec3(sin(7.*p.y+5.*t),cos(9.*p.x+6.*t),h-.5);
  vec4 ink = mix(ca,cb,e);
  if(id == 9.) ink.rgb *= lit;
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
  // The lecture hall, from the seats: a speaker at the lectern under a spotlight, the slide behind them inside
  // a campus arch, the audience's heads in the foreground. The speaker and lectern are drawn once on a canvas,
  // each part in its own grey, so every particle knows what it belongs to.
  const podium = raster(620,820,g => {
    const fill = (c,f) => { g.fillStyle = `rgb(${c},${c},${c})`; g.beginPath(); f(); g.fill(); };
    const line = (c,w,f) => { g.strokeStyle = `rgb(${c},${c},${c})`; g.lineWidth = w; g.beginPath(); f(); g.stroke(); };
    // the speaker: gown, an open collar, neck, face, hair
    fill(210,() => { g.moveTo(175,560); g.bezierCurveTo(178,402,222,330,310,320); g.bezierCurveTo(398,330,442,402,445,560); g.closePath(); });
    fill(225,() => { g.moveTo(284,324); g.lineTo(310,378); g.lineTo(336,324); g.closePath(); });
    fill(250,() => g.rect(293,250,34,76));
    fill(250,() => g.ellipse(310,206,42,52,0,0,TAU));
    fill(235,() => { g.ellipse(310,196,46,44,0,Math.PI*1.04,Math.PI*1.96); g.closePath(); });
    // the gesturing forearm and open hand
    line(170,30,() => { g.moveTo(430,452); g.lineTo(492,368); });
    fill(170,() => g.ellipse(500,348,19,26,.45,0,TAU));
    // the lectern: tapering front, its edges, a slanted top, a ring emblem
    fill(120,() => { g.moveTo(178,470); g.lineTo(442,454); g.lineTo(410,800); g.lineTo(210,800); g.closePath(); });
    line(80,7,() => { g.moveTo(178,470); g.lineTo(210,800); g.lineTo(410,800); g.lineTo(442,454); });
    fill(80,() => { g.moveTo(150,454); g.lineTo(468,434); g.lineTo(476,462); g.lineTo(142,482); g.closePath(); });
    line(40,8,() => g.arc(310,612,32,0,TAU));
    // the other hand rests on the lectern's edge
    fill(160,() => g.ellipse(224,452,25,13,-.08,0,TAU));
    // the microphone: a base on the lectern, a gooseneck, the head just below the chin
    fill(40,() => g.rect(254,440,30,10));
    line(40,6,() => { g.moveTo(268,442); g.bezierCurveTo(250,400,256,340,282,316); });
    fill(40,() => g.ellipse(288,304,12,18,.4,0,TAU));
  });
  const PARTS = [250,235,225,210,170,160,120,80,40];
  const POD = { w: .44, h: .58, x: .36, y: .13 };
  const podScale = Math.min(POD.w/podium.aspect,POD.h)/podium.H;
  const podAt = (px,py) => [(px-podium.cx)*podScale+POD.x,(podium.cy-py)*podScale+POD.y];
  const ELBOW = podAt(420,432), MOUTH = podAt(310,236);
  const SPOT = [POD.x,.74];
  function hall() {
    // A compact vignette, kept well inside the frame: a student presents at the lectern beside their slide,
    // under one light, to two rows of listeners seen from behind.
    const r = random(), u = random(), v = random();
    if (r < .3) {
      // the speaker and the lectern (its broad face is thinned out, so the figure keeps most of the grains)
      let x, y, z, c, part;
      do { [x,y,z,c] = sample(podium,POD.w,POD.h,.02); part = PARTS.find(k => Math.abs(k-c) <= 6); }
      while (part === undefined || (part === 120 && random() < .6) || (part === 210 && random() < .3));
      x += POD.x; y += POD.y;
      if (part === 250) return point(x,y,z+.01,10,cream,.82);           // face and neck (they nod together)
      if (part === 235) return point(x,y,z+.012,10,blue,.75);           // hair
      if (part === 225) return point(x,y,z+.005,0,white,.7);            // the open collar
      if (part === 210) return point(x,y,z,0,random() < .2 ? cream : blue,.5);   // the gown
      if (part === 170) return point(x,y,z+.02,11,cream,.8);            // the gesturing hand
      if (part === 160) return point(x,y,z+.035,0,cream,.8);            // the resting hand
      if (part === 120) return point(x,y,z+.03,0,gold,.2);              // the lectern's face, dithered
      if (part === 80) return point(x,y,z+.03,0,gold,.82);              // its edges and top
      return point(x,y,z+.045,0,white,.9);                              // the emblem and the microphone
    }
    if (r < .345) {
      // the screen: its frame, the roller bar above it, and the two cords it hangs from
      if (u < .76) {
        const t = random(), edge = Math.floor(v*4);
        const x = edge < 2 ? -.72+t*.6 : edge === 2 ? -.72 : -.12, y = edge < 2 ? (edge ? .52 : .12) : .12+t*.4;
        return point(x,y,-.2,0,blue,.66);
      }
      if (u < .9) return point(-.75+v*.66,.545+(random()-.5)*.012,-.2,0,cream,.6);
      return point(v < .5 ? -.7 : -.14,.55+random()*.2,-.2,0,cream,.3);
    }
    if (r < .375) return point(-.72+u*.6,.12+v*.4,-.21,17,blue,.08);   // the screen, lit by the projector (k 17)
    if (r < .385) {
      // the projector on the ceiling: a small body on a rod, its lens (k 18)
      if (u < .3) return point(-.02+(v-.5)*.012,.71+random()*.07,-.1,0,cream,.35);
      if (u < .82) return point(-.02+(v-.5)*.11,.69+random()*.035,-.1,0,blue,.6);
      const a = TAU*random(), d = Math.sqrt(random());
      return point(-.075+.014*d*cos(a),.7+.014*d*sin(a),-.09,18,cream,.95);
    }
    if (r < .41) {
      // its beam: from the lens to the whole of the screen, faint (k 17)
      const t = u**.7, tx = -.72+random()*.6, ty = .12+random()*.4;
      return point(-.075+(tx+.075)*t,.7+(ty-.7)*t,-.14,17,cream,.045+.04*random());
    }
    if (r < .45) {
      // the slide: a title and three bulleted lines (k 13.0 to 13.3), and a small chart (k 13.4)
      if (u < .22) {
        const bar = Math.floor(v*3), h = [.1,.16,.13][bar];
        return point(-.27+bar*.045+(random()-.5)*.022,.16+random()*h,-.19,13.4,cream,.5);
      }
      const line = Math.floor(random()*4), w = [.3,.24,.2,.26][line], y = .44-line*.075-(line ? .02 : 0);
      if (line && random() < .15) return point(-.665+(random()-.5)*.012,y+(random()-.5)*.012,-.19,13+line*.1,gold,.75);
      return point(-.63+random()*w,y+(random()-.5)*.008,-.19,13+line*.1,line ? blue : cream,line ? .5 : .75);
    }
    if (r < .53) {
      // one light from above, on the speaker; some of it is dust (k 14)
      const t = u, y = SPOT[1]-t*.92, x = SPOT[0]+(v-.5)*(.03+.3*t);
      if (random() < .25) return point(x,y,-.06,14,gold,.3*random());
      return point(x,y,-.06,15,gold,.08);
    }
    if (r < .565) {
      // its pool on the stage
      const a = TAU*u, d = Math.sqrt(v);
      return point(SPOT[0]+.22*d*cos(a),-.18+.035*d*sin(a),-.04,15,gold,.24*(1-d*.6));
    }
    if (r < .625) {
      // the stage's front edge, curving a little towards the seats, and a faint line where it meets the wall
      if (u < .7) { const x = (v-.5)*1.56; return point(x,-.19-.04*x*x,-.03,0,gold,.7); }
      return point((v-.5)*1.5,.05,-.2,0,cream,.22);
    }
    if (r < .665) {
      // the voice: arcs that leave the speaker on both sides (k 12 + phase)
      const side = u < .5 ? -1 : 1, a = (v-.5)*1.1;
      return point(MOUTH[0]+side*.06*cos(a),MOUTH[1]+.06*sin(a),.01,12+Math.floor(random()*3)*.3,side < 0 ? cream : blue,.55);
    }
    // two rows of listeners, seen from behind, heads rimmed by the stage light (k 1 and 2)
    const row = random() < .45 ? 0 : 1, sc = row ? .78 : .62, seats = row ? 6 : 7;
    const seat = Math.floor(random()*seats), px = (seat-(seats-1)/2)*(1.5/seats)+(row ? .06 : -.03);
    const py = row ? -.66 : -.47;
    if (row === 1 && seat === 2 && random() < .3) {
      // the hand that will rise with a question (k 16)
      const t = random();
      if (t < .75) return point(px+.05*sc+.018*t*sc,py+.03*sc+t*.18*sc,.4,16,blue,.55);
      const a = TAU*random(), d = Math.sqrt(random());
      return point(px+.068*sc+.02*sc*d*cos(a),py+.18*sc+.026*sc*d*sin(a),.4,16,cream,.78);
    }
    if (random() < .42) {
      const a = TAU*random(), d = Math.sqrt(random()), rim = sin(a) > .35 && d > .7;
      return point(px+.045*sc*d*cos(a),py+.055*sc*d*sin(a),.1+.1*row,row+1,rim ? cream : blue,rim ? .72 : .28);
    }
    const t = random()*2-1, w = .11*sc;
    const top = py-.055*sc-.035*sc*Math.sqrt(1-t*t)+.035*sc;
    const y = top-random()*.07*sc, rim = y > top-.008;
    return point(px+t*w,y,.1+.1*row,row+1,rim ? cream : blue,rim ? .5 : .24);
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

  // "an idea finds language", drawn the way a linguist draws it: from S down to the words.
  // [label, x, y, parent, kind]: kind 0 the sentence, 1 a phrase, 2 a word class, 3 a word
  const TREE = [
    ['S',0,.68,-1,0],
    ['NP',-.5,.32,0,1], ['VP',.42,.32,0,1],
    ['Det',-.74,-.04,1,2], ['N',-.27,-.04,1,2], ['V',.13,-.04,2,2], ['NP',.7,-.04,2,1],
    ['N',.7,-.33,6,2],
    ['an',-.74,-.66,3,3], ['idea',-.27,-.66,4,3], ['finds',.13,-.66,5,3], ['language',.7,-.66,7,3]
  ];
  const depth = n => n[3] < 0 ? 0 : 1 + depth(TREE[n[3]]);
  // when each node appears (scene time): one level every .42, the words together at the end, left to right
  const when = TREE.map((n,i) => n[4] === 3 ? 2.15 + (i-8)*.12 : .5 + depth(n)*.42);
  const RING = [.085,.072,.062,0];
  const edges = TREE.map((n,i) => [n[3],i]).filter(([a]) => a >= 0).map(([a,b]) => {
    const A = TREE[a], B = TREE[b], dx = B[1]-A[1], dy = B[2]-A[2], len = Math.hypot(dx,dy);
    const r0 = RING[A[4]]+.012, r1 = B[4] === 3 ? .07 : RING[B[4]]+.012;
    return { x0: A[1]+dx/len*r0, y0: A[2]+dy/len*r0, x1: B[1]-dx/len*r1, y1: B[2]-dy/len*r1,
      len: len-r0-r1, start: B[4] === 3 ? when[b]-.3 : when[a]+.06, dur: B[4] === 3 ? .28 : when[b]-when[a]-.08, leaf: B[4] === 3 };
  });
  const edgeTotal = edges.reduce((a,e) => a+e.len,0);
  function syntax(){
    const v = random(), g = () => (random()+random()+random()-1.5)/1.5;   // a soft, roughly normal spread
    if (v < .62) {
      // a branch, drawn from the parent down: grainy, with gaps, each point appears as the line reaches it
      let pick = random()*edgeTotal, e = edges[edges.length-1];
      for (const x of edges) { if ((pick -= x.len) <= 0) { e = x; break; } }
      const t = random(), spread = random() < .12 ? .05 : .016;
      if (e.leaf && Math.floor(t*14)%2) return syntax();   // the lines down to the words are dotted
      return point(e.x0+(e.x1-e.x0)*t+g()*spread,e.y0+(e.y1-e.y0)*t+g()*spread,(random()-.5)*.04,e.start+e.dur*t,
        e.leaf ? blue : random() < .2 ? blue : white,(e.leaf ? .22 : .34)+.3*random());
    }
    if (v < .92) {
      // each node: a dithered halo of grains round its label, denser at the rim, never a clean circle
      const i = Math.floor(random()*8), [, x, y, , kind] = TREE[i], a = random()*TAU, R = RING[kind];
      const rim = random() < .62, d = rim ? R*(1+g()*.22) : R*Math.sqrt(random())*.95;
      return point(x+cos(a)*d,y+sin(a)*d*.94,(random()-.5)*.03,when[i]+(rim ? 0 : .08),kind ? (rim ? blue : white) : gold,
        rim ? .3+.35*random() : .08+.1*random());
    }
    // a grainy hairline under the sentence, drawn left to right with the words
    const x = -.92+random()*1.84;
    return point(x,-.79+g()*.012,0,2.15+(x+.92)*.25,gold,.15+.25*random());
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
  // the four lines the scribe writes: the same curve as hand() in the shader
  const HAND = [.64,.6,.66,.42];
  function book(){
    if(random()<.115) return quill();
    const u = random(), v = random();
    if (v < .42) {
      // the open book: its edges, the stacked page edges and the spine. The pages are blank, fresh.
      if (v < .04) return point(0,(u-.5)*1.26,0,0,gold);
      const side = random()<.5 ? -1 : 1, z = -.016*Math.floor(random()*4);
      return point(side*(v<.25 ? u*.88 : .88),v<.25 ? (v<.145 ? -.62 : .62) : (u-.5)*1.24,z,0,gold,.69);
    }
    // the handwriting on the left-hand page: cursive scribble with gaps between words and the odd tall loop
    const L = Math.floor(random()*4), s = random(), len = HAND[L];
    if ((s*len*7+L*.37)%1 < .13) return book();
    const w = len*150, ph = L*1.7;
    const x = -(.1+len)+s*len-.005*cos(w*s+ph);
    const y = .4-L*.15+.018*sin(w*s+ph)*(.65+.35*sin(len*23*s+L*2.3))+.03*Math.max(0,sin(len*31*s+L*4.1))**8;
    return point(x+(random()-.5)*.004,y+(random()-.5)*.004,0,20+L+.9*s,random()<.12 ? gold : cream,.86);
  }

  const en = raster(2000,800,g => {
    g.textAlign='center'; g.textBaseline='middle'; g.font='400 275px "Rakkas"';
    g.fillText('language',1000,400);
  });
  const ar = raster(1600,1300,g => {
    g.textAlign='center'; g.textBaseline='middle'; g.direction='rtl';
    g.font='400 435px "Rakkas", "Noto Sans Arabic"'; g.fillText('لغة',800,650);
  });
  function word(arabic) {
    const [x,y,z] = sample(arabic ? ar : en,arabic ? 1.05 : 1.6,arabic ? .92 : .8);
    return point(x,y,z,0,arabic ? gold : white,.83);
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
  for (const name of ['uScale','uSize','uTime','uScene','uPrev','uAge','uLast','uMix','uIntro','uDpr','uMouse','uRipple','uPivot']){
    loc[name] = gl.getUniformLocation(prog,name);
  }
  gl.uniform1f(loc.uDpr,dpr);
  gl.uniform4f(loc.uPivot,ELBOW[0],ELBOW[1],MOUTH[0],MOUTH[1]);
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
      const colour = ['#ffda86','#d7eaf8','#a9cbe6','#fff'], scale = [1.12,1,.86,1.08];
      TREE.forEach(([text,x,y,,kind],i) => label(text,x,y,size*scale[kind],opacity*ease((age-when[i]-.05)/.3),colour[kind]));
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
  // the left and right arrow keys step through the chapters (deliberately not mentioned anywhere on the page)
  addEventListener('keydown',e=>{
    if ((e.key!=='ArrowRight' && e.key!=='ArrowLeft') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t=e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.querySelector('.cmdk[open], dialog[open], .menu-open') || stageEl.getBoundingClientRect().bottom<0) return;
    go((current+(e.key==='ArrowRight' ? 1 : CHAPTERS.length-1))%CHAPTERS.length);
  },{signal:events.signal});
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
