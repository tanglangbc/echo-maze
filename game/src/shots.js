// Staged screenshots: deterministic autopilot runs that put the game into
// a photogenic state for each named scene, then stop. The autopilot walks
// the shortest path to the nearest key, then to the exit; if the run dies
// on a trap it retries with the next seed.
import { STEP, T_DOOR } from './config.js';
import { findPath, idx } from './maze.js';
import { World } from './world.js';

function autopilotStep(world) {
  const p = world.player;
  if (p.moving) return world.step(STEP, null);
  let target = null;
  for (const k of world.maze.keys) {
    if (k.taken) continue;
    if (!target || manhattan(p, k) < manhattan(p, target)) target = k;
  }
  if (!target) target = world.maze.exit;
  const path = findPath(world.grid, world.w, world.h, p.x, p.y, target.x, target.y);
  if (!path || path.length === 0) return world.step(STEP, null);
  const next = path[0];
  const t = world.grid[idx(world.w, next.x, next.y)];
  if (t === T_DOOR && !world.doorOpen) return -1; // arrived at the locked door
  return world.step(STEP, { dx: next.x - p.x, dy: next.y - p.y });
}

function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

// Walk until condition() is true, the floor clears, or the player dies.
// Returns 'done' | 'clear' | 'over' | 'timeout'.
function runUntil(world, condition, maxSteps) {
  for (let i = 0; i < (maxSteps || 20000); i += 1) {
    if (world.status === 'clear') return 'clear';
    if (world.status === 'over') return 'over';
    if (condition(world)) return 'done';
    const r = autopilotStep(world);
    if (r === -1) return 'done';
  }
  return 'timeout';
}

export function stageShot(game, name) {
  if (name === 'title') {
    game.screen = 'title';
    return true;
  }
  if (name === 'play') {
    // Floor 5: traps, sentinels, three keys — mid-run, close enough to
    // the exit that its glow is inside the torchlight, and a sentinel
    // close enough to be in frame.
    for (let k = 0; k < 8; k += 1) {
      const world = new World({ seed: game.seed + k * 101, difficultyIndex: 1, floor: 5 });
      game.world = world;
      const result = runUntil(world, (w) => w.keysHeld >= 1 && manhattan(w.player, w.maze.exit) <= 4
        && w.sentinels.some((s) => manhattan(w.player, s) <= 6), 20000);
      if (result === 'done' && world.status === 'play') {
        game.screen = 'play';
        return true;
      }
    }
    return false;
  }
  if (name === 'results' || name === 'upgrade') {
    // Floor 1, played for real: collect the key, reach the exit.
    for (let k = 0; k < 5; k += 1) {
      const world = new World({ seed: game.seed + k * 101, difficultyIndex: 1, floor: 1 });
      game.world = world;
      const result = runUntil(world, () => false, 20000);
      if (result === 'clear') {
        game.unlockedThisFloor = [];
        if (name === 'results') {
          game.screen = 'results';
        } else {
          game.advanceAfterClear();
        }
        return true;
      }
    }
    return false;
  }
  return false;
}
