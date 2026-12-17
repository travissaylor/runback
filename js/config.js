/* Runback: constants, tuning and stage definitions.
 * World units are yards and seconds. x runs across the field (0..FIELD.width),
 * y runs upfield: y=0 is the returner's own goal line, y=100 is the goal line to reach.
 * End zones are y in [-10, 0] and [100, 110].
 */
(function (RB) {
  'use strict';

  RB.FIELD = { width: 53.33, length: 100, endzone: 10 };

  // How much field the camera shows, in yards upfield and downfield of the returner. The renderer
  // must hide everything beyond `ahead`: the coverage is laid out in waves that come into view as
  // the return advances, and reading each wave as it appears is the game.
  RB.VIEW = { ahead: 26, behind: 7 };

  RB.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  RB.TUNE = {
    step: 1 / 120,
    readyTime: 1.8,
    // Momentum: accelerating is `launch` times as strong as braking or cutting, tapers by `taper`
    // at top speed, and each yd/s of sideways cut costs `cutCost` yd/s of forward speed.
    move: { launch: 0.5, taper: 0.6, cutCost: 0.3 },
    returner: {
      radius: 0.5, run: 8.2, sprint: 9.6, accel: 20,
      catchRadius: 1.7, cleanCatch: 0.7,
      // A full bar is about three seconds of sprint. It refills slowly, and only after `regenDelay`
      // seconds without sprinting, so sprint is a burst to pick a moment for, not a held button.
      staminaDrain: 0.34, staminaRegen: 0.06, staminaRecover: 0.3, regenDelay: 0.8, secondWind: 1.7
    },
    // unlock = first stage index (0-based) where the move is available
    moves: {
      juke: { unlock: 5, cooldown: 3.0, dur: 0.24, dist: 2.4, immune: 0.3, carry: 0.8 },
      spin: { unlock: 10, cooldown: 7.0, dur: 0.6, speedMul: 0.85 },
      hurdle: { unlock: 15, cooldown: 6.0, dur: 0.5, dist: 3.6, land: 0.25, landMul: 0.65, height: 1.3 }
    },
    // Blockers run as a convoy: a formation that stays `lead` yards in front of the returner and follows
    // the stage's route. A free blocker takes the nearest tackler who comes within `reach` yards of him.
    blocker: { radius: 0.55, speed: 8.8, accel: 22, lead: 7, reach: 8, keep: 13 },
    // speed is a fraction of the returner's run speed, before the stage multiplier.
    // accel is grip: how hard the player can brake or cut (yd/s^2).
    defenders: {
      chaser: { radius: 0.55, speed: 0.9, accel: 16, react: 0.18, lead: 0.9, lungeRange: 2.1, prone: 1.4 },
      contain: { radius: 0.55, speed: 0.88, accel: 16, react: 0.22, lead: 0.8, lungeRange: 2.0, prone: 1.4 },
      speedster: { radius: 0.5, speed: 1.04, accel: 11, react: 0.12, lead: 1.0, lungeRange: 2.4, prone: 1.6 },
      heavy: { radius: 0.72, speed: 0.8, accel: 12, react: 0.3, lead: 0.6, lungeRange: 1.9, prone: 1.1 },
      safety: { radius: 0.55, speed: 0.93, accel: 18, react: 0.14, lead: 1.0, lungeRange: 2.2, prone: 1.3 }
    },
    lunge: { speed: 10, boost: 1.25, dur: 0.32, cooldown: 1.8, reach: 1.3, aim: 0.16 },
    kick: { fromY: 65, looseWindow: 1.5 },
    // Posted defenders hold until the returner is within `alert` yards (give or take `jitter`), and
    // shade up to `shade` yards sideways to mirror him while they wait.
    cover: { alert: 17, jitter: 1.5, shade: 3, holdSpeed: 0.55 },
    score: { touchdown: 500, perSecondUnderPar: 40, yard: 3, evade: 75, breakTackle: 100, cleanCatch: 50, firstTry: 250 },
    startPossessions: 4,
    maxPossessions: 5
  };

  RB.HOME = { id: 'lanterns', name: 'Harbor City Lanterns', short: 'HCL', primary: '#f2a922', secondary: '#16263f' };

  RB.TEAMS = [
    { id: 'badgers', name: 'Ironwood Badgers', short: 'IRW', primary: '#8c2432', secondary: '#ead9b5', venue: 'Ironwood Yard' },
    { id: 'herons', name: 'Saltmarsh Herons', short: 'SMH', primary: '#1f7a78', secondary: '#f1f4ee', venue: 'Tidewater Field' },
    { id: 'lynx', name: 'North Ridge Lynx', short: 'NRL', primary: '#5b3f8f', secondary: '#d9d2c1', venue: 'Ridgeline Bowl' },
    { id: 'rattlers', name: 'Copper Canyon Rattlers', short: 'CCR', primary: '#b4541c', secondary: '#1d1a17', venue: 'Canyon Lights Stadium' },
    { id: 'yetis', name: 'Frostline Yetis', short: 'FLY', primary: '#2f6fb3', secondary: '#f4f8fb', venue: 'Frostline Park' },
    { id: 'monarchs', name: 'Capital City Monarchs', short: 'CCM', primary: '#15151a', secondary: '#d4af37', venue: 'Capital Coliseum' }
  ];

  // ---------------------------------------------------------------- chapters and stages
  //
  // The game is six chapters of five stages. Each chapter is one opponent and one kind of weather, and
  // opens with something new for the player. `unlock` is a move name from TUNE.moves, or a perk.
  RB.CHAPTERS = [
    { name: 'Kickoff', weather: 'clear', unlock: 'sprint', unlockName: 'Sprint', about: 'Run behind your blockers. Sprint in short bursts.' },
    { name: 'Sidestep', weather: 'rain', unlock: 'juke', unlockName: 'Juke', about: 'Sidestep a diving tackler. Puddles slow everyone down.' },
    { name: 'Contact', weather: 'wind', unlock: 'spin', unlockName: 'Spin', about: 'Spin off one tackle. Heavies shed their blocks fast.' },
    { name: 'Airborne', weather: 'night', unlock: 'hurdle', unlockName: 'Hurdle', about: 'Leap over a wall of tacklers under the lights.' },
    { name: 'Whiteout', weather: 'snow', unlock: 'secondWind', unlockName: 'Second Wind', about: 'Your sprint refills faster. Ice makes every cut slide.' },
    { name: 'The Bracket', weather: null, unlock: 'possession', unlockName: 'Fifth Possession', about: 'Start with five possessions. Everything you have learned, at once.' }
  ];
  const FINAL_WEATHER = ['rain', 'wind', 'night', 'snow', 'clear'];
  const TRACTION = { clear: 1, rain: 0.85, wind: 1, night: 1, snow: 0.45 };

  // Where the convoy heads: [yard line, fraction of the field width]. It starts wherever the kick lands
  // and eases onto the route.
  const ROUTES = {
    middle: [[0, 0.5]],
    left: [[14, 0.5], [36, 0.25]],
    right: [[14, 0.5], [36, 0.75]],
    zigL: [[14, 0.5], [34, 0.27], [56, 0.27], [78, 0.68]],
    zigR: [[14, 0.5], [34, 0.73], [56, 0.73], [78, 0.32]]
  };

  // Blocker slots as [yards across, yards ahead] of the convoy's centre.
  function formation(name, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const mid = i - (n - 1) / 2, rank = Math.ceil(i / 2), side = i % 2 ? -1 : 1;
      if (name === 'wall') out.push([mid * 3.6, 0]);
      else if (name === 'echelonL') out.push([mid * 3.2, -mid * 1.6]);
      else if (name === 'echelonR') out.push([mid * 3.2, mid * 1.6]);
      else if (name === 'stack') out.push([side * 0.9, 3 - i * 2.6]);
      else out.push([i ? side * rank * 3.2 : 0, 3 - rank * 2]);          // wedge
    }
    return out;
  }

  // name, goal, formation, blockers, route, gunners, waves, extras.
  // Defenders are written as a type letter and yards across: c chaser, k contain, s speedster, h heavy,
  // f the kicker waiting as last man. Gunners are measured from the middle of the field, wave men from
  // the route at their yard line. Men 1.5 yards apart make a wall.
  const DESIGN = [
    // 1 Kickoff: sprint only. Following the blockers is the whole lesson.
    ['The Wedge', 'Stay behind your blockers all the way.', 'wedge', 5, 'middle', '', [[36, 'c-3 c3'], [60, 'c0 c-6']]],
    ['Sweep Left', 'Your blockers know the way. Follow them to the left side.', 'echelonL', 5, 'left', '', [[40, 'c-2 c3'], [66, 'c0 c5']]],
    ['Burst', 'One tackler comes free from the side. Sprint past before he closes.', 'wall', 4, 'middle', '', [[34, 'c-4 c4'], [52, 'c16'], [70, 'c0 c-5']]],
    ['Last Man', 'The kicker waits deep. Take an angle and save your sprint for him.', 'wedge', 5, 'right', '', [[38, 'c-3 c2'], [60, 'c-5 c0 c5'], [86, 'f0']]],
    ['Badger Rush', 'Gunners, two waves and the kicker. Use every blocker.', 'wedge', 5, 'zigL', 'c-14 c14', [[42, 'c-4 c0 c4'], [66, 'c-3 c4'], [86, 'f0']]],
    // 2 Sidestep: juke. Blockers run out before the tacklers do.
    ['First Juke', 'Your blockers run out before the end. Juke the last tackler as he dives.', 'wedge', 4, 'middle', '', [[36, 'c-3 c3'], [56, 'c-4 c4'], [76, 'c0']]],
    ['Dry Lane', 'The puddles are off the route. Stay in the dry lane behind your blockers.', 'echelonR', 4, 'zigR', 'c-12', [[40, 'c-3 c3'], [62, 'c0 k-9'], [80, 'c2']], { zones: 7 }],
    ['Speed Demon', 'Speedsters outrun you but turn wide. Let them commit, then juke.', 'wall', 4, 'middle', 's-10 s10', [[44, 'c-4 c4'], [70, 'c0 c6']], { zones: 4 }],
    ['Two to Beat', 'Two free tacklers, one after the other. Your juke needs three seconds to recover.', 'wedge', 4, 'left', 'c12', [[38, 'c-3 c3'], [56, 'c0 c-6'], [72, 'c3'], [86, 'f-2']], { zones: 5 }],
    ['Heron Storm', 'Everything so far, in the rain.', 'wedge', 5, 'zigR', 's-12', [[40, 'c-4 c0 c4'], [62, 'k-10 c2'], [86, 'f0']], { zones: 7 }],
    // 3 Contact: spin. Heavies shed blocks, contain men squeeze from the outside.
    ['Spin Cycle', 'Heavies shed their blocks. Spin off the one in the middle.', 'wedge', 4, 'middle', '', [[38, 'c-4 h0 c4'], [64, 'c-3 c3'], [86, 'f0']]],
    ['Crosswind', 'The wind moves the kick. Watch the ring, then follow the sweep.', 'echelonL', 4, 'left', 'c14', [[40, 'k-8 c0 k8'], [64, 'c-2 h3'], [86, 'f0']], { wind: 6 }],
    ['The Pinch', 'Two contain men close from both sides at once. Split them or spin through.', 'wall', 4, 'middle', '', [[36, 'c-3 c3'], [54, 'k-13 k13'], [72, 'h0 c5'], [86, 'f0']], { wind: 4 }],
    ['One-Two', 'A chaser, then a heavy. Juke the first and spin off the second.', 'wedge', 4, 'right', 's-12', [[40, 'c-3 c3'], [58, 'c0'], [70, 'h1'], [86, 'f0']], { wind: 5 }],
    ['Lynx Den', 'Heavies in every wave and the wind against you.', 'wedge', 4, 'zigL', 's-12', [[38, 'c-4 h0 c4'], [58, 'k-11 k9'], [74, 'h-2 c3'], [86, 'f0']], { wind: 7 }],
    // 4 Airborne: hurdle. Walls of tacklers standing shoulder to shoulder.
    ['Up and Over', 'Three tacklers make a wall. There is no way around: hurdle it.', 'wedge', 4, 'middle', '', [[36, 'c-4 c4'], [54, 'c-5 c5'], [74, 'c-1.5 c0 c1.5'], [88, 'f0']]],
    ['Night Moves', 'Speedsters off the kick, then a wall. Juke early, hurdle late.', 'echelonR', 4, 'right', 's-12 s12', [[42, 'c-3 h2'], [62, 'c-0.8 c0.8'], [78, 'k-8'], [86, 'f0']]],
    ['Double Wall', 'Two walls. Your hurdle needs six seconds to recover, so the first one costs a blocker.', 'wall', 4, 'middle', 'c0', [[36, 'c-0.8 c0.8'], [52, 'c-5 h5'], [68, 'c-1.5 c0 c1.5'], [86, 'f0']]],
    ['Thin Escort', 'Only three blockers tonight. Choose who they spend themselves on.', 'wedge', 3, 'zigL', 's12', [[40, 'c-3 c3'], [56, 'h0 k-10'], [72, 'c-0.8 c0.8'], [86, 'f1']]],
    ['Rattler Pit', 'A full kicking team and every move you have.', 'wedge', 4, 'zigR', 's-12 s12', [[38, 'c-4 h0 c4'], [56, 'k-10'], [72, 'c-1.5 c0 c1.5'], [86, 'f0']]],
    // 5 Whiteout: ice, and a faster sprint refill.
    ['Black Ice', 'Ice on the route. Cut early or hurdle the patch.', 'wedge', 4, 'middle', '', [[38, 'c-3 c3'], [58, 'h0 c6'], [76, 'c-0.8 c0.8'], [86, 'f0']], { zones: 4, onRoute: 2 }],
    ['Slide Rule', 'A sweep on frozen turf. Start every turn a step sooner.', 'echelonL', 4, 'zigL', 's12', [[40, 'c-3 k8'], [60, 'c0 h-4'], [76, 's3'], [86, 'f0']], { zones: 5, onRoute: 1 }],
    ['Cold Front', 'A wall first, then the pinch. Second Wind brings your sprint back in time.', 'wall', 4, 'middle', 'c-12 c12', [[42, 'c-1.5 c0 c1.5'], [62, 'k-11 k11'], [78, 'h0'], [86, 'f0']], { zones: 5 }],
    ['Short Staffed', 'Two blockers. The rest is on you.', 'stack', 2, 'right', 's-10', [[38, 'c-2 c2'], [60, 'h2 k-9'], [78, 'c-0.8 c0.8'], [86, 'f0']], { zones: 5 }],
    ['Yeti Country', 'Eleven tacklers on ice.', 'wedge', 4, 'zigR', 's-12 s12', [[38, 'c-4 h0 c4'], [56, 'k-10 c0'], [72, 'c-0.8 c0.8'], [82, 's4'], [88, 'f0']], { zones: 6, onRoute: 1 }],
    // 6 The Bracket: one of each weather, full strength.
    ['Quarterfinal', 'Rain, and a pinch in the middle of the field.', 'wedge', 4, 'left', 's-12 c12', [[38, 'c-3 h3'], [54, 'k-10 c0 k10'], [70, 'c-0.8 c0.8'], [82, 's-4'], [88, 'f0']], { zones: 7 }],
    ['Semifinal', 'Wind, two heavies up front and speed behind them.', 'wall', 4, 'zigL', 's-12 s12', [[40, 'h-2 h2'], [58, 'c-6 c0 c6'], [74, 'k-9 k9'], [88, 'f0']], { wind: 6 }],
    ['Night Game', 'Three blockers against three gunners.', 'wedge', 3, 'right', 's-12 c0 s12', [[40, 'c-3 c3'], [56, 'h0'], [66, 'k-10 k10'], [78, 'c-0.8 c0.8'], [88, 'f0']]],
    ['Snow Bowl', 'A wall at the first wave, on ice.', 'echelonR', 4, 'zigR', 's-12 c12', [[38, 'c-1.5 c0 c1.5'], [56, 'h-3 k9'], [70, 's0'], [80, 'c-2 h2'], [88, 'f0']], { zones: 6, onRoute: 1 }],
    ['The Final', 'One more return.', 'wedge', 4, 'zigL', 's-12 s12', [[38, 'h-3 c0 h3'], [54, 'k-10 k10'], [68, 'c-1.5 c0 c1.5'], [88, 'f0']]]
  ];
  const TYPES = { c: 'chaser', k: 'contain', s: 'speedster', h: 'heavy', f: 'safety' };

  function routeX(route, y) {
    const W = RB.FIELD.width;
    if (y <= route[0][0]) return route[0][1] * W;
    for (let i = 1; i < route.length; i++) {
      if (y <= route[i][0]) {
        let t = (y - route[i - 1][0]) / (route[i][0] - route[i - 1][0]);
        t = t * t * (3 - 2 * t);
        return (route[i - 1][1] + (route[i][1] - route[i - 1][1]) * t) * W;
      }
    }
    return route[route.length - 1][1] * W;
  }
  RB.routeX = routeX;

  function men(text) {
    return text ? text.split(' ').map(function (m) { return { type: TYPES[m[0]], dx: Number(m.slice(1)) }; }) : [];
  }

  function buildStages() {
    const W = RB.FIELD.width;
    const out = [];
    for (let i = 0; i < DESIGN.length; i++) {
      const d = DESIGN[i], extra = d[7] || {};
      const chapter = Math.floor(i / 5), n = i % 5, ch = RB.CHAPTERS[chapter];
      const rand = RB.rng(9001 + i * 131);
      const weather = ch.weather || FINAL_WEATHER[n];
      const route = ROUTES[d[4]];

      const mix = { safety: 0, speedster: 0, heavy: 0, contain: 0, chaser: 0 };
      const gunners = men(d[5]).map(function (g) { mix[g.type]++; return { type: g.type, x: W / 2 + g.dx }; });
      const waves = d[6].map(function (w) {
        return { y: w[0], men: men(w[1]).map(function (m) {
          mix[m.type]++;
          return { type: m.type, x: Math.max(3, Math.min(W - 3, routeX(route, w[0]) + m.dx)), y: w[0] };
        }) };
      });

      // Puddles in the rain, ice in the snow. They sit beside the route unless the design says some
      // belong on it.
      const zones = [];
      const zoneType = weather === 'rain' ? 'puddle' : weather === 'snow' ? 'ice' : null;
      const count = zoneType ? extra.zones || 5 : 0;
      for (let z = 0; z < count; z++) {
        const on = z < (extra.onRoute || 0);
        const y = 20 + (z + rand()) * 70 / count, rx = 2.5 + rand() * 2.5;
        const side = rand() < 0.5 ? -1 : 1, lane = routeX(route, y);
        let x = on ? lane + (rand() * 2 - 1) * 2 : lane + side * (7 + rx + rand() * 8);
        if (x < 4 || x > W - 4) x = lane - side * (7 + rx + rand() * 8);
        zones.push({ type: zoneType, x: Math.max(4, Math.min(W - 4, x)), y: y, rx: rx, ry: 1.5 + rand() * 1.5 });
      }

      const windMag = weather === 'wind' ? extra.wind || 6 : 0;
      const windDir = rand() < 0.5 ? -1 : 1;
      const wind = { x: windDir * windMag * 0.9, y: (rand() * 2 - 1) * windMag * 0.4 };

      const team = RB.TEAMS[chapter];
      out.push({
        index: i,
        number: i + 1,
        tier: chapter,
        chapter: chapter,
        team: team,
        name: d[0],
        title: d[0],
        hint: d[1],
        weather: weather,
        traction: TRACTION[weather],
        wind: wind,
        zones: zones,
        defenders: mix,
        layout: { gunners: gunners, waves: waves },
        route: route,
        formation: formation(d[2], d[3]),
        blockers: d[3],
        secondWind: i >= 20,
        speed: 0.9 + 0.0095 * i,
        alert: 0.12 * i,
        reactScale: 1 - 0.012 * i,
        blockScale: 1 - 0.01 * i,
        proneScale: 1 - 0.008 * i,
        pancake: 0.3 - 0.006 * i,
        kick: { hang: [4.0 - 0.012 * i, 4.4 - 0.012 * i], spread: Math.min(0.5, 0.15 + 0.014 * i), depth: [2, 10] },
        par: 16
      });
    }
    return out;
  }

  RB.STAGES = buildStages();
})(globalThis.RB = globalThis.RB || {});
