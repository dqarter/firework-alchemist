import { CONFIG } from '../config';
import type { CameraState } from '../types';

export function createCamera(): CameraState {
  return {
    x: (CONFIG.WORLD_WIDTH - CONFIG.WIDTH) / 2,
    y: (CONFIG.WORLD_HEIGHT - CONFIG.HEIGHT) / 2,
    scale: 1,
    shakeMag: 0,
    shakeTimer: 0,
  };
}

export function resizeCanvas(canvas: HTMLCanvasElement, camera: CameraState): void {
  const winW = window.innerWidth;
  const winH = window.innerHeight;
  camera.scale = Math.min(winW / CONFIG.WIDTH, winH / CONFIG.HEIGHT);
  canvas.style.width = `${Math.floor(CONFIG.WIDTH * camera.scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.HEIGHT * camera.scale)}px`;
}

export function clientToLogical(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CONFIG.WIDTH,
    y: ((clientY - rect.top) / rect.height) * CONFIG.HEIGHT,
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
  const maxX = Math.max(0, CONFIG.WORLD_WIDTH - CONFIG.WIDTH);
  const maxY = Math.max(0, CONFIG.WORLD_HEIGHT - CONFIG.HEIGHT);
  camera.x = Math.max(0, Math.min(maxX, targetX - CONFIG.WIDTH / 2));
  camera.y = Math.max(0, Math.min(maxY, targetY - CONFIG.HEIGHT / 2));
}

export function followCamera(
  camera: CameraState,
  targetX: number,
  targetY: number,
  dt: number,
): void {
  const maxX = Math.max(0, CONFIG.WORLD_WIDTH - CONFIG.WIDTH);
  const maxY = Math.max(0, CONFIG.WORLD_HEIGHT - CONFIG.HEIGHT);
  const desiredX = Math.max(0, Math.min(maxX, targetX - CONFIG.WIDTH / 2));
  const desiredY = Math.max(0, Math.min(maxY, targetY - CONFIG.HEIGHT / 2));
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
