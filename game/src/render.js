// Rendering: canvas, camera, fog of war, HUD, minimap and every screen.
// The renderer reads the world and never mutates it.
import { VIEW_W, VIEW_H, TILE, T_WALL, T_FLOOR, T_SPIKE, T_VENT, T_DOOR, T_EXIT, THEMES, GAME_TITLE, GAME_SUBTITLE, GAME_TAGLINE, DIFFICULTIES, FLOOR_COUNT, VENT_PERIOD } from './config.js';
import { idx, isOpenTile } from './maze.js';
import { RELICS, ACHIEVEMENTS } from './data.js';

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.fog = document.createElement('canvas');
    this.fog.width = VIEW_W;
    this.fog.height = VIEW_H;
    this.fogCtx = this.fog.getContext('2d');
  }

  camera(world) {
    const mw = world.w * TILE;
    const mh = world.h * TILE;
    let cx;
    let cy;
    if (mw <= VIEW_W) cx = (mw - VIEW_W) / 2;
    else cx = Math.max(0, Math.min(mw - VIEW_W, world.player.px * TILE + TILE / 2 - VIEW_W / 2));
    if (mh <= VIEW_H) cy = (mh - VIEW_H) / 2;
    else cy = Math.max(0, Math.min(mh - VIEW_H, world.player.py * TILE + TILE / 2 - VIEW_H / 2));
    return { x: cx, y: cy };
  }

  worldToScreen(cam, x, y) {
    return { x: x * TILE - cam.x, y: y * TILE - cam.y };
  }

  draw(game) {
    const ctx = this.ctx;
    ctx.fillStyle = '#0a0d0b';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const screen = game.screen;
    if (screen === 'title') {
      this.drawTitle(game);
      return;
    }
    if (!game.world) return;
    const world = game.world;
    const theme = THEMES[world.floor - 1];
    if (screen === 'play' || screen === 'paused') {
      this.drawWorld(game, world, theme);
      this.drawHud(game, world, theme);
      this.drawMinimap(game, world, theme);
      if (screen === 'paused') this.drawPaused(game);
    } else if (screen === 'results') {
      this.drawWorld(game, world, theme);
      this.drawHud(game, world, theme);
      this.drawResults(game, world, theme);
    } else if (screen === 'upgrade') {
      this.drawWorld(game, world, theme);
      this.drawHud(game, world, theme);
      this.drawUpgrade(game, world, theme);
    } else if (screen === 'over') {
      this.drawWorld(game, world, theme);
      this.drawHud(game, world, theme);
      this.drawGameOver(game, world, theme);
    } else if (screen === 'win') {
      this.drawVictory(game, world, theme);
    }
  }

  drawKeyIcon(ctx, cx, cy, r) {
    ctx.save();
    ctx.strokeStyle = '#ffd24c';
    ctx.fillStyle = '#ffd24c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx - r * 0.45, cy, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.1, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx + r * 0.55, cy);
    ctx.lineTo(cx + r * 0.55, cy + r * 0.45);
    ctx.moveTo(cx + r, cy);
    ctx.lineTo(cx + r, cy + r * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  drawWorld(game, world, theme) {
    const ctx = this.ctx;
    const cam = this.camera(world);
    const trapMap = new Map(world.maze.traps.map((tr) => [tr.y * world.w + tr.x, tr]));
    const x0 = Math.max(0, Math.floor(cam.x / TILE));
    const y0 = Math.max(0, Math.floor(cam.y / TILE));
    const x1 = Math.min(world.w - 1, Math.ceil((cam.x + VIEW_W) / TILE));
    const y1 = Math.min(world.h - 1, Math.ceil((cam.y + VIEW_H) / TILE));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const t = world.grid[idx(world.w, x, y)];
        const sx = x * TILE - cam.x;
        const sy = y * TILE - cam.y;
        if (t === T_WALL) {
          ctx.fillStyle = theme.wall;
          ctx.fillRect(sx, sy, TILE, TILE);
          ctx.fillStyle = theme.wallEdge;
          ctx.fillRect(sx, sy, TILE, 3);
          ctx.fillRect(sx, sy, 3, TILE);
          continue;
        }
        ctx.fillStyle = (x + y) % 2 === 0 ? theme.floor : theme.floorAlt;
        ctx.fillRect(sx, sy, TILE, TILE);
        if (t === T_SPIKE) {
          const tr = trapMap.get(y * world.w + x);
          const on = tr ? world.trapActive(tr, world.time) : true;
          ctx.fillStyle = on ? '#8a94a6' : '#4a5058';
          const hgt = on ? 8 : 16;
          for (let i = 0; i < 3; i += 1) {
            const bx = sx + 6 + i * 10;
            ctx.beginPath();
            ctx.moveTo(bx, sy + TILE - 8);
            ctx.lineTo(bx + 4, sy + hgt);
            ctx.lineTo(bx + 8, sy + TILE - 8);
            ctx.closePath();
            ctx.fill();
          }
        } else if (t === T_VENT) {
          const tr = trapMap.get(y * world.w + x);
          const on = tr ? world.trapActive(tr, world.time) : true;
          ctx.fillStyle = on ? '#ff7a3c' : '#5a3a28';
          ctx.beginPath();
          ctx.arc(sx + TILE / 2, sy + TILE / 2, on ? 10 : 7, 0, Math.PI * 2);
          ctx.fill();
          if (on) {
            ctx.fillStyle = '#ffd24c';
            ctx.beginPath();
            ctx.arc(sx + TILE / 2, sy + TILE / 2, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (t === T_DOOR) {
          ctx.fillStyle = world.doorOpen ? '#3d2f1a' : '#8a6a2a';
          ctx.fillRect(sx + 4, sy + 2, TILE - 8, TILE - 4);
          ctx.fillStyle = world.doorOpen ? '#5a4a2a' : '#e8b64c';
          ctx.fillRect(sx + TILE / 2 - 2, sy + 8, 4, TILE - 16);
        } else if (t === T_EXIT) {
          // Fixed amber-and-white portal: always recognizable, whatever
          // the floor theme is.
          const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
          ctx.fillStyle = '#ffd24c';
          ctx.globalAlpha = 0.25 + 0.35 * pulse;
          ctx.beginPath();
          ctx.arc(sx + TILE / 2, sy + TILE / 2, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx + TILE / 2, sy + TILE / 2, 6 + 2 * pulse, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Shards.
    for (const s of world.shardCells) {
      if (s.taken) continue;
      const p = this.worldToScreen(cam, s.x, s.y);
      const bob = Math.sin(world.time * 2 + s.x) * 2;
      ctx.fillStyle = theme.accent;
      ctx.save();
      ctx.translate(p.x + TILE / 2, p.y + TILE / 2 + bob);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
    // Keys: drawn, not a glyph — some headless font sets lack U+26BF.
    for (const k of world.maze.keys) {
      if (k.taken) continue;
      const p = this.worldToScreen(cam, k.x, k.y);
      const bob = Math.sin(world.time * 2.5 + k.y) * 2;
      this.drawKeyIcon(ctx, p.x + TILE / 2, p.y + TILE / 2 + bob, 9);
    }
    // Hearts.
    for (const hc of world.heartCells) {
      if (hc.taken) continue;
      const p = this.worldToScreen(cam, hc.x, hc.y);
      ctx.fillStyle = '#ff7a9a';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♥', p.x + TILE / 2, p.y + TILE / 2);
    }
    // Sentinels.
    for (const s of world.sentinels) {
      const sx = s.px * TILE - cam.x;
      const sy = s.py * TILE - cam.y;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(sx + TILE / 2, sy + TILE / 2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0a0d0b';
      ctx.beginPath();
      ctx.arc(sx + TILE / 2 - 4, sy + TILE / 2 - 2, 2.5, 0, Math.PI * 2);
      ctx.arc(sx + TILE / 2 + 4, sy + TILE / 2 - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = s.color;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(sx + TILE / 2, sy + TILE / 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Player.
    const p = world.player;
    const px = p.px * TILE - cam.x;
    const py = p.py * TILE - cam.y;
    const blink = world.invuln > 0 && Math.floor(world.time * 10) % 2 === 0;
    if (!blink) {
      ctx.fillStyle = '#f5f0e0';
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE / 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a2118';
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE / 2 - 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd24c';
      ctx.beginPath();
      ctx.arc(px + TILE / 2 - 3, py + TILE / 2 - 3, 1.8, 0, Math.PI * 2);
      ctx.arc(px + TILE / 2 + 3, py + TILE / 2 - 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Exit motes.
    const ep = this.worldToScreen(cam, world.maze.exit.x, world.maze.exit.y);
    if (Math.random() < 0.3) game.particles.mote(ep.x + TILE / 2, ep.y + TILE / 2, theme.glow);
    game.particles.draw(ctx);
    // Fog of war: unexplored is black, explored-but-unlit is dim, the
    // torch cuts a soft hole around the player.
    const fctx = this.fogCtx;
    fctx.clearRect(0, 0, VIEW_W, VIEW_H);
    fctx.fillStyle = 'rgba(4,6,5,0.97)';
    fctx.fillRect(0, 0, VIEW_W, VIEW_H);
    fctx.globalCompositeOperation = 'destination-out';
    const radius = world.torchRadius() * TILE;
    const grad = fctx.createRadialGradient(px + TILE / 2, py + TILE / 2, radius * 0.25, px + TILE / 2, py + TILE / 2, radius);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.75, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = grad;
    fctx.beginPath();
    fctx.arc(px + TILE / 2, py + TILE / 2, radius, 0, Math.PI * 2);
    fctx.fill();
    // Explored cells outside the torch show dimly.
    fctx.globalCompositeOperation = 'destination-out';
    fctx.fillStyle = 'rgba(0,0,0,0.45)';
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        if (!world.explored[idx(world.w, x, y)]) continue;
        const dx = x - p.x;
        const dy = y - p.y;
        if (Math.sqrt(dx * dx + dy * dy) * TILE < radius * 0.9) continue;
        fctx.fillRect(x * TILE - cam.x, y * TILE - cam.y, TILE, TILE);
      }
    }
    fctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.fog, 0, 0);
  }

  drawHud(game, world, theme) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8,10,9,0.85)';
    ctx.fillRect(0, 0, VIEW_W, 52);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, 52, VIEW_W, 2);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f5f0e0';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('FLOOR ' + world.floor + '/' + FLOOR_COUNT + ' · ' + theme.name, 16, 27);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#c8c0a8';
    ctx.fillText('⏱ ' + fmtTime(world.time), 300, 27);
    ctx.fillText('Moves ' + world.moves, 420, 27);
    this.drawKeyIcon(ctx, 528, 27, 8);
    ctx.fillText(world.keysHeld + '/' + world.keysNeeded, 542, 27);
    ctx.fillText('◆ ' + world.shardsHeld, 610, 27);
    ctx.fillText('Score ' + world.score, 690, 27);
    let hearts = '';
    for (let i = 0; i < world.maxHearts; i += 1) hearts += i < world.hearts ? '♥' : '♡';
    ctx.fillStyle = '#ff7a7a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(hearts, 830, 27);
    const keyDir = world.keyDirection();
    const exitDir = world.exitDirection();
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#ffd24c';
    let hintX = 990;
    if (keyDir) {
      ctx.fillText('Key ' + keyDir, hintX, 27);
      hintX += 80;
    }
    if (exitDir) ctx.fillText('Exit ' + exitDir, hintX, 27);
    // Relic icons.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8a94a6';
    ctx.font = '13px sans-serif';
    ctx.fillText('Relics: ' + world.relics.map((r) => RELICS.find((x) => x.id === r).icon).join(' '), VIEW_W - 16, 27);
    ctx.textAlign = 'left';
  }

  drawMinimap(game, world, theme) {
    const ctx = this.ctx;
    const scale = Math.min(200 / world.w, 140 / world.h);
    const mw = world.w * scale;
    const mh = world.h * scale;
    const ox = VIEW_W - mw - 16;
    const oy = VIEW_H - mh - 16;
    ctx.fillStyle = 'rgba(8,10,9,0.85)';
    ctx.fillRect(ox - 8, oy - 26, mw + 16, mh + 34);
    ctx.fillStyle = '#f5f0e0';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const explored = world.exploredCount();
    const open = world.floorOpenCount();
    ctx.fillText('MAP ' + Math.round((explored / open) * 100) + '%', ox, oy - 12);
    for (let y = 0; y < world.h; y += 1) {
      for (let x = 0; x < world.w; x += 1) {
        if (!world.explored[idx(world.w, x, y)]) continue;
        const t = world.grid[idx(world.w, x, y)];
        ctx.fillStyle = t === T_WALL ? '#3a4038' : '#6a7268';
        ctx.fillRect(ox + x * scale, oy + y * scale, Math.ceil(scale), Math.ceil(scale));
      }
    }
    ctx.fillStyle = '#ffd24c';
    ctx.beginPath();
    ctx.arc(ox + world.maze.exit.x * scale + scale / 2, oy + world.maze.exit.y * scale + scale / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const k of world.maze.keys) {
      if (k.taken) continue;
      if (!world.explored[idx(world.w, k.x, k.y)]) continue;
      ctx.fillStyle = '#ffd24c';
      ctx.fillRect(ox + k.x * scale, oy + k.y * scale, 4, 4);
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ox + world.player.x * scale + scale / 2, oy + world.player.y * scale + scale / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  panel(x, y, w, h, title) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(10,13,11,0.94)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#e8b64c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    if (title) {
      ctx.fillStyle = '#e8b64c';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, x + w / 2, y + 30);
    }
  }

  drawTitle(game) {
    const ctx = this.ctx;
    ctx.fillStyle = '#0a0d0b';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.strokeStyle = '#1c241f';
    ctx.lineWidth = 1;
    for (let x = 0; x < VIEW_W; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIEW_H);
      ctx.stroke();
    }
    for (let y = 0; y < VIEW_H; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW_W, y);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e8b64c';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText(GAME_TITLE, VIEW_W / 2, 96);
    ctx.fillStyle = '#f5f0e0';
    ctx.font = '22px sans-serif';
    ctx.fillText(GAME_SUBTITLE, VIEW_W / 2, 148);
    ctx.fillStyle = '#c8c0a8';
    ctx.font = '16px sans-serif';
    ctx.fillText(GAME_TAGLINE, VIEW_W / 2, 180);
    // Spec sheet: the numbers a player scans before starting.
    const specs = [
      ['12', 'floors to the Heart'],
      ['4', 'difficulties'],
      ['12', 'relics to draft'],
      ['3', 'sentinel kinds'],
      ['12', 'achievements'],
      ['∞', 'seeds · daily maze'],
    ];
    const bw = 180;
    const bh = 64;
    const gap = 16;
    const total = specs.length * bw + (specs.length - 1) * gap;
    let sx = (VIEW_W - total) / 2;
    for (const [num, label] of specs) {
      ctx.fillStyle = '#141a16';
      ctx.fillRect(sx, 220, bw, bh);
      ctx.strokeStyle = '#2e3d33';
      ctx.strokeRect(sx, 220, bw, bh);
      ctx.fillStyle = '#e8b64c';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText(num, sx + bw / 2, 244);
      ctx.fillStyle = '#c8c0a8';
      ctx.font = '13px sans-serif';
      ctx.fillText(label, sx + bw / 2, 270);
      sx += bw + gap;
    }
    // Difficulty rows.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f5f0e0';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('CHOOSE YOUR DESCENT', 180, 330);
    let y = 356;
    DIFFICULTIES.forEach((d, i) => {
      const sel = game.difficultyIndex === i;
      ctx.fillStyle = sel ? '#2a2410' : '#141a16';
      ctx.fillRect(180, y, 920, 44);
      ctx.strokeStyle = sel ? '#e8b64c' : '#2e3d33';
      ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeRect(180, y, 920, 44);
      ctx.fillStyle = sel ? '#ffd24c' : '#f5f0e0';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText((sel ? '▶ ' : '   ') + d.name, 196, y + 22);
      ctx.fillStyle = '#c8c0a8';
      ctx.font = '14px sans-serif';
      ctx.fillText(d.blurb, 420, y + 22);
      const best = game.save.best[d.id];
      ctx.textAlign = 'right';
      ctx.fillText(best ? 'Best ' + best.score + ' · floor ' + best.floor : 'Not yet attempted', 1084, y + 22);
      ctx.textAlign = 'left';
      y += 52;
    });
    ctx.fillStyle = '#8a94a6';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / arrows to move · click a tile to walk there · Space waits · P pauses · M mutes', VIEW_W / 2, 600);
    ctx.fillStyle = '#e8b64c';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('ENTER or CLICK a difficulty to begin — seed ' + game.seed + (game.daily ? ' · daily maze' : ''), VIEW_W / 2, 640);
    ctx.fillStyle = '#8a94a6';
    ctx.font = '13px sans-serif';
    ctx.fillText('Achievements unlocked: ' + game.save.achievements.length + ' / ' + ACHIEVEMENTS.length, VIEW_W / 2, 672);
  }

  drawPaused(game) {
    this.panel(VIEW_W / 2 - 260, VIEW_H / 2 - 80, 520, 160, 'PAUSED');
    const ctx = this.ctx;
    ctx.fillStyle = '#c8c0a8';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press P to resume · R restarts the floor', VIEW_W / 2, VIEW_H / 2 + 20);
  }

  drawResults(game, world, theme) {
    const ctx = this.ctx;
    const w = 640;
    const h = 400;
    const x = (VIEW_W - w) / 2;
    const y = (VIEW_H - h) / 2;
    this.panel(x, y, w, h, 'FLOOR ' + world.floor + ' CLEARED — ' + theme.name);
    const rows = [
      ['Time', fmtTime(world.time), Math.min(1, world.time / 180)],
      ['Moves', String(world.moves), Math.min(1, world.moves / 400)],
      ['Shards this floor', String(world.shardsHeld), Math.min(1, world.shardsHeld / 20)],
      ['Map explored', Math.round((world.exploredCount() / world.floorOpenCount()) * 100) + '%', world.exploredCount() / world.floorOpenCount()],
      ['Clear bonus', '+' + world.clearBonus, Math.min(1, world.clearBonus / 1000)],
    ];
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let ry = y + 70;
    for (const [label, value, frac] of rows) {
      ctx.fillStyle = '#c8c0a8';
      ctx.font = '15px sans-serif';
      ctx.fillText(label, x + 40, ry);
      ctx.fillStyle = '#2e3d33';
      ctx.fillRect(x + 220, ry - 8, 260, 16);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(x + 220, ry - 8, 260 * frac, 16);
      ctx.fillStyle = '#f5f0e0';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(value, x + w - 40, ry);
      ctx.textAlign = 'left';
      ry += 40;
    }
    ctx.fillStyle = '#e8b64c';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('Score ' + world.score, x + 40, ry + 8);
    if (game.unlockedThisFloor.length > 0) {
      ctx.fillStyle = '#ffd24c';
      ctx.font = '15px sans-serif';
      ctx.fillText('Achievement: ' + game.unlockedThisFloor.join(', '), x + 40, ry + 38);
    }
    ctx.fillStyle = '#8a94a6';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENTER — draft a relic for the next floor', VIEW_W / 2, y + h - 28);
  }

  drawUpgrade(game, world, theme) {
    const ctx = this.ctx;
    const w = 980;
    const h = 340;
    const x = (VIEW_W - w) / 2;
    const y = (VIEW_H - h) / 2;
    this.panel(x, y, w, h, 'CHOOSE A RELIC — FLOOR ' + (world.floor + 1));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cw = 280;
    const gap = 30;
    let cx = x + (w - (3 * cw + 2 * gap)) / 2;
    game.relicChoices.forEach((relic, i) => {
      ctx.fillStyle = '#141a16';
      ctx.fillRect(cx, y + 70, cw, 200);
      ctx.strokeStyle = '#e8b64c';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx, y + 70, cw, 200);
      ctx.fillStyle = theme.accent;
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText(relic.icon, cx + cw / 2, y + 110);
      ctx.fillStyle = '#f5f0e0';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(relic.name, cx + cw / 2, y + 160);
      ctx.fillStyle = '#c8c0a8';
      ctx.font = '14px sans-serif';
      const words = relic.desc.split(' ');
      let line = '';
      let ly = y + 190;
      for (const word of words) {
        if ((line + ' ' + word).trim().length > 26) {
          ctx.fillText(line.trim(), cx + cw / 2, ly);
          ly += 18;
          line = word;
        } else {
          line += ' ' + word;
        }
      }
      if (line.trim()) ctx.fillText(line.trim(), cx + cw / 2, ly);
      ctx.fillStyle = '#8a94a6';
      ctx.font = '13px sans-serif';
      ctx.fillText('Press ' + (i + 1) + ' or click', cx + cw / 2, y + 250);
      cx += cw + gap;
    });
    ctx.fillStyle = '#8a94a6';
    ctx.font = '14px sans-serif';
    ctx.fillText('Relics held: ' + world.relics.length + ' · Hearts ' + world.hearts + '/' + world.maxHearts, VIEW_W / 2, y + h - 24);
  }

  drawGameOver(game, world, theme) {
    const ctx = this.ctx;
    const w = 560;
    const h = 320;
    const x = (VIEW_W - w) / 2;
    const y = (VIEW_H - h) / 2;
    this.panel(x, y, w, h, 'THE MAZE KEEPS YOU');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c8c0a8';
    ctx.font = '16px sans-serif';
    ctx.fillText('Floor ' + world.floor + ' · ' + theme.name, VIEW_W / 2, y + 80);
    ctx.fillText('Score ' + world.score + ' · Shards ' + world.totalShards + ' · Moves ' + world.totalMoves, VIEW_W / 2, y + 112);
    ctx.fillText('Time in the dark: ' + fmtTime(world.time), VIEW_W / 2, y + 144);
    ctx.fillStyle = '#e8b64c';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('ENTER — try this floor again · ESC — back to title', VIEW_W / 2, y + 210);
  }

  drawVictory(game, world, theme) {
    const ctx = this.ctx;
    const w = 680;
    const h = 420;
    const x = (VIEW_W - w) / 2;
    const y = (VIEW_H - h) / 2;
    this.panel(x, y, w, h, 'THE HEART — ALL 12 FLOORS CLEARED');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd24c';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('The Cartographer walks out into the light.', VIEW_W / 2, y + 76);
    const rows = [
      ['Final score', String(world.score)],
      ['Total time', fmtTime(game.runTime)],
      ['Total moves', String(world.totalMoves)],
      ['Shards collected', String(world.totalShards)],
      ['Relics held', world.relics.map((r) => RELICS.find((x) => x.id === r).name).join(', ') || 'none'],
      ['Achievements', game.save.achievements.length + ' / ' + ACHIEVEMENTS.length],
    ];
    ctx.textAlign = 'left';
    let ry = y + 120;
    for (const [label, value] of rows) {
      ctx.fillStyle = '#c8c0a8';
      ctx.font = '15px sans-serif';
      ctx.fillText(label, x + 50, ry);
      ctx.fillStyle = '#f5f0e0';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'right';
      const v = value.length > 48 ? value.slice(0, 48) + '…' : value;
      ctx.fillText(v, x + w - 50, ry);
      ctx.textAlign = 'left';
      ry += 34;
    }
    ctx.fillStyle = '#8a94a6';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENTER — new run · ESC — back to title', VIEW_W / 2, y + h - 28);
  }
}
