/* Runback: the simulation. Pure logic, no DOM, runs in the browser and in Node.
 *
 * RB.Sim.createPlay(stageIndex, seed) -> state
 * RB.Sim.step(state, input, dt)       advance one fixed step (dt = RB.TUNE.step)
 * RB.Sim.autopilot(state) -> input    simple bot, used for the title screen and for tests
 *
 * input = { mx, my, sprint, juke, spin, hurdle }   mx/my in -1..1, my>0 is upfield
 *
 * STATE SHAPE (everything a renderer needs; units are yards, seconds, radians)
 *   time, phase ('ready' | 'kick' | 'run' | 'touchdown' | 'down'), phaseTime, done
 *   stage            entry from RB.STAGES (team colours, weather, wind, zones)
 *   returner         { x, y, z, vx, vy, speed, facing, radius, state, stateTime, action, actionTime,
 *                      hasBall, stamina (0..1), exhausted, immune }
 *                    state: 'idle' | 'run' | 'sprint' | 'juke' | 'spin' | 'hurdle' | 'land' | 'tackled' | 'celebrate'
 *                    z is height off the ground (only non-zero during a hurdle)
 *   blockers[]       { id, number, x, y, vx, vy, speed, facing, radius, state, stateTime, block }
 *                    state: 'run' | 'block' | 'stunned'. They run as a convoy: a formation that stays a few
 *                    yards in front of the returner and follows the stage's route (see `convoy`).
 *   convoy           { x, y } the centre the blocker formation is built around
 *   block            While a blocker and a defender are engaged, both carry the same `block` object:
 *                    { blockerId, defenderId, t (seconds so far), dur (seconds it will last), progress (0..1),
 *                      outcome ('pancake' = the blocker wins and puts him on his back, 'shed' = the defender
 *                      rips free and the blocker stumbles), driveX, driveY (unit vector the blocker is
 *                      driving the defender along) }. It is null at all other times. The two stay in
 *                      contact, face each other, and surge and sway together while it lasts.
 *   defenders[]      { id, number, type, x, y, vx, vy, speed, facing, radius, state, stateTime, proneKind, awake }
 *                    type: 'chaser' | 'contain' | 'speedster' | 'heavy' | 'safety'
 *                    state: 'run' | 'blocked' | 'lunge' | 'prone'; proneKind: 'miss' | 'shed' | 'pancake'
 *                    awake: false while he holds his post (state 'run', standing or shuffling, facing the
 *                    returner), true once he has broken on the ball. Gunners are awake from the kick.
 *   kickerId         id of the defender who kicks off
 *   ball             { x, y, z, state, t, spin, hang, landing: { x, y, r, visible } }
 *                    state: 'tee' | 'air' | 'held' | 'loose' | 'dead'; t is flight progress 0..1
 *   moves            { juke, spin, hurdle } each { unlocked, cooldown, max }
 *   stats            { runTime, evades, breaks, pancakes, cleanCatch, startY }
 *   result           null until the play ends, then { type, yardLine, time, bonuses[], total }
 *                    type: 'touchdown' | 'tackled' | 'oob' | 'muff'
 *   events[]         appended during step(); the caller drains it every frame. Each { type, x, y, ... }
 *                    types: kick, catch {clean}, bounce, scoop, alert {id} (a posted defender breaks on
 *                    the returner), juke {side}, spin, hurdle, land, lunge {id},
 *                    lungeMiss {id}, breakTackle {id}, blockStart {blockerId, defenderId},
 *                    pancake {id, blockerId}, shed {id, blockerId}, slip {id}, splash, exhausted,
 *                    tackle {id}, oob, muff, touchdown
 * facing is atan2(vy, vx) in world space, so PI/2 points upfield.
 */
(function (RB) {
  'use strict';

  const F = RB.FIELD, T = RB.TUNE, W = F.width, L = F.length;
  const NOZONE = { speed: 1, traction: 1, type: null };
  const PUDDLE = { speed: 0.62, traction: 0.8, type: 'puddle' };
  const ICE = { speed: 1, traction: 0.15, type: 'ice' };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t * t * (3 - 2 * t); }

  function agent(id, x, y, radius) {
    return { id: id, x: x, y: y, z: 0, vx: 0, vy: 0, speed: 0, facing: Math.PI / 2, radius: radius, state: 'run', stateTime: 0 };
  }

  function createPlay(stageIndex, seed) {
    const stage = RB.STAGES[stageIndex];
    const rand = RB.rng((stageIndex + 1) * 7919 + (seed | 0) * 104729 + 17);
    const k = stage.kick;
    const hang = lerp(k.hang[0], k.hang[1], rand());
    const base = { x: W / 2 + (rand() * 2 - 1) * k.spread * (W / 2 - 6), y: lerp(k.depth[0], k.depth[1], rand()) };
    const fin = {
      x: clamp(base.x + stage.wind.x * (0.7 + 0.6 * rand()), 4, W - 4),
      y: clamp(base.y + stage.wind.y * (0.7 + 0.6 * rand()), 1.5, 16)
    };

    const r = agent('r', W / 2, 6, T.returner.radius);
    r.state = 'idle'; r.action = null; r.actionTime = 0; r.immune = 0;
    r.stamina = 1; r.exhausted = false; r.restTime = 0; r.hasBall = false; r.zoneType = null;

    const s = {
      stageIndex: stageIndex, seed: seed | 0, stage: stage, rand: rand,
      time: 0, phase: 'ready', phaseTime: 0, done: false,
      returner: r, blockers: [], defenders: [], blocks: [], kickerId: null,
      ball: {
        x: W / 2, y: T.kick.fromY, z: 0, state: 'tee', t: 0, spin: 0, hang: hang,
        apex: 0.67 * hang * hang, from: { x: W / 2, y: T.kick.fromY }, base: base,
        drift: { x: fin.x - base.x, y: fin.y - base.y }, vx: 0, vy: 0, looseTime: 0,
        landing: { x: base.x, y: base.y, r: T.returner.catchRadius, visible: false }
      },
      convoy: { x: base.x, y: base.y + T.blocker.lead, startX: base.x, startY: base.y + T.blocker.lead, started: false },
      moves: {},
      stats: { runTime: 0, evades: 0, breaks: 0, pancakes: 0, cleanCatch: false, startY: 0 },
      result: null, events: [], trail: [], tick: 0
    };
    for (const name in T.moves) {
      s.moves[name] = { unlocked: stageIndex >= T.moves[name].unlock, cooldown: 0, max: T.moves[name].cooldown };
    }

    // Kicking team. Gunners run down under the kick. Everyone else runs to a post upfield and holds
    // it until the returner gets close (see stage.layout in config.js).
    const C = T.cover, lay = stage.layout;
    let num = 40;
    function addDefender(type, x, y) {
      const tp = T.defenders[type];
      const d = agent('d' + s.defenders.length, x, y, tp.radius);
      d.type = type; d.tp = tp; d.number = num++; d.laneX = x; d.coverDepth = 3 + rand() * 5;
      d.maxSpeed = T.returner.run * tp.speed * stage.speed * (0.97 + 0.06 * rand());
      d.lungeCd = 0; d.proneKind = null; d.proneDur = 0; d.facing = -Math.PI / 2; d.block = null;
      d.post = null; d.awake = true; d.alert = C.alert + stage.alert + (rand() * 2 - 1) * C.jitter;
      s.defenders.push(d);
      return d;
    }
    function addBlocker(x, y) {
      const b = agent('b' + s.blockers.length, x, y, T.blocker.radius);
      b.number = 60 + s.blockers.length; b.target = null; b.engageCd = 0; b.stunDur = 0;
      b.block = null; b.slotX = 0; b.slotY = 0;
      s.blockers.push(b);
      return b;
    }
    lay.gunners.forEach(function (g) { addDefender(g.type, g.x, T.kick.fromY - 1 + rand() * 0.6); });
    lay.waves.forEach(function (wave) {
      wave.men.forEach(function (man) {
        const safety = man.type === 'safety';
        const d = addDefender(man.type, safety ? W / 2 - 1.2 : man.x, safety ? T.kick.fromY + 2.5 : T.kick.fromY - 1 + rand() * 0.6);
        d.post = { x: man.x, y: man.y }; d.awake = false;
        if (safety) s.kickerId = d.id;
      });
    });
    if (!s.kickerId) {
      // No dedicated kicker: the most central player kicks.
      let best = s.defenders[0];
      s.defenders.forEach(function (d) { if (Math.abs(d.x - W / 2) < Math.abs(best.x - W / 2)) best = d; });
      s.kickerId = best.id;
    }
    // Return team: every blocker starts in formation just upfield of where the kick will land, in view
    // from the first moment, so the player can see the escort before choosing a line.
    stage.formation.forEach(function (slot) {
      const b = addBlocker(clamp(s.convoy.x + slot[0], 1.5, W - 1.5), s.convoy.y + slot[1]);
      b.slotX = slot[0]; b.slotY = slot[1];
    });
    s.all = [r].concat(s.blockers, s.defenders);
    return s;
  }

  function emit(s, type, at, extra) {
    const ev = { type: type, x: at.x, y: at.y, time: s.time };
    if (extra) for (const key in extra) ev[key] = extra[key];
    s.events.push(ev);
  }

  function zoneAt(s, x, y) {
    const zs = s.stage.zones;
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i], dx = (x - z.x) / z.rx, dy = (y - z.y) / z.ry;
      if (dx * dx + dy * dy <= 1) return z.type === 'puddle' ? PUDDLE : ICE;
    }
    return NOZONE;
  }

  // Momentum model. `grip` (yd/s^2) is how hard a player can brake or cut. Speeding up is slower than
  // that and tapers off near top speed, and a hard cut bleeds forward speed, so nobody turns on a dime.
  function approachVel(a, vx, vy, grip, dt, top) {
    const MV = T.move, sp = Math.hypot(a.vx, a.vy);
    let ex = vx - a.vx, ey = vy - a.vy;
    const e = Math.hypot(ex, ey);
    if (e < 1e-6) return;
    if (sp < 0.4) {
      const m = grip * MV.launch * dt;
      if (e <= m) { a.vx = vx; a.vy = vy; } else { a.vx += ex / e * m; a.vy += ey / e * m; }
      return;
    }
    const hx = a.vx / sp, hy = a.vy / sp;
    let par = ex * hx + ey * hy;
    let px = ex - par * hx, py = ey - par * hy;
    const perp = Math.hypot(px, py), lat = grip * dt;
    const up = grip * MV.launch * (1 - MV.taper * Math.min(1, sp / (top || 9))) * dt;
    par = clamp(par, -grip * dt, up);
    if (perp > lat) { px *= lat / perp; py *= lat / perp; }
    par -= MV.cutCost * Math.min(perp, lat);
    a.vx += par * hx + px; a.vy += par * hy + py;
  }

  function steerTo(a, tx, ty, maxSpeed, grip, dt) {
    const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { approachVel(a, 0, 0, grip, dt, maxSpeed); return; }
    const sp = Math.min(maxSpeed, d * 3);
    approachVel(a, dx / d * sp, dy / d * sp, grip, dt, maxSpeed);
  }

  function integrate(a, dt) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    a.speed = Math.hypot(a.vx, a.vy);
    if (a.speed > 0.6) a.facing = Math.atan2(a.vy, a.vx);
  }

  function live(s) { return s.phase === 'ready' || s.phase === 'kick' || s.phase === 'run'; }

  // ---------------------------------------------------------------- ball

  function updateBall(s, dt) {
    const b = s.ball, r = s.returner;
    if (b.state === 'tee') {
      if (s.phaseTime >= T.readyTime) {
        b.state = 'air'; b.landing.visible = true;
        s.phase = 'kick'; s.phaseTime = 0;
        emit(s, 'kick', b);
      }
    } else if (b.state === 'air') {
      b.t = Math.min(1, b.t + dt / b.hang);
      const e = ease(Math.min(1, b.t * 1.25));
      b.landing.x = b.base.x + b.drift.x * e;
      b.landing.y = b.base.y + b.drift.y * e;
      b.x = lerp(b.from.x, b.base.x + b.drift.x * b.t, b.t);
      b.y = lerp(b.from.y, b.base.y + b.drift.y * b.t, b.t);
      b.z = b.apex * 4 * b.t * (1 - b.t);
      b.spin += dt * 14;
      if (b.t >= 1) {
        b.landing.visible = false;
        const d = Math.hypot(r.x - b.x, r.y - b.y);
        if (d <= T.returner.catchRadius) {
          s.stats.cleanCatch = d <= T.returner.cleanCatch;
          secure(s, 'catch', { clean: s.stats.cleanCatch });
        } else {
          b.state = 'loose'; b.looseTime = 0;
          const dx = b.x - b.from.x, dy = b.y - b.from.y, dl = Math.hypot(dx, dy) || 1;
          b.vx = dx / dl * 5 + (s.rand() * 2 - 1) * 3;
          b.vy = dy / dl * 5 + (s.rand() * 2 - 1) * 2;
          emit(s, 'bounce', b);
        }
      }
    } else if (b.state === 'loose') {
      b.looseTime += dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      const damp = Math.exp(-1.8 * dt);
      b.vx *= damp; b.vy *= damp;
      b.z = Math.abs(Math.sin(b.looseTime * 7)) * 1.2 * Math.exp(-2 * b.looseTime);
      b.spin += dt * 9;
      if (s.phase !== 'kick') return;
      if (Math.hypot(r.x - b.x, r.y - b.y) < 1.1) { secure(s, 'scoop'); return; }
      let lost = b.looseTime > T.kick.looseWindow || b.x < 0 || b.x > W || b.y < -F.endzone;
      for (let i = 0; i < s.defenders.length && !lost; i++) {
        const d = s.defenders[i];
        if (d.state === 'run' && Math.hypot(d.x - b.x, d.y - b.y) < 1) lost = true;
      }
      if (lost) { b.state = 'dead'; finish(s, 'muff'); }
    } else if (b.state === 'held') {
      b.x = r.x; b.y = r.y; b.z = r.z + 0.9;
    }
  }

  function secure(s, type, extra) {
    const r = s.returner;
    s.ball.state = 'held'; r.hasBall = true;
    s.phase = 'run'; s.phaseTime = 0;
    s.stats.startY = r.y;
    emit(s, type, r, extra);
  }

  // ---------------------------------------------------------------- returner

  function nearestDefender(s, activeOnly) {
    const r = s.returner;
    let best = null, bd = Infinity;
    for (let i = 0; i < s.defenders.length; i++) {
      const d = s.defenders[i];
      if (activeOnly && d.state !== 'run' && d.state !== 'lunge') continue;
      const dd = Math.hypot(d.x - r.x, d.y - r.y);
      if (dd < bd) { bd = dd; best = d; }
    }
    return best ? { d: best, dist: bd } : null;
  }

  function updateReturner(s, inp, dt) {
    const r = s.returner, RT = T.returner, M = T.moves;
    r.stateTime += dt;
    for (const name in s.moves) {
      if (s.moves[name].cooldown > 0) s.moves[name].cooldown = Math.max(0, s.moves[name].cooldown - dt);
    }
    if (r.immune > 0) r.immune = Math.max(0, r.immune - dt);

    if (!live(s)) {
      approachVel(r, 0, 0, s.phase === 'touchdown' ? 10 : 45, dt);
      integrate(r, dt);
      r.z = 0;
      return;
    }

    let mx = inp.mx || 0, my = inp.my || 0;
    const ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; }
    const moving = ml > 0.15;
    const zone = r.z > 0.2 ? NOZONE : zoneAt(s, r.x, r.y);
    if (zone.type !== r.zoneType) {
      if (zone.type === 'puddle') emit(s, 'splash', r);
      r.zoneType = zone.type;
    }

    // Start a move. Only with the ball in hand, and only when no other move is running.
    if (s.phase === 'run' && !r.action) {
      if (inp.juke && s.moves.juke.unlocked && s.moves.juke.cooldown <= 0) {
        let side = Math.abs(mx) > 0.3 ? Math.sign(mx) : 0;
        if (!side) {
          const near = nearestDefender(s, true);
          side = near && near.d.x > r.x ? -1 : 1;
        }
        r.action = 'juke'; r.actionTime = 0; r.jukeSide = side; r.jukeVy = r.vy * M.juke.carry;
        r.immune = Math.max(r.immune, M.juke.immune);
        s.moves.juke.cooldown = M.juke.cooldown;
        emit(s, 'juke', r, { side: side });
      } else if (inp.spin && s.moves.spin.unlocked && s.moves.spin.cooldown <= 0) {
        r.action = 'spin'; r.actionTime = 0;
        r.immune = Math.max(r.immune, M.spin.dur);
        s.moves.spin.cooldown = M.spin.cooldown;
        emit(s, 'spin', r);
      } else if (inp.hurdle && s.moves.hurdle.unlocked && s.moves.hurdle.cooldown <= 0) {
        const hx = moving ? mx / ml : Math.cos(r.facing), hy = moving ? my / ml : Math.sin(r.facing);
        const hs = Math.max(r.speed, M.hurdle.dist / M.hurdle.dur);
        r.action = 'hurdle'; r.actionTime = 0; r.vx = hx * hs; r.vy = hy * hs;
        r.immune = Math.max(r.immune, M.hurdle.dur);
        s.moves.hurdle.cooldown = M.hurdle.cooldown;
        emit(s, 'hurdle', r);
      }
    }

    let sprinting = false;
    if (inp.sprint && moving && !r.exhausted && r.stamina > 0 && r.action !== 'hurdle') {
      sprinting = true;
      r.restTime = 0;
      r.stamina -= RT.staminaDrain * dt;
      if (r.stamina <= 0) { r.stamina = 0; r.exhausted = true; emit(s, 'exhausted', r); }
    } else {
      r.restTime += dt;
      if (r.restTime >= RT.regenDelay) {
        r.stamina = Math.min(1, r.stamina + RT.staminaRegen * (s.stage.secondWind ? RT.secondWind : 1) * dt);
      }
      if (r.exhausted && r.stamina >= RT.staminaRecover) r.exhausted = false;
    }

    let speedMul = 1, steer = true;
    if (r.action) {
      r.actionTime += dt;
      if (r.action === 'juke') {
        steer = false;
        r.vx = r.jukeSide * M.juke.dist / M.juke.dur;
        r.vy = r.jukeVy;
        if (r.actionTime >= M.juke.dur) { r.vx = r.jukeSide * 2; r.action = null; }
      } else if (r.action === 'spin') {
        speedMul = M.spin.speedMul;
        if (r.actionTime >= M.spin.dur) r.action = null;
      } else if (r.action === 'hurdle') {
        steer = false;
        r.z = Math.sin(Math.PI * Math.min(1, r.actionTime / M.hurdle.dur)) * M.hurdle.height;
        if (r.actionTime >= M.hurdle.dur) {
          r.z = 0; r.action = 'land'; r.actionTime = 0;
          emit(s, 'land', r);
        }
      } else if (r.action === 'land') {
        speedMul = M.hurdle.landMul;
        if (r.actionTime >= M.hurdle.land) r.action = null;
      }
    }
    if (steer) {
      const max = (sprinting ? RT.sprint : RT.run) * zone.speed * speedMul;
      const accel = RT.accel * zone.traction * s.stage.traction;
      if (moving) approachVel(r, mx * max, my * max, accel, dt, max);
      else approachVel(r, 0, 0, accel, dt, max);
    }
    integrate(r, dt);

    r.y = Math.max(r.y, -F.endzone + 0.6);
    if (s.phase !== 'run') {
      r.x = clamp(r.x, 0.6, W - 0.6);
      r.y = Math.min(r.y, 60);
    }
    const next = r.action || (r.speed < 0.5 ? 'idle' : sprinting ? 'sprint' : 'run');
    if (next !== r.state) { r.state = next; r.stateTime = 0; }

    if (s.phase === 'run') s.stats.runTime += dt;
    if (s.tick % 4 === 0) {
      s.trail.push({ x: r.x, y: r.y, vx: r.vx, vy: r.vy });
      if (s.trail.length > 24) s.trail.shift();
    }
  }

  // Where a defender thinks the returner is: his position `delay` seconds ago.
  function perceived(s, delay) {
    const n = s.trail.length;
    if (!n) return s.returner;
    return s.trail[Math.max(0, n - 1 - Math.round(delay * 30))];
  }

  // ---------------------------------------------------------------- defenders

  function updateDefender(s, d, dt) {
    const r = s.returner, tp = d.tp, st = s.stage;
    d.stateTime += dt;
    if (d.lungeCd > 0) d.lungeCd -= dt;

    if (d.state === 'blocked') { integrate(d, dt); if (d.block) d.facing = d.block.face + Math.PI; return; }
    if (d.state === 'prone') {
      approachVel(d, 0, 0, 28, dt);
      integrate(d, dt);
      if (d.stateTime >= d.proneDur && live(s)) {
        d.state = 'run'; d.stateTime = 0; d.proneKind = null; d.lungeCd = T.lunge.cooldown;
      }
      return;
    }
    if (d.state === 'lunge') {
      integrate(d, dt);
      if (d.stateTime >= T.lunge.dur) {
        d.state = 'prone'; d.stateTime = 0; d.proneKind = 'miss';
        d.proneDur = tp.prone * st.proneScale;
        if (s.phase === 'run') { s.stats.evades++; emit(s, 'lungeMiss', d, { id: d.id }); }
      }
      return;
    }

    const zone = zoneAt(s, d.x, d.y);
    let maxSp = d.maxSpeed * zone.speed, tx = d.x, ty = d.y, go = true;
    if (s.phase === 'ready') {
      if (d.id === s.kickerId) { tx = s.ball.x; ty = s.ball.y + 0.6; maxSp *= 0.5; } else go = false;
    } else if (s.phase === 'kick') {
      if (s.ball.state === 'loose' && d.awake) { tx = s.ball.x; ty = s.ball.y; }
      else if (!d.awake) { tx = d.post.x; ty = d.post.y; }
      else {
        tx = lerp(d.laneX, s.ball.landing.x, 0.35);
        ty = s.ball.landing.y + d.coverDepth;
        maxSp *= 0.93;
      }
    } else if (s.phase === 'run' && !d.awake) {
      // Hold the post, mirroring the returner a little, until he is close or has got past.
      const ad = Math.hypot(r.x - d.x, r.y - d.y);
      if (ad < d.alert || r.y > d.y - 5) {
        d.awake = true;
        emit(s, 'alert', d, { id: d.id });
      } else {
        tx = clamp(d.post.x + clamp((r.x - d.post.x) * 0.35, -T.cover.shade, T.cover.shade), 1, W - 1);
        ty = d.post.y;
        maxSp *= Math.hypot(d.post.x - d.x, d.post.y - d.y) > 6 ? 1 : T.cover.holdSpeed;
      }
    } else if (s.phase === 'run') {
      const p = perceived(s, tp.react * st.reactScale);
      const dist = Math.hypot(p.x - d.x, p.y - d.y);
      const lead = Math.min(dist / (d.maxSpeed + 0.01), 1.1) * tp.lead;
      tx = p.x + p.vx * lead; ty = p.y + p.vy * lead;
      if (d.type === 'contain' && dist > 8) {
        tx = p.x + (d.laneX < W / 2 ? -5.5 : 5.5); ty = p.y + 7;
      } else if (d.type === 'safety' && dist > 15) {
        tx = p.x + p.vx * 0.5; ty = Math.min(96, Math.max(p.y + 18, d.y - 4));
      } else if (dist > 16) {
        tx = lerp(tx, d.laneX, 0.4);
      }
      tx = clamp(tx, 0.5, W - 0.5);

      const ad = Math.hypot(r.x - d.x, r.y - d.y);
      if (ad < tp.lungeRange && d.lungeCd <= 0 && r.z < 0.3) {
        const ax = r.x + r.vx * T.lunge.aim - d.x, ay = r.y + r.vy * T.lunge.aim - d.y, al = Math.hypot(ax, ay) || 1;
        const ls = Math.max(T.lunge.speed, d.speed * T.lunge.boost);
        d.vx = ax / al * ls; d.vy = ay / al * ls;
        d.state = 'lunge'; d.stateTime = 0;
        emit(s, 'lunge', d, { id: d.id });
        integrate(d, dt);
        return;
      }
    } else {
      go = false;
    }
    // Tacklers keep their feet on a bad surface a little better than the ball carrier does.
    const accel = tp.accel * zone.traction * (0.4 + 0.6 * st.traction);
    if (go) steerTo(d, tx, ty, maxSp, accel, dt); else approachVel(d, 0, 0, accel, dt);
    integrate(d, dt);
    if (!d.awake && d.speed <= 0.6 && s.phase !== 'ready') d.facing = Math.atan2(r.y - d.y, r.x - d.x);
  }

  // ---------------------------------------------------------------- blockers

  // Move the convoy's centre: it stays `lead` yards in front of the returner, never comes back, and
  // eases from where the kick landed onto the stage's route.
  function updateConvoy(s, dt) {
    const c = s.convoy, B = T.blocker, r = s.returner;
    if (s.phase !== 'run') {
      c.x = s.ball.landing.x; c.y = s.ball.landing.y + B.lead;
      return;
    }
    if (!c.started) { c.started = true; c.startX = c.x; c.startY = c.y; }
    c.y = Math.max(c.y, Math.min(r.y + B.lead, c.y + B.speed * dt));
    c.x = lerp(c.startX, RB.routeX(s.stage.route, c.y), ease(clamp((c.y - c.startY) / 14, 0, 1)));
  }

  // Free blockers pick up the nearest tackler who has broken and come within reach.
  function assignBlocks(s) {
    const r = s.returner, B = T.blocker, taken = {}, pairs = [];
    s.blockers.forEach(function (b) {
      const d = b.target;
      if (!d) return;
      if (b.state !== 'run' || d.state !== 'run' || Math.hypot(d.x - b.x, d.y - b.y) > B.keep || (s.phase === 'run' && d.y < r.y - 4)) b.target = null;
      else taken[d.id] = true;
    });
    s.blockers.forEach(function (b) {
      if (b.state !== 'run' || b.target || b.engageCd > 0) return;
      s.defenders.forEach(function (d) {
        if (d.state !== 'run' || !d.awake || taken[d.id] || (s.phase === 'run' && d.y < r.y - 3)) return;
        const dist = Math.hypot(d.x - b.x, d.y - b.y);
        if (dist <= B.reach) pairs.push({ b: b, d: d, dist: dist });
      });
    });
    pairs.sort(function (p, q) { return p.dist - q.dist; });
    pairs.forEach(function (p) {
      if (p.b.target || taken[p.d.id]) return;
      p.b.target = p.d; taken[p.d.id] = true;
    });
  }

  function startBlock(s, b, d) {
    const st = s.stage, a = s.phase === 'run' ? s.returner : s.ball.landing;
    b.target = null;
    if (d.type === 'speedster' && s.rand() < 0.3) {
      b.state = 'stunned'; b.stateTime = 0; b.stunDur = 0.7; b.engageCd = 1.5;
      emit(s, 'slip', b, { id: b.id });
      return;
    }
    // The blocker drives his man away from the ball carrier.
    let dx = d.x - a.x, dy = d.y - a.y;
    const dl = Math.hypot(dx, dy) || 1;
    dx /= dl; dy /= dl;
    const bl = {
      blockerId: b.id, defenderId: d.id, t: 0, progress: 0,
      dur: lerp(2.2, 4.2, s.rand()) * st.blockScale * (d.type === 'heavy' ? 0.5 : 1),
      outcome: s.rand() < st.pancake * (d.type === 'heavy' ? 0.3 : 1) ? 'pancake' : 'shed',
      driveX: dx, driveY: dy, phase: s.rand() * 6.28, face: Math.atan2(d.y - b.y, d.x - b.x), b: b, d: d
    };
    b.state = 'block'; b.stateTime = 0; d.state = 'blocked'; d.stateTime = 0;
    b.block = d.block = bl;
    s.blocks.push(bl);
    emit(s, 'blockStart', { x: (b.x + d.x) / 2, y: (b.y + d.y) / 2 }, { blockerId: b.id, defenderId: d.id });
  }

  function updateBlocks(s, dt) {
    for (let i = s.blocks.length - 1; i >= 0; i--) {
      const bl = s.blocks[i], b = bl.b, d = bl.d;
      bl.t += dt; bl.progress = Math.min(1, bl.t / bl.dur);
      // Locked up: the pair surges along the drive line and sways across it, and the finish shows early.
      const left = bl.dur - bl.t;
      let surge = 0.45 + 0.55 * Math.sin(bl.t * 5.2 + bl.phase), sway = 0.6 * Math.sin(bl.t * 3.1 + bl.phase * 2);
      if (left < 0.4) { if (bl.outcome === 'pancake') surge = 2.4; else { surge = -0.5; sway *= 2.5; } }
      b.vx = d.vx = bl.driveX * surge - bl.driveY * sway;
      b.vy = d.vy = bl.driveY * surge + bl.driveX * sway;
      bl.face = Math.atan2(d.y - b.y, d.x - b.x);
      if (bl.t < bl.dur || !live(s)) continue;
      s.blocks.splice(i, 1);
      b.block = d.block = null;
      if (bl.outcome === 'pancake') {
        d.state = 'prone'; d.stateTime = 0; d.proneKind = 'pancake'; d.proneDur = 2.6;
        b.state = 'run'; b.stateTime = 0; b.engageCd = 0.6;
        s.stats.pancakes++;
        emit(s, 'pancake', d, { id: d.id, blockerId: b.id });
      } else {
        d.state = 'run'; d.stateTime = 0; d.lungeCd = 0.5;
        b.state = 'stunned'; b.stateTime = 0; b.stunDur = 1.4; b.engageCd = 1.4;
        emit(s, 'shed', d, { id: d.id, blockerId: b.id });
      }
    }
  }

  function updateBlocker(s, b, dt) {
    const B = T.blocker;
    b.stateTime += dt;
    if (b.engageCd > 0) b.engageCd -= dt;
    if (b.state === 'block') { integrate(b, dt); if (b.block) b.facing = b.block.face; return; }
    if (b.state === 'stunned') {
      approachVel(b, 0, 0, 20, dt);
      integrate(b, dt);
      if (b.stateTime >= b.stunDur) { b.state = 'run'; b.stateTime = 0; }
      return;
    }
    const zone = zoneAt(s, b.x, b.y), accel = B.accel * zone.traction * s.stage.traction;
    const tgt = b.target && b.target.state === 'run' ? b.target : null;
    if (!live(s) || s.phase === 'ready') {
      approachVel(b, 0, 0, accel, dt);
    } else {
      let tx, ty;
      if (tgt) {
        // Get between the tackler and the ball.
        const a = s.phase === 'run' ? s.returner : s.ball.landing;
        const dx = a.x - tgt.x, dy = a.y - tgt.y, dl = Math.hypot(dx, dy) || 1;
        tx = tgt.x + tgt.vx * 0.2 + dx / dl * 0.7;
        ty = tgt.y + tgt.vy * 0.2 + dy / dl * 0.7;
      } else {
        tx = s.convoy.x + b.slotX; ty = s.convoy.y + b.slotY;
      }
      steerTo(b, clamp(tx, 1, W - 1), ty, B.speed * zone.speed, accel, dt);
      if (b.engageCd <= 0) {
        for (let i = 0; i < s.defenders.length; i++) {
          const d = s.defenders[i];
          if (d.state === 'run' && d.awake && Math.hypot(d.x - b.x, d.y - b.y) < b.radius + d.radius + 0.3) {
            startBlock(s, b, d);
            break;
          }
        }
      }
    }
    integrate(b, dt);
    if (!tgt && b.speed <= 0.6 && s.phase === 'kick') b.facing = Math.PI / 2;
  }

  // ---------------------------------------------------------------- contact

  function separate(s) {
    const all = s.all, r = s.returner;
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      if (a.state === 'prone') continue;
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j];
        if (b.state === 'prone') continue;
        let wa = 0.5;
        if (a === r) {
          if (r.z > 0.3 || !live(s)) continue;
          if (b.type) { if (b.state !== 'blocked') continue; wa = 1; }   // free defenders tackle instead
          else wa = b.state === 'block' ? 1 : 0.7;
        }
        const min = a.radius + b.radius, dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 < 1e-8) continue;
        const d = Math.sqrt(d2), push = min - d, nx = dx / d, ny = dy / d;
        a.x -= nx * push * wa; a.y -= ny * push * wa;
        b.x += nx * push * (1 - wa); b.y += ny * push * (1 - wa);
      }
    }
  }

  function checkOutcome(s) {
    const r = s.returner;
    if (s.phase !== 'run') return;
    if (r.y >= L) { finish(s, 'touchdown'); return; }
    if (r.x < 0 || r.x > W) { finish(s, 'oob'); return; }
    for (let i = 0; i < s.defenders.length; i++) {
      const d = s.defenders[i];
      if (d.state !== 'run' && d.state !== 'lunge') continue;
      const reach = r.radius + d.radius * (d.state === 'lunge' ? T.lunge.reach : 1);
      if (Math.hypot(d.x - r.x, d.y - r.y) >= reach) continue;
      if (r.immune > 0) {
        if (r.action === 'spin') {
          d.state = 'prone'; d.stateTime = 0; d.proneKind = 'shed'; d.proneDur = 1.1;
          s.stats.breaks++;
          emit(s, 'breakTackle', d, { id: d.id });
        }
        continue;
      }
      finish(s, 'tackled', d);
      return;
    }
  }

  function finish(s, type, tackler) {
    const r = s.returner, SC = T.score, st = s.stats, bonuses = [];
    s.phase = type === 'touchdown' ? 'touchdown' : 'down';
    s.phaseTime = 0;
    r.action = null; r.z = 0; r.immune = 0;
    r.state = type === 'touchdown' ? 'celebrate' : type === 'tackled' ? 'tackled' : 'idle';
    r.stateTime = 0;
    if (type === 'touchdown') {
      bonuses.push({ label: 'Touchdown', pts: SC.touchdown });
      const under = Math.max(0, s.stage.par - st.runTime);
      if (under > 0) bonuses.push({ label: 'Speed bonus', pts: Math.round(under * SC.perSecondUnderPar) });
    } else if (type !== 'muff') {
      const yards = Math.max(0, Math.round(r.y - st.startY));
      if (yards > 0) bonuses.push({ label: yards + ' return yards', pts: yards * SC.yard });
    }
    if (type !== 'muff') {
      if (st.cleanCatch) bonuses.push({ label: 'Clean catch', pts: SC.cleanCatch });
      if (st.evades) bonuses.push({ label: st.evades + ' missed tackle' + (st.evades > 1 ? 's' : ''), pts: st.evades * SC.evade });
      if (st.breaks) bonuses.push({ label: st.breaks + ' broken tackle' + (st.breaks > 1 ? 's' : ''), pts: st.breaks * SC.breakTackle });
    }
    s.result = {
      type: type, yardLine: clamp(Math.round(r.y), 0, 100), time: st.runTime, bonuses: bonuses,
      total: bonuses.reduce(function (sum, b) { return sum + b.pts; }, 0),
      tacklerId: tackler ? tackler.id : null
    };
    if (type === 'tackled') {
      tackler.vx *= 0.2; tackler.vy *= 0.2;
      if (tackler.state === 'lunge') { tackler.state = 'prone'; tackler.stateTime = 0; tackler.proneKind = 'tackle'; tackler.proneDur = 9; }
      emit(s, 'tackle', r, { id: tackler.id });
    } else {
      emit(s, type, r);
    }
  }

  // ---------------------------------------------------------------- step

  function step(s, input, dt) {
    s.tick++;
    s.time += dt; s.phaseTime += dt;
    updateBall(s, dt);
    updateReturner(s, input || {}, dt);
    updateConvoy(s, dt);
    if (s.tick % 12 === 0 && live(s) && s.phase !== 'ready') assignBlocks(s);
    updateBlocks(s, dt);
    for (let i = 0; i < s.defenders.length; i++) updateDefender(s, s.defenders[i], dt);
    for (let i = 0; i < s.blockers.length; i++) updateBlocker(s, s.blockers[i], dt);
    separate(s);
    if (s.ball.state === 'held') { s.ball.x = s.returner.x; s.ball.y = s.returner.y; }
    checkOutcome(s);
    if (!live(s) && s.phaseTime > (s.phase === 'touchdown' ? 2.4 : 1.5)) s.done = true;
  }

  // ---------------------------------------------------------------- bot

  function autopilot(s) {
    const r = s.returner, inp = { mx: 0, my: 0, sprint: false, juke: false, spin: false, hurdle: false };
    if (s.phase === 'ready' || s.phase === 'kick') {
      const t = s.ball.state === 'loose' ? s.ball : s.ball.landing;
      const dx = t.x - r.x, dy = t.y - r.y, d = Math.hypot(dx, dy);
      if (d > 0.25) { inp.mx = dx / d * Math.min(1, d); inp.my = dy / d * Math.min(1, d); }
      inp.sprint = d > 8;
      return inp;
    }
    if (s.phase !== 'run') return inp;
    // Try a fan of headings and take the one that makes ground without running into anybody: free
    // defenders are projected closing on the returner, waiting ones as slowly drifting.
    const threats = [];
    let close = Infinity, closest = null;
    for (let i = 0; i < s.defenders.length; i++) {
      const d = s.defenders[i];
      if (d.state !== 'run' && d.state !== 'lunge') continue;
      const dist = Math.hypot(r.x - d.x, r.y - d.y);
      if (dist < close) { close = dist; closest = d; }
      if (dist < 30) threats.push(d);
    }
    const sp = Math.max(r.speed, 7), cur = Math.atan2(r.vx, r.vy);
    // While blockers are still running ahead, lean toward their lane and save the sprint.
    let ahead = 0;
    for (let i = 0; i < s.blockers.length; i++) if (s.blockers[i].state === 'run' && s.blockers[i].y > r.y) ahead++;
    const lane = s.convoy.x, escort = ahead ? 0.35 : 0;
    let best = 0, bestCost = Infinity;
    for (let k = -6; k <= 6; k++) {
      const th = k * 0.2, hx = Math.sin(th), hy = Math.cos(th);
      let cost = -hy * 9 + Math.abs(th - (r.speed > 2 ? cur : 0)) * 0.8 + Math.abs(r.x + hx * sp - lane) * escort;
      for (let t = 0.25; t <= 1.5; t += 0.25) {
        const px = r.x + hx * sp * t, py = r.y + hy * sp * t;
        const edge = Math.min(px, W - px);
        if (edge < 5) cost += (edge < 2 ? 400 : (5 - edge) * 12) / t;
        for (let i = 0; i < threats.length; i++) {
          const d = threats[i];
          const gap = Math.hypot(px - d.x, py - d.y) - d.maxSpeed * t * (d.awake ? 0.85 : 0.3) - d.radius - r.radius;
          if (gap < 2.5) cost += (2.5 - gap) * (2.5 - gap) * 4 / (0.5 + t);
        }
      }
      if (cost < bestCost) { bestCost = cost; best = th; }
    }
    inp.mx = Math.sin(best); inp.my = Math.cos(best);
    if (r.x < 4) inp.mx = Math.max(inp.mx, 0.5);
    if (r.x > W - 4) inp.mx = Math.min(inp.mx, -0.5);
    inp.sprint = close < (ahead ? 5 : 8) || (!ahead && r.y > 80);
    if (closest && (closest.state === 'lunge' || close < 2.2)) {
      if (s.moves.juke.unlocked && s.moves.juke.cooldown <= 0) inp.juke = true;
      else if (s.moves.spin.unlocked && s.moves.spin.cooldown <= 0) inp.spin = true;
      else if (s.moves.hurdle.unlocked && s.moves.hurdle.cooldown <= 0) inp.hurdle = true;
    }
    return inp;
  }

  RB.Sim = { createPlay: createPlay, step: step, autopilot: autopilot, zoneAt: zoneAt };
})(globalThis.RB = globalThis.RB || {});
