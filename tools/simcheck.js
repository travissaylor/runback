// Headless balance and sanity check: the bot plays every stage many times.
// Usage: node tools/simcheck.js [playsPerStage]
require('../js/config.js');
require('../js/sim.js');
const RB = globalThis.RB;
const plays = Number(process.argv[2]) || 40;
const dt = RB.TUNE.step;
let bad = 0;

for (let i = 0; i < RB.STAGES.length; i++) {
  const tally = { touchdown: 0, tackled: 0, oob: 0, muff: 0 };
  let yards = 0, time = 0;
  for (let p = 0; p < plays; p++) {
    const s = RB.Sim.createPlay(i, p);
    let steps = 0;
    while (!s.done && steps < 120 * 90) {
      RB.Sim.step(s, RB.Sim.autopilot(s), dt);
      s.events.length = 0;
      steps++;
    }
    const nums = [s.returner.x, s.returner.y, s.ball.x, s.ball.y];
    s.defenders.concat(s.blockers).forEach(function (a) { nums.push(a.x, a.y, a.vx, a.vy); });
    if (!s.done || !s.result || nums.some(function (n) { return !Number.isFinite(n); })) {
      bad++;
      console.log('BAD play stage', i + 1, 'seed', p, 'done', s.done, 'phase', s.phase);
      continue;
    }
    tally[s.result.type]++;
    yards += s.result.yardLine;
    time += s.result.time;
  }
  const st = RB.STAGES[i], m = st.defenders;
  console.log(
    String(i + 1).padStart(2), st.weather.padEnd(5),
    'def', String(m.chaser + m.contain + m.speedster + m.heavy + m.safety).padStart(2), 'blk', st.blockers,
    '| TD', String(Math.round(tally.touchdown / plays * 100)).padStart(3) + '%',
    'tackled', String(tally.tackled).padStart(3), 'oob', String(tally.oob).padStart(2), 'muff', String(tally.muff).padStart(2),
    '| avg yard', (yards / plays).toFixed(0).padStart(3), 'avg time', (time / plays).toFixed(1)
  );
}
console.log(bad ? bad + ' bad plays' : 'all plays finished cleanly');
process.exit(bad ? 1 : 0);
