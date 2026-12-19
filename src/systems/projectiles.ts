import { playShoot } from '../audio';
import { CONFIG } from '../config';
import type { InputState, WorldState } from '../types';
import { damageBoss } from './boss';
import {
  applyElementOnHit,
  damageEnemy,
  triggerExplosion,
  triggerOverheatAccident,
} from './combat';
import { computeFireworkStats, syncActiveSlotHeat } from './firework';
import { addParticle } from './particles';
import { clamp, distSq } from './player';
import { meltSnowAt } from './snowGround';

export function fireWeapon(world: WorldState, input: InputState): void {
  const p = world.player;
  const s = world.activeSlot;
  if (p.overheatLocks[s] > 0 || p.swapCooldown > 0) return;

  const stats = computeFireworkStats(world.loadout, world.partLevels, world.passives);
  const heatGain = stats.heatPerShot * (p.wetTimer > 0 ? 2 : 1);
  p.heats[s] += heatGain;
  p.coolDelays[s] = CONFIG.HEAT_COOL_DELAY;
  syncActiveSlotHeat(world);
  p.fireCooldown = 1 / stats.fireRate;

  if (p.heats[s] >= p.heatMax) {
    triggerOverheatAccident(world, stats);
    return;
  }

  playShoot(stats.body.id);

  const muzzleDist = p.radius + 10;
  const sx = p.x + Math.cos(p.angle) * muzzleDist;
  const sy = p.y + Math.sin(p.angle) * muzzleDist;

  if (stats.body.id === 'roket') {
    world.projectiles.push({
      kind: 'roket',
      x: sx,
      y: sy,
      vx: Math.cos(p.angle) * stats.projSpeed,
      vy: Math.sin(p.angle) * stats.projSpeed,
      radius: 5,
      rangeLeft: stats.range,
      stats,
      trailTimer: 0,
    });
  } else if (stats.body.id === 'mortar') {
    const aimX = input.mouseX + world.camera.x;
    const aimY = input.mouseY + world.camera.y;
    const dx = aimX - p.x;
    const dy = aimY - p.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, stats.range);
    const ang = dist > 0.001 ? Math.atan2(dy, dx) : p.angle;
    const tx = clamp(p.x + Math.cos(ang) * clampedDist, 30, CONFIG.WORLD_WIDTH - 30);
    const ty = clamp(p.y + Math.sin(ang) * clampedDist, 48, CONFIG.WORLD_HEIGHT - 30);

    world.projectiles.push({
      kind: 'mortar',
      startX: sx,
      startY: sy,
      targetX: tx,
      targetY: ty,
      x: sx,
      y: sy,
      z: 0,
      elapsed: 0,
      flightTime: CONFIG.MORTAR_FLIGHT_TIME,
      radius: 6,
      stats,
      trailTimer: 0,
    });
  } else if (stats.body.id === 'topac') {
    const rollSpeed = stats.projSpeed * 0.9;
    const decel = (rollSpeed * rollSpeed) / (2 * Math.max(40, stats.range));
    world.projectiles.push({
      kind: 'topac',
      state: 'rolling',
      x: sx,
      y: sy,
      dirX: Math.cos(p.angle),
      dirY: Math.sin(p.angle),
      speed: rollSpeed,
      decel,
      radius: 9,
      spinTimer: CONFIG.TOPAC_SPIN_DURATION,
      tickTimer: 0.05,
      spinAngle: 0,
      stats,
      trailTimer: 0,
    });
  } else if (stats.body.id === 'yildiz_sacici') {
    // 3'lü yelpaze fişek fırlatır (her biri hasarın %58'i)
    const pelletStats = { ...stats, damage: stats.damage * 0.58 };
    for (const offset of [-0.22, 0, 0.22]) {
      const a = p.angle + offset;
      world.projectiles.push({
        kind: 'roket',
        x: p.x + Math.cos(a) * muzzleDist,
        y: p.y + Math.sin(a) * muzzleDist,
        vx: Math.cos(a) * stats.projSpeed * 1.05,
        vy: Math.sin(a) * stats.projSpeed * 1.05,
        radius: 4.5,
        rangeLeft: stats.range,
        stats: pelletStats,
        trailTimer: 0,
      });
    }
  } else if (stats.body.id === 'bumerang') {
    const spd = stats.projSpeed * 0.95;
    const outTime = clamp(stats.range / spd, 0.45, 0.95);
    world.projectiles.push({
      kind: 'bumerang',
      x: sx,
      y: sy,
      vx: Math.cos(p.angle) * spd,
      vy: Math.sin(p.angle) * spd,
      radius: 12,
      elapsed: 0,
      outTime,
      returning: false,
      spinAngle: 0,
      hitCooldowns: new Map(),
      stats,
      trailTimer: 0,
    });
  }
}

export function updateProjectiles(world: WorldState, dt: number): void {
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const b = world.projectiles[i];
    const st = b.stats;
    const hex = st.color.hex;

    if (b.kind === 'roket') {
      const stepX = b.vx * dt;
      const stepY = b.vy * dt;
      b.x += stepX;
      b.y += stepY;
      b.rangeLeft -= Math.hypot(stepX, stepY);

      b.trailTimer -= dt;
      if (b.trailTimer <= 0) {
        b.trailTimer = 0.018;
        addParticle(world, {
          x: b.x + (Math.random() - 0.5) * 4,
          y: b.y + (Math.random() - 0.5) * 4,
          vx: -b.vx * 0.08 + (Math.random() - 0.5) * 35,
          vy: -b.vy * 0.08 + (Math.random() - 0.5) * 35,
          life: 0.2,
          maxLife: 0.2,
          r: 2 + Math.random() * 1.5,
          color: hex,
          gravity: 20,
        });
      }

      let exploded = false;
      for (let j = 0; j < world.enemies.length; j++) {
        const e = world.enemies[j];
        const rr = b.radius + e.radius;
        if (distSq(b.x, b.y, e.x, e.y) <= rr * rr) {
          exploded = true;
          break;
        }
      }
      if (!exploded && world.boss && world.boss.active) {
        const rr = b.radius + world.boss.radius;
        if (distSq(b.x, b.y, world.boss.x, world.boss.y) <= rr * rr) {
          exploded = true;
        }
      }

      if (
        !exploded &&
        (b.rangeLeft <= 0 ||
          b.x <= b.radius + 20 ||
          b.x >= CONFIG.WORLD_WIDTH - b.radius - 20 ||
          b.y <= b.radius + 36 ||
          b.y >= CONFIG.WORLD_HEIGHT - b.radius - 20)
      ) {
        b.x = clamp(b.x, b.radius + 20, CONFIG.WORLD_WIDTH - b.radius - 20);
        b.y = clamp(b.y, b.radius + 36, CONFIG.WORLD_HEIGHT - b.radius - 20);
        exploded = true;
      }

      if (exploded) {
        triggerExplosion(world, {
          x: b.x,
          y: b.y,
          radius: st.radius,
          damage: st.damage,
          colorPart: st.color,
          colorBonus: st.colorBonus,
          allowSelfDamage: true,
          allowDoubleFuse: true,
          stats: st,
        });
        world.projectiles.splice(i, 1);
      }
    } else if (b.kind === 'mortar') {
      b.elapsed += dt;
      const t = clamp(b.elapsed / b.flightTime, 0, 1);
      b.x = b.startX + (b.targetX - b.startX) * t;
      b.y = b.startY + (b.targetY - b.startY) * t;
      b.z = Math.sin(t * Math.PI) * CONFIG.MORTAR_ARC_HEIGHT;

      b.trailTimer -= dt;
      if (b.trailTimer <= 0) {
        b.trailTimer = 0.025;
        addParticle(world, {
          x: b.x,
          y: b.y - b.z,
          vx: (Math.random() - 0.5) * 28,
          vy: (Math.random() - 0.5) * 28,
          life: 0.24,
          maxLife: 0.24,
          r: 2.3,
          color: hex,
          gravity: 40,
        });
      }

      if (t >= 1) {
        triggerExplosion(world, {
          x: b.targetX,
          y: b.targetY,
          radius: st.radius,
          damage: st.damage,
          colorPart: st.color,
          colorBonus: st.colorBonus,
          allowSelfDamage: true,
          allowDoubleFuse: true,
          stats: st,
        });
        world.projectiles.splice(i, 1);
      }
    } else if (b.kind === 'topac') {
      b.spinAngle += dt * (b.state === 'spinning' ? 22 : 12);

      if (b.state === 'rolling') {
        const step = b.speed * dt;
        b.x += b.dirX * step;
        b.y += b.dirY * step;
        b.speed = Math.max(0, b.speed - b.decel * dt);

        b.trailTimer -= dt;
        if (b.trailTimer <= 0) {
          b.trailTimer = 0.028;
          meltSnowAt(b.x, b.y, 14, false);
          addParticle(world, {
            x: b.x,
            y: b.y,
            vx: (Math.random() - 0.5) * 35,
            vy: (Math.random() - 0.5) * 35,
            life: 0.2,
            maxLife: 0.2,
            r: 2,
            color: hex,
            gravity: 10,
          });
        }

        let hitStop = false;
        if (
          b.x <= b.radius + 20 ||
          b.x >= CONFIG.WORLD_WIDTH - b.radius - 20 ||
          b.y <= b.radius + 36 ||
          b.y >= CONFIG.WORLD_HEIGHT - b.radius - 20
        ) {
          b.x = clamp(b.x, b.radius + 20, CONFIG.WORLD_WIDTH - b.radius - 20);
          b.y = clamp(b.y, b.radius + 36, CONFIG.WORLD_HEIGHT - b.radius - 20);
          hitStop = true;
        } else {
          for (let j = 0; j < world.enemies.length; j++) {
            const e = world.enemies[j];
            const rr = b.radius + e.radius;
            if (distSq(b.x, b.y, e.x, e.y) <= rr * rr) {
              hitStop = true;
              break;
            }
          }
          if (!hitStop && world.boss && world.boss.active) {
            const rr = b.radius + world.boss.radius;
            if (distSq(b.x, b.y, world.boss.x, world.boss.y) <= rr * rr) {
              hitStop = true;
            }
          }
        }

        if (hitStop || b.speed <= 18) {
          b.state = 'spinning';
          b.speed = 0;
        }
      } else {
        b.spinTimer -= dt;
        b.tickTimer -= dt;

        b.trailTimer -= dt;
        if (b.trailTimer <= 0) {
          b.trailTimer = 0.035;
          const ang = b.spinAngle;
          addParticle(world, {
            x: b.x + Math.cos(ang) * 10,
            y: b.y + Math.sin(ang) * 10,
            vx: Math.cos(ang + 1.2) * 110,
            vy: Math.sin(ang + 1.2) * 110,
            life: 0.2,
            maxLife: 0.2,
            r: 2.2,
            color: hex,
            gravity: 0,
          });
        }

        if (b.tickTimer <= 0) {
          b.tickTimer += CONFIG.TOPAC_TICK_INTERVAL;
          const tickDmg = st.damage * st.topacTickMult;
          const spinRadius = st.radius * 0.9;
          for (let j = world.enemies.length - 1; j >= 0; j--) {
            const e = world.enemies[j];
            if (e.hp <= 0) continue;
            const rr = spinRadius + e.radius;
            if (distSq(b.x, b.y, e.x, e.y) <= rr * rr) {
              damageEnemy(e, tickDmg, b.x, b.y, false);
              applyElementOnHit(
                world,
                e,
                tickDmg,
                st.color,
                st.colorBonus,
                true,
                st.recipeId === 'tesla_topaci',
              );
            }
          }
          if (world.boss && world.boss.active) {
            const rr = spinRadius + world.boss.radius;
            if (distSq(b.x, b.y, world.boss.x, world.boss.y) <= rr * rr) {
              damageBoss(world, tickDmg, st.color, st.colorBonus, true);
            }
          }
        }

        if (b.spinTimer <= 0) {
          triggerExplosion(world, {
            x: b.x,
            y: b.y,
            radius: st.radius,
            damage: st.damage,
            colorPart: st.color,
            colorBonus: st.colorBonus,
            allowSelfDamage: true,
            allowDoubleFuse: true,
            stats: st,
          });
          world.projectiles.splice(i, 1);
        }
      }
    } else if (b.kind === 'bumerang') {
      b.elapsed += dt;
      b.spinAngle += dt * 18;

      for (const [k, cd] of b.hitCooldowns.entries()) {
        if (cd - dt <= 0) b.hitCooldowns.delete(k);
        else b.hitCooldowns.set(k, cd - dt);
      }

      if (!b.returning) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= Math.pow(0.35, dt);
        b.vy *= Math.pow(0.35, dt);
        if (b.elapsed >= b.outTime) {
          b.returning = true;
        }
      } else {
        const dx = world.player.x - b.x;
        const dy = world.player.y - b.y;
        const dist = Math.hypot(dx, dy) || 1;
        const retSpd = st.projSpeed * 1.1;
        b.vx = (dx / dist) * retSpd;
        b.vy = (dy / dist) * retSpd;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (dist <= world.player.radius + 18 || b.elapsed >= b.outTime * 2.4) {
          triggerExplosion(world, {
            x: b.x,
            y: b.y,
            radius: st.radius * 0.9,
            damage: st.damage * 0.85,
            colorPart: st.color,
            colorBonus: st.colorBonus,
            allowSelfDamage: false,
            allowDoubleFuse: true,
            stats: st,
          });
          world.projectiles.splice(i, 1);
          continue;
        }
      }

      b.trailTimer -= dt;
      if (b.trailTimer <= 0) {
        b.trailTimer = 0.025;
        addParticle(world, {
          x: b.x,
          y: b.y,
          vx: (Math.random() - 0.5) * 30,
          vy: (Math.random() - 0.5) * 30,
          life: 0.22,
          maxLife: 0.22,
          r: 2.4,
          color: hex,
          gravity: 10,
        });
      }

      // Geçerken tüm düşmanlara ve boss'a hasar verir (0.3 sn hedef başına bekleme)
      const passDmg = st.damage * 0.65;
      for (let j = world.enemies.length - 1; j >= 0; j--) {
        const e = world.enemies[j];
        if (e.hp <= 0 || b.hitCooldowns.has(e)) continue;
        const rr = b.radius + e.radius;
        if (distSq(b.x, b.y, e.x, e.y) <= rr * rr) {
          b.hitCooldowns.set(e, 0.3);
          damageEnemy(e, passDmg, b.x, b.y, true);
          applyElementOnHit(world, e, passDmg, st.color, st.colorBonus, true);
        }
      }
      if (world.boss && world.boss.active && !b.hitCooldowns.has(world.boss)) {
        const rr = b.radius + world.boss.radius;
        if (distSq(b.x, b.y, world.boss.x, world.boss.y) <= rr * rr) {
          b.hitCooldowns.set(world.boss, 0.32);
          damageBoss(world, passDmg, st.color, st.colorBonus, true);
        }
      }
    }
  }
}
