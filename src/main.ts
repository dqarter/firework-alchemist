import './style.css';
import { CONFIG } from './config';
import { ENEMIES } from './data/enemies';
import {
  BODY_IDS,
  BODY_PARTS,
  COLOR_IDS,
  COLOR_PARTS,
  FUSE_IDS,
  FUSE_PARTS,
  POWDER_IDS,
  POWDER_PARTS,
  SLOT_LABELS,
} from './data/parts';
import { createCamera, resizeCanvas, updateCamera } from './systems/camera';
import { updateDelayedExplosions } from './systems/combat';
import { queueEdgeSpawn, updateEnemies, updateSpawns } from './systems/enemyAI';
import { updateHeat } from './systems/firework';
import { bindInput, createInput } from './systems/input';
import { updateParticles } from './systems/particles';
import { clamp, createPlayer, tryDash, updatePlayer } from './systems/player';
import { fireWeapon, updateProjectiles } from './systems/projectiles';
import type { Enemy, Player, SlotType, Star, WorldState } from './types';
import { drawDeadOverlay, drawElementSymbol, drawHUD } from './ui/hud';

const canvasEl = document.getElementById('game');
if (!(canvasEl instanceof HTMLCanvasElement)) {
  throw new Error('Canvas #game bulunamadı');
}
const canvas: HTMLCanvasElement = canvasEl;
const ctxOrNull = canvas.getContext('2d');
if (!ctxOrNull) {
  throw new Error('2D bağlamı başlatılamadı');
}
const ctx: CanvasRenderingContext2D = ctxOrNull;

function createStars(): Star[] {
  const list: Star[] = [];
  for (let i = 0; i < 95; i++) {
    list.push({
      x: Math.random() * CONFIG.WIDTH,
      y: Math.random() * CONFIG.HEIGHT,
      r: 0.7 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 2.2,
    });
  }
  return list;
}

const world: WorldState = {
  phase: 'PLAYING',
  time: 0,
  kills: 0,
  spawnTimer: 0.5,
  noticeText: '',
  noticeTimer: 0,
  player: createPlayer(),
  loadout: {
    body: 'roket',
    powder: 'standart',
    fuse: 'kisa',
    color: 'kirmizi',
  },
  partLevels: {},
  projectiles: [],
  delayedExplosions: [],
  explosions: [],
  lightningBolts: [],
  enemies: [],
  enemyProjectiles: [],
  spawns: [],
  pickups: [],
  particles: [],
  dashGhosts: [],
  stars: createStars(),
  camera: createCamera(),
};

const input = createInput();

function resetGame(): void {
  world.phase = 'PLAYING';
  world.time = 0;
  world.kills = 0;
  world.spawnTimer = 0.5;
  world.noticeText = '';
  world.noticeTimer = 0;
  world.camera.shakeMag = 0;
  world.camera.shakeTimer = 0;
  world.player = createPlayer();
  world.projectiles.length = 0;
  world.delayedExplosions.length = 0;
  world.explosions.length = 0;
  world.lightningBolts.length = 0;
  world.enemies.length = 0;
  world.enemyProjectiles.length = 0;
  world.spawns.length = 0;
  world.pickups.length = 0;
  world.particles.length = 0;
  world.dashGhosts.length = 0;

  for (let i = 0; i < 3; i++) {
    queueEdgeSpawn(world, 'golgecik');
  }
}

// STAGE2_TEMP: 1-4 tuşlarıyla parça değiştirme (Aşama 3'te kaldırılacak)
function cyclePart(slot: SlotType): void {
  let name = '';
  if (slot === 'body') {
    const next = BODY_IDS[(BODY_IDS.indexOf(world.loadout.body) + 1) % BODY_IDS.length];
    world.loadout.body = next;
    name = BODY_PARTS[next].name;
  } else if (slot === 'powder') {
    const next = POWDER_IDS[(POWDER_IDS.indexOf(world.loadout.powder) + 1) % POWDER_IDS.length];
    world.loadout.powder = next;
    name = POWDER_PARTS[next].name;
  } else if (slot === 'fuse') {
    const next = FUSE_IDS[(FUSE_IDS.indexOf(world.loadout.fuse) + 1) % FUSE_IDS.length];
    world.loadout.fuse = next;
    name = FUSE_PARTS[next].name;
  } else {
    const next = COLOR_IDS[(COLOR_IDS.indexOf(world.loadout.color) + 1) % COLOR_IDS.length];
    world.loadout.color = next;
    name = COLOR_PARTS[next].name;
  }
  world.noticeText = `${SLOT_LABELS[slot]}: ${name}`;
  world.noticeTimer = 1.6;
}

bindInput(canvas, input, {
  onKeyDown: (code, e) => {
    if (code === 'Space') {
      e.preventDefault();
      if (world.phase === 'PLAYING') tryDash(world, input);
      else resetGame();
    }
    if (code === 'KeyR' && world.phase === 'DEAD') {
      resetGame();
    }
    if (world.phase === 'PLAYING') {
      if (code === 'Digit1') cyclePart('body');
      else if (code === 'Digit2') cyclePart('powder');
      else if (code === 'Digit3') cyclePart('fuse');
      else if (code === 'Digit4') cyclePart('color');
    }
  },
  onMouseDown: () => {
    if (world.phase === 'DEAD') resetGame();
  },
});

window.addEventListener('resize', () => resizeCanvas(canvas, world.camera));
resizeCanvas(canvas, world.camera);

function update(dt: number): void {
  world.time += dt;
  if (world.noticeTimer > 0) world.noticeTimer = Math.max(0, world.noticeTimer - dt);
  updateCamera(world.camera, dt);

  if (world.phase !== 'PLAYING') {
    updateParticles(world, dt);
    return;
  }

  updatePlayer(world, input, dt);
  updateHeat(world.player, dt);

  if (
    input.mouseDown &&
    world.player.fireCooldown <= 0 &&
    world.player.overheatLockTimer <= 0
  ) {
    fireWeapon(world, input);
  }

  updateSpawns(world, dt);
  updateDelayedExplosions(world, dt);
  updateProjectiles(world, dt);
  updateEnemies(world, dt);
  updateParticles(world, dt);
}

function drawJaggedLine(x1: number, y1: number, x2: number, y2: number): void {
  const segs = 5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const mx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 16;
    const my = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 16;
    ctx.lineTo(mx, my);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawPlayer(p: Player): void {
  if (p.iframeTimer > 0 && p.dashTimer <= 0 && Math.floor(world.time * 22) % 2 === 0) {
    return;
  }

  const activeHex = COLOR_PARTS[world.loadout.color].hex;

  ctx.save();
  ctx.translate(p.x, p.y);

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

function drawGolgecik(e: Enemy): void {
  const def = ENEMIES[e.typeId];
  ctx.save();
  ctx.translate(e.x, e.y);

  const segments = 12;
  ctx.beginPath();
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const wobble = Math.sin(world.time * 12 + e.wobblePhase + i * 2.1) * 2.2;
    const r = e.radius + wobble;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  if (e.hitFlash > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
  } else {
    ctx.fillStyle = e.freezeTimer > 0 ? '#1b3556' : def.color;
    ctx.strokeStyle = e.freezeTimer > 0 ? '#6ad8ff' : def.stroke;
  }
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();

  if (e.hitFlash <= 0) {
    const look = Math.atan2(world.player.y - e.y, world.player.x - e.x);
    const ex = Math.cos(look) * 4;
    const ey = Math.sin(look) * 4;
    const px = -Math.sin(look) * 4;
    const py = Math.cos(look) * 4;
    ctx.fillStyle = def.eyeColor;
    ctx.beginPath();
    ctx.arc(ex + px, ey + py, 2.2, 0, Math.PI * 2);
    ctx.arc(ex - px, ey - py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  let iconOffset = 0;
  if (e.burnTimer > 0) {
    drawElementSymbol(ctx, 'flame', -6 + iconOffset, -e.radius - 18, 5.5, '#ff5c3b');
    iconOffset += 12;
  }
  if (e.freezeTimer > 0) {
    drawElementSymbol(ctx, 'snow', -6 + iconOffset, -e.radius - 18, 5.5, '#3bc8ff');
  }

  if (e.hp < e.maxHp) {
    const bw = 28;
    const bh = 4;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-bw / 2, -e.radius - 10, bw, bh);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(-bw / 2, -e.radius - 10, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
  }

  ctx.restore();
}

function render(): void {
  ctx.save();

  if (world.camera.shakeTimer > 0 && world.camera.shakeMag > 0) {
    const sx = (Math.random() - 0.5) * 2 * world.camera.shakeMag;
    const sy = (Math.random() - 0.5) * 2 * world.camera.shakeMag;
    ctx.translate(sx, sy);
  }

  const bg = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
  bg.addColorStop(0, '#05060f');
  bg.addColorStop(1, '#0d1030');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, CONFIG.WIDTH + 40, CONFIG.HEIGHT + 40);

  ctx.strokeStyle = 'rgba(130, 150, 255, 0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 64; x < CONFIG.WIDTH; x += 64) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CONFIG.HEIGHT);
  }
  for (let y = 64; y < CONFIG.HEIGHT; y += 64) {
    ctx.moveTo(0, y);
    ctx.lineTo(CONFIG.WIDTH, y);
  }
  ctx.stroke();

  for (let i = 0; i < world.stars.length; i++) {
    const st = world.stars[i];
    const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(world.time * st.speed + st.phase));
    ctx.fillStyle = `rgba(220, 232, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < world.spawns.length; i++) {
    const s = world.spawns[i];
    const prog = 1 - s.timer / s.maxTimer;
    ctx.strokeStyle = `rgba(180, 110, 255, ${0.25 + prog * 0.65})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 28 - prog * 13, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < world.projectiles.length; i++) {
    const b = world.projectiles[i];
    if (b.kind === 'mortar') {
      const t = clamp(b.elapsed / b.flightTime, 0, 1);
      ctx.save();
      ctx.strokeStyle = b.stats.color.hex;
      ctx.globalAlpha = 0.28 + t * 0.45;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(b.targetX, b.targetY, b.stats.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = b.stats.color.hex;
      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(b.targetX, b.targetY, b.stats.radius * t, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (b.kind === 'topac' && b.state === 'spinning') {
      ctx.save();
      ctx.strokeStyle = b.stats.color.hex;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.stats.radius * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (let i = 0; i < world.delayedExplosions.length; i++) {
    const d = world.delayedExplosions[i];
    const t = 1 - d.timer / d.maxTimer;
    ctx.save();
    ctx.strokeStyle = d.colorPart.hex;
    ctx.globalAlpha = 0.35 + t * 0.5;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius * (0.4 + t * 0.6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < world.pickups.length; i++) {
    const c = world.pickups[i];
    const pulse = 5 + Math.sin(world.time * 7 + c.phase) * 1.5;
    ctx.fillStyle = '#5cff8d';
    ctx.beginPath();
    ctx.arc(c.x, c.y, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c.x, c.y, pulse * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  for (let i = 0; i < world.enemies.length; i++) {
    drawGolgecik(world.enemies[i]);
  }

  for (let i = 0; i < world.dashGhosts.length; i++) {
    const g = world.dashGhosts[i];
    const a = (g.life / g.maxLife) * 0.35;
    ctx.fillStyle = `rgba(255, 210, 125, ${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(g.x, g.y, CONFIG.PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }

  if (world.phase === 'PLAYING') {
    drawPlayer(world.player);
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < world.projectiles.length; i++) {
    const b = world.projectiles[i];
    const hex = b.stats.color.hex;
    if (b.kind === 'roket') {
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5e0';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.75, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'mortar') {
      const drawY = b.y - b.z;
      const scale = 1 + (b.z / CONFIG.MORTAR_ARC_HEIGHT) * 0.55;
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(b.x, drawY, (b.radius + 3) * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, drawY, b.radius * 0.7 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'topac') {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spinAngle);
      ctx.strokeStyle = hex;
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.stroke();
      }
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  for (let i = 0; i < world.lightningBolts.length; i++) {
    const bolt = world.lightningBolts[i];
    const a = bolt.life / bolt.maxLife;
    ctx.strokeStyle = bolt.color;
    ctx.globalAlpha = a;
    ctx.lineWidth = 3.5;
    drawJaggedLine(bolt.x1, bolt.y1, bolt.x2, bolt.y2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    drawJaggedLine(bolt.x1, bolt.y1, bolt.x2, bolt.y2);
  }

  for (let i = 0; i < world.explosions.length; i++) {
    const ex = world.explosions[i];
    const t = ex.life / ex.maxLife;
    const r = ex.radius * (0.35 + (1 - t) * 0.65);
    ctx.strokeStyle = ex.color;
    ctx.globalAlpha = t * 0.9;
    ctx.lineWidth = 4 * t + 1;
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
    ctx.stroke();
    if (t > 0.65) {
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = (t - 0.65) * 2.2;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < world.particles.length; i++) {
    const pt = world.particles[i];
    const alpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();

  drawHUD(ctx, world);
  if (world.phase === 'DEAD') {
    drawDeadOverlay(ctx, world);
  }
}

let lastTimestamp = 0;
function loop(timestamp: number): void {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const rawDt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  const dt = Math.min(rawDt, CONFIG.MAX_DT);

  update(dt);
  render();
  requestAnimationFrame(loop);
}

resetGame();
requestAnimationFrame(loop);
