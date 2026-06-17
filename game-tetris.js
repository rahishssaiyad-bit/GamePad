/* ============ TETRIS ============ */
(function(){
  const COLS = 9, ROWS = 14, CELL = 22;

  const SHAPES = {
    I: [[1,1,1,1]],
    O: [[1,1],[1,1]],
    T: [[1,1,1],[0,1,0]],
    S: [[0,1,1],[1,1,0]],
    Z: [[1,1,0],[0,1,1]],
    J: [[0,0,1],[1,1,1]],
    L: [[1,0,0],[1,1,1]]
  };
  const KEYS = Object.keys(SHAPES);

  function rotate(matrix) {
    const rows = matrix.length, cols = matrix[0].length;
    const res = [];
    for (let c=0;c<cols;c++){
      const row = [];
      for (let r=rows-1;r>=0;r--) row.push(matrix[r][c]);
      res.push(row);
    }
    return res;
  }

  function makeState() {
    return {
      grid: Array.from({length:ROWS}, ()=>Array(COLS).fill(0)),
      cur: null, curX:0, curY:0,
      score:0, lines:0, level:1,
      dropTimer:0, dropInterval:600,
      over:false, running:false, paused:false
    };
  }

  function spawn(state) {
    const k = KEYS[Math.floor(Math.random()*KEYS.length)];
    state.cur = SHAPES[k].map(r=>r.slice());
    state.curX = Math.floor(COLS/2) - Math.ceil(state.cur[0].length/2);
    state.curY = -1;
    if (collides(state, state.cur, state.curX, state.curY)) {
      state.over = true;
      state.running = false;
    }
  }

  function collides(state, shape, ox, oy) {
    for (let r=0;r<shape.length;r++){
      for (let c=0;c<shape[r].length;c++){
        if (!shape[r][c]) continue;
        const gx = ox+c, gy = oy+r;
        if (gx<0||gx>=COLS||gy>=ROWS) return true;
        if (gy>=0 && state.grid[gy][gx]) return true;
      }
    }
    return false;
  }

  function merge(state) {
    state.cur.forEach((row,r)=>row.forEach((v,c)=>{
      if (v) {
        const gy = state.curY+r, gx = state.curX+c;
        if (gy>=0) state.grid[gy][gx] = 1;
      }
    }));
  }

  function clearLines(state) {
    let cleared = 0;
    for (let r=ROWS-1;r>=0;r--){
      if (state.grid[r].every(v=>v)) {
        state.grid.splice(r,1);
        state.grid.unshift(Array(COLS).fill(0));
        cleared++;
        r++;
      }
    }
    if (cleared) {
      const pts = [0,100,300,500,800][cleared]||1000;
      state.score += pts * state.level;
      state.lines += cleared;
      state.level = 1 + Math.floor(state.lines/10);
      state.dropInterval = Math.max(120, 600 - (state.level-1)*45);
    }
  }

  function draw(ctx, state) {
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0,0,COLS*CELL,ROWS*CELL);

    ctx.strokeStyle = 'rgba(15,56,15,0.15)';
    for (let x=0;x<=COLS;x++){ ctx.beginPath(); ctx.moveTo(x*CELL,0); ctx.lineTo(x*CELL,ROWS*CELL); ctx.stroke(); }
    for (let y=0;y<=ROWS;y++){ ctx.beginPath(); ctx.moveTo(0,y*CELL); ctx.lineTo(COLS*CELL,y*CELL); ctx.stroke(); }

    ctx.fillStyle = '#0f380f';
    for (let r=0;r<ROWS;r++){
      for (let c=0;c<COLS;c++){
        if (state.grid[r][c]) drawCell(ctx,c,r);
      }
    }
    if (state.cur) {
      state.cur.forEach((row,r)=>row.forEach((v,c)=>{
        if (v) {
          const gy = state.curY+r;
          if (gy>=0) drawCell(ctx, state.curX+c, gy);
        }
      }));
    }
  }
  function drawCell(ctx,c,r){
    ctx.fillRect(c*CELL+1, r*CELL+1, CELL-2, CELL-2);
  }

  function attemptMove(state, dx, dy) {
    if (!collides(state, state.cur, state.curX+dx, state.curY+dy)) {
      state.curX += dx; state.curY += dy;
      return true;
    }
    return false;
  }

  function attemptRotate(state) {
    const r = rotate(state.cur);
    let testX = state.curX;
    if (!collides(state, r, testX, state.curY)) { state.cur = r; return; }
    if (!collides(state, r, testX-1, state.curY)) { state.cur = r; state.curX--; return; }
    if (!collides(state, r, testX+1, state.curY)) { state.cur = r; state.curX++; return; }
  }

  function hardDrop(state) {
    while (attemptMove(state,0,1)) {}
    lockPiece(state);
  }

  function lockPiece(state) {
    merge(state);
    clearLines(state);
    spawn(state);
  }

  function init(root) {
    const canvas = root.querySelector('[data-canvas]');
    const ctx = canvas.getContext('2d');
    canvas.width = COLS*CELL; canvas.height = ROWS*CELL;

    let state = makeState();
    let rafId = null;
    let lastTime = 0;

    function resetAndStart() {
      state = makeState();
      spawn(state);
      state.running = true;
      hideOverlay(root);
      setLed(root, true);
      lastTime = performance.now();
      loop(lastTime);
    }

    function loop(time) {
      if (!state.running) return;
      const dt = time - lastTime;
      lastTime = time;
      if (!state.paused) {
        state.dropTimer += dt;
        if (state.dropTimer > state.dropInterval) {
          state.dropTimer = 0;
          if (!attemptMove(state,0,1)) lockPiece(state);
        }
      }
      draw(ctx, state);
      setScore(root, state.score);
      setExtraHud(root, 'LV ' + state.level);
      if (state.over) {
        state.running = false;
        setLed(root, false);
        showOverlay(root, 'GAME OVER', 'Score: ' + state.score, 'RETRY ▶');
        return;
      }
      rafId = requestAnimationFrame(loop);
    }

    wireDpad(root, (dir, down) => {
      if (!down || !state.running || state.paused) return;
      if (dir==='left') attemptMove(state,-1,0);
      if (dir==='right') attemptMove(state,1,0);
      if (dir==='down') hardDrop(state);
      if (dir==='up') attemptRotate(state);
      draw(ctx,state);
    });
    wireActionButtons(root, (action, down) => {
      if (!down || !state.running) return;
      if (action==='a') attemptRotate(state);
      if (action==='b') hardDrop(state);
      draw(ctx,state);
    });

    root.querySelector('[data-start-btn]').addEventListener('click', resetAndStart);

    root.addEventListener('mouseenter', ()=>KeyBus.setActive('tetris'));
    root.addEventListener('touchstart', ()=>KeyBus.setActive('tetris'));

    window.addEventListener('keydown', (e) => {
      if (KeyBus.active !== 'tetris' || !state.running) return;
      if (['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' '].includes(e.key)) e.preventDefault();
      if (e.key==='ArrowLeft') attemptMove(state,-1,0);
      if (e.key==='ArrowRight') attemptMove(state,1,0);
      if (e.key==='ArrowDown') hardDrop(state);
      if (e.key==='ArrowUp') attemptRotate(state);
      draw(ctx,state);
    });

    draw(ctx, state);
    showOverlay(root, 'TETRIS', 'Blocks girte hain — lines complete karo', 'START ▶');
  }

  registerGame({
    id: 'tetris',
    title: 'TETRIS',
    cw: COLS*CELL, ch: ROWS*CELL,
    instructions: 'Blocks girte hain — lines complete karo',
    howto: '▲ ROTATE · ◀▶ MOVE · ▼ / B HARD DROP',
    init
  });
})();
