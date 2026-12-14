/* SCLLLT15 Motion: the music. Real recorded tracks (CC0 or CC BY), each with a map made offline
   (tools/music/analyze.py): its beats and bars, how big each bar is, and which bars can follow which
   without a seam you can hear. From that map the studio remixes the track to the video:

   arrange()  finds the path through the bars that lasts as long as the video, starts at the start, ends on
              the track's own ending, and follows a shape (a slow rise to a climax, a steady drive, a calm
              arc), choosing among the seamless joins. A seed gives a different remix each time.
   render()   plays that path into one buffer with short equal-power crossfades at the joins, then adds
              what an editor would: the music dips before the climax and opens on it, a reversed swell of
              the climax's own first beat leads into it, an impact lands on it, whooshes sit under the cuts,
              and a reverb tail rings out the end. Everything comes from the recordings: nothing is synthesised.

   People's own music works too: analyse() maps a file in the browser (beats, bars and joins) in the same way. */
(function (G) {
  'use strict';
  const A = G.MOTION_AUDIO = {};
  const RATE = 48000;
  let ac0 = null; const actx = () => ac0 || (ac0 = new (G.AudioContext || G.webkitAudioContext)());
  A.context = actx;
  const decode = async ab => { const c = actx(); return await new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }); };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const rng = seed => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e6) / 1e6; }; };

  /* ---------- the library ---------- */
  A.MOODS = [['all', 'All'], ['epic', 'Epic'], ['trailer', 'Trailer'], ['uplifting', 'Uplifting'], ['emotional', 'Heartfelt'], ['arabic', 'Arabic & Omani'], ['energetic', 'Energetic'], ['calm', 'Calm']];
  let catalog = null;
  A.catalog = async () => { if (catalog) return catalog; try { catalog = await (await fetch('music/catalog.json')).json(); } catch (e) { catalog = { tracks: [] }; } return catalog; };
  A.info = id => catalog && catalog.tracks.find(t => t.id === id);
  const cache = new Map();
  /* a library track: the decoded audio and its map, fetched on first use and kept */
  A.track = id => {
    if (cache.has(id)) return cache.get(id);
    const p = (async () => {
      const cat = await A.catalog(), t = cat.tracks.find(x => x.id === id); if (!t) throw new Error('No such track: ' + id);
      const [buf, map] = await Promise.all([fetch('music/' + t.file).then(r => { if (!r.ok) throw new Error('music ' + r.status); return r.arrayBuffer(); }).then(decode), A.map(id)]);
      return { id, buffer: buf, map, info: t, source: { title: t.title, creator: t.artist, licence: t.licence, link: t.source || t.licence_url || '', credit: t.credit || '' } };
    })();
    cache.set(id, p); p.catch(() => cache.delete(id)); return p;
  };
  A.forget = id => cache.delete(id);
  /* only a track's map (small JSON), for choosing between tracks without fetching their audio */
  const maps = new Map();
  A.map = id => { if (!maps.has(id)) { const p = A.catalog().then(cat => { const t = cat.tracks.find(x => x.id === id); if (!t) throw new Error('No such track: ' + id); return fetch('music/' + t.id + '.json').then(r => r.json()); }).then(prep); maps.set(id, p); p.catch(() => maps.delete(id)); } return maps.get(id); };
  A.prep = m => prep(m);

  /* the bar table: start and length of every bar, and the joins as a lookup */
  function prep(m) {
    const nb = m.bars.length, start = m.bars.map(i => m.beats[i]);
    const len = start.map((s, k) => (k + 1 < nb ? start[k + 1] : Math.min(m.duration, s + (m.barLen ? m.barLen[k] : 2))) - s);
    const beatsOf = k => { const a = m.bars[k], b = k + 1 < nb ? m.bars[k + 1] : m.beats.length; return m.beats.slice(a, b); };
    const jumps = Array.from({ length: nb }, () => []);
    for (const [i, j, c] of m.jumps || []) jumps[i].push([j, c]);
    return { ...m, nb, start, len, beatsOf, J: jumps };
  }

  /* ---------- people's own music: the same map, made in the browser ---------- */
  A.fromFile = async (data, name) => {
    const buffer = await decode(data instanceof ArrayBuffer ? data.slice(0) : await data.arrayBuffer());
    const map = prep(A.analyse(buffer));
    return { buffer, map, source: { title: String(name || '').replace(/\.[^.]+$/, ''), creator: '', licence: '', link: '' } };
  };
  A.analyse = function (buffer) {
    const sr = buffer.sampleRate, d0 = buffer.getChannelData(0), d1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : d0;
    const hop = 512, win = 1024, n = Math.floor((d0.length - win) / hop);
    const dur = buffer.duration;
    if (n < 64) return { duration: dur, beats: [0], bars: [0], barE: [1], barLift: [0], jumps: [], intro: 0, endBar: 0, tail: dur, fadeOut: true };
    // onset novelty (high-passed energy) and the tempo by autocorrelation
    const e = new Float32Array(n), lowE = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0, lo = 0, prev = 0, lp = 0; for (let k = 0; k < win; k += 2) { const v = (d0[i * hop + k] + d1[i * hop + k]) * 0.5, hp = v - prev; prev = v; s += hp * hp; lp += (v - lp) * 0.05; lo += lp * lp; } e[i] = Math.log(1e-6 + s); lowE[i] = lo; }
    const nov = new Float32Array(n); for (let i = 1; i < n; i++) nov[i] = Math.max(0, e[i] - e[i - 1]);
    const mean = nov.reduce((a, b) => a + b, 0) / n; for (let i = 0; i < n; i++) nov[i] = Math.max(0, nov[i] - mean);
    const fps = sr / hop, lo = Math.round(fps * 60 / 180), hi = Math.round(fps * 60 / 70);
    let best = lo, bv = -1;
    for (let lag = lo; lag <= hi; lag++) { let s = 0; for (let i = lag; i < n; i++) s += nov[i] * nov[i - lag]; const bpm = 60 * fps / lag; s *= 1 + 0.15 * Math.exp(-Math.pow((bpm - 110) / 40, 2)); if (s > bv) { bv = s; best = lag; } }
    let ph = 0, pv = -1;
    for (let p = 0; p < best; p++) { let s = 0; for (let i = p; i < n; i += best) s += nov[i]; if (s > pv) { pv = s; ph = p; } }
    const beatsF = []; for (let i = ph; i < n; i += best) beatsF.push(i);
    const beats = beatsF.map(i => +(i / fps).toFixed(4));
    // the downbeat: the phase (of four) where the low end hits hardest
    let dp = 0, dv = -1;
    for (let p = 0; p < 4; p++) { let s = 0, c = 0; for (let k = p; k < beatsF.length; k += 4) { s += lowE[beatsF[k]]; c++; } if (c && s / c > dv) { dv = s / c; dp = p; } }
    const bars = []; for (let k = dp; k < beats.length; k += 4) bars.push(k);
    if (dp >= 2) bars.unshift(0);
    // each beat described by 16 log band energies (a cheap timbre and harmony print), for the joins
    const bands = 16, F = beats.map((b, k) => { const a = Math.floor(b * sr), z = Math.floor((beats[k + 1] ?? Math.min(dur, b + best / fps)) * sr); return bandPrint(d0, a, z, sr, bands); });
    const L = beats.map((b, k) => { const a = Math.floor(b * sr), z = Math.min(d0.length, Math.floor((beats[k + 1] ?? dur) * sr)); let s = 0; for (let i = a; i < z; i += 4) s += d0[i] * d0[i]; return 10 * Math.log10(1e-9 + s / Math.max(1, (z - a) / 4)); });
    const nb = bars.length, spans = bars.map((b, k) => [b, k + 1 < nb ? bars[k + 1] : beats.length]);
    const barL = spans.map(([a, b]) => { let s = 0; for (let i = a; i < b; i++) s += L[i]; return s / Math.max(1, b - a); });
    const sorted = [...barL].sort((a, b) => a - b), p5 = sorted[Math.floor(nb * 0.05)] ?? 0, p98 = sorted[Math.floor(nb * 0.98)] ?? 1;
    const E = barL.map(v => clamp((v - p5) / (p98 - p5 + 1e-9)));
    const lift = E.map((v, k) => v - (k ? (E[k - 1] + (E[k - 2] ?? E[k - 1])) / 2 : v));
    const bf = k => { const [a, b] = spans[k], out = []; for (let i = 0; i < 4; i++) out.push(F[Math.min(b - 1, a + i)] || F[a]); return out; };
    const BF = spans.map((_, k) => bf(k)), dist = (x, y) => { let s = 0; for (let i = 0; i < 4; i++) { let q = 0; for (let b = 0; b < bands; b++) { const d = x[i][b] - y[i][b]; q += d * d; } s += Math.sqrt(q); } return s / 4; };
    const cands = [];
    for (let i = 0; i < nb - 1; i++) for (let j = 1; j < nb; j++) { if (Math.abs(j - (i + 1)) < 2) continue; if ((spans[j][1] - spans[j][0]) !== (spans[i + 1][1] - spans[i + 1][0])) continue;
      cands.push([i, j, dist(BF[i + 1], BF[j]) + 0.5 * dist(BF[i], BF[j - 1]) + Math.abs(barL[i + 1] - barL[j]) / 3]); }
    const cs = cands.map(c => c[2]).sort((a, b) => a - b), thr = cs[Math.floor(cs.length * 0.06)] ?? 0, med = cs[Math.floor(cs.length / 2)] || 1;
    const jumps = cands.filter(c => c[2] <= thr).map(c => [c[0], c[1], +(c[2] / med).toFixed(3)]);
    let endBar = nb - 1; for (let k = nb - 1; k > Math.max(0, nb - 9); k--) if (E[k] > 0.25) { endBar = k; break; }
    endBar = Math.max(0, endBar - (endBar % 2));
    const tl = E.slice(-6), fade = nb > 16 && tl.every((v, i) => !i || v <= tl[i - 1] + 0.05) && tl[0] - tl[tl.length - 1] > 0.35;
    return { duration: dur, bpm: Math.round(600 * fps / best) / 10, beats, bars, barE: E, barLift: lift, jumps, intro: Math.max(0, E.findIndex(v => v > 0.08)), endBar, tail: dur - beats[bars[nb - 1]], fadeOut: fade };
  };
  function bandPrint(d, a, z, sr, bands) {
    // a 2048-point FFT at the middle of the beat, folded into log-spaced bands, normalised
    const N = 2048, c = Math.max(a, Math.min(d.length - N, Math.floor((a + z) / 2) - N / 2)), re = new Float32Array(N), im = new Float32Array(N);
    for (let i = 0; i < N; i++) re[i] = (d[c + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
    fft(re, im);
    const out = new Float32Array(bands), f0 = 60, f1 = Math.min(12000, sr / 2);
    for (let b = 0; b < bands; b++) { const lo = f0 * Math.pow(f1 / f0, b / bands), hi = f0 * Math.pow(f1 / f0, (b + 1) / bands); let s = 0; for (let k = Math.floor(lo / sr * N); k < Math.ceil(hi / sr * N); k++) s += re[k] * re[k] + im[k] * im[k]; out[b] = Math.log(1e-6 + s); }
    let m = 0; for (const v of out) m += v; m /= bands; let sd = 0; for (const v of out) sd += (v - m) * (v - m); sd = Math.sqrt(sd / bands) || 1;
    for (let b = 0; b < bands; b++) out[b] = (out[b] - m) / sd;
    return out;
  }
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const ur = re[i + j], ui = im[i + j], vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
        re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  }

  /* ---------- the remix: a path through the bars ---------- */
  // the shape the music should take over the video (0..1 in, how big the music should be out)
  A.ARCS = {
    epic: { label: 'Rise to a climax', peak: 0.68, f: x => x < 0.68 ? 0.25 + 0.6 * Math.pow(x / 0.68, 1.6) : 0.95 - 0.15 * ((x - 0.68) / 0.32) },
    drive: { label: 'Big all the way', peak: 0.2, f: x => x < 0.12 ? 0.55 + 3 * x : 0.9 },
    build: { label: 'Slow build', peak: 0.9, f: x => 0.2 + 0.75 * Math.pow(x, 1.3) },
    calm: { label: 'Gentle', peak: 0.5, f: x => 0.35 + 0.15 * Math.sin(x * Math.PI) }
  };
  /* returns the plan of the remix: runs of the source placed on the video's clock, every bar and beat on that
     clock, where the climax lands and where the ending begins */
  /* the track's own ending: its last bars (at most four, the final cadence) and the ring-out after them */
  A.barLen = m => m._med || (m._med = [...m.len].sort((a, b) => a - b)[m.nb >> 1] || 2);
  // a bar much longer than the others is where the beat tracker lost the beat (a held chord, a long fade)
  const odd = (m, k) => m.len[k] > A.barLen(m) * 1.7;
  A.ending = function (m, max = 4) {
    if (m.fadeOut || m.nb < 6) return { from: -1, to: -1, bars: 0, tail: 2.4 };
    let to = m.nb - 1; while (to > 0 && odd(m, to)) to--;
    const from = Math.max(0, Math.min(to, Math.max(m.endBar, to - (Math.max(1, max) - 1))));
    // after the last true bar the music rings on: up to five seconds of it, faded when cut
    const raw = Math.max(0, m.duration - (m.start[to] + m.len[to]));
    return { from, to, bars: to - from + 1, tail: Math.min(raw, 5), cut: raw > 5 };
  };
  /* o.bars: how many bars before the ending (the scenes decide it); o.hit: the bar the climax must land on */
  A.arrange = function (map, seconds, o = {}) {
    const m = map, nb = m.nb, arc = A.ARCS[o.arc] || A.ARCS.epic, rnd = rng((o.seed || 1) * 2654435761);
    const end = A.ending(m, o.endBars ?? 4), medLen = A.barLen(m);
    const fallback = () => linear(m, o.bars ? o.bars * medLen + (end.bars ? end.bars * medLen : 0) + end.tail : seconds, o);
    if (nb < 6) return fallback();
    const endFrom = end.from;
    const N = o.bars != null ? Math.max(1, o.bars) : Math.max(1, Math.round((seconds - end.tail - end.bars * medLen) / medLen));
    if (N < 1) return fallback();
    // dynamic programming over (output bar, source bar)
    const INF = 1e18;
    const H = o.hit != null && o.hit > 0 && o.hit < N ? o.hit : null, hx = H != null ? H / Math.max(1, N - 1) : null;
    // with a climax bar given, the shape rises to it and holds after it
    const target = H != null && (o.arc === 'epic' || o.arc === 'build' || !o.arc) ? x => x < hx ? 0.22 + 0.55 * Math.pow(x / Math.max(0.01, hx), 1.5) : 0.95 - 0.12 * ((x - hx) / Math.max(0.01, 1 - hx)) : x => arc.f(x);
    const hitCost = (i, k) => (odd(m, k) ? 40 : 0) + (H == null ? 0 : i === H ? (1 - m.barE[k]) * 2.2 - Math.max(0, m.barLift[k]) * 3.5 : i === H - 1 ? m.barE[k] * 1.0 : 0);
    const W = o.shape ?? 3.2, JP = 0.55 + (o.joins === 'more' ? -0.35 : 0);
    const noise = new Float64Array(nb * 9).map(() => rnd() * 0.35);
    // fm: end on a big bar with a hit and a ring-out (a track that fades, or when its own ending cannot be reached)
    function solve(N, fm) {
      const lastUseful = fm ? end.to >= 0 ? end.to : nb - 1 : endFrom - 1;
      const cost = Array.from({ length: N }, () => new Float64Array(nb).fill(INF)), from = Array.from({ length: N }, () => new Int32Array(nb).fill(-1));
      for (let k = 0; k <= lastUseful; k++) {
        // start at the intro, or (for a short video, or when asked) at the start of a phrase that comes in big
        if (odd(m, k)) continue;
        const atIntro = k === m.intro, phrase = (k - m.intro) % 4 === 0 && k > m.intro && m.barLift[k] > 0.12;
        if (!atIntro && !(phrase && (o.start === 'big' || N < 8 || fm))) continue;
        cost[0][k] = Math.pow(m.barE[k] - target(0), 2) * W + (atIntro ? 0 : 0.6 + rnd() * 0.3);
      }
      for (let i = 1; i < N; i++) {
        const x = i / Math.max(1, N - 1), tg = target(x), ci = cost[i], fi = from[i], cp = cost[i - 1];
        for (let k = 1; k <= lastUseful; k++) {
          // carry on into the next bar
          if (cp[k - 1] < INF) { const c = cp[k - 1] + Math.pow(m.barE[k] - tg, 2) * W + hitCost(i, k); if (c < ci[k]) { ci[k] = c; fi[k] = k - 1; } }
        }
        for (let k0 = 0; k0 <= lastUseful; k0++) {
          if (cp[k0] >= INF) continue;
          for (const [j, jc] of m.J[k0]) {
            if (j > lastUseful) continue;
            // a jump back over very little music would loop audibly: avoid it
            const back = k0 - j, loopPen = back >= 0 && back < 6 ? 2.2 : back >= 0 && back < 12 ? 0.7 : 0;
            const c = cp[k0] + Math.pow(m.barE[j] - tg, 2) * W + hitCost(i, j) + JP + jc * 1.1 + loopPen + noise[(k0 * 7 + j) % noise.length];
            if (c < ci[j]) { ci[j] = c; fi[j] = k0; }
          }
        }
      }
      // the last bar of the body leads into the ending (or, cut with a hit, is a big one)
      let bestK = -1, bestC = INF;
      for (let k = 0; k <= lastUseful; k++) {
        let c = cost[N - 1][k]; if (c >= INF) continue;
        if (!fm) { if (k !== endFrom - 1) { const jj = m.J[k].find(([j]) => j === endFrom); if (!jj) continue; c += JP + jj[1] * 1.1; } }
        else c += (1 - m.barE[k]) * 2;
        if (c < bestC) { bestC = c; bestK = k; }
      }
      if (bestK < 0) return null;
      const path = new Array(N); path[N - 1] = bestK;
      for (let i = N - 1; i > 0; i--) path[i - 1] = from[i][path[i]];
      return path.some(k => k < 0) ? null : path;
    }
    let fm = !!m.fadeOut, path = solve(N, fm), Nb = N;
    if (!path && !fm) { fm = true; Nb = N + end.bars; path = solve(Nb, true); }
    if (!path) return fallback();
    const seq = path.slice();
    if (!fm) for (let k = endFrom; k <= end.to; k++) seq.push(k);
    return build(m, seq, { fadeEnd: fm, tail: fm ? 2.4 : end.tail, tailCut: !fm && !!end.cut, startIn: path[0] !== m.intro ? 0.25 : 0, bodyBars: Nb, hit: H });
  };
  /* no usable joins: the track from its best start, cut to the length with a hit and a tail */
  function linear(m, seconds, o) {
    let k0 = m.intro, acc = 0; const seq = [];
    if (o.start === 'big') { let best = k0, bv = -1; for (let k = 0; k < m.nb; k++) if (m.barLift[k] > bv && m.start[k] < m.duration - seconds) { bv = m.barLift[k]; best = k; } k0 = best; }
    const want = o.bars != null ? o.bars + A.ending(m, o.endBars ?? 4).bars : null;
    for (let k = k0; k < m.nb && (want != null ? seq.length < want : acc < seconds - 2.4); k++) { seq.push(k); acc += m.len[k]; }
    const reachesEnd = seq[seq.length - 1] === m.nb - 1;
    return build(m, seq, { fadeEnd: !reachesEnd, tail: reachesEnd ? Math.min(5, Math.max(0, m.tail - m.len[m.nb - 1])) : 2.4, startIn: k0 ? 0.25 : 0, bodyBars: seq.length, hit: o.hit != null && o.hit > 0 && o.hit < seq.length ? o.hit : null });
  }
  function build(m, seq, o) {
    const bars = [], runs = []; let t = 0;
    seq.forEach((k, i) => {
      const len = m.len[k], src = m.start[k];
      const beats = m.beatsOf(k).map(b => t + (b - src));
      bars.push({ t, len, k, e: m.barE[k], lift: m.barLift[k], beats, i });
      const prev = runs[runs.length - 1];
      if (prev && prev.kEnd === k - 1) { prev.kEnd = k; prev.srcEnd = src + len; prev.dstEnd = t + len; }
      else runs.push({ kStart: k, kEnd: k, src, srcEnd: src + len, dst: t, dstEnd: t + len });
      t += len;
    });
    const last = runs[runs.length - 1]; if (last && !o.fadeEnd) { last.srcEnd += o.tail; last.dstEnd += o.tail; }
    const total = t + o.tail;
    // the climax: the downbeat where the arranged music jumps up most, past the first fifth, weighted to the shape
    let climax = o.hit != null ? bars[o.hit] : null, cv = o.hit != null ? Infinity : -1;
    bars.forEach((b, i) => { if (i < 2 || i >= o.bodyBars) return; const prev = (bars[i - 1].e + bars[Math.max(0, i - 2)].e) / 2, s = (b.e - prev) * 1.6 + b.e * 0.6 + b.lift * 0.6 - Math.abs(b.t / total - 0.66) * 0.5; if (s > cv) { cv = s; climax = b; } });
    const beats = bars.flatMap(b => b.beats), downbeats = bars.map(b => b.t);
    return { runs, bars, beats, downbeats, total, tailCut: !!o.tailCut, climax: climax ? climax.t : null, climaxBar: climax ? climax.i : null, endAt: o.fadeEnd ? t : (bars[o.bodyBars] ? bars[o.bodyBars].t : t), fadeEnd: o.fadeEnd, tail: o.tail, startIn: o.startIn,
      joins: runs.slice(1).map(r => r.dst) };
  }

  /* ---------- sound effects (real recordings, CC0) ---------- */
  const SFX = { whoosh: 8, key: 2, pop: 2, ding: 3, boom: 1, rise: 1, tick: 1 };
  let sfx = null;
  A.sfx = async () => {
    if (sfx) return sfx;
    sfx = (async () => { const out = {};
      await Promise.all(Object.entries(SFX).flatMap(([k, n]) => Array.from({ length: n }, async (_, i) => { try { const b = await decode(await (await fetch(`sfx/${k}-${i + 1}.m4a`)).arrayBuffer()); (out[k] = out[k] || [])[i] = b; } catch (e) { } })));
      for (const k of Object.keys(out)) out[k] = out[k].filter(Boolean);
      return out; })();
    return sfx;
  };

  /* a room for the tails: an impulse response made from decaying noise (a reverb, not a sound of its own) */
  function roomIR(ac, sec = 2.8, decay = 3.2) {
    const n = Math.floor(sec * ac.sampleRate), b = ac.createBuffer(2, n, ac.sampleRate), r = rng(7);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  /* the climax's first beat, sent through the room and reversed: a swell made of the music itself */
  async function reverseSwell(buffer, at, len) {
    const sr = buffer.sampleRate, n = Math.floor((len + 0.4) * sr), off = new OfflineAudioContext(2, n, sr);
    const s = off.createBufferSource(); s.buffer = buffer; const cv = off.createConvolver(); cv.buffer = roomIR(off, len + 0.3, 2.2);
    const g = off.createGain(); g.gain.value = 1; s.connect(g).connect(cv).connect(off.destination); s.start(0, at, 0.35);
    const wet = await off.startRendering();
    for (let c = 0; c < wet.numberOfChannels; c++) wet.getChannelData(c).reverse();
    return wet;
  }

  /* ---------- the mix ---------- */
  // o: { volume, cues: [{t, kind, len?}], sfxVolume, climax: true (dip, swell and hit on the climax), end: true }
  A.render = async function (track, arr, o = {}) {
    const total = arr ? arr.total : (o.seconds || 10), cues = o.cues || [], fx = (cues.length || o.climax !== false) ? await A.sfx() : null;
    const ac = new OfflineAudioContext(2, Math.ceil((total + 0.05) * RATE), RATE);
    const master = ac.createDynamicsCompressor(); master.threshold.value = -10; master.knee.value = 8; master.ratio.value = 3.5; master.attack.value = 0.004; master.release.value = 0.18;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -1.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    master.connect(lim).connect(ac.destination);
    const vol = o.volume ?? 0.9;
    // the music bus: a low-pass that closes before the climax and opens on it
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.9;
    const bus = ac.createGain(); bus.gain.value = vol; bus.connect(lp).connect(master);
    const room = ac.createConvolver(); room.buffer = roomIR(ac); const roomG = ac.createGain(); roomG.gain.value = 0; room.connect(roomG).connect(master);
    if (track && track.buffer && arr) {
      const XF = 0.045, eqIn = new Float32Array(32).map((_, i) => Math.sin((i / 31) * Math.PI / 2)), eqOut = new Float32Array(32).map((_, i) => Math.cos((i / 31) * Math.PI / 2));
      arr.runs.forEach((r, i) => {
        const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = track.buffer;
        const first = i === 0, lastRun = i === arr.runs.length - 1;
        const pre = first ? 0 : XF, post = lastRun ? 0 : XF;
        const t0 = Math.max(0, r.dst - pre), srcAt = Math.max(0, r.src - pre), dur = (r.dstEnd - r.dst) + pre + post;
        g.gain.setValueAtTime(first ? 1 : 0, 0);
        if (first && arr.startIn) { g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, arr.startIn); }
        if (!first) g.gain.setValueCurveAtTime(eqIn, t0, pre);
        if (!lastRun) g.gain.setValueCurveAtTime(eqOut, r.dstEnd - 0.0001, post);
        if (lastRun && arr.fadeEnd) { const e = arr.endAt; g.gain.setValueAtTime(1, e); g.gain.linearRampToValueAtTime(0.0001, e + 0.06); }
        if (lastRun && arr.tailCut) { g.gain.setValueAtTime(1, Math.max(0, total - 2.4)); g.gain.linearRampToValueAtTime(0.0001, total); }
        s.connect(g).connect(bus); s.start(t0, srcAt, dur);
        // the ending's last hit rings on into the room
        if (lastRun) { const send = ac.createGain(); send.gain.value = 0; g.connect(send).connect(room); const e = arr.fadeEnd ? arr.endAt : Math.max(0, total - arr.tail - 0.3); send.gain.setValueAtTime(0, Math.max(0, e - 0.2)); send.gain.linearRampToValueAtTime(arr.fadeEnd ? 0.9 : 0.35, e); roomG.gain.value = 1; }
      });
      if (arr.fadeEnd && arr.endAt < total) {
        // a fading track: its downbeat repeated as a last hit, into the room
        const k = arr.bars.length ? arr.bars[arr.bars.length - 1].k : 0, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = track.buffer; g.gain.value = 0.9;
        s.connect(g); g.connect(bus); g.connect(room); s.start(arr.endAt, track.map.start[Math.max(0, track.map.bars.length > k ? k : 0)], 0.5); g.gain.setValueAtTime(0.9, arr.endAt + 0.25); g.gain.linearRampToValueAtTime(0.0001, arr.endAt + 0.5);
      }
      // the climax: a dip and close before, a reversed swell into it, an impact on it
      if (o.climax !== false && arr.climax != null && arr.climaxBar > 0) {
        const c = arr.climax, bar = arr.bars[arr.climaxBar], before = arr.bars[arr.climaxBar - 1].len;
        lp.frequency.setValueAtTime(20000, Math.max(0, c - before)); lp.frequency.exponentialRampToValueAtTime(1400, c - 0.02); lp.frequency.setValueAtTime(20000, c);
        bus.gain.setValueAtTime(vol, Math.max(0, c - before)); bus.gain.linearRampToValueAtTime(vol * 0.82, c - 0.03); bus.gain.setValueAtTime(vol, c);
        try { const sw = await reverseSwell(track.buffer, track.map.start[bar.k], Math.min(2.2, before)); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = sw; g.gain.value = 0.55; s.connect(g).connect(master); s.start(Math.max(0, c - sw.duration + 0.02)); } catch (e) { }
        if (fx && fx.boom && fx.boom[0]) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = fx.boom[0]; g.gain.value = 0.75; s.connect(g); g.connect(master); const sd = ac.createGain(); sd.gain.value = 0.25; g.connect(sd).connect(room); roomG.gain.value = 1; s.start(c); }
      }
    }
    // the effects that follow the picture
    if (fx && cues.length) {
      const fxBus = ac.createGain(); fxBus.gain.value = o.sfxVolume ?? 0.7; fxBus.connect(master);
      const play = (buf, t, v, rate = 1, pan = 0) => { if (!buf || t < 0 || t > total) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = v;
        if (ac.createStereoPanner && pan) { const p = ac.createStereoPanner(); p.pan.value = pan; s.connect(g).connect(p).connect(fxBus); } else s.connect(g).connect(fxBus); s.start(t); };
      let w = 0;
      for (const c of cues) {
        if (c.kind === 'whoosh' && fx.whoosh) play(fx.whoosh[(w++ * 3) % fx.whoosh.length], Math.max(0, c.t - 0.18), 0.6 * (c.v ?? 1), c.len > 0.9 ? 0.85 : 1, c.pan || 0);
        else if (c.kind === 'key' && fx.key) play(fx.key[c.i % fx.key.length], c.t, 0.22, 0.94 + ((c.i * 37) % 13) / 100);
        else if (c.kind === 'pop' && fx.pop) play(fx.pop[c.i % fx.pop.length], c.t, 0.38, 1 + (c.i % 3) * 0.06);
        else if (c.kind === 'tick' && fx.tick) play(fx.tick[0], c.t, 0.3, 1 + (c.i % 4) * 0.04);
        else if (c.kind === 'ding' && fx.ding) play(fx.ding[c.i % fx.ding.length || 0], c.t, 0.4);
        else if (c.kind === 'hit' && fx.boom) play(fx.boom[0], c.t, 0.45 * (c.v ?? 1));
      }
    }
    return ac.startRendering();
  };

  /* how hard the music hits, 60 times a second (0..1): low-end onsets, held briefly. raw: plain loudness */
  A.envelope = function (buffer, seconds, raw) {
    const n = Math.ceil(seconds * 60), env = new Float32Array(n); if (!buffer) return env;
    const d = buffer.getChannelData(0), sr = buffer.sampleRate, hop = sr / 60;
    let lp = 0, prev = 0, peak = 1e-6; const r = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; const a = Math.floor(i * hop), b = Math.min(d.length, Math.floor((i + 1) * hop));
      for (let k = a; k < b; k++) { lp += (d[k] - lp) * 0.02; s += lp * lp; } const e = Math.sqrt(s / Math.max(1, b - a)); r[i] = raw ? e : Math.max(0, e - prev * 1.05); prev = e; if (r[i] > peak) peak = r[i]; }
    if (raw) { for (let i = 0; i < n; i++) env[i] = r[i] / peak; return env; }
    let v = 0; for (let i = 0; i < n; i++) { v = Math.max(r[i] / peak, v * 0.86); env[i] = Math.min(1, v * 1.4); }
    return env;
  };
  /* the remix's size (0..1) at every 1/60 s, from the bars: what the picture breathes with between hits */
  A.intensity = function (arr, seconds) {
    const n = Math.ceil(seconds * 60), out = new Float32Array(n); if (!arr) return out.fill(0.5);
    let bi = 0;
    for (let i = 0; i < n; i++) { const t = i / 60; while (bi + 1 < arr.bars.length && arr.bars[bi + 1].t <= t) bi++; const b = arr.bars[bi], nx = arr.bars[bi + 1]; const x = nx ? clamp((t - b.t) / b.len) : 0; out[i] = b ? b.e + (nx ? (nx.e - b.e) * x * x * 0.5 : 0) : 0.5; }
    for (let i = 1; i < n; i++) out[i] = out[i - 1] + (out[i] - out[i - 1]) * 0.08;
    return out;
  };
})(window);
