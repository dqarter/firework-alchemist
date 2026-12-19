export interface ArenaTheme {
  readonly roomIndex: number;
  readonly name: string;
  readonly subtitle: string;
  readonly bgTop: string;
  readonly bgMid: string;
  readonly bgBot: string;
  readonly gridColor: string;
  readonly accent: string;
  readonly snowSpeedMult: number;
  readonly snowWind: number;
}

export const ARENA_THEMES: readonly ArenaTheme[] = [
  {
    roomIndex: 1,
    name: 'KARLI MEYDAN',
    subtitle: 'Yılbaşı fenerleri altında ilk nöbet',
    bgTop: '#050714',
    bgMid: '#0c1230',
    bgBot: '#151c42',
    gridColor: 'rgba(255, 220, 150, 0.05)',
    accent: '#ffd27d',
    snowSpeedMult: 1.0,
    snowWind: 10,
  },
  {
    roomIndex: 2,
    name: 'DONMUŞ HAVUZ',
    subtitle: 'Buz tutmuş meydan, kaygan ve serin',
    bgTop: '#040a16',
    bgMid: '#081b33',
    bgBot: '#0f2d4d',
    gridColor: 'rgba(110, 220, 255, 0.065)',
    accent: '#5ce1ff',
    snowSpeedMult: 1.15,
    snowWind: -14,
  },
  {
    roomIndex: 3,
    name: 'RÜZGÂRLI ÇATILAR',
    subtitle: 'Kar fırtınasında şehrin üstü',
    bgTop: '#070814',
    bgMid: '#13162d',
    bgBot: '#1e2240',
    gridColor: 'rgba(205, 220, 255, 0.055)',
    accent: '#cfd8eb',
    snowSpeedMult: 1.75,
    snowWind: 95,
  },
  {
    roomIndex: 4,
    name: 'IŞIKLI CADDE',
    subtitle: 'Süs ışıkları altında büyük akın',
    bgTop: '#090616',
    bgMid: '#181033',
    bgBot: '#241545',
    gridColor: 'rgba(255, 160, 200, 0.05)',
    accent: '#ff7b9c',
    snowSpeedMult: 1.1,
    snowWind: -8,
  },
  {
    roomIndex: 5,
    name: 'SAAT KULESİ TERASI',
    subtitle: 'Gece yarısına son 10 dakika',
    bgTop: '#080612',
    bgMid: '#151128',
    bgBot: '#231b3d',
    gridColor: 'rgba(255, 210, 125, 0.06)',
    accent: '#ffae52',
    snowSpeedMult: 1.25,
    snowWind: 22,
  },
  {
    roomIndex: 6,
    name: 'GECE YARISI GÖKYÜZÜ',
    subtitle: 'Ebedi Gece ile son yüzleşme',
    bgTop: '#03030c',
    bgMid: '#0d0724',
    bgBot: '#1a0b38',
    gridColor: 'rgba(180, 120, 255, 0.05)',
    accent: '#c23bff',
    snowSpeedMult: 0.85,
    snowWind: 0,
  },
];

export function getArenaTheme(roomIndex: number): ArenaTheme {
  const idx = Math.max(0, Math.min(ARENA_THEMES.length - 1, roomIndex - 1));
  return ARENA_THEMES[idx];
}
