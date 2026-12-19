import type { KitId } from './types';

const KEYS = {
  LAST_KIT: 'hf_last_kit',
  SOUND: 'hf_sound',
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
