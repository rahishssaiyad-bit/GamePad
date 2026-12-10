/* ============ COLOUR THEME: recolours every game's canvas at runtime ============ */
(function(){
  const P = CanvasRenderingContext2D.prototype;
  const fsD = Object.getOwnPropertyDescriptor(P, 'fillStyle');
  const ssD = Object.getOwnPropertyDescriptor(P, 'strokeStyle');
  const FR = P.fillRect, FL = P.fill;
  const DEF = ['#ff5d73','#ffd23f','#4cc9f0','#7ed321','#b565f0','#ff8a3d'];
  const CFG = {
    tetris:  { m:'col', c:['#ff5d73','#ffb627','#4cc9f0','#7ed321','#b565f0'] },
    racing:  { bg:'#5b5f73', hills:0, c:['#ff5d73','#ffd23f','#4cc9f0','#ff8a3d'] },
    fishing: { sky:['#7fd0f0','#1f6fb8'], c:['#ff8a3d','#ffd23f','#ff5d73'] },
    snake:   { c:['#2fbf4a','#ffd23f','#ff5d73'] },
    shooting:{ c:['#ff5d73','#b565f0','#ffd23f','#4cc9f0'] }
  };
  const cfg = c => CFG[gid(c)] || {};
  function gid(cv){ return cv.__g || (cv.__g = ((cv.closest && cv.closest('section')) || {}).id || 'x'); }

  function sky(ctx){
    const h = ctx.canvas.height;
    if (!ctx.__sk || ctx.__skh !== h) {
      const s = cfg(ctx.canvas).sky || ['#5fb8e8','#c4ecf7'];
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, s[0]); g.addColorStop(1, s[1]);
      ctx.__sk = g; ctx.__skh = h;
    }
    return ctx.__sk;
  }
  function mapFill(ctx, v){
    ctx.__raw = v; let m = v;
    if (v === '#9bbc0f') m = cfg(ctx.canvas).bg || sky(ctx);
    else if (v === '#0f380f') m = DEF[0];
    else if (v === '#c8e89b') m = '#a9e1f7';
    else if (typeof v === 'string' && v.indexOf('rgba(15,56,15,') === 0) {
      const a = parseFloat(v.slice(14));
      m = a >= 0.5 ? 'rgba(79,157,63,.95)' : 'rgba(25,55,90,' + a + ')';
    }
    ctx.__mapped = m; fsD.set.call(ctx, m);
  }
  Object.defineProperty(P, 'fillStyle', { get(){ return fsD.get.call(this); }, set(v){ mapFill(this, v); }, configurable: true });
  Object.defineProperty(P, 'strokeStyle', { get(){ return ssD.get.call(this); }, set(v){
    let m = v;
    if (v === '#0f380f') m = '#1f3a5f';
    else if (typeof v === 'string' && v.indexOf('rgba(15,56,15,') === 0) m = 'rgba(255,255,255,0.28)';
    ssD.set.call(this, m);
  }, configurable: true });

  function pick(ctx, x, y, w, h){
    const c = cfg(ctx.canvas), L = c.c || DEF;
    const i = c.m === 'col' ? Math.floor(x / w) : (w >= h*2 ? Math.floor(y / h) : (w*3 + h*5));
    return L[((i % L.length) + L.length) % L.length];
  }
  function cloud(ctx, x, y, s){
    ctx.beginPath(); ctx.arc(x, y, 7*s, 0, 6.3); ctx.arc(x+9*s, y-5*s, 10*s, 0, 6.3); ctx.arc(x+20*s, y, 7*s, 0, 6.3); FL.call(ctx);
    FR.call(ctx, x, y-1*s, 20*s, 7*s);
  }
  function backdrop(ctx){
    const W = ctx.canvas.width, H = ctx.canvas.height, t = performance.now(), c = cfg(ctx.canvas);
    if (c.hills !== 0) {
      fsD.set.call(ctx, '#58a171');
      [[.12,.34],[.55,.44],[.92,.32]].forEach(h => { ctx.beginPath(); ctx.arc(W*h[0], H+6, H*h[1], 0, 6.3); FL.call(ctx); });
      fsD.set.call(ctx, '#ffffff');
      for (let i = 0; i < 3; i++) cloud(ctx, ((t*0.006*(1 + i*.45) + i*W/3) % (W+70)) - 40, H*(.12 + .13*i), 1 + (i%2)*.3);
    }
    fsD.set.call(ctx, ctx.__mapped);
  }

  P.fillRect = function(x, y, w, h){
    const raw = this.__raw;
    if (raw === '#9bbc0f') {
      FR.call(this, x, y, w, h);
      if (w >= this.canvas.width - 1 && h >= this.canvas.height - 1) backdrop(this);
      return;
    }
    if (raw === '#0f380f') {
      const big = w > 80 || h > 80;
      fsD.set.call(this, big ? '#4f9d3f' : pick(this, x, y, w, h));
      FR.call(this, x, y, w, h);
      if (!big && w >= 6 && h >= 6) {
        fsD.set.call(this, 'rgba(255,255,255,.4)'); FR.call(this, x, y, w, Math.max(2, h*.2|0));
        fsD.set.call(this, 'rgba(0,0,0,.2)'); FR.call(this, x, y+h-2, w, 2);
      }
      fsD.set.call(this, this.__mapped); return;
    }
    FR.call(this, x, y, w, h);
  };
  P.fill = function(){
    if (this.__raw === '#0f380f') { fsD.set.call(this, '#ffd23f'); FL.apply(this, arguments); fsD.set.call(this, this.__mapped); }
    else FL.apply(this, arguments);
  };
})();
