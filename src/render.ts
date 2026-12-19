import { CONFIG } from './config';
import {
  drawArenaWorld,
  drawRoomBanner,
  drawRoomDoors,
} from './renderArenaTheme';
import {
  drawBoss,
  drawDecoratedPine,
  drawEnemy,
  drawIsometricGiftBox,
  drawPlayer,
  drawRainZones,
} from './renderEntities';
import { clamp } from './systems/player';
import type { WorldState } from './types';

// Faz 2 "Tutulma" karanlık maskesi için offscreen canvas
const eclipseCanvas = document.createElement('canvas');
eclipseCanvas.width = CONFIG.WIDTH;
eclipseCanvas.height = CONFIG.HEIGHT;
const eclipseCtx = eclipseCanvas.getContext('2d');

function drawJaggedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): void {
  const segs = 5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const mx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 16;
    const my = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 16;
    ctx.lineTo(mx, my);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawEclipseOverlay(ctx: CanvasRenderingContext2D, world: WorldState): void {
  if (!eclipseCtx || !world.boss || !world.boss.active || world.boss.phase !== 2) return;
  const vw = world.camera.viewW;
  const vh = world.camera.viewH;
  if (eclipseCanvas.width !== vw || eclipseCanvas.height !== vh) {
    eclipseCanvas.width = vw;
    eclipseCanvas.height = vh;
  }

  eclipseCtx.clearRect(0, 0, vw, vh);
  eclipseCtx.fillStyle = 'rgba(2, 3, 10, 0.86)';
  eclipseCtx.fillRect(0, 0, vw, vh);

  eclipseCtx.save();
  eclipseCtx.globalCompositeOperation = 'destination-out';

  const punchLight = (lx: number, ly: number, r: number): void => {
    const grad = eclipseCtx.createRadialGradient(lx, ly, r * 0.25, lx, ly, r);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    eclipseCtx.fillStyle = grad;
    eclipseCtx.beginPath();
    eclipseCtx.arc(lx, ly, r, 0, Math.PI * 2);
    eclipseCtx.fill();
  };

  // Oyuncunun çevresinde r=220 görüş alanı (ekran koordinatında)
  const camX = world.camera.x;
  const camY = world.camera.y;
  punchLight(world.player.x - camX, world.player.y - camY, 220);

  // Boss'un silüeti hafif görünsün
  punchLight(world.boss.x - camX, world.boss.y - camY, 125);

  // Fişekler ve patlamalar karanlığı geçici aydınlatır
  for (let i = 0; i < world.projectiles.length; i++) {
    const b = world.projectiles[i];
    const py = b.kind === 'mortar' ? b.y - b.z : b.y;
    punchLight(b.x - camX, py - camY, 95);
  }
  for (let i = 0; i < world.explosions.length; i++) {
    const ex = world.explosions[i];
    punchLight(ex.x - camX, ex.y - camY, ex.radius * 2.2);
  }

  eclipseCtx.restore();
  ctx.drawImage(eclipseCanvas, 0, 0);
}

function drawNewYearSkyline(ctx: CanvasRenderingContext2D, time: number): void {
  // Alt kenarda zarif koyu yılbaşı şehir & çam silüeti + sıcak pencere ışıkları
  ctx.save();
  const baseY = CONFIG.HEIGHT;
  ctx.fillStyle = 'rgba(7, 9, 24, 0.78)';
  const buildings: [number, number, number][] = [
    [0, 86, 95],
    [95, 118, 72],
    [167, 68, 84],
    [251, 134, 88],
    [339, 78, 76],
    [415, 102, 92],
    [507, 62, 70],
    [577, 142, 96],
    [673, 88, 82],
    [755, 112, 86],
    [841, 70, 74],
    [915, 128, 90],
    [1005, 82, 80],
    [1085, 108, 96],
    [1181, 76, 100],
  ];

  for (const [bx, bh, bw] of buildings) {
    ctx.fillRect(bx, baseY - bh, bw - 3, bh);
  }

  // Sıcak sarı/altın yılbaşı pencere ışıkları
  for (let i = 0; i < buildings.length; i++) {
    const [bx, bh, bw] = buildings[i];
    const cols = Math.floor((bw - 18) / 16);
    const rows = Math.floor((bh - 22) / 18);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = (i * 31 + r * 17 + c * 13) % 7;
        if (hash < 3) continue;
        const twinkle = 0.55 + 0.35 * Math.sin(time * 1.8 + i + r * 2 + c);
        ctx.fillStyle =
          hash === 6
            ? `rgba(255, 140, 120, ${(0.35 * twinkle).toFixed(2)})`
            : `rgba(255, 220, 130, ${(0.42 * twinkle).toFixed(2)})`;
        ctx.fillRect(bx + 10 + c * 16, baseY - bh + 12 + r * 18, 6, 8);
      }
    }
  }

  // İki köşede ışıl ışıl süslü Yılbaşı Çam Ağacı
  drawDecoratedPine(ctx, 56, baseY - 2, 1.05, time, 11);
  drawDecoratedPine(ctx, CONFIG.WIDTH - 58, baseY - 2, 1.15, time, 22);
  ctx.restore();
}

export function renderBackdrop(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  fullViewport = false,
): void {
  const bw = fullViewport ? world.camera.viewW : CONFIG.WIDTH;
  const bh = fullViewport ? world.camera.viewH : CONFIG.HEIGHT;
  const bg = ctx.createLinearGradient(0, 0, 0, bh);
  bg.addColorStop(0, '#040610');
  bg.addColorStop(0.65, '#0b0f2a');
  bg.addColorStop(1, '#12173d');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, bw + 40, bh + 40);

  for (let i = 0; i < world.stars.length; i++) {
    const st = world.stars[i];
    const sx = fullViewport ? ((st.x / CONFIG.WIDTH) * bw) : st.x;
    const sy = fullViewport ? ((st.y / CONFIG.HEIGHT) * bh) : st.y;
    const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(world.time * st.speed + st.phase));
    ctx.fillStyle = `rgba(220, 232, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (fullViewport) {
    ctx.save();
    ctx.translate(0, bh - CONFIG.HEIGHT);
    ctx.scale(bw / CONFIG.WIDTH, 1);
    drawNewYearSkyline(ctx, world.time);
    ctx.restore();
  } else {
    drawNewYearSkyline(ctx, world.time);
  }

  // Yağan kar taneleri
  for (let i = 0; i < world.snowflakes.length; i++) {
    const sf = world.snowflakes[i];
    const sx = fullViewport ? (sf.x % bw) : sf.x;
    const sy = fullViewport ? (sf.y % bh) : sf.y;
    ctx.fillStyle = `rgba(235, 244, 255, ${sf.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sf.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFireworkExplosion(
  ctx: CanvasRenderingContext2D,
  ex: { x: number; y: number; radius: number; color: string; life: number; maxLife: number },
): void {
  const t = ex.life / ex.maxLife;
  const r = ex.radius * (0.35 + (1 - t) * 0.65);

  // Sıcak bloom parlaması
  const bloom = ctx.createRadialGradient(ex.x, ex.y, 2, ex.x, ex.y, r * 1.25);
  bloom.addColorStop(0, ex.color);
  bloom.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = t * 0.32;
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(ex.x, ex.y, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Dış şok halkası
  ctx.strokeStyle = ex.color;
  ctx.globalAlpha = t * 0.9;
  ctx.lineWidth = 4 * t + 1;
  ctx.beginPath();
  ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
  ctx.stroke();

  // Merkez 8 kollu yılbaşı yıldız flaşı
  if (t > 0.52) {
    const ft = (t - 0.52) / 0.48;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = ft * 0.95;
    ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      const sr = (k % 2 === 0 ? ex.radius * 0.68 : ex.radius * 0.22) * ft;
      if (k === 0) ctx.moveTo(ex.x + Math.cos(a) * sr, ex.y + Math.sin(a) * sr);
      else ctx.lineTo(ex.x + Math.cos(a) * sr, ex.y + Math.sin(a) * sr);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function drawParticlesLayer(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (let i = 0; i < world.particles.length; i++) {
    const pt = world.particles[i];
    const alpha = clamp(pt.life / pt.maxLife, 0, 1);
    const flicker = pt.twinkle ? (Math.sin(world.time * 42 + i * 7) > 0 ? 1 : 0.25) : 1;
    ctx.globalAlpha = alpha * flicker;

    if (pt.streak && pt.prevX !== undefined && pt.prevY !== undefined) {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.2, pt.r * alpha);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt.prevX, pt.prevY);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }

    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderShowEffects(ctx: CanvasRenderingContext2D, world: WorldState): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < world.lightningBolts.length; i++) {
    const bolt = world.lightningBolts[i];
    const a = bolt.life / bolt.maxLife;
    ctx.strokeStyle = bolt.color;
    ctx.globalAlpha = a;
    ctx.lineWidth = 3.5;
    drawJaggedLine(ctx, bolt.x1, bolt.y1, bolt.x2, bolt.y2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    drawJaggedLine(ctx, bolt.x1, bolt.y1, bolt.x2, bolt.y2);
  }

  for (let i = 0; i < world.explosions.length; i++) {
    drawFireworkExplosion(ctx, world.explosions[i]);
  }

  drawParticlesLayer(ctx, world);
  ctx.restore();
}

export function renderArena(ctx: CanvasRenderingContext2D, world: WorldState): void {
  ctx.save();

  let sx = 0;
  let sy = 0;
  if (world.camera.shakeTimer > 0 && world.camera.shakeMag > 0) {
    sx = (Math.random() - 0.5) * 2 * world.camera.shakeMag;
    sy = (Math.random() - 0.5) * 2 * world.camera.shakeMag;
  }

  // Kamera dönüşümü: geniş 1920x1200 dünyayı takip et
  ctx.translate(-Math.round(world.camera.x) + sx, -Math.round(world.camera.y) + sy);

  drawArenaWorld(ctx, world);
  drawRoomDoors(ctx, world.roomDoors, world.time);
  drawRainZones(ctx, world.rainZones, world.time);

  // Buz Yağmuru alanları (Tarif)
  for (let i = 0; i < world.iceZones.length; i++) {
    const z = world.iceZones[i];
    const alpha = clamp(z.life / 0.5, 0, 1);
    ctx.save();
    ctx.fillStyle = `rgba(59, 200, 255, ${(0.18 * alpha).toFixed(2)})`;
    ctx.strokeStyle = `rgba(140, 235, 255, ${(0.65 * alpha).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Doğum uyarı halkaları
  for (let i = 0; i < world.spawns.length; i++) {
    const s = world.spawns[i];
    const prog = 1 - s.timer / s.maxTimer;
    ctx.strokeStyle = `rgba(180, 110, 255, ${0.25 + prog * 0.65})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 28 - prog * 13, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Mortar hedefleri ve Topaç alanları
  for (let i = 0; i < world.projectiles.length; i++) {
    const b = world.projectiles[i];
    if (b.kind === 'mortar') {
      const t = clamp(b.elapsed / b.flightTime, 0, 1);
      ctx.save();
      ctx.strokeStyle = b.stats.color.hex;
      ctx.globalAlpha = 0.28 + t * 0.45;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(b.targetX, b.targetY, b.stats.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = b.stats.color.hex;
      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(b.targetX, b.targetY, b.stats.radius * t, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (b.kind === 'topac' && b.state === 'spinning') {
      ctx.save();
      ctx.strokeStyle = b.stats.color.hex;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.stats.radius * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (let i = 0; i < world.delayedExplosions.length; i++) {
    const d = world.delayedExplosions[i];
    const t = 1 - d.timer / d.maxTimer;
    ctx.save();
    ctx.strokeStyle = d.colorPart.hex;
    ctx.globalAlpha = 0.35 + t * 0.5;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius * (0.4 + t * 0.6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Can kıvılcımları (parlayan yılbaşı yıldız süsü)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < world.pickups.length; i++) {
    const c = world.pickups[i];
    const pulse = 7.5 + Math.sin(world.time * 7 + c.phase) * 1.6;
    ctx.fillStyle = '#5cff8d';
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 + world.time * 2;
      const r = k % 2 === 0 ? pulse : pulse * 0.42;
      if (k === 0) ctx.moveTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
      else ctx.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Y-Sıralamalı 2.5D derinlik çizimi (arkadan öne: düşmanlar, oyuncu, hediye kutusu, boss)
  const drawables: { y: number; draw: () => void }[] = [];

  if (world.giftBox && !world.giftBox.opened) {
    const box = world.giftBox;
    drawables.push({ y: box.y, draw: () => drawIsometricGiftBox(ctx, box) });
  }
  if (world.boss && world.boss.active) {
    const boss = world.boss;
    drawables.push({ y: boss.y + boss.radius * 0.4, draw: () => drawBoss(ctx, world, boss) });
  }
  for (let i = 0; i < world.enemies.length; i++) {
    const e = world.enemies[i];
    drawables.push({ y: e.y, draw: () => drawEnemy(ctx, world, e) });
  }
  if (world.mode === 'ROOM' || world.mode === 'PAUSED') {
    drawables.push({ y: world.player.y, draw: () => drawPlayer(ctx, world, world.player) });
  }

  drawables.sort((a, b) => a.y - b.y);

  // Dash hayalet izleri (zemine yakın)
  for (let i = 0; i < world.dashGhosts.length; i++) {
    const g = world.dashGhosts[i];
    const a = (g.life / g.maxLife) * 0.35;
    ctx.fillStyle = `rgba(255, 210, 125, ${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, CONFIG.PLAYER_RADIUS * 0.9, CONFIG.PLAYER_RADIUS * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < drawables.length; i++) {
    drawables[i].draw();
  }

  // Düşman mermileri (rüzgâr topları & boss mermileri)
  for (let i = 0; i < world.enemyProjectiles.length; i++) {
    const ep = world.enemyProjectiles[i];
    ctx.fillStyle = ep.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Parlayan katman
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < world.projectiles.length; i++) {
    const b = world.projectiles[i];
    const hex = b.stats.color.hex;
    if (b.kind === 'roket') {
      // Hareket yönüne dönük gerçek yılbaşı roketi + kuyruk alevi
      const ang = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);

      // Kuyruk alevi
      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      ctx.moveTo(-8, -3.5);
      ctx.lineTo(-17 - Math.random() * 5, 0);
      ctx.lineTo(-8, 3.5);
      ctx.closePath();
      ctx.fill();

      // Kanatçıklar
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.moveTo(-7, -4);
      ctx.lineTo(-10, -8);
      ctx.lineTo(-2, -4);
      ctx.moveTo(-7, 4);
      ctx.lineTo(-10, 8);
      ctx.lineTo(-2, 4);
      ctx.fill();

      // Roket gövdesi
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.roundRect(-8, -4.2, 14, 8.4, 2);
      ctx.fill();

      // Sivri beyaz-altın burun
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath();
      ctx.moveTo(6, -4.2);
      ctx.lineTo(13, 0);
      ctx.lineTo(6, 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (b.kind === 'mortar') {
      // Yıldızlı parlayan yılbaşı havan güllesi
      const drawY = b.y - b.z;
      const scale = 1 + (b.z / CONFIG.MORTAR_ARC_HEIGHT) * 0.6;
      const r = (b.radius + 4) * scale;
      ctx.save();
      ctx.translate(b.x, drawY);
      ctx.rotate(world.time * 6);
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffd27d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const sr = k % 2 === 0 ? r * 0.65 : r * 0.25;
        if (k === 0) ctx.moveTo(Math.cos(a) * sr, Math.sin(a) * sr);
        else ctx.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (b.kind === 'topac') {
      // 3 kanatlı kıvılcım toplu yılbaşı çarkıfelek topacı
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spinAngle);
      ctx.strokeStyle = hex;
      ctx.lineWidth = 3.2;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.stroke();
        ctx.fillStyle = '#ffe082';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 14, Math.sin(a) * 14, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (b.kind === 'bumerang') {
      // Dönen parlayan 4 kollu Yılbaşı Bumerang Yıldızı
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spinAngle);
      ctx.fillStyle = hex;
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const r = k % 2 === 0 ? 15 : 5.5;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  for (let i = 0; i < world.lightningBolts.length; i++) {
    const bolt = world.lightningBolts[i];
    const a = bolt.life / bolt.maxLife;
    ctx.strokeStyle = bolt.color;
    ctx.globalAlpha = a;
    ctx.lineWidth = 3.5;
    drawJaggedLine(ctx, bolt.x1, bolt.y1, bolt.x2, bolt.y2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    drawJaggedLine(ctx, bolt.x1, bolt.y1, bolt.x2, bolt.y2);
  }

  for (let i = 0; i < world.explosions.length; i++) {
    drawFireworkExplosion(ctx, world.explosions[i]);
  }

  drawParticlesLayer(ctx, world);

  ctx.restore();

  // Yüzen hasar sayıları
  for (let i = 0; i < world.damageNumbers.length; i++) {
    const d = world.damageNumbers[i];
    const alpha = clamp(d.life / (d.maxLife * 0.6), 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = d.big ? 'bold 20px monospace' : 'bold 13px monospace';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillText(d.text, d.x + 1, d.y + 1);
    ctx.fillStyle = d.color;
    ctx.fillText(d.text, d.x, d.y);
    ctx.restore();
  }

  // Dünya koordinatlı yağan kar taneleri (kamera ile sürüklenmez, haritanın parçasıdır!)
  for (let i = 0; i < world.snowflakes.length; i++) {
    const sf = world.snowflakes[i];
    ctx.fillStyle = `rgba(235, 244, 255, ${sf.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // dünya / kamera dönüşümü sonu

  // Faz 2 "Tutulma" karanlık katmanı (ekran koordinatında)
  drawEclipseOverlay(ctx, world);

  // Oda adı banner'ı ve yumuşak geçiş perdesi (sarsıntıdan bağımsız)
  drawRoomBanner(ctx, world);
  if (world.transitionAlpha > 0) {
    ctx.fillStyle = `rgba(3, 4, 12, ${world.transitionAlpha.toFixed(2)})`;
    ctx.fillRect(0, 0, world.camera.viewW, world.camera.viewH);
  }
}
