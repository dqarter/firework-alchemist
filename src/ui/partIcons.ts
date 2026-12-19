import { COLOR_PARTS } from '../data/parts';
import type { AnyPartId, ColorPartId } from '../types';
import { drawElementSymbol } from './hud';

export function drawPartIcon(
  ctx: CanvasRenderingContext2D,
  partId: AnyPartId,
  cx: number,
  cy: number,
  size: number,
  accentHex = '#ffd27d',
): void {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 24;
  ctx.scale(s, s);

  if (partId === 'roket') {
    // Sivri yılbaşı roketi (kanatlı + yanan fitil)
    ctx.rotate(-Math.PI / 4);
    // Alev
    ctx.fillStyle = '#ffae52';
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-14, 4);
    ctx.closePath();
    ctx.fill();

    // Kanatçıklar
    ctx.fillStyle = '#ffd27d';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-16, -12);
    ctx.lineTo(-4, -5);
    ctx.moveTo(-12, 5);
    ctx.lineTo(-16, 12);
    ctx.lineTo(-4, 5);
    ctx.fill();

    // Gövde
    ctx.fillStyle = '#e53948';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-12, -6, 20, 12, 3);
    ctx.fill();
    ctx.stroke();

    // Altın şerit
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(-3, -6, 4, 12);

    // Sivri burun
    ctx.fillStyle = '#ffd27d';
    ctx.beginPath();
    ctx.moveTo(8, -6);
    ctx.lineTo(18, 0);
    ctx.lineTo(8, 6);
    ctx.closePath();
    ctx.fill();
  } else if (partId === 'mortar') {
    // Altın şeritli ağır havai fişek havan topu
    ctx.fillStyle = '#2d3556';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 1.8;
    ctx.save();
    ctx.rotate(-0.55);
    ctx.beginPath();
    ctx.roundRect(-10, -8, 22, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(6, -9, 5, 18);
    ctx.restore();

    // Alt taban
    ctx.fillStyle = '#5c3d2e';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-15, 7, 26, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Namlu ucunda kıvılcım
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    ctx.arc(13, -12, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (partId === 'topac') {
    // 3 kanatlı yılbaşı çarkıfelek topacı
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.stroke();
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 16, Math.sin(a) * 16, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1b2244';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (partId === 'yildiz_sacici') {
    // 3'lü yelpaze fişek saçıcı
    for (const ang of [-0.35, 0, 0.35]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(13, 0);
      ctx.stroke();
      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      ctx.arc(15, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#d93848';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-16, -7, 12, 14, 3);
    ctx.fill();
    ctx.stroke();
  } else if (partId === 'bumerang') {
    // Altın-neon 4 kollu yılbaşı bumerang yıldızı
    ctx.strokeStyle = '#ffd27d';
    ctx.fillStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 17 : 6;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (partId === 'hafif') {
    // Hızlı altın kıvılcım barut tüpü
    ctx.fillStyle = '#243456';
    ctx.strokeStyle = '#5ce1ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-8, -14, 16, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    ctx.moveTo(2, -9);
    ctx.lineTo(-5, 1);
    ctx.lineTo(1, 1);
    ctx.lineTo(-2, 10);
    ctx.lineTo(5, -1);
    ctx.lineTo(-1, -1);
    ctx.closePath();
    ctx.fill();
  } else if (partId === 'standart') {
    // Klasik kırmızı-altın barut fıçısı
    ctx.fillStyle = '#8b2635';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-12, -14, 24, 28, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(-12, -6, 24, 3);
    ctx.fillRect(-12, 4, 24, 3);
  } else if (partId === 'agir') {
    // Ağır siyah-altın dinamit/barut varili (tehlike şeritli)
    ctx.fillStyle = '#1c1f2e';
    ctx.strokeStyle = '#ff5768';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -15, 28, 30, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff5768';
    ctx.fillRect(-14, -3, 28, 6);
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (partId === 'kisa') {
    // Kısa yanan hızlı fitil
    ctx.strokeStyle = '#d8c39e';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 10);
    ctx.quadraticCurveTo(0, 4, 8, -6);
    ctx.stroke();
    drawSparkStar(ctx, 10, -8, 8, '#ffe082');
  } else if (partId === 'uzun') {
    // Uzun sarmal fitil
    ctx.strokeStyle = '#d8c39e';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 12);
    ctx.bezierCurveTo(-14, -12, 4, 14, 4, -4);
    ctx.quadraticCurveTo(4, -12, 12, -10);
    ctx.stroke();
    drawSparkStar(ctx, 13, -10, 7, '#5ce1ff');
  } else if (partId === 'cift') {
    // Çatallı ikiz fitil
    ctx.strokeStyle = '#d8c39e';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, 2);
    ctx.lineTo(-11, -9);
    ctx.moveTo(0, 2);
    ctx.lineTo(11, -9);
    ctx.stroke();
    drawSparkStar(ctx, -11, -10, 6.5, '#ff7b9c');
    drawSparkStar(ctx, 11, -10, 6.5, '#ffe082');
  } else {
    // Renk tozu şişesi (kirmizi, mavi, mor)
    const col = COLOR_PARTS[partId as ColorPartId];
    // Şişe gövdesi
    ctx.fillStyle = 'rgba(20, 26, 50, 0.9)';
    ctx.strokeStyle = col.hex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -6, 24, 21, 7);
    ctx.fill();
    ctx.stroke();
    // Mantar kapak
    ctx.fillStyle = '#c89b6e';
    ctx.fillRect(-5, -14, 10, 8);
    // Element sembolü
    drawElementSymbol(ctx, col.symbol, 0, 5, 8.5, col.hex);
  }

  ctx.restore();
}

function drawSparkStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.35;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    else ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}
