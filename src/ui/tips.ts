import { CONFIG } from '../config';
import { TIPS, type TipId } from '../data/tips';
import { saveTipsSeen } from '../storage';
import type { WorldState } from '../types';

export function triggerTip(world: WorldState, tipId: TipId): void {
  if (world.tipsSeen.includes(tipId)) return;
  world.tipsSeen.push(tipId);
  saveTipsSeen(world.tipsSeen);
  world.activeTipText = TIPS[tipId];
  world.activeTipTimer = 4.2;
}

export function updateTips(world: WorldState, dt: number): void {
  if (world.activeTipTimer > 0) {
    world.activeTipTimer = Math.max(0, world.activeTipTimer - dt);
    if (world.activeTipTimer <= 0) {
      world.activeTipText = '';
    }
  }
}

export function drawActiveTip(ctx: CanvasRenderingContext2D, world: WorldState): void {
  if (world.activeTipTimer <= 0 || !world.activeTipText) return;

  const alpha =
    world.activeTipTimer < 0.5
      ? world.activeTipTimer / 0.5
      : world.activeTipTimer > 3.9
        ? (4.2 - world.activeTipTimer) / 0.3
        : 1;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = 'bold 14px monospace';
  const textW = ctx.measureText(world.activeTipText).width;
  const boxW = textW + 44;
  const boxH = 38;
  const bx = (CONFIG.WIDTH - boxW) / 2;
  const by = CONFIG.HEIGHT - 64;

  ctx.fillStyle = 'rgba(10, 14, 34, 0.92)';
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5d6';
  ctx.fillText(world.activeTipText, CONFIG.WIDTH / 2, by + boxH / 2 + 0.5);
  ctx.restore();
}
