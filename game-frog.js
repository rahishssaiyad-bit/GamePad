/* ============ FROG JUMP (easy + animated) ============ */
(function(){
  const COLS = 11, ROWS = 11, CELL = 24;
  const W = COLS*CELL, H = ROWS*CELL;
  const D = '#0f380f', M = '#306230', LT = '#8bac0f';
  const HOP_MS = 140, LIVES = 3;

  const wrapX = (x, w) => { const L = W + w; return ((x % L) + L) % L - w; };

  function makeState(lives) {
    const lanes = [];
    for (let r = 1; r < ROWS-1; r++) {
      const isRiver = r % 2 === 0;
      const dir = (r % 3 === 0) ? 1 : -1;
      const w = isRiver ? 80 : 26;                     // wide logs, small cars
      const count = isRiver ? 3 : 2;                   // fewer cars
      const speed = isRiver ? 0.28 + (r%3)*0.08 : 0.35 + (r%3)*0.12;  // slower
      const sp = (W + w) / count;
      const objs = [];
      for (let i = 0; i < count; i++) objs.push({ x: i*sp + (r*17)%30 });
      lanes.push({ r, isRiver, dir, speed, w, objs });
    }
    return {
      frog: { col: 5, row: ROWS-1, px: 5*CELL, py: (ROWS-1)*CELL, hop: 0 },
      lanes, lives: lives || LIVES, score: 0, t: 0, invuln: 0,
      running: false, over: false, won: false
    };
  }

  function drawWater(ctx, r, t) {
    ctx.fillStyle = 'rgba(48,98,48,0.55)';
    ctx.fillRect(0, r*CELL, W, CELL);
    ctx.fillStyle = LT;
    for (let i = 0; i < 7; i++) {
      const x = ((i*46 + t*0.02*(r%2?1:-1)) % W + W) % W;
      const y = r*CELL + 6 + ((i*7 + r*5) % 12) + Math.sin(t/300 + i + r)*1.5;
      ctx.fillRect(x, y, 8, 2);
    }
  }
  function drawRoad(ctx, r, t) {
    ctx.fillStyle = 'rgba(15,56,15,0.22)';
    ctx.fillRect(0, r*CELL, W, CELL);
    ctx.fillStyle = 'rgba(15,56,15,0.45)';
    for (let x = -20; x < W; x += 28) ctx.fillRect(((x + t*0.03) % (W+28)), r*CELL + CELL/2 - 1, 12, 2);
  }
  function drawLog(ctx, x, y, w) {
    ctx.fillStyle = D; ctx.fillRect(x+3, y+3, w-6, CELL-6);
    ctx.fillRect(x+1, y+5, w-2, CELL-10);
    ctx.fillStyle = M;
    for (let i = 10; i < w-8; i += 16) ctx.fillRect(x+i, y+7, 2, CELL-14);
    ctx.fillStyle = LT; ctx.fillRect(x+5, y+5, w-10, 2);
  }
  function drawCar(ctx, x, y, w, dir) {
    ctx.fillStyle = D; ctx.fillRect(x, y+6, w, CELL-12);
    ctx.fillRect(x+4, y+3, w-8, 5);
    ctx.fillStyle = LT; ctx.fillRect(dir>0 ? x+w-9 : x+5, y+4, 4, 3);
    ctx.fillStyle = D; ctx.fillRect(x+3, y+CELL-6, 5, 3); ctx.fillRect(x+w-8, y+CELL-6, 5, 3);
  }
  function drawFrog(ctx, f, t, moving) {
    const k = f.hop > 0 ? 1 - f.hop/HOP_MS : 1;
    const arc = f.hop > 0 ? Math.sin(k*Math.PI)*7 : 0;
    const x = f.px, y = f.py - arc;
    ctx.fillStyle = 'rgba(15,56,15,0.35)';                      // shadow
    ctx.fillRect(f.px+6, f.py+CELL-5, CELL-12 - arc*0.4, 3);
    const stretch = f.hop > 0 ? 2 : 0;
    ctx.fillStyle = D;
    ctx.fillRect(x+5, y+7-stretch, CELL-10, CELL-12+stretch);     // body
    ctx.fillRect(x+3, y+CELL-8+stretch, 5, 5); ctx.fillRect(x+CELL-8, y+CELL-8+stretch, 5, 5); // back legs
    ctx.fillRect(x+4, y+5, 5, 5); ctx.fillRect(x+CELL-9, y+5, 5, 5);  // eye bumps
    ctx.fillStyle = LT;
    ctx.fillRect(x+6, y+6, 2, 2); ctx.fillRect(x+CELL-8, y+6, 2, 2);   // eyes
    ctx.fillRect(x+9, y+13, CELL-18, 3);                               // belly
  }

  function draw(ctx, s) {
    ctx.fillStyle = '#9bbc0f'; ctx.fillRect(0, 0, W, H);
    // goal + start (grass with flowers)
    ctx.fillStyle = 'rgba(15,56,15,0.2)';
    ctx.fillRect(0, 0, W, CELL); ctx.fillRect(0, (ROWS-1)*CELL, W, CELL);
    ctx.fillStyle = D;
    for (let i = 0; i < COLS; i++) {
      const bob = Math.sin(s.t/250 + i)*1.5;
      ctx.fillRect(i*CELL+10, 8 + bob, 4, 4);                    // goal flowers
      ctx.fillRect(i*CELL+11, 12 + bob, 2, 6);
    }
    s.lanes.forEach(l => l.isRiver ? drawWater(ctx, l.r, s.t) : drawRoad(ctx, l.r, s.t));
    s.lanes.forEach(l => l.objs.forEach(o => {
      const x = wrapX(o.x, l.w), y = l.r*CELL;
      l.isRiver ? drawLog(ctx, x, y, l.w) : drawCar(ctx, x, y, l.w, l.dir);
    }));
    if (!(s.invuln > 0 && Math.floor(s.t/90) % 2)) drawFrog(ctx, s.frog, s.t);
  }

  function step(s, dt, die) {
    s.t += dt;
    if (s.invuln > 0) s.invuln -= dt;
    const f = s.frog;
    s.lanes.forEach(l => l.objs.forEach(o => { o.x += l.dir * l.speed * (dt/16); }));

    // smooth hop
    if (f.hop > 0) f.hop = Math.max(0, f.hop - dt);
    const tx = f.col*CELL, ty = f.row*CELL, k = Math.min(1, dt/45);
    f.px += (tx - f.px)*k; f.py += (ty - f.py)*k;

    const lane = s.lanes.find(l => l.r === f.row);
    if (!lane || f.hop > HOP_MS*0.5 || s.invuln > 0) return;   // grace while mid-air / just respawned
    const cx = f.col*CELL + CELL/2;
    if (lane.isRiver) {
      let log = null;
      lane.objs.forEach(o => { const x = wrapX(o.x, lane.w); if (cx > x-4 && cx < x+lane.w+4) log = o; });
      if (!log) return die();
      f.col += lane.dir*lane.speed*(dt/16)/CELL;
      if (f.col < -0.3 || f.col > COLS-0.7) return die();
    } else {
      lane.objs.forEach(o => {
        const x = wrapX(o.x, lane.w);
        if (f.col*CELL+CELL-6 > x+3 && f.col*CELL+6 < x+lane.w-3) die();   // forgiving hitbox
      });
    }
  }

  function moveFrog(s, dir) {
    const f = s.frog;
    if (dir === 'up')    f.row = Math.max(0, f.row-1);
    if (dir === 'down')  f.row = Math.min(ROWS-1, f.row+1);
    if (dir === 'left')  f.col = Math.max(0, Math.round(f.col)-1);
    if (dir === 'right') f.col = Math.min(COLS-1, Math.round(f.col)+1);
    f.hop = HOP_MS;
    s.score = Math.max(s.score, (ROWS-1-f.row)*10);
    if (f.row === 0) s.won = true;
  }

  function init(root) {
    const canvas = root.querySelector('[data-canvas]');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    let state = makeState(), lastTime = 0, lastMove = 0;

    function die() {
      if (state.invuln > 0 || state.over) return;
      FX.burst(root, state.frog.px + CELL/2, state.frog.py + CELL/2, 22);
      FX.shake(root);
      state.lives--;
      if (state.lives <= 0) { state.over = true; return; }
      state.frog = { col: 5, row: ROWS-1, px: 5*CELL, py: (ROWS-1)*CELL, hop: 0 };
      state.invuln = 1400;
    }

    function start() {
      state = makeState(); state.running = true;
      hideOverlay(root); setLed(root, true);
      lastTime = performance.now(); requestAnimationFrame(loop);
    }

    function loop(time) {
      if (!state.running) return;
      const dt = Math.min(40, time - lastTime); lastTime = time;
      step(state, dt, die);
      draw(ctx, state);
      setScore(root, state.score);
      setExtraHud(root, '♥'.repeat(Math.max(0, state.lives)) + '  ROW ' + (ROWS-1-state.frog.row));
      if (state.won) state.score += 100 + state.lives*20;
      if (state.over || state.won) {
        state.running = false; setLed(root, false);
        setScore(root, state.score);
        showOverlay(root, state.won ? 'YOU MADE IT!' : 'GAME OVER', 'Score: ' + state.score, state.won ? 'PLAY AGAIN ▶' : 'RETRY ▶');
        return;
      }
      requestAnimationFrame(loop);
    }

    function tryMove(dir) {
      const now = performance.now();
      if (!state.running || now - lastMove < 120) return;
      lastMove = now; moveFrog(state, dir);
    }
    wireDpad(root, (dir, down) => { if (down) tryMove(dir); });
    root.querySelector('[data-start-btn]').addEventListener('click', start);
    root.addEventListener('mouseenter', () => KeyBus.setActive('frog'));
    root.addEventListener('touchstart', () => KeyBus.setActive('frog'));
    window.addEventListener('keydown', e => {
      if (KeyBus.active !== 'frog' || !state.running) return;
      const m = isKeyDirMap()[e.key];
      if (m) { e.preventDefault(); tryMove(m); }
    });

    (function idle(time){ if (!state.running) { state.t = time; draw(ctx, state); } requestAnimationFrame(idle); })(0);
    showOverlay(root, 'FROG JUMP', 'Easy mode: 3 lives, bade logs, dheemi gaadiyan', 'START ▶');
  }

  function controls() {
    return `
      <div class="dpad" data-dpad>
        <button class="up" data-dir="up">▲</button>
        <button class="down" data-dir="down">▼</button>
        <button class="left" data-dir="left">◀</button>
        <button class="right" data-dir="right">▶</button>
        <div class="center"></div>
      </div>
      <div class="action-buttons"><div class="pill-btn" style="opacity:.5">EASY · 3 ♥</div></div>`;
  }

  registerGame({
    id: 'frog', title: 'FROG JUMP', cw: W, ch: H,
    instructions: 'Easy mode: 3 lives, bade logs, dheemi gaadiyan',
    howto: '▲▼◀▶ JUMP · LOGS PAR SAWAR HO, GAADI SE BACHO · 3 LIVES',
    renderControls: controls,
    init
  });
})();
