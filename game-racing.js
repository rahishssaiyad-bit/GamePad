/* ============ RACING ============ */
(function(){
  const W = 240, H = 340;
  const ROAD_W = 160;
  const ROAD_X = (W-ROAD_W)/2;
  const CAR_W = 24, CAR_H = 36;

  function makeState() {
    return {
      carX: W/2 - CAR_W/2,
      moveDir: 0,
      obstacles: [],
      spawnTimer: 0,
      spawnInterval: 1100,
      speed: 2.4,
      score: 0,
      distance: 0,
      stripeOffset: 0,
      running:false, over:false
    };
  }

  function spawnObstacle(state) {
    const lanes = 3;
    const laneW = ROAD_W/lanes;
    const lane = Math.floor(Math.random()*lanes);
    state.obstacles.push({
      x: ROAD_X + lane*laneW + (laneW-CAR_W)/2,
      y: -CAR_H,
      w: CAR_W, h: CAR_H,
      color: Math.random()>0.5
    });
  }

  function draw(ctx, state) {
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0,0,W,H);

    // road shoulders
    ctx.fillStyle = 'rgba(15,56,15,0.55)';
    ctx.fillRect(0,0,ROAD_X,H);
    ctx.fillRect(ROAD_X+ROAD_W,0,W-(ROAD_X+ROAD_W),H);

    // lane stripes
    ctx.fillStyle = '#0f380f';
    const stripeH = 18, gap = 16;
    for (let y = (state.stripeOffset % (stripeH+gap)) - stripeH; y < H; y += stripeH+gap) {
      ctx.fillRect(ROAD_X+ROAD_W/3-2, y, 4, stripeH);
      ctx.fillRect(ROAD_X+2*ROAD_W/3-2, y, 4, stripeH);
    }

    // obstacles
    state.obstacles.forEach(o => {
      ctx.fillRect(o.x, o.y, o.w, o.h);
    });

    // player car
    const cy = H-60;
    ctx.fillRect(state.carX, cy, CAR_W, CAR_H);
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(state.carX+4, cy+6, CAR_W-8, 8);
    ctx.fillRect(state.carX+4, cy+CAR_H-14, CAR_W-8, 8);
  }

  function step(state, dt) {
    state.carX += state.moveDir * 3.6;
    state.carX = Math.max(ROAD_X, Math.min(ROAD_X+ROAD_W-CAR_W, state.carX));

    state.stripeOffset += state.speed;
    state.distance += state.speed;
    state.score = Math.floor(state.distance/10);

    state.speed = Math.min(6.5, 2.4 + state.distance/3000);
    state.spawnInterval = Math.max(550, 1100 - state.distance/20);

    state.spawnTimer += dt;
    if (state.spawnTimer > state.spawnInterval) {
      state.spawnTimer = 0;
      spawnObstacle(state);
    }

    state.obstacles.forEach(o => o.y += state.speed);
    state.obstacles = state.obstacles.filter(o => o.y < H+40);

    const cy = H-60;
    state.obstacles.forEach(o => {
      if (state.carX < o.x+o.w && state.carX+CAR_W > o.x && cy < o.y+o.h && cy+CAR_H > o.y) {
        state.over = true;
      }
    });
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
      setExtraHud(root, 'SPEED ' + state.speed.toFixed(1));
      if (state.over) {
        state.running = false;
        setLed(root,false);
        showOverlay(root,'CRASHED!','Score: '+state.score,'RETRY ▶');
        return;
      }
      requestAnimationFrame(loop);
    }

    wireDpad(root, (dir, down) => {
      if (dir==='left') state.moveDir = down ? -1 : (state.moveDir===-1?0:state.moveDir);
      if (dir==='right') state.moveDir = down ? 1 : (state.moveDir===1?0:state.moveDir);
    });

    root.querySelector('[data-start-btn]').addEventListener('click', resetAndStart);
    root.addEventListener('mouseenter', ()=>KeyBus.setActive('racing'));
    root.addEventListener('touchstart', ()=>KeyBus.setActive('racing'));

    window.addEventListener('keydown', (e) => {
      if (KeyBus.active !== 'racing' || !state.running) return;
      if (e.key==='ArrowLeft') { e.preventDefault(); state.moveDir=-1; }
      if (e.key==='ArrowRight') { e.preventDefault(); state.moveDir=1; }
    });
    window.addEventListener('keyup', (e) => {
      if (KeyBus.active !== 'racing') return;
      if (e.key==='ArrowLeft' && state.moveDir===-1) state.moveDir=0;
      if (e.key==='ArrowRight' && state.moveDir===1) state.moveDir=0;
    });

    draw(ctx, state);
    showOverlay(root, 'RACING', 'Gaadi chalao, obstacles se bacho', 'START ▶');
  }

  registerGame({
    id: 'racing',
    title: 'RACING',
    cw: W, ch: H,
    instructions: 'Gaadi chalao, obstacles se bacho',
    howto: '◀▶ STEER LEFT / RIGHT · CARS SE BACHO',
    renderControls: () => `
      <div class="dpad" data-dpad>
        <button class="up" data-dir="up" style="visibility:hidden">▲</button>
        <button class="down" data-dir="down" style="visibility:hidden">▼</button>
        <button class="left" data-dir="left">◀</button>
        <button class="right" data-dir="right">▶</button>
        <div class="center"></div>
      </div>
      <div class="action-buttons">
        <div class="pill-btn" style="opacity:.5">STEER</div>
      </div>
    `,
    init
  });
})();
