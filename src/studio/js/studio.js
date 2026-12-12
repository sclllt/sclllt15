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
  const ui = { zoom: 1, fit: true, safe: true, varSeed: 1, vars: [] };

  function commit() {
    const j = JSON.stringify(S);
    if (hist[hi] === j) return;
    hist = hist.slice(0, hi + 1); hist.push(j); if (hist.length > 120) hist.shift(); hi = hist.length - 1;
    if (hi > 0) touched = true;
    updateUndo(); scheduleSave(); scheduleCheck();
  }
  let commitT = 0;
  const commitSoon = () => { clearTimeout(commitT); commitT = setTimeout(commit, 450); };
  function undo() { if (hi <= 0) return; hi--; S = JSON.parse(hist[hi]); afterJump(); }
  function redo() { if (hi >= hist.length - 1) return; hi++; S = JSON.parse(hist[hi]); afterJump(); }
  function afterJump() { touched = true; if (sel && !findEl(sel)) sel = null; changed(true); renderPanel(); syncTop(); updateUndo(); scheduleSave(); }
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
    const rec = { ...design, name: $('#doc-name').value.trim() || 'Untitled design', updated: Date.now(), state: S, assets: usedAssets(S), thumb };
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
    updateUndo(); changed(true); syncTop(); fit(); renderPanel(); refreshVars();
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
    hist = [JSON.stringify(S)]; hi = 0; touched = false; sel = null; ui.fit = true;
    updateUndo(); changed(true); syncTop(); fit(); renderPanel(); refreshVars();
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
    const d = getDoc(), wrap = $('#board-wrap'); const W = wrap.clientWidth - 72, H = wrap.clientHeight - 104;
    if (W <= 0 || H <= 0) return;
    ui.zoom = Math.max(0.05, Math.min(W / d.w, H / d.h, 1.5)); ui.fit = true; requestRender();
  }
  function zoomBy(f) { ui.zoom = clamp(ui.zoom * f, 0.05, 4); ui.fit = false; requestRender(); }
  window.addEventListener('resize', () => { if (ui.fit) fit(); });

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
    box.hidden = false;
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
  function selectAll() { const d = getDoc(); selectMany(d.els.filter(e => !e.hidden && !e.empty && e.w > 0 && !isBackdrop(e)).map(e => e.id)); }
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
    for (const id of ids) { if (isExtra(id)) { S.extra = S.extra.filter(e => e.id !== id); delete S.over[id]; if (S.order) S.order = S.order.filter(i => i !== id); } else setOver(id, { hidden: true }); }
    sel = null; multi = []; changed(); commit(); placeSel(); renderInspector(); updateHint();
  }
  function duplicateMany(ids) {
    const made = [];
    for (const id of ids) { const e = findEl(id); if (!e) continue; const c = cleanCopy(e); if (e.type === 'text') c.text = textOf(e); c.x += 24; c.y += 24; c.id = 'x' + uid(); S.extra = [...(S.extra || []), c]; if (S.order && S.order.length) S.order.push(c.id); made.push(c.id); }
    changed(); commit(); selectMany(made);
  }
  function nudgeMany(ids, dx, dy) { for (const id of ids) { const e = findEl(id); if (e) setOver(id, { x: e.x + dx, y: e.y + dy }); } placeSel(); commitSoon(); }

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
    if (!(ev.ctrlKey || ev.metaKey)) return;                // plain wheel and two-finger swipes scroll the page view
    ev.preventDefault(); zoomAt(ui.zoom * Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0025)), ev.clientX, ev.clientY);
  }, { passive: false });
  const hitSolid = (px, py) => { const e = hit(px, py); return e && !isBackdrop(e) ? e : null; };
  wrapEl.addEventListener('pointerdown', ev => {
    if (ev.target.closest('.qbar, .sel-box .h, .text-edit, .zmenu')) return;
    if (ev.pointerType === 'touch') {
      touches.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (touches.size === 2) { drag = null; marq = null; pan = null; hideMarq(); const [a, b] = [...touches.values()]; pinch = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]), z0: ui.zoom, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return; }
    }
    const onView = ev.target === $('#view') || ev.target === wrapEl || ev.target === $('#board');
    if (!onView) return;
    if (ev.button === 1 || spaceDown || (ev.pointerType === 'touch' && !hitSolid(...toDesign(ev)))) {
      ev.preventDefault(); pan = { cx: ev.clientX, cy: ev.clientY, sl: wrapEl.scrollLeft, st: wrapEl.scrollTop }; wrapEl.classList.add('grabbing'); return;
    }
    if (ev.button !== 0) return;
    if (editing) finishEdit();
    const [px, py] = toDesign(ev), e = ev.target === $('#view') ? hit(px, py, ev.altKey) : null;
    if (!e || (isBackdrop(e) && !ev.altKey)) {               // empty page or background: drag a box to pick several things
      marq = { x0: px, y0: py, cx: ev.clientX, cy: ev.clientY, base: ev.shiftKey ? picked() : [], back: e ? e.id : null, moved: false };
      return;
    }
    if (ev.shiftKey) { toggleSel(e.id); return; }
    if (sel === GROUP && grouped().includes(e.id)) { startGroupDrag(ev, 'gmove'); return; }
    if (e.id !== sel) select(e.id);
    startDrag(ev, 'move', e);
  });
  $('#selbox').addEventListener('pointerdown', ev => {
    const k = ev.target.dataset && ev.target.dataset.h; if (!k) return;
    ev.stopPropagation(); ev.preventDefault();
    if (sel === GROUP) { startGroupDrag(ev, 'g' + k); return; }
    const e = findEl(sel); if (e) startDrag(ev, k, e);
  });
  $('#view').addEventListener('dblclick', ev => { const [px, py] = toDesign(ev), e = hit(px, py); if (e && e.type === 'text') startEdit(e); else if (e && e.type === 'image') pickPhoto(e.id); });
  function hideMarq() { const m = $('#marquee'); if (m) m.hidden = true; }
  window.addEventListener('pointermove', ev => {
    if (ev.pointerType === 'touch' && touches.has(ev.pointerId)) touches.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (pinch && touches.size >= 2) {
      const [a, b] = [...touches.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      zoomAt(pinch.z0 * dd / pinch.d0, m[0], m[1]); wrapEl.scrollLeft -= m[0] - pinch.m[0]; wrapEl.scrollTop -= m[1] - pinch.m[1]; pinch.m = m; return;
    }
    if (pan) { wrapEl.scrollLeft = pan.sl - (ev.clientX - pan.cx); wrapEl.scrollTop = pan.st - (ev.clientY - pan.cy); return; }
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
    if (ev && ev.pointerType === 'touch') { touches.delete(ev.pointerId); if (touches.size < 2) pinch = null; }
    if (pan) { pan = null; wrapEl.classList.remove('grabbing'); return; }
    if (marq) {
      const m = marq; marq = null; hideMarq();
      if (!m.moved) { if (!m.base.length) select(m.back || null); return; }
      const r = m.r, d = getDoc();
      const ids = d.els.filter(e => !e.hidden && !e.empty && e.w > 0 && !isBackdrop(e)).filter(e => { const b = boxOf(e); return b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y; }).map(e => e.id);
      selectMany([...m.base, ...ids]); return;
    }
    if (!drag) return; const moved = drag.moved; drag = null; showGuides();
    if (moved) { commit(); renderInspector(); } placeSel();
  }
  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);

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
    if (mod && ev.key.toLowerCase() === 's') { ev.preventDefault(); saveNow(true); return; }
    if (typing) return;
    if (mod && ev.key.toLowerCase() === 'z') { ev.preventDefault(); ev.shiftKey ? redo() : undo(); return; }
    if (mod && ev.key.toLowerCase() === 'y') { ev.preventDefault(); redo(); return; }
    if (mod && ev.key.toLowerCase() === 'd') { ev.preventDefault(); if (sel) duplicate(sel); return; }
    if (ev.key === 'Escape') { select(null); return; }
    if (ev.key === '0' && !mod) { fit(); return; }
    if ((ev.key === '+' || ev.key === '=') && !mod) { zoomBy(1.2); return; }
    if (ev.key === '-' && !mod) { zoomBy(1 / 1.2); return; }
    if (ev.key.toLowerCase() === 'v' && !mod) { shuffleVars(); return; }
    if (!sel) return;
    const e = findEl(sel); if (!e) return;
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
    S = SCL.defaultState(id, S); sel = null; changed(true); commit(); syncTop(); if (ui.fit) fit(); renderPanel(); renderInspector(); refreshVars(); updateHint(); guide('layout');
  }
  function changeFormat(id) {
    const a = SCL.FORMATS[S.fmt], b = SCL.FORMATS[id]; if (!b || a === b) return;
    S = withFormat(S, id); sel = null; changed(true); commit(); fit(); renderInspector(); refreshVars(); syncTop();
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
  document.querySelectorAll('#lang button').forEach(b => b.addEventListener('click', () => { S.lang = b.dataset.v; sel = null; changed(true); commit(); syncTop(); renderPanel(); renderInspector(); refreshVars(); }));

  /* ---------------- left panel ---------------- */
  document.querySelectorAll('#rail button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; document.querySelectorAll('#rail button').forEach(x => x.classList.toggle('on', x === b)); renderPanel(); }));
  function renderPanel() {
    const p = $('#panel'); p.innerHTML = ''; p.scrollTop = 0;
    ({ templates: panelTemplates, design: panelDesign, text: panelText, elements: panelElements, photos: panelPhotos, batch: panelBatch, saved: panelSaved })[tab](p);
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
      const sw = h('button.swatch' + (S.theme === t.id ? '.on' : ''), { title: t.name, onclick: () => { S.theme = t.id; changed(); commit(); renderPanel(); refreshVars(); } },
        h('i', { style: { background: t.bg } }), h('i', { style: { background: t.acc } }), h('i', { style: { background: t.m2 } }), h('i', { style: { background: t.ink } }));
      g.append(h('div', sw, h('div.swatch-name', t.name)));
    }
    p.append(g);
    p.append(h('h3', 'Type'));
    for (const pr of SCL.PAIRS) {
      const F = SCL.FONTS[pr.head], B = SCL.FONTS[pr.body];
      p.append(h('button.pair' + (S.pair === pr.id ? '.on' : ''), { onclick: () => { S.pair = pr.id; changed(); commit(); renderPanel(); refreshVars(); } },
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
    const th = SCL.themeById(S.theme), pair = SCL.pairById(S.pair);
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
    p.append(h('h3', 'Brand'));
    const g0 = h('div.grid.g4');
    const brand = [
      ['SCLLLT mark', () => { const hh = u * 22; addExtra({ type: 'mark', ...centreBox(hh * 284 / 344, hh) }); }],
      ['Mark, outline', () => { const hh = u * 22; addExtra({ type: 'mark', outline: true, sw: 3, ...centreBox(hh * 284 / 344, hh) }); }],
      ['SQU crest', () => { const hh = u * 18; addExtra({ type: 'crest', ...centreBox(hh * 0.8, hh) }); }],
      ['QR code', () => { const s = u * 22; addExtra({ type: 'qr', data: SCL.fieldValue(S, 'link') || 'https://', fg: '@ink', quiet: 1, ...centreBox(s, s) }); }]
    ];
    for (const [l, f] of brand) {
      const cv = h('canvas'); g0.append(h('button.ico-btn', { title: l, onclick: f }, cv));
      requestAnimationFrame(() => { const th = SCL.themeById(S.theme); const dd = { w: 100, h: 100, theme: th, pair, bg: '@bg2', els: [] };
        if (l.startsWith('SCLLLT')) dd.els.push({ id: 'm', type: 'mark', x: 18, y: 10, w: 64, h: 80 }); else if (l.startsWith('Mark')) dd.els.push({ id: 'm', type: 'mark', outline: true, sw: 3, x: 18, y: 10, w: 64, h: 80 });
        else if (l === 'SQU crest') dd.els.push({ id: 'c', type: 'crest', x: 18, y: 8, w: 64, h: 84 }); else dd.els.push({ id: 'q', type: 'qr', data: 'SCLLLT15', x: 14, y: 14, w: 72, h: 72, fg: '@ink', quiet: 0 });
        const s = SCL.toCanvas(dd, { width: 100 }); cv.width = s.width; cv.height = s.height; cv.getContext('2d').drawImage(s, 0, 0); });
    }
    p.append(g0);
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
  function shapeBtn(label, el, onclick) {
    const cv = h('canvas'); const b = h('button.ico-btn', { title: label, onclick }, cv);
    requestAnimationFrame(() => { try { const th = SCL.themeById(S.theme); const dd = { w: 100, h: 100, theme: th, pair: SCL.pairById(S.pair), bg: '@bg2', els: [{ id: 'e', x: 20, y: el.type === 'line' ? 40 : 20, w: 60, h: el.type === 'line' ? 20 : 60, ...el, fill: el.fill, stroke: el.stroke }] }; const s = SCL.toCanvas(dd, { width: 100 }); cv.width = s.width; cv.height = s.height; cv.getContext('2d').drawImage(s, 0, 0); } catch (e) { } });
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
    p.append(h('div.note', { style: { marginTop: '16px' } }, h('b', 'Tip. '), 'For speaker cards, a photo with a plain background works best. Try the Duotone filter in the panel on the right to bring any photo into the conference colours.'));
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
    const list = await IO.listDesigns();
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
    const list = await IO.listDesigns();
    const data = new TextEncoder().encode(JSON.stringify({ app: 'SCLLLT15 Studio', v: 1, saved: new Date().toISOString(), designs: list }));
    IO.download(data, `SCLLLT15-studio-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  }
  const restorePick = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const j = JSON.parse(await f.text()); const ds = j.designs || (j.state ? [j] : []); for (const r of ds) if (r && r.state && r.id) await IO.saveDesign(r); say(`${ds.length} ${ds.length === 1 ? 'design' : 'designs'} added`); renderPanel(); }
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
    const p = $('#inspector'); p.innerHTML = '';
    if (sel === GROUP && grouped().length > 1) { p.classList.remove('empty'); return groupInspector(p); }
    const e = sel && findEl(sel);
    p.classList.toggle('empty', !e && window.innerWidth <= 1180);
    if (!e) return pageInspector(p);
    const o = S.over[e.id] || {}, set = (patch, now) => { setOver(e.id, patch); placeSel(); now === false ? commitSoon() : commit(); };
    p.append(h('h2', elName(e)), h('p.sub', TYPE_NAMES[e.type] + (isExtra(e.id) ? ', added by you' : ', part of the layout')));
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
      h('kbd', 'Alt + drag'), h('span', 'no snapping; Alt+click picks what is behind'), h('kbd', 'V'), h('span', 'new variations'), h('kbd', 'Ctrl 0 / + / −'), h('span', 'fit, zoom')));
  }

  /* ---------------- variations along the bottom ---------------- */
  function makeVars() {
    const r = SCL.rng(ui.varSeed * 7919 + 13), out = [];
    const kinds = SCL.art.kinds.filter(k => !k.id.startsWith('_')).map(k => k.id);
    const other = (arr, cur) => { const a = arr.filter(x => x !== cur); return a[Math.floor(r() * a.length)]; };
    const t = SCL.tplById(S.tpl), sibs = SCL.TEMPLATES.filter(x => x.cat === t.cat && x.id !== t.id);
    const used = new Set();
    for (let i = 0; i < 8; i++) {
      let v = clone(S), why;
      if (i < 2) { v.theme = other(SCL.THEMES.map(x => x.id), S.theme); why = 'Colours: ' + SCL.themeById(v.theme).name; }
      else if (i < 4) { v.pair = other(SCL.PAIRS.map(x => x.id), S.pair); why = 'Type: ' + SCL.pairById(v.pair).name.split(':')[0]; }
      else if (i < 5) { v.art = other(kinds, S.art); v.seed = 1 + Math.floor(r() * 999); why = 'Artwork: ' + SCL.art.labels[v.art]; }
      else if (i < 6 || !sibs.length) { v.theme = other(SCL.THEMES.map(x => x.id), S.theme); v.pair = other(SCL.PAIRS.map(x => x.id), S.pair); v.art = other(kinds, S.art); v.seed = 1 + Math.floor(r() * 999); why = 'Everything changes'; }
      else { const s = sibs[Math.floor(r() * sibs.length)]; v = SCL.defaultState(s.id, { ...S, keepStyle: true }); v.keepStyle = S.keepStyle; why = 'Layout: ' + s.name; }
      const key = [v.tpl, v.theme, v.pair, v.art, v.seed].join('|'); if (used.has(key)) continue; used.add(key);
      out.push({ st: v, why });
    }
    return out;
  }
  function refreshVars() {
    ui.vars = makeVars(); const box = $('#vars'); box.innerHTML = ''; box.append(h('span.lbl', 'Ideas'));
    const q = [];
    for (const v of ui.vars) { const cv = h('canvas'); const b = h('button.tile', { title: v.why + '. Click to use it.', onclick: () => { S = v.st; sel = null; changed(true); commit(); syncTop(); renderPanel(); renderInspector(); refreshVars(); guide('layout'); } }, cv); box.append(b); q.push([cv, v]); }
    let i = 0; const step = () => { if (i >= q.length) return; const [cv, v] = q[i++]; try { const s = SCL.toCanvas(SCL.build(v.st), { scale: Math.min(128 / SCL.FORMATS[v.st.fmt].h, 220 / SCL.FORMATS[v.st.fmt].w) }); cv.width = s.width; cv.height = s.height; cv.style.aspectRatio = `${s.width}/${s.height}`; cv.getContext('2d').drawImage(s, 0, 0); } catch (e) { } setTimeout(step, 0); };
    setTimeout(step, 30);
  }
  function shuffleVars() { ui.varSeed++; refreshVars(); }
  $('#shuffle').addEventListener('click', shuffleVars);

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
  $('#btn-save').addEventListener('click', () => { touched = true; saveNow(true); });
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
  $('#stage').addEventListener('drop', async e => { e.preventDefault(); const ids = await addFiles([...e.dataTransfer.files]); if (!ids.length) return; const [px, py] = toDesign(e), hitEl = hit(px, py, true); placePhoto(ids[0], hitEl && hitEl.type === 'image' ? hitEl.id : null); });
  window.addEventListener('paste', async e => { if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; const fs = [...(e.clipboardData || {}).files || []].filter(f => /^image\//.test(f.type)); if (!fs.length) return; const ids = await addFiles(fs); if (ids.length) placePhoto(ids[0]); });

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
  const TAB_NAMES = { templates: 'Templates', design: 'Style', text: 'Words', elements: 'Add', photos: 'Photos', batch: 'Many at once', saved: 'My designs' };

  /* one list of actions: the search box, the keyboard and the help sheet all read it */
  const ACTIONS = [];
  const act = (label, group, run, keys, when) => ACTIONS.push({ label, group, run, keys: keys || [], when });
  const selected = () => sel && findEl(sel);
  const selText = () => { const e = selected(); return e && e.type === 'text' ? e : null; };
  act('Start something new', 'Design', () => openStart(), ['N']);
  act('Download', 'Design', () => openExport(), ['Ctrl', 'E']);
  act('Save now', 'Design', () => { touched = true; saveNow(true); }, ['Ctrl', 'S']);
  act('Check my design', 'Design', () => openCheck(), ['C']);
  act('New ideas (variations)', 'Design', () => shuffleVars(), ['V']);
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
  function setLang(l) { S.lang = l; sel = null; changed(true); commit(); syncTop(); renderPanel(); renderInspector(); refreshVars(); }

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
      bar.style.left = clamp((B.x + B.w / 2) * z - bw / 2, -40, Math.max(-40, d.w * z - bw + 40)) + 'px'; bar.style.top = top + 'px';
      return;
    }
    const e = selected();
    if (!e || e.hidden || editing || (drag && drag.moved) || isBackdrop(e)) { bar.hidden = true; return; }
    const key = e.id + '|' + e.type + '|' + (e.align || '') + '|' + Math.round(e.size || 0);
    if (force || bar.dataset.for !== key) {
      bar.dataset.for = key; bar.innerHTML = '';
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
        isExtra(e.id) ? qb('bin', '', 'Delete (Delete)', () => remove(e.id), 'danger') : qb('eyeoff', '', 'Hide (Delete). Bring it back from Layers.', () => remove(e.id), 'danger'));
    }
    bar.hidden = false;
    const z = ui.zoom, wrap = $('#board-wrap'), bw = bar.offsetWidth || 260, bh = bar.offsetHeight || 40;
    const eh = Math.max(e.h || 0, 4), d = getDoc();
    let left = (e.x + e.w / 2) * z - bw / 2, top = e.y * z - bh - 34;
    if (top + $('#board').offsetTop - wrap.scrollTop < 8) top = (e.y + eh) * z + 14;
    left = clamp(left, -40, Math.max(-40, d.w * z - bw + 40));
    bar.style.left = left + 'px'; bar.style.top = top + 'px';
  }

  /* ---------- the start screen ---------- */
  const CAT_ORDER = ['poster', 'post', 'story', 'certificate', 'badge', 'programme', 'speaker', 'presenter', 'countdown', 'deadline', 'slide', 'sign', 'banner', 'quote', 'thanks', 'tent', 'highlight'];
  const CAT_NOTE = { poster: 'A3 and A4 for walls and notice boards', post: 'Square and 4:5 for Instagram', story: 'Full-screen, 9:16', deadline: 'Reminders before abstracts close', countdown: 'Days to go, worked out for you', speaker: 'Keynote and invited speakers', presenter: 'One card for each presenter', quote: 'A line from a talk or a book', thanks: 'For after the day', slide: '16:9 for the hall screens', banner: 'Website, email and roll-up', sign: 'Room names and arrows', badge: 'Print a whole sheet at once', tent: 'Folded name cards for tables', certificate: 'One for each name, from a list', programme: 'Paste the schedule from Excel', highlight: 'Round covers for Story highlights' };
  async function openStart(first) {
    const dlg = $('#start'); dlg.innerHTML = '';
    const body = h('div.body');
    dlg.append(h('header', h('div', h('h2', first ? 'What are you making today?' : 'Start something new'), h('p.start-hello', 'Pick a kind. You can change the layout, size and colours at any time.')),
      h('button.ib', { 'aria-label': 'Close', onclick: () => dlg.close() }, '×')), body);
    let recs = []; try { recs = (await IO.listDesigns()).slice(0, 4); } catch (e) { }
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
  const STEPS = [['layout', 'Pick a layout you like, or click an idea along the bottom'], ['words', 'Change the words: double-click them on the page'], ['check', 'Press Check to catch small text and sample words'], ['download', 'Download it']];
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
    for (const t of SCL.THEMES) out.push({ label: 'Colours: ' + t.name, group: 'Colours', sw: [t.bg, t.acc], run: () => { S.theme = t.id; changed(); commit(); renderPanel(); refreshVars(); } });
    for (const p of SCL.PAIRS) out.push({ label: 'Type: ' + p.name, group: 'Type', run: () => { S.pair = p.id; changed(); commit(); renderPanel(); refreshVars(); } });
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
      h('div', h('span', 'Move without snapping'), h('span', h('kbd', 'Alt'), h('kbd', 'Drag'))), h('div', h('span', 'Zoom'), h('span', h('kbd', 'Ctrl'), h('kbd', 'Wheel'))),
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
        if (e.hl) continue; const b = B.get(e.id), L = b.L;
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
    if (mod || ev.altKey) return;
    if (k === '/') { ev.preventDefault(); openPalette(); return; }
    if (k === '?') { ev.preventDefault(); openHelp(); return; }
    if (k === 'n') { ev.preventDefault(); openStart(); return; }
    if (k === 'c' && !ev.shiftKey) { ev.preventDefault(); openCheck(); return; }
    if (k === 'C' && ev.shiftKey) { ev.preventDefault(); alignTo('cx'); return; }
    if (k === 'M' && ev.shiftKey) { ev.preventDefault(); alignTo('cy'); return; }
    if (k === 'L' && ev.shiftKey) { ev.preventDefault(); toggleMode(); return; }
    if (/^[1-7]$/.test(k)) { ev.preventDefault(); setTab(Object.keys(TAB_NAMES)[+k - 1]); }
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
    try { await Promise.race([SCL.loadFonts('fonts/'), new Promise(r => setTimeout(r, 12000))]); } catch (e) { console.warn(e); }
    try { await SCL.preload(['crest']); } catch (e) { }
    $('#boot').hidden = true; $('#app').hidden = false;
    let rec = null;
    const id = localStorage.getItem(LAST);
    const tplHash = (location.hash.match(/tpl=([\w-]+)/) || [])[1];
    if (id && !tplHash) { try { rec = (await IO.listDesigns()).find(r => r.id === id); } catch (e) { } }
    if (rec) loadRecord(rec); else newDesign(tplHash && SCL.TEMPLATES.some(t => t.id === tplHash) ? tplHash : 'poster-editorial');
    requestAnimationFrame(() => { fit(); renderInspector(); updateHint(); showGuide(); });
    setTimeout(updateCheckBadge, 900);
    // first visit: ask what they are making, instead of dropping them into a poster
    if (!rec && !tplHash) openStart(true);
  }
  boot();
  // for tests
  window.SCLStudio = { selectMany, lineUp, spaceOut, zoomAt, zoomTo, get sel() { return sel; }, grouped, checkDesign, openPalette, openStart, openHelp, openCheck, palItems, setMode, alignTo, bump, get state() { return S; }, set state(v) { S = v; changed(true); }, getDoc, useTemplate, changeFormat, withFormat, addExtra, select, makeVars, batchRows, imposition, printScale, renderPanel, setTab: t => { tab = t; renderPanel(); } };
})();
