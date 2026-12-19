import { CONFIG } from './config';

export function drawGrandPine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time: number,
  seed = 0,
): void {
  ctx.save();
  // Geniş elips yer gölgesi
  ctx.fillStyle = 'rgba(2, 4, 14, 0.5)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4 * scale, 46 * scale, 15 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Alt kar yığını
  ctx.fillStyle = 'rgba(220, 238, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gövde
  ctx.fillStyle = '#3a2216';
  ctx.fillRect(-7, -14, 14, 16);

  // 4 katmanlı derin çam dalları + kar uçları + altın sim (tinsel)
  const layers: [number, number, number][] = [
    [-12, 44, 34],
    [-34, 37, 30],
    [-54, 29, 28],
    [-72, 20, 24],
  ];
  for (let i = 0; i < layers.length; i++) {
    const [by, hw, h] = layers[i];
    // Koyu gölge dal
    ctx.fillStyle = i === 0 ? '#0a241c' : i === 1 ? '#0e3226' : i === 2 ? '#144132' : '#1a523e';
    ctx.beginPath();
    ctx.moveTo(0, by - h);
    ctx.lineTo(hw, by);
    ctx.quadraticCurveTo(hw * 0.45, by + 5, 0, by + 3);
    ctx.quadraticCurveTo(-hw * 0.45, by + 5, -hw, by);
    ctx.closePath();
    ctx.fill();

    // Altın sim şeridi (tinsel)
    ctx.strokeStyle = 'rgba(255, 215, 115, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.62, by - h * 0.35);
    ctx.quadraticCurveTo(0, by - h * 0.08, hw * 0.62, by - h * 0.35);
    ctx.stroke();

    // Dal üstü taze kar
    ctx.strokeStyle = 'rgba(235, 246, 255, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-hw * 0.85, by - 2);
    ctx.quadraticCurveTo(-hw * 0.35, by + 3, 0, by);
    ctx.quadraticCurveTo(hw * 0.35, by + 3, hw * 0.85, by - 2);
    ctx.stroke();
  }

  // Cam yılbaşı süs topları (parlak beyaz noktalı)
  const ornaments: [number, number, string][] = [
    [-22, -18, '#ff4d6d'],
    [20, -16, '#ffd27d'],
    [-6, -24, '#3bc8ff'],
    [10, -28, '#c23bff'],
    [-16, -42, '#ffd27d'],
    [15, -44, '#ff4d6d'],
    [0, -52, '#5cff8d'],
    [-10, -64, '#3bc8ff'],
    [8, -66, '#ffd27d'],
  ];
  for (let i = 0; i < ornaments.length; i++) {
    const [ox, oy, col] = ornaments[i];
    const glow = 0.62 + 0.38 * Math.sin(time * 3.6 + seed + i * 1.3);
    ctx.fillStyle = col;
    ctx.globalAlpha = glow;
    ctx.beginPath();
    ctx.arc(ox, oy, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ox - 1.1, oy - 1.1, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Tepedeki dev parlayan altın yıldız + ışık halesi
  const starY = -100;
  const g = ctx.createRadialGradient(0, starY, 2, 0, starY, 26);
  g.addColorStop(0, 'rgba(255, 232, 130, 0.65)');
  g.addColorStop(1, 'rgba(255, 232, 130, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, starY, 26, 0, Math.PI * 2);
  ctx.fill();

  const pulse = 0.86 + 0.14 * Math.sin(time * 5 + seed);
  ctx.fillStyle = '#fff0a8';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = (i % 2 === 0 ? 10 : 4.2) * pulse;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, starY + Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, starY + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawDetailedSnowman(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 4, 14, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y + 7, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);

  // Dal kollar
  ctx.strokeStyle = '#4e3120';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -20);
  ctx.lineTo(-27, -28);
  ctx.moveTo(-22, -25);
  ctx.lineTo(-25, -33);
  ctx.moveTo(12, -20);
  ctx.lineTo(27, -26);
  ctx.moveTo(22, -24);
  ctx.lineTo(26, -32);
  ctx.stroke();

  // 3 katmanlı gölgeli kar topları
  const balls: [number, number][] = [
    [-2, 16],
    [-20, 12.5],
    [-36, 9.5],
  ];
  for (const [by, br] of balls) {
    const g = ctx.createRadialGradient(-br * 0.3, by - br * 0.3, 2, 0, by, br);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.7, '#dcecff');
    g.addColorStop(1, '#9abbe0');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Kömür düğmeler
  ctx.fillStyle = '#181a28';
  ctx.beginPath();
  ctx.arc(0, -17, 1.8, 0, Math.PI * 2);
  ctx.arc(0, -23, 1.8, 0, Math.PI * 2);
  ctx.arc(0, -5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Çizgili kırmızı-beyaz atkı
  ctx.fillStyle = '#e53948';
  ctx.beginPath();
  ctx.roundRect(-10, -29, 20, 5, 2);
  ctx.fill();
  const wag = Math.sin(time * 4 + x) * 2;
  ctx.fillRect(4, -27, 5, 13);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4, -23, 5, 2.5);
  ctx.fillRect(4, -18, 5, 2.5 + wag * 0.1);

  // Gözler ve havuç burun
  ctx.fillStyle = '#181a28';
  ctx.beginPath();
  ctx.arc(-3.5, -38, 1.5, 0, Math.PI * 2);
  ctx.arc(3.5, -38, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff7b29';
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(11, -34.5);
  ctx.lineTo(0, -32.5);
  ctx.closePath();
  ctx.fill();

  // Altın kurdeleli & kokinalı silindir şapka
  ctx.fillStyle = '#1c2033';
  ctx.fillRect(-13, -46, 26, 3.5);
  ctx.fillRect(-8.5, -59, 17, 13);
  ctx.fillStyle = '#e53948';
  ctx.fillRect(-8.5, -49.5, 17, 3);
  // Kokina meyveleri
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath();
  ctx.arc(-6, -48, 2.2, 0, Math.PI * 2);
  ctx.arc(-3, -49.5, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawBrazier(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
): void {
  const flick = 0.9 + 0.1 * Math.sin(time * 13 + x);
  ctx.save();

  // Sıcak büyük ateş ışık havuzu
  const g = ctx.createRadialGradient(x, y - 8, 6, x, y - 8, 130 * flick);
  g.addColorStop(0, 'rgba(255, 175, 70, 0.36)');
  g.addColorStop(0.55, 'rgba(255, 110, 45, 0.14)');
  g.addColorStop(1, 'rgba(255, 90, 30, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, 130 * flick, 92 * flick, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);

  // Taş örülü 3D çanak
  ctx.fillStyle = '#24293d';
  ctx.strokeStyle = '#6c789c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 4, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#151824';
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Çapraz kütükler
  ctx.strokeStyle = '#4a2b18';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-11, 2);
  ctx.lineTo(11, -3);
  ctx.moveTo(-10, -3);
  ctx.lineTo(10, 3);
  ctx.stroke();

  // Çok katmanlı canlı alevler
  const sway = Math.sin(time * 11 + x) * 3;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ff5722';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.quadraticCurveTo(-8, -22, sway, -30 * flick);
  ctx.quadraticCurveTo(10, -20, 12, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffca28';
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.quadraticCurveTo(-4, -14, sway * 0.6, -21 * flick);
  ctx.quadraticCurveTo(5, -13, 7, 0);
  ctx.closePath();
  ctx.fill();

  // Yükselen minik kor kıvılcımları
  for (let i = 0; i < 3; i++) {
    const cy = -18 - ((time * 36 + i * 19) % 34);
    const cx = Math.sin(time * 5 + i * 2) * 8;
    ctx.fillStyle = '#ffe082';
    ctx.globalAlpha = Math.max(0, 1 - (-cy - 18) / 34);
    ctx.beginPath();
    ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

export function drawVictorianLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
): void {
  const pulse = 0.9 + 0.1 * Math.sin(time * 5 + x);
  ctx.save();
  const g = ctx.createRadialGradient(x, y - 34, 4, x, y - 34, 115 * pulse);
  g.addColorStop(0, 'rgba(255, 215, 120, 0.36)');
  g.addColorStop(1, 'rgba(255, 195, 90, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - 34, 115 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  // Taban & kıvrımlı demir direk
  ctx.fillStyle = '#1e2336';
  ctx.fillRect(-7, -4, 14, 6);
  ctx.fillRect(-3, -44, 6, 42);

  // Kırmızı yılbaşı kurdelesi
  ctx.fillStyle = '#e53948';
  ctx.fillRect(-5, -24, 10, 4);

  // Fener başlığı + kar şapkası
  ctx.fillStyle = '#ffe082';
  ctx.strokeStyle = '#252c44';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-9, -58, 18, 16, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-12, -57);
  ctx.quadraticCurveTo(0, -66, 12, -57);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCandyCane(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flip = 1,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 4, 14, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  ctx.scale(flip, 1);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, -34);
  ctx.arc(8, -34, 8, Math.PI, 0);
  ctx.stroke();

  ctx.strokeStyle = '#e53948';
  ctx.lineWidth = 7;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, -34);
  ctx.arc(8, -34, 8, Math.PI, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawIceCrystalPillar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time: number,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 18, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6 * scale, 26 * scale, 9 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const glow = ctx.createRadialGradient(x, y - 28 * scale, 4, x, y - 28 * scale, 68 * scale);
  glow.addColorStop(0, 'rgba(92, 225, 255, 0.28)');
  glow.addColorStop(1, 'rgba(92, 225, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 28 * scale, 68 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ana buz kristali (3 sivri prizma)
  const prisms: [number, number, number, string][] = [
    [-14, 24, 9, '#3996c9'],
    [13, 28, 9, '#4db5e8'],
    [0, 48, 13, '#7ce0ff'],
  ];
  for (const [ox, h, w, col] of prisms) {
    ctx.fillStyle = col;
    ctx.strokeStyle = '#d9f7ff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ox, -h);
    ctx.lineTo(ox + w, -h * 0.25);
    ctx.lineTo(ox + w * 0.7, 4);
    ctx.lineTo(ox - w * 0.7, 4);
    ctx.lineTo(ox - w, -h * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Parıltı noktası
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 4 + x);
  ctx.beginPath();
  ctx.arc(0, -34, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawChimney(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 3, 12, 0.5)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  // Kırmızı tuğla 3D baca gövdesi
  ctx.fillStyle = '#5c2626';
  ctx.strokeStyle = '#9e4c45';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-22, -32, 44, 38, 3);
  ctx.fill();
  ctx.stroke();

  // Üst baca ağzı + kar kenarı
  ctx.fillStyle = '#3a1717';
  ctx.fillRect(-26, -38, 52, 9);
  ctx.fillStyle = '#dceeff';
  ctx.fillRect(-26, -40, 52, 4);

  // Yükselen sıcak yılbaşı baca dumanı
  for (let i = 0; i < 4; i++) {
    const p = ((time * 0.45 + i * 0.25) % 1);
    const sx = Math.sin(time * 2 + i * 3) * 10 + p * 22;
    const sy = -42 - p * 48;
    ctx.fillStyle = `rgba(210, 222, 245, ${((1 - p) * 0.28).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 8 + p * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawClockGear(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.22)';
  ctx.fillStyle = 'rgba(255, 200, 100, 0.06)';
  ctx.lineWidth = 2.5;

  const teeth = 12;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i * Math.PI) / teeth;
    const r = i % 2 === 0 ? radius : radius * 0.85;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawStoneWallWithWreaths(
  ctx: CanvasRenderingContext2D,
  time: number,
): void {
  const W = CONFIG.WORLD_WIDTH;
  ctx.save();

  // Üst taş duvar blokları
  ctx.fillStyle = '#141930';
  ctx.fillRect(0, 0, W, 46);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x < W; x += 64) {
    ctx.strokeRect(x, 0, 64, 22);
    ctx.strokeRect(x + 32, 22, 64, 24);
  }

  // Duvar üstünde dalgalı taze kar örtüsü & buz sarkıtları
  ctx.fillStyle = '#d9ebff';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, 12);
  for (let x = W; x >= 0; x -= 48) {
    ctx.quadraticCurveTo(x - 24, 18, x - 48, 11);
  }
  ctx.closePath();
  ctx.fill();

  // Buz sarkıtları (icicles)
  ctx.fillStyle = 'rgba(185, 232, 255, 0.72)';
  for (let x = 36; x < W; x += 72) {
    const len = 10 + ((x * 13) % 14);
    ctx.beginPath();
    ctx.moveTo(x - 4, 44);
    ctx.lineTo(x + 4, 44);
    ctx.lineTo(x, 44 + len);
    ctx.closePath();
    ctx.fill();
  }

  // Duvara asılı kırmızı fiyonklu Yılbaşı Çelenkleri (wreaths)
  for (let x = 160; x < W - 120; x += 280) {
    if (Math.abs(x - W / 2) < 300) continue; // Kapı alanını boş bırak
    ctx.strokeStyle = '#18543d';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, 26, 12, 0, Math.PI * 2);
    ctx.stroke();

    // Kırmızı fiyonk & altın ışık
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(x, 14, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe082';
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 4 + x);
    ctx.beginPath();
    ctx.arc(x - 9, 28, 2, 0, Math.PI * 2);
    ctx.arc(x + 9, 28, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
