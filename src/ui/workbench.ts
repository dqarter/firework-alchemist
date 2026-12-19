import { CONFIG } from '../config';
import {
  BODY_IDS,
  COLOR_IDS,
  COLOR_PARTS,
  formatLevelRoman,
  FUSE_IDS,
  getPartDef,
  POWDER_IDS,
  SLOT_LABELS,
  SLOT_ORDER,
} from '../data/parts';
import { findActiveRecipe } from '../data/recipes';
import { computeFireworkStats } from '../systems/firework';
import { formatClock } from '../systems/spawner';
import type { AnyPartId, InputState, SlotType, WorldState } from '../types';
import { drawPartIcon } from './partIcons';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface InvButton {
  partId: AnyPartId;
  owned: boolean;
  rect: Rect;
}

function pointInRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function getLaunchButtonRect(): Rect {
  return { x: CONFIG.WIDTH - 280, y: CONFIG.HEIGHT - 96, w: 224, h: 64 };
}

function getSlotIds(slot: SlotType): readonly AnyPartId[] {
  if (slot === 'body') return BODY_IDS;
  if (slot === 'powder') return POWDER_IDS;
  if (slot === 'fuse') return FUSE_IDS;
  return COLOR_IDS;
}

function getEquippedId(world: WorldState, slot: SlotType): AnyPartId {
  const active = world.loadouts[0];
  if (slot === 'body') return active.body;
  if (slot === 'powder') return active.powder;
  if (slot === 'fuse') return active.fuse;
  return active.color;
}

function getInventoryButtons(world: WorldState): InvButton[] {
  const buttons: InvButton[] = [];
  const startX = 486;
  const totalW = CONFIG.WIDTH - startX - 56;
  const rowH = 104;
  const startY = 128;

  for (let row = 0; row < SLOT_ORDER.length; row++) {
    const slot = SLOT_ORDER[row];
    const allInSlot = getSlotIds(slot);
    const gap = 10;
    const cardW = Math.floor((totalW - gap * (allInSlot.length - 1)) / allInSlot.length);
    const y = startY + row * rowH;
    for (let col = 0; col < allInSlot.length; col++) {
      const partId = allInSlot[col];
      buttons.push({
        partId,
        owned: world.ownedParts.includes(partId),
        rect: { x: startX + col * (cardW + gap), y: y + 6, w: cardW, h: 78 },
      });
    }
  }
  return buttons;
}

export function handleWorkbenchClick(
  world: WorldState,
  x: number,
  y: number,
  onEquip: (partId: AnyPartId) => void,
  onLaunch: () => void,
): void {
  if (pointInRect(x, y, getLaunchButtonRect())) {
    onLaunch();
    return;
  }

  const buttons = getInventoryButtons(world);
  for (const btn of buttons) {
    if (btn.owned && pointInRect(x, y, btn.rect)) {
      onEquip(btn.partId);
      return;
    }
  }
}

export function drawWorkbench(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  input: InputState,
): void {
  const editedLoadout = world.loadouts[0];
  const stats = computeFireworkStats(editedLoadout, world.partLevels, world.passives);
  const activeRecipe = findActiveRecipe(editedLoadout);

  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 18, 0.93)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // Üst başlık barı
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('ATÖLYE TEZGÂHI', 56, 46);

  ctx.fillStyle = 'rgba(210, 224, 255, 0.72)';
  ctx.font = '13px monospace';
  ctx.fillText(
    'Sağdaki parçaya tıklayarak soldaki ilgili yuvaya tak — altta anlık önizlemeyi izle!',
    56,
    74,
  );

  // Sağ üst: Sıradaki oda & saat
  ctx.textAlign = 'right';
  ctx.fillStyle = world.roomIndex > 5 ? '#ff7b9c' : '#ffd27d';
  ctx.font = 'bold 17px monospace';
  const nextLabel = world.roomIndex > 5 ? 'BOSS: GRİNCH' : `ODA ${world.roomIndex}/5`;
  ctx.fillText(
    `SIRADAKİ: ${nextLabel}  ·  ${formatClock(world.clockMinutes)}`,
    CONFIG.WIDTH - 56,
    46,
  );

  // Kolon başlıkları
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('1. TAKILI FİŞEĞİN (4 YUVA)', 56, 110);
  ctx.fillText(`2. PARÇA ENVANTERİ (${world.ownedParts.length}/14 AÇIK)`, 486, 110);

  // SOL: 4 Yuva (sağdaki satırlarla birebir hizalı + bağlantı çizgisi)
  const startY = 128;
  const rowH = 104;
  for (let row = 0; row < SLOT_ORDER.length; row++) {
    const slot = SLOT_ORDER[row];
    const eqId = getEquippedId(world, slot);
    const def = getPartDef(eqId);
    const lvl = world.partLevels[eqId] ?? 1;
    const accent = def.slot === 'color' ? COLOR_PARTS[def.id].hex : stats.color.hex;
    const y = startY + row * rowH;

    ctx.fillStyle = 'rgba(18, 24, 48, 0.96)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(56, y, 386, 90, 12);
    ctx.fill();
    ctx.stroke();

    // Bağlantı oku (Sol yuva ↔ Sağ envanter satırı)
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(444, y + 45);
    ctx.lineTo(482, y + 45);
    ctx.stroke();

    // İkon kutusu
    ctx.fillStyle = 'rgba(8, 12, 28, 0.9)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(70, y + 13, 64, 64, 10);
    ctx.fill();
    ctx.stroke();
    drawPartIcon(ctx, eqId, 102, y + 45, 22, accent);

    ctx.fillStyle = 'rgba(180, 198, 240, 0.72)';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(SLOT_LABELS[slot], 146, y + 22);

    ctx.fillStyle = '#ffd27d';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('★'.repeat(lvl), 428, y + 22);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`${def.name} ${formatLevelRoman(lvl)}`, 146, y + 46);

    ctx.fillStyle = 'rgba(215, 226, 255, 0.78)';
    ctx.font = '11px monospace';
    ctx.fillText(def.desc.slice(0, 38), 146, y + 71);
  }

  // SAĞ: 3x4 Envanter ızgarası (açık olanlar tıklanabilir, kilitli olanlar soluk)
  const invButtons = getInventoryButtons(world);
  for (const btn of invButtons) {
    const def = getPartDef(btn.partId);
    const accent = def.slot === 'color' ? COLOR_PARTS[def.id].hex : '#6ecbff';

    if (!btn.owned) {
      ctx.fillStyle = 'rgba(10, 13, 26, 0.65)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(btn.rect.x, btn.rect.y, btn.rect.w, btn.rect.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(170, 185, 220, 0.35)';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('🔒 KİLİTLİ', btn.rect.x + btn.rect.w / 2, btn.rect.y + 32);
      ctx.font = '10px monospace';
      ctx.fillText('Hediye kapısı', btn.rect.x + btn.rect.w / 2, btn.rect.y + 52);
      ctx.textAlign = 'left';
      continue;
    }

    const lvl = world.partLevels[btn.partId] ?? 1;
    const equipped = getEquippedId(world, def.slot) === btn.partId;
    const hover = pointInRect(input.mouseX, input.mouseY, btn.rect);

    ctx.fillStyle = equipped
      ? 'rgba(40, 52, 94, 0.96)'
      : hover
        ? 'rgba(26, 36, 68, 0.96)'
        : 'rgba(14, 18, 36, 0.92)';
    ctx.strokeStyle = equipped
      ? '#ffd27d'
      : hover
        ? accent
        : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = equipped || hover ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(btn.rect.x, btn.rect.y, btn.rect.w, btn.rect.h, 10);
    ctx.fill();
    ctx.stroke();

    const compact = btn.rect.w < 170;
    drawPartIcon(ctx, btn.partId, btn.rect.x + (compact ? 22 : 30), btn.rect.y + 39, compact ? 14 : 18, accent);

    ctx.fillStyle = '#ffffff';
    ctx.font = compact ? 'bold 12px monospace' : 'bold 15px monospace';
    ctx.fillText(
      `${def.name} ${formatLevelRoman(lvl)}`,
      btn.rect.x + (compact ? 40 : 56),
      btn.rect.y + 26,
    );

    ctx.fillStyle = equipped ? '#ffd27d' : hover ? '#5ce1ff' : 'rgba(190, 206, 240, 0.72)';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(
      equipped ? '★ TAKILI' : 'TIKLA TAK',
      btn.rect.x + (compact ? 40 : 56),
      btn.rect.y + 52,
    );
  }

  // Aktif tarif parlaması
  const barY = CONFIG.HEIGHT - 116;
  if (activeRecipe) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.shadowColor = '#ffd27d';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(
      `★ AKTİF TARİF: ${activeRecipe.name} — ${activeRecipe.bonusText}`,
      56,
      barY - 14,
    );
    ctx.restore();
  }

  // ALT PANEL: Görsel stat çubukları + Canlı Fişek Önizleme + Gökyüzüne Butonu
  const statsW = 584;
  ctx.fillStyle = 'rgba(12, 16, 34, 0.96)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(56, barY, statsW, 92, 12);
  ctx.fill();
  ctx.stroke();

  const statBars: { label: string; valText: string; ratio: number; color: string }[] = [
    { label: 'HASAR', valText: `${Math.round(stats.damage)}`, ratio: stats.damage / 75, color: '#ff7b6b' },
    { label: 'ATIŞ/SN', valText: stats.fireRate.toFixed(1), ratio: stats.fireRate / 6, color: '#4ce08a' },
    { label: 'ISI', valText: `+${stats.heatPerShot}`, ratio: stats.heatPerShot / 25, color: '#ffd27d' },
    { label: 'YARIÇAP', valText: `${Math.round(stats.radius)}`, ratio: stats.radius / 140, color: '#5ce1ff' },
    { label: 'MENZİL', valText: `${Math.round(stats.range)}`, ratio: stats.range / 750, color: '#c28bff' },
  ];

  const colW = (statsW - 24) / statBars.length;
  for (let i = 0; i < statBars.length; i++) {
    const sb = statBars[i];
    const cx = 68 + colW * i + colW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(180, 198, 240, 0.78)';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(sb.label, cx, barY + 20);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(sb.valText, cx, barY + 46);

    // Görsel dolgu çubuğu
    const bw = colW - 22;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(cx - bw / 2, barY + 68, bw, 7);
    ctx.fillStyle = sb.color;
    ctx.fillRect(cx - bw / 2, barY + 68, bw * Math.max(0.08, Math.min(1, sb.ratio)), 7);
  }

  // Canlı Fişek Önizleme kutusu
  drawFireworkPreview(
    ctx,
    654,
    barY,
    330,
    92,
    stats.body.id,
    stats.fuse.id,
    stats.color.hex,
    stats.recipeId,
    world.time,
  );

  // "GÖKYÜZÜNE!" butonu
  const launch = getLaunchButtonRect();
  const launchHover = pointInRect(input.mouseX, input.mouseY, launch);
  ctx.fillStyle = launchHover ? '#ffe08a' : '#ffae52';
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(launch.x, launch.y, launch.w, launch.h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#120d05';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('GÖKYÜZÜNE! →', launch.x + launch.w / 2, launch.y + launch.h / 2);

  if (world.noticeTimer > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(world.noticeText, CONFIG.WIDTH / 2, 46);
  }

  ctx.restore();
}

function drawFireworkPreview(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bodyId: string,
  fuseId: string,
  hex: string,
  recipeId: string | null,
  time: number,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 24, 0.96)';
  ctx.strokeStyle = hex;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, w - 2, h - 2, 11);
  ctx.clip();

  ctx.fillStyle = 'rgba(180, 198, 240, 0.65)';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CANLI FİŞEK ÖNİZLEMESİ', x + 12, y + 15);

  const cycle = (time * 0.55) % 1;
  const startX = x + 38;
  const targetX = x + w - 76;
  const baseY = y + h * 0.64;

  ctx.fillStyle = '#ffae52';
  ctx.beginPath();
  ctx.arc(startX - 10, baseY, 5, 0, Math.PI * 2);
  ctx.fill();

  const drawBurst = (bx: number, by: number, p: number, maxR: number): void => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hex;
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.lineWidth = 2.5 * (1 - p) + 0.5;
    ctx.beginPath();
    ctx.arc(bx, by, maxR * (0.25 + p * 0.75), 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI * 2) / 10 + 0.3;
      const dist = maxR * p;
      ctx.fillStyle = k % 3 === 0 ? '#ffffff' : hex;
      ctx.beginPath();
      ctx.arc(bx + Math.cos(a) * dist, by + Math.sin(a) * dist, 2.2 * (1 - p * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  if (cycle < 0.48) {
    const t = cycle / 0.48;
    const px = startX + (targetX - startX) * (bodyId === 'topac' ? Math.min(1, t * 1.6) : t);
    const py = bodyId === 'mortar' ? baseY - Math.sin(t * Math.PI) * 34 : baseY;

    if (bodyId === 'mortar') {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(px, baseY + 4, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.arc(px, py, bodyId === 'topac' ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();

    if (bodyId === 'topac' && t > 0.6) {
      ctx.strokeStyle = hex;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 16, time * 14, time * 14 + Math.PI * 1.4);
      ctx.stroke();
    }
  } else {
    const p = (cycle - 0.48) / 0.52;
    const maxR = bodyId === 'mortar' ? 32 : 24;
    if (p < 0.55) {
      drawBurst(targetX, baseY, p / 0.55, maxR);
    }
    if (fuseId === 'cift' && p > 0.35) {
      const p2 = (p - 0.35) / 0.65;
      if (recipeId === 'kaos_kivilcimi') {
        for (let k = 0; k < 5; k++) {
          const a = (k * Math.PI * 2) / 5;
          drawBurst(targetX + Math.cos(a) * 18, baseY + Math.sin(a) * 12, p2, 13);
        }
      } else {
        drawBurst(targetX, baseY, p2, maxR * 0.8);
      }
    }
  }

  ctx.restore();
}
