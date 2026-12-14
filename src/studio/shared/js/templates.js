/* SCLLLT15 Studio: themes, type pairings, sizes, content fields and the layouts.
   A layout is a function that places elements for any page size; the same layout gives a poster,
   a post, a story or a banner. SCL.build(state) turns a saved state into a drawable design. */
(function (G) {
  'use strict';
  const SCL = G.SCL = G.SCL || {};
  const SITE = G.SITE || {};

  /* ---------- colour themes ----------
     bg page, bg2 panels, ink text, ink2 quiet text, acc SQU gold, line hairlines, pale light tone,
     m1-m3 the mark's three shapes, a1-a4 artwork (a4 the accent). */
  const T = (id, name, o) => ({ id, name, ...o });
  SCL.THEMES = [
    T('navy', 'Navy & gold', { dark: 1, bg: '#0B2232', bg2: '#12324A', ink: '#F1F6FA', ink2: '#A9C3D6', acc: '#C9A227', line: '#2C4C66', pale: '#DCEAF5', m1: '#90BEDF', m2: '#3E7EAA', m3: '#F1F6FA', a1: '#3E7EAA', a2: '#90BEDF', a3: '#19435B', a4: '#C9A227' }),
    T('paper', 'Paper', { bg: '#F3F7FA', bg2: '#FFFFFF', ink: '#0B2232', ink2: '#43606F', acc: '#B8901A', line: '#C9DAE7', pale: '#FFFFFF', m1: '#90BEDF', m2: '#3E7EAA', m3: '#19435B', a1: '#90BEDF', a2: '#3E7EAA', a3: '#DCEAF5', a4: '#C9A227' }),
    T('white', 'White', { bg: '#FFFFFF', bg2: '#F3F7FA', ink: '#10293A', ink2: '#4B6676', acc: '#B8901A', line: '#D3E1EC', pale: '#FFFFFF', m1: '#90BEDF', m2: '#3E7EAA', m3: '#19435B', a1: '#B9D3E8', a2: '#3E7EAA', a3: '#E7F0F7', a4: '#C9A227' }),
    T('midnight', 'Midnight', { dark: 1, bg: '#07192A', bg2: '#0E2A3B', ink: '#E6F0F7', ink2: '#8FB0C7', acc: '#E0B83A', line: '#1E3B52', pale: '#CFE2F0', m1: '#90BEDF', m2: '#2C6994', m3: '#E0B83A', a1: '#19435B', a2: '#2C6994', a3: '#0E2A3B', a4: '#E0B83A' }),
    T('blue', 'Conference blue', { dark: 1, bg: '#2C6994', bg2: '#3E7EAA', ink: '#FFFFFF', ink2: '#D2E5F3', acc: '#F0CB4E', line: '#5B95C0', pale: '#FFFFFF', m1: '#90BEDF', m2: '#0B2232', m3: '#FFFFFF', a1: '#5B95C0', a2: '#90BEDF', a3: '#19435B', a4: '#F0CB4E' }),
    T('sky', 'Sky', { bg: '#90BEDF', bg2: '#B3D3EA', ink: '#0B2232', ink2: '#19435B', acc: '#0B2232', line: '#6FA6CF', pale: '#F3F7FA', m1: '#F3F7FA', m2: '#3E7EAA', m3: '#0B2232', a1: '#6FA6CF', a2: '#DCEAF5', a3: '#3E7EAA', a4: '#C9A227' }),
    T('mist', 'Mist', { bg: '#DCEAF5', bg2: '#F3F7FA', ink: '#0B2232', ink2: '#3A5A6E', acc: '#9A7814', line: '#B9CFE0', pale: '#FFFFFF', m1: '#90BEDF', m2: '#3E7EAA', m3: '#0B2232', a1: '#B9D3E8', a2: '#3E7EAA', a3: '#F3F7FA', a4: '#C9A227' }),
    T('dusk', 'Dusk', { dark: 1, bg: '#19435B', bg2: '#21516C', ink: '#F3F7FA', ink2: '#B5CEDF', acc: '#D9B13C', line: '#386682', pale: '#DCEAF5', m1: '#90BEDF', m2: '#0B2232', m3: '#D9B13C', a1: '#3E7EAA', a2: '#90BEDF', a3: '#0B2232', a4: '#D9B13C' }),
    T('gold', 'SQU gold', { bg: '#C9A227', bg2: '#D6B444', ink: '#0B2232', ink2: '#2E3A2C', acc: '#0B2232', line: '#A98614', pale: '#FFF6D8', m1: '#FFF6D8', m2: '#19435B', m3: '#0B2232', a1: '#B38F1C', a2: '#E2C45E', a3: '#19435B', a4: '#0B2232' }),
    T('sand', 'Sand', { bg: '#EEE5D3', bg2: '#F7F1E6', ink: '#1A2A35', ink2: '#5E5442', acc: '#A8801A', line: '#D6C9AE', pale: '#FFFDF7', m1: '#C9B48C', m2: '#3E7EAA', m3: '#19435B', a1: '#D9C9A6', a2: '#19435B', a3: '#C2AD84', a4: '#C9A227' }),
    T('ink', 'Ink', { dark: 1, bg: '#121519', bg2: '#1C2026', ink: '#F4F1EA', ink2: '#A9A69E', acc: '#C9A227', line: '#30353C', pale: '#F4F1EA', m1: '#F4F1EA', m2: '#7B8088', m3: '#C9A227', a1: '#3A3F46', a2: '#6B7078', a3: '#24282E', a4: '#C9A227' }),
    T('ivory', 'Ivory', { bg: '#F6F2EA', bg2: '#FFFFFF', ink: '#15181B', ink2: '#5B5850', acc: '#A07E16', line: '#DDD6C8', pale: '#FFFFFF', m1: '#C8C1B2', m2: '#6E6A60', m3: '#15181B', a1: '#DCD5C6', a2: '#15181B', a3: '#C4BCAC', a4: '#C9A227' })
  ];
  SCL.themeById = id => SCL.THEMES.find(t => t.id === id) || SCL.THEMES[0];

  /* ---------- type pairings ---------- head, body, accent (italic for *words*), ar (Arabic), label */
  const P = (id, name, o) => ({ id, name, label: 'readex', labelWt: 500, ar: 'readex', ...o });
  SCL.PAIRS = [
    P('house', 'House: Readex + Source Serif', { head: 'readex', headWt: 500, headLs: -22, body: 'serif', bodyWt: 400, accent: 'serif' }),
    P('literary', 'Literary: Fraunces', { head: 'fraunces', headWt: 400, headLs: -18, body: 'serif', bodyWt: 400, accent: 'fraunces', ar: 'amiri' }),
    P('modern', 'Modern serif: Instrument', { head: 'instrument', headWt: 400, headLs: -10, body: 'readex', bodyWt: 300, accent: 'instrument', ar: 'readex' }),
    P('classic', 'Classic: Cormorant', { head: 'cormorant', headWt: 500, headLs: -8, body: 'cormorant', bodyWt: 500, accent: 'cormorant', ar: 'amiri' }),
    P('wide', 'Wide display: Unbounded', { head: 'unbounded', headWt: 600, headLs: -30, body: 'readex', bodyWt: 300, accent: 'fraunces', ar: 'kufi' }),
    P('poster', 'Poster: Anton', { head: 'anton', headWt: 400, headLs: 0, headUpper: true, body: 'readex', bodyWt: 400, accent: 'instrument', ar: 'lalezar' }),
    P('grotesk', 'Grotesk: Space Grotesk', { head: 'grotesk', headWt: 600, headLs: -35, body: 'grotesk', bodyWt: 400, accent: 'serif', label: 'mono', labelWt: 500, ar: 'plexar' }),
    P('bricolage', 'Expressive: Bricolage', { head: 'bricolage', headWt: 700, headLs: -35, body: 'readex', bodyWt: 300, accent: 'fraunces', ar: 'readex' }),
    P('narrow', 'Condensed: Bricolage Narrow', { head: 'bricolageN', headWt: 800, headLs: -10, headUpper: true, body: 'gsans', bodyWt: 400, accent: 'cormorant', ar: 'kufi' }),
    P('syne', 'Art school: Syne', { head: 'syne', headWt: 700, headLs: -25, body: 'readex', bodyWt: 300, accent: 'instrument', ar: 'messiri' }),
    P('gsans', 'Clean: Google Sans', { head: 'gsans', headWt: 700, headLs: -28, body: 'gsans', bodyWt: 400, accent: 'serif', ar: 'plexar' }),
    P('calligraphic', 'Calligraphic: Fraunces + Ruqaa', { head: 'fraunces', headWt: 300, headLs: -20, body: 'serif', bodyWt: 400, accent: 'fraunces', ar: 'ruqaa' })
  ];
  SCL.pairById = id => SCL.PAIRS.find(t => t.id === id) || SCL.PAIRS[0];
  SCL.AR_FONTS = ['readex', 'amiri', 'ruqaa', 'kufi', 'messiri', 'plexar', 'lalezar'];

  /* ---------- sizes ---------- design units; mm for print (the export works out the dpi) */
  const F = (id, label, w, h, mm, group) => ({ id, label, w, h, mm, group });
  SCL.FORMATS = Object.fromEntries([
    F('ig45', 'Instagram post 4:5', 1080, 1350, null, 'Social'),
    F('ig11', 'Instagram post 1:1', 1080, 1080, null, 'Social'),
    F('story', 'Story / Reel cover 9:16', 1080, 1920, null, 'Social'),
    F('wa', 'WhatsApp / X post 16:9', 1600, 900, null, 'Social'),
    F('web', 'Website / X header 3:1', 1500, 500, null, 'Screens'),
    F('email', 'Email header', 1200, 400, null, 'Screens'),
    F('slide', 'Slide / hall screen 16:9', 1920, 1080, null, 'Screens'),
    F('a4', 'A4 portrait', 1240, 1754, [210, 297], 'Print'),
    F('a3', 'A3 portrait', 1240, 1754, [297, 420], 'Print'),
    F('a2', 'A2 portrait', 1240, 1754, [420, 594], 'Print'),
    F('a4l', 'A4 landscape', 1754, 1240, [297, 210], 'Print'),
    F('a3l', 'A3 landscape', 1754, 1240, [420, 297], 'Print'),
    F('a5', 'A5 portrait', 1240, 1754, [148, 210], 'Print'),
    F('a6', 'Badge A6 portrait', 874, 1240, [105, 148], 'Print'),
    F('badge43', 'Badge 4 × 3 in', 1200, 900, [101.6, 76.2], 'Print'),
    F('rollup', 'Roll-up banner 85 × 200 cm', 850, 2000, [850, 2000], 'Print'),
    F('tent', 'Table tent (A4, folds)', 1754, 1240, [297, 210], 'Print')
  ].map(f => [f.id, f]));

  /* ---------- dates from the site facts ---------- */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const WD_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const iso = id => ((SITE.dates || []).find(d => d.id === id) || {}).date || '';
  const parts = s => { const [y, m, d] = String(s).split('-').map(Number); return { y, m, d, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
  SCL.fmtDate = (s, style) => { if (!s) return ''; const p = parts(s); if (!p.y) return s;
    if (style === 'ar') return `${WD_AR[p.wd]} ${p.d} ${MONTHS_AR[p.m - 1]} ${p.y}`;
    if (style === 'short') return `${p.d} ${MONTHS[p.m - 1]}`;
    if (style === 'arShort') return `${p.d} ${MONTHS_AR[p.m - 1]}`;
    if (style === 'wd') return `${WD[p.wd]} ${p.d} ${MONTHS[p.m - 1]} ${p.y}`;
    return `${p.d} ${MONTHS[p.m - 1]} ${p.y}`; };
  SCL.daysTo = (s, now) => { const p = parts(s); if (!p.y) return 0; const t = Date.UTC(p.y, p.m - 1, p.d) - 4 * 3600e3; const n = now || Date.now();
    return Math.max(0, Math.ceil((t - n) / 86400e3)); };

  /* ---------- content fields ----------
     def: English default, ar: Arabic default (shown when the language is Arabic or both). Arabic wording
     beyond the department and university names is the studio's own and should be checked. */
  const conf = iso('conference'), dl = iso('deadline'), nt = iso('notice');
  const FL = SCL.FIELDS = {
    kicker: { label: 'Small label', def: 'Call for papers', ar: 'دعوة لتقديم الأبحاث' },
    title: { label: 'Headline', area: 1, def: 'Where ideas *become* language.', ar: 'حيث تصبح الأفكار لغة.', hint: 'Put *stars* around words to set them in italic.' },
    sub: { label: 'Subtitle', area: 1, def: SITE.fullName || 'The 15th Student Conference on Language, Linguistics, Literature & Translation', ar: 'المؤتمر الطلابي الخامس عشر للغة واللسانيات والأدب والترجمة' },
    body: { label: 'Paragraph', area: 1, def: 'Undergraduate and postgraduate students are invited to present research, annotated translation and creative writing.', ar: 'ندعو طلبة البكالوريوس والدراسات العليا إلى تقديم أبحاثهم وترجماتهم المشروحة وكتاباتهم الإبداعية.' },
    date: { label: 'Date', def: SCL.fmtDate(conf, 'wd'), ar: SCL.fmtDate(conf, 'ar') },
    dateShort: { label: 'Date (short)', def: SCL.fmtDate(conf), ar: SCL.fmtDate(conf, 'arShort') + ' ' + (parts(conf).y || '') },
    deadline: { label: 'Deadline', def: SCL.fmtDate(dl), ar: SCL.fmtDate(dl, 'arShort') + ' ' + (parts(dl).y || '') },
    notice: { label: 'Decisions date', def: SCL.fmtDate(nt), ar: SCL.fmtDate(nt, 'arShort') + ' ' + (parts(nt).y || '') },
    venue: { label: 'Venue', def: `${SITE.college || 'College of Arts & Social Sciences'}, SQU`, ar: 'كلية الآداب والعلوم الاجتماعية، جامعة السلطان قابوس' },
    dept: { label: 'Organiser', def: SITE.department || 'Department of English and Translation', ar: 'قسم اللغة الإنجليزية والترجمة' },
    uni: { label: 'University', def: SITE.university || 'Sultan Qaboos University', ar: 'جامعة السلطان قابوس' },
    cta: { label: 'Call to action', def: SITE.email ? `Send your abstract: ${SITE.email}` : 'Send your abstract', ar: 'أرسل ملخص بحثك' },
    link: { label: 'Link for the QR code', def: SITE.siteUrl || (SITE.email ? 'mailto:' + SITE.email : ''), hint: 'A web address. Leave empty to hide the code.' },
    handle: { label: 'Handle or hashtag', def: SITE.hashtag || '#SCLLLT15', ar: SITE.hashtag || '#SCLLLT15' },
    l1: { label: 'Detail 1 label', def: 'Abstracts close', ar: 'آخر يوم للتقديم' },
    v1: { label: 'Detail 1', def: SCL.fmtDate(dl), ar: SCL.fmtDate(dl, 'arShort') + ' ' + (parts(dl).y || '') },
    l2: { label: 'Detail 2 label', def: 'Conference', ar: 'المؤتمر' },
    v2: { label: 'Detail 2', def: SCL.fmtDate(conf), ar: SCL.fmtDate(conf, 'arShort') + ' ' + (parts(conf).y || '') },
    l3: { label: 'Detail 3 label', def: 'Venue', ar: 'المكان' },
    v3: { label: 'Detail 3', def: 'CASS, SQU', ar: 'كلية الآداب' },
    name: { label: 'Name', def: 'Full name', ar: 'الاسم الكامل' },
    role: { label: 'Role or affiliation', def: 'Affiliation', ar: 'الجهة' },
    talk: { label: 'Talk or paper title', area: 1, def: 'Title of the talk', ar: 'عنوان الورقة' },
    time: { label: 'Time', def: '10:30', ar: '10:30' },
    room: { label: 'Room', def: 'Hall A', ar: 'القاعة أ' },
    timeL: { label: 'Time label', def: 'Time', ar: 'الوقت' },
    roomL: { label: 'Room label', def: 'Room', ar: 'القاعة' },
    track: { label: 'Track', def: 'Linguistics', ar: 'اللسانيات' },
    num: { label: 'Big number', def: '15', hint: 'Countdown templates fill this in from the date below unless you type your own.' },
    target: { label: 'Count down to', type: 'select', opts: [['conference', 'Conference day'], ['deadline', 'Abstract deadline'], ['notice', 'Decisions out']], def: 'conference' },
    unit: { label: 'Under the number', def: 'days to go', ar: 'يومًا متبقيًا' },
    quote: { label: 'Quote', area: 1, def: 'Type the quotation here.', ar: 'اكتب الاقتباس هنا.' },
    author: { label: 'Who said it', def: 'Author, Work', ar: 'الكاتب، العمل' },
    list: { label: 'Names (one per line)', area: 1, def: 'Name one\nName two\nName three\nName four', ar: 'الاسم الأول\nالاسم الثاني\nالاسم الثالث' },
    certType: { label: 'Certificate', type: 'select', opts: [['Certificate of Participation', 'Participation'], ['Certificate of Presentation', 'Presentation'], ['Certificate of Appreciation', 'Appreciation'], ['Certificate of Attendance', 'Attendance'], ['Best Paper Award', 'Best paper']], def: 'Certificate of Participation' },
    certLine: { label: 'Line above the name', def: 'This certificate is presented to', ar: 'تُمنح هذه الشهادة إلى' },
    certFor: { label: 'What it is for', area: 1, def: 'for presenting the paper “Title of the paper” at the 15th Student Conference on Language, Linguistics, Literature & Translation.' },
    sig1: { label: 'Signature line 1', def: 'Name\nTitle' },
    sig2: { label: 'Signature line 2', def: 'Name\nTitle' },
    badgeRole: { label: 'Badge role', type: 'select', opts: ['Presenter', 'Attendee', 'Speaker', 'Committee', 'Volunteer', 'Guest', 'Press', 'Judge'].map(x => [x, x]), def: 'Presenter' },
    dest: { label: 'Destination', def: 'Registration', ar: 'التسجيل' },
    dir: { label: 'Arrow', type: 'select', opts: [['right', 'Right'], ['left', 'Left'], ['up', 'Straight on'], ['down', 'Down'], ['upright', 'Up and right'], ['upleft', 'Up and left']], def: 'right' },
    icon: { label: 'Icon', type: 'select', opts: Object.keys(SCL.ICONS || {}).map(k => [k, k]), def: 'mic' },
    rows: { label: 'Programme (Time | Session | Room)', area: 1, def: '08:30 | Registration | Foyer\n09:00 | Opening session | Hall A\n09:30 | Keynote | Hall A\n10:30 | Break |\n11:00 | Paper sessions | Rooms 1–4\n12:30 | Posters | Foyer\n13:30 | Closing | Hall A', hint: 'Placeholder rows: replace them with the real programme.' },
    label: { label: 'Cover label', def: 'Keynotes', ar: 'المتحدثون' }
  };

  /* ---------- the builder handed to every layout ---------- */
  function makeB(doc, state, tpl) {
    const W = doc.w, H = doc.h, u = Math.min(W, H) / 100, ar = W / H;
    const lang = state.lang || 'en';
    const r = SCL.rng(state.seed || 1);
    const val = k => { const c = state.content || {}; if (lang === 'ar' && FL[k] && FL[k].ar !== undefined) return c[k + 'Ar'] ?? FL[k].ar; return c[k] ?? (FL[k] ? FL[k].def : ''); };
    const valAr = k => { const c = state.content || {}; return c[k + 'Ar'] ?? (FL[k] ? (FL[k].ar ?? '') : ''); };
    const B = {
      doc, W, H, u, r, lang, opt: state.opt || {}, artKind: state.art || tpl.art || 'rings', theme: doc.theme, pair: doc.pair,
      portrait: H / W > 1.12, land: W / H > 1.12, wide: W / H > 2.1, tall: H / W > 1.55, square: Math.abs(ar - 1) <= 0.12,
      m: u * (W / H > 2.1 ? 9 : 7.5),
      v: val, va: valAr, bi: lang === 'bi',
      add(el) { doc.els.push(el); return el; },
      /* text: measures itself; maxH makes it shrink to fit */
      T(id, s) {
        const k = s.bind;
        const el = { id, type: 'text', font: '@body', color: '@ink', lh: 1.25, align: 'left', ...s };
        if (k && el.text === undefined) el.text = (s.arBind ? valAr(k) : val(k));
        if (el.font === '@head') { el.wt = el.wt ?? doc.pair.headWt; el.ls = el.ls ?? doc.pair.headLs; if (doc.pair.headUpper && el.upper === undefined && !s.keepCase) el.upper = true; el.lh = s.lh ?? (SCL.FONTS[doc.pair.head]?.lh || 1.05); }
        if (el.font === '@body') el.wt = el.wt ?? doc.pair.bodyWt;
        if (el.font === '@label') { el.font = doc.pair.label; el.wt = el.wt ?? doc.pair.labelWt; }
        if (!el.text) { el.h = 0; el.hidden = !s.keepEmpty; el.empty = 1; doc.els.push(el); return el; }
        const L = SCL.measure(doc, { ...el, h: s.maxH || 0, fit: s.maxH ? 'shrink' : (s.fit || 'none') });
        el.size = L.size; el.h = L.h; el._tw = L.w; el.fit = 'none';
        if (s.fitW) { el.w = Math.min(el.w, L.w + 2); }
        el.bind = k; el.bindAr = s.arBind;
        doc.els.push(el); return el;
      },
      /* a small label led by the gold diamond, the site's sign for a label */
      K(id, x, y, w, text, o = {}) {
        if (!text) return 0;
        const size = o.size || u * 2.6;
        const t = B.T(id, { text, bind: o.bind, x: x + (o.nodia ? 0 : size * 1.25), y, w: w - (o.nodia ? 0 : size * 1.25), size, font: '@label', ls: o.ls ?? 60, upper: o.upper ?? true, color: o.color || '@ink2', lh: 1.25, align: o.align || 'left' });
        if (!o.nodia && !t.hidden) { const ds = size * 0.62; B.add({ id: id + '-d', type: 'shape', shape: 'diamond', x: o.align === 'center' ? x + (w - (t._tw || 0)) / 2 - size * 0.62 : x, y: y + t.size * 1.25 / 2 - ds / 2, w: ds, h: ds, fill: o.dia || '@acc' }); }
        return t.h;
      },
      line(id, x, y, w, o = {}) { return B.add({ id, type: 'shape', x, y, w, h: o.sw || Math.max(1.5, u * 0.18), fill: o.color || '@line', ...o.el }); },
      vline(id, x, y, h, o = {}) { return B.add({ id, type: 'shape', x, y, w: o.sw || Math.max(1.5, u * 0.18), h, fill: o.color || '@line' }); },
      art(id, x, y, w, h, o = {}) { return B.add({ id, type: 'art', kind: o.kind || B.artKind, seed: (state.seed || 1) * 31 + (o.salt || 0), x, y, w, h, p: { ...(state.artP || {}), ...(o.p || {}) }, op: (o.op ?? 1) * (state.artOp ?? 1), colors: o.colors, bleed: o.bleed, mask: o.mask }); },
      mark(id, x, y, h, o = {}) { return B.add({ id, type: 'mark', x, y, w: h * 284 / 344, h, colors: o.colors, outline: o.outline, sw: o.sw, op: o.op }); },
      crest(id, x, y, h, o = {}) { return B.add({ id, type: 'crest', x, y, w: h * 0.8, h, tint: o.tint }); },
      /* SQU lockup: crest, then the department and the university */
      lockup(id, x, y, h, o = {}) {
        if (B.opt.noLockup) return 0;
        const cw = h * 0.8, light = o.tint;
        B.crest(id + '-crest', x, y, h, { tint: light });
        const tx = x + cw + h * 0.28, s = h * 0.24;
        const a = B.T(id + '-dept', { bind: 'dept', x: tx, y: y + h * 0.16, w: o.w || u * 60, size: s, font: '@label', wt: 500, color: o.color || '@ink', lh: 1.2 });
        B.T(id + '-uni', { bind: 'uni', x: tx, y: a.y + a.h + s * 0.15, w: o.w || u * 60, size: s * 0.92, font: '@label', wt: 400, color: o.color2 || '@ink2', lh: 1.2 });
        return h;
      },
      /* the wordmark: SCLLLT then an italic 15 */
      word(id, x, y, size, o = {}) {
        return B.T(id, { text: o.text || 'SCLLLT*15*', x, y, w: o.w || size * 6, size, font: '@label', wt: o.wt || 600, ls: o.ls ?? 40, color: o.color || '@ink', accent: o.accent || doc.pair.accent, accentColor: o.accentColor ?? '@acc', lh: 1, align: o.align || 'left', fitW: !o.align || o.align === 'left' });
      },
      /* details as label / value pairs under hairlines; cols decides the grid */
      meta(id, x, y, w, items, o = {}) {
        items = items.filter(i => i && B.v(i[1]));
        if (!items.length) return 0;
        const cols = o.cols || items.length, gap = o.gap ?? u * 2.4, cw = (w - gap * (cols - 1)) / cols, ls = o.size || u * 2.1;
        let rowH = 0, maxY = y;
        items.forEach(([lk, vk], i) => {
          const c = i % cols, row = Math.floor(i / cols), cx = x + c * (cw + gap);
          const yy = y + row * (rowH + u * 3);
          if (!o.noRule) B.line(`${id}-r${i}`, cx, yy, cw, { color: o.rule || '@line' });
          const L = B.T(`${id}-l${i}`, { bind: lk, x: cx, y: yy + u * 1.4, w: cw, size: ls * 0.8, font: '@label', wt: 500, ls: 70, upper: true, color: o.lc || '@ink2', lh: 1.3, align: o.align });
          const V = B.T(`${id}-v${i}`, { bind: vk, x: cx, y: L.y + L.h + u * 0.5, w: cw, size: ls * (o.vScale || 1.25), font: o.vFont || '@body', color: o.vc || '@ink', lh: 1.25, align: o.align });
          rowH = Math.max(rowH, V.y + V.h - yy); maxY = Math.max(maxY, V.y + V.h);
        });
        return maxY - y;
      },
      qr(id, x, y, s, o = {}) { const d = B.v('link'); if (!d || B.opt.noQR) return 0; B.add({ id, type: 'qr', data: d, x, y, w: s, h: s, fg: o.fg || '@ink', bg: o.bg, quiet: o.quiet ?? 1, r: o.r }); return s; },
      photo(id, x, y, w, h, o = {}) { const src = (state.photos || {})[id]; return B.add({ id, type: 'image', src, x, y, w, h, label: o.label || 'Add a photo', filter: o.filter ?? state.photoFilter ?? 'none', duo: o.duo, mask: o.mask, r: o.r, stroke: o.stroke, sw: o.sw, zoom: 1, px: 0.5, py: 0.4, photo: 1, ph: o.ph }); },
      bg(kind, o = {}) { return B.art('art', 0, 0, W, H, { ...o, kind: kind || B.artKind, bleed: true }); },
      /* place a column of already-built elements from the bottom up */
      fromBottom(els, bottom, gaps) { let y = bottom; for (let i = els.length - 1; i >= 0; i--) { const e = els[i]; if (!e || e.hidden) continue; y -= e.h; e.y = y; y -= (gaps[i] ?? u * 2); } return y; }
    };
    return B;
  }

  /* ---------- shared promo pieces ---------- */
  const promoFields = ['kicker', 'title', 'sub', 'l1', 'v1', 'l2', 'v2', 'l3', 'v3', 'cta', 'link', 'dept', 'uni', 'handle'];
  const details = B => [['l1', 'v1'], ['l2', 'v2'], ['l3', 'v3']];
  function titleSize(B, k = 1) { return Math.min(B.W * 0.12, B.H * (B.wide ? 0.3 : 0.1)) * k; }
  function arTitle(B, id, x, y, w, size, o = {}) { if (!B.bi) return null; return B.T(id, { bind: 'title', arBind: 1, x, y, w, size: size * 0.62, font: '@head', afont: '@ar', color: o.color || '@ink2', lh: 1.25, align: o.align || 'right', ls: 0, upper: false }); }

  /* L1 editorial: a Swiss page. Wordmark and label on top, artwork band, big headline, details in a grid. */
  function editorial(B) {
    const { W, H, u, m } = B; const inner = W - 2 * m;
    B.word('wm', m, m, u * 3.4);
    if (!B.wide) B.K('kicker', W / 2, m + u * 0.3, W / 2 - m, B.v('kicker'), { bind: 'kicker' });
    if (B.land) {
      const aw = W * (B.wide ? 0.34 : 0.42);
      B.art('band', W - aw, 0, aw, H, { bleed: true });
      const tw = W - aw - m * 2;
      const t = B.T('title', { bind: 'title', x: m, y: m + u * 8, w: tw, size: titleSize(B, B.wide ? 0.62 : 0.75), maxH: H * 0.42, font: '@head', accentColor: '@acc' });
      const a = arTitle(B, 'titleAr', m, t.y + t.h + u * 1.5, tw, t.size);
      const s = B.T('sub', { bind: 'sub', x: m, y: (a ? a.y + a.h : t.y + t.h) + u * 2.5, w: tw * 0.9, size: u * (B.wide ? 4.6 : 2.6), color: '@ink2', lh: 1.35 });
      if (!B.wide) { const mh = B.meta('meta', m, H - m - u * 13, tw, details(B), { cols: 3 }); B.lockup('foot', m, H - m - u * 5.5 - mh - u * 3, u * 6); }
      else B.lockup('foot', m, H - m - u * 9, u * 9);
      return;
    }
    const bandH = H * (B.tall ? 0.36 : B.square ? 0.3 : 0.36);
    B.art('band', 0, m + u * 7, W, bandH);
    const t = B.T('title', { bind: 'title', x: m, y: m + u * 7 + bandH + u * 4, w: inner, size: titleSize(B, B.tall ? 1.05 : 0.95), maxH: H * 0.24, font: '@head', accentColor: '@acc' });
    const a = arTitle(B, 'titleAr', m, t.y + t.h + u * 1.5, inner, t.size);
    B.T('sub', { bind: 'sub', x: m, y: (a ? a.y + a.h : t.y + t.h) + u * 2.6, w: inner * 0.82, size: u * 2.7, color: '@ink2', lh: 1.35 });
    const foot = u * 6;
    B.lockup('foot', m, H - m - foot, foot);
    B.qr('qr', W - m - u * 11, H - m - u * 11, u * 11, { fg: '@ink' });
    B.meta('meta', m, H - m - foot - u * 4 - u * 12, inner, details(B), { cols: 3 });
  }

  /* L2 formal: centred, crest above, faint artwork behind, details in one row */
  function formal(B) {
    const { W, H, u, m } = B;
    B.bg(null, { op: 0.32 });
    if (B.land) {
      B.crest('crest', W / 2 - u * 4.8, m, u * 12);
      const t = B.T('title', { bind: 'title', x: m * 2, y: m + u * 16, w: W - m * 4, size: titleSize(B, B.wide ? 0.5 : 0.7), maxH: H * 0.3, font: '@head', align: 'center', accentColor: '@acc' });
      const s = B.T('sub', { bind: 'sub', x: m * 2, y: t.y + t.h + u * 2.5, w: W - m * 4, size: u * 2.8, color: '@ink2', align: 'center', lh: 1.35 });
      if (!B.wide) B.meta('meta', m * 2, H - m - u * 9, W - m * 4, details(B), { cols: 3, align: 'center', noRule: true });
      return;
    }
    B.crest('crest', W / 2 - u * 6, m, u * 15);
    const kh = B.K('kicker', m, m + u * 19, W - 2 * m, B.v('kicker'), { bind: 'kicker', align: 'center', nodia: true, color: '@acc' });
    const t = B.T('title', { bind: 'title', x: m, y: m + u * 19 + kh + u * 3, w: W - 2 * m, size: titleSize(B, 0.95), maxH: H * 0.3, font: '@head', align: 'center', accentColor: '@acc' });
    const a = arTitle(B, 'titleAr', m, t.y + t.h + u * 1.5, W - 2 * m, t.size, { align: 'center' });
    const s = B.T('sub', { bind: 'sub', x: m * 1.6, y: (a ? a.y + a.h : t.y + t.h) + u * 3, w: W - m * 3.2, size: u * 2.8, color: '@ink2', align: 'center', lh: 1.35 });
    B.add({ id: 'rule', type: 'shape', shape: 'diamond', x: W / 2 - u, y: s.y + s.h + u * 4, w: u * 2, h: u * 2, fill: '@acc' });
    B.meta('meta', m, H - m - u * 22, W - 2 * m, details(B), { cols: 3, align: 'center', noRule: true });
    B.mark('mark', W / 2 - u * 3, H - m - u * 7.5, u * 7.5);
  }

  /* L3 split: artwork on one half (with the mark), words on the other */
  function split(B) {
    const { W, H, u, m } = B;
    if (B.land) {
      const aw = W * (B.wide ? 0.38 : 0.48), left = B.r.chance(0.5);
      const ax = left ? 0 : W - aw, tx = left ? aw + m : m, tw = W - aw - 2 * m;
      B.add({ id: 'panel', type: 'shape', x: ax, y: 0, w: aw, h: H, fill: '@bg2', bleed: true });
      B.art('band', ax, 0, aw, H, { bleed: true });
      B.mark('mark', ax + aw / 2 - H * 0.16, H / 2 - H * 0.19, H * 0.38);
      const kh = B.K('kicker', tx, m, tw, B.v('kicker'), { bind: 'kicker' });
      const t = B.T('title', { bind: 'title', x: tx, y: m + kh + u * 3, w: tw, size: titleSize(B, B.wide ? 0.55 : 0.68), maxH: H * 0.45, font: '@head', accentColor: '@acc' });
      const a = arTitle(B, 'titleAr', tx, t.y + t.h + u, tw, t.size);
      B.T('sub', { bind: 'sub', x: tx, y: (a ? a.y + a.h : t.y + t.h) + u * 2.5, w: tw, size: u * (B.wide ? 4.6 : 2.6), color: '@ink2', lh: 1.35 });
      if (!B.wide) B.meta('meta', tx, H - m - u * 11, tw, details(B), { cols: 3 });
      return;
    }
    const ah = H * (B.tall ? 0.46 : 0.44);
    B.add({ id: 'panel', type: 'shape', x: 0, y: 0, w: W, h: ah, fill: '@bg2', bleed: true });
    B.art('band', 0, 0, W, ah, { bleed: true });
    B.mark('mark', m, ah - u * 9, u * 18);
    B.word('wm', W - m - u * 22, m, u * 3.4, { align: 'right', w: u * 22 });
    const kh = B.K('kicker', m, ah + u * 5, W - 2 * m, B.v('kicker'), { bind: 'kicker' });
    const t = B.T('title', { bind: 'title', x: m, y: ah + u * 5 + kh + u * 2.4, w: W - 2 * m, size: titleSize(B, 0.92), maxH: H * 0.22, font: '@head', accentColor: '@acc' });
    const a = arTitle(B, 'titleAr', m, t.y + t.h + u, W - 2 * m, t.size);
    B.T('sub', { bind: 'sub', x: m, y: (a ? a.y + a.h : t.y + t.h) + u * 2.4, w: (W - 2 * m) * 0.86, size: u * 2.6, color: '@ink2', lh: 1.35 });
    B.meta('meta', m, H - m - u * 11, W - 2 * m, details(B), { cols: 3 });
  }

  /* L4 numeral: a huge 15 (or any number) cropped by the page edge */
  /* a theme role that is too close to the page colour (say, navy numerals on the Dusk theme) gives way to
     the first of the theme's light or dark tones that stands out; tone on tone is kept when it still reads */
  const lum = c => { const [r, g, b] = SCL.color.hex(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function legible(B, role, need) {
    const th = B.theme, val = r => r[0] === '@' ? th[r.slice(1)] : r;
    if (!val(role) || contrast(val(role), th.bg) >= need) return role;
    return ['@m1', '@pale', '@acc', '@ink'].find(r => val(r) && contrast(val(r), th.bg) >= need) || '@ink';
  }
  /* gold labels on light paper: a little of the ink keeps small gold words readable */
  const goldInk = B => B.theme.dark ? '@acc' : SCL.color.mix(B.theme.acc, B.theme.ink, 0.35);
  function numeral(B, o = {}) {
    const { W, H, u, m } = B;
    const n = o.num ?? B.v('num') ?? '15';
    const ns = B.land ? H * 1.05 : Math.min(W * 0.95, H * 0.62);
    B.art('band', 0, 0, W, H, { bleed: true, op: 0.22 });
    const num = B.T('num', { text: String(n), bind: o.numBind || 'num', x: B.land ? W * 0.42 : m * 0.4, y: B.land ? -ns * 0.08 : H - ns * 0.86, w: B.land ? W * 0.62 : W, size: ns, font: o.numFont || '@head', wt: 700, color: legible(B, o.numColor || '@m2', 2.1), lh: 0.82, ls: -40, nowrap: true, align: B.land ? 'right' : 'left', upper: false });
    num.fit = 'none';
    B.word('wm', m, m, u * 3.4);
    const kh = B.K('kicker', m, m + u * 7, W * 0.6, B.v(o.kickerK || 'kicker'), { bind: o.kickerK || 'kicker' });
    const tw = B.land ? W * 0.5 : W - 2 * m;
    const t = B.T('title', { bind: o.titleK || 'title', x: m, y: m + u * 7 + kh + u * 3, w: tw, size: titleSize(B, B.land ? 0.62 : 0.8), maxH: H * (B.land ? 0.45 : 0.25), font: '@head', accentColor: '@acc' });
    const a = arTitle(B, 'titleAr', m, t.y + t.h + u, tw, t.size);
    if (o.unit !== false) B.T('unit', { bind: o.unitK || 'sub', x: m, y: (a ? a.y + a.h : t.y + t.h) + u * 2.5, w: B.land ? tw : tw * 0.8, size: u * 2.6, color: '@ink2', lh: 1.35 });
    const maxW = B.land ? W * 0.6 : W * 1.02;
    if (num._tw > maxW) { num.size *= maxW / num._tw; const L = SCL.measure(B.doc, { ...num, h: 0 }); num._tw = L.w; const bot = num.y + num.h; num.h = L.h; if (!B.land) num.y = bot - L.h + num.size * 0.1; }
    num._top = num.y + num.h / 2 - num.size * 0.37;
    if (!B.land && !o.noLockup) B.lockup('foot', W - m - u * 30, m - u * 0.6, u * 4.6, { w: u * 26 });
  }

  /* L5 arch: the SQU arch as a window onto the artwork */
  function arch(B) {
    const { W, H, u, m } = B;
    if (B.land) {
      const aw = Math.min(H * 0.62, W * 0.3), ah = H - m * 2;
      const ax = W - m - aw;
      B.art('window', ax, m, aw, ah, { mask: 'arch' });
      B.add({ id: 'arch-line', type: 'shape', shape: 'arch', x: ax - u * 1.6, y: m - u * 1.6, w: aw + u * 3.2, h: ah + u * 1.6, stroke: '@acc', sw: u * 0.25 });
      const tw = ax - m * 2;
      const kh = B.K('kicker', m, m, tw, B.v('kicker'), { bind: 'kicker' });
      const t = B.T('title', { bind: 'title', x: m, y: m + kh + u * 3, w: tw, size: titleSize(B, B.wide ? 0.55 : 0.68), maxH: H * 0.5, font: '@head', accentColor: '@acc' });
      B.T('sub', { bind: 'sub', x: m, y: t.y + t.h + u * 2.5, w: tw, size: u * (B.wide ? 4.6 : 2.6), color: '@ink2', lh: 1.35 });
      if (!B.wide) B.meta('meta', m, H - m - u * 11, tw, details(B), { cols: 3 });
      return;
    }
    const aw = W * 0.62, ah = H * (B.tall ? 0.42 : 0.46), ax = (W - aw) / 2, ay = m + u * 6;
    B.word('wm', m, m, u * 3, {});
    B.T('date-top', { bind: 'dateShort', x: W / 2, y: m, w: W / 2 - m, size: u * 2.6, font: '@label', wt: 500, color: '@ink2', align: 'right', lh: 1 });
    B.art('window', ax, ay, aw, ah, { mask: 'arch' });
    B.add({ id: 'arch-line', type: 'shape', shape: 'arch', x: ax - u * 2, y: ay - u * 2, w: aw + u * 4, h: ah + u * 2, stroke: '@acc', sw: u * 0.25 });
    B.mark('mark', W / 2 - u * 6, ay + ah - u * 16, u * 13);
    const kh = B.K('kicker', m, ay + ah + u * 5, W - 2 * m, B.v('kicker'), { bind: 'kicker', align: 'center', nodia: true, color: '@acc' });
    const t = B.T('title', { bind: 'title', x: m, y: ay + ah + u * 5 + kh + u * 2, w: W - 2 * m, size: titleSize(B, 0.82), maxH: H * 0.2, font: '@head', align: 'center', accentColor: '@acc' });
    const a = arTitle(B, 'titleAr', m, t.y + t.h + u, W - 2 * m, t.size, { align: 'center' });
    B.T('sub', { bind: 'sub', x: m * 1.5, y: (a ? a.y + a.h : t.y + t.h) + u * 2.4, w: W - m * 3, size: u * 2.5, color: '@ink2', align: 'center', lh: 1.35 });
    B.lockup('foot', W / 2 - u * 22, H - m - u * 5.5, u * 5.5, { w: u * 40 });
  }

  /* L6 bold type: the headline is the picture */
  function bold(B) {
    const { W, H, u, m } = B;
    B.bg(null, { op: 0.5 });
    const kh = B.K('kicker', m, m, W - 2 * m, B.v('kicker'), { bind: 'kicker' });
    B.word('wm', W - m - u * 22, m, u * 3, { align: 'right', w: u * 22 });
    const ts = B.land ? H * 0.24 : Math.min(W * 0.2, H * 0.14);
    const t = B.T('title', { bind: 'title', x: m, y: m + u * 8, w: W - 2 * m, size: ts, maxH: H * (B.land ? 0.62 : 0.6), font: '@head', wt: Math.max(600, B.pair.headWt), lh: 0.92, accentColor: '@acc', upper: B.pair.headUpper || B.r.chance(0.4) });
    const s = B.T('sub', { bind: 'sub', x: m, y: t.y + t.h + u * 3, w: (W - 2 * m) * (B.land ? 0.6 : 0.85), size: u * 2.7, color: '@ink2', lh: 1.35 });
    if (!B.wide) B.meta('meta', m, H - m - u * 11, W - 2 * m, details(B), { cols: 3 });
  }

  /* L7 bilingual: English and Arabic facing each other across the mark */
  function bilingual(B) {
    const { W, H, u, m } = B;
    B.art('band', 0, 0, W, H, { bleed: true, op: 0.25 });
    const half = B.land ? (W - m * 2 - u * 16) / 2 : W - 2 * m;
    const ts = titleSize(B, B.land ? 0.5 : 0.7);
    if (B.land) {
      const t = B.T('title', { bind: 'title', x: m, y: m + u * 6, w: half, size: ts, maxH: H * 0.5, font: '@head', accentColor: '@acc' });
      B.T('sub', { bind: 'sub', x: m, y: t.y + t.h + u * 2.5, w: half, size: u * 2.4, color: '@ink2', lh: 1.35 });
      const ta = B.T('titleAr', { bind: 'title', arBind: 1, x: W - m - half, y: m + u * 6, w: half, size: ts * 0.95, maxH: H * 0.5, font: '@head', align: 'right', ls: 0, upper: false });
      B.T('subAr', { bind: 'sub', arBind: 1, x: W - m - half, y: ta.y + ta.h + u * 2.5, w: half, size: u * 2.5, color: '@ink2', lh: 1.35, align: 'right' });
      B.vline('div', W / 2, m, H - m * 2 - (B.wide ? 0 : u * 7), { color: '@line' });
      B.mark('mark', W / 2 - u * 5, H / 2 - u * 6, u * 12);
      if (!B.wide) B.T('date', { bind: 'date', x: m, y: H - m - u * 4, w: W - 2 * m, size: u * 2.6, font: '@label', wt: 500, color: goldInk(B), align: 'center' });
      return;
    }
    B.word('wm', m, m, u * 3.2);
    const t = B.T('title', { bind: 'title', x: m, y: m + u * 10, w: half, size: ts, maxH: H * 0.22, font: '@head', accentColor: '@acc' });
    const s = B.T('sub', { bind: 'sub', x: m, y: t.y + t.h + u * 2, w: half * 0.9, size: u * 2.4, color: '@ink2', lh: 1.35 });
    const mid = s.y + s.h + u * 6;
    B.line('div1', m, mid + u * 6, W / 2 - m - u * 8); B.line('div2', W / 2 + u * 8, mid + u * 6, W / 2 - m - u * 8);
    B.mark('mark', W / 2 - u * 5, mid, u * 12);
    const ta = B.T('titleAr', { bind: 'title', arBind: 1, x: m, y: mid + u * 18, w: half, size: ts * 0.95, maxH: H * 0.22, font: '@head', align: 'right', ls: 0, upper: false });
    B.T('subAr', { bind: 'sub', arBind: 1, x: m + half * 0.1, y: ta.y + ta.h + u * 2, w: half * 0.9, size: u * 2.5, color: '@ink2', lh: 1.35, align: 'right' });
    B.T('date', { bind: 'date', x: m, y: H - m - u * 4, w: W - 2 * m, size: u * 2.6, font: '@label', wt: 500, color: '@acc', align: 'center' });
  }

  /* L8 minimal: space, one small disc of artwork, quiet type */
  function minimal(B) {
    const { W, H, u, m } = B;
    const d = B.land ? H * 0.5 : W * 0.34;
    const dx = B.land ? W - m - d : W - m - d, dy = B.land ? (H - d) / 2 : m + u * 4;
    B.art('disc', dx, dy, d, d, { mask: 'circle' });
    B.mark('mark', m, m, u * 7);
    const tw = B.land ? dx - m * 2 : W - 2 * m;
    const ty = B.land ? m + u * 14 : dy + d + u * 10;
    const t = B.T('title', { bind: 'title', x: m, y: ty, w: tw * (B.land ? 1 : 0.85), size: titleSize(B, B.land ? 0.5 : 0.62), maxH: H * 0.3, font: '@head', accentColor: '@acc' });
    const s = B.T('sub', { bind: 'sub', x: m, y: t.y + t.h + u * 2.4, w: tw * 0.8, size: u * 2.3, color: '@ink2', lh: 1.4 });
    if (!B.wide) B.T('date', { bind: 'date', x: m, y: H - m - u * 3, w: tw, size: u * 2.2, font: '@label', wt: 500, color: '@ink', lh: 1 });
    if (!B.wide) B.T('place', { bind: 'venue', x: m, y: H - m - u * 6.5, w: tw, size: u * 2.2, font: '@label', wt: 400, color: '@ink2', lh: 1 });
  }

  /* L9 frame: a double rule with gold corners around the page, lattice outside it */
  function frame(B) {
    const { W, H, u, m } = B;
    B.bg('lattice', { op: 0.55 });
    const fx = m * 0.7, fy = m * 0.7, fw = W - fx * 2, fh = H - fy * 2;
    B.add({ id: 'frame-bg', type: 'shape', x: fx, y: fy, w: fw, h: fh, fill: '@bg' });
    B.add({ id: 'frame-1', type: 'shape', x: fx, y: fy, w: fw, h: fh, stroke: '@acc', sw: u * 0.3 });
    B.add({ id: 'frame-2', type: 'shape', x: fx + u * 1.4, y: fy + u * 1.4, w: fw - u * 2.8, h: fh - u * 2.8, stroke: '@line', sw: u * 0.15 });
    [[fx, fy], [fx + fw, fy], [fx, fy + fh], [fx + fw, fy + fh]].forEach(([x, y], i) => B.add({ id: 'corner' + i, type: 'shape', shape: 'star8', x: x - u * 2.2, y: y - u * 2.2, w: u * 4.4, h: u * 4.4, fill: '@acc' }));
    const ix = fx + u * 6, iw = fw - u * 12;
    if (B.land) {
      B.crest('crest', W / 2 - u * 4, fy + u * 5, u * 10);
      const t = B.T('title', { bind: 'title', x: ix, y: fy + u * 18, w: iw, size: titleSize(B, B.wide ? 0.45 : 0.6), maxH: fh * 0.36, font: '@head', align: 'center', accentColor: '@acc' });
      B.T('sub', { bind: 'sub', x: ix, y: t.y + t.h + u * 2, w: iw, size: u * 2.6, color: '@ink2', align: 'center', lh: 1.35 });
      if (!B.wide) B.meta('meta', ix, fy + fh - u * 13, iw, details(B), { cols: 3, align: 'center', noRule: true });
      return;
    }
    B.crest('crest', W / 2 - u * 5, fy + u * 6, u * 13);
    const kh = B.K('kicker', ix, fy + u * 22, iw, B.v('kicker'), { bind: 'kicker', align: 'center', nodia: true, color: '@acc' });
    const t = B.T('title', { bind: 'title', x: ix, y: fy + u * 22 + kh + u * 3, w: iw, size: titleSize(B, 0.85), maxH: fh * 0.3, font: '@head', align: 'center', accentColor: '@acc' });
    const a = arTitle(B, 'titleAr', ix, t.y + t.h + u, iw, t.size, { align: 'center' });
    B.T('sub', { bind: 'sub', x: ix, y: (a ? a.y + a.h : t.y + t.h) + u * 3, w: iw, size: u * 2.6, color: '@ink2', align: 'center', lh: 1.35 });
    B.meta('meta', ix, fy + fh - u * 24, iw, details(B), { cols: 3, align: 'center', noRule: true });
    B.T('dept', { bind: 'dept', x: ix, y: fy + fh - u * 8, w: iw, size: u * 2.1, font: '@label', wt: 500, color: '@ink2', align: 'center' });
  }

  /* L10 ribbon: a slanted band carrying the label, repeated */
  function ribbon(B) {
    const { W, H, u, m } = B;
    B.art('band', 0, 0, W, H, { bleed: true, op: 0.35 });
    const bh = u * 9, by = B.land ? H * 0.62 : H * 0.5;
    const rep = Array(8).fill((B.v('kicker') || 'SCLLLT15').toUpperCase()).join('   •   ');
    B.add({ id: 'ribbon', type: 'shape', x: -W * 0.2, y: by, w: W * 1.4, h: bh, fill: '@acc', rot: -6 });
    B.T('ribbon-t', { text: rep, x: -W * 0.2, y: by + bh * 0.2, w: W * 1.4, size: bh * 0.42, font: '@label', wt: 600, ls: 120, color: '@bg', nowrap: true, rot: -6, lh: 1.4, align: 'center' });
    B.word('wm', m, m, u * 3.4);
    const tw = B.land ? W * 0.6 : W - 2 * m;
    const t = B.T('title', { bind: 'title', x: m, y: m + u * 9, w: tw, size: titleSize(B, B.land ? 0.62 : 0.9), maxH: by - m - u * 18, font: '@head', accentColor: '@acc' });
    B.T('sub', { bind: 'sub', x: m, y: t.y + t.h + u * 2.4, w: tw * 0.85, size: u * 2.6, color: '@ink2', lh: 1.35 });
    if (!B.wide) B.meta('meta', m, H - m - u * 11, W - 2 * m, details(B), { cols: 3 });
  }

  /* L11 mark hero: the SCLLLT mark, large, as the picture */
  function markHero(B) {
    const { W, H, u, m } = B;
    const outline = B.r.chance(0.35);
    if (B.land) {
      const mh = H * 0.8; B.art('band', W * 0.5, 0, W * 0.5, H, { bleed: true, op: 0.35 });
      B.mark('mark', W * 0.75 - mh * 0.41, (H - mh) / 2, mh, { outline, sw: u * 0.5 });
      const tw = W * 0.5 - m * 1.5;
      const kh = B.K('kicker', m, m, tw, B.v('kicker'), { bind: 'kicker' });
      const t = B.T('title', { bind: 'title', x: m, y: m + kh + u * 3, w: tw, size: titleSize(B, B.wide ? 0.55 : 0.66), maxH: H * 0.5, font: '@head', accentColor: '@acc' });
      B.T('sub', { bind: 'sub', x: m, y: t.y + t.h + u * 2.4, w: tw, size: u * (B.wide ? 4.6 : 2.6), color: '@ink2', lh: 1.35 });
      if (!B.wide) B.meta('meta', m, H - m - u * 11, tw, details(B), { cols: 3 });
      return;
    }
    const mh = Math.min(H * 0.5, W * 0.95);
    B.art('band', 0, 0, W, mh * 1.05, { bleed: true, op: 0.3 });
    B.mark('mark', W - m - mh * 0.826 + u * 4, m * 0.6, mh, { outline, sw: u * 0.5 });
    B.word('wm', m, m, u * 3.4);
    const t = B.T('title', { bind: 'title', x: m, y: m * 0.6 + mh + u * 4, w: W - 2 * m, size: titleSize(B, 0.92), maxH: H * 0.22, font: '@head', accentColor: '@acc' });
    const a = arTitle(B, 'titleAr', m, t.y + t.h + u, W - 2 * m, t.size);
    B.T('sub', { bind: 'sub', x: m, y: (a ? a.y + a.h : t.y + t.h) + u * 2.4, w: (W - 2 * m) * 0.85, size: u * 2.6, color: '@ink2', lh: 1.35 });
    B.meta('meta', m, H - m - u * 11, W - 2 * m, details(B), { cols: 3 });
  }

  /* L12 card: a light card resting on the artwork */
  function card(B) {
    const { W, H, u, m } = B;
    B.bg();
    const cx = m, cw = W - 2 * m, ch = B.land ? H - 2 * m : H * 0.58, cy = B.land ? m : H - m - ch;
    const cardW = B.land ? W * 0.56 : cw;
    B.add({ id: 'card', type: 'shape', x: cx, y: cy, w: cardW, h: ch, fill: '@bg2', r: u * 1.2, shadow: { c: '#000000', b: u * 4, y: u * 1.2 }, op: 0.97 });
    B.add({ id: 'card-tab', type: 'shape', x: cx, y: cy, w: u * 1.2, h: ch, fill: '@acc', r: 0 });
    const ix = cx + u * 6, iw = cardW - u * 12;
    const kh = B.K('kicker', ix, cy + u * 6, iw, B.v('kicker'), { bind: 'kicker' });
    const t = B.T('title', { bind: 'title', x: ix, y: cy + u * 6 + kh + u * 3, w: iw, size: titleSize(B, B.land ? 0.5 : 0.78), maxH: ch * 0.42, font: '@head', accentColor: '@acc' });
    const a = arTitle(B, 'titleAr', ix, t.y + t.h + u, iw, t.size);
    B.T('sub', { bind: 'sub', x: ix, y: (a ? a.y + a.h : t.y + t.h) + u * 2.4, w: iw, size: u * 2.4, color: '@ink2', lh: 1.35 });
    if (!B.wide) B.meta('meta', ix, cy + ch - u * 15, iw, details(B), { cols: 3 });
    if (!B.land) { B.word('wm', m, m, u * 3.4, { color: '@ink' }); B.mark('mark', W - m - u * 9, m, u * 11); }
  }

  /* ---------- special pieces ---------- */
  function countdown(B, style) {
    const { W, H, u, m } = B;
    const target = B.v('target') || 'conference';
    const days = (B.doc._content && B.doc._content.num) ? B.doc._content.num : String(SCL.daysTo(iso(target), B.opt.now));
    if (style === 'ring') {
      const R = Math.min(W, H) * 0.32, cx = W / 2, cy = B.land ? H / 2 : H * 0.44;
      B.bg(null, { op: 0.35 });
      B.add({ id: 'ring-bg', type: 'shape', shape: 'ellipse', x: cx - R, y: cy - R, w: R * 2, h: R * 2, stroke: '@line', sw: u * 1.4 });
      const total = Math.max(1, SCL.daysTo(iso(target), Date.UTC(2026, 11, 5)));
      B.add({ id: 'ring', type: 'art', kind: '_arc', x: cx - R, y: cy - R, w: R * 2, h: R * 2, p: { frac: Math.max(0.02, 1 - (+days || 0) / total) } });
      const n = B.T('num', { text: days, x: cx - R, y: cy - R * 0.45, w: R * 2, size: R * 0.75, font: '@head', wt: 600, align: 'center', lh: 1, color: '@ink', upper: false, ls: -30 });
      B.T('unit', { bind: 'unit', x: cx - R, y: n.y + n.h + u, w: R * 2, size: u * 3, font: '@label', wt: 500, align: 'center', color: '@ink2', ls: 40, upper: true });
      const t = B.T('title', { text: B.v('title'), bind: 'title', x: m, y: B.land ? m : cy + R + u * 7, w: W - 2 * m, size: titleSize(B, 0.5), maxH: H * 0.12, font: '@head', align: 'center', accentColor: '@acc' });
      B.word('wm', m, B.land ? H - m - u * 4 : m, u * 3);
      B.T('date', { bind: 'date', x: W / 2, y: B.land ? H - m - u * 3 : m, w: W / 2 - m, size: u * 2.4, font: '@label', wt: 500, color: '@ink2', align: 'right', lh: 1 });
      return;
    }
    if (style === 'grid') {
      // one dot for each day left (up to 100), the last one in gold
      const cells = Math.min(100, Math.max(1, +days || 1)), cols = 10, rows = Math.ceil(cells / cols);
      const gapK = 0.28, cs = Math.min((W - 2 * m) / (cols + (cols - 1) * gapK), (H * 0.42) / (rows + (rows - 1) * gapK)), gap = cs * gapK;
      const gw = cols * cs + (cols - 1) * gap, gx = m, top = H - m - rows * (cs + gap) + gap;
      for (let i = 0; i < cells; i++) { const c = i % cols, rr = Math.floor(i / cols);
        B.add({ id: 'cell' + i, type: 'shape', shape: 'ellipse', x: gx + c * (cs + gap), y: top + rr * (cs + gap), w: cs, h: cs, fill: i === cells - 1 ? '@acc' : '@m2', lock: 1 }); }
      B.word('wm', m, m, u * 3.4);
      const n = B.T('num', { text: days, x: m, y: m + u * 7, w: W - 2 * m, size: Math.min(W * 0.34, (top - m) * 0.45), font: '@head', wt: 600, lh: 0.95, upper: false, ls: -40, color: '@ink' });
      const un = B.T('unit', { bind: 'unit', x: m, y: n.y + n.h + u, w: W - 2 * m, size: u * 4, font: '@head', color: '@acc', lh: 1.1, upper: false });
      B.T('title', { bind: 'title', x: m, y: un.y + un.h + u * 2, w: W - 2 * m, size: u * 3, font: '@body', color: '@ink2', lh: 1.3 });
      B.T('date', { bind: 'date', x: W / 2, y: m, w: W / 2 - m, size: u * 2.2, font: '@label', wt: 500, color: '@ink2', align: 'right', lh: 1.2 });
      return;
    }
    numeral(B, { num: days, numBind: 'num', unitK: 'unit', numColor: style === 'gold' ? '@acc' : '@m2' });
  }
  /* a progress arc, drawn as an art kind so it caches like the rest */
  if (SCL.art) {
    SCL.art.draw = (orig => (x, kind, w, h, c, seed, p, doc, sc) => {
      if (kind !== '_arc') return orig(x, kind, w, h, c, seed, p, doc, sc);
      const u = Math.min(w, h) / 100; x.lineCap = 'round'; x.strokeStyle = SCL.col(doc, '@acc'); x.lineWidth = u * 4.2;
      x.beginPath(); x.arc(w / 2, h / 2, w / 2 - u * 0.1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p.frac || 0)); x.stroke();
    })(SCL.art.draw);
  }

  function speaker(B, style) {
    const { W, H, u, m } = B;
    const kick = B.v('kicker');
    if (style === 'full') {
      B.photo('photo', 0, 0, W, H, { filter: B.opt.duo ? 'duotone' : 'none', duo: ['@bg', '@pale'] });
      B.add({ id: 'shade', type: 'shape', x: 0, y: H * 0.45, w: W, h: H * 0.55, fill: { angle: 90, stops: [[0, '@bg/0'], [0.6, '@bg/0.85'], [1, '@bg']] }, bleed: true });
      B.word('wm', m, m, u * 3.4);
      const n = B.T('name', { bind: 'name', x: m, y: 0, w: W - 2 * m, size: titleSize(B, 0.8), maxH: H * 0.2, font: '@head', color: '@ink', lh: 1 });
      const r = B.T('role', { bind: 'role', x: m, y: 0, w: W - 2 * m, size: u * 2.8, font: '@label', color: '@acc', lh: 1.3, wt: 500 });
      const t = B.T('talk', { bind: 'talk', x: m, y: 0, w: (W - 2 * m) * 0.9, size: u * 3.2, font: '@body', color: '@ink2', lh: 1.3, accentColor: '@ink' });
      const k = B.T('kicker', { bind: 'kicker', x: m, y: 0, w: W - 2 * m, size: u * 2.3, font: '@label', upper: true, ls: 80, color: '@ink2', wt: 500 });
      B.fromBottom([k, n, r, t], H - m - u * 6, [u * 2, u * 1.5, u * 3, 0]);
      B.T('when', { text: `${B.v('dateShort')} · ${B.v('time')} · ${B.v('room')}`, x: m, y: H - m - u * 3, w: W - 2 * m, size: u * 2.2, font: '@label', color: '@ink2', lh: 1, wt: 500 });
      return;
    }
    if (style === 'split') {
      const pw = B.land ? W * 0.45 : W, ph = B.land ? H : H * 0.55;
      B.photo('photo', 0, 0, pw, ph, { filter: B.opt.duo ? 'duotone' : 'none', duo: ['@bg', '@pale'] });
      const tx = B.land ? pw + m : m, ty = B.land ? m : ph + u * 5, tw = B.land ? W - pw - 2 * m : W - 2 * m;
      const kh = B.K('kicker', tx, ty, tw, kick, { bind: 'kicker' });
      const n = B.T('name', { bind: 'name', x: tx, y: ty + kh + u * 2.4, w: tw, size: titleSize(B, 0.7), maxH: H * 0.18, font: '@head', lh: 1 });
      const r = B.T('role', { bind: 'role', x: tx, y: n.y + n.h + u * 1.4, w: tw, size: u * 2.6, font: '@label', color: '@acc', wt: 500, lh: 1.3 });
      B.T('talk', { bind: 'talk', x: tx, y: r.y + r.h + u * 3, w: tw, size: u * 3.2, font: '@body', color: '@ink', lh: 1.3, accentColor: '@acc' });
      B.T('when', { text: `${B.v('dateShort')} · ${B.v('time')} · ${B.v('room')}`, x: tx, y: H - m - u * 3, w: tw, size: u * 2.2, font: '@label', wt: 500, color: '@ink2', lh: 1 });
      B.mark('mark', B.land ? pw - u * 12 : W - m - u * 9, B.land ? H - u * 16 : ph - u * 6, u * 11);
      return;
    }
    // circle / arch portrait on artwork
    B.bg(null, { op: 0.45 });
    const mask = style === 'arch' ? 'arch' : 'circle', archK = style === 'arch' ? 1.22 : 1;
    // in portrait the photo takes what the words below leave (about 34u), so a square post keeps them on the page
    const ps = B.land ? H * 0.62 : Math.min(W * 0.56, (H - m * 2 - u * 9 - u * 34) / archK), px = B.land ? m : (W - ps) / 2, py = B.land ? (H - ps) / 2 : m + u * 9;
    const phH = ps * archK;
    B.add({ id: 'ring', type: 'shape', shape: mask === 'circle' ? 'ellipse' : 'arch', x: px - u * 2, y: py - u * 2, w: ps + u * 4, h: phH + u * (mask === 'circle' ? 4 : 2), stroke: '@acc', sw: u * 0.3 });
    B.photo('photo', px, py, ps, phH, { mask, filter: B.opt.duo ? 'duotone' : 'none', duo: ['@bg', '@pale'] });
    const tx = B.land ? px + ps + m : m, tw = B.land ? W - tx - m : W - 2 * m, al = B.land ? 'left' : 'center';
    let y = B.land ? m * 1.5 : py + phH + u * 5;
    const kh = B.K('kicker', tx, y, tw, kick, { bind: 'kicker', align: al, nodia: !B.land, color: B.theme.dark ? '@acc' : '@ink2' });
    const n = B.T('name', { bind: 'name', x: tx, y: y + kh + u * 2, w: tw, size: titleSize(B, B.land ? 0.55 : 0.62), maxH: H * 0.15, font: '@head', lh: 1.02, align: al });
    const r = B.T('role', { bind: 'role', x: tx, y: n.y + n.h + u * 1.2, w: tw, size: u * 2.5, font: '@label', color: '@ink2', wt: 500, lh: 1.3, align: al });
    B.T('talk', { bind: 'talk', x: tx + (B.land ? 0 : tw * 0.06), y: r.y + r.h + u * 3, w: tw * (B.land ? 1 : 0.88), size: u * 3, font: '@body', lh: 1.3, align: al, accentColor: '@acc' });
    B.T('when', { text: `${B.v('dateShort')} · ${B.v('time')} · ${B.v('room')}`, x: tx, y: H - m - u * 2.4, w: tw, size: u * 2.2, font: '@label', wt: 500, color: '@ink2', lh: 1, align: al });
    B.word('wm', m, m, u * 3, {});
  }

  function presenter(B, style) {
    const { W, H, u, m } = B;
    B.bg(style === 'quiet' ? 'dots' : null, { op: style === 'quiet' ? 0.6 : 0.4 });
    const kh = B.K('kicker', m, m, W - 2 * m, B.v('kicker'), { bind: 'kicker' });
    B.mark('mark', W - m - u * 9, m - u, u * 11);
    const track = B.T('track', { bind: 'track', x: m, y: m + kh + u * 6, w: W - 2 * m, size: u * 2.6, font: '@label', wt: 600, upper: true, ls: 80, color: '@bg', hl: '@acc', hlPad: 0.5, lh: 1.6 });
    track.x += u * 1.3;
    const t = B.T('talk', { bind: 'talk', x: m, y: track.y + track.h + u * 4, w: W - 2 * m, size: titleSize(B, style === 'big' ? 1.25 : 1), maxH: H * 0.45, font: '@head', accentColor: '@acc' });
    const n = B.T('name', { bind: 'name', x: m, y: t.y + t.h + u * 4, w: W - 2 * m, size: u * 4, font: '@body', wt: 500, lh: 1.2 });
    B.T('role', { bind: 'role', x: m, y: n.y + n.h + u, w: W - 2 * m, size: u * 2.6, font: '@label', color: '@ink2', lh: 1.3 });
    B.meta('meta', m, H - m - u * 12, W - 2 * m, [['l2', 'dateShort'], ['timeL', 'time'], ['roomL', 'room']], { cols: 3 });
  }

  function quote(B, style) {
    const { W, H, u, m } = B;
    if (style === 'art') B.art('band', 0, 0, W, H * 0.3, { bleed: true });
    else B.bg(style === 'marks' ? 'marks' : null, { op: style === 'calm' ? 0.18 : 0.3 });
    const qy = style === 'art' ? H * 0.3 + u * 6 : m + u * 4;
    B.T('qmark', { text: B.lang === 'ar' ? '«' : '“', x: m - u, y: qy - u * 4, w: u * 20, size: u * 22, font: '@accent', color: '@acc', lh: 0.9, upper: false });
    const doc = B.doc; const accent = doc.pair.accent;
    const q = B.T('quote', { bind: 'quote', x: m, y: qy + u * 10, w: W - 2 * m, size: titleSize(B, B.tall ? 1 : 0.85), maxH: H * (style === 'art' ? 0.38 : 0.5), font: accent, wt: 400, lh: 1.18, it: style !== 'calm', color: '@ink' });
    q.it = style !== 'calm' && !SCL.arDominant(q.text);
    B.line('qrule', m, q.y + q.h + u * 4, u * 8, { color: '@acc', sw: u * 0.35 });
    B.T('author', { bind: 'author', x: m, y: q.y + q.h + u * 6.5, w: W - 2 * m, size: u * 2.6, font: '@label', wt: 500, color: '@ink2', lh: 1.3 });
    B.word('wm', m, H - m - u * 3.2, u * 3);
    B.T('handle', { bind: 'handle', x: W / 2, y: H - m - u * 3, w: W / 2 - m, size: u * 2.2, font: '@label', color: '@ink2', align: 'right', lh: 1 });
  }

  function thanks(B, style) {
    const { W, H, u, m } = B;
    if (style === 'names') {
      B.bg(null, { op: 0.3 });
      B.word('wm', m, m, u * 3.4);
      const t = B.T('title', { bind: 'title', x: m, y: m + u * 9, w: W - 2 * m, size: titleSize(B, 0.85), maxH: H * 0.2, font: '@head', accentColor: '@acc' });
      const s = B.T('sub', { bind: 'sub', x: m, y: t.y + t.h + u * 2, w: W - 2 * m, size: u * 2.6, color: '@ink2', lh: 1.35 });
      const names = (B.v('list') || '').split('\n').filter(Boolean), cols = names.length > 8 ? 2 : 1;
      const top = s.y + s.h + u * 6, cw = (W - 2 * m - u * 4 * (cols - 1)) / cols;
      const per = Math.ceil(names.length / cols), rh = Math.min(u * 8, (H - m - u * 8 - top) / Math.max(1, per));
      names.forEach((nm, i) => { const c = Math.floor(i / per), rr = i % per;
        B.line('nr' + i, m + c * (cw + u * 4), top + rr * rh, cw);
        B.T('n' + i, { text: nm, x: m + c * (cw + u * 4), y: top + rr * rh + rh * 0.18, w: cw, size: Math.min(u * 4.2, rh * 0.5), font: '@body', lh: 1.2 }); });
      B.lockup('foot', m, H - m - u * 5, u * 5);
      return;
    }
    if (style === 'big') { bold(B); return; }
    formal(B);
  }

  /* room / session sign */
  function sign(B, style) {
    const { W, H, u, m } = B;
    if (style === 'arrow') {
      B.add({ id: 'side', type: 'shape', x: 0, y: 0, w: W, h: H * 0.16, fill: '@bg2', bleed: true });
      B.art('side-art', 0, 0, W, H * 0.16, { bleed: true, op: 0.8 });
      const dir = B.v('dir') || 'right';
      const rot = { right: 0, left: 180, up: -90, down: 90, upright: -45, upleft: -135 }[dir] || 0;
      const as = H * 0.5, ax = dir === 'left' || dir === 'upleft' ? m : W - m - as;
      B.add({ id: 'arrow', type: 'icon', icon: 'arrow', x: ax, y: H * 0.28, w: as, h: as, rot, color: '@acc', sw: 2.6 });
      const tx = dir === 'left' || dir === 'upleft' ? m + as + u * 4 : m, tw = W - as - m * 2 - u * 4;
      const d = B.T('dest', { bind: 'dest', x: tx, y: H * 0.3, w: tw, size: H * 0.16, maxH: H * 0.4, font: '@head', lh: 1 });
      if (B.bi || B.lang === 'ar') B.T('destAr', { bind: 'dest', arBind: 1, x: tx, y: d.y + d.h + u * 3, w: tw, size: H * 0.09, font: '@head', afont: '@ar', color: '@ink2', lh: 1.3, align: 'left', ls: 0, upper: false });
      B.word('wm', m, H - m - u * 3, u * 3); B.mark('mark', W - m - u * 6, H - m - u * 7, u * 7);
      return;
    }
    if (style === 'info') {
      B.bg(null, { op: 0.25 });
      const is = H * 0.34;
      B.add({ id: 'disc', type: 'shape', shape: 'ellipse', x: m, y: (H - is) / 2, w: is, h: is, fill: '@bg2', stroke: '@acc', sw: u * 0.4 });
      B.add({ id: 'icon', type: 'icon', icon: B.v('icon') || 'info', x: m + is * 0.22, y: (H - is) / 2 + is * 0.22, w: is * 0.56, h: is * 0.56, color: '@ink', sw: 1.6 });
      const tx = m + is + u * 6, tw = W - tx - m;
      const d = B.T('dest', { bind: 'dest', x: tx, y: H * 0.3, w: tw, size: H * 0.13, maxH: H * 0.3, font: '@head', lh: 1 });
      if (B.bi || B.lang === 'ar') B.T('destAr', { bind: 'dest', arBind: 1, x: tx, y: d.y + d.h + u * 2, w: tw, size: H * 0.075, font: '@head', afont: '@ar', color: '@ink2', lh: 1.3, ls: 0, upper: false });
      B.T('body', { bind: 'room', x: tx, y: H * 0.72, w: tw, size: u * 3.4, font: '@label', color: '@acc', wt: 500 });
      B.word('wm', m, m, u * 3);
      return;
    }
    // room sign: room big, then the session and time
    B.add({ id: 'band', type: 'shape', x: 0, y: 0, w: W * 0.34, h: H, fill: '@bg2', bleed: true });
    B.art('band-art', 0, 0, W * 0.34, H, { bleed: true, op: style === 'quiet' ? 0.35 : 0.9 });
    B.mark('mark', W * 0.17 - H * 0.16, H / 2 - H * 0.19, H * 0.38, { outline: style === 'quiet', sw: u * 0.5 });
    const tx = W * 0.34 + m, tw = W - tx - m;
    const kh = B.K('kicker', tx, m, tw, B.v('dateShort'), { bind: 'dateShort' });
    const rm = B.T('room', { bind: 'room', x: tx, y: m + kh + u * 3, w: tw, size: H * 0.22, maxH: H * 0.3, font: '@head', lh: 1 });
    const t = B.T('talk', { bind: 'talk', x: tx, y: rm.y + rm.h + u * 4, w: tw, size: u * 5.4, maxH: H * 0.24, font: '@body', lh: 1.2, accentColor: '@acc' });
    B.T('time', { bind: 'time', x: tx, y: t.y + t.h + u * 3, w: tw, size: u * 4.4, font: '@label', wt: 500, color: '@acc', lh: 1 });
    B.word('wm', tx, H - m - u * 3.4, u * 3.4);
  }

  function badge(B, style) {
    const { W, H, u, m } = B;
    const role = B.v('badgeRole') || 'Presenter';
    const roleCol = { Presenter: '@m2', Attendee: '@ink2', Speaker: '@acc', Committee: '@ink', Volunteer: '#3E9A74', Guest: '#7A5BA6', Press: '#B5543C', Judge: '@acc' }[role] || '@m2';
    const hole = B.opt.hole !== false;
    if (hole) B.add({ id: 'hole', type: 'shape', shape: 'pill', x: W / 2 - u * 7, y: u * 4, w: u * 14, h: u * 3.2, stroke: '@line', sw: u * 0.25, lock: 1 });
    if (style === 'art') {
      const ah = H * (B.land ? 0.42 : 0.36);
      B.add({ id: 'panel', type: 'shape', x: 0, y: 0, w: W, h: ah, fill: '@bg2', bleed: true });
      B.art('band', 0, 0, W, ah, { bleed: true });
      B.word('wm', m, ah - u * 8, u * 4.5, { color: '@ink' });
    } else if (style === 'lockup') {
      B.lockup('foot', m, m + u * 6, B.land ? u * 11.5 : u * 9, { w: W - 2 * m - u * 12 });
      B.bg('lattice', { op: 0.12 });
    } else {
      B.bg(null, { op: 0.18 });
      B.mark('mark', m, m + u * 6, u * 15);
      B.word('wm', W - m - u * 30, m + u * 9, u * 4.5, { align: 'right', w: u * 30 });
    }
    const top = style === 'art' ? H * (B.land ? 0.42 : 0.36) + u * 6 : H * 0.38;
    const n = B.T('name', { bind: 'name', x: m, y: top, w: W - 2 * m, size: Math.min(W * 0.15, H * 0.13), maxH: H * 0.28, font: '@head', lh: 1.02, fit: 'shrink' });
    if (B.bi || B.lang === 'ar') { const na = B.T('nameAr', { bind: 'name', arBind: 1, x: m, y: n.y + n.h + u, w: W - 2 * m, size: Math.min(W * 0.07, H * 0.06), font: '@head', afont: '@ar', color: '@ink2', ls: 0, upper: false, lh: 1.3 }); n._after = na; }
    const after = n._after || n;
    B.T('role', { bind: 'role', x: m, y: after.y + after.h + u * 2.4, w: W - 2 * m, size: u * 5.2, maxH: H * 0.14, font: '@body', color: '@ink2', lh: 1.25 });
    const bh = H * 0.12;
    B.add({ id: 'role-bar', type: 'shape', x: 0, y: H - bh, w: W, h: bh, fill: roleCol, bleed: true });
    B.T('role-label', { text: role.toUpperCase(), x: m, y: H - bh + bh * 0.28, w: W - 2 * m, size: bh * 0.36, font: '@label', wt: 600, ls: 160, color: role === 'Committee' || role === 'Attendee' ? '@bg' : '#FFFFFF', align: 'center', lh: 1.2 });
  }

  function certificate(B, style) {
    const { W, H, u, m } = B;
    const ornate = style === 'ornate' || style === 'gold';
    if (ornate) B.bg('lattice', { op: style === 'gold' ? 0.5 : 0.35 });
    if (style === 'art') B.art('band', 0, 0, W * 0.3, H, { bleed: true });
    const fx = style === 'art' ? W * 0.3 + m * 0.6 : m * 0.6, fy = m * 0.6, fw = W - fx - m * 0.6, fh = H - fy * 2;
    B.add({ id: 'sheet', type: 'shape', x: fx, y: fy, w: fw, h: fh, fill: '@bg' });
    B.add({ id: 'frame-1', type: 'shape', x: fx + u * 1.6, y: fy + u * 1.6, w: fw - u * 3.2, h: fh - u * 3.2, stroke: ornate ? '@acc' : '@line', sw: u * (ornate ? 0.3 : 0.16) });
    if (style !== 'modern') B.add({ id: 'frame-2', type: 'shape', x: fx + u * 2.6, y: fy + u * 2.6, w: fw - u * 5.2, h: fh - u * 5.2, stroke: '@line', sw: u * 0.12 });
    if (style === 'art') B.mark('mark', W * 0.15 - u * 9, H / 2 - u * 11, u * 22);
    const cx = fx + u * 8, cw = fw - u * 16, al = style === 'modern' ? 'left' : 'center';
    let y = fy + u * 7;
    if (style !== 'art') { B.crest('crest', al === 'center' ? fx + fw / 2 - u * 4.8 : cx, y, u * 12); y += u * 15; }
    else { B.crest('crest', cx, y, u * 10); y += u * 13; }
    const k = B.T('certType', { bind: 'certType', x: cx, y, w: cw, size: u * 5.4, font: '@head', align: style === 'art' ? 'left' : al, lh: 1.1, accentColor: '@acc' });
    const l = B.T('certLine', { bind: 'certLine', x: cx, y: k.y + k.h + u * 3, w: cw, size: u * 2.4, font: '@label', color: '@ink2', align: style === 'art' ? 'left' : al, upper: true, ls: 80, wt: 500 });
    const n = B.T('name', { bind: 'name', x: cx, y: l.y + l.h + u * 2.6, w: cw, size: u * 8, maxH: u * 11, font: doc_accent(B), it: true, align: style === 'art' ? 'left' : al, color: style === 'gold' ? '@acc' : '@ink', lh: 1.1 });
    const rl = B.line('name-rule', style === 'art' || al === 'left' ? cx : fx + fw / 2 - cw * 0.3, n.y + n.h + u * 1.2, cw * (style === 'art' || al === 'left' ? 0.7 : 0.6), { color: '@acc', sw: u * 0.18 });
    B.T('certFor', { bind: 'certFor', x: style === 'art' || al === 'left' ? cx : cx + cw * 0.08, y: rl.y + u * 3.4, w: cw * (style === 'art' || al === 'left' ? 0.9 : 0.84), size: u * 2.6, font: '@body', color: '@ink', align: style === 'art' ? 'left' : al, lh: 1.45 });
    const sy = fy + fh - u * 13, sw = cw * 0.32;
    ['sig1', 'sig2'].forEach((sk, i) => {
      const sx = i === 0 ? cx + (style === 'art' ? 0 : cw * 0.04) : cx + cw - sw - (style === 'art' ? 0 : cw * 0.04);
      B.line(sk + '-line', sx, sy, sw, { color: '@ink2', sw: Math.max(1, u * 0.12) });
      B.T(sk, { bind: sk, x: sx, y: sy + u * 1.4, w: sw, size: u * 2, font: '@label', color: '@ink2', align: 'center', lh: 1.35 });
    });
    B.T('date', { bind: 'date', x: fx + fw / 2 - cw * 0.15, y: sy + u * 1.4, w: cw * 0.3, size: u * 2, font: '@label', color: '@ink2', align: 'center', lh: 1.35 });
    if (style === 'gold' || style === 'ornate') B.add({ id: 'seal', type: 'shape', shape: 'star8', x: fx + fw / 2 - u * 4.5, y: sy - u * 12, w: u * 9, h: u * 9, fill: '@acc', op: 0.95 });
    if (style === 'gold' || style === 'ornate') B.mark('seal-mark', fx + fw / 2 - u * 2.2, sy - u * 10.3, u * 5.6, { colors: ['@bg', '@bg', '@bg'] });
  }
  function doc_accent(B) { return B.pair.accent || 'serif'; }

  function programme(B, style) {
    const { W, H, u, m } = B;
    const rows = (B.v('rows') || '').split('\n').map(r => r.split('|').map(s => s.trim())).filter(r => r[0] || r[1]);
    const hh = style === 'band' ? H * 0.22 : H * 0.16;
    if (style === 'band') { B.add({ id: 'head-bg', type: 'shape', x: 0, y: 0, w: W, h: hh, fill: '@bg2', bleed: true }); B.art('head-art', 0, 0, W, hh, { bleed: true }); }
    else B.art('head-art', W * 0.55, 0, W * 0.45, hh, { bleed: true, op: 0.6 });
    B.word('wm', m, m, u * 3.6);
    const t = B.T('title', { text: B.lang === 'ar' ? 'البرنامج' : 'Programme', x: m, y: Math.max(m + u * 6, hh - u * 11), w: W - 2 * m, size: u * 8, font: '@head', lh: 1, upper: false });
    B.T('date', { bind: 'date', x: m, y: hh + u * 3, w: W - 2 * m, size: u * 2.6, font: '@label', wt: 500, color: '@acc' });
    const top = hh + u * 10, avail = H - m - u * 9 - top, rh = Math.min(u * 13, avail / Math.max(1, rows.length));
    const c1 = u * 14, c3 = W * 0.22;
    rows.forEach((r, i) => {
      const y = top + i * rh, brk = /break|coffee|lunch|استراحة/i.test(r[1] || '');
      if (style === 'zebra' && i % 2 === 0) B.add({ id: 'zr' + i, type: 'shape', x: m - u, y, w: W - 2 * m + u * 2, h: rh, fill: '@bg2' });
      else B.line('rr' + i, m, y, W - 2 * m);
      B.T('t' + i, { text: r[0] || '', x: m, y: y + rh * 0.22, w: c1, size: Math.min(u * 2.8, rh * 0.36), font: '@label', wt: 600, color: brk ? '@ink2' : '@acc', lh: 1.2 });
      B.T('s' + i, { text: r[1] || '', x: m + c1, y: y + rh * 0.2, w: W - 2 * m - c1 - c3, size: Math.min(u * 3.2, rh * 0.38), font: brk ? '@body' : '@body', it: brk, color: brk ? '@ink2' : '@ink', lh: 1.2, wt: brk ? 400 : 500 });
      B.T('r' + i, { text: r[2] || '', x: W - m - c3, y: y + rh * 0.24, w: c3, size: Math.min(u * 2.5, rh * 0.32), font: '@label', color: '@ink2', align: 'right', lh: 1.2 });
    });
    B.lockup('foot', m, H - m - u * 5, u * 5);
    B.qr('qr', W - m - u * 9, H - m - u * 9, u * 9);
  }

  function slide(B, style) {
    const { W, H, u, m } = B;
    if (style === 'next') {
      B.art('band', W * 0.62, 0, W * 0.38, H, { bleed: true });
      B.photo('photo', W * 0.62 + (W * 0.38 - H * 0.5) / 2, H * 0.22, H * 0.5, H * 0.5, { mask: 'circle', filter: B.opt.duo ? 'duotone' : 'none', duo: ['@bg', '@pale'], stroke: '@acc', sw: u * 0.4 });
      const kh = B.K('kicker', m, m, W * 0.5, B.lang === 'ar' ? 'التالي' : 'Up next', {});
      const t = B.T('talk', { bind: 'talk', x: m, y: m + kh + u * 4, w: W * 0.52, size: titleSize(B, 0.55), maxH: H * 0.45, font: '@head', accentColor: '@acc' });
      const n = B.T('name', { bind: 'name', x: m, y: t.y + t.h + u * 4, w: W * 0.52, size: u * 4.6, font: '@body', wt: 500 });
      B.T('role', { bind: 'role', x: m, y: n.y + n.h + u, w: W * 0.52, size: u * 3, font: '@label', color: '@ink2' });
      B.T('when', { text: `${B.v('time')} · ${B.v('room')}`, x: m, y: H - m - u * 4, w: W * 0.5, size: u * 3, font: '@label', wt: 500, color: '@acc' });
      return;
    }
    if (style === 'break') {
      B.bg('mesh', { op: 1 });
      B.add({ id: 'icon', type: 'icon', icon: 'coffee', x: W / 2 - u * 8, y: H * 0.18, w: u * 16, h: u * 16, color: '@acc', sw: 1.4 });
      const t = B.T('title', { text: B.lang === 'ar' ? 'استراحة' : 'Break', x: m, y: H * 0.18 + u * 22, w: W - 2 * m, size: H * 0.16, font: '@head', align: 'center', lh: 1 });
      B.T('time', { text: (B.lang === 'ar' ? 'نعود الساعة ' : 'Back at ') + B.v('time'), x: m, y: t.y + t.h + u * 3, w: W - 2 * m, size: u * 4.4, font: '@label', color: '@ink', align: 'center' });
      B.word('wm', W / 2 - u * 10, H - m - u * 3.4, u * 3.4, { align: 'center', w: u * 20 });
      return;
    }
    if (style === 'qa') {
      B.bg('glyphs', { op: 0.5 });
      const t = B.T('title', { text: B.lang === 'ar' ? 'أسئلة ونقاش' : 'Questions *&* discussion', x: m, y: H * 0.34, w: W - 2 * m, size: H * 0.14, font: '@head', align: 'center', lh: 1, accentColor: '@acc' });
      B.T('handle', { bind: 'handle', x: m, y: t.y + t.h + u * 4, w: W - 2 * m, size: u * 3.6, font: '@label', color: '@ink2', align: 'center' });
      return;
    }
    if (style === 'section') { numeral(B, { num: B.v('num') || '01', unit: true }); return; }
    if (style === 'welcome') { formal(B); return; }
    split(B);
  }

  function tent(B, style) {
    // A4 landscape folded along the middle: the top half is printed upside down so both faces read upright
    const { W, H, u, m } = B;
    const half = H / 2;
    const face = (pre, y0, rot) => {
      const g = [];
      const push = e => { g.push(e); return e; };
      const n0 = B.doc.els.length;
      B.art(pre + 'art', 0, y0, W, half, { op: style === 'quiet' ? 0.18 : 0.4, salt: 0 });
      B.mark(pre + 'mark', m, y0 + m * 0.7, u * 9);
      B.word(pre + 'wm', W - m - u * 22, y0 + m * 0.7 + u * 3, u * 3.2, { align: 'right', w: u * 22 });
      const n = B.T(pre + 'name', { bind: 'name', x: m, y: y0 + half * 0.36, w: W - 2 * m, size: half * 0.2, maxH: half * 0.3, font: '@head', align: 'center', lh: 1 });
      B.T(pre + 'role', { bind: 'role', x: m, y: n.y + n.h + u * 2, w: W - 2 * m, size: u * 3.6, font: '@body', color: '@ink2', align: 'center', lh: 1.3 });
      if (rot) for (const e of B.doc.els.slice(n0)) { e.y = half - (e.y - y0) - e.h + 0; e.rot = 180; e.x = W - e.x - e.w; }
    };
    face('b-', half, false);
    face('t-', 0, true);
    B.add({ id: 'fold', type: 'line', x: 0, y: half - 2, w: W, h: 4, stroke: '@line', sw: 2, dash: [14, 10], lock: 1 });
  }

  function highlight(B) {
    const { W, H, u, m } = B;
    B.bg(null, { op: 0.5 });
    const d = W * 0.6, cx = (W - d) / 2, cy = (H - d) / 2;
    B.add({ id: 'disc', type: 'shape', shape: 'ellipse', x: cx, y: cy, w: d, h: d, fill: '@bg2', stroke: '@acc', sw: u * 0.6 });
    B.add({ id: 'icon', type: 'icon', icon: B.v('icon') || 'mic', x: cx + d * 0.25, y: cy + d * 0.25, w: d * 0.5, h: d * 0.5, color: '@ink', sw: 1.5 });
    B.T('label', { bind: 'label', x: m, y: cy + d + u * 6, w: W - 2 * m, size: u * 5, font: '@head', align: 'center', lh: 1.1 });
  }

  /* ---------- the template list ---------- */
  const PROMO = [['editorial', 'Editorial grid', editorial], ['formal', 'Formal, centred', formal], ['split', 'Split', split], ['numeral', 'Big numeral', numeral], ['arch', 'Arch window', arch], ['bold', 'Bold type', bold], ['bilingual', 'Bilingual', bilingual], ['minimal', 'Minimal', minimal], ['frame', 'Framed', frame], ['ribbon', 'Ribbon', ribbon], ['markhero', 'Mark hero', markHero], ['card', 'Card', card]];
  const ART_FOR = { editorial: 'flow', formal: 'lattice', split: 'rings', numeral: 'contours', arch: 'arches', bold: 'glyphs', bilingual: 'contours', minimal: 'mesh', frame: 'lattice', ribbon: 'halftone', markhero: 'bauhaus', card: 'flow' };
  const THEME_FOR = { editorial: 'paper', formal: 'navy', split: 'navy', numeral: 'paper', arch: 'midnight', bold: 'navy', bilingual: 'sand', minimal: 'white', frame: 'ivory', ribbon: 'dusk', markhero: 'paper', card: 'blue' };
  const PAIR_FOR = { editorial: 'house', formal: 'literary', split: 'house', numeral: 'wide', arch: 'modern', bold: 'poster', bilingual: 'calligraphic', minimal: 'modern', frame: 'classic', ribbon: 'bricolage', markhero: 'syne', card: 'grotesk' };
  const TPLS = [];
  const add = t => TPLS.push(t);
  const CATS = SCL.CATEGORIES = [
    { id: 'poster', label: 'Posters', icon: 'book', fmts: ['a3', 'a4', 'a2', 'a3l', 'rollup'] },
    { id: 'post', label: 'Instagram posts', icon: 'camera', fmts: ['ig45', 'ig11', 'wa'] },
    { id: 'story', label: 'Stories', icon: 'camera', fmts: ['story'] },
    { id: 'deadline', label: 'Deadline reminders', icon: 'clock', fmts: ['ig45', 'story', 'ig11'] },
    { id: 'countdown', label: 'Countdowns', icon: 'calendar', fmts: ['ig45', 'story', 'ig11', 'slide'] },
    { id: 'speaker', label: 'Speaker cards', icon: 'mic', fmts: ['ig45', 'story', 'ig11', 'slide'] },
    { id: 'presenter', label: 'Presenter cards', icon: 'pen', fmts: ['ig45', 'story', 'ig11'] },
    { id: 'quote', label: 'Quote cards', icon: 'quote', fmts: ['ig45', 'ig11', 'story'] },
    { id: 'thanks', label: 'Thank-you posts', icon: 'star', fmts: ['ig45', 'ig11', 'story', 'slide'] },
    { id: 'slide', label: 'Slides & hall screens', icon: 'globe', fmts: ['slide'] },
    { id: 'banner', label: 'Banners & headers', icon: 'globe', fmts: ['web', 'email', 'rollup', 'wa'] },
    { id: 'sign', label: 'Room & direction signs', icon: 'door', fmts: ['a4l', 'a3l'] },
    { id: 'badge', label: 'Name badges', icon: 'users', fmts: ['a6', 'badge43'] },
    { id: 'tent', label: 'Table tents', icon: 'users', fmts: ['tent'] },
    { id: 'certificate', label: 'Certificates', icon: 'award', fmts: ['a4l'] },
    { id: 'programme', label: 'Programme sheets', icon: 'calendar', fmts: ['a4', 'a3'] },
    { id: 'highlight', label: 'Story highlight covers', icon: 'star', fmts: ['story'] }
  ];
  const NOSETTLE = { bilingual: 1 };
  for (const [id, name, fn] of PROMO) {
    add({ id: 'poster-' + id, cat: 'poster', name, fields: promoFields, build: fn, noSettle: NOSETTLE[id], art: ART_FOR[id], theme: THEME_FOR[id], pair: PAIR_FOR[id] });
    add({ id: 'post-' + id, cat: 'post', name, fields: promoFields, build: fn, noSettle: NOSETTLE[id], art: ART_FOR[id], theme: THEME_FOR[id], pair: PAIR_FOR[id] });
    add({ id: 'story-' + id, cat: 'story', name, fields: promoFields, build: fn, noSettle: NOSETTLE[id], art: ART_FOR[id], theme: THEME_FOR[id], pair: PAIR_FOR[id] });
  }
  for (const id of ['editorial', 'split', 'numeral', 'minimal', 'markhero', 'bilingual', 'arch', 'formal'])
    add({ id: 'banner-' + id, cat: 'banner', name: PROMO.find(p => p[0] === id)[1], fields: promoFields, build: PROMO.find(p => p[0] === id)[2], noSettle: NOSETTLE[id], art: ART_FOR[id], theme: THEME_FOR[id], pair: PAIR_FOR[id] });
  const DL = { kicker: 'Last call', title: 'Abstracts close *soon*.', sub: `Send your 250-word abstract by ${SCL.fmtDate(dl, 'wd')}.` };
  const DL_AR = { kickerAr: 'تذكير', titleAr: 'آخر يوم للتقديم', subAr: `أرسل ملخص بحثك قبل ${SCL.fmtDate(dl, 'ar')}.` };
  for (const id of ['numeral', 'bold', 'editorial', 'card', 'ribbon', 'minimal'])
    add({ id: 'deadline-' + id, cat: 'deadline', name: PROMO.find(p => p[0] === id)[1], fields: promoFields.concat(['num']), defaults: { ...DL, ...DL_AR, num: String(SCL.daysTo(dl)) }, build: id === 'numeral' ? B => numeral(B, { num: String(SCL.daysTo(dl, B.opt.now)) }) : PROMO.find(p => p[0] === id)[2], art: ART_FOR[id], theme: id === 'numeral' ? 'gold' : THEME_FOR[id], pair: PAIR_FOR[id] });
  const CDF = ['target', 'num', 'unit', 'title', 'kicker', 'sub', 'date', 'dept', 'uni'];
  const CD = { title: 'Until SCLLLT*15*', kicker: 'Countdown', titleAr: 'باقٍ على المؤتمر', kickerAr: 'العد التنازلي' };   // Arabic to be checked, like the rest
  [['numeral', 'Big number', 'navy'], ['gold', 'Gold number', 'paper'], ['ring', 'Progress ring', 'midnight'], ['grid', 'Dot calendar', 'ivory']].forEach(([s, n, th]) =>
    add({ id: 'countdown-' + s, cat: 'countdown', name: n, noSettle: s === 'ring', fields: CDF, defaults: CD, build: B => countdown(B, s), art: s === 'ring' ? 'orbits' : 'contours', theme: th, pair: s === 'grid' ? 'grotesk' : 'wide' }));
  const SPF = ['kicker', 'name', 'role', 'talk', 'dateShort', 'time', 'room'];
  const SP = { kicker: 'Keynote speaker', name: 'Speaker name', role: 'Title, university', talk: 'Title of the *keynote* talk' };
  [['circle', 'Round portrait', 'navy', 'rings'], ['arch', 'Arch portrait', 'sand', 'dunes'], ['full', 'Full photo', 'navy', 'rings'], ['split', 'Split', 'paper', 'flow']].forEach(([s, n, th, art]) =>
    add({ id: 'speaker-' + s, cat: 'speaker', name: n, fields: SPF, defaults: SP, photo: 1, build: B => speaker(B, s), art, theme: th, pair: s === 'arch' ? 'literary' : 'house' }));
  const PRF = ['kicker', 'track', 'talk', 'name', 'role', 'dateShort', 'time', 'room'];
  const PR = { kicker: 'I’m presenting at SCLLLT15', talk: 'Title of my *paper*', name: 'Your name', role: 'BA English, Sultan Qaboos University' };
  [['card', 'Presenter card', 'navy', 'flow'], ['big', 'Big title', 'paper', 'glyphs'], ['quiet', 'Quiet', 'white', 'dots']].forEach(([s, n, th, art]) =>
    add({ id: 'presenter-' + s, cat: 'presenter', name: n, fields: PRF, defaults: PR, build: B => presenter(B, s), art, theme: th, pair: s === 'big' ? 'bricolage' : 'house' }));
  [['italic', 'Italic serif', 'navy', 'rings'], ['calm', 'Calm', 'ivory', 'mesh'], ['art', 'Art band', 'paper', 'lattice'], ['marks', 'Mark pattern', 'blue', 'marks']].forEach(([s, n, th, art]) =>
    add({ id: 'quote-' + s, cat: 'quote', name: n, fields: ['quote', 'author', 'handle'], build: B => quote(B, s), art, theme: th, pair: s === 'calm' ? 'classic' : 'literary' }));
  const TH_ = { title: 'Thank *you*.', sub: 'To every presenter, volunteer and guest who made SCLLLT15.', kicker: 'With gratitude', v1: '', v2: '', v3: '', v1Ar: '', v2Ar: '', v3Ar: '' };
  [['names', 'Names list', 'paper', 'flow'], ['big', 'Big words', 'navy', 'glyphs'], ['formal', 'Formal', 'midnight', 'lattice']].forEach(([s, n, th, art]) =>
    add({ id: 'thanks-' + s, cat: 'thanks', name: n, fields: ['title', 'sub', 'kicker', 'list', 'dept', 'uni', 'l1', 'v1', 'l2', 'v2', 'l3', 'v3'], defaults: TH_, build: B => thanks(B, s), art, theme: th, pair: 'literary' }));
  [['title', 'Title slide', 'navy', 'rings'], ['welcome', 'Welcome', 'midnight', 'lattice'], ['section', 'Section number', 'paper', 'contours'], ['next', 'Up next', 'navy', 'flow'], ['break', 'Break', 'dusk', 'mesh'], ['qa', 'Questions', 'navy', 'glyphs']].forEach(([s, n, th, art]) =>
    add({ id: 'slide-' + s, cat: 'slide', name: n, fields: s === 'next' ? SPF : s === 'break' ? ['time'] : s === 'qa' ? ['handle'] : s === 'section' ? ['num', 'kicker', 'title', 'sub'] : promoFields, defaults: s === 'section' ? { num: '01', kicker: 'Session one', title: 'Language *in* use', sub: 'Hall A' } : s === 'next' ? SP : { kicker: 'Welcome to', title: 'Where ideas *become* language.' }, photo: s === 'next' ? 1 : 0, build: B => slide(B, s), art, theme: th, pair: 'house' }));
  const SG = { dest: 'Registration', room: 'Hall A', talk: 'Session: *Language and identity*', time: '10:30 – 12:00' };
  [['room', 'Room sign', 'navy', 'flow'], ['quiet', 'Room sign, quiet', 'paper', 'rings'], ['arrow', 'Direction arrow', 'navy', 'halftone'], ['info', 'Info sign with icon', 'paper', 'dots']].forEach(([s, n, th, art]) =>
    add({ id: 'sign-' + s, cat: 'sign', name: n, fields: s === 'arrow' ? ['dest', 'dir'] : s === 'info' ? ['dest', 'icon', 'room'] : ['room', 'talk', 'time', 'dateShort'], defaults: s === 'info' ? { dest: 'Prayer room', icon: 'prayer', room: 'Ground floor, left of the foyer' } : SG, build: B => sign(B, s), art, theme: th, pair: 'house', batch: s === 'room' || s === 'quiet' ? 'room' : 'dest' }));
  const BD = { name: 'Full name', role: 'Affiliation' };
  [['mark', 'Mark', 'white', 'rings'], ['art', 'Artwork top', 'paper', 'flow'], ['lockup', 'University lockup', 'white', 'lattice']].forEach(([s, n, th, art]) =>
    add({ id: 'badge-' + s, cat: 'badge', name: n, fields: ['name', 'role', 'badgeRole'], defaults: BD, build: B => badge(B, s), art, theme: th, pair: 'house', batch: 'name' }));
  [['quiet', 'Quiet', 'white', 'rings'], ['art', 'Artwork', 'paper', 'flow']].forEach(([s, n, th, art]) =>
    add({ id: 'tent-' + s, cat: 'tent', name: n, fields: ['name', 'role'], defaults: { name: 'Full name', role: 'Keynote speaker' }, build: B => tent(B, s), art, theme: th, pair: 'house', batch: 'name' }));
  [['classic', 'Classic', 'ivory', 'lattice', 'classic'], ['ornate', 'Ornate lattice', 'white', 'lattice', 'literary'], ['gold', 'Gold seal', 'ivory', 'lattice', 'literary'], ['modern', 'Modern', 'white', 'rings', 'house'], ['art', 'Artwork side', 'paper', 'flow', 'modern']].forEach(([s, n, th, art, pr]) =>
    add({ id: 'cert-' + s, cat: 'certificate', name: n, fields: ['certType', 'certLine', 'name', 'certFor', 'date', 'sig1', 'sig2'], defaults: { name: 'Recipient name' }, build: B => certificate(B, s), art, theme: th, pair: pr, batch: 'name' }));
  [['lines', 'Hairlines', 'paper', 'flow'], ['band', 'Artwork band', 'white', 'lattice'], ['zebra', 'Striped rows', 'white', 'rings']].forEach(([s, n, th, art]) =>
    add({ id: 'prog-' + s, cat: 'programme', name: n, fields: ['rows', 'date', 'link', 'dept', 'uni'], build: B => programme(B, s), art, theme: th, pair: 'house' }));
  add({ id: 'highlight-icon', cat: 'highlight', name: 'Icon cover', fields: ['icon', 'label'], build: highlight, art: 'rings', theme: 'navy', pair: 'house' });
  SCL.TEMPLATES = TPLS;
  SCL.tplById = id => TPLS.find(t => t.id === id) || TPLS[0];


  /* Keep the headline column clear of what sits below it (details, lockup, a big number):
     if the stack runs into them, the headline steps down in size until it fits. */
  const COL = ['title', 'titleAr', 'sub', 'unit', 'talk', 'name', 'role', 'quote', 'author'];
  const FLOOR = /^(meta-|foot-|qr$|date$|place$|when$|num$|mark$|card-|cell0$)/;
  function settle(doc, u) {
    const col = doc.els.filter(e => COL.includes(e.id) && e.type === 'text' && !e.hidden && e.h > 0).sort((a, b) => a.y - b.y);
    if (col.length < 2) return;
    const top = col[0], x0 = Math.min(...col.map(e => e.x)), x1 = Math.max(...col.map(e => e.x + e.w));
    const floorEls = doc.els.filter(e => FLOOR.test(e.id) && !e.hidden && !col.includes(e) && e.type !== 'art' && (e._top ?? e.y) > top.y + 2 && e.x < x1 && e.x + e.w > x0 && e.h > 0 && !(e.w >= doc.w * 0.98 && e.h >= doc.h * 0.5));
    if (!floorEls.length) return;
    const floor = Math.min(...floorEls.map(e => e._top ?? e.y)) - u * 3;
    const gaps = col.map((e, i) => i ? e.y - (col[i - 1].y + col[i - 1].h) : 0);
    const flex = col.filter(e => ['title', 'titleAr', 'talk', 'quote', 'name'].includes(e.id));
    for (let n = 0; n < 24; n++) {
      const last = col[col.length - 1]; if (last.y + last.h <= floor) return;
      for (const e of (n < 16 ? flex : col)) { e.size *= 0.94; const L = SCL.measure(doc, { ...e, h: 0, fit: 'none' }); e.h = L.h; e._tw = L.w; }
      for (let i = 1; i < col.length; i++) col[i].y = col[i - 1].y + col[i - 1].h + Math.max(u * 0.8, gaps[i] * (n < 8 ? 1 : 0.85));
    }
  }

  /* ---------- state to design ---------- */
  SCL.defaultState = function (tplId, prev) {
    // a new template brings its own colours, type and artwork unless "keep my style" is on;
    // the words, photos, language and switches always carry over
    const t = SCL.tplById(tplId), cat = CATS.find(c => c.id === t.cat);
    const keep = prev && prev.keepStyle;
    const fmt = prev && cat.fmts.includes(prev.fmt) ? prev.fmt : cat.fmts[0];
    return {
      v: 1, tpl: t.id, cat: t.cat, fmt, keepStyle: !!(prev && prev.keepStyle),
      theme: keep ? prev.theme : t.theme || 'navy', pair: keep ? prev.pair : t.pair || 'house', arFont: prev?.arFont || null,
      art: keep ? prev.art : t.art || 'rings', seed: prev?.seed || 1, lang: prev?.lang || 'en',
      artP: keep ? { ...(prev.artP || {}) } : {}, artOp: undefined,
      content: { ...(prev?.content || {}) }, photos: { ...(prev?.photos || {}) }, over: {}, extra: [], opt: { ...(prev?.opt || {}) }, grain: prev?.grain || 0
    };
  };
  SCL.fieldValue = (state, k, ar) => { const t = SCL.tplById(state.tpl), c = state.content || {}; const key = ar ? k + 'Ar' : k;
    if (c[key] !== undefined) return c[key]; const d = t.defaults || {}; if (d[key] !== undefined) return d[key]; return FL[k] ? (ar ? (FL[k].ar ?? '') : FL[k].def) : ''; };
  SCL.build = function (state) {
    const t = SCL.tplById(state.tpl), f = SCL.FORMATS[state.fmt] || SCL.FORMATS[CATS.find(c => c.id === t.cat).fmts[0]];
    const pair = { ...SCL.pairById(state.pair) }; if (state.arFont) pair.ar = state.arFont;
    // a palette made by the Ideas panel travels inside the state, so saved designs keep it
    const theme = state.palette ? { ...SCL.themeById('navy'), ...state.palette, id: 'custom' } : SCL.themeById(state.theme);
    const doc = { w: f.w, h: f.h, fmt: f.id, theme, pair, bg: '@bg', els: [], grain: state.grain || 0, _content: state.content };
    // template defaults sit under what the person typed
    const content = { ...(t.defaults || {}), ...(state.content || {}) };
    const B = makeB(doc, { ...state, content }, t);
    t.build(B);
    if (!t.noSettle) settle(doc, B.u);
    // Arabic only: mirror the layout so it reads right to left
    if (state.lang === 'ar') for (const e of doc.els) {
      if (e.bleed && e.x <= 0 && e.w >= doc.w) continue;
      e.x = doc.w - e.x - e.w;
      if (e.type === 'text') e.align = e.align === 'left' ? 'right' : e.align === 'right' ? 'left' : e.align;
    }
    // the person's own changes: moved, resized, recoloured or hidden elements
    const over = state.over || {};
    for (const e of doc.els) {
      const o = over[e.id]; if (!o) continue;
      Object.assign(e, o);
      if (e.type === 'text' && !o.h && (o.size || o.w || o.text !== undefined)) e.h = SCL.measure(doc, { ...e, h: 0, fit: 'none' }).h;
    }
    for (const x of state.extra || []) { const e = { ...x, ...(over[x.id] || {}) }; if (e.type === 'text' && !(over[x.id] || {}).h) e.h = SCL.measure(doc, { ...e, h: 0, fit: 'none' }).h; doc.els.push(e); }
    if (state.order && state.order.length) { const pos = new Map(state.order.map((id, i) => [id, i])); doc.els.sort((a, b) => (pos.get(a.id) ?? -1) - (pos.get(b.id) ?? -1)); }
    return doc;
  };
  /* every template's fields, in the order the content panel shows them */
  SCL.fieldsOf = state => SCL.tplById(state.tpl).fields.filter(k => FL[k]);
})(typeof window !== 'undefined' ? window : globalThis);
