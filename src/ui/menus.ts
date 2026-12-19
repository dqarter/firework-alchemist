import { CONFIG } from '../config';
import { formatLevelRoman } from '../data/parts';
import { RECIPES } from '../data/recipes';
import { drawPlayerPreview } from '../renderEntities';
import { drawDetailedSnowman, drawGrandPine } from '../renderProps';
import { saveCosmetics } from '../storage';
import { computeFireworkStats } from '../systems/firework';
import type { HatStyle, InputState, WorldState } from '../types';
import { drawElementSymbol } from './hud';

const COAT_SWATCHES: readonly { label: string; hex: string }[] = [
  { label: 'Kırmızı', hex: '#c92a3b' },
  { label: 'Çam', hex: '#1b6b46' },
  { label: 'Buz', hex: '#2568a8' },
  { label: 'Gece', hex: '#6b3299' },
  { label: 'Altın', hex: '#c48a28' },
];

const HAT_OPTIONS: readonly { label: string; style: HatStyle }[] = [
  { label: 'Yılbaşı', style: 'santa' },
  { label: 'Silindir', style: 'tophat' },
  { label: 'Elf', style: 'elf' },
  { label: 'Altın Taç', style: 'crown' },
];

const SCARF_SWATCHES: readonly { label: string; hex: string }[] = [
  { label: 'Kırmızı', hex: '#ff4d5a' },
  { label: 'Altın', hex: '#ffd27d' },
  { label: 'Buz', hex: '#5ce1ff' },
  { label: 'Yeşil', hex: '#4ce08a' },
];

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

function getPortraitMenuOffsetY(world: WorldState): number {
  return Math.max(0, Math.round((world.camera.viewH - 960) * 0.42));
}

function getMainMenuButtons(world: WorldState): MenuButton[] {
  if (world.camera.portrait) {
    const vw = world.camera.viewW;
    const cx = vw / 2;
    const bw = vw - 68;
    const half = (bw - 14) / 2;
    const leftX = cx - bw / 2;
    const dy = getPortraitMenuOffsetY(world);
    return [
      { id: 'play', label: '★ YENİ YIL GECESİNE BAŞLA ★', rect: { x: leftX, y: 420 + dy, w: bw, h: 64 }, primary: true },
      { id: 'customize', label: 'USTA ÖZELLEŞTİR', rect: { x: leftX, y: 500 + dy, w: half, h: 54 } },
      { id: 'leaderboard', label: `SKORLAR (${world.scores.length})`, rect: { x: leftX + half + 14, y: 500 + dy, w: half, h: 54 } },
      { id: 'recipes', label: `TARİFLER (${world.discoveredRecipes.length}/${RECIPES.length})`, rect: { x: leftX, y: 568 + dy, w: half, h: 54 } },
      { id: 'sound', label: `SES: ${world.soundEnabled ? 'AÇIK' : 'KAPALI'}`, rect: { x: leftX + half + 14, y: 568 + dy, w: half, h: 54 } },
      { id: 'reset_tips', label: 'İPUÇLARINI SIFIRLA', rect: { x: cx - 140, y: 638 + dy, w: 280, h: 44 } },
    ];
  }
  const cx = CONFIG.WIDTH / 2;
  return [
    { id: 'play', label: '★  YENİ YIL GECESİNE BAŞLA  ★', rect: { x: cx - 210, y: 374, w: 420, h: 56 }, primary: true },
    {
      id: 'customize',
      label: 'USTA ÖZELLEŞTİR',
      rect: { x: cx - 210, y: 444, w: 204, h: 42 },
    },
    {
      id: 'leaderboard',
      label: `SKOR TABLOSU (${world.scores.length})`,
      rect: { x: cx + 6, y: 444, w: 204, h: 42 },
    },
    {
      id: 'recipes',
      label: `TARİFLER (${world.discoveredRecipes.length}/${RECIPES.length})`,
      rect: { x: cx - 210, y: 498, w: 204, h: 40 },
    },
    {
      id: 'sound',
      label: `SES: ${world.soundEnabled ? 'AÇIK' : 'KAPALI'}`,
      rect: { x: cx + 6, y: 498, w: 204, h: 40 },
    },
    {
      id: 'reset_tips',
      label: 'İPUÇLARINI SIFIRLA',
      rect: { x: cx - 120, y: 548, w: 240, h: 34 },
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
    { id: 'retry', label: 'TEKRAR OYNA', rect: { x: startX, y: 548, w: bw, h: bh }, primary: true },
    { id: 'menu', label: 'ANA MENÜ', rect: { x: startX + bw + gap, y: 548, w: bw, h: bh } },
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
    if (world.recipeBookOpen) {
      world.recipeBookOpen = false;
      return;
    }
    if (world.leaderboardOpen) {
      world.leaderboardOpen = false;
      return;
    }
    if (world.customizeOpen) {
      // Kapat butonu
      if (pointInRect(x, y, { x: CONFIG.WIDTH / 2 - 110, y: 570, w: 220, h: 46 })) {
        world.customizeOpen = false;
        return;
      }
      // Palto rengi butonları
      for (let i = 0; i < COAT_SWATCHES.length; i++) {
        if (pointInRect(x, y, { x: 520 + i * 96, y: 230, w: 84, h: 44 })) {
          world.cosmetics.coatColor = COAT_SWATCHES[i].hex;
          saveCosmetics(world.cosmetics);
          return;
        }
      }
      // Şapka butonları
      for (let i = 0; i < HAT_OPTIONS.length; i++) {
        if (pointInRect(x, y, { x: 520 + i * 120, y: 336, w: 108, h: 44 })) {
          world.cosmetics.hatStyle = HAT_OPTIONS[i].style;
          saveCosmetics(world.cosmetics);
          return;
        }
      }
      // Atkı rengi butonları
      for (let i = 0; i < SCARF_SWATCHES.length; i++) {
        if (pointInRect(x, y, { x: 520 + i * 120, y: 442, w: 108, h: 44 })) {
          world.cosmetics.scarfColor = SCARF_SWATCHES[i].hex;
          saveCosmetics(world.cosmetics);
          return;
        }
      }
      return;
    }
    for (const btn of getMainMenuButtons(world)) {
      if (pointInRect(x, y, btn.rect)) {
        if (btn.id === 'play') actions.onPlay();
        else if (btn.id === 'customize') world.customizeOpen = true;
        else if (btn.id === 'leaderboard') world.leaderboardOpen = true;
        else if (btn.id === 'recipes') world.recipeBookOpen = true;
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
  const isPortraitNative =
    world.camera.portrait &&
    !world.recipeBookOpen &&
    !world.customizeOpen &&
    !world.leaderboardOpen;

  if (isPortraitNative) {
    const vw = world.camera.viewW;
    const vh = world.camera.viewH;
    const cx = vw / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(4, 6, 18, 0.38)';
    ctx.fillRect(0, 0, vw, vh);

    // Alt köşelerde ışıl ışıl Yılbaşı Çam Ağaçları + Kardan Adamlar
    drawGrandPine(ctx, 76, vh - 12, 1.35, world.time, 3);
    drawGrandPine(ctx, vw - 76, vh - 12, 1.35, world.time, 7);
    drawDetailedSnowman(ctx, 160, vh - 24, world.time);
    drawDetailedSnowman(ctx, vw - 160, vh - 24, world.time + 1.4);

    const dy = getPortraitMenuOffsetY(world);

    // Merkez tam ekran 9:16 cam afiş kartı
    ctx.fillStyle = 'rgba(10, 14, 34, 0.8)';
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(18, 92 + dy, vw - 36, 624, 22);
    ctx.fill();
    ctx.stroke();

    // Tepe merkezde büyük parlayan Havai Fişekçi Amblemi
    ctx.save();
    const pulse = 1 + Math.sin(world.time * 4) * 0.04;
    ctx.translate(cx, 92 + dy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#0c1230';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const rayColors = ['#ffe082', '#ff6b7a', '#5ce1ff', '#c77dff'];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + world.time * 0.25;
      ctx.strokeStyle = rayColors[i % rayColors.length];
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
      ctx.stroke();
    }

    ctx.rotate(-0.62);
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(-2, 11, 4, 22);
    ctx.fillStyle = '#e53948';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-8.5, -14, 17, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(-8.5, -5, 17, 5);
    ctx.beginPath();
    ctx.moveTo(0, -29);
    ctx.lineTo(-11, -13);
    ctx.lineTo(11, -13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Altın yılbaşı rozet bandı
    ctx.fillStyle = 'rgba(229, 57, 72, 0.25)';
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - 170, 154 + dy, 340, 32, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('★ YENİ YIL GECESİ · 23:00 → 00:00 ★', cx, 170 + dy);

    // Parlayan başlık
    ctx.save();
    ctx.shadowColor = '#ffae52';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px monospace';
    ctx.fillText('HAVAİ FİŞEKÇİ', cx, 232 + dy);
    ctx.restore();

    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('2.5D YENİ YIL AKSİYON ROGUE-LIKE', cx, 272 + dy);

    // Temiz 3 satırlık hikâye özeti (kart içine tam sığar)
    ctx.fillStyle = 'rgba(224, 234, 255, 0.9)';
    ctx.font = '14px monospace';
    const storyMobile = [
      'Grinch gece yarısını 23:59\'da dondurdu!',
      '4 yuvalı tezgâhta kendi havai fişeğini tasarla,',
      'kış yaratıklarını yen ve 00:00\'ı başlat!',
    ];
    storyMobile.forEach((line, i) => ctx.fillText(line, cx, 322 + dy + i * 24));

    for (const btn of getMainMenuButtons(world)) {
      drawButton(ctx, btn, pointInRect(input.mouseX, input.mouseY, btn.rect));
    }

    // Alt istatistik kapsülü (butonlardan ferahça ayrı, çakışmasız)
    const bestLabel = world.stats.bestRoom >= 6 ? 'BOSS' : `Oda ${world.stats.bestRoom}`;
    ctx.fillStyle = 'rgba(8, 12, 30, 0.82)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx - 210, 742 + dy, 420, 36, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(215, 228, 255, 0.88)';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(
      `Koşular: ${world.stats.runs}  ·  Zaferler: ${world.stats.wins}  ·  En İyi: ${world.stats.bestRoom > 0 ? bestLabel : '-'}`,
      cx,
      760 + dy,
    );

    if (world.noticeTimer > 0) {
      ctx.fillStyle = '#ffe082';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(world.noticeText, cx, 804 + dy);
    }

    ctx.restore();
    return;
  }

  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.45)';
  ctx.fillRect(-1000, -1000, CONFIG.WIDTH + 2000, CONFIG.HEIGHT + 2000);

  // Sol ve sağda büyük ışıl ışıl Yılbaşı Çam Ağaçları + Kardan Adamlar
  drawGrandPine(ctx, 165, CONFIG.HEIGHT - 32, 1.9, world.time, 3);
  drawGrandPine(ctx, CONFIG.WIDTH - 165, CONFIG.HEIGHT - 32, 1.9, world.time, 7);
  drawDetailedSnowman(ctx, 290, CONFIG.HEIGHT - 44, world.time);
  drawDetailedSnowman(ctx, CONFIG.WIDTH - 290, CONFIG.HEIGHT - 44, world.time + 1.4);

  // Merkez cam afiş kartı
  ctx.fillStyle = 'rgba(10, 14, 34, 0.76)';
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(CONFIG.WIDTH / 2 - 330, 84, 660, 514, 20);
  ctx.fill();
  ctx.stroke();

  // Üst orta ışıl ışıl Havai Fişekçi Amblemi (Logo)
  ctx.save();
  const lx = CONFIG.WIDTH / 2;
  const ly = 72;
  const pulse = 1 + Math.sin(world.time * 4) * 0.04;
  ctx.translate(lx, ly);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#0c1230';
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Parlayan havai fişek ışınları
  const rayColors = ['#ffe082', '#ff6b7a', '#5ce1ff', '#c77dff'];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + world.time * 0.25;
    ctx.strokeStyle = rayColors[i % rayColors.length];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.stroke();
  }

  // Eğik altın-kırmızı fişek roketi
  ctx.rotate(-0.62);
  ctx.fillStyle = '#d4a373';
  ctx.fillRect(-1.5, 9, 3, 18);
  ctx.fillStyle = '#e53948';
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-7, -12, 14, 22, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd27d';
  ctx.fillRect(-7, -4, 14, 4);
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(-9, -11);
  ctx.lineTo(9, -11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Altın yılbaşı rozet bandı
  ctx.fillStyle = 'rgba(229, 57, 72, 0.25)';
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(CONFIG.WIDTH / 2 - 168, 114, 336, 30, 15);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('★ YENİ YIL GECESİ · 23:00 → 00:00 ★', CONFIG.WIDTH / 2, 129);

  // Parlayan başlık
  ctx.save();
  ctx.shadowColor = '#ffae52';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('HAVAİ FİŞEKÇİ', CONFIG.WIDTH / 2, 194);
  ctx.restore();

  // Hikâye paragrafı
  ctx.fillStyle = 'rgba(224, 234, 255, 0.88)';
  ctx.font = '14px monospace';
  const story = [
    'Yeni yıl gecesi gökyüzünü "Ebedi Gece" adlı karanlık kaplamış.',
    'Kendi havai fişeğini 4 yuvalı tezgâhta tasarla, kış yaratıklarını püskürt',
    've saat 00:00\'da gökyüzünü aydınlat!',
  ];
  story.forEach((line, i) => ctx.fillText(line, CONFIG.WIDTH / 2, 266 + i * 25));

  for (const btn of getMainMenuButtons(world)) {
    drawButton(ctx, btn, pointInRect(input.mouseX, input.mouseY, btn.rect));
  }

  const bestLabel = world.stats.bestRoom >= 6 ? 'BOSS' : `Oda ${world.stats.bestRoom}`;
  ctx.fillStyle = 'rgba(205, 220, 255, 0.72)';
  ctx.font = '13px monospace';
  ctx.fillText(
    `Koşular: ${world.stats.runs}  ·  Zaferler: ${world.stats.wins}  ·  En İyi: ${world.stats.bestRoom > 0 ? bestLabel : '-'}`,
    CONFIG.WIDTH / 2,
    628,
  );

  if (world.noticeTimer > 0) {
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(world.noticeText, CONFIG.WIDTH / 2, 662);
  }

  // Tarif Defteri overlay (Bölüm 5.8)
  if (world.recipeBookOpen) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.92)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('TARİF DEFTERİ', CONFIG.WIDTH / 2, 96);

    ctx.fillStyle = 'rgba(210, 224, 255, 0.72)';
    ctx.font = '14px monospace';
    ctx.fillText('Tezgâhta özel parça kombinasyonları kurarak gizli sinerjiler keşfet.', CONFIG.WIDTH / 2, 134);

    let ry = 186;
    for (const r of RECIPES) {
      const known = world.discoveredRecipes.includes(r.id);
      ctx.fillStyle = known ? 'rgba(24, 30, 60, 0.95)' : 'rgba(14, 16, 30, 0.85)';
      ctx.strokeStyle = known ? '#ffd27d' : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = known ? 2 : 1;
      ctx.beginPath();
      ctx.roundRect(240, ry, CONFIG.WIDTH - 480, 96, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = known ? '#ffe082' : 'rgba(180, 192, 220, 0.45)';
      ctx.font = 'bold 19px monospace';
      ctx.fillText(known ? `★ ${r.name}` : '???', 268, ry + 30);

      ctx.textAlign = 'right';
      ctx.fillStyle = known ? '#6ecbff' : 'rgba(180, 192, 220, 0.35)';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(known ? r.comboText : '??? + ???', CONFIG.WIDTH - 268, ry + 30);

      ctx.textAlign = 'left';
      ctx.fillStyle = known ? 'rgba(225, 235, 255, 0.88)' : 'rgba(180, 192, 220, 0.35)';
      ctx.font = '13px monospace';
      ctx.fillText(
        known ? r.bonusText : 'Henüz keşfedilmedi. Tezgâhta farklı parçalar dene!',
        268,
        ry + 66,
      );
      ry += 112;
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 210, 125, 0.85)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('Kapatmak için herhangi bir yere tıkla', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 42);
  }

  // Karakter Özelleştirme overlay
  if (world.customizeOpen) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.94)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('USTA ÖZELLEŞTİRME', CONFIG.WIDTH / 2, 92);

    // Sol büyük canlı karakter önizleme kutusu
    ctx.fillStyle = 'rgba(14, 18, 40, 0.96)';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(180, 175, 290, 330, 16);
    ctx.fill();
    ctx.stroke();
    drawPlayerPreview(ctx, 325, 365, 3.6, world.cosmetics, world.time);

    // Sağ seçenekler
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(200, 215, 250, 0.85)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('PALTO RENGİ', 520, 210);
    for (let i = 0; i < COAT_SWATCHES.length; i++) {
      const sw = COAT_SWATCHES[i];
      const rx = 520 + i * 96;
      const sel = world.cosmetics.coatColor === sw.hex;
      ctx.fillStyle = sw.hex;
      ctx.strokeStyle = sel ? '#ffffff' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = sel ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(rx, 230, 84, 44, 8);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(sw.label, rx + 42, 252);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(200, 215, 250, 0.85)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ŞAPKA STİLİ', 520, 316);
    for (let i = 0; i < HAT_OPTIONS.length; i++) {
      const h = HAT_OPTIONS[i];
      const rx = 520 + i * 120;
      const sel = world.cosmetics.hatStyle === h.style;
      ctx.fillStyle = sel ? 'rgba(255, 210, 125, 0.22)' : 'rgba(18, 22, 44, 0.9)';
      ctx.strokeStyle = sel ? '#ffd27d' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = sel ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(rx, 336, 108, 44, 8);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(h.label, rx + 54, 358);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(200, 215, 250, 0.85)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ATKI RENGİ', 520, 422);
    for (let i = 0; i < SCARF_SWATCHES.length; i++) {
      const sw = SCARF_SWATCHES[i];
      const rx = 520 + i * 120;
      const sel = world.cosmetics.scarfColor === sw.hex;
      ctx.fillStyle = sw.hex;
      ctx.strokeStyle = sel ? '#ffffff' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = sel ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(rx, 442, 108, 44, 8);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0a0d18';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(sw.label, rx + 54, 464);
    }

    drawButton(
      ctx,
      { id: 'close_cust', label: 'KAYDET VE KAPAT', rect: { x: CONFIG.WIDTH / 2 - 110, y: 570, w: 220, h: 46 }, primary: true },
      pointInRect(input.mouseX, input.mouseY, { x: CONFIG.WIDTH / 2 - 110, y: 570, w: 220, h: 46 }),
    );
  }

  // Skor Tablosu overlay (En İyi 8 Kayıt)
  if (world.leaderboardOpen) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.94)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('★ SKOR TABLOSU (EN İYİ KOŞULAR) ★', CONFIG.WIDTH / 2, 92);

    if (world.scores.length === 0) {
      ctx.fillStyle = 'rgba(210, 224, 255, 0.72)';
      ctx.font = '16px monospace';
      ctx.fillText('Henüz kayıtlı skor yok. İlk koşunu tamamlayıp rekorunu kaydet!', CONFIG.WIDTH / 2, 320);
    } else {
      const startY = 165;
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = 'rgba(180, 198, 240, 0.72)';
      ctx.textAlign = 'left';
      ctx.fillText('#   SKOR       SONUÇ        ODA     ÖLDÜRME   SÜRE    SAAT', 235, startY - 24);

      for (let i = 0; i < world.scores.length; i++) {
        const rec = world.scores[i];
        const ry = startY + i * 54;
        ctx.fillStyle = i === 0 ? 'rgba(42, 34, 20, 0.92)' : 'rgba(16, 20, 42, 0.9)';
        ctx.strokeStyle = i === 0 ? '#ffd27d' : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = i === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(215, ry, CONFIG.WIDTH - 430, 44, 8);
        ctx.fill();
        ctx.stroke();

        const m = Math.floor(rec.durationSec / 60);
        const s = rec.durationSec % 60;
        const tStr = `${m}:${s < 10 ? '0' : ''}${s}`;
        const roomTxt = rec.room >= 6 ? 'BOSS' : `Oda ${rec.room}`;
        const resTxt = rec.won ? 'ZAFER ★' : 'YENİLGİ';

        ctx.fillStyle = i === 0 ? '#ffe082' : '#ffffff';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(
          `${String(i + 1).padEnd(3)} ${String(rec.score).padEnd(10)} ${resTxt.padEnd(12)} ${roomTxt.padEnd(7)} ${String(rec.kills).padEnd(9)} ${tStr.padEnd(7)} ${rec.dateText}`,
          235,
          ry + 22,
        );
      }
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 210, 125, 0.85)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('Kapatmak için herhangi bir yere tıkla', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 42);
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
  ctx.fillRect(-1000, -1000, CONFIG.WIDTH + 2000, CONFIG.HEIGHT + 2000);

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
  ctx.fillStyle = 'rgba(4, 6, 16, 0.86)';
  ctx.fillRect(-1000, -1000, CONFIG.WIDTH + 2000, CONFIG.HEIGHT + 2000);

  if (isVictory) {
    drawGrandPine(ctx, 155, CONFIG.HEIGHT - 36, 1.75, world.time, 2);
    drawGrandPine(ctx, CONFIG.WIDTH - 155, CONFIG.HEIGHT - 36, 1.75, world.time, 5);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = isVictory ? '#ffd27d' : '#ff5768';
  ctx.font = 'bold 48px monospace';
  ctx.fillText(isVictory ? '★ MUTLU YILLAR! ★' : 'SAAT 23:59\'DA DONDU', CONFIG.WIDTH / 2, 114);

  // Hikâye tadında Bitiş Epiloğu kutusu
  const storyX = CONFIG.WIDTH / 2 - 360;
  const storyY = 158;
  ctx.fillStyle = isVictory ? 'rgba(24, 28, 56, 0.94)' : 'rgba(24, 14, 28, 0.92)';
  ctx.strokeStyle = isVictory ? '#ffd27d' : '#ff5768';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(storyX, storyY, 720, 124, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isVictory ? '#fff3d6' : 'rgba(240, 215, 225, 0.9)';
  ctx.font = '14px monospace';
  const epilogue = isVictory
    ? [
        'Saat tam 00:00\'ı vurduğunda, kendi ellerinle tasarladığın havai fişekler',
        'Grinch\'in karanlığını paramparça etti. Çalınan tüm hediyeler karlı meydanlara',
        'geri yağdı, şehrin pencerelerinde sıcak ışıklar yandı ve Yeni Yıl başladı!',
      ]
    : [
        'Grinch\'in karanlığı gece yarısını durdurdu, saat 23:59\'da takılı kaldı...',
        'Ama atölyende hâlâ taze barut ve umut var.',
        'Yeni bir fişek tasarla ve Yeni Yıl\'ı kurtarmak için tekrar gökyüzüne çık!',
      ];
  epilogue.forEach((line, i) => ctx.fillText(line, CONFIG.WIDTH / 2, storyY + 34 + i * 28));

  // Özet istatistik kutusu
  const bx = CONFIG.WIDTH / 2 - 280;
  const by = 304;
  ctx.fillStyle = 'rgba(14, 18, 38, 0.94)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, 560, 152, 12);
  ctx.fill();
  ctx.stroke();

  const mins = Math.floor(world.runTime / 60);
  const secs = Math.floor(world.runTime % 60);
  const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`TOPLAM SKOR: ${world.score}`, CONFIG.WIDTH / 2, by + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  ctx.fillText(`Koşu Süresi: ${timeStr}  ·  Yok Edilen: ${world.kills}`, CONFIG.WIDTH / 2, by + 68);
  ctx.fillText(`Toplanan Parça: ${world.ownedParts.length} / 14  ·  Tarifler: ${world.discoveredRecipes.length}/${RECIPES.length}`, CONFIG.WIDTH / 2, by + 102);
  ctx.fillStyle = '#4ce08a';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('✓ Skorun Skor Tablosuna kaydedildi!', CONFIG.WIDTH / 2, by + 132);

  // İkinci Fişek kilit bildirimi (Bölüm 9.1)
  if (world.dualJustUnlocked) {
    const ux = CONFIG.WIDTH / 2 - 360;
    const uy = 462;
    ctx.fillStyle = 'rgba(32, 46, 26, 0.94)';
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(ux, uy, 720, 64, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('🎆 YENİ KİLİT AÇILDI: İkinci Fişek!', CONFIG.WIDTH / 2, uy + 22);
    ctx.fillStyle = '#e6ffea';
    ctx.font = '13px monospace';
    ctx.fillText(
      'Artık iki fişek taşıyabilirsin. Q veya fare tekerleği ile aralarında geçiş yap.',
      CONFIG.WIDTH / 2,
      uy + 45,
    );
  }

  for (const btn of getEndButtons()) {
    drawButton(ctx, btn, pointInRect(input.mouseX, input.mouseY, btn.rect));
  }

  ctx.restore();
}
