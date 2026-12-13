// Keyboard and mouse: arrows/WASD move, click walks there (BFS path),
// Space waits a beat, P pauses, M mutes, R restarts the floor.
import { findPath } from './maze.js';

export class Input {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.world = world;
    this.keys = {};
    this.clickTarget = null;
    this.onKey = null;
    this.onClick = null;
    this.boundKeyDown = (e) => this.keyDown(e);
    this.boundKeyUp = (e) => this.keyUp(e);
    this.boundClick = (e) => this.click(e);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    canvas.addEventListener('click', this.boundClick);
  }

  detach() {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.canvas.removeEventListener('click', this.boundClick);
  }

  keyDown(e) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) !== -1) e.preventDefault();
    if (e.repeat) return;
    this.keys[k] = true;
    if (this.onKey) this.onKey(k);
  }

  keyUp(e) {
    this.keys[e.key.toLowerCase()] = false;
  }

  heldDirection() {
    if (this.keys['arrowup'] || this.keys['w']) return { dx: 0, dy: -1 };
    if (this.keys['arrowdown'] || this.keys['s']) return { dx: 0, dy: 1 };
    if (this.keys['arrowleft'] || this.keys['a']) return { dx: -1, dy: 0 };
    if (this.keys['arrowright'] || this.keys['d']) return { dx: 1, dy: 0 };
    return null;
  }

  click(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (this.onClick) this.onClick(x, y);
  }

  // Next step of a click-to-walk path, or null when there is none.
  clickStep(world, camera) {
    if (!this.clickTarget) return null;
    const p = world.player;
    if (p.x === this.clickTarget.x && p.y === this.clickTarget.y) {
      this.clickTarget = null;
      return null;
    }
    const path = findPath(world.grid, world.w, world.h, p.x, p.y, this.clickTarget.x, this.clickTarget.y);
    if (!path || path.length === 0) {
      this.clickTarget = null;
      return null;
    }
    const next = path[0];
    return { dx: next.x - p.x, dy: next.y - p.y };
  }
}
