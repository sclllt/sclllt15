/* SCLLLT15 Motion: sound. Original music made here with Web Audio (seeded, so the same choice always gives
   the same piece and it is ours to use anywhere), your own audio file, beat finding, and the final mix
   cut to the video's length. Nothing is fetched from a music service. */
(function (G) {
  'use strict';
  const SCL = G.SCL, S = G.MOTION_SOUND = {};
  const RATE = 48000, hz = m => 440 * Math.pow(2, (m - 69) / 12);

  S.MOODS = [
    ['calm', 'Calm', 'Soft chords and a few plucked notes. For quotes, thanks and calm announcements.', 76],
    ['bright', 'Bright', 'A light plucked pattern with a soft beat. For the call for papers and good news.', 108],
    ['pulse', 'Pulse', 'A steady beat and bass. For countdowns, deadlines and recaps.', 120],
    ['maqam', 'Maqam', 'An oud-like melody in maqam Hijaz over a frame drum in the maqsum rhythm.', 96],
    ['ticks', 'Clock', 'A ticking clock over a low swell. For "days to go" and last calls.', 60]
  ];

  /* ---------- instruments ---------- */
  function kit(ac, out, r) {
    const noise = (() => { const b = ac.createBuffer(1, RATE, RATE), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b; })();
    const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
    return {
      pad(t, dur, notes, vol = 0.05) {
        for (const m of notes) for (const det of [-6, 5]) {
          const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
          o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det; f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 0.3;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / notes.length, t + Math.min(1.2, dur * 0.4)); g.gain.setValueAtTime(vol / notes.length, t + dur - 0.2); g.gain.linearRampToValueAtTime(0, t + dur + 1.2);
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
      bass(t, m, len, vol = 0.18) {
        const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = 380;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
      },
      kick(t, vol = 0.7) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); env(g, t, 0.002, vol, 0.32);
        o.connect(g).connect(out); o.start(t); o.stop(t + 0.4);
      },
      hat(t, vol = 0.06) {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7500; env(g, t, 0.001, vol, 0.05);
        s.connect(f).connect(g).connect(out); s.start(t, r() * 0.5, 0.08);
      },
      doum(t, vol = 0.55) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.2); env(g, t, 0.003, vol, 0.42);
        o.connect(g).connect(out); o.start(t); o.stop(t + 0.5);
      },
      tak(t, vol = 0.22) {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 1.4; env(g, t, 0.001, vol, 0.07);
        s.connect(f).connect(g).connect(out); s.start(t, r() * 0.5, 0.1);
      },
      tick(t, vol = 0.12, hi = false) {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise; f.type = 'bandpass'; f.frequency.value = hi ? 4200 : 3000; f.Q.value = 8; env(g, t, 0.0005, vol, 0.025);
        s.connect(f).connect(g).connect(out); s.start(t, r() * 0.5, 0.04);
      }
    };
  }
  function room(ac, sec = 2.2) {
    const c = ac.createConvolver(), n = Math.round(RATE * sec), b = ac.createBuffer(2, n, RATE), r = SCL.rng(11);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    c.buffer = b; return c;
  }

  /* ---------- the pieces ---------- */
  const PROG = { calm: [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 61]], bright: [[43, 50, 55, 59], [50, 57, 62, 66], [52, 59, 62, 67], [48, 55, 60, 64]], pulse: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]] };
  const HIJAZ = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78];   // D Eb F# G A Bb C D ...
  S.make = async function (mood, seconds, seed = 1) {
    const def = S.MOODS.find(m => m[0] === mood) || S.MOODS[0], bpm = def[3], beat = 60 / bpm, len = Math.ceil(seconds + 2);
    const ac = new OfflineAudioContext(2, len * RATE, RATE), r = SCL.rng(seed * 97 + mood.length);
    const master = ac.createGain(); master.gain.value = 0.9;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    const dry = ac.createGain(), wet = ac.createGain(), rev = room(ac); wet.gain.value = 0.28;
    dry.connect(master); wet.connect(rev).connect(master); master.connect(comp).connect(ac.destination);
    const bus = ac.createGain(); bus.connect(dry); bus.connect(wet);
    const K = kit(ac, bus, r), beats = [];
    for (let t = 0; t < seconds + 0.01; t += beat) beats.push(+t.toFixed(4));
    const bars = Math.ceil(seconds / (beat * 4)) + 1;
    if (mood === 'maqam') {
      K.pad(0, bars * beat * 4, [50, 57], 0.035);
      let deg = 4;
      for (let b = 0; b < bars; b++) for (let s = 0; s < 8; s++) {
        const t = (b * 8 + s) * beat / 2;
        if ([0, 4].includes(s)) K.doum(t); if ([1, 3, 6].includes(s)) K.tak(t, s === 6 ? 0.16 : 0.22);
        // a phrase walks the scale by step, resting at the ends of phrases
        if (b % 4 === 3 && s > 4) continue;
        if (r.chance(s % 2 ? 0.45 : 0.8)) { deg = Math.max(0, Math.min(HIJAZ.length - 1, deg + r.pick([-1, -1, 1, 1, 0, 2, -2]))); K.pluck(t, HIJAZ[deg], 0.16 + r() * 0.06, true); }
      }
    } else if (mood === 'ticks') {
      K.pad(0, bars * beat * 4, [38, 45, 50], 0.05);
      for (let i = 0; i < beats.length; i++) K.tick(beats[i], 0.14, i % 4 === 0);
      for (let b = 0; b < bars; b += 2) K.pluck(b * 4 * beat, 74, 0.05);
    } else {
      const prog = PROG[mood] || PROG.calm;
      for (let b = 0; b < bars; b++) {
        const t0 = b * 4 * beat, ch = prog[b % prog.length];
        K.pad(t0, 4 * beat, ch, mood === 'pulse' ? 0.035 : 0.05);
        for (let s = 0; s < 8; s++) {
          const t = t0 + s * beat / 2;
          if (mood === 'calm') { if (r.chance(0.42)) K.pluck(t, ch[1 + (r.int(0, 2))] + 12, 0.08 + r() * 0.05); }
          else if (mood === 'bright') { K.pluck(t, ch[[1, 2, 3, 2][s % 4]] + 12, s % 2 ? 0.07 : 0.11); if (s === 0 || s === 4) K.kick(t, 0.45); if (s % 2) K.hat(t, 0.035); }
          else { if (s % 2 === 0) K.kick(t, 0.62); else K.hat(t, 0.05); K.bass(t, ch[0] - 12, beat / 2 * 0.9); if (r.chance(0.25)) K.pluck(t, ch[r.int(1, 3)] + 12, 0.06); }
        }
      }
    }
    const buffer = await ac.startRendering();
    // every mood ends up equally loud: the quiet ones (calm, clock) are lifted to the same peak
    let pk = 0; for (let c = 0; c < 2; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; } }
    const gain = pk > 0 ? Math.min(6, 0.84 / pk) : 1;
    for (let c = 0; c < 2; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= gain; }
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

  /* ---------- the mix: the track from its start point, faded, cut to the video ---------- */
  S.mix = async function (track, seconds) {
    if (!track || !track.buffer) return null;
    const ac = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE), src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = track.buffer; const v = track.volume ?? 0.9, fin = track.fadeIn ?? 0.15, fout = Math.min(track.fadeOut ?? 1.2, seconds / 2);
    g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(v, fin); g.gain.setValueAtTime(v, Math.max(fin, seconds - fout)); g.gain.linearRampToValueAtTime(0, seconds);
    src.connect(g).connect(ac.destination); src.start(0, track.offset || 0);
    return ac.startRendering();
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
