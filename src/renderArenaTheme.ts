import { CONFIG } from './config';
import { getArenaTheme } from './data/arenas';
import { drawDecoratedPine } from './renderEntities';
import type { RoomDoor, WorldState } from './types';

function drawSnowman(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  ctx.save();
  // Yer gölgesi
  ctx.fillStyle = 'rgba(2, 3, 12, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  // Alt ve üst kar topları
  ctx.fillStyle = '#e8f3ff';
  ctx.strokeStyle = '#9ec4e8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -4, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -23, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kırmızı atkı
  ctx.fillStyle = '#e53948';
  ctx.fillRect(-10, -15, 20, 4.5);
  ctx.fillRect(4, -13, 4.5, 11);

  // Gözler ve havuç burun
  ctx.fillStyle = '#181828';
  ctx.beginPath();
  ctx.arc(-3.5, -25, 1.5, 0, Math.PI * 2);
  ctx.arc(3.5, -25, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff7b29';
  ctx.beginPath();
  ctx.moveTo(0, -23);
  ctx.lineTo(10, -21.5);
  ctx.lineTo(0, -19.5);
  ctx.closePath();
  ctx.fill();

  // Silindir şapka
  const tilt = Math.sin(time * 2 + x) * 0.05;
  ctx.rotate(tilt);
  ctx.fillStyle = '#1e2236';
  ctx.fillRect(-12, -34, 24, 3.5);
  ctx.fillRect(-8, -46, 16, 12);
  ctx.fillStyle = '#ffd27d';
  ctx.fillRect(-8, -37, 16, 2.5);
  ctx.restore();
}

function drawWarmLantern(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const pulse = 0.88 + 0.12 * Math.sin(time * 6 + x);
  ctx.save();
  // Sıcak ışık halesi
  const g = ctx.createRadialGradient(x, y - 24, 4, x, y - 24, 105 * pulse);
  g.addColorStop(0, 'rgba(255, 208, 110, 0.34)');
  g.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - 24, 105 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Direk
  ctx.fillStyle = '#252c44';
  ctx.fillRect(x - 3, y - 34, 6, 36);
  ctx.fillStyle = '#ffd27d';
  ctx.beginPath();
  ctx.roundRect(x - 7, y - 42, 14, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.arc(x, y - 35, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGiftPile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(2, 3, 12, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Küçük mavi paket
  ctx.fillStyle = '#2979b5';
  ctx.fillRect(-18, -10, 16, 14);
  ctx.fillStyle = '#ffd27d';
  ctx.fillRect(-11, -10, 3, 14);

  // Kırmızı paket
  ctx.fillStyle = '#d93848';
  ctx.fillRect(-2, -14, 18, 18);
  ctx.fillStyle = '#ffe082';
  ctx.fillRect(6, -14, 3.5, 18);
  ctx.fillRect(-2, -7, 18, 3.5);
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
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(40, y);
  ctx.quadraticCurveTo(W / 2, y + sag, W - 40, y);
  ctx.stroke();

  for (let i = 1; i <= 23; i++) {
    const t = i / 24;
    const bx = 40 + (W - 80) * t;
    const by = y + 4 * sag * t * (1 - t);
    const col = bulbs[i % bulbs.length];
    const pulse = 0.55 + 0.45 * Math.sin(time * 4 + i * 0.9);
    ctx.fillStyle = col;
    ctx.globalAlpha = pulse * 0.9;
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawArenaWorld(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
): void {
  const theme = getArenaTheme(world.roomIndex);
  const W = CONFIG.WORLD_WIDTH;
  const H = CONFIG.WORLD_HEIGHT;
  const cx = W / 2;
  const cy = H / 2;

  ctx.save();

  // Zemin gradyanı (tüm geniş arena)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(0.55, theme.bgMid);
  bg.addColorStop(1, theme.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // İzometrik 2:1 elmas zemin döşemesi
  ctx.strokeStyle = theme.gridColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const step = 110;
  for (let x = -H * 2; x < W + H * 2; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x + H * 2, H);
    ctx.moveTo(x, 0);
    ctx.lineTo(x - H * 2, H);
  }
  ctx.stroke();

  // 2.5D karlı taş arena duvarları (üst korkuluk & yan/alt sınırlar)
  ctx.fillStyle = 'rgba(10, 14, 34, 0.82)';
  ctx.fillRect(0, 0, W, 42);
  ctx.fillStyle = 'rgba(225, 242, 255, 0.25)';
  ctx.fillRect(0, 38, W, 5);
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 42, W - 40, H - 62);

  // Üst kenar boyunca rengarenk Yeni Yıl süs ışıkları (her odada yılbaşı hissi!)
  drawFestoonRow(ctx, 42, 38, world.time);

  // Oda temasına özel büyük zemin desenleri
  if (world.roomIndex === 1) {
    // Karlı Yılbaşı Meydanı — altın meydan çemberi
    ctx.strokeStyle = 'rgba(255, 215, 130, 0.16)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 240, 150, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 150, 95, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (world.roomIndex === 2) {
    // Donmuş Buz Pisti
    ctx.fillStyle = 'rgba(80, 195, 255, 0.08)';
    ctx.strokeStyle = 'rgba(130, 225, 255, 0.24)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 560, 310, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (world.roomIndex === 4) {
    // Işıklı Cadde — alt kenarda da ikinci ışık dizisi
    drawFestoonRow(ctx, H - 24, -36, world.time + 1.5);
  } else if (world.roomIndex === 5) {
    // Saat Kulesi Terası — dev altın saat kadranı
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 340, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 290, cy + Math.sin(a) * 290);
      ctx.lineTo(cx + Math.cos(a) * 332, cy + Math.sin(a) * 332);
      ctx.stroke();
    }
    const minAng = (world.clockMinutes / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.25)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAng) * 250, cy + Math.sin(minAng) * 250);
    ctx.stroke();
  } else if (world.roomIndex === 6) {
    // Gece Yarısı Gökyüzü — kozmik ay halkası
    ctx.strokeStyle = 'rgba(194, 59, 255, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 380, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Geniş arenaya serpiştirilmiş Yeni Yıl dekorları (çam ağaçları, kardan adamlar, fenerler, hediye yığınları)
  const pines: [number, number, number][] = [
    [110, 165, 1.1],
    [W - 110, 165, 1.1],
    [115, H - 55, 1.15],
    [W - 115, H - 55, 1.15],
    [110, H / 2, 1.0],
    [W - 110, H / 2, 1.0],
  ];
  for (let i = 0; i < pines.length; i++) {
    const [px, py, sc] = pines[i];
    drawDecoratedPine(ctx, px, py, sc, world.time, i * 3 + world.roomIndex);
  }

  // Kardan adamlar & Hediye yığınları (Boss odası hariç)
  if (world.roomIndex <= 5) {
    drawSnowman(ctx, 210, 210, world.time);
    drawSnowman(ctx, W - 210, H - 110, world.time + 2);
    drawGiftPile(ctx, 185, H - 70);
    drawGiftPile(ctx, W - 195, 190);
  }

  // Sıcak yanan yılbaşı fenerleri
  const lanterns: [number, number][] = [
    [360, 145],
    [W - 360, 145],
    [360, H - 90],
    [W - 360, H - 90],
  ];
  for (const [lx, ly] of lanterns) {
    drawWarmLantern(ctx, lx, ly, world.time);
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

    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 84);
    glow.addColorStop(0, d.accent);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.35 * pulse;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 84, 0, Math.PI * 2);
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
    ctx.globalAlpha = 0.28 * pulse;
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
