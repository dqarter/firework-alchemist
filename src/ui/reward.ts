import { CONFIG } from '../config';
import { formatLevelRoman, getPartDef } from '../data/parts';
import { computeFireworkStats } from '../systems/firework';
import type {
  AnyPartId,
  BodyPartId,
  ColorPartId,
  FireworkLoadout,
  FusePartId,
  InputState,
  PartLevels,
  PowderPartId,
  RewardCard,
  WorldState,
} from '../types';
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

function getRewardCardRects(count: number): Rect[] {
  const cardW = 320;
  const cardH = 330;
  const gap = 36;
  const totalW = cardW * count + gap * Math.max(0, count - 1);
  const startX = (CONFIG.WIDTH - totalW) / 2;
  const y = 160;
  const list: Rect[] = [];
  for (let i = 0; i < count; i++) {
    list.push({ x: startX + i * (cardW + gap), y, w: cardW, h: cardH });
  }
  return list;
}

export function handleRewardClick(
  world: WorldState,
  x: number,
  y: number,
  onPick: (card: RewardCard) => void,
): void {
  const rects = getRewardCardRects(world.rewardChoices.length);
  for (let i = 0; i < rects.length; i++) {
    if (pointInRect(x, y, rects[i])) {
      onPick(world.rewardChoices[i]);
      return;
    }
  }
}

interface StatDiff {
  label: string;
  before: string;
  after: string;
  better: boolean;
}

function buildComparison(
  world: WorldState,
  card: RewardCard,
): { header: string; diffs: StatDiff[] } | null {
  if (!card.partId || (card.kind !== 'new_part' && card.kind !== 'upgrade_part')) {
    return null;
  }

  const def = getPartDef(card.partId);
  const curStats = computeFireworkStats(world.loadout, world.partLevels);

  const nextLoadout: FireworkLoadout = { ...world.loadout };
  const nextLevels: PartLevels = { ...world.partLevels };

  if (card.kind === 'upgrade_part') {
    nextLevels[card.partId] = Math.min(3, (world.partLevels[card.partId] ?? 1) + 1);
  } else {
    nextLevels[card.partId] = 1;
  }

  // Karşılaştırma için bu parçayı takılı varsay
  const eqId: AnyPartId =
    def.slot === 'body'
      ? world.loadout.body
      : def.slot === 'powder'
        ? world.loadout.powder
        : def.slot === 'fuse'
          ? world.loadout.fuse
          : world.loadout.color;

  if (def.slot === 'body') nextLoadout.body = card.partId as BodyPartId;
  else if (def.slot === 'powder') nextLoadout.powder = card.partId as PowderPartId;
  else if (def.slot === 'fuse') nextLoadout.fuse = card.partId as FusePartId;
  else nextLoadout.color = card.partId as ColorPartId;

  const nextStats = computeFireworkStats(nextLoadout, nextLevels);
  const eqDef = getPartDef(eqId);
  const eqLvl = world.partLevels[eqId] ?? 1;

  const header =
    card.kind === 'upgrade_part'
      ? `Yükseltme: ${def.name} ${formatLevelRoman(world.partLevels[card.partId] ?? 1)} → ${formatLevelRoman(nextLevels[card.partId] ?? 2)}`
      : `Şu an takılı: ${eqDef.name} ${formatLevelRoman(eqLvl)}`;

  const diffs: StatDiff[] = [];
  const pushNum = (
    label: string,
    a: number,
    b: number,
    decimals: number,
    higherIsBetter: boolean,
  ): void => {
    if (Math.abs(b - a) < (decimals === 0 ? 0.5 : 0.05)) return;
    diffs.push({
      label,
      before: decimals === 0 ? `${Math.round(a)}` : a.toFixed(decimals),
      after: decimals === 0 ? `${Math.round(b)}` : b.toFixed(decimals),
      better: higherIsBetter ? b > a : b < a,
    });
  };

  pushNum('Hasar', curStats.damage, nextStats.damage, 0, true);
  pushNum('Atış/sn', curStats.fireRate, nextStats.fireRate, 2, true);
  pushNum('Isı/atış', curStats.heatPerShot, nextStats.heatPerShot, 0, false);
  pushNum('Yarıçap', curStats.radius, nextStats.radius, 0, true);
  pushNum('Menzil', curStats.range, nextStats.range, 0, true);

  if (diffs.length === 0 && def.slot === 'color') {
    diffs.push({
      label: 'Element',
      before: `${curStats.color.name}`,
      after: `${nextStats.color.name} (+%30 etki)`,
      better: true,
    });
  }

  return { header, diffs };
}

export function drawRewardScreen(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  input: InputState,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 18, 0.88)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(`ODA ${world.roomIndex} ÖDÜLÜ`, CONFIG.WIDTH / 2, 76);

  ctx.fillStyle = 'rgba(210, 224, 255, 0.75)';
  ctx.font = '15px monospace';
  ctx.fillText('Bir kart seç. Parça kartının üzerine gelerek mevcut fişeğinle karşılaştır.', CONFIG.WIDTH / 2, 114);

  const rects = getRewardCardRects(world.rewardChoices.length);
  let hoveredCard: RewardCard | null = null;

  for (let i = 0; i < world.rewardChoices.length; i++) {
    const card = world.rewardChoices[i];
    const base = rects[i];
    const hover = pointInRect(input.mouseX, input.mouseY, base);
    if (hover) hoveredCard = card;

    const scale = hover ? 1.03 : 1;
    const cx = base.x + base.w / 2;
    const cy = base.y + base.h / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-base.w / 2, -base.h / 2);

    ctx.fillStyle = hover ? 'rgba(24, 30, 62, 0.98)' : 'rgba(13, 17, 36, 0.95)';
    ctx.strokeStyle = hover ? card.accent : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = hover ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, base.w, base.h, 14);
    ctx.fill();
    ctx.stroke();

    // Üst etiket
    ctx.fillStyle = card.accent;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(card.subtitle, base.w / 2, 30);

    // Orta ikon
    drawCardIcon(ctx, card, base.w / 2, 108);

    // Başlık
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px monospace';
    ctx.fillText(card.title, base.w / 2, 176);

    // Açıklama
    ctx.fillStyle = 'rgba(220, 232, 255, 0.85)';
    ctx.font = '13px monospace';
    drawWrapped(ctx, card.desc, base.w / 2, 218, base.w - 42, 19);

    // Seçim bandı
    ctx.fillStyle = hover ? card.accent : 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.roundRect(28, base.h - 52, base.w - 56, 34, 8);
    ctx.fill();
    ctx.fillStyle = hover ? '#060812' : '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('SEÇ', base.w / 2, base.h - 35);

    ctx.restore();
  }

  // Alt karşılaştırma paneli (Bölüm 12)
  if (hoveredCard) {
    const cmp = buildComparison(world, hoveredCard);
    if (cmp) {
      const px = 140;
      const py = 528;
      const pw = CONFIG.WIDTH - 280;
      const ph = 136;

      ctx.fillStyle = 'rgba(10, 14, 30, 0.94)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd27d';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(cmp.header, CONFIG.WIDTH / 2, py + 32);

      if (cmp.diffs.length === 0) {
        ctx.fillStyle = 'rgba(220, 232, 255, 0.8)';
        ctx.font = '14px monospace';
        ctx.fillText('Bu parça davranış değişikliği sağlar (stat farkı yok).', CONFIG.WIDTH / 2, py + 82);
      } else {
        const colW = Math.min(220, (pw - 40) / cmp.diffs.length);
        const startX = CONFIG.WIDTH / 2 - (colW * cmp.diffs.length) / 2;
        for (let i = 0; i < cmp.diffs.length; i++) {
          const d = cmp.diffs[i];
          const cx = startX + colW * i + colW / 2;
          ctx.fillStyle = 'rgba(180, 198, 240, 0.78)';
          ctx.font = '12px monospace';
          ctx.fillText(d.label, cx, py + 68);

          ctx.fillStyle = d.better ? '#4ce08a' : '#ff5a67';
          ctx.font = 'bold 15px monospace';
          const arrow = d.better ? '▲' : '▼';
          ctx.fillText(`${d.before} → ${d.after} ${arrow}`, cx, py + 96);
        }
      }
    }
  }

  ctx.restore();
}

function drawCardIcon(
  ctx: CanvasRenderingContext2D,
  card: RewardCard,
  cx: number,
  cy: number,
): void {
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 44);
  glow.addColorStop(0, card.accent);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = 'rgba(12, 16, 36, 0.9)';
  ctx.strokeStyle = card.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (card.partId) {
    drawPartIcon(ctx, card.partId, cx, cy, 26, card.accent);
  } else if (card.kind === 'passive') {
    ctx.fillStyle = card.accent;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? 18 : 8;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (card.kind === 'heal') {
    ctx.fillStyle = '#4ce08a';
    ctx.fillRect(cx - 5, cy - 16, 10, 32);
    ctx.fillRect(cx - 16, cy - 5, 32, 10);
  } else if (card.kind === 'cooler') {
    drawElementSymbol(ctx, 'snow', cx, cy, 18, '#5ce1ff');
  }
  ctx.restore();
}

function drawWrapped(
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
