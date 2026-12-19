import type {
  BodyPartDef,
  BodyPartId,
  ColorPartDef,
  ColorPartId,
  FusePartDef,
  FusePartId,
  PowderPartDef,
  PowderPartId,
  SlotType,
} from '../types';

export const SLOT_ORDER: readonly SlotType[] = ['body', 'powder', 'fuse', 'color'];

export const SLOT_LABELS: Record<SlotType, string> = {
  body: 'GÖVDE',
  powder: 'BARUT',
  fuse: 'FİTİL',
  color: 'RENK',
};

export const BODY_PARTS: Record<BodyPartId, BodyPartDef> = {
  roket: {
    id: 'roket',
    slot: 'body',
    name: 'Roket',
    desc: 'Fareye düz gider, çarpınca patlar.',
    radiusMult: 1.0,
    fireRateMult: 1.0,
    rangeMult: 1.0,
  },
  mortar: {
    id: 'mortar',
    slot: 'body',
    name: 'Mortar',
    desc: 'Yay çizerek hedefe iner. Geniş alan, yavaş atış.',
    radiusMult: 1.4,
    fireRateMult: 0.7,
    rangeMult: 1.0,
  },
  topac: {
    id: 'topac',
    slot: 'body',
    name: 'Topaç',
    desc: 'Yuvarlanıp 1.5 sn döner, çevresine vurup patlar.',
    radiusMult: 1.0,
    fireRateMult: 1.0,
    rangeMult: 0.6,
  },
  yildiz_sacici: {
    id: 'yildiz_sacici',
    slot: 'body',
    name: 'Yıldız Saçıcı',
    desc: 'Tek atışta 3\'lü yelpaze fişek fırlatır. Yakında yıkıcı.',
    radiusMult: 0.78,
    fireRateMult: 0.9,
    rangeMult: 0.75,
  },
  bumerang: {
    id: 'bumerang',
    slot: 'body',
    name: 'Bumerang',
    desc: 'İleri uçup sana geri döner, yolundaki herkesi biçip patlar.',
    radiusMult: 1.1,
    fireRateMult: 0.85,
    rangeMult: 1.05,
  },
};

export const POWDER_PARTS: Record<PowderPartId, PowderPartDef> = {
  hafif: {
    id: 'hafif',
    slot: 'powder',
    name: 'Hafif',
    desc: 'Düşük hasar, çok hızlı atış, az ısı.',
    damageMult: 0.65,
    fireRateMult: 1.6,
    heat: 6,
  },
  standart: {
    id: 'standart',
    slot: 'powder',
    name: 'Standart',
    desc: 'Dengeli hasar, hız ve ısı.',
    damageMult: 1.0,
    fireRateMult: 1.0,
    heat: 10,
  },
  agir: {
    id: 'agir',
    slot: 'powder',
    name: 'Ağır',
    desc: 'Çok yüksek hasar, yavaş atış, yüksek ısı.',
    damageMult: 1.9,
    fireRateMult: 0.55,
    heat: 22,
  },
};

export const FUSE_PARTS: Record<FusePartId, FusePartDef> = {
  kisa: {
    id: 'kisa',
    slot: 'fuse',
    name: 'Kısa',
    desc: 'Çarpınca ya da varınca hemen patlar.',
    rangeMult: 1.0,
    radiusMult: 1.0,
    speedMult: 1.0,
  },
  uzun: {
    id: 'uzun',
    slot: 'fuse',
    name: 'Uzun',
    desc: 'Menzil ×1.5, yarıçap ×1.25, mermi hızı ×0.85.',
    rangeMult: 1.5,
    radiusMult: 1.25,
    speedMult: 0.85,
  },
  cift: {
    id: 'cift',
    slot: 'fuse',
    name: 'Çift',
    desc: '0.35 sn sonra aynı yerde ikinci patlama.',
    rangeMult: 1.0,
    radiusMult: 1.0,
    speedMult: 1.0,
  },
};

export const COLOR_PARTS: Record<ColorPartId, ColorPartDef> = {
  kirmizi: {
    id: 'kirmizi',
    slot: 'color',
    name: 'Kırmızı',
    hex: '#ff3b3b',
    symbol: 'flame',
    desc: 'Yanma: 2 sn boyunca ek hasar.',
  },
  mavi: {
    id: 'mavi',
    slot: 'color',
    name: 'Mavi',
    hex: '#3bc8ff',
    symbol: 'snow',
    desc: 'Donma: 1.5 sn düşman hızı ×0.45.',
  },
  mor: {
    id: 'mor',
    slot: 'color',
    name: 'Mor',
    hex: '#c23bff',
    symbol: 'bolt',
    desc: 'Zincir: 150 px içindeki en yakın düşmana şimşek.',
  },
};

export const BODY_IDS: readonly BodyPartId[] = [
  'roket',
  'mortar',
  'topac',
  'yildiz_sacici',
  'bumerang',
];
export const POWDER_IDS: readonly PowderPartId[] = ['hafif', 'standart', 'agir'];
export const FUSE_IDS: readonly FusePartId[] = ['kisa', 'uzun', 'cift'];
export const COLOR_IDS: readonly ColorPartId[] = ['kirmizi', 'mavi', 'mor'];

export const ALL_PART_IDS: readonly (
  | BodyPartId
  | PowderPartId
  | FusePartId
  | ColorPartId
)[] = [...BODY_IDS, ...POWDER_IDS, ...FUSE_IDS, ...COLOR_IDS];

export function getPartDef(
  id: BodyPartId | PowderPartId | FusePartId | ColorPartId,
): BodyPartDef | PowderPartDef | FusePartDef | ColorPartDef {
  if (id in BODY_PARTS) return BODY_PARTS[id as BodyPartId];
  if (id in POWDER_PARTS) return POWDER_PARTS[id as PowderPartId];
  if (id in FUSE_PARTS) return FUSE_PARTS[id as FusePartId];
  return COLOR_PARTS[id as ColorPartId];
}

export function formatLevelRoman(lvl: number): string {
  if (lvl >= 3) return 'III';
  if (lvl === 2) return 'II';
  return 'I';
}
