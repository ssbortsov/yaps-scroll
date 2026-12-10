// YAPS inner pages: mobile menu, venue list, tabs, forms
(() => {
  // mobile menu: burger opens a full-screen red sheet; the cross or Esc closes it
  const menu = document.getElementById('mMenu'), open = document.getElementById('burger'), close = document.getElementById('menuClose');
  if (menu && open && close) {
    const set = on => {
      if (on) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('on')); close.focus(); }
      else { menu.classList.remove('on'); setTimeout(() => { if (!menu.classList.contains('on')) menu.hidden = true; }, 250); open.focus(); }
      document.body.classList.toggle('menu-open', on); open.setAttribute('aria-expanded', on);
    };
    open.addEventListener('click', () => set(true));
    close.addEventListener('click', () => set(false));
    addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) set(false); });
  }
  // «Где купить»: one venue selected at a time
  document.querySelectorAll('.venue').forEach(v => v.addEventListener('click', () => {
    document.querySelectorAll('.venue').forEach(o => o.setAttribute('aria-pressed', o === v));
  }));
  // tabs: «Маркетплейсы» leads to its section
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(o => o.setAttribute('aria-selected', o === t));
    const to = t.dataset.to; if (to) document.querySelector(to)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  // forms: no backend yet — after the browser's own validation, go to the «request sent» page
  document.querySelectorAll('form[data-form]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); location.href = f.getAttribute('action'); }));
})();
