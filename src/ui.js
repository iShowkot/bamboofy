// Row controls (Framer / Rive style): the label sits inside a full-width row.
// Sliders: the row's fill is the value; drag anywhere to scrub, click the number to type,
// arrow keys nudge. Selects and toggles share the same row.
// Works as progressive enhancement: the original <input>/<select> stays in the DOM (hidden for
// ranges) so every existing listener and id keeps working.

const decimals = step => { const s = String(step); return s.includes('.') ? s.split('.')[1].length : 0; };

function rangeRow(field, input) {
  const labelEl = field.querySelector('label');
  const out = labelEl?.querySelector('output');
  const text = labelEl ? [...labelEl.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : (input.getAttribute('aria-label') || '');
  const row = document.createElement('div');
  row.className = 'rc rc-slider';
  row.tabIndex = 0;
  row.setAttribute('role', 'slider');
  row.setAttribute('aria-label', text);
  row.innerHTML = '<span class="rc-fill"><i></i></span><span class="rc-dots" aria-hidden="true"></span><span class="rc-label"></span><span class="rc-value"></span>';
  row.querySelector('.rc-label').textContent = text;
  const dots = row.querySelector('.rc-dots');
  for (let i = 0; i < 7; i++) dots.appendChild(document.createElement('b'));
  const valueEl = row.querySelector('.rc-value');
  if (out) { valueEl.appendChild(out); } else { const o = document.createElement('output'); valueEl.appendChild(o); }
  const outEl = valueEl.querySelector('output');
  const min = () => +input.min, max = () => +input.max, step = () => +input.step || 1;
  const paint = () => {
    const t = Math.max(0, Math.min(1, (+input.value - min()) / (max() - min() || 1)));
    row.style.setProperty('--t', t);
    row.setAttribute('aria-valuemin', input.min); row.setAttribute('aria-valuemax', input.max); row.setAttribute('aria-valuenow', input.value);
    if (!out) outEl.textContent = (+input.value).toFixed(decimals(input.step || 1));
    row.setAttribute('aria-valuetext', outEl.textContent);
  };
  const setVal = (v, fire = 'input') => {
    const st = step();
    v = Math.max(min(), Math.min(max(), Math.round((v - min()) / st) * st + min()));
    v = +v.toFixed(decimals(input.step || 1));
    if (+input.value !== v) { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); }
    if (fire === 'change') input.dispatchEvent(new Event('change', { bubbles: true }));
    paint();
  };
  // pointer scrub
  let drag = null;
  row.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('.rc-edit')) return;
    const r = row.getBoundingClientRect();
    drag = { x0: e.clientX, v0: +input.value, w: r.width, moved: false, onValue: !!e.target.closest('.rc-value') };
    row.setPointerCapture(e.pointerId);
    input.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    row.classList.add('active');
  });
  row.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(dx) < 3) return;
    drag.moved = true;
    const fine = e.shiftKey ? 0.25 : 1;
    setVal(drag.v0 + (dx / drag.w) * (max() - min()) * fine);
  });
  const end = e => {
    if (!drag) return;
    const d = drag; drag = null; row.classList.remove('active');
    if (!d.moved) {
      if (d.onValue) { edit(); return; }
      // click on the track: jump there
      const r = row.getBoundingClientRect();
      setVal(min() + ((e.clientX - r.left) / r.width) * (max() - min()), 'change');
      return;
    }
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  row.addEventListener('pointerup', end);
  row.addEventListener('pointercancel', end);
  row.addEventListener('keydown', e => {
    const st = step() * (e.shiftKey ? 10 : 1);
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setVal(+input.value + st, 'change'); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setVal(+input.value - st, 'change'); e.preventDefault(); }
    else if (e.key === 'Enter') { edit(); e.preventDefault(); }
    e.stopPropagation();
  });
  function edit() {
    const ed = document.createElement('input');
    ed.className = 'rc-edit'; ed.value = input.value; ed.inputMode = 'decimal';
    ed.setAttribute('aria-label', text);
    valueEl.appendChild(ed); outEl.hidden = true; ed.focus(); ed.select();
    let done = false;
    const finish = ok => {
      if (done) return; done = true;
      if (ok && ed.value.trim() !== '' && !isNaN(+ed.value)) { input.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); setVal(+ed.value, 'change'); }
      ed.remove(); outEl.hidden = false; row.focus();
    };
    ed.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') finish(true); if (e.key === 'Escape') finish(false); });
    ed.addEventListener('blur', () => finish(true));
  }
  input.addEventListener('input', paint);
  input.addEventListener('change', paint);
  // values set from code (input.value = x) don't fire events: re-check when painted rows become visible
  new MutationObserver(paint).observe(outEl, { childList: true, characterData: true, subtree: true });
  input.hidden = true; input.tabIndex = -1;
  if (labelEl) labelEl.remove();
  field.classList.add('rc-host');
  field.insertBefore(row, input);
  paint();
  row._paint = paint;
}

function selectRow(field, select) {
  const labelEl = field.querySelector('label');
  const text = labelEl ? labelEl.textContent.trim() : '';
  const row = document.createElement('label');
  row.className = 'rc rc-select';
  row.innerHTML = '<span class="rc-label"></span><span class="rc-sel"></span><svg class="rc-chev" viewBox="0 0 12 16" width="10" height="14" aria-hidden="true"><path d="M3 6l3-3 3 3M3 10l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  row.querySelector('.rc-label').textContent = text;
  if (!text) row.classList.add('no-label');
  row.querySelector('.rc-sel').appendChild(select);
  if (text && !select.getAttribute('aria-label')) select.setAttribute('aria-label', text);
  if (labelEl) labelEl.remove();
  field.classList.add('rc-host');
  field.appendChild(row);
}

function toggleRow(label) {
  const input = label.querySelector('input[type=checkbox]');
  label.classList.add('rc', 'rc-toggle');
  label.classList.remove('check');
  const text = document.createElement('span');
  text.className = 'rc-label';
  for (const n of [...label.childNodes]) if (n !== input) text.appendChild(n);
  label.appendChild(text);
  const sw = document.createElement('span'); sw.className = 'rc-switch'; sw.setAttribute('aria-hidden', 'true');
  label.appendChild(input); label.appendChild(sw);
  input.setAttribute('role', 'switch');
}

export function enhance(root = document) {
  for (const input of root.querySelectorAll('input[type=range]:not([data-rc])')) {
    input.dataset.rc = '1';
    const field = input.closest('.field') || input.parentElement;
    rangeRow(field, input);
  }
  for (const select of root.querySelectorAll('.panel .field > select:not([data-rc]), .panel .field label + select:not([data-rc]), .skybar .field > select:not([data-rc])')) {
    select.dataset.rc = '1';
    selectRow(select.closest('.field'), select);
  }
  for (const label of root.querySelectorAll('.panel label.check:not([data-rc]), .skybar label.check:not([data-rc])')) {
    label.dataset.rc = '1';
    toggleRow(label);
  }
}

// Keep every panel enhanced as it re-renders.
export function autoEnhance(roots) {
  const run = () => roots.forEach(r => enhance(r));
  run();
  let queued = false;
  const mo = new MutationObserver(() => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; run(); }); });
  roots.forEach(r => mo.observe(r, { childList: true, subtree: true }));
}

// Repaint sliders whose value was set from code.
export function repaint(root = document) { for (const r of root.querySelectorAll('.rc-slider')) r._paint?.(); }
