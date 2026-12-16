// Who tackles the bot, and where. Usage: node tools/tally.js <stage numbers...>
require('../js/config.js');
require('../js/sim.js');
const RB = globalThis.RB;
process.argv.slice(2).forEach(function (arg) {
  const st = Number(arg) - 1, tally = {};
  for (let k = 0; k < 200; k++) {
    const s = RB.Sim.createPlay(st, k);
    let n = 0;
    while (!s.done && n++ < 12000) { RB.Sim.step(s, RB.Sim.autopilot(s), RB.TUNE.step); s.events.length = 0; }
    let key = s.result.type;
    if (key === 'tackled') {
      const d = s.defenders.find(function (x) { return x.id === s.result.tacklerId; });
      key = (d.post ? 'wave' + Math.round(d.post.y) : 'gunner') + ' ' + d.type;
    }
    tally[key] = (tally[key] || 0) + 1;
  }
  console.log(st + 1, Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; }).map(function (k) { return k + ' ' + tally[k]; }).join(', '));
});
