/* ============ SOKOBAN ============ */
(function(){
  const CELL = 28;

  // # wall, . floor, $ box, * box-on-goal, @ player, + player-on-goal, ' ' empty, . goal handled separately
  const LEVELS = [
    [
      "#######",
      "#.....#",
      "#.$.@.#",
      "#..#..#",
      "#.G.$.#",
      "#.....#",
      "#######"
    ],
    [
      "########",
      "#..#...#",
      "#.$.$..#",
      "#..#.G.#",
      "#.G.#..#",
      "#..@...#",
      "########"
    ],
    [
      "#########",
      "#...#...#",
      "#.$.#.G.#",
      "#.......#",
      "#.G.@.$.#",
      "#.......#",
      "#########"
    ]
  ];

  function parseLevel(raw) {
    const grid = raw.map(row => row.split(''));
    let player = {x:0,y:0};
    const boxes = [];
    const goals = [];
    const walls = [];
    grid.forEach((row,y) => row.forEach((ch,x) => {
      if (ch==='#') walls.push({x,y});
      if (ch==='@') player = {x,y};
      if (ch==='$') boxes.push({x,y});
      if (ch==='G') goals.push({x,y});
    }));
    const cols = Math.max(...grid.map(r=>r.length));
    const rows = grid.length;
    return {walls, player, boxes, goals, cols, rows};
  }

  function makeState(levelIdx) {
    const lvl = parseLevel(LEVELS[levelIdx % LEVELS.length]);
    return {
      levelIdx,
      ...lvl,
      moves: 0,
      won: false,
      running: true
    };
  }

  function isWall(state,x,y) { return state.walls.some(w=>w.x===x&&w.y===y); }
  function boxAt(state,x,y) { return state.boxes.find(b=>b.x===x&&b.y===y); }
  function isGoal(state,x,y) { return state.goals.some(g=>g.x===x&&g.y===y); }

  function move(state, dir) {
    if (state.won) return;
    const d = {up:{x:0,y:-1}, down:{x:0,y:1}, left:{x:-1,y:0}, right:{x:1,y:0}}[dir];
    if (!d) return;
    const nx = state.player.x+d.x, ny = state.player.y+d.y;
    if (isWall(state,nx,ny)) return;
    const box = boxAt(state,nx,ny);
    if (box) {
      const bnx = nx+d.x, bny = ny+d.y;
      if (isWall(state,bnx,bny) || boxAt(state,bnx,bny)) return;
      box.x = bnx; box.y = bny;
    }
    state.player.x = nx; state.player.y = ny;
    state.moves++;
    if (state.goals.every(g => boxAt(state,g.x,g.y))) {
      state.won = true;
    }
  }

  function draw(ctx, state) {
    const W = state.cols*CELL, H = state.rows*CELL;
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0,0,W,H);

    ctx.fillStyle = 'rgba(15,56,15,0.85)';
    state.walls.forEach(w => ctx.fillRect(w.x*CELL+1, w.y*CELL+1, CELL-2, CELL-2));

    ctx.strokeStyle = 'rgba(15,56,15,0.5)';
    ctx.lineWidth = 2;
    state.goals.forEach(g => {
      ctx.beginPath();
      ctx.arc(g.x*CELL+CELL/2, g.y*CELL+CELL/2, CELL/4, 0, Math.PI*2);
      ctx.stroke();
    });

    ctx.fillStyle = '#0f380f';
    state.boxes.forEach(b => {
      const onGoal = isGoal(state,b.x,b.y);
      ctx.fillRect(b.x*CELL+4, b.y*CELL+4, CELL-8, CELL-8);
      if (onGoal) {
        ctx.fillStyle = '#9bbc0f';
        ctx.fillRect(b.x*CELL+9, b.y*CELL+9, CELL-18, CELL-18);
        ctx.fillStyle = '#0f380f';
      }
    });

    // player
    const px = state.player.x*CELL, py = state.player.y*CELL;
    ctx.beginPath();
    ctx.arc(px+CELL/2, py+CELL/2, CELL/2-4, 0, Math.PI*2);
    ctx.fill();
  }

  function init(root) {
    const canvas = root.querySelector('[data-canvas]');
    const ctx = canvas.getContext('2d');

    let state = makeState(0);

    function applyCanvasSize() {
      canvas.width = state.cols*CELL;
      canvas.height = state.rows*CELL;
    }

    function startLevel(idx) {
      state = makeState(idx);
      applyCanvasSize();
      hideOverlay(root);
      setLed(root,true);
      draw(ctx,state);
      setScore(root, state.moves);
      setExtraHud(root, 'LEVEL ' + (idx+1) + '/' + LEVELS.length);
    }

    wireDpad(root, (dir, down) => {
      if (!down || !state.running) return;
      move(state, dir);
      draw(ctx,state);
      setScore(root, state.moves);
      if (state.won) {
        if (state.levelIdx+1 < LEVELS.length) {
          setLed(root,false);
          showOverlay(root, 'LEVEL CLEAR!', 'Moves: '+state.moves, 'NEXT LEVEL ▶');
        } else {
          setLed(root,false);
          showOverlay(root, 'ALL LEVELS DONE!', 'Total moves: '+state.moves, 'PLAY AGAIN ▶');
        }
      }
    });

    root.querySelector('[data-start-btn]').addEventListener('click', () => {
      if (state.won && state.levelIdx+1 < LEVELS.length) {
        startLevel(state.levelIdx+1);
      } else {
        startLevel(0);
      }
    });

    wireActionButtons(root, (action, down) => {
      if (action==='b' && down) startLevel(state.levelIdx); // reset/restart level
    });

    root.addEventListener('mouseenter', ()=>KeyBus.setActive('sokoban'));
    root.addEventListener('touchstart', ()=>KeyBus.setActive('sokoban'));

    window.addEventListener('keydown', (e) => {
      if (KeyBus.active !== 'sokoban' || !state.running) return;
      const map = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
      if (map[e.key]) {
        e.preventDefault();
        move(state, map[e.key]);
        draw(ctx,state);
        setScore(root, state.moves);
        if (state.won) {
          showOverlay(root, state.levelIdx+1<LEVELS.length?'LEVEL CLEAR!':'ALL LEVELS DONE!', 'Moves: '+state.moves, state.levelIdx+1<LEVELS.length?'NEXT LEVEL ▶':'PLAY AGAIN ▶');
        }
      }
    });

    applyCanvasSize();
    draw(ctx, state);
    showOverlay(root, 'SOKOBAN', 'Boxes push karke goal (circle) par rakho', 'START ▶');
  }

  registerGame({
    id: 'sokoban',
    title: 'SOKOBAN',
    cw: 7*CELL, ch: 7*CELL,
    instructions: 'Boxes push karke goal par rakho',
    howto: '▲▼◀▶ PUSH BOXES TO GOALS · B = RESTART LEVEL',
    renderControls: () => `
      <div class="dpad" data-dpad>
        <button class="up" data-dir="up">▲</button>
        <button class="down" data-dir="down">▼</button>
        <button class="left" data-dir="left">◀</button>
        <button class="right" data-dir="right">▶</button>
        <div class="center"></div>
      </div>
      <div class="action-buttons">
        <button class="btn-round alt" data-action="b">RST</button>
      </div>
    `,
    init
  });
})();
