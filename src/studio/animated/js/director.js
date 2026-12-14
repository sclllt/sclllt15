/* SCLLLT15 Motion: the director. From a few answers (what the video is for, its shape, its length, its
   feel, a few words and photos) it writes the script: which scenes, in what order, how many bars each,
   which one is the hero that lands on the music's climax, and for every scene a background, an entrance
   and a transition that suit the feel. remix() keeps the words and draws the rest again: a different cut of
   the music, other backgrounds and moves, from the same feel. */
(function (G) {
  'use strict';
  const D = G.MOTION_DIRECTOR = {}, SCL = G.SCL, K = G.MOTION_KINETIC, A = G.MOTION_AUDIO;
  const SITE = G.SITE || {};
  const rand = seed => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
  const iso = id => ((SITE.dates || []).find(d => d.id === id) || {}).date || '';
  const shortUrl = () => String(SITE.siteUrl || 'sclllt.github.io/sclllt15').replace(/^https?:\/\//, '');
  const handle = () => '@' + String(SITE.instagram || 'sclllt.engl').replace(/^@/, '');
  const photoId = name => (SCL.PHOTOS || []).some(p => p.name === name) ? 'photo:' + name : null;

  /* ---------- the feel: music, backgrounds, moves, type, colours and the shape of the music ---------- */
  D.VIBES = {
    epic: { label: 'Epic', note: 'Trailer drums, gold swirls, a big landing', moods: ['epic', 'trailer'], bgs: ['swirl', 'galaxy', 'rays', 'stars', 'ink', 'contours', 'liquidgold'], trans: ['swirl', 'zoom', 'burn', 'star', 'liquid', 'kaleido'], heroIn: ['flash', 'zoom'],
      anims: { hook: ['stack', 'trailer', 'punch', 'zoom'], title: ['trailer', 'swirl', 'split'], date: ['trailer', 'punch'], countdown: ['punch', 'trailer'], list: ['rise', 'sweep'], photo: ['rise', 'sweep'], speaker: ['rise', 'trailer'], quote: ['words'], cta: ['punch', 'swirl'], logo: ['trailer'] },
      fontsets: ['trailer', 'modern'], themes: ['navy', 'midnight', 'ink'], arc: 'epic', look: { bloom: 0.8, grain: 0.045, vignette: 0.55, punch: 0.2 }, pace: 1 },
    uplifting: { label: 'Uplifting', note: 'Bright, hopeful, flowing silk and light', moods: ['uplifting', 'emotional'], bgs: ['silk', 'aurora', 'mesh', 'rays', 'bokeh'], trans: ['liquid', 'swirl', 'whip', 'ripple', 'push'], heroIn: ['zoom', 'swirl'],
      anims: { hook: ['punch', 'swirl', 'stack', 'wave'], title: ['swirl', 'rise', 'split'], date: ['punch', 'trailer'], countdown: ['punch'], list: ['rise', 'sweep'], photo: ['rise'], speaker: ['rise'], quote: ['words'], cta: ['punch', 'swirl'], logo: ['trailer'] },
      fontsets: ['modern', 'bold', 'editorial'], themes: ['blue', 'dusk', 'navy', 'sky'], arc: 'build', look: { bloom: 0.55, grain: 0.03, vignette: 0.3, punch: 0.25 }, pace: 1 },
    heritage: { label: 'Omani heritage', note: 'Desert strings, dunes, star patterns', moods: ['arabic'], bgs: ['dunes', 'stars', 'mosaic', 'ink', 'liquidgold', 'silk'], trans: ['star', 'burn', 'liquid', 'swirl'], heroIn: ['star', 'flash'],
      anims: { hook: ['trailer', 'rise', 'stack'], title: ['trailer', 'rise'], date: ['trailer'], countdown: ['punch'], list: ['rise', 'sweep'], photo: ['rise', 'sweep'], speaker: ['rise'], quote: ['words'], cta: ['rise', 'swirl'], logo: ['trailer'] },
      fontsets: ['editorial', 'elegant', 'classic', 'heavyserif'], themes: ['sand', 'navy', 'dusk', 'gold'], arc: 'epic', look: { bloom: 0.6, grain: 0.05, vignette: 0.45, punch: 0.3 }, pace: 1.15 },
    energetic: { label: 'Energetic', note: 'Fast cuts, punches and glitches on the beat', moods: ['energetic', 'trailer'], bgs: ['mesh', 'galaxy', 'swirl', 'stars', 'contours'], trans: ['whip', 'glitch', 'zoom', 'push', 'flash'], heroIn: ['flash', 'glitch'],
      anims: { hook: ['stack', 'punch', 'zoom'], title: ['assemble', 'punch', 'swirl', 'drop'], date: ['punch'], countdown: ['punch'], list: ['sweep', 'rise'], photo: ['sweep', 'rise'], speaker: ['rise'], quote: ['punch'], cta: ['punch', 'stack'], logo: ['trailer'] },
      fontsets: ['trailer', 'bold', 'expressive', 'grotesk'], themes: ['blue', 'ink', 'midnight', 'gold'], arc: 'drive', look: { bloom: 0.65, grain: 0.04, vignette: 0.35, punch: 0.4 }, pace: 0.7 },
    calm: { label: 'Calm and elegant', note: 'Slow ink, soft light, words that breathe', moods: ['calm', 'emotional'], bgs: ['silk', 'ink', 'aurora', 'bokeh', 'flat'], trans: ['fade', 'liquid', 'ripple'], heroIn: ['fade', 'liquid'],
      anims: { hook: ['words', 'trailer', 'wave'], title: ['trailer', 'rise', 'split'], date: ['trailer'], countdown: ['trailer'], list: ['rise'], photo: ['rise'], speaker: ['rise'], quote: ['words'], cta: ['words', 'rise'], logo: ['trailer'] },
      fontsets: ['elegant', 'classic', 'editorial'], themes: ['paper', 'ivory', 'navy', 'mist'], arc: 'calm', look: { bloom: 0.35, grain: 0.03, vignette: 0.3, punch: 0.1 }, pace: 1.4 }
  };

  /* ---------- what the video is for: the scenes it needs, most important first ---------- */
  // each scene: [type, words (en), words (ar), seconds it wants, priority (1 = always), extra]
  const P = (type, text, ar, secs, pri, x = {}) => ({ type, text, ar, secs, pri, ...x });
  const fields5 = 'English Language\nEnglish Education\nLinguistics\nLiterature\nTranslation';
  const fields5ar = 'اللغة الإنجليزية\nتعليم اللغة الإنجليزية\nاللسانيات\nالأدب\nالترجمة';
  D.PURPOSES = {
    cfp: { label: 'Call for papers', note: 'Invite abstracts, with the fields and the deadline', icon: '✦', scenes: () => [
      P('hook', { line: 'Your research deserves *a stage*.' }, { line: 'بحثك يستحق *منصة*.' }, 3, 2),
      P('title', { kicker: 'Call for papers', title: 'SCLLLT*15*', sub: SITE.fullName || '' }, { kicker: 'دعوة لتقديم الأوراق', title: 'SCLLLT*15*', sub: 'المؤتمر الطلابي الخامس عشر للغة واللسانيات والأدب والترجمة' }, 4.5, 1),
      P('list', { kicker: 'Five fields', items: fields5 }, { kicker: 'خمسة مجالات', items: fields5ar }, 6, 3),
      P('date', { label: 'Abstracts close', date: iso('deadline'), note: '250 words, in English' }, { label: 'آخر موعد للملخصات', date: iso('deadline'), note: '٢٥٠ كلمة باللغة الإنجليزية' }, 4, 1, { hero: true }),
      P('cta', { line: 'Send your *abstract*', detail: 'Undergraduate and postgraduate students welcome', link: shortUrl() }, { line: 'أرسل *ملخصك*', detail: 'لطلبة البكالوريوس والدراسات العليا', link: shortUrl() }, 5, 1)] },
    deadline: { label: 'Last call', note: 'A firm reminder before abstracts close', icon: '⧗', scenes: () => [
      P('hook', { line: 'Last *call*.' }, { line: 'الفرصة *الأخيرة*.' }, 2.5, 1),
      P('countdown', { label: 'Abstracts close in', date: iso('deadline') }, { label: 'تُغلق الملخصات بعد', date: iso('deadline') }, 4.5, 1, { hero: true }),
      P('date', { label: 'The deadline', date: iso('deadline'), note: 'Before midnight, Muscat time' }, { label: 'الموعد النهائي', date: iso('deadline'), note: 'قبل منتصف الليل بتوقيت مسقط' }, 4, 2),
      P('cta', { line: 'Send it *today*', detail: '250 words, in English', link: shortUrl() }, { line: 'أرسله *اليوم*', detail: '٢٥٠ كلمة باللغة الإنجليزية', link: shortUrl() }, 4.5, 1)] },
    countdown: { label: 'Days to go', note: 'Count down to the conference day', icon: '◷', scenes: () => [
      P('hook', { line: 'The countdown is *on*.' }, { line: 'بدأ *العد التنازلي*.' }, 2.5, 2),
      P('countdown', { label: 'SCLLLT15 is in', date: iso('conference') }, { label: 'المؤتمر بعد', date: iso('conference') }, 5, 1, { hero: true }),
      P('title', { kicker: SCL.fmtDate(iso('conference'), 'wd'), title: 'SCLLLT*15*', sub: `${SITE.college || 'College of Arts & Social Sciences'}, SQU` }, { kicker: SCL.fmtDate(iso('conference'), 'ar'), title: 'SCLLLT*15*', sub: 'كلية الآداب والعلوم الاجتماعية، جامعة السلطان قابوس' }, 4, 2),
      P('cta', { line: 'Save the *date*', detail: SCL.fmtDate(iso('conference'), 'wd'), link: handle() }, { line: 'احفظ *الموعد*', detail: SCL.fmtDate(iso('conference'), 'ar'), link: handle() }, 4.5, 1)] },
    speaker: { label: 'Speaker announcement', note: 'Announce a keynote, with their photo', icon: '◉', needsPhoto: true, scenes: () => [
      P('hook', { line: 'Announcing our *keynote*.' }, { line: 'نعلن عن *المتحدث الرئيس*.' }, 3, 1),
      P('speaker', { kicker: 'Keynote speaker', name: 'Speaker name', role: 'Their university', talk: 'The title of their talk' }, { kicker: 'المتحدث الرئيس', name: 'اسم المتحدث', role: 'الجامعة', talk: 'عنوان المحاضرة' }, 6, 1, { hero: true, photo: true }),
      P('date', { label: 'Conference day', date: iso('conference'), note: `${SITE.college || 'College of Arts & Social Sciences'}, SQU` }, { label: 'يوم المؤتمر', date: iso('conference'), note: 'كلية الآداب والعلوم الاجتماعية' }, 4, 2),
      P('cta', { line: 'Join *us*', detail: SITE.fullName || '', link: handle() }, { line: '*انضم* إلينا', detail: 'SCLLLT15', link: handle() }, 4.5, 1)] },
    presenter: { label: "I'm presenting", note: 'For presenters to share their talk', icon: '✎', needsPhoto: true, scenes: () => [
      P('hook', { line: "I'm *presenting*." }, { line: 'سأقدّم *بحثي*.' }, 2.5, 1),
      P('speaker', { kicker: 'At SCLLLT15', name: 'Your name', role: 'Your programme', talk: 'Your talk title' }, { kicker: 'في SCLLLT15', name: 'اسمك', role: 'تخصصك', talk: 'عنوان بحثك' }, 6, 1, { hero: true, photo: true }),
      P('date', { label: 'Come and listen', date: iso('conference'), note: 'College of Arts & Social Sciences, SQU' }, { label: 'تعال واستمع', date: iso('conference'), note: 'كلية الآداب والعلوم الاجتماعية' }, 4, 2),
      P('cta', { line: 'See you *there*', detail: SITE.fullName || '', link: handle() }, { line: 'نراك *هناك*', detail: 'SCLLLT15', link: handle() }, 4, 1)] },
    welcome: { label: 'Welcome to Oman', note: 'Forts, palms and the sea, for guests from abroad', icon: '☼', scenes: () => [
      P('title', { kicker: 'Welcome', title: 'Welcome to *Muscat*.', sub: 'SCLLLT15 · Sultan Qaboos University' }, { kicker: 'أهلًا بكم', title: 'أهلًا بكم في *مسقط*.', sub: 'SCLLLT15 · جامعة السلطان قابوس' }, 4, 1),
      P('photo', { kicker: 'Nakhl', caption: 'Palms and *falaj*.' }, { kicker: 'نخل', caption: 'نخيل *وأفلاج*.' }, 3.2, 2, { photo: photoId('palm-grove') }),
      P('photo', { kicker: 'Sur', caption: 'Dhows and the *sea*.' }, { kicker: 'صور', caption: 'سفن *وبحر*.' }, 3.2, 3, { photo: photoId('sur-dhow') }),
      P('photo', { kicker: 'Nizwa', caption: 'Forts that *stood*.' }, { kicker: 'نزوى', caption: 'قلاع *صامدة*.' }, 3.2, 3, { photo: photoId('nizwa-fort') }),
      P('logo', { title: 'SCLLLT*15*', sub: SITE.tagline || 'Where ideas become language.' }, { title: 'SCLLLT*15*', sub: 'حيث تصبح الأفكار لغة' }, 4.5, 1, { hero: true }),
      P('date', { label: 'See you on', date: iso('conference'), note: 'Muscat, Oman' }, { label: 'نلقاكم في', date: iso('conference'), note: 'مسقط، عُمان' }, 4, 1)] },
    recap: { label: 'Photo recap', note: 'Your photos from the day, cut to the beat', icon: '▦', needsPhoto: true, scenes: () => [
      P('hook', { line: 'What a *day*.' }, { line: 'يا له من *يوم*.' }, 2.5, 2),
      P('photo', { kicker: SCL.fmtDate(iso('conference'), 'short'), caption: 'Talks and *posters*.' }, { kicker: '', caption: 'محاضرات *وملصقات*.' }, 2.8, 1, { photo: photoId('squ-omani-studies') }),
      P('photo', { kicker: '', caption: 'Ideas, *out loud*.' }, { kicker: '', caption: 'أفكار *بصوت عالٍ*.' }, 2.8, 2, { photo: photoId('grand-mosque-dome') }),
      P('photo', { kicker: '', caption: 'One *conversation*.' }, { kicker: '', caption: 'حوار *واحد*.' }, 2.8, 3, { photo: photoId('muttrah-corniche') }),
      P('logo', { title: 'SCLLLT*15*', sub: 'Thank you for coming.' }, { title: 'SCLLLT*15*', sub: 'شكرًا لحضوركم' }, 4.5, 1, { hero: true }),
      P('cta', { line: 'Until next *year*.', detail: SITE.hashtag || '#SCLLLT15', link: handle() }, { line: 'إلى *العام القادم*.', detail: SITE.hashtag || '#SCLLLT15', link: handle() }, 4, 2)] },
    thanks: { label: 'Thank you', note: 'For presenters, volunteers and guests', icon: '♡', scenes: () => [
      P('hook', { line: 'Thank *you*.' }, { line: '*شكرًا* لكم.' }, 2.5, 1),
      P('list', { kicker: 'To everyone who', items: 'presented\nvolunteered\nasked a question\ncame to listen' }, { kicker: 'لكل من', items: 'قدّم\nتطوّع\nسأل\nحضر واستمع' }, 6, 1),
      P('logo', { title: 'SCLLLT*15*', sub: SITE.tagline || 'Where ideas become language.' }, { title: 'SCLLLT*15*', sub: 'حيث تصبح الأفكار لغة' }, 4.5, 1, { hero: true }),
      P('cta', { line: 'Until next *year*.', detail: SITE.hashtag || '#SCLLLT15', link: handle() }, { line: 'إلى *العام القادم*.', detail: SITE.hashtag || '#SCLLLT15', link: handle() }, 4, 2)] },
    promo: { label: 'Save the date', note: 'The conference in one strong teaser', icon: '★', scenes: () => [
      P('hook', { line: 'Where ideas become *language*.' }, { line: 'حيث تصبح الأفكار *لغة*.' }, 3, 2),
      P('photo', { kicker: 'Sultan Qaboos University', caption: 'One day of *student research*.' }, { kicker: 'جامعة السلطان قابوس', caption: 'يوم من *البحث الطلابي*.' }, 3.5, 3, { photo: photoId('squ-omani-studies') }),
      P('logo', { title: 'SCLLLT*15*', sub: SITE.fullName || '' }, { title: 'SCLLLT*15*', sub: 'المؤتمر الطلابي الخامس عشر' }, 4.5, 1, { hero: true }),
      P('date', { label: 'Save the date', date: iso('conference'), note: 'College of Arts & Social Sciences, SQU' }, { label: 'احفظ الموعد', date: iso('conference'), note: 'كلية الآداب والعلوم الاجتماعية' }, 4, 1),
      P('cta', { line: 'Be *there*.', detail: 'Abstracts close ' + SCL.fmtDate(iso('deadline'), 'short'), link: shortUrl() }, { line: '*كن* هناك.', detail: 'آخر موعد للملخصات ' + SCL.fmtDate(iso('deadline'), 'arShort'), link: shortUrl() }, 4, 2)] },
    custom: { label: 'Something else', note: 'Your own lines, one scene each', icon: '✚', custom: true, scenes: () => [] }
  };

  D.LENGTHS = [[15, '15 s'], [30, '30 s'], [45, '45 s'], [60, '60 s']];

  /* the scenes for a custom video: each line a scene; the first big, the last a call to action, the mark at the climax */
  function customScenes(lines, lang) {
    const ls = lines.map(s => s.trim()).filter(Boolean).slice(0, 9);
    if (!ls.length) ls.push(lang === 'ar' ? 'اكتب *سطورك* هنا' : 'Your *words* here');
    const out = ls.map((l, i) => P(i === 0 || l.split(/\s+/).length <= 5 ? 'hook' : 'title', i === 0 || l.split(/\s+/).length <= 5 ? { line: l } : { kicker: '', title: l, sub: '' }, null, Math.min(5, 2 + l.split(/\s+/).length * 0.35), i === 0 || i === ls.length - 1 ? 1 : 2));
    out.splice(Math.max(1, Math.ceil(out.length * 0.6)), 0, P('logo', { title: 'SCLLLT*15*', sub: SITE.tagline || '' }, { title: 'SCLLLT*15*', sub: 'حيث تصبح الأفكار لغة' }, 4, 1, { hero: true }));
    return out;
  }

  /* ---------- writing the script ---------- */
  // a: { purpose, fmt, lang, seconds, vibe, lines (custom), photos: [ids], seed, trackId }
  D.script = function (a, bar = 2, tail = 0) {
    const V = D.VIBES[a.vibe] || D.VIBES.epic, r = rand(a.seed || 1);
    const Pu = D.PURPOSES[a.purpose] || D.PURPOSES.cfp;
    let roles = Pu.custom ? customScenes(a.lines || [], a.lang) : Pu.scenes();
    // the words and photos the person gave in the wizard, scene by scene
    roles.forEach((ro, i) => {
      const t = a.texts && a.texts[i]; if (t) { if ((a.lang || 'en') === 'ar' && ro.ar) ro.ar = { ...ro.ar, ...t }; else ro.text = { ...ro.text, ...t }; }
      if (a.rolePhotos && a.rolePhotos[i]) ro.photo = a.rolePhotos[i];
    });
    if (a.drop && a.drop.length) roles = roles.filter((_, i) => !a.drop.includes(i));
    // more photos (a recap): into the photo scenes still without one, then as more scenes
    const photos = (a.photos || []).slice(); let pi = 0;
    roles.forEach((ro, i) => { if ((ro.type === 'photo' || ro.photo === true) && photos[pi] && !(a.rolePhotos && a.rolePhotos[i]) && (a.purpose === 'recap' || typeof ro.photo !== 'string')) ro.photo = photos[pi++]; });
    // a recap with more photos than scenes: more photo scenes
    if (a.purpose === 'recap') while (photos[pi]) { const at = roles.findIndex(x => x.type === 'logo'); roles.splice(at, 0, P('photo', { kicker: '', caption: '' }, { kicker: '', caption: '' }, 2.4, 2, { photo: photos[pi++] })); }
    // fit the length: keep the scenes that matter most until the time is used
    const T = a.seconds || 30, pace = V.pace;
    let keep = roles.map((ro, i) => ({ ...ro, i }));
    const want = list => list.reduce((s, x) => s + x.secs * pace, 0);
    for (let pri = 4; pri > 1 && want(keep) > T * 1.12; pri--) keep = keep.filter(x => x.pri < pri || want(keep) <= T * 1.12 ? true : (x.pri < pri));
    while (want(keep) > T * 1.25 && keep.some(x => x.pri > 1)) { const worst = keep.reduce((w, x) => x.pri > (w ? w.pri : 0) ? x : w, null); keep = keep.filter(x => x !== worst); }
    // bars for each scene, in proportion, whole bars (pairs of bars when bars are short), summing to the length
    const totalBars = Math.max(keep.length, Math.round(Math.max(bar, T - tail * 0.8) / bar)), unit = bar < 2.4 ? 2 : 1;
    const raw = keep.map(x => x.secs * pace), sum = raw.reduce((s, v) => s + v, 0);
    let bars = raw.map(v => Math.max(unit, Math.round((v / sum) * totalBars / unit) * unit));
    let diff = totalBars - bars.reduce((s, v) => s + v, 0), guard = 0;
    while (diff !== 0 && guard++ < 200) { const i = diff > 0 ? bars.indexOf(Math.min(...bars)) : bars.indexOf(Math.max(...bars)); if (diff < 0 && bars[i] <= unit) break; bars[i] += diff > 0 ? unit : -unit; diff += diff > 0 ? -unit : unit; if (Math.abs(diff) < unit) break; }
    const lang = a.lang || 'en';
    const scenes = keep.map((x, i) => {
      const text = lang === 'ar' && x.ar ? { ...x.ar } : { ...x.text };
      const sc = { id: 's' + Math.random().toString(36).slice(2, 9), type: x.type, text, bars: bars[i], dur: +(bars[i] * bar).toFixed(2), hero: !!x.hero, photo: typeof x.photo === 'string' ? x.photo : null, seed: 1 + Math.floor(r() * 997) };
      return sc;
    });
    if (!scenes.some(s => s.hero)) { const m = scenes[Math.min(scenes.length - 1, Math.ceil(scenes.length * 0.6))]; if (m) m.hero = true; }
    // the hero should not open the video: the music needs a bar or two to rise to it
    const hi = scenes.findIndex(s => s.hero); if (hi === 0 && scenes.length > 1) { scenes[0].hero = false; scenes[1].hero = true; }
    const project = { v: 2, fmt: a.fmt || 'story', lang, purpose: a.purpose, vibe: a.vibe, theme: a.theme || pick(r, V.themes), fontset: a.fontset || pick(r, V.fontsets), brand: true,
      look: { ...V.look }, music: { kind: a.trackId === 'none' ? 'none' : 'library', trackId: a.trackId && a.trackId !== 'none' ? a.trackId : null, seed: a.seed || 1, arc: V.arc, volume: 0.9, sfx: 0.7, sync: true, react: 0.6 }, scenes, seed: a.seed || 1 };
    D.dress(project, a.seed || 1);
    return project;
  };

  /* ---------- the look of every scene, drawn from the feel: backgrounds, entrances, transitions ---------- */
  D.dress = function (project, seed, keepLocked = true) {
    const V = D.VIBES[project.vibe] || D.VIBES.epic, r = rand(seed * 7 + 3);
    const bgs = shuffle(V.bgs, r); let bi = 0, lastT = '';
    project.scenes.forEach((s, i) => {
      if (keepLocked && s.locked) return;
      if (s.type === 'layout') return;
      s.bg = { kind: s.type === 'photo' ? 'photo' : bgs[bi++ % bgs.length], seed: 1 + Math.floor(r() * 97), tone: s.type === 'photo' && project.vibe === 'heritage' ? 1 : 0 };
      s.anim = pick(r, V.anims[s.type] || ['rise']);
      const next = project.scenes[i + 1];
      let t = next && next.hero ? pick(r, V.heroIn) : pick(r, V.trans.filter(x => x !== lastT));
      if (next && next.type === 'cta' && !next.hero) t = pick(r, ['burn', 'liquid', 'swirl'].filter(x => V.trans.includes(x)).concat(V.trans[0]));
      s.trans = { kind: next ? t : 'fade', dir: r() > 0.5 ? 1 : -1 }; lastT = t;
      s.seed = 1 + Math.floor(r() * 997); K.touch(s);
    });
    return project;
  };
  function shuffle(a, r) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

  /* a different take: new music cut, new looks; the words, the scenes and the track stay */
  D.remix = function (project) {
    const seed = 1 + Math.floor(Math.random() * 99999);
    project.seed = seed; project.music = { ...project.music, seed };
    D.dress(project, seed);
    return project;
  };

  /* the bars each scene lasts, refitted to a new bar length (a new track) keeping their seconds */
  D.refit = function (project, bar) {
    for (const s of project.scenes) { const secs = s.dur || (s.bars || 1) * 2; s.bars = Math.max(1, Math.round(secs / bar)); s.dur = +(s.bars * bar).toFixed(2); }
  };

  /* a track for a feel, from the library (the same seed picks the same track) */
  D.trackFor = async function (vibe, seed) {
    const cat = await A.catalog(), V = D.VIBES[vibe] || D.VIBES.epic, r = rand(seed * 13 + 1);
    const pool = cat.tracks.filter(t => V.moods.includes(t.mood)); const list = pool.length ? pool : cat.tracks;
    // the first mood is the feel itself; prefer it two times in three
    const first = list.filter(t => t.mood === V.moods[0]);
    return (first.length && r() < 0.67 ? pick(r, first) : pick(r, list) || {}).id || null;
  };

  /* the best track for this very video: every candidate is remixed to the scenes and scored on whether it
     reaches its own ending, how big its climax bar is, how close it lands to the length, how few joins it
     needs and whether its tempo suits the purpose. o.not: a track to avoid (for "pick another"). */
  const TEMPO = { deadline: [112, 160], countdown: [100, 150], recap: [100, 150], promo: [90, 150], cfp: [85, 150], thanks: [60, 110], welcome: [70, 130] };
  D.autoTrack = async function (project, o = {}) {
    const cat = await A.catalog(), V = D.VIBES[project.vibe] || D.VIBES.epic, r = rand((o.seed || project.seed || 1) * 31 + 7);
    let pool = cat.tracks.filter(t => V.moods.includes(t.mood) && t.id !== o.not); if (!pool.length) pool = cat.tracks.filter(t => t.id !== o.not);
    const secs = project.scenes.map(s => s.dur || (s.bars || 1) * 2), T = secs.reduce((a, b) => a + b, 0);
    const heroAt = (() => { let a = 0; for (const [i, s] of project.scenes.entries()) { if (s.hero) return a / Math.max(1, T); a += secs[i]; } return null; })();
    const [lo, hi] = TEMPO[project.purpose] || [60, 170];
    let best = null, bestS = -1e9;
    await Promise.all(pool.map(async t => {
      try {
        const m = await A.map(t.id), bar = A.barLen(m), end = A.ending(m), total = Math.max(2, Math.round(Math.max(bar, T - end.tail * 0.8) / bar));
        const hit = heroAt != null ? Math.max(1, Math.round(total * heroAt)) : null, endBars = hit != null ? Math.max(1, Math.min(4, total - hit - 1)) : 4;
        const body = Math.max(1, total - A.ending(m, endBars).bars), arr = A.arrange(m, null, { bars: body, endBars, hit: hit != null && hit < body ? hit : null, arc: V.arc, seed: o.seed || 1 });
        const hb = arr.climaxBar != null ? arr.bars[arr.climaxBar] : null;
        let s = (arr.fadeEnd ? 0 : 3) + (hb ? hb.e * 1.5 + Math.max(0, hb.lift) * 2.5 : 0) - Math.abs(arr.total - T) / T * 5 - arr.joins.length * 0.12;
        const bpm = m.bpm || 110; if (bpm < lo) s -= (lo - bpm) / 15; if (bpm > hi) s -= (bpm - hi) / 15;
        if (t.mood === V.moods[0]) s += 0.6;
        s += r() * 0.9; // a little chance, so two videos do not always get the same track
        if (s > bestS) { bestS = s; best = t.id; }
      } catch (e) { }
    }));
    return best || (pool[0] && pool[0].id) || null;
  };

  /* ---------- music: the remix for a project, its mix, and what the picture reacts to ---------- */
  // returns { track, arr, plan, mix, env, intensity }
  D.music = async function (project, getTrack) {
    const mu = project.music || {}, RN = G.MOTION_RENDER;
    let track = null;
    if (mu.kind !== 'none') { try { track = await getTrack(mu); } catch (e) { console.warn(e); track = null; } }
    let arr = null;
    if (track && track.map && track.map.nb) {
      const totalBars = project.scenes.reduce((s, x) => s + Math.max(1, Math.round(x.bars || 1)), 0);
      let hit = null, b = 0; for (const s of project.scenes) { if (s.hero) { hit = b; break; } b += Math.max(1, Math.round(s.bars || 1)); }
      // the track's own ending takes the last bars; on a short video it gives way, so the climax comes before it
      const endBars = hit != null ? Math.max(1, Math.min(4, totalBars - hit - 1)) : 4;
      const end = A.ending(track.map, endBars), body = Math.max(1, totalBars - end.bars);
      arr = A.arrange(track.map, null, { bars: body, endBars, hit: hit != null && hit > 0 && hit < body ? hit : null, arc: mu.arc || 'epic', seed: mu.seed || 1 });
    }
    if (!arr) arr = grid(project);
    const plan = RN.plan(project, arr.virtual ? null : arr);
    const cues = mu.sfx > 0 ? RN.cues(project, plan) : [];
    const mix = await A.render(track && !arr.virtual ? track : null, arr.virtual ? null : arr, { cues, volume: mu.volume ?? 0.9, sfxVolume: mu.sfx ?? 0.7, climax: plan.items.some(i => i.scene.hero), seconds: plan.total });
    const env = A.envelope(mix, plan.total), intensity = arr.virtual ? A.intensity(null, plan.total).fill(0.55) : A.intensity(arr, plan.total);
    return { track, arr, plan, mix, env, intensity };
  };
  /* no music: a steady clock (120 a minute) so the words still land on a beat */
  function grid(project) { const beat = 0.5; return { virtual: true, beat, bars: [], beats: [] }; }
})(window);
