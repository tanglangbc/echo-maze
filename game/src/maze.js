// Maze generation: recursive backtracker on an odd grid, then a few walls
// knocked out so the maze has loops and a wrong turn is a detour, not a
// dead sentence. Placement puts the exit at the far end, keys in far dead
// ends, and everything else at a fair distance from the start.
import { T_WALL, T_FLOOR, T_SPIKE, T_VENT, T_DOOR, T_EXIT, VENT_PERIOD } from './config.js';
import { rngInt, rngShuffle } from './random.js';

export const DIRS = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
];

export function idx(w, x, y) {
  return y * w + x;
}

export function inBounds(w, h, x, y) {
  return x >= 0 && y >= 0 && x < w && y < h;
}

export function isOpenTile(t) {
  return t === T_FLOOR || t === T_SPIKE || t === T_VENT || t === T_DOOR || t === T_EXIT;
}

// Breadth-first distances from (sx, sy) over open tiles. -1 means unreachable.
export function bfsDistances(grid, w, h, sx, sy) {
  const dist = new Int32Array(w * h).fill(-1);
  const queue = [idx(w, sx, sy)];
  dist[idx(w, sx, sy)] = 0;
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = Math.floor(cur / w);
    for (const d of DIRS) {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (!inBounds(w, h, nx, ny)) continue;
      const ni = idx(w, nx, ny);
      if (dist[ni] !== -1 || !isOpenTile(grid[ni])) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

// Shortest path from (sx, sy) to (tx, ty) as a list of cells, or null.
export function findPath(grid, w, h, sx, sy, tx, ty) {
  const prev = new Int32Array(w * h).fill(-1);
  const queue = [idx(w, sx, sy)];
  prev[idx(w, sx, sy)] = idx(w, sx, sy);
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === idx(w, tx, ty)) break;
    const cx = cur % w;
    const cy = Math.floor(cur / w);
    for (const d of DIRS) {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (!inBounds(w, h, nx, ny)) continue;
      const ni = idx(w, nx, ny);
      if (prev[ni] !== -1 || !isOpenTile(grid[ni])) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  const target = idx(w, tx, ty);
  if (prev[target] === -1) return null;
  const path = [];
  let cur = target;
  while (cur !== idx(w, sx, sy)) {
    path.push({ x: cur % w, y: Math.floor(cur / w) });
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

export function generateMaze(spec, rng) {
  const w = spec.w;
  const h = spec.h;
  const grid = new Uint8Array(w * h).fill(T_WALL);
  // Recursive backtracker from (1, 1).
  const stack = [{ x: 1, y: 1 }];
  grid[idx(w, 1, 1)] = T_FLOOR;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const d of rngShuffle(rng, DIRS)) {
      const nx = cur.x + d.dx * 2;
      const ny = cur.y + d.dy * 2;
      if (inBounds(w, h, nx, ny) && grid[idx(w, nx, ny)] === T_WALL) options.push({ x: nx, y: ny, dx: d.dx, dy: d.dy });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[0];
    grid[idx(w, cur.x + pick.dx, cur.y + pick.dy)] = T_FLOOR;
    grid[idx(w, pick.x, pick.y)] = T_FLOOR;
    stack.push({ x: pick.x, y: pick.y });
  }
  // Knock out a few interior walls so the maze has loops.
  const loops = Math.floor((w * h) / 90);
  for (let i = 0; i < loops; i += 1) {
    const x = rngInt(rng, 1, w - 2);
    const y = rngInt(rng, 1, h - 2);
    if (grid[idx(w, x, y)] !== T_WALL) continue;
    const horiz = grid[idx(w, x - 1, y)] === T_FLOOR && grid[idx(w, x + 1, y)] === T_FLOOR;
    const vert = grid[idx(w, x, y - 1)] === T_FLOOR && grid[idx(w, x, y + 1)] === T_FLOOR;
    if (horiz !== vert) grid[idx(w, x, y)] = T_FLOOR;
  }

  const start = { x: 1, y: 1 };
  const dist = bfsDistances(grid, w, h, start.x, start.y);
  // Exit: the farthest reachable floor cell from the start.
  let exit = { x: w - 2, y: h - 2 };
  let best = -1;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const d = dist[idx(w, x, y)];
      if (grid[idx(w, x, y)] === T_FLOOR && d > best) {
        best = d;
        exit = { x, y };
      }
    }
  }
  grid[idx(w, exit.x, exit.y)] = T_EXIT;
  // The exit door sits one step before the exit tile.
  const doorPath = findPath(grid, w, h, start.x, start.y, exit.x, exit.y) || [];
  let door = null;
  if (doorPath.length >= 2) {
    door = doorPath[doorPath.length - 2];
    grid[idx(w, door.x, door.y)] = T_DOOR;
  }

  // Dead ends, farthest first — keys hide there.
  const deadEnds = [];
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      if (grid[idx(w, x, y)] !== T_FLOOR) continue;
      let open = 0;
      for (const d of DIRS) if (isOpenTile(grid[idx(w, x + d.dx, y + d.dy)])) open += 1;
      if (open === 1) deadEnds.push({ x, y, d: dist[idx(w, x, y)] });
    }
  }
  deadEnds.sort((a, b) => b.d - a.d);
  const keys = [];
  for (const end of deadEnds) {
    if (keys.length >= spec.keys) break;
    if (end.d < 6) continue;
    if (door && end.x === door.x && end.y === door.y) continue;
    keys.push({ x: end.x, y: end.y });
  }
  // Fallback: any far floor cell.
  let guard = 0;
  while (keys.length < spec.keys && guard < 500) {
    guard += 1;
    const x = rngInt(rng, 1, w - 2);
    const y = rngInt(rng, 1, h - 2);
    if (grid[idx(w, x, y)] !== T_FLOOR || dist[idx(w, x, y)] < 6) continue;
    if (keys.some((k) => k.x === x && k.y === y)) continue;
    keys.push({ x, y });
  }

  // Shards: scattered on open floor, never on the start or the exit path's first steps.
  const shards = [];
  const shardTarget = Math.floor((w * h) / 14);
  guard = 0;
  while (shards.length < shardTarget && guard < 2000) {
    guard += 1;
    const x = rngInt(rng, 1, w - 2);
    const y = rngInt(rng, 1, h - 2);
    if (grid[idx(w, x, y)] !== T_FLOOR) continue;
    if (dist[idx(w, x, y)] < 3) continue;
    if (shards.some((s) => s.x === x && s.y === y)) continue;
    shards.push({ x, y });
  }

  // Traps: spikes and flame vents on floor cells away from the start.
  const traps = [];
  const trapTarget = Math.round(spec.traps);
  guard = 0;
  while (traps.length < trapTarget && guard < 2000) {
    guard += 1;
    const x = rngInt(rng, 1, w - 2);
    const y = rngInt(rng, 1, h - 2);
    if (grid[idx(w, x, y)] !== T_FLOOR) continue;
    if (dist[idx(w, x, y)] < 4) continue;
    if (keys.some((k) => k.x === x && k.y === y)) continue;
    if (shards.some((s) => s.x === x && s.y === y)) continue;
    if (traps.some((t) => t.x === x && t.y === y)) continue;
    const kind = rng() < 0.55 ? T_SPIKE : T_VENT;
    grid[idx(w, x, y)] = kind;
    traps.push({ x, y, kind, phase: rng() * VENT_PERIOD });
  }

  // Sentinel spawn cells: open floor, far from the start.
  const spawns = [];
  guard = 0;
  while (spawns.length < spec.sentinels && guard < 2000) {
    guard += 1;
    const x = rngInt(rng, 1, w - 2);
    const y = rngInt(rng, 1, h - 2);
    if (grid[idx(w, x, y)] !== T_FLOOR) continue;
    if (dist[idx(w, x, y)] < 7) continue;
    if (spawns.some((s) => s.x === x && s.y === y)) continue;
    spawns.push({ x, y });
  }

  // Hearts: a little recovery on the harder floors.
  const heartCount = spec.traps >= 9 ? 2 : spec.traps >= 5 ? 1 : 0;
  const hearts = [];
  guard = 0;
  while (hearts.length < heartCount && guard < 1000) {
    guard += 1;
    const x = rngInt(rng, 1, w - 2);
    const y = rngInt(rng, 1, h - 2);
    if (grid[idx(w, x, y)] !== T_FLOOR) continue;
    if (dist[idx(w, x, y)] < 5) continue;
    if (hearts.some((hc) => hc.x === x && hc.y === y)) continue;
    hearts.push({ x, y });
  }

  return { w, h, grid, start, exit, door, keys, shards, traps, spawns, hearts };
}

export { T_WALL, T_FLOOR, T_SPIKE, T_VENT, T_DOOR, T_EXIT };
