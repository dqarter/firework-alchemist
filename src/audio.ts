// Web Audio API ile Yeni Yıl Müziği ve Silah/Elemente Özel Doğal SFX Sentezi

import type { BodyPartId, ColorPartId } from './types';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let soundEnabled = true;

let musicTimer: number | null = null;
let musicStep = 0;
let musicMode: 'calm' | 'combat' | 'boss' = 'calm';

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
  if (!enabled) stopMusicLoop();
  else if (audioCtx) startMusicLoop();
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
    const len = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    // Pink-ish yumuşatılmış gürültü (daha doğal, daha az cızırtılı)
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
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
  hg.gain.setValueAtTime(vol * 0.24, now);
  hg.gain.exponentialRampToValueAtTime(0.0005, now + dur * 0.42);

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
    const vol = musicMode === 'calm' ? 0.036 : musicMode === 'boss' ? 0.046 : 0.038;
    playBellNote(ctx, note, vol, musicMode === 'boss' ? 0.26 : 0.46, now);
  }

  if (musicStep % 4 === 0) {
    const bassFreq =
      musicMode === 'boss'
        ? BASS_NOTES[(musicStep / 4) % BASS_NOTES.length] * 0.85
        : BASS_NOTES[(musicStep / 4) % BASS_NOTES.length];
    const bOsc = ctx.createOscillator();
    bOsc.type = 'triangle';
    bOsc.frequency.setValueAtTime(bassFreq, now);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.038, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    bOsc.connect(bg);
    bg.connect(ctx.destination);
    bOsc.start(now);
    bOsc.stop(now + 0.68);
  }

  if (musicMode !== 'calm' && musicStep % 2 === 1 && noiseBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.018, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);
    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.065);
  }

  musicStep += 1;
}

function startMusicLoop(): void {
  if (musicTimer !== null || !soundEnabled) return;
  musicTimer = window.setInterval(tickMusic, 280);
}

function stopMusicLoop(): void {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}

// Gövdeye özel doğal ateş sesi: Roket (fışkırma+ıslık), Mortar (tok havan "THOOMP"), Topaç (dönen vızıltı)
export function playShoot(body: BodyPartId = 'roket'): void {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const now = ctx.currentTime;
  const pitchJitter = 0.94 + Math.random() * 0.12;

  if (body === 'mortar') {
    // Ağır havan topu "THOOMP!" — derin tüp basıncı + tok vuruş
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.19);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.28, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(750, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 0.16);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now, Math.random() * 0.5, 0.2);
  } else if (body === 'topac') {
    // Topaç fırlatma — şıkırtılı dönen çark vızıltısı
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(780 * pitchJitter, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(460 * pitchJitter, now + 0.18);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.12, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.Q.value = 3.5;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.09, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now, Math.random() * 0.5, 0.15);
  } else {
    // Roket — başlangıç barut pufu + yükselen yumuşak havai fişek ıslığı
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(180 * pitchJitter, now);
    thump.frequency.exponentialRampToValueAtTime(65, now + 0.06);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.11, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    thump.connect(tg);
    tg.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.07);

    const whistle = ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(580 * pitchJitter, now);
    whistle.frequency.exponentialRampToValueAtTime(1720 * pitchJitter, now + 0.13);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.045, now);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    whistle.connect(wg);
    wg.connect(ctx.destination);
    whistle.start(now);
    whistle.stop(now + 0.15);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.13);
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.13, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now, Math.random() * 0.5, 0.16);
  }
}

// Elemente özel katmanlı havai fişek patlaması!
export function playExplosion(
  radius = 60,
  element: ColorPartId = 'kirmizi',
): void {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const now = ctx.currentTime;
  const scale = Math.max(0.72, Math.min(1.55, radius / 65));
  const jitter = 0.92 + Math.random() * 0.16;

  // 1. Sub-bass "BUM"
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime((140 / scale) * jitter, now);
  osc.frequency.exponentialRampToValueAtTime(28, now + 0.28 * scale);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.25, now);
  og.gain.exponentialRampToValueAtTime(0.001, now + 0.3 * scale);
  osc.connect(og);
  og.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.32 * scale);

  // 2. Doğal gürültü patlaması (pink noise lowpass)
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1850, now);
  lp.frequency.exponentialRampToValueAtTime(200, now + 0.25 * scale);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.2, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.27 * scale);
  src.connect(lp);
  lp.connect(ng);
  ng.connect(ctx.destination);
  src.start(now, Math.random() * 0.6, 0.3 * scale);

  // 3. Elemente özel imza ses katmanı
  if (element === 'mavi') {
    // Buz kristali kırılması (parlak harmonik tınlama)
    const freqs = [1567, 2093, 2637];
    for (let i = 0; i < freqs.length; i++) {
      playBellNote(ctx, freqs[i] * jitter, 0.045, 0.18, now + i * 0.025);
    }
  } else if (element === 'mor') {
    // Şimşek arkı çatırtısı (hızlı sawtooth zap)
    const zap = ctx.createOscillator();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(1100 * jitter, now);
    zap.frequency.exponentialRampToValueAtTime(190, now + 0.13);
    const zg = ctx.createGain();
    zg.gain.setValueAtTime(0.08, now);
    zg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    zap.connect(zg);
    zg.connect(ctx.destination);
    zap.start(now);
    zap.stop(now + 0.15);
  }

  // 4. Organik havai fişek çıtırtısı (crackle)
  for (let i = 0; i < 5; i++) {
    const delay = 0.05 + i * 0.042 + Math.random() * 0.035;
    const cSrc = ctx.createBufferSource();
    cSrc.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400 + Math.random() * 2600, now + delay);
    bp.Q.value = 4.2;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.055, now + delay);
    cg.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.035);
    cSrc.connect(bp);
    bp.connect(cg);
    cg.connect(ctx.destination);
    cSrc.start(now + delay, Math.random() * 0.8, 0.045);
  }
}

export function playDash(): void {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(600, now);
  bp.frequency.exponentialRampToValueAtTime(1600, now + 0.11);
  bp.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.11, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  src.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  src.start(now, Math.random() * 0.5, 0.15);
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
  gain.gain.setValueAtTime(0.26, now);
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
  src.start(now, 0, 0.46);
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
  playBellNote(ctx, 659.25, 0.09, 0.25, now);
  playBellNote(ctx, 783.99, 0.09, 0.28, now + 0.06);
  playBellNote(ctx, 1046.5, 0.1, 0.38, now + 0.12);
}

export function playMidnightBell(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playBellNote(ctx, 261.63, 0.2, 1.8, now);
  playBellNote(ctx, 523.25, 0.12, 1.4, now + 0.02);
  playBellNote(ctx, 783.99, 0.08, 1.0, now + 0.04);
}
