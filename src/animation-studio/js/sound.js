/* SCLLLT15 Motion: sound. Original music made here with Web Audio (seeded, so the same choice always gives
   the same piece and it is ours to use anywhere), arranged around the video's cuts and ending on a chord;
   your own audio file with beat finding; whooshes and hits on transitions; and the final mix cut to the
   video's length, with an energy curve the picture can react to. Nothing is fetched from a music service. */
(function (G) {
  'use strict';
  const SCL = G.SCL, S = G.MOTION_SOUND = {};
  const RATE = 48000, hz = m => 440 * Math.pow(2, (m - 69) / 12);

  S.MOODS = [
    ['calm', 'Calm', 'Soft chords and a few plucked notes. For quotes, thanks and calm announcements.', 76],
    ['bright', 'Bright', 'A light plucked pattern with a soft beat. For the call for papers and good news.', 108],
    ['pulse', 'Pulse', 'A steady beat and bass. For countdowns, deadlines and recaps.', 120],
    ['cinematic', 'Cinematic', 'Low strings, rising swells into every cut and a hit when the scene changes. For big announcements.', 90],
    ['lofi', 'Lo-fi', 'Warm keys over a lazy, swung beat with a little vinyl crackle. For relaxed posts.', 82],
    ['maqam', 'Maqam', 'An oud-like melody in maqam Hijaz over a frame drum in the maqsum rhythm.', 96],
    ['ticks', 'Clock', 'A ticking clock over a low swell. For "days to go" and last calls.', 60]
  ];

  /* ---------- instruments ---------- */
  function kit(ac, out, r) {
    const noise = (() => { const b = ac.createBuffer(1, RATE * 2, RATE), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b; })();
    const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
    const nz = (t, len) => { const s = ac.createBufferSource(); s.buffer = noise; s.start(t, r() * 0.8, len); return s; };
    return {
      pad(t, dur, notes, vol = 0.05, type = 'sawtooth', cut = 900) {
        for (const m of notes) for (const det of [-6, 5]) {
          const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
          o.type = type; o.frequency.value = hz(m); o.detune.value = det; f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.3;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / notes.length, t + Math.min(1.2, dur * 0.4)); g.gain.setValueAtTime(vol / notes.length, t + Math.max(0.05, dur - 0.2)); g.gain.linearRampToValueAtTime(0, t + dur + 1.2);
          o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + dur + 1.3);
        }
      },
      pluck(t, m, vel = 0.2, oud = false) {
        const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
        o.type = oud ? 'sawtooth' : 'triangle'; o2.type = 'sine'; o.frequency.value = hz(m); o2.frequency.value = hz(m + 12);
        if (oud) { o.frequency.setValueAtTime(hz(m) * 1.012, t); o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.05); }
        f.type = 'lowpass'; f.frequency.setValueAtTime(oud ? 2600 : 4200, t); f.frequency.exponentialRampToValueAtTime(oud ? 500 : 900, t + 0.5);
        env(g, t, 0.004, vel, oud ? 0.9 : 0.7);
        const g2 = ac.createGain(); g2.gain.value = 0.25;
        o.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(out); o.start(t); o2.start(t); o.stop(t + 1.2); o2.stop(t + 1.2);
      },
      keys(t, m, vel = 0.12, len = 1.4) {   // a soft electric-piano note: sine with a bell partial
        const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
        o.type = 'sine'; o.frequency.value = hz(m); o2.type = 'sine'; o2.frequency.value = hz(m) * 4.01; g2.gain.value = 0.18;
        env(g, t, 0.006, vel, len);
        o.connect(g); o2.connect(g2).connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + len + 0.1); o2.stop(t + len + 0.1);
      },
      bass(t, m, len, vol = 0.18) {
        const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = 380;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
      },
      kick(t, vol = 0.7) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); env(g, t, 0.002, vol, 0.32); o.connect(g).connect(out); o.start(t); o.stop(t + 0.4); },
      snare(t, vol = 0.18) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.6; env(g, t, 0.002, vol, 0.16); nz(t, 0.25).connect(f).connect(g).connect(out); },
      hat(t, vol = 0.06) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 7500; env(g, t, 0.001, vol, 0.05); nz(t, 0.08).connect(f).connect(g).connect(out); },
      doum(t, vol = 0.55) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.2); env(g, t, 0.003, vol, 0.42); o.connect(g).connect(out); o.start(t); o.stop(t + 0.5); },
      tak(t, vol = 0.22) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 1.4; env(g, t, 0.001, vol, 0.07); nz(t, 0.1).connect(f).connect(g).connect(out); },
      tick(t, vol = 0.12, hi = false) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = hi ? 4200 : 3000; f.Q.value = 8; env(g, t, 0.0005, vol, 0.025); nz(t, 0.04).connect(f).connect(g).connect(out); },
      cymbal(t, vol = 0.08, len = 1.6) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 5200; env(g, t, 0.004, vol, len); nz(t, len + 0.1).connect(f).connect(g).connect(out); },
      /* rising noise into a moment: the swell before a cut */
      riser(t, len, vol = 0.1) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.Q.value = 2.2;
        f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(6000, t + len);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.96); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05);
        nz(t, len + 0.1).connect(f).connect(g).connect(out); },
      /* the hit on a cut: a low boom with a burst of air */
      impact(t, vol = 0.6) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.9); env(g, t, 0.004, vol, 1.3); o.connect(g).connect(out); o.start(t); o.stop(t + 1.5);
        const f = ac.createBiquadFilter(), g2 = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 1200; env(g2, t, 0.002, vol * 0.4, 0.5); nz(t, 0.6).connect(f).connect(g2).connect(out); },
      /* a whoosh across a transition: noise swept up then down */
      whoosh(t, len, vol = 0.22) { const f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; f.type = 'bandpass'; f.Q.value = 1.6;
        f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(3800, t + len * 0.55); f.frequency.exponentialRampToValueAtTime(700, t + len);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        const src = nz(t, len + 0.1); if (p) { p.pan.setValueAtTime(-0.6, t); p.pan.linearRampToValueAtTime(0.6, t + len); src.connect(f).connect(p).connect(g).connect(out); } else src.connect(f).connect(g).connect(out); },
      crackle(t0, t1, vol = 0.05) { for (let t = t0; t < t1; t += 0.03 + r() * 0.12) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 2500; env(g, t, 0.0005, vol * (0.3 + r()), 0.008); nz(t, 0.02).connect(f).connect(g).connect(out); } }
    };
  }
  function room(ac, sec = 2.2) {
    const c = ac.createConvolver(), n = Math.round(RATE * sec), b = ac.createBuffer(2, n, RATE), r = SCL.rng(11);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    c.buffer = b; return c;
  }
  function bus(ac, wetAmt = 0.28) {
    const master = ac.createGain(); master.gain.value = 0.9;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    const dry = ac.createGain(), wet = ac.createGain(), rev = room(ac); wet.gain.value = wetAmt;
    dry.connect(master); wet.connect(rev).connect(master); master.connect(comp).connect(ac.destination);
    const b = ac.createGain(); b.connect(dry); b.connect(wet); return b;
  }
  function normalise(buffer, peakTo = 0.84) {
    let pk = 0; for (let c = 0; c < buffer.numberOfChannels; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; } }
    const gain = pk > 0 ? Math.min(6, peakTo / pk) : 1;
    for (let c = 0; c < buffer.numberOfChannels; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= gain; }
  }

  /* ---------- the pieces ---------- */
  const PROG = {
    calm: [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 61]],
    bright: [[43, 50, 55, 59], [50, 57, 62, 66], [52, 59, 62, 67], [48, 55, 60, 64]],
    pulse: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]],
    cinematic: [[38, 45, 50, 53], [34, 41, 46, 50], [41, 48, 53, 57], [36, 43, 48, 52]],
    lofi: [[50, 54, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 61, 64, 67]]
  };
  const HIJAZ = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78];
  /* cuts: seconds where scenes change; the piece swells into them, marks them, and ends on a chord */
  S.make = async function (mood, seconds, seed = 1, cuts = []) {
    const def = S.MOODS.find(m => m[0] === mood) || S.MOODS[0], bpm = def[3], beat = 60 / bpm, len = Math.ceil(seconds + 3);
    const ac = new OfflineAudioContext(2, len * RATE, RATE), r = SCL.rng(seed * 97 + mood.length);
    const out = bus(ac, mood === 'cinematic' ? 0.42 : 0.28), K = kit(ac, out, r), beats = [];
    for (let t = 0; t < seconds + 0.01; t += beat) beats.push(+t.toFixed(4));
    const endAt = Math.max(beat * 4, seconds - 2.2);   // the patterns stop here and the last chord rings
    const bars = Math.ceil(endAt / (beat * 4));
    const live = t => t < endAt - 0.02;
    if (mood === 'maqam') {
      K.pad(0, endAt, [50, 57], 0.035);
      let deg = 4;
      for (let b = 0; b < bars; b++) for (let s = 0; s < 8; s++) {
        const t = (b * 8 + s) * beat / 2; if (!live(t)) continue;
        if ([0, 4].includes(s)) K.doum(t); if ([1, 3, 6].includes(s)) K.tak(t, s === 6 ? 0.16 : 0.22);
        if (b % 4 === 3 && s > 4) continue;
        if (r.chance(s % 2 ? 0.45 : 0.8)) { deg = Math.max(0, Math.min(HIJAZ.length - 1, deg + r.pick([-1, -1, 1, 1, 0, 2, -2]))); K.pluck(t, HIJAZ[deg], 0.16 + r() * 0.06, true); }
      }
      K.doum(endAt, 0.6); K.pluck(endAt, 62, 0.22, true); K.pluck(endAt + 0.02, 69, 0.14, true); K.pad(endAt, 2.2, [50, 57, 62], 0.05);
    } else if (mood === 'ticks') {
      K.pad(0, endAt, [38, 45, 50], 0.05);
      for (let i = 0; i < beats.length; i++) if (live(beats[i])) K.tick(beats[i], 0.14, i % 4 === 0);
      for (let b = 0; b < bars; b += 2) K.pluck(b * 4 * beat, 74, 0.05);
      K.impact(endAt, 0.35); K.pad(endAt, 2.2, [38, 45, 50, 57], 0.05);
    } else {
      const prog = PROG[mood] || PROG.calm, swing = mood === 'lofi' ? beat * 0.12 : 0;
      for (let b = 0; b < bars; b++) {
        const t0 = b * 4 * beat, ch = prog[b % prog.length], barLen = Math.min(4 * beat, endAt - t0); if (barLen <= 0) break;
        if (mood === 'cinematic') { K.pad(t0, barLen, ch, 0.07, 'sawtooth', 700); K.bass(t0, ch[0] - 12, barLen, 0.12); }
        else if (mood === 'lofi') { for (const m of ch) K.keys(t0 + r() * 0.03, m, 0.05, beat * 3.6); }
        else K.pad(t0, barLen, ch, mood === 'pulse' ? 0.035 : 0.05);
        for (let s = 0; s < 8; s++) {
          const t = t0 + s * beat / 2 + (s % 2 ? swing : 0); if (!live(t)) continue;
          if (mood === 'calm') { if (r.chance(0.42)) K.pluck(t, ch[1 + (r.int(0, 2))] + 12, 0.08 + r() * 0.05); }
          else if (mood === 'bright') { K.pluck(t, ch[[1, 2, 3, 2][s % 4]] + 12, s % 2 ? 0.07 : 0.11); if (s === 0 || s === 4) K.kick(t, 0.45); if (s % 2) K.hat(t, 0.035); }
          else if (mood === 'pulse') { if (s % 2 === 0) K.kick(t, 0.62); else K.hat(t, 0.05); if (s === 2 || s === 6) K.snare(t, 0.12); K.bass(t, ch[0] - 12, beat / 2 * 0.9); if (r.chance(0.25)) K.pluck(t, ch[r.int(1, 3)] + 12, 0.06); }
          else if (mood === 'cinematic') { if (s === 0) K.kick(t, 0.5); if (s % 2 === 0 && r.chance(0.5)) K.pluck(t, ch[r.int(1, 3)] + 24, 0.05); }
          else if (mood === 'lofi') { if (s === 0 || s === 5) K.kick(t, 0.5); if (s === 2 || s === 6) K.snare(t, 0.1); K.hat(t, s % 2 ? 0.025 : 0.04); if (r.chance(0.3)) K.keys(t, ch[r.int(1, ch.length - 1)] + 12, 0.05, 0.8); }
        }
      }
      if (mood === 'lofi') K.crackle(0, seconds + 1, 0.05);
      // the ending: the home chord, held while the picture settles
      const home = prog[0];
      if (mood === 'lofi') for (const m of home) K.keys(endAt, m, 0.07, 2.6); else K.pad(endAt, 2.2, home, mood === 'cinematic' ? 0.09 : 0.06);
      if (mood !== 'calm') K.kick(endAt, 0.5);
      K.pluck(endAt, home[home.length - 1] + 12, 0.1);
      if (mood === 'cinematic') K.impact(endAt, 0.45);
    }
    // the cuts: a swell into each and a soft cymbal on it (cinematic: a riser and a hit)
    for (const c of cuts) {
      if (c < 0.5 || c > seconds - 0.4) continue;
      if (mood === 'cinematic') { K.riser(Math.max(0, c - 1.6), 1.6, 0.09); K.impact(c, 0.5); }
      else if (mood !== 'ticks') K.cymbal(c, mood === 'calm' || mood === 'lofi' ? 0.035 : 0.06, 1.4);
    }
    const buffer = await ac.startRendering();
    normalise(buffer);
    return { buffer, bpm, beats, beat, source: { title: def[1] + ' (made in SCLLLT15 Motion)', creator: 'SCLLLT15 Motion', licence: 'Original, free to use', link: '' } };
  };

  /* ---------- your own file ---------- */
  S.load = async function (file) {
    const ac = new (G.AudioContext || G.webkitAudioContext)();
    const buffer = await ac.decodeAudioData(await file.arrayBuffer()); ac.close();
    const b = S.beats(buffer);
    return { buffer, ...b, source: { title: file.name.replace(/\.[^.]+$/, ''), creator: '', licence: '', link: '' } };
  };

  /* beats: an energy novelty curve, its tempo by autocorrelation, then the phase that lines up best */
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

  /* ---------- the mix: the track from its start point, faded, cut to the video, with transition sounds ---------- */
  // o.sfx: [{ at, len }] whooshes across transitions; o.hit: a hit at 0
  S.mix = async function (track, seconds, o = {}) {
    const sfx = o.sfx || [];
    if ((!track || !track.buffer) && !sfx.length) return null;
    const ac = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
    if (track && track.buffer) {
      const src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = track.buffer; const v = track.volume ?? 0.9, fin = track.fadeIn ?? 0.15, fout = Math.min(track.fadeOut ?? 1.2, seconds / 2);
      g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(v, fin); g.gain.setValueAtTime(v, Math.max(fin, seconds - fout)); g.gain.linearRampToValueAtTime(0, seconds);
      src.connect(g).connect(ac.destination); src.start(0, track.offset || 0);
    }
    if (sfx.length) {
      const g = ac.createGain(); g.gain.value = o.sfxVolume ?? 0.8; g.connect(ac.destination);
      const K = kit(ac, g, SCL.rng(5));
      for (const s of sfx) { K.whoosh(Math.max(0, s.at - s.len * 0.55), Math.max(0.3, s.len * 1.1), 0.22); if (s.hit) K.impact(s.at, 0.3); }
    }
    return ac.startRendering();
  };

  /* how hard the music hits, 60 times a second (0..1): onsets of the low end, held briefly */
  S.envelope = function (buffer, seconds) {
    const n = Math.ceil(seconds * 60), env = new Float32Array(n); if (!buffer) return env;
    const d = buffer.getChannelData(0), sr = buffer.sampleRate, hop = sr / 60;
    let lp = 0, prev = 0, peak = 1e-6; const raw = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; const a = Math.floor(i * hop), b = Math.min(d.length, Math.floor((i + 1) * hop));
      for (let k = a; k < b; k++) { lp += (d[k] - lp) * 0.02; s += lp * lp; } const e = Math.sqrt(s / Math.max(1, b - a)); raw[i] = Math.max(0, e - prev * 1.05); prev = e; if (raw[i] > peak) peak = raw[i]; }
    let v = 0; for (let i = 0; i < n; i++) { v = Math.max(raw[i] / peak, v * 0.86); env[i] = Math.min(1, v * 1.4); }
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
