import { CONFIG } from '../config';
import { BODY_PARTS, COLOR_PARTS, FUSE_PARTS, POWDER_PARTS } from '../data/parts';
import type { FireworkLoadout, FireworkStats, PartLevels, Player } from '../types';

export function levelBonus(lvl: number | undefined): number {
  return 1 + ((lvl ?? 1) - 1) * 0.3;
}

export function computeFireworkStats(
  loadout: FireworkLoadout,
  levels: PartLevels,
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

  const damage = CONFIG.BASE_DAMAGE * powderDmgMult * bodyDmgScale;
  const fireRate =
    CONFIG.BASE_FIRE_RATE *
    body.fireRateMult *
    powderRateMult *
    (fuse.id === 'kisa' ? 1 + (fuseBonus - 1) * 0.25 : 1);
  const projSpeed = CONFIG.BASE_PROJ_SPEED * fuseSpeedMult;
  const radius = CONFIG.BASE_RADIUS * bodyRadiusMult * fuseRadiusMult;
  const range = CONFIG.BASE_RANGE * body.rangeMult * fuseRangeMult;
  const heatPerShot = powder.heat;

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
  };
}

export function updateHeat(player: Player, dt: number): void {
  if (player.overheatLockTimer > 0) {
    player.overheatLockTimer = Math.max(0, player.overheatLockTimer - dt);
  }
  if (player.coolDelayTimer > 0) {
    player.coolDelayTimer = Math.max(0, player.coolDelayTimer - dt);
  } else if (player.heat > 0) {
    player.heat = Math.max(0, player.heat - CONFIG.HEAT_COOL_RATE * dt);
  }
}
