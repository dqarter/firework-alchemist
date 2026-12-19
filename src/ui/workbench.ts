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
    ctx.roundRect(60, slotY, 390, 92, 12);
    ctx.fill();
    ctx.stroke();

    // Sol ikon kutusu
    ctx.fillStyle = 'rgba(8, 12, 28, 0.85)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(74, slotY + 14, 64, 64, 10);
    ctx.fill();
    ctx.stroke();
    drawPartIcon(ctx, eqId, 106, slotY + 46, 22, accent);

    ctx.fillStyle = 'rgba(180, 198, 240, 0.72)';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(SLOT_LABELS[slot], 152, slotY + 22);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`${def.name} ${formatLevelRoman(lvl)}`, 152, slotY + 46);

    ctx.fillStyle = '#ffd27d';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('★'.repeat(lvl), 436, slotY + 22);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(215, 226, 255, 0.76)';
    ctx.font = '11px monospace';
    ctx.fillText(def.desc.slice(0, 38), 152, slotY + 72);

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

    drawPartIcon(ctx, btn.partId, btn.rect.x + 28, btn.rect.y + 33, 17, accent);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(
      `${def.name} ${formatLevelRoman(lvl)}`,
      btn.rect.x + 54,
      btn.rect.y + 24,
    );

    ctx.fillStyle = equipped ? '#ffd27d' : 'rgba(190, 206, 240, 0.72)';
    ctx.font = '11px monospace';
    ctx.fillText(
      equipped ? '★ TAKILI' : 'Takmak için tıkla',
      btn.rect.x + 54,
      btn.rect.y + 47,
    );
  }

  // ALT: Özet İstatistikler + Canlı Fişek Önizlemesi + "Gökyüzüne!" butonu
  const barY = CONFIG.HEIGHT - 108;
  const statsW = 580;
  ctx.fillStyle = 'rgba(12, 16, 34, 0.95)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(60, barY, statsW, 82, 10);
  ctx.fill();
  ctx.stroke();

  const statItems: [string, string][] = [
    ['HASAR', `${Math.round(stats.damage)}`],
    ['ATIŞ / SN', stats.fireRate.toFixed(2)],
    ['ISI / ATIŞ', `+${stats.heatPerShot}`],
    ['YARIÇAP', `${Math.round(stats.radius)} px`],
    ['MENZİL', `${Math.round(stats.range)} px`],
  ];

  const colW = (statsW - 20) / statItems.length;
  for (let i = 0; i < statItems.length; i++) {
    const cx = 70 + colW * i + colW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(180, 198, 240, 0.72)';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(statItems[i][0], cx, barY + 26);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(statItems[i][1], cx, barY + 56);
  }

  // Canlı Fişek Önizleme kutusu (Bölüm 13)
  drawFireworkPreview(ctx, 656, barY, 316, 82, stats.body.id, stats.fuse.id, stats.color.hex, stats.recipeId, world.time);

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
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, w - 2, h - 2, 9);
  ctx.clip();

  ctx.fillStyle = 'rgba(180, 198, 240, 0.55)';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CANLI ÖNİZLEME', x + 10, y + 14);

  const cycle = (time * 0.55) % 1; // ~1.8 sn döngü
  const startX = x + 36;
  const targetX = x + w - 76;
  const baseY = y + h * 0.62;

  // Küçük atıcı noktası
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
    const py =
      bodyId === 'mortar' ? baseY - Math.sin(t * Math.PI) * 32 : baseY;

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
    const maxR = bodyId === 'mortar' ? 30 : 22;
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
