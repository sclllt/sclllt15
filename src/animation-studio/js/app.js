/* SCLLLT15 Motion: the editor. Scenes on the left, the player in the middle, the selected scene on the
   right. The project saves itself in this browser; photos and sound never leave the device. */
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

  /* ---------- state ---------- */
  let P = null, sel = 0, t = 0, playing = false, loop = true, muted = false;
  let sound = { kind: 'none', mood: 'calm', seed: 1, volume: 0.9, offset: 0, source: null }, track = null;   // track: { buffer, beats, beat, bpm }
  const undo = [], redo = [];
  const snap = () => JSON.stringify({ P: strip(P), sound: { ...sound } });
  const strip = p => ({ ...p, scenes: p.scenes.map(s => { const { _v, _noFade, ...r } = s; return r; }) });
  function commit() { undo.push(lastSnap); if (undo.length > 60) undo.shift(); redo.length = 0; lastSnap = snap(); save(); }
  let lastSnap = '';
  function restore(s) { const o = JSON.parse(s); P = o.P; P.scenes.forEach(M.touch); const moodChanged = o.sound.kind !== sound.kind || o.sound.mood !== sound.mood || o.sound.seed !== sound.seed; sound = o.sound; sel = Math.min(sel, P.scenes.length - 1); lastSnap = s; save(); renderAll(); if (moodChanged) makeTrack(); }
  function save() { try { localStorage.setItem(KEY, snap()); } catch (e) { try { const p = strip(P); p.scenes.forEach(s => { if (s.state.photos) s.state = { ...s.state, photos: {} }; }); localStorage.setItem(KEY, JSON.stringify({ P: p, sound })); toast('Saved, without the photos: they are too big to keep in this browser.'); } catch (e2) { } } }

  function fromReel(r) {
    const p = { reel: r.id, fmt: r.fmt, lang: P ? P.lang : 'en', theme: '', scenes: r.scenes.map(f => f()) };
    return p;
  }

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
    M.renderFrame(ctx, P, t, { scale: cv.width / f.w, plan });
    $('#time').textContent = fmtT(t) + ' / ' + fmtT(plan.total);
    $('#head').style.left = (t / plan.total * 100) + '%';
    const cur = plan.items.findIndex(it => t >= it.start && t < it.end);
    document.querySelectorAll('.seg-b').forEach((e, i) => e.classList.toggle('on', i === cur));
  }
  let raf = 0, t0 = 0, wall = 0, ac = null, src = null;
  function play() {
    if (playing) return; playing = true; document.body.classList.add('playing');
    if (t >= plan.total - 0.05) t = 0;
    t0 = t; wall = performance.now(); startAudio(t);
    const tick = () => { t = t0 + (performance.now() - wall) / 1000;
      if (t >= plan.total) { if (loop) { t0 = 0; t = 0; wall = performance.now(); startAudio(0); } else { t = plan.total; draw(); return pause(); } }
      draw(); raf = requestAnimationFrame(tick); };
    tick();
  }
  function pause() { playing = false; document.body.classList.remove('playing'); cancelAnimationFrame(raf); stopAudio(); }
  function startAudio(at) {
    stopAudio(); if (muted || !track) return;
    try { ac = ac || new (G.AudioContext || G.webkitAudioContext)(); src = ac.createBufferSource(); const g = ac.createGain(); g.gain.value = sound.volume ?? 0.9;
      const fadeAt = Math.max(0, plan.total - at - 1.2); g.gain.setValueAtTime(sound.volume ?? 0.9, ac.currentTime + fadeAt); g.gain.linearRampToValueAtTime(0, ac.currentTime + Math.max(0.05, plan.total - at));
      src.buffer = track.buffer; src.connect(g).connect(ac.destination); src.start(0, (sound.offset || 0) + at); } catch (e) { console.warn(e); }
  }
  function stopAudio() { try { src && src.stop(); } catch (e) { } src = null; }
  function seek(nt) { t = Math.max(0, Math.min(plan.total, nt)); if (playing) { t0 = t; wall = performance.now(); startAudio(t); } draw(); }

  /* the time bar: one block per scene, the beat as small gold ticks */
  function renderTrack() {
    plan = M.plan(P);
    const segs = $('#segs'); segs.innerHTML = '';
    plan.items.forEach((it, i) => segs.append(h('div.seg-b', { style: { left: it.start / plan.total * 100 + '%', width: (it.end - it.start) / plan.total * 100 + '%' }, title: sceneName(it.scene) }, `${i + 1} · ${sceneName(it.scene)}`)));
    const bt = $('#beats'); bt.innerHTML = '';
    if (track && track.beats) for (const b of track.beats) { const at = b - (sound.offset || 0); if (at >= 0 && at <= plan.total) bt.append(h('i', { style: { left: at / plan.total * 100 + '%' } })); }
    $('#total').textContent = fmtT(plan.total).replace(/^0:/, '') + ' s';
  }
  (() => { const tr = $('#track'); let drag = false;
    const at = e => { const r = tr.getBoundingClientRect(); return (e.clientX - r.left) / r.width * plan.total; };
    tr.addEventListener('pointerdown', e => { drag = true; tr.setPointerCapture(e.pointerId); seek(at(e)); const i = plan.items.findIndex(it => t >= it.start && t < it.end); if (i >= 0 && i !== sel) { sel = i; renderScenes(); renderInsp(); } });
    tr.addEventListener('pointermove', e => drag && seek(at(e)));
    tr.addEventListener('pointerup', () => drag = false);
    tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight') seek(t + (e.shiftKey ? 1 : 1 / 30)); if (e.key === 'ArrowLeft') seek(t - (e.shiftKey ? 1 : 1 / 30)); });
  })();

  /* ---------- scenes list ---------- */
  const sceneName = s => s.kind === 'photo' ? 'Photo' : (SCL.tplById(s.state.tpl) || {}).name || 'Layout';
  function thumb(scene, size = 128) {
    const f = M.FORMATS[P.fmt], c = document.createElement('canvas'), s = size / Math.max(f.w, f.h);
    c.width = Math.round(f.w * s); c.height = Math.round(f.h * s);
    const one = { ...P, scenes: [scene] };
    M.renderFrame(c.getContext('2d'), one, Math.min(scene.dur * 0.8, 2.6), { scale: s });
    return c;
  }
  function renderScenes() {
    const ol = $('#scenes'); ol.innerHTML = '';
    P.scenes.forEach((s, i) => ol.append(h('li.scene', { 'aria-current': i === sel ? 'true' : 'false', tabindex: 0,
      onclick: () => { sel = i; const it = M.plan(P).items[i]; renderScenes(); renderInsp(); seek(it.start + Math.min(it.scene.dur * 0.6, 2.2)); },
      onkeydown: e => { if (e.key === 'Enter') e.currentTarget.click(); } },
      thumb(s), h('div', h('b', sceneName(s)), h('small', `${(M.STYLES.find(x => x[0] === s.motion) || [0, 'Calm'])[1]} · ${s.dur.toFixed(1)} s`)), h('span.n', String(i + 1)))));
  }

  /* ---------- the inspector ---------- */
  const FL = () => SCL.FIELDS;
  function changed(scene, keepThumbs) { if (scene) M.touch(scene); draw(); renderTrack(); if (!keepThumbs) renderScenes(); commitSoon(); }
  let cT = 0; function commitSoon() { clearTimeout(cT); cT = setTimeout(commit, 500); }
  function range(label, val, min, max, step, unit, on) {
    const out = h('output', val + unit), inp = h('input', { type: 'range', min, max, step, value: val, oninput: e => { out.textContent = (+e.target.value).toFixed(step < 1 ? 1 : 0) + unit; on(+e.target.value); } });
    return h('div.field', h('label', label), h('div.range', inp, out));
  }
  function chips(list, cur, on) { return h('div.chips', list.map(([id, label, tip]) => h('button.chip', { 'aria-pressed': id === cur ? 'true' : 'false', title: tip || '', onclick: () => on(id) }, label))); }
  function renderInsp() {
    const p = $('#insp'); p.innerHTML = '';
    const s = P.scenes[sel]; if (!s) return;
    p.append(h('h2', `Scene ${sel + 1}: ${sceneName(s)}`));
    p.append(h('p.hint', 'Double-check the words before you post. Arabic wording should be read by someone who knows it.'));
    // words
    p.append(h('h3', 'Words'));
    const lang = P.lang, langs = lang === 'en' ? [false] : lang === 'ar' ? [true] : [false, true];
    if (s.kind === 'photo') {
      for (const [k, label] of [['caption', 'Caption'], ['sub', 'Small line']]) p.append(h('div.field', h('label', label), h('input', { value: s.state.content[k] ?? '', oninput: e => { s.state.content[k] = e.target.value; changed(s, true); } })));
    } else {
      for (const k of SCL.fieldsOf(s.state)) {
        const F = FL()[k]; if (!F) continue;
        for (const ar of langs) {
          if (ar && F.ar === undefined) continue;
          const key = ar ? k + 'Ar' : k, val = SCL.fieldValue(s.state, k, ar), lab = F.label + (lang === 'bi' || lang === 'both' ? (ar ? ' (Arabic)' : ' (English)') : '');
          let inp;
          if (F.type === 'select') inp = h('select', { onchange: e => { s.state.content[key] = e.target.value; changed(s); } }, F.opts.map(([v, l]) => h('option', { value: v, selected: v === val }, l)));
          else inp = h(F.area ? 'textarea' : 'input', { value: val, dir: ar ? 'rtl' : 'ltr', lang: ar ? 'ar' : 'en', oninput: e => { s.state.content[key] = e.target.value; changed(s, true); } });
          p.append(h('div.field', h('label', lab), inp, F.hint ? h('p.hint', F.hint) : null));
        }
      }
    }
    // photos
    const doc = M.docOf(P, s), spots = doc.els.filter(e => e.type === 'image' && e.photo);
    if (spots.length) {
      p.append(h('h3', 'Photo'));
      for (const e of spots) p.append(h('div.row', h('button.btn', { onclick: () => pickPhoto(s, e.id) }, s.state.photos && s.state.photos[e.id] ? 'Change the photo' : 'Add a photo'),
        s.state.photos && s.state.photos[e.id] ? h('button.btn.ghost', { onclick: () => { delete s.state.photos[e.id]; changed(s); renderInsp(); } }, 'Remove') : null));
      p.append(h('p.hint', 'Photos stay in this browser. A portrait or a wide photo both work; the frame crops to fit.'));
    }
    // look
    if (s.kind !== 'photo') {
      p.append(h('h3', 'Look'));
      const th = h('select', { disabled: !!P.theme, onchange: e => { s.state.theme = e.target.value; s.state.palette = null; changed(s); } }, SCL.THEMES.map(x => h('option', { value: x.id, selected: x.id === s.state.theme }, x.name)));
      p.append(h('div.field', h('label', P.theme ? 'Colours (set for every scene at the top)' : 'Colours'), th));
      const kinds = SCL.art.kinds.filter(k => !k.id.startsWith('_'));
      p.append(h('div.field', h('label', 'Artwork'), h('select', { onchange: e => { s.state.art = e.target.value; changed(s); } }, kinds.map(k => h('option', { value: k.id, selected: k.id === s.state.art }, k.label)))));
      p.append(h('div.row', h('button.btn.sm', { onclick: () => { s.state.seed = (s.state.seed || 1) + 1; changed(s); } }, 'Another pattern'),
        h('button.btn.sm', { onclick: () => { const r = SCL.rng(Date.now() & 0xffff); s.state.art = r.pick(kinds).id; s.state.seed = r.int(1, 9999); changed(s); renderInsp(); } }, 'Surprise me')));
    } else {
      p.append(h('h3', 'Look'));
      p.append(h('div.field', h('label', 'Colours of the shade and words'), h('select', { disabled: !!P.theme, onchange: e => { s.state.theme = e.target.value; changed(s); } }, SCL.THEMES.filter(x => x.dark).map(x => h('option', { value: x.id, selected: x.id === s.state.theme }, x.name)))));
    }
    // motion
    p.append(h('h3', 'Motion'));
    p.append(chips(M.STYLES, s.motion, id => { s.motion = id; changed(s); renderInsp(); seek(M.plan(P).items[sel].start); if (!playing) play(); }));
    p.append(h('p.hint', (M.STYLES.find(x => x[0] === s.motion) || [])[2] || ''));
    p.append(h('label.toggle', h('input', { type: 'checkbox', checked: !!s.loop, onchange: e => { s.loop = e.target.checked; changed(s, true); } }), 'The artwork moves in a loop (ends where it began)'));
    p.append(range('Length', s.dur, 1.5, 12, 0.1, ' s', v => { s.dur = v; changed(null, true); }));
    if (sel < P.scenes.length - 1) {
      p.append(h('h3', 'Into the next scene'));
      p.append(chips(M.TRANSITIONS, s.trans, id => { s.trans = id; changed(null, true); renderInsp(); const it = M.plan(P).items[sel + 1]; seek(Math.max(0, it.start - 0.4)); if (!playing) play(); }));
      if (s.trans !== 'cut') p.append(range('Transition length', s.transDur ?? 0.7, 0.2, 1.6, 0.1, ' s', v => { s.transDur = v; changed(null, true); }));
    }
    p.append(h('h3', 'Scene'));
    p.append(h('div.row',
      h('button.btn.sm', { disabled: sel === 0, onclick: () => move(-1) }, 'Move up'),
      h('button.btn.sm', { disabled: sel === P.scenes.length - 1, onclick: () => move(1) }, 'Move down'),
      h('button.btn.sm', { onclick: () => { const c = JSON.parse(JSON.stringify(strip({ scenes: [s] }).scenes[0])); c.id = 's' + Math.random().toString(36).slice(2, 9); P.scenes.splice(sel + 1, 0, c); sel++; renderAll(); commit(); } }, 'Duplicate'),
      h('button.btn.sm', { disabled: P.scenes.length < 2, onclick: () => { P.scenes.splice(sel, 1); sel = Math.max(0, sel - 1); renderAll(); commit(); } }, 'Delete')));
  }
  function move(d) { const [s] = P.scenes.splice(sel, 1); P.scenes.splice(sel + d, 0, s); sel += d; renderAll(); commit(); }

  /* photos */
  let photoFor = null;
  function pickPhoto(scene, id) { photoFor = [scene, id]; $('#file-photo').click(); }
  $('#file-photo').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f || !photoFor) return;
    const url = await shrink(f, 2200); const [s, id] = photoFor;
    s.state.photos = { ...(s.state.photos || {}), [id]: url }; await SCL.preload([url]); changed(s); renderInsp();
  });
  /* big phone photos are cut down to a sensible size first, so saving and exporting stay quick */
  function shrink(file, max) {
    return new Promise((ok, no) => { const r = new FileReader(); r.onerror = no; r.onload = () => { const img = new Image(); img.onerror = no; img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.88)); }; img.src = r.result; }; r.readAsDataURL(file); });
  }

  /* ---------- sound ---------- */
  const LINKS = [
    ['Pixabay Music', 'https://pixabay.com/music/', 'Free to use in videos without credit; download a track, then add it here.'],
    ['Free Music Archive', 'https://freemusicarchive.org/', 'Pick tracks marked CC BY or CC0, and copy the credit.'],
    ['YouTube Audio Library', 'https://studio.youtube.com/channel/UC/music', 'Check each track: some ask for a credit line.'],
    ['ccMixter', 'https://dig.ccmixter.org/', 'Creative Commons music; avoid "NonCommercial" for promoted posts.']
  ];
  async function makeTrack() {
    track = null; renderTrack();
    if (sound.kind === 'made') { $('#sound-status') && ($('#sound-status').textContent = 'Composing…');
      track = await SND.make(sound.mood, M.plan(P).total + 2, sound.seed); sound.source = track.source; sound.offset = 0; }
    else if (sound.kind === 'file' && fileTrack) track = fileTrack;
    renderSound(); renderTrack(); if (playing) startAudio(t);
  }
  let fileTrack = null;
  $('#file-audio').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { fileTrack = await SND.load(f); sound.kind = 'file'; sound.source = { ...fileTrack.source }; sound.offset = fileTrack.beats[0] || 0; await makeTrack(); commit(); toast(fileTrack.bpm ? `Found the beat: about ${Math.round(fileTrack.bpm)} beats a minute.` : 'Added. No steady beat found.'); }
    catch (err) { toast('That file could not be read as audio.'); }
  });
  function renderSound() {
    const p = $('#sound'); p.innerHTML = '';
    p.append(chips([['none', 'None'], ['made', 'Made here'], ['file', 'Your file']], sound.kind, async id => {
      if (id === 'file' && !fileTrack) { $('#file-audio').click(); return; }
      sound.kind = id; await makeTrack(); commit(); }));
    if (sound.kind === 'made') {
      p.append(h('h3', 'Mood'), chips(SND.MOODS.map(m => [m[0], m[1], m[2]]), sound.mood, async id => { sound.mood = id; await makeTrack(); commit(); }));
      p.append(h('p.hint', (SND.MOODS.find(m => m[0] === sound.mood) || [])[2] || ''));
      p.append(h('div.row', h('button.btn.sm', { onclick: async () => { sound.seed++; await makeTrack(); commit(); } }, 'Another take'),
        h('button.btn.sm', { onclick: fitBeat, title: 'Change scene lengths so every cut lands on the beat' }, 'Cut on the beat')));
      p.append(h('p.hint', 'Composed here for this video: free to use anywhere, no credit needed.'));
    }
    if (sound.kind === 'file') {
      p.append(h('div.row', h('button.btn.sm', { onclick: () => $('#file-audio').click() }, 'Choose another file'), track && track.beat ? h('button.btn.sm', { onclick: fitBeat }, 'Cut on the beat') : null));
      if (track) p.append(range('Start the track at', +(sound.offset || 0).toFixed(1), 0, Math.max(1, Math.floor(track.buffer.duration - 1)), 0.1, ' s', v => { sound.offset = v; renderTrack(); if (playing) startAudio(t); commitSoon(); }));
      const src = sound.source || (sound.source = { title: '', creator: '', licence: '', link: '' });
      for (const [k, l] of [['title', 'Track title'], ['creator', 'By'], ['licence', 'Licence (for example CC BY 4.0)'], ['link', 'Where it came from']])
        p.append(h('div.field', h('label', l), h('input', { value: src[k] || '', oninput: e => { src[k] = e.target.value; credit.textContent = creditLine(); commitSoon(); } })));
      const credit = h('div.credit', creditLine()); p.append(h('label', { style: { fontSize: '12px', color: 'var(--ink2)' } }, 'Credit line for your caption'), credit);
      if (!fileTrack) p.append(h('div.note', 'Your audio file is not kept between visits. Add it again to hear it.'));
    }
    if (sound.kind !== 'none') p.append(range('Volume', Math.round((sound.volume ?? 0.9) * 100), 0, 100, 1, '%', v => { sound.volume = v / 100; if (playing) startAudio(t); commitSoon(); }));
    p.append(h('h3', 'Free music to download'), h('ul.links', LINKS.map(([n, u, d]) => h('li', h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, n), ': ', d))));
    p.append(h('p.hint', 'Only use music you have the right to. Never use songs from the radio or Spotify: Instagram mutes or removes them.'));
  }
  const creditLine = () => { const s = sound.source || {}; if (!s.title && !s.creator) return 'Fill in the track and its licence to get a credit line.'; return `Music: “${s.title || 'Untitled'}”${s.creator ? ' by ' + s.creator : ''}${s.licence ? ' (' + s.licence + ')' : ''}${s.link ? ', ' + s.link : ''}`; };
  function fitBeat() { if (!track || !track.beat) return; SND.fitScenes(P, track.beat); P.scenes.forEach(M.touch); renderAll(); commit(); toast('Every cut now lands on the beat.'); if (sound.kind === 'made') makeTrack(); }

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
  function renderAll() { P.scenes.forEach(M.touch); renderTop(); sizeBoard(); renderTrack(); renderScenes(); renderInsp(); draw(); }

  /* ---------- dialogs ---------- */
  function openNew(first) {
    const d = $('#dlg-new'); d.innerHTML = '';
    const grid = h('div.cards');
    d.append(h('header', h('h2', first ? 'What are you making?' : 'Start a new video'), first ? null : h('button.ib', { 'aria-label': 'Close', onclick: () => d.close() }, '×')),
      h('div.body', h('p.muted', 'Pick a ready-made video. Every word, colour, scene and the music can be changed after.'), grid));
    for (const r of REELS) {
      const card = h('button.card', { onclick: async () => { pause(); P = fromReel(r); sel = 0; t = 0; sound = { ...sound, kind: r.mood === 'none' ? 'none' : 'made', mood: r.mood === 'none' ? sound.mood : r.mood };
        d.close(); renderAll(); await M.prepare(P); draw(); await makeTrack(); commit(); seek(0); play(); } }, h('div.ph'), h('b', r.name), h('small', r.note));
      grid.append(card);
      // the preview is drawn a moment later so the dialog opens at once
      setTimeout(() => { const p = fromReel(r), f = M.FORMATS[p.fmt], c = document.createElement('canvas'), s = 360 / Math.max(f.w, f.h);
        c.width = Math.round(f.w * s); c.height = Math.round(f.h * s); M.renderFrame(c.getContext('2d'), p, Math.min(2.4, p.scenes[0].dur * 0.8), { scale: s }); card.querySelector('.ph').replaceWith(c); }, 30);
    }
    d.showModal();
  }
  function openAdd() {
    const d = $('#dlg-add'); d.innerHTML = '';
    const body = h('div.body', h('p.muted', 'Every layout from the still studio can move. It takes the video’s shape and language.'));
    d.append(h('header', h('h2', 'Add a layout'), h('button.ib', { 'aria-label': 'Close', onclick: () => d.close() }, '×')), body);
    const jobs = [];
    for (const c of SCL.CATEGORIES) {
      const tpls = SCL.TEMPLATES.filter(x => x.cat === c.id); if (!tpls.length) continue;
      const grid = h('div.cards'); body.append(h('div.cat', c.label), grid);
      for (const tp of tpls) {
        const card = h('button.card', { onclick: () => { const s = M.sceneFrom(tp.id, { motion: 'calm', dur: 4 }); P.scenes.splice(sel + 1, 0, s); sel++; d.close(); renderAll(); commit(); const it = M.plan(P).items[sel]; seek(it.start); play(); } }, h('div.ph'), h('b', tp.name));
        grid.append(card); jobs.push([card, tp]);
      }
    }
    d.showModal();
    // draw the previews a few at a time
    const f = M.FORMATS[P.fmt]; let i = 0;
    const step = () => { if (!d.open) return; for (let k = 0; k < 6 && i < jobs.length; k++, i++) { const [card, tp] = jobs[i]; const st = { ...SCL.defaultState(tp.id), fmt: f.sfmt, lang: P.lang };
      const doc = SCL.build(st), c = SCL.toCanvas(doc, { width: 220 }); card.querySelector('.ph').replaceWith(c); } if (i < jobs.length) setTimeout(step, 16); };
    step();
  }
  $('#btn-add').onclick = openAdd;
  $('#btn-photo').onclick = () => { const s = M.photoScene({ theme: 'navy', dur: 3 }); P.scenes.splice(sel + 1, 0, s); sel++; renderAll(); commit(); pickPhoto(s, 'photo'); };
  $('#btn-new').onclick = () => openNew(false);

  /* ---------- export ---------- */
  let cancel = false;
  async function openExport() {
    pause();
    const d = $('#dlg-export'); d.innerHTML = '';
    const f = M.FORMATS[P.fmt], total = M.plan(P).total;
    const body = h('div.body'); d.append(h('header', h('h2', 'Make the video'), h('button.ib', { 'aria-label': 'Close', onclick: () => { cancel = true; d.close(); } }, '×')), body);
    d.showModal();
    body.append(h('p.muted', 'Checking what this browser can do…'));
    const cap = await X.probe(f.w, f.h, 30);
    body.innerHTML = '';
    let q = 1, fps = 30;
    body.append(h('p', `${f.label}, ${f.w} × ${f.h}, ${total.toFixed(1)} seconds${track ? ', with sound' : ', silent'}.`));
    body.append(h('div.field', h('label', 'Quality'), chips([['1', 'Full (1080)'], ['0.6667', 'Lighter (720)']], '1', v => { q = +v; body.querySelectorAll('.chips')[0].querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c.textContent.startsWith(v === '1' ? 'Full' : 'Lighter')))); })));
    body.append(h('div.field', h('label', 'Frames a second'), chips([['30', '30'], ['60', '60 (smoother, bigger file)']], '30', v => { fps = +v; body.querySelectorAll('.chips')[1].querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c.textContent.startsWith(v)))); })));
    const bar = h('div.bar', h('i')), status = h('p.muted'), out = h('div.out');
    const go = async kind => {
      cancel = false; out.innerHTML = ''; bar.firstChild.style.width = '0'; status.textContent = 'Getting the fonts and pictures ready…';
      body.querySelectorAll('.btn').forEach(b => b.disabled = true);
      try {
        const audio = track ? await SND.mix({ ...track, volume: sound.volume, offset: sound.offset || 0 }, total) : null;
        const o = { scale: q, fps, audio, cancelled: () => cancel, onProgress: v => { bar.firstChild.style.width = (v * 100).toFixed(1) + '%'; status.textContent = kind === 'mp4' ? `Making the frames: ${Math.round(v * 100)}%` : `Recording in real time: ${Math.round(v * 100)}%. Keep this tab in front.`; } };
        let blob, ext;
        if (kind === 'mp4') { o.codec = cap.codec; if (audio && !cap.aac) o.audio = null; blob = await X.mp4(P, o); ext = 'mp4'; }
        else { o.mime = cap.recorder; blob = await X.record(P, o); ext = /mp4/.test(cap.recorder) ? 'mp4' : 'webm'; }
        const url = URL.createObjectURL(blob), name = `SCLLLT15-${(REELS.find(r => r.id === P.reel) || {}).id || 'video'}-${f.w}x${f.h}.${ext}`;
        status.textContent = `Done: ${(blob.size / 1048576).toFixed(1)} MB.` + (kind === 'mp4' && track && !cap.aac ? ' This browser cannot write sound into an MP4; use "Record" for a version with sound.' : '');
        out.append(h('video', { src: url, controls: true, playsInline: true, loop: true }), h('div.row', h('a.btn.gold', { href: url, download: name }, 'Download ' + ext.toUpperCase())));
        if (sound.kind === 'file' && sound.source && sound.source.licence) out.append(h('div.credit', creditLine()));
      } catch (e) { status.textContent = e.message === 'cancelled' ? 'Stopped.' : 'Something went wrong: ' + (e.message || e); console.error(e); }
      body.querySelectorAll('.btn').forEach(b => b.disabled = false);
    };
    const row = h('div.row');
    if (cap.webcodecs) row.append(h('button.btn.gold', { onclick: () => go('mp4') }, 'Make MP4'));
    if (cap.recorder) row.append(h('button.btn', { onclick: () => go('rec'), title: 'Plays the video once in real time and records it' }, `Record ${/mp4/.test(cap.recorder) ? 'MP4' : 'WebM'}`));
    row.append(h('button.btn', { onclick: async () => { const b = await X.png(P, t); const a = h('a', { href: URL.createObjectURL(b), download: `SCLLLT15-frame-${t.toFixed(1)}s.png` }); a.click(); } }, 'Save this frame as PNG'));
    row.append(h('button.btn.ghost', { onclick: () => { cancel = true; } }, 'Stop'));
    body.append(row, bar, status, out);
    if (!cap.webcodecs && !cap.recorder) body.append(h('div.note', 'This browser cannot make video files. Chrome, Edge or Safari on a laptop can.'));
    else if (!cap.webcodecs) body.append(h('p.hint', 'This browser records the video while it plays, so it takes as long as the video.'));
    else body.append(h('p.hint', 'MP4 is made frame by frame, usually faster than the video plays. It posts to Instagram, WhatsApp and X as it is.'));
  }
  $('#btn-export').onclick = openExport;

  /* ---------- keys, buttons, boot ---------- */
  $('#btn-play').onclick = () => playing ? pause() : play();
  $('#btn-loop').onclick = e => { loop = !loop; e.currentTarget.setAttribute('aria-pressed', String(loop)); };
  $('#btn-mute').onclick = e => { muted = !muted; e.currentTarget.setAttribute('aria-pressed', String(muted)); if (muted) stopAudio(); else if (playing) startAudio(t); };
  $('#undo').onclick = () => { if (!undo.length) return; redo.push(lastSnap); restore(undo.pop()); };
  $('#redo').onclick = () => { if (!redo.length) return; undo.push(lastSnap); restore(redo.pop()); };
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return;
    if (e.key === ' ') { e.preventDefault(); playing ? pause() : play(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? $('#redo') : $('#undo')).click(); }
    else if (e.key === 'n' || e.key === 'N') openNew(false);
    else if (e.key === 'Home') seek(0);
    else if (e.key === 'ArrowRight') seek(t + (e.shiftKey ? 1 : 1 / 30));
    else if (e.key === 'ArrowLeft') seek(t - (e.shiftKey ? 1 : 1 / 30));
  });
  addEventListener('resize', () => { sizeBoard(); draw(); });
  function toast(msg) { const e = h('div', { style: { position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)', background: '#0B2232', color: '#fff', padding: '10px 16px', borderRadius: '10px', zIndex: 99, boxShadow: '0 10px 30px rgba(0,0,0,.25)' } }, msg); document.body.append(e); setTimeout(() => e.remove(), 3200); }

  (async function boot() {
    try { await Promise.race([SCL.loadFonts('../studio/fonts/'), new Promise(r => setTimeout(r, 12000))]); } catch (e) { console.warn(e); }
    SCL.onImageLoad && SCL.onImageLoad(() => { if (!playing) { draw(); } });
    let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    if (saved && saved.P && saved.P.scenes && saved.P.scenes.length) { P = saved.P; sound = { ...sound, ...saved.sound }; if (sound.kind === 'file') sound.kind = 'none'; }
    else P = fromReel(REELS[0]);
    $('#boot').hidden = true; $('#app').hidden = false;
    lastSnap = snap(); renderAll(); renderSound();
    await M.prepare(P); draw(); renderScenes();
    makeTrack();
    if (!saved) openNew(true);
    G.MOTION_APP = { get project() { return P; }, set project(v) { P = v; renderAll(); }, seek, play, pause, draw, get t() { return t; }, makeTrack, get track() { return track; }, sound: () => sound, setSound: o => { Object.assign(sound, o); return makeTrack(); } };
  })();
})(window);
