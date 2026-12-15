// Programme: on-the-day panel (now and next), filters, search, starred agenda (kept in this browser), .ics export.
// Real data comes from src/data/programme.json (inlined by the build as window.PROGRAMME).
// Until it is published, opening programme.html#example loads the clearly labelled DEMO below (the button is hidden).
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { toast, esc, download } = window.SCLLLT;
const P = window.PROGRAMME || { published: false, sessions: [] };
const SITE = window.SITE || {};
const DAY = SITE.dates.find(d => d.id === 'conference').date, TZ = SITE.timezone || '+04:00';

const TYPES = {
  ceremony: ['Opening and closing', 't-ceremony'], keynote: ['Keynote', 't-keynote'], paper: ['Talk', 't-paper'],
  poster: ['Posters', 't-poster'], break: ['Break', 't-break']
};

// Example data: invented on purpose to show the layout. Not the SCLLLT15 programme.
const DEMO = [
  ['d1', '08:30', '09:00', 'break', 'Arrival and registration (example)', '', 'Foyer (example)', ''],
  ['d2', '09:00', '09:20', 'ceremony', 'Opening (example)', '', 'Main hall (example)', 'Speaker name'],
  ['d3', '09:20', '10:00', 'keynote', 'Keynote talk (example)', '', 'Main hall (example)', 'Keynote speaker name'],
  ['d4', '10:00', '10:20', 'paper', 'Example talk in Linguistics', 'Linguistics', 'Room A (example)', 'Presenter name'],
  ['d5', '10:00', '10:20', 'paper', 'Example talk in Translation', 'Translation', 'Room B (example)', 'Presenter name'],
  ['d6', '10:20', '10:40', 'paper', 'Example talk in English Education', 'English Education', 'Room A (example)', 'Presenter name'],
  ['d7', '10:20', '10:40', 'paper', 'Example talk in Literature', 'Literature', 'Room B (example)', 'Presenter name'],
  ['d8', '10:40', '11:20', 'poster', 'Poster session and break (example)', 'All fields', 'Poster area (example)', 'Poster presenters'],
  ['d9', '11:20', '11:40', 'paper', 'Example talk in English Language', 'English Language', 'Room A (example)', 'Presenter name'],
  ['d10', '11:20', '11:40', 'paper', 'Example annotated translation talk', 'Translation', 'Room B (example)', 'Presenter name'],
  ['d11', '11:40', '12:20', 'keynote', 'Second keynote (example)', '', 'Main hall (example)', 'Keynote speaker name'],
  ['d12', '12:20', '12:40', 'ceremony', 'Closing and certificates (example)', '', 'Main hall (example)', '']
].map(([id, start, end, type, title, theme, room, people]) => ({ id, start, end, type, title, theme, room, people, demo: true }));

let data = P.published ? P.sessions : [], demo = false;
const KEY = 'sclllt15-agenda';
let mine = new Set(); try { mine = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...mine])); } catch { } };
let view = 'all', q = '', type = 'all';

const at = hm => new Date(`${DAY}T${hm}:00${TZ}`).getTime();
// ?at=2027-03-16T10:05:00%2B04:00 previews the page as it will look at that moment (handy for testing the day itself).
const fakeAt = Date.parse(new URLSearchParams(location.search).get('at') || '');
const offset = Number.isNaN(fakeAt) ? 0 : fakeAt - Date.now();
const clock = () => Date.now() + offset;
const fmtT = hm => { const [h, m] = hm.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };

function render() {
  const list = $('[data-list]'), now = clock();
  $('[data-mine-count]').textContent = mine.size ? `(${mine.size})` : '';
  const norm = s => String(s || '').toLowerCase();
  const rows = data.filter(s => (view === 'all' || mine.has(s.id)) && (type === 'all' || s.type === type) &&
    (!q || [s.title, s.people, s.room, s.theme].some(v => norm(v).includes(q))));
  if (!rows.length) {
    list.innerHTML = view === 'mine' && !mine.size
      ? `<div class="empty-state"><svg width="40" height="40" aria-hidden="true"><use href="#i-star"/></svg><h3>Your agenda is empty</h3><p class="muted">Press the star on any session to add it here.</p></div>`
      : `<div class="empty-state"><h3>No sessions match</h3><p class="muted">Try another word or filter.</p></div>`;
    return;
  }
  list.innerHTML = rows.map(s => {
    const live = now >= at(s.start) && now < at(s.end);
    const [label, cls] = TYPES[s.type] || [s.type, 't-paper'];
    const starred = mine.has(s.id);
    return `<article class="sess${s.type === 'break' ? ' break' : ''}${live ? ' now' : ''}" id="s-${esc(s.id)}">
      <time datetime="${DAY}T${esc(s.start)}${TZ}">${esc(fmtT(s.start))}<small>to ${esc(fmtT(s.end))}</small></time>
      <div><h3>${esc(s.title)}</h3><div class="meta"><span class="tag ${cls}">${esc(label)}</span>${s.theme ? `<span>${esc(s.theme)}</span>` : ''}${s.room ? `<span>· ${esc(s.room)}</span>` : ''}${s.people ? `<span>· ${esc(s.people)}</span>` : ''}${live ? '<span class="tag on-now">On now</span>' : ''}${s.demo ? '<span class="demo-flag">Example</span>' : ''}</div></div>
      <div class="acts"><button class="star" type="button" data-star="${esc(s.id)}" aria-pressed="${starred}" aria-label="${starred ? 'Remove from' : 'Add to'} my agenda: ${esc(s.title)}"><svg aria-hidden="true"><use href="#i-star"/></svg></button></div>
    </article>`;
  }).join('');
}

function paintTypes() {
  const used = ['all', ...Object.keys(TYPES).filter(t => data.some(s => s.type === t))];
  $('[data-types]').innerHTML = used.map(t => `<button type="button" class="pill" aria-pressed="${t === type}" data-type="${t}">${t === 'all' ? 'Everything' : TYPES[t][0]}</button>`).join('');
}

function show(on) {
  $('[data-prog]').hidden = !on;
  $('[data-unpublished]').hidden = on && !demo ? true : on;
  if (on) { paintTypes(); render(); }
}

$('[data-types]').addEventListener('click', e => { const b = e.target.closest('[data-type]'); if (!b) return; type = b.dataset.type; paintTypes(); render(); });
$$('[data-view]').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); }));
$('[data-q]').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
$('[data-list]').addEventListener('click', e => {
  const b = e.target.closest('[data-star]'); if (!b) return;
  const id = b.dataset.star;
  if (mine.has(id)) { mine.delete(id); toast('Removed from your agenda'); } else { mine.add(id); toast('Added to your agenda'); }
  save(); render();
  $(`[data-star="${CSS.escape(id)}"]`)?.focus();
});
$('[data-export]').addEventListener('click', () => {
  const picked = data.filter(s => mine.has(s.id));
  if (!picked.length) { toast('Star some sessions first'); return; }
  const z = hm => new Date(at(hm)).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const e = s => String(s).replace(/[\\;,]/g, m => '\\' + m);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SCLLLT15//Agenda//EN', ...picked.flatMap(s => ['BEGIN:VEVENT', `UID:sclllt15-${s.id}@sclllt`, `DTSTAMP:${z('00:00')}`, `DTSTART:${z(s.start)}`, `DTEND:${z(s.end)}`, `SUMMARY:${e(s.title)}`, `LOCATION:${e((s.room ? s.room + ', ' : '') + 'College of Arts & Social Sciences, SQU')}`, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
  download('sclllt15-my-agenda.ics', ics);
  toast('Calendar file ready');
});
$('[data-print]').addEventListener('click', () => print());
$('[data-demo]').addEventListener('click', () => { demo = true; data = DEMO; show(true); $('[data-unpublished]').hidden = true; $('[data-prog]').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
$('[data-demo-off]').addEventListener('click', () => { demo = false; data = []; $('[data-prog]').hidden = true; $('[data-unpublished]').hidden = false; });

if (P.publishNote) $('[data-pub-note]').textContent = P.publishNote;
if (P.published && data.length) { $('[data-demo-note]').remove(); show(true); }
if (location.hash === '#example') $('[data-demo]').click();
setInterval(() => { if (!$('[data-prog]').hidden) render(); }, 60000);

/* ---------- on the day: what is on now and what comes next ---------- */
// Shown at the top of the page on the conference day only (and a short thank-you afterwards).
// It uses the published programme; the example data never appears here.
const dayStart = new Date(`${DAY}T00:00:00${TZ}`).getTime(), dayEnd = new Date(`${DAY}T23:59:59${TZ}`).getTime();
const liveCard = s => s ? `<h3>${esc(s.title)}</h3><p class="when">${esc(fmtT(s.start))} to ${esc(fmtT(s.end))}${s.room ? ' · ' + esc(s.room) : ''}</p>` : '<p class="when">Nothing else scheduled.</p>';
let todayKey = '';
function paintToday() {
  const now = clock(), panel = $('[data-today]');
  if (!panel || now < dayStart) return;
  panel.hidden = false;
  const note = $('[data-today-note]');
  if (now > dayEnd) {
    if (todayKey === 'after') return; todayKey = 'after';
    $('[data-today-h]').textContent = 'Thank you for coming';
    $('[data-live-now]').hidden = true;
    note.hidden = false; note.textContent = `SCLLLT15 took place on ${SITE.conferenceDate}. Photos and highlights will be shared on Instagram.`;
    return;
  }
  if (!P.published || !P.sessions.length) {
    if (todayKey === 'open') return; todayKey = 'open';
    note.hidden = false; note.textContent = 'Welcome. The full day is below.';
    return;
  }
  const list = [...P.sessions].sort((a, b) => at(a.start) - at(b.start));
  const cur = list.filter(s => now >= at(s.start) && now < at(s.end)), next = list.find(s => at(s.start) > now);
  const key = cur.map(s => s.id).join() + '|' + (next?.id || '');
  if (key === todayKey) return; todayKey = key;
  $('[data-live-now]').hidden = false; note.hidden = true;
  $('[data-now]').innerHTML = cur.length ? cur.map(liveCard).join('<hr class="live-sep">') : liveCard(null).replace('else ', '');
  $('[data-next]').innerHTML = liveCard(next);
}
paintToday(); setInterval(paintToday, 15000);
if (location.hash === '#today' && !$('[data-today]').hidden) $('[data-today]').scrollIntoView();
