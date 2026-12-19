import type { FireworkLoadout, RecipeDef, RecipeId } from '../types';

export const RECIPES: readonly RecipeDef[] = [
  {
    id: 'buz_yagmuru',
    name: 'Buz Yağmuru',
    comboText: 'Mortar + Mavi',
    bonusText: 'Patlama yerinde 2 sn kalan buz alanı (düşmanları yavaşlatır).',
    matches: (l: FireworkLoadout) => l.body === 'mortar' && l.color === 'mavi',
  },
  {
    id: 'tesla_topaci',
    name: 'Tesla Topacı',
    comboText: 'Topaç + Mor',
    bonusText: 'Topaç dönerken her vuruşta güçlendirilmiş zincir şimşeği saçar.',
    matches: (l: FireworkLoadout) => l.body === 'topac' && l.color === 'mor',
  },
  {
    id: 'kaos_kivilcimi',
    name: 'Kaos Kıvılcımı',
    comboText: 'Ağır + Çift',
    bonusText: 'İkinci patlama yerine rastgele yönlere 5 küçük patlama (%40 hasar).',
    matches: (l: FireworkLoadout) => l.powder === 'agir' && l.fuse === 'cift',
  },
  {
    id: 'alev_halkasi',
    name: 'Alev Halkası',
    comboText: 'Hafif + Kırmızı + Kısa',
    bonusText: 'Yanan bir düşman ölünce çevresine yanma yayar.',
    matches: (l: FireworkLoadout) =>
      l.powder === 'hafif' && l.color === 'kirmizi' && l.fuse === 'kisa',
  },
];

export function findActiveRecipe(loadout: FireworkLoadout): RecipeDef | null {
  for (const r of RECIPES) {
    if (r.matches(loadout)) return r;
  }
  return null;
}

export function getRecipeById(id: RecipeId): RecipeDef | undefined {
  return RECIPES.find((r) => r.id === id);
}
