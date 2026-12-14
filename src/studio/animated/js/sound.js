/* SCLLLT15 Motion: sound. Real recorded music from the studio's library (public domain, CC0, from
   FreePD.com) or people's own files (kept in their browser), real sound effects (CC0, from Kenney and
   artisticdude on OpenGameArt) placed on the picture's own moments, beat finding, and the final mix cut to
   the video's length, with an energy curve the picture can react to. Nothing is synthesised. */
(function (G) {
  'use strict';
  const S = G.MOTION_SOUND = {};
  const RATE = 48000;
  let ac0 = null; const actx = () => ac0 || (ac0 = new (G.AudioContext || G.webkitAudioContext)());
  const decode = async ab => { const c = actx(); return await new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }); };

  /* ---------- the library ---------- */
  S.MOODS = [['all', 'All'], ['bright', 'Bright'], ['piano', 'Piano'], ['cinematic', 'Cinematic'], ['world', 'Middle Eastern'], ['electronic', 'Electronic'], ['lofi', 'Lo-fi & jazz'], ['playful', 'Playful'], ['calm', 'Calm']];
  let catalog = null;
  S.catalog = async () => { if (catalog) return catalog; try { catalog = await (await fetch('music/catalog.json')).json(); } catch (e) { catalog = { tracks: [] }; } return catalog; };
  S.trackInfo = id => catalog && catalog.tracks.find(t => t.id === id);
  const bufs = new Map();
  /* a library track, decoded once */
  S.library = async id => {
    if (bufs.has(id)) return bufs.get(id);
    const cat = await S.catalog(), t = cat.tracks.find(x => x.id === id); if (!t) throw new Error('No such track: ' + id);
    const p = (async () => { const buffer = await decode(await (await fetch('music/' + t.file)).arrayBuffer());
      const beat = t.bpm ? 60 / t.bpm : 0, beats = []; if (beat) for (let x = t.firstBeat || 0; x < buffer.duration; x += beat) beats.push(+x.toFixed(4));
      return { id, buffer, bpm: t.bpm, beat, beats, source: { title: t.title, creator: t.composer, licence: t.licence, link: t.source } }; })();
    bufs.set(id, p); p.catch(() => bufs.delete(id)); return p;
  };
  /* people's own file (from the file picker, or from the browser's media store) */
  S.fromFile = async (data, name) => {
    const buffer = await decode(data instanceof ArrayBuffer ? data.slice(0) : await data.arrayBuffer());
    return { buffer, ...S.beats(buffer), source: { title: String(name || '').replace(/\.[^.]+$/, ''), creator: '', licence: '', link: '' } };
  };

  /* ---------- sound effects ---------- */
  const SFX = { whoosh: 8, key: 2, pop: 2, ding: 3, boom: 1, rise: 1, tick: 1 };
  let sfx = null;
  S.sfx = async () => {
    if (sfx) return sfx;
    sfx = (async () => { const out = {};
      await Promise.all(Object.entries(SFX).flatMap(([k, n]) => Array.from({ length: n }, async (_, i) => { try { const b = await decode(await (await fetch(`sfx/${k}-${i + 1}.m4a`)).arrayBuffer()); (out[k] = out[k] || [])[i] = b; } catch (e) { } })));
      for (const k of Object.keys(out)) out[k] = out[k].filter(Boolean);
      return out; })();
    return sfx;
  };

  /* ---------- beats: an energy novelty curve, its tempo by autocorrelation, then the best phase ---------- */
  S.beats = function (buffer) {
    const d = buffer.getChannelData(0), d2 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : d, sr = buffer.sampleRate, hop = 512, win = 1024;
    const n = Math.floor((d.length - win) / hop); if (n < 16) return { bpm: 0, beats: [], beat: 0 };
    const e = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0, prev = 0; for (let k = 0; k < win; k += 2) { const v = (d[i * hop + k] + d2[i * hop + k]) * 0.5, hp = v - prev; prev = v; s += hp * hp; } e[i] = Math.log(1e-6 + s); }
    const nov = new Float32Array(n); for (let i = 1; i < n; i++) nov[i] = Math.max(0, e[i] - e[i - 1]);
    const mean = nov.reduce((a, b) => a + b, 0) / n; for (let i = 0; i < n; i++) nov[i] = Math.max(0, nov[i] - mean);
    const fps = sr / hop, lo = Math.round(fps * 60 / 180), hi = Math.round(fps * 60 / 70);
    let best = lo, bv = -1;
    for (let lag = lo; lag <= hi; lag++) { let s = 0; for (let i = lag; i < n; i++) s += nov[i] * nov[i - lag]; const bpm = 60 * fps / lag; s *= 1 + 0.15 * Math.exp(-Math.pow((bpm - 110) / 40, 2)); if (s > bv) { bv = s; best = lag; } }
    let ph = 0, pv = -1;
    for (let p = 0; p < best; p++) { let s = 0; for (let i = p; i < n; i += best) s += nov[i]; if (s > pv) { pv = s; ph = p; } }
    const beat = best / fps, beats = []; for (let i = ph; i < n; i += best) beats.push(+(i / fps).toFixed(4));
    return { bpm: Math.round(600 * fps / best) / 10, beats, beat };
  };

  /* the best place to start: the stretch of the video's length with the most life in it, starting on a beat */
  S.bestStart = function (track, seconds) {
    const b = track.buffer, len = b.duration; if (len <= seconds + 1) return 0;
    const env = S.envelope(b, len, true), fps = 60, W = Math.round(seconds * fps); let best = 0, bv = -1, run = 0;
    for (let i = 0; i < Math.min(env.length, W); i++) run += env[i];
    for (let i = 0; i + W < env.length; i++) { const score = run + env[i] * 6; if (score > bv && i / fps < len - seconds - 0.5) { bv = score; best = i; } run += env[i + W] - env[i]; }
    let at = best / fps;
    if (track.beats && track.beats.length) { const nb = track.beats.reduce((a, x) => Math.abs(x - at) < Math.abs(a - at) ? x : a, track.beats[0]); at = nb; }
    return Math.max(0, +at.toFixed(2));
  };

  /* ---------- the mix: the track from its start point, faded, cut to the video, with the effects ---------- */
  // o.cues: [{ t, kind }] from MOTION.cues; o.sfxVolume 0..1
  S.mix = async function (track, seconds, o = {}) {
    const cues = o.cues || [], fx = cues.length ? await S.sfx() : null;
    if ((!track || !track.buffer) && !cues.length) return null;
    const ac = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
    if (track && track.buffer) {
      const src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = track.buffer; const v = track.volume ?? 0.9, fin = track.fadeIn ?? 0.12, fout = Math.min(track.fadeOut ?? 1.4, seconds / 2), off = track.offset || 0;
      if (track.buffer.duration - off < seconds) { src.loop = true; src.loopStart = 0; src.loopEnd = track.buffer.duration; }
      g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(v, fin); g.gain.setValueAtTime(v, Math.max(fin, seconds - fout)); g.gain.linearRampToValueAtTime(0, seconds);
      // the music dips a little under each whoosh, the way an editor would ride it
      if (o.duck !== false) for (const c of cues) if (c.kind === 'whoosh' && c.t > fin + 0.2 && c.t < seconds - fout - 0.6) { g.gain.setValueAtTime(v, c.t - 0.05); g.gain.linearRampToValueAtTime(v * 0.72, c.t + 0.12); g.gain.linearRampToValueAtTime(v, c.t + 0.6); }
      src.connect(g).connect(ac.destination); src.start(0, off % track.buffer.duration);
    }
    if (fx && cues.length) {
      const bus = ac.createGain(); bus.gain.value = o.sfxVolume ?? 0.7; bus.connect(ac.destination);
      const play = (buf, t, vol, rate = 1, pan = 0) => { if (!buf || t < 0 || t > seconds) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol;
        if (ac.createStereoPanner && pan) { const p = ac.createStereoPanner(); p.pan.value = pan; s.connect(g).connect(p).connect(bus); } else s.connect(g).connect(bus); s.start(t); };
      let w = 0;
      for (const c of cues) {
        if (c.kind === 'whoosh' && fx.whoosh) { const pick = fx.whoosh[(w++ * 3) % fx.whoosh.length]; play(pick, Math.max(0, c.t - 0.05), 0.85, c.len > 1 ? 0.85 : 1, c.trans === 'push' || c.trans === 'wipe' ? 0.25 : 0); if (c.trans === 'flash' && fx.boom) play(fx.boom[0], c.t + 0.15, 0.35); }
        else if (c.kind === 'key' && fx.key) play(fx.key[c.i % fx.key.length], c.t, 0.28, 0.94 + ((c.i * 37) % 13) / 100);
        else if (c.kind === 'pop' && fx.pop) play(fx.pop[c.i % fx.pop.length], c.t, 0.55, 1 + (c.i % 3) * 0.06);
        else if (c.kind === 'ding' && fx.ding) play(fx.ding[0], c.t, 0.5);
      }
    }
    return ac.startRendering();
  };

  /* how hard the music hits, 60 times a second (0..1): onsets of the low end, held briefly */
  S.envelope = function (buffer, seconds, raw) {
    const n = Math.ceil(seconds * 60), env = new Float32Array(n); if (!buffer) return env;
    const d = buffer.getChannelData(0), sr = buffer.sampleRate, hop = sr / 60;
    let lp = 0, prev = 0, peak = 1e-6; const r = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; const a = Math.floor(i * hop), b = Math.min(d.length, Math.floor((i + 1) * hop));
      for (let k = a; k < b; k++) { lp += (d[k] - lp) * 0.02; s += lp * lp; } const e = Math.sqrt(s / Math.max(1, b - a)); r[i] = raw ? e : Math.max(0, e - prev * 1.05); prev = e; if (r[i] > peak) peak = r[i]; }
    if (raw) { for (let i = 0; i < n; i++) env[i] = r[i] / peak; return env; }
    let v = 0; for (let i = 0; i < n; i++) { v = Math.max(r[i] / peak, v * 0.86); env[i] = Math.min(1, v * 1.4); }
    return env;
  };

  /* lengths that put every cut on the beat: each scene lasts a whole number of beat pairs */
  S.fitScenes = function (project, beat) {
    if (!beat) return;
    const sc = project.scenes, unit = beat * 2;
    sc.forEach((s, i) => {
      const next = sc[i + 1], tin = next && s.trans !== 'cut' ? Math.min(s.transDur ?? 0.7, next.dur * 0.45, s.dur * 0.45) : 0;
      const L = Math.max(unit, Math.round((s.dur - tin) / unit) * unit);
      s.dur = +(L + tin).toFixed(3);
    });
  };
})(window);
