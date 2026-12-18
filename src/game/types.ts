export type GamePhase =
  | 'title'
  | 'levels'
  | 'playing'
  | 'paused'
  | 'shop'
  | 'settings'
  | 'shiftComplete'
  | 'shiftFailed';

export type TouchControlMode = 'joystick' | 'buttons' | 'steering';

export type VehicleId =
  | 'alpine-hauler'
  | 'frost-buggy'
  | 'glacier-cat'
  | 'summit-rig'
  | 'timber-wolf'
  | 'aurora-titan';

export type UpgradeKey =
  | 'blade'
  | 'engine'
  | 'drift'
  | 'salt'
  | 'boost'
  | 'blower'
  | 'chains'
  | 'magnet';

export type BiomeId = 'morning' | 'dusk' | 'aurora' | 'sunset';

export type ZoneId =
  | 'south-gate'
  | 'clocktower-plaza'
  | 'east-market'
  | 'west-depot'
  | 'north-overlook';

export interface ZoneDef {
  id: ZoneId;
  name: string;
  shortName: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  colorHex: string;
  targetPct: number;
}

export const DISTRICT_ZONES: Record<ZoneId, ZoneDef> = {
  'south-gate': {
    id: 'south-gate',
    name: 'South Gate Road',
    shortName: 'South Road',
    minX: -21.5,
    maxX: 21.5,
    minZ: 14.4,
    maxZ: 22.2,
    colorHex: '#f0a63a',
    targetPct: 72,
  },
  'clocktower-plaza': {
    id: 'clocktower-plaza',
    name: 'Clocktower Plaza',
    shortName: 'Plaza',
    minX: -9.8,
    maxX: 9.8,
    minZ: -9.8,
    maxZ: 9.8,
    colorHex: '#4ecdc4',
    targetPct: 74,
  },
  'east-market': {
    id: 'east-market',
    name: 'East Market Yard',
    shortName: 'East Market',
    minX: 21.2,
    maxX: 32.0,
    minZ: -11.4,
    maxZ: 11.4,
    colorHex: '#ff9f68',
    targetPct: 76,
  },
  'west-depot': {
    id: 'west-depot',
    name: 'West Timber Depot',
    shortName: 'West Depot',
    minX: -32.0,
    maxX: -21.2,
    minZ: -11.4,
    maxZ: 11.4,
    colorHex: '#7bd389',
    targetPct: 76,
  },
  'north-overlook': {
    id: 'north-overlook',
    name: 'North Pine Overlook',
    shortName: 'North Park',
    minX: -13.5,
    maxX: 13.5,
    minZ: -32.0,
    maxZ: -21.2,
    colorHex: '#74b9ff',
    targetPct: 78,
  },
};

export interface UpgradeLevels {
  blade: number;
  engine: number;
  drift: number;
  salt: number;
  boost: number;
  blower: number;
  chains: number;
  magnet: number;
}

export interface UpgradeConfig {
  key: UpgradeKey;
  name: string;
  description: string;
  image: string;
  maxLevel: number;
  costs: number[]; // cost to advance from index+1 -> index+2
  effectLabel: (level: number) => string;
}

export interface VehicleConfig {
  id: VehicleId;
  name: string;
  tagline: string;
  image: string;
  cost: number;
  speedMult: number;
  bladeBonus: number;
  driftBonus: number;
  iceGrip: number;
  coinMult: number;
  stats: { speed: number; blade: number; drift: number; income: number };
}

export interface TruckPaint {
  id: string;
  name: string;
  bodyHex: string;
  accentHex: string;
  cost: number;
}

export const SHOP_BANNER_IMAGE = '/src/assets/images/shop_workshop_banner_1797620300263.jpg';

export const UPGRADES: UpgradeConfig[] = [
  {
    key: 'blade',
    name: 'Wide Blade',
    description: 'Expands the steel plow width to sweep broader roads and plazas.',
    image: '/src/assets/images/shop_upgrade_blade_1797620297566.jpg',
    maxLevel: 8,
    costs: [450, 1100, 2400, 4800, 9000, 15500, 26000],
    effectLabel: (lv) => `${(2.5 + (lv - 1) * 0.44).toFixed(1)}m`,
  },
  {
    key: 'engine',
    name: 'Turbo Engine',
    description: 'Boosts drive speed and torque across long city district routes.',
    image: '/src/assets/images/shop_upgrade_engine_1797620298580.jpg',
    maxLevel: 8,
    costs: [420, 1020, 2250, 4500, 8400, 14800, 24500],
    effectLabel: (lv) => `${Math.round(100 + (lv - 1) * 10)}%`,
  },
  {
    key: 'drift',
    name: 'Drift Skis',
    description: 'Sharper slides, longer combo window, and faster multiplier growth.',
    image: '/src/assets/images/shop_upgrade_drift_1797620299792.jpg',
    maxLevel: 8,
    costs: [380, 940, 2050, 4100, 7600, 13400, 22000],
    effectLabel: (lv) => `${(2.0 + (lv - 1) * 0.35).toFixed(1)}s`,
  },
  {
    key: 'salt',
    name: 'Heated Salt Rig',
    description: 'Melts a warm rim around your truck and raises coin payouts.',
    image: '/src/assets/images/shop_upgrade_salt_1797620298909.jpg',
    maxLevel: 8,
    costs: [520, 1280, 2800, 5600, 10400, 18000, 30000],
    effectLabel: (lv) => `${Math.round(100 + (lv - 1) * 16)}%`,
  },
  {
    key: 'boost',
    name: 'Cocoa Turbo',
    description: 'Increases boost tank capacity and drift recharge speed.',
    image: '/src/assets/images/shop_upgrade_boost_1797620300417.jpg',
    maxLevel: 8,
    costs: [400, 980, 2150, 4300, 7900, 13900, 23000],
    effectLabel: (lv) => `${(2.4 + (lv - 1) * 0.55).toFixed(1)}s`,
  },
  {
    key: 'blower',
    name: 'Rotary Blower',
    description: 'Side-mounted snow auger clears a wider circular path around turns.',
    image: '/src/assets/images/shop_upgrade_blower_1797621786521.jpg',
    maxLevel: 8,
    costs: [600, 1450, 3100, 6200, 11500, 19800, 32500],
    effectLabel: (lv) => (lv === 1 ? 'Off' : `+${((lv - 1) * 0.32).toFixed(1)}m`),
  },
  {
    key: 'chains',
    name: 'Ice Chains',
    description: 'Forged steel links bite into slick ice patches for crisp control.',
    image: '/src/assets/images/shop_upgrade_chains_1797621786199.jpg',
    maxLevel: 8,
    costs: [480, 1180, 2550, 5100, 9400, 16500, 27000],
    effectLabel: (lv) => `${Math.round(100 + (lv - 1) * 18)}% grip`,
  },
  {
    key: 'magnet',
    name: 'Beacon Magnet',
    description: 'Draws nearby gift boxes and star crystals straight into your plow.',
    image: '/src/assets/images/shop_upgrade_magnet_1797621787043.jpg',
    maxLevel: 8,
    costs: [550, 1350, 2900, 5800, 10800, 18500, 31000],
    effectLabel: (lv) => `${(2.0 + (lv - 1) * 0.85).toFixed(1)}m`,
  },
];

export const VEHICLES: VehicleConfig[] = [
  {
    id: 'alpine-hauler',
    name: 'Alpine Hauler',
    tagline: 'Balanced rescue pickup built for cozy town streets.',
    image: '/src/assets/images/vehicle_alpine_hauler_1797620849744.jpg',
    cost: 0,
    speedMult: 1.0,
    bladeBonus: 0,
    driftBonus: 1.0,
    iceGrip: 1.0,
    coinMult: 1.0,
    stats: { speed: 2, blade: 2, drift: 2, income: 1 },
  },
  {
    id: 'frost-buggy',
    name: 'Frost Buggy',
    tagline: 'Nimble roll-cage ATV with razor-fast drift combos.',
    image: '/src/assets/images/vehicle_frost_buggy_1797620850517.jpg',
    cost: 1800,
    speedMult: 1.18,
    bladeBonus: -0.2,
    driftBonus: 1.32,
    iceGrip: 0.92,
    coinMult: 1.12,
    stats: { speed: 4, blade: 1, drift: 4, income: 2 },
  },
  {
    id: 'glacier-cat',
    name: 'Glacier Cat',
    tagline: 'Wide-tracked groomer with rock-solid ice grip & huge blade.',
    image: '/src/assets/images/vehicle_glacier_cat_1797620852589.jpg',
    cost: 4800,
    speedMult: 0.96,
    bladeBonus: 0.95,
    driftBonus: 1.1,
    iceGrip: 1.75,
    coinMult: 1.28,
    stats: { speed: 2, blade: 4, drift: 2, income: 3 },
  },
  {
    id: 'summit-rig',
    name: 'Summit Rig',
    tagline: 'Twin-axle mega-plow with wide bronze V-blade.',
    image: '/src/assets/images/vehicle_summit_rig_1797620853086.jpg',
    cost: 10500,
    speedMult: 1.12,
    bladeBonus: 1.25,
    driftBonus: 1.22,
    iceGrip: 1.4,
    coinMult: 1.45,
    stats: { speed: 3, blade: 4, drift: 3, income: 4 },
  },
  {
    id: 'timber-wolf',
    name: 'Timber Wolf',
    tagline: 'Armored twin-blade steel crusher built for deep city blizzards.',
    image: '/src/assets/images/vehicle_timber_wolf_1797621787526.jpg',
    cost: 22000,
    speedMult: 1.24,
    bladeBonus: 1.55,
    driftBonus: 1.38,
    iceGrip: 1.65,
    coinMult: 1.72,
    stats: { speed: 4, blade: 5, drift: 4, income: 4 },
  },
  {
    id: 'aurora-titan',
    name: 'Aurora Titan',
    tagline: 'Colossal quad-track expedition rig with northern-lights V-plow.',
    image: '/src/assets/images/vehicle_aurora_titan_1797621785869.jpg',
    cost: 45000,
    speedMult: 1.32,
    bladeBonus: 1.95,
    driftBonus: 1.5,
    iceGrip: 2.0,
    coinMult: 2.1,
    stats: { speed: 5, blade: 5, drift: 5, income: 5 },
  },
];

export const TRUCK_PAINTS: TruckPaint[] = [
  { id: 'alpine-red', name: 'Alpine Red', bodyHex: '#c84b3a', accentHex: '#f0b24a', cost: 0 },
  { id: 'pine-sage', name: 'Pine Sage', bodyHex: '#3f765f', accentHex: '#e9c46a', cost: 750 },
  { id: 'sunburst-ochre', name: 'Sunburst', bodyHex: '#d98a2b', accentHex: '#fff3d6', cost: 1250 },
  { id: 'glacier-blue', name: 'Glacier Blue', bodyHex: '#326d96', accentHex: '#f4a261', cost: 1950 },
];

export function getUpgradeCost(config: UpgradeConfig, currentLevel: number): number {
  if (currentLevel >= config.maxLevel) return 0;
  return config.costs[Math.min(config.costs.length - 1, Math.max(0, currentLevel - 1))];
}

export interface LevelConfig {
  level: number;
  name: string;
  biome: BiomeId;
  tagline: string;
  zones: ZoneId[];
  duration: number;
  driftCount: number;
  giftCount: number;
  snowDepth: number;
  reward: number;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  snowHex: number;
  iceCount: number;
  snowballCount: number;
  crystalCount: number;
  ventCount: number;
  hasAurora: boolean;
  flakeHex: number;
  accentHex: string;
  features: string;
}

export const LEVEL_CONFIGS: LevelConfig[] = [
  {
    level: 1,
    name: 'Sunlit Pines',
    biome: 'morning',
    tagline: 'Clear the main South Gate Road while villagers stroll by.',
    zones: ['south-gate'],
    duration: 115,
    driftCount: 12,
    giftCount: 6,
    snowDepth: 0.3,
    reward: 120,
    skyHex: 0xd6e6f2,
    fogHex: 0xd6e6f2,
    fogDensity: 0.0074,
    sunHex: 0xfff0d2,
    sunIntensity: 2.05,
    hemiSkyHex: 0xd4ecff,
    hemiGroundHex: 0x6f879e,
    hemiIntensity: 0.92,
    snowHex: 0xf4f9ff,
    iceCount: 0,
    snowballCount: 0,
    crystalCount: 0,
    ventCount: 0,
    hasAurora: false,
    flakeHex: 0xffffff,
    accentHex: '#f0a63a',
    features: '1 Zone: South Gate Road',
  },
  {
    level: 2,
    name: 'Lantern Dusk',
    biome: 'dusk',
    tagline: 'Map expands! Clear South Gate Road, then reach Clocktower Plaza.',
    zones: ['south-gate', 'clocktower-plaza'],
    duration: 138,
    driftCount: 16,
    giftCount: 7,
    snowDepth: 0.34,
    reward: 240,
    skyHex: 0x455073,
    fogHex: 0x4e5478,
    fogDensity: 0.0085,
    sunHex: 0xffb38a,
    sunIntensity: 1.75,
    hemiSkyHex: 0x9aa9d6,
    hemiGroundHex: 0x3b4059,
    hemiIntensity: 0.85,
    snowHex: 0xe6e6f2,
    iceCount: 5,
    snowballCount: 2,
    crystalCount: 0,
    ventCount: 0,
    hasAurora: false,
    flakeHex: 0xffe9db,
    accentHex: '#ff9f68',
    features: '2 Zones · Ice · Snowballs',
  },
  {
    level: 3,
    name: 'Aurora Ridge',
    biome: 'aurora',
    tagline: 'East Market & North Overlook open under shimmering northern lights.',
    zones: ['south-gate', 'east-market', 'north-overlook'],
    duration: 165,
    driftCount: 20,
    giftCount: 8,
    snowDepth: 0.38,
    reward: 390,
    skyHex: 0x162638,
    fogHex: 0x192b3f,
    fogDensity: 0.0082,
    sunHex: 0x9ff2e2,
    sunIntensity: 1.45,
    hemiSkyHex: 0x58a6a6,
    hemiGroundHex: 0x1e2c40,
    hemiIntensity: 0.9,
    snowHex: 0xd4eaf0,
    iceCount: 6,
    snowballCount: 3,
    crystalCount: 7,
    ventCount: 0,
    hasAurora: true,
    flakeHex: 0xc2f8ff,
    accentHex: '#4ecdc4',
    features: '3 Zones · Aurora · Crystals',
  },
  {
    level: 4,
    name: 'Crimson Summit',
    biome: 'sunset',
    tagline: 'Full city storm! Clear 4 districts through steam vents & snowballs.',
    zones: ['south-gate', 'west-depot', 'clocktower-plaza', 'east-market'],
    duration: 192,
    driftCount: 24,
    giftCount: 8,
    snowDepth: 0.42,
    reward: 580,
    skyHex: 0xd99275,
    fogHex: 0xde987a,
    fogDensity: 0.0078,
    sunHex: 0xffd08a,
    sunIntensity: 2.2,
    hemiSkyHex: 0xffcaa6,
    hemiGroundHex: 0x6b4744,
    hemiIntensity: 0.9,
    snowHex: 0xfff0e6,
    iceCount: 6,
    snowballCount: 4,
    crystalCount: 6,
    ventCount: 4,
    hasAurora: false,
    flakeHex: 0xffe4b5,
    accentHex: '#f06449',
    features: '4 Zones · Steam Vents · Storm',
  },
];

export function getLevelConfig(level: number): LevelConfig {
  if (level <= LEVEL_CONFIGS.length) return LEVEL_CONFIGS[Math.max(0, level - 1)];
  const base = LEVEL_CONFIGS[(level - 1) % LEVEL_CONFIGS.length];
  const cycle = Math.floor((level - 1) / LEVEL_CONFIGS.length);
  return {
    ...base,
    level,
    name: `${base.name} ${cycle + 1}`,
    duration: Math.max(150, base.duration - cycle * 6),
    driftCount: Math.min(34, base.driftCount + cycle * 3),
    snowDepth: Math.min(0.48, base.snowDepth + cycle * 0.02),
    reward: base.reward + cycle * 260,
    snowballCount: Math.min(6, base.snowballCount + cycle),
  };
}

export interface MinimapSnapshot {
  playerX: number;
  playerZ: number;
  heading: number;
  zones: {
    id: ZoneId;
    name: string;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    colorHex: string;
    status: 'completed' | 'active' | 'pending';
    pct: number;
  }[];
  snowballs: { x: number; z: number }[];
  villagers: { x: number; z: number }[];
  collectibles: { x: number; z: number; kind: 'gift' | 'crystal' }[];
}

export interface HudSnapshot {
  phase: GamePhase;
  shift: number;
  shiftName: string;
  biome: BiomeId;
  biomeAccent: string;
  clearedPct: number; // active zone progress 0..100
  targetPct: number;  // active zone goal
  activeZoneIndex: number;
  totalZones: number;
  activeZoneName: string;
  activeZoneDistM: number;
  minimap: MinimapSnapshot;
  timeRemaining: number;
  coins: number;
  totalCoinsEarned: number;
  bestShiftScore: number;
  shiftScore: number;
  comboPoints: number;
  comboMultiplier: number;
  comboTimerRatio: number;
  isDrifting: boolean;
  onIce: boolean;
  boostRatio: number;
  driftsCleared: number;
  driftsTotal: number;
  giftsCollected: number;
  giftsTotal: number;
  crystalsCollected: number;
  crystalsTotal: number;
  speedKph: number;
  muted: boolean;
  touchMode: TouchControlMode;
  upgrades: UpgradeLevels;
  ownedPaints: string[];
  activePaintId: string;
  ownedVehicles: VehicleId[];
  activeVehicleId: VehicleId;
  levelStars: Record<number, number>;
  highestUnlockedLevel: number;
  lastComboPop: { id: number; amount: number; label: string; isPenalty: boolean } | null;
  shiftReward: number;
  timeBonus: number;
  comboBonus: number;
  earnedStars: number;
}

export interface SaveState {
  coins: number;
  totalCoinsEarned: number;
  bestShiftScore: number;
  highestShift: number;
  upgrades: UpgradeLevels;
  ownedPaints: string[];
  activePaintId: string;
  ownedVehicles: VehicleId[];
  activeVehicleId: VehicleId;
  levelStars: Record<number, number>;
  touchMode: TouchControlMode;
}

export const WORLD_SIZE = 76; // Expanded playable city districts (-38..+38)
export const SNOW_GRID_RES = 104; // Crisp deformable heightfield

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  kind: 'building' | 'tree' | 'rock' | 'fence' | 'prop';
}
