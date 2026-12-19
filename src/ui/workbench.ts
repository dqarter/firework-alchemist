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
import { drawElementSymbol } from './hud';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface InvButton {
  partId: AnyPartId;
  rect: Rect;
}

function pointInRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function getLaunchButtonRect(): Rect {
  return { x: CONFIG.WIDTH - 290, y: CONFIG.HEIGHT - 92, w: 230, h: 56 };
}

function getTabRect(slotIdx: 0 | 1): Rect {
  return { x: 60 + slotIdx * 200, y: 102, w: 188, h: 32 };
}

function getSlotIds(slot: SlotType): readonly AnyPartId[] {
  if (slot === 'body') return BODY_IDS;
  if (slot === 'powder') return POWDER_IDS;
  if (slot === 'fuse') return FUSE_IDS;
  return COLOR_IDS;
}

function getEquippedId(world: WorldState, slot: SlotType): AnyPartId {
  const active = world.loadouts[world.dualActiveInRun ? world.workbenchSlot : 0];
  if (slot === 'body') return active.body;
  if (slot === 'powder') return active.powder;
  if (slot === 'fuse') return active.fuse;
  return active.color;
}

function getInventoryButtons(world: WorldState): InvButton[] {
  const buttons: InvButton[] = [];
  const startX = 500;
  let y = 136;

  for (const slot of SLOT_ORDER) {
    const ownedInSlot = getSlotIds(slot).filter((id) => world.ownedParts.includes(id));
    let x = startX;
    for (const partId of ownedInSlot) {
      buttons.push({
        partId,
        rect: { x, y: y + 26, w: 222, h: 66 },
      });
      x += 238;
    }
    y += 108;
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

  if (world.dualActiveInRun) {
    if (pointInRect(x, y, getTabRect(0))) {
      world.workbenchSlot = 0;
      return;
    }
    if (pointInRect(x, y, getTabRect(1))) {
      world.workbenchSlot = 1;
      return;
    }
  }

  const buttons = getInventoryButtons(world);
  for (const btn of buttons) {
    if (pointInRect(x, y, btn.rect)) {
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
  const editedLoadout = world.loadouts[world.dualActiveInRun ? world.workbenchSlot : 0];
  const stats = computeFireworkStats(editedLoadout, world.partLevels);
  const activeRecipe = findActiveRecipe(editedLoadout);

  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 18, 0.92)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // Üst başlık
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('ATÖLYE TEZGÂHI', 60, 56);

  ctx.fillStyle = 'rgba(205, 220, 255, 0.72)';
  ctx.font = '14px monospace';
  ctx.fillText(
    'Sağdaki envanterden bir parçaya tıklayarak fişeğini yeniden kur.',
    60,
    88,
  );

  // Sağ üst: Sıradaki oda ve saat
  ctx.textAlign = 'right';
  ctx.fillStyle = world.roomIndex > 5 ? '#ff7b9c' : '#ffd27d';
  ctx.font = 'bold 18px monospace';
  const nextLabel = world.roomIndex > 5 ? 'BOSS: EBEDİ GECE' : `ODA ${world.roomIndex}/5`;
  ctx.fillText(
    `SIRADAKİ: ${nextLabel}  ·  ${formatClock(world.clockMinutes)}`,
    CONFIG.WIDTH - 60,
    56,
  );

  // SOL: 4 Yuva dikey sıralı (İkinci Fişek açıksa Fişek A / B sekmeleri)
  ctx.textAlign = 'left';
  if (world.dualActiveInRun) {
    const labels: [string, string] = ['FİŞEK A', 'FİŞEK B'];
    for (let s = 0 as 0 | 1; s < 2; s = (s + 1) as 0 | 1) {
      const r = getTabRect(s);
      const selected = world.workbenchSlot === s;
      const hover = pointInRect(input.mouseX, input.mouseY, r);
      const tabHex = COLOR_PARTS[world.loadouts[s].color].hex;
      ctx.fillStyle = selected
        ? 'rgba(34, 42, 78, 0.98)'
        : hover
          ? 'rgba(24, 30, 56, 0.92)'
          : 'rgba(12, 16, 34, 0.85)';
      ctx.strokeStyle = selected ? tabHex : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = selected ? '#ffffff' : 'rgba(200, 214, 255, 0.72)';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(labels[s], r.x + r.w / 2, r.y + r.h / 2);
    }
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = 'rgba(180, 198, 240, 0.75)';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('TAKILI FİŞEK (4 YUVA)', 60, 126);
  }

  let slotY = 148;
  for (const slot of SLOT_ORDER) {
    const eqId = getEquippedId(world, slot);
    const def = getPartDef(eqId);
    const lvl = world.partLevels[eqId] ?? 1;
    const accent = def.slot === 'color' ? COLOR_PARTS[def.id].hex : stats.color.hex;

    ctx.fillStyle = 'rgba(18, 23, 46, 0.95)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(60, slotY, 390, 92, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(180, 198, 240, 0.7)';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(SLOT_LABELS[slot], 78, slotY + 22);

    if (def.slot === 'color') {
      drawElementSymbol(ctx, def.symbol, 424, slotY + 34, 12, def.hex);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`${def.name} ${formatLevelRoman(lvl)}`, 78, slotY + 48);

    ctx.fillStyle = 'rgba(215, 226, 255, 0.78)';
    ctx.font = '12px monospace';
    ctx.fillText(def.desc, 78, slotY + 74);

    slotY += 108;
  }

  // SAĞ: Envanter (yuva türüne göre gruplanmış)
  ctx.fillStyle = 'rgba(180, 198, 240, 0.75)';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`ENVANTER (${world.ownedParts.length}/12 PARÇA)`, 500, 126);

  let groupY = 136;
  for (const slot of SLOT_ORDER) {
    ctx.fillStyle = 'rgba(200, 214, 255, 0.6)';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(SLOT_LABELS[slot], 500, groupY + 12);
    groupY += 108;
  }

  const invButtons = getInventoryButtons(world);
  for (const btn of invButtons) {
    const def = getPartDef(btn.partId);
    const lvl = world.partLevels[btn.partId] ?? 1;
    const equipped = getEquippedId(world, def.slot) === btn.partId;
    const hover = pointInRect(input.mouseX, input.mouseY, btn.rect);
    const accent = def.slot === 'color' ? COLOR_PARTS[def.id].hex : '#6ecbff';

    ctx.fillStyle = equipped
      ? 'rgba(42, 54, 96, 0.96)'
      : hover
        ? 'rgba(28, 36, 68, 0.95)'
        : 'rgba(14, 18, 36, 0.92)';
    ctx.strokeStyle = equipped
      ? '#ffd27d'
      : hover
        ? accent
        : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = equipped || hover ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(btn.rect.x, btn.rect.y, btn.rect.w, btn.rect.h, 8);
    ctx.fill();
    ctx.stroke();

    if (def.slot === 'color') {
      drawElementSymbol(ctx, def.symbol, btn.rect.x + 22, btn.rect.y + 24, 8, def.hex);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(
      `${def.name} ${formatLevelRoman(lvl)}`,
      btn.rect.x + (def.slot === 'color' ? 38 : 14),
      btn.rect.y + 24,
    );

    ctx.fillStyle = equipped ? '#ffd27d' : 'rgba(190, 206, 240, 0.72)';
    ctx.font = '11px monospace';
    ctx.fillText(
      equipped ? 'TAKILI' : 'Takmak için tıkla',
      btn.rect.x + 14,
      btn.rect.y + 48,
    );
  }

  // ALT: Özet İstatistikler + "Gökyüzüne!" butonu
  const barY = CONFIG.HEIGHT - 108;
  ctx.fillStyle = 'rgba(12, 16, 34, 0.95)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(60, barY, CONFIG.WIDTH - 374, 82, 10);
  ctx.fill();
  ctx.stroke();

  const statItems: [string, string][] = [
    ['HASAR', `${Math.round(stats.damage)}`],
    ['ATIŞ / SN', stats.fireRate.toFixed(2)],
    ['ISI / ATIŞ', `+${stats.heatPerShot}`],
    ['YARIÇAP', `${Math.round(stats.radius)} px`],
    ['MENZİL', `${Math.round(stats.range)} px`],
  ];

  const colW = (CONFIG.WIDTH - 394) / statItems.length;
  for (let i = 0; i < statItems.length; i++) {
    const cx = 70 + colW * i + colW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(180, 198, 240, 0.72)';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(statItems[i][0], cx, barY + 26);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(statItems[i][1], cx, barY + 56);
  }

  // Aktif tarif parlaması (Bölüm 5.8)
  if (activeRecipe) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.shadowColor = '#ffd27d';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(
      `★ AKTİF TARİF: ${activeRecipe.name} — ${activeRecipe.bonusText}`,
      60,
      barY - 16,
    );
    ctx.restore();
  }

  if (world.noticeTimer > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(world.noticeText, CONFIG.WIDTH / 2, 56);
  }

  // "Gökyüzüne!" butonu
  const launch = getLaunchButtonRect();
  const launchHover = pointInRect(input.mouseX, input.mouseY, launch);
  ctx.fillStyle = launchHover ? '#ffe08a' : '#ffae52';
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(launch.x, launch.y, launch.w, launch.h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#120d05';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('GÖKYÜZÜNE! →', launch.x + launch.w / 2, launch.y + launch.h / 2);

  ctx.restore();
}
