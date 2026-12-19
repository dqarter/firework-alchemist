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
    const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const isOuterRing = i % 2 === 0;
    const spd = (isOuterRing ? 140 + Math.random() * 140 : 50 + Math.random() * 110) * speedScale;
    const isGlitter = Math.random() < 0.3;
    const life = isGlitter ? 0.65 + Math.random() * 0.45 : 0.32 + Math.random() * 0.28;
    addParticle(world, {
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life,
      maxLife: life,
      r: isGlitter ? 2.6 : 1.8 + Math.random() * 2.2,
      color: isGlitter ? '#ffe8a3' : Math.random() < 0.18 ? '#ffffff' : color,
      gravity: isGlitter ? 115 : 85,
      streak: isOuterRing,
      twinkle: isGlitter,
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
    pt.prevX = pt.x;
    pt.prevY = pt.y;
    pt.vy += pt.gravity * dt;
    pt.vx *= Math.pow(0.22, dt);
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
