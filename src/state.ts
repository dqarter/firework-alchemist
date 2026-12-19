import { playExplosion, playPickup, setAudioEnabled } from './audio';
import { CONFIG } from './config';
import { getArenaTheme } from './data/arenas';
import { KITS } from './data/kits';
import {
  ALL_PART_IDS,
  COLOR_PARTS,
  formatLevelRoman,
  getPartDef,
  SLOT_LABELS,
} from './data/parts';
import { findActiveRecipe } from './data/recipes';
import { ROOMS } from './data/rooms';
import {
  loadDiscoveredRecipes,
  loadDualUnlocked,
  loadLastKit,
  loadSoundEnabled,
  loadStats,
  loadTipsSeen,
  resetTipsSeen,
  saveDiscoveredRecipes,
  saveDualUnlocked,
  saveLastKit,
  saveSoundEnabled,
  saveStats,
} from './storage';
import { createBoss } from './systems/boss';
import { createCamera, snapCameraTo } from './systems/camera';
import { spawnExplosionParticles } from './systems/particles';
import { createPlayer, distSq } from './systems/player';
import { rebuildSnowGround } from './systems/snowGround';
import { ARENA_CENTER, createSpawnerState, startRoomWaves } from './systems/spawner';
import type {
  AnyPartId,
  BodyPartId,
  ColorPartId,
  FusePartId,
  KitId,
  PowderPartId,
  RewardCard,
  Snowflake,
  Star,
  WorldState,
} from './types';

function createSnowflakes(): Snowflake[] {
  const list: Snowflake[] = [];
  for (let i = 0; i < 65; i++) {
    const far = Math.random() < 0.55;
    list.push({
      x: Math.random() * CONFIG.WIDTH,
      y: Math.random() * CONFIG.HEIGHT,
      r: far ? 1.1 + Math.random() * 1.1 : 2.0 + Math.random() * 1.6,
      vy: far ? 18 + Math.random() * 18 : 34 + Math.random() * 24,
      drift: (Math.random() - 0.5) * 22,
      phase: Math.random() * Math.PI * 2,
      alpha: far ? 0.22 + Math.random() * 0.2 : 0.4 + Math.random() * 0.3,
    });
  }
  return list;
}

function createStars(): Star[] {
  const list: Star[] = [];
  for (let i = 0; i < 95; i++) {
    list.push({
      x: Math.random() * CONFIG.WIDTH,
      y: Math.random() * CONFIG.HEIGHT,
      r: 0.7 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 2.2,
    });
  }
  return list;
}

export function createInitialWorld(): WorldState {
  const lastKit = loadLastKit();
  const kit = KITS.find((k) => k.id === lastKit) ?? KITS[0];
  const soundEnabled = loadSoundEnabled();
  setAudioEnabled(soundEnabled);
  return {
    mode: 'MENU',
    time: 0,
    runTime: 0,
    roomIndex: 1,
    clockMinutes: 0,
    kills: 0,
    selectedKit: kit.id,
    soundEnabled,
    noticeText: '',
    noticeTimer: 0,
    tipsSeen: loadTipsSeen(),
    activeTipText: '',
    activeTipTimer: 0,
    dualUnlocked: loadDualUnlocked(),
    dualActiveInRun: false,
    dualJustUnlocked: false,
    discoveredRecipes: loadDiscoveredRecipes(),
    runDiscoveredRecipes: [],
    stats: loadStats(),
    recipeBookOpen: false,
    activeSlot: 0,
    workbenchSlot: 0,
    loadouts: [{ ...kit.loadout }, { ...kit.loadout }],
    usedColors: [kit.loadout.color],
    usedBodies: [kit.loadout.body],
    menuFireworkTimer: 0.9,
    victoryShow: { timer: 0, duration: 9.0, burstTimer: 0.2, finished: false },
    player: createPlayer(),
    loadout: { ...kit.loadout },
    ownedParts: [
      kit.loadout.body,
      kit.loadout.powder,
      kit.loadout.fuse,
      kit.loadout.color,
    ],
    partLevels: {
      [kit.loadout.body]: 1,
      [kit.loadout.powder]: 1,
      [kit.loadout.fuse]: 1,
      [kit.loadout.color]: 1,
    },
    spawner: createSpawnerState(),
    giftBox: null,
    roomDoors: [],
    roomBannerTimer: 0,
    transitionAlpha: 0,
    rewardChoices: [],
    projectiles: [],
    delayedExplosions: [],
    explosions: [],
    lightningBolts: [],
    enemies: [],
    enemyProjectiles: [],
    rainZones: [],
    iceZones: [],
    boss: null,
    spawns: [],
    pickups: [],
    particles: [],
    damageNumbers: [],
    dashGhosts: [],
    stars: createStars(),
    snowflakes: createSnowflakes(),
    camera: createCamera(),
  };
}

export function clearArenaEntities(world: WorldState): void {
  world.projectiles.length = 0;
  world.delayedExplosions.length = 0;
  world.explosions.length = 0;
  world.lightningBolts.length = 0;
  world.enemies.length = 0;
  world.enemyProjectiles.length = 0;
  world.rainZones.length = 0;
  world.iceZones.length = 0;
  world.boss = null;
  world.spawns.length = 0;
  world.pickups.length = 0;
  world.damageNumbers.length = 0;
  world.dashGhosts.length = 0;
  world.giftBox = null;
  world.roomDoors.length = 0;
}

export function startRunWithKit(world: WorldState, kitId: KitId): void {
  const kit = KITS.find((k) => k.id === kitId) ?? KITS[0];
  world.selectedKit = kit.id;
  saveLastKit(kit.id);

  clearArenaEntities(world);
  world.particles.length = 0;
  world.player = createPlayer();
  world.runTime = 0;
  world.roomIndex = 1;
  world.clockMinutes = 0;
  world.kills = 0;
  world.noticeText = '';
  world.noticeTimer = 0;

  world.loadouts = [{ ...kit.loadout }, { ...kit.loadout }];
  world.activeSlot = 0;
  world.workbenchSlot = 0;
  world.loadout = world.loadouts[0];
  world.dualActiveInRun = world.dualUnlocked;
  world.dualJustUnlocked = false;
  world.runDiscoveredRecipes = [];
  world.usedColors = [kit.loadout.color];
  world.usedBodies = [kit.loadout.body];
  world.victoryShow = { timer: 0, duration: 9.0, burstTimer: 0.2, finished: false };
  world.ownedParts = [
    kit.loadout.body,
    kit.loadout.powder,
    kit.loadout.fuse,
    kit.loadout.color,
  ];
  world.partLevels = {
    [kit.loadout.body]: 1,
    [kit.loadout.powder]: 1,
    [kit.loadout.fuse]: 1,
    [kit.loadout.color]: 1,
  };

  // Kit seçiminden sonra ilk tezgâh (Atölye) açılır
  world.mode = 'WORKBENCH';
}

export function launchCurrentRoom(world: WorldState): void {
  clearArenaEntities(world);
  // Hades tarzı: geniş arenanın alt orta kapısından adım atar
  world.player.x = CONFIG.WORLD_WIDTH / 2;
  world.player.y = CONFIG.WORLD_HEIGHT - 170;
  snapCameraTo(world.camera, world.player.x, world.player.y);
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.heat = 0;
  world.player.heats = [0, 0];
  world.player.coolDelays = [0, 0];
  world.player.overheatLocks = [0, 0];
  world.player.overheatLockTimer = 0;
  world.player.swapCooldown = 0;
  world.player.dashCooldown = 0;
  world.player.dashTimer = 0;
  world.player.iframeTimer = 0.5;
  world.player.wetTimer = 0;
  world.activeSlot = 0;
  world.loadout = world.loadouts[0];
  world.roomBannerTimer = 2.4;
  world.transitionAlpha = 0.85;
  rebuildSnowGround(world.roomIndex);

  if (world.roomIndex > ROOMS.length) {
    // BOSS: Ebedi Gece — ilk kez ulaşılınca İkinci Fişek kilidi kaydedilir (bildirim koşu sonunda!)
    if (!world.dualUnlocked) {
      world.dualUnlocked = true;
      world.dualJustUnlocked = true;
      saveDualUnlocked(true);
    }
    world.spawner = createSpawnerState();
    world.boss = createBoss();
  } else {
    startRoomWaves(world, world.roomIndex);
  }
  world.mode = 'ROOM';
}

export function grantPartOrUpgrade(
  world: WorldState,
  partId: AnyPartId,
): { isUpgrade: boolean; newLevel: number } {
  if (!world.ownedParts.includes(partId)) {
    world.ownedParts.push(partId);
    world.partLevels[partId] = 1;
    return { isUpgrade: false, newLevel: 1 };
  }
  const cur = world.partLevels[partId] ?? 1;
  const next = Math.min(3, cur + 1);
  world.partLevels[partId] = next;
  return { isUpgrade: true, newLevel: next };
}

export function equipPart(world: WorldState, partId: AnyPartId): boolean {
  if (!world.ownedParts.includes(partId)) return false;
  const targetSlot = world.dualActiveInRun ? world.workbenchSlot : 0;
  const targetLoadout = world.loadouts[targetSlot];
  const def = getPartDef(partId);
  if (def.slot === 'body') {
    targetLoadout.body = partId as BodyPartId;
    if (!world.usedBodies.includes(targetLoadout.body)) {
      world.usedBodies.push(targetLoadout.body);
    }
  } else if (def.slot === 'powder') {
    targetLoadout.powder = partId as PowderPartId;
  } else if (def.slot === 'fuse') {
    targetLoadout.fuse = partId as FusePartId;
  } else {
    targetLoadout.color = partId as ColorPartId;
    if (!world.usedColors.includes(targetLoadout.color)) {
      world.usedColors.push(targetLoadout.color);
    }
  }
  if (targetSlot === world.activeSlot) {
    world.loadout = targetLoadout;
  }

  // Tarif keşfi kontrolü (Bölüm 5.8)
  const recipe = findActiveRecipe(targetLoadout);
  if (recipe && !world.discoveredRecipes.includes(recipe.id)) {
    world.discoveredRecipes.push(recipe.id);
    world.runDiscoveredRecipes.push(recipe.id);
    saveDiscoveredRecipes(world.discoveredRecipes);
    world.noticeText = `YENİ TARİF KEŞFEDİLDİ: ${recipe.name}!`;
    world.noticeTimer = 2.6;
    return true;
  }
  return false;
}

export function recordRunFinished(world: WorldState, isWin: boolean): void {
  world.stats.runs += 1;
  if (isWin) world.stats.wins += 1;
  const reached = isWin ? 6 : world.roomIndex;
  if (reached > world.stats.bestRoom) {
    world.stats.bestRoom = reached;
  }
  saveStats(world.stats);

  // 3 koşu tamamlanınca İkinci Fişek kilidi açılır (Bölüm 9.1)
  if (!world.dualUnlocked && world.stats.runs >= 3) {
    world.dualUnlocked = true;
    world.dualJustUnlocked = true;
    saveDualUnlocked(true);
  }
}

// DEBUG: Ana menüde Shift + U ile İkinci Fişek kilidini aç/kapa (Bölüm 9.3)
export function debugToggleDualUnlock(world: WorldState): void {
  world.dualUnlocked = !world.dualUnlocked;
  saveDualUnlocked(world.dualUnlocked);
  world.noticeText = world.dualUnlocked
    ? 'DEBUG: İkinci Fişek kilidi AÇILDI!'
    : 'DEBUG: İkinci Fişek kilidi KAPATILDI!';
  world.noticeTimer = 2.2;
}

export function spawnGuaranteedGiftBox(world: WorldState): void {
  const unowned = ALL_PART_IDS.filter((id) => !world.ownedParts.includes(id));
  let chosen: AnyPartId;
  let isUpgrade = false;

  if (unowned.length > 0) {
    chosen = unowned[Math.floor(Math.random() * unowned.length)];
  } else {
    const upgradeable = world.ownedParts.filter((id) => (world.partLevels[id] ?? 1) < 3);
    chosen =
      upgradeable.length > 0
        ? upgradeable[Math.floor(Math.random() * upgradeable.length)]
        : world.ownedParts[0];
    isUpgrade = true;
  }

  world.giftBox = {
    x: ARENA_CENTER.x,
    y: ARENA_CENTER.y,
    radius: 24,
    partId: chosen,
    isUpgrade,
    opened: false,
    openDelay: 0,
    pulse: 0,
  };
}

export function updateGiftBox(world: WorldState, dt: number): void {
  const box = world.giftBox;
  if (!box) return;
  box.pulse += dt * 4.5;

  if (!box.opened) {
    const rr = box.radius + world.player.radius + 8;
    if (distSq(world.player.x, world.player.y, box.x, box.y) <= rr * rr) {
      box.opened = true;
      box.openDelay = 1.25;
      const res = grantPartOrUpgrade(world, box.partId);
      const def = getPartDef(box.partId);
      world.noticeText = res.isUpgrade
        ? `YÜKSELTME: ${def.name} ${formatLevelRoman(res.newLevel)}!`
        : `YENİ PARÇA: ${def.name}!`;
      world.noticeTimer = 2.0;
      const fxColor = def.slot === 'color' ? COLOR_PARTS[def.id].hex : '#ffd27d';
      spawnExplosionParticles(world, box.x, box.y, fxColor, 34, 1.0);
      playPickup();
    }
  } else {
    box.openDelay -= dt;
    if (box.openDelay <= 0) {
      world.giftBox = null;
      world.rewardChoices = generateRewardCards(world);
      world.mode = 'REWARD';
    }
  }
}

function makePartCard(partId: AnyPartId, isUpgrade: boolean, curLvl: number): RewardCard {
  const def = getPartDef(partId);
  const accent = def.slot === 'color' ? COLOR_PARTS[def.id].hex : '#6ecbff';
  return {
    kind: isUpgrade ? 'upgrade_part' : 'new_part',
    partId,
    slot: def.slot,
    title: isUpgrade
      ? `${def.name} ${formatLevelRoman(curLvl)} → ${formatLevelRoman(curLvl + 1)}`
      : def.name,
    subtitle: `${SLOT_LABELS[def.slot]} · ${isUpgrade ? 'YÜKSELTME' : 'YENİ PARÇA'}`,
    desc: def.desc,
    accent,
  };
}

export function generateRewardCards(world: WorldState): RewardCard[] {
  const cards: RewardCard[] = [];
  const usedKeys = new Set<string>();

  const unowned = ALL_PART_IDS.filter((id) => !world.ownedParts.includes(id));
  const upgradeable = world.ownedParts.filter((id) => (world.partLevels[id] ?? 1) < 3);

  const pushHeal = (): boolean => {
    if (usedKeys.has('heal')) return false;
    usedKeys.add('heal');
    cards.push({
      kind: 'heal',
      title: 'Onarım',
      subtitle: 'CAN YENİLEME',
      desc: '+35 can yeniler.',
      accent: '#4ce08a',
    });
    return true;
  };

  const pushCooler = (): boolean => {
    if (usedKeys.has('cooler')) return false;
    usedKeys.add('cooler');
    cards.push({
      kind: 'cooler',
      title: 'Soğutucu',
      subtitle: 'KALICI BONUS',
      desc: 'Bu koşu için maksimum ısı +20 artar.',
      accent: '#5ce1ff',
    });
    return true;
  };

  const pushNewPart = (): boolean => {
    const avail = unowned.filter((id) => !usedKeys.has(`part:${id}`));
    if (avail.length === 0) return false;
    const pick = avail[Math.floor(Math.random() * avail.length)];
    usedKeys.add(`part:${pick}`);
    cards.push(makePartCard(pick, false, 1));
    return true;
  };

  const pushUpgrade = (): boolean => {
    const avail = upgradeable.filter((id) => !usedKeys.has(`part:${id}`));
    if (avail.length === 0) return false;
    const pick = avail[Math.floor(Math.random() * avail.length)];
    usedKeys.add(`part:${pick}`);
    cards.push(makePartCard(pick, true, world.partLevels[pick] ?? 1));
    return true;
  };

  // Can %50'nin altındaysa en az bir kart Onarım olsun (Bölüm 12)
  if (world.player.hp < world.player.maxHp * 0.5) {
    pushHeal();
  }

  let guard = 0;
  while (cards.length < 3 && guard < 40) {
    guard += 1;
    const r = Math.random();
    let ok = false;
    if (r < 0.4) ok = pushNewPart();
    else if (r < 0.8) ok = pushUpgrade();
    else if (r < 0.9) ok = pushHeal();
    else ok = pushCooler();

    if (!ok) {
      ok = pushUpgrade() || pushNewPart() || pushCooler() || pushHeal();
      if (!ok) break;
    }
  }

  return cards;
}

export function applyRewardCard(world: WorldState, card: RewardCard): void {
  if (card.kind === 'new_part' && card.partId) {
    grantPartOrUpgrade(world, card.partId);
  } else if (card.kind === 'upgrade_part' && card.partId) {
    grantPartOrUpgrade(world, card.partId);
  } else if (card.kind === 'heal') {
    world.player.hp = Math.min(world.player.maxHp, world.player.hp + 35);
  } else if (card.kind === 'cooler') {
    world.player.heatMax += 20;
  }

  world.rewardChoices = [];

  // Hades tarzı: Ödül alındıktan sonra arenanın üst duvarında çıkış kapıları açılır!
  const nextRoom = world.roomIndex + 1;
  const nextTheme = getArenaTheme(nextRoom);
  world.roomDoors.length = 0;

  if (nextRoom > ROOMS.length) {
    world.roomDoors.push({
      x: CONFIG.WORLD_WIDTH / 2,
      y: 105,
      radius: 44,
      title: `BOSS · ${nextTheme.name}`,
      bonusLabel: 'ATÖLYE → EBEDİ GECE',
      bonus: 'boss',
      accent: '#c23bff',
    });
  } else {
    world.roomDoors.push(
      {
        x: CONFIG.WORLD_WIDTH / 2 - 220,
        y: 105,
        radius: 44,
        title: `ODA ${nextRoom} · ${nextTheme.name}`,
        bonusLabel: '+20 CAN & ATÖLYE',
        bonus: 'heal',
        accent: '#4ce08a',
      },
      {
        x: CONFIG.WORLD_WIDTH / 2 + 220,
        y: 105,
        radius: 44,
        title: `ODA ${nextRoom} · ${nextTheme.name}`,
        bonusLabel: '+10 MAX ISI & ATÖLYE',
        bonus: 'cooler',
        accent: '#5ce1ff',
      },
    );
  }

  world.mode = 'ROOM';
}

export function updateRoomDoors(world: WorldState): void {
  if (world.roomDoors.length === 0) return;
  for (let i = 0; i < world.roomDoors.length; i++) {
    const d = world.roomDoors[i];
    const rr = d.radius + world.player.radius;
    if (distSq(world.player.x, world.player.y, d.x, d.y) <= rr * rr) {
      if (d.bonus === 'heal') {
        world.player.hp = Math.min(world.player.maxHp, world.player.hp + 20);
      } else if (d.bonus === 'cooler') {
        world.player.heatMax += 10;
      }
      playPickup();
      world.roomDoors.length = 0;
      world.roomIndex += 1;
      world.mode = 'WORKBENCH';
      return;
    }
  }
}

export function toggleSound(world: WorldState): void {
  world.soundEnabled = !world.soundEnabled;
  saveSoundEnabled(world.soundEnabled);
  setAudioEnabled(world.soundEnabled);
}

export function clearAllTips(world: WorldState): void {
  world.tipsSeen = [];
  resetTipsSeen();
  world.noticeText = 'İpuçları sıfırlandı!';
  world.noticeTimer = 1.8;
}

export function updateSnowflakes(world: WorldState, dt: number): void {
  const theme = world.mode === 'ROOM' ? getArenaTheme(world.roomIndex) : null;
  const speedMult = theme ? theme.snowSpeedMult : 1;
  const wind = theme ? theme.snowWind : 0;

  for (let i = 0; i < world.snowflakes.length; i++) {
    const s = world.snowflakes[i];
    s.y += s.vy * speedMult * dt;
    s.x += (s.drift + wind + Math.sin(world.time * 1.4 + s.phase) * 14) * dt;
    if (s.y > CONFIG.HEIGHT + 8) {
      s.y = -8;
      s.x = Math.random() * CONFIG.WIDTH;
    }
    if (s.x < -8) s.x = CONFIG.WIDTH + 8;
    else if (s.x > CONFIG.WIDTH + 8) s.x = -8;
  }
}

export function updateMenuFireworks(world: WorldState, dt: number): void {
  world.menuFireworkTimer -= dt;
  if (world.menuFireworkTimer <= 0) {
    world.menuFireworkTimer = 1.1 + Math.random() * 1.2;
    const palette = ['#ff3b3b', '#3bc8ff', '#c23bff', '#ffd27d'];
    const col = palette[Math.floor(Math.random() * palette.length)];
    const fx = 120 + Math.random() * (CONFIG.WIDTH - 240);
    const fy = 80 + Math.random() * 240;
    world.explosions.push({ x: fx, y: fy, radius: 55 + Math.random() * 35, color: col, life: 0.3, maxLife: 0.3 });
    spawnExplosionParticles(world, fx, fy, col, 28, 1.0);
  }
}

export function updateVictoryShow(world: WorldState, dt: number): void {
  const show = world.victoryShow;
  if (show.finished) return;

  show.timer += dt;
  show.burstTimer -= dt;

  if (show.burstTimer <= 0) {
    show.burstTimer = 0.35 + Math.random() * 0.4;
    const colors = world.usedColors.length > 0 ? world.usedColors : (['kirmizi', 'mavi', 'mor'] as ColorPartId[]);
    const bodies = world.usedBodies.length > 0 ? world.usedBodies : (['roket'] as BodyPartId[]);
    const colId = colors[Math.floor(Math.random() * colors.length)];
    const bodyId = bodies[Math.floor(Math.random() * bodies.length)];
    const hex = COLOR_PARTS[colId].hex;
    const fx = 140 + Math.random() * (CONFIG.WIDTH - 280);
    const fy = 110 + Math.random() * 290;
    const rad = bodyId === 'mortar' ? 115 : bodyId === 'topac' ? 85 : 70;

    world.explosions.push({ x: fx, y: fy, radius: rad, color: hex, life: 0.35, maxLife: 0.35 });
    spawnExplosionParticles(world, fx, fy, hex, bodyId === 'mortar' ? 56 : 36, bodyId === 'mortar' ? 1.55 : 1.15);
    playExplosion(rad);

    if (colId === 'mor') {
      for (let k = 0; k < 3; k++) {
        const a = Math.random() * Math.PI * 2;
        world.lightningBolts.push({
          x1: fx,
          y1: fy,
          x2: fx + Math.cos(a) * 110,
          y2: fy + Math.sin(a) * 110,
          color: hex,
          life: 0.24,
          maxLife: 0.24,
        });
      }
    }
  }

  if (show.timer >= show.duration) {
    show.finished = true;
  }
}
