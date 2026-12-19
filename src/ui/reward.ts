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
  const cardW = 340;
  const cardH = 365;
  const gap = 32;
  const totalW = cardW * count + gap * Math.max(0, count - 1);
  const startX = (CONFIG.WIDTH - totalW) / 2;
  const y = 136;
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

interface Pill {
  text: string;
  color: string;
}

function getCardPills(card: RewardCard): Pill[] {
  if (card.kind === 'heal') {
    return [{ text: '+35 CAN YENİLE', color: '#4ce08a' }];
  }
  if (card.kind === 'cooler') {
    return [{ text: '+20 MAX ISI (KALICI)', color: '#5ce1ff' }];
  }
  if (card.kind === 'passive') {
    if (card.passiveId === 'kizak') {
      return [
        { text: 'HIZ +%15', color: '#4ce08a' },
        { text: 'ATILMA -%20 BEKLEME', color: '#ffd27d' },
      ];
    }
    if (card.passiveId === 'kivilcim') {
      return [
        { text: 'HASAR +%22', color: '#ffae52' },
        { text: 'YARIÇAP +%12', color: '#ffd27d' },
      ];
    }
    return [
      { text: 'SOĞUMA +%35', color: '#5ce1ff' },
      { text: 'KENDİ HASARI -%40', color: '#4ce08a' },
    ];
  }
  if (!card.partId) return [];
  const def = getPartDef(card.partId);
  if (def.slot === 'body') {
    if (def.id === 'mortar') {
      return [
        { text: 'ALAN ×1.4', color: '#4ce08a' },
        { text: 'YAYLI ATIŞ', color: '#ffd27d' },
      ];
    }
    if (def.id === 'topac') {
      return [
        { text: '1.5 SN DÖNER', color: '#5ce1ff' },
        { text: 'ÇOKLU VURUŞ', color: '#4ce08a' },
      ];
    }
    if (def.id === 'yildiz_sacici') {
      return [
        { text: '3× YELPAZE', color: '#ffae52' },
        { text: 'YAKINDA YIKICI', color: '#4ce08a' },
      ];
    }
    if (def.id === 'bumerang') {
      return [
        { text: 'GİDİP DÖNER', color: '#5ce1ff' },
        { text: 'DELİCİ YILDIZ', color: '#ffd27d' },
      ];
    }
    return [{ text: 'DÜZ & HIZLI', color: '#ffd27d' }];
  }
  if (def.slot === 'powder') {
    return [
      { text: `HASAR ×${def.damageMult}`, color: def.damageMult >= 1 ? '#4ce08a' : '#ff9f68' },
      { text: `HIZ ×${def.fireRateMult}`, color: def.fireRateMult >= 1 ? '#4ce08a' : '#ff9f68' },
      { text: `ISI +${def.heat}`, color: def.heat <= 10 ? '#5ce1ff' : '#ff6b6b' },
    ];
  }
  if (def.slot === 'fuse') {
    if (def.id === 'uzun') {
      return [
        { text: 'MENZİL ×1.5', color: '#4ce08a' },
        { text: 'YARIÇAP ×1.25', color: '#4ce08a' },
      ];
    }
    if (def.id === 'cift') {
      return [{ text: '2× PATLAMA (+%60)', color: '#ffd27d' }];
    }
    return [{ text: 'ANINDA PATLAR', color: '#5ce1ff' }];
  }
  if (def.id === 'kirmizi') return [{ text: '2 SN YANMA', color: '#ff5c3b' }];
  if (def.id === 'mavi') return [{ text: '1.5 SN DONMA', color: '#3bc8ff' }];
  return [{ text: 'ZİNCİR ŞİMŞEK', color: '#c23bff' }];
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
  const curStats = computeFireworkStats(world.loadout, world.partLevels, world.passives);
  const nextLoadout: FireworkLoadout = { ...world.loadout };
  const nextLevels: PartLevels = { ...world.partLevels };

  if (card.kind === 'upgrade_part') {
    nextLevels[card.partId] = Math.min(3, (world.partLevels[card.partId] ?? 1) + 1);
  } else {
    nextLevels[card.partId] = 1;
  }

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

  const nextStats = computeFireworkStats(nextLoadout, nextLevels, world.passives);
  const eqDef = getPartDef(eqId);
  const eqLvl = world.partLevels[eqId] ?? 1;

  const header =
    card.kind === 'upgrade_part'
      ? `YÜKSELTME ETKİSİ: ${def.name} ${formatLevelRoman(world.partLevels[card.partId] ?? 1)} → ${formatLevelRoman(nextLevels[card.partId] ?? 2)}`
      : `TAKILI PARÇA (${eqDef.name} ${formatLevelRoman(eqLvl)}) İLE KARŞILAŞTIRMA`;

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

  pushNum('HASAR', curStats.damage, nextStats.damage, 0, true);
  pushNum('ATIŞ/SN', curStats.fireRate, nextStats.fireRate, 2, true);
  pushNum('ISI/ATIŞ', curStats.heatPerShot, nextStats.heatPerShot, 0, false);
  pushNum('YARIÇAP', curStats.radius, nextStats.radius, 0, true);
  pushNum('MENZİL', curStats.range, nextStats.range, 0, true);

  return { header, diffs };
}

export function drawRewardScreen(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  input: InputState,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 16, 0.9)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Başlık
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('★ YENİ YIL GÜÇLENDİRMESİ ★', CONFIG.WIDTH / 2, 46);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('BİR ÖDÜL SEÇ', CONFIG.WIDTH / 2, 82);

  const rects = getRewardCardRects(world.rewardChoices.length);
  let hoveredCard: RewardCard | null = null;

  for (let i = 0; i < world.rewardChoices.length; i++) {
    const card = world.rewardChoices[i];
    const base = rects[i];
    const hover = pointInRect(input.mouseX, input.mouseY, base);
    if (hover) hoveredCard = card;

    const lift = hover ? -10 : 0;

    ctx.save();
    ctx.translate(base.x, base.y + lift);

    // Kart gövdesi
    ctx.fillStyle = hover ? 'rgba(22, 29, 60, 0.98)' : 'rgba(12, 16, 36, 0.96)';
    ctx.strokeStyle = hover ? card.accent : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = hover ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, base.w, base.h, 16);
    ctx.fill();
    ctx.stroke();

    // Üst renkli kategori bandı
    ctx.fillStyle = card.accent;
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.roundRect(2, 2, base.w - 4, 38, [14, 14, 0, 0]);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = card.accent;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(card.subtitle, base.w / 2, 22);

    // Büyük ikon
    drawCardIcon(ctx, card, base.w / 2, 102);

    // Başlık
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px monospace';
    ctx.fillText(card.title, base.w / 2, 168);

    // Görsel özellik hapları (pills) — 1 saniyede anlaşılır!
    const pills = getCardPills(card);
    if (pills.length > 0) {
      const pillY = 204;
      ctx.font = 'bold 11px monospace';
      const widths = pills.map((p) => ctx.measureText(p.text).width + 18);
      const totalPw = widths.reduce((a, b) => a + b, 0) + (pills.length - 1) * 8;
      let px = (base.w - totalPw) / 2;
      for (let k = 0; k < pills.length; k++) {
        const pw = widths[k];
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.strokeStyle = pills[k].color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(px, pillY - 12, pw, 24, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pills[k].color;
        ctx.fillText(pills[k].text, px + pw / 2, pillY);
        px += pw + 8;
      }
    }

    // Açıklama
    ctx.fillStyle = 'rgba(218, 230, 255, 0.85)';
    ctx.font = '13px monospace';
    drawWrapped(ctx, card.desc, base.w / 2, 248, base.w - 44, 19);

    // Alt seçim butonu
    ctx.fillStyle = hover ? card.accent : 'rgba(255, 255, 255, 0.09)';
    ctx.beginPath();
    ctx.roundRect(28, base.h - 54, base.w - 56, 38, 10);
    ctx.fill();
    ctx.fillStyle = hover ? '#060812' : '#ffffff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(hover ? '★ SEÇMEK İÇİN TIKLA ★' : 'SEÇ', base.w / 2, base.h - 35);

    ctx.restore();
  }

  // Alt karşılaştırma / bilgi çubuğu
  const px = 110;
  const py = 532;
  const pw = CONFIG.WIDTH - 220;
  const ph = 136;

  ctx.fillStyle = 'rgba(10, 14, 32, 0.94)';
  ctx.strokeStyle = hoveredCard ? hoveredCard.accent : 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 14);
  ctx.fill();
  ctx.stroke();

  const cmp = hoveredCard ? buildComparison(world, hoveredCard) : null;
  if (cmp) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(cmp.header, CONFIG.WIDTH / 2, py + 30);

    if (cmp.diffs.length === 0) {
      ctx.fillStyle = 'rgba(220, 232, 255, 0.84)';
      ctx.font = '14px monospace';
      ctx.fillText('Bu parça özel davranış veya element gücü ekler.', CONFIG.WIDTH / 2, py + 84);
    } else {
      const colW = Math.min(200, (pw - 40) / cmp.diffs.length);
      const startX = CONFIG.WIDTH / 2 - (colW * cmp.diffs.length) / 2;
      for (let i = 0; i < cmp.diffs.length; i++) {
        const d = cmp.diffs[i];
        const cx = startX + colW * i + colW / 2;
        ctx.fillStyle = 'rgba(180, 198, 240, 0.78)';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(d.label, cx, py + 66);

        ctx.fillStyle = d.better ? '#4ce08a' : '#ff5a67';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(`${d.before} → ${d.after} ${d.better ? '▲' : '▼'}`, cx, py + 98);
      }
    }
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(205, 220, 255, 0.75)';
    ctx.font = '14px monospace';
    ctx.fillText(
      hoveredCard
        ? `${hoveredCard.title}: ${hoveredCard.desc}`
        : 'Kartların üzerine gelerek mevcut fişeğinle stat karşılaştırmasını görebilirsin.',
      CONFIG.WIDTH / 2,
      py + ph / 2,
    );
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
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
  glow.addColorStop(0, card.accent);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = 'rgba(10, 14, 34, 0.92)';
  ctx.strokeStyle = card.accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (card.partId) {
    drawPartIcon(ctx, card.partId, cx, cy, 27, card.accent);
  } else if (card.kind === 'passive') {
    ctx.fillStyle = card.accent;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? 19 : 8.5;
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
