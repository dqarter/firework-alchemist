import { ENEMIES } from './data/enemies';
import { COLOR_PARTS } from './data/parts';
import { clamp } from './systems/player';
import type { BossState, Enemy, Player, RainZone, WorldState } from './types';
import { drawElementSymbol } from './ui/hud';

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

    // Yağmur damlası çizgileri
    ctx.strokeStyle = `rgba(165, 225, 255, ${(0.45 * alpha).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 12; k++) {
      const a = k * 2.1 + Math.floor(time * 8 + k) * 0.7;
      const dist = ((k * 37) % Math.max(10, z.radius - 12));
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
    ctx.arc(0, 0, p.radius + 6 + Math.sin(world.time * 10) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius * 2.1);
  glow.addColorStop(0, 'rgba(255, 195, 110, 0.32)');
  glow.addColorStop(1, 'rgba(255, 195, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle =
    p.overheatLockTimer > 0 ? '#777788' : p.dashTimer > 0 ? '#fff2c2' : '#ffae52';
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.rotate(p.angle);
  ctx.fillStyle = p.overheatLockTimer > 0 ? '#444655' : activeHex;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(6, -4.5, 16, 9, 3);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  if (p.overheatLockTimer > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText(`SOĞUYOR ${p.overheatLockTimer.toFixed(1)}s`, p.x, p.y - p.radius - 12);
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
  } else if (e.typeId === 'su_damlasi') {
    // Mavi-gri damla şekli + 70 px ıslatma aurası
    ctx.strokeStyle = 'rgba(91, 164, 207, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 70, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -e.radius - 5);
    ctx.bezierCurveTo(e.radius * 1.1, -2, e.radius, e.radius + 2, 0, e.radius + 2);
    ctx.bezierCurveTo(-e.radius, e.radius + 2, -e.radius * 1.1, -2, 0, -e.radius - 5);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
  } else if (e.typeId === 'ruzgar_ruhu') {
    // Soluk beyaz kıvrımlı çizgiler
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = flash ? '#ffffff' : 'rgba(225, 236, 255, 0.85)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const a = world.time * 4 + e.wobblePhase + (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 4, a, a + 1.15);
      ctx.stroke();
    }
  } else if (e.typeId === 'kara_bulut') {
    // Çok loblu koyu fırtına bulutu (Mini Boss)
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
    const er = e.typeId === 'kara_bulut' ? 3.8 : 2.2;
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

  // Faz 3 element zayıflığı halkası + dönen büyük sembol (Bölüm 11 & 5.5)
  if (boss.phase === 3) {
    const weakDef = COLOR_PARTS[boss.weakness];
    ctx.save();
    ctx.strokeStyle = weakDef.hex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, boss.radius + 18, 0, Math.PI * 2);
    ctx.stroke();

    const orbitA = world.time * 2.2;
    const sx = Math.cos(orbitA) * (boss.radius + 18);
    const sy = Math.sin(orbitA) * (boss.radius + 18);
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
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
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

  // İçindeki soluk yıldız noktaları
  if (!flash) {
    for (let i = 0; i < boss.stars.length; i++) {
      const st = boss.stars[i];
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(world.time * 3 + st.phase));
      ctx.fillStyle = `rgba(210, 225, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.ox, st.oy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
