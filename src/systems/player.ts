import { playDash, playPickup } from '../audio';
import { CONFIG } from '../config';
import type { InputState, Player, WorldState } from '../types';
import { addShake } from './camera';
import { getMoveDir } from './input';
import { spawnExplosionParticles } from './particles';
import { stampFootprint } from './snowGround';

let stepAccum = 0;
let stepSide = 1;

export function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

export function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function createPlayer(): Player {
  return {
    x: CONFIG.WORLD_WIDTH / 2,
    y: CONFIG.WORLD_HEIGHT / 2,
    vx: 0,
    vy: 0,
    angle: 0,
    hp: CONFIG.PLAYER_MAX_HP,
    maxHp: CONFIG.PLAYER_MAX_HP,
    radius: CONFIG.PLAYER_RADIUS,
    fireCooldown: 0,
    iframeTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    heat: 0,
    heatMax: CONFIG.HEAT_MAX,
    coolDelayTimer: 0,
    overheatLockTimer: 0,
    heats: [0, 0],
    coolDelays: [0, 0],
    overheatLocks: [0, 0],
    swapCooldown: 0,
    wetTimer: 0,
  };
}

export function tryDash(world: WorldState, input: InputState): void {
  const p = world.player;
  if (p.dashCooldown > 0 || p.dashTimer > 0) return;

  const move = getMoveDir(input);
  if (move.moving) {
    p.dashDirX = move.x;
    p.dashDirY = move.y;
  } else {
    p.dashDirX = Math.cos(p.angle);
    p.dashDirY = Math.sin(p.angle);
  }

  const kizakLvl = world.passives.kizak ?? 0;
  const dashCdMult = Math.max(0.45, 1 - kizakLvl * 0.2);
  p.dashTimer = CONFIG.DASH_DURATION;
  p.dashCooldown = CONFIG.DASH_COOLDOWN * dashCdMult;
  p.iframeTimer = Math.max(p.iframeTimer, CONFIG.DASH_DURATION);

  spawnExplosionParticles(world, p.x, p.y, '#ffd27d', 8, 0.55);
  playDash();
}

export function damagePlayer(
  world: WorldState,
  amount: number,
  ignoreIframes = false,
): void {
  const p = world.player;
  if (world.mode !== 'ROOM') return;
  if (!ignoreIframes && (p.iframeTimer > 0 || p.dashTimer > 0)) return;

  p.hp = Math.max(0, p.hp - amount);
  p.iframeTimer = CONFIG.PLAYER_IFRAMES;
  spawnExplosionParticles(world, p.x, p.y, '#ff6b6b', 12, 0.7);
  addShake(world.camera, 6, 0.18);

  if (p.hp <= 0) {
    world.mode = 'GAME_OVER';
    spawnExplosionParticles(world, p.x, p.y, '#ffaa44', 36, 1.2);
    addShake(world.camera, 12, 0.35);
  }
}

export function updatePlayer(world: WorldState, input: InputState, dt: number): void {
  const p = world.player;

  // Fare koordinatını dünya koordinatına çevir (kamera takipli)
  const aimX = input.mouseX + world.camera.x;
  const aimY = input.mouseY + world.camera.y;
  p.angle = Math.atan2(aimY - p.y, aimX - p.x);

  if (p.iframeTimer > 0) p.iframeTimer = Math.max(0, p.iframeTimer - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  if (p.wetTimer > 0) p.wetTimer = Math.max(0, p.wetTimer - dt);

  if (p.dashTimer > 0) {
    const dashSpeed = CONFIG.DASH_DISTANCE / CONFIG.DASH_DURATION;
    p.vx = p.dashDirX * dashSpeed;
    p.vy = p.dashDirY * dashSpeed;
    p.dashTimer = Math.max(0, p.dashTimer - dt);

    world.dashGhosts.push({
      x: p.x,
      y: p.y,
      life: 0.16,
      maxLife: 0.16,
    });
  } else {
    const move = getMoveDir(input);
    const speedMult = 1 + (world.passives.kizak ?? 0) * 0.15;
    p.vx = move.x * CONFIG.PLAYER_SPEED * speedMult;
    p.vy = move.y * CONFIG.PLAYER_SPEED * speedMult;
  }

  const prevX = p.x;
  const prevY = p.y;
  p.x = clamp(p.x + p.vx * dt, p.radius + 24, CONFIG.WORLD_WIDTH - p.radius - 24);
  p.y = clamp(p.y + p.vy * dt, p.radius + 44, CONFIG.WORLD_HEIGHT - p.radius - 24);

  // Karda sol/sağ dönüşümlü ayak izleri
  const moved = Math.hypot(p.x - prevX, p.y - prevY);
  if (moved > 0.2 && p.dashTimer <= 0) {
    stepAccum += moved;
    if (stepAccum >= 20) {
      stepAccum = 0;
      stepSide = -stepSide;
      const moveAng = Math.atan2(p.y - prevY, p.x - prevX);
      const perpX = -Math.sin(moveAng) * 4.5 * stepSide;
      const perpY = Math.cos(moveAng) * 4.5 * stepSide;
      stampFootprint(p.x + perpX, p.y + 12 + perpY, moveAng, true);
    }
  }

  for (let i = world.dashGhosts.length - 1; i >= 0; i--) {
    world.dashGhosts[i].life -= dt;
    if (world.dashGhosts[i].life <= 0) {
      world.dashGhosts.splice(i, 1);
    }
  }

  // Can kıvılcımları toplama
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const c = world.pickups[i];
    c.life -= dt;
    if (c.life <= 0) {
      world.pickups.splice(i, 1);
      continue;
    }
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < CONFIG.HEAL_MAGNET_RADIUS) {
      c.x += (dx / d) * 240 * dt;
      c.y += (dy / d) * 240 * dt;
    }
    if (d <= CONFIG.HEAL_PICKUP_RADIUS) {
      p.hp = Math.min(p.maxHp, p.hp + CONFIG.HEAL_DROP_AMOUNT);
      spawnExplosionParticles(world, c.x, c.y, '#5cff8d', 8, 0.5);
      playPickup();
      world.pickups.splice(i, 1);
    }
  }
}
