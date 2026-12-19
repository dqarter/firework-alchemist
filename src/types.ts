export type SlotType = 'body' | 'powder' | 'fuse' | 'color';

export type BodyPartId = 'roket' | 'mortar' | 'topac';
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
}

export type EnemyTypeId = 'golgecik';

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

export type Projectile = RoketProjectile | MortarProjectile | TopacProjectile;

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

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
  color: string;
  gravity: number;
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
  scale: number;
  shakeMag: number;
  shakeTimer: number;
}

export interface InputState {
  keys: Record<string, boolean>;
  mouseX: number;
  mouseY: number;
  mouseDown: boolean;
}

export type GamePhase = 'PLAYING' | 'DEAD';

export interface WorldState {
  phase: GamePhase;
  time: number;
  kills: number;
  spawnTimer: number;
  noticeText: string;
  noticeTimer: number;
  player: Player;
  loadout: FireworkLoadout;
  partLevels: PartLevels;
  projectiles: Projectile[];
  delayedExplosions: DelayedExplosion[];
  explosions: ExplosionEffect[];
  lightningBolts: LightningBolt[];
  enemies: Enemy[];
  enemyProjectiles: EnemyProjectile[];
  spawns: SpawnIndicator[];
  pickups: HealPickup[];
  particles: Particle[];
  dashGhosts: DashGhost[];
  stars: Star[];
  camera: CameraState;
}
