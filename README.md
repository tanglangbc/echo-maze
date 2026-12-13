# ECHO MAZE — The Cartographer's Descent

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/tanglangbc/echo-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/tanglangbc/echo-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A maze game built for [make.fun's "Make the best maze game" bounty](https://make.fun/bounty/best-maze-game-20261212-1200?ref=epds7492) ($100 in USDC, shared by the top 50 entries).

Twelve floors down, one way out. **ECHO MAZE** is a complete 2D maze game that plays offline in a desktop browser: map each floor as your lantern reveals it, collect the keys that open the locked exit door, dodge spike traps and flame vents, slip past patrolling sentinels, and draft a relic between floors — a wider lantern, swift boots, a stone ward, key sense — to shape the next descent. Every floor is procedurally generated from a seed, so no two runs share a map; a daily maze gives everyone the same descent for a day.

## How to play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
# then open http://localhost:8080
```

| Control | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Click a tile | Walk there (pathfinding) |
| Space | Wait a beat |
| P | Pause |
| M | Mute |
| R | Restart the floor |

| System | What it does |
| --- | --- |
| Fog of war | The map fills in as you explore; the minimap tracks your coverage |
| Keys & the locked door | Every floor's exit door opens only once all its keys are found |
| Traps | Spikes and flame vents cycle up and down — step through on the downbeat |
| Heart pickups | Rare hearts on the harder floors heal 1 |
| Sentinels | Three kinds patrol and hunt — Wardens, Stalkers and Wisps |
| Relic draft | Choose 1 of 3 relics between floors; 12 relics in total |
| Difficulties | Wanderer, Delver, Cartographer, Legend |
| Meta | Best score and best clear time per difficulty, 12 achievements, daily maze, seed replay with `?seed=` |

---

<sub>Entered on [make.fun](https://make.fun/?ref=epds7492&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
