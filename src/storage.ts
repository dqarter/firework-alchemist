import type { TipId } from './data/tips';
import type { KitId } from './types';

const KEYS = {
  LAST_KIT: 'hf_last_kit',
  SOUND: 'hf_sound',
  TIPS_SEEN: 'hf_tips_seen',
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
