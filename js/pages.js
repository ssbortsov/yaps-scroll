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
  // city filter: show only that city's points, select the first one
  const city = document.getElementById('city');
  if (city) {
    const plural = n => n % 10 === 1 && n % 100 !== 11 ? 'точка' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'точки' : 'точек');
    city.addEventListener('change', () => {
      let n = 0;
      document.querySelectorAll('.venue').forEach(v => {
        const on = v.dataset.city === city.value; v.hidden = !on;
        v.setAttribute('aria-pressed', on && n === 0); if (on) n++;
      });
      const c = document.querySelector('.vcount'); if (c) c.textContent = n + ' ' + plural(n);
      const l = document.querySelector('.vlist'); if (l) l.scrollTop = 0;
    });
  }
  // tabs: «Маркетплейсы» leads to its section
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(o => o.setAttribute('aria-selected', o === t));
    const to = t.dataset.to; if (to) document.querySelector(to)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  // forms: no backend yet — after the browser's own validation, go to the «request sent» page
  document.querySelectorAll('form[data-form]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); location.href = f.getAttribute('action'); }));
  // primary buttons: the navy shadow plate twitches and gets re-cut ~10 times a second, like the buttons on the home page
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const plates = [...document.querySelectorAll('.btn:not(.sec)')], R = Math.random;
    const j = a => ((R() - .5)*a).toFixed(2);
    setInterval(() => {
      if (document.hidden) return;
      for (const b of plates) {
        const r = b.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
        const s = b.style;
        s.setProperty('--jx', j(3) + 'px'); s.setProperty('--jy', j(3) + 'px'); s.setProperty('--jr', j(1.6) + 'deg');
        for (let k = 1; k <= 8; k++) s.setProperty('--c' + k, j(1.6) + '%');
      }
    }, 100);
  }
  // collage characters, as on the home page: every layer twitches ~10 times a second and gets re-cut along a jittered
  // polygon (stop-motion «boil»); doodles float and sway on their own phase; on arrival the figure pops in at 12 fps
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const R = Math.random, groups = [...document.querySelectorAll('.collage')], live = new Set();
    const recut = cut => { const pts = [], side = (ax, ay, bx, by, nx, ny) => { const n = 4 + (R()*3|0);
        for (let i = 0; i < n; i++) { const t = i/n + (R() - .5)*.08, d = R()*cut; pts.push(`${(ax + (bx-ax)*t + nx*d).toFixed(2)}% ${(ay + (by-ay)*t + ny*d).toFixed(2)}%`); } };
      side(0,0,100,0, 0,1); side(100,0,100,100, -1,0); side(100,100,0,100, 0,-1); side(0,100,0,0, 1,0); return `polygon(${pts.join(',')})`; };
    setInterval(() => {
      if (document.hidden) return;
      for (const g of live) for (const p of g.querySelectorAll('.piece')) {
        const big = p.width > g.clientWidth*.6, a = big ? .5 : 1; let fy = 0, fr = 0, fs = 0;
        if (p.classList.contains('doodle')) { if (p._ph === undefined) { p._ph = R()*6.283; p._sp = .8 + R()*.6; }
          const T = performance.now()/1000*p._sp + p._ph; fy = Math.sin(T*2.1)*7; fr = Math.sin(T*1.3)*9; fs = Math.sin(T*1.7)*.05; }
        p.style.transform = `translate(${((R()-.5)*1.4*a).toFixed(2)}%,${((R()-.5)*1.6*a + fy).toFixed(2)}%) rotate(${((R()-.5)*2.4*a + fr).toFixed(2)}deg) scale(${(1 + (R()-.5)*.03*a + fs).toFixed(3)})`;
        p.style.clipPath = recut(big ? 1.6 : 3.2);
      }
    }, 100);
    const backOut = x => { const c = 1.9; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };
    const play = g => { const figs = [...g.querySelectorAll('[data-enter]')], t0 = performance.now(), STEP = 1000/12; let last = -1;
      figs.forEach(p => { p.style.opacity = 0; p.style.scale = '.6'; });
      (function f(now) { const t = Math.floor((now - t0)/STEP)*STEP;
        if (t !== last) { last = t; const k = Math.min(1, Math.max(0, (t - 150)/420));
          figs.forEach((p, i) => { const ki = Math.min(1, Math.max(0, k*1.25 - i*.12)); p.style.opacity = ki > 0 ? 1 : 0; p.style.scale = ki > 0 ? (.86 + .14*backOut(ki)).toFixed(3) : '.6'; }); }
        if (now - t0 < 900) requestAnimationFrame(f); else figs.forEach(p => { p.style.opacity = 1; p.style.scale = '1'; });
      })(t0); };
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { if (!live.has(e.target)) { live.add(e.target); play(e.target); } }
      else live.delete(e.target);
    }), { threshold: .15 });
    groups.forEach(g => io.observe(g));
  }
  // «Оптовикам»: condition cards appear one after another when their row comes into view
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.terms').forEach(row => {
      const items = [...row.children];
      items.forEach((el, i) => { el.style.transition = 'none'; el.classList.add('rv'); el.style.setProperty('--i', i); });
      void row.offsetHeight; items.forEach(el => { el.style.transition = ''; });   // start hidden without animating out first
      new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { items.forEach(el => el.classList.add('in')); io.disconnect(); } }), { threshold: .25 }).observe(row);
    });
  }
})();
