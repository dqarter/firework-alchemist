import { playAccident, playExplosion } from '../audio';
import { CONFIG } from '../config';
import type { ColorPartDef, Enemy, FireworkStats, WorldState } from '../types';
import { damageBoss } from './boss';
import { addShake } from './camera';
import { syncActiveSlotHeat } from './firework';
import { spawnDamageNumber, spawnExplosionParticles } from './particles';
import { clamp, damagePlayer, distSq } from './player';
import { meltSnowAt } from './snowGround';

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
  teslaBoost = false,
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
    const chainRange = teslaBoost ? CONFIG.CHAIN_RANGE * 1.45 : CONFIG.CHAIN_RANGE;
    let closest: Enemy | null = null;
    let closestDistSq = chainRange * chainRange;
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
      const chainDmg =
        baseDamage * CONFIG.CHAIN_DMG_MULT * colorBonus * (teslaBoost ? 1.25 : 1);
      damageEnemy(closest, chainDmg, enemy.x, enemy.y);
      spawnDamageNumber(world, closest.x, closest.y, chainDmg, colorPart.hex);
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
  playExplosion(radius, colorPart.id);
  meltSnowAt(x, y, radius, true, colorPart.id);

  extinguishEnemyProjectiles(world, x, y, radius);

  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const e = world.enemies[i];
    if (e.hp <= 0) continue;
    const hitDist = radius + e.radius;
    if (distSq(x, y, e.x, e.y) <= hitDist * hitDist) {
      damageEnemy(e, damage, x, y);
      spawnDamageNumber(world, e.x, e.y, damage, '#ffffff');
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
      const gloveMult = Math.max(0.2, 1 - (world.passives.eldiven ?? 0) * 0.4);
      damagePlayer(world, Math.max(1, Math.round(CONFIG.SELF_BLAST_DAMAGE * gloveMult)), false);
    }
  }

  // Tarif: Buz Yağmuru (Mortar + Mavi) → 2 sn kalan buz alanı
  if (stats && stats.recipeId === 'buz_yagmuru') {
    world.iceZones.push({
      x,
      y,
      radius,
      life: 2.0,
      maxLife: 2.0,
    });
  }

  // Çift fitil veya Tarif: Kaos Kıvılcımı (Ağır + Çift → 5 rastgele küçük patlama, %40 hasar)
  if (allowDoubleFuse && stats && stats.fuse.id === 'cift') {
    if (stats.recipeId === 'kaos_kivilcimi') {
      for (let k = 0; k < 5; k++) {
        const ang = (k * Math.PI * 2) / 5 + (Math.random() - 0.5) * 0.5;
        const dist = radius * (0.65 + Math.random() * 0.55);
        world.delayedExplosions.push({
          x: clamp(x + Math.cos(ang) * dist, 30, CONFIG.WORLD_WIDTH - 30),
          y: clamp(y + Math.sin(ang) * dist, 48, CONFIG.WORLD_HEIGHT - 30),
          radius: radius * 0.65,
          damage: damage * 0.4,
          colorPart,
          colorBonus,
          timer: CONFIG.DOUBLE_FUSE_DELAY + k * 0.05,
          maxTimer: CONFIG.DOUBLE_FUSE_DELAY + k * 0.05,
        });
      }
    } else {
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
}

export function triggerOverheatAccident(
  world: WorldState,
  stats: FireworkStats,
): void {
  const p = world.player;
  const s = world.activeSlot;
  p.heats[s] = CONFIG.OVERHEAT_RESET_HEAT;
  p.overheatLocks[s] = CONFIG.OVERHEAT_LOCK_TIME;
  syncActiveSlotHeat(world);

  damagePlayer(world, CONFIG.OVERHEAT_DAMAGE, true);
  addShake(world.camera, 13, 0.35);
  playAccident();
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
