/* SCLLLT15 Motion: time and frames. plan() turns the scenes into a timeline: with music, every scene lasts
   whole bars of the remix, so every cut falls on a downbeat, and a transition is centred on its cut (the
   middle of a zoom punch or a flash is the beat itself). frame() draws any moment: each live scene's words
   on a 2D canvas, its background on the GPU, the two through a transition, then glow, grain and the punch
   of the beat and of the climax. The preview and the exported file are made by the same function. */
(function (G) {
  'use strict';
  const RN = G.MOTION_RENDER = {}, K = G.MOTION_KINETIC, GL = G.MOTION_GL;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // how long each transition takes, in seconds, before it is fitted to the scenes and the bar
  RN.TDUR = { cut: 0, flash: 0.4, glitch: 0.45, zoom: 0.6, whip: 0.5, push: 0.6, swirl: 1.0, liquid: 1.1, burn: 1.2, star: 0.9, ripple: 0.9, kaleido: 1.0, fade: 0.8 };

  /* ---------- the timeline ---------- */
  // arr: the music's remix (audio.js) or null. Scenes carry bars (with music) and dur (seconds, without)
  RN.plan = function (project, arr) {
    const sc = project.scenes, items = [], synced = !!(arr && arr.bars && arr.bars.length && project.music && project.music.sync !== false);
    let total, beat = 0.5;
    if (synced) {
      const bt = k => k < arr.bars.length ? arr.bars[k].t : arr.total;
      let b = 0;
      sc.forEach((s, i) => { const n = Math.max(1, Math.round(s.bars || 1)); const start = bt(b); b += n; const end = i === sc.length - 1 ? arr.total : bt(b); items.push({ scene: s, i, start, end, bar: b - n, bars: n }); });
      total = arr.total;
      const ds = arr.beats.slice(1).map((x, i) => x - arr.beats[i]).sort((a, b) => a - b); beat = ds[ds.length >> 1] || 0.5;
    } else {
      let acc = 0; sc.forEach((s, i) => { const d = Math.max(0.6, s.dur || 3); items.push({ scene: s, i, start: acc, end: acc + d }); acc += d; });
      total = acc; beat = arr && arr.beat ? arr.beat : 0.5;
    }
    items.forEach((it, i) => {
      it.len = it.end - it.start;
      const prev = items[i - 1];
      if (!prev) { it.tin = 0; return; }
      const tr = prev.scene.trans || { kind: 'fade' }, kind = tr.kind || 'fade';
      const want = (RN.TDUR[kind] ?? 0.8) * (tr.speed || 1);
      it.tin = kind === 'cut' ? 0 : Math.min(want, prev.len * 0.45, it.len * 0.45, synced ? beat * 4 : 2);
    });
    items.forEach((it, i) => { const next = items[i + 1]; it.tout = next ? next.tin : 0; it.visFrom = it.start - it.tin / 2; it.visTo = it.end + it.tout / 2;
      // the scene's beats, on its own clock (0 = its cut)
      const src = synced ? arr.beats : (() => { const out = []; for (let x = 0; x < total + 1; x += beat) out.push(x); return out; })();
      it.beats = src.filter(b => b >= it.visFrom - 0.01 && b <= it.visTo).map(b => b - it.start);
      it.exitAt = next && (it.scene.trans || {}).kind === 'cut' ? it.len - 0.3 : null;
    });
    return { items, total: Math.max(0.1, total), beat, synced };
  };

  /* the moments for the sound effects: whooshes under the transitions, and what the words ask for */
  RN.cues = function (project, plan) {
    const out = [];
    plan.items.forEach((it, i) => {
      const prev = plan.items[i - 1];
      if (prev && it.tin > 0) { const kind = (prev.scene.trans || {}).kind; out.push({ t: it.start, kind: 'whoosh', len: it.tin, v: kind === 'fade' || kind === 'liquid' || kind === 'ripple' ? 0.5 : 1, pan: kind === 'whip' ? 0.3 : 0 }); }
      for (const c of K.cues(project, it.scene, { beats: it.beats, beat: plan.beat, dur: it.len })) out.push({ ...c, t: it.start + c.t });
    });
    return out.filter(c => c.t >= 0 && c.t < plan.total).sort((a, b) => a.t - b.t);
  };

  /* ---------- a player: one GPU renderer and two layer canvases ---------- */
  RN.player = function (canvas, o = {}) {
    const r = GL.create(canvas, { preserve: o.preserve });
    const layers = [0, 1].map(() => { const c = document.createElement('canvas'); return { c, ctx: c.getContext('2d') }; });
    const P = {
      r, canvas,
      /* one frame. m: { plan, scale, env (pulse, 60/s), intensity (60/s), react } */
      frame(project, t, m) {
        const F = K.FORMATS[project.fmt] || K.FORMATS.story, s = m.scale || 0.5, W = Math.round(F.w * s / 2) * 2, H = Math.round(F.h * s / 2) * 2;
        r.size(W, H); for (const L of layers) if (L.c.width !== W || L.c.height !== H) { L.c.width = W; L.c.height = H; }
        const plan = m.plan, items = plan.items;
        let live = items.filter(it => t >= it.visFrom && t < it.visTo);
        if (!live.length && items.length) live = [t <= 0 ? items[0] : items[items.length - 1]];
        live = live.slice(-2);
        const fi = Math.max(0, Math.floor(t * 60)), react = m.react ?? 0.6;
        const pulse = m.env ? (m.env[fi] || 0) * react : 0, inten = m.intensity ? (m.intensity[Math.min(m.intensity.length - 1, fi)] ?? 0.5) : 0.5;
        const look = project.look || {};
        live.forEach((it, slot) => {
          const lt = t - it.start, info = { scale: W / F.w, beats: it.beats, beat: plan.beat, dur: it.len, pulse, intensity: inten, time: t, exitAt: it.exitAt, music: null };
          // a scene that is not in its transition yet fades from nothing only at the very start of the video
          info.fade = it.i === 0 && t < 0.25 ? clamp(t / 0.25 + 0.2) : 1;
          K.draw(layers[slot].ctx, project, it.scene, lt, info);
          r.scene(slot, K.bgOf(project, it.scene, lt, info), layers[slot].c);
        });
        const th = G.SCL.themeById(project.theme || 'navy'), colors = [th.bg, th.bg2, th.acc, th.dark ? th.m2 : th.m1].map(GL.hex);
        // the climax: a punch of light, scale and colour fringing when the hero scene lands on its downbeat
        let punch = 0; for (const it of items) if (it.scene.hero && t >= it.start - 0.02 && t < it.start + 0.9) punch = Math.max(punch, Math.exp(-(t - it.start) * 5.5));
        const fr = { a: 0, colors, t, intensity: inten, pulse, bloom: (look.bloom ?? 0.45) * (th.dark ? 0.7 : 0.3), threshold: th.dark ? 0.72 : 0.92, grain: look.grain ?? 0.035, vignette: look.vignette ?? 0.4,
          zoom: 1 + pulse * 0.006 + punch * 0.05, chroma: Math.max(0, pulse - 0.55) * 1.6 * react + punch * 1.6, flash: punch * (look.punch ?? 0.3),
          bars: look.bars ? 0.5 - 0.5 * (F.w / F.h) / 2.39 : 0, fade: clamp(t / 0.12) * (project.look && project.look.fadeOut === false ? 1 : clamp((plan.total - t) / 0.35)) };
        if (live.length === 2) {
          const [a, b] = live, prev = a, kind = ((prev.scene.trans || {}).kind) || 'fade';
          fr.b = 1; fr.trans = kind; fr.p = clamp((t - b.visFrom) / Math.max(0.01, b.tin)); fr.dir = ((prev.scene.trans || {}).dir) || (prev.i % 2 ? -1 : 1); fr.seed = (prev.scene.seed || 1) * 0.7;
          if (kind === 'flash') fr.flash = 0;
        }
        r.frame(fr);
      },
      dispose() { r.dispose(); }
    };
    return P;
  };
})(window);
