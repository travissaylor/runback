# Runback

An original kick-return football game for the browser. Catch the kick, follow your blockers, dodge the coverage team and reach the far end zone. 30 stages across six fictional opponents, with rain, wind, night and snow games.

## How a return works

The camera sits high above the returner and shows only about 26 yards of field ahead, so the coverage comes into view as you advance.

- **Gunners** chase the kick and reach you first. Two escort blockers run just ahead of you and pick them up, as long as you do not sprint past them.
- **Waves** of tacklers hold their ground further upfield and break on you once you are within about 17 yards. Some have a blocker standing in front of them, always side by side, so one side of each wave is the lane.
- **The kicker** waits deep as the last man from stage 3 on.

Each stage has a fixed layout, so you can learn it. The kick lands somewhere different on every attempt.

## Play

Open `index.html` in a browser. There is no build step and nothing to install. To host it, serve the folder with any static file server.

| Action | Keys |
|---|---|
| Move | `W` `A` `S` `D` or arrow keys |
| Sprint | hold `Shift` or `Space` |
| Juke (from stage 2) | `J` or `Z` |
| Spin (from stage 5) | `K` or `X` |
| Hurdle (from stage 9) | `L` or `C` |
| Pause | `P` or `Esc` |
| Sound on/off | `M` |

On a touch screen, drag on the left side to run and tap the buttons on the right.

## Layout

| File | Purpose |
|---|---|
| `js/config.js` | Field size, tuning numbers, teams and the 30 stage definitions |
| `js/sim.js` | The simulation: kick, catch, defenders, blockers, moves, scoring. No DOM. |
| `js/render.js` | Canvas renderer |
| `js/main.js` | Game loop, menus, HUD, saved progress (`localStorage`) |
| `js/input.js` | Keyboard and touch input |
| `js/audio.js` | Sound effects synthesized with WebAudio |

## Development

- `node tools/simcheck.js 40` plays every stage 40 times with a bot and prints touchdown rates. Use it after changing tuning numbers.
- `node tools/tally.js 1 15 30` shows who tackles the bot on those stages.
- `RB.VIEW` in `js/config.js` sets how far the camera sees. The renderer hides everything beyond it.
- Open `index.html#bot=7` to watch the bot play stage 7.
