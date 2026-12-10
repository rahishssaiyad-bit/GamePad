/* ============ FROG JUMP (easy + animated) ============ */
(function(){
  const COLS = 11, ROWS = 11, CELL = 24;
  const W = COLS*CELL, H = ROWS*CELL;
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

  const CARC = ['#ff5d73','#ffd23f','#4cc9f0','#b565f0','#ff8a3d'];
  function drawWater(ctx, r, t) {
    const y = r*CELL;
    ctx.fillStyle = '#4aa3df'; ctx.fillRect(0, y, W, CELL);
    ctx.fillStyle = '#6cc0f0'; ctx.fillRect(0, y, W, 3);
    ctx.fillStyle = '#d9f2ff';
    for (let i = 0; i < 7; i++) {
      const x = ((i*46 + t*0.02*(r%2?1:-1)) % W + W) % W;
      ctx.fillRect(x, y + 8 + ((i*7 + r*5) % 10) + Math.sin(t/300 + i + r)*1.5, 9, 2);
    }
  }
  function drawRoad(ctx, r, t) {
    const y = r*CELL;
    ctx.fillStyle = '#4a4e66'; ctx.fillRect(0, y, W, CELL);
    ctx.fillStyle = '#6b7090'; ctx.fillRect(0, y, W, 1); ctx.fillRect(0, y+CELL-1, W, 1);
    ctx.fillStyle = '#ffd23f';
    for (let x = -20; x < W; x += 28) ctx.fillRect((x + t*0.03) % (W+28), y + CELL/2 - 1, 12, 2);
  }
  function drawLog(ctx, x, y, w) {
    ctx.fillStyle = '#b84a4c'; ctx.fillRect(x, y+4, w, CELL-8);
    ctx.fillStyle = '#b5654a';
    for (let i = 8; i < w-8; i += 16) ctx.fillRect(x+i, y+4, 8, CELL-8);
    ctx.fillStyle = '#7a2f33'; ctx.fillRect(x, y+CELL-5, w, 2);
    ctx.fillStyle = '#a3ee2a'; ctx.fillRect(x-1, y+2, w+2, 5);
    ctx.fillStyle = '#7ed321'; ctx.fillRect(x+6, y, 2, 3); ctx.fillRect(x+w-10, y, 2, 3); ctx.fillRect(x+w/2, y+1, 2, 2);
  }
  function drawCar(ctx, x, y, w, dir, r) {
    ctx.fillStyle = CARC[r % 5];
    ctx.fillRect(x, y+7, w, CELL-13); ctx.fillRect(x+4, y+3, w-8, 6);
    ctx.fillStyle = '#d9f2ff'; ctx.fillRect(x+6, y+4, w-12, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(dir > 0 ? x+w-3 : x, y+9, 3, 3);
    ctx.fillStyle = '#1f1f2e'; ctx.fillRect(x+3, y+CELL-6, 5, 4); ctx.fillRect(x+w-8, y+CELL-6, 5, 4);
  }
  function drawFrog(ctx, f) {
    const k = f.hop > 0 ? 1 - f.hop/HOP_MS : 1;
    const arc = f.hop > 0 ? Math.sin(k*Math.PI)*7 : 0;
    const x = f.px, y = f.py - arc, st = f.hop > 0 ? 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(f.px+6, f.py+CELL-5, CELL-12 - arc*0.4, 3);
    ctx.fillStyle = '#2a8f36';
    ctx.fillRect(x+2, y+CELL-8+st, 6, 5); ctx.fillRect(x+CELL-8, y+CELL-8+st, 6, 5);     // legs
    ctx.fillStyle = '#3fbf4a'; ctx.fillRect(x+5, y+7-st, CELL-10, CELL-12+st);            // body
    ctx.fillRect(x+4, y+5, 6, 6); ctx.fillRect(x+CELL-10, y+5, 6, 6);                     // eye bumps
    ctx.fillStyle = '#d9f56b'; ctx.fillRect(x+9, y+13, CELL-18, 4);                       // belly
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x+5, y+6, 4, 4); ctx.fillRect(x+CELL-9, y+6, 4, 4);
    ctx.fillStyle = '#1f1f2e'; ctx.fillRect(x+7, y+7, 2, 2); ctx.fillRect(x+CELL-7, y+7, 2, 2);
  }

  function draw(ctx, s) {
    ctx.fillStyle = '#7ed321'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#a3ee2a';
    ctx.fillRect(0, 0, W, CELL); ctx.fillRect(0, (ROWS-1)*CELL, W, CELL);
    ctx.fillStyle = '#59a817'; ctx.fillRect(0, CELL-2, W, 2); ctx.fillRect(0, (ROWS-1)*CELL, W, 2);
    const FC = ['#ff5d73','#ffd23f','#ffffff','#b565f0'];
    for (let i = 0; i < COLS; i++) {
      const bob = Math.sin(s.t/250 + i)*1.5;
      ctx.fillStyle = '#3fbf4a'; ctx.fillRect(i*CELL+11, 12 + bob, 2, 7);
      ctx.fillStyle = FC[i % 4]; ctx.fillRect(i*CELL+9, 7 + bob, 6, 6);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(i*CELL+11, 9 + bob, 2, 2);
    }
    s.lanes.forEach(l => l.isRiver ? drawWater(ctx, l.r, s.t) : drawRoad(ctx, l.r, s.t));
    s.lanes.forEach(l => l.objs.forEach(o => {
      const x = wrapX(o.x, l.w), y = l.r*CELL;
      l.isRiver ? drawLog(ctx, x, y, l.w) : drawCar(ctx, x, y, l.w, l.dir, l.r);
    }));
    if (!(s.invuln > 0 && Math.floor(s.t/90) % 2)) drawFrog(ctx, s.frog);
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
