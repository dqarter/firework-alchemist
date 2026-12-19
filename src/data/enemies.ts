import type { EnemyDef, EnemyTypeId } from '../types';

export const ENEMIES: Record<EnemyTypeId, EnemyDef> = {
  golgecik: {
    id: 'golgecik',
    name: 'Gölgecik',
    hp: 30,
    speed: 140,
    radius: 15,
    contactDamage: 8,
    color: '#2b163d',
    stroke: '#6b3fa0',
    eyeColor: '#e8c4ff',
  },
};
