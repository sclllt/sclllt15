// "I'm presenting" story maker: draws a 1080x1920 image on a canvas, entirely in the browser.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { toast } = window.SCLLLT;
const cv = $('[data-canvas]'), g = cv.getContext('2d'), out = $('[data-out]');
const W = 1080, H = 1920;
const COLS = {
  deep: { bg: ['#123a52', '#0B2232', '#07192a'], ink: '#ffffff', sub: '#a9c3d6', acc: '#90BEDF', ring: 'rgba(144,190,223,.16)', p1: '#90BEDF', p2: '#3E7EAA', p3: '#ffffff' },
  navy: { bg: ['#2a6386', '#19435B', '#0f2c3f'], ink: '#ffffff', sub: '#c6dbea', acc: '#90BEDF', ring: 'rgba(144,190,223,.2)', p1: '#90BEDF', p2: '#0B2232', p3: '#ffffff' },
  sky: { bg: ['#b5d5ec', '#90BEDF', '#6fa6cf'], ink: '#0B2232', sub: '#19435B', acc: '#ffffff', ring: 'rgba(11,34,50,.12)', p1: '#ffffff', p2: '#19435B', p3: '#0B2232' },
  pale: { bg: ['#ffffff', '#F2F7FB', '#DCEAF5'], ink: '#0B2232', sub: '#41606f', acc: '#3E7EAA', ring: 'rgba(62,126,170,.14)', p1: '#90BEDF', p2: '#3E7EAA', p3: '#0B2232' }
};
let col = 'deep';
const KEY = 'sclllt15-story';
const f = { name: $('#mk-name'), title: $('#mk-title'), format: $('#mk-format'), theme: $('#mk-theme') };
try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in f) if (d[k]) f[k].value = d[k]; if (d.col) col = d.col; } catch { }

function wrap(text, maxW, font) {
  g.font = font;
  const words = text.split(/\s+/).filter(Boolean), lines = [];
  let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}
function mark(x, y, s, c) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = c.p1; g.fill(new Path2D('M16,91 A166,166 0 0 1 182,257 L16,257 Z'));
  g.fillStyle = c.p2; g.fill(new Path2D('M100,257 L182,257 A82,83 0 0 1 100,340 Z'));
  g.fillStyle = c.p3; g.fill(new Path2D('M108,90 L189,16 L268,90 Q204,149 180,212 Q168,139 108,90 Z'));
  g.restore();
}
function draw() {
  const c = COLS[col];
  const bg = g.createRadialGradient(W * .75, H * .3, 50, W * .6, H * .45, H * .9);
  bg.addColorStop(0, c.bg[0]); bg.addColorStop(.5, c.bg[1]); bg.addColorStop(1, c.bg[2]);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = c.ring; g.lineWidth = 2;
  for (let r = 40; r < 1500; r += 46) { g.beginPath(); g.arc(W * .82, H * .26, r, 0, Math.PI * 2); g.stroke(); }
  mark(W - 400, 170, 1.05, c);
  const name = f.name.value.trim() || 'Your name';
  const title = f.title.value.trim() || 'The title of your talk or poster';
  const isTalk = f.format.value === 'talk';
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = c.sub; g.font = '600 46px "Readex Pro", system-ui, sans-serif';
  g.fillText(isTalk ? "I'M GIVING A TALK AT" : "I'M PRESENTING A POSTER AT", 90, 760);
  g.fillStyle = c.ink; g.font = '500 190px "Readex Pro", system-ui, sans-serif';
  g.fillText('SCLLLT', 84, 950);
  const w1 = g.measureText('SCLLLT').width;
  g.fillStyle = c.acc; g.font = 'italic 500 190px "Google Sans", system-ui, sans-serif';
  g.fillText('15', 84 + w1 + 8, 950);
  g.fillStyle = c.acc; g.fillRect(90, 1010, 120, 8);
  let lines = wrap(title, W - 180, 'italic 500 70px "Google Sans", system-ui, sans-serif');
  if (lines.length > 5) { lines = lines.slice(0, 5); lines[4] = lines[4].replace(/\s*\S*$/, '…'); }
  g.fillStyle = c.ink; g.font = 'italic 500 70px "Google Sans", system-ui, sans-serif';
  lines.forEach((l, i) => g.fillText(l, 90, 1120 + i * 86));
  const yName = 1120 + lines.length * 86 + 40;
  g.fillStyle = c.ink; g.font = '700 54px "Readex Pro", system-ui, sans-serif'; g.fillText(name, 90, yName);
  g.fillStyle = c.sub; g.font = '500 40px "Readex Pro", system-ui, sans-serif'; g.fillText(f.theme.value, 90, yName + 60);
  // footer
  g.fillStyle = c.sub; g.font = '600 38px "Readex Pro", system-ui, sans-serif';
  g.fillText((window.SITE && SITE.conferenceDate) || '', 90, H - 230);
  g.font = '500 36px "Readex Pro", system-ui, sans-serif';
  g.fillText('College of Arts & Social Sciences, SQU', 90, H - 178);
  g.fillStyle = c.acc; g.font = '700 40px "Readex Pro", system-ui, sans-serif';
  g.textAlign = 'right'; g.fillText((window.SITE && SITE.hashtag) || '#SCLLLT15', W - 90, H - 178);
  $('[data-left]').textContent = 140 - f.title.value.length;
  try { localStorage.setItem(KEY, JSON.stringify({ name: f.name.value, title: f.title.value, format: f.format.value, theme: f.theme.value, col })); } catch { }
  clearTimeout(draw.t); draw.t = setTimeout(() => { out.src = cv.toDataURL('image/png'); out.style.display = matchMedia('(hover:none)').matches ? 'block' : 'none'; }, 250);
}
Object.values(f).forEach(el => el.addEventListener('input', draw));
$$('[data-col]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.col === col); b.addEventListener('click', () => { col = b.dataset.col; $$('[data-col]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }); });
const fname = () => `SCLLLT15-story-${(f.name.value.trim() || 'presenter').replace(/[^\w\-]+/g, '-').toLowerCase()}.png`;
$('[data-save]').addEventListener('click', () => {
  cv.toBlob(b => {
    if (!b) { toast('Could not make the image. Press and hold the preview to save it.'); return; }
    const url = URL.createObjectURL(b);
    const a = Object.assign(document.createElement('a'), { href: url, download: fname() });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    out.style.display = 'block';
    toast('Image saved. If nothing downloaded, press and hold the image below it.');
  }, 'image/png');
});
const sh = $('[data-share]');
if (navigator.canShare) {
  sh.hidden = false;
  sh.addEventListener('click', () => cv.toBlob(async b => {
    const file = new File([b], fname(), { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: (window.SITE && SITE.hashtag) || '#SCLLLT15' }); } catch { } }
    else toast('Sharing images is not supported here. Use Save image.');
  }, 'image/png'));
}
Promise.all(['italic 500 70px "Google Sans"', '500 100px "Readex Pro"', '500 40px "Readex Pro"'].map(x => document.fonts.load(x))).catch(() => {}).then(draw);
draw();
document.fonts.ready.then(draw);
