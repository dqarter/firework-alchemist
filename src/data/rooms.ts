import type { RoomDef } from '../types';

// Aşama 3: 5 oda, şimdilik yalnızca Gölgecik ile (Aşama 4'te yeni düşmanlar eklenecek)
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
      [{ type: 'golgecik', count: 7 }],
      [{ type: 'golgecik', count: 6 }],
    ],
  },
  {
    id: 3,
    waves: [
      [{ type: 'golgecik', count: 8 }],
      [{ type: 'golgecik', count: 7 }],
      [{ type: 'golgecik', count: 12 }],
    ],
  },
  {
    id: 4,
    waves: [
      [{ type: 'golgecik', count: 14 }],
      [{ type: 'golgecik', count: 9 }],
      [{ type: 'golgecik', count: 17 }],
    ],
  },
  {
    id: 5,
    waves: [
      [{ type: 'golgecik', count: 10 }],
    ],
  },
];
