/* ============ SNAKE ============ */
(function(){
  const COLS = 18, ROWS = 18, CELL = 16;

  function makeState() {
    return {
      snake: [{x:9,y:9},{x:8,y:9},{x:7,y:9}],
      dir: {x:1,y:0},
      pendingDir: {x:1,y:0},
      food: {x:13,y:9},
      score: 0,
      moveTimer: 0,
      moveInterval: 140,
      over: false,
      running: false
    };
  }

  function randFood(state) {
    let f;
    do {
      f = {x: Math.floor(Math.random()*COLS), y: Math.floor(Math.random()*ROWS)};
    } while (state.snake.some(s=>s.x===f.x && s.y===f.y));
    state.food = f;
  }

  function draw(ctx, state) {
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0,0,COLS*CELL,ROWS*CELL);
    ctx.strokeStyle = 'rgba(15,56,15,0.12)';
    for (let x=0;x<=COLS;x++){ ctx.beginPath(); ctx.moveTo(x*CELL,0); ctx.lineTo(x*CELL,ROWS*CELL); ctx.stroke(); }
    for (let y=0;y<=ROWS;y++){ ctx.beginPath(); ctx.moveTo(0,y*CELL); ctx.lineTo(COLS*CELL,y*CELL); ctx.stroke(); }

    ctx.fillStyle = '#0f380f';
    ctx.fillRect(state.food.x*CELL+3, state.food.y*CELL+3, CELL-6, CELL-6);

    state.snake.forEach((seg,i)=>{
      ctx.fillStyle = '#0f380f';
      const pad = i===0 ? 1 : 2;
      ctx.fillRect(seg.x*CELL+pad, seg.y*CELL+pad, CELL-pad*2, CELL-pad*2);
    });
  }

  function step(state) {
    state.dir = state.pendingDir;
    const head = state.snake[0];
    const newHead = {x: head.x+state.dir.x, y: head.y+state.dir.y};

    if (newHead.x<0||newHead.x>=COLS||newHead.y<0||newHead.y>=ROWS) { state.over = true; return; }
    if (state.snake.some(s=>s.x===newHead.x && s.y===newHead.y)) { state.over = true; return; }

    state.snake.unshift(newHead);
    if (newHead.x===state.food.x && newHead.y===state.food.y) {
      state.score += 10;
      randFood(state);
      state.moveInterval = Math.max(60, state.moveInterval - 2);
    } else {
      state.snake.pop();
    }
  }

  function setDir(state, dir) {
    const map = {up:{x:0,y:-1}, down:{x:0,y:1}, left:{x:-1,y:0}, right:{x:1,y:0}};
    const d = map[dir];
    if (!d) return;
    if (d.x === -state.dir.x && d.y === -state.dir.y) return;
    state.pendingDir = d;
  }

  function init(root) {
    const canvas = root.querySelector('[data-canvas]');
    canvas.width = COLS*CELL; canvas.height = ROWS*CELL;
    const ctx = canvas.getContext('2d');

    let state = makeState();
    let lastTime = 0;

    function resetAndStart() {
      state = makeState();
      randFood(state);
      state.running = true;
      hideOverlay(root);
      setLed(root,true);
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }

    function loop(time) {
      if (!state.running) return;
      const dt = time-lastTime; lastTime = time;
      state.moveTimer += dt;
      if (state.moveTimer > state.moveInterval) {
        state.moveTimer = 0;
        step(state);
      }
      draw(ctx,state);
      setScore(root, state.score);
      setExtraHud(root, 'LEN ' + state.snake.length);
      if (state.over) {
        state.running = false;
        setLed(root,false);
        showOverlay(root,'GAME OVER','Score: '+state.score,'RETRY ▶');
        return;
      }
      requestAnimationFrame(loop);
    }

    wireDpad(root, (dir, down) => { if (down && state.running) setDir(state, dir); });

    root.querySelector('[data-start-btn]').addEventListener('click', resetAndStart);
    root.addEventListener('mouseenter', ()=>KeyBus.setActive('snake'));
    root.addEventListener('touchstart', ()=>KeyBus.setActive('snake'));

    window.addEventListener('keydown', (e) => {
      if (KeyBus.active !== 'snake' || !state.running) return;
      const map = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
      if (map[e.key]) { e.preventDefault(); setDir(state, map[e.key]); }
    });

    draw(ctx, state);
    showOverlay(root, 'SNAKE', 'Saanp bada hota jaata hai — khud se na takrao', 'START ▶');
  }

  registerGame({
    id: 'snake',
    title: 'SNAKE',
    cw: COLS*CELL, ch: ROWS*CELL,
    instructions: 'Saanp bada hota jaata hai — khud se na takrao',
    howto: '▲▼◀▶ MOVE THE SNAKE · EAT THE DOTS',
    renderControls: defaultDpadControlsNoButtons,
    init
  });

  function defaultDpadControlsNoButtons() {
    return `
      <div class="dpad" data-dpad>
        <button class="up" data-dir="up">▲</button>
        <button class="down" data-dir="down">▼</button>
        <button class="left" data-dir="left">◀</button>
        <button class="right" data-dir="right">▶</button>
        <div class="center"></div>
      </div>
      <div class="action-buttons">
        <div class="pill-btn" style="opacity:.5">AUTO SPEED+</div>
      </div>
    `;
  }
})();
