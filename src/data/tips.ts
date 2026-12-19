export type TipId =
  | 'room1_start'
  | 'heat_60'
  | 'first_accident'
  | 'first_wet'
  | 'first_gift'
  | 'first_workbench'
  | 'first_recipe'
  | 'boss_phase3';

export const TIPS: Record<TipId, string> = {
  room1_start: 'WASD: hareket · Fare: nişan · Sol tık: ateş · Boşluk: atıl',
  heat_60: "Fişeğin ısınıyor! Ateşi bırakırsan soğur, 100'de elinde patlar.",
  first_accident: 'Kaza! Isı çubuğunu takip et.',
  first_wet: 'Islandın! Fişeklerin 2 kat hızlı ısınır. Su damlalarından uzak dur.',
  first_gift: 'Yeni parça! Bir sonraki tezgâhta fişeğine takabilirsin.',
  first_workbench: 'Envanterden bir parçaya tıklayarak fişeğini yeniden kur.',
  first_recipe: 'Tarif keşfettin! Bazı parçalar birlikte gizli güçler açar.',
  boss_phase3: "Boss'un rengine uygun renk tozuyla vur: 2 kat hasar!",
};
