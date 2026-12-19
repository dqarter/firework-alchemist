import { ENEMIES } from './data/enemies';
import { COLOR_PARTS } from './data/parts';
import { clamp } from './systems/player';
import type {
  BossState,
  Enemy,
  GiftBox,
  HatStyle,
  Player,
  PlayerCosmetics,
  RainZone,
  WorldState,
} from './types';
import { drawElementSymbol } from './ui/hud';

function drawHat(
  ctx: CanvasRenderingContext2D,
  style: HatStyle,
  coatColor: string,
  sway: number,
): void {
  if (style === 'tophat') {
    ctx.fillStyle = '#1b1f33';
    ctx.fillRect(-13, -20, 26, 4);
    ctx.fillRect(-8.5, -34, 17, 14);
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(-8.5, -24, 17, 3);
  } else if (style === 'elf') {
    ctx.fillStyle = '#1b6b46';
    ctx.beginPath();
    ctx.moveTo(-10, -17);
    ctx.lineTo(10, -17);
    ctx.lineTo(sway * 1.3, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(-10, -20, 20, 4);
    ctx.beginPath();
    ctx.arc(sway * 1.3, -34, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'crown') {
    ctx.fillStyle = '#ffd27d';
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -18);
    ctx.lineTo(-10, -29);
    ctx.lineTo(-4, -23);
    ctx.lineTo(0, -32);
    ctx.lineTo(4, -23);
    ctx.lineTo(10, -29);
    ctx.lineTo(10, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Klasik ponponlu Yılbaşı Şapkası
    ctx.fillStyle = coatColor;
    ctx.beginPath();
    ctx.moveTo(-9, -17);
    ctx.lineTo(9, -17);
    ctx.lineTo(sway, -32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-10, -20, 20, 4.5, 2.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sway, -32, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPlayerPreview(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  cosmetics: PlayerCosmetics,
  time: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Yer gölgesi
  ctx.fillStyle = 'rgba(2, 3, 12, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = Math.sin(time * 4) * 1.8;
  ctx.translate(0, -bob);

  // Çizmeler
  ctx.fillStyle = '#2a1d17';
  ctx.beginPath();
  ctx.ellipse(-5, 11, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(5, 11, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Atkı
  ctx.strokeStyle = cosmetics.scarfColor;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(-12, -1 + Math.sin(time * 7) * 2, -20, 5);
  ctx.stroke();

  // Palto
  ctx.fillStyle = cosmetics.coatColor;
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-11, 8);
  ctx.lineTo(-9, -6);
  ctx.quadraticCurveTo(0, -10, 9, -6);
  ctx.lineTo(11, 8);
  ctx.quadraticCurveTo(0, 12, -11, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff5e6';
  ctx.fillRect(-2, -6, 4, 15);

  // Kafa & gözler
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(0, -13, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#181828';
  ctx.beginPath();
  ctx.arc(-2.5, -13, 1.4, 0, Math.PI * 2);
  ctx.arc(2.5, -13, 1.4, 0, Math.PI * 2);
  ctx.fill();

  drawHat(ctx, cosmetics.hatStyle, cosmetics.coatColor, Math.sin(time * 5) * 2.5);
  ctx.restore();
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha = 0.42,
): void {
  ctx.save();
  ctx.fillStyle = `rgba(2, 3, 12, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDecoratedPine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time: number,
  seed = 0,
): void {
  // Zemin gölgesi (2.5D derinlik)
  drawGroundShadow(ctx, x, y + 2 * scale, 32 * scale, 11 * scale, 0.45);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Gövde
  ctx.fillStyle = '#3d2518';
  ctx.fillRect(-6, -12, 12, 14);

  // 3 katmanlı koyu çam dalları + kar uçları
  const layers: [number, number, number][] = [
    [-12, 34, 34],
    [-34, 28, 30],
    [-54, 21, 26],
  ];
  for (let i = 0; i < layers.length; i++) {
    const [by, hw, h] = layers[i];
    ctx.fillStyle = i === 0 ? '#0d2b22' : i === 1 ? '#123a2d' : '#184a38';
    ctx.beginPath();
    ctx.moveTo(0, by - h);
    ctx.lineTo(hw, by);
    ctx.lineTo(-hw, by);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(225, 240, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.72, by - h * 0.25);
    ctx.quadraticCurveTo(0, by - h * 0.1, hw * 0.72, by - h * 0.25);
    ctx.stroke();
  }

  // Yanıp sönen renkli yılbaşı süs topları
  const ornaments: [number, number, string][] = [
    [-14, -20, '#ff4d6d'],
    [13, -18, '#ffd27d'],
    [0, -28, '#3bc8ff'],
    [-11, -42, '#c23bff'],
    [10, -44, '#ff4d6d'],
    [-4, -60, '#ffd27d'],
    [6, -56, '#5cff8d'],
  ];
  for (let i = 0; i < ornaments.length; i++) {
    const [ox, oy, col] = ornaments[i];
    const glow = 0.55 + 0.45 * Math.sin(time * 3.8 + seed + i * 1.4);
    ctx.fillStyle = col;
    ctx.globalAlpha = glow;
    ctx.beginPath();
    ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Tepede parlayan altın yıldız
  const starPulse = 0.8 + 0.2 * Math.sin(time * 5 + seed);
  ctx.fillStyle = '#ffe082';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = (i % 2 === 0 ? 8.5 : 3.8) * starPulse;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, -82 + Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, -82 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawIsometricGiftBox(ctx: CanvasRenderingContext2D, box: GiftBox): void {
  if (box.opened) return;
  const bob = Math.sin(box.pulse) * 5;
  const glowR = 52 + Math.sin(box.pulse * 1.4) * 6;

  // Yer gölgesi
  drawGroundShadow(ctx, box.x, box.y + 14, 24, 9, 0.48);

  ctx.save();
  ctx.translate(box.x, box.y + bob);

  const glow = ctx.createRadialGradient(0, -6, 6, 0, -6, glowR);
  glow.addColorStop(0, 'rgba(255, 215, 110, 0.55)');
  glow.addColorStop(1, 'rgba(255, 215, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -6, glowR, 0, Math.PI * 2);
  ctx.fill();

  // 3D İzometrik Kutu (Sol yüz, Sağ yüz, Üst kapak)
  // Sol yüz (koyu kırmızı)
  ctx.fillStyle = '#a82230';
  ctx.beginPath();
  ctx.moveTo(-20, -8);
  ctx.lineTo(0, 2);
  ctx.lineTo(0, 20);
  ctx.lineTo(-20, 10);
  ctx.closePath();
  ctx.fill();

  // Sağ yüz (orta kırmızı)
  ctx.fillStyle = '#d93848';
  ctx.beginPath();
  ctx.moveTo(20, -8);
  ctx.lineTo(0, 2);
  ctx.lineTo(0, 20);
  ctx.lineTo(20, 10);
  ctx.closePath();
  ctx.fill();

  // Üst kapak (parlak kırmızı)
  ctx.fillStyle = '#f24b5b';
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(21, -8);
  ctx.lineTo(0, 2);
  ctx.lineTo(-21, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Altın kurdeleler (izometrik)
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-10, -13);
  ctx.lineTo(10, -3);
  ctx.lineTo(10, 15);
  ctx.moveTo(10, -13);
  ctx.lineTo(-10, -3);
  ctx.lineTo(-10, 15);
  ctx.stroke();

  // Üst fiyonk
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-6, -19, 5, 0, Math.PI * 2);
  ctx.arc(6, -19, 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function drawRainZones(ctx: CanvasRenderingContext2D, zones: RainZone[], time: number): void {
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const alpha = clamp(z.life / 0.5, 0, 1);
    ctx.save();
    // 2.5D elips yağmur alanı (perspektif)
    ctx.fillStyle = `rgba(60, 150, 235, ${(0.18 * alpha).toFixed(2)})`;
    ctx.strokeStyle = `rgba(110, 200, 255, ${(0.55 * alpha).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(z.x, z.y, z.radius, z.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = `rgba(165, 225, 255, ${(0.48 * alpha).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 14; k++) {
      const a = k * 2.1 + Math.floor(time * 9 + k) * 0.7;
      const dist = (k * 37) % Math.max(10, z.radius - 12);
      const rx = z.x + Math.cos(a) * dist;
      const ry = z.y + Math.sin(a) * dist * 0.72;
      ctx.beginPath();
      ctx.moveTo(rx, ry - 8);
      ctx.lineTo(rx - 2, ry + 4);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  p: Player,
): void {
  if (p.iframeTimer > 0 && p.dashTimer <= 0 && Math.floor(world.time * 22) % 2 === 0) {
    return;
  }

  const activeHex = COLOR_PARTS[world.loadout.color].hex;
  const moving = Math.hypot(p.vx, p.vy) > 15;
  const walkBob = moving ? Math.abs(Math.sin(world.time * 16)) * 4 : Math.sin(world.time * 3) * 1;
  const stepPhase = moving ? Math.sin(world.time * 16) * 4 : 0;
  const facingLeft = Math.cos(p.angle) < 0;

  // Zemin gölgesi (2.5D ayakların altında)
  drawGroundShadow(ctx, p.x, p.y + 13, 17, 7.5, 0.48);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Islak elips halkası (zeminde)
  if (p.wetTimer > 0) {
    ctx.strokeStyle = 'rgba(90, 200, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 12, p.radius + 9, (p.radius + 9) * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sıcak fener ortam ışığı
  const glow = ctx.createRadialGradient(0, -4, 4, 0, -4, p.radius * 2.8);
  glow.addColorStop(0, 'rgba(255, 205, 120, 0.34)');
  glow.addColorStop(1, 'rgba(255, 195, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -4, p.radius * 2.8, 0, Math.PI * 2);
  ctx.fill();

  // 3/4 Çizme Ayaklar (yürüyüş animasyonlu)
  ctx.fillStyle = '#2a1d17';
  ctx.beginPath();
  ctx.ellipse(-5, 11 - Math.max(0, stepPhase), 4.5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(5, 11 - Math.max(0, -stepPhase), 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gövdeyi yürüme zıplamasıyla hafif yukarı al
  ctx.translate(0, -walkBob);

  // Uçuşan yılbaşı atkısı (özelleştirilebilir renk!)
  const scarfDir = facingLeft ? 1 : -1;
  const scarfWag = Math.sin(world.time * 11) * 3.5;
  ctx.strokeStyle = world.cosmetics.scarfColor;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(scarfDir * 12, -2 + scarfWag, scarfDir * 20, 4 - scarfWag * 0.5);
  ctx.stroke();

  // 3/4 Kışlık Pelerin / Palto gövdesi (özelleştirilebilir renk!)
  ctx.fillStyle =
    p.overheatLockTimer > 0
      ? '#6e7285'
      : p.dashTimer > 0
        ? '#fff2c2'
        : world.cosmetics.coatColor;
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-11, 8);
  ctx.lineTo(-9, -6);
  ctx.quadraticCurveTo(0, -10, 9, -6);
  ctx.lineTo(11, 8);
  ctx.quadraticCurveTo(0, 12, -11, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Palto beyaz kürk şeridi (ortada)
  ctx.fillStyle = '#fff5e6';
  ctx.fillRect(-2, -6, 4, 15);

  // Kafa (3/4 yüz)
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(0, -13, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Gözler (nişan yönüne hafif kayık)
  const eyeOffX = facingLeft ? -2.2 : 2.2;
  ctx.fillStyle = '#181828';
  ctx.beginPath();
  ctx.arc(eyeOffX - 2.5, -13, 1.4, 0, Math.PI * 2);
  ctx.arc(eyeOffX + 2.5, -13, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Özelleştirilebilir Şapka
  const hatSway = Math.sin(world.time * 7) * 2.5 + scarfDir * 2;
  drawHat(ctx, world.cosmetics.hatStyle, world.cosmetics.coatColor, hatSway);

  // Gövdeye göre değişen 3D Yılbaşı Fişek Silahı (bel hizasında, fareye dönük)
  const bodyId = world.loadout.body;
  ctx.save();
  ctx.translate(0, -2);
  ctx.rotate(p.angle);
  const gunFill = p.overheatLockTimer > 0 ? '#444655' : activeHex;

  if (bodyId === 'mortar') {
    ctx.fillStyle = '#2a3252';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(4, -7.5, 20, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gunFill;
    ctx.fillRect(9, -7, 5, 14);
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(20, -8.5, 4, 17);
  } else if (bodyId === 'topac') {
    ctx.fillStyle = gunFill;
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(5, -5.5, 15, 11, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fff5d6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(22, 0, 5.5, world.time * 10, world.time * 10 + Math.PI * 1.4);
    ctx.stroke();
  } else {
    ctx.fillStyle = gunFill;
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(5, -5, 21, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(13, -5, 3, 10);
  }

  if (p.overheatLockTimer <= 0) {
    const sp = 2.6 + Math.sin(world.time * 28) * 1.2;
    ctx.fillStyle = '#fff5c0';
    ctx.beginPath();
    ctx.arc(bodyId === 'roket' ? 28 : 26, 0, sp, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();

  if (p.overheatLockTimer > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText(`SOĞUYOR ${p.overheatLockTimer.toFixed(1)}s`, p.x, p.y - 42);
    ctx.restore();
  }
}

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  e: Enemy,
): void {
  const def = ENEMIES[e.typeId];
  const flash = e.hitFlash > 0;
  const fill = flash ? '#ffffff' : e.freezeTimer > 0 ? '#1b3556' : def.color;
  const stroke = flash ? '#ffffff' : e.freezeTimer > 0 ? '#6ad8ff' : def.stroke;

  // 2.5D Yer Gölgesi
  const shadowY = e.typeId === 'kara_bulut' ? e.y + 34 : e.y + e.radius * 0.85;
  const shadowRx = e.typeId === 'kara_bulut' ? 40 : e.radius * 1.05;
  drawGroundShadow(ctx, e.x, shadowY, shadowRx, shadowRx * 0.42, 0.44);

  // Süzülme/zıplama yüksekliği (2.5D derinlik hissi)
  const hover =
    e.typeId === 'kara_bulut'
      ? -18 + Math.sin(world.time * 3 + e.wobblePhase) * 5
      : e.typeId === 'ruzgar_ruhu'
        ? -12 + Math.sin(world.time * 5 + e.wobblePhase) * 4
        : -Math.abs(Math.sin(world.time * 9 + e.wobblePhase)) * 5;

  ctx.save();
  ctx.translate(e.x, e.y + hover);

  if (e.typeId === 'golgecik') {
    // Yaramaz Kömür Cini — koyu kömür gövde + yeşil-kırmızı yılbaşı elf şapkası!
    const segments = 10;
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const wobble = Math.sin(world.time * 12 + e.wobblePhase + i * 2) * 1.8;
      const rx = (e.radius + wobble) * 0.95;
      const ry = (e.radius + wobble) * 1.1;
      if (i === 0) ctx.moveTo(Math.cos(a) * rx, Math.sin(a) * ry - 3);
      else ctx.lineTo(Math.cos(a) * rx, Math.sin(a) * ry - 3);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();

    // Yırtık yeşil yılbaşı elf şapkası + ucunda küçük çan
    if (!flash) {
      ctx.fillStyle = '#1b6b46';
      ctx.beginPath();
      ctx.moveTo(-11, -e.radius + 2);
      ctx.lineTo(11, -e.radius + 2);
      ctx.lineTo(-4 + Math.sin(world.time * 8 + e.wobblePhase) * 3, -e.radius - 13);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e53948';
      ctx.fillRect(-11, -e.radius, 22, 3.5);
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.arc(-4 + Math.sin(world.time * 8 + e.wobblePhase) * 3, -e.radius - 13, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.typeId === 'su_damlasi') {
    // Buzlu Kardan Cin — 2.5D ıslatma aurası + havuç burunlu kar-buz cini!
    ctx.save();
    ctx.translate(0, -hover + 8);
    ctx.strokeStyle = 'rgba(110, 215, 255, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 70, 50, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Alt ve üst buzlu kar gövdesi
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 2, e.radius * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -11, e.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mavi atkı ve küçük buzlu havuç burun
    if (!flash) {
      ctx.fillStyle = '#3bc8ff';
      ctx.fillRect(-9, -6, 18, 3.5);
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9, -9.5);
      ctx.lineTo(0, -8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (e.typeId === 'ruzgar_ruhu') {
    // Kuzey Tipisi — dönen kar fırtınası konisi + buz kristali tacı
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-e.radius, -10);
    ctx.quadraticCurveTo(0, -24, e.radius, -10);
    ctx.lineTo(0, e.radius + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = flash ? '#ffffff' : 'rgba(225, 240, 255, 0.9)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const yy = -8 + k * 7;
      const rw = (e.radius + 5) * (1 - k * 0.22);
      ctx.beginPath();
      ctx.ellipse(0, yy, rw, rw * 0.35, 0, world.time * 6 + k, world.time * 6 + k + Math.PI * 1.3);
      ctx.stroke();
    }
    if (!flash) {
      drawElementSymbol(ctx, 'snow', 0, -24, 6, '#9ce8ff');
    }
  } else if (e.typeId === 'tuzak_hediye') {
    // Tuzak Hediye — kızgın, patlamaya hazır yılbaşı hediye kutusu!
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -14, 28, 26, 4);
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = '#ffd27d';
      ctx.fillRect(-3, -14, 6, 26);
      ctx.fillRect(-14, -4, 28, 5);
      // Tepede yanan fitil
      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      ctx.arc(0, -18, 3.5 + Math.sin(world.time * 24) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.typeId === 'seker_muhafiz') {
    // Şeker Muhafızı — kırmızı-beyaz çizgili ağır tank gövdesi & dev şeker bastonu kalkanı!
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-20, -22, 40, 38, 10);
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-19, -12, 38, 6);
      ctx.fillRect(-19, 2, 38, 6);
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.roundRect(-14, -27, 28, 6, 3);
      ctx.fill();
    }
  } else if (e.typeId === 'can_hayaleti') {
    // Çan Hayaleti — parlayan altın-mor uçan lanetli yılbaşı çanı!
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.quadraticCurveTo(-13, -14, 0, -16);
    ctx.quadraticCurveTo(13, -14, 14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.arc(0, 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.typeId === 'kara_bulut') {
    // Kış Fırtınası Mini Boss — tepesinde kırık yılbaşı yıldızı & şimşekli kar bulutu!
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    const puffs: [number, number, number][] = [
      [-20, 4, 21],
      [20, 4, 21],
      [0, -12, 25],
      [-12, -5, 19],
      [12, -5, 19],
      [0, 10, 22],
    ];
    ctx.beginPath();
    for (const [px, py, pr] of puffs) {
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    // Tepesinde eğik altın yılbaşı tacı/yıldızı
    if (!flash) {
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.moveTo(-12, -32);
      ctx.lineTo(-6, -44);
      ctx.lineTo(0, -34);
      ctx.lineTo(6, -46);
      ctx.lineTo(12, -32);
      ctx.closePath();
      ctx.fill();
    }

    if (!flash && Math.sin(world.time * 9) > 0.82) {
      ctx.strokeStyle = '#98e0ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(4, 18);
      ctx.lineTo(-2, 20);
      ctx.lineTo(5, 34);
      ctx.stroke();
    }
  }

  // Gözler
  if (!flash) {
    const look = Math.atan2(world.player.y - e.y, world.player.x - e.x);
    const spread = e.typeId === 'kara_bulut' ? 10 : 4.5;
    const ex = Math.cos(look) * 3;
    const ey = e.typeId === 'golgecik' ? -6 : e.typeId === 'ruzgar_ruhu' ? -8 : -2;
    const er = e.typeId === 'kara_bulut' ? 4 : 2.3;
    ctx.fillStyle = def.eyeColor;
    ctx.beginPath();
    ctx.arc(ex - spread, ey, er, 0, Math.PI * 2);
    ctx.arc(ex + spread, ey, er, 0, Math.PI * 2);
    ctx.fill();
  }

  let iconOffset = 0;
  if (e.burnTimer > 0) {
    drawElementSymbol(ctx, 'flame', -6 + iconOffset, -e.radius - 24, 5.5, '#ff5c3b');
    iconOffset += 12;
  }
  if (e.freezeTimer > 0) {
    drawElementSymbol(ctx, 'snow', -6 + iconOffset, -e.radius - 24, 5.5, '#3bc8ff');
  }

  if (e.hp < e.maxHp || e.typeId === 'kara_bulut') {
    const bw = e.typeId === 'kara_bulut' ? 88 : 28;
    const bh = e.typeId === 'kara_bulut' ? 7 : 4;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(-bw / 2, -e.radius - 16, bw, bh);
    ctx.fillStyle = e.typeId === 'kara_bulut' ? '#8c9eff' : '#ff4d6d';
    ctx.fillRect(-bw / 2, -e.radius - 16, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
  }

  ctx.restore();
}

export function drawBoss(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  boss: BossState,
): void {
  if (!boss.active) return;

  const hover = Math.sin(world.time * 2.2) * 8;
  // Dev 2.5D yer gölgesi
  drawGroundShadow(ctx, boss.x, boss.y + boss.radius + 18, boss.radius * 0.95, boss.radius * 0.32, 0.55);

  ctx.save();
  ctx.translate(boss.x, boss.y + hover);

  // Etrafta dönen 4 çalınmış yılbaşı hediye paketi (faz arttıkça hızlanır)
  const orbitSpeed = 0.85 + boss.phase * 0.55;
  for (let k = 0; k < 4; k++) {
    const a = world.time * orbitSpeed + (k * Math.PI) / 2;
    const ox = Math.cos(a) * (boss.radius + 36);
    const oy = Math.sin(a) * (boss.radius + 36) * 0.72;
    ctx.fillStyle = k % 2 === 0 ? '#c92a3b' : '#2568a8';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(ox - 11, oy - 11, 22, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(ox - 2.5, oy - 11, 5, 22);
    ctx.fillRect(ox - 11, oy - 2.5, 22, 5);
  }

  // Faz 3 element zayıflığı halkası + dönen büyük sembol
  if (boss.phase === 3) {
    const weakDef = COLOR_PARTS[boss.weakness];
    ctx.save();
    ctx.strokeStyle = weakDef.hex;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, boss.radius + 20, 0, Math.PI * 2);
    ctx.stroke();

    const orbitA = world.time * 2.2;
    const sx = Math.cos(orbitA) * (boss.radius + 20);
    const sy = Math.sin(orbitA) * (boss.radius + 20);
    ctx.fillStyle = '#070814';
    ctx.beginPath();
    ctx.arc(sx, sy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawElementSymbol(ctx, weakDef.symbol, sx, sy, 11, weakDef.hex);
    ctx.restore();
  }

  // Tüylü dev yeşil GRİNCH gövdesi / kafası
  const segs = 36;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const fur = Math.sin(a * 18 + world.time * 4) * 4.5 + Math.cos(a * 7) * 3;
    const rx = (boss.radius + fur) * 0.96;
    const ry = (boss.radius + fur) * 1.02;
    if (i === 0) ctx.moveTo(Math.cos(a) * rx, Math.sin(a) * ry);
    else ctx.lineTo(Math.cos(a) * rx, Math.sin(a) * ry);
  }
  ctx.closePath();

  const flash = boss.hitFlash > 0;
  const gr = ctx.createRadialGradient(-20, -25, 10, 0, 0, boss.radius);
  gr.addColorStop(0, '#78c832');
  gr.addColorStop(0.65, '#3b8c24');
  gr.addColorStop(1, '#1d4f16');
  ctx.fillStyle = gr;
  ctx.strokeStyle = flash
    ? '#ffffff'
    : boss.phase === 3
      ? COLOR_PARTS[boss.weakness].hex
      : '#a6f056';
  ctx.lineWidth = flash ? 5.5 : 3.5;
  ctx.fill();
  ctx.stroke();

  // Çalınmış kırmızı-beyaz dev Noel Baba şapkası (tepede eğik!)
  const hatWag = Math.sin(world.time * 6) * 6;
  ctx.fillStyle = '#d92838';
  ctx.strokeStyle = '#ff7b89';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-58, -boss.radius + 18);
  ctx.lineTo(58, -boss.radius + 18);
  ctx.quadraticCurveTo(32, -boss.radius - 45, 72 + hatWag, -boss.radius - 24);
  ctx.quadraticCurveTo(10, -boss.radius - 60, -58, -boss.radius + 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Şapka kürk bandı & ponpon
  ctx.fillStyle = '#f5f8ff';
  ctx.beginPath();
  ctx.roundRect(-64, -boss.radius + 8, 128, 20, 10);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(74 + hatWag, -boss.radius - 22, 13, 0, Math.PI * 2);
  ctx.fill();

  // Sinsi parlayan sarı-kırmızı Grinch gözleri
  ctx.fillStyle = boss.phase === 3 ? '#ff3b3b' : '#ffe64d';
  ctx.beginPath();
  ctx.ellipse(-28, -10, 15, 9, 0.28, 0, Math.PI * 2);
  ctx.ellipse(28, -10, 15, 9, -0.28, 0, Math.PI * 2);
  ctx.fill();

  // Göz bebekleri (oyuncuya bakar!)
  const look = Math.atan2(world.player.y - boss.y, world.player.x - boss.x);
  const lx = Math.cos(look) * 5;
  const ly = Math.sin(look) * 3;
  ctx.fillStyle = '#140c10';
  ctx.beginPath();
  ctx.arc(-28 + lx, -10 + ly, 5, 0, Math.PI * 2);
  ctx.arc(28 + lx, -10 + ly, 5, 0, Math.PI * 2);
  ctx.fill();

  // Kalın çatık Grinch kaşları
  ctx.strokeStyle = '#163d12';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-48, -28);
  ctx.lineTo(-10, -14);
  ctx.moveTo(48, -28);
  ctx.lineTo(10, -14);
  ctx.stroke();

  // Küçük burun
  ctx.fillStyle = '#245e1a';
  ctx.beginPath();
  ctx.ellipse(0, 8, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Kulaktan kulağa sinsi çarpık Grinch sırıtışı!
  ctx.strokeStyle = '#122e0e';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-48, 22);
  ctx.quadraticCurveTo(0, 56, 48, 22);
  ctx.stroke();

  // Sivri sarımsı sırıtış dişleri
  ctx.fillStyle = '#fff9d6';
  for (let t = -30; t <= 30; t += 15) {
    ctx.beginPath();
    ctx.moveTo(t - 5, 34 - Math.abs(t) * 0.2);
    ctx.lineTo(t, 44 - Math.abs(t) * 0.2);
    ctx.lineTo(t + 5, 34 - Math.abs(t) * 0.2);
    ctx.closePath();
    ctx.fill();
  }

  // Hasar aldığında yüzü kaybetmeden yalnızca hafif yarı-saydam parlama
  if (flash) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, boss.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
