/* ============ FISHING ============ */
(function(){
  const W = 280, H = 280;
  const WATER_TOP = 90;

  function makeState() {
    return {
      hook: {x: W/2, y: WATER_TOP-20},
      hookDir: 1,
      casting: false,
      caught: 0,
      score: 0,
      fishes: [],
      spawnTimer: 0,
      spawnInterval: 1400,
      line: 0, // how far hook has descended during cast
      castSpeed: 0,
      message: '',
      messageTimer: 0,
      running:false
    };
  }

  function spawnFish(state) {
    const y = WATER_TOP + 20 + Math.random()*(H-WATER_TOP-50);
    const dir = Math.random()>0.5?1:-1;
    const speed = 0.5 + Math.random()*1.2;
    const size = 10 + Math.random()*8;
    const rare = Math.random() < 0.18;
    state.fishes.push({
      x: dir>0 ? -20 : W+20,
      y, dir, speed, size,
      points: rare ? 50 : 10,
      rare
    });
  }

  function draw(ctx, state) {
    // sky
    ctx.fillStyle = '#c8e89b';
    ctx.fillRect(0,0,W,WATER_TOP);
    // water
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0,WATER_TOP,W,H-WATER_TOP);

    // waterline
    ctx.fillStyle = '#0f380f';
    ctx.fillRect(0,WATER_TOP-2,W,2);

    // boat / rod base
    ctx.fillRect(W/2-14, WATER_TOP-30, 28, 14);

    // fishing line
    ctx.strokeStyle = '#0f380f';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W/2, WATER_TOP-28);
    ctx.lineTo(state.hook.x, state.hook.y);
    ctx.stroke();

    // hook
    ctx.beginPath();
    ctx.arc(state.hook.x, state.hook.y, 4, 0, Math.PI*2);
    ctx.fill();

    // fishes
    state.fishes.forEach(f => {
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.dir < 0) ctx.scale(-1,1);
      ctx.fillStyle = f.rare ? '#0f380f' : '#16530f';
      ctx.beginPath();
      ctx.ellipse(0,0,f.size,f.size*0.5,0,0,Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-f.size,0);
      ctx.lineTo(-f.size-6,-5);
      ctx.lineTo(-f.size-6,5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    if (state.message) {
      ctx.fillStyle = '#0f380f';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, W/2, WATER_TOP+30);
      ctx.textAlign = 'left';
    }
  }

  function step(state, dt) {
    state.hook.x += state.hookDir * 0.9 * (dt/16);
    if (state.hook.x < 30 || state.hook.x > W-30) state.hookDir *= -1;

    if (state.casting) {
      state.hook.y += state.castSpeed * (dt/16);
      if (state.castSpeed > 0 && state.hook.y > H-20) {
        state.castSpeed = -3.2;
      }
      if (state.castSpeed < 0 && state.hook.y < WATER_TOP-20) {
        state.hook.y = WATER_TOP-20;
        state.casting = false;
      }
    }

    state.spawnTimer += dt;
    if (state.spawnTimer > state.spawnInterval) {
      state.spawnTimer = 0;
      spawnFish(state);
    }

    state.fishes.forEach(f => f.x += f.dir*f.speed*(dt/16));
    state.fishes = state.fishes.filter(f => f.x > -40 && f.x < W+40);

    if (state.casting && state.castSpeed > 0) {
      state.fishes.forEach(f => {
        if (!f.caught && Math.abs(f.x-state.hook.x) < f.size && Math.abs(f.y-state.hook.y) < f.size) {
          f.caught = true;
          state.score += f.points;
          state.caught++;
          state.castSpeed = -3.2;
          state.message = f.rare ? 'RARE FISH! +'+f.points : 'CAUGHT! +'+f.points;
          state.messageTimer = 1400;
        }
      });
    }
    state.fishes = state.fishes.filter(f=>!f.caught);

    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer<=0) state.message='';
    }
  }

  function cast(state) {
    if (state.casting) return;
    state.casting = true;
    state.castSpeed = 2.6;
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
      const dt = Math.min(40,time-lastTime); lastTime = time;
      step(state, dt);
      draw(ctx, state);
      setScore(root, state.score);
      setExtraHud(root, 'CAUGHT ' + state.caught);
      requestAnimationFrame(loop);
    }

    wireActionButtons(root, (action, down) => {
      if (action==='a' && down && state.running) cast(state);
    });

    root.querySelector('[data-start-btn]').addEventListener('click', resetAndStart);
    root.addEventListener('mouseenter', ()=>KeyBus.setActive('fishing'));
    root.addEventListener('touchstart', ()=>KeyBus.setActive('fishing'));

    window.addEventListener('keydown', (e) => {
      if (KeyBus.active !== 'fishing' || !state.running) return;
      if (e.key===' ' || e.key==='ArrowDown') { e.preventDefault(); cast(state); }
    });

    draw(ctx, state);
    showOverlay(root, 'FISHING', 'Timing se fish pakdo — A dabao jab fish hook ke neeche ho', 'START ▶');
  }

  registerGame({
    id: 'fishing',
    title: 'FISHING',
    cw: W, ch: H,
    instructions: 'Timing se fish pakdo',
    howto: 'A / SPACE = CAST HOOK · TIMING SE FISH PAKDO',
    renderControls: () => `
      <div class="dpad" data-dpad style="visibility:hidden">
        <button class="up" data-dir="up">▲</button>
        <button class="down" data-dir="down">▼</button>
        <button class="left" data-dir="left">◀</button>
        <button class="right" data-dir="right">▶</button>
        <div class="center"></div>
      </div>
      <div class="action-buttons">
        <button class="btn-round" data-action="a">CAST</button>
      </div>
    `,
    init
  });
})();
