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
      staminaDrain: 0.17, staminaRegen: 0.1, staminaRecover: 0.25
    },
    // unlock = first stage index (0-based) where the move is available
    moves: {
      juke: { unlock: 1, cooldown: 3.0, dur: 0.24, dist: 2.4, immune: 0.3, carry: 0.8 },
      spin: { unlock: 4, cooldown: 7.0, dur: 0.6, speedMul: 0.85 },
      hurdle: { unlock: 8, cooldown: 6.0, dur: 0.5, dist: 3.6, land: 0.25, landMul: 0.65, height: 1.3 }
    },
    // Escorts are quick enough to stay `lead` yards in front of a returner who is running, not sprinting.
    blocker: { radius: 0.55, speed: 7.6, accel: 15, escortSpeed: 8.5, escortAccel: 22, lead: 7.5 },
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
    // shade up to `shade` yards sideways to mirror him while they wait. A posted blocker stands
    // `gap` yards in front of the man he is marking.
    cover: { alert: 17, jitter: 2, shade: 3.5, holdSpeed: 0.55, gap: 3.2, escorts: 2 },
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

  const HINTS = {
    0: 'Catch the kick, then run behind your blockers.',
    1: 'New move: Juke. Sidestep a diving tackler.',
    2: 'The kicker waits deep as the last man to beat.',
    3: 'Tacklers hold their ground until you get close. Read who is unblocked.',
    4: 'New move: Spin. Bounce off one tackle.',
    5: 'Rain game. Puddles slow everyone down.',
    6: 'Speedsters are faster than you but turn wide.',
    8: 'New move: Hurdle. Leap over trouble.',
    10: 'The wind moves the kick. Watch the ring.',
    15: 'Night game. Heavies shed blocks fast.',
    20: 'Frozen turf. Start your cuts early.',
    25: 'The championship bracket begins.',
    29: 'The final. One more return.'
  };

  const TIER_WEATHER = ['clear', 'rain', 'wind', 'night', 'snow', null];
  const FINAL_WEATHER = ['rain', 'wind', 'night', 'snow', 'clear'];
  const TRACTION = { clear: 1, rain: 0.85, wind: 1, night: 1, snow: 0.45 };

  // Lay the coverage out in waves. Gunners chase the kick; every other defender holds a post upfield.
  // About half of each wave has a blocker standing in front of him, always side by side, so one side
  // of the wave is the lane and the other is trouble.
  function buildLayout(i, tier, mix, rand) {
    const W = RB.FIELD.width, total = mix.safety + mix.speedster + mix.heavy + mix.contain + mix.chaser;
    const gunnerCount = tier >= 2 ? 3 : 2;
    const pool = { speedster: mix.speedster, heavy: mix.heavy, contain: mix.contain, chaser: mix.chaser };
    function take(type) { if (pool[type] > 0) { pool[type]--; return type; } return null; }

    const gunners = [];
    for (let g = 0; g < gunnerCount; g++) {
      const type = (g === 0 && tier >= 2 && take('speedster')) || take('chaser') || take('contain') || take('speedster') || take('heavy');
      if (type) gunners.push({ type: type, x: 9 + (W - 18) * (gunnerCount === 1 ? 0.5 : g / (gunnerCount - 1)) });
    }

    const mid = total - mix.safety - gunners.length;
    const waveCount = mid <= 0 ? 0 : mid <= 2 ? 1 : mid <= 5 ? 2 : 3;
    const depths = [[], [54], [41, 68], [38, 56, 74]][waveCount];
    const shapes = ['line', 'cup', 'point', 'left', 'right', 'stagger'];
    const waves = [], men = [];
    let left = mid;
    for (let w = 0; w < waveCount; w++) {
      const n = Math.ceil(left / (waveCount - w));
      left -= n;
      const shape = shapes[Math.floor(rand() * shapes.length)];
      const wave = { y: depths[w] + (rand() * 4 - 2), shape: shape, men: [] };
      const lo = shape === 'right' ? W * 0.38 : 7, hi = shape === 'left' ? W * 0.62 : W - 7;
      for (let j = 0; j < n; j++) {
        const f = n === 1 ? 0.25 + rand() * 0.5 : j / (n - 1);
        const x = lo + (hi - lo) * f + (rand() * 3 - 1.5);
        const off = Math.abs(f - 0.5) * 2;
        let dy = 0;
        if (shape === 'cup') dy = -off * 5;
        else if (shape === 'point') dy = (off - 1) * 5;
        else if (shape === 'stagger') dy = j % 2 ? 5 : 0;
        else if (shape === 'left' || shape === 'right') dy = (rand() * 2 - 1) * 2.5;
        const man = { type: 'chaser', x: x, y: wave.y + dy, blocked: false, side: 0 };
        wave.men.push(man); men.push(man);
      }
      // Block a run of neighbours, so the cover is on one side of the wave.
      // Stage 1 covers its whole first wave, as a lesson in running behind blockers.
      const nb = i === 0 && w === 0 ? n : Math.min(n, tier <= 1 ? Math.ceil(n / 2) : Math.floor(n / 2));
      const start = Math.floor(rand() * (n - nb + 1));
      for (let j = start; j < start + nb; j++) {
        wave.men[j].blocked = true;
        wave.men[j].side = (rand() * 2 - 1) * 0.8;
      }
      waves.push(wave);
    }
    // Rangy players outside, heavies in the middle.
    men.slice().sort(function (a, b) { return Math.abs(b.x - W / 2) - Math.abs(a.x - W / 2); }).forEach(function (man) {
      man.type = take('contain') || take('speedster') || take('chaser') || take('heavy') || 'chaser';
    });
    if (mix.safety) waves.push({ y: 86, shape: 'last', men: [{ type: 'safety', x: W / 2 + (rand() * 2 - 1) * 5, y: 86, blocked: false, side: 0 }] });
    return { gunners: gunners, waves: waves };
  }

  function buildStages() {
    const W = RB.FIELD.width;
    const out = [];
    for (let i = 0; i < 30; i++) {
      const tier = Math.floor(i / 5), n = i % 5;
      const rand = RB.rng(9001 + i * 131);
      const weather = TIER_WEATHER[tier] || FINAL_WEATHER[n];

      const total = Math.min(11, 6 + tier + (n >= 3 ? 1 : 0));
      const mix = { safety: i >= 2 ? 1 : 0, speedster: 0, heavy: 0, contain: 0, chaser: 0 };
      if (tier >= 1) mix.speedster = 1 + (tier >= 3 ? 1 : 0) + (n >= 3 ? 1 : 0);
      if (tier >= 3) mix.heavy = 1 + (n >= 2 ? 1 : 0) + (tier >= 5 ? 1 : 0);
      mix.contain = tier >= 2 ? 2 : (i >= 3 ? 1 : 0);
      mix.chaser = Math.max(1, total - mix.safety - mix.speedster - mix.heavy - mix.contain);

      const zones = [];
      const zoneType = weather === 'rain' ? 'puddle' : weather === 'snow' ? 'ice' : null;
      if (zoneType) {
        const count = zoneType === 'puddle' ? 3 + n : 2 + Math.ceil(n / 2);
        for (let z = 0; z < count; z++) {
          zones.push({
            type: zoneType,
            x: 6 + rand() * (W - 12), y: 18 + rand() * 74,
            rx: 2.5 + rand() * 2.5, ry: 1.5 + rand() * 1.5
          });
        }
      }

      let windMag = 0;
      if (weather === 'wind') windMag = tier === 2 ? 4 + n * 1.2 : 7;
      const windDir = rand() < 0.5 ? -1 : 1;
      const wind = { x: windDir * windMag * 0.9, y: (rand() * 2 - 1) * windMag * 0.4 };

      const layout = buildLayout(i, tier, mix, rand);
      const escorts = RB.TUNE.cover.escorts;
      let posted = 0;
      layout.waves.forEach(function (wave) { wave.men.forEach(function (man) { if (man.blocked) posted++; }); });

      const team = RB.TEAMS[tier];
      out.push({
        index: i,
        number: i + 1,
        tier: tier,
        team: team,
        title: i === 29 ? 'The Final' : team.name + ' ' + (n + 1) + '/5',
        hint: HINTS[i] || '',
        weather: weather,
        traction: TRACTION[weather],
        wind: wind,
        zones: zones,
        defenders: mix,
        layout: layout,
        blockers: escorts + posted,
        escorts: escorts,
        speed: 0.9 + 0.0095 * i,
        alert: 0.15 * i,
        reactScale: 1 - 0.012 * i,
        blockScale: 1 - 0.012 * i,
        proneScale: 1 - 0.008 * i,
        pancake: 0.28 - 0.006 * i,
        kick: { hang: [4.0 - 0.012 * i, 4.4 - 0.012 * i], spread: Math.min(0.9, 0.2 + 0.024 * i), depth: [1, 11] },
        par: 16
      });
    }
    return out;
  }

  RB.STAGES = buildStages();
})(globalThis.RB = globalThis.RB || {});
