/* ============ SHOOTING / TANK ============ */
(function(){
  const W = 280, H = 280;
  const TANK_W = 22, TANK_H = 16;

  function makeState() {
    return {
      tankX: W/2 - TANK_W/2,
      moveDir: 0,
      bullets: [],
      enemies: [],
      spawnTimer: 0,
      spawnInterval: 1000,
      score: 0,
      lives: 3,
      fireCooldown: 0,
      running:false, over:false
    };
  }

  function spawnEnemy(state) {
    state.enemies.push({
      x: Math.random()*(W-18),
      y: -16,
      w: 18, h: 14,
      vy: 0.7 + Math.random()*0.8
    });
  }

  function fire(state) {
    if (state.fireCooldown > 0) return;
    state.fireCooldown = 220;
    state.bullets.push({x: state.tankX+TANK_W/2-2, y: H-40, w:4, h:10});
  }

  function draw(ctx, state) {
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0,0,W,H);

    ctx.fillStyle = '#0f380f';
    state.enemies.forEach(e => {
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillRect(e.x+e.w/2-1, e.y-5, 2, 5);
    });

    state.bullets.forEach(b => ctx.fillRect(b.x, b.y, b.w, b.h));

    const ty = H-30;
    ctx.fillRect(state.tankX, ty, TANK_W, TANK_H);
    ctx.fillRect(state.tankX+TANK_W/2-2, ty-8, 4, 10);
    ctx.fillRect(state.tankX-3, ty+TANK_H-4, TANK_W+6, 4);
  }

  function step(state, dt) {
    state.tankX += state.moveDir*3.4;
    state.tankX = Math.max(0, Math.min(W-TANK_W, state.tankX));

    state.fireCooldown = Math.max(0, state.fireCooldown-dt);

    state.spawnTimer += dt;
    if (state.spawnTimer > state.spawnInterval) {
      state.spawnTimer = 0;
      spawnEnemy(state);
      state.spawnInterval = Math.max(420, state.spawnInterval-8);
    }

    state.bullets.forEach(b => b.y -= 5.5);
    state.bullets = state.bullets.filter(b => b.y > -10);

    state.enemies.forEach(e => e.y += e.vy);

    const ty = H-30;
    state.enemies.forEach(e => {
      if (e.y+e.h >= ty && e.x < state.tankX+TANK_W && e.x+e.w > state.tankX) {
        e.hit = true;
        state.lives--;
      }
    });

    state.bullets.forEach(b => {
      state.enemies.forEach(e => {
        if (!e.hit && b.x < e.x+e.w && b.x+b.w > e.x && b.y < e.y+e.h && b.y+b.h > e.y) {
          e.hit = true;
          b.dead = true;
          state.score += 15;
        }
      });
    });

    state.bullets = state.bullets.filter(b=>!b.dead);
    state.enemies = state.enemies.filter(e => !e.hit && e.y < H+20);

    if (state.lives <= 0) state.over = true;
  }

  function init(root) {
    const canvas = root.querySelector('[data-canvas]');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    let state = makeState();
    let lastTime = 0;

    function resetAndStart() {
      state = makeState();
      state.running = true;
      hideOverlay(root);
      setLed(root,true);
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }

    function loop(time) {
      if (!state.running) return;
      const dt = time-lastTime; lastTime = time;
      step(state, dt);
      draw(ctx, state);
      setScore(root, state.score);
      setExtraHud(root, 'LIVES ' + state.lives);
      if (state.over) {
        state.running = false;
        setLed(root,false);
        showOverlay(root,'GAME OVER','Score: '+state.score,'RETRY ▶');
        return;
      }
      requestAnimationFrame(loop);
    }

    wireDpad(root, (dir, down) => {
      if (dir==='left') state.moveDir = down ? -1 : (state.moveDir===-1?0:state.moveDir);
      if (dir==='right') state.moveDir = down ? 1 : (state.moveDir===1?0:state.moveDir);
    });
    wireActionButtons(root, (action, down) => {
      if (action==='a' && down && state.running) fire(state);
    });

    root.querySelector('[data-start-btn]').addEventListener('click', resetAndStart);
    root.addEventListener('mouseenter', ()=>KeyBus.setActive('shooting'));
    root.addEventListener('touchstart', ()=>KeyBus.setActive('shooting'));

    window.addEventListener('keydown', (e) => {
      if (KeyBus.active !== 'shooting' || !state.running) return;
      if (e.key==='ArrowLeft') { e.preventDefault(); state.moveDir=-1; }
      if (e.key==='ArrowRight') { e.preventDefault(); state.moveDir=1; }
      if (e.key===' ') { e.preventDefault(); fire(state); }
    });
    window.addEventListener('keyup', (e) => {
      if (KeyBus.active !== 'shooting') return;
      if (e.key==='ArrowLeft' && state.moveDir===-1) state.moveDir=0;
      if (e.key==='ArrowRight' && state.moveDir===1) state.moveDir=0;
    });

    draw(ctx, state);
    showOverlay(root, 'TANK SHOOT', 'Tanks ya aliens ko shoot karo', 'START ▶');
  }

  registerGame({
    id: 'shooting',
    title: 'TANK SHOOT',
    cw: W, ch: H,
    instructions: 'Tanks ya aliens ko shoot karo',
    howto: '◀▶ MOVE TANK · A = FIRE',
    renderControls: () => `
      <div class="dpad" data-dpad>
        <button class="up" data-dir="up" style="visibility:hidden">▲</button>
        <button class="down" data-dir="down" style="visibility:hidden">▼</button>
        <button class="left" data-dir="left">◀</button>
        <button class="right" data-dir="right">▶</button>
        <div class="center"></div>
      </div>
      <div class="action-buttons">
        <button class="btn-round" data-action="a">FIRE</button>
      </div>
    `,
    init
  });
})();
