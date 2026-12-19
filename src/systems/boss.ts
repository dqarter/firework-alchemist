import { playMidnightBell } from '../audio';
import { CONFIG } from '../config';
import { COLOR_IDS } from '../data/parts';
import type { BossStar, BossState, ColorPartDef, ColorPartId, WorldState } from '../types';
import { addShake } from './camera';
import { queueEdgeSpawn } from './enemyAI';
import { addParticle, spawnDamageNumber, spawnExplosionParticles } from './particles';
import { clamp, damagePlayer, distSq } from './player';

export const BOSS_MAX_HP = 2000;
export const BOSS_RADIUS = 90;

function pickRandomElement(exclude?: ColorPartId): ColorPartId {
  const pool = exclude ? COLOR_IDS.filter((c) => c !== exclude) : [...COLOR_IDS];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function createBoss(): BossState {
  const stars: BossStar[] = [];
  for (let i = 0; i < 28; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * (BOSS_RADIUS - 16);
    stars.push({
      ox: Math.cos(a) * d,
      oy: Math.sin(a) * d,
      r: 0.9 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return {
    active: true,
    x: CONFIG.WORLD_WIDTH / 2,
    y: 340,
    radius: BOSS_RADIUS,
    hp: BOSS_MAX_HP,
    maxHp: BOSS_MAX_HP,
    phase: 1,
    phaseInvulnTimer: 1.0,
    phaseBannerText: 'GRİNCH · FAZ 1: ÇALINAN HEDİYELER!',
    phaseBannerTimer: 2.5,
    hitFlash: 0,
    driftPhase: 0,
    attackTimer: 2.0,
    summonTimer: 6.0,
    spiralActiveTimer: 0,
    spiralShotTimer: 0,
    spiralAngle: 0,
    weakness: pickRandomElement(),
    weaknessTimer: 6.0,
    burnTimer: 0,
    burnDps: 0,
    burnFxTimer: 0,
    freezeTimer: 0,
    stars,
  };
}

function handleBossDefeated(world: WorldState, boss: BossState): void {
  boss.active = false;
  world.clockMinutes = 60;
  world.enemyProjectiles.length = 0;
  world.enemies.length = 0;
  world.spawns.length = 0;
  addShake(world.camera, 16, 0.6);
  playMidnightBell();
  spawnExplosionParticles(world, boss.x, boss.y, '#ffd27d', 60, 1.8);
  spawnExplosionParticles(world, boss.x, boss.y, '#ff3b3b', 40, 1.5);
  spawnExplosionParticles(world, boss.x, boss.y, '#3bc8ff', 40, 1.5);
  world.mode = 'VICTORY';
}

export function damageBoss(
  world: WorldState,
  amount: number,
  colorPart: ColorPartDef,
  colorBonus: number,
  applyElement = true,
): void {
  const boss = world.boss;
  if (!boss || !boss.active || boss.phaseInvulnTimer > 0) return;

  let finalDmg = amount;
  const isWeakHit = boss.phase === 3 && colorPart.id === boss.weakness;
  if (isWeakHit) {
    finalDmg *= 2;
  }

  boss.hp = Math.max(0, boss.hp - finalDmg);
  boss.hitFlash = CONFIG.ENEMY_HIT_FLASH;
  spawnDamageNumber(
    world,
    boss.x + (Math.random() - 0.5) * 60,
    boss.y - boss.radius * 0.5,
    finalDmg,
    isWeakHit ? '#ffe082' : '#ffffff',
    isWeakHit,
  );

  if (applyElement) {
    if (colorPart.id === 'kirmizi') {
      boss.burnTimer = CONFIG.BURN_DURATION;
      boss.burnDps = Math.max(boss.burnDps, finalDmg * CONFIG.BURN_DPS_MULT * colorBonus);
    } else if (colorPart.id === 'mavi') {
      boss.freezeTimer = CONFIG.FREEZE_DURATION * colorBonus;
    }
  }

  // Faz geçişleri (%60 ve %25)
  const ratio = boss.hp / boss.maxHp;
  if (boss.phase === 1 && ratio <= 0.6 && boss.hp > 0) {
    enterBossPhase(world, 2);
  } else if (boss.phase === 2 && ratio <= 0.25 && boss.hp > 0) {
    enterBossPhase(world, 3);
  } else if (boss.hp <= 0) {
    handleBossDefeated(world, boss);
  }
}

function enterBossPhase(world: WorldState, nextPhase: 2 | 3): void {
  const boss = world.boss;
  if (!boss) return;

  boss.phase = nextPhase;
  boss.phaseInvulnTimer = 1.0;
  boss.phaseBannerTimer = 2.6;
  boss.attackTimer = 1.6;
  boss.summonTimer = 5.0;
  boss.spiralActiveTimer = 0;
  world.enemyProjectiles.length = 0;
  addShake(world.camera, 14, 0.45);
  spawnExplosionParticles(world, boss.x, boss.y, '#c23bff', 44, 1.4);

  if (nextPhase === 2) {
    boss.phaseBannerText = 'GRİNCH · FAZ 2: IŞIKLARI SÖNDÜRDÜ!';
    world.clockMinutes = 58;
  } else {
    boss.phaseBannerText = 'GRİNCH · FAZ 3: 23:59 — SON SANİYELER!';
    boss.weakness = pickRandomElement();
    boss.weaknessTimer = 6.0;
    world.clockMinutes = 59;
  }
}

function spawnFanVolley(world: WorldState, boss: BossState): void {
  const baseAng = Math.atan2(world.player.y - boss.y, world.player.x - boss.x);
  const spread = 0.2;
  for (let i = -2; i <= 2; i++) {
    const a = baseAng + i * spread;
    world.enemyProjectiles.push({
      x: boss.x + Math.cos(a) * (boss.radius * 0.65),
      y: boss.y + Math.sin(a) * (boss.radius * 0.65),
      vx: Math.cos(a) * 220,
      vy: Math.sin(a) * 220,
      radius: 8,
      damage: 10,
      knockback: 0,
      color: '#9b5cff',
    });
  }
}

function spawnRingVolley(world: WorldState, boss: BossState): void {
  const count = 8;
  const offset = boss.driftPhase;
  for (let i = 0; i < count; i++) {
    const a = offset + (i * Math.PI * 2) / count;
    world.enemyProjectiles.push({
      x: boss.x + Math.cos(a) * (boss.radius * 0.65),
      y: boss.y + Math.sin(a) * (boss.radius * 0.65),
      vx: Math.cos(a) * 210,
      vy: Math.sin(a) * 210,
      radius: 8,
      damage: 10,
      knockback: 0,
      color: '#6b7cff',
    });
  }
}

export function updateBoss(world: WorldState, dt: number): void {
  const boss = world.boss;
  if (!boss || !boss.active) return;

  if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  if (boss.phaseBannerTimer > 0) {
    boss.phaseBannerTimer = Math.max(0, boss.phaseBannerTimer - dt);
  }
  if (boss.phaseInvulnTimer > 0) {
    boss.phaseInvulnTimer = Math.max(0, boss.phaseInvulnTimer - dt);
    return;
  }

  // Yanma (Faz 3'te zayıf element kırmızıysa bile burnDps zaten hesaplandı)
  if (boss.burnTimer > 0) {
    boss.burnTimer = Math.max(0, boss.burnTimer - dt);
    boss.hp = Math.max(0, boss.hp - boss.burnDps * dt);
    boss.burnFxTimer -= dt;
    if (boss.burnFxTimer <= 0) {
      boss.burnFxTimer = 0.14;
      addParticle(world, {
        x: boss.x + (Math.random() - 0.5) * boss.radius,
        y: boss.y + (Math.random() - 0.5) * boss.radius,
        vx: (Math.random() - 0.5) * 30,
        vy: -40 - Math.random() * 25,
        life: 0.3,
        maxLife: 0.3,
        r: 2.5,
        color: '#ff5c3b',
        gravity: -15,
      });
    }
    if (boss.burnTimer <= 0) boss.burnDps = 0;
    const ratio = boss.hp / boss.maxHp;
    if (boss.phase === 1 && ratio <= 0.6 && boss.hp > 0) {
      enterBossPhase(world, 2);
      return;
    }
    if (boss.phase === 2 && ratio <= 0.25 && boss.hp > 0) {
      enterBossPhase(world, 3);
      return;
    }
    if (boss.hp <= 0) {
      handleBossDefeated(world, boss);
      return;
    }
  }

  if (boss.freezeTimer > 0) {
    boss.freezeTimer = Math.max(0, boss.freezeTimer - dt);
  }

  const speedMult = boss.freezeTimer > 0 ? 0.65 : 1;

  if (boss.phase === 1) {
    boss.driftPhase += dt * 0.75 * speedMult;
    boss.x = CONFIG.WORLD_WIDTH / 2 + Math.sin(boss.driftPhase) * 340;
    boss.y = 340 + Math.cos(boss.driftPhase * 1.3) * 36;

    boss.attackTimer -= dt;
    if (boss.attackTimer <= 0) {
      spawnFanVolley(world, boss);
      boss.attackTimer = 3.0;
    }

    boss.summonTimer -= dt;
    if (boss.summonTimer <= 0) {
      for (let i = 0; i < 3; i++) queueEdgeSpawn(world, 'golgecik');
      boss.summonTimer = 8.0;
    }
  } else if (boss.phase === 2) {
    boss.driftPhase += dt * 0.9 * speedMult;
    boss.x = CONFIG.WORLD_WIDTH / 2 + Math.sin(boss.driftPhase) * 300;
    boss.y = 380 + Math.sin(boss.driftPhase * 2) * 44;

    boss.attackTimer -= dt;
    if (boss.attackTimer <= 0) {
      spawnRingVolley(world, boss);
      boss.attackTimer = 2.5;
    }

    boss.summonTimer -= dt;
    if (boss.summonTimer <= 0) {
      for (let i = 0; i < 2; i++) queueEdgeSpawn(world, 'su_damlasi');
      boss.summonTimer = 7.5;
    }
  } else {
    // Faz 3: Son Dakika — oyuncuya doğru hız 50, 2 sn'de bir 1.2 sn spiral, 6 sn'de bir zayıflık değişir
    boss.weaknessTimer -= dt;
    if (boss.weaknessTimer <= 0) {
      boss.weakness = pickRandomElement(boss.weakness);
      boss.weaknessTimer = 6.0;
    }

    const dx = world.player.x - boss.x;
    const dy = world.player.y - boss.y;
    const len = Math.hypot(dx, dy) || 1;
    boss.x = clamp(boss.x + (dx / len) * 50 * speedMult * dt, boss.radius + 24, CONFIG.WORLD_WIDTH - boss.radius - 24);
    boss.y = clamp(boss.y + (dy / len) * 50 * speedMult * dt, boss.radius + 44, CONFIG.WORLD_HEIGHT - boss.radius - 24);

    if (boss.spiralActiveTimer > 0) {
      boss.spiralActiveTimer = Math.max(0, boss.spiralActiveTimer - dt);
      boss.spiralShotTimer -= dt;
      if (boss.spiralShotTimer <= 0) {
        boss.spiralShotTimer += 0.1;
        boss.spiralAngle += 0.48;
        world.enemyProjectiles.push({
          x: boss.x + Math.cos(boss.spiralAngle) * (boss.radius * 0.7),
          y: boss.y + Math.sin(boss.spiralAngle) * (boss.radius * 0.7),
          vx: Math.cos(boss.spiralAngle) * 230,
          vy: Math.sin(boss.spiralAngle) * 230,
          radius: 8,
          damage: 10,
          knockback: 0,
          color: '#ff66aa',
        });
      }
    } else {
      boss.attackTimer -= dt;
      if (boss.attackTimer <= 0) {
        boss.spiralActiveTimer = 1.2;
        boss.spiralShotTimer = 0;
        boss.attackTimer = 2.0;
      }
    }
  }

  // Temas hasarı (Faz 3: 20, diğer fazlar: 14)
  const rr = boss.radius + world.player.radius;
  if (distSq(boss.x, boss.y, world.player.x, world.player.y) <= rr * rr) {
    damagePlayer(world, boss.phase === 3 ? 20 : 14, false);
  }
}
