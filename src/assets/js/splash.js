/* Home page: the opening splash.
   Full (a first visit in this tab, about 4.6 s):
     1. the SQU crest rises inside a gold ring that draws itself round it; the university's name, in Arabic
        and English, and the department come up underneath;
     2. the crest lifts away, and S C L L L T rise one by one, each opening into its word (Student, Conference,
        Language, Linguistics, Literature, Translation), while the home scene's letters swirl in three arms;
     3. the words fold back into the six capitals, which close up into SCLLLT, 15 arrives beside them, and the
        date comes up;
     4. the whole splash lifts away like a curtain, the page's own heading rises, and the letters gather into
        the mark (hero.js, on sclllt:gather).
   Short (a later visit, about 1.9 s): only steps 3 and 4. Calm (?splash=1 with reduced motion): a fade.
   Skip with the button, a click or tap anywhere, Escape, Enter, Space, or the mouse wheel.
   The small script under the splash in pages/index.html decides whether it plays at all. Times are in ms. */
const root = document.documentElement;
const sp = document.getElementById('splash');

if (sp && root.classList.contains('splashing')) {
  const fonts = document.fonts && document.fonts.load
    ? Promise.race([document.fonts.load('700 80px "Open Sans"', 'SCLLLT15'), new Promise(r => setTimeout(r, 700))]).catch(() => {})
    : Promise.resolve();
  fonts.then(run);
}

function run() {
  const $ = q => sp.querySelector(q), $$ = q => [...sp.querySelectorAll(q)];
  const short = root.classList.contains('splash-short'), calm = root.classList.contains('splash-calm');
  const EASE = 'cubic-bezier(.16,1,.3,1)', AWAY = 'cubic-bezier(.55,0,.75,.2)', CURTAIN = 'cubic-bezier(.76,0,.24,1)';
  const anims = [], timers = [];
  let finished = false, lifting = false;
  const A = (el, kf, o) => { if (!el || !el.animate) return null; const a = el.animate(kf, Object.assign({ fill: 'both', easing: EASE }, o)); anims.push(a); return a; };
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  const say = name => dispatchEvent(new Event(name));

  const crest = $('.sp-crest'), ring = $('.sp-ring circle'), uni = $('.sp-uni'), uniLines = $$('.sp-uni p');
  const caps = $$('.sp-acro b'), words = $$('.sp-acro span'), acro = $('.sp-acro');
  const name = $('.sp-name'), date = $('.sp-date'), bar = $('.sp-progress i');

  if (typeof sp.animate !== 'function') return finish();

  const total = calm ? 1800 : short ? 1300 : 3900;   // when the curtain starts to lift
  A(bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: total, easing: 'linear' });

  if (calm) {
    A(name, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 100, easing: 'ease' });
    A(date, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 300, easing: 'ease' });
  } else {
    let t = 0;
    if (!short) {
      // 1. the crest and the university
      A(crest, [{ opacity: 0, transform: 'translateY(16px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 150 });
      A(ring, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1100, delay: 250, easing: 'cubic-bezier(.65,0,.35,1)' });
      uniLines.forEach((p, i) => A(p, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 520 + i * 120 }));
      A(uni, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-26px)' }], { duration: 450, delay: 1450, easing: AWAY, fill: 'forwards' });
      at(1100, () => say('sclllt:swirl'));
      // 2. the six capitals, each opening into its word
      caps.forEach((b, i) => A(b, [{ opacity: 0, transform: 'translateY(.4em)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 1700 + i * 90 }));
      words.forEach((s, i) => A(s, [{ opacity: 0, clipPath: 'inset(-.3em 100% -.3em 0)' }, { opacity: 1, clipPath: 'inset(-.3em 0 -.3em 0)' }], { duration: 650, delay: 1950 + i * 90 }));
      // 3. the words fold away and the list makes way for the name
      words.forEach((s, i) => A(s, [{ opacity: 1, clipPath: 'inset(-.3em 0 -.3em 0)' }, { opacity: 0, clipPath: 'inset(-.3em 100% -.3em 0)' }], { duration: 380, delay: 2900 + (5 - i) * 40, easing: AWAY, fill: 'forwards' }));
      A(acro, [{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'scale(.92)', filter: 'blur(4px)' }], { duration: 420, delay: 3150, easing: AWAY, fill: 'forwards' });
      t = 3150;
    }
    // the name closes up from wide spacing, 15 arrives, then the date
    A(name, [{ opacity: 0, letterSpacing: '.32em', transform: 'scale(.96)' }, { opacity: 1, letterSpacing: '-.02em', transform: 'none' }], { duration: 900, delay: t + 80 });
    A($('.sp-15'), [{ opacity: 0, transform: 'translateX(-.25em)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: t + 420 });
    A(date, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: t + 380 });
  }
  at(total, lift);

  // 4. the curtain lifts: the page's heading rises underneath and the letters gather into the mark
  function lift() {
    if (lifting) return;
    lifting = true;
    timers.forEach(clearTimeout);
    say('sclllt:gather');
    sp.classList.add('lift');
    root.classList.remove('splashing', 'splash-short', 'splash-calm');
    const out = calm
      ? A(sp, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease' })
      : A(sp, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 900, easing: CURTAIN });
    A($('.sp-inner'), [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60px)', opacity: 0 }], { duration: 700, easing: AWAY });
    if (out) out.onfinish = finish; else finish();
  }
  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    root.classList.remove('splashing', 'splash-short', 'splash-calm');
    say('sclllt:gather');
    sp.remove();
    anims.length = 0;
    removeEventListener('keydown', key); removeEventListener('wheel', skip);
  }
  // skipping goes straight to the curtain
  function skip() { lift(); }
  function key(e) { if (['Escape', 'Enter', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); lift(); } }
  sp.addEventListener('click', skip);
  addEventListener('keydown', key);
  addEventListener('wheel', skip, { passive: true });
  setTimeout(() => { if (!lifting) lift(); setTimeout(finish, 1500); }, 7000);   // whatever happens, the page comes back
}
