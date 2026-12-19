import './style.css';
import { CONFIG } from './config';
import { renderArena, renderBackdrop } from './render';
import {
  applyRewardCard,
  createInitialWorld,
  equipPart,
  launchCurrentRoom,
  spawnGuaranteedGiftBox,
  startRunWithKit,
  toggleSound,
  updateGiftBox,
} from './state';
import { updateBoss } from './systems/boss';
import { resizeCanvas, updateCamera } from './systems/camera';
import { updateDelayedExplosions } from './systems/combat';
import {
  spawnEnemy,
  updateEnemies,
  updateEnemyProjectiles,
  updateRainZones,
} from './systems/enemyAI';
import { updateHeat } from './systems/firework';
import { bindInput, createInput } from './systems/input';
import { updateParticles } from './systems/particles';
import { tryDash, updatePlayer } from './systems/player';
import { fireWeapon, updateProjectiles } from './systems/projectiles';
import { updateRoomSpawner } from './systems/spawner';
import { drawHUD } from './ui/hud';
import { drawKitSelect, handleKitSelectClick } from './ui/kitSelect';
import {
  drawEndScreen,
  drawMainMenu,
  drawPauseMenu,
  handleMenuClick,
} from './ui/menus';
import { drawRewardScreen, handleRewardClick } from './ui/reward';
import { drawWorkbench, handleWorkbenchClick } from './ui/workbench';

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

const world = createInitialWorld();
const input = createInput();

bindInput(canvas, input, {
  onKeyDown: (code, e) => {
    if (code === 'Escape') {
      if (world.mode === 'ROOM') {
        world.mode = 'PAUSED';
        input.mouseDown = false;
      } else if (world.mode === 'PAUSED') {
        world.mode = 'ROOM';
      }
      return;
    }

    if (code === 'Space' && world.mode === 'ROOM') {
      e.preventDefault();
      tryDash(world, input);
    }
  },
  onMouseDown: (x, y) => {
    if (world.mode === 'MENU' || world.mode === 'PAUSED' || world.mode === 'GAME_OVER' || world.mode === 'VICTORY') {
      handleMenuClick(world, x, y, {
        onPlay: () => {
          world.mode = 'KIT_SELECT';
        },
        onResume: () => {
          world.mode = 'ROOM';
        },
        onRestart: () => {
          world.mode = 'KIT_SELECT';
        },
        onMainMenu: () => {
          world.mode = 'MENU';
        },
        onToggleSound: () => {
          toggleSound(world);
        },
      });
      return;
    }

    if (world.mode === 'KIT_SELECT') {
      handleKitSelectClick(
        x,
        y,
        (kitId) => startRunWithKit(world, kitId),
        () => {
          world.mode = 'MENU';
        },
      );
      return;
    }

    if (world.mode === 'REWARD') {
      handleRewardClick(world, x, y, (card) => applyRewardCard(world, card));
      return;
    }

    if (world.mode === 'WORKBENCH') {
      handleWorkbenchClick(
        world,
        x,
        y,
        (partId) => equipPart(world, partId),
        () => launchCurrentRoom(world),
      );
    }
  },
});

window.addEventListener('resize', () => resizeCanvas(canvas, world.camera));
resizeCanvas(canvas, world.camera);

function update(dt: number): void {
  world.time += dt;
  if (world.noticeTimer > 0) world.noticeTimer = Math.max(0, world.noticeTimer - dt);
  updateCamera(world.camera, dt);

  if (world.mode === 'ROOM') {
    world.runTime += dt;
    updatePlayer(world, input, dt);
    updateHeat(world.player, dt);

    if (
      input.mouseDown &&
      world.player.fireCooldown <= 0 &&
      world.player.overheatLockTimer <= 0
    ) {
      fireWeapon(world, input);
    }

    if (world.boss && world.boss.active) {
      // Boss odasında da uyarı halkalarından gelen düşmanlar doğsun
      for (let i = world.spawns.length - 1; i >= 0; i--) {
        world.spawns[i].timer -= dt;
        if (world.spawns[i].timer <= 0) {
          const sp = world.spawns[i];
          world.spawns.splice(i, 1);
          spawnEnemy(world, sp.typeId, sp.x, sp.y);
        }
      }
      updateBoss(world, dt);
    } else {
      updateRoomSpawner(world, dt, () => {
        spawnGuaranteedGiftBox(world);
      });
      updateGiftBox(world, dt);
    }
    updateRainZones(world, dt);
    updateEnemyProjectiles(world, dt);
    updateDelayedExplosions(world, dt);
    updateProjectiles(world, dt);
    updateEnemies(world, dt);
    updateParticles(world, dt);
  } else if (world.mode === 'GAME_OVER' || world.mode === 'VICTORY') {
    updateParticles(world, dt);
  }
}

function render(): void {
  if (world.mode === 'MENU') {
    renderBackdrop(ctx, world);
    drawMainMenu(ctx, world, input);
  } else if (world.mode === 'KIT_SELECT') {
    renderBackdrop(ctx, world);
    drawKitSelect(ctx, world, input);
  } else if (world.mode === 'WORKBENCH') {
    renderBackdrop(ctx, world);
    drawWorkbench(ctx, world, input);
  } else if (world.mode === 'REWARD') {
    renderArena(ctx, world);
    drawRewardScreen(ctx, world, input);
  } else if (world.mode === 'ROOM') {
    renderArena(ctx, world);
    drawHUD(ctx, world);
  } else if (world.mode === 'PAUSED') {
    renderArena(ctx, world);
    drawHUD(ctx, world);
    drawPauseMenu(ctx, world, input);
  } else if (world.mode === 'GAME_OVER' || world.mode === 'VICTORY') {
    renderArena(ctx, world);
    drawEndScreen(ctx, world, input);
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

requestAnimationFrame(loop);
