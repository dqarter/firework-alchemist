import { CONFIG } from '../config';
import type { Particle, WorldState } from '../types';

export function addParticle(world: WorldState, p: Particle): void {
  if (world.particles.length >= CONFIG.MAX_PARTICLES) {
    world.particles.shift();
  }
  world.particles.push(p);
}

export function spawnExplosionParticles(
  world: WorldState,
  x: number,
  y: number,
  color: string,
  count: number,
  speedScale = 1,
): void {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (60 + Math.random() * 200) * speedScale;
    const isSpark = Math.random() < 0.25;
    const life = isSpark ? 0.55 + Math.random() * 0.35 : 0.25 + Math.random() * 0.25;
    addParticle(world, {
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life,
      maxLife: life,
      r: isSpark ? 2.4 : 2 + Math.random() * 2.5,
      color: Math.random() < 0.2 ? '#fff4d6' : color,
      gravity: isSpark ? 140 : 60,
    });
  }
}

export function spawnDamageNumber(
  world: WorldState,
  x: number,
  y: number,
  amount: number,
  color = '#ffffff',
  big = false,
): void {
  const rounded = Math.max(1, Math.round(amount));
  world.damageNumbers.push({
    x: x + (Math.random() - 0.5) * 14,
    y: y - 10,
    vy: big ? -58 : -42,
    text: big ? `${rounded}!` : `${rounded}`,
    color,
    life: big ? 0.85 : 0.6,
    maxLife: big ? 0.85 : 0.6,
    big,
  });
}

export function updateParticles(world: WorldState, dt: number): void {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    pt.vy += pt.gravity * dt;
    pt.vx *= Math.pow(0.25, dt);
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }

  for (let i = world.explosions.length - 1; i >= 0; i--) {
    world.explosions[i].life -= dt;
    if (world.explosions[i].life <= 0) {
      world.explosions.splice(i, 1);
    }
  }

  for (let i = world.lightningBolts.length - 1; i >= 0; i--) {
    world.lightningBolts[i].life -= dt;
    if (world.lightningBolts[i].life <= 0) {
      world.lightningBolts.splice(i, 1);
    }
  }

  for (let i = world.damageNumbers.length - 1; i >= 0; i--) {
    const d = world.damageNumbers[i];
    d.life -= dt;
    if (d.life <= 0) {
      world.damageNumbers.splice(i, 1);
      continue;
    }
    d.y += d.vy * dt;
    d.vy *= Math.pow(0.2, dt);
  }
}
