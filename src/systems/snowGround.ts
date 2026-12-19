import { CONFIG } from '../config';
import { getArenaTheme } from '../data/arenas';

const W = CONFIG.WORLD_WIDTH;
const H = CONFIG.WORLD_HEIGHT;

// Alt katman: kar eriyince ortaya çıkan taş parke / buz / saat kulesi zemini
const baseCanvas = document.createElement('canvas');
baseCanvas.width = W;
baseCanvas.height = H;
const baseCtx = baseCanvas.getContext('2d');

// Üst katman: ayak izi bırakan ve patlamalarda eriyen taze kar örtüsü
const snowCanvas = document.createElement('canvas');
snowCanvas.width = W;
snowCanvas.height = H;
const snowCtx = snowCanvas.getContext('2d');

// Patlama sonrası yerde kalan hafif is / buz izleri
const decalCanvas = document.createElement('canvas');
decalCanvas.width = W;
decalCanvas.height = H;
const decalCtx = decalCanvas.getContext('2d');

let currentBuiltRoom = -1;

// Deterministik sahte rastgele (her oda tutarlı ama zengin dokulu olsun)
function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function rebuildSnowGround(roomIndex: number): void {
  currentBuiltRoom = roomIndex;
  const theme = getArenaTheme(roomIndex);
  const rand = seededRand(roomIndex * 997 + 13);

  // 1. ALT KATMAN (Kar eriyince görünen zengin taş/parke zemin)
  if (baseCtx) {
    const bg = baseCtx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(0.55, theme.bgMid);
    bg.addColorStop(1, theme.bgBot);
    baseCtx.fillStyle = bg;
    baseCtx.fillRect(0, 0, W, H);

    // Doğal kış zemini: yapay ızgara yok, yumuşak taş/buz/kar dokusu lekeleri
    for (let i = 0; i < 160; i++) {
      const px = rand() * W;
      const py = 50 + rand() * (H - 80);
      const rx = 26 + rand() * 75;
      const ry = 14 + rand() * 38;
      const shade = rand();
      const alpha = roomIndex === 2 ? 0.06 + shade * 0.08 : 0.04 + shade * 0.07;
      baseCtx.fillStyle =
        roomIndex === 2
          ? `rgba(110, 215, 255, ${alpha.toFixed(3)})`
          : roomIndex === 5
            ? `rgba(255, 215, 140, ${(alpha * 0.85).toFixed(3)})`
            : `rgba(145, 170, 220, ${alpha.toFixed(3)})`;
      baseCtx.beginPath();
      baseCtx.ellipse(px, py, rx, ry, (rand() - 0.5) * 0.6, 0, Math.PI * 2);
      baseCtx.fill();
    }

    // Oda merkezindeki özel taş desen (Meydan rozeti / Buz pisti / Saat kadranı)
    const cx = W / 2;
    const cy = H / 2;
    if (roomIndex === 1 || roomIndex === 4) {
      baseCtx.strokeStyle = 'rgba(255, 215, 130, 0.28)';
      baseCtx.lineWidth = 4;
      baseCtx.beginPath();
      baseCtx.ellipse(cx, cy, 250, 150, 0, 0, Math.PI * 2);
      baseCtx.stroke();
      baseCtx.lineWidth = 2;
      baseCtx.beginPath();
      baseCtx.ellipse(cx, cy, 160, 96, 0, 0, Math.PI * 2);
      baseCtx.stroke();
    } else if (roomIndex === 2) {
      baseCtx.fillStyle = 'rgba(70, 185, 245, 0.16)';
      baseCtx.strokeStyle = 'rgba(170, 238, 255, 0.35)';
      baseCtx.lineWidth = 3;
      baseCtx.beginPath();
      baseCtx.ellipse(cx, cy, 560, 320, 0, 0, Math.PI * 2);
      baseCtx.fill();
      baseCtx.stroke();
    } else if (roomIndex === 5) {
      baseCtx.strokeStyle = 'rgba(255, 210, 125, 0.32)';
      baseCtx.lineWidth = 4;
      baseCtx.beginPath();
      baseCtx.arc(cx, cy, 340, 0, Math.PI * 2);
      baseCtx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
        baseCtx.beginPath();
        baseCtx.moveTo(cx + Math.cos(a) * 290, cy + Math.sin(a) * 290);
        baseCtx.lineTo(cx + Math.cos(a) * 332, cy + Math.sin(a) * 332);
        baseCtx.stroke();
      }
    }
  }

  // 2. DEKAL KATMANINI TEMİZLE
  if (decalCtx) {
    decalCtx.clearRect(0, 0, W, H);
  }

  // 3. ÜST KATMAN (Taze Gece Kar Örtüsü — Boss odasında daha ince/kozmik, diğer odalarda dolgun kar!)
  if (snowCtx) {
    snowCtx.clearRect(0, 0, W, H);
    const snowAlpha = roomIndex === 6 ? 0.12 : roomIndex === 2 ? 0.28 : 0.48;
    const sGrad = snowCtx.createLinearGradient(0, 0, 0, H);
    sGrad.addColorStop(0, `rgba(195, 220, 250, ${(snowAlpha * 0.9).toFixed(2)})`);
    sGrad.addColorStop(0.5, `rgba(218, 236, 255, ${snowAlpha.toFixed(2)})`);
    sGrad.addColorStop(1, `rgba(180, 210, 245, ${(snowAlpha * 0.95).toFixed(2)})`);
    snowCtx.fillStyle = sGrad;
    snowCtx.fillRect(0, 0, W, H);

    // Yumuşak kar yığınları (drifts)
    for (let i = 0; i < 60; i++) {
      const dx = rand() * W;
      const dy = 60 + rand() * (H - 120);
      const rx = 50 + rand() * 110;
      const ry = 22 + rand() * 48;
      const g = snowCtx.createRadialGradient(dx, dy, 4, dx, dy, rx);
      g.addColorStop(0, `rgba(240, 248, 255, ${(snowAlpha * 0.55).toFixed(2)})`);
      g.addColorStop(1, 'rgba(240, 248, 255, 0)');
      snowCtx.fillStyle = g;
      snowCtx.beginPath();
      snowCtx.ellipse(dx, dy, rx, ry, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
      snowCtx.fill();
    }

    // Gece ışığında parıldayan minik kar kristalleri
    for (let i = 0; i < 240; i++) {
      const sx = rand() * W;
      const sy = 50 + rand() * (H - 80);
      snowCtx.fillStyle = `rgba(255, 255, 255, ${(0.25 + rand() * 0.45).toFixed(2)})`;
      snowCtx.fillRect(sx, sy, 2, 2);
    }

    // Ateş çukurları ve fenerlerin etrafındaki karı baştan biraz erit (sıcaklık hissi!)
    const warmSpots: [number, number][] = [
      [360, 145],
      [W - 360, 145],
      [360, H - 90],
      [W - 360, H - 90],
      [W / 2 - 360, H / 2],
      [W / 2 + 360, H / 2],
    ];
    for (const [wx, wy] of warmSpots) {
      meltSnowAt(wx, wy, 75, false);
    }
  }
}

export function ensureSnowGround(roomIndex: number): void {
  if (currentBuiltRoom !== roomIndex) {
    rebuildSnowGround(roomIndex);
  }
}

// Ayak izi bırak (oyuncu veya düşman yürürken)
export function stampFootprint(
  x: number,
  y: number,
  angle: number,
  isPlayer: boolean,
): void {
  if (!snowCtx) return;
  snowCtx.save();
  snowCtx.globalCompositeOperation = 'destination-out';
  snowCtx.translate(x, y);
  snowCtx.rotate(angle);
  snowCtx.fillStyle = isPlayer ? 'rgba(0, 0, 0, 0.55)' : 'rgba(0, 0, 0, 0.3)';
  snowCtx.beginPath();
  snowCtx.ellipse(0, 0, isPlayer ? 5.5 : 4, isPlayer ? 3.2 : 2.5, 0, 0, Math.PI * 2);
  snowCtx.fill();
  snowCtx.restore();

  // Ayak izinin hafif koyu iç gölgesi
  if (decalCtx && isPlayer) {
    decalCtx.save();
    decalCtx.translate(x, y);
    decalCtx.rotate(angle);
    decalCtx.fillStyle = 'rgba(10, 18, 38, 0.22)';
    decalCtx.beginPath();
    decalCtx.ellipse(0, 0, 5, 2.8, 0, 0, Math.PI * 2);
    decalCtx.fill();
    decalCtx.restore();
  }
}

// Patlama veya sıcak ateş altında kar erimesi + is/buz izi!
export function meltSnowAt(
  x: number,
  y: number,
  radius: number,
  leaveScorch = true,
  elementId: 'kirmizi' | 'mavi' | 'mor' | null = null,
): void {
  if (snowCtx) {
    snowCtx.save();
    snowCtx.globalCompositeOperation = 'destination-out';
    const r = radius * 1.15;
    const grad = snowCtx.createRadialGradient(x, y, r * 0.2, x, y, r);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
    grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.55)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    snowCtx.fillStyle = grad;
    snowCtx.beginPath();
    snowCtx.ellipse(x, y, r, r * 0.78, 0, 0, Math.PI * 2);
    snowCtx.fill();
    snowCtx.restore();
  }

  if (decalCtx && leaveScorch) {
    decalCtx.save();
    if (elementId === 'mavi') {
      // Mavi buz fişeği karı dondurup parlak buz lekesi bırakır
      const g = decalCtx.createRadialGradient(x, y, 2, x, y, radius * 0.85);
      g.addColorStop(0, 'rgba(100, 220, 255, 0.28)');
      g.addColorStop(1, 'rgba(100, 220, 255, 0)');
      decalCtx.fillStyle = g;
    } else {
      // Kırmızı/Mor patlama sıcak is & köz halkası bırakır
      const g = decalCtx.createRadialGradient(x, y, 2, x, y, radius * 0.75);
      g.addColorStop(0, 'rgba(12, 8, 18, 0.42)');
      g.addColorStop(0.6, elementId === 'kirmizi' ? 'rgba(90, 28, 18, 0.22)' : 'rgba(35, 16, 52, 0.22)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      decalCtx.fillStyle = g;
    }
    decalCtx.beginPath();
    decalCtx.ellipse(x, y, radius * 0.85, radius * 0.65, 0, 0, Math.PI * 2);
    decalCtx.fill();
    decalCtx.restore();
  }
}

export function drawSnowGroundLayers(
  ctx: CanvasRenderingContext2D,
  roomIndex: number,
  camX: number,
  camY: number,
): void {
  ensureSnowGround(roomIndex);
  // Yalnızca kameranın gördüğü 1280x720 dilimi çiz (entegre GPU / ThinkPad performansı!)
  const sx = Math.max(0, Math.floor(camX));
  const sy = Math.max(0, Math.floor(camY));
  const sw = Math.min(CONFIG.WIDTH, W - sx);
  const sh = Math.min(CONFIG.HEIGHT, H - sy);
  ctx.drawImage(baseCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
  ctx.drawImage(snowCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
  ctx.drawImage(decalCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
}
