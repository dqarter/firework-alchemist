import { CONFIG } from '../config';
import type { CameraState } from '../types';

export const PORTRAIT_W = 540;
export const PORTRAIT_H = 960;

export function createCamera(): CameraState {
  return {
    x: (CONFIG.WORLD_WIDTH - CONFIG.WIDTH) / 2,
    y: (CONFIG.WORLD_HEIGHT - CONFIG.HEIGHT) / 2,
    viewW: CONFIG.WIDTH,
    viewH: CONFIG.HEIGHT,
    portrait: false,
    dpr: 1,
    scale: 1,
    shakeMag: 0,
    shakeTimer: 0,
  };
}

export function getLogicalSize(canvas: HTMLCanvasElement): { w: number; h: number } {
  const w = Number(canvas.dataset.viewW) || canvas.width || CONFIG.WIDTH;
  const h = Number(canvas.dataset.viewH) || canvas.height || CONFIG.HEIGHT;
  return { w, h };
}

export function resizeCanvas(canvas: HTMLCanvasElement, camera: CameraState): void {
  const winW = window.innerWidth;
  const winH = window.innerHeight;
  const isPortrait = winH > winW;

  // Yüksek çözünürlüklü (HiDPI / Retina) keskin çizim
  const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 3);

  camera.portrait = isPortrait;
  camera.dpr = dpr;

  if (isPortrait) {
    // Mobil ekrana tam sığdır (üst/alt siyah şerit olmadan tam ekran)
    camera.viewW = PORTRAIT_W;
    camera.viewH = Math.max(760, Math.min(1320, Math.round(PORTRAIT_W * (winH / winW))));
    camera.scale = winW / camera.viewW;
  } else {
    // Masaüstü / yatay tarayıcıda da sağ/sol veya üst/alt siyah boşluk olmadan tam ekran doldur
    const targetAspect = CONFIG.WIDTH / CONFIG.HEIGHT;
    const winAspect = winW / Math.max(1, winH);
    if (winAspect >= targetAspect) {
      camera.viewH = CONFIG.HEIGHT;
      camera.viewW = Math.min(CONFIG.WORLD_WIDTH, Math.round(CONFIG.HEIGHT * winAspect));
    } else {
      camera.viewW = CONFIG.WIDTH;
      camera.viewH = Math.min(CONFIG.WORLD_HEIGHT, Math.round(CONFIG.WIDTH / winAspect));
    }
    camera.scale = winW / camera.viewW;
  }

  canvas.style.width = `${winW}px`;
  canvas.style.height = `${winH}px`;

  canvas.dataset.viewW = String(camera.viewW);
  canvas.dataset.viewH = String(camera.viewH);

  const bufW = Math.round(camera.viewW * dpr);
  const bufH = Math.round(camera.viewH * dpr);
  if (canvas.width !== bufW || canvas.height !== bufH) {
    canvas.width = bufW;
    canvas.height = bufH;
  }
}

export function clientToLogical(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const { w, h } = getLogicalSize(canvas);
  return {
    x: ((clientX - rect.left) / rect.width) * w,
    y: ((clientY - rect.top) / rect.height) * h,
  };
}

// Herhangi bir ekran oranında 1280x720 menü/tezgâh UI'larını ortalayıp ölçeklemek için yardımcı
export function getUIScaleTransform(camera: CameraState): {
  scale: number;
  offsetX: number;
  offsetY: number;
} {
  const scale = Math.min(camera.viewW / CONFIG.WIDTH, camera.viewH / CONFIG.HEIGHT);
  const scaledW = CONFIG.WIDTH * scale;
  const scaledH = CONFIG.HEIGHT * scale;
  return {
    scale,
    offsetX: (camera.viewW - scaledW) / 2,
    offsetY: (camera.viewH - scaledH) / 2,
  };
}

export function screenToUI(
  camera: CameraState,
  sx: number,
  sy: number,
): { x: number; y: number } {
  const tr = getUIScaleTransform(camera);
  return {
    x: (sx - tr.offsetX) / tr.scale,
    y: (sy - tr.offsetY) / tr.scale,
  };
}

export function addShake(camera: CameraState, mag: number, duration = 0.16): void {
  if (mag >= camera.shakeMag) {
    camera.shakeMag = mag;
    camera.shakeTimer = Math.max(camera.shakeTimer, duration);
  }
}

export function snapCameraTo(
  camera: CameraState,
  targetX: number,
  targetY: number,
): void {
  const maxX = Math.max(0, CONFIG.WORLD_WIDTH - camera.viewW);
  const maxY = Math.max(0, CONFIG.WORLD_HEIGHT - camera.viewH);
  camera.x = Math.max(0, Math.min(maxX, targetX - camera.viewW / 2));
  camera.y = Math.max(0, Math.min(maxY, targetY - camera.viewH / 2));
}

export function followCamera(
  camera: CameraState,
  targetX: number,
  targetY: number,
  dt: number,
): void {
  const maxX = Math.max(0, CONFIG.WORLD_WIDTH - camera.viewW);
  const maxY = Math.max(0, CONFIG.WORLD_HEIGHT - camera.viewH);
  const desiredX = Math.max(0, Math.min(maxX, targetX - camera.viewW / 2));
  const desiredY = Math.max(0, Math.min(maxY, targetY - camera.viewH / 2));
  const lerp = 1 - Math.exp(-7.5 * dt);
  camera.x += (desiredX - camera.x) * lerp;
  camera.y += (desiredY - camera.y) * lerp;
}

export function updateCamera(camera: CameraState, dt: number): void {
  if (camera.shakeTimer > 0) {
    camera.shakeTimer = Math.max(0, camera.shakeTimer - dt);
    if (camera.shakeTimer <= 0) {
      camera.shakeMag = 0;
    }
  }
}
