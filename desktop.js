/* ============ DESKTOP / KEYBOARD SUPPORT ============ */
(function(){
  const HINTS = {
    tetris:'← → MOVE · ↑ ROTATE · ↓ DROP', snake:'ARROWS / WASD', breakout:'← → / A D',
    racing:'← → / A D', shooting:'← → / A D MOVE · SPACE FIRE', frog:'ARROWS / WASD JUMP',
    sokoban:'ARROWS / WASD', fishing:'SPACE / ↓ CAST'
  };
  const WASD = {a:'ArrowLeft', d:'ArrowRight', w:'ArrowUp', s:'ArrowDown'};
  const consoles = () => Array.from(document.querySelectorAll('.console'));
  const activeEl = () => KeyBus.active ? document.getElementById(KeyBus.active) : null;

  /* glow ring on whichever game currently receives the keyboard */
  const setA = KeyBus.setActive.bind(KeyBus);
  KeyBus.setActive = id => { setA(id); consoles().forEach(c => c.classList.toggle('active-game', c.id === id)); };

  /* keyboard hints (shown only on mouse/keyboard devices via CSS) */
  consoles().forEach(c => {
    const h = document.createElement('div');
    h.className = 'kb-hint';
    h.textContent = '⌨ ' + (HINTS[c.id] || 'ARROWS') + ' · ENTER = START';
    c.appendChild(h);
    c.addEventListener('click', () => KeyBus.setActive(c.id));
  });

  /* single-column layout: the game in the middle of the screen gets the keys */
  let tick = null;
  window.addEventListener('scroll', () => {
    if (innerWidth >= 1150 || tick) return;
    tick = setTimeout(() => {
      tick = null;
      const mid = innerHeight/2;
      const hit = consoles().find(c => { const r = c.getBoundingClientRect(); return r.top < mid && r.bottom > mid; });
      if (hit && hit.id !== KeyBus.active) KeyBus.setActive(hit.id);
    }, 120);
  }, {passive:true});
  setTimeout(() => { if (!KeyBus.active && consoles()[0]) KeyBus.setActive(consoles()[0].id); }, 300);

  const tap = (btn) => {
    btn.dispatchEvent(new MouseEvent('mousedown', {bubbles:true, cancelable:true}));
    setTimeout(() => btn.dispatchEvent(new MouseEvent('mouseup', {bubbles:true, cancelable:true})), 60);
  };

  window.addEventListener('keydown', e => {
    if (e.__syn || e.ctrlKey || e.metaKey || e.altKey) return;
    const c = activeEl(); if (!c) return;
    /* Enter / Space starts or restarts when the overlay is showing */
    const ov = c.querySelector('[data-overlay]');
    if ((e.key === 'Enter' || e.key === ' ') && ov && ov.classList.contains('show')) {
      e.preventDefault(); e.stopImmediatePropagation();
      c.querySelector('[data-start-btn]').click(); return;
    }
    /* Z = A button, X = B button */
    const act = {z:'a', Z:'a', x:'b', X:'b'}[e.key];
    if (act) { const b = c.querySelector('[data-action="' + act + '"]'); if (b) { e.preventDefault(); if (!e.repeat) tap(b); } return; }
    /* WASD -> arrow keys, so every game understands them */
    const k = WASD[e.key.toLowerCase()];
    if (k) {
      e.stopImmediatePropagation(); e.preventDefault();
      const n = new KeyboardEvent('keydown', {key:k, code:k, bubbles:true, cancelable:true, repeat:e.repeat});
      n.__syn = true; window.dispatchEvent(n);
    }
  }, true);
  window.addEventListener('keyup', e => {
    if (e.__syn) return;
    const k = WASD[e.key.toLowerCase()];
    if (k && activeEl()) {
      e.stopImmediatePropagation();
      const n = new KeyboardEvent('keyup', {key:k, code:k, bubbles:true, cancelable:true});
      n.__syn = true; window.dispatchEvent(n);
    }
  }, true);
})();
