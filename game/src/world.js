// The simulation: one World per floor. Grid movement with a smooth tween,
// fog-of-war exploration, keys and a locked door, spike and vent traps,
// patrolling sentinels, shards, relics and the run's score. Fixed-step
// only: the renderer never mutates state.
import { FLOORS, MOVE_TIME, SENTINEL_STEP, VENT_PERIOD, INVULN_TIME, T_WALL, T_FLOOR, T_SPIKE, T_VENT, T_DOOR, T_EXIT, DIFFICULTIES } from './config.js';
import { generateMaze, bfsDistances, findPath, idx, isOpenTile, DIRS } from './maze.js';
import { makeRng } from './random.js';
import { SENTINEL_KINDS } from './data.js';

export const EVENT_CLEAR = 1;
export const EVENT_OVER = 2;
export const EVENT_HIT = 4;
export const EVENT_KEY = 8;
export const EVENT_SHARD = 16;
export const EVENT_DOOR = 32;
export const EVENT_HEART = 64;

export class World {
  constructor(opts) {
    this.seed = opts.seed;
    this.difficulty = DIFFICULTIES[opts.difficultyIndex || 0];
    this.floor = opts.floor || 1;
    this.relics = opts.relics ? opts.relics.slice() : [];
    this.score = opts.score || 0;
    this.totalShards = opts.totalShards || 0;
    this.totalMoves = opts.totalMoves || 0;
    this.hearts = opts.hearts != null ? opts.hearts : this.difficulty.hearts;
    this.maxHearts = opts.maxHearts != null ? opts.maxHearts : this.difficulty.hearts;
    this.achievements = opts.achievements ? new Set(opts.achievements) : new Set();
    this.rng = makeRng(this.seed + this.floor * 7919);
    this.reset();
  }

  hasRelic(id) {
    return this.relics.indexOf(id) !== -1;
  }

  reset() {
    const spec = FLOORS[this.floor - 1];
    const maze = generateMaze(spec, this.rng);
    this.maze = maze;
    this.w = maze.w;
    this.h = maze.h;
    this.grid = maze.grid;
    this.player = {
      x: maze.start.x, y: maze.start.y,
      px: maze.start.x, py: maze.start.y,
      fromX: maze.start.x, fromY: maze.start.y,
      moveT: 0, moving: false,
    };
    this.explored = new Uint8Array(this.w * this.h);
    this.markExplored(maze.start.x, maze.start.y);
    this.keysHeld = 0;
    this.keysNeeded = spec.keys;
    this.shardsHeld = 0;
    this.shardCells = maze.shards.map((s) => ({ x: s.x, y: s.y, taken: false }));
    this.heartCells = maze.hearts.map((s) => ({ x: s.x, y: s.y, taken: false }));
    this.doorOpen = false;
    this.time = 0;
    this.moves = 0;
    this.hitsThisFloor = 0;
    this.invuln = 0;
    this.sentinelTimer = 0;
    this.status = 'play';
    this.clearBonus = 0;
    this.sentinels = maze.spawns.slice(0, spec.sentinels + this.difficulty.sentinelCount).map((s, i) => {
      const kind = SENTINEL_KINDS[(i + this.floor) % SENTINEL_KINDS.length];
      return {
        x: s.x, y: s.y, px: s.x, py: s.y, fromX: s.x, fromY: s.y, moveT: 0, moving: false,
        kind: kind.id, color: kind.color, speed: kind.speed, range: kind.range,
        patrol: this.patrolRoute(s.x, s.y), patrolIndex: 0,
      };
    });
    this.ventPhase = this.time;
  }

  hasLineOfSight(s) {
    const p = this.player;
    if (s.x === p.x) {
      const y0 = Math.min(s.y, p.y);
      const y1 = Math.max(s.y, p.y);
      for (let y = y0 + 1; y < y1; y += 1) {
        if (this.grid[idx(this.w, s.x, y)] === T_WALL) return false;
      }
      return true;
    }
    if (s.y === p.y) {
      const x0 = Math.min(s.x, p.x);
      const x1 = Math.max(s.x, p.x);
      for (let x = x0 + 1; x < x1; x += 1) {
        if (this.grid[idx(this.w, x, p.y)] === T_WALL) return false;
      }
      return true;
    }
    return false;
  }

  patrolRoute(x, y) {
    // Four patrol stops around the spawn: the sentinel walks a small loop.
    const dist = bfsDistances(this.grid, this.w, this.h, x, y);
    const stops = [];
    for (let r = 2; r <= 5 && stops.length < 3; r += 1) {
      for (let yy = 1; yy < this.h - 1; yy += 1) {
        for (let xx = 1; xx < this.w - 1; xx += 1) {
          if (dist[idx(this.w, xx, yy)] === r && isOpenTile(this.grid[idx(this.w, xx, yy)])) {
            stops.push({ x: xx, y: yy });
            if (stops.length >= 3) break;
          }
        }
        if (stops.length >= 3) break;
      }
    }
    return stops.length > 0 ? stops : [{ x, y }];
  }

  markExplored(x, y) {
    const r = this.hasRelic('map') ? 2 : 1;
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < this.w && ny < this.h) this.explored[idx(this.w, nx, ny)] = 1;
      }
    }
  }

  torchRadius() {
    return 5 + (this.hasRelic('lantern') ? 2 : 0);
  }

  moveSpeed() {
    return MOVE_TIME / (this.hasRelic('boots') ? 1.25 : 1);
  }

  sentinelInterval() {
    const frost = this.hasRelic('frost') ? 1.3 : 1;
    return (SENTINEL_STEP / this.difficulty.sentinelSpeed) * frost;
  }

  canEnter(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    const t = this.grid[idx(this.w, x, y)];
    if (t === T_WALL) return false;
    if (t === T_DOOR && !this.doorOpen) return false;
    return true;
  }

  tryMove(dx, dy) {
    const p = this.player;
    if (p.moving || this.status !== 'play') return false;
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (!this.canEnter(nx, ny)) return false;
    p.fromX = p.x;
    p.fromY = p.y;
    p.x = nx;
    p.y = ny;
    p.px = p.fromX;
    p.py = p.fromY;
    p.moveT = 0;
    p.moving = true;
    this.moves += 1;
    this.totalMoves += 1;
    this.markExplored(nx, ny);
    return true;
  }

  step(dt, dir) {
    if (this.status !== 'play') return 0;
    let events = 0;
    this.time += dt;
    if (this.invuln > 0) this.invuln -= dt;
    const p = this.player;
    if (p.moving) {
      p.moveT += dt;
      const speed = this.moveSpeed();
      const k = Math.min(1, p.moveT / speed);
      p.px = p.fromX + (p.x - p.fromX) * k;
      p.py = p.fromY + (p.y - p.fromY) * k;
      if (k >= 1) {
        p.moving = false;
        p.px = p.x;
        p.py = p.y;
        events |= this.onArrive();
        if (this.status !== 'play') return events;
      }
    } else if (dir) {
      this.tryMove(dir.dx, dir.dy);
    }
    // Sentinels step on their own clocks: kind speed matters, so a Wisp
    // really is faster than a Warden.
    for (const s of this.sentinels) {
      s.timer = (s.timer || 0) + dt;
      const si = this.sentinelInterval() / s.speed;
      while (s.timer >= si) {
        s.timer -= si;
        this.stepSentinel(s);
        events |= this.checkSentinelTouch();
        if (this.status !== 'play') return events;
      }
    }
    for (const s of this.sentinels) {
      if (s.moving) {
        s.moveT += dt;
        const si = this.sentinelInterval() / s.speed;
        const k = Math.min(1, s.moveT / (si * 0.9));
        s.px = s.fromX + (s.x - s.fromX) * k;
        s.py = s.fromY + (s.y - s.fromY) * k;
        if (k >= 1) {
          s.moving = false;
          s.px = s.x;
          s.py = s.y;
        }
      }
    }
    return events;
  }

  onArrive() {
    const p = this.player;
    const t = this.grid[idx(this.w, p.x, p.y)];
    let events = 0;
    // Shards.
    for (const s of this.shardCells) {
      if (!s.taken && s.x === p.x && s.y === p.y) {
        s.taken = true;
        this.shardsHeld += 1;
        this.totalShards += 1;
        const value = 10 + (this.hasRelic('greed') ? 5 : 0);
        this.score += value;
        events |= EVENT_SHARD;
      }
    }
    // Magnet: pull nearby shards.
    if (this.hasRelic('magnet')) {
      for (const s of this.shardCells) {
        if (s.taken) continue;
        if (Math.abs(s.x - p.x) + Math.abs(s.y - p.y) <= 2) {
          s.taken = true;
          this.shardsHeld += 1;
          this.totalShards += 1;
          this.score += 10 + (this.hasRelic('greed') ? 5 : 0);
          events |= EVENT_SHARD;
        }
      }
    }
    // Keys.
    for (const k of this.maze.keys) {
      if (!k.taken && k.x === p.x && k.y === p.y) {
        k.taken = true;
        this.keysHeld += 1;
        events |= EVENT_KEY;
        if (this.keysHeld >= this.keysNeeded && !this.doorOpen) {
          this.doorOpen = true;
          events |= EVENT_DOOR;
        }
      }
    }
    // Hearts: heal one.
    for (const hc of this.heartCells) {
      if (!hc.taken && hc.x === p.x && hc.y === p.y) {
        hc.taken = true;
        this.hearts = Math.min(this.maxHearts, this.hearts + 1);
        this.score += 25;
        events |= EVENT_HEART;
      }
    }
    // Traps: spikes and flame vents both cycle — up half the period,
    // down half. Step through on the downbeat and they do not hurt.
    if ((t === T_SPIKE || t === T_VENT) && this.invuln <= 0) {
      const trap = this.maze.traps.find((tr) => tr.x === p.x && tr.y === p.y);
      const active = trap ? this.trapActive(trap, this.time) : true;
      if (active) events |= this.hurt(t === T_VENT && this.hasRelic('ember') ? 0 : 1);
    }
    // Exit.
    if (t === T_EXIT && this.doorOpen) {
      this.clearBonus = Math.max(100, 1000 - Math.floor(this.time) * 2) + this.shardsHeld * 10;
      this.score += this.clearBonus;
      this.status = 'clear';
      if (this.hitsThisFloor === 0) this.achievements.add('no-hit');
      if (this.time < 45) this.achievements.add('speed');
      if (this.totalShards >= 40) this.achievements.add('shard-hoard');
      if (this.score >= 5000) this.achievements.add('rich');
      if (this.floor === 1) this.achievements.add('first-floor');
      if (this.floor === 6) this.achievements.add('halfway');
      if (this.floor === 10) this.achievements.add('deep');
      events |= EVENT_CLEAR;
    }
    return events;
  }

  trapActive(trap, time) {
    return ((time + trap.phase) % VENT_PERIOD) < VENT_PERIOD / 2;
  }

  hurt(amount) {
    if (amount <= 0) return 0;
    if (this.hasRelic('ward') && !this.wardUsed) {
      this.wardUsed = true;
      this.invuln = INVULN_TIME;
      return EVENT_HIT;
    }
    this.hearts -= amount;
    this.hitsThisFloor += 1;
    this.invuln = INVULN_TIME;
    if (this.hearts <= 0) {
      this.hearts = 0;
      this.status = 'over';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  stepSentinel(s) {
    const p = this.player;
    if (s.moving) return;
    const notice = s.range + (this.hasRelic('quiet') ? -1 : 0);
    const d = Math.abs(p.x - s.x) + Math.abs(p.y - s.y);
    let target = null;
    // A sentinel only hunts what it can see: same row or column with no
    // wall between. Round a corner and it goes back to its patrol.
    if (d <= notice && this.status === 'play' && this.hasLineOfSight(s)) {
      const path = findPath(this.grid, this.w, this.h, s.x, s.y, p.x, p.y);
      if (path && path.length > 0) target = path[0];
    }
    if (!target) {
      // Patrol: head for the next stop on the loop.
      const stop = s.patrol[s.patrolIndex % s.patrol.length];
      if (s.x === stop.x && s.y === stop.y) {
        s.patrolIndex += 1;
      } else {
        const path = findPath(this.grid, this.w, this.h, s.x, s.y, stop.x, stop.y);
        if (path && path.length > 0) target = path[0];
      }
    }
    if (target && isOpenTile(this.grid[idx(this.w, target.x, target.y)])) {
      s.fromX = s.x;
      s.fromY = s.y;
      s.x = target.x;
      s.y = target.y;
      s.px = s.fromX;
      s.py = s.fromY;
      s.moveT = 0;
      s.moving = true;
    }
  }

  checkSentinelTouch() {
    const p = this.player;
    if (this.invuln > 0) return 0;
    for (const s of this.sentinels) {
      if (s.x === p.x && s.y === p.y) {
        // Knocked one cell back, away from the sentinel — not to the
        // floor start, or a single mistake would snowball into a death loop.
        let back = { x: p.fromX, y: p.fromY };
        if ((back.x === p.x && back.y === p.y) || (back.x === s.x && back.y === s.y)) {
          back = { x: p.x, y: p.y };
          for (const d of DIRS) {
            const nx = p.x + d.dx;
            const ny = p.y + d.dy;
            if (this.canEnter(nx, ny) && !(nx === s.x && ny === s.y)) {
              back = { x: nx, y: ny };
              break;
            }
          }
        }
        p.x = back.x;
        p.y = back.y;
        p.px = p.x;
        p.py = p.y;
        p.moving = false;
        this.markExplored(p.x, p.y);
        return this.hurt(1);
      }
    }
    return 0;
  }

  keyDirection() {
    if (!this.hasRelic('sense')) return null;
    for (const k of this.maze.keys) {
      if (k.taken) continue;
      const dx = k.x - this.player.x;
      const dy = k.y - this.player.y;
      if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? '→' : '←';
      return dy > 0 ? '↓' : '↑';
    }
    return null;
  }

  exitDirection() {
    if (!this.hasRelic('compass')) return null;
    const dx = this.maze.exit.x - this.player.x;
    const dy = this.maze.exit.y - this.player.y;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? '→' : '←';
    return dy > 0 ? '↓' : '↑';
  }

  exploredCount() {
    let n = 0;
    for (let i = 0; i < this.explored.length; i += 1) {
      if (this.explored[i] && isOpenTile(this.grid[i])) n += 1;
    }
    return n;
  }

  floorOpenCount() {
    let n = 0;
    for (let i = 0; i < this.grid.length; i += 1) if (isOpenTile(this.grid[i])) n += 1;
    return n;
  }
}
