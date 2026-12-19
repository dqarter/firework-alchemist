export type SlotType = 'body' | 'powder' | 'fuse' | 'color';

export type BodyPartId = 'roket' | 'mortar' | 'topac' | 'yildiz_sacici' | 'bumerang';
export type PowderPartId = 'hafif' | 'standart' | 'agir';
export type FusePartId = 'kisa' | 'uzun' | 'cift';
export type ColorPartId = 'kirmizi' | 'mavi' | 'mor';
export type AnyPartId = BodyPartId | PowderPartId | FusePartId | ColorPartId;

export type ElementSymbol = 'flame' | 'snow' | 'bolt';

export interface BodyPartDef {
  readonly id: BodyPartId;
  readonly slot: 'body';
  readonly name: string;
  readonly desc: string;
  readonly radiusMult: number;
  readonly fireRateMult: number;
  readonly rangeMult: number;
}

export interface PowderPartDef {
  readonly id: PowderPartId;
  readonly slot: 'powder';
  readonly name: string;
  readonly desc: string;
  readonly damageMult: number;
  readonly fireRateMult: number;
  readonly heat: number;
}

export interface FusePartDef {
  readonly id: FusePartId;
  readonly slot: 'fuse';
  readonly name: string;
  readonly desc: string;
  readonly rangeMult: number;
  readonly radiusMult: number;
  readonly speedMult: number;
}

export interface ColorPartDef {
  readonly id: ColorPartId;
  readonly slot: 'color';
  readonly name: string;
  readonly hex: string;
  readonly symbol: ElementSymbol;
  readonly desc: string;
}

export type AnyPartDef = BodyPartDef | PowderPartDef | FusePartDef | ColorPartDef;

export interface FireworkLoadout {
  body: BodyPartId;
  powder: PowderPartId;
  fuse: FusePartId;
  color: ColorPartId;
}

export type PartLevels = Partial<Record<AnyPartId, number>>;

export type RecipeId =
  | 'buz_yagmuru'
  | 'tesla_topaci'
  | 'kaos_kivilcimi'
  | 'alev_halkasi';

export interface RecipeDef {
  readonly id: RecipeId;
  readonly name: string;
  readonly comboText: string;
  readonly bonusText: string;
  readonly matches: (loadout: FireworkLoadout) => boolean;
}

export interface RunStats {
  runs: number;
  wins: number;
  bestRoom: number;
}

export interface IceZone {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface FireworkStats {
  body: BodyPartDef;
  powder: PowderPartDef;
  fuse: FusePartDef;
  color: ColorPartDef;
  damage: number;
  fireRate: number;
  projSpeed: number;
  radius: number;
  range: number;
  heatPerShot: number;
  topacTickMult: number;
  doubleDmgMult: number;
  doubleRadMult: number;
  colorBonus: number;
  recipeId: RecipeId | null;
}

export type KitId = 'cirak' | 'topcu' | 'topacci';

export interface KitDef {
  readonly id: KitId;
  readonly name: string;
  readonly recommended?: boolean;
  readonly desc: string;
  readonly loadout: FireworkLoadout;
}

export type EnemyTypeId =
  | 'golgecik'
  | 'su_damlasi'
  | 'ruzgar_ruhu'
  | 'tuzak_hediye'
  | 'seker_muhafiz'
  | 'can_hayaleti'
  | 'kara_bulut';

export type HatStyle = 'santa' | 'tophat' | 'elf' | 'crown';

export interface PlayerCosmetics {
  coatColor: string;
  hatStyle: HatStyle;
  scarfColor: string;
}

export interface ScoreRecord {
  score: number;
  room: number;
  kills: number;
  won: boolean;
  kit: KitId;
  durationSec: number;
  dateText: string;
}

export interface EnemyDef {
  readonly id: EnemyTypeId;
  readonly name: string;
  readonly hp: number;
  readonly speed: number;
  readonly radius: number;
  readonly contactDamage: number;
  readonly color: string;
  readonly stroke: string;
  readonly eyeColor: string;
}

export interface WaveEntry {
  readonly type: EnemyTypeId;
  readonly count: number;
}

export interface RoomDef {
  readonly id: number;
  readonly waves: readonly (readonly WaveEntry[])[];
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  radius: number;
  fireCooldown: number;
  iframeTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  heat: number;
  heatMax: number;
  coolDelayTimer: number;
  overheatLockTimer: number;
  heats: [number, number];
  coolDelays: [number, number];
  overheatLocks: [number, number];
  swapCooldown: number;
  wetTimer: number;
}

export interface Enemy {
  typeId: EnemyTypeId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kbx: number;
  kby: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  contactDamage: number;
  hitFlash: number;
  wobblePhase: number;
  burnTimer: number;
  burnDps: number;
  burnFxTimer: number;
  freezeTimer: number;
  attackTimer: number;
  summonTimer: number;
  strafeDir: number;
}

export interface RainZone {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface BossStar {
  ox: number;
  oy: number;
  r: number;
  phase: number;
}

export interface BossState {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  phaseInvulnTimer: number;
  phaseBannerText: string;
  phaseBannerTimer: number;
  hitFlash: number;
  driftPhase: number;
  attackTimer: number;
  summonTimer: number;
  spiralActiveTimer: number;
  spiralShotTimer: number;
  spiralAngle: number;
  weakness: ColorPartId;
  weaknessTimer: number;
  burnTimer: number;
  burnDps: number;
  burnFxTimer: number;
  freezeTimer: number;
  stars: BossStar[];
}

export interface RoketProjectile {
  kind: 'roket';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rangeLeft: number;
  stats: FireworkStats;
  trailTimer: number;
}

export interface MortarProjectile {
  kind: 'mortar';
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  x: number;
  y: number;
  z: number;
  elapsed: number;
  flightTime: number;
  radius: number;
  stats: FireworkStats;
  trailTimer: number;
}

export interface TopacProjectile {
  kind: 'topac';
  state: 'rolling' | 'spinning';
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  speed: number;
  decel: number;
  radius: number;
  spinTimer: number;
  tickTimer: number;
  spinAngle: number;
  stats: FireworkStats;
  trailTimer: number;
}

export interface BoomerangProjectile {
  kind: 'bumerang';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  elapsed: number;
  outTime: number;
  returning: boolean;
  spinAngle: number;
  hitCooldowns: Map<object, number>;
  stats: FireworkStats;
  trailTimer: number;
}

export type Projectile =
  | RoketProjectile
  | MortarProjectile
  | TopacProjectile
  | BoomerangProjectile;

export interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  knockback: number;
  color: string;
}

export interface DelayedExplosion {
  x: number;
  y: number;
  radius: number;
  damage: number;
  colorPart: ColorPartDef;
  colorBonus: number;
  timer: number;
  maxTimer: number;
}

export interface ExplosionEffect {
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface LightningBolt {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SpawnIndicator {
  typeId: EnemyTypeId;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
}

export interface HealPickup {
  x: number;
  y: number;
  life: number;
  phase: number;
}

export type DoorBonusKind = 'gift' | 'workbench' | 'heal' | 'boss';

export type PassiveId = 'kizak' | 'kivilcim' | 'eldiven';

export interface RoomDoor {
  x: number;
  y: number;
  side: 'top' | 'left' | 'right';
  radius: number;
  title: string;
  bonusLabel: string;
  bonus: DoorBonusKind;
  accent: string;
}

export interface GiftBox {
  x: number;
  y: number;
  radius: number;
  partId: AnyPartId;
  isUpgrade: boolean;
  opened: boolean;
  openDelay: number;
  pulse: number;
}

export type RewardCardKind = 'new_part' | 'upgrade_part' | 'heal' | 'cooler' | 'passive';

export interface RewardCard {
  kind: RewardCardKind;
  partId?: AnyPartId;
  passiveId?: PassiveId;
  slot?: SlotType;
  title: string;
  subtitle: string;
  desc: string;
  accent: string;
}

export interface DamageNumber {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  big?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  prevX?: number;
  prevY?: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
  color: string;
  gravity: number;
  streak?: boolean;
  twinkle?: boolean;
}

export interface DashGhost {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

export interface CameraState {
  x: number;
  y: number;
  viewW: number;
  viewH: number;
  portrait: boolean;
  dpr: number;
  scale: number;
  shakeMag: number;
  shakeTimer: number;
}

export interface InputState {
  keys: Record<string, boolean>;
  mouseX: number;
  mouseY: number;
  mouseDown: boolean;
  isTouchDevice: boolean;
  joyActive: boolean;
  joyOriginX: number;
  joyOriginY: number;
  joyCurX: number;
  joyCurY: number;
  joyMoveX: number;
  joyMoveY: number;
}

export interface SpawnerState {
  waveIndex: number;
  spawnQueue: EnemyTypeId[];
  spawnCooldown: number;
  waveBreakTimer: number;
  roomCleared: boolean;
  clearBannerTimer: number;
}

export type GameStateMode =
  | 'MENU'
  | 'KIT_SELECT'
  | 'WORKBENCH'
  | 'ROOM'
  | 'REWARD'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  drift: number;
  phase: number;
  alpha: number;
}

export interface VictoryShowState {
  timer: number;
  duration: number;
  burstTimer: number;
  finished: boolean;
}

export interface WorldState {
  mode: GameStateMode;
  time: number;
  runTime: number;
  roomIndex: number; // 1..5, 6=BOSS
  clockMinutes: number; // 0 -> 23:00, 50 -> 23:50, 60 -> 00:00
  kills: number;
  score: number;
  selectedKit: KitId;
  cosmetics: PlayerCosmetics;
  scores: ScoreRecord[];
  customizeOpen: boolean;
  leaderboardOpen: boolean;
  soundEnabled: boolean;
  noticeText: string;
  noticeTimer: number;
  tipsSeen: string[];
  activeTipText: string;
  activeTipTimer: number;
  dualUnlocked: boolean;
  dualActiveInRun: boolean;
  dualJustUnlocked: boolean;
  discoveredRecipes: RecipeId[];
  runDiscoveredRecipes: RecipeId[];
  stats: RunStats;
  recipeBookOpen: boolean;
  activeSlot: 0 | 1;
  workbenchSlot: 0 | 1;
  loadouts: [FireworkLoadout, FireworkLoadout];
  usedColors: ColorPartId[];
  usedBodies: BodyPartId[];
  menuFireworkTimer: number;
  victoryShow: VictoryShowState;
  player: Player;
  loadout: FireworkLoadout;
  ownedParts: AnyPartId[];
  partLevels: PartLevels;
  passives: Partial<Record<PassiveId, number>>;
  spawner: SpawnerState;
  giftBox: GiftBox | null;
  roomDoors: RoomDoor[];
  roomBannerTimer: number;
  transitionAlpha: number;
  rewardChoices: RewardCard[];
  projectiles: Projectile[];
  delayedExplosions: DelayedExplosion[];
  explosions: ExplosionEffect[];
  lightningBolts: LightningBolt[];
  enemies: Enemy[];
  enemyProjectiles: EnemyProjectile[];
  rainZones: RainZone[];
  iceZones: IceZone[];
  boss: BossState | null;
  spawns: SpawnIndicator[];
  pickups: HealPickup[];
  particles: Particle[];
  damageNumbers: DamageNumber[];
  dashGhosts: DashGhost[];
  stars: Star[];
  snowflakes: Snowflake[];
  camera: CameraState;
}
