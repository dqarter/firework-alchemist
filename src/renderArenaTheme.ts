import { CONFIG } from './config';
import { getArenaTheme } from './data/arenas';
import {
  drawBrazier,
  drawCandyCane,
  drawDetailedSnowman,
  drawGrandPine,
  drawStoneWallWithWreaths,
  drawVictorianLantern,
} from './renderProps';
import { drawSnowGroundLayers } from './systems/snowGround';
import type { RoomDoor, WorldState } from './types';

function drawGiftPile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(2, 3, 12, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2979b5';
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-20, -10, 17, 15);
  ctx.strokeRect(-20, -10, 17, 15);
  ctx.fillStyle = '#ffd27d';
  ctx.fillRect(-13, -10, 3, 15);

  ctx.fillStyle = '#d93848';
  ctx.fillRect(-3, -16, 20, 20);
  ctx.strokeRect(-3, -16, 20, 20);
  ctx.fillStyle = '#ffe082';
  ctx.fillRect(5.5, -16, 3.5, 20);
  ctx.fillRect(-3, -8, 20, 3.5);
  ctx.restore();
}

function drawFestoonRow(
  ctx: CanvasRenderingContext2D,
  y: number,
  sag: number,
  time: number,
): void {
  const bulbs = ['#ff4d6d', '#ffd27d', '#3bc8ff', '#c23bff', '#5cff8d'];
  const W = CONFIG.WORLD_WIDTH;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(40, y);
  ctx.quadraticCurveTo(W / 2, y + sag, W - 40, y);
  ctx.stroke();

  for (let i = 1; i <= 25; i++) {
    const t = i / 26;
    const bx = 40 + (W - 80) * t;
    const by = y + 4 * sag * t * (1 - t);
    const col = bulbs[i % bulbs.length];
    const pulse = 0.55 + 0.45 * Math.sin(time * 4 + i * 0.9);
    ctx.fillStyle = col;
    ctx.globalAlpha = pulse * 0.92;
    ctx.beginPath();
    ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawArenaWorld(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
): void {
  const W = CONFIG.WORLD_WIDTH;
  const H = CONFIG.WORLD_HEIGHT;

  // 1. Etkileşimli karlı zemin + ayak izleri + patlama kar erimesi + taş parke
  drawSnowGroundLayers(ctx, world.roomIndex);

  ctx.save();

  // 2. Karlı taş duvar, buz sarkıtları, yılbaşı çelenkleri ve renkli süs ışıkları
  drawStoneWallWithWreaths(ctx, world.time);
  drawFestoonRow(ctx, 44, 38, world.time);

  // Alt kenar sınır & Işıklı Cadde alt festoon
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 46, W - 40, H - 66);
  if (world.roomIndex === 4) {
    drawFestoonRow(ctx, H - 24, -36, world.time + 1.5);
  }

  // 3. Zengin Yeni Yıl Harita Objeleri: Dev Süslü Çamlar, Kardan Adamlar, Ateş Çukurları, Fenerler, Şeker Bastonları
  const pines: [number, number, number][] = [
    [110, 185, 1.15],
    [W - 110, 185, 1.15],
    [115, H - 55, 1.2],
    [W - 115, H - 55, 1.2],
    [105, H / 2, 1.05],
    [W - 105, H / 2, 1.05],
  ];
  for (let i = 0; i < pines.length; i++) {
    const [px, py, sc] = pines[i];
    drawGrandPine(ctx, px, py, sc, world.time, i * 3 + world.roomIndex);
  }

  if (world.roomIndex <= 5) {
    // İki yanda sıcak yanan yılbaşı ateş çukurları (karı eriten!)
    drawBrazier(ctx, W / 2 - 360, H / 2, world.time);
    drawBrazier(ctx, W / 2 + 360, H / 2, world.time + 1.3);

    // Detaylı 3 katmanlı kardan adamlar ve hediye yığınları
    drawDetailedSnowman(ctx, 225, 225, world.time);
    drawDetailedSnowman(ctx, W - 225, H - 115, world.time + 2);
    drawGiftPile(ctx, 190, H - 72);
    drawGiftPile(ctx, W - 200, 200);

    // Üst kapı bölgesinin iki yanında dev şeker bastonları
    drawCandyCane(ctx, W / 2 - 330, 118, 1);
    drawCandyCane(ctx, W / 2 + 330, 118, -1);
  }

  // Viktorya tarzı karlı sokak fenerleri
  const lanterns: [number, number][] = [
    [360, 145],
    [W - 360, 145],
    [360, H - 90],
    [W - 360, H - 90],
  ];
  for (const [lx, ly] of lanterns) {
    drawVictorianLantern(ctx, lx, ly, world.time);
  }

  ctx.restore();
}

export function drawRoomDoors(
  ctx: CanvasRenderingContext2D,
  doors: RoomDoor[],
  time: number,
): void {
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    const pulse = 0.7 + 0.3 * Math.sin(time * 5 + i);

    ctx.save();
    ctx.translate(d.x, d.y);

    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 88);
    glow.addColorStop(0, d.accent);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.36 * pulse;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 3D taş kemerli Hades kapısı
    ctx.fillStyle = 'rgba(10, 12, 28, 0.94)';
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -10, 38, Math.PI, 0);
    ctx.lineTo(38, 26);
    ctx.lineTo(-38, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = d.accent;
    ctx.globalAlpha = 0.3 * pulse;
    ctx.beginPath();
    ctx.arc(0, -10, 26, Math.PI, 0);
    ctx.lineTo(26, 24);
    ctx.lineTo(-26, 24);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(d.title, 0, 48);

    ctx.fillStyle = d.accent;
    ctx.font = 'bold 11px monospace';
    ctx.fillText(d.bonusLabel, 0, 66);

    ctx.restore();
  }
}

export function drawRoomBanner(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
): void {
  if (world.roomBannerTimer <= 0) return;
  const theme = getArenaTheme(world.roomIndex);
  const alpha = Math.min(1, world.roomBannerTimer / 0.5);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(5, 7, 18, 0.72)';
  ctx.fillRect(CONFIG.WIDTH / 2 - 260, 120, 520, 74);
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(CONFIG.WIDTH / 2 - 260, 120, 520, 74);

  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 24px monospace';
  const prefix = world.roomIndex > 5 ? 'BOSS' : `ODA ${world.roomIndex}`;
  ctx.fillText(`${prefix} · ${theme.name}`, CONFIG.WIDTH / 2, 146);

  ctx.fillStyle = 'rgba(220, 232, 255, 0.85)';
  ctx.font = '13px monospace';
  ctx.fillText(theme.subtitle, CONFIG.WIDTH / 2, 174);
  ctx.restore();
}
