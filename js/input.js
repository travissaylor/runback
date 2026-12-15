/* Runback: keyboard and touch input.
 * Move: WASD or arrows. Sprint: Shift or Space (hold). Juke: J or Z. Spin: K or X. Hurdle: L or C.
 * Touch: drag anywhere on the left half for a stick; the HUD move buttons and #touch-sprint do the rest.
 */
(function (RB) {
  'use strict';

  const keys = new Set();
  const queued = { juke: 0, spin: 0, hurdle: 0 };
  const stick = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  let touchSprint = false;
  const MOVE_KEYS = { KeyJ: 'juke', KeyZ: 'juke', KeyK: 'spin', KeyX: 'spin', KeyL: 'hurdle', KeyC: 'hurdle' };
  const HELD = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space'];
  const STICK_RANGE = 46;

  function init(opts) {
    const stickEl = document.getElementById('touch-stick'), knobEl = document.getElementById('touch-knob');
    const zone = document.getElementById('field');

    window.addEventListener('keydown', function (e) {
      // Outside a play, leave Space, Enter and the arrows to the focused menu button.
      const playing = !opts.isPlaying || opts.isPlaying();
      if (e.repeat) { if (playing && HELD.indexOf(e.code) >= 0) e.preventDefault(); return; }
      if (opts.onKey && opts.onKey(e)) { e.preventDefault(); return; }
      if (!playing) return;
      if (HELD.indexOf(e.code) >= 0) { keys.add(e.code); e.preventDefault(); }
      else if (MOVE_KEYS[e.code]) queue(MOVE_KEYS[e.code]);
    });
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

  RB.Input = { init: init, read: read, tick: tick, consume: consume, clear: clear };
})(globalThis.RB = globalThis.RB || {});
