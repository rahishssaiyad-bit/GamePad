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
        <div class="led" data-led></div>
        <div class="gnum">NO.${String(index+1).padStart(2,'0')}</div>
      </div>
    </div>
    <div class="screen-frame">
      <div class="screen-wrap">
        <canvas data-canvas width="${def.cw||300}" height="${def.ch||300}"></canvas>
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
  ov.classList.add('show');
}
function hideOverlay(root) {
  root.querySelector('[data-overlay]').classList.remove('show');
}
function setScore(root, val) {
  const el = root.querySelector('[data-score]');
  if (el) el.textContent = val;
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
