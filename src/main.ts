import './style.css';
import { playClick, setMusicMode, setMusicPaused } from './audio';
import { CONFIG } from './config';
import { renderArena, renderBackdrop, renderShowEffects } from './render';
import {
  applyRewardCard,
  clearAllTips,
  clearArenaEntities,
  createInitialWorld,
  debugToggleDualUnlock,
  equipPart,
  launchCurrentRoom,
  openRoomExitDoors,
  recordRunFinished,
  spawnGuaranteedGiftBox,
  startRunWithKit,
  toggleSound,
  updateGiftBox,
  updateMenuFireworks,
  updateRoomDoors,
  updateSnowflakes,
  updateVictoryShow,
} from './state';
import { updateBoss } from './systems/boss';
import {
  followCamera,
  getUIScaleTransform,
  resizeCanvas,
  screenToUI,
  updateCamera,
} from './systems/camera';
import { updateDelayedExplosions } from './systems/combat';
import {
  spawnEnemy,
  updateEnemies,
  updateEnemyProjectiles,
  updateIceZones,
  updateRainZones,
} from './systems/enemyAI';
import { swapFireworkSlot, updateHeat } from './systems/firework';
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
import { drawActiveTip, triggerTip, updateTips } from './ui/tips';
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
      if (e.repeat) return;
      if (world.mode === 'MENU' && (world.recipeBookOpen || world.customizeOpen || world.leaderboardOpen)) {
        world.recipeBookOpen = false;
        world.customizeOpen = false;
        world.leaderboardOpen = false;
      } else if (world.mode === 'ROOM') {
        world.mode = 'PAUSED';
        input.mouseDown = false;
      } else if (world.mode === 'PAUSED') {
        world.mode = 'ROOM';
        input.mouseDown = false;
      }
      return;
    }

    // DEBUG: Ana menüde Shift + U ile İkinci Fişek kilidini aç/kapa (Bölüm 9.3)
    if (world.mode === 'MENU' && e.shiftKey && code === 'KeyU') {
      debugToggleDualUnlock(world);
      return;
    }

    if (code === 'KeyQ' && world.mode === 'ROOM') {
      swapFireworkSlot(world);
      return;
    }

    if (code === 'Space' && world.mode === 'ROOM') {
      e.preventDefault();
      tryDash(world, input);
    }
  },
  onWheel: () => {
    if (world.mode === 'ROOM') {
      swapFireworkSlot(world);
    }
  },
  isGameplayActive: () => world.mode === 'ROOM',
  onTouchDash: () => {
    if (world.mode === 'ROOM') tryDash(world, input);
  },
  onTouchPause: () => {
    if (world.mode === 'ROOM') {
      world.mode = 'PAUSED';
      input.mouseDown = false;
    }
  },
  onMouseDown: (rawX, rawY) => {
    const isPortraitMenu =
      world.mode === 'MENU' &&
      world.camera.portrait &&
      !world.recipeBookOpen &&
      !world.customizeOpen &&
      !world.leaderboardOpen;
    const uiPos = isPortraitMenu ? { x: rawX, y: rawY } : screenToUI(world.camera, rawX, rawY);
    const x = uiPos.x;
    const y = uiPos.y;
    if (world.mode === 'MENU' || world.mode === 'PAUSED' || world.mode === 'GAME_OVER' || world.mode === 'VICTORY') {
      handleMenuClick(world, x, y, {
        onPlay: () => {
          playClick();
          world.mode = 'KIT_SELECT';
        },
        onResume: () => {
          playClick();
          input.mouseDown = false;
          world.mode = 'ROOM';
        },
        onRestart: () => {
          playClick();
          input.mouseDown = false;
          clearArenaEntities(world);
          world.particles.length = 0;
          world.mode = 'KIT_SELECT';
        },
        onMainMenu: () => {
          playClick();
          input.mouseDown = false;
          clearArenaEntities(world);
          world.particles.length = 0;
          world.mode = 'MENU';
        },
        onToggleSound: () => {
          toggleSound(world);
          playClick();
        },
        onResetTips: () => {
          playClick();
          clearAllTips(world);
        },
      });
      return;
    }

    if (world.mode === 'KIT_SELECT') {
      handleKitSelectClick(
        x,
        y,
        (kitId) => {
          playClick();
          startRunWithKit(world, kitId);
        },
        () => {
          playClick();
          world.mode = 'MENU';
        },
      );
      return;
    }

    if (world.mode === 'REWARD') {
      handleRewardClick(world, x, y, (card) => {
        playClick();
        applyRewardCard(world, card);
      });
      return;
    }

    if (world.mode === 'WORKBENCH') {
      handleWorkbenchClick(
        world,
        x,
        y,
        (partId) => {
          playClick();
          const isNewRecipe = equipPart(world, partId);
          if (isNewRecipe) {
            triggerTip(world, 'first_recipe');
          }
        },
        () => {
          playClick();
          input.mouseDown = false;
          launchCurrentRoom(world);
          if (world.roomIndex === 1) {
            triggerTip(world, 'room1_start');
          }
        },
      );
    }
  },
});

window.addEventListener('resize', () => resizeCanvas(canvas, world.camera));
resizeCanvas(canvas, world.camera);

function update(dt: number): void {
  world.time += dt;
  setMusicPaused(world.mode === 'PAUSED');
  if (world.noticeTimer > 0) world.noticeTimer = Math.max(0, world.noticeTimer - dt);
  if (world.roomBannerTimer > 0) {
    world.roomBannerTimer = Math.max(0, world.roomBannerTimer - dt);
  }
  if (world.transitionAlpha > 0) {
    world.transitionAlpha = Math.max(0, world.transitionAlpha - dt * 2.4);
  }
  updateTips(world, dt);
  updateSnowflakes(world, dt);
  updateCamera(world.camera, dt);

  if (world.mode === 'MENU') {
    setMusicMode('calm');
    updateMenuFireworks(world, dt);
    updateParticles(world, dt);
    return;
  }

  if (world.mode === 'ROOM') {
    setMusicMode(world.boss && world.boss.active ? 'boss' : 'combat');
    world.runTime += dt;
    updatePlayer(world, input, dt);
    followCamera(world.camera, world.player.x, world.player.y, dt);
    updateHeat(world, dt);

    // İpuçları tetikleyicileri (Bölüm 14.1)
    if (world.player.heat >= world.player.heatMax * 0.6) {
      triggerTip(world, 'heat_60');
    }
    if (world.player.overheatLockTimer > 0) {
      triggerTip(world, 'first_accident');
    }
    if (world.player.wetTimer > 0) {
      triggerTip(world, 'first_wet');
    }
    if (world.boss && world.boss.active && world.boss.phase === 3) {
      triggerTip(world, 'boss_phase3');
    }

    if (
      input.mouseDown &&
      world.player.fireCooldown <= 0 &&
      world.player.overheatLockTimer <= 0
    ) {
      fireWeapon(world, input);
    }

    if (world.boss && world.boss.active) {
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
        // Mini Boss (Oda 5) bitince ortada büyük Hediye Kutusu düşer; diğer odalarda doğrudan Hades kapıları açılır!
        if (world.roomIndex === 5) {
          spawnGuaranteedGiftBox(world);
        } else {
          openRoomExitDoors(world);
        }
      });
      const wasOpened = world.giftBox?.opened ?? false;
      updateGiftBox(world, dt);
      if (!wasOpened && world.giftBox?.opened) {
        triggerTip(world, 'first_gift');
      }
      const prevMode = world.mode;
      updateRoomDoors(world, dt);
      if (prevMode === 'ROOM' && (world.mode as string) === 'WORKBENCH' && world.roomIndex === 2) {
        triggerTip(world, 'first_workbench');
      }
    }
    updateRainZones(world, dt);
    updateIceZones(world, dt);
    updateEnemyProjectiles(world, dt);
    updateDelayedExplosions(world, dt);
    updateProjectiles(world, dt);
    updateEnemies(world, dt);
    updateParticles(world, dt);

    // Koşu bu karede ölüm veya zaferle bittiyse istatistikleri ve kilitleri kaydet
    if ((world.mode as string) === 'GAME_OVER') {
      recordRunFinished(world, false);
    } else if ((world.mode as string) === 'VICTORY') {
      recordRunFinished(world, true);
    }
  } else if (world.mode === 'VICTORY') {
    setMusicMode('calm');
    updateVictoryShow(world, dt);
    updateParticles(world, dt);
  } else if (world.mode === 'GAME_OVER') {
    setMusicMode('calm');
    updateParticles(world, dt);
  } else {
    setMusicMode('calm');
  }
}

function renderUIScaled(drawFn: (uiInput: typeof input) => void): void {
  const tr = getUIScaleTransform(world.camera);
  const uiMouse = screenToUI(world.camera, input.mouseX, input.mouseY);
  const uiInput = { ...input, mouseX: uiMouse.x, mouseY: uiMouse.y };
  ctx.save();
  ctx.fillStyle = '#040610';
  ctx.fillRect(0, 0, world.camera.viewW, world.camera.viewH);
  ctx.translate(tr.offsetX, tr.offsetY);
  ctx.scale(tr.scale, tr.scale);
  drawFn(uiInput);
  ctx.restore();
}

function render(): void {
  ctx.setTransform(world.camera.dpr, 0, 0, world.camera.dpr, 0, 0);
  if (world.mode === 'MENU') {
    const isPortraitMain =
      world.camera.portrait &&
      !world.recipeBookOpen &&
      !world.customizeOpen &&
      !world.leaderboardOpen;
    if (isPortraitMain) {
      renderBackdrop(ctx, world, true);
      renderShowEffects(ctx, world);
      drawMainMenu(ctx, world, input);
    } else {
      renderUIScaled((uiIn) => {
        renderBackdrop(ctx, world);
        renderShowEffects(ctx, world);
        drawMainMenu(ctx, world, uiIn);
      });
    }
  } else if (world.mode === 'KIT_SELECT') {
    renderUIScaled((uiIn) => {
      renderBackdrop(ctx, world);
      drawKitSelect(ctx, world, uiIn);
    });
  } else if (world.mode === 'WORKBENCH') {
    renderUIScaled((uiIn) => {
      renderBackdrop(ctx, world);
      drawWorkbench(ctx, world, uiIn);
    });
  } else if (world.mode === 'REWARD') {
    renderArena(ctx, world);
    const tr = getUIScaleTransform(world.camera);
    const uiMouse = screenToUI(world.camera, input.mouseX, input.mouseY);
    ctx.save();
    ctx.translate(tr.offsetX, tr.offsetY);
    ctx.scale(tr.scale, tr.scale);
    drawRewardScreen(ctx, world, { ...input, mouseX: uiMouse.x, mouseY: uiMouse.y });
    ctx.restore();
  } else if (world.mode === 'ROOM') {
    renderArena(ctx, world);
    drawHUD(ctx, world, input);
  } else if (world.mode === 'PAUSED') {
    renderArena(ctx, world);
    drawHUD(ctx, world, input);
    const tr = getUIScaleTransform(world.camera);
    const uiMouse = screenToUI(world.camera, input.mouseX, input.mouseY);
    ctx.save();
    ctx.translate(tr.offsetX, tr.offsetY);
    ctx.scale(tr.scale, tr.scale);
    drawPauseMenu(ctx, world, { ...input, mouseX: uiMouse.x, mouseY: uiMouse.y });
    ctx.restore();
  } else if (world.mode === 'VICTORY') {
    renderUIScaled((uiIn) => {
      renderBackdrop(ctx, world);
      renderShowEffects(ctx, world);
      drawEndScreen(ctx, world, uiIn);
    });
  } else if (world.mode === 'GAME_OVER') {
    renderArena(ctx, world);
    const tr = getUIScaleTransform(world.camera);
    const uiMouse = screenToUI(world.camera, input.mouseX, input.mouseY);
    ctx.save();
    ctx.translate(tr.offsetX, tr.offsetY);
    ctx.scale(tr.scale, tr.scale);
    drawEndScreen(ctx, world, { ...input, mouseX: uiMouse.x, mouseY: uiMouse.y });
    ctx.restore();
  }

  const tr = getUIScaleTransform(world.camera);
  ctx.save();
  ctx.translate(tr.offsetX, tr.offsetY);
  ctx.scale(tr.scale, tr.scale);
  drawActiveTip(ctx, world);
  ctx.restore();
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
