import { CONFIG } from '../config';
import { ENEMIES } from '../data/enemies';
import { findActiveRecipe } from '../data/recipes';
import type { EnemyTypeId, WorldState } from '../types';
import { addParticle, spawnExplosionParticles } from './particles';
import { clamp, damagePlayer, distSq } from './player';

export function queueEdgeSpawn(world: WorldState, typeId: EnemyTypeId): void {
  // Oyuncunun etrafındaki geniş çemberde (arena içinde) doğsun ki haritanın öbür ucunda kalmasın
  const p = world.player;
  const ang = Math.random() * Math.PI * 2;
  const dist = 360 + Math.random() * 240;
  const x = clamp(p.x + Math.cos(ang) * dist, 64, CONFIG.WORLD_WIDTH - 64);
  const y = clamp(p.y + Math.sin(ang) * dist, 96, CONFIG.WORLD_HEIGHT - 64);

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
    attackTimer: typeId === 'ruzgar_ruhu' ? 1.4 + Math.random() * 0.8 : 3.2,
    summonTimer: 16.0,
    strafeDir: Math.random() < 0.5 ? -1 : 1,
  });
}

export function updateRainZones(world: WorldState, dt: number): void {
  const p = world.player;
  for (let i = world.rainZones.length - 1; i >= 0; i--) {
    const z = world.rainZones[i];
    z.life -= dt;
    if (z.life <= 0) {
      world.rainZones.splice(i, 1);
      continue;
    }
    const rr = z.radius + p.radius * 0.5;
    if (distSq(z.x, z.y, p.x, p.y) <= rr * rr) {
      p.wetTimer = Math.max(p.wetTimer, 0.45);
    }
  }
}

export function updateIceZones(world: WorldState, dt: number): void {
  for (let i = world.iceZones.length - 1; i >= 0; i--) {
    const z = world.iceZones[i];
    z.life -= dt;
    if (z.life <= 0) {
      world.iceZones.splice(i, 1);
      continue;
    }
    for (let j = 0; j < world.enemies.length; j++) {
      const e = world.enemies[j];
      const rr = z.radius + e.radius;
      if (distSq(z.x, z.y, e.x, e.y) <= rr * rr) {
        e.freezeTimer = Math.max(e.freezeTimer, 0.45);
      }
    }
  }
}

export function updateEnemyProjectiles(world: WorldState, dt: number): void {
  const p = world.player;
  for (let i = world.enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = world.enemyProjectiles[i];
    ep.x += ep.vx * dt;
    ep.y += ep.vy * dt;

    if (
      ep.x < -30 ||
      ep.x > CONFIG.WORLD_WIDTH + 30 ||
      ep.y < -30 ||
      ep.y > CONFIG.WORLD_HEIGHT + 30
    ) {
      world.enemyProjectiles.splice(i, 1);
      continue;
    }

    const rr = ep.radius + p.radius;
    if (distSq(ep.x, ep.y, p.x, p.y) <= rr * rr) {
      if (p.dashTimer <= 0) {
        if (ep.knockback > 0) {
          const spd = Math.hypot(ep.vx, ep.vy) || 1;
          p.x = clamp(
            p.x + (ep.vx / spd) * ep.knockback,
            p.radius + 24,
            CONFIG.WORLD_WIDTH - p.radius - 24,
          );
          p.y = clamp(
            p.y + (ep.vy / spd) * ep.knockback,
            p.radius + 44,
            CONFIG.WORLD_HEIGHT - p.radius - 24,
          );
        }
        damagePlayer(world, ep.damage, false);
        spawnExplosionParticles(world, ep.x, ep.y, ep.color, 8, 0.55);
        world.enemyProjectiles.splice(i, 1);
      }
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
      // Tarif: Alev Halkası (Hafif + Kırmızı + Kısa) → yanan düşman ölünce çevresine yanma yayar
      if (
        e.burnTimer > 0 &&
        findActiveRecipe(world.loadout)?.id === 'alev_halkasi'
      ) {
        const spreadR = 115;
        world.explosions.push({
          x: e.x,
          y: e.y,
          radius: spreadR,
          color: '#ff3b3b',
          life: 0.22,
          maxLife: 0.22,
        });
        spawnExplosionParticles(world, e.x, e.y, '#ff5c3b', 18, 0.9);
        for (let k = 0; k < world.enemies.length; k++) {
          const other = world.enemies[k];
          if (other === e || other.hp <= 0) continue;
          const rr = spreadR + other.radius;
          if (distSq(e.x, e.y, other.x, other.y) <= rr * rr) {
            other.burnTimer = CONFIG.BURN_DURATION;
            other.burnDps = Math.max(other.burnDps, e.burnDps || CONFIG.BASE_DAMAGE * 0.25);
          }
        }
      }

      const def = ENEMIES[e.typeId];
      const splashColor = e.typeId === 'su_damlasi' ? '#6ad8ff' : def.stroke;
      const count = e.typeId === 'kara_bulut' ? 38 : e.typeId === 'su_damlasi' ? 20 : 14;
      spawnExplosionParticles(world, e.x, e.y, splashColor, count, e.typeId === 'kara_bulut' ? 1.2 : 0.75);
      if (Math.random() < CONFIG.HEAL_DROP_CHANCE) {
        world.pickups.push({
          x: e.x,
          y: e.y,
          life: 12,
          phase: Math.random() * Math.PI * 2,
        });
      }
      world.kills += 1;
      world.score += e.typeId === 'kara_bulut' ? 500 : e.typeId === 'seker_muhafiz' ? 120 : 60;
      world.enemies.splice(i, 1);
      continue;
    }

    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

    const moveSpeed = e.speed * (e.freezeTimer > 0 ? CONFIG.FREEZE_SPEED_MULT : 1);
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    if (e.typeId === 'ruzgar_ruhu') {
      // ~300 px uzakta durmaya çalışır, 2 sn'de bir rüzgâr topu atar
      if (dist < 260) {
        e.vx = -nx * moveSpeed;
        e.vy = -ny * moveSpeed;
      } else if (dist > 340) {
        e.vx = nx * moveSpeed;
        e.vy = ny * moveSpeed;
      } else {
        e.vx = -ny * moveSpeed * 0.65 * e.strafeDir;
        e.vy = nx * moveSpeed * 0.65 * e.strafeDir;
      }

      e.attackTimer -= dt;
      if (e.attackTimer <= 0) {
        e.attackTimer = 2.0;
        const speed = 240;
        world.enemyProjectiles.push({
          x: e.x + nx * (e.radius + 4),
          y: e.y + ny * (e.radius + 4),
          vx: nx * speed,
          vy: ny * speed,
          radius: 9,
          damage: 8,
          knockback: 80,
          color: '#dce8ff',
        });
      }
    } else if (e.typeId === 'kara_bulut') {
      // Arenada yavaşça dolaşır; 4 sn'de bir yağmur alanı (r=110, 3 sn), 30 sn'de bir 4 Gölgecik
      const sway = Math.sin(world.time * 0.9 + e.wobblePhase);
      e.vx = (nx * 0.7 - ny * sway * 0.5) * moveSpeed;
      e.vy = (ny * 0.7 + nx * sway * 0.5) * moveSpeed;

      e.attackTimer -= dt;
      if (e.attackTimer <= 0) {
        e.attackTimer = 4.0;
        world.rainZones.push({
          x: p.x,
          y: p.y,
          radius: 110,
          life: 3.0,
          maxLife: 3.0,
        });
      }

      e.summonTimer -= dt;
      if (e.summonTimer <= 0) {
        e.summonTimer = 30.0;
        for (let k = 0; k < 4; k++) {
          queueEdgeSpawn(world, 'golgecik');
        }
      }
    } else if (e.typeId === 'tuzak_hediye') {
      // Tuzak Hediye: hızla yaklaşır, 70 px içinde patlayarak alan hasarı verir!
      e.vx = nx * moveSpeed;
      e.vy = ny * moveSpeed;
      if (dist <= 68) {
        world.explosions.push({
          x: e.x,
          y: e.y,
          radius: 85,
          color: '#ff4d6d',
          life: 0.28,
          maxLife: 0.28,
        });
        spawnExplosionParticles(world, e.x, e.y, '#ffd27d', 22, 1.0);
        if (dist <= 92) {
          damagePlayer(world, 14, false);
        }
        world.kills += 1;
        world.enemies.splice(i, 1);
        continue;
      }
    } else if (e.typeId === 'can_hayaleti') {
      // Çan Hayaleti: 3.2 sn'de bir oyuncuya doğru hızlı atılma (dash) yapar!
      e.attackTimer -= dt;
      if (e.attackTimer <= 0) {
        e.attackTimer = 3.2;
        e.kbx = nx * 460;
        e.kby = ny * 460;
        spawnExplosionParticles(world, e.x, e.y, '#ffd27d', 8, 0.5);
      }
      e.vx = nx * moveSpeed;
      e.vy = ny * moveSpeed;
    } else {
      // Kömür Cini, Buzlu Kardan Cin, Şeker Muhafızı: oyuncuya doğru yaklaşır
      e.vx = nx * moveSpeed;
      e.vy = ny * moveSpeed;

      if (e.typeId === 'su_damlasi' && dist <= 70) {
        p.wetTimer = Math.max(p.wetTimer, 2.0);
      }
    }

    e.x += (e.vx + e.kbx) * dt;
    e.y += (e.vy + e.kby) * dt;
    const decay = Math.pow(0.001, dt);
    e.kbx *= decay;
    e.kby *= decay;

    e.x = clamp(e.x, e.radius + 24, CONFIG.WORLD_WIDTH - e.radius - 24);
    e.y = clamp(e.y, e.radius + 44, CONFIG.WORLD_HEIGHT - e.radius - 24);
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
    if (e.contactDamage <= 0) continue;
    const rr = e.radius + p.radius;
    if (distSq(e.x, e.y, p.x, p.y) <= rr * rr) {
      damagePlayer(world, e.contactDamage, false);
    }
  }
}
