// Who tackles the bot, and where. Usage: node tools/tally.js <stage numbers...>
require('../js/config.js');
require('../js/sim.js');
const RB = globalThis.RB;
process.argv.slice(2).forEach(function (arg) {
  const st = Number(arg) - 1, tally = {};
  let blocks = 0, sprint = 0;
  for (let k = 0; k < 200; k++) {
    const s = RB.Sim.createPlay(st, k);
    let n = 0;
    while (!s.done && n++ < 12000) {
      const inp = RB.Sim.autopilot(s);
      if (inp.sprint && s.phase === 'run' && !s.returner.exhausted) sprint += RB.TUNE.step;
      RB.Sim.step(s, inp, RB.TUNE.step);
      s.events.forEach(function (e) { if (e.type === 'blockStart') blocks++; });
      s.events.length = 0;
    }
    let key = s.result.type;
    if (key === 'tackled') {
      const d = s.defenders.find(function (x) { return x.id === s.result.tacklerId; });
      key = (d.post ? 'wave' + Math.round(d.post.y) : 'gunner') + ' ' + d.type;
    }
    tally[key] = (tally[key] || 0) + 1;
  }
  console.log(st + 1, RB.STAGES[st].name, '| blocks per play', (blocks / 200).toFixed(1), 'of', RB.STAGES[st].blockers, '| sprint s', (sprint / 200).toFixed(1));
  console.log('  ', Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; }).map(function (k) { return k + ' ' + tally[k]; }).join(', '));
});
