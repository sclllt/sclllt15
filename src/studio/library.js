/* SCLLLT15 Studio: the library. Every design, kept in this browser (IndexedDB): open, rename,
   duplicate, back up, delete, and start something new from any layout. */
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
  const OPEN = id => `static/?id=${encodeURIComponent(id)}`, FRESH = 'static/?new';
  // records from the retired motion studio stay in IndexedDB: they are kept out of the grid, offered as a backup
  let all = [], old = [];

  const ago = ms => { const s = (Date.now() - ms) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.round(s / 86400) + ' d ago'; return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
  const mb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

  async function load() {
    const list = await IO.listDesigns().catch(() => []);
    all = list.filter(r => IO.kindOf(r) === 'static'); old = list.filter(r => IO.kindOf(r) !== 'static');
    render();
  }

  function render() {
    const q = $('#q').value.trim().toLowerCase(), sort = $('#sort').value;
    let list = all.filter(r => !q || (r.name || '').toLowerCase().includes(q));
    list.sort((a, b) => sort === 'name' ? (a.name || '').localeCompare(b.name || '') : (b[sort] || 0) - (a[sort] || 0));
    $('#bar').hidden = !all.length;
    const g = $('#grid'); g.replaceChildren();
    if (!all.length) g.append(h('div.empty', h('b', 'No designs yet.'), h('span', 'Pick a layout below, or press New design.')));
    else {
      g.append(h('a.card.new', { href: FRESH }, h('div.pic', h('span', '+')), h('div.meta', h('b', 'New design'), h('small', 'Start from a blank layout'))));
      if (!list.length) g.append(h('div.empty', h('b', 'Nothing matches.'), h('span', 'Try fewer letters.')));
    }
    for (const r of list) g.append(card(r));
    const o = $('#old'); o.hidden = !old.length; o.replaceChildren();
    if (old.length) o.append(`${old.length} video project${old.length > 1 ? 's' : ''} from the old motion studio ${old.length > 1 ? 'are' : 'is'} still in this browser. `,
      h('button.link', { onclick: () => backup(old, 'sclllt15-videos-' + new Date().toISOString().slice(0, 10)) }, old.length > 1 ? 'Download them as a backup' : 'Download it as a backup'), '.');
    usage();
  }
  function card(r) {
    const href = OPEN(r.id);
    const name = h('b', { title: 'Double-click to rename' }, r.name || 'Untitled');
    const el = h('article.card', { tabindex: 0, 'data-id': r.id,
      oncontextmenu: e => { e.preventDefault(); menu(e.clientX, e.clientY, r); },
      onkeydown: e => { if (e.target !== el) return; if (e.key === 'Enter') location.href = href; if (e.key === 'Delete') remove(r); if (e.key === 'F2') rename(r, name); } },
      h('a.pic', { href, title: 'Open' }, r.thumb ? h('img', { src: r.thumb, alt: '', loading: 'lazy', draggable: false }) : h('span.no', 'No preview yet')),
      h('div.meta', name, h('small', ago(r.updated || r.created || Date.now())),
        h('button.more', { 'aria-label': 'More for ' + (r.name || 'this design'), title: 'More', onclick: e => { const b = e.currentTarget.getBoundingClientRect(); menu(b.right - 200, b.bottom + 4, r); } }, '⋯')));
    name.addEventListener('dblclick', () => rename(r, name));
    return el;
  }

  /* Start from a layout: a few favourites first, then every layout by kind, drawn as they scroll into view. */
  const FEATURED = [['post-editorial', 'Instagram post'], ['story-bold', 'Story'], ['poster-arch', 'Poster'], ['speaker-arch', 'Speaker card'], ['countdown-numeral', 'Countdown'], ['badge-art', 'Name badge'], ['cert-gold', 'Certificate'], ['sign-room', 'Room sign']];
  let cat = sessionStorage.getItem('scllt15-library-cat') || 'top', seen = null;
  function draw(c, id) {
    try { const st = SCL.defaultState(SCL.tplById(id).id); c.querySelector('.pic').replaceChildren(SCL.toCanvas(SCL.build(st), { width: 260 })); } catch (e) { }
  }
  function renderStarts() {
    if (!SCL.TEMPLATES) { $('#starts').hidden = true; return; }
    const cats = [{ id: 'top', label: 'Favourites' }, ...SCL.CATEGORIES.filter(c => SCL.TEMPLATES.some(t => t.cat === c.id))];
    if (!cats.some(c => c.id === cat)) cat = 'top';
    $('#chips').replaceChildren(...cats.map(c => h('button.chip', { 'aria-pressed': String(c.id === cat), onclick: () => { cat = c.id; sessionStorage.setItem('scllt15-library-cat', cat); renderStarts(); } }, c.label)));
    const items = cat === 'top' ? FEATURED.filter(([id]) => SCL.TEMPLATES.some(t => t.id === id)) : SCL.TEMPLATES.filter(t => t.cat === cat).map(t => [t.id, t.name]);
    seen && seen.disconnect();
    seen = 'IntersectionObserver' in G ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); draw(e.target, e.target.dataset.tpl); } }, { rootMargin: '200px' }) : null;
    const row = $('#start-grid'); row.replaceChildren();
    for (const [id, label] of items) {
      const c = h('a.start', { href: `${FRESH}#tpl=${id}`, 'data-tpl': id }, h('div.pic'), h('b', label));
      row.append(c);
      seen ? seen.observe(c) : requestAnimationFrame(() => draw(c, id));
    }
  }

  /* ---------- actions ---------- */
  let open = null;
  function closeMenu() { if (open) { open.remove(); open = null; } }
  function menu(x, y, r) {
    closeMenu();
    const items = [['Open', () => location.href = OPEN(r.id)], ['Rename', () => rename(r, document.querySelector(`[data-id="${CSS.escape(r.id)}"] .meta b`))], ['Duplicate', () => duplicate(r)], ['Download a backup', () => backup([r], (r.name || 'design'))], '-', ['Delete…', () => remove(r), 'bad']];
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
    const ids = new Set(list.flatMap(r => [r.sound?.mediaId,r.project?.music?.mediaId,r.project?.voice?.mediaId]).filter(Boolean));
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
        for (const r of list) { if (!r || !r.id || !r.state || IO.kindOf(r) !== 'static') continue; const exists = all.some(x => x.id === r.id); const c = { ...r, id: exists ? IO.uid() : r.id, name: r.name + (exists ? ' (from backup)' : ''), updated: Date.now() }; await IO.saveDesign(c); n++; } }
      catch (e) { toast(`${f.name} is not a studio backup.`); }
    }
    if (n) toast(`${n} design${n > 1 ? 's' : ''} added from the backup.`); load();
  }
  async function usage() {
    const u = await IO.usage(); const n = all.length;
    $('#foot').textContent = `${n} design${n === 1 ? '' : 's'} in this browser` + (u && u.usage ? ` · about ${mb(u.usage)} used` : '') + '. Designs stay on this device: use "Back up all" to move them to another one.';
  }
  function toast(msg) { document.querySelectorAll('.toast').forEach(x => x.remove()); const e = h('div.toast', { role: 'status' }, msg); document.body.append(e); setTimeout(() => e.remove(), 3000); }

  G.SCLUI && G.SCLUI.longPress(document.body);

  $('#btn-new').onclick = () => location.href = FRESH;
  $('#q').addEventListener('input', render); $('#sort').addEventListener('change', render);
  $('#btn-import').onclick = () => $('#file').click();
  $('#file').addEventListener('change', e => { importFiles([...e.target.files]); e.target.value = ''; });
  $('#btn-backup').onclick = () => all.length ? backup(all, 'sclllt15-studio-backup-' + new Date().toISOString().slice(0, 10)) : toast('Nothing to back up yet.');
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); const fs = [...e.dataTransfer.files].filter(f => /json/.test(f.type) || /\.json$/.test(f.name)); if (fs.length) importFiles(fs); });
  addEventListener('pageshow', load);   // coming back from a studio: show its latest save
  addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#q').focus(); } });
  (async () => { try { await SCL.loadFonts && Promise.race([SCL.loadFonts('shared/fonts/'), new Promise(r => setTimeout(r, 6000))]); } catch (e) { } renderStarts(); SCL.preload && SCL.preload(['crest']).then(() => renderStarts()); IO.persist(); load(); })();
})(window);
