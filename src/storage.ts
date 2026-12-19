import type { TipId } from './data/tips';
import type { KitId, RecipeId, RunStats } from './types';

const KEYS = {
  LAST_KIT: 'hf_last_kit',
  SOUND: 'hf_sound',
  TIPS_SEEN: 'hf_tips_seen',
  DUAL_UNLOCKED: 'hf_dual_unlocked',
  RECIPES: 'hf_recipes',
  STATS: 'hf_stats',
} as const;

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // localStorage erişilemezse sessizce devam et
  }
}

export function loadLastKit(): KitId {
  const raw = safeGet(KEYS.LAST_KIT);
  if (raw === 'cirak' || raw === 'topcu' || raw === 'topacci') {
    return raw;
  }
  return 'cirak';
}

export function saveLastKit(kitId: KitId): void {
  safeSet(KEYS.LAST_KIT, kitId);
}

export function loadSoundEnabled(): boolean {
  const raw = safeGet(KEYS.SOUND);
  if (raw === '0') return false;
  return true;
}

export function saveSoundEnabled(enabled: boolean): void {
  safeSet(KEYS.SOUND, enabled ? '1' : '0');
}

export function loadTipsSeen(): TipId[] {
  const raw = safeGet(KEYS.TIPS_SEEN);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is TipId => typeof x === 'string') as TipId[];
    }
  } catch {
    // geçersiz JSON
  }
  return [];
}

export function saveTipsSeen(tips: readonly string[]): void {
  try {
    safeSet(KEYS.TIPS_SEEN, JSON.stringify(tips));
  } catch {
    // sessizce devam
  }
}

export function resetTipsSeen(): void {
  saveTipsSeen([]);
}

export function loadDualUnlocked(): boolean {
  return safeGet(KEYS.DUAL_UNLOCKED) === '1';
}

export function saveDualUnlocked(unlocked: boolean): void {
  safeSet(KEYS.DUAL_UNLOCKED, unlocked ? '1' : '0');
}

export function loadDiscoveredRecipes(): RecipeId[] {
  const raw = safeGet(KEYS.RECIPES);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is RecipeId => typeof x === 'string');
    }
  } catch {
    // geçersiz JSON
  }
  return [];
}

export function saveDiscoveredRecipes(recipes: readonly RecipeId[]): void {
  try {
    safeSet(KEYS.RECIPES, JSON.stringify(recipes));
  } catch {
    // sessizce devam
  }
}

export function loadStats(): RunStats {
  const raw = safeGet(KEYS.STATS);
  if (!raw) return { runs: 0, wins: 0, bestRoom: 0 };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Partial<RunStats>;
      return {
        runs: typeof obj.runs === 'number' ? obj.runs : 0,
        wins: typeof obj.wins === 'number' ? obj.wins : 0,
        bestRoom: typeof obj.bestRoom === 'number' ? obj.bestRoom : 0,
      };
    }
  } catch {
    // geçersiz JSON
  }
  return { runs: 0, wins: 0, bestRoom: 0 };
}

export function saveStats(stats: RunStats): void {
  try {
    safeSet(KEYS.STATS, JSON.stringify(stats));
  } catch {
    // sessizce devam
  }
}
