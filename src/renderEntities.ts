import { ENEMIES } from './data/enemies';
import { COLOR_PARTS } from './data/parts';
import { clamp } from './systems/player';
import type { BossState, Enemy, Player, RainZone, WorldState } from './types';
import { drawElementSymbol } from './ui/hud';

export function drawDecoratedPine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time: number,
  seed = 0,
): void {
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

    // Dal üstünde ince kar şeridi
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

export function drawRainZones(ctx: CanvasRenderingContext2D, zones: RainZone[], time: number): void {
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const alpha = clamp(z.life / 0.5, 0, 1);
    ctx.save();
    ctx.fillStyle = `rgba(60, 150, 235, ${(0.18 * alpha).toFixed(2)})`;
    ctx.strokeStyle = `rgba(110, 200, 255, ${(0.55 * alpha).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = `rgba(165, 225, 255, ${(0.45 * alpha).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 12; k++) {
      const a = k * 2.1 + Math.floor(time * 8 + k) * 0.7;
      const dist = (k * 37) % Math.max(10, z.radius - 12);
      const rx = z.x + Math.cos(a) * dist;
      const ry = z.y + Math.sin(a) * dist;
      ctx.beginPath();
      ctx.moveTo(rx, ry - 5);
      ctx.lineTo(rx - 2, ry + 5);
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

  ctx.save();
  ctx.translate(p.x, p.y);

  // Islak halkası
  if (p.wetTimer > 0) {
    ctx.strokeStyle = 'rgba(90, 200, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 7 + Math.sin(world.time * 10) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sıcak yılbaşı fener halesi
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius * 2.4);
  glow.addColorStop(0, 'rgba(255, 205, 120, 0.36)');
  glow.addColorStop(1, 'rgba(255, 195, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Uçuşan kırmızı yılbaşı atkısı (hareketin tersine salınır)
  const scarfWag = Math.sin(world.time * 11) * 4;
  const backX = -Math.cos(p.angle) * 14;
  const backY = -Math.sin(p.angle) * 14;
  ctx.strokeStyle = '#e53948';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(backX * 0.7, backY * 0.7 + scarfWag, backX * 1.35, backY * 1.35 - scarfWag * 0.5);
  ctx.stroke();

  // Usta gövdesi (kışlık mont)
  ctx.fillStyle =
    p.overheatLockTimer > 0 ? '#777788' : p.dashTimer > 0 ? '#fff2c2' : '#d93848';
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gövdeye göre değişen Yılbaşı Fişek Silahı (fareye dönük)
  const bodyId = world.loadout.body;
  ctx.save();
  ctx.rotate(p.angle);
  const gunFill = p.overheatLockTimer > 0 ? '#444655' : activeHex;

  if (bodyId === 'mortar') {
    // Geniş ağızlı altın şeritli havan topu
    ctx.fillStyle = '#2a3252';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(5, -7.5, 19, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gunFill;
    ctx.fillRect(10, -7, 5, 14);
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(20, -8.5, 4, 17);
  } else if (bodyId === 'topac') {
    // Çarklı fırlatıcı
    ctx.fillStyle = gunFill;
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(6, -5.5, 15, 11, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fff5d6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(22, 0, 5.5, world.time * 10, world.time * 10 + Math.PI * 1.4);
    ctx.stroke();
  } else {
    // Roketatar (uzun, sivri ağızlı, altın şeritli)
    ctx.fillStyle = gunFill;
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(6, -5, 20, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(13, -5, 3, 10);
  }

  // Tüp ucunda yanan fitil kıvılcımı
  if (p.overheatLockTimer <= 0) {
    const sp = 2.6 + Math.sin(world.time * 28) * 1.2;
    ctx.fillStyle = '#fff5c0';
    ctx.beginPath();
    ctx.arc(bodyId === 'roket' ? 27 : 26, 0, sp, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Ponponlu Yılbaşı Şapkası (karakterin tepesinde)
  const hatSway = Math.sin(world.time * 7) * 2.5;
  ctx.fillStyle = '#e53948';
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(10, -4);
  ctx.lineTo(4 + hatSway, -20);
  ctx.closePath();
  ctx.fill();

  // Beyaz şapka kürkü & ponpon
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-11, -7, 22, 5, 2.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(5 + hatSway, -20, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  if (p.overheatLockTimer > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText(`SOĞUYOR ${p.overheatLockTimer.toFixed(1)}s`, p.x, p.y - p.radius - 16);
    ctx.restore();
  }
}

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  e: Enemy,
): void {
  const def = ENEMIES[e.typeId];
  ctx.save();
  ctx.translate(e.x, e.y);

  const flash = e.hitFlash > 0;
  const fill = flash ? '#ffffff' : e.freezeTimer > 0 ? '#1b3556' : def.color;
  const stroke = flash ? '#ffffff' : e.freezeTimer > 0 ? '#6ad8ff' : def.stroke;

  if (e.typeId === 'golgecik') {
    // Kömür Gölge Cini — küçük boynuzlu ve titreyen karanlık aura
    const segments = 12;
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const wobble = Math.sin(world.time * 12 + e.wobblePhase + i * 2.1) * 2.2;
      const r = e.radius + wobble;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();

    // Küçük karanlık boynuzlar
    ctx.fillStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(-9, -e.radius + 3);
    ctx.lineTo(-14, -e.radius - 7);
    ctx.lineTo(-3, -e.radius + 1);
    ctx.moveTo(9, -e.radius + 3);
    ctx.lineTo(14, -e.radius - 7);
    ctx.lineTo(3, -e.radius + 1);
    ctx.fill();
  } else if (e.typeId === 'su_damlasi') {
    // Buz Kristali Taçlı Su Damlası
    ctx.strokeStyle = 'rgba(91, 164, 207, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 70, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -e.radius - 6);
    ctx.bezierCurveTo(e.radius * 1.15, -2, e.radius, e.radius + 2, 0, e.radius + 2);
    ctx.bezierCurveTo(-e.radius, e.radius + 2, -e.radius * 1.15, -2, 0, -e.radius - 6);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();

    // İç buz parıltısı
    if (!flash) {
      ctx.fillStyle = 'rgba(150, 230, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(-4, 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.typeId === 'ruzgar_ruhu') {
    // Kuzey Fırtına Ruhu — dönen buzlu rüzgâr girdapları
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = flash ? '#ffffff' : 'rgba(225, 238, 255, 0.88)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const a = world.time * 4.5 + e.wobblePhase + (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 5, a, a + 1.25);
      ctx.stroke();
    }
  } else if (e.typeId === 'kara_bulut') {
    // Kar Fırtınası Bulutu (Mini Boss) — içinde soğuk şimşek parlamaları
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    const puffs: [number, number, number][] = [
      [-18, 4, 20],
      [18, 4, 20],
      [0, -10, 24],
      [-10, -4, 18],
      [10, -4, 18],
      [0, 10, 22],
    ];
    ctx.beginPath();
    for (const [px, py, pr] of puffs) {
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    if (!flash && Math.sin(world.time * 9) > 0.85) {
      ctx.strokeStyle = '#98e0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.lineTo(4, 2);
      ctx.lineTo(-2, 4);
      ctx.lineTo(5, 16);
      ctx.stroke();
    }
  }

  // Gözler
  if (!flash) {
    const look = Math.atan2(world.player.y - e.y, world.player.x - e.x);
    const spread = e.typeId === 'kara_bulut' ? 9 : 4;
    const fwd = e.typeId === 'kara_bulut' ? 6 : 4;
    const ex = Math.cos(look) * fwd;
    const ey = Math.sin(look) * fwd;
    const px = -Math.sin(look) * spread;
    const py = Math.cos(look) * spread;
    const er = e.typeId === 'kara_bulut' ? 3.8 : 2.3;
    ctx.fillStyle = def.eyeColor;
    ctx.beginPath();
    ctx.arc(ex + px, ey + py, er, 0, Math.PI * 2);
    ctx.arc(ex - px, ey - py, er, 0, Math.PI * 2);
    ctx.fill();
  }

  // Durum ikonları
  let iconOffset = 0;
  if (e.burnTimer > 0) {
    drawElementSymbol(ctx, 'flame', -6 + iconOffset, -e.radius - 18, 5.5, '#ff5c3b');
    iconOffset += 12;
  }
  if (e.freezeTimer > 0) {
    drawElementSymbol(ctx, 'snow', -6 + iconOffset, -e.radius - 18, 5.5, '#3bc8ff');
  }

  // Can çubuğu
  if (e.hp < e.maxHp || e.typeId === 'kara_bulut') {
    const bw = e.typeId === 'kara_bulut' ? 84 : 28;
    const bh = e.typeId === 'kara_bulut' ? 7 : 4;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(-bw / 2, -e.radius - 12, bw, bh);
    ctx.fillStyle = e.typeId === 'kara_bulut' ? '#8c9eff' : '#ff4d6d';
    ctx.fillRect(-bw / 2, -e.radius - 12, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
  }

  ctx.restore();
}

export function drawBoss(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  boss: BossState,
): void {
  if (!boss.active) return;

  ctx.save();
  ctx.translate(boss.x, boss.y);

  // Dışta dönen altın kırık Gece Yarısı Saat Halkası
  ctx.save();
  ctx.rotate(world.time * 0.25);
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius + 11, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (boss.radius + 4), Math.sin(a) * (boss.radius + 4));
    ctx.lineTo(Math.cos(a) * (boss.radius + 12), Math.sin(a) * (boss.radius + 12));
    ctx.stroke();
  }
  ctx.restore();

  // Faz 3 element zayıflığı halkası + dönen büyük sembol
  if (boss.phase === 3) {
    const weakDef = COLOR_PARTS[boss.weakness];
    ctx.save();
    ctx.strokeStyle = weakDef.hex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, boss.radius + 22, 0, Math.PI * 2);
    ctx.stroke();

    const orbitA = world.time * 2.2;
    const sx = Math.cos(orbitA) * (boss.radius + 22);
    const sy = Math.sin(orbitA) * (boss.radius + 22);
    ctx.fillStyle = '#070814';
    ctx.beginPath();
    ctx.arc(sx, sy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawElementSymbol(ctx, weakDef.symbol, sx, sy, 11, weakDef.hex);
    ctx.restore();
  }

  // Dalgalanan karanlık küre (r=90)
  const segs = 32;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const wave =
      Math.sin(world.time * 5 + a * 6) * 5 +
      Math.cos(world.time * 3.2 - a * 4) * 3;
    const r = boss.radius + wave;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();

  const flash = boss.hitFlash > 0;
  ctx.fillStyle = flash
    ? '#ffffff'
    : boss.phaseInvulnTimer > 0
      ? '#241842'
      : '#070614';
  ctx.strokeStyle = flash
    ? '#ffffff'
    : boss.phase === 3
      ? COLOR_PARTS[boss.weakness].hex
      : '#7c4dff';
  ctx.lineWidth = 3.5;
  ctx.fill();
  ctx.stroke();

  // İçindeki soluk yıldızlar ve 23:59'a kilitli saat kolları
  if (!flash) {
    for (let i = 0; i < boss.stars.length; i++) {
      const st = boss.stars[i];
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(world.time * 3 + st.phase));
      ctx.fillStyle = `rgba(210, 225, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.ox, st.oy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 23:59'a kilitli soluk altın saat kolları
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.35)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-8, -54);
    ctx.moveTo(0, 0);
    ctx.lineTo(-18, -32);
    ctx.stroke();
  }

  ctx.restore();
}
