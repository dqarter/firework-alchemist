export const CONFIG = {
  // Çözünürlük (viewport) ve geniş arena (dünya)
  WIDTH: 1280,
  HEIGHT: 720,
  WORLD_WIDTH: 1920,
  WORLD_HEIGHT: 1200,
  MAX_DT: 0.05,

  // Fişek temel değerleri (Bölüm 5.1)
  BASE_DAMAGE: 20,
  BASE_FIRE_RATE: 3,       // atış / saniye
  BASE_PROJ_SPEED: 550,    // px / sn
  BASE_RADIUS: 60,         // patlama yarıçapı, px
  BASE_RANGE: 450,         // px
  HEAT_MAX: 100,
  HEAT_COOL_RATE: 35,      // ateş edilmezken saniyede düşen ısı
  HEAT_COOL_DELAY: 0.4,    // son atıştan sonra soğuma gecikmesi (sn)

  // Isı & kaza & kendi patlaması (Bölüm 6)
  OVERHEAT_DAMAGE: 10,
  OVERHEAT_LOCK_TIME: 1.5, // sn ateş edemez
  OVERHEAT_RESET_HEAT: 40,
  SELF_BLAST_DAMAGE: 5,

  // Gövde & Fitil & Element sabitleri (Bölüm 5.2 - 5.5, 5.9)
  MORTAR_FLIGHT_TIME: 0.7,
  MORTAR_ARC_HEIGHT: 125,
  TOPAC_SPIN_DURATION: 1.5,
  TOPAC_TICK_INTERVAL: 0.25,
  TOPAC_TICK_DMG_MULT: 0.3,
  DOUBLE_FUSE_DELAY: 0.35,
  DOUBLE_FUSE_DMG_MULT: 0.6,
  DOUBLE_FUSE_RAD_MULT: 0.8,
  BURN_DURATION: 2.0,
  BURN_DPS_MULT: 0.25,
  FREEZE_DURATION: 1.5,
  FREEZE_SPEED_MULT: 0.45,
  CHAIN_RANGE: 150,
  CHAIN_DMG_MULT: 0.5,

  // Oyuncu (Bölüm 7)
  PLAYER_MAX_HP: 100,
  PLAYER_SPEED: 260,
  PLAYER_RADIUS: 14,
  PLAYER_IFRAMES: 0.6,
  DASH_DISTANCE: 220,
  DASH_DURATION: 0.15,
  DASH_COOLDOWN: 1.0,

  // Düşman ortak (Bölüm 8)
  ENEMY_SPAWN_WARN: 0.7,
  ENEMY_HIT_FLASH: 0.08,
  ENEMY_KNOCKBACK: 130,
  HEAL_DROP_CHANCE: 0.15,
  HEAL_DROP_AMOUNT: 8,
  HEAL_PICKUP_RADIUS: 22,
  HEAL_MAGNET_RADIUS: 90,

  // Aşama 1-2 test akışı
  STAGE1_INITIAL_SPAWN_INTERVAL: 1.35,
  STAGE1_MIN_SPAWN_INTERVAL: 0.45,
  STAGE1_MAX_ENEMIES: 35,

  // Performans sınırları
  MAX_PARTICLES: 800,
} as const;
