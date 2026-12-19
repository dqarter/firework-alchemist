import type { TipId } from './data/tips';
import type { KitId, PlayerCosmetics, RecipeId, RunStats, ScoreRecord } from './types';

const KEYS = {
  LAST_KIT: 'hf_last_kit',
  SOUND: 'hf_sound',
  TIPS_SEEN: 'hf_tips_seen',
  DUAL_UNLOCKED: 'hf_dual_unlocked',
  RECIPES: 'hf_recipes',
  STATS: 'hf_stats',
  COSMETICS: 'hf_cosmetics',
  SCORES: 'hf_scores',
} as const;

export const DEFAULT_COSMETICS: PlayerCosmetics = {
  coatColor: '#c92a3b',
  hatStyle: 'santa',
  scarfColor: '#ff4d5a',
};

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

export function loadCosmetics(): PlayerCosmetics {
  const raw = safeGet(KEYS.COSMETICS);
  if (!raw) return { ...DEFAULT_COSMETICS };
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerCosmetics>;
    return {
      coatColor: typeof parsed.coatColor === 'string' ? parsed.coatColor : DEFAULT_COSMETICS.coatColor,
      hatStyle:
        parsed.hatStyle === 'santa' ||
        parsed.hatStyle === 'tophat' ||
        parsed.hatStyle === 'elf' ||
        parsed.hatStyle === 'crown'
          ? parsed.hatStyle
          : DEFAULT_COSMETICS.hatStyle,
      scarfColor: typeof parsed.scarfColor === 'string' ? parsed.scarfColor : DEFAULT_COSMETICS.scarfColor,
    };
  } catch {
    return { ...DEFAULT_COSMETICS };
  }
}

export function saveCosmetics(cosmetics: PlayerCosmetics): void {
  try {
    safeSet(KEYS.COSMETICS, JSON.stringify(cosmetics));
  } catch {
    // sessizce devam
  }
}

export function loadScores(): ScoreRecord[] {
  const raw = safeGet(KEYS.SCORES);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(0, 8) as ScoreRecord[];
    }
  } catch {
    // geçersiz JSON
  }
  return [];
}

export function saveScoreRecord(record: ScoreRecord): ScoreRecord[] {
  const list = loadScores();
  list.push(record);
  list.sort((a, b) => b.score - a.score);
  const top = list.slice(0, 8);
  try {
    safeSet(KEYS.SCORES, JSON.stringify(top));
  } catch {
    // sessizce devam
  }
  return top;
}
