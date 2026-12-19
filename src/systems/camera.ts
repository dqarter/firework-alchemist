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
    scale: 1,
    shakeMag: 0,
    shakeTimer: 0,
  };
}

export function resizeCanvas(canvas: HTMLCanvasElement, camera: CameraState): void {
  const winW = window.innerWidth;
  const winH = window.innerHeight;
  const isPortrait = winH > winW;

  camera.portrait = isPortrait;
  camera.viewW = isPortrait ? PORTRAIT_W : CONFIG.WIDTH;
  camera.viewH = isPortrait ? PORTRAIT_H : CONFIG.HEIGHT;

  if (canvas.width !== camera.viewW || canvas.height !== camera.viewH) {
    canvas.width = camera.viewW;
    canvas.height = camera.viewH;
  }

  camera.scale = Math.min(winW / camera.viewW, winH / camera.viewH);
  canvas.style.width = `${Math.floor(camera.viewW * camera.scale)}px`;
  canvas.style.height = `${Math.floor(camera.viewH * camera.scale)}px`;
}

export function clientToLogical(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.width,
    y: ((clientY - rect.top) / rect.height) * canvas.height,
  };
}

// Portre (540x960) modda 1280x720 menü UI'larını dikey ortalayıp ölçeklemek için yardımcı
export function getUIScaleTransform(camera: CameraState): {
  scale: number;
  offsetX: number;
  offsetY: number;
} {
  if (!camera.portrait) {
    return { scale: 1, offsetX: 0, offsetY: 0 };
  }
  const scale = camera.viewW / CONFIG.WIDTH;
  const scaledH = CONFIG.HEIGHT * scale;
  return {
    scale,
    offsetX: 0,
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
