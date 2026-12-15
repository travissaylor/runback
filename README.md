# Runback

An original top-down kick-return football game for the browser. Catch the kick, follow your blockers, dodge the coverage team and reach the far end zone. 30 stages across six fictional opponents, with rain, wind, night and snow games.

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
- Open `index.html#bot=7` to watch the bot play stage 7.
