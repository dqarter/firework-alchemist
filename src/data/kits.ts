import type { KitDef } from '../types';

export const KITS: readonly KitDef[] = [
  {
    id: 'cirak',
    name: 'Çırak',
    recommended: true,
    desc: 'Dengeli, öğrenmesi kolay.',
    loadout: {
      body: 'roket',
      powder: 'standart',
      fuse: 'kisa',
      color: 'kirmizi',
    },
  },
  {
    id: 'topcu',
    name: 'Topçu',
    desc: 'Yavaş ama büyük alan hasarı. Mesafe önemli.',
    loadout: {
      body: 'mortar',
      powder: 'agir',
      fuse: 'uzun',
      color: 'mor',
    },
  },
  {
    id: 'topacci',
    name: 'Topaççı',
    desc: 'Düşmanı yavaşlatıp kontrol etme, yakın-orta mesafe.',
    loadout: {
      body: 'topac',
      powder: 'hafif',
      fuse: 'cift',
      color: 'mavi',
    },
  },
];
