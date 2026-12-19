import { CONFIG } from '../config';
import type { ColorPartDef, Enemy, FireworkStats, WorldState } from '../types';
import { damageBoss } from './boss';
import { addShake } from './camera';
import { spawnExplosionParticles } from './particles';
import { clamp, damagePlayer, distSq } from './player';

export interface ExplosionOptions {
  x: number;
  y: number;
  radius: number;
  damage: number;
  colorPart: ColorPartDef;
  colorBonus?: number;
  allowSelfDamage?: boolean;
  allowDoubleFuse?: boolean;
  stats?: FireworkStats | null;
}

export function damageEnemy(
  enemy: Enemy,
  amount: number,
  srcX: number,
  srcY: number,
  knockback = true,
): void {
  enemy.hp -= amount;
  enemy.hitFlash = CONFIG.ENEMY_HIT_FLASH;

  if (knockback) {
    const dx = enemy.x - srcX;
    const dy = enemy.y - srcY;
    const len = Math.hypot(dx, dy) || 1;
    enemy.kbx = (dx / len) * CONFIG.ENEMY_KNOCKBACK;
    enemy.kby = (dy / len) * CONFIG.ENEMY_KNOCKBACK;
  }
}

export function applyElementOnHit(
  world: WorldState,
  enemy: Enemy,
  baseDamage: number,
  colorPart: ColorPartDef,
  colorBonus: number,
  allowChain: boolean,
): void {
  if (enemy.hp <= 0) return;

  if (colorPart.id === 'kirmizi') {
    enemy.burnTimer = CONFIG.BURN_DURATION;
    enemy.burnDps = Math.max(
      enemy.burnDps,
      baseDamage * CONFIG.BURN_DPS_MULT * colorBonus,
    );
  } else if (colorPart.id === 'mavi') {
    enemy.freezeTimer = CONFIG.FREEZE_DURATION * colorBonus;
  } else if (colorPart.id === 'mor' && allowChain) {
    let closest: Enemy | null = null;
    let closestDistSq = CONFIG.CHAIN_RANGE * CONFIG.CHAIN_RANGE;
    for (let i = 0; i < world.enemies.length; i++) {
      const other = world.enemies[i];
      if (other === enemy || other.hp <= 0) continue;
      const dSq = distSq(enemy.x, enemy.y, other.x, other.y);
      if (dSq <= closestDistSq) {
        closestDistSq = dSq;
        closest = other;
      }
    }
    if (closest) {
      const chainDmg = baseDamage * CONFIG.CHAIN_DMG_MULT * colorBonus;
      damageEnemy(closest, chainDmg, enemy.x, enemy.y);
      world.lightningBolts.push({
        x1: enemy.x,
        y1: enemy.y,
        x2: closest.x,
        y2: closest.y,
        color: colorPart.hex,
        life: 0.16,
        maxLife: 0.16,
      });
      spawnExplosionParticles(world, closest.x, closest.y, colorPart.hex, 7, 0.55);
    }
  }
}

export function extinguishEnemyProjectiles(
  world: WorldState,
  x: number,
  y: number,
  radius: number,
): void {
  for (let i = world.enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = world.enemyProjectiles[i];
    const hitDist = radius + ep.radius;
    if (distSq(x, y, ep.x, ep.y) <= hitDist * hitDist) {
      spawnExplosionParticles(world, ep.x, ep.y, '#e0f2ff', 6, 0.45);
      world.enemyProjectiles.splice(i, 1);
    }
  }
}

export function triggerExplosion(world: WorldState, opts: ExplosionOptions): void {
  const {
    x,
    y,
    radius,
    damage,
    colorPart,
    colorBonus = 1,
    allowSelfDamage = true,
    allowDoubleFuse = true,
    stats = null,
  } = opts;

  world.explosions.push({
    x,
    y,
    radius,
    color: colorPart.hex,
    life: 0.25,
    maxLife: 0.25,
  });

  const particleCount = clamp(Math.round(radius * 0.55), 24, 58);
  spawnExplosionParticles(
    world,
    x,
    y,
    colorPart.hex,
    particleCount,
    clamp(radius / 60, 0.75, 1.55),
  );
  addShake(world.camera, clamp(radius / 18, 2.5, 6), 0.12);

  extinguishEnemyProjectiles(world, x, y, radius);

  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const e = world.enemies[i];
    if (e.hp <= 0) continue;
    const hitDist = radius + e.radius;
    if (distSq(x, y, e.x, e.y) <= hitDist * hitDist) {
      damageEnemy(e, damage, x, y);
      applyElementOnHit(world, e, damage, colorPart, colorBonus, true);
    }
  }

  // Boss'a patlama hasarı
  if (world.boss && world.boss.active) {
    const bossHitDist = radius + world.boss.radius;
    if (distSq(x, y, world.boss.x, world.boss.y) <= bossHitDist * bossHitDist) {
      damageBoss(world, damage, colorPart, colorBonus, true);
    }
  }

  if (allowSelfDamage && world.mode === 'ROOM') {
    const p = world.player;
    const selfHitDist = radius + p.radius;
    if (distSq(x, y, p.x, p.y) <= selfHitDist * selfHitDist) {
      damagePlayer(world, CONFIG.SELF_BLAST_DAMAGE, false);
    }
  }

  if (allowDoubleFuse && stats && stats.fuse.id === 'cift') {
    world.delayedExplosions.push({
      x,
      y,
      radius: radius * stats.doubleRadMult,
      damage: damage * stats.doubleDmgMult,
      colorPart,
      colorBonus,
      timer: CONFIG.DOUBLE_FUSE_DELAY,
      maxTimer: CONFIG.DOUBLE_FUSE_DELAY,
    });
  }
}

export function triggerOverheatAccident(
  world: WorldState,
  stats: FireworkStats,
): void {
  const p = world.player;
  p.heat = CONFIG.OVERHEAT_RESET_HEAT;
  p.overheatLockTimer = CONFIG.OVERHEAT_LOCK_TIME;

  damagePlayer(world, CONFIG.OVERHEAT_DAMAGE, true);
  addShake(world.camera, 13, 0.35);
  world.noticeText = 'KAZA! FİŞEK ELİNDE PATLADI!';
  world.noticeTimer = 1.5;

  triggerExplosion(world, {
    x: p.x,
    y: p.y,
    radius: stats.radius,
    damage: CONFIG.BASE_DAMAGE,
    colorPart: stats.color,
    colorBonus: stats.colorBonus,
    allowSelfDamage: false,
    allowDoubleFuse: false,
    stats,
  });
}

export function updateDelayedExplosions(world: WorldState, dt: number): void {
  for (let i = world.delayedExplosions.length - 1; i >= 0; i--) {
    const d = world.delayedExplosions[i];
    d.timer -= dt;
    if (d.timer <= 0) {
      triggerExplosion(world, {
        x: d.x,
        y: d.y,
        radius: d.radius,
        damage: d.damage,
        colorPart: d.colorPart,
        colorBonus: d.colorBonus,
        allowSelfDamage: true,
        allowDoubleFuse: false,
      });
      world.delayedExplosions.splice(i, 1);
    }
  }
}
