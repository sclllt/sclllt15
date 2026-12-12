// Call for papers: until the form link is in site.json, the form button writes to the committee instead.
const S = window.SITE || {};
if (S.submitUrl) {
  document.querySelector('[data-form-ph]')?.remove();
  const b = document.querySelector('[data-form-btn]'); if (b) { b.href = S.submitUrl; b.target = '_blank'; b.rel = 'noopener'; }
  const n = document.querySelector('[data-form-note]'); if (n) n.textContent = 'Fill in the form and attach your abstract or piece.';
} else {
  const b = document.querySelector('[data-form-btn]'); if (b) { b.setAttribute('href', 'mailto:' + S.email); b.textContent = 'Ask the committee'; }
}
