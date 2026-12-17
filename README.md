# Runback

An original kick-return football game for the browser. Catch the kick, follow your blockers, dodge the coverage team and reach the far end zone. 30 stages across six fictional opponents, with rain, wind, night and snow games.

## How a return works

The camera sits high above the returner and shows only about 26 yards of field ahead, so the coverage comes into view as you advance.

- **Blockers** line up in front of you before the kick, so you can plan your line from the start. After the catch they run a route upfield as a convoy and stay about 7 yards ahead of you unless you sprint past them.
- **Each blocker takes one tackler** out of the play. When the blockers run out, the remaining tacklers are yours.
- **Gunners** chase the kick and arrive first. Other tacklers hold a spot upfield and break on you once you are within about 17 yards.
- **Sprint** is a three-second burst that refills slowly.

Each stage has a fixed layout, so you can learn it. The kick lands somewhere different on every attempt.

## Chapters

Thirty stages in six chapters of five. Each chapter is one opponent, opens with something new, and ends with a harder stage that combines its lessons.

| Chapter | Opponent | New |
|---|---|---|
| 1 Kickoff | Ironwood Badgers | Sprint, and following the convoy |
| 2 Sidestep | Saltmarsh Herons, rain | Juke |
| 3 Contact | North Ridge Lynx, wind | Spin |
| 4 Airborne | Copper Canyon Rattlers, night | Hurdle |
| 5 Whiteout | Frostline Yetis, snow | Second Wind: sprint refills faster |
| 6 The Bracket | Capital City Monarchs, mixed weather | A fifth possession |

The stages are written as a table (`DESIGN` in `js/config.js`): name, goal, blocker formation, route and where each tackler stands.

## Play

Play it at https://travissaylor.github.io/runback/. Every push to `main` redeploys it once the bot check passes.

To run it locally, open `index.html` in a browser. There is no build step and nothing to install. To host it, serve the folder with any static file server. It needs a browser with WebGL 2.

One hand runs and the other does the moves. The layout switches by itself when you press an arrow key or `W`, and you can also pick it on the How to play screen.

| Action | Left hand runs | Right hand runs |
|---|---|---|
| Run | `W` `A` `S` `D` | arrow keys |
| Juke (chapter 2) | `J` | `A` |
| Spin (chapter 3) | `K` | `S` |
| Hurdle (chapter 4) | `L` | `D` |
| Sprint | hold `Space` or `Shift` | hold `Space` or `Shift` |

`P` or `Esc` pauses and `M` turns the sound on or off. On a touch screen, drag on the left side to run and tap the buttons on the right.

## Layout

| File | Purpose |
|---|---|
| `js/config.js` | Field size, tuning numbers, teams and the 30 stage definitions |
| `js/sim.js` | The simulation: kick, catch, defenders, blockers, moves, scoring. No DOM. |
| `js/render.js` | WebGL 2 renderer |
| `js/main.js` | Game loop, menus, HUD, saved progress (`localStorage`) |
| `js/input.js` | Keyboard and touch input |
| `js/audio.js` | Sound effects synthesized with WebAudio |

## Development

- `node tools/simcheck.js 40` plays every stage 40 times with a bot and prints touchdown rates. Use it after changing tuning numbers.
- `node tools/tally.js 1 15 30` shows who tackles the bot on those stages, and how many blocks and how much sprint it used.
- `RB.VIEW` in `js/config.js` sets how far the camera sees. The renderer hides everything beyond it.
- Open `index.html#bot=7` to watch the bot play stage 7.
