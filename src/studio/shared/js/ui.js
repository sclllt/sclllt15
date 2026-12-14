/* SCLLLT15 Studio: small shared behaviours for the library and both studios.
   - A dialog closes when you click outside it, unless it is busy (an export running) or holds words
     you have typed; then it gives a small shake instead, so nothing is lost by accident.
   - On touch screens a long press acts as a right-click, so every right-click menu also works on an
     iPad or a phone (opt in with SCLUI.longPress(element)). */
(function (G) {
  'use strict';
  const UI = G.SCLUI = {};
  const progressing = d => [...d.querySelectorAll('.prog i, .bar i')].some(i => { const w = parseFloat(i.style.width) || 0; return w > 0 && w < 100; });
  UI.isBusy = d => !!(d.dataset.keep || d.dataset.busy || d.dataset.dirty || progressing(d));
  const outside = (d, e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  let downOut = null;
  document.addEventListener('pointerdown', e => { const d = e.target; downOut = d && d.tagName === 'DIALOG' && d.open && outside(d, e) ? d : null; }, true);
  document.addEventListener('click', e => {
    const d = e.target; if (!d || d.tagName !== 'DIALOG' || !d.open || downOut !== d || !outside(d, e)) return;
    if (UI.isBusy(d)) { d.animate && d.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 260, easing: 'ease-out' }); return; }
    d.close();
  });
  // the studio's storage is held open by an older studio tab
  G.addEventListener('sclstudio:blocked', () => { if (document.querySelector('.idb-blocked')) return; const n = document.createElement('div'); n.className = 'toast idb-blocked'; n.setAttribute('role', 'alert'); n.textContent = 'Another studio tab is open in an older version. Close it, and your projects will appear here.'; document.body.append(n); setTimeout(() => n.remove(), 12000); });
  // typing in a dialog's text box makes it "dirty" until it closes
  document.addEventListener('input', e => { const t = e.target; if (!t.matches || !t.matches('textarea, input[type=text], input:not([type])')) return; const d = t.closest('dialog'); if (d) d.dataset.dirty = '1'; }, true);
  document.addEventListener('close', e => { if (e.target && e.target.dataset) delete e.target.dataset.dirty; }, true);

  UI.longPress = function (root, ms = 480) {
    let timer = 0, start = null, fired = false;
    root.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      fired = false; start = { x: e.clientX, y: e.clientY, target: e.target };
      clearTimeout(timer);
      timer = setTimeout(() => { fired = true; if (navigator.vibrate) navigator.vibrate(8);
        start.target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: start.x, clientY: start.y })); }, ms);
    }, { passive: true });
    const cancel = e => { if (!start) return; if (!e || e.type !== 'pointermove' || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) { clearTimeout(timer); if (!e || e.type !== 'pointermove') start = null; } };
    root.addEventListener('pointermove', cancel, { passive: true });
    root.addEventListener('pointerup', () => { clearTimeout(timer); start = null; });
    root.addEventListener('pointercancel', () => { clearTimeout(timer); start = null; });
    // the click that ends a long press must not also open or select what was pressed
    root.addEventListener('click', e => { if (fired) { e.preventDefault(); e.stopPropagation(); fired = false; } }, true);
  };
})(window);
