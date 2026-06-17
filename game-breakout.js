/* ============ BREAKOUT / ARKANOID ============ */
(function(){
  const W = 280, H = 320;
  const PADDLE_W = 56, PADDLE_H = 10;
  const BALL_R = 5;
  const ROWS = 5, COLS = 8;
  const BRICK_W = W/COLS, BRICK_H = 14;

  function makeState() {
    const bricks = [];
    for (let r=0;r<ROWS;r++){
      for (let c=0;c<COLS;c++){
        bricks.push({x:c*BRICK_W, y:r*BRICK_H+20, w:BRICK_W, h:BRICK_H, alive:true});
      }
    }
    return {
      paddleX: W/2 - PADDLE_W/2,
      ball: {x:W/2, y:H-40, vx:2.2, vy:-2.8},
      bricks,
      score:0, lives:3,
      moveDir: 0,
      running:false, over:false, won:false
    };
  }

  function draw(ctx, state) {
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0,0,W,H);

    ctx.fillStyle = '#0f380f';
    state.bricks.forEach(b => {
      if (b.alive) ctx.fillRect(b.x+1, b.y+1, b.w-2, b.h-2);
    });

    ctx.fillRect(state.paddleX, H-18, PADDLE_W, PADDLE_H);

    ctx.beginPath();
    ctx.arc(state.ball.x, state.ball.y, BALL_R, 0, Math.PI*2);
    ctx.fill();
  }

  function step(state) {
    state.paddleX += state.moveDir * 4.2;
    state.paddleX = Math.max(0, Math.min(W-PADDLE_W, state.paddleX));

    const b = state.ball;
    b.x += b.vx; b.y += b.vy;

    if (b.x < BALL_R || b.x > W-BALL_R) { b.vx *= -1; b.x = Math.max(BALL_R, Math.min(W-BALL_R, b.x)); }
    if (b.y < BALL_R) { b.vy *= -1; b.y = BALL_R; }

    if (b.y > H-18-BALL_R && b.y < H-18+PADDLE_H && b.x > state.paddleX && b.x < state.paddleX+PADDLE_W && b.vy > 0) {
      b.vy *= -1;
      const hitPos = (b.x - state.paddleX)/PADDLE_W - 0.5;
      b.vx += hitPos * 2.4;
      b.vx = Math.max(-4.5, Math.min(4.5, b.vx));
    }

    state.bricks.forEach(brick => {
      if (!brick.alive) return;
      if (b.x > brick.x && b.x < brick.x+brick.w && b.y > brick.y && b.y < brick.y+brick.h) {
        brick.alive = false;
        b.vy *= -1;
        state.score += 10;
      }
    });

    if (b.y > H+10) {
      state.lives--;
      if (state.lives <= 0) {
        state.over = true;
      } else {
        b.x = W/2; b.y = H-40; b.vx = 2.2; b.vy = -2.8;
      }
    }

    if (state.bricks.every(br=>!br.alive)) {
      state.won = true;
      state.over = true;
    }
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
      step(state);
      draw(ctx,state);
      setScore(root, state.score);
      setExtraHud(root, 'LIVES ' + state.lives);
      if (state.over) {
        state.running = false;
        setLed(root,false);
        showOverlay(root, state.won?'YOU WIN!':'GAME OVER', 'Score: '+state.score, 'RETRY ▶');
        return;
      }
      requestAnimationFrame(loop);
    }

    wireDpad(root, (dir, down) => {
      if (dir==='left') state.moveDir = down ? -1 : (state.moveDir===-1?0:state.moveDir);
      if (dir==='right') state.moveDir = down ? 1 : (state.moveDir===1?0:state.moveDir);
    });

    root.querySelector('[data-start-btn]').addEventListener('click', resetAndStart);
    root.addEventListener('mouseenter', ()=>KeyBus.setActive('breakout'));
    root.addEventListener('touchstart', ()=>KeyBus.setActive('breakout'));

    window.addEventListener('keydown', (e) => {
      if (KeyBus.active !== 'breakout' || !state.running) return;
      if (e.key==='ArrowLeft') { e.preventDefault(); state.moveDir=-1; }
      if (e.key==='ArrowRight') { e.preventDefault(); state.moveDir=1; }
    });
    window.addEventListener('keyup', (e) => {
      if (KeyBus.active !== 'breakout') return;
      if (e.key==='ArrowLeft' && state.moveDir===-1) state.moveDir=0;
      if (e.key==='ArrowRight' && state.moveDir===1) state.moveDir=0;
    });

    draw(ctx, state);
    showOverlay(root, 'BREAKOUT', 'Ball se bricks todo', 'START ▶');
  }

  registerGame({
    id: 'breakout',
    title: 'BREAKOUT',
    cw: W, ch: H,
    instructions: 'Ball se bricks todo',
    howto: '◀▶ MOVE PADDLE · BALL BOUNCE KARKE BRICKS TODE',
    renderControls: () => `
      <div class="dpad" data-dpad>
        <button class="up" data-dir="up" style="visibility:hidden">▲</button>
        <button class="down" data-dir="down" style="visibility:hidden">▼</button>
        <button class="left" data-dir="left">◀</button>
        <button class="right" data-dir="right">▶</button>
        <div class="center"></div>
      </div>
      <div class="action-buttons">
        <div class="pill-btn" style="opacity:.5">PADDLE</div>
      </div>
    `,
    init
  });
})();
