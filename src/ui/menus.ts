import { CONFIG } from '../config';
import { formatLevelRoman } from '../data/parts';
import { computeFireworkStats } from '../systems/firework';
import { formatClock } from '../systems/spawner';
import type { InputState, WorldState } from '../types';
import { drawElementSymbol } from './hud';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface MenuButton {
  id: string;
  label: string;
  rect: Rect;
  primary?: boolean;
}

function pointInRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function drawButton(
  ctx: CanvasRenderingContext2D,
  btn: MenuButton,
  hover: boolean,
): void {
  ctx.save();
  if (btn.primary) {
    ctx.fillStyle = hover ? '#ffe08a' : '#ffae52';
    ctx.strokeStyle = '#fff3d6';
  } else {
    ctx.fillStyle = hover ? 'rgba(255, 255, 255, 0.16)' : 'rgba(18, 22, 44, 0.9)';
    ctx.strokeStyle = hover ? '#ffd27d' : 'rgba(255, 255, 255, 0.25)';
  }
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(btn.rect.x, btn.rect.y, btn.rect.w, btn.rect.h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = btn.primary ? '#140e05' : '#ffffff';
  ctx.font = 'bold 17px monospace';
  ctx.fillText(btn.label, btn.rect.x + btn.rect.w / 2, btn.rect.y + btn.rect.h / 2);
  ctx.restore();
}

function getMainMenuButtons(world: WorldState): MenuButton[] {
  const bw = 270;
  const bh = 52;
  const cx = CONFIG.WIDTH / 2 - bw / 2;
  return [
    { id: 'play', label: 'OYNA', rect: { x: cx, y: 392, w: bw, h: bh }, primary: true },
    {
      id: 'sound',
      label: `SES: ${world.soundEnabled ? 'AÇIK' : 'KAPALI'}`,
      rect: { x: cx, y: 462, w: bw, h: 44 },
    },
    {
      id: 'reset_tips',
      label: 'İPUÇLARINI SIFIRLA',
      rect: { x: cx, y: 520, w: bw, h: 40 },
    },
  ];
}

function getPauseButtons(world: WorldState): MenuButton[] {
  const bw = 280;
  const bh = 46;
  const cx = 240;
  return [
    { id: 'resume', label: 'DEVAM ET [ESC]', rect: { x: cx, y: 230, w: bw, h: bh }, primary: true },
    { id: 'restart', label: 'KOŞUYU YENİDEN BAŞLAT', rect: { x: cx, y: 292, w: bw, h: bh } },
    { id: 'menu', label: 'ANA MENÜ', rect: { x: cx, y: 354, w: bw, h: bh } },
    {
      id: 'sound',
      label: `SES: ${world.soundEnabled ? 'AÇIK' : 'KAPALI'}`,
      rect: { x: cx, y: 416, w: bw, h: bh },
    },
  ];
}

function getEndButtons(): MenuButton[] {
  const bw = 240;
  const bh = 50;
  const gap = 24;
  const startX = CONFIG.WIDTH / 2 - bw - gap / 2;
  return [
    { id: 'retry', label: 'TEKRAR OYNA', rect: { x: startX, y: 490, w: bw, h: bh }, primary: true },
    { id: 'menu', label: 'ANA MENÜ', rect: { x: startX + bw + gap, y: 490, w: bw, h: bh } },
  ];
}

export interface MenuActions {
  onPlay: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onToggleSound: () => void;
  onResetTips: () => void;
}

export function handleMenuClick(
  world: WorldState,
  x: number,
  y: number,
  actions: MenuActions,
): void {
  if (world.mode === 'MENU') {
    for (const btn of getMainMenuButtons(world)) {
      if (pointInRect(x, y, btn.rect)) {
        if (btn.id === 'play') actions.onPlay();
        else if (btn.id === 'sound') actions.onToggleSound();
        else if (btn.id === 'reset_tips') actions.onResetTips();
        return;
      }
    }
  } else if (world.mode === 'PAUSED') {
    for (const btn of getPauseButtons(world)) {
      if (pointInRect(x, y, btn.rect)) {
        if (btn.id === 'resume') actions.onResume();
        else if (btn.id === 'restart') actions.onRestart();
        else if (btn.id === 'menu') actions.onMainMenu();
        else if (btn.id === 'sound') actions.onToggleSound();
        return;
      }
    }
  } else if (world.mode === 'VICTORY' && !world.victoryShow.finished) {
    world.victoryShow.finished = true;
  } else if (world.mode === 'GAME_OVER' || world.mode === 'VICTORY') {
    for (const btn of getEndButtons()) {
      if (pointInRect(x, y, btn.rect)) {
        if (btn.id === 'retry') actions.onRestart();
        else if (btn.id === 'menu') actions.onMainMenu();
        return;
      }
    }
  }
}

export function drawMainMenu(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  input: InputState,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 18, 0.52)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('YENİ YIL GECESİ · 23:00', CONFIG.WIDTH / 2, 136);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('HAVAİ FİŞEKÇİ', CONFIG.WIDTH / 2, 198);

  // Hikâye paragrafı (Bölüm 1)
  ctx.fillStyle = 'rgba(218, 228, 255, 0.84)';
  ctx.font = '15px monospace';
  const story = [
    'Yeni yıl gecesi gökyüzünü "Ebedi Gece" adlı bir karanlık kaplamış.',
    'Gece yarısı geldiğinde gökyüzü aydınlanmazsa yeni yıl hiç başlamayacak.',
    'Kendi fişeklerini tasarla, karanlığın yaratıklarını püskürt ve 00:00\'da gökyüzünü aydınlat.',
  ];
  story.forEach((line, i) => ctx.fillText(line, CONFIG.WIDTH / 2, 276 + i * 26));

  for (const btn of getMainMenuButtons(world)) {
    drawButton(ctx, btn, pointInRect(input.mouseX, input.mouseY, btn.rect));
  }

  if (world.noticeTimer > 0) {
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(world.noticeText, CONFIG.WIDTH / 2, 594);
  }

  ctx.restore();
}

export function drawPauseMenu(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  input: InputState,
): void {
  const stats = computeFireworkStats(world.loadout, world.partLevels);

  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 16, 0.8)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px monospace';
  ctx.fillText('DURAKLATILDI', CONFIG.WIDTH / 2, 130);

  for (const btn of getPauseButtons(world)) {
    drawButton(ctx, btn, pointInRect(input.mouseX, input.mouseY, btn.rect));
  }

  // Sağda mevcut fişeğin 4 parçası ve istatistikleri (Bölüm 4.2)
  const px = 590;
  const py = 230;
  const pw = 450;
  const ph = 248;

  ctx.fillStyle = 'rgba(14, 18, 38, 0.94)';
  ctx.strokeStyle = stats.color.hex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 12);
  ctx.fill();
  ctx.stroke();

  drawElementSymbol(ctx, stats.color.symbol, px + 32, py + 32, 10, stats.color.hex);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('MEVCUT FİŞEK', px + 52, py + 32);

  const lines = [
    `Gövde : ${stats.body.name} ${formatLevelRoman(world.partLevels[stats.body.id] ?? 1)}`,
    `Barut : ${stats.powder.name} ${formatLevelRoman(world.partLevels[stats.powder.id] ?? 1)}`,
    `Fitil : ${stats.fuse.name} ${formatLevelRoman(world.partLevels[stats.fuse.id] ?? 1)}`,
    `Renk  : ${stats.color.name} ${formatLevelRoman(world.partLevels[stats.color.id] ?? 1)}`,
  ];
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  lines.forEach((l, i) => ctx.fillText(l, px + 26, py + 72 + i * 26));

  ctx.fillStyle = 'rgba(205, 220, 255, 0.85)';
  ctx.font = '13px monospace';
  ctx.fillText(
    `Hasar: ${Math.round(stats.damage)}  ·  Atış/sn: ${stats.fireRate.toFixed(2)}  ·  Isı: +${stats.heatPerShot}`,
    px + 26,
    py + 194,
  );
  ctx.fillText(
    `Yarıçap: ${Math.round(stats.radius)} px  ·  Menzil: ${Math.round(stats.range)} px`,
    px + 26,
    py + 218,
  );

  ctx.restore();
}

export function drawEndScreen(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  input: InputState,
): void {
  const isVictory = world.mode === 'VICTORY';

  // Zafer: Gece Yarısı Gösterisi (8-10 sn — Bölüm 16)
  if (isVictory && !world.victoryShow.finished) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.shadowColor = '#ffd27d';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 42px monospace';
    ctx.fillText('00:00', CONFIG.WIDTH / 2, 160);

    ctx.shadowColor = '#ffae52';
    ctx.shadowBlur = 32;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 68px monospace';
    ctx.fillText('MUTLU YILLAR!', CONFIG.WIDTH / 2, 240);

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(220, 232, 255, 0.72)';
    ctx.font = '14px monospace';
    ctx.fillText('Gökyüzü aydınlandı! (Geçmek için tıkla)', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 36);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 16, 0.82)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = isVictory ? '#ffd27d' : '#ff5768';
  ctx.font = 'bold 54px monospace';
  ctx.fillText(isVictory ? 'MUTLU YILLAR!' : 'KARANLIK KAZANDI', CONFIG.WIDTH / 2, 174);

  ctx.fillStyle = 'rgba(220, 232, 255, 0.86)';
  ctx.font = '18px monospace';
  ctx.fillText(
    isVictory
      ? `Saat ${formatClock(world.clockMinutes)} — Ebedi Gece yenildi, yeni yıl başladı!`
      : `Ulaşılan Oda: ${world.roomIndex > 5 ? 'BOSS' : `${world.roomIndex}/5`}  ·  Saat: ${formatClock(world.clockMinutes)}`,
    CONFIG.WIDTH / 2,
    240,
  );

  // Özet istatistik kutusu
  const bx = CONFIG.WIDTH / 2 - 260;
  const by = 296;
  ctx.fillStyle = 'rgba(14, 18, 38, 0.92)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, 520, 148, 12);
  ctx.fill();
  ctx.stroke();

  const mins = Math.floor(world.runTime / 60);
  const secs = Math.floor(world.runTime % 60);
  const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

  ctx.fillStyle = '#ffffff';
  ctx.font = '16px monospace';
  ctx.fillText(`Koşu Süresi: ${timeStr}`, CONFIG.WIDTH / 2, by + 40);
  ctx.fillText(`Yok Edilen Düşman: ${world.kills}`, CONFIG.WIDTH / 2, by + 76);
  ctx.fillText(`Toplanan Parça: ${world.ownedParts.length} / 12`, CONFIG.WIDTH / 2, by + 112);

  for (const btn of getEndButtons()) {
    drawButton(ctx, btn, pointInRect(input.mouseX, input.mouseY, btn.rect));
  }

  ctx.restore();
}
