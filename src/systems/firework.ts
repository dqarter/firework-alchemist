import { playSwap } from '../audio';
import { CONFIG } from '../config';
import { BODY_PARTS, COLOR_PARTS, FUSE_PARTS, POWDER_PARTS } from '../data/parts';
import { findActiveRecipe } from '../data/recipes';
import type { FireworkLoadout, FireworkStats, PartLevels, WorldState } from '../types';

export function levelBonus(lvl: number | undefined): number {
  return 1 + ((lvl ?? 1) - 1) * 0.3;
}

export function computeFireworkStats(
  loadout: FireworkLoadout,
  levels: PartLevels,
  passives?: Partial<Record<'kizak' | 'kivilcim' | 'eldiven', number>>,
): FireworkStats {
  const body = BODY_PARTS[loadout.body];
  const powder = POWDER_PARTS[loadout.powder];
  const fuse = FUSE_PARTS[loadout.fuse];
  const color = COLOR_PARTS[loadout.color];

  const bodyBonus = levelBonus(levels[loadout.body]);
  const powderBonus = levelBonus(levels[loadout.powder]);
  const fuseBonus = levelBonus(levels[loadout.fuse]);
  const colorBonus = levelBonus(levels[loadout.color]);

  const powderDmgMult = powder.damageMult * powderBonus;
  const powderRateMult =
    powder.fireRateMult > 1
      ? 1 + (powder.fireRateMult - 1) * powderBonus
      : powder.fireRateMult;

  const bodyRadiusMult =
    body.radiusMult > 1 ? 1 + (body.radiusMult - 1) * bodyBonus : body.radiusMult;
  const bodyDmgScale = body.id === 'roket' ? bodyBonus : 1.0;

  const fuseRangeMult =
    fuse.rangeMult > 1 ? 1 + (fuse.rangeMult - 1) * fuseBonus : fuse.rangeMult;
  const fuseRadiusMult =
    fuse.radiusMult > 1 ? 1 + (fuse.radiusMult - 1) * fuseBonus : fuse.radiusMult;
  const fuseSpeedMult =
    fuse.id === 'kisa' ? 1 + (fuseBonus - 1) * 0.4 : fuse.speedMult;

  const kivilcimLvl = passives?.kivilcim ?? 0;
  const dmgPassiveMult = 1 + kivilcimLvl * 0.22;
  const radPassiveMult = 1 + kivilcimLvl * 0.12;

  const damage = CONFIG.BASE_DAMAGE * powderDmgMult * bodyDmgScale * dmgPassiveMult;
  const fireRate =
    CONFIG.BASE_FIRE_RATE *
    body.fireRateMult *
    powderRateMult *
    (fuse.id === 'kisa' ? 1 + (fuseBonus - 1) * 0.25 : 1);
  const projSpeed = CONFIG.BASE_PROJ_SPEED * fuseSpeedMult;
  const radius = CONFIG.BASE_RADIUS * bodyRadiusMult * fuseRadiusMult * radPassiveMult;
  const range = CONFIG.BASE_RANGE * body.rangeMult * fuseRangeMult;
  const heatPerShot = powder.heat;
  const recipe = findActiveRecipe(loadout);

  return {
    body,
    powder,
    fuse,
    color,
    damage,
    fireRate,
    projSpeed,
    radius,
    range,
    heatPerShot,
    topacTickMult: CONFIG.TOPAC_TICK_DMG_MULT * (body.id === 'topac' ? bodyBonus : 1),
    doubleDmgMult: CONFIG.DOUBLE_FUSE_DMG_MULT * (fuse.id === 'cift' ? fuseBonus : 1),
    doubleRadMult: CONFIG.DOUBLE_FUSE_RAD_MULT,
    colorBonus,
    recipeId: recipe ? recipe.id : null,
  };
}

export function syncActiveSlotHeat(world: WorldState): void {
  const s = world.activeSlot;
  world.player.heat = world.player.heats[s];
  world.player.coolDelayTimer = world.player.coolDelays[s];
  world.player.overheatLockTimer = world.player.overheatLocks[s];
}

export function updateHeat(world: WorldState, dt: number): void {
  const p = world.player;
  if (p.swapCooldown > 0) {
    p.swapCooldown = Math.max(0, p.swapCooldown - dt);
  }

  const coolMult = 1 + (world.passives.eldiven ?? 0) * 0.35;
  const slotCount = 1;
  for (let i = 0; i < slotCount; i++) {
    if (p.overheatLocks[i] > 0) {
      p.overheatLocks[i] = Math.max(0, p.overheatLocks[i] - dt);
    }
    if (p.coolDelays[i] > 0) {
      p.coolDelays[i] = Math.max(0, p.coolDelays[i] - dt);
    } else if (p.heats[i] > 0) {
      p.heats[i] = Math.max(0, p.heats[i] - CONFIG.HEAT_COOL_RATE * coolMult * dt);
    }
  }

  syncActiveSlotHeat(world);
}

export function swapFireworkSlot(world: WorldState): boolean {
  if (!world.dualActiveInRun || world.player.swapCooldown > 0) return false;
  world.activeSlot = world.activeSlot === 0 ? 1 : 0;
  world.loadout = world.loadouts[world.activeSlot];
  world.player.swapCooldown = 0.25;
  syncActiveSlotHeat(world);
  playSwap();
  return true;
}
