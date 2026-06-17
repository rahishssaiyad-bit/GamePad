/* ============ FROG / JUMP ============ */
(function(){
  const COLS = 11, ROWS = 11, CELL = 24;
  const W = COLS*CELL, H = ROWS*CELL;

  function makeState() {
    const lanes = [];
    // rows 1..9 are lanes (alternating road/river), row 0 = goal, row 10 = start
    for (let r=1; r<ROWS-1; r++) {
      const isRiver = r % 2 === 0;
      const dir = (r % 4 === 0) ? 1 : -1;
      const speed = 0.4 + (r%3)*0.25;
      const gap = 90 + (r%2)*20;
      const objs = [];
      const count = 3;
      for (let i=0;i<count;i++) {
        objs.push({ x: i*(W/count) + Math.random()*30, w: isRiver? 50:34 });
      }
      lanes.push({ r, isRiver, dir, speed, objs, w: isRiver?50:34 });
    }
    return {
      frog: {col: Math.floor(COLS/2), row: ROWS-1},
      lanes,
      score: 0,
      best: 0,
      onLog: null,
      running:false, over:false, won:false
    };
  }

  function draw(ctx, state) {
    // background bands
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0,0,W,H);

    for (let r=0;r<ROWS;r++) {
      const isGoal = r===0;
      const isStart = r===ROWS-1;
      ctx.fillStyle = (isGoal||isStart) ? 'rgba(15,56,15,0.18)' : 'rgba(15,56,15,0.06)';
      ctx.fillRect(0, r*CELL, W, CELL);
    }

    ctx.fillStyle = '#0f380f';
    state.lanes.forEach(lane => {
      lane.objs.forEach(o => {
        const y = lane.r*CELL+3;
        ctx.fillRect(((o.x % (W+lane.w)) + (W+lane.w)) % (W+lane.w) - lane.w, y, lane.w, CELL-6);
      });
    });

    // frog
    const fx = state.frog.col*CELL, fy = state.frog.row*CELL;
    ctx.fillRect(fx+4, fy+4, CELL-8, CELL-8);
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(fx+7, fy+7, 4, 4);
    ctx.fillRect(fx+CELL-11, fy+7, 4, 4);
  }

  function step(state, dt) {
    state.lanes.forEach(lane => {
      lane.objs.forEach(o => { o.x += lane.dir * lane.speed * (dt/16); });
    });

    // check collision / log riding
    const frogRow = state.lanes.find(l=>l.r===state.frog.row);
    if (frogRow) {
      const fx = state.frog.col*CELL+CELL/2;
      let onSomething = false;
      let carrySpeed = 0;
      frogRow.objs.forEach(o => {
        const ox = ((o.x % (W+frogRow.w)) + (W+frogRow.w)) % (W+frogRow.w) - frogRow.w;
        if (fx > ox && fx < ox+frogRow.w) {
          onSomething = true;
          carrySpeed = frogRow.dir*frogRow.speed*(dt/16);
        }
      });
      if (frogRow.isRiver) {
        if (!onSomething) { state.over = true; }
        else {
          state.frog.col = Math.max(0, Math.min(COLS-1, state.frog.col + carrySpeed/CELL));
        }
      } else {
        if (onSomething) { state.over = true; }
      }
    }
  }

  function moveFrog(state, dir) {
    if (dir==='up') { state.frog.row = Math.max(0, state.frog.row-1); state.score = Math.max(state.score, (ROWS-1-state.frog.row)*10); }
    if (dir==='down') state.frog.row = Math.min(ROWS-1, state.frog.row+1);
    if (dir==='left') state.frog.col = Math.max(0, Math.round(state.frog.col)-1);
    if (dir==='right') state.frog.col = Math.min(COLS-1, Math.round(state.frog.col)+1);
    if (state.frog.row === 0) state.won = true;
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
      const dt = Math.min(40, time-lastTime); lastTime = time;
      step(state, dt);
      draw(ctx,state);
      setScore(root, state.score);
      setExtraHud(root, state.won?'GOAL!':'ROW ' + (ROWS-1-state.frog.row));
      if (state.over || state.won) {
        state.running = false;
        setLed(root,false);
        showOverlay(root, state.won?'YOU MADE IT!':'GAME OVER', 'Score: '+state.score, state.won?'PLAY AGAIN ▶':'RETRY ▶');
        return;
      }
      requestAnimationFrame(loop);
    }

    let lastMoveTime = 0;
    wireDpad(root, (dir, down) => {
      if (!down || !state.running) return;
      const now = performance.now();
      if (now - lastMoveTime < 130) return;
      lastMoveTime = now;
      moveFrog(state, dir);
      draw(ctx, state);
    });

    root.querySelector('[data-start-btn]').addEventListener('click', resetAndStart);
    root.addEventListener('mouseenter', ()=>KeyBus.setActive('frog'));
    root.addEventListener('touchstart', ()=>KeyBus.setActive('frog'));

    window.addEventListener('keydown', (e) => {
      if (KeyBus.active !== 'frog' || !state.running) return;
      const map = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
      if (map[e.key]) {
        e.preventDefault();
        const now = performance.now();
        if (now - lastMoveTime < 130) return;
        lastMoveTime = now;
        moveFrog(state, map[e.key]);
        draw(ctx,state);
      }
    });

    draw(ctx, state);
    showOverlay(root, 'FROG JUMP', 'Character ko jump karake platforms par le jao', 'START ▶');
  }

  registerGame({
    id: 'frog',
    title: 'FROG JUMP',
    cw: W, ch: H,
    instructions: 'Character ko jump karake platforms par le jao',
    howto: '▲▼◀▶ JUMP · LOGS PAR SAWAR HO, ROAD PAR BACHO',
    init
  });
})();
