// Web Audio API ile kodla sentezlenen ses efektleri (dosya yok — Bölüm 15)

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let soundEnabled = true;

export function setAudioEnabled(enabled: boolean): void {
  soundEnabled = enabled;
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
  return audioCtx;
}

export function playShoot(): void {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, now);
  filter.frequency.exponentialRampToValueAtTime(2600, now + 0.1);
  filter.Q.value = 1.8;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.12);
}

export function playExplosion(radius = 60): void {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const now = ctx.currentTime;
  const scale = Math.max(0.7, Math.min(1.6, radius / 65));

  // Düşük frekanslı "bum"
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(135 / scale, now);
  osc.frequency.exponentialRampToValueAtTime(34, now + 0.22 * scale);

  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.22, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24 * scale);

  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.25 * scale);

  // Gürültü patlaması
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(240, now + 0.2 * scale);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.16, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22 * scale);

  src.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.23 * scale);
}

export function playAccident(): void {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(110, now);
  osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);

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
  filter.frequency.setValueAtTime(1800, now);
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
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

export function playSwap(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.setValueAtTime(680, now + 0.04);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

export function playPickup(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(523, now);
  osc.frequency.setValueAtTime(784, now + 0.07);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.19);
}
