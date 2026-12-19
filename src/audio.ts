// Web Audio API ile Yeni Yıl Müziği ve Gerçekçi Havai Fişek Ses Sentezi

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let soundEnabled = true;

// Arka plan müziği zamanlayıcısı
let musicTimer: number | null = null;
let musicStep = 0;
let musicMode: 'calm' | 'combat' | 'boss' = 'calm';

// Sıcak kış / yılbaşı çan melodisi (F Majör / D Minör pentatonik-kış dizisi, Hz)
const CALM_MELODY: readonly (number | null)[] = [
  523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, null,
  587.33, 698.46, 880.0, 698.46, 783.99, 659.25, 523.25, null,
  659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33, null,
  523.25, 587.33, 659.25, 783.99, 659.25, null, 523.25, null,
];

const BOSS_MELODY: readonly (number | null)[] = [
  440.0, 523.25, 659.25, 523.25, 622.25, 587.33, 523.25, 440.0,
  392.0, 493.88, 587.33, 493.88, 523.25, 440.0, 392.0, null,
];

const BASS_NOTES: readonly number[] = [
  130.81, 130.81, 174.61, 174.61, 146.83, 146.83, 196.0, 196.0,
];

export function setAudioEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  if (!enabled) {
    stopMusicLoop();
  } else if (audioCtx) {
    startMusicLoop();
  }
}

export function setMusicMode(mode: 'calm' | 'combat' | 'boss'): void {
  musicMode = mode;
}

function ensureContext(): AudioContext | null {
  if (!soundEnabled) return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  if (!noiseBuffer && audioCtx) {
    const len = audioCtx.sampleRate;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
  }
  startMusicLoop();
  return audioCtx;
}

function playBellNote(
  ctx: AudioContext,
  freq: number,
  vol: number,
  dur: number,
  now: number,
): void {
  const osc = ctx.createOscillator();
  const harm = ctx.createOscillator();
  osc.type = 'sine';
  harm.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  harm.frequency.setValueAtTime(freq * 2, now);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(vol, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

  const hg = ctx.createGain();
  hg.gain.setValueAtTime(vol * 0.28, now);
  hg.gain.exponentialRampToValueAtTime(0.0005, now + dur * 0.45);

  osc.connect(g);
  harm.connect(hg);
  hg.connect(g);
  g.connect(ctx.destination);

  osc.start(now);
  harm.start(now);
  osc.stop(now + dur + 0.02);
  harm.stop(now + dur + 0.02);
}

function tickMusic(): void {
  if (!soundEnabled || !audioCtx || audioCtx.state !== 'running') return;
  const ctx = audioCtx;
  const now = ctx.currentTime;

  const melody = musicMode === 'boss' ? BOSS_MELODY : CALM_MELODY;
  const note = melody[musicStep % melody.length];
  if (note !== null) {
    const vol = musicMode === 'calm' ? 0.042 : musicMode === 'boss' ? 0.052 : 0.045;
    playBellNote(ctx, note, vol, musicMode === 'boss' ? 0.28 : 0.48, now);
  }

  // Her 4 adımda bir sıcak bas & hafif sleigh-bell çıngırağı
  if (musicStep % 4 === 0) {
    const bassFreq =
      musicMode === 'boss'
        ? BASS_NOTES[(musicStep / 4) % BASS_NOTES.length] * 0.85
        : BASS_NOTES[(musicStep / 4) % BASS_NOTES.length];
    const bOsc = ctx.createOscillator();
    bOsc.type = 'triangle';
    bOsc.frequency.setValueAtTime(bassFreq, now);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.045, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    bOsc.connect(bg);
    bg.connect(ctx.destination);
    bOsc.start(now);
    bOsc.stop(now + 0.68);
  }

  // Savaşta/Boss'ta her 2 adımda bir minik yılbaşı çıngırağı (sleigh bell)
  if (musicMode !== 'calm' && musicStep % 2 === 1 && noiseBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6500, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.022, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.06);
    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.07);
  }

  musicStep += 1;
}

function startMusicLoop(): void {
  if (musicTimer !== null || !soundEnabled) return;
  musicTimer = window.setInterval(() => {
    tickMusic();
  }, 280);
}

function stopMusicLoop(): void {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function playShoot(): void {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const now = ctx.currentTime;

  // Havai fişek fırlatma ıslığı ("fiiiiyuuv")
  const whistle = ctx.createOscillator();
  whistle.type = 'sine';
  whistle.frequency.setValueAtTime(520, now);
  whistle.frequency.exponentialRampToValueAtTime(1650, now + 0.12);
  const wg = ctx.createGain();
  wg.gain.setValueAtTime(0.055, now);
  wg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  whistle.connect(wg);
  wg.connect(ctx.destination);
  whistle.start(now);
  whistle.stop(now + 0.14);

  // Barut fışkırması
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100, now);
  filter.frequency.exponentialRampToValueAtTime(3200, now + 0.11);
  filter.Q.value = 1.6;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.13);
}

export function playExplosion(radius = 60): void {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const now = ctx.currentTime;
  const scale = Math.max(0.7, Math.min(1.6, radius / 65));

  // 1. Derin "BUM"
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145 / scale, now);
  osc.frequency.exponentialRampToValueAtTime(32, now + 0.25 * scale);
  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.24, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27 * scale);
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28 * scale);

  // 2. Patlama gürültüsü
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1700, now);
  filter.frequency.exponentialRampToValueAtTime(220, now + 0.22 * scale);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.17, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24 * scale);
  src.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.25 * scale);

  // 3. Havai fişek çıtırtısı (crackle/sparkle — 4 kısa yüksek frekanslı çıt)
  for (let i = 0; i < 4; i++) {
    const delay = 0.05 + i * 0.045 + Math.random() * 0.03;
    const cSrc = ctx.createBufferSource();
    cSrc.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3600 + Math.random() * 2400, now + delay);
    bp.Q.value = 4;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.06, now + delay);
    cg.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.035);
    cSrc.connect(bp);
    bp.connect(cg);
    cg.connect(ctx.destination);
    cSrc.start(now + delay);
    cSrc.stop(now + delay + 0.04);
  }
}

export function playAccident(): void {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(115, now);
  osc.frequency.exponentialRampToValueAtTime(26, now + 0.45);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.5);

  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1900, now);
  filter.frequency.exponentialRampToValueAtTime(160, now + 0.42);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.24, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
  src.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.46);
}

export function playClick(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  playBellNote(ctx, 880, 0.08, 0.12, ctx.currentTime);
}

export function playSwap(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playBellNote(ctx, 523.25, 0.07, 0.09, now);
  playBellNote(ctx, 783.99, 0.07, 0.11, now + 0.045);
}

export function playPickup(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Parlak yılbaşı çanı akoru
  playBellNote(ctx, 659.25, 0.09, 0.25, now);
  playBellNote(ctx, 783.99, 0.09, 0.28, now + 0.06);
  playBellNote(ctx, 1046.5, 0.1, 0.38, now + 0.12);
}

export function playMidnightBell(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Gece yarısı 00:00 büyük saat kulesi çanı ("DONG!")
  playBellNote(ctx, 261.63, 0.2, 1.8, now);
  playBellNote(ctx, 523.25, 0.12, 1.4, now + 0.02);
  playBellNote(ctx, 783.99, 0.08, 1.0, now + 0.04);
}
