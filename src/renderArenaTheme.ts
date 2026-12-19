import { CONFIG } from './config';
import { getArenaTheme } from './data/arenas';
import { drawDecoratedPine } from './renderEntities';
import type { RoomDoor, WorldState } from './types';

export function drawArenaThemeDetails(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
): void {
  const room = world.roomIndex;
  const cx = CONFIG.WIDTH / 2;
  const cy = CONFIG.HEIGHT / 2;

  ctx.save();

  if (room === 1) {
    // Oda 1: Karlı Meydan — ortada ışıklı meydan madalyonu, 4 köşede süslü çam ağaçları & fenerler
    ctx.strokeStyle = 'rgba(255, 215, 130, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 140, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 90, 0, Math.PI * 2);
    ctx.stroke();

    drawDecoratedPine(ctx, 76, 135, 0.9, world.time, 1);
    drawDecoratedPine(ctx, CONFIG.WIDTH - 76, 135, 0.9, world.time, 2);
    drawDecoratedPine(ctx, 76, CONFIG.HEIGHT - 22, 0.95, world.time, 3);
    drawDecoratedPine(ctx, CONFIG.WIDTH - 76, CONFIG.HEIGHT - 22, 0.95, world.time, 4);

    const lanterns: [number, number][] = [
      [110, 110],
      [CONFIG.WIDTH - 110, 110],
      [110, CONFIG.HEIGHT - 110],
      [CONFIG.WIDTH - 110, CONFIG.HEIGHT - 110],
    ];
    for (const [lx, ly] of lanterns) {
      const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 78);
      g.addColorStop(0, 'rgba(255, 210, 115, 0.28)');
      g.addColorStop(1, 'rgba(255, 210, 115, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, 78, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.arc(lx, ly, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (room === 2) {
    // Oda 2: Donmuş Havuz — buz plakaları ve çatlaklar
    ctx.fillStyle = 'rgba(80, 195, 255, 0.06)';
    ctx.strokeStyle = 'rgba(130, 225, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 380, 210, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(180, 240, 255, 0.12)';
    ctx.lineWidth = 1.5;
    const cracks: [number, number, number, number][] = [
      [cx - 260, cy - 80, cx - 90, cy - 20],
      [cx - 90, cy - 20, cx - 30, cy + 75],
      [cx + 120, cy - 110, cx + 210, cy + 10],
      [cx + 210, cy + 10, cx + 140, cy + 120],
    ];
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of cracks) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
  } else if (room === 3) {
    // Oda 3: Rüzgârlı Çatılar — çatı kenarı çerçevesi ve köşe bacaları
    ctx.strokeStyle = 'rgba(205, 220, 255, 0.16)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, CONFIG.WIDTH - 72, CONFIG.HEIGHT - 72);

    ctx.fillStyle = 'rgba(15, 18, 36, 0.72)';
    ctx.strokeStyle = 'rgba(180, 195, 230, 0.25)';
    ctx.lineWidth = 2;
    const chimneys: [number, number][] = [
      [54, 54],
      [CONFIG.WIDTH - 102, 54],
      [54, CONFIG.HEIGHT - 102],
      [CONFIG.WIDTH - 102, CONFIG.HEIGHT - 102],
    ];
    for (const [bx, by] of chimneys) {
      ctx.fillRect(bx, by, 48, 48);
      ctx.strokeRect(bx, by, 48, 48);
    }
  } else if (room === 4) {
    // Oda 4: Işıklı Cadde — üst ve alt kenardan sarkan renkli yılbaşı festoon ışıkları
    const bulbs = ['#ff4d6d', '#ffd27d', '#3bc8ff', '#c23bff', '#5cff8d'];
    const drawGarland = (gy: number, sag: number): void => {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(40, gy);
      ctx.quadraticCurveTo(cx, gy + sag, CONFIG.WIDTH - 40, gy);
      ctx.stroke();

      for (let i = 1; i <= 15; i++) {
        const t = i / 16;
        const bx = 40 + (CONFIG.WIDTH - 80) * t;
        const by = gy + 4 * sag * t * (1 - t);
        const col = bulbs[i % bulbs.length];
        const pulse = 0.55 + 0.45 * Math.sin(world.time * 4 + i * 0.9);
        ctx.fillStyle = col;
        ctx.globalAlpha = pulse * 0.85;
        ctx.beginPath();
        ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    drawGarland(18, 32);
    drawGarland(CONFIG.HEIGHT - 18, -28);
  } else if (room === 5) {
    // Oda 5: Saat Kulesi Terası — zeminde dev saat kadranı
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 215, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 200, cy + Math.sin(a) * 200);
      ctx.lineTo(cx + Math.cos(a) * 232, cy + Math.sin(a) * 232);
      ctx.stroke();
    }

    // Akrep & yelkovan
    const minAng = ((world.clockMinutes / 60) * Math.PI * 2) - Math.PI / 2;
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAng) * 175, cy + Math.sin(minAng) * 175);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(-Math.PI / 2 - 0.35) * 115, cy + Math.sin(-Math.PI / 2 - 0.35) * 115);
    ctx.stroke();
  } else {
    // Oda 6 (BOSS): Gece Yarısı Gökyüzü — kozmik ay halkası
    ctx.strokeStyle = 'rgba(194, 59, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 290, 0, Math.PI * 2);
    ctx.stroke();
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

    // Parlama halesi
    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 74);
    glow.addColorStop(0, d.accent);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.32 * pulse;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Kemerli Hades kapısı
    ctx.fillStyle = 'rgba(10, 12, 28, 0.92)';
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -8, 34, Math.PI, 0);
    ctx.lineTo(34, 24);
    ctx.lineTo(-34, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // İç kapı ışığı
    ctx.fillStyle = d.accent;
    ctx.globalAlpha = 0.25 * pulse;
    ctx.beginPath();
    ctx.arc(0, -8, 24, Math.PI, 0);
    ctx.lineTo(24, 22);
    ctx.lineTo(-24, 22);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Kapı etiketi
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(d.title, 0, 44);

    ctx.fillStyle = d.accent;
    ctx.font = 'bold 11px monospace';
    ctx.fillText(d.bonusLabel, 0, 62);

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

  ctx.fillStyle = 'rgba(5, 7, 18, 0.65)';
  ctx.fillRect(CONFIG.WIDTH / 2 - 260, 120, 520, 74);
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(CONFIG.WIDTH / 2 - 260, 120, 520, 74);

  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 24px monospace';
  const prefix = world.roomIndex > 5 ? 'BOSS' : `ODA ${world.roomIndex}`;
  ctx.fillText(`${prefix} · ${theme.name}`, CONFIG.WIDTH / 2, 146);

  ctx.fillStyle = 'rgba(220, 232, 255, 0.82)';
  ctx.font = '13px monospace';
  ctx.fillText(theme.subtitle, CONFIG.WIDTH / 2, 174);
  ctx.restore();
}
