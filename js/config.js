/* Runback: constants, tuning and stage definitions.
 * World units are yards and seconds. x runs across the field (0..FIELD.width),
 * y runs upfield: y=0 is the returner's own goal line, y=100 is the goal line to reach.
 * End zones are y in [-10, 0] and [100, 110].
 */
(function (RB) {
  'use strict';

  RB.FIELD = { width: 53.33, length: 100, endzone: 10 };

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
    readyTime: 1.5,
    returner: {
      radius: 0.5, run: 9.0, sprint: 11.5, accel: 38,
      catchRadius: 1.7, cleanCatch: 0.7,
      staminaDrain: 0.36, staminaRegen: 0.14, staminaRecover: 0.25
    },
    // unlock = first stage index (0-based) where the move is available
    moves: {
      juke: { unlock: 1, cooldown: 3.0, dur: 0.2, dist: 3.4, immune: 0.26 },
      spin: { unlock: 4, cooldown: 7.0, dur: 0.6, speedMul: 0.88 },
      hurdle: { unlock: 8, cooldown: 6.0, dur: 0.46, dist: 5.6, land: 0.22, landMul: 0.6, height: 1.3 }
    },
    blocker: { radius: 0.55, speed: 8.4, accel: 30 },
    // speed is a fraction of the returner's run speed, before the stage multiplier
    defenders: {
      chaser: { radius: 0.55, speed: 0.88, accel: 26, react: 0.18, lead: 0.9, lungeRange: 2.5, prone: 1.3 },
      contain: { radius: 0.55, speed: 0.86, accel: 26, react: 0.22, lead: 0.8, lungeRange: 2.4, prone: 1.3 },
      speedster: { radius: 0.5, speed: 1.05, accel: 13, react: 0.12, lead: 1.0, lungeRange: 3.0, prone: 1.5 },
      heavy: { radius: 0.72, speed: 0.74, accel: 20, react: 0.3, lead: 0.6, lungeRange: 2.1, prone: 1.0 },
      safety: { radius: 0.55, speed: 0.92, accel: 30, react: 0.14, lead: 1.0, lungeRange: 2.6, prone: 1.2 }
    },
    lunge: { speed: 13.5, dur: 0.3, cooldown: 1.6, reach: 1.3 },
    kick: { fromY: 65, looseWindow: 1.5 },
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
    0: 'Get under the kick, then take it all the way.',
    1: 'New move: Juke. Sidestep a diving tackler.',
    2: 'The kicker hangs back as a last line of defense.',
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

  function buildStages() {
    const W = RB.FIELD.width;
    const out = [];
    for (let i = 0; i < 30; i++) {
      const tier = Math.floor(i / 5), n = i % 5;
      const rand = RB.rng(9001 + i * 131);
      const weather = TIER_WEATHER[tier] || FINAL_WEATHER[n];

      const total = Math.min(11, 4 + tier + Math.floor((n + 1) / 2));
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
        blockers: i === 29 ? 3 : [5, 5, 5, 4, 4, 4][tier],
        speed: 0.96 + 0.006 * i,
        reactScale: 1 - 0.012 * i,
        blockScale: 1 - 0.012 * i,
        proneScale: 1 - 0.008 * i,
        pancake: 0.28 - 0.006 * i,
        kick: { hang: [4.2 - 0.03 * i, 4.5 - 0.03 * i], spread: Math.min(0.95, 0.25 + 0.025 * i), depth: [3, 12] },
        par: 14
      });
    }
    return out;
  }

  RB.STAGES = buildStages();
})(globalThis.RB = globalThis.RB || {});
