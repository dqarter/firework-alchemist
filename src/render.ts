import { CONFIG } from './config';
import { ENEMIES } from './data/enemies';
import { COLOR_PARTS } from './data/parts';
import { clamp } from './systems/player';
import type { Enemy, GiftBox, Player, WorldState } from './types';
import { drawElementSymbol } from './ui/hud';

function drawJaggedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): void {
  const segs = 5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const mx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 16;
    const my = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 16;
    ctx.lineTo(mx, my);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawGiftBox(ctx: CanvasRenderingContext2D, box: GiftBox): void {
  if (box.opened) return;
  const bob = Math.sin(box.pulse) * 4;
  const glowR = 46 + Math.sin(box.pulse * 1.4) * 6;

  ctx.save();
  ctx.translate(box.x, box.y + bob);

  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, glowR);
  glow.addColorStop(0, 'rgba(255, 215, 110, 0.55)');
  glow.addColorStop(1, 'rgba(255, 215, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Kutu gövdesi
  ctx.fillStyle = '#d93848';
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-18, -16, 36, 32, 5);
  ctx.fill();
  ctx.stroke();

  // Altın kurdele
  ctx.fillStyle = '#ffd27d';
  ctx.fillRect(-4, -16, 8, 32);
  ctx.fillRect(-18, -4, 36, 8);

  // Üst fiyonk
  ctx.strokeStyle = '#fff0b8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-6, -19, 5, 0, Math.PI * 2);
  ctx.arc(6, -19, 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  p: Player,
): void {
  if (p.iframeTimer > 0 && p.dashTimer <= 0 && Math.floor(world.time * 22) % 2 === 0) {
    return;
  }

  const activeHex = COLOR_PARTS[world.loadout.color].hex;

  ctx.save();
  ctx.translate(p.x, p.y);

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius * 2.1);
  glow.addColorStop(0, 'rgba(255, 195, 110, 0.32)');
  glow.addColorStop(1, 'rgba(255, 195, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle =
    p.overheatLockTimer > 0 ? '#777788' : p.dashTimer > 0 ? '#fff2c2' : '#ffae52';
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.rotate(p.angle);
  ctx.fillStyle = p.overheatLockTimer > 0 ? '#444655' : activeHex;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(6, -4.5, 16, 9, 3);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  if (p.overheatLockTimer > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText(`SOĞUYOR ${p.overheatLockTimer.toFixed(1)}s`, p.x, p.y - p.radius - 12);
    ctx.restore();
  }
}

function drawGolgecik(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  e: Enemy,
): void {
  const def = ENEMIES[e.typeId];
  ctx.save();
  ctx.translate(e.x, e.y);

  const segments = 12;
  ctx.beginPath();
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const wobble = Math.sin(world.time * 12 + e.wobblePhase + i * 2.1) * 2.2;
    const r = e.radius + wobble;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  if (e.hitFlash > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
  } else {
    ctx.fillStyle = e.freezeTimer > 0 ? '#1b3556' : def.color;
    ctx.strokeStyle = e.freezeTimer > 0 ? '#6ad8ff' : def.stroke;
  }
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();

  if (e.hitFlash <= 0) {
    const look = Math.atan2(world.player.y - e.y, world.player.x - e.x);
    const ex = Math.cos(look) * 4;
    const ey = Math.sin(look) * 4;
    const px = -Math.sin(look) * 4;
    const py = Math.cos(look) * 4;
    ctx.fillStyle = def.eyeColor;
    ctx.beginPath();
    ctx.arc(ex + px, ey + py, 2.2, 0, Math.PI * 2);
    ctx.arc(ex - px, ey - py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  let iconOffset = 0;
  if (e.burnTimer > 0) {
    drawElementSymbol(ctx, 'flame', -6 + iconOffset, -e.radius - 18, 5.5, '#ff5c3b');
    iconOffset += 12;
  }
  if (e.freezeTimer > 0) {
    drawElementSymbol(ctx, 'snow', -6 + iconOffset, -e.radius - 18, 5.5, '#3bc8ff');
  }

  if (e.hp < e.maxHp) {
    const bw = 28;
    const bh = 4;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-bw / 2, -e.radius - 10, bw, bh);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(-bw / 2, -e.radius - 10, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
  }

  ctx.restore();
}

export function renderBackdrop(ctx: CanvasRenderingContext2D, world: WorldState): void {
  const bg = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
  bg.addColorStop(0, '#05060f');
  bg.addColorStop(1, '#0d1030');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, CONFIG.WIDTH + 40, CONFIG.HEIGHT + 40);

  ctx.strokeStyle = 'rgba(130, 150, 255, 0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 64; x < CONFIG.WIDTH; x += 64) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CONFIG.HEIGHT);
  }
  for (let y = 64; y < CONFIG.HEIGHT; y += 64) {
    ctx.moveTo(0, y);
    ctx.lineTo(CONFIG.WIDTH, y);
  }
  ctx.stroke();

  for (let i = 0; i < world.stars.length; i++) {
    const st = world.stars[i];
    const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(world.time * st.speed + st.phase));
    ctx.fillStyle = `rgba(220, 232, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderArena(ctx: CanvasRenderingContext2D, world: WorldState): void {
  ctx.save();

  if (world.camera.shakeTimer > 0 && world.camera.shakeMag > 0) {
    const sx = (Math.random() - 0.5) * 2 * world.camera.shakeMag;
    const sy = (Math.random() - 0.5) * 2 * world.camera.shakeMag;
    ctx.translate(sx, sy);
  }

  renderBackdrop(ctx, world);

  // Doğum uyarı halkaları
  for (let i = 0; i < world.spawns.length; i++) {
    const s = world.spawns[i];
    const prog = 1 - s.timer / s.maxTimer;
    ctx.strokeStyle = `rgba(180, 110, 255, ${0.25 + prog * 0.65})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 28 - prog * 13, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Mortar hedefleri ve Topaç alanları
  for (let i = 0; i < world.projectiles.length; i++) {
    const b = world.projectiles[i];
    if (b.kind === 'mortar') {
      const t = clamp(b.elapsed / b.flightTime, 0, 1);
      ctx.save();
      ctx.strokeStyle = b.stats.color.hex;
      ctx.globalAlpha = 0.28 + t * 0.45;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(b.targetX, b.targetY, b.stats.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = b.stats.color.hex;
      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(b.targetX, b.targetY, b.stats.radius * t, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (b.kind === 'topac' && b.state === 'spinning') {
      ctx.save();
      ctx.strokeStyle = b.stats.color.hex;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.stats.radius * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (let i = 0; i < world.delayedExplosions.length; i++) {
    const d = world.delayedExplosions[i];
    const t = 1 - d.timer / d.maxTimer;
    ctx.save();
    ctx.strokeStyle = d.colorPart.hex;
    ctx.globalAlpha = 0.35 + t * 0.5;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius * (0.4 + t * 0.6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (world.giftBox) {
    drawGiftBox(ctx, world.giftBox);
  }

  // Can kıvılcımları
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < world.pickups.length; i++) {
    const c = world.pickups[i];
    const pulse = 5 + Math.sin(world.time * 7 + c.phase) * 1.5;
    ctx.fillStyle = '#5cff8d';
    ctx.beginPath();
    ctx.arc(c.x, c.y, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c.x, c.y, pulse * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  for (let i = 0; i < world.enemies.length; i++) {
    drawGolgecik(ctx, world, world.enemies[i]);
  }

  for (let i = 0; i < world.dashGhosts.length; i++) {
    const g = world.dashGhosts[i];
    const a = (g.life / g.maxLife) * 0.35;
    ctx.fillStyle = `rgba(255, 210, 125, ${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(g.x, g.y, CONFIG.PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }

  if (world.mode === 'ROOM' || world.mode === 'PAUSED') {
    drawPlayer(ctx, world, world.player);
  }

  // Parlayan katman
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < world.projectiles.length; i++) {
    const b = world.projectiles[i];
    const hex = b.stats.color.hex;
    if (b.kind === 'roket') {
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5e0';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.75, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'mortar') {
      const drawY = b.y - b.z;
      const scale = 1 + (b.z / CONFIG.MORTAR_ARC_HEIGHT) * 0.55;
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(b.x, drawY, (b.radius + 3) * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, drawY, b.radius * 0.7 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'topac') {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spinAngle);
      ctx.strokeStyle = hex;
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.stroke();
      }
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  for (let i = 0; i < world.lightningBolts.length; i++) {
    const bolt = world.lightningBolts[i];
    const a = bolt.life / bolt.maxLife;
    ctx.strokeStyle = bolt.color;
    ctx.globalAlpha = a;
    ctx.lineWidth = 3.5;
    drawJaggedLine(ctx, bolt.x1, bolt.y1, bolt.x2, bolt.y2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    drawJaggedLine(ctx, bolt.x1, bolt.y1, bolt.x2, bolt.y2);
  }

  for (let i = 0; i < world.explosions.length; i++) {
    const ex = world.explosions[i];
    const t = ex.life / ex.maxLife;
    const r = ex.radius * (0.35 + (1 - t) * 0.65);
    ctx.strokeStyle = ex.color;
    ctx.globalAlpha = t * 0.9;
    ctx.lineWidth = 4 * t + 1;
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
    ctx.stroke();
    if (t > 0.65) {
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = (t - 0.65) * 2.2;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < world.particles.length; i++) {
    const pt = world.particles[i];
    const alpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}
