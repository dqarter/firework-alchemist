import { CONFIG } from '../config';
import type { InputState } from '../types';
import { clientToLogical, getLogicalSize } from './camera';

export interface InputCallbacks {
  onKeyDown: (code: string, e: KeyboardEvent) => void;
  onMouseDown: (x: number, y: number) => void;
  onWheel?: (deltaY: number) => void;
  onTouchDash?: () => void;
  onTouchPause?: () => void;
  isGameplayActive?: () => boolean;
}

export function getTouchDashBtn(viewW: number, viewH: number): { x: number; y: number; r: number } {
  return { x: viewW - 84, y: viewH - 135, r: 44 };
}

export function getTouchPauseBtn(viewW: number): { x: number; y: number; r: number } {
  return { x: viewW - 36, y: 76, r: 22 };
}

export function createInput(): InputState {
  return {
    keys: Object.create(null) as Record<string, boolean>,
    mouseX: CONFIG.WIDTH / 2 + 120,
    mouseY: CONFIG.HEIGHT / 2,
    mouseDown: false,
    isTouchDevice: false,
    joyActive: false,
    joyOriginX: 150,
    joyOriginY: CONFIG.HEIGHT - 165,
    joyCurX: 150,
    joyCurY: CONFIG.HEIGHT - 165,
    joyMoveX: 0,
    joyMoveY: 0,
  };
}

export function bindInput(
  canvas: HTMLCanvasElement,
  input: InputState,
  callbacks: InputCallbacks,
): void {
  let moveTouchId: number | null = null;
  let aimTouchId: number | null = null;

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

  // Mobil Dokunmatik Kontroller (Sol yarı: Sanal Joystick, Sağ yarı: Nişan+Ateş, Butonlar: Dash & Duraklat)
  canvas.addEventListener(
    'touchstart',
    (e: TouchEvent) => {
      e.preventDefault();
      input.isTouchDevice = true;
      const playing = callbacks.isGameplayActive ? callbacks.isGameplayActive() : false;

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const p = clientToLogical(canvas, t.clientX, t.clientY);

        if (!playing) {
          input.mouseX = p.x;
          input.mouseY = p.y;
          callbacks.onMouseDown(p.x, p.y);
          continue;
        }

        const { w: logW, h: logH } = getLogicalSize(canvas);

        // Duraklat butonu
        const pauseBtn = getTouchPauseBtn(logW);
        if (Math.hypot(p.x - pauseBtn.x, p.y - pauseBtn.y) <= pauseBtn.r + 14) {
          callbacks.onTouchPause?.();
          continue;
        }

        // Atılma (Dash) butonu
        const dashBtn = getTouchDashBtn(logW, logH);
        if (Math.hypot(p.x - dashBtn.x, p.y - dashBtn.y) <= dashBtn.r + 16) {
          callbacks.onTouchDash?.();
          continue;
        }

        // Sol yarı → Hareket Joystick'i
        if (p.x < logW * 0.48 && moveTouchId === null) {
          moveTouchId = t.identifier;
          input.joyActive = true;
          input.joyOriginX = p.x;
          input.joyOriginY = p.y;
          input.joyCurX = p.x;
          input.joyCurY = p.y;
          input.joyMoveX = 0;
          input.joyMoveY = 0;
        } else if (aimTouchId === null) {
          // Sağ yarı → Nişan & Otomatik Ateş
          aimTouchId = t.identifier;
          input.mouseX = p.x;
          input.mouseY = p.y;
          input.mouseDown = true;
        }
      }
    },
    { passive: false },
  );

  canvas.addEventListener(
    'touchmove',
    (e: TouchEvent) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const p = clientToLogical(canvas, t.clientX, t.clientY);

        if (t.identifier === moveTouchId) {
          const maxR = 64;
          const dx = p.x - input.joyOriginX;
          const dy = p.y - input.joyOriginY;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            const clamped = Math.min(dist, maxR);
            input.joyCurX = input.joyOriginX + (dx / dist) * clamped;
            input.joyCurY = input.joyOriginY + (dy / dist) * clamped;
            input.joyMoveX = (dx / dist) * (clamped / maxR);
            input.joyMoveY = (dy / dist) * (clamped / maxR);
          } else {
            input.joyCurX = input.joyOriginX;
            input.joyCurY = input.joyOriginY;
            input.joyMoveX = 0;
            input.joyMoveY = 0;
          }
        } else if (t.identifier === aimTouchId) {
          input.mouseX = p.x;
          input.mouseY = p.y;
        }
      }
    },
    { passive: false },
  );

  const endTouch = (e: TouchEvent): void => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const id = e.changedTouches[i].identifier;
      if (id === moveTouchId) {
        moveTouchId = null;
        input.joyActive = false;
        input.joyMoveX = 0;
        input.joyMoveY = 0;
      } else if (id === aimTouchId) {
        aimTouchId = null;
        input.mouseDown = false;
      }
    }
  };
  canvas.addEventListener('touchend', endTouch, { passive: false });
  canvas.addEventListener('touchcancel', endTouch, { passive: false });

  window.addEventListener('blur', () => {
    input.mouseDown = false;
    input.joyActive = false;
    input.joyMoveX = 0;
    input.joyMoveY = 0;
    moveTouchId = null;
    aimTouchId = null;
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

  if (mx === 0 && my === 0 && input.joyActive) {
    const jLen = Math.hypot(input.joyMoveX, input.joyMoveY);
    if (jLen > 0.08) {
      return { x: input.joyMoveX, y: input.joyMoveY, moving: true };
    }
  }

  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
  }
  return { x: mx, y: my, moving: len > 0 };
}
