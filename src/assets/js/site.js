/* SCLLLT15 shared behaviour: header, menu, search palette, reveals, dates, calendar links, motion switch. */
{
  const S = window.SITE || {};
  const root = document.documentElement;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => root.classList.contains('reduced');

  // Tidy old bookmarks without reloading or losing a section or preview query.
  const canonical = $('link[rel="canonical"]');
  if (canonical && location.pathname.endsWith('.html')) {
    const url = new URL(canonical.href);
    if (url.origin === location.origin && !url.pathname.endsWith('.html')) {
      history.replaceState(history.state, '', url.pathname + location.search + location.hash);
    }
  }

  /* ---------- toast ---------- */
  const toastEl = $('#toast');
  let toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200);
  }

  /* ---------- header ---------- */
  const hdr = $('#hdr');
  // The header never moves. It only turns solid once the page has scrolled, and the two thresholds
  // are apart (on past 64px, off under 16px) so it can't flicker back and forth around one line.
  // One check per frame at most, and the class changes only when the state does.
  let solid = null, hdrQueued = false;
  function paintHeader() {
    hdrQueued = false;
    const y = scrollY, next = solid ? y > 16 : y > 64;
    if (next !== solid) { solid = next; hdr.classList.toggle('solid', solid); }
  }
  addEventListener('scroll', () => { if (!hdrQueued) { hdrQueued = true; requestAnimationFrame(paintHeader); } }, { passive: true });
  paintHeader();

  /* ---------- mobile menu ---------- */
  const mb = $('.menu-btn'), drawer = $('#drawer');
  const outside = () => $$('main, footer, .skip, .motion-toggle');
  let menuT;
  function setMenu(open) {
    if (!mb || !drawer) return;
    clearTimeout(menuT);
    mb.setAttribute('aria-expanded', open); mb.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    outside().forEach(el => { el.inert = open; });
    if (open) {
      drawer.hidden = false;
      void drawer.offsetWidth;                         // let the closed state paint, so the open one animates
      root.classList.add('menu-open');
      $('a', drawer)?.focus({ preventScroll: true });
    } else {
      root.classList.remove('menu-open');
      menuT = setTimeout(() => { drawer.hidden = true; }, reduced() ? 0 : 650);
    }
  }
  mb?.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $$('#drawer a').forEach((a, i) => { a.style.transitionDelay = `${80 + i * 35}ms`; a.addEventListener('click', () => setMenu(false)); });
  addEventListener('keydown', e => {
    if (!root.classList.contains('menu-open')) return;
    if (e.key === 'Escape') { setMenu(false); mb.focus(); return; }
    if (e.key === 'Tab') {                             // keep focus between the header and the menu
      const items = [...$$('a,button', hdr), ...$$('a', drawer)].filter(el => el.offsetParent !== null);
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
    }
  });
  matchMedia('(min-width: 1081px)').addEventListener?.('change', e => { if (e.matches && root.classList.contains('menu-open')) setMenu(false); });

  /* ---------- background photos load as they come near the screen (data-bg) ---------- */
  const bgIn = el => { el.style.backgroundImage = (el.style.backgroundImage ? el.style.backgroundImage + ',' : '') + `url(${el.dataset.bg})`; delete el.dataset.bg; };
  const bgo = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { bgIn(e.target); bgo.unobserve(e.target); } }), { rootMargin: '600px 0px' }) : null;
  $$('section[data-bg]').forEach(el => bgo ? bgo.observe(el) : bgIn(el));

  /* ---------- reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0 }) : null;
  function watchReveals(scope = document) { $$('.rv:not(.in)', scope).forEach(el => io ? io.observe(el) : el.classList.add('in')); }
  watchReveals();
  if (/[?&]shot\b/.test(location.search)) $$('.rv').forEach(el => el.classList.add('in')); // for full-page screenshots

  /* ---------- dates ---------- */
  const TZ = S.timezone || '+04:00';
  const dates = (S.dates || []).map(d => ({
    ...d,
    at: new Date(`${d.date}T${d.endOfDay ? '23:59:59' : '00:00:00'}${TZ}`),
    end: new Date(`${d.date}T23:59:59${TZ}`),
    day: new Date(`${d.date}T12:00:00${TZ}`)
  }));
  const fmt = (d, o) => d.toLocaleDateString('en-GB', { timeZone: 'Asia/Muscat', ...o });
  const longDate = d => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const nextDate = () => dates.find(d => d.end > new Date());
  const isToday = d => d && d.at <= new Date() && new Date() <= d.end;
  const DIGITS = '<div class="digit"><b data-u="d">00</b><span>days</span></div><div class="digit"><b data-u="h">00</b><span>hours</span></div><div class="digit"><b data-u="m">00</b><span>minutes</span></div>';
  const pad = n => String(n).padStart(2, '0');

  function headline(d) {
    if (isToday(d) && d.id === 'conference') return 'SCLLLT15 is today';
    if (isToday(d) && d.id === 'notice') return 'Decisions reach authors today';
    if (d.id === 'deadline') return `Abstracts close on ${fmt(d.day, { day: 'numeric', month: 'long', year: 'numeric' })}`;
    if (d.id === 'notice') return `Decisions reach authors on ${fmt(d.day, { day: 'numeric', month: 'long' })}`;
    return `SCLLLT15 opens on ${fmt(d.day, { weekday: 'long', day: 'numeric', month: 'long' })}`;
  }
  function tickCountdowns() {
    const n = nextDate(), now = new Date();
    $$('[data-countdown]').forEach(box => {
      if (!n) { if (box.dataset.state !== 'over') { box.dataset.state = 'over'; box.className = 'today'; box.innerHTML = '<p>SCLLLT15 has taken place. Thank you to everyone who took part.</p>'; } return; }
      if (isToday(n)) {
        const st = 'today-' + n.id;
        if (box.dataset.state !== st) {
          box.dataset.state = st; box.className = 'today';
          box.innerHTML = n.id === 'conference'
            ? `<p>The conference is on now, at ${esc(S.college || 'the College of Arts & Social Sciences')}.</p><div class="btns"><a class="btn" href="programme.html#today">What's on now</a><a class="btn ghost" href="programme.html">Programme</a></div>`
            : `<p>${esc(n.detail || n.label)}</p>`;
        }
        return;
      }
      if (box.dataset.state) { delete box.dataset.state; box.className = 'digits'; box.innerHTML = DIGITS; }
      let s = Math.max(0, Math.floor((n.at - now) / 1000));
      const v = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
      $$('[data-u]', box).forEach(b => {
        const t = b.dataset.u === 'd' ? String(v.d) : pad(v[b.dataset.u]);
        if (b.textContent !== t) {
          const first = !b.dataset.shown; b.dataset.shown = '1'; b.textContent = t;
          if (!first) { b.classList.remove('roll'); void b.offsetWidth; b.classList.add('roll'); }
        }
      });
    });
    $$('[data-days]').forEach(b => {
      const dl = dates.find(d => d.id === 'deadline');
      if (!dl || dl.at < now) {
        const chip = b.closest('[data-next-chip]');
        chip.innerHTML = !n ? 'Thank you to everyone who took part in SCLLLT15.'
          : isToday(n) && n.id === 'conference' ? 'SCLLLT15 is today. <a href="programme.html#today">See what\'s on now</a>.'
          : `Next: ${esc(n.label)}, ${esc(longDate(n.day))}.`;
        return;
      }
      // whole days in Muscat, so the night before the deadline reads "tomorrow", not "in 2 days"
      const today = new Date(now).toLocaleDateString('en-CA', { timeZone: 'Asia/Muscat' });
      const days = Math.round((Date.parse(dl.date) - Date.parse(today)) / 86400000);
      b.textContent = days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
    });
  }
  function paintNext() {
    const n = nextDate();
    $$('[data-next-label]').forEach(el => { if (n) el.textContent = headline(n); });
    $$('[data-next-detail]').forEach(el => { if (n) el.textContent = n.detail; });
  }
  function paintTimeline() {
    $$('[data-timeline]').forEach(tl => {
      const start = new Date(`${S.timelineStart || dates[0].date}T00:00:00${TZ}`), end = dates[dates.length - 1]?.at;
      if (!end) return;
      // Each date's marker sits right over the centre of its own column of text (columns are
      // 3% apart, as in the CSS), and the filled line runs up to today between them, segment by segment.
      const n = dates.length, G = 3, c = (100 - G * (n - 1)) / n, at = i => i * (c + G) + c / 2;
      const now = new Date();
      const pos = t => {
        if (t <= dates[0].at) return at(0) * Math.max(0, (t - start) / (dates[0].at - start));
        for (let i = 1; i < n; i++) if (t <= dates[i].at) return at(i - 1) + (at(i) - at(i - 1)) * (t - dates[i - 1].at) / (dates[i].at - dates[i - 1].at);
        return Math.min(100, at(n - 1) + (100 - at(n - 1)) * (t - dates[n - 1].at) / 86400000);
      };
      const track = $('.tl-track', tl);
      dates.forEach((d, i) => {
        const m = document.createElement('i');
        m.className = 'tl-mk';
        m.style.left = at(i) + '%';
        track.appendChild(m);
      });
      requestAnimationFrame(() => { $('.tl-fill', tl).style.width = pos(now) + '%'; });
      $('.tl-pts', tl).innerHTML = dates.map(d => `<div class="tl-pt${d.at < now ? ' past' : ''}"><time datetime="${d.date}">${esc(fmt(d.day, { day: 'numeric', month: 'long' }))}</time><div class="l">${esc(d.label)}</div><p>${esc(d.detail)}</p></div>`).join('');
    });
  }
  paintNext(); paintTimeline(); tickCountdowns();
  let lastNext = nextDate()?.id + isToday(nextDate());
  setInterval(() => {
    tickCountdowns();
    const k = nextDate()?.id + isToday(nextDate());
    if (k !== lastNext) { lastNext = k; paintNext(); }   // the page stays right if left open across midnight
  }, 1000);

  /* ---------- calendar files and links ---------- */
  const ymd = d => d.date.replace(/-/g, '');
  const plusDay = d => { const t = new Date(`${d.date}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10).replace(/-/g, ''); };
  const where = `${S.college || ''}, ${S.university || ''}, ${S.city || ''}`;
  const evTitle = d => d.id === 'conference' ? 'SCLLLT15 conference day' : `SCLLLT15: ${d.label}`;
  function icsText(list) {
    const icsEsc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ev = list.map(d => [
      'BEGIN:VEVENT', `UID:sclllt15-${d.id}@sclllt`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${d.ics || ymd(d)}`, `DTEND;VALUE=DATE:${d.icsEnd || plusDay(d)}`,
      `SUMMARY:${icsEsc(d.title || evTitle(d))}`, `DESCRIPTION:${icsEsc((d.detail || '') + '\n' + (S.siteUrl || ''))}`,
      `LOCATION:${icsEsc(d.where || where)}`,
      ...(d.id === 'deadline' ? ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:SCLLLT15 abstracts close soon', 'TRIGGER:-P2D', 'END:VALARM'] : []),
      'END:VEVENT'
    ].join('\r\n'));
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SCLLLT15//Website//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
  }
  function download(name, text, type = 'text/calendar') {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  const gcal = d => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(evTitle(d))}&dates=${ymd(d)}/${plusDay(d)}&details=${encodeURIComponent(d.detail)}&location=${encodeURIComponent(where)}`;
  const outlook = d => `https://outlook.live.com/calendar/0/action/compose?subject=${encodeURIComponent(evTitle(d))}&startdt=${d.date}&enddt=${plusDay(d).replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3')}&allday=true&body=${encodeURIComponent(d.detail)}&location=${encodeURIComponent(where)}`;
  function buildCal(box) {
    const which = box.dataset.cal;
    const list = which === 'all' ? dates : dates.filter(d => d.id === which);
    if (!list.length) return;
    const btn = $('button', box);
    const menu = document.createElement('div');
    menu.className = 'cal-menu'; menu.setAttribute('role', 'menu');
    const one = list.length === 1 ? list[0] : null;
    menu.innerHTML = `<button type="button" role="menuitem" data-ics>Apple, Outlook or any calendar (.ics)</button>` +
      (one ? `<a role="menuitem" href="${gcal(one)}" target="_blank" rel="noopener">Google Calendar</a><a role="menuitem" href="${outlook(one)}" target="_blank" rel="noopener">Outlook.com</a>`
        : list.map(d => `<a role="menuitem" href="${gcal(d)}" target="_blank" rel="noopener">Google: ${esc(d.label)}</a>`).join(''));
    box.appendChild(menu);
    btn.setAttribute('aria-haspopup', 'menu');
    const items = () => $$('[role=menuitem]', menu);
    const close = (focusBtn) => { box.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); if (focusBtn) btn.focus(); };
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const o = !box.classList.contains('open');
      $$('.cal.open').forEach(c => { c.classList.remove('open'); $('button', c)?.setAttribute('aria-expanded', 'false'); });
      box.classList.toggle('open', o); btn.setAttribute('aria-expanded', o);
      if (o && e.detail === 0) items()[0]?.focus();       // opened from the keyboard: move into the menu
    });
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && !box.classList.contains('open')) { e.preventDefault(); btn.click(); items()[0]?.focus(); } });
    menu.addEventListener('keydown', e => {
      const list = items(), i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (e.key === 'Tab') close(false);
    });
    menu.addEventListener('click', e => { if (e.target.closest('a')) close(false); });
    $('[data-ics]', menu).addEventListener('click', () => { download(one ? `sclllt15-${one.id}.ics` : 'sclllt15-dates.ics', icsText(list)); toast('Calendar file ready. Open it to add the dates.'); box.classList.remove('open'); });
  }
  $$('[data-cal]').forEach(buildCal);
  document.addEventListener('click', e => { if (!e.target.closest('.cal')) $$('.cal.open').forEach(c => { c.classList.remove('open'); $('button', c)?.setAttribute('aria-expanded', 'false'); }); });

  /* ---------- copy buttons ---------- */
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const text = b.dataset.copy || $(b.dataset.copyFrom)?.value || $(b.dataset.copyFrom)?.textContent || '';
    try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('Copy was blocked. Select the text and copy it instead.'); }
  }));

  /* ---------- motion switch ---------- */
  function paintMotion() {
    $$('[data-motion]').forEach(b => {
      const label = reduced() ? 'Play animations' : 'Pause animations';
      const span = $('span', b);
      if (span) span.textContent = reduced() ? 'Play animation' : 'Pause animation'; else b.textContent = label;
      const use = $('use', b); if (use) use.setAttribute('href', reduced() ? '#i-play' : '#i-pause');
    });
  }
  $$('[data-motion]').forEach(b => b.addEventListener('click', () => {
    if (reduced()) { try { localStorage.removeItem('sclllt-motion'); } catch { } location.reload(); return; }
    try { localStorage.setItem('sclllt-motion', 'off'); } catch { }
    root.classList.add('reduced');
    window.SCLLLT_stopScene?.();
    paintMotion(); toast('Animations paused. Press again to play them.');
  }));
  paintMotion();
  // hide the floating motion button once past the story
  const mt = $('.motion-toggle'), storyEl = $('#story');
  if (mt && storyEl) {
    // measure once (and on resize), never inside the scroll handler, so scrolling forces no layout
    let storyEnd = 0, mtQueued = false;
    const measureStory = () => { storyEnd = storyEl.offsetTop + storyEl.offsetHeight - innerHeight; };
    measureStory(); addEventListener('resize', measureStory);
    addEventListener('scroll', () => { if (mtQueued) return; mtQueued = true; requestAnimationFrame(() => { mtQueued = false; mt.classList.toggle('gone', scrollY > storyEnd); }); }, { passive: true });
  }

  /* ---------- search ----------
  // Shortcuts first; then every page section and FAQ answer from assets/js/search-index.js,
  // which the build writes and which loads the first time the search opens (or the button is hovered). */
  const INDEX = [
    ['Home', 'index.html', 'Start page'],
    ['Call for papers', 'submit.html', 'What to submit and how'],
    ['How to submit', 'submit.html#how', 'Abstracts, creative writing, the form'],
    ['Submission categories', 'submit.html#categories', 'Full-length talks and posters'],
    ['Conference themes', 'submit.html#themes', 'Language, education, linguistics, literature, translation'],
    ['Key dates', 'index.html#dates', `${S.deadlineShort} deadline, ${S.noticeShort} decisions, ${S.conferenceShort} conference`],
    ['Programme', 'programme.html', 'Sessions, rooms, your own agenda'],
    ['On the day', 'programme.html#today', 'What is on now during the conference, and what comes next'],
    ['How the day runs', 'programme.html#day', 'Opening, keynotes, talks, posters'],
    ['Speakers', 'programme.html#speakers', 'Keynote and invited speakers'],
    ['Venue and directions', 'venue.html', 'College of Arts & Social Sciences, SQU'],
    ['Map', 'venue.html#where', 'Google map of the college'],
    ['Parking', 'venue.html#getting-there', 'Behind the college building'],
    ['For presenters', 'presenters.html', 'Slide template, poster template, story maker, stickers'],
    ['Make my "I am presenting" story', 'presenters.html#maker', 'A shareable image for Instagram'],
    ['Poster template (A0)', 'presenters.html#templates', 'Download the student poster template'],
    ['Slide template', 'presenters.html#templates', 'Download the presenter slides'],
    ['Story stickers and hashtag', 'presenters.html#stickers', `Share the day with ${S.hashtag || '#SCLLLT15'}`],
    ['About SCLLLT', 'about.html', 'The conference and its history'],
    ['Past editions', 'about.html#history', 'SCLLLT 12, 13 and 14'],
    ['The team', 'about.html#team', 'Faculty and student committees'],
    ['Questions and answers', 'faq.html', 'Everything people ask us'],
    ['Who can submit?', 'faq.html#who', 'Undergraduate and postgraduate students'],
    ['What is an annotated translation?', 'faq.html#annotated', 'A translation with notes on your choices'],
    ['Contact the committee', `mailto:${S.email}`, S.email],
    ['Instagram', `https://www.instagram.com/${S.instagram}/`, '@' + S.instagram],
    ['Add the dates to my calendar', 'index.html#dates', 'Google, Apple or Outlook']
  ];
  const ck = $('#cmdk'), cq = $('#cmdk-q'), cl = $('#cmdk-list');
  let sel = 0, results = [], lastFocus;
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let full = null;
  function loadIndex() {
    if (full || window.SEARCH_INDEX || document.getElementById('search-index')) return;
    const me = document.querySelector('script[src*="assets/js/site.js"]');
    const sc = document.createElement('script');
    sc.id = 'search-index'; sc.src = 'assets/js/search-index.js' + (me ? me.src.slice(me.src.indexOf('?')) : '');
    sc.onload = () => { if (isOpenC()) renderC(); };
    document.head.appendChild(sc);
  }
  function items() {
    if (full) return full;
    const list = INDEX.map(([t, u, s]) => ({ t, u, s, x: '' }));
    if (!window.SEARCH_INDEX) return list;
    const seen = new Set(list.map(i => i.u));
    for (const e of window.SEARCH_INDEX) if (!seen.has(e.u)) { seen.add(e.u); list.push({ t: e.t, u: e.u, s: e.p ? e.p : e.s, x: e.x || '' }); }
    return (full = list);
  }
  function snippet(text, w) {
    const i = norm(text).indexOf(w);
    if (i < 0) return '';
    const a = Math.max(0, text.lastIndexOf(' ', Math.max(0, i - 40)) + 1), b = Math.min(text.length, i + w.length + 70);
    return (a > 0 ? '… ' : '') + esc(text.slice(a, i)) + '<mark>' + esc(text.slice(i, i + w.length)) + '</mark>' + esc(text.slice(i + w.length, b)) + (b < text.length ? ' …' : '');
  }
  function search(q) {
    q = norm(q.trim());
    const all = items();
    if (!q) return all.slice(0, 8).map(it => ({ it }));
    const words = q.split(/\s+/);
    return all.map(it => {
      const t = norm(it.t), sub = norm(it.s), body = norm(it.x);
      let score = 0, inBody = '';
      for (const w of words) {
        if (t.startsWith(w)) score += 6; else if (t.includes(w)) score += 4;
        else if (sub.includes(w)) score += 2;
        else if (body.includes(w)) { score += 1; inBody = inBody || w; }
        else return null;
      }
      return { it, score, snip: inBody ? snippet(it.x, inBody) : '' };
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 12);
  }
  function renderC() {
    results = search(cq.value);
    sel = Math.min(sel, Math.max(0, results.length - 1));
    cl.innerHTML = results.length ? results.map(({ it, snip }, i) => `<li role="presentation"><a href="${esc(it.u)}" role="option" id="ck-${i}" aria-selected="${i === sel}"><span><span class="ti">${esc(it.t)}</span><span class="sub">${snip || esc(it.s)}</span></span><span class="k">${/^(https?:|mailto:)/.test(it.u) ? 'Opens' : 'Go'}</span></a></li>`).join('')
      : `<li class="empty" role="presentation">Nothing found. Try "deadline", "poster" or "parking".</li>`;
    cq.setAttribute('aria-activedescendant', results.length ? `ck-${sel}` : '');
  }
  const isOpenC = () => ck && !ck.hidden;
  function openC() {
    if (!ck) return;
    if (root.classList.contains('menu-open')) setMenu(false);
    loadIndex();
    lastFocus = document.activeElement; ck.hidden = false; cq.value = ''; sel = 0; renderC();
    cq.setAttribute('aria-expanded', 'true'); setTimeout(() => cq.focus(), 20); document.body.style.overflow = 'hidden';
  }
  function closeC() { if (!ck) return; ck.hidden = true; cq.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; lastFocus?.focus?.(); }
  $$('[data-cmdk]').forEach(b => { b.addEventListener('click', openC); b.addEventListener('pointerenter', loadIndex, { once: true }); b.addEventListener('focus', loadIndex, { once: true }); });
  addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !['input', 'textarea', 'select'].includes(tag) && !e.target.isContentEditable)) { e.preventDefault(); isOpenC() ? closeC() : openC(); }
    if (!isOpenC()) return;
    if (e.key === 'Escape') closeC();
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, results.length); renderC(); $(`#ck-${sel}`)?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + results.length) % Math.max(1, results.length); renderC(); $(`#ck-${sel}`)?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter' && results[sel]) { e.preventDefault(); const a = $(`#ck-${sel}`); closeC(); a.click(); }
    if (e.key === 'Tab') { e.preventDefault(); cq.focus(); }
  });
  cq?.addEventListener('input', () => { sel = 0; renderC(); });
  ck?.addEventListener('click', e => { if (e.target === ck) closeC(); if (e.target.closest('a')) closeC(); });

  // v3: headings no longer rise word by word; they arrive with their section like everything else.

  /* ---------- sub navigation highlight ---------- */
  const sub = $('.subnav');
  if (sub && io) {
    const links = $$('a', sub), map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { links.forEach(l => l.classList.remove('on')); map.get(e.target.id)?.classList.add('on'); } }), { rootMargin: '-40% 0px -55% 0px' });
    map.forEach((_, id) => { const t = document.getElementById(id); if (t) so.observe(t); });
  }

  // Shared helpers for the page scripts (submit.js, programme.js, presenters.js, ...), which load after this file.
  window.SCLLLT = { toast, download, esc };
}
