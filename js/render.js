/* Runback: canvas renderer. PLACEHOLDER: flat shapes only, to be replaced by the real art pass.
 *
 * CONTRACT (main.js calls exactly these; keep the names and signatures)
 *   RB.Render.init(canvas)        once at boot
 *   RB.Render.resize()            at boot and on window resize; size the backing store from
 *                                 canvas.clientWidth/clientHeight and devicePixelRatio
 *   RB.Render.reset(state)        a new play has started: snap the camera, clear particles
 *   RB.Render.onEvent(ev, state)  one simulation event (see the event list in sim.js)
 *   RB.Render.draw(state, frame)  every animation frame.
 *                                 frame = { dt, time, paused, mode: 'attract' | 'play', home, away }
 *                                 dt is real seconds since the last draw (0 is possible), home/away are
 *                                 team objects from config.js ({ name, short, primary, secondary }).
 * The renderer owns the camera. The state shape is documented at the top of sim.js. Treat state as
 * read-only. World +y is upfield and must point up the screen.
 */
(function (RB) {
  'use strict';

  const F = RB.FIELD;
  let canvas, ctx, vw = 0, vh = 0, dpr = 1, camY = 20, scale = 10;

  function init(c) { canvas = c; ctx = c.getContext('2d'); }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = canvas.clientWidth; vh = canvas.clientHeight;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
  }

  function reset(state) { camY = state.returner.y + 14; }
  function onEvent() {}

  function sx(x) { return vw / 2 + (x - F.width / 2) * scale; }
  function sy(y) { return vh / 2 - (y - camY) * scale; }

  function dot(a, color, r) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx(a.x), sy(a.y) - (a.z || 0) * scale, (r || a.radius) * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(s, frame) {
    if (!s) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(vw / (F.width + 8), vh / 42);
    const focus = s.phase === 'kick' || s.phase === 'ready' ? Math.max(s.returner.y, s.ball.landing.y) : s.returner.y;
    const target = Math.max(-F.endzone + 18, Math.min(F.length + F.endzone - 18, focus + 12));
    camY += (target - camY) * Math.min(1, frame.dt * 4);

    ctx.fillStyle = '#1c3d24'; ctx.fillRect(0, 0, vw, vh);
    ctx.fillStyle = '#2f7d3a';
    ctx.fillRect(sx(0), sy(F.length + F.endzone), F.width * scale, (F.length + 2 * F.endzone) * scale);
    ctx.fillStyle = frame.home.secondary; ctx.fillRect(sx(0), sy(0), F.width * scale, F.endzone * scale);
    ctx.fillStyle = frame.away.primary; ctx.fillRect(sx(0), sy(F.length + F.endzone), F.width * scale, F.endzone * scale);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1;
    for (let y = 0; y <= 100; y += 5) {
      ctx.beginPath(); ctx.moveTo(sx(0), sy(y)); ctx.lineTo(sx(F.width), sy(y)); ctx.stroke();
    }
    ctx.strokeRect(sx(0), sy(F.length + F.endzone), F.width * scale, (F.length + 2 * F.endzone) * scale);

    s.stage.zones.forEach(function (z) {
      ctx.fillStyle = z.type === 'puddle' ? 'rgba(40,90,160,0.55)' : 'rgba(220,240,255,0.6)';
      ctx.beginPath(); ctx.ellipse(sx(z.x), sy(z.y), z.rx * scale, z.ry * scale, 0, 0, Math.PI * 2); ctx.fill();
    });
    if (s.ball.landing.visible) {
      ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx(s.ball.landing.x), sy(s.ball.landing.y), s.ball.landing.r * scale, 0, Math.PI * 2); ctx.stroke();
    }
    s.blockers.forEach(function (b) { dot(b, b.state === 'stunned' ? '#8a7a4a' : frame.home.primary); });
    s.defenders.forEach(function (d) { dot(d, d.state === 'prone' ? '#555' : d.state === 'lunge' ? '#ff4040' : frame.away.primary); });
    dot(s.returner, s.returner.immune > 0 ? '#ffffff' : frame.home.primary, s.returner.radius * 1.2);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx(s.returner.x), sy(s.returner.y) - s.returner.z * scale, s.returner.radius * 1.2 * scale, 0, Math.PI * 2); ctx.stroke();
    if (s.ball.state !== 'held' && s.ball.state !== 'dead') {
      ctx.fillStyle = '#8b4a1f';
      ctx.beginPath(); ctx.arc(sx(s.ball.x), sy(s.ball.y) - s.ball.z * scale * 0.6, (0.3 + s.ball.z * 0.02) * scale, 0, Math.PI * 2); ctx.fill();
    }
  }

  RB.Render = { init: init, resize: resize, reset: reset, onEvent: onEvent, draw: draw };
})(globalThis.RB = globalThis.RB || {});
