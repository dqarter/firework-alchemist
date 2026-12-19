import { CONFIG } from '../config';
import { getArenaTheme } from '../data/arenas';
import { formatLevelRoman } from '../data/parts';
import { ROOMS } from '../data/rooms';
import { computeFireworkStats } from '../systems/firework';
import { getTouchDashBtn, getTouchPauseBtn } from '../systems/input';
import { clamp } from '../systems/player';
import { formatClock, getRoomWaveCount } from '../systems/spawner';
import type { ElementSymbol, InputState, WorldState } from '../types';

export function drawElementSymbol(
  ctx: CanvasRenderingContext2D,
  symbol: ElementSymbol,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (symbol === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.85, 0, size * 0.55, size * 0.75);
    ctx.quadraticCurveTo(0, size * 1.05, -size * 0.55, size * 0.75);
    ctx.quadraticCurveTo(-size * 0.85, 0, 0, -size);
    ctx.fill();
  } else if (symbol === 'snow') {
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -size, Math.sin(a) * -size);
      ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
      ctx.stroke();
    }
  } else if (symbol === 'bolt') {
    ctx.beginPath();
    ctx.moveTo(size * 0.25, -size);
    ctx.lineTo(-size * 0.45, 0.05 * size);
    ctx.lineTo(size * 0.12, 0.05 * size);
    ctx.lineTo(-size * 0.25, size);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHUD(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  input?: InputState,
): void {
  const p = world.player;
  const stats = computeFireworkStats(world.loadout, world.partLevels, world.passives);
  const vw = world.camera.viewW;
  const vh = world.camera.viewH;
  const compact = world.camera.portrait;

  const x = 18;
  const y = 18;
  const w = compact ? 165 : 220;
  const h = 18;

  ctx.save();

  // Sol üst cam panel (Can + Isı + Dash)
  const panelW = compact ? 182 : 248;
  ctx.fillStyle = 'rgba(8, 11, 28, 0.72)';
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(12, 12, panelW, p.wetTimer > 0 ? 94 : 74, 10);
  ctx.fill();
  ctx.stroke();

  // Can çubuğu
  ctx.fillStyle = 'rgba(4, 6, 16, 0.85)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.stroke();

  const hpRatio = clamp(p.hp / p.maxHp, 0, 1);
  const hpGrad = ctx.createLinearGradient(x, y, x + w, y);
  if (hpRatio > 0.35) {
    hpGrad.addColorStop(0, '#2ecc71');
    hpGrad.addColorStop(1, '#6ef7a7');
  } else {
    hpGrad.addColorStop(0, '#e53948');
    hpGrad.addColorStop(1, '#ff7b89');
  }
  ctx.fillStyle = hpGrad;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * hpRatio), h - 4, 3);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`♥ CAN ${Math.ceil(p.hp)} / ${p.maxHp}`, x + 8, y + h / 2 + 0.5);

  // Isı çubuğu (%80 üstü titrer)
  const heatRatio = clamp(p.heat / p.heatMax, 0, 1);
  const jitterX = heatRatio >= 0.8 ? (Math.random() - 0.5) * 4 : 0;
  const jitterY = heatRatio >= 0.8 ? (Math.random() - 0.5) * 3 : 0;
  const hy = y + h + 8;
  const hh = 14;

  ctx.fillStyle = 'rgba(8, 10, 24, 0.78)';
  ctx.strokeStyle = heatRatio >= 0.8 ? '#ff4444' : 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(x + jitterX, hy + jitterY, w, hh);
  ctx.strokeRect(x + jitterX, hy + jitterY, w, hh);

  const gCol = Math.round(212 * (1 - heatRatio));
  const bCol = Math.round(71 * (1 - heatRatio));
  ctx.fillStyle =
    p.overheatLockTimer > 0 ? '#ff2e2e' : `rgb(255, ${gCol}, ${bCol})`;
  ctx.fillRect(x + 2 + jitterX, hy + 2 + jitterY, (w - 4) * heatRatio, hh - 4);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  const heatLabel =
    p.overheatLockTimer > 0
      ? `KAZA! (${p.overheatLockTimer.toFixed(1)}s)`
      : `ISI ${Math.round(p.heat)} / ${p.heatMax}`;
  ctx.fillText(heatLabel, x + 8 + jitterX, hy + hh / 2 + 0.5 + jitterY);

  // Dash göstergesi
  const dy = hy + hh + 8;
  const dashReady = p.dashCooldown <= 0;
  const dashRatio = dashReady ? 1 : 1 - p.dashCooldown / CONFIG.DASH_COOLDOWN;
  const dashBarW = compact ? 92 : 120;
  ctx.fillStyle = 'rgba(8, 10, 24, 0.75)';
  ctx.fillRect(x, dy, dashBarW, 8);
  ctx.fillStyle = dashReady ? '#ffd27d' : '#6c7a9c';
  ctx.fillRect(x + 1, dy + 1, (dashBarW - 2) * dashRatio, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = compact ? '10px monospace' : '11px monospace';
  ctx.fillText(
    compact
      ? (dashReady ? 'ATIL HAZIR' : 'ATIL...')
      : (dashReady ? 'ATILMA [BOŞLUK]' : 'ATILMA...'),
    x + dashBarW + 8,
    dy + 4,
  );

  // Islak durumu göstergesi
  if (p.wetTimer > 0) {
    ctx.fillStyle = '#5ce1ff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`ISLAK (ISI ×2) ${p.wetTimer.toFixed(1)}s`, x, dy + 22);
  }

  // Sol alt: Aktif fişek kartı (veya İkinci Fişek açıksa yan yana 2 kart + ayrı ısı çubukları)
  if (world.dualActiveInRun) {
    const labels: [string, string] = ['A', 'B'];
    for (let s = 0 as 0 | 1; s < 2; s = (s + 1) as 0 | 1) {
      const slotStats = computeFireworkStats(world.loadouts[s], world.partLevels);
      const isAct = world.activeSlot === s;
      const cx = 22 + s * 224;
      const cy = CONFIG.HEIGHT - 84;
      const cw = 212;
      const ch = 64;

      ctx.fillStyle = isAct ? 'rgba(18, 24, 52, 0.92)' : 'rgba(8, 10, 24, 0.72)';
      ctx.strokeStyle = isAct ? slotStats.color.hex : 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = isAct ? 2.5 : 1;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 8);
      ctx.fill();
      ctx.stroke();

      drawElementSymbol(ctx, slotStats.color.symbol, cx + 18, cy + 20, 7, slotStats.color.hex);
      ctx.fillStyle = isAct ? '#ffffff' : 'rgba(200, 212, 240, 0.65)';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `[${labels[s]}] ${slotStats.body.name} · ${slotStats.powder.name}`,
        cx + 32,
        cy + 20,
      );

      // Kendi ısı çubuğu
      const hr = clamp(p.heats[s] / p.heatMax, 0, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(cx + 10, cy + 40, cw - 20, 10);
      ctx.fillStyle =
        p.overheatLocks[s] > 0
          ? '#ff2e2e'
          : `rgb(255, ${Math.round(212 * (1 - hr))}, ${Math.round(71 * (1 - hr))})`;
      ctx.fillRect(cx + 11, cy + 41, (cw - 22) * hr, 8);
    }
    ctx.fillStyle = 'rgba(210, 224, 255, 0.65)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('[Q / Tekerlek] Fişek Değiştir', 22, CONFIG.HEIGHT - 94);
  } else if (compact) {
    // Mobil dikey mod: alt ortada dokunmatik kontrollerle çakışmayan kompakt fişek bandı
    const cw = 250;
    const ch = 28;
    const cx = vw / 2 - cw / 2;
    const cy = vh - 38;
    ctx.fillStyle = 'rgba(8, 10, 24, 0.82)';
    ctx.strokeStyle = stats.color.hex;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 8);
    ctx.fill();
    ctx.stroke();

    drawElementSymbol(ctx, stats.color.symbol, cx + 16, cy + 14, 6, stats.color.hex);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `${stats.body.name} ${formatLevelRoman(world.partLevels[stats.body.id] ?? 1)} · ${stats.color.name} · ${Math.round(stats.damage)}H`,
      cx + 28,
      cy + 14.5,
    );
  } else {
    const cx = 22;
    const cy = vh - 74;
    const cw = 330;
    const ch = 54;
    ctx.fillStyle = 'rgba(8, 10, 24, 0.8)';
    ctx.strokeStyle = stats.color.hex;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 8);
    ctx.fill();
    ctx.stroke();

    drawElementSymbol(ctx, stats.color.symbol, cx + 22, cy + 27, 9, stats.color.hex);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(
      `${stats.body.name} ${formatLevelRoman(world.partLevels[stats.body.id] ?? 1)} · ${stats.powder.name} · ${stats.fuse.name} · ${stats.color.name}`,
      cx + 38,
      cy + 20,
    );
    ctx.fillStyle = 'rgba(210, 224, 255, 0.75)';
    ctx.font = '11px monospace';
    ctx.fillText(
      `Hasar ${Math.round(stats.damage)} · ${stats.fireRate.toFixed(1)}/s · Isı +${stats.heatPerShot}`,
      cx + 38,
      cy + 39,
    );
  }

  // Üst orta: Yılbaşı saat kapsülü
  ctx.textAlign = 'center';
  const isPhase3 = Boolean(world.boss && world.boss.active && world.boss.phase === 3);
  const clockBlink = isPhase3 && Math.floor(world.time * 4) % 2 === 0;
  ctx.fillStyle = 'rgba(8, 11, 28, 0.78)';
  ctx.strokeStyle = isPhase3 ? '#ff4d5a' : 'rgba(255, 210, 125, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(vw / 2 - 54, 10, 108, 30, 15);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isPhase3 ? (clockBlink ? '#ff4d5a' : '#ffd27d') : '#ffe8a3';
  ctx.font = 'bold 19px monospace';
  ctx.fillText(formatClock(world.clockMinutes), vw / 2, 26);

  // Boss can çubuğu ve faz yazısı
  if (world.boss && world.boss.active) {
    const bw = compact ? vw - 36 : 460;
    const bh = 16;
    const bx = vw / 2 - bw / 2;
    const by = compact ? 96 : 46;
    ctx.fillStyle = 'rgba(8, 10, 24, 0.85)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);

    const br = clamp(world.boss.hp / world.boss.maxHp, 0, 1);
    ctx.fillStyle = world.boss.phase === 3 ? '#ff4d6d' : '#58c934';
    ctx.fillRect(bx + 2, by + 2, (bw - 4) * br, bh - 4);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(
      `GRİNCH  ·  ${Math.ceil(world.boss.hp)} / ${world.boss.maxHp}  (FAZ ${world.boss.phase})`,
      vw / 2,
      by + bh / 2 + 0.5,
    );

    if (world.boss.phaseBannerTimer > 0) {
      ctx.fillStyle = '#ffd27d';
      ctx.font = compact ? 'bold 18px monospace' : 'bold 28px monospace';
      ctx.fillText(world.boss.phaseBannerText, vw / 2, by + 44);
    }
  } else {
    const nodes = 6;
    const spacing = compact ? 20 : 26;
    const startX = vw / 2 - ((nodes - 1) * spacing) / 2;
    const ny = 48;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, ny);
    ctx.lineTo(startX + (nodes - 1) * spacing, ny);
    ctx.stroke();

    for (let i = 1; i <= nodes; i++) {
      const nx = startX + (i - 1) * spacing;
      const cleared = i < world.roomIndex || (i === world.roomIndex && world.spawner.roomCleared);
      const current = i === world.roomIndex;
      const isBoss = i === 6;

      ctx.beginPath();
      ctx.arc(nx, ny, current ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = isBoss
        ? current
          ? '#c23bff'
          : '#3a2255'
        : cleared
          ? '#ffd27d'
          : current
            ? '#ffffff'
            : '#1d2444';
      ctx.fill();
      ctx.strokeStyle = current ? '#ffd27d' : 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // Sağ üst: Oda adı ve skor
  const totalWaves = getRoomWaveCount(world.roomIndex);
  const theme = getArenaTheme(world.roomIndex);
  ctx.textAlign = 'right';
  ctx.font = compact ? 'bold 12px monospace' : 'bold 15px monospace';
  ctx.fillStyle = '#e6ecff';
  const roomHeader = compact
    ? `ODA ${Math.min(5, world.roomIndex)}/5`
    : world.boss && world.boss.active
      ? `BOSS · ${theme.name}`
      : `ODA ${world.roomIndex}/${ROOMS.length} · ${theme.name}`;
  ctx.fillText(roomHeader, vw - 18, 22);
  ctx.font = compact ? '11px monospace' : '12px monospace';
  ctx.fillStyle = 'rgba(210, 224, 255, 0.72)';
  const subRight = compact
    ? `SKOR ${world.score}`
    : world.boss && world.boss.active
      ? `SKOR: ${world.score} · [ESC] Duraklat`
      : `Dalga ${world.spawner.waveIndex + 1}/${totalWaves} · SKOR: ${world.score} · [ESC]`;
  ctx.fillText(subRight, vw - 18, 40);

  if (world.spawner.clearBannerTimer > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27d';
    ctx.font = compact ? 'bold 26px monospace' : 'bold 34px monospace';
    ctx.fillText('ODA TEMİZLENDİ!', vw / 2, 128);
  }

  if (world.noticeTimer > 0) {
    ctx.textAlign = 'center';
    ctx.font = compact ? 'bold 15px monospace' : 'bold 20px monospace';
    ctx.fillStyle = '#ffe082';
    ctx.fillText(world.noticeText, vw / 2, 86);
  } else if (world.giftBox && !world.giftBox.opened) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#ffd27d';
    ctx.fillText('Parlayan hediye kutusuna yürü!', vw / 2, compact ? vh - 76 : vh - 26);
  } else if (world.roomDoors.length > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#ffd27d';
    ctx.fillText('Parlayan kapılardan birine yürü!', vw / 2, compact ? vh - 76 : vh - 26);
  }

  // Sağ alt: Mini Radar (portre modda üst-sağ altına al, joystick/butonla çakışmasın)
  const mw = compact ? 110 : 160;
  const mh = compact ? 70 : 100;
  const mx = vw - mw - 14;
  const my = compact ? 116 : vh - mh - 20;
  const sx = mw / CONFIG.WORLD_WIDTH;
  const sy = mh / CONFIG.WORLD_HEIGHT;

  ctx.fillStyle = 'rgba(6, 9, 22, 0.78)';
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 8);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1;
  ctx.strokeRect(
    mx + world.camera.x * sx,
    my + world.camera.y * sy,
    vw * sx,
    vh * sy,
  );

  for (let i = 0; i < world.roomDoors.length; i++) {
    const d = world.roomDoors[i];
    ctx.fillStyle = d.accent;
    ctx.fillRect(mx + d.x * sx - 4, my + d.y * sy - 2, 8, 4);
  }

  if (world.giftBox && !world.giftBox.opened) {
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    ctx.arc(mx + world.giftBox.x * sx, my + world.giftBox.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ff5768';
  for (let i = 0; i < world.enemies.length; i++) {
    const e = world.enemies[i];
    ctx.beginPath();
    ctx.arc(mx + e.x * sx, my + e.y * sy, e.typeId === 'kara_bulut' ? 3.5 : 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (world.boss && world.boss.active) {
    ctx.fillStyle = '#58c934';
    ctx.beginPath();
    ctx.arc(mx + world.boss.x * sx, my + world.boss.y * sy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#5cff8d';
  ctx.beginPath();
  ctx.arc(mx + p.x * sx, my + p.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();

  // Mobil Dokunmatik Arayüz (portre veya dokunmatik cihazda her zaman net görünür)
  if (input && (input.isTouchDevice || compact)) {
    const jx = input.joyActive ? input.joyOriginX : 105;
    const jy = input.joyActive ? input.joyOriginY : vh - 135;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillStyle = 'rgba(10, 14, 34, 0.48)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(jx, jy, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const kx = input.joyActive ? input.joyCurX : jx;
    const ky = input.joyActive ? input.joyCurY : jy;
    ctx.fillStyle = 'rgba(255, 210, 125, 0.78)';
    ctx.beginPath();
    ctx.arc(kx, ky, 24, 0, Math.PI * 2);
    ctx.fill();

    const dashBtn = getTouchDashBtn(vw, vh);
    ctx.fillStyle = dashReady ? 'rgba(255, 174, 82, 0.62)' : 'rgba(60, 70, 96, 0.45)';
    ctx.strokeStyle = dashReady ? '#ffd27d' : 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(dashBtn.x, dashBtn.y, dashBtn.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ATIL', dashBtn.x, dashBtn.y);

    const pauseBtn = getTouchPauseBtn(vw);
    ctx.fillStyle = 'rgba(10, 14, 34, 0.72)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(pauseBtn.x, pauseBtn.y, pauseBtn.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('⏸', pauseBtn.x, pauseBtn.y);
  }

  ctx.restore();
}
