/* Home page: the opening splash (version 10).
   Beat 1 (first visit only): the SQU crest inside a drawn gold ring, with the university's name.
   Beat 2: S C L L L T rise one by one; on a first visit each opens into its word (Student, Conference,
           Language, Linguistics, Literature, Translation) while the home scene's letters swirl in three
           arms round the edges (hero.js, on the event sclllt:swirl).
   Beat 3: the words fold away, the six capitals fly into the big SCLLLT heading of the home page (a FLIP:
           each capital is measured, then moved and scaled onto the matching letter of the real heading),
           and the arms gather into the three pieces of the mark (hero.js, on sclllt:gather).
   A later visit plays a short version (no crest, no words). Skip with the button, a click or tap anywhere,
   Escape, Enter, Space, or a scroll. Reduced motion, a link to a section, or ?splash=0: no splash at all
   (see the small script above the splash in pages/index.html). The header logo (site.js) opens the home
   page with ?splash=1, which plays the full opening again, or with reduced motion a calm fade-only one.
   Times are in milliseconds. */
{
  const root = document.documentElement;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const say = name => dispatchEvent(new Event(name));
  const sp = $('#splash');

  if (sp && root.classList.contains('splashing')) {
    const fontsIn = document.fonts && document.fonts.load
      ? Promise.race([document.fonts.load('500 60px "Readex Pro"', 'SCLLLT'), new Promise(r => setTimeout(r, 700))]).catch(() => {})
      : Promise.resolve();
    fontsIn.then(run);
  }

  function run() {
    const short = root.classList.contains('splash-short');
    const canAnimate = typeof sp.animate === 'function' && typeof document.createRange === 'function';
    const anims = [], timers = [];
    let done = false;
    const EASE = 'cubic-bezier(.16,1,.3,1)';   // the site's --ease: quick start, long settle
    const GLIDE = 'cubic-bezier(.7,0,.18,1)';  // slow out, slow in, for the flight
    const AWAY = 'cubic-bezier(.5,0,.75,.2)';   // things leaving
    const A = (el, kf, o) => { if (!el) return null; const a = el.animate(kf, Object.assign({ fill: 'both' }, o)); anims.push(a); return a; };
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));

    const h1 = $('#h-title'), word = h1 && h1.querySelector('.w:not(.n)');
    const caps = $$('.sp-acro b', sp), words = $$('.sp-acro span', sp);

    /* hand the page over. quick = skipped: fade the splash and let the heading rise in as usual */
    function end(quick) {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      say('sclllt:gather');
      const out = () => {
        root.classList.remove('landing', 'splashing', 'splash-short', 'splash-calm');
        if (!quick) root.classList.add('landed');   // the capitals are already in place: show SCLLLT at once
        sp.remove();
        say('sclllt:splashdone');
      };
      if (quick && canAnimate) {
        root.classList.remove('landing');
        const f = sp.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease', fill: 'forwards' });
        f.finished.then(out, out);
      } else out();
    }

    const skip = e => { if (e && e.type === 'keydown' && !['Escape', 'Enter', ' '].includes(e.key)) return; end(true); };
    sp.addEventListener('click', () => skip());
    addEventListener('keydown', skip);
    addEventListener('wheel', () => skip(), { passive: true, once: true });
    addEventListener('touchmove', () => skip(), { passive: true, once: true });
    addEventListener('sclllt:splashdone', () => removeEventListener('keydown', skip), { once: true });
    const btn = $('.sp-skip', sp);
    if (btn) btn.focus({ preventScroll: true });

    if (!canAnimate || !word || caps.length !== 6) { end(true); return; }

    /* ---------- calm version: the logo asked for the opening with reduced motion on. Nothing moves:
       the crest and names fade in, then the spelt-out name, then the whole splash fades away. ---------- */
    if (root.classList.contains('splash-calm')) {
      const fade = (el, delay, out) => A(el, [{ opacity: out ? 1 : 0 }, { opacity: out ? 0 : 1 }], { duration: 600, delay, easing: 'ease', fill: out ? 'forwards' : 'both' });
      A($('.sp-halo circle', sp), [{ strokeDashoffset: 0 }, { strokeDashoffset: 0 }], { duration: 1 });
      fade($('.sp-crest', sp), 100);
      ['.sp-uni-ar', '.sp-uni-en', '.sp-uni-sub'].forEach(q => fade($(q, sp), 300));
      fade($('.sp-uni', sp), 2000, true);
      words.forEach(w => { w.style.clipPath = 'none'; });
      caps.forEach(b => fade(b, 2700));
      words.forEach(w => fade(w, 2900));
      fade($('.sp-date', sp), 3100);
      at(5600, () => end(true));
      return;
    }

    /* ---------- beat 1: the university ---------- */
    let s0 = 150;                                    // when the capitals start
    if (!short) {
      A($('.sp-crest', sp), [{ opacity: 0, transform: 'translateY(16px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 1200, delay: 150, easing: EASE });
      A($('.sp-halo circle', sp), [{ strokeDashoffset: 654 }, { strokeDashoffset: 0 }], { duration: 1400, delay: 300, easing: 'cubic-bezier(.6,0,.2,1)' });
      ['.sp-uni-ar', '.sp-uni-en', '.sp-uni-sub'].forEach((q, i) =>
        A($(q, sp), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 1000, delay: 650 + i * 130, easing: EASE }));
      A($('.sp-uni', sp), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-20px)' }], { duration: 650, delay: 1700, easing: AWAY, fill: 'forwards' });
      s0 = 2100;
    }
    at(short ? 0 : 1650, () => say('sclllt:swirl'));

    /* ---------- beat 2: the name, spelt out ---------- */
    caps.forEach((b, i) =>
      A(b, [{ opacity: 0, transform: 'translateY(.5em)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: s0 + i * 75, easing: EASE }));
    let fold = s0 + 900;                             // when the words fold away (short: when the flight starts)
    if (!short) {
      words.forEach((w, i) =>
        A(w, [{ opacity: 1, clipPath: 'inset(-.25em 100% -.25em 0)', transform: 'translateX(-.15em)' },
              { opacity: 1, clipPath: 'inset(-.25em -.2em -.25em 0)', transform: 'none' }],
          { duration: 800, delay: s0 + 350 + i * 95, easing: EASE }));
      const date = $('.sp-date', sp);
      A(date, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: s0 + 1000, easing: EASE });
      fold = s0 + 350 + 5 * 95 + 800 + 450;          // every word open, then a short hold
      words.forEach((w, i) =>
        A(w, [{ opacity: 1, clipPath: 'inset(-.25em -.2em -.25em 0)' }, { opacity: 0, clipPath: 'inset(-.25em 100% -.25em 0)' }],
          { duration: 520, delay: fold + (5 - i) * 35, easing: AWAY, fill: 'forwards' }));
      A(date, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: fold, easing: 'ease', fill: 'forwards' });
      fold += 300;
    }

    /* ---------- beat 3: into the page ---------- */
    at(fold, () => {
      if (done) return;
      say('sclllt:gather');
      root.classList.add('landing');                 // the real SCLLLT sits in place, invisible, ready to measure
      const text = word.firstChild, range = document.createRange();
      const flights = caps.map((b, i) => {
        range.setStart(b.firstChild, 0); range.setEnd(b.firstChild, 1);
        const from = range.getBoundingClientRect(), box = b.getBoundingClientRect();
        range.setStart(text, i); range.setEnd(text, i + 1);
        const to = range.getBoundingClientRect();
        const s = to.height / Math.max(1, from.height);
        b.style.transformOrigin = `${from.left - box.left}px ${from.top - box.top}px`;
        return A(b, [{ transform: 'none' }, { transform: `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${s})` }],
          { duration: 1050, delay: i * 30, easing: GLIDE, fill: 'forwards' });
      });
      A($('.sp-veil', sp), [{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease', fill: 'forwards' });
      Promise.all(flights.map(f => f.finished)).then(() => end(false), () => end(true));
    });
  }
}

/* Home story: each line's words rise one after another when the line comes in (the timing is in site.css,
   .story-lines .sw). Only the big line is split; its small note and buttons follow as one piece. */
{
  let k;
  const wrap = (node, into) => {
    node.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { into.appendChild(document.createTextNode(part)); return; }
      const w = document.createElement('span');
      w.className = 'sw'; w.style.setProperty('--k', k++); w.textContent = part;
      into.appendChild(w);
    });
  };
  document.querySelectorAll('.story-lines > li').forEach(li => {
    k = 0;
    [...li.childNodes].forEach(n => {
      if (n.nodeType === 3) { const f = document.createDocumentFragment(); wrap(n, f); li.replaceChild(f, n); }
      else if (n.nodeType === 1 && n.classList.contains('em')) { const t = n.textContent; n.textContent = ''; wrap(document.createTextNode(t), n); }
    });
    li.style.setProperty('--words', k);
  });
}
