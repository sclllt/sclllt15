// FAQ: live search with highlighting, open-all, deep links open their answer.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const box = $('[data-faq]'), items = $$('details', box), groups = $$('.grp', box);
items.forEach(d => { d.dataset.raw = d.querySelector('summary').textContent; d.querySelector('.ans').dataset.raw = d.querySelector('.ans').innerHTML; });
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function search(q) {
  q = norm(q.trim());
  let n = 0;
  items.forEach(d => {
    const sum = d.querySelector('summary'), ans = d.querySelector('.ans');
    sum.textContent = d.dataset.raw; ans.innerHTML = ans.dataset.raw;
    const hit = !q || norm(d.dataset.raw + ' ' + ans.textContent).includes(q);
    d.hidden = !hit; if (hit) n++;
    if (q && hit) {
      const re = new RegExp(`(${escRe(q)})`, 'gi');
      sum.innerHTML = d.dataset.raw.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(re, '<mark>$1</mark>');
      d.open = norm(ans.textContent).includes(q);
    }
  });
  groups.forEach(g => { let el = g.nextElementSibling, any = false; while (el && el.tagName === 'DETAILS') { if (!el.hidden) any = true; el = el.nextElementSibling; } g.hidden = !any; });
  $('[data-faq-empty]').hidden = n > 0;
  $('[data-faq-count]').textContent = q ? `${n} ${n === 1 ? 'answer' : 'answers'} found` : '';
}
$('[data-faq-q]').addEventListener('input', e => search(e.target.value));
$('[data-faq-all]').addEventListener('click', e => {
  const open = !items.every(d => d.open || d.hidden);
  items.forEach(d => { if (!d.hidden) d.open = open; });
  e.target.textContent = open ? 'Close all' : 'Open all';
});
function openHash() { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView({ block: 'center' }); } }
addEventListener('hashchange', openHash); openHash();
