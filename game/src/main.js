// ECHO MAZE bootstrap: screens, run lifecycle, the fixed-step loop, input
// wiring and the ?shot= staging hook the screenshot driver uses.
import { VIEW_W, VIEW_H, STEP, DIFFICULTIES, FLOOR_COUNT } from './config.js';
import { hashSeed } from './random.js';
import { World, EVENT_CLEAR, EVENT_OVER, EVENT_HIT, EVENT_KEY, EVENT_SHARD, EVENT_DOOR, EVENT_HEART } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { AudioBank } from './audio.js';
import { Particles } from './particles.js';
import { loadSave, recordRun } from './save.js';
import { RELICS, ACHIEVEMENTS } from './data.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.particles = new Particles();
    this.audio = new AudioBank();
    this.save = loadSave();
    this.daily = params.get('daily') === '1';
    const today = new Date().toISOString().slice(0, 10);
    this.seed = params.get('seed') ? hashSeed(params.get('seed')) : (this.daily ? hashSeed('daily-' + today) : (Math.floor(Math.random() * 1000000) + 1));
    this.difficultyIndex = 1;
    this.screen = 'title';
    this.world = null;
    this.runTime = 0;
    this.unlockedThisFloor = [];
    this.relicChoices = [];
    this.input = new Input(canvas, this.world);
    this.input.onKey = (k) => this.handleKey(k);
    this.input.onClick = (x, y) => this.handleClick(x, y);
    this.acc = 0;
    this.last = 0;
    this.shotMode = params.get('shot') || null;
    window.__echoMaze = this;
  }

  startRun(difficultyIndex) {
    this.difficultyIndex = difficultyIndex;
    this.runTime = 0;
    this.world = new World({ seed: this.seed, difficultyIndex, floor: 1 });
    this.snapshotFloorStart();
    this.unlockedThisFloor = [];
    this.relicChoices = [];
    this.screen = 'play';
  }

  snapshotFloorStart() {
    const w = this.world;
    this.floorStart = { score: w.score, totalShards: w.totalShards, totalMoves: w.totalMoves, hearts: w.hearts, maxHearts: w.maxHearts };
  }

  advanceAfterClear() {
    const w = this.world;
    if (w.floor >= FLOOR_COUNT) {
      w.achievements.add('heart');
      if (this.daily) w.achievements.add('daily');
      this.save = recordRun(this.save, w.difficulty.id, { score: w.score, time: this.runTime, floor: w.floor, win: true, achievements: [...w.achievements] });
      this.screen = 'win';
      this.audio.play('win');
      return;
    }
    // Draft three relics the run does not already hold.
    const pool = RELICS.filter((r) => w.relics.indexOf(r.id) === -1);
    const draft = [];
    const rng = Math.random;
    while (draft.length < 3 && pool.length > 0) {
      draft.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    }
    this.relicChoices = draft;
    this.screen = 'upgrade';
  }

  chooseRelic(i) {
    const relic = this.relicChoices[i];
    if (!relic) return;
    const w = this.world;
    w.relics.push(relic.id);
    if (relic.id === 'heart') {
      w.maxHearts += 1;
      w.hearts = Math.min(w.maxHearts, w.hearts + 1);
    }
    if (w.relics.length >= 6) w.achievements.add('relic-full');
    this.audio.play('key');
    this.world = new World({
      seed: this.seed, difficultyIndex: this.difficultyIndex, floor: w.floor + 1,
      relics: w.relics, score: w.score, totalShards: w.totalShards, totalMoves: w.totalMoves,
      hearts: w.hearts, maxHearts: w.maxHearts, achievements: [...w.achievements],
    });
    this.snapshotFloorStart();
    this.unlockedThisFloor = [];
    this.screen = 'play';
  }

  retryFloor() {
    const w = this.world;
    this.save = recordRun(this.save, w.difficulty.id, { score: w.score, time: this.runTime, floor: w.floor, win: false, achievements: [...w.achievements] });
    this.world = new World({
      seed: this.seed, difficultyIndex: this.difficultyIndex, floor: w.floor,
      relics: w.relics, score: this.floorStart.score, totalShards: this.floorStart.totalShards,
      totalMoves: this.floorStart.totalMoves, hearts: this.floorStart.maxHearts, maxHearts: this.floorStart.maxHearts,
      achievements: [...w.achievements],
    });
    this.unlockedThisFloor = [];
    this.screen = 'play';
  }

  handleKey(k) {
    this.audio.ensure();
    if (this.screen === 'title') {
      if (k === 'enter') this.startRun(this.difficultyIndex);
      else if (k === 'arrowup') this.difficultyIndex = Math.max(0, this.difficultyIndex - 1);
      else if (k === 'arrowdown') this.difficultyIndex = Math.min(DIFFICULTIES.length - 1, this.difficultyIndex + 1);
      return;
    }
    if (this.screen === 'play') {
      if (k === 'p') this.screen = 'paused';
      else if (k === 'm') this.audio.muted = !this.audio.muted;
      else if (k === 'r') this.retryFloor();
      return;
    }
    if (this.screen === 'paused') {
      if (k === 'p') this.screen = 'play';
      else if (k === 'r') this.retryFloor();
      return;
    }
    if (this.screen === 'results') {
      if (k === 'enter') this.advanceAfterClear();
      return;
    }
    if (this.screen === 'upgrade') {
      if (k === '1') this.chooseRelic(0);
      else if (k === '2') this.chooseRelic(1);
      else if (k === '3') this.chooseRelic(2);
      return;
    }
    if (this.screen === 'over') {
      if (k === 'enter') this.retryFloor();
      else if (k === 'escape') this.screen = 'title';
      return;
    }
    if (this.screen === 'win') {
      if (k === 'enter' || k === 'escape') this.screen = 'title';
    }
  }

  handleClick(x, y) {
    this.audio.ensure();
    if (this.screen === 'title') {
      for (let i = 0; i < DIFFICULTIES.length; i += 1) {
        const ry = 356 + i * 52;
        if (x >= 180 && x <= 1100 && y >= ry && y <= ry + 44) {
          this.startRun(i);
          return;
        }
      }
      return;
    }
    if (this.screen === 'play') {
      const cam = this.renderer.camera(this.world);
      const cellX = Math.floor((x + cam.x) / 34);
      const cellY = Math.floor((y + cam.y) / 34);
      if (cellX >= 0 && cellY >= 0 && cellX < this.world.w && cellY < this.world.h) {
        this.input.clickTarget = { x: cellX, y: cellY };
      }
      return;
    }
    if (this.screen === 'results') {
      this.advanceAfterClear();
      return;
    }
    if (this.screen === 'upgrade') {
      const cw = 280;
      const gap = 30;
      const cx0 = 190;
      const cy0 = 260;
      for (let i = 0; i < 3; i += 1) {
        const cx = cx0 + i * (cw + gap);
        if (x >= cx && x <= cx + cw && y >= cy0 && y <= cy0 + 200) {
          this.chooseRelic(i);
          return;
        }
      }
      return;
    }
    if (this.screen === 'over') {
      this.retryFloor();
      return;
    }
    if (this.screen === 'win') {
      this.screen = 'title';
    }
  }

  stepWorld() {
    const w = this.world;
    if (!w || this.screen !== 'play') return;
    const before = new Set(w.achievements);
    const dir = this.input.heldDirection() || this.input.clickStep(w);
    const events = w.step(STEP, dir);
    this.runTime += STEP;
    if (events & EVENT_SHARD) {
      this.audio.play('shard');
      const cam = this.renderer.camera(w);
      this.particles.burst(w.player.px * 34 - cam.x + 17, w.player.py * 34 - cam.y + 17, '#e8b64c', 10, 90);
    }
    if (events & EVENT_KEY) {
      this.audio.play('key');
      w.achievements.add('first-key');
      const cam = this.renderer.camera(w);
      this.particles.burst(w.player.px * 34 - cam.x + 17, w.player.py * 34 - cam.y + 17, '#ffd24c', 16, 120);
    }
    if (events & EVENT_DOOR) this.audio.play('door');
    if (events & EVENT_HEART) {
      this.audio.play('heart');
      const cam = this.renderer.camera(w);
      this.particles.burst(w.player.px * 34 - cam.x + 17, w.player.py * 34 - cam.y + 17, '#ff7a9a', 12, 100);
    }
    if (events & EVENT_HIT) {
      this.audio.play('hurt');
      const cam = this.renderer.camera(w);
      this.particles.burst(w.player.px * 34 - cam.x + 17, w.player.py * 34 - cam.y + 17, '#ff5c5c', 14, 130);
    }
    if (events & EVENT_CLEAR) {
      this.audio.play('clear');
      this.unlockedThisFloor = [...w.achievements].filter((a) => !before.has(a)).map((a) => ACHIEVEMENTS.find((x) => x.id === a).name);
      this.screen = 'results';
    }
    if (events & EVENT_OVER) {
      this.audio.play('over');
      this.save = recordRun(this.save, w.difficulty.id, { score: w.score, time: this.runTime, floor: w.floor, win: false, achievements: [...w.achievements] });
      this.screen = 'over';
    }
  }

  loop(t) {
    const dt = Math.min(0.1, (t - this.last) / 1000 || 0);
    this.last = t;
    this.acc += dt;
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.stepWorld();
      this.particles.update(STEP);
    }
    this.renderer.draw(this);
    window.requestAnimationFrame((nt) => this.loop(nt));
  }

  start() {
    if (this.shotMode) {
      const ok = stageShot(this, this.shotMode);
      this.renderer.draw(this);
      window.__shotReady = ok;
      return;
    }
    window.requestAnimationFrame((t) => {
      this.last = t;
      this.loop(t);
    });
  }
}

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const game = new Game(canvas);
game.start();
