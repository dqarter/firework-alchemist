import { CONFIG } from './config';
import { getArenaTheme } from './data/arenas';
import {
  drawBrazier,
  drawCandyCane,
  drawChimney,
  drawClockGear,
  drawDetailedSnowman,
  drawGrandPine,
  drawIceCrystalPillar,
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

  // 1. Etkileşimli karlı zemin (yalnızca kamera görüş alanı çizilir!)
  drawSnowGroundLayers(
    ctx,
    world.roomIndex,
    world.camera.x,
    world.camera.y,
    world.camera.viewW,
    world.camera.viewH,
  );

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

  // 3. Her odaya ÖZGÜN Yeni Yıl alt-tema dekorları (map geçişi net hissedilsin!)
  if (world.roomIndex === 1) {
    // ODA 1: Karlı Yılbaşı Meydanı — Dev çam ağaçları, kardan adamlar, ateş çukurları & fenerler
    drawGrandPine(ctx, 110, 190, 1.2, world.time, 1);
    drawGrandPine(ctx, W - 110, 190, 1.2, world.time, 2);
    drawGrandPine(ctx, 115, H - 55, 1.25, world.time, 3);
    drawGrandPine(ctx, W - 115, H - 55, 1.25, world.time, 4);
    drawBrazier(ctx, W / 2 - 360, H / 2, world.time);
    drawBrazier(ctx, W / 2 + 360, H / 2, world.time + 1.3);
    drawDetailedSnowman(ctx, 230, 235, world.time);
    drawDetailedSnowman(ctx, W - 230, H - 115, world.time + 2);
    drawGiftPile(ctx, 190, H - 72);
    drawGiftPile(ctx, W - 200, 200);
    drawVictorianLantern(ctx, 360, 145, world.time);
    drawVictorianLantern(ctx, W - 360, 145, world.time);
  } else if (world.roomIndex === 2) {
    // ODA 2: Donmuş Buz Pisti — Parlayan buz kristali sütunları, buzlu kardan adamlar & donmuş kenarlar
    const crystals: [number, number, number][] = [
      [115, 190, 1.25],
      [W - 115, 190, 1.25],
      [115, H - 70, 1.3],
      [W - 115, H - 70, 1.3],
      [105, H / 2, 1.1],
      [W - 105, H / 2, 1.1],
      [W / 2 - 440, 160, 0.95],
      [W / 2 + 440, 160, 0.95],
    ];
    for (const [cx, cy, sc] of crystals) {
      drawIceCrystalPillar(ctx, cx, cy, sc, world.time);
    }
    drawDetailedSnowman(ctx, 250, H - 105, world.time);
    drawDetailedSnowman(ctx, W - 250, 225, world.time + 1.5);
  } else if (world.roomIndex === 3) {
    // ODA 3: Karlı Çatı Katları — Dumanı tüten kırmızı tuğla bacalar, çatı kenarları & kar tipisi
    const chimneys: [number, number][] = [
      [130, 175],
      [W - 130, 175],
      [130, H - 90],
      [W - 130, H - 90],
      [W / 2 - 420, H / 2 - 40],
      [W / 2 + 420, H / 2 + 40],
    ];
    for (const [bx, by] of chimneys) {
      drawChimney(ctx, bx, by, world.time);
    }
    drawVictorianLantern(ctx, 280, 140, world.time);
    drawVictorianLantern(ctx, W - 280, H - 85, world.time);
  } else if (world.roomIndex === 4) {
    // ODA 4: Süs Işıklı Yılbaşı Caddesi — Çapraz 3 sıra renkli festoon, dev şeker bastonları & hediye yığınları
    drawFestoonRow(ctx, H / 2 - 140, 52, world.time + 0.7);
    drawFestoonRow(ctx, H / 2 + 160, 48, world.time + 2.1);
    const canes: [number, number, number][] = [
      [140, 180, 1],
      [W - 140, 180, -1],
      [140, H - 80, 1],
      [W - 140, H - 80, -1],
      [W / 2 - 360, 140, 1],
      [W / 2 + 360, 140, -1],
    ];
    for (const [cx, cy, fl] of canes) {
      drawCandyCane(ctx, cx, cy, fl);
    }
    drawGiftPile(ctx, 210, 200);
    drawGiftPile(ctx, W - 210, 200);
    drawGiftPile(ctx, 210, H - 85);
    drawGiftPile(ctx, W - 210, H - 85);
    drawVictorianLantern(ctx, 340, 145, world.time);
    drawVictorianLantern(ctx, W - 340, 145, world.time);
    drawVictorianLantern(ctx, 340, H - 90, world.time);
    drawVictorianLantern(ctx, W - 340, H - 90, world.time);
  } else if (world.roomIndex === 5) {
    // ODA 5: Büyük Saat Kulesi Terası — Dönen dev altın dişli çarklar & 4 köşe ateş çukuru
    drawClockGear(ctx, W / 2 - 380, H / 2 - 220, 120, world.time * 0.35);
    drawClockGear(ctx, W / 2 + 380, H / 2 + 220, 130, -world.time * 0.3);
    drawClockGear(ctx, W / 2 + 390, H / 2 - 210, 85, world.time * 0.5);
    drawBrazier(ctx, 260, 200, world.time);
    drawBrazier(ctx, W - 260, 200, world.time + 1);
    drawBrazier(ctx, 260, H - 120, world.time + 2);
    drawBrazier(ctx, W - 260, H - 120, world.time + 3);
    drawGrandPine(ctx, 110, H / 2, 1.15, world.time, 5);
    drawGrandPine(ctx, W - 110, H / 2, 1.15, world.time, 6);
  } else {
    // ODA 6 (BOSS): Gece Yarısı Çan Kulesi Zirvesi — Kozmik saat dişlileri & parlak fenerler
    drawClockGear(ctx, W / 2, H / 2, 260, world.time * 0.12);
    drawClockGear(ctx, W / 2 - 460, 260, 110, -world.time * 0.25);
    drawClockGear(ctx, W / 2 + 460, 260, 110, world.time * 0.25);
    drawBrazier(ctx, 220, H - 140, world.time);
    drawBrazier(ctx, W - 220, H - 140, world.time + 1.5);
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
    const pulse = 0.72 + 0.28 * Math.sin(time * 5 + i);

    ctx.save();
    ctx.translate(d.x, d.y);

    // Parlak portal halesi
    const glow = ctx.createRadialGradient(0, -6, 10, 0, -6, 98);
    glow.addColorStop(0, d.accent);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.4 * pulse;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -6, 98, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Karlı taş kapı sütunları & kemer (Yeni Yıl kapısı asseti)
    ctx.fillStyle = '#1c2238';
    ctx.strokeStyle = '#8fa4cc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -14, 46, Math.PI, 0);
    ctx.lineTo(46, 30);
    ctx.lineTo(-46, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Kemer üstünde kalın kar şapkası
    ctx.strokeStyle = '#e6f3ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -14, 47, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // İç parlayan portal açıklığı
    ctx.fillStyle = '#070a18';
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -12, 32, Math.PI, 0);
    ctx.lineTo(32, 28);
    ctx.lineTo(-32, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = d.accent;
    ctx.globalAlpha = 0.34 * pulse;
    ctx.beginPath();
    ctx.arc(0, -12, 27, Math.PI, 0);
    ctx.lineTo(27, 26);
    ctx.lineTo(-27, 26);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Kemer tepesinde kırmızı fiyonklu yeşil Yılbaşı Çelengi
    ctx.strokeStyle = '#18543d';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, -56, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(0, -67, 4, 0, Math.PI * 2);
    ctx.fill();

    // İki yanda yanan yılbaşı meşaleleri
    for (const sx of [-42, 42]) {
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.arc(sx, -2, 4.5 + Math.sin(time * 12 + sx) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Kapı ortasında ödül türü ikonu
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    const icon =
      d.bonus === 'gift' ? '🎁' : d.bonus === 'workbench' ? '⚒' : d.bonus === 'heal' ? '♥' : '★';
    ctx.fillText(icon, 0, 2);

    // Kapı etiketi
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
  const vw = world.camera.viewW;
  const compact = world.camera.portrait;
  const bw = Math.min(520, vw - 28);
  const bx = vw / 2 - bw / 2;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const by = compact ? 186 : 120;

  ctx.fillStyle = 'rgba(5, 7, 18, 0.72)';
  ctx.fillRect(bx, by, bw, 74);
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx, by, bw, 74);

  ctx.fillStyle = theme.accent;
  ctx.font = compact ? 'bold 18px monospace' : 'bold 24px monospace';
  const prefix = world.roomIndex > 5 ? 'BOSS' : `ODA ${world.roomIndex}`;
  ctx.fillText(`${prefix} · ${theme.name}`, vw / 2, by + 26);

  ctx.fillStyle = 'rgba(220, 232, 255, 0.85)';
  ctx.font = compact ? '11px monospace' : '13px monospace';
  ctx.fillText(theme.subtitle, vw / 2, by + 54);
  ctx.restore();
}
