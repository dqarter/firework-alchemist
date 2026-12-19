import type { RoomDef } from '../types';

// Bölüm 10: Odalar ve Dalgalar tablosu
export const ROOMS: readonly RoomDef[] = [
  {
    id: 1,
    waves: [
      [{ type: 'golgecik', count: 6 }],
      [{ type: 'golgecik', count: 8 }],
    ],
  },
  {
    id: 2,
    waves: [
      [{ type: 'golgecik', count: 8 }],
      [
        { type: 'golgecik', count: 4 },
        { type: 'su_damlasi', count: 3 },
      ],
      [{ type: 'su_damlasi', count: 6 }],
    ],
  },
  {
    id: 3,
    waves: [
      [
        { type: 'golgecik', count: 6 },
        { type: 'ruzgar_ruhu', count: 2 },
      ],
      [
        { type: 'su_damlasi', count: 4 },
        { type: 'ruzgar_ruhu', count: 3 },
      ],
      [{ type: 'golgecik', count: 12 }],
    ],
  },
  {
    id: 4,
    waves: [
      [
        { type: 'golgecik', count: 10 },
        { type: 'su_damlasi', count: 4 },
      ],
      [
        { type: 'ruzgar_ruhu', count: 5 },
        { type: 'su_damlasi', count: 4 },
      ],
      [
        { type: 'golgecik', count: 14 },
        { type: 'ruzgar_ruhu', count: 3 },
      ],
    ],
  },
  {
    id: 5,
    waves: [
      [
        { type: 'kara_bulut', count: 1 },
        { type: 'golgecik', count: 4 },
      ],
    ],
  },
];
