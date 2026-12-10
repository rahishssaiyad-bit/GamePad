/* ============ SHARED CONSOLE BUILDER ============ */

const GAMES = []; // populated by each game-*.js file: {id, title, num, controls, accentBtn}

function registerGame(def) {
  GAMES.push(def);
}

function buildConsoleDOM(def, index) {
  const wrap = document.createElement('section');
  wrap.className = 'console';
  wrap.id = def.id;

  const ctrlHtml = def.renderControls ? def.renderControls() : defaultDpadControls(def);

  wrap.innerHTML = `
    <div class="console-header">
      <div class="gname">${def.title}</div>
      <div class="led-row">
        <div class="hearts">♥♥♥</div>
        <div class="led" data-led></div>
        <div class="gnum">NO.${String(index+1).padStart(2,'0')}</div>
      </div>
    </div>
    <div class="screen-frame">
      <div class="screen-wrap">
        <canvas data-canvas width="${def.cw||300}" height="${def.ch||300}"></canvas>
        <canvas class="fx" data-fx width="${def.cw||300}" height="${def.ch||300}"></canvas>
        <div class="scanlines"></div>
        <div class="screen-glass"></div>
        <div class="overlay-msg" data-overlay>
          <div class="big" data-overlay-title>READY?</div>
          <div data-overlay-sub>${def.instructions||''}</div>
          <button data-start-btn>START ▶</button>
        </div>
      </div>
      <div class="hud-row" data-hud>
        <span>SCORE <b data-score>0</b></span>
        <span data-extra-hud></span>
      </div>
    </div>
    <div class="controls">
      ${ctrlHtml}
    </div>
    <div class="speaker-grille">${'<div></div>'.repeat(7)}</div>
    <div class="how-to">${def.howto||''}</div>
  `;
  return wrap;
}

function defaultDpadControls(def) {
  return `
    <div class="dpad" data-dpad>
      <button class="up" data-dir="up">▲</button>
      <button class="down" data-dir="down">▼</button>
      <button class="left" data-dir="left">◀</button>
      <button class="right" data-dir="right">▶</button>
      <div class="center"></div>
    </div>
    <div class="action-buttons">
      <button class="btn-round alt" data-action="b">B</button>
      <button class="btn-round" data-action="a">A</button>
    </div>
  `;
}

/* Generic D-Pad wiring: calls onDir(dir, isDown) */
function wireDpad(root, onDir) {
  const dpad = root.querySelector('[data-dpad]');
  if (!dpad) return;
  const buttons = dpad.querySelectorAll('button[data-dir]');
  buttons.forEach(btn => {
    const dir = btn.dataset.dir;
    const press = (e) => { e.preventDefault(); btn.classList.add('active'); onDir(dir, true); };
    const release = (e) => { if(e) e.preventDefault(); btn.classList.remove('active'); onDir(dir, false); };
    btn.addEventListener('mousedown', press);
    btn.addEventListener('touchstart', press, {passive:false});
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
    btn.addEventListener('touchend', release);
    btn.addEventListener('touchcancel', release);
  });
}

function wireActionButtons(root, onAction) {
  root.querySelectorAll('[data-action]').forEach(btn => {
    const act = btn.dataset.action;
    const press = (e) => { e.preventDefault(); onAction(act, true); };
    const release = (e) => { if(e) e.preventDefault(); onAction(act, false); };
    btn.addEventListener('mousedown', press);
    btn.addEventListener('touchstart', press, {passive:false});
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
    btn.addEventListener('touchend', release);
  });
}

function setLed(root, on) {
  const led = root.querySelector('[data-led]');
  if (led) led.classList.toggle('on', on);
}

function showOverlay(root, title, sub, btnLabel) {
  const ov = root.querySelector('[data-overlay]');
  root.querySelector('[data-overlay-title]').textContent = title;
  if (sub !== undefined) root.querySelector('[data-overlay-sub]').textContent = sub;
  const btn = root.querySelector('[data-start-btn]');
  if (btnLabel) btn.textContent = btnLabel;
  ov.classList.remove('show'); void ov.offsetWidth; ov.classList.add('show');
  const light = ['#ffd23f','#ff5d73','#4cc9f0','#ffffff'];
  if (/OVER|CRASH|DEAD|LOST/i.test(title)) { FX.shake(root); FX.burst(root, null, null, 40, light); }
  else if (/WIN|MADE IT|CLEAR|DONE/i.test(title)) { FX.burst(root, null, null, 60, ['#ffd23f','#ffffff','#7ed321','#ff5d73','#4cc9f0']); }
}
function hideOverlay(root) {
  root.querySelector('[data-overlay]').classList.remove('show');
  const w = root.querySelector('.screen-wrap');
  w.classList.remove('boot'); void w.offsetWidth; w.classList.add('boot');
}
function setScore(root, val) {
  const el = root.querySelector('[data-score]');
  if (el && el.textContent !== String(val)) {
    el.textContent = val;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
}
function setExtraHud(root, text) {
  const el = root.querySelector('[data-extra-hud]');
  if (el) el.textContent = text;
}

/* Keyboard helper: maps a set of keys to dir callback for whichever console is "focused" (last interacted) */
const KeyBus = {
  active: null,
  setActive(id){ this.active = id; }
};

function isKeyDirMap(map) {
  return {
    ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right',
    w:'up', s:'down', a:'left', d:'right',
    W:'up', S:'down', A:'left', D:'right'
  };
}

/* ============ FX: particles + shake (shared by all games) ============ */
const FX = {
  reduced: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches,
  sys: new WeakMap(),
  _get(root){
    let s = this.sys.get(root);
    if (!s) { const cv = root.querySelector('[data-fx]'); s = {cv, ctx: cv.getContext('2d'), p: [], on: false}; this.sys.set(root, s); }
    return s;
  },
  burst(root, x, y, n, pal){
    if (this.reduced) return;
    const s = this._get(root), g = root.querySelector('[data-canvas]');
    if (s.cv.width !== g.width || s.cv.height !== g.height) { s.cv.width = g.width; s.cv.height = g.height; }
    if (x == null) { x = g.width/2; y = g.height/2; }
    const cols = pal || ['#ff5d73','#ffd23f','#4cc9f0','#7ed321','#b565f0'];
    for (let i=0;i<(n||14);i++){
      const a = Math.random()*6.283, v = 1 + Math.random()*3;
      s.p.push({x, y, vx: Math.cos(a)*v, vy: Math.sin(a)*v - 1.2, life: 28 + Math.random()*28, sz: 2 + (Math.random()*3|0), c: cols[i % cols.length]});
    }
    if (!s.on) { s.on = true; requestAnimationFrame(() => this._tick(s)); }
  },
  _tick(s){
    const c = s.ctx; c.clearRect(0, 0, s.cv.width, s.cv.height);
    s.p = s.p.filter(q => q.life > 0);
    s.p.forEach(q => {
      q.x += q.vx; q.y += q.vy; q.vy += 0.12; q.life--;
      c.globalAlpha = Math.min(1, q.life/18); c.fillStyle = q.c; c.fillRect(q.x|0, q.y|0, q.sz, q.sz);
    });
    c.globalAlpha = 1;
    if (s.p.length) requestAnimationFrame(() => this._tick(s)); else s.on = false;
  },
  shake(root){
    if (this.reduced) return;
    const f = root.querySelector('.screen-frame');
    f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
  }
};
