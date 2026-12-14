/* SCLLLT15 Motion: the studio. A wizard asks what the video is for, its shape and length, its words and its
   feel, and the director writes it; the editor then shows it playing, with the scenes on the left, the
   timeline and the music under the picture, and the selected scene, the look and the music on the right.
   Remix draws a new take from the same feel. Projects save themselves in this browser. */
(function (G) {
  'use strict';
  const SCL = G.SCL, K = G.MOTION_KINETIC, GLm = G.MOTION_GL, RN = G.MOTION_RENDER, D = G.MOTION_DIRECTOR, A = G.MOTION_AUDIO, X = G.MOTION_EXPORT, IO = SCL.io;
  const $ = s => document.querySelector(s);
  const h = (tag, a, ...kids) => {
    const [t0, ...cls] = tag.split('.'); const [t, id] = t0.split('#'); const e = document.createElement(t || 'div'); if (id) e.id = id; if (cls.length) e.className = cls.join(' ');
    if (a && (typeof a !== 'object' || a instanceof Node || Array.isArray(a))) { kids.unshift(a); a = null; }
    for (const [k, v] of Object.entries(a || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') Object.assign(e.style, v); else if (k === 'html') e.innerHTML = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(c));
    return e;
  };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const fmtT = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform), MOD = isMac ? '⌘' : 'Ctrl';
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 5v14l12-7z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    dice: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.1" fill="currentColor"/><circle cx="15" cy="15" r="1.1" fill="currentColor"/><circle cx="15" cy="9" r="1.1" fill="currentColor"/><circle cx="9" cy="15" r="1.1" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.4 9.8l6-.8z"/></svg>'
  };

  /* ---------- state ---------- */
  let P = null, M = null, sel = 0, t = 0, playing = false, loop = true, muted = false, tab = 'scene', planDirty = false;
  const undo = [], redo = [];
  const strip = p => JSON.parse(JSON.stringify(p, (k, v) => k[0] === '_' ? undefined : v));
  const snap = () => JSON.stringify(strip(P));
  let lastSnap = '';
  function commit(o = {}) { const s = snap(); if (s === lastSnap) return; if (lastSnap) undo.push(lastSnap); if (undo.length > 80) undo.shift(); redo.length = 0; lastSnap = s; planDirty = true; save(); if (o.music !== false) refresh(); renderUndo(); }
  function restore(s) { P = JSON.parse(s); lastSnap = s; sel = Math.min(sel, P.scenes.length - 1); planDirty = true; save(); renderAll(); refresh(true); }
  const cur = () => P.scenes[sel];

  /* ---------- saving: one record in the studio's library (IndexedDB), with a thumbnail ---------- */
  const LAST = 'sclllt15-motion-last';
  let doc = { id: null, name: 'Untitled video', created: 0 }, saveT = 0;
  function save() { clearTimeout(saveT); $('#saved-note').textContent = 'Saving…'; saveT = setTimeout(saveNow, 900); }
  async function saveNow() {
    clearTimeout(saveT); if (!doc.id || !P) return;
    let thumb = null; try { thumb = await frameURL(heroTime(), 0.24); } catch (e) { }
    const rec = { id: doc.id, kind: 'animated', v: 2, name: ($('#doc-name').value.trim()) || doc.name || 'Untitled video', created: doc.created || Date.now(), updated: Date.now(), thumb, project: strip(P), total: M ? M.plan.total : 0 };
    doc.name = rec.name;
    try { await IO.saveDesign(rec); localStorage.setItem(LAST, doc.id); $('#saved-note').textContent = 'Saved'; }
    catch (e) { $('#saved-note').textContent = 'Not saved'; toast('This browser would not save the project. It may be out of space.'); }
  }
  function startProject(p, name) { doc = { id: IO.uid(), name: name || 'Untitled video', created: Date.now() }; P = p; sel = 0; t = 0; undo.length = 0; redo.length = 0; lastSnap = ''; $('#doc-name').value = doc.name; M = null; planDirty = true; }
  /* projects made by the first motion studio: their scenes become still-studio layout scenes */
  const OLD_T = { fade: 'fade', slide: 'push', push: 'whip', wipe: 'liquid', iris: 'star', zoom: 'zoom', blinds: 'glitch', flash: 'flash', cut: 'cut' };
  function migrate(rec) {
    const o = rec.project || {};
    return { v: 2, fmt: o.fmt || 'story', lang: o.lang || 'en', theme: o.theme || 'navy', legacyTheme: !!o.theme, fontset: 'modern', vibe: 'uplifting', brand: false, look: { ...D.VIBES.uplifting.look },
      music: { kind: 'library', trackId: null, seed: 1, arc: 'build', volume: 0.9, sfx: 0.7, sync: false, react: 0.5 }, seed: 1,
      scenes: (o.scenes || []).map(s => ({ id: s.id || IO.uid(), type: 'layout', legacy: s, text: {}, dur: s.dur || 4, bars: Math.max(1, Math.round((s.dur || 4) / 2)), trans: { kind: OLD_T[s.trans] || 'fade' } })) };
  }
  function loadRecord(r) { startProject(r.v === 2 && r.project && r.project.v === 2 ? r.project : migrate(r), r.name); doc.id = r.id; doc.created = r.created || Date.now(); lastSnap = snap(); }

  /* ---------- music ---------- */
  const memMedia = {}, fileTracks = new Map();
  async function getTrack(mu) {
    if (mu.kind === 'library' && mu.trackId) return A.track(mu.trackId);
    if (mu.kind === 'file' && mu.mediaId) {
      if (fileTracks.has(mu.mediaId)) return fileTracks.get(mu.mediaId);
      const m = memMedia[mu.mediaId] || (await IO.listMedia()).find(x => x.id === mu.mediaId);
      if (!m) { toast('The music for this video is not in this browser. Add it again under Music.'); throw new Error('missing music'); }
      const p = A.fromFile(m.data, m.name).then(tr => ({ ...tr, source: { ...tr.source, ...(m.meta || {}) } })); fileTracks.set(mu.mediaId, p); p.catch(() => fileTracks.delete(mu.mediaId)); return p;
    }
    return null;
  }
  let job = 0, refreshT = 0, showHero = false;
  function refresh(now) { clearTimeout(refreshT); refreshT = setTimeout(runMusic, now ? 0 : 240); }
  async function runMusic() {
    if (!P) return; const my = ++job;
    busy(P.music.kind === 'none' ? 'Timing the scenes…' : 'Cutting the music to the scenes…');
    try {
      if (P.music.kind === 'library' && !P.music.trackId) P.music.trackId = await D.trackFor(P.vibe || 'epic', P.seed || 1);
      await SCL.preload(K.photos(P));
      const r = await D.music(P, getTrack);
      if (my !== job) return;
      M = r; planDirty = false; t = Math.min(t, M.plan.total);
      if (showHero) { showHero = false; t = heroTime(); }
      renderScenes(); renderTimeline(); renderTotal(); if (tab === 'music') renderInspector();
      if (playing) startAudio(t); else draw();
      thumbsSoon();
    } catch (e) { console.error(e); if (my === job) toast('The music could not be made: ' + (e.message || e)); }
    if (my === job) busy('');
  }
  function busy(msg) { const b = $('#busy'); b.textContent = msg; b.hidden = !msg; }

  /* ---------- the picture ---------- */
  let player = null, thumbP = null, scale = 0.5, draft = false;
  const planNow = () => { if (!M) return RN.plan(P, null); if (planDirty) { M.plan = RN.plan(P, M.arr && !M.arr.virtual ? M.arr : null); planDirty = false; } return M.plan; };
  const total = () => M ? M.plan.total : 1;
  function frameOpts(sc) { return { plan: planNow(), scale: sc, env: M ? M.env : null, intensity: M ? M.intensity : null, react: P.music.react ?? 0.6 }; }
  function draw() {
    if (!P || !player) return;
    try { player.frame(P, t, frameOpts(scale)); } catch (e) { console.error(e); }
    $('#time').textContent = fmtT(t) + ' / ' + fmtT(total());
    const hd = $('#head'); if (hd) hd.style.left = (t / total() * 100) + '%';
    const pl = planNow(), it = pl.items.find(x => t >= x.start && t < x.end); if (it && it.i !== sel && playing) { sel = it.i; markSel(); }
  }
  function fitStage() {
    if (!P) return;
    const b = $('#board').getBoundingClientRect(), F = K.FORMATS[P.fmt], k = Math.min((b.width - 24) / F.w, (b.height - 24) / F.h);
    const cv = $('#cv'); cv.style.width = Math.round(F.w * k) + 'px'; cv.style.height = Math.round(F.h * k) + 'px';
    const dpr = Math.min(2, G.devicePixelRatio || 1); scale = clamp(k * dpr, 0.2, 1); if (F.w * F.h * scale * scale > 1.3e6) scale = Math.sqrt(1.3e6 / (F.w * F.h)); if (draft) scale *= 0.6;
    draw();
  }
  async function frameURL(at, sc) { if (!thumbP) return null; thumbP.frame(P, at, frameOpts(sc)); return thumbP.canvas.toDataURL('image/jpeg', 0.8); }
  const heroTime = () => { const pl = planNow(), it = pl.items.find(x => x.scene.hero) || pl.items[0]; return it ? Math.min(it.end - 0.1, it.start + Math.min(it.len * 0.75, 2.4)) : 0; };

  /* ---------- playing ---------- */
  let src = null, clock = { ac: 0, t: 0, perf: 0 }, raf = 0;
  function startAudio(at) {
    stopAudio(); const ac = A.context(); try { ac.resume(); } catch (e) { }
    clock = { ac: ac.currentTime, t: at, perf: performance.now() };
    if (!muted && M && M.mix) { src = ac.createBufferSource(); src.buffer = M.mix; src.connect(ac.destination); src.start(0, Math.min(at, M.mix.duration - 0.01)); }
  }
  function stopAudio() { if (src) { try { src.stop(); } catch (e) { } src.disconnect(); src = null; } }
  const clockNow = () => src ? clock.t + (A.context().currentTime - clock.ac) : clock.t + (performance.now() - clock.perf) / 1000;
  function play() { if (!P || !M) return; if (t >= total() - 0.03) t = 0; playing = true; $('#btn-play').innerHTML = ICON.pause; $('#btn-play').setAttribute('aria-label', 'Pause'); startAudio(t); cancelAnimationFrame(raf); tick(); }
  function pause() { playing = false; stopAudio(); cancelAnimationFrame(raf); $('#btn-play').innerHTML = ICON.play; $('#btn-play').setAttribute('aria-label', 'Play'); draw(); }
  function tick() { if (!playing) return; t = clockNow(); if (t >= total()) { if (loop) { t = 0; startAudio(0); } else { t = total(); pause(); return; } } draw(); raf = requestAnimationFrame(tick); }
  function seek(x) { t = clamp(x, 0, total()); if (playing) startAudio(t); draw(); }

  /* ---------- the whole screen ---------- */
  function renderAll() { renderTop(); renderScenes(); renderTimeline(); renderInspector(); renderTotal(); renderUndo(); fitStage(); }
  function renderUndo() { $('#undo').disabled = !undo.length; $('#redo').disabled = !redo.length; }
  function renderTotal() { const n = P.scenes.length; $('#total').textContent = `${n} scene${n === 1 ? '' : 's'} · ${total().toFixed(1)} s`; }
  function seg(el, opts, val, on) { el.innerHTML = ''; for (const [v, label, title] of opts) el.append(h('button', { 'aria-pressed': String(v === val), title: title || null, onclick: () => on(v) }, label)); }
  function renderTop() {
    seg($('#seg-fmt'), Object.entries(K.FORMATS).map(([k, f]) => [k, f.note, f.label]), P.fmt, v => { P.fmt = v; commit({ music: false }); renderAll(); thumbsSoon(); });
    seg($('#seg-lang'), [['en', 'EN', 'English'], ['ar', 'ع', 'Arabic']], P.lang, v => switchLang(v));
  }
  function switchLang(v) {
    if (v === P.lang) return;
    // the director's own words come back in the other language; words people wrote stay
    P.lang = v; commit(); renderAll();
    toast(v === 'ar' ? 'Arabic: the text is laid out right to left. Write or check the Arabic words in each scene.' : 'English.');
  }

  /* ---------- scenes (left) ---------- */
  const typeLabel = s => (K.TYPES[s.type] || {}).label || s.type;
  const firstWords = s => { const T = s.text || {}; const v = T.line || T.title || T.caption || T.name || T.quote || T.label || T.kicker || (T.items || '').split('\n')[0] || (s.type === 'layout' ? 'Still-studio layout' : ''); return String(v).replace(/\*/g, ''); };
  function renderScenes() {
    const ol = $('#scenes'); ol.innerHTML = '';
    P.scenes.forEach((s, i) => {
      const li = h('li.scene' + (i === sel ? '.on' : ''), { draggable: true, 'data-i': i, onclick: () => { select(i, true); }, oncontextmenu: e => { e.preventDefault(); sceneMenu(e.clientX, e.clientY, i); } },
        h('canvas.th', { width: 108, height: 192 }),
        h('div.info', h('b', `${i + 1}. ${typeLabel(s)}`, s.hero ? h('span.hero', { title: 'The music’s climax lands here', html: ICON.star }) : null), h('span.words', firstWords(s) || '—'),
          h('span.len', h('button.mini', { title: 'Shorter', 'aria-label': 'Shorter', onclick: e => { e.stopPropagation(); setBars(i, -1); } }, '−'), h('span', barsLabel(s)), h('button.mini', { title: 'Longer', 'aria-label': 'Longer', onclick: e => { e.stopPropagation(); setBars(i, 1); } }, '+'))));
      li.addEventListener('dragstart', e => { e.dataTransfer.setData('text/x-scene', String(i)); li.classList.add('drag'); });
      li.addEventListener('dragend', () => li.classList.remove('drag'));
      li.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('text/x-scene')) { e.preventDefault(); li.classList.add('over'); } });
      li.addEventListener('dragleave', () => li.classList.remove('over'));
      li.addEventListener('drop', e => { const from = +e.dataTransfer.getData('text/x-scene'); li.classList.remove('over'); if (!isNaN(from) && from !== i) { e.preventDefault(); move(from, i); } });
      ol.append(li);
    });
    thumbsSoon();
  }
  const barSec = () => M && M.arr && !M.arr.virtual && M.arr.bars.length ? (M.arr.bars.reduce((a, b) => a + b.len, 0) / M.arr.bars.length) : 2;
  function barsLabel(s) { const synced = P.music.kind !== 'none' && P.music.sync !== false; return synced ? `${s.bars || 1} bar${(s.bars || 1) === 1 ? '' : 's'} · ${((s.bars || 1) * barSec()).toFixed(1)} s` : `${(s.dur || 3).toFixed(1)} s`; }
  function setBars(i, d) { const s = P.scenes[i]; const synced = P.music.kind !== 'none' && P.music.sync !== false; if (synced) { s.bars = Math.max(1, Math.min(24, (s.bars || 1) + d)); s.dur = +(s.bars * barSec()).toFixed(2); } else s.dur = clamp(+((s.dur || 3) + d * 0.5).toFixed(2), 0.8, 30); commit(); renderScenes(); if (i === sel) renderInspector(); }
  function select(i, seekTo) { sel = clamp(i, 0, P.scenes.length - 1); markSel(); renderInspector(); if (seekTo) { const it = planNow().items[sel]; if (it) seek(it.start + Math.min(it.len * 0.6, 1.8)); } }
  function markSel() { document.querySelectorAll('#scenes .scene').forEach((x, i) => x.classList.toggle('on', i === sel)); document.querySelectorAll('#segs .blk').forEach((x, i) => x.classList.toggle('on', i === sel)); if (tab === 'scene' && $('#insp').dataset.scene !== String(sel)) renderInspector(); }
  function move(from, to) { const [s] = P.scenes.splice(from, 1); P.scenes.splice(to, 0, s); sel = to; commit(); renderAll(); }
  function dup(i) { const c = JSON.parse(JSON.stringify(strip(P.scenes[i]))); c.id = IO.uid(); c.hero = false; P.scenes.splice(i + 1, 0, c); sel = i + 1; commit(); renderAll(); }
  function del(i) { if (P.scenes.length < 2) { toast('A video needs one scene at least.'); return; } const s = P.scenes.splice(i, 1)[0]; if (s.hero && P.scenes.length) P.scenes[Math.min(i, P.scenes.length - 1)].hero = true; sel = Math.min(sel, P.scenes.length - 1); commit(); renderAll(); toast('Scene deleted.', () => $('#undo').click()); }
  function makeHero(i) { P.scenes.forEach((s, k) => s.hero = k === i); commit(); renderAll(); toast('The music now rises to this scene and lands on it.'); }

  /* the small pictures of each scene, drawn by a second renderer when things settle */
  let thumbT = 0;
  function thumbsSoon() { clearTimeout(thumbT); thumbT = setTimeout(drawThumbs, 450); }
  function drawThumbs() {
    if (!thumbP || !M) return; const pl = planNow();
    document.querySelectorAll('#scenes .scene').forEach((li, i) => {
      const it = pl.items[i]; if (!it) return; const c = li.querySelector('canvas'), F = K.FORMATS[P.fmt];
      const w = 108, hh = Math.round(w * F.h / F.w); if (c.height !== hh) { c.height = hh; }
      try { thumbP.frame(P, Math.min(it.end - 0.05, it.start + Math.min(it.len * 0.75, 2.4)), frameOpts(w / F.w * 1.6)); const x = c.getContext('2d'); x.drawImage(thumbP.canvas, 0, 0, c.width, c.height); } catch (e) { }
    });
  }

  /* ---------- the timeline: scenes, the music and its bars ---------- */
  function renderTimeline() {
    const segs = $('#segs'); segs.innerHTML = ''; if (!P) return;
    const pl = planNow(), T = pl.total;
    pl.items.forEach((it, i) => {
      const b = h('div.blk' + (i === sel ? '.on' : '') + (it.scene.hero ? '.herob' : ''), { style: { left: (it.start / T * 100) + '%', width: (it.len / T * 100) + '%' }, title: `${typeLabel(it.scene)}: ${firstWords(it.scene)}`,
        onpointerdown: e => blockDown(e, i), oncontextmenu: e => { e.preventDefault(); sceneMenu(e.clientX, e.clientY, i); } },
        h('span', firstWords(it.scene) || typeLabel(it.scene)), it.scene.hero ? h('i.hstar', { html: ICON.star }) : null, h('i.edge', { onpointerdown: e => edgeDown(e, i) }));
      segs.append(b);
      if (i > 0 && it.tin > 0) segs.append(h('div.tmark', { style: { left: ((it.start - it.tin / 2) / T * 100) + '%', width: (it.tin / T * 100) + '%' }, title: 'Transition: ' + ((pl.items[i - 1].scene.trans || {}).kind || 'fade') }));
    });
    drawLane();
  }
  function drawLane() {
    const c = $('#lane'); if (!c || !P) return; const r = c.getBoundingClientRect(), dpr = G.devicePixelRatio || 1;
    c.width = Math.max(10, Math.round(r.width * dpr)); c.height = Math.max(10, Math.round(r.height * dpr));
    const x = c.getContext('2d'), W = c.width, H = c.height, T = total();
    x.clearRect(0, 0, W, H);
    if (!M) return;
    // the waveform of the final mix
    if (M.mix) { const d = M.mix.getChannelData(0), n = W, step = Math.max(1, Math.floor(d.length / n)); x.fillStyle = 'rgba(224,184,58,.55)';
      for (let i = 0; i < n; i++) { let mx = 0; const a = Math.floor(i * d.length / n); for (let k = a; k < a + step && k < d.length; k += 8) mx = Math.max(mx, Math.abs(d[k])); const hh = mx * H * 0.9; x.fillRect(i, (H - hh) / 2, 1, Math.max(1, hh)); } }
    if (M.arr && !M.arr.virtual) {
      x.fillStyle = 'rgba(255,255,255,.22)'; for (const b of M.arr.bars) x.fillRect(Math.round(b.t / T * W), 0, Math.max(1, dpr), H);
      x.fillStyle = '#7FC3FF'; for (const j of M.arr.joins || []) { const px = Math.round(j / T * W); x.fillRect(px - dpr, H - 5 * dpr, 2 * dpr, 5 * dpr); }
      if (M.arr.climax != null) { const px = M.arr.climax / T * W; x.fillStyle = '#FFE08A'; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + 5 * dpr, 6 * dpr); x.lineTo(px - 5 * dpr, 6 * dpr); x.fill(); }
    }
  }
  /* dragging a block moves the playhead (and selects it); its right edge changes its length in bars */
  function blockDown(e, i) { if (e.button === 2 || e.target.classList.contains('edge')) return; select(i); const tr = $('#track').getBoundingClientRect(); seek((e.clientX - tr.left) / tr.width * total()); }
  function edgeDown(e, i) {
    e.stopPropagation(); e.preventDefault(); const tr = $('#track').getBoundingClientRect(), s = P.scenes[i], it = planNow().items[i];
    const synced = P.music.kind !== 'none' && P.music.sync !== false, perPx = total() / tr.width, start0 = e.clientX, b0 = s.bars || 1, d0 = s.dur || 3;
    const moveH = ev => { const dt = (ev.clientX - start0) * perPx; if (synced) { const nb = Math.max(1, Math.round(b0 + dt / barSec())); if (nb !== s.bars) { s.bars = nb; s.dur = +(nb * barSec()).toFixed(2); planDirty = true; renderTimeline(); } } else { s.dur = clamp(+(d0 + dt).toFixed(2), 0.8, 30); planDirty = true; renderTimeline(); } };
    const up = () => { removeEventListener('pointermove', moveH); removeEventListener('pointerup', up); commit(); renderScenes(); renderInspector(); };
    addEventListener('pointermove', moveH); addEventListener('pointerup', up); void it;
  }

  /* ---------- the inspector (right) ---------- */
  function renderInspector() {
    const box = $('#insp'); box.innerHTML = ''; box.dataset.scene = String(sel);
    const tabs = h('div.tabs', [['scene', 'Scene'], ['look', 'Look'], ['music', 'Music']].map(([k, l]) => h('button', { 'aria-pressed': String(tab === k), onclick: () => { tab = k; renderInspector(); } }, l)));
    box.append(tabs);
    if (tab === 'scene') sceneTab(box); else if (tab === 'look') lookTab(box); else musicTab(box);
  }
  const field = (label, ctl, hint) => h('label.field', h('span', label), ctl, hint ? h('small', hint) : null);
  function sceneTab(box) {
    const s = cur(); if (!s) return;
    box.append(h('div.ihead', h('b', `Scene ${sel + 1}`), h('select', { onchange: e => { s.type = e.target.value; K.touch(s); if (!s.anim || !K.ANIMS.some(a => a[0] === s.anim)) s.anim = K.TYPES[s.type].anim; commit(); renderAll(); } },
      Object.entries(K.TYPES).filter(([k]) => k !== 'layout' || s.type === 'layout').map(([k, v]) => h('option', { value: k, selected: k === s.type }, v.label)))));
    if (s.type === 'layout') { box.append(h('p.muted', 'This scene is a layout from the still studio, moving the way the first motion studio moved it. Change its type to give it the new motion.')); }
    const T = s.text = s.text || {};
    for (const [key, label, kind] of (K.TYPES[s.type] || {}).fields || []) {
      let ctl;
      if (kind === 'date') ctl = h('input', { type: 'date', value: T[key] || '', onchange: e => { T[key] = e.target.value; commit(); renderScenes(); } });
      else if (kind === 'area') ctl = h('textarea', { rows: key === 'items' ? 5 : 2, value: T[key] || '', dir: 'auto', oninput: e => { T[key] = e.target.value; planDirty = true; draw(); debounceCommit(); } });
      else ctl = h('input', { value: T[key] || '', dir: 'auto', oninput: e => { T[key] = e.target.value; draw(); debounceCommit(); } });
      box.append(field(label, ctl));
    }
    if (s.type !== 'layout') box.append(h('p.hint', 'Put *stars* around words to make them gold.'));
    if (s.type === 'photo' || s.type === 'speaker' || (s.bg && s.bg.kind === 'photo')) {
      const img = s.photo ? h('img.ph', { src: SCL.ASSETS && SCL.ASSETS[s.photo] || s.photo, alt: '' }) : h('div.ph.none', 'No photo');
      box.append(h('h3', 'Photo'), h('div.phrow', img, h('div.col', h('button.btn.sm', { onclick: () => openPhotoPick(p => { s.photo = p; commit(); renderAll(); }) }, 'From the library'), h('button.btn.sm', { onclick: () => pickFile('image/*', async f => { s.photo = await shrinkPhoto(f); commit(); renderAll(); }) }, 'From your device'), s.photo ? h('button.btn.sm.ghost', { onclick: () => { s.photo = null; commit(); renderAll(); } }, 'Remove') : null)));
      if (s.type === 'photo') box.append(h('label.check', h('input', { type: 'checkbox', checked: !!(s.bg && s.bg.tone), onchange: e => { s.bg = { ...(s.bg || {}), tone: e.target.checked ? 1 : 0 }; commit({ music: false }); draw(); } }), 'Photo in the theme’s colours (duotone)'));
    }
    if (s.type !== 'layout') {
      box.append(h('h3', 'Words move'), h('div.opts', K.ANIMS.map(([k, l, note]) => h('button', { 'aria-pressed': String((s.anim || K.TYPES[s.type].anim) === k), title: note, onclick: () => { s.anim = k; K.touch(s); commit(); renderInspector(); replayScene(); } }, l))));
      box.append(h('h3', 'Background'), h('div.opts.bgs', GLm.BACKGROUNDS.filter(([k]) => k !== 'photo' || s.photo).map(([k, l]) => h('button', { 'aria-pressed': String((s.bg || {}).kind === k), onclick: () => { s.bg = { ...(s.bg || {}), kind: k }; commit({ music: false }); renderInspector(); draw(); thumbsSoon(); } }, h('i.sw.' + k), l))),
        h('div.row', h('button.btn.sm', { onclick: () => { s.bg = { ...(s.bg || {}), seed: 1 + Math.floor(Math.random() * 97) }; commit({ music: false }); draw(); thumbsSoon(); } }, 'Vary the background')));
    }
    if (sel < P.scenes.length - 1) {
      const tr = s.trans = s.trans || { kind: 'fade' };
      box.append(h('h3', 'Into the next scene'), h('div.opts', GLm.TRANSITIONS.map(([k, l]) => h('button', { 'aria-pressed': String(tr.kind === k), onclick: () => { tr.kind = k; commit(); renderInspector(); const it = planNow().items[sel + 1]; if (it) { seek(Math.max(0, it.start - 1.2)); if (!playing) play(); } } }, l))));
    }
    box.append(h('h3', 'Length'), h('div.row.lenrow', h('button.btn.sm', { onclick: () => setBars(sel, -1) }, '−'), h('span', barsLabel(s)), h('button.btn.sm', { onclick: () => setBars(sel, 1) }, '+')),
      P.music.kind !== 'none' && P.music.sync !== false ? h('p.hint', 'Scenes last whole bars of the music, so every cut lands on a downbeat.') : '');
    box.append(h('label.check', h('input', { type: 'checkbox', checked: !!s.hero, onchange: e => { if (e.target.checked) makeHero(sel); else { s.hero = false; commit(); renderAll(); } } }), 'The climax: the music rises to this scene and lands on it'));
    box.append(h('div.row', h('button.btn.sm', { onclick: () => dup(sel) }, 'Duplicate'), h('button.btn.sm', { onclick: () => sel > 0 && move(sel, sel - 1) }, 'Earlier'), h('button.btn.sm', { onclick: () => sel < P.scenes.length - 1 && move(sel, sel + 1) }, 'Later'), h('button.btn.sm.bad', { onclick: () => del(sel) }, 'Delete')));
  }
  let commitT = 0; function debounceCommit() { clearTimeout(commitT); commitT = setTimeout(() => { commit(); renderScenes(); }, 500); }
  function replayScene() { const it = planNow().items[sel]; if (it) { seek(Math.max(0, it.start - 0.1)); if (!playing) play(); } }

  function lookTab(box) {
    box.append(h('h3', 'Feel'), h('div.vibes', Object.entries(D.VIBES).map(([k, v]) => h('button.vibe', { 'aria-pressed': String(P.vibe === k), onclick: () => applyVibe(k) }, h('b', v.label), h('small', v.note)))));
    box.append(h('p.hint', 'A feel redraws every scene’s background, words and transitions, and picks music to match. Your words stay.'));
    box.append(h('h3', 'Colours'), h('div.themes', SCL.THEMES.map(th => h('button.theme', { 'aria-pressed': String(P.theme === th.id), title: th.name, style: { background: `linear-gradient(135deg, ${th.bg} 0 55%, ${th.acc} 55% 70%, ${th.bg2} 70%)` }, onclick: () => { P.theme = th.id; P.legacyTheme = true; commit({ music: false }); renderInspector(); draw(); thumbsSoon(); } }))));
    box.append(h('h3', 'Type'), h('div.opts.fonts', Object.entries(K.FONTSETS).map(([k, f]) => h('button', { 'aria-pressed': String(P.fontset === k), style: { fontFamily: `"${SCL.FONTS[f.head].fam}"` }, onclick: () => { P.fontset = k; commit(); renderInspector(); draw(); thumbsSoon(); } }, f.label))));
    const L = P.look = P.look || {};
    const slider = (label, key, max, def) => field(label, h('input', { type: 'range', min: 0, max, step: max / 100, value: L[key] ?? def, oninput: e => { L[key] = +e.target.value; draw(); }, onchange: () => commit({ music: false }) }));
    const PRESETS = [['Clean', { bloom: 0.25, grain: 0.012, vignette: 0.2, punch: 0.15, bars: false }], ['Film', { bloom: 0.45, grain: 0.06, vignette: 0.5, punch: 0.2, bars: false }],
      ['Dreamy', { bloom: 1.0, grain: 0.03, vignette: 0.35, punch: 0.3, bars: false }], ['Cinema', { bloom: 0.55, grain: 0.05, vignette: 0.55, punch: 0.25, bars: true }]];
    box.append(h('h3', 'Finish'), h('div.opts', PRESETS.map(([l, v]) => h('button', { onclick: () => { Object.assign(L, v); commit({ music: false }); renderInspector(); draw(); thumbsSoon(); } }, l))),
      h('label.check', h('input', { type: 'checkbox', checked: !!L.bars, onchange: e => { L.bars = e.target.checked; commit({ music: false }); draw(); } }), 'Cinema bars (2.39 : 1 letterbox)'),
      slider('Glow', 'bloom', 1.5, 0.45), slider('Film grain', 'grain', 0.12, 0.035), slider('Vignette', 'vignette', 1, 0.4), slider('Flash on the climax', 'punch', 0.8, 0.3));
    box.append(h('label.check', h('input', { type: 'checkbox', checked: P.brand !== false, onchange: e => { P.brand = e.target.checked; commit({ music: false }); draw(); } }), 'SCLLLT15 at the top of every scene'));
  }
  async function applyVibe(k) {
    P.vibe = k; P.look = { ...D.VIBES[k].look }; P.music.arc = D.VIBES[k].arc;
    const seed = 1 + Math.floor(Math.random() * 9999); P.seed = seed; P.music.seed = seed;
    if (P.music.kind === 'library') { P.music.trackId = await D.autoTrack(P, { seed }); await refitToTrack(); }
    const V = D.VIBES[k]; P.theme = V.themes[0]; P.fontset = V.fontsets[0];
    D.dress(P, seed); commit(); renderAll(); toast(`${D.VIBES[k].label}: new backgrounds, moves and music.`);
  }
  async function refitToTrack() { if (P.music.kind !== 'library' || !P.music.trackId) return; try { const tr = await A.track(P.music.trackId); D.refit(P, A.barLen(tr.map)); } catch (e) { } }

  /* the music tab: what is playing and its credit, the shape of the remix, the library, your own music */
  let libMood = 'all', previewSrc = null, previewId = null;
  function stopPreview() { if (previewSrc) { try { previewSrc.stop(); } catch (e) { } previewSrc = null; } previewId = null; document.querySelectorAll('.trk.playing').forEach(x => x.classList.remove('playing')); }
  async function previewTrack(id, row) {
    if (previewId === id) { stopPreview(); return; } stopPreview(); if (playing) pause();
    previewId = id; row && row.classList.add('playing');
    try { const tr = await A.track(id); if (previewId !== id) return; const ac = A.context(); await ac.resume(); const s = ac.createBufferSource(); s.buffer = tr.buffer; s.connect(ac.destination); const info = A.info(id) || {}; const at = Math.max(0, (info.peakAt || 20) - 8); s.start(0, at, 16); s.onended = () => { if (previewSrc === s) stopPreview(); }; previewSrc = s; }
    catch (e) { toast('That track could not be loaded.'); stopPreview(); }
  }
  function musicTab(box) {
    const mu = P.music; const info = mu.kind === 'library' ? A.info(mu.trackId) : null;
    const now = h('div.nowp');
    if (mu.kind === 'none') now.append(h('b', 'No music'), h('small', 'The words still land on a steady beat.'));
    else if (mu.kind === 'file') now.append(h('b', (M && M.track && M.track.source.title) || 'Your music'), h('small', 'From your device, kept in this browser'));
    else if (info) now.append(h('b', info.title), h('small', `${info.artist} · ${info.licence}`), h('div.credit', info.credit || ''), h('button.btn.sm', { onclick: () => { navigator.clipboard && navigator.clipboard.writeText(info.credit || ''); toast('Credit copied: paste it in your caption.'); } }, 'Copy the credit'));
    box.append(h('h3', 'Playing'), now);
    if (mu.kind !== 'none') {
      box.append(h('h3', 'The remix'),
        field('Shape of the music', h('select', { onchange: e => { mu.arc = e.target.value; commit(); } }, Object.entries(A.ARCS).map(([k, a]) => h('option', { value: k, selected: (mu.arc || 'epic') === k }, a.label)))),
        h('div.row', h('button.btn.sm.gold', { onclick: async () => { busy('Trying every track against this video…'); const id = await D.autoTrack(P, { seed: 1 + Math.floor(Math.random() * 9999), not: mu.kind === 'library' ? mu.trackId : null }); if (id) { mu.kind = 'library'; mu.trackId = id; await refitToTrack(); commit(); renderAll(); toast('Picked “' + ((A.info(id) || {}).title || id) + '”: the best fit for these scenes.'); } else busy(''); } }, 'Pick the best track'),
          h('button.btn.sm', { onclick: () => { mu.seed = 1 + Math.floor(Math.random() * 99999); commit(); toast('Another cut of the same track.'); } }, h('i.ic', { html: ICON.dice }), 'Another cut'),
          h('label.check.inl', h('input', { type: 'checkbox', checked: mu.sync !== false, onchange: e => { mu.sync = e.target.checked; commit(); renderAll(); } }), 'Cut on the beat')),
        M && M.arr && !M.arr.virtual ? h('p.hint', `${M.arr.bars.length} bars, ${M.arr.joins.length} seamless join${M.arr.joins.length === 1 ? '' : 's'}${M.arr.climax != null ? ', climax at ' + M.arr.climax.toFixed(1) + ' s' : ''}. Ends on the track’s own ending.`) : '');
    }
    const sl = (label, key, max, def) => field(label, h('input', { type: 'range', min: 0, max, step: max / 100, value: mu[key] ?? def, onchange: e => { mu[key] = +e.target.value; commit(); } }));
    box.append(sl('Music volume', 'volume', 1.2, 0.9), sl('Sound effects', 'sfx', 1.2, 0.7), field('Picture reacts to the beat', h('input', { type: 'range', min: 0, max: 1.2, step: 0.01, value: mu.react ?? 0.6, oninput: e => { mu.react = +e.target.value; draw(); }, onchange: () => commit({ music: false }) })));
    // the library
    box.append(h('h3', 'Music library'));
    const moods = h('div.opts.moods', A.MOODS.map(([k, l]) => h('button', { 'aria-pressed': String(libMood === k), onclick: () => { libMood = k; renderInspector(); } }, l)));
    const list = h('div.trks');
    A.catalog().then(cat => {
      for (const tr of cat.tracks.filter(x => libMood === 'all' || x.mood === libMood)) {
        const inUse = mu.kind === 'library' && mu.trackId === tr.id;
        const row = h('div.trk' + (inUse ? '.use' : '') + (previewId === tr.id ? '.playing' : ''),
          h('button.ib.pv', { 'aria-label': 'Listen', title: 'Listen to the strongest part', html: ICON.play, onclick: () => previewTrack(tr.id, row) }),
          h('div.ti', h('b', tr.title), h('small', `${tr.artist} · ${tr.desc || tr.mood} · ${Math.round(tr.duration / 60)}:${String(Math.round(tr.duration % 60)).padStart(2, '0')}`)),
          inUse ? h('span.inuse', 'In use') : h('button.btn.sm', { onclick: async () => { stopPreview(); busy('Loading the track…'); mu.kind = 'library'; mu.trackId = tr.id; await refitToTrack(); commit(); renderAll(); } }, 'Use'));
        list.append(row);
      }
    });
    box.append(moods, list);
    box.append(h('h3', 'Your own music'), h('p.hint', 'It stays in this browser. The studio finds its beats and bars and remixes it the same way.'),
      h('div.row', h('button.btn.sm', { onclick: () => pickFile('audio/*', addAudioFile) }, 'Add a music file'), mu.kind !== 'none' ? h('button.btn.sm.ghost', { onclick: () => { mu.kind = 'none'; commit(); renderAll(); } }, 'No music') : h('button.btn.sm', { onclick: async () => { mu.kind = 'library'; if (!mu.trackId) mu.trackId = await D.trackFor(P.vibe, P.seed); await refitToTrack(); commit(); renderAll(); } }, 'Use music again')));
    IO.listMedia().then(ms => { if (!ms.length) return; const l = h('div.trks'); for (const m of ms) l.append(h('div.trk' + (mu.kind === 'file' && mu.mediaId === m.id ? '.use' : ''), h('div.ti', h('b', m.name), h('small', m.bpm ? `about ${Math.round(m.bpm)} beats a minute` : 'your file')), h('button.btn.sm', { onclick: () => { mu.kind = 'file'; mu.mediaId = m.id; commit(); renderAll(); } }, 'Use'))); box.append(l); });
  }
  async function addAudioFile(f) {
    try {
      busy('Finding the beats and bars…');
      const data = await f.arrayBuffer(), tr = await A.fromFile(data, f.name);
      const rec = { id: IO.uid(), name: f.name.replace(/\.[^.]+$/, ''), type: f.type, data, added: Date.now(), meta: { title: f.name.replace(/\.[^.]+$/, ''), creator: '', licence: '', link: '' }, bpm: tr.map.bpm };
      memMedia[rec.id] = rec; fileTracks.set(rec.id, Promise.resolve(tr));
      await IO.saveMedia(rec).catch(() => toast('Added for now, but this browser would not keep it for next time.'));
      P.music = { ...P.music, kind: 'file', mediaId: rec.id }; D.refit(P, A.barLen(tr.map)); commit(); renderAll();
      toast(`Added. About ${Math.round(tr.map.bpm)} beats a minute, ${tr.map.nb} bars, ${tr.map.jumps.length} places it can be joined.`);
    } catch (err) { console.warn(err); toast('That file could not be read as audio.'); busy(''); }
  }

  /* ---------- photos ---------- */
  function pickFile(accept, cb) { const i = h('input', { type: 'file', accept, hidden: true, onchange: e => { const f = e.target.files[0]; i.remove(); if (f) cb(f); } }); document.body.append(i); i.click(); }
  async function shrinkPhoto(f) {
    const url = URL.createObjectURL(f); try { const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.86); } finally { URL.revokeObjectURL(url); }
  }
  function openPhotoPick(use) {
    const d = $('#dlg'); d.innerHTML = '';
    const grid = h('div.pgrid');
    for (const ph of SCL.PHOTOS || []) grid.append(h('button.pcard', { title: ph.credit, onclick: () => { d.close(); use(ph.id); } }, h('img', { src: ph.thumb, alt: ph.title, loading: 'lazy' }), h('b', ph.title), h('small', ph.licence)));
    d.append(h('header', h('h2', 'Oman and SQU'), h('button.ib', { 'aria-label': 'Close', onclick: () => d.close() }, '×')), h('div.body', h('p.muted', 'Photos from Wikimedia Commons. The credit goes in your caption when the licence asks for one.'), grid));
    d.showModal();
  }

  /* ---------- menus ---------- */
  let openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; } }
  function menu(x, y, items) {
    closeMenu(); const m = h('div.menu', { role: 'menu' });
    for (const it of items) { if (it === '-') { m.append(h('hr')); continue; } const [label, fn, cls] = it; m.append(h('button' + (cls ? '.' + cls : ''), { role: 'menuitem', onclick: () => { closeMenu(); fn(); } }, label)); }
    document.body.append(m); const r = m.getBoundingClientRect(); m.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(y, innerHeight - r.height - 8) + 'px'; openMenu = m;
  }
  function sceneMenu(x, y, i) {
    select(i);
    menu(x, y, [['Play from here', () => { seek(planNow().items[i].start); play(); }], ['Make it the climax', () => makeHero(i)], ['Duplicate', () => dup(i)], '-', ['Move earlier', () => i > 0 && move(i, i - 1)], ['Move later', () => i < P.scenes.length - 1 && move(i, i + 1)], '-', ['Shorter', () => setBars(i, -1)], ['Longer', () => setBars(i, 1)], '-', ['Delete', () => del(i), 'bad']]);
  }
  addEventListener('pointerdown', e => { if (openMenu && !openMenu.contains(e.target)) closeMenu(); });
  function addSceneMenu(x, y) {
    menu(x, y, Object.entries(K.TYPES).filter(([k]) => k !== 'layout').map(([k, v]) => [v.label, () => addScene(k)]));
  }
  function addScene(type) {
    const ar = P.lang === 'ar', T = {
      hook: { line: ar ? 'كلمات *كبيرة*' : 'Big *words*.' }, title: { kicker: ar ? 'عنوان صغير' : 'A small label', title: ar ? 'العنوان' : 'The *title*', sub: '' }, date: { label: ar ? 'التاريخ' : 'The date', date: (G.SITE.dates || [{}])[0].date || '', note: '' },
      countdown: { label: ar ? 'باقٍ' : 'Only', date: (G.SITE.dates || [{}])[0].date || '' }, list: { kicker: ar ? 'قائمة' : 'A list', items: ar ? 'الأول\nالثاني\nالثالث' : 'One\nTwo\nThree' }, photo: { kicker: '', caption: ar ? 'تعليق' : 'A *caption*.' },
      speaker: { kicker: ar ? 'متحدث' : 'Speaker', name: ar ? 'الاسم' : 'Name', role: '', talk: '' }, quote: { quote: ar ? 'اقتباس' : 'A line worth *keeping*.', author: '' }, logo: { title: 'SCLLLT*15*', sub: '' }, cta: { line: ar ? 'انضم *إلينا*' : 'Join *us*', detail: '', link: '' } }[type] || {};
    const s = { id: IO.uid(), type, text: T, bars: 2, dur: +(2 * barSec()).toFixed(2), seed: 1 + Math.floor(Math.random() * 997), anim: K.TYPES[type].anim, bg: { kind: type === 'photo' ? 'photo' : (D.VIBES[P.vibe] || D.VIBES.epic).bgs[0], seed: 3 }, trans: { kind: (D.VIBES[P.vibe] || D.VIBES.epic).trans[0] } };
    P.scenes.splice(sel + 1, 0, s); sel = sel + 1; commit(); renderAll();
    if (type === 'photo' || type === 'speaker') openPhotoPick(p => { s.photo = p; commit(); renderAll(); });
  }

  /* ---------- the wizard ---------- */
  const W = { step: 0 };
  function openWizard(pre = {}) {
    if (playing) pause();
    Object.assign(W, { step: pre.purpose ? 1 : 0, purpose: pre.purpose || null, fmt: 'story', lang: 'en', seconds: 30, vibe: 'epic', trackId: 'auto', texts: {}, rolePhotos: {}, photos: [], lines: '', drop: [] });
    $('#wiz').hidden = false; document.body.classList.add('wizzing'); wizRender();
  }
  function closeWizard() { if (!P) return; $('#wiz').hidden = true; document.body.classList.remove('wizzing'); stopPreview(); fitStage(); }
  const STEPS = ['What it is for', 'Shape and length', 'Words and photos', 'Feel and music'];
  function wizRender() {
    const box = $('#wiz'); box.innerHTML = '';
    const head = h('header.wh', h('a.brand', { href: '../', title: 'All your projects' }, h('span', h('b', 'SCLLLT', h('i', '15')), ' Motion')),
      h('ol.steps', STEPS.map((s, i) => h('li' + (i === W.step ? '.on' : i < W.step ? '.done' : ''), { onclick: () => { if (i < W.step || (i > 0 && W.purpose)) { W.step = i; wizRender(); } } }, h('span', String(i + 1)), s))),
      P ? h('button.btn.ghost', { onclick: closeWizard }, 'Back to the editor') : h('a.btn.ghost', { href: '../' }, 'All projects'));
    const body = h('div.wb'); box.append(head, body);
    if (W.step === 0) {
      body.append(h('h1', 'What are you making?'), h('p.lead', 'Pick one. The studio writes the scenes, cuts real music to them and lands the big moment on the beat. You can change everything after.'));
      body.append(h('div.cards', Object.entries(D.PURPOSES).map(([k, p]) => h('button.card' + (W.purpose === k ? '.on' : ''), { onclick: () => { W.purpose = k; W.texts = {}; W.rolePhotos = {}; W.drop = []; W.step = 1; wizRender(); } }, h('span.ic', p.icon), h('b', p.label), h('small', p.note)))));
    } else if (W.step === 1) {
      body.append(h('h1', 'What shape, and how long?'));
      body.append(h('div.cards.fmts', Object.entries(K.FORMATS).map(([k, f]) => h('button.card.fmt' + (W.fmt === k ? '.on' : ''), { onclick: () => { W.fmt = k; wizRender(); } }, h('i.shape', { style: { aspectRatio: `${f.w} / ${f.h}` } }), h('b', f.label), h('small', f.note + (k === 'story' ? ' · Reels, TikTok, Stories' : k === 'land' ? ' · YouTube, screens' : k === 'post' ? ' · Instagram feed' : ' · Everywhere'))))));
      const len = h('div.seg.big'); seg(len, D.LENGTHS.map(([v, l]) => [v, l]), W.seconds, v => { W.seconds = v; wizRender(); });
      const lang = h('div.seg.big'); seg(lang, [['en', 'English'], ['ar', 'العربية']], W.lang, v => { W.lang = v; W.texts = {}; wizRender(); });
      body.append(h('div.inline', h('div', h('h3', 'Length'), len), h('div', h('h3', 'Language'), lang)));
      body.append(nav(true));
    } else if (W.step === 2) {
      const Pu = D.PURPOSES[W.purpose];
      body.append(h('h1', 'The words'), h('p.lead', 'Already written for you. Change anything; put *stars* around words to make them gold.'));
      if (Pu.custom) {
        body.append(h('textarea.biglines', { rows: 7, dir: 'auto', placeholder: W.lang === 'ar' ? 'سطر لكل مشهد' : 'One line per scene\nLike this\nAnd *this*', value: W.lines, oninput: e => { W.lines = e.target.value; } }));
      } else {
        const roles = Pu.scenes(), list = h('div.roles');
        roles.forEach((ro, i) => {
          const words = W.lang === 'ar' && ro.ar ? ro.ar : ro.text, T = W.texts[i] = W.texts[i] || {}, off = W.drop.includes(i);
          const card = h('div.role' + (off ? '.off' : ''), h('div.rh', h('b', (K.TYPES[ro.type] || {}).label || ro.type), ro.hero ? h('span.tagx', 'The climax') : null, ro.pri > 1 ? h('label.check.inl', h('input', { type: 'checkbox', checked: !off, onchange: e => { if (e.target.checked) W.drop = W.drop.filter(x => x !== i); else W.drop.push(i); wizRender(); } }), 'Include') : null));
          if (!off) for (const [key, label, kind] of (K.TYPES[ro.type] || {}).fields || []) {
            if (kind === 'date') { card.append(field(label, h('input', { type: 'date', value: T[key] ?? words[key] ?? '', onchange: e => { T[key] = e.target.value; } }))); continue; }
            const v = T[key] ?? words[key] ?? ''; card.append(field(label, kind === 'area' ? h('textarea', { rows: key === 'items' ? 4 : 2, dir: 'auto', value: v, oninput: e => { T[key] = e.target.value; } }) : h('input', { dir: 'auto', value: v, oninput: e => { T[key] = e.target.value; } })));
          }
          if (!off && (ro.type === 'photo' || ro.photo)) {
            const ph = W.rolePhotos[i] || (typeof ro.photo === 'string' ? ro.photo : null);
            card.append(h('div.phrow', ph ? h('img.ph', { src: SCL.ASSETS && SCL.ASSETS[ph] || ph, alt: '' }) : h('div.ph.none', 'No photo yet'), h('div.col', h('button.btn.sm', { onclick: () => openPhotoPick(p => { W.rolePhotos[i] = p; wizRender(); }) }, 'From the library'), h('button.btn.sm', { onclick: () => pickFile('image/*', async f => { W.rolePhotos[i] = await shrinkPhoto(f); wizRender(); }) }, 'From your device'))));
          }
          list.append(card);
        });
        body.append(list);
        if (W.purpose === 'recap') body.append(h('div.role', h('div.rh', h('b', 'More photos'), h('small', `${W.photos.length} added`)), h('div.row', h('button.btn.sm', { onclick: () => pickFiles(async fs => { for (const f of fs) W.photos.push(await shrinkPhoto(f)); wizRender(); }) }, 'Add photos from your device')), h('div.thumbs', W.photos.map(p => h('img', { src: p, alt: '' })))));
      }
      body.append(nav(true));
    } else {
      body.append(h('h1', 'The feel'), h('p.lead', 'This chooses the music, the moving backgrounds, how words arrive and the transitions.'));
      body.append(h('div.cards.vibes', Object.entries(D.VIBES).map(([k, v]) => { const th = SCL.themeById(v.themes[0]);
        return h('button.card.vibe' + (W.vibe === k ? '.on' : ''), { onclick: () => { W.vibe = k; W.trackId = 'auto'; wizRender(); } }, h('i.swatch', { style: { background: `radial-gradient(circle at 30% 30%, ${th.acc}, transparent 38%), linear-gradient(135deg, ${th.bg}, ${th.bg2})` } }), h('b', v.label), h('small', v.note)); })));
      const mus = h('div.trks.wtrks');
      mus.append(h('div.trk' + (W.trackId === 'auto' ? '.use' : ''), h('div.ti', h('b', 'Choose for me'), h('small', 'A track that suits the feel')), h('button.btn.sm', { onclick: () => { W.trackId = 'auto'; wizRender(); } }, W.trackId === 'auto' ? 'Chosen' : 'Choose')));
      A.catalog().then(cat => {
        for (const tr of cat.tracks.filter(x => D.VIBES[W.vibe].moods.includes(x.mood))) {
          const row = h('div.trk' + (W.trackId === tr.id ? '.use' : ''), h('button.ib.pv', { 'aria-label': 'Listen', html: ICON.play, onclick: () => previewTrack(tr.id, row) }), h('div.ti', h('b', tr.title), h('small', `${tr.artist} · ${tr.desc || ''}`)), h('button.btn.sm', { onclick: () => { W.trackId = tr.id; wizRender(); } }, W.trackId === tr.id ? 'Chosen' : 'Choose'));
          mus.append(row);
        }
        mus.append(h('div.trk' + (W.trackId === 'none' ? '.use' : ''), h('div.ti', h('b', 'No music'), h('small', 'Sound effects only')), h('button.btn.sm', { onclick: () => { W.trackId = 'none'; wizRender(); } }, W.trackId === 'none' ? 'Chosen' : 'Choose')));
      });
      body.append(h('h3', 'Music'), mus, h('div.wnav', h('button.btn', { onclick: () => { W.step--; wizRender(); } }, 'Back'), h('button.btn.gold.make', { onclick: () => make() }, 'Make my video')));
    }
  }
  function nav(next) { return h('div.wnav', h('button.btn', { onclick: () => { W.step--; wizRender(); } }, 'Back'), next ? h('button.btn.gold', { onclick: () => { W.step++; wizRender(); } }, 'Next') : null); }
  function pickFiles(cb) { const i = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: e => { const fs = [...e.target.files]; i.remove(); if (fs.length) cb(fs); } }); document.body.append(i); i.click(); }
  async function make() {
    stopPreview();
    const box = $('#wiz .wb'); box.innerHTML = '';
    const steps = ['Writing the script', 'Choosing the music', 'Finding its beats and its climax', 'Cutting the music to the scenes', 'Lighting the scenes'];
    const ul = h('ul.making', steps.map(s => h('li', s))); box.append(h('h1', 'Making your video'), ul);
    const step = i => ul.querySelectorAll('li').forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'on' : ''; });
    try {
      step(0); const seed = 1 + Math.floor(Math.random() * 99999);
      step(1); let trackId = W.trackId;
      if (trackId === 'auto') { const draft = D.script({ purpose: W.purpose, fmt: W.fmt, lang: W.lang, seconds: W.seconds, vibe: W.vibe, seed, trackId: 'none', texts: W.texts, rolePhotos: W.rolePhotos, photos: W.photos, lines: String(W.lines || '').split('\n'), drop: W.drop }, 2); trackId = await D.autoTrack(draft, { seed }); }
      step(2); let bar = 2, tail = 0; if (trackId && trackId !== 'none') { const tr = await A.track(trackId); bar = A.barLen(tr.map); tail = A.ending(tr.map).tail; }
      const project = D.script({ purpose: W.purpose, fmt: W.fmt, lang: W.lang, seconds: W.seconds, vibe: W.vibe, seed, trackId: trackId || 'none', texts: W.texts, rolePhotos: W.rolePhotos, photos: W.photos, lines: String(W.lines || '').split('\n'), drop: W.drop }, bar, tail);
      startProject(project, D.PURPOSES[W.purpose].label);
      step(3); await SCL.preload(K.photos(P)); const r = await D.music(P, getTrack); M = r; planDirty = false;
      step(4); lastSnap = snap(); save();
      $('#wiz').hidden = true; document.body.classList.remove('wizzing'); renderAll(); t = 0; play();
      history.replaceState(null, '', location.pathname + '?id=' + encodeURIComponent(doc.id));
    } catch (e) { console.error(e); box.append(h('p.note', 'Something went wrong: ' + (e.message || e)), h('button.btn', { onclick: () => { W.step = 3; wizRender(); } }, 'Back')); }
  }

  /* ---------- export ---------- */
  let cancel = false;
  const dlgX = () => $('#dlg-export');
  async function openExport() {
    const d = dlgX(); if (d.dataset.busy) { d.open || d.showModal(); return; }
    if (!M) { toast('One moment: the music is still being cut.'); return; }
    pause(); d.innerHTML = '';
    const F = K.FORMATS[P.fmt], T = M.plan.total;
    const body = h('div.body'); d.append(h('header', h('h2', 'Make the video'), h('button.ib', { 'aria-label': 'Close', onclick: () => { cancel = true; d.close(); } }, '×')), body);
    d.showModal(); body.append(h('p.muted', 'Checking what this browser can do…'));
    const cap = await X.probe(F.w, F.h, 30); body.innerHTML = '';
    let q = 1, fps = 30;
    body.append(h('p', `${F.label}, ${F.w} × ${F.h}, ${T.toFixed(1)} seconds, ${M.mix && P.music.kind !== 'none' ? 'with music' : 'with sound effects'}.`));
    const qs = h('div.seg'), fs = h('div.seg');
    const setQ = v => { q = v; seg(qs, [[1, 'Full (1080)'], [0.6667, 'Lighter (720)']], q, setQ); }; setQ(1);
    const setF = v => { fps = v; seg(fs, [[30, '30'], [60, '60 (smoother)']], fps, setF); }; setF(30);
    body.append(field('Quality', qs), field('Frames a second', fs));
    const bar = h('div.bar', h('i')), status = h('p.muted'), out = h('div.out');
    const go = async kind => {
      cancel = false; out.innerHTML = ''; bar.firstChild.style.width = '0'; status.textContent = 'Getting the fonts and pictures ready…'; d.dataset.busy = '1';
      body.querySelectorAll('.btn').forEach(b => b.disabled = true); stopBtn.disabled = false;
      const cv = document.createElement('canvas'); let pl = null;
      try {
        await SCL.preload(K.photos(P)); if (document.fonts) await document.fonts.ready;
        pl = RN.player(cv, { preserve: true });
        const drawAt = tt => pl.frame(P, tt, frameOpts(q));
        drawAt(0);
        const o = { canvas: cv, draw: drawAt, total: T, fps, audio: M.mix, cancelled: () => cancel, onProgress: v => { bar.firstChild.style.width = (v * 100).toFixed(1) + '%'; status.textContent = kind === 'mp4' ? `Making the frames: ${Math.round(v * 100)}%` : `Recording in real time: ${Math.round(v * 100)}%. Keep this tab in front.`; } };
        let blob, ext;
        if (kind === 'mp4') { o.codec = cap.codec; if (!cap.aac) o.audio = null; blob = await X.mp4(o); ext = 'mp4'; }
        else { o.mime = cap.recorder; blob = await X.record(o); ext = /mp4/.test(cap.recorder) ? 'mp4' : 'webm'; }
        const url = URL.createObjectURL(blob), name = `SCLLLT15-${P.purpose || 'video'}-${cv.width}x${cv.height}.${ext}`;
        status.textContent = `Done: ${(blob.size / 1048576).toFixed(1)} MB.` + (kind === 'mp4' && !cap.aac ? ' This browser cannot write sound into an MP4; use Record for a version with sound.' : '');
        out.append(h('video', { src: url, controls: true, playsInline: true, loop: true }), h('div.row', h('a.btn.gold', { href: url, download: name }, 'Download ' + ext.toUpperCase())));
        const credits = creditsList(); if (credits.length) out.append(h('p.hint', 'Put these credits in your caption:'), h('div.credit', credits.join('\n')));
      } catch (e) { status.textContent = e.message === 'cancelled' ? 'Stopped.' : 'Something went wrong: ' + (e.message || e); console.error(e); }
      if (pl) pl.dispose();
      body.querySelectorAll('.btn').forEach(b => b.disabled = false); delete d.dataset.busy;
    };
    const row = h('div.row'), stopBtn = h('button.btn.ghost', { onclick: () => { cancel = true; } }, 'Stop');
    if (cap.webcodecs) row.append(h('button.btn.gold', { onclick: () => go('mp4') }, 'Make MP4'));
    if (cap.recorder) row.append(h('button.btn', { onclick: () => go('rec'), title: 'Plays the video once in real time and records it' }, `Record ${/mp4/.test(cap.recorder) ? 'MP4' : 'WebM'}`));
    row.append(h('button.btn', { onclick: async () => { const cv = document.createElement('canvas'), pl = RN.player(cv, { preserve: true }); const b = await X.png({ canvas: cv, draw: tt => pl.frame(P, tt, frameOpts(1)), t }); pl.dispose(); const a = h('a', { href: URL.createObjectURL(b), download: `SCLLLT15-frame-${t.toFixed(1)}s.png` }); a.click(); } }, 'Save this frame as PNG'), stopBtn);
    body.append(row, bar, status, out);
    if (!cap.webcodecs && !cap.recorder) body.append(h('div.note', 'This browser cannot make video files. Chrome, Edge or Safari on a laptop can.'));
    else if (cap.webcodecs) body.append(h('p.hint', 'MP4 is made frame by frame, often faster than the video plays. It posts to Instagram, TikTok, WhatsApp and X as it is.'));
    const credits = creditsList(); if (credits.length) body.append(h('p.hint', 'Credits for the caption:'), h('div.credit', credits.join('\n')));
  }
  function creditsList() {
    const out = []; const mu = P.music;
    if (mu.kind === 'library') { const i = A.info(mu.trackId); if (i && i.credit && !/CC0/.test(i.licence)) out.push(i.credit); }
    for (const s of P.scenes) { const inf = s.photo && SCL.photoInfo && SCL.photoInfo(s.photo); if (inf && !/CC0/.test(inf.licence) && !out.includes(inf.credit)) out.push(inf.credit); }
    return out;
  }
  dlgX().addEventListener('cancel', e => { if (e.currentTarget.dataset.busy) e.preventDefault(); });
  dlgX().addEventListener('close', e => { if (e.currentTarget.dataset.busy) cancel = true; });

  /* ---------- help ---------- */
  function openHelp() {
    const d = $('#dlg'); d.innerHTML = '';
    const Kk = [['Space', 'Play or pause'], ['← →', 'A frame back or on (Shift: a second)'], ['Home / End', 'Start or end'], ['[  ]', 'Previous or next scene'], ['R', 'Remix: a new take from the same feel'], ['N', 'A new video (the wizard)'],
      [MOD + '+D', 'Duplicate the scene'], ['Delete', 'Delete the scene'], ['Alt+↑ ↓', 'Move the scene earlier or later'], ['M', 'Sound on or off'], ['L', 'Loop on or off'], [MOD + '+Z', 'Undo'], [MOD + '+Shift+Z', 'Redo'], [MOD + '+E', 'Make the video'], ['?', 'This list']];
    d.append(h('header', h('h2', 'Keys and tips'), h('button.ib', { 'aria-label': 'Close', onclick: () => d.close() }, '×')),
      h('div.body', h('table.keys', Kk.map(([k, v]) => h('tr', h('td', h('kbd', k)), h('td', v)))),
        h('h3', 'How the music works'), h('ul.links', ['Every scene lasts whole bars of the music, so cuts land on downbeats.', 'The track is remixed to the video’s length from its own bars: it starts at its start, rises to the scene marked as the climax, and ends on its real ending.', 'Another cut gives a different remix of the same track; Remix also changes the looks.', 'Right-click a scene for everything you can do with it. Drag its right edge on the timeline to change its length.'].map(x => h('li', x)))));
    d.showModal();
  }

  /* ---------- toasts ---------- */
  function toast(msg, undoFn) { document.querySelectorAll('.toast').forEach(x => x.remove()); const e = h('div.toast', { role: 'status' }, h('span', msg), undoFn ? h('button', { onclick: () => { undoFn(); e.remove(); } }, 'Undo') : null); document.body.append(e); setTimeout(() => e.remove(), 4200); }

  /* ---------- keys, buttons, boot ---------- */
  $('#btn-play').onclick = () => playing ? pause() : play();
  $('#btn-loop').onclick = () => { loop = !loop; $('#btn-loop').setAttribute('aria-pressed', String(loop)); };
  $('#btn-mute').onclick = () => { muted = !muted; $('#btn-mute').setAttribute('aria-pressed', String(muted)); if (playing) startAudio(t); };
  $('#btn-draft').onclick = () => { draft = !draft; $('#btn-draft').setAttribute('aria-pressed', String(draft)); fitStage(); };
  $('#undo').onclick = () => { if (!undo.length) return; redo.push(lastSnap); restore(undo.pop()); renderUndo(); };
  $('#redo').onclick = () => { if (!redo.length) return; undo.push(lastSnap); restore(redo.pop()); renderUndo(); };
  $('#btn-help').onclick = openHelp;
  $('#btn-new').onclick = () => openWizard();
  $('#btn-remix').onclick = () => remix();
  $('#btn-export').onclick = openExport;
  $('#btn-add').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); addSceneMenu(r.left, r.bottom + 4); };
  $('#doc-name').addEventListener('change', () => save());
  function remix() { if (!P) return; D.remix(P); commit(); renderAll(); const b = $('#btn-remix'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin'); t = 0; if (!playing) play(); else startAudio(0); }
  $('#track').addEventListener('pointerdown', e => { if (e.target.closest('.blk')) return; const r = $('#track').getBoundingClientRect(); seek((e.clientX - r.left) / r.width * total()); const mv = ev => seek((ev.clientX - r.left) / r.width * total()); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
  document.addEventListener('keydown', e => {
    if (openMenu) { if (e.key === 'Escape') closeMenu(); return; }
    if (!$('#wiz').hidden) { if (e.key === 'Escape' && P) closeWizard(); return; }
    const mod = e.ctrlKey || e.metaKey, k = e.key;
    if (mod && k.toLowerCase() === 'e') { e.preventDefault(); openExport(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return;
    if (k === ' ') { e.preventDefault(); playing ? pause() : play(); }
    else if (mod && k.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? $('#redo') : $('#undo')).click(); }
    else if (mod && k.toLowerCase() === 'd') { e.preventDefault(); dup(sel); }
    else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); seek(t + (k === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 1 / 30)); }
    else if (e.altKey && (k === 'ArrowUp' || k === 'ArrowDown')) { e.preventDefault(); const to = sel + (k === 'ArrowUp' ? -1 : 1); if (to >= 0 && to < P.scenes.length) move(sel, to); }
    else if (k === 'Home') seek(0); else if (k === 'End') seek(total());
    else if (k === '[' || k === ']') select(sel + (k === '[' ? -1 : 1), true);
    else if (k === 'Delete' || k === 'Backspace') del(sel);
    else if (k.toLowerCase() === 'r') remix();
    else if (k.toLowerCase() === 'n') openWizard();
    else if (k.toLowerCase() === 'm') $('#btn-mute').click();
    else if (k.toLowerCase() === 'l') $('#btn-loop').click();
    else if (k === '?') openHelp();
  });
  // drop photos to add photo scenes; drop audio to use it as the music
  addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  addEventListener('drop', async e => {
    const fs = [...(e.dataTransfer.files || [])]; if (!fs.length || !P) return; e.preventDefault();
    const au = fs.find(f => /^audio\//.test(f.type)); if (au) { addAudioFile(au); return; }
    for (const f of fs.filter(f => /^image\//.test(f.type))) { const p = await shrinkPhoto(f); P.scenes.splice(sel + 1, 0, { id: IO.uid(), type: 'photo', text: { kicker: '', caption: '' }, photo: p, bars: 2, dur: +(2 * barSec()).toFixed(2), seed: 1 + Math.floor(Math.random() * 997), anim: 'rise', bg: { kind: 'photo', seed: 5 }, trans: { kind: (D.VIBES[P.vibe] || D.VIBES.epic).trans[0] } }); sel++; }
    commit(); renderAll();
  });
  // narrow screens: one panel at a time
  document.querySelectorAll('#panes button').forEach(b => b.onclick = () => { document.body.dataset.pane = b.dataset.pane; document.querySelectorAll('#panes button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (b.dataset.pane === 'music') { tab = 'music'; renderInspector(); } else if (b.dataset.pane === 'edit') { tab = tab === 'music' ? 'scene' : tab; renderInspector(); } });
  new ResizeObserver(() => { fitStage(); drawLane(); }).observe($('#board'));
  G.SCLUI && G.SCLUI.longPress(document.body);
  SCL.onImageLoad && SCL.onImageLoad(() => { draw(); thumbsSoon(); });

  async function boot() {
    try { await Promise.race([SCL.loadFonts('../shared/fonts/'), new Promise(r => setTimeout(r, 12000))]); } catch (e) { console.warn(e); }
    $('#boot').hidden = true; $('#app').hidden = false;
    if (!GLm.supported()) { $('#board').append(h('div.note', 'This browser cannot draw the moving backgrounds (it needs WebGL 2). Chrome, Edge, Firefox or Safari on a recent laptop, iPad or phone can.')); return; }
    player = RN.player($('#cv')); thumbP = RN.player(document.createElement('canvas'), { preserve: true });
    try { player.r.warm(GLm.BACKGROUNDS.map(b => b[0])); } catch (e) { console.warn(e); }
    A.catalog();
    const q = new URLSearchParams(location.search);
    const REEL_TO = { cfp: 'cfp', countdown: 'countdown', deadline: 'deadline', speaker: 'speaker', presenter: 'presenter', recap: 'recap', thanks: 'thanks', welcome: 'welcome', heritage: 'welcome', hall: 'promo', word: 'custom', blank: 'custom' };
    let rec = null;
    const id = q.get('id') || (q.has('new') ? null : localStorage.getItem(LAST));
    if (id) { try { rec = await IO.getDesign(id); if (rec && IO.kindOf(rec) !== 'animated') rec = null; } catch (e) { } }
    if (rec) { loadRecord(rec); showHero = true; renderAll(); refresh(true); }
    else { const pu = q.get('purpose') || REEL_TO[q.get('reel')] || null; openWizard({ purpose: pu && D.PURPOSES[pu] ? pu : null });
      if (pu && D.PURPOSES[pu] && q.has('go') && !D.PURPOSES[pu].custom) { const v = q.get('vibe'); if (v && D.VIBES[v]) W.vibe = v; W.step = 3; wizRender(); make(); } }
    if (q.has('new') || q.has('reel') || q.has('purpose')) history.replaceState(null, '', location.pathname + (rec ? '?id=' + encodeURIComponent(rec.id) : ''));
    G.SCLMotion = { get project() { return P; }, get music() { return M; }, seek, play, pause, remix, openWizard, frameURL, get t() { return t; } };
  }
  boot();
})(window);
