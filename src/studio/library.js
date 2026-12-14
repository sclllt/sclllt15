/* SCLLLT15 Studio: the library. Every project from both studios, kept in this browser (IndexedDB):
   open, rename, duplicate, back up, delete, and start something new. */
(function (G) {
  'use strict';
  const SCL = G.SCL, IO = SCL.io, $ = s => document.querySelector(s);
  const h = (tag, a, ...kids) => {
    const [t, ...cls] = tag.split('.'); const e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
    if (a && (typeof a !== 'object' || a instanceof Node || Array.isArray(a))) { kids.unshift(a); a = null; }
    for (const [k, v] of Object.entries(a || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') Object.assign(e.style, v); else if (k in e) e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(c));
    return e;
  };
  const KIND = { static: { label: 'Static Studio', newLabel: 'New design', open: id => `static/?id=${encodeURIComponent(id)}`, fresh: 'static/?new' },
    animated: { label: 'Motion Studio', newLabel: 'New video', open: id => `animated/?id=${encodeURIComponent(id)}`, fresh: 'animated/?new' } };
  let kind = /animated/.test(location.hash) ? 'animated' : (localStorage.getItem('scllt15-library-tab') || 'static'), all = [];

  const ago = ms => { const s = (Date.now() - ms) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.round(s / 86400) + ' d ago'; return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
  const sizeOf = r => { try { return new Blob([JSON.stringify(r)]).size; } catch (e) { return 0; } };
  const mb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

  async function load() { all = await IO.listDesigns().catch(() => []); render(); }
  function setKind(k) { kind = k; localStorage.setItem('scllt15-library-tab', k); history.replaceState(null, '', '#' + k); render(); }

  function render() {
    for (const k of Object.keys(KIND)) { const b = $('#tab-' + k), n = all.filter(r => IO.kindOf(r) === k).length; b.setAttribute('aria-selected', String(k === kind)); b.querySelector('.count').textContent = n ? String(n) : ''; }
    $('#btn-new').textContent = KIND[kind].newLabel;
    const q = $('#q').value.trim().toLowerCase(), sort = $('#sort').value;
    let list = all.filter(r => IO.kindOf(r) === kind && (!q || (r.name || '').toLowerCase().includes(q)));
    list.sort((a, b) => sort === 'name' ? (a.name || '').localeCompare(b.name || '') : (b[sort] || 0) - (a[sort] || 0));
    const g = $('#grid'); g.innerHTML = '';
    const hello = $('#hello'); hello.innerHTML = '';
    hello.append(h('h1', kind === 'static' ? 'Designs that print and post.' : 'Videos that move.'),
      h('p', kind === 'static' ? 'Posters, Instagram posts, badges, certificates and signs, drawn with the conference’s own words, colours and artwork.' : 'Reels, Stories and landscape videos. Pick what it is for and a feel: the studio writes the scenes, remixes real music to them and lands the big moment on the beat.'));
    if (!list.length && !q) g.append(h('div.empty', h('b', kind === 'static' ? 'No designs yet.' : 'No videos yet.'), h('span', 'Start from one of the ideas below. Everything you make is kept in this browser.')));
    else if (!list.length) g.append(h('div.empty', h('b', 'Nothing matches.'), h('span', 'Try fewer letters.')));
    // the new card always comes first
    if (list.length || q) g.prepend(h('a.card.new', { href: KIND[kind].fresh }, h('div.pic', h('span', '+')), h('div.meta', h('b', KIND[kind].newLabel), h('small', 'Start from a layout'))));
    for (const r of list) g.append(card(r));
    renderStarts();
    usage();
  }
  function card(r) {
    const k = IO.kindOf(r), href = KIND[k].open(r.id);
    const name = h('b', { title: 'Double-click to rename' }, r.name || 'Untitled');
    const el = h('article.card', { tabindex: 0, 'data-id': r.id,
      oncontextmenu: e => { e.preventDefault(); menu(e.clientX, e.clientY, r); },
      onkeydown: e => { if (e.key === 'Enter') location.href = href; if (e.key === 'Delete') remove(r); if (e.key === 'F2') rename(r, name); } },
      h('a.pic', { href, title: 'Open' }, r.thumb ? h('img', { src: r.thumb, alt: '', loading: 'lazy', draggable: false }) : h('span.no', 'No preview yet'), k === 'animated' ? h('i.play', { 'aria-hidden': 'true' }) : null),
      h('div.meta', name, h('small', `${ago(r.updated || r.created || Date.now())}${k === 'animated' && r.total ? ' · ' + r.total.toFixed(1) + ' s' : ''}`),
        h('button.more', { 'aria-label': 'More for ' + (r.name || 'this project'), title: 'More', onclick: e => { const b = e.currentTarget.getBoundingClientRect(); menu(b.right - 200, b.bottom + 4, r); } }, '⋯')));
    name.addEventListener('dblclick', () => rename(r, name));
    return el;
  }

  /* quick starts: a few layouts or ready-made videos, drawn for real */
  const STATIC_STARTS = [['post-editorial', 'Instagram post'], ['story-bold', 'Story'], ['poster-arch', 'Poster'], ['speaker-arch', 'Speaker card'], ['badge-art', 'Name badge'], ['cert-gold', 'Certificate']];
  const ANIM_STARTS = [['cfp', 'Call for papers', 'epic'], ['deadline', 'Last call', 'energetic'], ['countdown', 'Days to go', 'uplifting'], ['speaker', 'Speaker announcement', 'epic'], ['welcome', 'Welcome to Oman', 'heritage'], ['thanks', 'Thank you', 'calm']];
  /* the animated quick starts are drawn by the motion studio's own renderer: one frame from the climax */
  let gp = null, fontsP = null;
  async function motionPreview(id, vibe, box) {
    const D = G.MOTION_DIRECTOR, RN = G.MOTION_RENDER; if (!D || !RN || !G.MOTION_GL || !G.MOTION_GL.supported()) return;
    fontsP = fontsP || SCL.loadFonts('shared/fonts/').catch(() => { });
    await fontsP;
    const p = D.script({ purpose: id, fmt: 'story', lang: 'en', seconds: 15, vibe, seed: 11, trackId: 'none' }, 2);
    await SCL.preload(G.MOTION_KINETIC.photos(p));
    gp = gp || RN.player(document.createElement('canvas'), { preserve: true });
    const plan = RN.plan(p, null), it = plan.items.find(x => x.scene.hero) || plan.items[0];
    gp.frame(p, it.start + Math.min(it.len * 0.8, 2.6), { plan, scale: 0.24 });
    const c = document.createElement('canvas'); c.width = gp.canvas.width; c.height = gp.canvas.height; c.getContext('2d').drawImage(gp.canvas, 0, 0); box.append(c);
  }
  function renderStarts() {
    const box = $('#starts'); box.innerHTML = '';
    const items = kind === 'static' ? STATIC_STARTS : ANIM_STARTS;
    box.append(h('h2', kind === 'static' ? 'Start from a layout' : 'Start a video: the wizard writes it and cuts the music'));
    const row = h('div.starts');
    for (const [id, label, vibe] of items) {
      const href = kind === 'static' ? `static/?new#tpl=${id}` : `animated/?new&purpose=${id}&vibe=${vibe}&go=1`;
      const c = h('a.start', { href }, h('div.pic'), h('b', label));
      row.append(c);
      if (kind === 'static' && SCL.tplById) requestAnimationFrame(() => { try { const t = SCL.tplById(id), st = SCL.defaultState(t.id); const cv = SCL.toCanvas(SCL.build(st), { width: 260 }); c.querySelector('.pic').append(cv); } catch (e) { } });
      else motionPreview(id, vibe, c.querySelector('.pic')).catch(e => console.warn(e));
    }
    box.append(row);
  }

  /* ---------- actions ---------- */
  let open = null;
  function closeMenu() { if (open) { open.remove(); open = null; } }
  function menu(x, y, r) {
    closeMenu();
    const items = [['Open', () => location.href = KIND[IO.kindOf(r)].open(r.id)], ['Rename', () => rename(r, document.querySelector(`[data-id="${CSS.escape(r.id)}"] .meta b`))], ['Duplicate', () => duplicate(r)], ['Download a backup', () => backup([r], (r.name || 'project'))], '-', ['Delete…', () => remove(r), 'bad']];
    const m = h('div.menu', { role: 'menu' }, items.map(it => it === '-' ? h('hr') : h('button' + (it[2] ? '.' + it[2] : ''), { role: 'menuitem', onclick: () => { closeMenu(); it[1](); } }, it[0])));
    document.body.append(m);
    const b = m.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(x, innerWidth - b.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - b.height - 8)) + 'px';
    open = m; m.querySelector('button').focus();
  }
  addEventListener('pointerdown', e => { if (open && !open.contains(e.target)) closeMenu(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  function rename(r, el) {
    if (!el) return;
    const inp = h('input.rename', { value: r.name || '', maxLength: 80 });
    el.replaceWith(inp); inp.focus(); inp.select();
    let fin = false;
    const done = async ok => { if (fin) return; fin = true; const v = inp.value.trim(); if (ok && v && v !== r.name) { r.name = v; r.updated = Date.now(); await IO.saveDesign(r); } load(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); });
    inp.addEventListener('blur', () => done(true));
  }
  async function duplicate(r) { const c = JSON.parse(JSON.stringify(r)); c.id = IO.uid(); c.name = (r.name || 'Untitled') + ' (copy)'; c.created = c.updated = Date.now(); await IO.saveDesign(c); toast('Duplicated.'); load(); }
  function remove(r) {
    const d = $('#dlg'); d.innerHTML = '';
    d.append(h('h2', `Delete “${r.name || 'Untitled'}”?`), h('p', 'It is removed from this browser for good. Download a backup first if you might want it again.'),
      h('div.row', h('button.btn', { onclick: () => d.close() }, 'Keep it'), h('button.btn', { onclick: () => { backup([r], r.name || 'project'); } }, 'Download a backup'),
        h('button.btn.bad', { onclick: async () => { await IO.deleteDesign(r.id); d.close(); toast('Deleted.'); load(); } }, 'Delete')));
    d.showModal();
  }
  async function backup(list, name) {
    // music people added themselves lives in its own store: carry the files the projects use
    const ids = new Set(list.map(r => r.sound && r.sound.kind === 'file' && r.sound.mediaId).filter(Boolean));
    const media = ids.size ? (await IO.listMedia()).filter(m => ids.has(m.id)).map(m => ({ ...m, data: IO.bytesToB64(new Uint8Array(m.data)) })) : [];
    const data = JSON.stringify({ app: 'sclllt15-studio', version: 1, saved: new Date().toISOString(), projects: list, media });
    const a = h('a', { href: URL.createObjectURL(new Blob([data], { type: 'application/json' })), download: `${IO.slug(name)}.sclllt.json` });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  async function importFiles(files) {
    let n = 0;
    for (const f of files) {
      try { const o = JSON.parse(await f.text()); const list = Array.isArray(o.projects) ? o.projects : Array.isArray(o.designs) ? o.designs : o.id ? [o] : [];
        for (const m of Array.isArray(o.media) ? o.media : []) { if (m && m.id && typeof m.data === 'string') await IO.saveMedia({ ...m, data: IO.b64ToBytes(m.data).buffer }).catch(() => toast('A music file in the backup could not be stored.')); }
        for (const r of list) { if (!r || !r.id || !(r.state || r.project)) continue; const exists = all.some(x => x.id === r.id); const c = { ...r, id: exists ? IO.uid() : r.id, name: r.name + (exists ? ' (from backup)' : ''), updated: Date.now() }; await IO.saveDesign(c); n++; } }
      catch (e) { toast(`${f.name} is not a studio backup.`); }
    }
    if (n) toast(`${n} project${n > 1 ? 's' : ''} added from the backup.`); load();
  }
  async function usage() {
    const u = await IO.usage(); const n = all.length;
    $('#foot').textContent = `${n} project${n === 1 ? '' : 's'} in this browser` + (u && u.usage ? ` · about ${mb(u.usage)} used` : '') + '. Projects stay on this device: use "Back up all" to move them to another one.';
  }
  function toast(msg) { document.querySelectorAll('.toast').forEach(x => x.remove()); const e = h('div.toast', { role: 'status' }, msg); document.body.append(e); setTimeout(() => e.remove(), 3000); }

  G.SCLUI && G.SCLUI.longPress(document.body);

  $('#tab-static').onclick = () => setKind('static');
  $('#tab-animated').onclick = () => setKind('animated');
  $('#btn-new').onclick = () => location.href = KIND[kind].fresh;
  $('#q').addEventListener('input', render); $('#sort').addEventListener('change', render);
  $('#btn-import').onclick = () => $('#file').click();
  $('#file').addEventListener('change', e => { importFiles([...e.target.files]); e.target.value = ''; });
  $('#btn-backup').onclick = () => all.length ? backup(all, 'sclllt15-studio-backup-' + new Date().toISOString().slice(0, 10)) : toast('Nothing to back up yet.');
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); const fs = [...e.dataTransfer.files].filter(f => /json/.test(f.type) || /\.json$/.test(f.name)); if (fs.length) importFiles(fs); });
  addEventListener('pageshow', load);   // coming back from a studio: show its latest save
  addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#q').focus(); } });
  (async () => { try { await SCL.loadFonts && Promise.race([SCL.loadFonts('shared/fonts/'), new Promise(r => setTimeout(r, 6000))]); } catch (e) { } SCL.preload && SCL.preload(['crest']).then(() => renderStarts()); IO.persist(); load(); })();
})(window);
