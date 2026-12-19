import { CONFIG } from '../config';
import { ENEMIES } from '../data/enemies';
import type { EnemyTypeId, WorldState } from '../types';
import { addParticle, spawnExplosionParticles } from './particles';
import { clamp, damagePlayer, distSq } from './player';

export function queueEdgeSpawn(world: WorldState, typeId: EnemyTypeId): void {
  const margin = 36;
  const side = Math.floor(Math.random() * 4);
  let x = margin;
  let y = margin;

  if (side === 0) {
    x = margin + Math.random() * (CONFIG.WIDTH - margin * 2);
    y = margin;
  } else if (side === 1) {
    x = CONFIG.WIDTH - margin;
    y = margin + Math.random() * (CONFIG.HEIGHT - margin * 2);
  } else if (side === 2) {
    x = margin + Math.random() * (CONFIG.WIDTH - margin * 2);
    y = CONFIG.HEIGHT - margin;
  } else {
    x = margin;
    y = margin + Math.random() * (CONFIG.HEIGHT - margin * 2);
  }

  world.spawns.push({
    typeId,
    x,
    y,
    timer: CONFIG.ENEMY_SPAWN_WARN,
    maxTimer: CONFIG.ENEMY_SPAWN_WARN,
  });
}

export function spawnEnemy(
  world: WorldState,
  typeId: EnemyTypeId,
  x: number,
  y: number,
): void {
  const def = ENEMIES[typeId];
  world.enemies.push({
    typeId,
    x,
    y,
    vx: 0,
    vy: 0,
    kbx: 0,
    kby: 0,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed,
    radius: def.radius,
    contactDamage: def.contactDamage,
    hitFlash: 0,
    wobblePhase: Math.random() * Math.PI * 2,
    burnTimer: 0,
    burnDps: 0,
    burnFxTimer: 0,
    freezeTimer: 0,
  });
}

export function updateSpawns(world: WorldState, dt: number): void {
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    const total = world.enemies.length + world.spawns.length;
    if (total < CONFIG.STAGE1_MAX_ENEMIES) {
      queueEdgeSpawn(world, 'golgecik');
    }
    const diff = Math.min(
      world.time * 0.015,
      CONFIG.STAGE1_INITIAL_SPAWN_INTERVAL - CONFIG.STAGE1_MIN_SPAWN_INTERVAL,
    );
    world.spawnTimer = CONFIG.STAGE1_INITIAL_SPAWN_INTERVAL - diff;
  }

  for (let i = world.spawns.length - 1; i >= 0; i--) {
    const s = world.spawns[i];
    s.timer -= dt;
    if (s.timer <= 0) {
      spawnEnemy(world, s.typeId, s.x, s.y);
      world.spawns.splice(i, 1);
    }
  }
}

export function updateEnemies(world: WorldState, dt: number): void {
  const p = world.player;

  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const e = world.enemies[i];

    // Yanma (zamanla hasar — zincir tetiklemez)
    if (e.burnTimer > 0) {
      e.burnTimer = Math.max(0, e.burnTimer - dt);
      e.hp -= e.burnDps * dt;
      e.burnFxTimer -= dt;
      if (e.burnFxTimer <= 0) {
        e.burnFxTimer = 0.14;
        addParticle(world, {
          x: e.x + (Math.random() - 0.5) * e.radius,
          y: e.y + (Math.random() - 0.5) * e.radius,
          vx: (Math.random() - 0.5) * 20,
          vy: -35 - Math.random() * 25,
          life: 0.28,
          maxLife: 0.28,
          r: 2.2,
          color: '#ff5c3b',
          gravity: -15,
        });
      }
      if (e.burnTimer <= 0) e.burnDps = 0;
    }

    if (e.freezeTimer > 0) {
      e.freezeTimer = Math.max(0, e.freezeTimer - dt);
    }

    if (e.hp <= 0) {
      const def = ENEMIES[e.typeId];
      spawnExplosionParticles(world, e.x, e.y, def.stroke, 14, 0.75);
      if (Math.random() < CONFIG.HEAL_DROP_CHANCE) {
        world.pickups.push({
          x: e.x,
          y: e.y,
          life: 12,
          phase: Math.random() * Math.PI * 2,
        });
      }
      world.kills += 1;
      world.enemies.splice(i, 1);
      continue;
    }

    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

    const moveSpeed = e.speed * (e.freezeTimer > 0 ? CONFIG.FREEZE_SPEED_MULT : 1);
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const len = Math.hypot(dx, dy) || 1;
    e.vx = (dx / len) * moveSpeed;
    e.vy = (dy / len) * moveSpeed;

    e.x += (e.vx + e.kbx) * dt;
    e.y += (e.vy + e.kby) * dt;
    const decay = Math.pow(0.001, dt);
    e.kbx *= decay;
    e.kby *= decay;

    e.x = clamp(e.x, e.radius, CONFIG.WIDTH - e.radius);
    e.y = clamp(e.y, e.radius, CONFIG.HEIGHT - e.radius);
  }

  // Separation
  for (let i = 0; i < world.enemies.length; i++) {
    const a = world.enemies[i];
    for (let j = i + 1; j < world.enemies.length; j++) {
      const b = world.enemies[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius + 2;
      const dSq = dx * dx + dy * dy;
      if (dSq > 0 && dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        const overlap = (minDist - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
      }
    }
  }

  // Oyuncu temas hasarı
  for (let i = 0; i < world.enemies.length; i++) {
    const e = world.enemies[i];
    const rr = e.radius + p.radius;
    if (distSq(e.x, e.y, p.x, p.y) <= rr * rr) {
      damagePlayer(world, e.contactDamage, false);
    }
  }
}
