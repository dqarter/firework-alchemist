import { CONFIG } from '../config';
import { ROOMS } from '../data/rooms';
import type { EnemyTypeId, SpawnerState, WorldState } from '../types';
import { queueEdgeSpawn, spawnEnemy } from './enemyAI';
import { spawnExplosionParticles } from './particles';

export function createSpawnerState(): SpawnerState {
  return {
    waveIndex: 0,
    spawnQueue: [],
    spawnCooldown: 0,
    waveBreakTimer: 0,
    roomCleared: false,
    clearBannerTimer: 0,
  };
}

function loadWaveQueue(roomNumber: number, waveIdx: number): EnemyTypeId[] {
  const room = ROOMS[roomNumber - 1];
  if (!room || waveIdx >= room.waves.length) return [];
  const list: EnemyTypeId[] = [];
  for (const entry of room.waves[waveIdx]) {
    for (let i = 0; i < entry.count; i++) {
      list.push(entry.type);
    }
  }
  // Karıştır
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

export function startRoomWaves(world: WorldState, roomNumber: number): void {
  world.spawner.waveIndex = 0;
  world.spawner.spawnQueue = loadWaveQueue(roomNumber, 0);
  world.spawner.spawnCooldown = 0.4;
  world.spawner.waveBreakTimer = 0;
  world.spawner.roomCleared = false;
  world.spawner.clearBannerTimer = 0;
}

export function updateRoomSpawner(
  world: WorldState,
  dt: number,
  onRoomCleared: () => void,
): void {
  const sp = world.spawner;

  // Uyarı halkaları -> düşman doğumu
  for (let i = world.spawns.length - 1; i >= 0; i--) {
    const s = world.spawns[i];
    s.timer -= dt;
    if (s.timer <= 0) {
      spawnEnemy(world, s.typeId, s.x, s.y);
      world.spawns.splice(i, 1);
    }
  }

  if (sp.clearBannerTimer > 0) {
    sp.clearBannerTimer = Math.max(0, sp.clearBannerTimer - dt);
  }

  if (sp.roomCleared) return;

  // Sıradaki düşmanı 0.3 - 0.5 sn arayla doğur
  if (sp.spawnQueue.length > 0) {
    sp.spawnCooldown -= dt;
    if (sp.spawnCooldown <= 0) {
      const next = sp.spawnQueue.pop();
      if (next) {
        queueEdgeSpawn(world, next);
      }
      sp.spawnCooldown = 0.3 + Math.random() * 0.2;
    }
    return;
  }

  // Hâlâ sahada veya doğmak üzere olan düşman var mı?
  if (world.enemies.length > 0 || world.spawns.length > 0) {
    return;
  }

  const room = ROOMS[world.roomIndex - 1];
  if (!room) return;

  // Sonraki dalga var mı?
  if (sp.waveIndex + 1 < room.waves.length) {
    if (sp.waveBreakTimer <= 0) {
      sp.waveBreakTimer = 1.5;
    } else {
      sp.waveBreakTimer -= dt;
      if (sp.waveBreakTimer <= 0) {
        sp.waveIndex += 1;
        sp.spawnQueue = loadWaveQueue(world.roomIndex, sp.waveIndex);
        sp.spawnCooldown = 0.2;
      }
    }
    return;
  }

  // Oda tamamen temizlendi!
  sp.roomCleared = true;
  sp.clearBannerTimer = 2.6;
  world.clockMinutes = Math.min(50, world.clockMinutes + 10);

  // Küçük havai fişek kutlaması (oyuncunun etrafında)
  const colors = ['#ff3b3b', '#3bc8ff', '#c23bff', '#ffd27d'];
  for (let i = 0; i < 4; i++) {
    const fx = world.player.x + (i - 1.5) * 180 + (Math.random() - 0.5) * 60;
    const fy = world.player.y - 110 + (Math.random() - 0.5) * 80;
    spawnExplosionParticles(world, fx, fy, colors[i % colors.length], 24, 1.0);
  }

  onRoomCleared();
}

export function getRoomWaveCount(roomNumber: number): number {
  const room = ROOMS[roomNumber - 1];
  return room ? room.waves.length : 1;
}

export function formatClock(clockMinutes: number): string {
  if (clockMinutes >= 60) return '00:00';
  const mins = Math.max(0, Math.min(59, Math.floor(clockMinutes)));
  return `23:${mins < 10 ? '0' : ''}${mins}`;
}

export const ARENA_CENTER = {
  x: CONFIG.WORLD_WIDTH / 2,
  y: CONFIG.WORLD_HEIGHT / 2,
};
