import { CONFIG } from '../config';
import { computeFireworkStats } from '../systems/firework';
import { clamp } from '../systems/player';
import type { ElementSymbol, WorldState } from '../types';

export function drawElementSymbol(
  ctx: CanvasRenderingContext2D,
  symbol: ElementSymbol,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (symbol === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.85, 0, size * 0.55, size * 0.75);
    ctx.quadraticCurveTo(0, size * 1.05, -size * 0.55, size * 0.75);
    ctx.quadraticCurveTo(-size * 0.85, 0, 0, -size);
    ctx.fill();
  } else if (symbol === 'snow') {
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -size, Math.sin(a) * -size);
      ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
      ctx.stroke();
    }
  } else if (symbol === 'bolt') {
    ctx.beginPath();
    ctx.moveTo(size * 0.25, -size);
    ctx.lineTo(-size * 0.45, 0.05 * size);
    ctx.lineTo(size * 0.12, 0.05 * size);
    ctx.lineTo(-size * 0.25, size);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHUD(ctx: CanvasRenderingContext2D, world: WorldState): void {
  const p = world.player;
  const stats = computeFireworkStats(world.loadout, world.partLevels);

  const x = 22;
  const y = 20;
  const w = 220;
  const h = 18;

  ctx.save();

  // Can çubuğu
  ctx.fillStyle = 'rgba(8, 10, 24, 0.78)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  const hpRatio = clamp(p.hp / p.maxHp, 0, 1);
  ctx.fillStyle = hpRatio > 0.35 ? '#4ce08a' : '#ff4d5a';
  ctx.fillRect(x + 2, y + 2, (w - 4) * hpRatio, h - 4);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(`CAN ${Math.ceil(p.hp)} / ${p.maxHp}`, x + 8, y + h / 2 + 0.5);

  // Isı çubuğu (%80 üstü titrer)
  const heatRatio = clamp(p.heat / p.heatMax, 0, 1);
  const jitterX = heatRatio >= 0.8 ? (Math.random() - 0.5) * 4 : 0;
  const jitterY = heatRatio >= 0.8 ? (Math.random() - 0.5) * 3 : 0;
  const hy = y + h + 8;
  const hh = 14;

  ctx.fillStyle = 'rgba(8, 10, 24, 0.78)';
  ctx.strokeStyle = heatRatio >= 0.8 ? '#ff4444' : 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(x + jitterX, hy + jitterY, w, hh);
  ctx.strokeRect(x + jitterX, hy + jitterY, w, hh);

  const gCol = Math.round(212 * (1 - heatRatio));
  const bCol = Math.round(71 * (1 - heatRatio));
  ctx.fillStyle =
    p.overheatLockTimer > 0 ? '#ff2e2e' : `rgb(255, ${gCol}, ${bCol})`;
  ctx.fillRect(x + 2 + jitterX, hy + 2 + jitterY, (w - 4) * heatRatio, hh - 4);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  const heatLabel =
    p.overheatLockTimer > 0
      ? `KAZA! (${p.overheatLockTimer.toFixed(1)}s)`
      : `ISI ${Math.round(p.heat)} / ${p.heatMax}`;
  ctx.fillText(heatLabel, x + 8 + jitterX, hy + hh / 2 + 0.5 + jitterY);

  // Dash göstergesi
  const dy = hy + hh + 8;
  const dashReady = p.dashCooldown <= 0;
  const dashRatio = dashReady ? 1 : 1 - p.dashCooldown / CONFIG.DASH_COOLDOWN;
  ctx.fillStyle = 'rgba(8, 10, 24, 0.75)';
  ctx.fillRect(x, dy, 120, 8);
  ctx.fillStyle = dashReady ? '#ffd27d' : '#6c7a9c';
  ctx.fillRect(x + 1, dy + 1, 118 * dashRatio, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '11px monospace';
  ctx.fillText(dashReady ? 'ATILMA [BOŞLUK]' : 'ATILMA...', x + 128, dy + 4);

  // Sol alt: Aktif fişek kartı (STAGE2_TEMP 1-4 değiştirme)
  const cx = 22;
  const cy = CONFIG.HEIGHT - 96;
  const cw = 365;
  const ch = 76;
  ctx.fillStyle = 'rgba(8, 10, 24, 0.82)';
  ctx.strokeStyle = stats.color.hex;
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx, cy, cw, ch);
  ctx.strokeRect(cx, cy, cw, ch);

  drawElementSymbol(ctx, stats.color.symbol, cx + 22, cy + 24, 9, stats.color.hex);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `[1] ${stats.body.name}  [2] ${stats.powder.name}  [3] ${stats.fuse.name}  [4] ${stats.color.name}`,
    cx + 40,
    cy + 24,
  );

  ctx.fillStyle = 'rgba(220, 232, 255, 0.8)';
  ctx.font = '12px monospace';
  ctx.fillText(
    `Hasar:${Math.round(stats.damage)}  Hız:${stats.fireRate.toFixed(1)}/s  Isı:+${stats.heatPerShot}  Yarıçap:${Math.round(stats.radius)}`,
    cx + 14,
    cy + 54,
  );

  // Üst orta: Saat
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('23:00', CONFIG.WIDTH / 2, 28);

  // Sağ üst: Öldürülen Gölgecik sayısı
  ctx.textAlign = 'right';
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#e6ecff';
  ctx.fillText(`GÖLGECİK: ${world.kills}`, CONFIG.WIDTH - 22, 28);

  if (world.noticeTimer > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#ffe082';
    ctx.fillText(world.noticeText, CONFIG.WIDTH / 2, 68);
  }

  ctx.textAlign = 'right';
  ctx.font = '12px monospace';
  ctx.fillStyle = 'rgba(220, 230, 255, 0.55)';
  ctx.fillText(
    '1-4: Parça Değiştir (Test)  ·  WASD + Fare + Boşluk',
    CONFIG.WIDTH - 22,
    CONFIG.HEIGHT - 16,
  );

  ctx.restore();
}

export function drawDeadOverlay(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 5, 14, 0.72)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5768';
  ctx.font = 'bold 52px monospace';
  ctx.fillText('KARANLIK KAZANDI', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 42);

  ctx.fillStyle = '#e6ecff';
  ctx.font = '20px monospace';
  ctx.fillText(
    `Yok Edilen Gölgecik: ${world.kills}`,
    CONFIG.WIDTH / 2,
    CONFIG.HEIGHT / 2 + 10,
  );

  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(
    'Yeniden başlamak için [BOŞLUK], [R] veya Tıkla',
    CONFIG.WIDTH / 2,
    CONFIG.HEIGHT / 2 + 64,
  );
  ctx.restore();
}
