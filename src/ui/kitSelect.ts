import { CONFIG } from '../config';
import { KITS } from '../data/kits';
import { BODY_PARTS, COLOR_PARTS, FUSE_PARTS, POWDER_PARTS, SLOT_LABELS } from '../data/parts';
import type { AnyPartId, InputState, KitId, WorldState } from '../types';
import { drawElementSymbol } from './hud';
import { drawPartIcon } from './partIcons';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function pointInRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function getKitCardRects(): Rect[] {
  const cardW = 330;
  const cardH = 390;
  const gap = 36;
  const totalW = cardW * 3 + gap * 2;
  const startX = (CONFIG.WIDTH - totalW) / 2;
  const y = 175;
  return KITS.map((_, i) => ({
    x: startX + i * (cardW + gap),
    y,
    w: cardW,
    h: cardH,
  }));
}

function getBackButtonRect(): Rect {
  return { x: 32, y: 24, w: 140, h: 40 };
}

export function handleKitSelectClick(
  x: number,
  y: number,
  onSelectKit: (kitId: KitId) => void,
  onBack: () => void,
): void {
  if (pointInRect(x, y, getBackButtonRect())) {
    onBack();
    return;
  }
  const rects = getKitCardRects();
  for (let i = 0; i < rects.length; i++) {
    if (pointInRect(x, y, rects[i])) {
      onSelectKit(KITS[i].id);
      return;
    }
  }
}

export function drawKitSelect(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  input: InputState,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 18, 0.88)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // Geri butonu
  const back = getBackButtonRect();
  const backHover = pointInRect(input.mouseX, input.mouseY, back);
  ctx.fillStyle = backHover ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.06)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(back.x, back.y, back.w, back.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e6ecff';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('← ANA MENÜ', back.x + back.w / 2, back.y + back.h / 2);

  // Başlık
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('BAŞLANGIÇ KİTİ SEÇ', CONFIG.WIDTH / 2, 86);

  ctx.fillStyle = 'rgba(210, 224, 255, 0.72)';
  ctx.font = '15px monospace';
  ctx.fillText(
    'İlk 4 parçanı seç. Diğer parçaları koşu boyunca toplayıp tezgâhta değiştirebilirsin.',
    CONFIG.WIDTH / 2,
    126,
  );

  const rects = getKitCardRects();
  for (let i = 0; i < KITS.length; i++) {
    const kit = KITS[i];
    const base = rects[i];
    const hover = pointInRect(input.mouseX, input.mouseY, base);
    const isLast = world.selectedKit === kit.id;
    const colorDef = COLOR_PARTS[kit.loadout.color];

    const lift = hover ? -8 : 0;
    const rx = base.x;
    const ry = base.y + lift;

    ctx.save();
    ctx.fillStyle = hover ? 'rgba(24, 29, 58, 0.96)' : 'rgba(13, 17, 36, 0.94)';
    ctx.strokeStyle = hover
      ? colorDef.hex
      : isLast
        ? 'rgba(255, 210, 125, 0.7)'
        : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = hover ? 3 : isLast ? 2 : 1.5;
    ctx.beginPath();
    ctx.roundRect(rx, ry, base.w, base.h, 14);
    ctx.fill();
    ctx.stroke();

    // Önerilen veya Son Seçilen etiketi
    if (kit.recommended) {
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.roundRect(rx + base.w - 118, ry + 14, 104, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#181208';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ÖNERİLEN', rx + base.w - 66, ry + 26);
    } else if (isLast) {
      ctx.fillStyle = 'rgba(255, 210, 125, 0.2)';
      ctx.beginPath();
      ctx.roundRect(rx + base.w - 126, ry + 14, 112, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#ffd27d';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SON SEÇİLEN', rx + base.w - 70, ry + 26);
    }

    // Element sembolü + Kit adı
    drawElementSymbol(ctx, colorDef.symbol, rx + 34, ry + 48, 13, colorDef.hex);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(kit.name, rx + 58, ry + 48);

    // 4 Parça listesi (her satırda el yapımı parça ikonu!)
    const rows: [string, string, AnyPartId][] = [
      [SLOT_LABELS.body, BODY_PARTS[kit.loadout.body].name, kit.loadout.body],
      [SLOT_LABELS.powder, POWDER_PARTS[kit.loadout.powder].name, kit.loadout.powder],
      [SLOT_LABELS.fuse, FUSE_PARTS[kit.loadout.fuse].name, kit.loadout.fuse],
      [SLOT_LABELS.color, colorDef.name, kit.loadout.color],
    ];

    let rowY = ry + 106;
    for (const [label, val, partId] of rows) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.beginPath();
      ctx.roundRect(rx + 20, rowY - 18, base.w - 40, 36, 7);
      ctx.fill();

      drawPartIcon(ctx, partId, rx + 40, rowY, 15, colorDef.hex);

      ctx.fillStyle = 'rgba(180, 198, 240, 0.72)';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, rx + 62, rowY);

      ctx.fillStyle = label === SLOT_LABELS.color ? colorDef.hex : '#ffffff';
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${val} I`, rx + base.w - 30, rowY);
      rowY += 44;
    }

    // Açıklama (2 satıra sığdır)
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(220, 232, 255, 0.85)';
    ctx.font = '13px monospace';
    drawWrappedText(ctx, kit.desc, rx + base.w / 2, ry + 298, base.w - 40, 19);

    // Alt buton çubuğu
    ctx.fillStyle = hover ? colorDef.hex : 'rgba(255, 255, 255, 0.09)';
    ctx.beginPath();
    ctx.roundRect(rx + 24, ry + base.h - 54, base.w - 48, 38, 8);
    ctx.fill();
    ctx.fillStyle = hover ? '#070914' : '#ffffff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('SEÇ VE ATÖLYEYE GİT', rx + base.w / 2, ry + base.h - 35);

    ctx.restore();
  }

  ctx.restore();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxW: number,
  lineH: number,
): void {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, curY);
      line = w;
      curY += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, curY);
}
