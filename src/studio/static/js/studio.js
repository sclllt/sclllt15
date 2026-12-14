/* SCLLLT15 Studio: the editor screen.
   One saved "state" (template, size, colours, type, words, photos and the person's own changes) is turned
   into a design by SCL.build and drawn by the shared renderer, so what you see is what you download. */
(function () {
  'use strict';
  const SCL = window.SCL, IO = SCL.io, FL = SCL.FIELDS;
  const $ = s => document.querySelector(s);
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const clone = o => JSON.parse(JSON.stringify(o));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* tiny DOM helper: h('div.cls', {attrs}, children…) */
  function h(tag, a, ...kids) {
    const [t, ...cls] = tag.split('.'); const e = document.createElement(t || 'div');
    if (cls.length) e.className = cls.join(' ');
    if (a && (typeof a !== 'object' || a instanceof Node || Array.isArray(a))) { kids.unshift(a); a = null; }
    for (const k in a || {}) {
      const v = a[k]; if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') { for (const sk in v) sk.startsWith('--') ? e.style.setProperty(sk, v[sk]) : (e.style[sk] = v[sk]); }
      else if (k === 'html') e.innerHTML = v;
      else if (k in e && k !== 'list' && k !== 'type') { try { e[k] = v; } catch (x) { e.setAttribute(k, v); } }
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(9)) if (c !== null && c !== undefined && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return e;
  }

  /* ---------------- state, history, saving ---------------- */
  const LAST = 'scllt15-studio-last';
  let S = null, doc = null, dirty = true;
  let design = { id: uid(), name: 'Untitled design', created: Date.now() };
  let hist = [], hi = -1, touched = false;
  let sel = null, editing = null, tab = 'templates', catFilter = 'all', query = '';
  const ui = { zoom: 1, fit: true, safe: true, hand: false };
  let histT = [];   // when each step in the undo list happened and what it was

  function commit() {
    const j = JSON.stringify(S);
    if (hist[hi] === j) return;
    const prev = hist[hi];
    hist = hist.slice(0, hi + 1); histT = histT.slice(0, hi + 1);
    hist.push(j); histT.push({ t: Date.now(), label: stepLabel(prev, j) });
    if (hist.length > 120) { hist.shift(); histT.shift(); } hi = hist.length - 1;
    if (hi > 0) touched = true;
    updateUndo(); scheduleSave(); scheduleCheck(); markIdeas();
  }
  let commitT = 0;
  const commitSoon = () => { clearTimeout(commitT); commitT = setTimeout(commit, 450); };
  function undo() { if (hi <= 0) return; hi--; S = JSON.parse(hist[hi]); afterJump(); }
  function redo() { if (hi >= hist.length - 1) return; hi++; S = JSON.parse(hist[hi]); afterJump(); }
  function afterJump() { touched = true; if (sel && sel !== GROUP && !findEl(sel)) sel = null; changed(true); renderPanel(); syncTop(); updateUndo(); scheduleSave(); markIdeas(); }
  /* a plain name for each step, for the history list */
  function stepLabel(a, b) {
    if (!a) return 'Started';
    let A, B; try { A = JSON.parse(a); B = JSON.parse(b); } catch (e) { return 'Change'; }
    const ch = k => JSON.stringify(A[k]) !== JSON.stringify(B[k]);
    if (ch('tpl')) return 'Layout: ' + SCL.tplById(B.tpl).name;
    if (ch('fmt')) return 'Size: ' + (SCL.FORMATS[B.fmt] || {}).label;
    if (ch('palette') || ch('theme')) return 'Colours: ' + (B.palette ? B.palette.name : SCL.themeById(B.theme).name);
    if (ch('pair')) return 'Type: ' + SCL.pairById(B.pair).name.split(':')[0];
    if (ch('arFont')) return 'Arabic type';
    if (ch('art') || ch('seed') || ch('artP') || ch('artOp')) return 'Artwork';
    if (ch('lang')) return 'Language';
    if (ch('content')) return 'Words';
    if (ch('photos')) return 'Photo';
    const ea = (A.extra || []).length, eb = (B.extra || []).length;
    if (eb > ea) return eb - ea > 1 ? `Added ${eb - ea} things` : 'Added ' + (TYPE_NAMES[(B.extra[eb - 1] || {}).type] || 'something').toLowerCase();
    if (eb < ea) return 'Deleted';
    if (ch('order')) return 'Order';
    if (ch('over')) {
      const ids = new Set([...Object.keys(A.over || {}), ...Object.keys(B.over || {})]);
      const keys = new Set(); for (const id of ids) { const x = (A.over || {})[id] || {}, y = (B.over || {})[id] || {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (JSON.stringify(x[k]) !== JSON.stringify(y[k])) keys.add(k); }
      if (keys.has('locked')) return [...ids].some(id => ((B.over || {})[id] || {}).locked) ? 'Locked' : 'Unlocked';
      if (keys.has('hidden')) return 'Hidden or shown';
      if (keys.has('text')) return 'Words';
      if ([...keys].every(k => k === 'x' || k === 'y')) return 'Moved';
      if (keys.has('w') || keys.has('h') || keys.has('size')) return 'Resized';
      if (keys.has('rot')) return 'Turned';
      return 'Style of an element';
    }
    if (ch('extra')) return 'Changed an added element';
    if (ch('grain')) return 'Paper grain';
    return 'Change';
  }
  function updateUndo() { $('#undo').disabled = hi <= 0; $('#redo').disabled = hi >= hist.length - 1; }

  function usedAssets(st) {
    const ids = new Set();
    for (const v of Object.values(st.photos || {})) if (typeof v === 'string' && v.startsWith('img:')) ids.add(v);
    for (const e of st.extra || []) if (typeof e.src === 'string' && e.src.startsWith('img:')) ids.add(e.src);
    for (const o of Object.values(st.over || {})) if (o && typeof o.src === 'string' && o.src.startsWith('img:')) ids.add(o.src);
    return Object.fromEntries([...ids].filter(i => SCL.ASSETS[i]).map(i => [i, SCL.ASSETS[i]]));
  }
  let saveT = 0;
  function scheduleSave() { if (!touched) return; $('#saved-note').textContent = 'Saving…'; clearTimeout(saveT); saveT = setTimeout(saveNow, 1400); }
  async function saveNow(toast) {
    clearTimeout(saveT);
    const thumb = (() => { try { return SCL.toCanvas(getDoc(), { width: 240 }).toDataURL('image/jpeg', 0.8); } catch (e) { return null; } })();
    keepVersion(false);
    const assets = usedAssets(S); for (const v of design.versions || []) { try { Object.assign(assets, usedAssets(JSON.parse(v.state))); } catch (e) { } }
    const rec = { ...design, kind: 'static', name: $('#doc-name').value.trim() || 'Untitled design', updated: Date.now(), state: S, assets, thumb };
    design.name = rec.name;
    try { await IO.saveDesign(rec); localStorage.setItem(LAST, design.id); $('#saved-note').textContent = 'Saved'; if (toast) say('Saved to this browser'); }
    catch (e) { $('#saved-note').textContent = 'Not saved'; say('This browser would not save the design. Download it to keep a copy.'); }
  }
  function loadRecord(rec, asCopy) {
    Object.assign(SCL.ASSETS, rec.assets || {});
    S = upgrade(rec.state);
    design = asCopy ? { id: uid(), name: rec.name + ' (copy)', created: Date.now() } : { id: rec.id, name: rec.name, created: rec.created || Date.now() };
    $('#doc-name').value = design.name;
    hist = [JSON.stringify(S)]; hi = 0; touched = !!asCopy; sel = null; ui.fit = true;
    histT = [{ t: Date.now(), label: 'Opened' }]; design.versions = asCopy ? [] : (rec.versions || []);
    updateUndo(); changed(true); syncTop(); fit(); renderPanel(); ideasStale();
    if (asCopy) scheduleSave();
  }
  function upgrade(st) {
    const base = SCL.defaultState(st && st.tpl ? st.tpl : 'poster-editorial');
    return { ...base, ...st, content: st.content || {}, photos: st.photos || {}, over: st.over || {}, extra: st.extra || [], opt: st.opt || {} };
  }
  function newDesign(tplId) {
    S = SCL.defaultState(tplId || 'poster-editorial', null);
    design = { id: uid(), name: 'Untitled design', created: Date.now() };
    $('#doc-name').value = design.name;
    hist = [JSON.stringify(S)]; hi = 0; touched = false; sel = null; ui.fit = true; histT = [{ t: Date.now(), label: 'Started' }];
    updateUndo(); changed(true); syncTop(); fit(); renderPanel(); ideasStale();
  }

  /* ---------------- building and drawing ---------------- */
  function getDoc() { if (dirty || !doc) { doc = SCL.build(S); dirty = false; } return doc; }
  let rafPending = false;
  function changed(structural) { dirty = true; if (structural) thumbsSig = null; requestRender(); }
  function requestRender() { if (rafPending) return; rafPending = true; requestAnimationFrame(draw); }
  function draw() {
    rafPending = false;
    const d = getDoc(), cv = $('#view'), z = ui.zoom;
    let r = dpr(); const maxSide = 8192; if (d.w * z * r > maxSide || d.h * z * r > maxSide) r = Math.min(maxSide / (d.w * z), maxSide / (d.h * z));
    const W = Math.round(d.w * z * r), H = Math.round(d.h * z * r);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const board = $('#board'); board.style.width = d.w * z + 'px'; board.style.height = d.h * z + 'px';
    const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    const shown = editing ? { ...d, els: d.els.map(e => e.id === editing ? { ...e, hidden: true } : e) } : d;
    SCL.render(ctx, shown, { scale: W / d.w });
    $('#safe').hidden = !(S.fmt === 'story' && ui.safe);
    placeSel(); $('#zoom-val').textContent = Math.round(z * 100) + '%';
  }
  SCL.onImageLoad(() => changed());

  /* ---------------- zoom ---------------- */
  function fit() {
    if (!S) return;
    const d = getDoc(), wrap = $('#board-wrap'), cs = getComputedStyle(wrap);
    const W = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 8, H = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 8;
    if (W <= 0 || H <= 0) return;
    ui.zoom = Math.max(0.05, Math.min(W / d.w, H / d.h, 1.5)); ui.fit = true; requestRender();
  }
  function zoomBy(f) { ui.zoom = clamp(ui.zoom * f, 0.05, 4); ui.fit = false; requestRender(); }
  window.addEventListener('resize', () => { if (ui.fit) fit(); });
  if (window.ResizeObserver) { let roT = 0; new ResizeObserver(() => { cancelAnimationFrame(roT); roT = requestAnimationFrame(() => { if (ui.fit) fit(); }); }).observe($('#board-wrap')); }

  /* ---------------- layout: laptop, iPad, phone ----------------
     Laptop and iPad landscape: rail, panel, page, details side by side.
     Narrower iPad: the panel and the details slide over the page.
     Phone: both come up from the bottom as sheets. */
  const MQ_TAB = matchMedia('(max-width: 1023px)'), MQ_PHONE = matchMedia('(max-width: 699px)');
  const small = () => MQ_TAB.matches;
  const appEl = () => $('#app');
  function closeSheets(except) {
    const a = appEl(); if (!a) return;
    if (except !== 'panel') a.classList.remove('panel-open');
    if (except !== 'insp') a.classList.remove('insp-open');
    if (except !== 'ideas' && small() && ID.open) toggleIdeas(false);
    syncDetailsBtn();
  }
  function openPanelSheet() { if (!small()) { appEl().classList.remove('nopanel'); return; } closeSheets('panel'); appEl().classList.add('panel-open'); }
  function toggleInsp(force) {
    const a = appEl(), open = force === undefined ? !a.classList.contains('insp-open') : !!force;
    if (open) closeSheets('insp'); a.classList.toggle('insp-open', open); syncDetailsBtn();
  }
  function syncDetailsBtn() { const b = $('#btn-details'); if (b) { const o = appEl().classList.contains('insp-open'); b.setAttribute('aria-expanded', String(o)); b.classList.toggle('on', o); b.textContent = o ? 'Hide details' : 'Details'; } }
  function onLayoutChange() { closeSheets(); if (!small()) appEl().classList.remove('panel-open', 'insp-open'); renderInspector(); requestAnimationFrame(() => { if (ui.fit) fit(); }); }
  MQ_TAB.addEventListener('change', onLayoutChange); MQ_PHONE.addEventListener('change', onLayoutChange);
  /* a close button at the top of each sliding panel */
  function sheetClose(which) { return h('button.sheet-close', { 'aria-label': 'Close', onclick: () => which === 'panel' ? appEl().classList.remove('panel-open') : toggleInsp(false), html: '<span class="grab"></span><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>' }); }

  /* ---------------- elements: names, finding, changing ---------------- */
  const NAMES = { art: 'Artwork', mark: 'SCLLLT mark', qr: 'QR code', word: 'Wordmark', num: 'Big number', photo: 'Photo', ring: 'Progress ring', arrow: 'Arrow', icon: 'Icon', fold: 'Fold line', seal: 'Seal' };
  const TYPE_NAMES = { text: 'Text', shape: 'Shape', line: 'Line', mark: 'SCLLLT mark', crest: 'SQU crest', qr: 'QR code', icon: 'Icon', image: 'Photo', art: 'Artwork' };
  const isExtra = id => /^x/.test(id) && (S.extra || []).some(e => e.id === id);
  function elName(e) {
    if (e.bind && FL[e.bind]) return FL[e.bind].label + (e.bindAr ? ' (Arabic)' : '');
    if (NAMES[e.id]) return NAMES[e.id];
    if (/-crest$/.test(e.id)) return 'SQU crest';
    if (/-d$/.test(e.id)) return 'Gold diamond';
    if (e.type === 'text' && e.text) return '“' + String(e.text).replace(/\*/g, '').slice(0, 22) + (String(e.text).length > 22 ? '…”' : '”');
    return TYPE_NAMES[e.type] || 'Element';
  }
  const findEl = id => getDoc().els.find(e => e.id === id);
  const isBackdrop = e => { const d = getDoc(); return e.bleed || (e.w >= d.w * 0.9 && (e.h || 0) >= d.h * 0.9); };
  function setOver(id, patch) {
    const o = { ...(S.over[id] || {}) };
    for (const k in patch) { if (patch[k] === undefined) delete o[k]; else o[k] = patch[k]; }
    if (Object.keys(o).length) S.over[id] = o; else delete S.over[id];
    changed();
  }
  function hit(px, py, all) {
    const d = getDoc();
    for (const pass of all ? [1] : [0, 1]) {
      for (let i = d.els.length - 1; i >= 0; i--) {
        const e = d.els[i]; if (e.hidden || !(e.w > 0)) continue;
        if (!pass && isBackdrop(e)) continue;
        const eh = Math.max(e.h || 0, 8);
        const cx = e.x + e.w / 2, cy = e.y + (e.h || 0) / 2, a = -(e.rot || 0) * Math.PI / 180;
        const dx = (px - cx) * Math.cos(a) - (py - cy) * Math.sin(a), dy = (px - cx) * Math.sin(a) + (py - cy) * Math.cos(a);
        if (Math.abs(dx) <= e.w / 2 + 2 && Math.abs(dy) <= eh / 2 + 2) return e;
      }
    }
    return null;
  }
  function select(id) { sel = id; placeSel(); renderInspector(); updateHint(); }
  function bindKey(e) {
    if (!e || !e.bind) return null;
    if (e.bindAr) return e.bind + 'Ar';
    if (S.lang === 'ar' && FL[e.bind] && FL[e.bind].ar !== undefined) return e.bind + 'Ar';
    return e.bind;
  }
  function textOf(e) { const k = bindKey(e); if (k && S.content[k] !== undefined) return S.content[k]; return e.text || ''; }
  function setText(e, v) { const k = bindKey(e); if (k) { S.content[k] = v; changed(); } else setOver(e.id, { text: v }); }

  /* ---------------- selection box and handles ---------------- */
  const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  const LOCKED_ASPECT = { mark: 1, crest: 1, qr: 1, icon: 1 };
  function placeGroup() {
    const box = $('#selbox'), ids = grouped(), z = ui.zoom;
    let mem = $('#members'); if (!mem) { mem = h('div.members'); mem.id = 'members'; $('#board').append(mem); }
    if (ids.length < 2 || editing) { box.hidden = true; mem.innerHTML = ''; $('#qbar').hidden = true; return; }
    const B = boundsOf(ids);
    box.hidden = false; Object.assign(box.style, { left: B.x * z + 'px', top: B.y * z + 'px', width: B.w * z + 'px', height: B.h * z + 'px', transform: '' });
    const key = 'group' + ids.length;
    if (box.dataset.for !== key) {
      box.dataset.for = key; box.innerHTML = '';
      box.append(h('span.tag', ids.length + ' picked'));
      for (const k of ['nw', 'ne', 'se', 'sw']) box.append(h('i.h.' + k, { 'data-h': k }));
    }
    const pos = { nw: [0, 0], ne: [100, 0], se: [100, 100], sw: [0, 100] };
    box.querySelectorAll('.h').forEach(n => { const p = pos[n.dataset.h]; if (p) { n.style.left = p[0] + '%'; n.style.top = p[1] + '%'; } });
    mem.innerHTML = '';
    for (const id of ids) { const e = findEl(id), hh = Math.max(e.h || (e.type === 'text' ? SCL.measure(getDoc(), e).h : 0), 4); mem.append(h('i', { style: { left: e.x * z + 'px', top: e.y * z + 'px', width: e.w * z + 'px', height: hh * z + 'px', transform: e.rot ? `rotate(${e.rot}deg)` : '' } })); }
    renderQbar();
  }
  function placeSel() {
    if (sel === GROUP) return placeGroup();
    { const mem = $('#members'); if (mem) mem.innerHTML = ''; }
    const box = $('#selbox'), e = sel && findEl(sel);
    if (!e || e.hidden || editing) { box.hidden = true; $('#qbar').hidden = true; return; }
    const z = ui.zoom, hh = Math.max(e.h || (e.type === 'text' ? SCL.measure(getDoc(), e).h : 0), 4);
    box.hidden = false; box.classList.toggle('locked', !!e.locked);
    Object.assign(box.style, { left: e.x * z + 'px', top: e.y * z + 'px', width: e.w * z + 'px', height: hh * z + 'px', transform: e.rot ? `rotate(${e.rot}deg)` : '' });
    if (box.dataset.for !== e.id + e.type) {
      box.dataset.for = e.id + e.type; box.innerHTML = '';
      box.append(h('span.tag', elName(e)));
      const hs = e.type === 'text' ? ['nw', 'ne', 'e', 'se', 'sw', 'w'] : LOCKED_ASPECT[e.type] ? ['nw', 'ne', 'se', 'sw'] : HANDLES;
      for (const k of hs) box.append(h('i.h.' + k, { 'data-h': k }));
      box.append(h('i.h.rot', { 'data-h': 'rot', title: 'Turn (hold Shift for 15° steps)' }));
    }
    const pos = { nw: [0, 0], n: [50, 0], ne: [100, 0], e: [100, 50], se: [100, 100], s: [50, 100], sw: [0, 100], w: [0, 50] };
    box.querySelectorAll('.h').forEach(n => { const p = pos[n.dataset.h]; if (p) { n.style.left = p[0] + '%'; n.style.top = p[1] + '%'; } });
    renderQbar();
  }

  /* ---------------- pointer: select, move, resize, turn ---------------- */
  let drag = null;
  const toDesign = ev => { const r = $('#view').getBoundingClientRect(); return [(ev.clientX - r.left) / ui.zoom, (ev.clientY - r.top) / ui.zoom]; };
  function snapLines(self) {
    const d = getDoc(), xs = [0, d.w / 2, d.w], ys = [0, d.h / 2, d.h];
    for (const e of d.els) { if (e.id === self || e.hidden || isBackdrop(e) || !(e.w > 0) || e.rot) continue; xs.push(e.x, e.x + e.w / 2, e.x + e.w); ys.push(e.y, e.y + (e.h || 0) / 2, e.y + (e.h || 0)); }
    return { xs, ys };
  }
  function snap(vals, lines, thr) { let best = null; for (const v of vals) for (const l of lines) { const dd = l - v; if (Math.abs(dd) <= thr && (!best || Math.abs(dd) < Math.abs(best.d))) best = { d: dd, at: l }; } return best; }
  function showGuides(gx, gy) {
    const g = $('#guides'); g.innerHTML = ''; const z = ui.zoom;
    if (gx !== null && gx !== undefined) g.append(h('i.v', { style: { left: gx * z + 'px' } }));
    if (gy !== null && gy !== undefined) g.append(h('i.h', { style: { top: gy * z + 'px' } }));
  }
  function startDrag(ev, mode, e) {
    const [px, py] = toDesign(ev);
    drag = { mode, id: e.id, px, py, cx: ev.clientX, cy: ev.clientY, moved: false, e0: { x: e.x, y: e.y, w: e.w, h: e.h || 0, size: e.size, rot: e.rot || 0, type: e.type }, lines: snapLines(e.id) };
    ev.target.setPointerCapture && ev.target.setPointerCapture(ev.pointerId);
  }

  /* ---------- several things at once ---------- */
  const GROUP = '\u0000group';
  let multi = [];
  const grouped = () => sel === GROUP ? multi.filter(id => { const e = findEl(id); return e && !e.hidden; }) : [];
  const picked = () => sel === GROUP ? grouped() : sel && findEl(sel) ? [sel] : [];
  function selectMany(ids) {
    ids = [...new Set(ids)].filter(id => findEl(id));
    if (ids.length <= 1) return select(ids[0] || null);
    multi = ids; sel = GROUP; placeSel(); renderInspector(); updateHint();
  }
  function toggleSel(id) { const cur = picked(); selectMany(cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]); }
  function selectAll() { const d = getDoc(); selectMany(d.els.filter(e => !e.hidden && !e.empty && e.w > 0 && !isBackdrop(e) && !e.locked).map(e => e.id)); }
  /* the box around an element as drawn, turned elements included */
  function boxOf(e) {
    const hh = e.h || (e.type === 'text' ? SCL.measure(getDoc(), e).h : 0);
    if (!e.rot) return { x: e.x, y: e.y, w: e.w, h: hh };
    const cx = e.x + e.w / 2, cy = e.y + hh / 2, a = e.rot * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
    const W = e.w * c + hh * s, H = e.w * s + hh * c; return { x: cx - W / 2, y: cy - H / 2, w: W, h: H };
  }
  function boundsOf(ids) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const id of ids) { const e = findEl(id); if (!e) continue; const b = boxOf(e); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function startGroupDrag(ev, mode) {
    const ids = grouped(), [px, py] = toDesign(ev);
    const e0 = {}; for (const id of ids) { const e = findEl(id); e0[id] = { x: e.x, y: e.y, w: e.w, h: e.h || 0, size: e.size, type: e.type }; }
    const d = getDoc(), xs = [0, d.w / 2, d.w], ys = [0, d.h / 2, d.h];
    for (const e of d.els) { if (ids.includes(e.id) || e.hidden || isBackdrop(e) || !(e.w > 0) || e.rot) continue; xs.push(e.x, e.x + e.w / 2, e.x + e.w); ys.push(e.y, e.y + (e.h || 0) / 2, e.y + (e.h || 0)); }
    drag = { mode, group: ids, e0, b0: boundsOf(ids), px, py, cx: ev.clientX, cy: ev.clientY, moved: false, lines: { xs, ys } };
    ev.target.setPointerCapture && ev.target.setPointerCapture(ev.pointerId);
  }
  function groupMove(dx, dy, alt) {
    const b = drag.b0, thr = 6 / ui.zoom; let gx = null, gy = null;
    if (!alt) {
      const sx = snap([b.x + dx, b.x + dx + b.w / 2, b.x + dx + b.w], drag.lines.xs, thr); if (sx) { dx += sx.d; gx = sx.at; }
      const sy = snap([b.y + dy, b.y + dy + b.h / 2, b.y + dy + b.h], drag.lines.ys, thr); if (sy) { dy += sy.d; gy = sy.at; }
    }
    showGuides(gx, gy);
    for (const id of drag.group) { const o = drag.e0[id]; setOver(id, { x: Math.round((o.x + dx) * 10) / 10, y: Math.round((o.y + dy) * 10) / 10 }); }
  }
  function groupResize(k, dx, dy) {
    const b = drag.b0, L = k.includes('w'), T = k.includes('n');
    const ax = L ? b.x + b.w : b.x, ay = T ? b.y + b.h : b.y;            // the corner that stays put
    const fx = (b.w + (L ? -dx : dx)) / b.w, fy = (b.h + (T ? -dy : dy)) / b.h;
    const f = Math.max(0.05, Math.abs(fx - 1) > Math.abs(fy - 1) ? fx : fy);
    for (const id of drag.group) {
      const o = drag.e0[id], p = { x: ax + (o.x - ax) * f, y: ay + (o.y - ay) * f, w: o.w * f };
      if (o.type === 'text') p.size = Math.round(o.size * f * 10) / 10; else p.h = o.h * f;
      if (o.type === 'text' && o.h) p.h = o.h * f;
      setOver(id, p);
    }
  }
  /* line things up and space them out */
  function lineUp(k, ids) {
    ids = ids || picked(); if (!ids.length) return;
    const d = getDoc(), B = ids.length > 1 ? boundsOf(ids) : { x: 0, y: 0, w: d.w, h: d.h };
    for (const id of ids) {
      const e = findEl(id), b = boxOf(e), dx = b.x - e.x, dy = b.y - e.y; let p = null;
      if (k === 'l') p = { x: B.x - dx }; if (k === 'cx') p = { x: B.x + (B.w - b.w) / 2 - dx }; if (k === 'r') p = { x: B.x + B.w - b.w - dx };
      if (k === 't') p = { y: B.y - dy }; if (k === 'cy') p = { y: B.y + (B.h - b.h) / 2 - dy }; if (k === 'b') p = { y: B.y + B.h - b.h - dy };
      if (p) setOver(id, p);
    }
    placeSel(); commit(); renderInspector();
  }
  function spaceOut(axis, ids) {
    ids = ids || picked(); if (ids.length < 3) return say('Pick three or more things to space them out');
    const it = ids.map(id => { const e = findEl(id); return { id, e, b: boxOf(e) }; });
    const P = axis === 'x' ? 'x' : 'y', S_ = axis === 'x' ? 'w' : 'h';
    it.sort((a, b) => (a.b[P] + a.b[S_] / 2) - (b.b[P] + b.b[S_] / 2));
    const first = it[0].b, last = it[it.length - 1].b, span = last[P] + last[S_] - first[P];
    const gap = (span - it.reduce((s, x) => s + x.b[S_], 0)) / (it.length - 1);
    let at = first[P];
    for (const x of it) { setOver(x.id, { [P]: x.e[P] + (at - x.b[P]) }); at += x.b[S_] + gap; }
    placeSel(); commit(); renderInspector();
  }
  function removeMany(ids) {
    ids = ids.filter(id => { const e = findEl(id); return e && !e.locked; }); if (!ids.length) return say('Those are locked. Unlock them first.');
    for (const id of ids) { if (isExtra(id)) { S.extra = S.extra.filter(e => e.id !== id); delete S.over[id]; if (S.order) S.order = S.order.filter(i => i !== id); } else setOver(id, { hidden: true }); }
    sel = null; multi = []; changed(); commit(); placeSel(); renderInspector(); updateHint();
  }
  function duplicateMany(ids) {
    const made = [];
    for (const id of ids) { const e = findEl(id); if (!e) continue; const c = cleanCopy(e); if (e.type === 'text') c.text = textOf(e); c.x += 24; c.y += 24; c.id = 'x' + uid(); S.extra = [...(S.extra || []), c]; if (S.order && S.order.length) S.order.push(c.id); made.push(c.id); }
    changed(); commit(); selectMany(made);
  }
  function nudgeMany(ids, dx, dy) { for (const id of ids) { const e = findEl(id); if (e && !e.locked) setOver(id, { x: e.x + dx, y: e.y + dy }); } placeSel(); commitSoon(); }

  /* ---------- moving around the page: pan, pinch, zoom at the pointer ---------- */
  const wrapEl = $('#board-wrap'), touches = new Map();
  let pan = null, pinch = null, marq = null, spaceDown = false;
  function zoomAt(z, cx, cy) {
    z = clamp(z, 0.05, 6); const wrap = wrapEl;
    const r0 = $('#view').getBoundingClientRect(), px = (cx - r0.left) / ui.zoom, py = (cy - r0.top) / ui.zoom;
    ui.zoom = z; ui.fit = false; rafPending = false; draw();
    const r1 = $('#view').getBoundingClientRect();
    wrap.scrollLeft += (r1.left + px * z) - cx; wrap.scrollTop += (r1.top + py * z) - cy;
  }
  function zoomTo(z) { const r = wrapEl.getBoundingClientRect(); zoomAt(z, r.left + r.width / 2, r.top + r.height / 2); }
  wrapEl.addEventListener('wheel', ev => {
    // a trackpad pinch arrives as ctrl+wheel; a plain wheel or two-finger swipe moves around the page
    if (!(ev.ctrlKey || ev.metaKey)) return;
    ev.preventDefault(); zoomAt(ui.zoom * Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0025)), ev.clientX, ev.clientY);
  }, { passive: false });
  // Safari on a Mac sends its own pinch events
  let gz = null;
  wrapEl.addEventListener('gesturestart', ev => { ev.preventDefault(); gz = { z0: ui.zoom }; });
  wrapEl.addEventListener('gesturechange', ev => { ev.preventDefault(); if (gz) zoomAt(gz.z0 * ev.scale, ev.clientX, ev.clientY); });
  wrapEl.addEventListener('gestureend', ev => { ev.preventDefault(); gz = null; });
  const hitSolid = (px, py) => { const e = hit(px, py); return e && !isBackdrop(e) && !e.locked ? e : null; };
  /* two fingers: the gesture decides itself, the way tldraw does it. Fingers spreading means zoom, fingers
     moving together means pan, so a pan never zooms by accident and a zoom never jumps. */
  function startPinch() {
    const [a, b] = [...touches.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    pinch = { state: 'unknown', d0, dz: d0, z0: ui.zoom, m0: m, m };
  }
  // long press on a phone or iPad opens the same menu as a right click
  let press = null, lastTap = null, lastTouchT = 0;
  function cancelPress() { if (press) { clearTimeout(press.t); press = null; } }
  wrapEl.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'touch') {
      // every finger counts, even one that lands on a handle or the quick bar, so two fingers always pinch
      lastTouchT = Date.now();
      touches.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (touches.size === 2) { cancelPress(); if (drag && drag.moved) commit(); drag = null; marq = null; pan = null; hideMarq(); showGuides(); startPinch(); ev.preventDefault(); return; }
      if (touches.size > 2) return;
    }
    if (ev.target.closest('.qbar, .sel-box .h, .text-edit, .zmenu')) return;
    if (ev.pointerType === 'touch') {
      press = { x: ev.clientX, y: ev.clientY, t: setTimeout(() => { const p0 = press; press = null; if (!p0) return; drag = null; marq = null; pan = null; hideMarq(); wrapEl.classList.remove('grabbing'); openContextMenu(p0.x, p0.y, true); }, 520) };
    }
    const onView = ev.target === $('#view') || ev.target === wrapEl || ev.target === $('#board') || ev.target.closest('#selbox');
    if (!onView) return;
    const [px, py] = toDesign(ev);
    if (ev.button === 1 || spaceDown || ui.hand || (ev.pointerType === 'touch' && !hitSolid(px, py) && !(sel === GROUP && grouped().some(id => { const b = boxOf(findEl(id)); return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h; })))) {
      ev.preventDefault(); pan = { cx: ev.clientX, cy: ev.clientY, sl: wrapEl.scrollLeft, st: wrapEl.scrollTop, moved: false, touch: ev.pointerType === 'touch', px, py }; wrapEl.classList.add('grabbing'); return;
    }
    if (ev.button !== 0) return;
    if (editing) finishEdit();
    let e = ev.target === $('#view') || ev.target.closest('#selbox') ? hit(px, py, ev.altKey) : null;
    if (e && e.locked && !ev.altKey) { marq = { x0: px, y0: py, cx: ev.clientX, cy: ev.clientY, base: ev.shiftKey ? picked() : [], back: e.id, moved: false }; return; }
    if (!e || (isBackdrop(e) && !ev.altKey)) {               // empty page or background: drag a box to pick several things
      marq = { x0: px, y0: py, cx: ev.clientX, cy: ev.clientY, base: ev.shiftKey ? picked() : [], back: e ? e.id : null, moved: false };
      return;
    }
    if (ev.shiftKey) { toggleSel(e.id); return; }
    if (sel === GROUP && grouped().includes(e.id)) { startGroupDrag(ev, 'gmove'); return; }
    if (e.id !== sel) select(e.id);
    startDrag(ev, 'move', e);
  });
  wrapEl.addEventListener('contextmenu', ev => { ev.preventDefault(); if (Date.now() - lastTouchT < 900) return; openContextMenu(ev.clientX, ev.clientY); });
  $('#selbox').addEventListener('pointerdown', ev => {
    const k = ev.target.dataset && ev.target.dataset.h; if (!k) return;
    ev.stopPropagation(); ev.preventDefault();
    if (ev.pointerType === 'touch') { lastTouchT = Date.now(); touches.set(ev.pointerId, [ev.clientX, ev.clientY]); if (touches.size >= 2) { cancelPress(); drag = null; startPinch(); return; } }
    if (sel === GROUP) { startGroupDrag(ev, 'g' + k); return; }
    const e = findEl(sel); if (e) startDrag(ev, k, e);
  });
  function doubleAt(px, py) { const e = hit(px, py); if (e && e.locked) return; if (e && e.type === 'text') startEdit(e); else if (e && e.type === 'image') pickPhoto(e.id); else if (!e || isBackdrop(e)) fit(); }
  wrapEl.addEventListener('dblclick', ev => { if (Date.now() - lastTouchT < 900) return; if (ev.target.closest('.qbar, .text-edit, .zmenu')) return; doubleAt(...toDesign(ev)); });
  function hideMarq() { const m = $('#marquee'); if (m) m.hidden = true; }
  window.addEventListener('pointermove', ev => {
    if (ev.pointerType === 'touch' && touches.has(ev.pointerId)) touches.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (press && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 10) cancelPress();
    if (pinch && touches.size >= 2) {
      const [a, b] = [...touches.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const dDist = Math.abs(dd - pinch.d0), dMid = Math.hypot(m[0] - pinch.m0[0], m[1] - pinch.m0[1]);
      if (pinch.state === 'unknown') { if (dDist > 24) { pinch.state = 'zooming'; pinch.dz = dd; pinch.z0 = ui.zoom; } else if (dMid > 16) pinch.state = 'panning'; }
      else if (pinch.state === 'panning' && dDist > 64) { pinch.state = 'zooming'; pinch.dz = dd; pinch.z0 = ui.zoom; }
      if (pinch.state === 'zooming') zoomAt(pinch.z0 * dd / pinch.dz, m[0], m[1]);
      if (pinch.state !== 'unknown') { wrapEl.scrollLeft -= m[0] - pinch.m[0]; wrapEl.scrollTop -= m[1] - pinch.m[1]; }
      pinch.m = m; return;
    }
    if (pan) { if (Math.hypot(ev.clientX - pan.cx, ev.clientY - pan.cy) > 4) pan.moved = true; wrapEl.scrollLeft = pan.sl - (ev.clientX - pan.cx); wrapEl.scrollTop = pan.st - (ev.clientY - pan.cy); return; }
    if (marq) {
      if (!marq.moved && Math.hypot(ev.clientX - marq.cx, ev.clientY - marq.cy) < 4) return;
      marq.moved = true; const [px, py] = toDesign(ev), z = ui.zoom;
      const x = Math.min(px, marq.x0), y = Math.min(py, marq.y0), w = Math.abs(px - marq.x0), hh = Math.abs(py - marq.y0);
      marq.r = { x, y, w, h: hh };
      let m = $('#marquee'); if (!m) { m = h('div.marquee'); m.id = 'marquee'; $('#board').append(m); }
      m.hidden = false; Object.assign(m.style, { left: x * z + 'px', top: y * z + 'px', width: w * z + 'px', height: hh * z + 'px' });
      return;
    }
    if (!drag) {
      if (ev.target === $('#view') && !editing) { const [px, py] = toDesign(ev), e = hit(px, py); const hb = $('#hoverbox');
        if (e && e.id !== sel && !isBackdrop(e) && !grouped().includes(e.id)) { const z = ui.zoom; hb.hidden = false; Object.assign(hb.style, { left: e.x * z + 'px', top: e.y * z + 'px', width: e.w * z + 'px', height: Math.max(e.h || 0, 4) * z + 'px', transform: e.rot ? `rotate(${e.rot}deg)` : '' }); } else hb.hidden = true; }
      return;
    }
    if (!drag.moved && Math.hypot(ev.clientX - drag.cx, ev.clientY - drag.cy) < 3) return;
    drag.moved = true; $('#hoverbox').hidden = true; $('#qbar').hidden = true;
    const [px, py] = toDesign(ev), o = drag.e0, dx = px - drag.px, dy = py - drag.py, thr = 6 / ui.zoom;
    if (drag.mode === 'gmove') groupMove(dx, dy, ev.altKey);
    else if (drag.mode[0] === 'g') groupResize(drag.mode.slice(1), dx, dy);
    else if (drag.mode === 'move') {
      let x = o.x + dx, y = o.y + dy, gx = null, gy = null;
      if (!ev.altKey) {
        const sx = snap([x, x + o.w / 2, x + o.w], drag.lines.xs, thr); if (sx) { x += sx.d; gx = sx.at; }
        const sy = snap([y, y + o.h / 2, y + o.h], drag.lines.ys, thr); if (sy) { y += sy.d; gy = sy.at; }
      }
      showGuides(gx, gy); setOver(drag.id, { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    } else if (drag.mode === 'rot') {
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2; let a = Math.atan2(py - cy, px - cx) * 180 / Math.PI + 90;
      if (ev.shiftKey) a = Math.round(a / 15) * 15; else if (Math.abs(((a % 90) + 90) % 90) < 3 || Math.abs(((a % 90) + 90) % 90) > 87) a = Math.round(a / 90) * 90;
      a = ((a + 540) % 360) - 180; setOver(drag.id, { rot: Math.abs(a) < 0.01 ? undefined : Math.round(a * 10) / 10 });
    } else resizeTo(drag.mode, dx, dy, ev.shiftKey);
    placeSel();
  });
  function resizeTo(k, dx, dy, free) {
    const o = drag.e0, a = -(o.rot) * Math.PI / 180, ldx = dx * Math.cos(a) - dy * Math.sin(a), ldy = dx * Math.sin(a) + dy * Math.cos(a);
    let { x, y, w, h: hh } = o;
    const L = k.includes('w'), R = k.includes('e'), T = k.includes('n'), B = k.includes('s');
    if (o.type === 'text') {
      if (k === 'e' || k === 'w') { w = Math.max(20, o.w + (R ? ldx : -ldx)); if (L) x = o.x + o.w - w; setOver(drag.id, { x, w }); return; }
      const f = Math.max(0.1, (o.w + (R ? ldx : -ldx)) / o.w); w = o.w * f; const nh = o.h * f;
      if (L) x = o.x + o.w - w; if (T) y = o.y + o.h - nh;
      setOver(drag.id, { x, y, w, size: Math.round(o.size * f * 10) / 10 }); return;
    }
    if (R) w = o.w + ldx; if (L) { w = o.w - ldx; } if (B) hh = o.h + ldy; if (T) hh = o.h - ldy;
    w = Math.max(6, w); hh = Math.max(4, hh);
    const corner = (L || R) && (T || B);
    if ((LOCKED_ASPECT[o.type] || (corner && !free && o.type !== 'shape' && o.type !== 'line')) && o.h > 0) { const f = Math.max(w / o.w, hh / o.h); w = o.w * f; hh = o.h * f; }
    if (L) x = o.x + o.w - w; if (T) y = o.y + o.h - hh;
    setOver(drag.id, { x, y, w, h: hh });
  }
  function endPointer(ev) {
    cancelPress();
    if (ev && ev.pointerType === 'touch') {
      touches.delete(ev.pointerId);
      if (pinch) { if (touches.size < 2) pinch = null; drag = null; marq = null; pan = null; return; }
      // a quick second tap: type into text, pick a photo, or fit the page
      if (ev.type === 'pointerup' && (!pan || !pan.moved) && (!drag || !drag.moved) && (!marq || !marq.moved)) {
        const now = Date.now(), [px, py] = toDesign(ev);
        if (lastTap && now - lastTap.t < 320 && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < 28) { lastTap = null; if (pan) { pan = null; wrapEl.classList.remove('grabbing'); } if (drag) drag = null; marq = null; doubleAt(px, py); return; }
        lastTap = { t: now, x: ev.clientX, y: ev.clientY };
      }
    }
    if (pan) { const p0 = pan; pan = null; wrapEl.classList.remove('grabbing'); if (p0.touch && !p0.moved) { const e = hit(p0.px, p0.py); select(e && !isBackdrop(e) ? e.id : null); if (small()) closeSheets(); } return; }
    if (marq) {
      const m = marq; marq = null; hideMarq();
      if (!m.moved) { if (!m.base.length) select(m.back || null); return; }
      const r = m.r, d = getDoc();
      const ids = d.els.filter(e => !e.hidden && !e.empty && e.w > 0 && !isBackdrop(e) && !e.locked).filter(e => { const b = boxOf(e); return b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y; }).map(e => e.id);
      selectMany([...m.base, ...ids]); return;
    }
    if (!drag) return; const moved = drag.moved; drag = null; showGuides();
    if (moved) { commit(); renderInspector(); } placeSel();
  }
  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);


  /* ---------------- menus: right click, long press, the ⋯ button and the history list ---------------- */
  const MI = {
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></svg>',
    paste: '<svg viewBox="0 0 24 24"><rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h4"/></svg>',
    cut: '<svg viewBox="0 0 24 24"><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/><path d="M8.5 16 18 4M15.5 16 6 4"/></svg>',
    brush: '<svg viewBox="0 0 24 24"><path d="M14 4l6 6-8 8H6v-6z"/><path d="M11 7l6 6"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
    unlock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 7.6-1.7"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4"/></svg>',
    fit: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
    sel: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 3"/></svg>',
    text: '<svg viewBox="0 0 24 24"><path d="M5 6V4.5h14V6M12 4.5v15M9 19.5h6"/></svg>',
    spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/></svg>',
    dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>',
    palette: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9" r="1.4"/><circle cx="15" cy="9" r="1.4"/><circle cx="8" cy="14" r="1.4"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    size: '<svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12" rx="1.5"/><path d="M8 10v4M16 10v4"/></svg>',
    lang: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 2.5 14.5 0 17M12 3.5c-2.5 2.5-2.5 14.5 0 17"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 4.5h11l3 3v12H5z"/><path d="M8 4.5v5h7v-5M8 19.5v-5h8v5"/></svg>',
    hand: '<svg viewBox="0 0 24 24"><path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-5.5a1.5 1.5 0 0 1 3 0V11m0-4a1.5 1.5 0 0 1 3 0v6.5a6.5 6.5 0 0 1-6.5 6.5c-2.4 0-3.9-1-5.2-2.9L3.6 13.6a1.5 1.5 0 0 1 2.4-1.8L8 14"/></svg>'
  };
  let menuEl = null;
  function closeMenu() { if (menuEl) { const m = menuEl; menuEl = null; m.remove(); if (m._back && m._back.isConnected) m._back.focus({ preventScroll: true }); } }
  /* items: { label, k, icon, run, disabled, danger, on, cls } | 'sep' | { head } | { row: [{ icon, title, run }] } | { node } */
  function openMenu(x, y, items, opts = {}) {
    closeMenu();
    const m = h('div.menu', { role: 'menu', 'aria-label': opts.label || 'Menu' });
    for (const it of items) {
      if (!it) continue;
      if (it === 'sep') { if (m.lastChild && !m.lastChild.classList.contains('msep')) m.append(h('div.msep')); continue; }
      if (it.head) { m.append(h('div.mhead', it.head)); continue; }
      if (it.node) { m.append(it.node); continue; }
      if (it.row) { m.append(h('div.mrow', it.row.map(r => h('button', { title: r.title, 'aria-label': r.title, role: 'menuitem', html: r.icon, onclick: () => { closeMenu(); r.run(); } })))); continue; }
      m.append(h('button.mi' + (it.danger ? '.danger' : '') + (it.on ? '.on' : '') + (it.cls ? '.' + it.cls : ''), { role: 'menuitem', disabled: !!it.disabled, onclick: () => { closeMenu(); it.run(); } },
        it.icon ? h('span', { html: MI[it.icon] || IC[it.icon] || '', style: { display: 'contents' } }) : null, h('span.lb', it.label), it.k ? h('span.k', it.k) : null, it.time ? h('time', it.time) : null));
    }
    while (m.lastChild && m.lastChild.classList.contains('msep')) m.lastChild.remove();
    m._back = document.activeElement; m._t = Date.now(); m._vw = innerWidth; document.body.append(m); menuEl = m;
    /* opened by a long press: the finger is still down, and lifting it must not press whatever item sits under it */
    if (opts.touch) {
      m._armed = false;
      m.addEventListener('click', ev => { if (!m._armed) { ev.preventDefault(); ev.stopPropagation(); } }, true);
      const arm = () => { window.removeEventListener('pointerup', arm, true); window.removeEventListener('pointercancel', arm, true); setTimeout(() => { m._armed = true; }, 120); };
      window.addEventListener('pointerup', arm, true); window.addEventListener('pointercancel', arm, true);
    }
    const r = m.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    let L = x, T = y; if (opts.alignRight) L = x - r.width;
    if (L + r.width > vw - 8) L = vw - r.width - 8; if (T + r.height > vh - 8) T = Math.max(8, (opts.above ?? y) - r.height - 4);
    m.style.left = Math.max(8, L) + 'px'; m.style.top = Math.max(8, T) + 'px';
    const first = m.querySelector('button:not(:disabled)'); if (first && opts.focus !== false) first.focus({ preventScroll: true });
    m.addEventListener('keydown', ev => {
      const bs = [...m.querySelectorAll('button:not(:disabled)')], i = bs.indexOf(document.activeElement);
      if (ev.key === 'ArrowDown') { ev.preventDefault(); bs[(i + 1) % bs.length].focus(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
      else if (ev.key === 'Home') { ev.preventDefault(); bs[0].focus(); } else if (ev.key === 'End') { ev.preventDefault(); bs[bs.length - 1].focus(); }
      else if (ev.key === 'Escape' || ev.key === 'Tab') { ev.preventDefault(); ev.stopPropagation(); closeMenu(); }
    });
    return m;
  }
  window.addEventListener('pointerdown', ev => { if (menuEl && !menuEl.contains(ev.target)) closeMenu(); }, true);
  // phones fire resize when the address bar slides and scroll when the quick bar settles: only a real change closes the menu
  const menuFresh = () => menuEl && Date.now() - menuEl._t < 450;
  window.addEventListener('resize', () => { if (menuEl && !menuFresh() && Math.abs(innerWidth - menuEl._vw) > 2) closeMenu(); });
  wrapEl.addEventListener('scroll', () => { if (menuEl && !menuEl._keep && !menuFresh()) closeMenu(); }, { passive: true });

  const ALIGN_ROW = ids => ({ row: [['al', 'Left', 'l'], ['ac', 'Centre', 'cx'], ['ar', 'Right', 'r'], ['at', 'Top', 't'], ['am', 'Middle', 'cy'], ['ab', 'Bottom', 'b']].map(([ic, t, k]) => ({ icon: IC[ic], title: (ids.length > 1 ? 'Line up: ' : 'On the page: ') + t, run: () => ids.length > 1 ? lineUp(k, ids) : alignTo(k) })) });
  function openContextMenu(x, y, fromTouch) {
    if (editing) finishEdit();
    const [px, py] = toDesign({ clientX: x, clientY: y }), onPage = px >= 0 && py >= 0 && px <= getDoc().w && py <= getDoc().h;
    let e = onPage ? hit(px, py) : null; if (e && isBackdrop(e) && !e.locked) e = null;
    const cur = picked();
    if (e && !cur.includes(e.id)) select(e.id); else if (!e && cur.length) select(null);
    const ids = e ? (cur.includes(e.id) ? cur : [e.id]) : [];
    const items = [];
    if (ids.length > 1) {
      const lockedAll = ids.every(id => findEl(id).locked);
      items.push({ head: ids.length + ' things picked' },
        { label: 'Copy', icon: 'copy', k: 'Ctrl C', run: () => copyEls(ids) }, { label: 'Cut', icon: 'cut', k: 'Ctrl X', run: () => { copyEls(ids); removeMany(ids); } },
        { label: 'Duplicate', icon: 'dup', k: 'Ctrl D', run: () => duplicateMany(ids) }, 'sep',
        { head: 'Line up' }, ALIGN_ROW(ids),
        { label: 'Space out across', icon: 'sx', run: () => spaceOut('x', ids), disabled: ids.length < 3 }, { label: 'Space out down', icon: 'sy', run: () => spaceOut('y', ids), disabled: ids.length < 3 }, 'sep',
        { label: lockedAll ? 'Unlock all' : 'Lock all', icon: lockedAll ? 'unlock' : 'lock', k: 'Ctrl ⇧ L', run: () => setLocked(ids, !lockedAll) },
        { label: 'Delete or hide all', icon: 'bin', k: 'Del', danger: true, run: () => removeMany(ids) });
    } else if (ids.length === 1) {
      const el = findEl(ids[0]), L = !!el.locked;
      items.push({ head: elName(el) });
      if (!L && el.type === 'text') items.push({ label: 'Type in it', icon: 'edit', k: 'Enter', run: () => startEdit(findEl(el.id)) });
      if (!L && el.type === 'image') items.push({ label: el.src || S.photos[el.id] ? 'Replace the photo' : 'Add a photo', icon: 'photo', run: () => pickPhoto(el.id) });
      items.push({ label: 'Copy', icon: 'copy', k: 'Ctrl C', run: () => copyEls(ids) });
      if (!L) items.push({ label: 'Cut', icon: 'cut', k: 'Ctrl X', run: () => { copyEls(ids); remove(el.id); } });
      items.push({ label: 'Paste', icon: 'paste', k: 'Ctrl V', run: () => pasteEls() });
      if (!L) items.push({ label: 'Duplicate', icon: 'dup', k: 'Ctrl D', run: () => duplicate(el.id) });
      items.push('sep', { label: 'Copy style', icon: 'brush', k: 'Ctrl Alt C', run: () => copyStyle(el.id) });
      if (!L) items.push({ label: 'Paste style', icon: 'brush', k: 'Ctrl Alt V', run: () => pasteStyle([el.id]), disabled: !styleClip() });
      if (!L) items.push('sep', { label: 'Bring to front', icon: 'up', k: '⇧ ]', run: () => reorder(el.id, 99) }, { label: 'Bring forward', icon: 'up', k: ']', run: () => reorder(el.id, 1) },
        { label: 'Send backward', icon: 'down', k: '[', run: () => reorder(el.id, -1) }, { label: 'Send to back', icon: 'down', k: '⇧ [', run: () => reorder(el.id, -99) }, { head: 'On the page' }, ALIGN_ROW(ids));
      items.push('sep', { label: L ? 'Unlock' : 'Lock in place', icon: L ? 'unlock' : 'lock', k: 'Ctrl ⇧ L', run: () => setLocked(ids, !L) });
      if (!L && !isExtra(el.id) && S.over[el.id]) items.push({ label: 'Undo my changes to it', icon: 'reset', run: () => resetEl(el.id) });
      if (!L) items.push({ label: isExtra(el.id) ? 'Delete' : 'Hide', icon: isExtra(el.id) ? 'bin' : 'eyeoff', k: 'Del', danger: true, run: () => remove(el.id) });
    } else {
      items.push({ label: 'Paste here', icon: 'paste', k: 'Ctrl V', run: () => pasteEls(onPage ? [px, py] : null) },
        { label: 'Select all', icon: 'sel', k: 'Ctrl A', run: selectAll },
        { label: 'Add text here', icon: 'text', run: () => { const d = getDoc(), u = Math.min(d.w, d.h) / 100, pair = SCL.pairById(S.pair); const at = onPage ? [px, py] : [d.w / 2, d.h / 2]; addExtra({ type: 'text', text: 'New text', font: '@head', size: u * 6, wt: pair.headWt, color: '@ink', lh: 1.1, align: 'left', x: at[0] - u * 20, y: at[1] - u * 3, w: u * 40, h: 0 }); startEdit(findEl(sel)); } },
        'sep', { label: 'Ideas for this design', icon: 'spark', k: 'V', run: () => toggleIdeas(true) },
        { label: 'Colours and type', icon: 'palette', run: () => { setTab('design'); openPanelSheet(); } },
        { label: 'Fit the page', icon: 'fit', k: '0', run: fit }, { label: ui.hand ? 'Stop moving the view' : 'Move the view (hand)', icon: 'hand', k: 'H', run: () => setHand(!ui.hand) },
        'sep', { label: 'Undo', icon: 'reset', k: 'Ctrl Z', run: undo, disabled: hi <= 0 },
        { label: 'Download', icon: 'dl', k: 'Ctrl E', run: openExport });
    }
    openMenu(x + (fromTouch ? 14 : 2), y + (fromTouch ? 14 : 2), items, { label: 'Actions', focus: !fromTouch, touch: !!fromTouch });
  }

  /* ---------------- copy, cut, paste, and copy style ---------------- */
  const CLIP_MARK = 'SCLLLT15-STUDIO-ELEMENTS:', CLIP_KEY = 'scllt15-studio-clip', STYLE_KEY = 'scllt15-studio-style';
  function copyEls(ids) {
    const els = ids.map(id => { const e = findEl(id); if (!e) return null; const c = cleanCopy(e); if (e.type === 'text') c.text = textOf(e); delete c.locked; return c; }).filter(Boolean);
    if (!els.length) return;
    const txt = CLIP_MARK + JSON.stringify({ els, assets: usedAssets({ extra: els }) });
    try { localStorage.setItem(CLIP_KEY, txt); } catch (e) { }
    try { navigator.clipboard && navigator.clipboard.writeText(txt).catch(() => { }); } catch (e) { }
    say(els.length > 1 ? `Copied ${els.length} things` : 'Copied');
  }
  function pasteFromText(txt, at) {
    if (!txt || !txt.startsWith(CLIP_MARK)) return false;
    let data; try { data = JSON.parse(txt.slice(CLIP_MARK.length)); } catch (e) { return false; }
    Object.assign(SCL.ASSETS, data.assets || {});
    const els = (data.els || []).map(clone); if (!els.length) return false;
    const bx = Math.min(...els.map(e => e.x)), by = Math.min(...els.map(e => e.y));
    const bw = Math.max(...els.map(e => e.x + e.w)) - bx, bh = Math.max(...els.map(e => e.y + (e.h || 0))) - by;
    let dx = 24, dy = 24; if (at) { dx = at[0] - (bx + bw / 2); dy = at[1] - (by + bh / 2); }
    const d = getDoc(); if (!at && (bx + dx > d.w || by + dy > d.h)) { dx = (d.w - bw) / 2 - bx; dy = (d.h - bh) / 2 - by; }
    addMany(els.map(e => ({ ...e, x: e.x + dx, y: e.y + dy })));
    return true;
  }
  async function pasteEls(at) {
    let txt = null;
    try { if (navigator.clipboard && navigator.clipboard.readText) txt = await navigator.clipboard.readText(); } catch (e) { }
    if (!txt || !txt.startsWith(CLIP_MARK)) { try { txt = localStorage.getItem(CLIP_KEY); } catch (e) { } }
    if (!pasteFromText(txt, at)) say('Nothing to paste yet. Copy something on the page first.');
  }
  const STYLE_PROPS = ['font', 'afont', 'size', 'wt', 'ls', 'lh', 'upper', 'italic', 'color', 'accent', 'accentColor', 'align', 'fill', 'stroke', 'sw', 'dash', 'op', 'radius', 'shadow', 'blend', 'tint', 'colors', 'fg', 'mask', 'shape'];
  const styleClip = () => { try { return JSON.parse(localStorage.getItem(STYLE_KEY)); } catch (e) { return null; } };
  function copyStyle(id) {
    const e = findEl(id); if (!e) return;
    const st = { type: e.type }; for (const k of STYLE_PROPS) if (e[k] !== undefined) st[k] = e[k];
    try { localStorage.setItem(STYLE_KEY, JSON.stringify(st)); } catch (err) { }
    say('Style copied. Pick something else and paste the style (Ctrl+Alt+V).');
  }
  function pasteStyle(ids) {
    const st = styleClip(); if (!st) return say('Copy a style first (Ctrl+Alt+C)');
    let n = 0;
    for (const id of ids) {
      const e = findEl(id); if (!e || e.locked) continue; const p = {};
      const same = e.type === st.type, textish = e.type === 'text';
      for (const k of STYLE_PROPS) { if (st[k] === undefined) continue; if (!same && (k === 'shape' || k === 'mask' || (textish !== (st.type === 'text') && !['op', 'blend'].includes(k)))) continue; p[k] = st[k]; }
      if (!same && st.type === 'text' && e.type !== 'text' && st.color) { if (e.type === 'shape') p.fill = st.color; if (e.type === 'icon') p.color = st.color; if (e.type === 'line') p.stroke = st.color; }
      if (Object.keys(p).length) { setOver(id, p); n++; }
    }
    if (n) { changed(); commit(); placeSel(); renderInspector(); say('Style pasted'); }
  }
  /* ---------------- lock ---------------- */
  function setLocked(ids, on) {
    for (const id of ids) setOver(id, { locked: on ? true : undefined });
    changed(); commit(); placeSel(); renderInspector(); renderQbar(true);
    say(on ? (ids.length > 1 ? 'Locked. They stay put until you unlock them.' : 'Locked. It stays put until you unlock it.') : 'Unlocked');
  }
  /* ---------------- hand tool ---------------- */
  function setHand(on) { ui.hand = !!on; const b = $('#btn-hand'); b.setAttribute('aria-pressed', String(ui.hand)); wrapEl.classList.toggle('grab', ui.hand); if (on) say('Drag to move around. Press H again to go back to picking.'); }
  $('#btn-hand').addEventListener('click', () => setHand(!ui.hand));
  $('#btn-hand').innerHTML = MI.hand; $('#btn-hand').title = 'Move the view (H). Space+drag works too.';

  /* ---------------- history list ---------------- */
  const ago = t => { const s1 = Math.round((Date.now() - t) / 1000); return s1 < 10 ? 'now' : s1 < 60 ? s1 + 's ago' : s1 < 3600 ? Math.round(s1 / 60) + ' min ago' : new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
  function openHistory(anchor) {
    const r = anchor.getBoundingClientRect(), items = [{ head: 'Steps in this design' }];
    const from = Math.max(0, hist.length - 40);
    for (let i = hist.length - 1; i >= from; i--) {
      const lab = (histT[i] || {}).label || (i ? 'Change' : 'Started');
      items.push({ label: lab, time: histT[i] ? ago(histT[i].t) : '', cls: i === hi ? 'now' : i > hi ? 'future' : '', run: () => { if (i === hi) return; hi = i; S = JSON.parse(hist[hi]); afterJump(); } });
    }
    if (from > 0) items.push({ head: `${from} older steps are kept too. Undo reaches them.` });
    items.push('sep', { label: 'Saved versions…', icon: 'clock', run: () => openVersions(anchor) });
    openMenu(r.left, r.bottom + 6, items, { label: 'History' });
  }
  $('#btn-hist').addEventListener('click', ev => openHistory(ev.currentTarget));

  /* ---------------- saved versions: a copy every ten minutes or so, and every time you press Save ---------------- */
  function keepVersion(force) {
    const v = design.versions || (design.versions = []), last = v[0], now = Date.now(), st = JSON.stringify(S);
    if (last && last.state === st) return false;
    if (!force && last && now - last.t < 10 * 60 * 1000) return false;
    let thumb = null; try { thumb = SCL.toCanvas(getDoc(), { width: 160 }).toDataURL('image/jpeg', 0.75); } catch (e) { }
    v.unshift({ t: now, state: st, thumb }); if (v.length > 10) v.length = 10; return true;
  }
  function openVersions(anchor) {
    const v = design.versions || [], r = anchor.getBoundingClientRect();
    const items = [{ head: v.length ? 'Saved versions of this design' : 'No saved versions yet' }];
    if (!v.length) items.push({ node: h('p.hint', { style: { padding: '4px 10px 10px', margin: 0, maxWidth: '260px' } }, 'The studio keeps a version about every ten minutes while you work, and one each time you press Save.') });
    for (const x of v) items.push({ node: h('button.mi.ver', { role: 'menuitem', onclick: () => { closeMenu(); S = upgrade(JSON.parse(x.state)); sel = null; changed(true); commit(); syncTop(); renderPanel(); renderInspector(); ideasStale(); fit(); say('Version opened. Undo goes back.'); } },
      x.thumb ? h('img', { src: x.thumb, alt: '' }) : null, h('span.lb', new Date(x.t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })), h('time', ago(x.t))) });
    items.push('sep', { label: 'Keep a version now', icon: 'save', run: () => { touched = true; keepVersion(true); saveNow(true); } });
    openMenu(Math.min(r.left, innerWidth - 300), r.bottom + 6, items, { label: 'Versions' });
  }

  /* ---------------- the ⋯ menu: what the top bar hides on smaller screens ---------------- */
  function openMore(anchor) {
    const r = anchor.getBoundingClientRect(), f = SCL.FORMATS[S.fmt];
    const langSeg = h('div.seg', [['en', 'English'], ['ar', 'العربية'], ['bi', 'Both']].map(([v, l]) => h('button.btn.sm' + (S.lang === v ? '.on' : ''), { onclick: () => { closeMenu(); setLang(v); } }, l)));
    openMenu(r.right, r.bottom + 6, [
      { label: 'New design', icon: 'plus', k: 'N', run: () => openStart() },
      { label: 'Search everything', icon: 'search', k: 'Ctrl K', run: openPalette },
      { label: 'Size: ' + f.label, icon: 'size', run: () => openPalette('size ') },
      { head: 'Language' }, { node: langSeg }, 'sep',
      { label: 'Check the design', icon: 'check', k: 'C', run: openCheck },
      { label: 'History', icon: 'clock', run: () => openHistory(anchor) },
      { label: 'Saved versions', icon: 'clock', run: () => openVersions(anchor) },
      { label: 'Save', icon: 'save', k: 'Ctrl S', run: () => { touched = true; keepVersion(true); saveNow(true); } },
      'sep',
      { label: document.documentElement.dataset.ui === 'light' ? 'Dark mode' : 'Light mode', icon: document.documentElement.dataset.ui === 'light' ? 'moon' : 'sun', k: '⇧ L', run: toggleMode },
      { label: 'Shortcuts and help', icon: 'help', k: '?', run: openHelp }
    ], { alignRight: true, label: 'More' });
  }
  $('#btn-more').addEventListener('click', ev => openMore(ev.currentTarget));

  /* ---------------- typing straight onto the page ---------------- */
  function startEdit(e) {
    const d = getDoc(), z = ui.zoom, key = SCL.fontKey(d, e.font), F = SCL.FONTS[key] || SCL.FONTS.readex;
    const A = SCL.FONTS[SCL.fontKey(d, e.afont || '@ar')] || SCL.FONTS.readex;
    const ta = h('textarea.text-edit', { spellcheck: true, dir: 'auto' });
    ta.value = textOf(e);
    Object.assign(ta.style, {
      left: e.x * z + 'px', top: e.y * z + 'px', width: e.w * z + 'px', minHeight: Math.max(e.h, e.size * (e.lh || 1.2)) * z + 'px',
      fontFamily: `"${F.fam}", "${A.fam}", sans-serif`, fontSize: e.size * z + 'px', fontWeight: e.wt || 400, lineHeight: e.lh || 1.2,
      letterSpacing: (e.ls || 0) / 1000 + 'em', color: SCL.col(d, e.color || '@ink'), textAlign: e.align || 'left', textTransform: e.upper ? 'uppercase' : 'none',
      fontStyle: e.it ? 'italic' : 'normal', transform: e.rot ? `rotate(${e.rot}deg)` : '', transformOrigin: 'center'
    });
    const grow = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Escape' || (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey))) { ev.preventDefault(); finishEdit(); } });
    ta.addEventListener('blur', () => finishEdit());
    editing = e.id; ta._el = e; $('#board').append(ta); requestRender(); grow(); ta.focus(); ta.select();
  }
  function finishEdit() {
    const ta = $('.text-edit'); if (!ta || !editing) return;
    const e = ta._el, v = ta.value; editing = null; ta.remove();
    if (v !== textOf(e)) { setText(e, v); commit(); guide('words'); }
    changed(); renderInspector(); if (tab === 'text') renderPanel();
  }

  /* ---------------- keyboard ---------------- */
  window.addEventListener('keydown', ev => {
    const t = ev.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    const mod = ev.ctrlKey || ev.metaKey;
    if (mod && ev.key.toLowerCase() === 's') { ev.preventDefault(); touched = true; keepVersion(true); saveNow(true); return; }
    if (typing) return;
    if (mod && ev.key.toLowerCase() === 'z') { ev.preventDefault(); ev.shiftKey ? redo() : undo(); return; }
    if (mod && ev.key.toLowerCase() === 'y') { ev.preventDefault(); redo(); return; }
    if (mod && ev.key.toLowerCase() === 'd') { ev.preventDefault(); if (sel) duplicate(sel); return; }
    if (ev.key === 'Escape') { select(null); return; }
    if (ev.key === '0' && !mod) { fit(); return; }
    if ((ev.key === '+' || ev.key === '=') && !mod) { zoomBy(1.2); return; }
    if (ev.key === '-' && !mod) { zoomBy(1 / 1.2); return; }
    if (ev.key.toLowerCase() === 'v' && !mod) { if (ev.shiftKey) { if (!ID.open) toggleIdeas(true); shuffleIdeas(); } else toggleIdeas(); return; }
    if (!sel) return;
    const e = findEl(sel); if (!e) return;
    if (e.locked && /^(Delete|Backspace|Arrow\w+|\[|\])$/.test(ev.key)) { ev.preventDefault(); say('It is locked. Unlock it first (Ctrl+Shift+L).'); return; }
    if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); remove(sel); return; }
    if (ev.key === 'Enter' && e.type === 'text') { ev.preventDefault(); startEdit(e); return; }
    if (ev.key === ']' ) { reorder(sel, ev.shiftKey ? 99 : 1); return; }
    if (ev.key === '[' ) { reorder(sel, ev.shiftKey ? -99 : -1); return; }
    const step = ev.shiftKey ? 10 : 1, mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
    if (mv) { ev.preventDefault(); setOver(sel, { x: e.x + mv[0], y: e.y + mv[1] }); placeSel(); commitSoon(); }
  });

  /* ---------------- element actions ---------------- */
  function cleanCopy(e) { const c = {}; for (const k in e) if (!k.startsWith('_') && !['bind', 'bindAr', 'empty', 'bleed'].includes(k)) c[k] = e[k]; return c; }
  function addExtra(el, keepSel) {
    el.id = 'x' + uid(); S.extra = [...(S.extra || []), el];
    if (S.order && S.order.length) S.order.push(el.id);
    changed(); commit(); if (!keepSel) select(el.id); renderLayersIfShown(); return el;
  }
  function duplicate(id) {
    const e = findEl(id); if (!e) return;
    const c = cleanCopy(e); if (e.type === 'text') c.text = textOf(e);
    c.x += 24; c.y += 24; addExtra(c);
  }
  function remove(id) {
    { const e0 = findEl(id); if (e0 && e0.locked) return say('It is locked. Unlock it first (Ctrl+Shift+L).'); }
    if (isExtra(id)) { S.extra = S.extra.filter(e => e.id !== id); delete S.over[id]; if (S.order) S.order = S.order.filter(i => i !== id); }
    else setOver(id, { hidden: true });
    if (sel === id) sel = null; changed(); commit(); placeSel(); renderInspector();
  }
  function reorder(id, dir) {
    const ids = getDoc().els.map(e => e.id); const i = ids.indexOf(id); if (i < 0) return;
    ids.splice(i, 1); const j = clamp(i + dir, 0, ids.length); ids.splice(j, 0, id);
    S.order = ids; changed(); commit(); renderInspector();
  }
  function resetEl(id) { delete S.over[id]; changed(); commit(); renderInspector(); }

  /* ---------------- template, size, language ---------------- */
  function useTemplate(id) {
    if (editing) finishEdit();
    S = SCL.defaultState(id, S); sel = null; changed(true); commit(); syncTop(); if (ui.fit) fit(); renderPanel(); renderInspector(); ideasStale(); updateHint(); guide('layout');
  }
  function changeFormat(id) {
    const a = SCL.FORMATS[S.fmt], b = SCL.FORMATS[id]; if (!b || a === b) return;
    S = withFormat(S, id); sel = null; changed(true); commit(); fit(); renderInspector(); ideasStale(); syncTop();
  }
  /* a copy of a state at another size: the template re-lays itself; moved elements go back to their place,
     added elements are scaled and moved in proportion */
  function withFormat(st, id) {
    const a = SCL.FORMATS[st.fmt] || SCL.FORMATS.ig45, b = SCL.FORMATS[id]; const n = clone(st); n.fmt = id;
    const sx = b.w / a.w, sy = b.h / a.h, sm = Math.min(sx, sy), pos = ['x', 'y', 'w', 'h', 'rot', 'size'];
    const extraIds = new Set((n.extra || []).map(e => e.id));
    n.extra = (n.extra || []).map(e => {
      const o = n.over[e.id] || {}; const m = { ...e, ...o };
      for (const k of pos) delete (n.over[e.id] || {})[k];
      const cx = (m.x + m.w / 2) * sx, cy = (m.y + (m.h || 0) / 2) * sy, w = m.w * sm, hh = (m.h || 0) * sm;
      return { ...m, x: cx - w / 2, y: cy - hh / 2, w, h: hh, size: m.size ? m.size * sm : m.size };
    });
    for (const [k, o] of Object.entries(n.over)) { if (!extraIds.has(k)) for (const p of pos) delete o[p]; if (!Object.keys(o).length) delete n.over[k]; }
    return n;
  }
  function syncTop() {
    const t = SCL.tplById(S.tpl), cat = SCL.CATEGORIES.find(c => c.id === t.cat), sel_ = $('#fmt');
    sel_.innerHTML = '';
    const sug = h('optgroup', { label: 'Made for ' + cat.label.toLowerCase() });
    cat.fmts.forEach(f => sug.append(h('option', { value: f }, SCL.FORMATS[f].label)));
    sel_.append(sug);
    const groups = {};
    for (const f of Object.values(SCL.FORMATS)) { if (cat.fmts.includes(f.id)) continue; (groups[f.group] = groups[f.group] || h('optgroup', { label: f.group })).append(h('option', { value: f.id }, f.label)); }
    Object.values(groups).forEach(g => sel_.append(g));
    sel_.value = S.fmt;
    document.querySelectorAll('#lang button').forEach(b => b.classList.toggle('on', b.dataset.v === S.lang));
  }
  $('#fmt').addEventListener('change', e => changeFormat(e.target.value));
  document.querySelectorAll('#lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.v)));

  /* ---------------- left panel ---------------- */
  document.querySelectorAll('#rail button').forEach(b => b.addEventListener('click', () => {
    const a = appEl(), same = tab === b.dataset.tab;
    if (small()) { if (same && a.classList.contains('panel-open')) { a.classList.remove('panel-open'); return; } }
    else if (same) { a.classList.toggle('nopanel'); requestAnimationFrame(() => { if (ui.fit) fit(); }); return; }
    else if (a.classList.contains('nopanel')) { a.classList.remove('nopanel'); requestAnimationFrame(() => { if (ui.fit) fit(); }); }
    setTab(b.dataset.tab); openPanelSheet();
  }));
  /* the panel keeps its scroll place when it redraws the same tab, so a click never throws you back to the top */
  let panelTab = null;
  function renderPanel() {
    const p = $('#panel'), keep = panelTab === tab ? p.scrollTop : 0; p.innerHTML = '';
    if (small()) p.append(sheetClose('panel'));
    ({ templates: panelTemplates, design: panelDesign, text: panelText, elements: panelElements, brand: panelBrand, photos: panelPhotos, batch: panelBatch, saved: panelSaved })[tab](p);
    panelTab = tab; p.scrollTop = keep;
  }
  function renderLayersIfShown() { if (!sel) renderInspector(); }

  /* Templates: every layout, drawn with your words */
  const thumbCache = new Map(); let thumbsSig = null, thumbQueue = [], thumbBusy = false;
  const ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';
  function thumbState(t) {
    const st = SCL.defaultState(t.id, S); st.fmt = SCL.CATEGORIES.find(c => c.id === t.cat).fmts[0]; return st;
  }
  function panelTemplates(p) {
    p.append(h('h2', 'Templates'), h('p.lede', `${SCL.TEMPLATES.length} layouts in ${SCL.CATEGORIES.length} kinds. Each one is drawn with your words.`));
    const s = h('input.inp', { type: 'search', placeholder: 'Search: badge, countdown, certificate…', value: query, oninput: e => { query = e.target.value; list(); } });
    p.append(h('div.search', { html: ICON_SVG }, s));
    const chips = h('div.chips');
    const mk = (id, label) => h('button.chip' + (catFilter === id ? '.on' : ''), { onclick: () => { catFilter = id; renderPanel(); } }, label);
    chips.append(mk('all', 'All'), ...SCL.CATEGORIES.map(c => mk(c.id, c.label)));
    p.append(chips);
    const box = h('div'); p.append(box);
    const sig = JSON.stringify([S.content, S.lang, S.photos, S.keepStyle ? [S.theme, S.pair, S.art, S.arFont, S.artP] : 0, S.seed, S.opt]);
    if (sig !== thumbsSig) { thumbCache.clear(); thumbsSig = sig; }
    function list() {
      box.innerHTML = ''; thumbQueue = [];
      const q = query.trim().toLowerCase();
      for (const c of SCL.CATEGORIES) {
        if (catFilter !== 'all' && c.id !== catFilter) continue;
        const ts = SCL.TEMPLATES.filter(t => t.cat === c.id && (!q || (t.name + ' ' + c.label + ' ' + c.id).toLowerCase().includes(q)));
        if (!ts.length) continue;
        const f = SCL.FORMATS[c.fmts[0]];
        box.append(h('div.cat-head', h('b', c.label), h('span', ts.length + (ts.length === 1 ? ' layout' : ' layouts'))));
        const g = h('div.grid'); box.append(g);
        for (const t of ts) {
          const cv = h('canvas');
          const tile = h('button.tile.thumb' + (t.id === S.tpl ? '.on' : ''), { style: { '--ar': `${f.w}/${f.h}` }, title: `${c.label}: ${t.name}`, onclick: () => useTemplate(t.id) }, cv, h('span.cap', t.name));
          g.append(tile); tile._t = t; tile._cv = cv; io.observe(tile);
        }
      }
      if (!box.children.length) box.append(h('p.lede', 'No layout matches that. Try “poster”, “badge” or “slide”.'));
    }
    list();
  }
  const io = new IntersectionObserver(ents => { for (const en of ents) if (en.isIntersecting) { io.unobserve(en.target); thumbQueue.push(en.target); } pumpThumbs(); }, { root: null, rootMargin: '300px' });
  function pumpThumbs() {
    if (thumbBusy || !thumbQueue.length) return; thumbBusy = true;
    const step = () => {
      const t0 = performance.now();
      while (thumbQueue.length && performance.now() - t0 < 24) {
        const tile = thumbQueue.shift(); if (!tile.isConnected) continue;
        let src = thumbCache.get(tile._t.id);
        if (!src) { try { src = SCL.toCanvas(SCL.build(thumbState(tile._t)), { width: 300 }); thumbCache.set(tile._t.id, src); } catch (e) { console.warn(e); continue; } }
        const cv = tile._cv; cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0);
      }
      if (thumbQueue.length) setTimeout(step, 0); else thumbBusy = false;
    };
    step();
  }

  /* Style: colours, type, artwork */
  function panelDesign(p) {
    p.append(h('h2', 'Style'), h('p.lede', 'Colours, type and the artwork behind the words.'));
    p.append(toggle('Keep this style when I pick another template', S.keepStyle, v => { S.keepStyle = v; commit(); thumbsSig = null; }));
    p.append(h('h3', 'Colours'));
    const g = h('div.grid.g4');
    for (const t of SCL.THEMES) {
      const sw = h('button.swatch' + (!S.palette && S.theme === t.id ? '.on' : ''), { title: t.name, onclick: () => setTheme(t.id) },
        h('i', { style: { background: t.bg } }), h('i', { style: { background: t.acc } }), h('i', { style: { background: t.m2 } }), h('i', { style: { background: t.ink } }));
      g.append(h('div', sw, h('div.swatch-name', t.name)));
    }
    p.append(g);
    if (S.palette) p.append(h('div.note', { style: { marginTop: '10px' } }, h('b', 'Your colours: '), S.palette.name + ', made by Ideas from the brand colours. Pick a set above to go back to the standard ones.'));
    p.append(h('h3', 'Type'));
    for (const pr of SCL.PAIRS) {
      const F = SCL.FONTS[pr.head], B = SCL.FONTS[pr.body];
      p.append(h('button.pair' + (S.pair === pr.id ? '.on' : ''), { onclick: () => { S.pair = pr.id; changed(); commit(); renderPanel(); ideasStale(); } },
        h('span.hd', { style: { fontFamily: `"${F.fam}"`, fontWeight: pr.headWt, letterSpacing: (pr.headLs || 0) / 1000 + 'em', textTransform: pr.headUpper ? 'uppercase' : 'none' } }, 'Where ideas become language'),
        h('span.bd', pr.name.split(':')[0] + ' · ' + F.label + (B !== F ? ' with ' + B.label : ''))));
    }
    const arSel = h('select.grow', { onchange: e => { S.arFont = e.target.value || null; changed(); commit(); } },
      h('option', { value: '' }, 'Match the type pairing (' + SCL.FONTS[SCL.pairById(S.pair).ar].label + ')'),
      SCL.AR_FONTS.map(k => h('option', { value: k, selected: S.arFont === k }, SCL.FONTS[k].label)));
    p.append(h('h3', 'Arabic type'), h('div.row', arSel));
    const sample = h('div', { dir: 'rtl', style: { fontFamily: `"${SCL.FONTS[S.arFont || SCL.pairById(S.pair).ar].fam}"`, fontSize: '22px', color: 'var(--ink2)', margin: '2px 0 4px' } }, 'حيث تصبح الأفكار لغة');
    p.append(sample);

    p.append(h('h3', 'Artwork', h('button.btn.ghost.sm', { onclick: () => { S.seed = (S.seed || 1) + 1; changed(); commit(); renderPanel(); } }, 'New pattern')));
    const ag = h('div.grid.g3');
    const kinds = SCL.art.kinds.filter(k => !k.id.startsWith('_'));
    const th = curTheme(), pair = SCL.pairById(S.pair);
    for (const k of kinds) {
      const cv = h('canvas');
      ag.append(h('div', h('button.tile' + (S.art === k.id ? '.on' : ''), { style: { aspectRatio: '1' }, title: k.label, onclick: () => { S.art = k.id; changed(); commit(); renderPanel(); } }, cv), h('div.swatch-name', k.label)));
      requestAnimationFrame(() => { try { const d = { w: 240, h: 240, theme: th, pair, bg: '@bg', els: [{ id: 'a', type: 'art', kind: k.id, seed: (S.seed || 1) * 31, x: 0, y: 0, w: 240, h: 240, p: { ...(S.artP || {}) }, op: 1 }] }; const src = SCL.toCanvas(d, { width: 160 }); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); } catch (e) { } });
    }
    p.append(ag);
    const ap = S.artP || {};
    const sl = (label, key, min, max, step, def) => slider(label, ap[key] ?? def, min, max, step, v => { S.artP = { ...(S.artP || {}), [key]: v }; changed(); commitSoon(); });
    p.append(h('h3', 'Artwork settings', h('button.btn.ghost.sm', { onclick: () => { S.artP = {}; S.artOp = undefined; changed(); commit(); renderPanel(); } }, 'Reset')));
    p.append(sl('Amount', 'density', 0.05, 1, 0.01, 0.5), sl('Scale', 'scale', 0.4, 2.5, 0.01, 1), sl('Line weight', 'weight', 0.3, 3, 0.01, 1), sl('Centre across', 'fx', 0, 1, 0.01, 0.5), sl('Centre down', 'fy', 0, 1, 0.01, 0.5));
    p.append(slider('Strength', S.artOp ?? 1, 0, 1, 0.01, v => { S.artOp = v; changed(); commitSoon(); }));
    p.append(slider('Paper grain', S.grain || 0, 0, 1, 0.01, v => { S.grain = v; changed(); commitSoon(); }));
  }
  function slider(label, val, min, max, step, on) {
    const out = h('span', { style: { color: 'var(--ink3)', fontSize: '11px', width: '34px', textAlign: 'right' } }, fmtNum(val));
    const r = h('input.grow', { type: 'range', min, max, step, value: val, oninput: e => { out.textContent = fmtNum(+e.target.value); on(+e.target.value); } });
    return h('div.row', h('label', label), r, out);
  }
  const fmtNum = v => Math.abs(v) >= 10 ? String(Math.round(v)) : (Math.round(v * 100) / 100).toString();
  function toggle(label, val, on) { const i = h('input', { type: 'checkbox', checked: !!val, onchange: e => on(e.target.checked) }); return h('label.toggle', h('span', label), i); }

  /* Words: the template's fields */
  function panelText(p) {
    const t = SCL.tplById(S.tpl);
    p.append(h('h2', 'Words'), h('p.lede', 'Change the words here or double-click them on the page. Words in *stars* turn italic.'));
    const fields = SCL.fieldsOf(S);
    const langs = S.lang === 'bi' ? ['en', 'ar'] : [S.lang];
    for (const k of fields) {
      const f = FL[k];
      for (const L of langs) {
        if (L === 'ar' && f.ar === undefined && S.lang === 'bi') continue;
        const ar = L === 'ar' && f.ar !== undefined, key = ar ? k + 'Ar' : k;
        const val = SCL.fieldValue(S, k, ar);
        const set = v => { S.content[key] = v; changed(); commitSoon(); guide('words'); };
        let input;
        if (f.type === 'select') input = h('select.inp', { onchange: e => { set(e.target.value); commit(); } }, f.opts.map(([v, l]) => h('option', { value: v, selected: String(val) === v }, l)));
        else if (f.area) input = h('textarea', { rows: k === 'rows' || k === 'list' ? 7 : 3, dir: ar ? 'rtl' : 'auto', oninput: e => set(e.target.value) });
        else input = h('input.inp', { dir: ar ? 'rtl' : 'auto', oninput: e => set(e.target.value) });
        if (f.type !== 'select') input.value = val ?? '';
        const reset = S.content[key] !== undefined ? h('button', { title: 'Back to the original words', onclick: () => { delete S.content[key]; changed(); commit(); renderPanel(); } }, 'Reset') : null;
        p.append(h('div.fld', h('label', h('span', f.label + (S.lang === 'bi' ? (ar ? ' · Arabic' : ' · English') : '')), reset), input, f.hint && L === langs[0] ? h('div.hint', f.hint) : null));
      }
    }
    if (S.lang !== 'en') p.append(h('div.note', h('b', 'Please check the Arabic. '), 'The Arabic wording beyond the department and university names is a first draft written for the studio.'));
    if (t.cat === 'programme') p.append(h('div.note', { style: { marginTop: '10px' } }, 'The rows are placeholders. Paste the real programme as Time | Session | Room, one line each, straight from Excel.'));
  }

  /* Elements: add things to the page */
  function centreBox(w, hh) { const d = getDoc(); return { x: (d.w - w) / 2, y: (d.h - hh) / 2, w, h: hh }; }
  function panelElements(p) {
    const d = getDoc(), u = Math.min(d.w, d.h) / 100, pair = SCL.pairById(S.pair);
    p.append(h('h2', 'Add'), h('p.lede', 'Click anything to add it to the middle of the page, then drag it into place.'));
    p.append(h('h3', 'Text'));
    const T = (label, o, css) => h('button.add-text', { style: css, onclick: () => addExtra({ type: 'text', color: '@ink', lh: 1.15, align: 'left', ...centreBox(d.w * 0.7, 0), ...o }) }, label);
    p.append(
      T('Add a heading', { text: 'A heading', font: '@head', size: u * 8, wt: pair.headWt, ls: pair.headLs, upper: pair.headUpper, lh: 1.05 }, { fontFamily: `"${SCL.FONTS[pair.head].fam}"`, fontSize: '22px', fontWeight: pair.headWt }),
      T('Add a subheading', { text: 'A *subheading*', font: '@body', size: u * 4.2 }, { fontFamily: `"${SCL.FONTS[pair.body].fam}"`, fontSize: '16px' }),
      T('Add a paragraph', { text: 'A paragraph of text. Double-click to type.', font: '@body', size: u * 2.6, lh: 1.4, w: d.w * 0.5, x: d.w * 0.25 }, { fontSize: '13px', color: 'var(--ink2)' }),
      T('ADD A SMALL LABEL', { text: 'A small label', font: '@label', size: u * 2.2, wt: 500, ls: 80, upper: true, color: '@ink2' }, { fontSize: '11px', letterSpacing: '.12em' }),
      T('أضف عنوانًا عربيًا', { text: 'عنوان عربي', font: '@ar', afont: '@ar', size: u * 7, align: 'right', lh: 1.4 }, { fontFamily: `"${SCL.FONTS[S.arFont || pair.ar].fam}"`, fontSize: '20px', textAlign: 'right' }),
      T('SCLLLT15 wordmark', { text: 'SCLLLT*15*', font: '@label', size: u * 6, wt: 600, ls: 40, accent: pair.accent, accentColor: '@acc', w: u * 40, x: (d.w - u * 40) / 2 }, { fontWeight: 600, letterSpacing: '.06em' })
    );
    p.append(h('h3', 'QR code and logos'));
    p.append(h('div.grid.g4', shapeBtn('QR code', { type: 'qr', data: 'SCLLLT15', fg: '@ink', quiet: 0 }, () => { const s = u * 22; addExtra({ type: 'qr', data: SCL.fieldValue(S, 'link') || 'https://', fg: '@ink', quiet: 1, ...centreBox(s, s) }); }),
      h('button.ico-btn.txt', { title: 'Logos, lockups and ornaments', onclick: () => { setTab('brand'); openPanelSheet(); } }, 'Logos and ornaments in Brand ›')));
    p.append(h('h3', 'Shapes and lines'));
    const g1 = h('div.grid.g4');
    const shapes = [['rect', 'Rectangle'], ['ellipse', 'Circle'], ['arch', 'Arch'], ['pill', 'Pill'], ['diamond', 'Diamond'], ['star8', 'Eight-point star'], ['quarter', 'Quarter circle'], ['half', 'Half circle'], ['tri', 'Triangle']];
    for (const [s, l] of shapes) g1.append(shapeBtn(l, { type: 'shape', shape: s, fill: '@acc' }, () => { const z = u * 20; addExtra({ type: 'shape', shape: s, fill: s === 'rect' ? '@bg2' : '@acc', ...centreBox(s === 'pill' ? z * 2 : z, s === 'arch' ? z * 1.3 : z) }); }));
    g1.append(shapeBtn('Outline box', { type: 'shape', shape: 'rect', stroke: '@acc', sw: 4 }, () => addExtra({ type: 'shape', shape: 'rect', stroke: '@acc', sw: Math.max(2, u * 0.3), ...centreBox(u * 40, u * 26) })));
    g1.append(shapeBtn('Hairline', { type: 'line', stroke: '@ink', sw: 3 }, () => addExtra({ type: 'line', stroke: '@line', sw: Math.max(1.5, u * 0.2), ...centreBox(d.w * 0.5, u * 2) })));
    g1.append(shapeBtn('Dashed line', { type: 'line', stroke: '@ink', sw: 3, dash: [8, 6] }, () => addExtra({ type: 'line', stroke: '@ink2', sw: Math.max(1.5, u * 0.25), dash: [u * 1.2, u * 1], ...centreBox(d.w * 0.5, u * 2) })));
    p.append(g1);
    p.append(h('h3', 'Icons'));
    const g2 = h('div.grid.g4');
    for (const k of Object.keys(SCL.ICONS)) g2.append(shapeBtn(k, { type: 'icon', icon: k, color: '@ink', sw: 1.6 }, () => { const s = u * 12; addExtra({ type: 'icon', icon: k, color: '@acc', sw: 1.6, ...centreBox(s, s) }); }));
    p.append(g2);
    p.append(h('h3', 'Photo frames and artwork'));
    const g3 = h('div.grid.g4');
    for (const [m, l] of [['rect', 'Photo, square corners'], ['circle', 'Photo, round'], ['arch', 'Photo, arch']]) g3.append(shapeBtn(l, { type: 'shape', shape: m === 'circle' ? 'ellipse' : m, fill: '@line' }, () => { const z = u * 30; const e = addExtra({ type: 'image', src: null, mask: m, label: 'Add a photo', ...centreBox(z, m === 'arch' ? z * 1.25 : z) }); pickPhoto(e.id); }));
    g3.append(shapeBtn('Artwork block', { type: 'art', kind: S.art, p: {}, seed: 31, op: 1 }, () => { const z = u * 36; addExtra({ type: 'art', kind: S.art, seed: (S.seed || 1) * 31 + 7, p: { ...(S.artP || {}) }, op: 1, ...centreBox(z, z) }); }));
    g3.append(shapeBtn('Artwork circle', { type: 'art', kind: S.art, p: {}, seed: 31, op: 1, mask: 'circle' }, () => { const z = u * 36; addExtra({ type: 'art', kind: S.art, seed: (S.seed || 1) * 31 + 9, p: { ...(S.artP || {}) }, op: 1, mask: 'circle', ...centreBox(z, z) }); }));
    p.append(g3);
  }
  /* Brand: logos, lockups, ornaments, colours, fonts and the files themselves.
     Click a tile to add it to the middle of the page, or drag it onto the page. */
  const MARK_PIECES = [
    { d: 'M0,0 A166,166 0 0 1 166,166 L0,166 Z', vw: 166, vh: 166, x: 16, y: 91, fill: '@m1' },
    { d: 'M0,0 L82,0 A82,83 0 0 1 0,83 Z', vw: 82, vh: 83, x: 100, y: 257, fill: '@m2' },
    { d: 'M0,74 L81,0 L160,74 Q96,133 72,196 Q60,123 0,74 Z', vw: 160, vh: 196, x: 108, y: 16, fill: '@m3' }
  ];
  function starPath(cx, cy, R, r) { let d = ''; for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + q * Math.cos(a)).toFixed(2) + ',' + (cy + q * Math.sin(a)).toFixed(2); } return d + 'Z'; }
  function polyPath(cx, cy, R, n, rot) { let d = ''; for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; d += (i ? 'L' : 'M') + (cx + R * Math.cos(a)).toFixed(2) + ',' + (cy + R * Math.sin(a)).toFixed(2); } return d + 'Z'; }
  // a zellige medallion: an eight-point star with a star cut out of it and an octagon ring, drawn as one shape
  const ZELLIGE = starPath(50, 50, 50, 37) + polyPath(50, 50, 33, 8, Math.PI / 8) + starPath(50, 50, 27, 20) + polyPath(50, 50, 10, 8, Math.PI / 8);
  const DEPT_AR = 'قسم اللغة الإنجليزية والترجمة';
  /* each item: name, what it is for, and a builder that returns elements laid out from (0,0) at unit u */
  const BRAND_ITEMS = {
    logos: [
      ['SCLLLT15 mark', u => [{ type: 'mark', x: 0, y: 0, w: u * 23.4, h: u * 28.3 }]],
      ['Mark in gold', u => [{ type: 'mark', colors: ['#E3C766', '#C9A227', '#8C6E14'], x: 0, y: 0, w: u * 23.4, h: u * 28.3 }]],
      ['Mark, one colour', u => [{ type: 'mark', colors: ['@ink', '@ink', '@ink'], x: 0, y: 0, w: u * 23.4, h: u * 28.3 }]],
      ['Mark, outline', u => [{ type: 'mark', outline: true, sw: 3, x: 0, y: 0, w: u * 23.4, h: u * 28.3 }]],
      ['Mark in three pieces', u => MARK_PIECES.map(p => ({ type: 'path', d: p.d, vw: p.vw, vh: p.vh, fill: p.fill, x: p.x * u * 0.085, y: p.y * u * 0.085, w: p.vw * u * 0.085, h: p.vh * u * 0.085 }))],
      ['Lockup, side by side', u => [{ type: 'mark', x: 0, y: 0, w: u * 13.2, h: u * 16 },
        { type: 'text', text: 'SCLLLT*15*', font: '@label', size: u * 6.4, wt: 600, ls: 30, accent: 'color', accentColor: '@acc', color: '@ink', x: u * 16, y: u * 2, w: u * 46, h: 0, lh: 1 },
        { type: 'text', text: 'Department of English and Translation', font: '@body', size: u * 2.1, color: '@ink2', x: u * 16.3, y: u * 10.6, w: u * 46, h: 0, lh: 1.25 }]],
      ['Lockup, stacked', u => [{ type: 'mark', x: u * 13, y: 0, w: u * 18, h: u * 21.8 },
        { type: 'text', text: 'SCLLLT*15*', font: '@label', size: u * 6, wt: 600, ls: 30, accent: 'color', accentColor: '@acc', color: '@ink', align: 'center', x: 0, y: u * 24.5, w: u * 44, h: 0, lh: 1 },
        { type: 'text', text: 'Where ideas become language.', font: '@body', size: u * 2.1, color: '@ink2', align: 'center', x: 0, y: u * 32.4, w: u * 44, h: 0, lh: 1.2 }]],
      ['SQU crest', u => [{ type: 'crest', x: 0, y: 0, w: u * 16, h: u * 20 }]],
      ['SQU crest, one colour', u => [{ type: 'crest', tint: '@ink', x: 0, y: 0, w: u * 16, h: u * 20 }]],
      ['SQU lockup', u => [{ type: 'crest', x: 0, y: 0, w: u * 12, h: u * 15 },
        { type: 'text', text: 'جامعة السلطان قابوس', font: '@ar', afont: '@ar', size: u * 3.2, color: '@ink', x: u * 14.5, y: u * 2.4, w: u * 44, h: 0, lh: 1.35, align: 'left' },
        { type: 'text', text: 'Sultan Qaboos University', font: '@body', size: u * 2.5, wt: 500, color: '@ink', x: u * 14.5, y: u * 8.6, w: u * 44, h: 0, lh: 1.2 }]],
      ['Department lockup', u => [{ type: 'crest', x: 0, y: 0, w: u * 12, h: u * 15 },
        { type: 'shape', shape: 'rect', fill: '@line', x: u * 14, y: u * 1, w: Math.max(1, u * 0.18), h: u * 13 },
        { type: 'text', text: DEPT_AR, font: '@ar', afont: '@ar', size: u * 2.8, color: '@ink', x: u * 16, y: u * 1.6, w: u * 40, h: 0, lh: 1.35, align: 'left' },
        { type: 'text', text: 'Department of English and Translation', font: '@body', size: u * 2.3, wt: 500, color: '@ink', x: u * 16, y: u * 6.6, w: u * 40, h: 0, lh: 1.2 },
        { type: 'text', text: 'College of Arts and Social Sciences', font: '@body', size: u * 1.8, color: '@ink2', x: u * 16, y: u * 10.2, w: u * 40, h: 0, lh: 1.2 }]],
      ['SQU and SCLLLT15 together', u => [{ type: 'crest', x: 0, y: 0, w: u * 13, h: u * 16.3 },
        { type: 'shape', shape: 'rect', fill: '@line', x: u * 16, y: u * 1.5, w: Math.max(1, u * 0.18), h: u * 13.3 },
        { type: 'mark', x: u * 19, y: u * 0.5, w: u * 12.6, h: u * 15.3 }]]
    ],
    ornaments: [
      ['Eight-point star', u => [{ type: 'shape', shape: 'star8', fill: '@acc', x: 0, y: 0, w: u * 14, h: u * 14 }]],
      ['Zellige medallion', u => [{ type: 'path', d: ZELLIGE, vw: 100, vh: 100, fill: '@acc', rule: 'evenodd', x: 0, y: 0, w: u * 20, h: u * 20 }]],
      ['Star outline', u => [{ type: 'path', d: starPath(50, 50, 48, 36), vw: 100, vh: 100, stroke: '@acc', sw: Math.max(1.5, u * 0.3), x: 0, y: 0, w: u * 16, h: u * 16 }]],
      ['Diamond trim', u => [0, 1, 2, 3, 4].map(i => ({ type: 'shape', shape: 'diamond', fill: i === 2 ? '@acc' : '@acc/0.55', x: i * u * 4.4 + (i === 2 ? -u * 0.4 : 0), y: i === 2 ? -u * 0.4 : 0, w: i === 2 ? u * 3.4 : u * 2.6, h: i === 2 ? u * 3.4 : u * 2.6 }))],
      ['Gold dot row', u => Array.from({ length: 9 }, (_, i) => ({ type: 'shape', shape: 'ellipse', fill: i % 4 === 0 ? '#C9A227' : '#CBB592', x: i * u * 3, y: i % 4 === 0 ? 0 : u * 0.3, w: i % 4 === 0 ? u * 1.5 : u * 0.9, h: i % 4 === 0 ? u * 1.5 : u * 0.9 }))],
      ['Arch frame', u => [{ type: 'shape', shape: 'arch', stroke: '@acc', sw: Math.max(2, u * 0.35), x: 0, y: 0, w: u * 30, h: u * 40 }]],
      ['Arch window', u => [{ type: 'shape', shape: 'arch', fill: '@bg2', x: 0, y: 0, w: u * 30, h: u * 40 }, { type: 'shape', shape: 'arch', stroke: '@acc', sw: Math.max(1.5, u * 0.25), x: u * 1.6, y: u * 1.6, w: u * 26.8, h: u * 36.8 }]],
      ['Rule with a star', u => [{ type: 'line', stroke: '@acc', sw: Math.max(1.2, u * 0.18), x: 0, y: u * 1.5, w: u * 22, h: 0 }, { type: 'shape', shape: 'star8', fill: '@acc', x: u * 23.5, y: 0, w: u * 3, h: u * 3 }, { type: 'line', stroke: '@acc', sw: Math.max(1.2, u * 0.18), x: u * 28, y: u * 1.5, w: u * 22, h: 0 }]]
    ]
  };
  function brandEls(name) {
    const d = getDoc(), u = Math.min(d.w, d.h) / 100;
    const all = [...BRAND_ITEMS.logos, ...BRAND_ITEMS.ornaments].find(x => x[0] === name); if (!all) return [];
    const pair = SCL.pairById(S.pair);
    return all[1](u).map(e => e.type === 'text' && e.accent === 'color' ? { ...e, accent: pair.accent } : e);
  }
  function placeBrand(name, at) {
    const els = brandEls(name); if (!els.length) return;
    const b = els.reduce((r, e) => ({ x0: Math.min(r.x0, e.x), y0: Math.min(r.y0, e.y), x1: Math.max(r.x1, e.x + e.w), y1: Math.max(r.y1, e.y + (e.h || (e.size || 0) * 1.3)) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
    const d = getDoc(), cx = at ? at[0] : d.w / 2, cy = at ? at[1] : d.h / 2;
    const dx = cx - (b.x0 + b.x1) / 2, dy = cy - (b.y0 + b.y1) / 2;
    addMany(els.map(e => ({ ...e, x: e.x + dx, y: e.y + dy })));
  }
  /* add several elements as one step, then pick them all so they move together */
  function addMany(els) {
    if (els.length === 1) return addExtra(els[0]);
    const ids = [];
    for (const el of els) { el.id = 'x' + uid(); ids.push(el.id); }
    S.extra = [...(S.extra || []), ...els]; if (S.order && S.order.length) S.order.push(...ids);
    changed(); commit(); selectMany(ids); renderLayersIfShown();
  }
  function brandTile(name, big) {
    const cv = h('canvas', { 'aria-hidden': 'true' });
    const b = h('button.btile' + (big ? '.wide' : ''), { title: name + '. Click to add, or drag onto the page.', draggable: 'true', onclick: () => { placeBrand(name); if (small()) appEl().classList.remove('panel-open'); },
      ondragstart: e => { e.dataTransfer.setData('text/x-scl-brand', name); e.dataTransfer.effectAllowed = 'copy'; } }, h('span.pic', cv), h('span.nm', name));
    requestAnimationFrame(() => {
      try {
        const els = brandEls(name), d0 = getDoc(), u = Math.min(d0.w, d0.h) / 100;
        const bb = els.reduce((r, e) => ({ x0: Math.min(r.x0, e.x), y0: Math.min(r.y0, e.y), x1: Math.max(r.x1, e.x + e.w), y1: Math.max(r.y1, e.y + (e.h || (e.size || 0) * 1.3)) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
        const bw = bb.x1 - bb.x0, bh = bb.y1 - bb.y0, W = big ? 240 : 120, H = 90, pad = u * 3, s = Math.min(W / (bw + pad * 2), H / (bh + pad * 2));
        const dd = { w: W / s, h: H / s, theme: curTheme(), pair: SCL.pairById(S.pair), arFont: S.arFont, bg: '@bg2', els: els.map((e, i) => ({ ...e, id: 'b' + i, x: e.x - bb.x0 + (W / s - bw) / 2, y: e.y - bb.y0 + (H / s - bh) / 2 })) };
        const src = SCL.toCanvas(dd, { width: W * dpr() }); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0);
      } catch (e) { console.warn(e); }
    });
    return b;
  }
  const BRAND_COLOURS = [['SCLLLT navy', '#19435B'], ['Night', '#0B2232'], ['Deep blue', '#3E7EAA'], ['Sky', '#90BEDF'], ['Paper', '#F6F1E7'], ['Sand', '#CBB592'], ['Gold', '#C9A227'], ['White', '#FFFFFF']];
  const BRAND_FILES = [
    ['SCLLLT15 mark, colour', 'sclllt-mark.svg'], ['Mark, navy', 'sclllt-mark-navy.svg'], ['Mark, white', 'sclllt-mark-white.svg'], ['Mark, gold', 'sclllt-mark-gold.svg'],
    ['Mark piece 1 (quarter)', 'sclllt-mark-piece-1.svg'], ['Mark piece 2 (drop)', 'sclllt-mark-piece-2.svg'], ['Mark piece 3 (ox-head)', 'sclllt-mark-piece-3.svg'],
    ['SQU crest, 2048 px PNG', 'squ-crest-2048.png'], ['SQU crest, 1024 px WebP', 'squ-crest-1024.webp']];
  async function brandKit() {
    try {
      const files = [];
      for (const [, f] of BRAND_FILES) { const r = await fetch('../shared/brand/' + f); if (!r.ok) throw new Error(f); files.push({ name: 'SCLLLT15-brand/' + f, data: new Uint8Array(await r.arrayBuffer()) }); }
      const txt = ['SCLLLT15 brand kit', '', 'Colours', ...BRAND_COLOURS.map(([n, c]) => `  ${n}: ${c}`), '', 'Fonts (all under the SIL Open Font Licence)', '  Headings: Readex Pro', '  Text: Google Sans Flex', '  Arabic: Amiri, Aref Ruqaa, Reem Kufi, El Messiri, IBM Plex Sans Arabic', '', 'The SQU crest belongs to Sultan Qaboos University. Use it only for university work.'].join('\r\n');
      files.push({ name: 'SCLLLT15-brand/README.txt', data: new TextEncoder().encode(txt) });
      IO.download(IO.zip(files), 'SCLLLT15-brand-kit.zip', 'application/zip'); say('Brand kit downloaded');
    } catch (e) { say('The brand files could not be read. Open the studio with run-tools.bat and try again.'); }
  }
  function applyColour(hex) {
    const ids = sel === GROUP ? grouped() : sel ? [sel] : [];
    if (!ids.length) { navigator.clipboard?.writeText(hex).then(() => say(hex + ' copied'), () => say(hex)); return; }
    for (const id of ids) { const e = findEl(id); if (!e || e.locked) continue; const k = e.type === 'text' || e.type === 'icon' ? 'color' : e.type === 'line' ? 'stroke' : e.type === 'crest' ? 'tint' : e.type === 'mark' ? 'colors' : e.type === 'qr' ? 'fg' : 'fill'; setOver(id, { [k]: k === 'colors' ? [hex, hex, hex] : hex }); }
    changed(); commit(); renderInspector(); say('Colour applied');
  }
  function panelBrand(p) {
    p.append(h('h2', 'Brand'), h('p.lede', 'The conference and university marks, ready to use. Click to add one, or drag it onto the page.'));
    p.append(h('h3', 'Logos and lockups'));
    const g = h('div.brand-grid');
    BRAND_ITEMS.logos.forEach(([n]) => g.append(brandTile(n, /Lockup|lockup|together|pieces/.test(n))));
    p.append(g);
    p.append(h('h3', 'Ornaments from the reel'));
    const g2 = h('div.brand-grid');
    BRAND_ITEMS.ornaments.forEach(([n]) => g2.append(brandTile(n, /trim|row|Rule/.test(n))));
    p.append(g2);
    p.append(h('h3', 'Colours'), h('p.hint', 'Click a colour to paint what you picked. With nothing picked, it copies the colour code.'));
    const cg = h('div.brand-grid.g4');
    for (const [n, c] of BRAND_COLOURS) cg.append(h('button.bswatch', { title: `${n} ${c}`, onclick: () => applyColour(c) }, h('span.sw', { style: { background: c } }), h('span.nm', n), h('span.hx', c)));
    p.append(cg);
    p.append(h('h3', 'Fonts'));
    const pair = SCL.pairById(S.pair);
    const fr = (role, id, note) => { const f = SCL.FONTS[id]; return f ? h('div.fontrow', h('span.smp', { style: { fontFamily: `"${f.fam}"` } }, /amiri|ruqaa|kufi|messiri|plexar|lalezar/.test(id) ? 'أبجد' : 'Aa'), h('span', h('b', f.fam), h('small', role + (note ? ', ' + note : '')))) : null; };
    p.append(fr('Headings now', pair.head), fr('Text now', pair.body), fr('Arabic now', S.arFont || pair.ar), h('p.hint', 'Every font in the studio is free to use, under the SIL Open Font Licence. The licences are in the fonts folder.'));
    p.append(h('h3', 'Files'));
    const dl = h('div.dl-list');
    for (const [n, f] of BRAND_FILES) dl.append(h('a.mi', { href: '../shared/brand/' + f, download: f }, h('span', n), h('span.k', f.split('.').pop().toUpperCase())));
    p.append(dl, h('button.btn.wide', { style: { marginTop: '10px' }, onclick: brandKit }, 'Download the whole brand kit (zip)'));
    p.append(h('p.hint', { style: { marginTop: '10px' } }, 'The SQU crest belongs to Sultan Qaboos University. Use it only for university work.'));
  }
  function shapeBtn(label, el, onclick) {
    const cv = h('canvas'); const b = h('button.ico-btn', { title: label, onclick }, cv);
    requestAnimationFrame(() => { try { const th = curTheme(); const dd = { w: 100, h: 100, theme: th, pair: SCL.pairById(S.pair), bg: '@bg2', els: [{ id: 'e', x: 20, y: el.type === 'line' ? 40 : 20, w: 60, h: el.type === 'line' ? 20 : 60, ...el, fill: el.fill, stroke: el.stroke }] }; const s = SCL.toCanvas(dd, { width: 100 }); cv.width = s.width; cv.height = s.height; cv.getContext('2d').drawImage(s, 0, 0); } catch (e) { } });
    return b;
  }

  /* Photos */
  const uploads = []; // ids of pictures added this session
  function photoSlots() { return getDoc().els.filter(e => e.type === 'image'); }
  async function addFiles(files) {
    const out = [];
    for (const f of files) {
      if (!/^image\//.test(f.type)) { say(`${f.name} is not a picture.`); continue; }
      try { const data = await IO.readImage(f); const id = 'img:' + uid(); SCL.ASSETS[id] = data; uploads.unshift(id); out.push(id); } catch (e) { say(e.message); }
    }
    return out;
  }
  function placePhoto(id, target) {
    const slots = photoSlots();
    const e = target ? findEl(target) : (sel && findEl(sel) && findEl(sel).type === 'image' ? findEl(sel) : slots.find(s => !s.src) || null);
    if (e && e.type === 'image') { if (isExtra(e.id)) setOver(e.id, { src: id }); else { S.photos[e.id] = id; changed(); } select(e.id); }
    else { const d = getDoc(), img = SCL.image(id); const w = d.w * 0.6, hh = img ? w * img.height / img.width : w * 0.75; addExtra({ type: 'image', src: id, ...centreBox(w, hh) }); return; }
    commit();
  }
  let pickTarget = null;
  const filePick = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async e => { const ids = await addFiles([...e.target.files]); e.target.value = ''; if (ids.length) { if (pickTarget) placePhoto(ids[0], pickTarget); else if (tab === 'photos') renderPanel(); } pickTarget = null; } });
  document.body.append(filePick);
  function pickPhoto(target) { pickTarget = target || null; filePick.click(); }
  function panelPhotos(p) {
    p.append(h('h2', 'Photos'), h('p.lede', 'Your pictures stay in this browser. Nothing is uploaded anywhere.'));
    const drop = h('div.drop', { onclick: () => pickPhoto(null) }, h('b', 'Add photos'), 'Click, or drop pictures here');
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', async e => { e.preventDefault(); drop.classList.remove('over'); await addFiles([...e.dataTransfer.files]); renderPanel(); });
    p.append(drop);
    const slots = photoSlots();
    if (slots.length) p.append(h('div.note', { style: { marginTop: '12px' } }, `This layout has ${slots.length === 1 ? 'one photo spot' : slots.length + ' photo spots'}. Click a picture below to fill the selected spot, or the first empty one.`));
    const all = [...new Set([...uploads, ...Object.keys(usedAssets(S))])];
    if (all.length) {
      p.append(h('h3', 'Your pictures'));
      const g = h('div.grid');
      for (const id of all) g.append(h('button.tile', { style: { aspectRatio: '1' }, onclick: () => placePhoto(id) }, h('img', { src: SCL.ASSETS[id], alt: '' })));
      p.append(g);
    }
    // the shared photo library: Oman and SQU, openly licensed, credited
    if (SCL.PHOTOS && SCL.PHOTOS.length) {
      p.append(h('h3', 'Oman and SQU'), h('p.sub', 'Real photographs from Wikimedia Commons. Most ask for a credit line; the studio can add it for you.'));
      const g = h('div.grid');
      for (const ph of SCL.PHOTOS) g.append(h('button.tile', { style: { aspectRatio: '1' }, title: `${ph.title}. ${ph.credit}`, onclick: () => { placePhoto(ph.id); renderPanel(); } }, h('img.cover', { src: ph.thumb, alt: ph.title, loading: 'lazy' })));
      p.append(g);
      const used = libPhotosUsed();
      if (used.length) p.append(h('div.note', { style: { marginTop: '12px' } }, h('b', 'Credit. '), used.map(x => x.credit).join(' · '), h('div', { style: { marginTop: '8px' } }, h('button.btn.sm', { onclick: addPhotoCredit }, 'Add the credit to the design'))));
    }
    p.append(h('div.note', { style: { marginTop: '16px' } }, h('b', 'Tip. '), 'A photo arrives in its own colours. For speaker cards, a plain background works best; the Duotone filter on the right brings any photo into the conference colours.'));
  }
  function libPhotosUsed() {
    const ids = new Set([...Object.values(S.photos || {}), ...(S.extra || []).map(e => e.src), ...Object.values(S.over || {}).map(o => o && o.src)].filter(v => typeof v === 'string' && v.startsWith('photo:')));
    return [...ids].map(id => SCL.photoInfo && SCL.photoInfo(id)).filter(Boolean);
  }
  function addPhotoCredit() {
    const used = libPhotosUsed(); if (!used.length) return;
    const d = getDoc(), u = Math.min(d.w, d.h) / 100;
    addExtra({ type: 'text', text: used.map(x => x.credit.replace(/^Photo: /, '')).join(' · ').replace(/^/, used.length > 1 ? 'Photos: ' : 'Photo: '), font: '@label', size: Math.max(u * 1.4, 9), wt: 400, color: '@ink2', lh: 1.25, align: 'left', x: u * 3, y: d.h - u * 5, w: d.w - u * 6, h: 0, op: 0.85 });
    say('Credit added at the bottom. Move it anywhere it stays readable.');
  }

  /* Many at once: badges, certificates, table tents, signs */
  const BATCH_COLS = { badge: ['name', 'role', 'badgeRole'], certificate: ['name', 'certFor'], tent: ['name', 'role'], sign: ['room', 'talk', 'time'] };
  const batchCols = t => t.cat === 'sign' && t.batch === 'dest' ? (t.fields.includes('dir') ? ['dest', 'dir'] : ['dest', 'room']) : BATCH_COLS[t.cat] || [t.batch];
  let batchText = '';
  function batchRows(t) {
    const cols = batchCols(t);
    return batchText.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
      const parts = l.includes('|') ? l.split('|') : l.split('\t'); const c = {};
      cols.forEach((k, i) => { const v = (parts[i] || '').trim(); if (!v) return; const key = S.lang !== 'en' && SCL.isArabic(v) && FL[k].ar !== undefined ? k + 'Ar' : k; c[key] = v; });
      return c;
    });
  }
  function panelBatch(p) {
    const t = SCL.tplById(S.tpl);
    p.append(h('h2', 'Many at once'), h('p.lede', 'Make a badge, certificate, table tent or room sign for every name on a list.'));
    if (!t.batch) {
      p.append(h('div.note', 'This layout makes one design at a time. Pick a name badge, certificate, table tent or room sign template to make a set.'));
      const g = h('div.btn-row', { style: { marginTop: '12px' } });
      for (const [id, l] of [['badge-mark', 'Badges'], ['cert-classic', 'Certificates'], ['tent-quiet', 'Table tents'], ['sign-room', 'Room signs']]) g.append(h('button.btn.sm', { onclick: () => { useTemplate(id); tab = 'batch'; renderPanel(); } }, l));
      p.append(g); return;
    }
    const cols = batchCols(t);
    p.append(h('div.note', h('b', 'One line each: '), cols.map(k => FL[k].label).join(' | '), '. Paste straight from Excel or Google Sheets, or type with | between the parts.'));
    const ta = h('textarea', { rows: 10, style: { marginTop: '12px', fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '12px' }, placeholder: cols.map(k => FL[k].label).join(' | '), oninput: e => { batchText = e.target.value; count(); } });
    ta.value = batchText; p.append(ta);
    const info = h('p.lede', { style: { marginTop: '8px' } }); p.append(info);
    function count() { const n = batchRows(t).length; info.textContent = n ? `${n} ${n === 1 ? 'design' : 'designs'} from this list.` : 'Nothing listed yet.'; }
    count();
    p.append(h('div.btn-row', h('button.btn.sm', { onclick: () => { const r = batchRows(t)[0]; if (!r) return say('Add a line first.'); Object.assign(S.content, r); changed(); commit(); } }, 'Show the first on the page')));
    const f = SCL.FORMATS[S.fmt];
    p.append(h('h3', 'Download the set'));
    p.append(h('button.btn.primary.wide', { style: { marginBottom: '8px' }, onclick: () => runBatch('pdf') }, 'One PDF, a page each'));
    if (f.mm && imposition(f.mm, 'a4').n > 1) p.append(h('button.btn.wide', { style: { marginBottom: '8px' }, onclick: () => runBatch('sheet', 'a4') }, `A4 sheets, ${imposition(f.mm, 'a4').n} to a page, with cut marks`));
    if (f.mm && imposition(f.mm, 'a3').n > 1) p.append(h('button.btn.wide', { style: { marginBottom: '8px' }, onclick: () => runBatch('sheet', 'a3') }, `A3 sheets, ${imposition(f.mm, 'a3').n} to a page, with cut marks`));
    p.append(h('button.btn.wide', { onclick: () => runBatch('zip') }, 'A ZIP of PNG pictures'));
    p.append(h('div.prog', { id: 'batch-prog' }, h('i')));
  }
  function imposition(mm, paper) {
    const P = paper === 'a3' ? [297, 420] : [210, 297], M = 7;
    const fitIn = (W, H) => ({ cols: Math.floor((W - 2 * M) / mm[0]), rows: Math.floor((H - 2 * M) / mm[1]), W, H });
    const a = fitIn(P[0], P[1]), b = fitIn(P[1], P[0]); const best = a.cols * a.rows >= b.cols * b.rows ? a : b;
    return { ...best, n: Math.max(0, best.cols * best.rows) };
  }
  async function runBatch(kind, paper) {
    const t = SCL.tplById(S.tpl), rows = batchRows(t); if (!rows.length) return say('Add at least one line to the list.');
    const f = SCL.FORMATS[S.fmt], bar = $('#batch-prog i'), name = IO.slug(t.name + '-' + (SCL.CATEGORIES.find(c => c.id === t.cat).label));
    const prog = i => { if (bar) bar.style.width = Math.round(i / rows.length * 100) + '%'; };
    const mm = f.mm || [f.w * 25.4 / 96, f.h * 25.4 / 96];
    const stateFor = r => ({ ...S, content: { ...S.content, ...r } });
    try {
      if (kind === 'zip') {
        const files = [];
        for (let i = 0; i < rows.length; i++) { const cv = SCL.toCanvas(SCL.build(stateFor(rows[i])), { scale: f.mm ? printScale(f, 200).scale : 1 }); files.push({ name: `${String(i + 1).padStart(3, '0')}-${IO.slug(Object.values(rows[i])[0])}.png`, data: await IO.canvasBytes(cv) }); prog(i + 1); await tick(); }
        IO.download(IO.zip(files), name + '.zip', 'application/zip');
      } else if (kind === 'pdf') {
        const pages = [], sc = f.mm ? printScale(f, 300) : { scale: 2 };
        for (let i = 0; i < rows.length; i++) { const cv = SCL.toCanvas(SCL.build(stateFor(rows[i])), { scale: sc.scale }); pages.push({ jpeg: await IO.canvasBytes(cv, 'image/jpeg', 0.92), wMm: mm[0], hMm: mm[1] }); prog(i + 1); await tick(); }
        IO.download(IO.pdf(pages, { title: t.name }), name + '.pdf', 'application/pdf');
      } else {
        const im = imposition(mm, paper), dpi = 220, px = v => Math.round(v / 25.4 * dpi), pages = [];
        const gw = im.cols * mm[0], gh = im.rows * mm[1], ox = (im.W - gw) / 2, oy = (im.H - gh) / 2;
        let sheet = null, ctx = null, k = 0;
        const flush = async () => { if (!sheet) return; cutMarks(ctx, im, ox, oy, mm, px); pages.push({ jpeg: await IO.canvasBytes(sheet, 'image/jpeg', 0.92), wMm: im.W, hMm: im.H }); sheet = null; };
        for (let i = 0; i < rows.length; i++) {
          if (!sheet) { sheet = SCL.env.canvas(px(im.W), px(im.H)); ctx = sheet.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, sheet.width, sheet.height); k = 0; }
          const c = k % im.cols, r = Math.floor(k / im.cols);
          const cv = SCL.toCanvas(SCL.build(stateFor(rows[i])), { width: px(mm[0]) });
          ctx.drawImage(cv, px(ox + c * mm[0]), px(oy + r * mm[1]), px(mm[0]), px(mm[1]));
          k++; if (k >= im.n) await flush(); prog(i + 1); await tick();
        }
        await flush();
        IO.download(IO.pdf(pages, { title: t.name }), name + '-sheets.pdf', 'application/pdf');
      }
      say(`${rows.length} ${rows.length === 1 ? 'design' : 'designs'} ready in your downloads`);
    } catch (e) { console.error(e); say('That did not work: ' + e.message); }
  }
  function cutMarks(ctx, im, ox, oy, mm, px) {
    ctx.strokeStyle = '#555'; ctx.lineWidth = Math.max(1, px(0.12));
    const L = 4, G = 1.5;
    for (let c = 0; c <= im.cols; c++) { const x = px(ox + c * mm[0]); ctx.beginPath(); ctx.moveTo(x, px(oy - G)); ctx.lineTo(x, px(oy - G - L)); ctx.moveTo(x, px(oy + im.rows * mm[1] + G)); ctx.lineTo(x, px(oy + im.rows * mm[1] + G + L)); ctx.stroke(); }
    for (let r = 0; r <= im.rows; r++) { const y = px(oy + r * mm[1]); ctx.beginPath(); ctx.moveTo(px(ox - G), y); ctx.lineTo(px(ox - G - L), y); ctx.moveTo(px(ox + im.cols * mm[0] + G), y); ctx.lineTo(px(ox + im.cols * mm[0] + G + L), y); ctx.stroke(); }
  }
  const tick = () => new Promise(r => setTimeout(r, 0));

  /* Saved designs */
  async function panelSaved(p) {
    p.append(h('h2', 'My designs'), h('p.lede', 'Designs save themselves in this browser as you work. Download a backup to move them to another computer.'));
    p.append(h('div.btn-row', { style: { marginBottom: '14px' } },
      h('button.btn.sm', { onclick: () => { newDesign(S.tpl); say('New design started'); } }, 'New design'),
      h('button.btn.sm', { onclick: backupAll }, 'Download backup'),
      h('button.btn.sm', { onclick: () => restorePick.click() }, 'Open backup')));
    const box = h('div'); p.append(box);
    const list = await IO.listDesigns('static');
    if (!list.length) { box.append(h('p.lede', 'Nothing saved yet. Your work appears here once you change something.')); return; }
    for (const r of list) {
      const when = new Date(r.updated).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      const t = SCL.tplById(r.state && r.state.tpl);
      box.append(h('div.list-item' + (r.id === design.id ? '.on' : ''),
        h('div.th', r.thumb ? h('img', { src: r.thumb, alt: '' }) : null),
        h('div.meta', h('b', r.name), h('span', `${t.name} · ${when}`)),
        h('div.acts',
          h('button.ib', { title: 'Open', 'aria-label': 'Open', onclick: () => { loadRecord(r); say('Opened ' + r.name); }, html: '<svg viewBox="0 0 24 24"><path d="M4 12h12M11 6l6 6-6 6"/></svg>' }),
          h('button.ib', { title: 'Make a copy', 'aria-label': 'Make a copy', onclick: () => { loadRecord(r, true); say('Copy made'); }, html: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V4H4v12h4"/></svg>' }),
          h('button.ib', { title: 'Delete', 'aria-label': 'Delete', onclick: async () => { if (!confirm(`Delete “${r.name}” from this browser?`)) return; await IO.deleteDesign(r.id); renderPanel(); }, html: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>' }))));
    }
  }
  async function backupAll() {
    const list = await IO.listDesigns('static');
    const data = new TextEncoder().encode(JSON.stringify({ app: 'SCLLLT15 Studio', v: 1, saved: new Date().toISOString(), designs: list }));
    IO.download(data, `SCLLLT15-studio-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  }
  const restorePick = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const j = JSON.parse(await f.text()); const ds = (j.designs || j.projects || (j.state ? [j] : [])).filter(r => r && r.state && r.id); for (const r of ds) await IO.saveDesign(r); say(`${ds.length} ${ds.length === 1 ? 'design' : 'designs'} added`); renderPanel(); }
    catch (x) { say('That file is not a studio backup.'); }
  } });
  document.body.append(restorePick);

  /* ---------------- right-hand inspector ---------------- */
  const ROLES = [['@ink', 'Text'], ['@ink2', 'Quiet text'], ['@acc', 'Gold accent'], ['@bg', 'Page'], ['@bg2', 'Panel'], ['@pale', 'Pale'], ['@m1', 'Mark light'], ['@m2', 'Mark blue'], ['@a3', 'Art deep'], ['@line', 'Hairline']];
  function colorRow(cur, on, allowNone) {
    const d = getDoc(), row = h('div.colors');
    if (allowNone) row.append(h('button' + (!cur ? '.on' : ''), { title: 'None', style: { background: 'linear-gradient(135deg, transparent 45%, #E0627A 45% 55%, transparent 55%)' }, onclick: () => on(undefined) }));
    for (const [r, l] of ROLES) row.append(h('button' + (cur === r ? '.on' : ''), { title: l + ' (follows the colour theme)', style: { background: SCL.col(d, r) }, onclick: () => on(r) }));
    const custom = h('input', { type: 'color', title: 'Any colour', value: /^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#c9a227', oninput: e => on(e.target.value, true), onchange: () => commit() });
    row.append(custom); return row;
  }
  function renderInspector() {
    const p = $('#inspector'), keep = p.scrollTop, same = p._sel === sel; p.innerHTML = ''; p._sel = sel;
    if (small()) p.append(sheetClose('insp'));
    requestAnimationFrame(() => { if (same) p.scrollTop = keep; });
    if (sel === GROUP && grouped().length > 1) { p.classList.remove('empty'); return groupInspector(p); }
    const e = sel && findEl(sel);
    p.classList.toggle('empty', !e && window.innerWidth <= 1180 && window.innerWidth > 1023);
    if (!e) return pageInspector(p);
    const o = S.over[e.id] || {}, set = (patch, now) => { setOver(e.id, patch); placeSel(); now === false ? commitSoon() : commit(); };
    p.append(h('h2', elName(e)), h('p.sub', TYPE_NAMES[e.type] + (isExtra(e.id) ? ', added by you' : ', part of the layout')));
    if (e.locked) p.append(h('div.note.lock-note', h('span', 'Locked. It stays where it is, and dragging across it picks other things.'), h('button.btn.sm', { onclick: () => setLocked([e.id], false) }, 'Unlock')));
    // position: folded away, most people drag instead
    const n = (label, k, v) => h('label', h('span', label), h('input.inp', { type: 'number', step: 1, value: Math.round(v * 10) / 10, onchange: ev => set({ [k]: +ev.target.value }) }));
    const posBox = h('details.more', h('summary', 'Exact position and see-through'),
      h('div.xywh', { style: { marginTop: '8px' } }, n('X', 'x', e.x), n('Y', 'y', e.y), n('W', 'w', e.w), e.type === 'text' ? n('°', 'rot', e.rot || 0) : n('H', 'h', e.h || 0)),
      e.type !== 'text' ? h('div.xywh', { style: { marginTop: '6px' } }, n('°', 'rot', e.rot || 0)) : null,
      h('div', { style: { marginTop: '8px' } }, slider('Opacity', e.op ?? 1, 0, 1, 0.01, v => set({ op: v }, false))));
    if (e.type === 'text') textControls(p, e, set);
    if (e.type === 'shape') {
      p.append(h('h3', 'Shape'), h('div.row', h('select.grow', { onchange: ev => set({ shape: ev.target.value }) }, ['rect', 'ellipse', 'arch', 'pill', 'diamond', 'star8', 'quarter', 'half', 'tri'].map(s => h('option', { value: s, selected: (e.shape || 'rect') === s }, s)))));
      p.append(h('h3', 'Fill'), colorRow(e.fill, (c, live) => set({ fill: c }, !live), true));
      p.append(h('h3', 'Outline'), colorRow(e.stroke, (c, live) => set({ stroke: c, sw: c ? (e.sw || 3) : e.sw }, !live), true));
      if (e.stroke) p.append(slider('Outline width', e.sw || 2, 0.5, 30, 0.5, v => set({ sw: v }, false)));
      if (!e.shape || e.shape === 'rect') p.append(slider('Corners', e.r || 0, 0, Math.min(e.w, e.h) / 2, 1, v => set({ r: v }, false)));
    }
    if (e.type === 'line') { p.append(h('h3', 'Colour'), colorRow(e.stroke || '@ink', (c, live) => set({ stroke: c }, !live))); p.append(slider('Thickness', e.sw || 2, 0.5, 30, 0.5, v => set({ sw: v }, false)), toggle('Dashed', !!e.dash, v => set({ dash: v ? [e.sw * 4 || 8, e.sw * 3 || 6] : undefined }))); }
    if (e.type === 'icon') { p.append(h('h3', 'Icon'), h('div.row', h('select.grow', { onchange: ev => set({ icon: ev.target.value }) }, Object.keys(SCL.ICONS).map(k => h('option', { value: k, selected: e.icon === k }, k))))); p.append(h('h3', 'Colour'), colorRow(e.color || '@ink', (c, live) => set({ color: c }, !live)), slider('Line weight', e.sw || 1.6, 0.6, 4, 0.1, v => set({ sw: v }, false))); }
    if (e.type === 'mark') { p.append(h('h3', 'Colours'), toggle('Outline only', !!e.outline, v => set({ outline: v || undefined, sw: v ? (e.sw || 3) : e.sw })), h('div.row', h('label', 'One colour'), colorRow(e.colors && e.colors[0] === e.colors[1] ? e.colors[0] : null, (c, live) => set({ colors: c ? [c, c, c] : undefined }, !live), true))); }
    if (e.type === 'crest') p.append(h('h3', 'Crest colour'), h('div.row', h('select.grow', { onchange: ev => set({ tint: ev.target.value || undefined }) }, [['', 'Full colour'], ['@ink', 'One colour: text'], ['@pale', 'One colour: pale'], ['@acc', 'One colour: gold']].map(([v, l]) => h('option', { value: v, selected: (e.tint || '') === v }, l)))));
    if (e.type === 'qr') {
      p.append(h('h3', 'QR code'), h('div.fld', h('label', 'Web address'), h('input.inp', { value: e.data || '', onchange: ev => { if (isExtra(e.id)) set({ data: ev.target.value }); else { S.content.link = ev.target.value; changed(); commit(); } } })));
      p.append(h('h3', 'Colour'), colorRow(e.fg || '@ink', (c, live) => set({ fg: c }, !live)), toggle('Rounded dots', e.style === 'dots', v => set({ style: v ? 'dots' : undefined })));
      p.append(h('div.note', 'Scan the code with a phone before printing.'));
    }
    if (e.type === 'image') imageControls(p, e, set);
    if (e.type === 'art') {
      const ep = e.p || {}, setp = (k, v) => set({ p: { ...ep, ...(o.p || {}), [k]: v } }, false);
      p.append(h('h3', 'Artwork'), h('div.row', h('select.grow', { onchange: ev => set({ kind: ev.target.value }) }, SCL.art.kinds.filter(k => !k.id.startsWith('_') || k.id === e.kind).map(k => h('option', { value: k.id, selected: e.kind === k.id }, k.label)))));
      if (!e.kind.startsWith('_')) {
        p.append(slider('Amount', ep.density ?? 0.5, 0.05, 1, 0.01, v => setp('density', v)), slider('Scale', ep.scale ?? 1, 0.4, 2.5, 0.01, v => setp('scale', v)), slider('Line weight', ep.weight ?? 1, 0.3, 3, 0.01, v => setp('weight', v)));
        p.append(h('div.btn-row', h('button.btn.sm', { onclick: () => set({ seed: (e.seed || 1) + 17 }) }, 'New pattern')));
        p.append(h('h3', 'Shape'), h('div.row', h('select.grow', { onchange: ev => set({ mask: ev.target.value === 'rect' ? undefined : ev.target.value }) }, [['rect', 'Rectangle'], ['circle', 'Circle'], ['arch', 'Arch']].map(([v, l]) => h('option', { value: v, selected: (e.mask || 'rect') === v }, l)))));
      }
    }
    p.append(h('h3', 'Line up with the page'), h('div.align6', [['l', 'Left'], ['cx', 'Centre'], ['r', 'Right'], ['t', 'Top'], ['cy', 'Middle'], ['b', 'Bottom']].map(([k, l]) => h('button.btn.sm', { onclick: () => k === 'cx' || k === 'cy' ? lineUp(k, [e.id]) : alignTo(k) }, l))));
    p.append(h('h3', 'Arrange'));
    p.append(h('div.btn-row', h('button.btn.sm', { onclick: () => reorder(e.id, 1), title: ']' }, 'Forward'), h('button.btn.sm', { onclick: () => reorder(e.id, -1), title: '[' }, 'Backward')));
    p.append(h('div.btn-row', { style: { marginTop: '6px' } }, h('button.btn.sm', { onclick: () => reorder(e.id, 999) }, 'To front'), h('button.btn.sm', { onclick: () => reorder(e.id, -999) }, 'To back')));
    p.append(h('div.btn-row', { style: { marginTop: '6px' } }, h('button.btn.sm', { onclick: () => duplicate(e.id) }, 'Duplicate'), !isExtra(e.id) ? h('button.btn.sm', { onclick: () => resetEl(e.id), disabled: !S.over[e.id] }, 'Undo my changes') : null, h('button.btn.sm.danger', { onclick: () => remove(e.id) }, isExtra(e.id) ? 'Delete' : 'Hide')));
    p.append(posBox);
  }
  function groupInspector(p) {
    const ids = grouped(), d = getDoc();
    const B = () => boundsOf(grouped());
    const shiftAll = (dx, dy) => { for (const id of grouped()) { const e = findEl(id); setOver(id, { x: e.x + dx, y: e.y + dy }); } placeSel(); commit(); };
    const scaleAll = f => { const b = B(), cx = b.x + b.w / 2, cy = b.y + b.h / 2; for (const id of grouped()) { const e = findEl(id), q = { x: cx + (e.x - cx) * f, y: cy + (e.y - cy) * f, w: e.w * f }; if (e.type === 'text') { q.size = Math.round(e.size * f * 10) / 10; if (e.h) q.h = e.h * f; } else q.h = (e.h || 0) * f; setOver(id, q); } placeSel(); commit(); };
    p.append(h('h2', `${ids.length} things picked`), h('p.sub', 'Drag any of them to move them all. Shift-click adds or takes one away.'));
    p.append(h('h3', 'Line up with each other'), h('div.align6', [['l', 'Left'], ['cx', 'Centres'], ['r', 'Right'], ['t', 'Tops'], ['cy', 'Middles'], ['b', 'Bottoms']].map(([k, l]) => h('button.btn.sm', { onclick: () => lineUp(k) }, l))));
    p.append(h('h3', 'Space out evenly'), h('div.btn-row', h('button.btn.sm', { disabled: ids.length < 3, onclick: () => spaceOut('x') }, 'Across'), h('button.btn.sm', { disabled: ids.length < 3, onclick: () => spaceOut('y') }, 'Down')));
    if (ids.length < 3) p.append(h('div.hint', { style: { color: 'var(--ink3)', fontSize: '11px', marginTop: '4px' } }, 'Pick three or more to space them out.'));
    p.append(h('h3', 'Line up with the page'), h('div.btn-row', h('button.btn.sm', { onclick: () => { const b = B(); shiftAll((d.w - b.w) / 2 - b.x, 0); } }, 'Centre across'), h('button.btn.sm', { onclick: () => { const b = B(); shiftAll(0, (d.h - b.h) / 2 - b.y); } }, 'Centre down')));
    p.append(h('h3', 'Size together'), h('div.btn-row', h('button.btn.sm', { onclick: () => scaleAll(1 / 1.1) }, 'Smaller'), h('button.btn.sm', { onclick: () => scaleAll(1.1) }, 'Bigger')));
    p.append(h('h3', 'Arrange'), h('div.btn-row', h('button.btn.sm', { onclick: () => duplicateMany(grouped()) }, 'Duplicate all'), h('button.btn.sm.danger', { onclick: () => removeMany(grouped()) }, 'Delete or hide all')));
    p.append(h('h3', 'In this group'), h('div.layers', ids.map(id => { const e = findEl(id); return h('div.layer', { style: { cursor: 'pointer' }, onclick: () => select(id) }, h('span.k', e.type[0]), h('span.nm', elName(e)),
      h('button.ib', { title: 'Take out of the group', style: { width: '24px', height: '22px', fontSize: '14px' }, onclick: ev => { ev.stopPropagation(); toggleSel(id); } }, '×')); })));
  }
  function textControls(p, e, set) {
    const d = getDoc();
    const ta = h('textarea', { rows: 3, dir: 'auto', oninput: ev => { setText(e, ev.target.value); placeSel(); commitSoon(); } }); ta.value = textOf(e);
    p.append(h('h3', 'Words'), ta, e.bind ? h('div.hint', { style: { color: 'var(--ink3)', fontSize: '11px', marginTop: '4px' } }, 'Also in the Words panel as “' + FL[e.bind].label + '”.') : null);
    const fonts = [['@head', 'Heading font'], ['@body', 'Body font'], ['@accent', 'Accent font'], ['@label', 'Label font'], ...Object.entries(SCL.FONTS).filter(([k, f]) => !f.arOnly).map(([k, f]) => [k, f.label])];
    p.append(h('h3', 'Type'), h('div.row', h('select.grow', { onchange: ev => { const k = ev.target.value; const F = SCL.FONTS[SCL.fontKey(d, k)]; set({ font: k, wt: clamp(e.wt || 400, F.w[0], F.w[1]) }); renderInspector(); } }, fonts.map(([k, l]) => h('option', { value: k, selected: e.font === k }, l)))));
    const F = SCL.FONTS[SCL.fontKey(d, e.font)] || SCL.FONTS.readex;
    p.append(slider('Size', e.size, 6, Math.max(400, e.size * 2), 0.5, v => set({ size: v }, false)));
    if (F.w[1] > F.w[0]) p.append(slider('Weight', e.wt || 400, F.w[0], F.w[1], 100, v => set({ wt: v }, false)));
    const fitSel = h('select.grow', { onchange: ev => { const v = ev.target.value; if (v === 'shrink') set({ fit: 'shrink', h: e.h || SCL.measure(d, { ...e, fit: undefined }).h }); else set({ fit: v === 'none' ? undefined : v }); renderInspector(); } },
      [['none', 'Keep this size'], ['shrink', 'Shrink long words to fit the box'], ['fill', 'Grow to fill the width']].map(([v, l]) => h('option', { value: v, selected: (e.fit || 'none') === v }, l)));
    p.append(h('div.row', h('label', 'Fit'), fitSel));
    const al = h('div.seg'); for (const [a, l] of [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]) al.append(h('button' + ((e.align || 'left') === a ? '.on' : ''), { onclick: () => { set({ align: a }); renderInspector(); } }, l));
    p.append(h('div.row', h('label', 'Align'), al));
    p.append(toggle('Capitals', !!e.upper, v => set({ upper: v })), toggle('Italic', !!e.it, v => set({ it: v || undefined })));
    p.append(h('h3', 'Colour'), colorRow(e.color || '@ink', (c, live) => set({ color: c }, !live)));
    p.append(h('details.more', h('summary', 'More text settings'),
      h('div', { style: { marginTop: '8px' } }, slider('Line height', e.lh || 1.2, 0.7, 2.2, 0.01, v => set({ lh: v }, false)), slider('Spacing', e.ls || 0, -80, 300, 1, v => set({ ls: v }, false))),
      toggle('Highlight bar', !!e.hl, v => set({ hl: v ? '@acc/0.35' : undefined })),
      h('h3', 'Colour of *starred* words'), colorRow(e.accentColor, (c, live) => set({ accentColor: c }, !live), true)));
  }
  function imageControls(p, e, set) {
    p.append(h('h3', 'Photo'), h('div.btn-row', h('button.btn.sm', { onclick: () => pickPhoto(e.id) }, e.src ? 'Replace photo' : 'Add a photo'), e.src ? h('button.btn.sm', { onclick: () => { if (isExtra(e.id)) set({ src: null }); else { delete S.photos[e.id]; changed(); commit(); } renderInspector(); } }, 'Remove') : null));
    p.append(h('h3', 'Look'), h('div.row', h('select.grow', { onchange: ev => set({ filter: ev.target.value }) }, [['none', 'Original colours'], ['duotone', 'Duotone (theme colours)'], ['mono', 'Black and white'], ['tint', 'Soft tint'], ['silhouette', 'Silhouette']].map(([v, l]) => h('option', { value: v, selected: (e.filter || 'none') === v }, l)))));
    p.append(slider('Brightness', e.bright || 0, -0.5, 0.5, 0.01, v => set({ bright: v }, false)), slider('Contrast', e.contrast || 0, -0.5, 1, 0.01, v => set({ contrast: v }, false)));
    p.append(h('h3', 'Crop'), slider('Zoom', e.zoom || 1, 1, 3, 0.01, v => set({ zoom: v }, false)), slider('Across', e.px ?? 0.5, 0, 1, 0.01, v => set({ px: v }, false)), slider('Down', e.py ?? 0.5, 0, 1, 0.01, v => set({ py: v }, false)));
    p.append(h('h3', 'Frame'), h('div.row', h('select.grow', { onchange: ev => set({ mask: ev.target.value === 'rect' ? undefined : ev.target.value }) }, [['rect', 'Rectangle'], ['circle', 'Circle'], ['arch', 'Arch']].map(([v, l]) => h('option', { value: v, selected: (e.mask || 'rect') === v }, l)))));
    p.append(slider('Corners', e.r || 0, 0, Math.min(e.w, e.h) / 2, 1, v => set({ r: v }, false)));
  }
  function pageInspector(p) {
    const t = SCL.tplById(S.tpl), f = SCL.FORMATS[S.fmt], d = getDoc();
    p.append(h('h2', t.name), h('p.sub', `${SCL.CATEGORIES.find(c => c.id === t.cat).label} · ${f.label}` + (f.mm ? ` · ${f.mm[0]} × ${f.mm[1]} mm` : ` · ${f.w} × ${f.h} px`)));
    p.append(h('h3', 'Page'));
    p.append(toggle('University lockup', !S.opt.noLockup, v => { S.opt.noLockup = !v || undefined; changed(true); commit(); }));
    p.append(toggle('QR code (from the link in Words)', !S.opt.noQR, v => { S.opt.noQR = !v || undefined; changed(true); commit(); }));
    // a photo arrives in its own colours; duotone (in the theme's colours) is a choice, never a surprise
    if (d.els.some(e => e.type === 'image' && e.photo)) p.append(toggle('Photo in duotone (theme colours)', !!S.opt.duo, v => { S.opt.duo = v || undefined; changed(true); commit(); }));
    if (S.fmt === 'story') p.append(toggle('Show where Instagram covers the Story', ui.safe, v => { ui.safe = v; requestRender(); }));
    p.append(h('div.btn-row', { style: { marginTop: '8px' } }, h('button.btn.sm', { disabled: !Object.keys(S.over).length && !S.extra.length, onclick: () => { if (!confirm('Put every element back where the layout had it, and remove what you added?')) return; S.over = {}; S.extra = []; S.order = undefined; changed(); commit(); renderInspector(); } }, 'Reset the layout')));
    p.append(h('h3', 'Layers'));
    const L = h('div.layers');
    const all = [...d.els].reverse().filter(e => !e.empty && !/-d$/.test(e.id));
    for (const e of all) {
      const hidden = (S.over[e.id] || {}).hidden;
      L.append(h('div.layer' + (hidden ? '.off' : ''), { style: { cursor: 'pointer' }, onclick: () => { if (!hidden) select(e.id); } },
        h('span.k', e.type[0]), h('span.nm', elName(e)),
        h('button.ib', { title: hidden ? 'Show' : 'Hide', style: { width: '24px', height: '22px', fontSize: '12px' }, onclick: ev => { ev.stopPropagation(); setOver(e.id, { hidden: hidden ? undefined : true }); commit(); renderInspector(); } }, hidden ? 'Show' : '·')));
    }
    // hidden by you, so they can come back
    for (const [id, o] of Object.entries(S.over)) if (o.hidden && !all.find(e => e.id === id)) {
      const e0 = SCL.build({ ...S, over: { ...S.over, [id]: { ...o, hidden: undefined } } }).els.find(x => x.id === id);
      if (e0 && !e0.empty) L.append(h('div.layer.off', h('span.k', e0.type[0]), h('span.nm', elName(e0)), h('button.btn.ghost.sm', { onclick: () => { setOver(id, { hidden: undefined }); commit(); renderInspector(); } }, 'Show')));
    }
    p.append(L);
    p.append(h('h3', 'Keys', h('button.btn.ghost.sm', { onclick: () => openHelp() }, 'All shortcuts')), h('div.kbd',
      h('kbd', 'Double-click'), h('span', 'type on the page'), h('kbd', 'Arrows'), h('span', 'nudge; Shift for 10'), h('kbd', 'Delete'), h('span', 'hide or delete'),
      h('kbd', 'Ctrl Z / Ctrl Y'), h('span', 'undo / redo'), h('kbd', 'Shift + click'), h('span', 'pick several; or drag a box'), h('kbd', 'Space + drag'), h('span', 'move around the page'), h('kbd', 'Ctrl K'), h('span', 'find anything'), h('kbd', 'Ctrl D'), h('span', 'duplicate'), h('kbd', '[ ]'), h('span', 'backward / forward'),
      h('kbd', 'Alt + drag'), h('span', 'no snapping; Alt+click picks what is behind'), h('kbd', 'V'), h('span', 'show or hide ideas'), h('kbd', 'Ctrl 0 / + / −'), h('span', 'fit, zoom')));
  }

  /* ---------------- ideas ----------------
     A drawer under the page (a sheet on iPads and phones). Every tile has its final size before it is drawn,
     so nothing jumps. Picking an idea changes the page only: the set stays where it is and the pick is marked.
     Each idea is "the set's starting style plus one change", so picks never pile up by accident.
     "More like this" builds a new set around an idea, and Back steps out again. */
  const STAR_IDEAS = 'scllt15-studio-star-ideas';
  const ID = { open: false, cat: 'bold', seed: 1, locks: {}, near: false, origin: null, originState: null, list: [], prev: [], token: 0 };
  const IDEA_CATS = [['bold', 'Bold mixes'], ['all', 'All'], ['colour', 'Colours'], ['type', 'Type'], ['layout', 'Layouts'], ['art', 'Artwork'], ['starred', 'Starred']];
  const LOCKS = [['colour', 'Colours'], ['type', 'Type'], ['layout', 'Layout'], ['art', 'Artwork']];
  const starredIdeas = () => { try { return JSON.parse(localStorage.getItem(STAR_IDEAS)) || []; } catch (e) { return []; } };
  const putStarred = l => { try { localStorage.setItem(STAR_IDEAS, JSON.stringify(l.slice(0, 60))); } catch (e) { } };
  const curTheme = () => SCL.ideas.themeOf(S);
  function setTheme(id) { S.theme = id; delete S.palette; changed(); commit(); renderPanel(); ideasStale(); }
  const restoreDiff = style => { const d = {}; for (const k of SCL.ideas.STYLE) d[k] = style[k] === undefined ? null : style[k]; return d; };
  const STAR_SVG = '<svg viewBox="0 0 24 24"><path d="m12 3.6 2.5 5.3 5.8.7-4.3 4 1.1 5.7-5.1-2.8-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z"/></svg>';
  const MORE_SVG = '<svg viewBox="0 0 24 24"><circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><path d="M17 14v6M14 17h6"/></svg>';
  function toggleIdeas(force) {
    const open = force === undefined ? !ID.open : !!force; if (open === ID.open) return;
    ID.open = open; const box = $('#ideas'); box.hidden = !open;
    $('#btn-ideas').setAttribute('aria-expanded', String(open));
    $('#app').classList.toggle('ideas-open', open);
    if (open) { closeSheets('ideas'); if (!ID.list.length || !ID.originState) ideasGenerate(); else renderIdeas(); }
    else ID.token++;
  }
  /* something outside the drawer changed the style: the next set starts from the page as it is now */
  function ideasStale() { ID.prev = []; ID.near = false; if (ID.open) ideasGenerate(); else { ID.list = []; ID.originState = null; } }
  function shuffleIdeas() { ID.seed++; ID.near = false; ID.prev = []; ideasGenerate(); }
  function ideasGenerate() {
    ID.origin = SCL.ideas.pickStyle(S); ID.originState = clone(S);
    if (ID.cat === 'starred') ID.list = starredIdeas().map(x => ({ diff: x.diff, why: x.why }));
    else ID.list = SCL.ideas.generate(S, { cat: ID.cat, seed: ID.seed, locks: ID.locks, near: ID.near, n: 12 });
    for (const it of ID.list) { try { it.key = SCL.ideas.styleKey(SCL.ideas.apply(ID.originState, it.diff)); } catch (e) { it.key = ''; } }
    renderIdeas();
  }
  function ideaAspect() { const f = SCL.FORMATS[S.fmt]; return f.w / f.h; }
  function renderIdeas() {
    const box = $('#ideas'); if (!box) return;
    const ar = ideaAspect(), stars = starredIdeas(), starKeys = new Set(stars.map(x => JSON.stringify(x.diff)));
    box.innerHTML = '';
    const chips = h('div.chips', { role: 'tablist', 'aria-label': 'Kinds of ideas' }, IDEA_CATS.map(([id, l]) => h('button.chip' + (ID.cat === id && !ID.near ? '.on' : ''), { role: 'tab', 'aria-selected': String(ID.cat === id && !ID.near), onclick: () => { ID.cat = id; ID.near = false; ID.prev = []; ideasGenerate(); } }, l)));
    const keep = h('div.keep', h('span', 'Keep'), LOCKS.map(([k, l]) => h('button', { 'aria-pressed': String(!!ID.locks[k]), title: `Keep the ${l.toLowerCase()} as they are in new ideas`, onclick: () => { ID.locks = { ...ID.locks, [k]: !ID.locks[k] }; ideasGenerate(); } }, l)));
    const back = ID.prev.length ? h('button.btn.ghost.sm', { title: 'Back to the set before', onclick: () => { const p = ID.prev.pop(); Object.assign(ID, p); renderIdeas(); } }, '‹ Back')
      : h('button.btn.ghost.sm', { disabled: SCL.ideas.styleKey(S) === SCL.ideas.styleKey(ID.originState || S), title: 'Go back to how the page looked before you picked an idea', onclick: backToStart }, 'Undo pick');
    const acts = h('div.acts', ID.cat !== 'starred' ? h('button.setno', { title: 'Every set has a number. The same number brings back the same ideas for this design. Click to type one.', onclick: () => { const v = prompt('Open set number', String(ID.seed)); if (v && /^\d+$/.test(v.trim())) { ID.seed = +v.trim(); ID.near = false; ID.prev = []; ideasGenerate(); } } }, (ID.near ? 'Near your pick · ' : '') + 'Set ' + ID.seed) : null,
      back, ID.cat !== 'starred' ? h('button.btn.sm', { title: 'A new set (Shift+V)', onclick: shuffleIdeas }, 'New set') : null,
      h('button.ib', { 'aria-label': 'Close ideas', title: 'Close (V)', onclick: () => toggleIdeas(false), html: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>' }));
    box.append(h('div.ideas-head', chips, keep, acts));
    const grid = h('div.ideas-grid', { style: { '--tile': ar < 0.8 ? '138px' : ar > 1.3 ? '220px' : '168px' } });
    if (!ID.list.length) grid.append(h('div.ideas-empty', ID.cat === 'starred' ? 'Star an idea with ☆ and it waits here, for any design.' : 'Every idea is turned off by Keep. Let one go to see ideas again.'));
    const now = SCL.ideas.styleKey(S);
    for (const it of ID.list) {
      const cv = h('canvas', { 'aria-hidden': 'true' }), isStar = starKeys.has(JSON.stringify(it.diff));
      const tile = h('div.idea' + (it.key === now ? '.on' : ''),
        h('button.idea-pic', { style: { '--ar': `${ar}` }, title: it.why + '. Click to use it.', onclick: () => pickIdea(it) }, cv, h('span.using', 'Using')),
        h('div.idea-cap', h('span.why', it.why),
          h('button.ib.star' + (isStar ? '.on' : ''), { title: isStar ? 'Starred. Click to take the star off' : 'Star it, to find it again in Starred', 'aria-label': 'Star', onclick: ev => { ev.stopPropagation(); starIdea(it, ev.currentTarget); }, html: STAR_SVG }),
          ID.cat !== 'starred' ? h('button.ib', { title: 'More like this', 'aria-label': 'More like this', onclick: () => moreLike(it), html: MORE_SVG }) : null));
      tile._it = tile.querySelector('canvas')._it = it; grid.append(tile);
    }
    box.append(grid);
    drawIdeaTiles(grid);
  }
  function drawIdeaTiles(grid) {
    const tok = ++ID.token, tiles = [...grid.querySelectorAll('.idea')], base = ID.originState; let i = 0;
    const step = () => {
      if (tok !== ID.token || !ID.open) return;
      const t0 = performance.now();
      while (i < tiles.length && performance.now() - t0 < 28) {
        const el = tiles[i++], cv = el.querySelector('canvas'), w = el.querySelector('.idea-pic').clientWidth || 160;
        try { const src = SCL.toCanvas(SCL.build(SCL.ideas.apply(base, el._it.diff)), { width: Math.min(480, Math.round(w * dpr())) }); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); el.classList.add('ready'); }
        catch (e) { console.warn(e); el.classList.add('ready'); }
      }
      if (i < tiles.length) setTimeout(step, 12);
    };
    requestAnimationFrame(step);
  }
  function markIdeas() {
    if (!ID.open) return; const now = SCL.ideas.styleKey(S);
    document.querySelectorAll('#ideas .idea').forEach(t => t.classList.toggle('on', !!t._it && t._it.key === now));
    const u = [...document.querySelectorAll('#ideas .acts .btn')].find(b => b.textContent === 'Undo pick'); if (u) u.disabled = now === SCL.ideas.styleKey(ID.originState || S);
  }
  function pickIdea(it) {
    if (editing) finishEdit();
    const was = S.tpl;
    S = SCL.ideas.apply(SCL.ideas.apply(S, restoreDiff(ID.origin)), it.diff);
    if (sel && !findEl(sel)) sel = null; if (S.tpl !== was) sel = null;
    changed(true); commit(); syncTop(); if (tab === 'design' || tab === 'templates') renderPanel(); renderInspector(); guide('layout');
  }
  function backToStart() { if (!ID.originState) return; S = SCL.ideas.apply(S, restoreDiff(ID.origin)); if (sel && !findEl(sel)) sel = null; changed(true); commit(); syncTop(); if (tab === 'design') renderPanel(); renderInspector(); }
  function moreLike(it) {
    ID.prev.push({ cat: ID.cat, seed: ID.seed, near: ID.near, origin: ID.origin, originState: ID.originState, list: ID.list });
    pickIdea(it); ID.near = true; ID.seed = 1 + (SCL.hash(it.key) % 900); ideasGenerate();
  }
  function starIdea(it, btn) {
    const l = starredIdeas(), k = JSON.stringify(it.diff), i = l.findIndex(x => JSON.stringify(x.diff) === k);
    if (i >= 0) { l.splice(i, 1); say('Star taken off'); } else { l.unshift({ diff: it.diff, why: it.why, t: Date.now() }); say('Starred. Find it under Starred in Ideas.'); }
    putStarred(l); btn.classList.toggle('on', i < 0); btn.title = i < 0 ? 'Starred. Click to take the star off' : 'Star it';
    if (ID.cat === 'starred') ideasGenerate();
  }
  $('#btn-ideas').addEventListener('click', () => toggleIdeas());

  /* ---------------- download ---------------- */
  function printScale(f, dpi) {
    const wIn = f.mm[0] / 25.4, hIn = f.mm[1] / 25.4, max = 36e6; let d = dpi;
    if (wIn * hIn * d * d > max) d = Math.floor(Math.sqrt(max / (wIn * hIn)));
    return { dpi: d, scale: wIn * d / f.w };
  }
  const ex = { type: null, q: 2, dpi: 300, bleed: false };
  function openExport() {
    const f = SCL.FORMATS[S.fmt], print = !!f.mm, dlg = $('#dlg');
    if (!ex.type || ex._auto) { ex.type = print ? 'pdf' : 'png'; ex._auto = true; }
    const body = h('div.body'), prog = h('div.prog', h('i'));
    const opt = (k, v, title, sub) => h('button.opt' + (ex[k] === v ? '.on' : ''), { onclick: () => { ex[k] = v; ex._auto = false; draw_(); } }, h('b', title), h('span', sub));
    function draw_() {
      body.innerHTML = '';
      body.append(h('h3', 'File'), h('div.opts', opt('type', 'png', 'PNG', 'Sharpest. For social media and screens.'), opt('type', 'jpg', 'JPG', 'Smaller file, for WhatsApp and email.'), opt('type', 'pdf', 'PDF', print ? 'For the printer, at the true paper size.' : 'One page, to share or print.')));
      if (print) {
        const ps = d => printScale(f, d);
        body.append(h('h3', 'Quality'), h('div.opts', opt('dpi', 300, `Print, ${ps(300).dpi} dpi`, `${Math.round(f.mm[0] / 25.4 * ps(300).dpi)} × ${Math.round(f.mm[1] / 25.4 * ps(300).dpi)} px`), opt('dpi', 150, `Draft, ${ps(150).dpi} dpi`, 'Quicker, smaller file')));
        if (ps(300).dpi < 300) body.append(h('div.note', `At ${f.mm[0]} × ${f.mm[1]} mm the studio saves at ${ps(300).dpi} dpi so the browser can manage it. Large banners are seen from a distance, so this prints well.`));
        if (ex.type === 'pdf') body.append(toggle('Add 3 mm bleed and crop marks (ask the print shop if they want this)', ex.bleed, v => { ex.bleed = v; }));
      } else body.append(h('h3', 'Size'), h('div.opts', opt('q', 1, `${f.w} × ${f.h}`, 'Standard size'), opt('q', 2, `${f.w * 2} × ${f.h * 2}`, 'Double, extra sharp')));
      body.append(prog);
    }
    draw_();
    try { const n = checkDesign().filter(c => c.lvl !== 'info').length; if (n) body.prepend(h('div.note', { style: { marginBottom: '14px' } }, h('b', `${n} ${n === 1 ? 'thing' : 'things'} may need a look first. `), h('button.btn.sm', { onclick: () => { dlg.close(); openCheck(); } }, 'Check'))); } catch (e) { }
    const t = SCL.tplById(S.tpl), cat = SCL.CATEGORIES.find(c => c.id === t.cat);
    const kitFmts = [...new Set([...cat.fmts, ...(['poster', 'post', 'story', 'banner', 'deadline', 'countdown'].includes(cat.id) ? ['ig45', 'ig11', 'story', 'wa', 'web', 'a4'] : [])])];
    dlg.innerHTML = '';
    dlg.append(h('header', h('h2', 'Download'), h('button.ib', { 'aria-label': 'Close', onclick: () => dlg.close() }, '×')), body,
      h('footer',
        h('button.btn.ghost', { title: kitFmts.map(k => SCL.FORMATS[k].label).join(', '), onclick: () => run(async () => kit(kitFmts, prog)) }, `Every size (${kitFmts.length} pictures)`),
        navigator.clipboard && window.ClipboardItem ? h('button.btn', { onclick: () => run(copyPic) }, 'Copy picture') : null,
        h('button.btn.primary', { onclick: () => run(() => exportOne(prog)) }, 'Download')));
    async function run(fn) { dlg.querySelectorAll('footer button').forEach(b => b.disabled = true); try { await fn(); } catch (e) { console.error(e); say('That did not work: ' + e.message); } dlg.querySelectorAll('footer button').forEach(b => b.disabled = false); }
    dlg.showModal();
  }
  function fileName(fmt) { return IO.slug(($('#doc-name').value || 'design') + '-' + SCL.FORMATS[fmt || S.fmt].label); }
  async function exportOne(prog) {
    const f = SCL.FORMATS[S.fmt], d = getDoc(), print = !!f.mm, bar = prog.querySelector('i');
    bar.style.width = '20%'; await tick();
    if (ex.type === 'pdf') {
      const sc = print ? printScale(f, ex.dpi).scale : ex.q, bleed = print && ex.bleed ? 3 * f.w / f.mm[0] : 0;
      const cv = SCL.toCanvas(d, { scale: sc, bleed }); bar.style.width = '70%'; await tick();
      const mm = print ? f.mm : [f.w * 25.4 / 96, f.h * 25.4 / 96];
      const pdf = IO.pdf([{ jpeg: await IO.canvasBytes(cv, 'image/jpeg', 0.93), wMm: mm[0], hMm: mm[1], bleedMm: bleed ? 3 : 0, marks: !!bleed }], { title: design.name });
      IO.download(pdf, fileName() + '.pdf', 'application/pdf');
    } else {
      const cv = SCL.toCanvas(d, { scale: print ? printScale(f, ex.dpi).scale : ex.q }); bar.style.width = '70%'; await tick();
      const jpg = ex.type === 'jpg';
      IO.download(await IO.canvasBytes(cv, jpg ? 'image/jpeg' : 'image/png', 0.92), fileName() + (jpg ? '.jpg' : '.png'), jpg ? 'image/jpeg' : 'image/png');
    }
    bar.style.width = '100%'; guide('download'); say('Saved to your downloads'); setTimeout(() => { bar.style.width = '0'; }, 900);
  }
  async function kit(fmts, prog) {
    const files = [], bar = prog.querySelector('i');
    for (let i = 0; i < fmts.length; i++) {
      const st = withFormat(S, fmts[i]), f = SCL.FORMATS[fmts[i]];
      const cv = SCL.toCanvas(SCL.build(st), { scale: f.mm ? printScale(f, 150).scale : 1 });
      files.push({ name: `${String(i + 1).padStart(2, '0')}-${fileName(fmts[i])}.png`, data: await IO.canvasBytes(cv) });
      bar.style.width = Math.round((i + 1) / fmts.length * 100) + '%'; await tick();
    }
    IO.download(IO.zip(files), IO.slug($('#doc-name').value || 'design') + '-every-size.zip', 'application/zip');
    guide('download'); say('Every size saved, in one ZIP'); setTimeout(() => { bar.style.width = '0'; }, 900);
  }
  async function copyPic() {
    const cv = SCL.toCanvas(getDoc(), { scale: SCL.FORMATS[S.fmt].mm ? 1 : 1 });
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); say('Copied. Paste it into WhatsApp, Slides or Word.');
  }
  $('#btn-export').addEventListener('click', openExport);
  $('#btn-save').addEventListener('click', () => { touched = true; keepVersion(true); saveNow(true); });
  $('#undo').addEventListener('click', undo); $('#redo').addEventListener('click', redo);
  $('#zoom-in').addEventListener('click', () => zoomTo(ui.zoom * 1.2)); $('#zoom-out').addEventListener('click', () => zoomTo(ui.zoom / 1.2)); $('#zoom-fit').addEventListener('click', fit);
  $('#zoom-val').addEventListener('click', ev => {
    const old = $('.zmenu'); if (old) { old.remove(); return; }
    const m = h('div.zmenu', [['Fit to screen', () => fit()], ['Fill the width', () => { const d = getDoc(); zoomTo((wrapEl.clientWidth - 72) / d.w); }], ['50%', () => zoomTo(0.5)], ['100%', () => zoomTo(1)], ['200%', () => zoomTo(2)]]
      .map(([l, f]) => h('button', { onclick: () => { m.remove(); f(); } }, l)));
    ev.currentTarget.parentElement.append(m);
    setTimeout(() => window.addEventListener('pointerdown', function off(e2) { if (!m.contains(e2.target)) { m.remove(); window.removeEventListener('pointerdown', off); } }), 0);
  });
  $('#doc-name').addEventListener('change', () => { touched = true; scheduleSave(); });
  // drop pictures straight onto the page
  $('#stage').addEventListener('dragover', e => e.preventDefault());
  $('#stage').addEventListener('drop', async e => { e.preventDefault(); const bn = e.dataTransfer.getData('text/x-scl-brand'); if (bn) { placeBrand(bn, toDesign(e)); return; } const ids = await addFiles([...e.dataTransfer.files]); if (!ids.length) return; const [px, py] = toDesign(e), hitEl = hit(px, py, true); placePhoto(ids[0], hitEl && hitEl.type === 'image' ? hitEl.id : null); });
  window.addEventListener('paste', async e => { if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; const fs = [...(e.clipboardData || {}).files || []].filter(f => /^image\//.test(f.type)); if (!fs.length) { const t = e.clipboardData && e.clipboardData.getData('text/plain'); if (t && t.startsWith(CLIP_MARK)) { e.preventDefault(); pasteFromText(t); } else if (!t) { let lc = null; try { lc = localStorage.getItem(CLIP_KEY); } catch (er) { } if (lc) pasteFromText(lc); } return; } const ids = await addFiles(fs); if (ids.length) placePhoto(ids[0]); });

  let toastT = 0;
  function say(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }

  /* ================= easier and smarter: light mode, start screen, search, quick bar, checks, help =================
     Ideas learned from open-source editors (no code copied): Excalidraw's welcome screen and command palette,
     tldraw's single list of actions that feeds menus, shortcuts and the help sheet, and the Canva-style toolbar
     that floats over whatever is selected. */
  const IC = {
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
    minus: '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 10h10M4 14h16M4 18h10"/></svg>',
    center: '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 10h10M4 14h16M7 18h10"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M4 6h16M10 10h10M4 14h16M10 18h10"/></svg>',
    middle: '<svg viewBox="0 0 24 24"><path d="M12 3v18"/><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>',
    dup: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></svg>',
    up: '<svg viewBox="0 0 24 24"><rect x="9" y="4" width="11" height="11" rx="1.5"/><path d="M4 9v10a1 1 0 0 0 1 1h10"/></svg>',
    down: '<svg viewBox="0 0 24 24"><rect x="4" y="9" width="11" height="11" rx="1.5"/><path d="M9 4h10a1 1 0 0 1 1 1v10"/></svg>',
    bin: '<svg viewBox="0 0 24 24"><path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13"/></svg>',
    eyeoff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 6c5 0 8.5 4.5 9.5 6-.5.8-1.6 2.2-3.1 3.5M6.6 7.6C4.7 8.9 3.3 10.8 2.5 12c1 1.5 4.5 6 9.5 6 1.6 0 3-.4 4.3-1"/></svg>',
    photo: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="1.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
    al: '<svg viewBox="0 0 24 24"><path d="M4 3v18"/><rect x="7" y="6" width="12" height="4" rx="1"/><rect x="7" y="14" width="8" height="4" rx="1"/></svg>',
    ac: '<svg viewBox="0 0 24 24"><path d="M12 3v18"/><rect x="5" y="6" width="14" height="4" rx="1"/><rect x="7" y="14" width="10" height="4" rx="1"/></svg>',
    ar: '<svg viewBox="0 0 24 24"><path d="M20 3v18"/><rect x="5" y="6" width="12" height="4" rx="1"/><rect x="9" y="14" width="8" height="4" rx="1"/></svg>',
    at: '<svg viewBox="0 0 24 24"><path d="M3 4h18"/><rect x="6" y="7" width="4" height="12" rx="1"/><rect x="14" y="7" width="4" height="8" rx="1"/></svg>',
    am: '<svg viewBox="0 0 24 24"><path d="M3 12h18"/><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="7" width="4" height="10" rx="1"/></svg>',
    ab: '<svg viewBox="0 0 24 24"><path d="M3 20h18"/><rect x="6" y="5" width="4" height="12" rx="1"/><rect x="14" y="9" width="4" height="8" rx="1"/></svg>',
    sx: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="4" height="10" rx="1"/><rect x="10" y="7" width="4" height="10" rx="1"/><rect x="17" y="7" width="4" height="10" rx="1"/></svg>',
    sy: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="4" rx="1"/><rect x="7" y="10" width="10" height="4" rx="1"/><rect x="7" y="17" width="10" height="4" rx="1"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
    unlock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 7.6-1.7"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/></svg>'
  };
  const svgIn = (k, label) => [h('span', { html: IC[k], style: { display: 'contents' } }), label ? h('span', label) : null];

  /* light and dark */
  const MODE = 'scllt15-studio-ui';
  function setMode(m) {
    document.documentElement.dataset.ui = m;
    try { localStorage.setItem(MODE, m); } catch (e) { }
    const b = $('#btn-mode'); b.innerHTML = m === 'light' ? IC.moon : IC.sun; b.title = m === 'light' ? 'Dark mode' : 'Light mode';
  }
  const toggleMode = () => setMode(document.documentElement.dataset.ui === 'light' ? 'dark' : 'light');
  setMode(document.documentElement.dataset.ui === 'dark' ? 'dark' : 'light');
  $('#btn-mode').addEventListener('click', toggleMode);

  function setTab(t) { tab = t; document.querySelectorAll('#rail button').forEach(x => x.classList.toggle('on', x.dataset.tab === t)); renderPanel(); }
  $('#btn-details').addEventListener('click', () => toggleInsp());
  const TAB_NAMES = { templates: 'Templates', design: 'Style', text: 'Words', elements: 'Add', brand: 'Brand', photos: 'Photos', batch: 'Many at once', saved: 'My designs' };

  /* one list of actions: the search box, the keyboard and the help sheet all read it */
  const ACTIONS = [];
  const act = (label, group, run, keys, when) => ACTIONS.push({ label, group, run, keys: keys || [], when });
  const selected = () => sel && findEl(sel);
  const selText = () => { const e = selected(); return e && e.type === 'text' ? e : null; };
  act('Start something new', 'Design', () => openStart(), ['N']);
  act('Download', 'Design', () => openExport(), ['Ctrl', 'E']);
  act('Save now', 'Design', () => { touched = true; saveNow(true); }, ['Ctrl', 'S']);
  act('Check my design', 'Design', () => openCheck(), ['C']);
  act('Show or hide ideas', 'Design', () => toggleIdeas(), ['V']);
  act('A new set of ideas', 'Design', () => { if (!ID.open) toggleIdeas(true); shuffleIdeas(); }, ['Shift', 'V']);
  act('Copy', 'Selection', () => copyEls(picked()), ['Ctrl', 'C']);
  act('Cut', 'Selection', () => { const ids = picked(); if (!ids.length) return; copyEls(ids); ids.length > 1 ? removeMany(ids) : remove(ids[0]); }, ['Ctrl', 'X']);
  act('Paste', 'Selection', () => pasteEls(), ['Ctrl', 'V']);
  act('Copy style', 'Selection', () => { if (sel && sel !== GROUP) copyStyle(sel); }, ['Ctrl', 'Alt', 'C']);
  act('Paste style', 'Selection', () => pasteStyle(picked()), ['Ctrl', 'Alt', 'V']);
  act('Lock or unlock', 'Selection', () => { const ids = picked(); if (ids.length) setLocked(ids, !ids.every(id => findEl(id).locked)); }, ['Ctrl', 'Shift', 'L']);
  act('Move the view (hand)', 'View', () => setHand(!ui.hand), ['H']);
  act('History of steps', 'View', () => openHistory($('#btn-hist')), []);
  act('Saved versions', 'View', () => openVersions($('#btn-hist')), []);
  act('Undo', 'Edit', () => undo(), ['Ctrl', 'Z']);
  act('Redo', 'Edit', () => redo(), ['Ctrl', 'Y']);
  act('Type on the page', 'Selection', () => startEdit(selText()), ['Enter'], () => !!selText());
  act('Make the words bigger', 'Selection', () => bump(1.1), ['Ctrl', ']'], () => !!selText());
  act('Make the words smaller', 'Selection', () => bump(1 / 1.1), ['Ctrl', '['], () => !!selText());
  act('Duplicate', 'Selection', () => duplicate(sel), ['Ctrl', 'D'], () => !!selected());
  act('Bring forward', 'Selection', () => reorder(sel, 1), [']'], () => !!selected());
  act('Send backward', 'Selection', () => reorder(sel, -1), ['['], () => !!selected());
  act('Centre on the page, across', 'Selection', () => alignTo('cx'), ['Shift', 'C'], () => !!selected());
  act('Centre on the page, up and down', 'Selection', () => alignTo('cy'), ['Shift', 'M'], () => !!selected());
  act('Delete or hide', 'Selection', () => remove(sel), ['Delete'], () => !!selected());
  act('Pick everything on the page', 'Edit', () => selectAll(), ['Ctrl', 'A']);
  act('Pick several things', 'Edit', null, ['Shift', 'Click'], () => false);
  act('Line up left edges', 'Several picked', () => lineUp('l'), [], () => sel === GROUP);
  act('Line up centres', 'Several picked', () => lineUp('cx'), [], () => sel === GROUP);
  act('Line up tops', 'Several picked', () => lineUp('t'), [], () => sel === GROUP);
  act('Space out evenly across', 'Several picked', () => spaceOut('x'), [], () => sel === GROUP);
  act('Space out evenly down', 'Several picked', () => spaceOut('y'), [], () => sel === GROUP);
  act('Select nothing', 'Selection', () => select(null), ['Esc'], () => !!selected());
  act('Move a little', 'Selection', null, ['Arrows'], () => false);
  act('Move further', 'Selection', null, ['Shift', 'Arrows'], () => false);
  act('Fit the page on screen', 'View', () => fit(), ['Ctrl', '0']);
  act('Zoom in', 'View', () => zoomTo(ui.zoom * 1.2), ['Ctrl', '+']);
  act('Zoom out', 'View', () => zoomTo(ui.zoom / 1.2), ['Ctrl', '−']);
  act('Actual size (100%)', 'View', () => zoomTo(1), ['Ctrl', '1']);
  act('Move around the page', 'View', null, ['Space', 'Drag'], () => false);
  act('Switch light and dark mode', 'View', () => toggleMode(), ['Shift', 'L']);
  act('Search everything', 'View', () => openPalette(), ['Ctrl', 'K']);
  act('Keyboard shortcuts and help', 'View', () => openHelp(), ['?']);
  Object.keys(TAB_NAMES).forEach((t, i) => act('Open ' + TAB_NAMES[t], 'Panels', () => setTab(t), [String(i + 1)]));
  act('Language: English', 'Language', () => setLang('en'));
  act('Language: Arabic', 'Language', () => setLang('ar'));
  act('Language: English and Arabic', 'Language', () => setLang('bi'));
  function setLang(l) { S.lang = l; sel = null; changed(true); commit(); syncTop(); renderPanel(); renderInspector(); ideasStale(); }

  function bump(f) {
    const e = selText(); if (!e) return;
    setOver(e.id, { size: Math.round(clamp(e.size * f, 4, 2000) * 10) / 10 }); placeSel(); commitSoon(); renderQbar(true);
  }
  function alignTo(k) {
    const e = selected(); if (!e) return; const d = getDoc(), eh = e.h || SCL.measure(d, e).h || 0;
    const v = { l: { x: 0 }, cx: { x: (d.w - e.w) / 2 }, r: { x: d.w - e.w }, t: { y: 0 }, cy: { y: (d.h - eh) / 2 }, b: { y: d.h - eh } }[k];
    // keep a small margin on the edges, like the layouts do
    const m = Math.min(d.w, d.h) * 0.06;
    if (k === 'l') v.x = m; if (k === 'r') v.x = d.w - e.w - m; if (k === 't') v.y = m; if (k === 'b') v.y = d.h - eh - m;
    setOver(e.id, v); placeSel(); commit(); renderInspector();
  }

  /* ---------- the hint line ---------- */
  function updateHint() {
    const e = selected(), hn = $('#hint'); if (!hn) return;
    let t;
    if (sel === GROUP) t = '<b>Drag</b> any of them to move them together. <b>Shift-click</b> adds or takes one away. The corners resize them all.';
    else if (!e) t = '<b>Click</b> to pick, <b>drag on empty space</b> to pick several. <b>Double-click</b> words to type. <b>Space-drag</b> moves around. <b>Ctrl K</b> finds anything.';
    else if (e.type === 'text') t = '<b>Double-click</b> to type. Drag the <b>corners</b> to resize, the <b>sides</b> to change the width.';
    else if (e.type === 'image') t = '<b>Double-click</b> or drop a picture here to add a photo.';
    else if (isBackdrop(e)) t = 'This is the background. Hold <b>Alt</b> to drag it.';
    else t = 'Drag to move. <b>Shift</b> while turning snaps to 15°. <b>Alt</b> turns off snapping.';
    hn.innerHTML = t;
  }

  /* ---------- the quick bar over the selection ---------- */
  function qb(icon, label, title, on, cls) { return h('button' + (cls ? '.' + cls : ''), { title, 'aria-label': title, onclick: ev => { ev.stopPropagation(); on(); } }, svgIn(icon, label)); }
  function renderQbar(force) {
    const bar = $('#qbar');
    if (sel === GROUP) {
      const ids = grouped(); if (ids.length < 2 || (drag && drag.moved) || editing) { bar.hidden = true; return; }
      const key = 'g' + ids.length;
      if (force || bar.dataset.for !== key) {
        bar.dataset.for = key; bar.innerHTML = '';
        bar.append(qb('al', '', 'Line up left edges', () => lineUp('l')), qb('ac', '', 'Line up centres', () => lineUp('cx')), qb('ar', '', 'Line up right edges', () => lineUp('r')), h('i.sep'),
          qb('at', '', 'Line up tops', () => lineUp('t')), qb('am', '', 'Line up middles', () => lineUp('cy')), qb('ab', '', 'Line up bottoms', () => lineUp('b')), h('i.sep'),
          qb('sx', '', 'Space out evenly across', () => spaceOut('x')), qb('sy', '', 'Space out evenly down', () => spaceOut('y')), h('i.sep'),
          qb('dup', '', 'Duplicate all (Ctrl+D)', () => duplicateMany(grouped())), qb('bin', '', 'Delete or hide all (Delete)', () => removeMany(grouped()), 'danger'));
      }
      bar.hidden = false;
      const B = boundsOf(ids), z = ui.zoom, bw = bar.offsetWidth || 340, bh = bar.offsetHeight || 40, d = getDoc();
      let top = B.y * z - bh - 34; if (top + $('#board').offsetTop - wrapEl.scrollTop < 8) top = (B.y + B.h) * z + 14;
      bar.style.left = clamp((B.x + B.w / 2) * z - bw / 2, -40, Math.max(-40, d.w * z - bw + 40)) + 'px'; bar.style.top = top + 'px'; keepInView(bar);
      return;
    }
    const e = selected();
    if (!e || e.hidden || editing || (drag && drag.moved) || isBackdrop(e)) { bar.hidden = true; return; }
    const key = e.id + '|' + e.type + '|' + (e.align || '') + '|' + Math.round(e.size || 0) + (e.locked ? '|L' : '');
    if (force || bar.dataset.for !== key) {
      bar.dataset.for = key; bar.innerHTML = '';
      if (e.locked) bar.append(qb('unlock', 'Locked. Unlock', 'Unlock it (Ctrl+Shift+L)', () => setLocked([e.id], false)), qb('more', '', 'More (right click)', () => { const r = bar.getBoundingClientRect(); openContextMenu(r.left, r.bottom); }));
      else {
      if (e.type === 'text') {
        const nextAl = { left: 'center', center: 'right', right: 'left' }[e.align || 'left'];
        bar.append(qb('edit', 'Edit', 'Type on the page (Enter)', () => startEdit(e)), h('i.sep'),
          qb('minus', '', 'Smaller (Ctrl+[)', () => bump(1 / 1.1)), h('span.sz', String(Math.round(e.size))), qb('plus', '', 'Bigger (Ctrl+])', () => bump(1.1)),
          qb(nextAl === 'center' ? 'left' : nextAl === 'right' ? 'center' : 'right', '', 'Alignment: ' + (e.align || 'left') + '. Click for ' + nextAl, () => { setOver(e.id, { align: nextAl }); commit(); renderInspector(); renderQbar(true); }), h('i.sep'));
      }
      if (e.type === 'image') bar.append(qb('photo', e.src ? 'Replace' : 'Add photo', 'Choose a photo', () => pickPhoto(e.id)), h('i.sep'));
      bar.append(qb('middle', '', 'Centre across the page (Shift+C)', () => alignTo('cx')),
        qb('dup', '', 'Duplicate (Ctrl+D)', () => duplicate(e.id)),
        qb('up', '', 'Bring forward (])', () => reorder(e.id, 1)), qb('down', '', 'Send backward ([)', () => reorder(e.id, -1)),
        qb('lock', '', 'Lock in place (Ctrl+Shift+L)', () => setLocked([e.id], true)),
        isExtra(e.id) ? qb('bin', '', 'Delete (Delete)', () => remove(e.id), 'danger') : qb('eyeoff', '', 'Hide (Delete). Bring it back from Layers.', () => remove(e.id), 'danger'),
        qb('more', '', 'More: copy, paste, style, order (right click)', () => { const r = bar.getBoundingClientRect(); openContextMenu(r.left, r.bottom); }));
      }
    }
    bar.hidden = false;
    const z = ui.zoom, wrap = $('#board-wrap'), bw = bar.offsetWidth || 260, bh = bar.offsetHeight || 40;
    const eh = Math.max(e.h || 0, 4), d = getDoc();
    let left = (e.x + e.w / 2) * z - bw / 2, top = e.y * z - bh - 34;
    if (top + $('#board').offsetTop - wrap.scrollTop < 8) top = (e.y + eh) * z + 14;
    left = clamp(left, -40, Math.max(-40, d.w * z - bw + 40));
    bar.style.left = left + 'px'; bar.style.top = top + 'px'; keepInView(bar);
  }
  /* the quick bar never runs off the screen, even when the page is wider than a phone */
  function keepInView(bar) {
    const W = $('#board-wrap').getBoundingClientRect(); bar.style.maxWidth = ''; bar.style.overflowX = '';
    let r = bar.getBoundingClientRect();
    if (r.width > W.width - 12) { bar.style.maxWidth = (W.width - 12) + 'px'; bar.style.overflowX = 'auto'; r = bar.getBoundingClientRect(); }
    let dx = 0; if (r.left < W.left + 6) dx = W.left + 6 - r.left; else if (r.right > W.right - 6) dx = W.right - 6 - r.right;
    if (dx) bar.style.left = (parseFloat(bar.style.left) + dx) + 'px';
  }

  /* ---------- the start screen ---------- */
  const CAT_ORDER = ['poster', 'post', 'story', 'certificate', 'badge', 'programme', 'speaker', 'presenter', 'countdown', 'deadline', 'slide', 'sign', 'banner', 'quote', 'thanks', 'tent', 'highlight'];
  const CAT_NOTE = { poster: 'A3 and A4 for walls and notice boards', post: 'Square and 4:5 for Instagram', story: 'Full-screen, 9:16', deadline: 'Reminders before abstracts close', countdown: 'Days to go, worked out for you', speaker: 'Keynote and invited speakers', presenter: 'One card for each presenter', quote: 'A line from a talk or a book', thanks: 'For after the day', slide: '16:9 for the hall screens', banner: 'Website, email and roll-up', sign: 'Room names and arrows', badge: 'Print a whole sheet at once', tent: 'Folded name cards for tables', certificate: 'One for each name, from a list', programme: 'Paste the schedule from Excel', highlight: 'Round covers for Story highlights' };
  async function openStart(first) {
    const dlg = $('#start'); dlg.innerHTML = '';
    const body = h('div.body');
    dlg.append(h('header', h('div', h('h2', first ? 'What are you making today?' : 'Start something new'), h('p.start-hello', 'Pick a kind. You can change the layout, size and colours at any time.')),
      h('button.ib', { 'aria-label': 'Close', onclick: () => dlg.close() }, '×')), body);
    let recs = []; try { recs = (await IO.listDesigns('static')).slice(0, 4); } catch (e) { }
    if (recs.length) {
      body.append(h('h3', 'Carry on with'));
      const r = h('div.recent');
      for (const rec of recs) r.append(h('button.list-item', { onclick: () => { loadRecord(rec); dlg.close(); } },
        h('span.th', rec.thumb ? h('img', { src: rec.thumb, alt: '' }) : null), h('span.meta', h('b', rec.name), h('span', new Date(rec.updated).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })))));
      body.append(r, h('h3', 'Or start something new'));
    }
    const g = h('div.start-grid'); body.append(g);
    const jobs = [];
    for (const id of CAT_ORDER) {
      const c = SCL.CATEGORIES.find(x => x.id === id); if (!c) continue;
      const t = SCL.TEMPLATES.find(x => x.cat === id); if (!t) continue;
      const cv = h('canvas');
      g.append(h('button.start-card', { onclick: () => { dlg.close(); startKind(c, t); } }, h('span.pic', cv), h('b', c.label), h('span', CAT_NOTE[id] || '')));
      jobs.push([cv, t]);
    }
    if (!dlg.open) dlg.showModal();
    let i = 0; const step = () => { if (i >= jobs.length || !dlg.open) return; const [cv, t] = jobs[i++]; try { const src = SCL.toCanvas(SCL.build(thumbState(t)), { width: 260 }); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); } catch (e) { } setTimeout(step, 0); };
    setTimeout(step, 20);
  }
  function startKind(c, t) {
    if (editing) finishEdit();
    newDesign(t.id); catFilter = c.id; query = ''; setTab('templates');
    if (!guideState().hidden) showGuide(true);
    say(c.label + ': pick a layout on the left, then change the words');
  }

  /* ---------- getting started ---------- */
  const GUIDE = 'scllt15-studio-guide';
  const STEPS = [['layout', 'Pick a layout you like, or press Ideas under the page'], ['words', 'Change the words: double-click them on the page'], ['check', 'Press Check to catch small text and sample words'], ['download', 'Download it']];
  const guideState = () => { try { return JSON.parse(localStorage.getItem(GUIDE)) || { done: [] }; } catch (e) { return { done: [] }; } };
  const putGuide = g => { try { localStorage.setItem(GUIDE, JSON.stringify(g)); } catch (e) { } };
  function guide(step) { const g = guideState(); if (g.done.includes(step)) return; g.done.push(step); putGuide(g); if ($('.coach')) showGuide(); }
  function showGuide(force) {
    const slot = $('#coach-slot'), g = guideState(); slot.innerHTML = '';
    if (g.hidden && !force) return;
    if (force && g.hidden) { g.hidden = false; putGuide(g); }
    const doneN = STEPS.filter(s => g.done.includes(s[0])).length;
    if (doneN === STEPS.length) { if (!force) { g.hidden = true; putGuide(g); say('That is the whole route. Well done.'); } return; }
    const now = STEPS.find(s => !g.done.includes(s[0]));
    slot.append(h('div.coach', h('header', h('b', 'Getting started'), h('span', `${doneN} of ${STEPS.length}`)),
      h('ol', STEPS.map(s => h('li' + (g.done.includes(s[0]) ? '.done' : s === now ? '.now' : ''), s[1]))),
      h('footer', h('button.btn.ghost.sm', { onclick: () => { const x = guideState(); x.hidden = true; putGuide(x); slot.innerHTML = ''; } }, 'Hide'))));
  }

  /* ---------- search everything ---------- */
  function palItems() {
    const out = [];
    for (const a of ACTIONS) if (a.run && (!a.when || a.when())) out.push({ label: a.label, group: a.group === 'Selection' || a.group === 'Several picked' ? 'For what you picked' : 'Actions', keys: a.keys, run: a.run });
    for (const c of SCL.CATEGORIES) for (const t of SCL.TEMPLATES.filter(x => x.cat === c.id)) out.push({ label: t.name, sub: c.label, group: 'Templates', run: () => useTemplate(t.id), find: c.label + ' ' + c.id });
    for (const f of Object.values(SCL.FORMATS)) out.push({ label: 'Size: ' + f.label, sub: f.mm ? `${f.mm[0]} × ${f.mm[1]} mm` : `${f.w} × ${f.h} px`, group: 'Sizes', run: () => changeFormat(f.id) });
    for (const t of SCL.THEMES) out.push({ label: 'Colours: ' + t.name, group: 'Colours', sw: [t.bg, t.acc], run: () => setTheme(t.id) });
    for (const p of SCL.PAIRS) out.push({ label: 'Type: ' + p.name, group: 'Type', run: () => { S.pair = p.id; changed(); commit(); renderPanel(); ideasStale(); } });
    for (const k of SCL.art.kinds.filter(k => !k.id.startsWith('_'))) out.push({ label: 'Artwork: ' + k.label, group: 'Artwork', run: () => { S.art = k.id; changed(); commit(); renderPanel(); } });
    for (const k of SCL.fieldsOf(S)) if (FL[k] && FL[k].type !== 'select') out.push({ label: 'Change the ' + FL[k].label.toLowerCase(), group: 'Words on this design', run: () => focusField(k) });
    return out;
  }
  function score(q, it) {
    const text = (it.label + ' ' + (it.sub || '') + ' ' + (it.find || '') + ' ' + it.group).toLowerCase();
    let sc = 0;
    for (const tok of q.split(/\s+/).filter(Boolean)) {
      const i = text.indexOf(tok);
      if (i < 0) { // letters in order, for quick typing like "cert"
        let j = 0; for (const ch of text) if (ch === tok[j]) j++;
        if (j < tok.length) return -1; sc += 0.2; continue;
      }
      sc += i === 0 ? 3 : /[\s:(]/.test(text[i - 1]) ? 2 : 1;
      if (it.label.toLowerCase().includes(tok)) sc += 1;
    }
    return sc;
  }
  function openPalette(prefill) {
    const dlg = $('#pal'); dlg.innerHTML = '';
    const inp = h('input.pal-in', { placeholder: 'Search templates, sizes, colours and actions…', value: prefill || '', 'aria-label': 'Search' });
    const list = h('div.pal-list', { role: 'listbox' });
    dlg.append(h('div.pal-top', { html: IC.search }, inp, h('kbd', 'Esc')), list, h('div.pal-foot', h('span', '↑ ↓ to move'), h('span', 'Enter to choose'), h('span', 'Try “certificate”, “story”, “dark” or “bigger”')));
    const all = palItems(); let shown = [], cur = 0;
    const SUGGEST = ['Download', 'Check my design', 'Start something new', 'New ideas (variations)', 'Make the words bigger', 'Type on the page'];
    function run(it) { dlg.close(); setTimeout(() => it.run(), 0); }
    function paint() {
      const q = inp.value.trim().toLowerCase(); list.innerHTML = '';
      if (!q) {
        const t = SCL.tplById(S.tpl);
        shown = [...SUGGEST.map(l => all.find(i => i.label === l)).filter(Boolean).map(i => ({ ...i, group: 'Suggested' })), ...all.filter(i => i.group === 'Templates' && i.sub === SCL.CATEGORIES.find(c => c.id === t.cat).label && i.label !== t.name).slice(0, 6).map(i => ({ ...i, group: 'More layouts like this one' }))];
      } else shown = all.map((it, i) => ({ it, s: score(q, it), i })).filter(x => x.s >= 0).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, 50).map(x => x.it);
      if (!shown.length) { list.append(h('div.pal-empty', 'Nothing matches that. Try fewer letters.')); return; }
      cur = clamp(cur, 0, shown.length - 1);
      let last = null;
      shown.forEach((it, i) => {
        if (q === '' && it.group !== last) { list.append(h('div.pal-group', it.group)); last = it.group; }
        const b = h('button.pal-item' + (i === cur ? '.on' : ''), { role: 'option', onclick: () => run(it), onmousemove: () => { if (cur !== i) { cur = i; mark(); } } },
          it.sw ? h('i.sw', { style: { background: `linear-gradient(135deg, ${it.sw[0]} 50%, ${it.sw[1]} 50%)` } }) : null,
          h('span.lb', it.label, it.sub ? h('small', it.sub) : (q ? h('small', it.group) : null)),
          it.keys && it.keys.length ? h('span', it.keys.map(k => h('kbd', k))) : null);
        list.append(b);
      });
    }
    function mark() { list.querySelectorAll('.pal-item').forEach((b, i) => { b.classList.toggle('on', i === cur); if (i === cur) b.scrollIntoView({ block: 'nearest' }); }); }
    inp.addEventListener('input', () => { cur = 0; paint(); });
    inp.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); cur = Math.min(cur + 1, shown.length - 1); mark(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); cur = Math.max(cur - 1, 0); mark(); }
      else if (ev.key === 'Enter') { ev.preventDefault(); if (shown[cur]) run(shown[cur]); }
      ev.stopPropagation();
    });
    paint(); dlg.showModal(); inp.focus();
  }
  function focusField(k) {
    setTab('text');
    requestAnimationFrame(() => {
      const lab = [...document.querySelectorAll('#panel .fld > label > span')].find(s => s.textContent.startsWith(FL[k].label));
      const f = lab && lab.closest('.fld').querySelector('input, textarea, select'); if (f) { f.focus(); f.scrollIntoView({ block: 'center' }); if (f.select) f.select(); }
    });
  }
  window.addEventListener('pointerdown', ev => { const d = $('#pal'); if (d.open && ev.target === d) d.close(); });

  /* ---------- help ---------- */
  function openHelp() {
    const dlg = $('#dlg'); dlg.innerHTML = '';
    const groups = {};
    for (const a of ACTIONS) if (a.keys.length) (groups[a.group] = groups[a.group] || []).push(a);
    const body = h('div.body');
    body.append(h('div.note', h('b', 'Three steps: '), 'pick a kind of graphic, change the words (double-click them on the page), then Download. ',
      'Everything saves itself in this browser. Press ', h('kbd', 'Ctrl K'), ' to find any template, size, colour or action by name.'));
    for (const [g, list] of Object.entries(groups)) {
      body.append(h('h3', g === 'Selection' ? 'With something picked' : g));
      body.append(h('div.keys', list.map(a => h('div', h('span', a.label), h('span', a.keys.map(k => h('kbd', k)))))));
    }
    body.append(h('h3', 'With the mouse'), h('div.keys',
      h('div', h('span', 'Type on the page'), h('span', h('kbd', 'Double-click'))), h('div', h('span', 'Pick what is behind'), h('span', h('kbd', 'Alt'), h('kbd', 'Click'))),
      h('div', h('span', 'Move without snapping'), h('span', h('kbd', 'Alt'), h('kbd', 'Drag'))), h('div', h('span', 'Zoom at the pointer'), h('span', h('kbd', 'Ctrl'), h('kbd', 'Wheel'))),
      h('div', h('span', 'Move around the page'), h('span', h('kbd', 'Space'), h('kbd', 'Drag'))), h('div', h('span', 'Move around, any time'), h('span', h('kbd', 'Middle button'))),
      h('div', h('span', 'All the actions for a thing'), h('span', h('kbd', 'Right-click'))), h('div', h('span', 'Fit the page'), h('span', h('kbd', 'Double-click'), ' empty space')),
      h('div', h('span', 'Trackpad: zoom and move'), h('span', h('kbd', 'Pinch'), h('kbd', 'Two fingers'))),
      h('div', h('span', 'iPad and phone: the menu'), h('span', h('kbd', 'Press and hold'))), h('div', h('span', 'iPad and phone: type in text'), h('span', h('kbd', 'Double-tap'))),
      h('div', h('span', 'Add a photo'), h('span', h('kbd', 'Drop'), h('kbd', 'Paste'))), h('div', h('span', 'Show the start guide again'), h('span', h('button.btn.ghost.sm', { onclick: () => { dlg.close(); const g = guideState(); g.hidden = false; g.done = []; putGuide(g); showGuide(true); } }, 'Show it')))));
    dlg.append(h('header', h('h2', 'Help and shortcuts'), h('button.ib', { 'aria-label': 'Close', onclick: () => dlg.close() }, '×')), body);
    dlg.showModal();
  }

  /* ---------- checking a design ---------- */
  const SAMPLE_KEYS = ['name', 'role', 'talk', 'quote', 'author', 'list', 'sig1', 'sig2', 'certFor'];
  const rgbOf = (() => { let c = null; return css => { if (!c) c = SCL.env.canvas(1, 1).getContext('2d', { willReadFrequently: true }); c.clearRect(0, 0, 1, 1); c.fillStyle = '#000'; c.fillStyle = css; c.fillRect(0, 0, 1, 1); const p = c.getImageData(0, 0, 1, 1).data; return [p[0], p[1], p[2], p[3] / 255]; }; })();
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function minSize(f) {
    if (f.mm) { const pt = f.mm[0] >= 400 || f.mm[1] >= 800 ? 14 : f.mm[0] >= 290 ? 9 : 6.5; return pt * 0.3528 * f.w / f.mm[0]; }
    return Math.sqrt(f.w * f.h) * 0.0095;
  }
  function checkDesign() {
    const d = getDoc(), f = SCL.FORMATS[S.fmt], out = [];
    const texts = d.els.filter(e => e.type === 'text' && !e.hidden && !e.empty && String(e.text || '').replace(/\s/g, '').length && (e.op ?? 1) > 0.25);
    const box = e => { const L = SCL.measure(d, e); const hh = e.h || L.h; return { L, x: e.x, y: e.y, w: e.w, h: hh, r: e.x + e.w, b: e.y + hh }; };
    const B = new Map(texts.map(e => [e.id, box(e)]));
    const nm = e => elName(e);
    // small text
    const min = minSize(f);
    const credit = e => /^(dept|uni)(Ar)?$/.test(e.bind || '');
    for (const e of texts) { const b = B.get(e.id); if (b.L.size < min * (credit(e) ? 0.78 : 0.98)) out.push({ lvl: 'warn', id: e.id, msg: `${nm(e)} is small for this size`, sub: f.mm ? `About ${Math.round(b.L.size / (f.w / f.mm[0]) / 0.3528 * 10) / 10} pt. It may be hard to read from a distance.` : 'It may be hard to read on a phone.', fix: () => setOver(e.id, { size: Math.round(e.size * min / b.L.size * 10) / 10 }) }); }
    // off the page
    const slack = Math.min(d.w, d.h) * 0.01;
    // a giant numeral that bleeds off the edge, or a lone quote mark behind the words, is meant to
    const b0 = e => B.get(e.id).L.size > Math.min(d.w, d.h) * 0.3, orn = e => String(e.text || '').replace(/\s/g, '').length <= 2;
    for (const e of texts) { if (e.rot || b0(e)) continue; const b = B.get(e.id); if (b.x < -slack || b.y < -slack || b.r > d.w + slack || b.b > d.h + slack) out.push({ lvl: 'bad', id: e.id, msg: `${nm(e)} runs off the page`, sub: 'Part of it will be cut off.', fix: () => { const m = Math.min(d.w, d.h) * 0.05; let w = Math.min(e.w, d.w - 2 * m); setOver(e.id, { w, x: clamp(e.x, m, d.w - w - m), y: clamp(e.y, m, Math.max(m, d.h - b.h - m)) }); } }); }
    // words on top of words
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = B.get(texts[i].id), b = B.get(texts[j].id); if (texts[i].rot || texts[j].rot || orn(texts[i]) || orn(texts[j])) continue;
      const aw = Math.max(a.L.w, 1), bw = Math.max(b.L.w, 1);
      const ax = texts[i].align === 'center' ? a.x + (a.w - aw) / 2 : texts[i].align === 'right' ? a.r - aw : a.x, bx = texts[j].align === 'center' ? b.x + (b.w - bw) / 2 : texts[j].align === 'right' ? b.r - bw : b.x;
      const ox = Math.min(ax + aw, bx + bw) - Math.max(ax, bx), oy = Math.min(a.y + a.L.h, b.y + b.L.h) - Math.max(a.y, b.y);
      if (ox > 2 && oy > Math.min(a.L.lineH, b.L.lineH) * 0.35) out.push({ lvl: 'warn', id: texts[j].id, msg: `${nm(texts[i])} and ${nm(texts[j])} overlap`, sub: 'Drag one of them, or shorten the words.' });
    }
    // hard-to-read colour: compare the words with what is behind them
    try {
      const sc = 200 / Math.max(d.w, d.h), bg = SCL.toCanvas({ ...d, els: d.els.filter(e => e.type !== 'text') }, { scale: sc });
      const px = bg.getContext('2d').getImageData(0, 0, bg.width, bg.height).data, W = bg.width;
      for (const e of texts) {
        if (e.hl || e.rot) continue; const b = B.get(e.id), L = b.L; // rotated words: the box sampled here is not where they sit
        const aw = Math.max(L.w, 1), x0 = e.align === 'center' ? b.x + (b.w - aw) / 2 : e.align === 'right' ? b.r - aw : b.x;
        let n = 0, R = 0, G = 0, Bl = 0;
        for (let y = Math.max(0, Math.floor(b.y * sc)); y < Math.min(bg.height, Math.ceil((b.y + L.h) * sc)); y++)
          for (let x = Math.max(0, Math.floor(x0 * sc)); x < Math.min(W, Math.ceil((x0 + aw) * sc)); x++) { const k = (y * W + x) * 4; R += px[k]; G += px[k + 1]; Bl += px[k + 2]; n++; }
        if (!n) continue;
        const back = [R / n, G / n, Bl / n], tc = rgbOf(SCL.col(d, e.color || '@ink'));
        const fg = tc.slice(0, 3).map((v, i) => v * tc[3] + back[i] * (1 - tc[3]));
        const r = ratio(fg, back), need = L.size >= min * 3 ? 2 : L.size >= min * 1.8 ? 2.4 : 3;
        if (r < need) {
          const cands = ['@ink', '@pale', '@bg', '@acc', '#FFFFFF', '#0B2232'];
          const best = cands.map(c => [c, ratio(rgbOf(SCL.col(d, c)).slice(0, 3), back)]).sort((x, y) => y[1] - x[1])[0];
          out.push({ lvl: 'warn', id: e.id, msg: `${nm(e)} is hard to read against what is behind it`, sub: `The colours are too close (${Math.round(r * 10) / 10} to 1).`, fix: () => setOver(e.id, { color: best[0] }) });
        }
      }
    } catch (x) { console.warn(x); }
    // Story: words under Instagram's own buttons
    if (S.fmt === 'story') for (const e of texts) { const b = B.get(e.id); if (b.y < d.h * 0.1 || b.y + b.L.h > d.h * 0.86) out.push({ lvl: 'info', id: e.id, msg: `${nm(e)} sits where Instagram puts its own buttons`, sub: 'It may be covered on phones.', fix: () => setOver(e.id, { y: clamp(e.y, d.h * 0.13, d.h * 0.82 - b.L.h) }) }); }
    // sample words still in place
    for (const k of SCL.fieldsOf(S)) if (SAMPLE_KEYS.includes(k)) {
      const keys = S.lang === 'en' ? [k] : S.lang === 'ar' ? (FL[k].ar !== undefined ? [k + 'Ar'] : [k]) : [k, ...(FL[k].ar !== undefined ? [k + 'Ar'] : [])];
      if (keys.some(x => S.content[x] === undefined || S.content[x] === (x.endsWith('Ar') ? FL[k].ar : FL[k].def))) out.push({ lvl: 'info', msg: `“${FL[k].label}” still has the sample words`, sub: 'Replace them before it goes out.', go: () => focusField(k), goLabel: 'Change' });
    }
    // empty photo frames
    for (const e of d.els) if (e.type === 'image' && !e.hidden && !e.src && e.w > 0) out.push({ lvl: 'info', id: e.id, msg: 'A photo frame is empty', sub: 'Add a photo, or hide the frame.', go: () => pickPhoto(e.id), goLabel: 'Add photo' });
    // library photos: most licences ask for a credit
    const credited = texts.some(e => /^Photos?: /.test(String(e.text || '')));
    for (const ph of libPhotosUsed()) if (!credited && !/CC0/.test(ph.licence)) out.push({ lvl: 'info', msg: `Credit the photo: ${ph.title}`, sub: `${ph.licence} asks for a credit: “${ph.credit}”`, fix: addPhotoCredit });
    if (S.lang !== 'en') out.push({ lvl: 'info', msg: 'Arabic is on this design', sub: 'Ask someone who knows the wording to read it before it goes out.' });
    const order = { bad: 0, warn: 1, info: 2 };
    return out.sort((a, b) => order[a.lvl] - order[b.lvl]);
  }
  let checkT = 0, lastChecks = [];
  function scheduleCheck() { clearTimeout(checkT); checkT = setTimeout(updateCheckBadge, 1500); }
  function updateCheckBadge() {
    try { lastChecks = checkDesign(); } catch (e) { console.warn(e); return; }
    const n = lastChecks.filter(c => c.lvl !== 'info').length, b = $('#btn-check');
    b.textContent = 'Check'; b.classList.toggle('ok', !n);
    if (n) b.append(h('span.n', String(n)));
    b.title = n ? `${n} ${n === 1 ? 'thing' : 'things'} to look at` : 'Nothing looks wrong. Click for the full check.';
  }
  function openCheck() {
    guide('check');
    const dlg = $('#dlg'); dlg.innerHTML = '';
    const body = h('div.body');
    function paint() {
      body.innerHTML = '';
      lastChecks = checkDesign(); updateCheckBadge();
      const real = lastChecks.filter(c => c.lvl !== 'info'), fixable = lastChecks.filter(c => c.fix);
      if (!real.length) body.append(h('div.all-clear', h('b', 'Nothing looks wrong'), 'The text is big enough, stays on the page and stands out from what is behind it.'));
      const box = h('div.checks', { style: { marginTop: real.length ? '0' : '16px' } });
      for (const c of lastChecks) box.append(h('div.check.' + c.lvl, h('i'), h('p', c.msg, c.sub ? h('small', c.sub) : null),
        c.id ? h('button.btn.sm.ghost', { onclick: () => { dlg.close(); select(c.id); } }, 'Show') : null,
        c.go ? h('button.btn.sm', { onclick: () => { dlg.close(); c.go(); } }, c.goLabel) : null,
        c.fix ? h('button.btn.sm', { onclick: () => { c.fix(); commit(); paint(); } }, 'Fix it') : null));
      body.append(box);
      foot.innerHTML = '';
      if (fixable.length > 1) foot.append(h('button.btn', { onclick: () => { for (const c of fixable) c.fix(); commit(); paint(); say('Fixed. Undo with Ctrl+Z if you liked it before.'); } }, `Fix all ${fixable.length}`));
      foot.append(h('button.btn.primary', { onclick: () => dlg.close() }, 'Done'));
    }
    const foot = h('footer');
    dlg.append(h('header', h('h2', 'Check my design'), h('button.ib', { 'aria-label': 'Close', onclick: () => dlg.close() }, '×')), body, foot);
    paint(); dlg.showModal();
  }
  $('#btn-check').addEventListener('click', openCheck);
  $('#btn-new').addEventListener('click', () => openStart());
  $('#btn-find').addEventListener('click', () => openPalette());
  $('#btn-help').addEventListener('click', openHelp);

  /* keys that belong to the new parts */
  window.addEventListener('keydown', ev => {
    if (document.querySelector('dialog[open]')) return;
    const t = ev.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    const mod = ev.ctrlKey || ev.metaKey, k = ev.key;
    if (mod && k.toLowerCase() === 'k') { ev.preventDefault(); openPalette(); return; }
    if (mod && k.toLowerCase() === 'e') { ev.preventDefault(); openExport(); return; }
    if (typing) return;
    if (k === ' ') { ev.preventDefault(); if (!spaceDown) { spaceDown = true; wrapEl.classList.add('grab'); } return; }
    if (mod && k.toLowerCase() === 'a') { ev.preventDefault(); ev.stopImmediatePropagation(); selectAll(); return; }
    if (mod && k === '0') { ev.preventDefault(); ev.stopImmediatePropagation(); fit(); return; }
    if (mod && k === '1') { ev.preventDefault(); ev.stopImmediatePropagation(); zoomTo(1); return; }
    if (mod && (k === '=' || k === '+')) { ev.preventDefault(); ev.stopImmediatePropagation(); zoomTo(ui.zoom * 1.2); return; }
    if (mod && k === '-') { ev.preventDefault(); ev.stopImmediatePropagation(); zoomTo(ui.zoom / 1.2); return; }
    if (sel === GROUP) {
      const ids = grouped(), stop = () => { ev.preventDefault(); ev.stopImmediatePropagation(); };
      if (k === 'Delete' || k === 'Backspace') { stop(); removeMany(ids); return; }
      if (mod && k.toLowerCase() === 'd') { stop(); duplicateMany(ids); return; }
      if (k === 'Escape') { stop(); select(null); return; }
      const st = ev.shiftKey ? 10 : 1, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[k];
      if (mv) { stop(); nudgeMany(ids, mv[0], mv[1]); return; }
      if (k === ']' || k === '[') { stop(); for (const id of (k === ']' ? ids.slice().reverse() : ids)) reorder(id, k === ']' ? 1 : -1); selectMany(ids); return; }
    }
    if (mod && (k === ']' || k === '[')) { ev.preventDefault(); ev.stopImmediatePropagation(); bump(k === ']' ? 1.1 : 1 / 1.1); return; }
    const stop = () => { ev.preventDefault(); ev.stopImmediatePropagation(); };
    if (mod && ev.shiftKey && k.toLowerCase() === 'l') { stop(); const ids = picked(); if (ids.length) setLocked(ids, !ids.every(id => findEl(id).locked)); return; }
    if (mod && ev.altKey && k.toLowerCase() === 'c') { stop(); if (sel && sel !== GROUP) copyStyle(sel); return; }
    if (mod && ev.altKey && k.toLowerCase() === 'v') { stop(); pasteStyle(picked()); return; }
    if (mod && !ev.altKey && !ev.shiftKey && k.toLowerCase() === 'c' && picked().length && !String(window.getSelection())) { stop(); copyEls(picked()); return; }
    if (mod && !ev.altKey && !ev.shiftKey && k.toLowerCase() === 'x' && picked().length) { stop(); const ids = picked(); copyEls(ids); ids.length > 1 ? removeMany(ids) : remove(ids[0]); return; }
    if (k === 'Escape' && menuEl) { stop(); closeMenu(); return; }
    if (k === 'Escape' && ID.open && !sel) { stop(); toggleIdeas(false); return; }
    if (k === 'Escape' && (appEl().classList.contains('panel-open') || appEl().classList.contains('insp-open'))) { stop(); closeSheets(); return; }
    if (mod || ev.altKey) return;
    if (k === 'h' || k === 'H') { ev.preventDefault(); setHand(!ui.hand); return; }
    if (k === '/') { ev.preventDefault(); openPalette(); return; }
    if (k === '?') { ev.preventDefault(); openHelp(); return; }
    if (k === 'n') { ev.preventDefault(); openStart(); return; }
    if (k === 'c' && !ev.shiftKey) { ev.preventDefault(); openCheck(); return; }
    if (k === 'C' && ev.shiftKey) { ev.preventDefault(); alignTo('cx'); return; }
    if (k === 'M' && ev.shiftKey) { ev.preventDefault(); alignTo('cy'); return; }
    if (k === 'L' && ev.shiftKey) { ev.preventDefault(); toggleMode(); return; }
    if (/^[1-8]$/.test(k)) { ev.preventDefault(); setTab(Object.keys(TAB_NAMES)[+k - 1]); openPanelSheet(); }
  }, true);
  window.addEventListener('keyup', ev => { if (ev.key === ' ') { spaceDown = false; wrapEl.classList.remove('grab'); } });
  window.addEventListener('blur', () => { spaceDown = false; wrapEl.classList.remove('grab'); });

  /* ---------------- start ---------------- */
  async function boot() {
    const msg = $('#boot-msg');
    if (location.protocol === 'file:') {
      await new Promise(res => {
        msg.className = 'warn';
        msg.innerHTML = 'The studio was opened straight from a file, so the browser blocks its fonts.<br>Close this tab and double-click <code>run-tools.bat</code> instead (on a Mac: <code>run-tools.sh</code>).<br><br>';
        msg.append(h('button.btn', { onclick: res }, 'Open it anyway'));
      });
      msg.className = ''; msg.textContent = 'Opening the studio…';
    }
    try { await Promise.race([SCL.loadFonts('../shared/fonts/'), new Promise(r => setTimeout(r, 12000))]); } catch (e) { console.warn(e); }
    try { await SCL.preload(['crest']); } catch (e) { }
    $('#boot').hidden = true; $('#app').hidden = false;
    let rec = null;
    // the library opens a project with ?id=..., or a fresh one with ?new; otherwise the last one comes back
    const q = new URLSearchParams(location.search), wantNew = q.has('new');
    const id = q.get('id') || (wantNew ? null : localStorage.getItem(LAST));
    const tplHash = (location.hash.match(/tpl=([\w-]+)/) || [])[1];
    if (id && !tplHash) { try { rec = await IO.getDesign(id); if (rec && IO.kindOf(rec) !== 'static') rec = null; } catch (e) { } }
    if (rec) loadRecord(rec); else newDesign(tplHash && SCL.TEMPLATES.some(t => t.id === tplHash) ? tplHash : 'poster-editorial');
    if (q.has('id') || wantNew || tplHash) history.replaceState(null, '', location.pathname);
    requestAnimationFrame(() => { fit(); renderInspector(); updateHint(); showGuide(); });
    setTimeout(updateCheckBadge, 900);
    // a new design: ask what they are making, instead of dropping them into a poster
    if (!rec && !tplHash) openStart(true);
  }
  boot();
  // for tests
  window.SCLStudio = { selectMany, lineUp, spaceOut, zoomAt, zoomTo, get sel() { return sel; }, grouped, checkDesign, openPalette, openStart, openHelp, openCheck, palItems, setMode, alignTo, bump, get state() { return S; }, set state(v) { S = v; changed(true); }, getDoc, useTemplate, changeFormat, withFormat, addExtra, select, ideas: { toggle: f => toggleIdeas(f), shuffle: () => shuffleIdeas(), pick: i => pickIdea(ID.list[i]), more: i => moreLike(ID.list[i]), back: backToStart, get list() { return ID.list; }, get open() { return ID.open; } }, toggleInsp, brandEls, placeBrand, batchRows, imposition, printScale, renderPanel, setTab: t => { tab = t; renderPanel(); } };
})();
