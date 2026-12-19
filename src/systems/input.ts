import { CONFIG } from '../config';
import type { InputState } from '../types';
import { clientToLogical } from './camera';

export interface InputCallbacks {
  onKeyDown: (code: string, e: KeyboardEvent) => void;
  onMouseDown: (x: number, y: number) => void;
  onWheel?: (deltaY: number) => void;
}

export function createInput(): InputState {
  return {
    keys: Object.create(null) as Record<string, boolean>,
    mouseX: CONFIG.WIDTH / 2 + 120,
    mouseY: CONFIG.HEIGHT / 2,
    mouseDown: false,
  };
}

export function bindInput(
  canvas: HTMLCanvasElement,
  input: InputState,
  callbacks: InputCallbacks,
): void {
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    input.keys[e.code] = true;
    callbacks.onKeyDown(e.code, e);
  });

  window.addEventListener('keyup', (e: KeyboardEvent) => {
    input.keys[e.code] = false;
  });

  canvas.addEventListener('mousemove', (e: MouseEvent) => {
    const p = clientToLogical(canvas, e.clientX, e.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });

  canvas.addEventListener('mousedown', (e: MouseEvent) => {
    if (e.button !== 0) return;
    const p = clientToLogical(canvas, e.clientX, e.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    callbacks.onMouseDown(p.x, p.y);
  });

  window.addEventListener('mouseup', (e: MouseEvent) => {
    if (e.button === 0) input.mouseDown = false;
  });

  canvas.addEventListener(
    'wheel',
    (e: WheelEvent) => {
      if (callbacks.onWheel) {
        e.preventDefault();
        callbacks.onWheel(e.deltaY);
      }
    },
    { passive: false },
  );

  window.addEventListener('blur', () => {
    input.mouseDown = false;
    for (const k in input.keys) {
      input.keys[k] = false;
    }
  });
}

export function getMoveDir(input: InputState): { x: number; y: number; moving: boolean } {
  let mx = 0;
  let my = 0;
  if (input.keys['KeyW'] || input.keys['ArrowUp']) my -= 1;
  if (input.keys['KeyS'] || input.keys['ArrowDown']) my += 1;
  if (input.keys['KeyA'] || input.keys['ArrowLeft']) mx -= 1;
  if (input.keys['KeyD'] || input.keys['ArrowRight']) mx += 1;
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
  }
  return { x: mx, y: my, moving: len > 0 };
}
