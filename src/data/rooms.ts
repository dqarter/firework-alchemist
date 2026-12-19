import type { RoomDef } from '../types';

// 5 Oda + Çeşitlendirilmiş Yeni Yıl Mob Dalgaları
export const ROOMS: readonly RoomDef[] = [
  {
    id: 1,
    waves: [
      [{ type: 'golgecik', count: 6 }],
      [
        { type: 'golgecik', count: 6 },
        { type: 'tuzak_hediye', count: 2 },
      ],
    ],
  },
  {
    id: 2,
    waves: [
      [
        { type: 'golgecik', count: 6 },
        { type: 'su_damlasi', count: 3 },
      ],
      [
        { type: 'su_damlasi', count: 4 },
        { type: 'seker_muhafiz', count: 2 },
      ],
      [
        { type: 'tuzak_hediye', count: 4 },
        { type: 'su_damlasi', count: 4 },
      ],
    ],
  },
  {
    id: 3,
    waves: [
      [
        { type: 'golgecik', count: 5 },
        { type: 'ruzgar_ruhu', count: 2 },
        { type: 'can_hayaleti', count: 2 },
      ],
      [
        { type: 'seker_muhafiz', count: 2 },
        { type: 'ruzgar_ruhu', count: 3 },
        { type: 'tuzak_hediye', count: 3 },
      ],
      [
        { type: 'golgecik', count: 8 },
        { type: 'can_hayaleti', count: 3 },
      ],
    ],
  },
  {
    id: 4,
    waves: [
      [
        { type: 'seker_muhafiz', count: 3 },
        { type: 'su_damlasi', count: 4 },
        { type: 'tuzak_hediye', count: 4 },
      ],
      [
        { type: 'ruzgar_ruhu', count: 4 },
        { type: 'can_hayaleti', count: 4 },
        { type: 'su_damlasi', count: 3 },
      ],
      [
        { type: 'golgecik', count: 10 },
        { type: 'seker_muhafiz', count: 2 },
        { type: 'ruzgar_ruhu', count: 3 },
      ],
    ],
  },
  {
    id: 5,
    waves: [
      [
        { type: 'kara_bulut', count: 1 },
        { type: 'golgecik', count: 3 },
        { type: 'can_hayaleti', count: 2 },
      ],
    ],
  },
];
