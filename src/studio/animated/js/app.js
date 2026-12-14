/* SCLLLT15 Motion: the editor. Scenes on the left, the player and the timeline in the middle, the selected
   scene on the right. Right-click a scene (in the list, on the timeline or on the picture) for its menu;
   drag scenes to reorder them and drag their edges to change their length. The project saves itself in
   this browser; photos and sound never leave the device. */
(function (G) {
  'use strict';
  const SCL = G.SCL, M = G.MOTION, X = G.MOTION_EXPORT, SND = G.MOTION_SOUND, REELS = G.MOTION_REELS;
  const KEY = 'sclllt15-motion', $ = s => document.querySelector(s);
  const h = (tag, a, ...kids) => {
    const [t, ...cls] = tag.split('.'); const e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
    if (a && (typeof a !== 'object' || a instanceof Node || Array.isArray(a))) { kids.unshift(a); a = null; }
    for (const [k, v] of Object.entries(a || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') Object.assign(e.style, v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(c));
    return e;
  };
  const fmtT = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform), MOD = isMac ? '⌘' : 'Ctrl';

  /* ---------- state ---------- */
  let P = null, sel = 0, t = 0, playing = false, loop = true, muted = false;
  let sound = { kind: 'library', trackId: 'inspiration', volume: 0.9, offset: 0, source: null, sfx: true, sfxVolume: 0.7, react: 0.5, sync: true };
  let track = null, fileTrack = null, mixBuf = null, music = null;
  const undo = [], redo = [];
  const strip = p => ({ ...p, scenes: p.scenes.map(s => { const { _v, _noFade, ...r } = s; return r; }) });
  const snap = () => JSON.stringify({ P: strip(P), sound: { ...sound } });
  let lastSnap = '';
  function commit() { const s = snap(); if (s === lastSnap) return; if (lastSnap) undo.push(lastSnap); if (undo.length > 80) undo.shift(); redo.length = 0; lastSnap = s; save(); }
  function restore(s) { const o = JSON.parse(s); P = o.P; sound = { ...sound, ...o.sound }; sel = Math.min(sel, P.scenes.length - 1); lastSnap = s; save(); renderAll(); renderSound(); refreshMusic(); }
  /* the project is saved as one record in the studio's shared library (IndexedDB), with a thumbnail */
  const IO = SCL.io, LAST = 'sclllt15-motion-last';
  let doc = { id: null, name: 'Untitled video', created: 0 }, saveT = 0;
  function save() { clearTimeout(saveT); $('#saved-note') && ($('#saved-note').textContent = 'Saving…'); saveT = setTimeout(saveNow, 900); }
  async function saveNow() {
    clearTimeout(saveT); if (!doc.id) return;
    let thumb = null; try { const f = M.FORMATS[P.fmt], c = document.createElement('canvas'), k = 240 / Math.max(f.w, f.h); c.width = Math.round(f.w * k); c.height = Math.round(f.h * k); const pl = M.plan(P); const it0 = pl.items[0]; M.renderFrame(c.getContext('2d'), P, Math.min(it0.end - 0.05, it0.start + Math.min(it0.scene.dur * 0.85, 3.2)), { scale: k, plan: pl, fast: true, music }); thumb = c.toDataURL('image/jpeg', 0.78); } catch (e) { }
    const rec = { id: doc.id, kind: 'animated', name: ($('#doc-name') && $('#doc-name').value.trim()) || doc.name || 'Untitled video', created: doc.created || Date.now(), updated: Date.now(), thumb, project: strip(P), sound: { ...sound }, total: M.plan(P).total };
    doc.name = rec.name;
    try { await IO.saveDesign(rec); localStorage.setItem(LAST, doc.id); $('#saved-note') && ($('#saved-note').textContent = 'Saved'); }
    catch (e) { $('#saved-note') && ($('#saved-note').textContent = 'Not saved'); toast('This browser would not save the project. It may be out of space.'); }
  }
  function startProject(p, name) { doc = { id: IO.uid(), name: name || 'Untitled video', created: Date.now() }; P = p; sel = 0; t = 0; undo.length = 0; redo.length = 0; lastSnap = ''; $('#doc-name') && ($('#doc-name').value = doc.name); }
  const fromReel = r => ({ reel: r.id, fmt: r.fmt, lang: P ? P.lang : 'en', theme: '', scenes: r.scenes.map(f => f()) });
  const cur = () => P.scenes[sel];
  const newId = () => 's' + Math.random().toString(36).slice(2, 9);

  /* ---------- the player ---------- */
  const cv = $('#cv'), ctx = cv.getContext('2d');
  let plan = null;
  function sizeBoard() {
    const f = M.FORMATS[P.fmt], b = $('#board').getBoundingClientRect(), dpr = Math.min(2, G.devicePixelRatio || 1);
    const s = Math.min((b.width - 44) / f.w, (b.height - 44) / f.h); const w = Math.max(80, Math.floor(f.w * s)), hh = Math.max(80, Math.floor(f.h * s));
    cv.style.width = w + 'px'; cv.style.height = hh + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr);
  }
  function draw() {
    plan = M.plan(P);
    if (t > plan.total) t = plan.total;
    const f = M.FORMATS[P.fmt];
    M.renderFrame(ctx, P, t, { scale: cv.width / f.w, plan, music, fast: playing });
    $('#time').textContent = fmtT(t) + ' / ' + fmtT(plan.total);
    $('#head').style.left = (t / plan.total * 100) + '%';
    const ci = plan.items.findIndex(it => t >= it.start && t < it.end);
    document.querySelectorAll('.seg-b').forEach((e, i) => { e.classList.toggle('on', i === ci); e.classList.toggle('sel', i === sel); });
  }
  let raf = 0, t0 = 0, wall = 0, ac = null, src = null, playTo = null;
  function play(until) {
    if (playing) pause(); playing = true; playTo = until ?? null; document.body.classList.add('playing');
    if (t >= plan.total - 0.05) t = 0;
    t0 = t; wall = performance.now(); startAudio(t);
    const tick = () => { t = t0 + (performance.now() - wall) / 1000;
      if (playTo !== null && t >= playTo) { t = playTo; draw(); return pause(); }
      if (t >= plan.total) { if (loop && playTo === null) { t0 = 0; t = 0; wall = performance.now(); startAudio(0); } else { t = plan.total; draw(); return pause(); } }
      draw(); raf = requestAnimationFrame(tick); };
    tick();
  }
  function pause() { playing = false; playTo = null; document.body.classList.remove('playing'); cancelAnimationFrame(raf); stopAudio(); draw(); }
  function startAudio(at) {
    stopAudio(); if (muted || !mixBuf) return;
    try { ac = ac || new (G.AudioContext || G.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); src = ac.createBufferSource(); src.buffer = mixBuf; src.connect(ac.destination); src.start(0, Math.min(at, mixBuf.duration - 0.01)); } catch (e) { console.warn(e); }
  }
  function stopAudio() { try { src && src.stop(); } catch (e) { } src = null; }
  function seek(nt) { t = Math.max(0, Math.min(plan.total, nt)); if (playing) { t0 = t; wall = performance.now(); startAudio(t); } draw(); }
  const playScene = i => { const it = M.plan(P).items[i]; seek(it.start); play(it.end); };

  /* ---------- music: the track, the mix the preview plays, and the beat and energy the picture uses ---------- */
  // ready-made videos name a mood; each mood has a track from the library
  const MOOD_TRACK = { calm: 'lovely-piano-song', bright: 'inspiration', pulse: 'beat-one', cinematic: 'heroic-adventure', lofi: '3-am-west-end', maqam: 'desert-fox', ticks: 'meditating-beat' };
  const soundForReel = r => r.mood === 'none' ? { kind: 'none' } : { kind: 'library', trackId: r.track || MOOD_TRACK[r.mood] || 'inspiration', offset: 0, autoStart: true };
  let musicJob = 0, trackKey = '';
  const memMedia = {}; // music added this session, so it still plays when the browser would not store it
  async function loadTrack() {
    const key = sound.kind + '|' + (sound.trackId || '') + '|' + (sound.mediaId || '');
    if (key === trackKey && (track || sound.kind === 'none')) return;
    trackKey = key; track = null;
    let tr = null, src = null, missing = false;
    if (sound.kind === 'library' && sound.trackId) { tr = await SND.library(sound.trackId); src = { ...tr.source }; }
    else if (sound.kind === 'file' && sound.mediaId) { const m = memMedia[sound.mediaId] || (await IO.listMedia()).find(x => x.id === sound.mediaId); if (m) { tr = await SND.fromFile(m.data, m.name); if (m.meta) src = { ...tr.source, ...m.meta }; } else missing = true; }
    if (key !== trackKey) return; // a newer pick took over while this one loaded
    if (missing) { sound.kind = 'none'; toast('The music for this video is not in this browser, so it plays silent. Add the file again under Sound.'); return; }
    track = tr; if (src) sound.source = src;
  }
  function refreshMusic(force) {
    const job = ++musicJob;
    clearTimeout(refreshMusic.t);
    refreshMusic.t = setTimeout(async () => {
      const pl = M.plan(P), total = pl.total;
      try { $('#sound-status') && ($('#sound-status').textContent = sound.kind !== 'none' && !track ? 'Loading the music…' : ''); await loadTrack(); } catch (e) { console.warn(e); track = null; toast('That music could not be loaded.'); }
      if (job !== musicJob) return;
      if (track && sound.autoStart) { sound.offset = SND.bestStart(track, total); sound.autoStart = false; renderSound(); }
      const beats = track && track.beats ? track.beats.map(b => b - (sound.offset || 0)).filter(b => b >= -0.01 && b <= total) : null;
      const mu0 = { beats, env: null, react: sound.react, sync: sound.sync && !!beats && beats.length > 1 };
      const cues = sound.sfx ? M.cues(P, { plan: pl, music: mu0 }) : [];
      const mixed = await SND.mix(track ? { ...track, volume: sound.volume, offset: sound.offset || 0 } : null, total, { cues, sfxVolume: sound.sfxVolume ?? 0.7 });
      if (job !== musicJob) return;
      mixBuf = mixed;
      music = mixBuf ? { ...mu0, env: SND.envelope(mixBuf, total) } : (beats ? mu0 : null);
      $('#sound-status') && ($('#sound-status').textContent = '');
      drawWave(); renderTrack(); draw(); if (playing) startAudio(t);
    }, force ? 0 : 350);
  }

  /* ---------- the timeline: waveform, scene blocks with handles, beats ---------- */
  const wave = h('canvas.wave'); $('#track').prepend(wave);
  function drawWave() {
    const r = $('#track').getBoundingClientRect(), dpr = Math.min(2, G.devicePixelRatio || 1);
    wave.width = Math.max(10, Math.round(r.width * dpr)); wave.height = Math.round(r.height * dpr);
    const x = wave.getContext('2d'); x.clearRect(0, 0, wave.width, wave.height);
    if (!mixBuf) return;
    const d = mixBuf.getChannelData(0), n = wave.width, step = Math.max(1, Math.floor(d.length / n)), mid = wave.height / 2;
    x.fillStyle = 'rgba(47,110,153,.22)';
    for (let i = 0; i < n; i++) { let pk = 0; const a = i * step; for (let k = 0; k < step; k += 8) { const v = Math.abs(d[a + k] || 0); if (v > pk) pk = v; } const hh = Math.max(1, pk * mid * 0.95); x.fillRect(i, mid - hh, 1, hh * 2); }
  }
  function renderTrack() {
    plan = M.plan(P);
    const segs = $('#segs'); segs.innerHTML = '';
    plan.items.forEach((it, i) => {
      const b = h('div.seg-b', { style: { left: it.start / plan.total * 100 + '%', width: (it.end - it.start) / plan.total * 100 + '%' }, title: `${sceneName(it.scene)} · ${it.scene.dur.toFixed(1)} s. Drag to move, drag the edge to change its length, right-click for more.`, 'data-i': i },
        h('span', `${i + 1} · ${sceneName(it.scene)}`), h('i.grip', { 'data-edge': 'r', 'aria-hidden': 'true' }));
      b.addEventListener('contextmenu', e => { e.preventDefault(); select(i); sceneMenu(e.clientX, e.clientY, i); });
      segs.append(b);
    });
    const bt = $('#beats'); bt.innerHTML = '';
    if (music && music.beats) music.beats.forEach((b, i) => bt.append(h('i', { className: i % 4 === 0 ? 'down' : '', style: { left: b / plan.total * 100 + '%' } })));
    $('#total').textContent = plan.total.toFixed(1) + ' s';
  }
  /* pointer work on the timeline: scrub, move a block, or stretch it from its edge (snapping to the beat; Alt for free) */
  (() => {
    const tr = $('#track'); let mode = null, start = null;
    const at = e => { const r = tr.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * plan.total; };
    const beatSnap = (time, e) => { if (e.altKey || !music || !music.beats || music.beats.length < 2) return time; let best = time, bd = 0.12; for (const b of music.beats) { const d = Math.abs(b - time); if (d < bd) { bd = d; best = b; } } return best; };
    tr.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const seg = e.target.closest('.seg-b'), i = seg ? +seg.dataset.i : -1;
      tr.setPointerCapture(e.pointerId);
      if (e.target.dataset.edge === 'r') { mode = 'size'; start = { i, x: e.clientX, dur: P.scenes[i].dur }; select(i); return; }
      if (seg && e.detail >= 2) { select(i); focusWords(); return; }
      if (seg) { mode = 'maybe-move'; start = { i, x: e.clientX }; }
      else mode = 'scrub';
      seek(at(e)); const ci = plan.items.findIndex(it => t >= it.start && t < it.end); if (ci >= 0 && ci !== sel) select(ci);
    });
    tr.addEventListener('pointermove', e => {
      const r = tr.getBoundingClientRect();
      tip.textContent = fmtT(at(e)); tip.style.left = (e.clientX - r.left) + 'px'; tip.hidden = false;
      if (!mode) return;
      if (mode === 'scrub') return seek(at(e));
      if (mode === 'maybe-move' && Math.abs(e.clientX - start.x) > 6) { mode = 'move'; tr.classList.add('moving'); }
      if (mode === 'move') {
        const x = at(e); let to = plan.items.findIndex(it => x < (it.start + it.end) / 2); if (to < 0) to = P.scenes.length - 1;
        if (to !== start.i) { const [s] = P.scenes.splice(start.i, 1); P.scenes.splice(to, 0, s); start.i = to; sel = to; renderTrack(); draw(); }
        return;
      }
      if (mode === 'size') {
        const it = plan.items[start.i], dt = (e.clientX - start.x) / r.width * plan.total;
        let end = beatSnap(it.start + start.dur + dt, e); const nd = Math.max(1, Math.min(20, end - it.start));
        P.scenes[start.i].dur = +nd.toFixed(2); renderTrack(); draw(); tip.textContent = nd.toFixed(2) + ' s';
      }
    });
    const end = () => { if (mode === 'move' || mode === 'size') { renderScenes(); renderInsp(); commit(); refreshMusic(); } tr.classList.remove('moving'); mode = null; };
    tr.addEventListener('pointerup', end); tr.addEventListener('pointercancel', end);
    tr.addEventListener('pointerleave', () => { if (!mode) tip.hidden = true; });
    tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight') seek(t + (e.shiftKey ? 1 : 1 / 30)); if (e.key === 'ArrowLeft') seek(t - (e.shiftKey ? 1 : 1 / 30)); });
    const tip = h('div.tip', { hidden: true }); tr.append(tip);
  })();

  /* ---------- scenes list ---------- */
  const sceneName = s => s.kind === 'photo' ? 'Photo' : (SCL.tplById(s.state.tpl) || {}).name || 'Layout';
  function thumb(scene, size = 128) {
    const f = M.FORMATS[P.fmt], c = document.createElement('canvas'), s = size / Math.max(f.w, f.h);
    c.width = Math.round(f.w * s); c.height = Math.round(f.h * s);
    M.renderFrame(c.getContext('2d'), { ...P, scenes: [scene] }, Math.min(scene.dur * 0.8, 2.6), { scale: s, fast: true });
    return c;
  }
  function select(i, quiet) { sel = Math.max(0, Math.min(P.scenes.length - 1, i)); document.querySelectorAll('.scene').forEach((e, k) => e.setAttribute('aria-current', String(k === sel))); renderInsp(); if (!quiet) draw(); }
  const TR_NAME = id => (M.TRANSITIONS.find(x => x[0] === id) || [0, 'Fade'])[1];
  let dragFrom = -1;
  function renderScenes() {
    const ol = $('#scenes'); ol.innerHTML = '';
    P.scenes.forEach((s, i) => {
      const li = h('li.scene', { 'aria-current': i === sel ? 'true' : 'false', tabindex: 0, draggable: true,
        onclick: () => { select(i); const it = M.plan(P).items[i]; seek(it.start + Math.min(it.scene.dur * 0.6, 2.2)); },
        ondblclick: () => focusWords(),
        oncontextmenu: e => { e.preventDefault(); select(i); sceneMenu(e.clientX, e.clientY, i); },
        onkeydown: e => { if (e.key === 'Enter') e.currentTarget.click(); },
        ondragstart: e => { dragFrom = i; e.dataTransfer.effectAllowed = 'move'; e.currentTarget.classList.add('dragging'); },
        ondragend: e => { e.currentTarget.classList.remove('dragging'); document.querySelectorAll('.scene').forEach(x => x.classList.remove('drop-above', 'drop-below')); },
        ondragover: e => { if (dragFrom < 0) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(), below = e.clientY > r.top + r.height / 2; e.currentTarget.classList.toggle('drop-below', below); e.currentTarget.classList.toggle('drop-above', !below); },
        ondragleave: e => e.currentTarget.classList.remove('drop-above', 'drop-below'),
        ondrop: e => { e.preventDefault(); if (dragFrom < 0) return; const r = e.currentTarget.getBoundingClientRect(); let to = i + (e.clientY > r.top + r.height / 2 ? 1 : 0); if (dragFrom < to) to--; moveTo(dragFrom, to); dragFrom = -1; } },
        thumb(s), h('div', h('b', sceneName(s)), h('small', `${(M.STYLES.find(x => x[0] === s.motion) || [0, 'Calm'])[1]} · ${s.dur.toFixed(1)} s`)), h('span.n', String(i + 1)));
      ol.append(li);
      if (i < P.scenes.length - 1) ol.append(h('li.join', h('button.join-b', { title: 'How this scene changes into the next. Click to change.', onclick: e => { const r = e.currentTarget.getBoundingClientRect(); transMenu(r.left, r.bottom + 4, i); } }, `${TR_NAME(s.trans)}${s.trans !== 'cut' ? ' · ' + (s.transDur ?? 0.7).toFixed(1) + ' s' : ''}`)));
    });
  }
  function moveTo(from, to) { if (from === to || to < 0 || to >= P.scenes.length) return; const [s] = P.scenes.splice(from, 1); P.scenes.splice(to, 0, s); sel = to; afterEdit(); }
  function afterEdit(keepThumbs) { renderTrack(); if (!keepThumbs) renderScenes(); renderInsp(); draw(); commit(); refreshMusic(); }
  function duplicate(i) { const c = JSON.parse(JSON.stringify(strip({ scenes: [P.scenes[i]] }).scenes[0])); c.id = newId(); P.scenes.splice(i + 1, 0, c); sel = i + 1; afterEdit(); toast('Duplicated.'); }
  function remove(i) { if (P.scenes.length < 2) { toast('A video needs at least one scene.'); return; } P.scenes.splice(i, 1); sel = Math.max(0, Math.min(sel, P.scenes.length - 1)); afterEdit(); toast('Scene deleted.', 'Undo', () => $('#undo').click()); }

  /* ---------- menus ---------- */
  let openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; } }
  function menu(x, y, items, parent) {
    if (!parent) closeMenu();
    const m = h('div.menu', { role: 'menu' });
    for (const it of items) {
      if (it === '-') { m.append(h('hr')); continue; }
      if (it.head) { m.append(h('div.menu-h', it.head)); continue; }
      const b = h('button', { role: 'menuitem', disabled: !!it.disabled, 'aria-checked': it.checked ? 'true' : null },
        h('span.ck', it.checked ? '✓' : ''), h('span.lb', it.label), it.sub ? h('span.kb', '›') : it.kbd ? h('span.kb', it.kbd) : null);
      if (it.sub) {
        let child = null;
        const open = () => { m.querySelectorAll('.menu.sub').forEach(c => c.remove()); const r = b.getBoundingClientRect(); child = menu(r.right - 4, r.top - 6, it.sub, m); child.classList.add('sub'); };
        b.addEventListener('mouseenter', open); b.addEventListener('click', e => { e.stopPropagation(); open(); });
      } else b.addEventListener('click', e => { e.stopPropagation(); closeMenu(); it.run && it.run(); });
      if (!it.sub) b.addEventListener('mouseenter', () => m.querySelectorAll('.menu.sub').forEach(c => c.remove()));
      m.append(b);
    }
    (parent || document.body).append(m);
    // keep it on screen
    const r = m.getBoundingClientRect(), pr = parent ? parent.getBoundingClientRect() : { left: 0, top: 0 };
    let left = x, top = y; if (left + r.width > innerWidth - 8) left = parent ? pr.left - r.width + 4 : innerWidth - r.width - 8; if (top + r.height > innerHeight - 8) top = Math.max(8, innerHeight - r.height - 8);
    m.style.left = (left - pr.left) + 'px'; m.style.top = (top - pr.top) + 'px';
    if (!parent) { openMenu = m; const f = m.querySelector('button:not([disabled])'); f && f.focus(); }
    return m;
  }
  document.addEventListener('pointerdown', e => { if (openMenu && !openMenu.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', e => {
    if (!openMenu) return;
    const bs = [...openMenu.querySelectorAll(':scope > button:not([disabled])')], i = bs.indexOf(document.activeElement);
    if (e.key === 'Escape') { closeMenu(); e.stopPropagation(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); (bs[i + 1] || bs[0]).focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (bs[i - 1] || bs[bs.length - 1]).focus(); }
  }, true);
  addEventListener('blur', closeMenu); addEventListener('resize', closeMenu);

  function sceneMenu(x, y, i) {
    const s = P.scenes[i], last = i === P.scenes.length - 1;
    const set = (fn, keepThumbs) => () => { fn(); M.touch(s); afterEdit(keepThumbs); };
    menu(x, y, [
      { head: `Scene ${i + 1}: ${sceneName(s)}` },
      { label: 'Edit the words', kbd: 'Enter', run: () => { select(i); focusWords(); } },
      { label: 'Play this scene', kbd: 'P', run: () => playScene(i) },
      '-',
      { label: 'Motion', sub: M.STYLES.map(([id, l]) => ({ label: l, checked: s.motion === id, run: set(() => s.motion = id) })) },
      { label: 'Camera', sub: M.CAMERAS.map(([id, l]) => ({ label: l, checked: (s.camera || 'none') === id, run: set(() => s.camera = id, true) })) },
      { label: 'Into the next scene', disabled: last, sub: last ? [] : M.TRANSITIONS.map(([id, l]) => ({ label: l, checked: s.trans === id, run: set(() => s.trans = id, true) })) },
      { label: 'Length', sub: [2, 3, 4, 5, 6, 8, 10].map(v => ({ label: v + ' seconds', checked: Math.abs(s.dur - v) < 0.05, run: set(() => s.dur = v) }))
        .concat(track && track.beat ? ['-', { label: 'Fit every scene to the beat', run: fitBeat }] : []) },
      { label: s.exit ? 'Leave without an exit' : 'Words leave before the next scene', checked: !!s.exit, run: set(() => s.exit = !s.exit, true) },
      '-',
      { label: s.kind === 'photo' ? 'Change the photo' : 'Change the layout…', run: () => s.kind === 'photo' ? pickPhoto(s, 'photo') : openAdd(i) },
      { label: 'Duplicate', kbd: MOD + '+D', run: () => duplicate(i) },
      { label: 'Move earlier', kbd: 'Alt+↑', disabled: i === 0, run: () => moveTo(i, i - 1) },
      { label: 'Move later', kbd: 'Alt+↓', disabled: last, run: () => moveTo(i, i + 1) },
      { label: 'Add a layout after this', run: () => { sel = i; openAdd(); } },
      '-',
      { label: 'Delete', kbd: 'Del', disabled: P.scenes.length < 2, run: () => remove(i) }
    ]);
  }
  function transMenu(x, y, i) {
    const s = P.scenes[i];
    menu(x, y, [{ head: 'Into the next scene' }, ...M.TRANSITIONS.map(([id, l]) => ({ label: l, checked: s.trans === id, run: () => { s.trans = id; afterEdit(); const it = M.plan(P).items[i + 1]; seek(Math.max(0, it.start - 0.5)); play(it.start + it.tin + 0.4); } })),
      '-', ...[0.4, 0.7, 1, 1.4].map(v => ({ label: `Takes ${v} s`, checked: Math.abs((s.transDur ?? 0.7) - v) < 0.05, disabled: s.trans === 'cut', run: () => { s.transDur = v; afterEdit(); } }))]);
  }
  cv.addEventListener('contextmenu', e => { e.preventDefault(); const it = M.plan(P).items.findIndex(x => t >= x.start && t < x.end); select(it < 0 ? sel : it); sceneMenu(e.clientX, e.clientY, sel); });
  cv.addEventListener('dblclick', () => focusWords());

  /* ---------- the inspector ---------- */
  const FL = () => SCL.FIELDS;
  function changed(scene, keepThumbs) { if (scene) M.touch(scene); draw(); renderTrack(); if (!keepThumbs) renderScenes(); commitSoon(); }
  let cT = 0; function commitSoon(music) { clearTimeout(cT); cT = setTimeout(() => { commit(); if (music !== false) refreshMusic(); renderScenes(); }, 500); }
  function range(label, val, min, max, step, unit, on) {
    const out = h('output', val + unit), inp = h('input', { type: 'range', min, max, step, value: val, oninput: e => { out.textContent = (+e.target.value).toFixed(step < 1 ? 1 : 0) + unit; on(+e.target.value); } });
    return h('div.field', h('label', label), h('div.range', inp, out));
  }
  function chips(list, cur, on) { return h('div.chips', list.map(([id, label, tip]) => h('button.chip', { 'aria-pressed': id === cur ? 'true' : 'false', title: tip || '', onclick: () => on(id) }, label))); }
  function focusWords() { const f = $('#insp').querySelector('input, textarea'); if (f) { f.focus(); f.select && f.select(); } }
  function renderInsp() {
    const p = $('#insp'); p.innerHTML = '';
    const s = cur(); if (!s) return;
    p.append(h('div.insp-h', h('h2', `Scene ${sel + 1}: ${sceneName(s)}`), h('button.ib', { title: 'More (or right-click the scene)', 'aria-label': 'More', onclick: e => { const r = e.currentTarget.getBoundingClientRect(); sceneMenu(r.left - 180, r.bottom + 4, sel); } }, h('span', { innerHTML: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>' }))));
    p.append(h('p.hint', 'Double-check the words before you post. Arabic wording should be read by someone who knows it.'));
    p.append(h('h3', 'Words'));
    const lang = P.lang, langs = lang === 'en' ? [false] : lang === 'ar' ? [true] : [false, true];
    if (s.kind === 'photo') {
      for (const [k, label] of [['caption', 'Caption'], ['sub', 'Small line']]) p.append(h('div.field', h('label', label), h('input', { value: s.state.content[k] ?? '', oninput: e => { s.state.content[k] = e.target.value; changed(s, true); } })));
    } else {
      for (const k of SCL.fieldsOf(s.state)) {
        const F = FL()[k]; if (!F) continue;
        for (const ar of langs) {
          if (ar && F.ar === undefined) continue;
          const key = ar ? k + 'Ar' : k, val = SCL.fieldValue(s.state, k, ar), lab = F.label + (lang === 'bi' ? (ar ? ' (Arabic)' : ' (English)') : '');
          let inp;
          if (F.type === 'select') inp = h('select', { onchange: e => { s.state.content[key] = e.target.value; changed(s); } }, F.opts.map(([v, l]) => h('option', { value: v, selected: v === val }, l)));
          else inp = h(F.area ? 'textarea' : 'input', { value: val, dir: ar ? 'rtl' : 'ltr', lang: ar ? 'ar' : 'en', oninput: e => { s.state.content[key] = e.target.value; changed(s, true); } });
          p.append(h('div.field', h('label', lab), inp, F.hint ? h('p.hint', F.hint) : null));
        }
      }
    }
    const doc = M.docOf(P, s), spots = doc.els.filter(e => e.type === 'image' && e.photo);
    if (spots.length) {
      p.append(h('h3', 'Photo'));
      for (const e of spots) p.append(h('div.row', h('button.btn', { onclick: () => openPhotoPick(s, e.id) }, s.state.photos && s.state.photos[e.id] ? 'Change the photo' : 'Choose a photo'),
        s.state.photos && s.state.photos[e.id] ? h('button.btn.ghost', { onclick: () => { delete s.state.photos[e.id]; changed(s); renderInsp(); } }, 'Remove') : null));
      p.append(h('p.hint', 'Choose from the Oman and SQU photos, or your own (they stay in this browser). The frame crops to fit.'));
      const lib = spots.map(e => SCL.photoInfo && SCL.photoInfo((s.state.photos || {})[e.id])).filter(Boolean);
      if (lib.length) p.append(h('div.credit', lib.map(x => x.credit).join(' · ')));
    }
    p.append(h('h3', 'Look'));
    if (s.kind !== 'photo') {
      p.append(h('div.field', h('label', P.theme ? 'Colours (set for every scene at the top)' : 'Colours'), h('select', { disabled: !!P.theme, onchange: e => { s.state.theme = e.target.value; s.state.palette = null; changed(s); } }, SCL.THEMES.map(x => h('option', { value: x.id, selected: x.id === s.state.theme }, x.name)))));
      const kinds = SCL.art.kinds.filter(k => !k.id.startsWith('_'));
      p.append(h('div.field', h('label', 'Artwork'), h('select', { onchange: e => { s.state.art = e.target.value; changed(s); } }, kinds.map(k => h('option', { value: k.id, selected: k.id === s.state.art }, k.label)))));
      p.append(h('div.row', h('button.btn.sm', { onclick: () => { s.state.seed = (s.state.seed || 1) + 1; changed(s); } }, 'Another pattern'),
        h('button.btn.sm', { onclick: () => { const r = SCL.rng(Date.now() & 0xffff); s.state.art = r.pick(kinds).id; s.state.seed = r.int(1, 9999); changed(s); renderInsp(); } }, 'Surprise me')));
    } else {
      p.append(h('div.field', h('label', 'Colours of the shade and words'), h('select', { disabled: !!P.theme, onchange: e => { s.state.theme = e.target.value; changed(s); } }, SCL.THEMES.filter(x => x.dark).map(x => h('option', { value: x.id, selected: x.id === s.state.theme }, x.name)))));
    }
    const preview = () => { const it = M.plan(P).items[sel]; seek(it.start); play(it.end); };
    p.append(h('h3', 'Motion'));
    p.append(chips(M.STYLES, s.motion, id => { s.motion = id; changed(s); renderInsp(); preview(); }));
    p.append(h('p.hint', (M.STYLES.find(x => x[0] === s.motion) || [])[2] || ''));
    p.append(h('h3', 'Camera'));
    p.append(chips(M.CAMERAS, s.camera || 'none', id => { s.camera = id; changed(s, true); renderInsp(); preview(); }));
    p.append(h('label.toggle', h('input', { type: 'checkbox', checked: !!s.exit, onchange: e => { s.exit = e.target.checked; changed(s, true); const it = M.plan(P).items[sel]; seek(Math.max(it.start, it.start + it.outAt - 1.2)); play(it.start + it.outAt + 0.4); } }), 'The words leave before the next scene'));
    p.append(h('label.toggle', h('input', { type: 'checkbox', checked: !!s.loop, onchange: e => { s.loop = e.target.checked; changed(s, true); } }), 'The background moves in a loop (ends where it began)'));
    p.append(range('Length', s.dur, 1, 15, 0.1, ' s', v => { s.dur = v; changed(null, true); }));
    if (sel < P.scenes.length - 1) {
      p.append(h('h3', 'Into the next scene'));
      p.append(chips(M.TRANSITIONS, s.trans, id => { s.trans = id; changed(null, true); renderInsp(); const it = M.plan(P).items[sel + 1]; seek(Math.max(0, it.start - 0.5)); play(it.start + it.tin + 0.4); }));
      if (s.trans !== 'cut') p.append(range('Transition length', s.transDur ?? 0.7, 0.2, 1.6, 0.1, ' s', v => { s.transDur = v; changed(null, true); }));
    }
  }

  /* photos */
  let photoFor = null;
  function pickPhoto(scene, id) { photoFor = [scene, id]; $('#file-photo').click(); }
  $('#file-photo').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f || !photoFor) return;
    const url = await shrink(f, 2200); const [s, id] = photoFor;
    s.state.photos = { ...(s.state.photos || {}), [id]: url }; await SCL.preload([url]); changed(s); renderInsp();
  });
  function shrink(file, max) {
    return new Promise((ok, no) => { const r = new FileReader(); r.onerror = no; r.onload = () => { const img = new Image(); img.onerror = no; img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.88)); }; img.src = r.result; }; r.readAsDataURL(file); });
  }
  // photos dropped anywhere on the page become photo scenes
  addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.items].some(i => i.kind === 'file')) e.preventDefault(); });
  addEventListener('drop', async e => {
    const files = [...(e.dataTransfer?.files || [])]; if (!files.length) return; e.preventDefault();
    const imgs = files.filter(f => f.type.startsWith('image/')), aud = files.find(f => f.type.startsWith('audio/'));
    for (const f of imgs) { const url = await shrink(f, 2200); await SCL.preload([url]); P.scenes.splice(sel + 1, 0, M.photoScene({ photo: url, dur: 2.6, trans: 'push', camera: 'push' })); sel++; }
    if (imgs.length) { afterEdit(); toast(`${imgs.length} photo scene${imgs.length > 1 ? 's' : ''} added.`); }
    if (aud) loadAudio(aud);
  });

  /* ---------- sound ---------- */
  const LINKS = [
    ['Pixabay Music', 'https://pixabay.com/music/', 'Free to use in videos without credit; download a track, then add it under Your music.'],
    ['Free Music Archive', 'https://freemusicarchive.org/', 'Pick tracks marked CC BY or CC0, and copy the credit.'],
    ['YouTube Audio Library', 'https://studio.youtube.com/', 'In YouTube Studio, under Audio library. Check each track: some ask for a credit line.']
  ];
  let libMood = 'all', libQ = '', preview = null, previewId = null;
  function stopPreview() { if (preview) { preview.pause(); preview = null; } const was = previewId; previewId = null; if (was) document.querySelectorAll('.trk.playing').forEach(x => x.classList.remove('playing')); }
  async function addAudioFile(f) {
    try {
      const data = await f.arrayBuffer(), tr = await SND.fromFile(data, f.name);
      const rec = { id: IO.uid(), name: f.name.replace(/\.[^.]+$/, ''), type: f.type, data, added: Date.now(), meta: { title: f.name.replace(/\.[^.]+$/, ''), creator: '', licence: '', link: '' }, bpm: tr.bpm };
      memMedia[rec.id] = rec;
      await IO.saveMedia(rec).catch(() => toast('Added for now, but this browser would not keep it for next time.'));
      sound = { ...sound, kind: 'file', mediaId: rec.id, offset: 0, autoStart: true }; trackKey = ''; renderSound(); refreshMusic(true); commit();
      toast(tr.bpm ? `Added. Found the beat: about ${Math.round(tr.bpm)} a minute.` : 'Added. No steady beat found.');
    } catch (err) { console.warn(err); toast('That file could not be read as audio.'); }
  }
  $('#file-audio').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) addAudioFile(f); });
  const loadAudio = addAudioFile;
  async function renderSound() {
    const p = $('#sound'); p.innerHTML = '';
    const set = (o, force) => { Object.assign(sound, o); trackKey = o.kind || o.trackId || o.mediaId ? '' : trackKey; renderSound(); refreshMusic(force); commit(); };
    p.append(chips([['library', 'Music library'], ['file', 'Your music'], ['none', 'No music']], sound.kind, id => { stopPreview(); if (id === 'library' && !sound.trackId) set({ kind: id, trackId: 'inspiration', autoStart: true }); else set({ kind: id }); }));
    p.append(h('p.hint', { id: 'sound-status' }, ''));
    if (sound.kind === 'library') {
      const cat = await SND.catalog();
      p.append(h('div.lib-tools', h('input', { type: 'search', placeholder: 'Search the library', value: libQ, oninput: e => { libQ = e.target.value; list(); } })),
        h('div.chips.moods', SND.MOODS.map(([id, l]) => h('button.chip', { 'aria-pressed': String(libMood === id), onclick: () => { libMood = id; renderSound(); } }, l))));
      const box = h('div.trks'); p.append(box);
      const list = () => { box.innerHTML = '';
        for (const tr of cat.tracks.filter(x => (libMood === 'all' || x.mood === libMood) && (!libQ || (x.title + ' ' + x.composer + ' ' + x.desc).toLowerCase().includes(libQ.toLowerCase())))) {
          const on = sound.trackId === tr.id, row = h('div.trk' + (on ? '.on' : '') + (previewId === tr.id ? '.playing' : ''),
            h('button.pv', { 'aria-label': 'Listen to ' + tr.title, title: 'Listen', onclick: e => { e.stopPropagation(); if (previewId === tr.id) return stopPreview(); stopPreview(); preview = new Audio('music/' + tr.file); preview.volume = 0.8; preview.play().catch(() => { }); previewId = tr.id; row.classList.add('playing'); preview.onended = stopPreview; } }),
            h('div.ti', h('b', tr.title), h('small', `${tr.composer} · ${tr.desc}${tr.bpm ? ' · ' + Math.round(tr.bpm) + ' bpm' : ''}`)),
            h('button.btn.sm' + (on ? '.gold' : ''), { onclick: () => { stopPreview(); set({ kind: 'library', trackId: tr.id, offset: 0, autoStart: true }); } }, on ? 'In use' : 'Use'));
          box.append(row);
        }
        if (!box.children.length) box.append(h('p.hint', 'No tracks match.'));
      };
      list();
      p.append(h('p.hint', 'All library music is in the public domain (CC0, from FreePD.com): free to use in any post, no credit needed.'));
    }
    if (sound.kind === 'file') {
      const mine = await IO.listMedia();
      p.append(h('div.row', h('button.btn.sm', { onclick: () => $('#file-audio').click() }, 'Add a music file')));
      const box = h('div.trks');
      for (const m of mine) { const on = sound.mediaId === m.id;
        box.append(h('div.trk' + (on ? '.on' : ''), h('div.ti', h('b', m.name), h('small', `${m.bpm ? Math.round(m.bpm) + ' bpm · ' : ''}${(m.data.byteLength / 1048576).toFixed(1)} MB`)),
          h('button.btn.sm' + (on ? '.gold' : ''), { onclick: () => set({ kind: 'file', mediaId: m.id, offset: 0, autoStart: true }) }, on ? 'In use' : 'Use'),
          h('button.ib', { 'aria-label': 'Remove ' + m.name, title: 'Remove from this browser', onclick: async () => { await IO.deleteMedia(m.id); if (on) set({ kind: 'none', mediaId: null }); else renderSound(); } }, '×'))); }
      if (!mine.length) box.append(h('p.hint', 'Nothing yet. Add an MP3 or M4A, or drop one anywhere on the page. It stays in this browser for your next visit.'));
      p.append(box);
      const cur = mine.find(m => m.id === sound.mediaId);
      if (cur) {
        const meta = cur.meta || (cur.meta = {});
        for (const [k, l] of [['title', 'Track title'], ['creator', 'By'], ['licence', 'Licence (for example CC BY 4.0)'], ['link', 'Where it came from']])
          p.append(h('div.field', h('label', l), h('input', { value: meta[k] || '', oninput: e => { meta[k] = e.target.value; sound.source = { ...sound.source, [k]: e.target.value }; credit.textContent = creditLine(); clearTimeout(cur._t); cur._t = setTimeout(() => IO.saveMedia(cur), 500); } })));
        const credit = h('div.credit', creditLine()); p.append(h('label', { style: { fontSize: '12px', color: 'var(--ink2)' } }, 'Credit line for your caption'), credit);
      }
      p.append(h('h3', 'Free music to download'), h('ul.links', LINKS.map(([n, u, d]) => h('li', h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, n), ': ', d))));
      p.append(h('p.hint', 'Only use music you have the right to. Songs from the radio or Spotify get muted or removed by Instagram.'));
    }
    if (sound.kind !== 'none' && track) {
      p.append(h('h3', 'Fit the music to the video'));
      p.append(range('Start the music at', +(sound.offset || 0).toFixed(1), 0, Math.max(1, Math.floor(track.buffer.duration - 1)), 0.1, ' s', v => { sound.offset = v; refreshMusic(); commitSoon(false); }));
      p.append(h('div.row', h('button.btn.sm', { onclick: () => { sound.offset = SND.bestStart(track, M.plan(P).total); renderSound(); refreshMusic(true); commit(); toast('Starting at the liveliest part that fits.'); } }, 'Start at the best part'),
        track.beat ? h('button.btn.sm', { onclick: fitBeat, title: 'Change scene lengths so every cut lands on the beat' }, 'Cut on the beat') : null));
      p.append(range('Music volume', Math.round((sound.volume ?? 0.9) * 100), 0, 100, 1, '%', v => { sound.volume = v / 100; refreshMusic(); commitSoon(false); }));
    }
    p.append(h('h3', 'Sound effects'));
    p.append(h('label.toggle', h('input', { type: 'checkbox', checked: !!sound.sfx, onchange: e => set({ sfx: e.target.checked }) }), 'Whooshes on transitions, typing for Typewriter, pops and dings'));
    if (sound.sfx) p.append(range('Effects volume', Math.round((sound.sfxVolume ?? 0.7) * 100), 0, 100, 1, '%', v => { sound.sfxVolume = v / 100; refreshMusic(); commitSoon(false); }));
    if (sound.kind !== 'none') {
      p.append(h('h3', 'Picture and music together'));
      p.append(h('label.toggle', h('input', { type: 'checkbox', checked: !!sound.sync, onchange: e => set({ sync: e.target.checked }) }), 'Words arrive on the beat'));
      p.append(range('The picture reacts to the music', Math.round((sound.react ?? 0.5) * 100), 0, 100, 1, '%', v => { sound.react = v / 100; if (music) music.react = sound.react; draw(); commitSoon(false); }));
    }
    p.append(h('p.hint', 'Sound effects: CC0, by Kenney and artisticdude (OpenGameArt). Drop an audio file anywhere on the page to use it.'));
  }
  const creditLine = () => { const s = sound.source || {}; if (!s.title && !s.creator) return 'Fill in the track and its licence to get a credit line.'; return `Music: “${s.title || 'Untitled'}”${s.creator ? ' by ' + s.creator : ''}${s.licence ? ' (' + s.licence + ')' : ''}${s.link ? ', ' + s.link : ''}`; };
  function fitBeat() { if (!track || !track.beat) { toast('Choose some music first: the beat comes from it.'); return; } SND.fitScenes(P, track.beat); afterEdit(); toast('Every cut now lands on the beat.'); }

  /* ---------- top bar ---------- */
  function renderTop() {
    const fs = $('#seg-fmt'); fs.innerHTML = '';
    for (const [id, f] of Object.entries(M.FORMATS)) fs.append(h('button', { 'aria-pressed': P.fmt === id ? 'true' : 'false', title: f.label + ' ' + f.note, onclick: () => { P.fmt = id; renderAll(); commit(); } }, f.note));
    const ls = $('#seg-lang'); ls.innerHTML = '';
    for (const [id, l] of [['en', 'English'], ['ar', 'العربية'], ['bi', 'Both']]) ls.append(h('button', { 'aria-pressed': P.lang === id ? 'true' : 'false', onclick: () => { P.lang = id; renderAll(); commit(); } }, l));
    const th = $('#sel-theme'); th.innerHTML = '';
    th.append(h('option', { value: '' }, 'Each scene its own colours'), ...SCL.THEMES.map(x => h('option', { value: x.id, selected: P.theme === x.id }, 'All scenes: ' + x.name)));
    th.onchange = e => { P.theme = e.target.value; renderAll(); commit(); };
  }
  function renderAll() { P.scenes.forEach(M.touch); renderTop(); sizeBoard(); renderTrack(); renderScenes(); renderInsp(); drawWave(); draw(); }

  /* ---------- dialogs ---------- */
  function openNew(first) {
    const d = $('#dlg-new'); d.innerHTML = '';
    const grid = h('div.cards');
    d.append(h('header', h('h2', first ? 'What are you making?' : 'Start a new video'), first ? null : h('button.ib', { 'aria-label': 'Close', onclick: () => d.close() }, '×')),
      h('div.body', h('p.muted', 'Pick a ready-made video. Every word, colour, scene and the music can be changed after.'), grid));
    for (const r of REELS) {
      const card = h('button.card', { onclick: async () => { pause(); startProject(fromReel(r), r.name); sound = { ...sound, ...soundForReel(r) };
        d.close(); renderAll(); renderSound(); await M.prepare(P); draw(); commit(); refreshMusic(true); seek(0); setTimeout(() => play(), 60); } }, h('div.ph'), h('b', r.name), h('small', r.note));
      grid.append(card);
      setTimeout(() => { const p = fromReel(r), f = M.FORMATS[p.fmt], c = document.createElement('canvas'), s = 360 / Math.max(f.w, f.h);
        c.width = Math.round(f.w * s); c.height = Math.round(f.h * s); M.renderFrame(c.getContext('2d'), p, Math.min(2.4, p.scenes[0].dur * 0.8), { scale: s, fast: true }); card.querySelector('.ph').replaceWith(c); }, 30);
    }
    d.showModal();
  }
  /* add a layout after the selected scene, or (replace = index) swap a scene's layout and keep its timing and words */
  function openAdd(replace) {
    const d = $('#dlg-add'); d.innerHTML = '';
    const rep = typeof replace === 'number';
    const body = h('div.body', h('p.muted', rep ? 'The scene keeps its words, length, motion and transition.' : 'Every layout from the still studio can move. It takes the video’s shape and language.'));
    d.append(h('header', h('h2', rep ? 'Change the layout' : 'Add a layout'), h('button.ib', { 'aria-label': 'Close', onclick: () => d.close() }, '×')), body);
    const jobs = [];
    for (const c of SCL.CATEGORIES) {
      const tpls = SCL.TEMPLATES.filter(x => x.cat === c.id); if (!tpls.length) continue;
      const grid = h('div.cards'); body.append(h('div.cat', c.label), grid);
      for (const tp of tpls) {
        const card = h('button.card', { onclick: () => {
          if (rep) { const old = P.scenes[replace], st = SCL.defaultState(tp.id, { ...old.state, keepStyle: false }); st.content = { ...(old.state.content || {}) }; st.photos = { ...(old.state.photos || {}) };
            P.scenes[replace] = { ...old, kind: 'layout', state: st, _v: 0 }; sel = replace; }
          else { P.scenes.splice(sel + 1, 0, M.sceneFrom(tp.id, { motion: 'calm', dur: 4 })); sel++; }
          d.close(); afterEdit(); playScene(sel); } }, h('div.ph'), h('b', tp.name));
        grid.append(card); jobs.push([card, tp]);
      }
    }
    d.showModal();
    const f = M.FORMATS[P.fmt]; let i = 0;
    const step = () => { if (!d.open) return; for (let k = 0; k < 6 && i < jobs.length; k++, i++) { const [card, tp] = jobs[i]; const st = { ...SCL.defaultState(tp.id), fmt: f.sfmt, lang: P.lang };
      const doc = SCL.build(st), c = SCL.toCanvas(doc, { width: 220 }); card.querySelector('.ph').replaceWith(c); } if (i < jobs.length) setTimeout(step, 16); };
    step();
  }
  $('#btn-add').onclick = () => openAdd();
  /* the photo picker: the shared Oman and SQU photos, or your own */
  function openPhotoPick(scene, id) {
    const d = $('#dlg-add'); d.innerHTML = '';
    const body = h('div.body', h('p.muted', 'Real photographs from Wikimedia Commons, credited, or a photo of your own. Photo scenes add the credit themselves.'));
    d.append(h('header', h('h2', scene ? 'Choose a photo' : 'Add a photo scene'), h('button.ib', { 'aria-label': 'Close', onclick: () => d.close() }, '×')), body);
    const use = async src => {
      d.close();
      if (!scene) { const s = M.photoScene({ theme: 'navy', dur: 3, photo: src, camera: 'push', trans: 'push', content: SCL.photoInfo && SCL.photoInfo(src) ? { caption: SCL.photoInfo(src).title } : {} }); P.scenes.splice(sel + 1, 0, s); sel++; }
      else { scene.state.photos = { ...(scene.state.photos || {}), [id]: src }; M.touch(scene); }
      await SCL.preload([src]); afterEdit(); playScene(sel);
    };
    body.append(h('div.row', h('button.btn', { onclick: () => { d.close(); if (scene) pickPhoto(scene, id); else { const s = M.photoScene({ theme: 'navy', dur: 3 }); P.scenes.splice(sel + 1, 0, s); sel++; afterEdit(); pickPhoto(s, 'photo'); } } }, 'Use a photo of my own')));
    const grid = h('div.cards.photos');
    for (const ph of SCL.PHOTOS || []) grid.append(h('button.card', { title: ph.credit, onclick: () => use(ph.id) }, h('img', { src: ph.thumb, alt: ph.title, loading: 'lazy' }), h('b', ph.title), h('small', ph.licence)));
    body.append(h('div.cat', 'Oman and SQU'), grid);
    d.showModal();
  }
  $('#btn-photo').onclick = () => openPhotoPick(null);
  $('#btn-new').onclick = () => openNew(false);

  function openHelp() {
    const d = $('#dlg-export'); d.innerHTML = '';
    const K = [['Space', 'Play or pause'], ['P', 'Play the selected scene'], ['← →', 'One frame back or on (Shift: a second)'], ['Home / End', 'Start or end'], ['[  ]', 'Previous or next scene'],
      ['Enter', 'Edit the words of the selected scene'], [MOD + '+D', 'Duplicate the scene'], ['Delete', 'Delete the scene'], ['Alt+↑ ↓', 'Move the scene earlier or later'], ['M', 'Sound on or off'], ['L', 'Loop on or off'],
      [MOD + '+Z', 'Undo'], [MOD + '+Shift+Z', 'Redo'], [MOD + '+E', 'Make the video'], ['N', 'Start a new video'], ['?', 'This list']];
    d.append(h('header', h('h2', 'Keys and tips'), h('button.ib', { 'aria-label': 'Close', onclick: () => d.close() }, '×')),
      h('div.body', h('table.keys', K.map(([k, v]) => h('tr', h('td', h('kbd', k)), h('td', v)))),
        h('h3', 'Tips'), h('ul.links', [
          'Right-click a scene, in the list, on the timeline or on the picture, for everything you can do with it.',
          'Drag a scene on the timeline or in the list to move it. Drag the right edge of a block to change its length; it snaps to the beat (hold Alt to stop it).',
          'Drop photos anywhere on the page to add them as photo scenes; drop an audio file to use it as the music.',
          'Click the label between two scenes in the list to change the transition.'].map(x => h('li', x)))));
    d.showModal();
  }

  /* ---------- export ---------- */
  let cancel = false;
  $('#dlg-export').addEventListener('cancel', e => { if (e.currentTarget.dataset.busy) e.preventDefault(); });
  $('#dlg-export').addEventListener('close', e => { if (e.currentTarget.dataset.busy) cancel = true; });
  async function openExport() {
    if ($('#dlg-export').dataset.busy) { $('#dlg-export').open || $('#dlg-export').showModal(); return; }
    pause();
    const d = $('#dlg-export'); d.innerHTML = '';
    const f = M.FORMATS[P.fmt], total = M.plan(P).total;
    const body = h('div.body'); d.append(h('header', h('h2', 'Make the video'), h('button.ib', { 'aria-label': 'Close', onclick: () => { cancel = true; d.close(); } }, '×')), body);
    d.showModal();
    body.append(h('p.muted', 'Checking what this browser can do…'));
    const cap = await X.probe(f.w, f.h, 30);
    body.innerHTML = '';
    let q = 1, fps = 30;
    body.append(h('p', `${f.label}, ${f.w} × ${f.h}, ${total.toFixed(1)} seconds${mixBuf ? ', with sound' : ', silent'}.`));
    const qChips = chips([['1', 'Full (1080)'], ['0.6667', 'Lighter (720)']], '1', v => { q = +v; qChips.querySelectorAll('.chip').forEach((c, i) => c.setAttribute('aria-pressed', String(i === (v === '1' ? 0 : 1)))); });
    const fChips = chips([['30', '30'], ['60', '60 (smoother, bigger file)']], '30', v => { fps = +v; fChips.querySelectorAll('.chip').forEach((c, i) => c.setAttribute('aria-pressed', String(i === (v === '30' ? 0 : 1)))); });
    body.append(h('div.field', h('label', 'Quality'), qChips), h('div.field', h('label', 'Frames a second'), fChips));
    const bar = h('div.bar', h('i')), status = h('p.muted'), out = h('div.out');
    const go = async kind => {
      cancel = false; out.innerHTML = ''; bar.firstChild.style.width = '0'; status.textContent = 'Getting the fonts and pictures ready…'; d.dataset.busy = '1';
      body.querySelectorAll('.btn').forEach(b => b.disabled = true); stopBtn.disabled = false;
      try {
        const o = { scale: q, fps, audio: mixBuf, music, cancelled: () => cancel, onProgress: v => { bar.firstChild.style.width = (v * 100).toFixed(1) + '%'; status.textContent = kind === 'mp4' ? `Making the frames: ${Math.round(v * 100)}%` : `Recording in real time: ${Math.round(v * 100)}%. Keep this tab in front.`; } };
        let blob, ext;
        if (kind === 'mp4') { o.codec = cap.codec; if (mixBuf && !cap.aac) o.audio = null; blob = await X.mp4(P, o); ext = 'mp4'; }
        else { o.mime = cap.recorder; blob = await X.record(P, o); ext = /mp4/.test(cap.recorder) ? 'mp4' : 'webm'; }
        const url = URL.createObjectURL(blob), name = `SCLLLT15-${P.reel || 'video'}-${f.w}x${f.h}.${ext}`;
        status.textContent = `Done: ${(blob.size / 1048576).toFixed(1)} MB.` + (kind === 'mp4' && mixBuf && !cap.aac ? ' This browser cannot write sound into an MP4; use "Record" for a version with sound.' : '');
        out.append(h('video', { src: url, controls: true, playsInline: true, loop: true }), h('div.row', h('a.btn.gold', { href: url, download: name }, 'Download ' + ext.toUpperCase())));
        if (sound.kind === 'file' && sound.source && sound.source.licence) out.append(h('div.credit', creditLine()));
        const libs = [...new Set(P.scenes.flatMap(s => Object.values(s.state.photos || {})))].map(x => SCL.photoInfo && SCL.photoInfo(x)).filter(x => x && !/CC0/.test(x.licence));
        if (libs.length) out.append(h('p.hint', 'Put these photo credits in your caption:'), h('div.credit', libs.map(x => x.credit).join(' · ')));
      } catch (e) { status.textContent = e.message === 'cancelled' ? 'Stopped.' : 'Something went wrong: ' + (e.message || e); console.error(e); }
      body.querySelectorAll('.btn').forEach(b => b.disabled = false); delete d.dataset.busy;
    };
    const row = h('div.row'), stopBtn = h('button.btn.ghost', { onclick: () => { cancel = true; } }, 'Stop');
    if (cap.webcodecs) row.append(h('button.btn.gold', { onclick: () => go('mp4') }, 'Make MP4'));
    if (cap.recorder) row.append(h('button.btn', { onclick: () => go('rec'), title: 'Plays the video once in real time and records it' }, `Record ${/mp4/.test(cap.recorder) ? 'MP4' : 'WebM'}`));
    row.append(h('button.btn', { onclick: async () => { const b = await X.png(P, t, music); const a = h('a', { href: URL.createObjectURL(b), download: `SCLLLT15-frame-${t.toFixed(1)}s.png` }); a.click(); } }, 'Save this frame as PNG'), stopBtn);
    body.append(row, bar, status, out);
    if (!cap.webcodecs && !cap.recorder) body.append(h('div.note', 'This browser cannot make video files. Chrome, Edge or Safari on a laptop can.'));
    else if (!cap.webcodecs) body.append(h('p.hint', 'This browser records the video while it plays, so it takes as long as the video.'));
    else body.append(h('p.hint', 'MP4 is made frame by frame, usually faster than the video plays. It posts to Instagram, WhatsApp and X as it is.'));
  }
  $('#btn-export').onclick = openExport;

  /* ---------- keys, buttons, boot ---------- */
  $('#btn-play').onclick = () => playing ? pause() : play();
  $('#btn-loop').onclick = () => { loop = !loop; $('#btn-loop').setAttribute('aria-pressed', String(loop)); };
  $('#btn-mute').onclick = () => { muted = !muted; $('#btn-mute').setAttribute('aria-pressed', String(muted)); if (muted) stopAudio(); else if (playing) startAudio(t); };
  $('#undo').onclick = () => { if (!undo.length) return; redo.push(lastSnap); restore(undo.pop()); };
  $('#redo').onclick = () => { if (!redo.length) return; undo.push(lastSnap); restore(redo.pop()); };
  $('#btn-help') && ($('#btn-help').onclick = openHelp);
  document.addEventListener('keydown', e => {
    if (openMenu) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key;
    if (mod && k.toLowerCase() === 'e') { e.preventDefault(); openExport(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return;
    if (k === ' ') { e.preventDefault(); playing ? pause() : play(); }
    else if (mod && k.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? $('#redo') : $('#undo')).click(); }
    else if (mod && k.toLowerCase() === 'd') { e.preventDefault(); duplicate(sel); }
    else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); remove(sel); }
    else if (e.altKey && (k === 'ArrowUp' || k === 'ArrowLeft')) { e.preventDefault(); moveTo(sel, sel - 1); }
    else if (e.altKey && (k === 'ArrowDown' || k === 'ArrowRight')) { e.preventDefault(); moveTo(sel, sel + 1); }
    else if (k === '[' || k === ']') { const i = Math.max(0, Math.min(P.scenes.length - 1, sel + (k === ']' ? 1 : -1))); select(i); const it = M.plan(P).items[i]; seek(it.start + Math.min(1.5, it.scene.dur / 2)); }
    else if (k === 'Enter') focusWords();
    else if (k === 'p' || k === 'P') playScene(sel);
    else if (k === 'm' || k === 'M') $('#btn-mute').click();
    else if (k === 'l' || k === 'L') $('#btn-loop').click();
    else if (k === 'n' || k === 'N') openNew(false);
    else if (k === '?') openHelp();
    else if (k === 'Home') seek(0);
    else if (k === 'End') seek(plan.total);
    else if (k === 'ArrowRight') seek(t + (e.shiftKey ? 1 : 1 / 30));
    else if (k === 'ArrowLeft') seek(t - (e.shiftKey ? 1 : 1 / 30));
  });
  addEventListener('resize', () => { sizeBoard(); drawWave(); draw(); });
  function toast(msg, action, run) {
    document.querySelectorAll('.toast').forEach(x => x.remove());
    const e = h('div.toast', { role: 'status' }, h('span', msg), action ? h('button', { onclick: () => { run(); e.remove(); } }, action) : null);
    document.body.append(e); setTimeout(() => e.remove(), action ? 6000 : 3200);
  }

  (async function boot() {
    try { await Promise.race([SCL.loadFonts('../shared/fonts/'), new Promise(r => setTimeout(r, 12000))]); } catch (e) { console.warn(e); }
    SCL.onImageLoad && SCL.onImageLoad(() => { if (!playing) draw(); });
    // the library opens a project with ?id=..., a new one with ?new; otherwise the last one comes back
    const q = new URLSearchParams(location.search), wantNew = q.has('new');
    let rec = null, id = q.get('id') || (wantNew ? null : localStorage.getItem(LAST));
    // the first version kept one project in localStorage: bring it into the library once
    try { const old = JSON.parse(localStorage.getItem(KEY) || 'null'); if (old && old.P && old.P.scenes && old.P.scenes.length) { const r0 = { id: IO.uid(), kind: 'animated', name: 'My first video', created: Date.now(), updated: Date.now(), project: old.P, sound: old.sound || {} }; await IO.saveDesign(r0); localStorage.removeItem(KEY); if (!id && !wantNew) id = r0.id; } } catch (e) { }
    if (id) { try { rec = await IO.getDesign(id); if (rec && IO.kindOf(rec) !== 'animated') rec = null; } catch (e) { } }
    if (rec) { doc = { id: rec.id, name: rec.name, created: rec.created }; P = rec.project; sound = { ...sound, ...(rec.sound || {}) }; if (sound.kind === 'file' && !sound.mediaId) sound.kind = 'none'; if (sound.kind === 'made') sound = { ...sound, kind: 'library', trackId: MOOD_TRACK[sound.mood] || 'inspiration', autoStart: true }; }
    else { const r = REELS.find(x => x.id === q.get('reel')); startProject(fromReel(r || REELS[0]), r ? r.name : 'Untitled video');
      if (r) sound = { ...sound, ...soundForReel(r) }; }
    const pickedReel = !rec && !!REELS.find(x => x.id === q.get('reel'));
    if (q.has('id') || wantNew) history.replaceState(null, '', location.pathname);
    $('#doc-name') && ($('#doc-name').value = doc.name);
    const saved = rec;
    $('#boot').hidden = true; $('#app').hidden = false;
    lastSnap = snap(); renderAll(); renderSound();
    await M.prepare(P); draw(); renderScenes();
    refreshMusic(true);
    if (!saved && !pickedReel) openNew(true); else if (pickedReel) { commit(); save(); }
    $('#doc-name').addEventListener('input', () => save());
    $('#doc-name').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
    IO.persist();
    G.SCLUI && G.SCLUI.longPress(document.body);
    // narrow screens: one panel at a time
    const main = document.querySelector('.main'); main.dataset.pane = 'scenes';
    document.querySelectorAll('#panes button').forEach(b => b.onclick = () => { main.dataset.pane = b.dataset.pane; document.querySelectorAll('#panes button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    G.MOTION_APP = { get project() { return P; }, set project(v) { P = v; renderAll(); refreshMusic(true); }, seek, play, pause, draw, get t() { return t; }, get music() { return music; }, get mix() { return mixBuf; }, get track() { return track; }, sound: () => sound, setSound: (o, force) => { Object.assign(sound, o); renderSound(); refreshMusic(force); }, sceneMenu, select, openHelp };
  })();
})(window);
