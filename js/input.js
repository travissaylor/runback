/* Runback: keyboard and touch input.
 * Two keyboard layouts, so one hand runs and the other does the moves:
 *   'wasd'    left hand runs on W A S D, right hand has J juke, K spin, L hurdle
 *   'arrows'  right hand runs on the arrow keys, left hand has A juke, S spin, D hurdle
 * Sprint is Space or Shift (hold) in both, under a thumb or little finger of either hand.
 * The layout follows the player: pressing an arrow key selects 'arrows', pressing W selects 'wasd'.
 * Touch: drag anywhere on the left half for a stick; the HUD move buttons and #touch-sprint do the rest.
 */
(function (RB) {
  'use strict';

  const keys = new Set();
  const queued = { juke: 0, spin: 0, hurdle: 0 };
  const stick = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  let touchSprint = false;
  const SCHEMES = {
    wasd: {
      held: ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space'],
      moves: { KeyJ: 'juke', KeyK: 'spin', KeyL: 'hurdle' },
      labels: { juke: 'J', spin: 'K', hurdle: 'L', sprint: 'Space' }
    },
    arrows: {
      held: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space'],
      moves: { KeyA: 'juke', KeyS: 'spin', KeyD: 'hurdle' },
      labels: { juke: 'A', spin: 'S', hurdle: 'D', sprint: 'Space' }
    }
  };
  const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  let scheme = 'wasd', onScheme = null;
  const STICK_RANGE = 46;

  function init(opts) {
    const stickEl = document.getElementById('touch-stick'), knobEl = document.getElementById('touch-knob');
    const zone = document.getElementById('field');

    window.addEventListener('keydown', function (e) {
      // Outside a play, leave Space, Enter and the arrows to the focused menu button.
      const playing = !opts.isPlaying || opts.isPlaying();
      if (e.repeat) { if (playing && SCHEMES[scheme].held.indexOf(e.code) >= 0) e.preventDefault(); return; }
      if (opts.onKey && opts.onKey(e)) { e.preventDefault(); return; }
      if (!playing) return;
      if (ARROWS.indexOf(e.code) >= 0) setScheme('arrows');
      else if (e.code === 'KeyW') setScheme('wasd');
      const sc = SCHEMES[scheme];
      if (sc.held.indexOf(e.code) >= 0) { keys.add(e.code); e.preventDefault(); }
      else if (sc.moves[e.code]) queue(sc.moves[e.code]);
    });
    onScheme = opts.onScheme || null;
    window.addEventListener('keyup', function (e) { keys.delete(e.code); });
    window.addEventListener('blur', function () { keys.clear(); release(); if (opts.onBlur) opts.onBlur(); });

    function release() {
      stick.active = false; stick.id = null; stick.x = 0; stick.y = 0;
      if (stickEl) stickEl.hidden = true;
    }
    zone.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || stick.active) return;
      document.body.classList.add('is-touch');
      if (e.clientX > window.innerWidth * 0.6) return;
      stick.active = true; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = 0; stick.y = 0;
      if (stickEl) {
        stickEl.hidden = false;
        stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px';
        knobEl.style.transform = 'translate(0px, 0px)';
      }
      e.preventDefault();
    });
    window.addEventListener('pointermove', function (e) {
      if (!stick.active || e.pointerId !== stick.id) return;
      let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
      const d = Math.hypot(dx, dy);
      if (d > STICK_RANGE) { dx *= STICK_RANGE / d; dy *= STICK_RANGE / d; }
      stick.x = dx / STICK_RANGE; stick.y = -dy / STICK_RANGE;
      if (knobEl) knobEl.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
    });
    ['pointerup', 'pointercancel'].forEach(function (type) {
      window.addEventListener(type, function (e) { if (e.pointerId === stick.id) release(); });
    });

    document.querySelectorAll('#moves .move').forEach(function (btn) {
      btn.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse') document.body.classList.add('is-touch');
        queue(btn.dataset.move);
        e.preventDefault();
      });
    });
    const sprintBtn = document.getElementById('touch-sprint');
    if (sprintBtn) {
      sprintBtn.addEventListener('pointerdown', function (e) { touchSprint = true; sprintBtn.classList.add('held'); e.preventDefault(); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (type) {
        sprintBtn.addEventListener(type, function () { touchSprint = false; sprintBtn.classList.remove('held'); });
      });
    }
    document.addEventListener('contextmenu', function (e) { if (document.body.classList.contains('is-touch')) e.preventDefault(); });
  }

  function setScheme(next) {
    if (!SCHEMES[next] || next === scheme) return;
    scheme = next;
    keys.clear();
    if (onScheme) onScheme(next, SCHEMES[next].labels);
  }

  function queue(move) { if (move in queued) queued[move] = 0.2; }
  function consume(move) { if (move in queued) queued[move] = 0; }
  function tick(dt) { for (const k in queued) if (queued[k] > 0) queued[k] -= dt; }
  function clear() { keys.clear(); for (const k in queued) queued[k] = 0; }

  function read() {
    let mx = 0, my = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) my += 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) my -= 1;
    if (stick.active) { mx = stick.x; my = stick.y; }
    return {
      mx: mx, my: my,
      sprint: touchSprint || keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space'),
      juke: queued.juke > 0, spin: queued.spin > 0, hurdle: queued.hurdle > 0
    };
  }

  RB.Input = {
    init: init, read: read, tick: tick, consume: consume, clear: clear, setScheme: setScheme,
    get scheme() { return scheme; },
    labels: function (name) { return SCHEMES[name || scheme].labels; }
  };
})(globalThis.RB = globalThis.RB || {});
