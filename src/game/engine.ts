import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  createAuroraRibbon,
  createGiftBoxMesh,
  createIcePatchMesh,
  createSnowballMesh,
  createSnowDriftMesh,
  createStarCrystalMesh,
  createSteamVentMesh,
  createVehicleRig,
  createVillagerMesh,
  createZoneBeaconMesh,
  PlowTruckRig,
  VillagerRig,
} from './models';
import {
  createContactShadowTexture,
  createSnowBumpTexture,
  createSnowParticleTexture,
} from './textures';
import { BoostArchState, buildAlpineTown, InteractiveSnowman, VillagerSpawn } from './town';
import {
  ColliderBox,
  DISTRICT_ZONES,
  GamePhase,
  getLevelConfig,
  getUpgradeCost,
  HudSnapshot,
  LevelConfig,
  SaveState,
  SNOW_GRID_RES,
  TouchControlMode,
  TRUCK_PAINTS,
  UpgradeKey,
  UPGRADES,
  VehicleId,
  VEHICLES,
  WORLD_SIZE,
  ZoneDef,
  ZoneId,
} from './types';

const SAVE_KEY = 'timberline_plow_save_v3';

interface DriftMound {
  x: number;
  z: number;
  isGolden: boolean;
  cleared: boolean;
  mesh: THREE.Group;
  phase: number;
}

interface GiftItem {
  x: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
  phase: number;
}

interface IcePatch {
  x: number;
  z: number;
  radius: number;
  mesh: THREE.Group;
}

interface SnowballHazard {
  progress: number; // 0..4 around ring road perimeter
  speed: number;
  dir: 1 | -1;
  x: number;
  z: number;
  stunTimer: number;
  mesh: THREE.Mesh;
}

interface CrystalItem {
  x: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
  phase: number;
}

interface SteamVent {
  x: number;
  z: number;
  cooldown: number;
  puffTimer: number;
  group: THREE.Group;
  core: THREE.Mesh;
}

interface ParticlePool {
  max: number;
  positions: Float32Array;
  colors: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  cursor: number;
  geo: THREE.BufferGeometry;
  points: THREE.Points;
}

interface VillagerState {
  rig: VillagerRig;
  waypoints: [number, number][];
  wpIdx: number;
  speed: number;
  x: number;
  z: number;
  phase: number;
  hopTimer: number;
  waveCooldown: number;
}

interface ActiveZoneState {
  def: ZoneDef;
  cellIndices: number[];
  status: 'completed' | 'active' | 'pending';
  pct: number;
}

const VALID_TOUCH_MODES: TouchControlMode[] = ['joystick', 'buttons', 'steering'];
const VALID_VEHICLE_IDS: VehicleId[] = [
  'alpine-hauler',
  'frost-buggy',
  'glacier-cat',
  'summit-rig',
  'timber-wolf',
  'aurora-titan',
];

const DEFAULT_SAVE: SaveState = {
  coins: 0,
  totalCoinsEarned: 0,
  bestShiftScore: 0,
  highestShift: 1,
  upgrades: {
    blade: 1,
    engine: 1,
    drift: 1,
    salt: 1,
    boost: 1,
    blower: 1,
    chains: 1,
    magnet: 1,
  },
  ownedPaints: ['alpine-red'],
  activePaintId: 'alpine-red',
  ownedVehicles: ['alpine-hauler'],
  activeVehicleId: 'alpine-hauler',
  levelStars: {},
  touchMode: 'joystick',
};

function loadSave(): SaveState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const ownedVehicles =
      Array.isArray(parsed.ownedVehicles) && parsed.ownedVehicles.length > 0
        ? (parsed.ownedVehicles.filter((v): v is VehicleId =>
            VALID_VEHICLE_IDS.includes(v as VehicleId),
          ) as VehicleId[])
        : (['alpine-hauler'] as VehicleId[]);
    if (!ownedVehicles.includes('alpine-hauler')) ownedVehicles.unshift('alpine-hauler');
    const activeVehicleId =
      parsed.activeVehicleId && ownedVehicles.includes(parsed.activeVehicleId)
        ? parsed.activeVehicleId
        : 'alpine-hauler';
    const touchMode: TouchControlMode =
      parsed.touchMode && VALID_TOUCH_MODES.includes(parsed.touchMode)
        ? parsed.touchMode
        : 'joystick';
    const levelStars: Record<number, number> = {};
    if (parsed.levelStars && typeof parsed.levelStars === 'object') {
      for (const [k, v] of Object.entries(parsed.levelStars)) {
        const lk = Number(k);
        const lv = Number(v);
        if (Number.isFinite(lk) && Number.isFinite(lv)) {
          levelStars[lk] = Math.min(3, Math.max(0, Math.floor(lv)));
        }
      }
    }
    const clampLv = (v?: number) => Math.min(8, Math.max(1, v ?? 1));
    return {
      coins: typeof parsed.coins === 'number' ? Math.max(0, Math.floor(parsed.coins)) : 0,
      totalCoinsEarned: typeof parsed.totalCoinsEarned === 'number' ? Math.max(0, Math.floor(parsed.totalCoinsEarned)) : 0,
      bestShiftScore: typeof parsed.bestShiftScore === 'number' ? Math.max(0, Math.floor(parsed.bestShiftScore)) : 0,
      highestShift: typeof parsed.highestShift === 'number' ? Math.max(1, Math.floor(parsed.highestShift)) : 1,
      upgrades: {
        blade: clampLv(parsed.upgrades?.blade),
        engine: clampLv(parsed.upgrades?.engine),
        drift: clampLv(parsed.upgrades?.drift),
        salt: clampLv(parsed.upgrades?.salt),
        boost: clampLv(parsed.upgrades?.boost),
        blower: clampLv(parsed.upgrades?.blower),
        chains: clampLv(parsed.upgrades?.chains),
        magnet: clampLv(parsed.upgrades?.magnet),
      },
      ownedPaints: Array.isArray(parsed.ownedPaints) && parsed.ownedPaints.length > 0 ? parsed.ownedPaints : ['alpine-red'],
      activePaintId: typeof parsed.activePaintId === 'string' ? parsed.activePaintId : 'alpine-red',
      ownedVehicles,
      activeVehicleId,
      levelStars,
      touchMode,
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

function writeSave(save: SaveState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage errors
  }
}

// Ring road perimeter mapper (0..4) for rolling snowball patrols
const RING_COORD = 18.2;
function ringProgressToPos(progress: number, out: { x: number; z: number }) {
  const p = ((progress % 4) + 4) % 4;
  if (p < 1) {
    out.x = -RING_COORD + p * RING_COORD * 2;
    out.z = RING_COORD;
  } else if (p < 2) {
    out.x = RING_COORD;
    out.z = RING_COORD - (p - 1) * RING_COORD * 2;
  } else if (p < 3) {
    out.x = RING_COORD - (p - 2) * RING_COORD * 2;
    out.z = -RING_COORD;
  } else {
    out.x = -RING_COORD;
    out.z = -RING_COORD + (p - 3) * RING_COORD * 2;
  }
}

// Reusable scratch vectors (zero GC in animation loop)
const _tmpVec = new THREE.Vector3();
const _tmpVec2 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _colSnow = new THREE.Color(0xf7fbff);
const _colGold = new THREE.Color(0xffcf5c);
const _colSmoke = new THREE.Color(0xeaf0f5);
const _colExhaust = new THREE.Color(0xd5dee8);
const _confettiPalette = [
  new THREE.Color(0xff6b6b),
  new THREE.Color(0xffd166),
  new THREE.Color(0x4ecdc4),
  new THREE.Color(0x74b9ff),
  new THREE.Color(0xf78fb3),
  new THREE.Color(0x7bd389),
];

const _colCrystal = new THREE.Color(0x64f4ea);
const _colSteam = new THREE.Color(0xffdfc4);
const _ringTmp = { x: 0, z: 0 };

export class SnowPlowEngine {
  private container: HTMLElement;
  private onHud: (snap: HudSnapshot) => void;
  private sound = new SoundEngine();

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.OrthographicCamera;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private snowMat!: THREE.MeshStandardMaterial;
  private flakeMat!: THREE.PointsMaterial;
  private contactShadowTex!: THREE.Texture;
  private isSoftwareGl = false;

  private truck!: PlowTruckRig;
  private colliders: ColliderBox[] = [];
  private chimneyTips: THREE.Vector3[] = [];
  private driftSpawns: { x: number; z: number }[] = [];
  private giftSpawns: { x: number; z: number }[] = [];
  private snowmen: InteractiveSnowman[] = [];
  private boostArches: BoostArchState[] = [];
  private twinkleBulbs: THREE.Mesh[] = [];
  private roadMask!: Uint8Array;
  private roadCellCount = 1;
  private clearedRoadCells = 0;

  // Dynamic snow heightfield
  private snowValues = new Float32Array(SNOW_GRID_RES * SNOW_GRID_RES);
  private snowClearedFlag = new Uint8Array(SNOW_GRID_RES * SNOW_GRID_RES);
  private snowGeo!: THREE.PlaneGeometry;
  private snowMesh!: THREE.Mesh;
  private snowDirty = false;
  private currentSnowDepth = 0.28;

  // Biome & interactive elements
  private drifts: DriftMound[] = [];
  private driftGroup = new THREE.Group();
  private gifts: GiftItem[] = [];
  private giftGroup = new THREE.Group();
  private icePatches: IcePatch[] = [];
  private iceGroup = new THREE.Group();
  private snowballs: SnowballHazard[] = [];
  private snowballGroup = new THREE.Group();
  private crystals: CrystalItem[] = [];
  private crystalGroup = new THREE.Group();
  private vents: SteamVent[] = [];
  private ventGroup = new THREE.Group();
  private auroraGroup = new THREE.Group();
  private auroraMeshes: THREE.Mesh[] = [];

  // Walking Alpine Villagers
  private villagers: VillagerState[] = [];
  private villagerGroup = new THREE.Group();

  // Sequential District Mission State + 3D Objective Beacon
  private zoneStates: ActiveZoneState[] = [];
  private activeZoneIndex = 0;
  private beaconGroup = new THREE.Group();
  private activeBeaconDiamond: THREE.Mesh | null = null;
  private activeBeaconRing: THREE.Mesh | null = null;

  // Particle pools
  private sprayPool!: ParticlePool;
  private smokePool!: ParticlePool;
  private ambientFlakes!: THREE.Points;
  private ambientFlakePos!: Float32Array;
  private ambientFlakeSpeed!: Float32Array;

  // Input state (continuous held keyboard + touch controls)
  private keys = new Set<string>();
  private touchSteer = 0;
  private touchThrottle = 0;
  private touchDrift = false;
  private touchBoost = false;
  private freeBoostTimer = 0;
  private keyDownHandler!: (e: KeyboardEvent) => void;
  private keyUpHandler!: (e: KeyboardEvent) => void;
  private blurHandler!: () => void;
  private resizeHandler!: () => void;
  private wheelHandler!: (e: WheelEvent) => void;

  // Game & Physics state
  private save: SaveState = loadSave();
  private phase: GamePhase = 'title';
  private prevPhaseBeforeModal: GamePhase = 'playing';
  private shift = 1;
  private timeRemaining = 122;
  private shiftScore = 0;
  private shiftReward = 0;
  private timeBonus = 0;
  private comboBonus = 0;
  private earnedStars = 0;

  // Truck kinematics
  private px = 0;
  private pz = 18.2;
  private vx = 0;
  private vz = 0;
  private heading = Math.PI / 2; // facing +X along bottom ring road
  private angVel = 0;
  private wheelSpin = 0;
  private steerAngle = 0;
  private bodyRoll = 0;
  private bodyPitch = 0;
  private squashY = 1;
  private isDrifting = false;
  private onIce = false;
  private boostEnergy = 1;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private bumpCooldown = 0;

  // Combo state
  private comboPoints = 0;
  private comboMultiplier = 1;
  private comboCharge = 0;
  private comboTimer = 0;
  private comboPopSeq = 0;
  private lastComboPop: HudSnapshot['lastComboPop'] = null;
  private lastComboPopTimer = 0;

  // Camera
  private camZoom = 22.5;
  private camZoomTarget = 22.5;
  private titleOrbitAngle = 0.72;
  private smokeTimer = 0;
  private elapsedTime = 0;
  private lastTime = 0;
  private hudEmitTimer = 0;
  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, onHud: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;
    this.init();
  }

  private init() {
    // Detect software WebGL strictly via GPU renderer string (never UA)
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    // WebGL context loss safety
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    // Scene & crisp alpine horizon atmosphere
    this.scene = new THREE.Scene();
    const skyColor = 0xd6e6f2;
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.FogExp2(skyColor, 0.0085);

    // Studio PBR environment reflection via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // True Isometric Orthographic Camera
    const aspect = width / height;
    this.camera = new THREE.OrthographicCamera(
      (-this.camZoom * aspect) / 2,
      (this.camZoom * aspect) / 2,
      this.camZoom / 2,
      -this.camZoom / 2,
      0.5,
      260,
    );

    // Warm Golden Morning Key Light + Cool Alpine Sky Fill + Rim Light
    this.hemiLight = new THREE.HemisphereLight(0xd4ecff, 0x6f879e, 0.92);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d2, 2.05);
    this.sunLight.position.set(34, 48, 28);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    const sd = 34;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 135;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    const rimLight = new THREE.DirectionalLight(0x9bc7f0, 0.65);
    rimLight.position.set(-36, 20, -32);
    this.scene.add(rimLight);

    // Build shared procedural textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.contactShadowTex = createContactShadowTexture();
    const snowBumpTex = createSnowBumpTexture(maxAniso);
    const particleTex = createSnowParticleTexture();

    // Build cozy mountain village
    const town = buildAlpineTown(SNOW_GRID_RES, maxAniso, this.contactShadowTex);
    this.scene.add(town.townGroup);
    this.colliders = town.colliders;
    this.chimneyTips = town.chimneyTips;
    this.driftSpawns = town.driftSpawns;
    this.giftSpawns = town.giftSpawns;
    this.snowmen = town.snowmen;
    this.boostArches = town.boostArches;
    this.twinkleBulbs = town.twinkleBulbs;
    this.roadMask = town.roadMask;
    this.roadCellCount = Math.max(1, town.roadCellCount);

    // Build deformable 3D Snow Blanket over playable road area
    this.snowGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SNOW_GRID_RES - 1, SNOW_GRID_RES - 1);
    this.snowGeo.rotateX(-Math.PI / 2);
    this.snowMat = new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      bumpMap: snowBumpTex,
      bumpScale: 0.06,
      roughness: 0.88,
      metalness: 0.03,
    });
    this.snowMesh = new THREE.Mesh(this.snowGeo, this.snowMat);
    this.snowMesh.receiveShadow = true;
    this.snowMesh.position.y = 0;
    this.scene.add(this.snowMesh);

    this.scene.add(this.driftGroup);
    this.scene.add(this.giftGroup);
    this.scene.add(this.iceGroup);
    this.scene.add(this.snowballGroup);
    this.scene.add(this.crystalGroup);
    this.scene.add(this.ventGroup);
    this.scene.add(this.villagerGroup);
    this.scene.add(this.beaconGroup);

    // Build strolling alpine villagers along sidewalks
    this.spawnVillagers(town.villagerSpawns);

    // Build animated Aurora Ribbons (visible on Aurora Ridge biome)
    const aur1 = createAuroraRibbon(0x4ecdc4, -38, 28);
    const aur2 = createAuroraRibbon(0x88e8a8, -50, 32);
    const aur3 = createAuroraRibbon(0x9b8cff, -60, 26);
    this.auroraMeshes = [aur1, aur2, aur3];
    this.auroraGroup.add(aur1, aur2, aur3);
    this.auroraGroup.rotation.y = Math.PI * 0.25;
    this.auroraGroup.visible = false;
    this.scene.add(this.auroraGroup);

    // Build active Snow-Plow Vehicle Rig
    this.rebuildVehicleRig();

    // Build Particle Pools
    this.sprayPool = this.createParticlePool(280, 0.82, particleTex, 0.92);
    this.smokePool = this.createParticlePool(100, 1.35, particleTex, 0.36);

    // Ambient falling alpine snowflakes
    const flakeCount = 260;
    this.ambientFlakePos = new Float32Array(flakeCount * 3);
    this.ambientFlakeSpeed = new Float32Array(flakeCount);
    for (let i = 0; i < flakeCount; i++) {
      this.ambientFlakePos[i * 3] = (Math.random() - 0.5) * 66;
      this.ambientFlakePos[i * 3 + 1] = Math.random() * 26;
      this.ambientFlakePos[i * 3 + 2] = (Math.random() - 0.5) * 66;
      this.ambientFlakeSpeed[i] = 1.6 + Math.random() * 2.2;
    }
    const flakeGeo = new THREE.BufferGeometry();
    flakeGeo.setAttribute('position', new THREE.BufferAttribute(this.ambientFlakePos, 3));
    this.flakeMat = new THREE.PointsMaterial({
      size: 0.38,
      map: particleTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      color: 0xffffff,
    });
    this.ambientFlakes = new THREE.Points(flakeGeo, this.flakeMat);
    this.ambientFlakes.frustumCulled = false;
    this.scene.add(this.ambientFlakes);

    // Initialize snow for Shift 1 title showcase
    this.setupShift(1, true);
    this.phase = 'title';
    this.emitHud();

    // Bind input & resize listeners
    this.bindEvents();

    // Pre-compile shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.tick();
  }

  private createParticlePool(max: number, size: number, tex: THREE.Texture, opacity: number): ParticlePool {
    const positions = new Float32Array(max * 3);
    const colors = new Float32Array(max * 3);
    const vx = new Float32Array(max);
    const vy = new Float32Array(max);
    const vz = new Float32Array(max);
    const life = new Float32Array(max);
    const maxLife = new Float32Array(max);
    for (let i = 0; i < max; i++) {
      positions[i * 3 + 1] = -999;
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 1;
      colors[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size,
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      vertexColors: true,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.scene.add(points);
    return { max, positions, colors, vx, vy, vz, life, maxLife, cursor: 0, geo, points };
  }

  private spawnParticle(
    pool: ParticlePool,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    color: THREE.Color,
  ) {
    const i = pool.cursor;
    pool.cursor = (pool.cursor + 1) % pool.max;
    pool.positions[i * 3] = x;
    pool.positions[i * 3 + 1] = y;
    pool.positions[i * 3 + 2] = z;
    pool.vx[i] = vx;
    pool.vy[i] = vy;
    pool.vz[i] = vz;
    pool.life[i] = life;
    pool.maxLife[i] = life;
    pool.colors[i * 3] = color.r;
    pool.colors[i * 3 + 1] = color.g;
    pool.colors[i * 3 + 2] = color.b;
  }

  private bindEvents() {
    this.keyDownHandler = (e: KeyboardEvent) => {
      this.sound.unlock();
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
          this.startNewShift(this.shift);
          return;
        }
        if (code === 'KeyM') {
          this.toggleMute();
          return;
        }
        if (code === 'Escape' || code === 'KeyP') {
          if (this.phase === 'shop') {
            this.closeShop();
          } else if (this.phase === 'settings') {
            this.closeSettings();
          } else if (this.phase === 'levels') {
            this.closeLevels();
          } else if (this.phase === 'playing') {
            this.setPhase('paused');
          } else if (this.phase === 'paused') {
            this.setPhase('playing');
          }
          return;
        }
        if (code === 'KeyB' || code === 'Tab') {
          if (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'shiftComplete' || this.phase === 'shiftFailed') {
            this.openShop();
          } else if (this.phase === 'shop') {
            this.closeShop();
          }
          return;
        }
      }
      this.keys.add(code);
    };

    this.keyUpHandler = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    this.blurHandler = () => {
      this.keys.clear();
      this.touchSteer = 0;
      this.touchThrottle = 0;
      this.touchDrift = false;
      this.touchBoost = false;
    };

    this.wheelHandler = (e: WheelEvent) => {
      if (this.phase === 'playing') {
        this.camZoomTarget = THREE.MathUtils.clamp(this.camZoomTarget + e.deltaY * 0.012, 16, 34);
      }
    };

    this.resizeHandler = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const aspect = w / h;
      this.camera.left = (-this.camZoom * aspect) / 2;
      this.camera.right = (this.camZoom * aspect) / 2;
      this.camera.top = this.camZoom / 2;
      this.camera.bottom = -this.camZoom / 2;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
    window.addEventListener('blur', this.blurHandler);
    window.addEventListener('resize', this.resizeHandler);
    this.container.addEventListener('wheel', this.wheelHandler, { passive: true });
  }

  private rebuildVehicleRig() {
    if (this.truck) {
      this.scene.remove(this.truck.root);
    }
    this.truck = createVehicleRig(this.save.activeVehicleId, this.contactShadowTex);
    this.truck.root.position.set(this.px, 0, this.pz);
    this.truck.root.rotation.y = this.heading;
    this.scene.add(this.truck.root);
    this.applyUpgradesToTruck();
  }

  private applyBiome(cfg: LevelConfig) {
    this.scene.background = new THREE.Color(cfg.skyHex);
    this.scene.fog = new THREE.FogExp2(cfg.fogHex, cfg.fogDensity);
    this.sunLight.color.setHex(cfg.sunHex);
    this.sunLight.intensity = cfg.sunIntensity;
    this.hemiLight.color.setHex(cfg.hemiSkyHex);
    this.hemiLight.groundColor.setHex(cfg.hemiGroundHex);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.snowMat.color.setHex(cfg.snowHex);
    this.flakeMat.color.setHex(cfg.flakeHex);
    this.auroraGroup.visible = cfg.hasAurora;
  }

  private getActiveVehicle() {
    return VEHICLES.find((v) => v.id === this.save.activeVehicleId) ?? VEHICLES[0];
  }

  private applyUpgradesToTruck() {
    if (!this.truck) return;
    const veh = this.getActiveVehicle();
    const bladeScale = Math.max(0.85, 1 + (this.save.upgrades.blade - 1) * 0.19 + veh.bladeBonus * 0.08);
    this.truck.bladeMesh.scale.set(bladeScale, 1, 1);

    const paint = TRUCK_PAINTS.find((p) => p.id === this.save.activePaintId) ?? TRUCK_PAINTS[0];
    this.truck.paintMaterials.forEach((m) => m.color.set(paint.bodyHex));
    const accentColor = this.save.upgrades.blade >= 8 ? '#f5cf6e' : paint.accentHex;
    this.truck.accentMaterials.forEach((m) => m.color.set(accentColor));
    if (this.truck.accentMaterials[1]) {
      this.truck.accentMaterials[1].metalness = this.save.upgrades.blade >= 8 ? 0.88 : 0.62;
      this.truck.accentMaterials[1].roughness = this.save.upgrades.blade >= 8 ? 0.22 : 0.3;
    }

    const saltMat = this.truck.saltGlow.material as THREE.MeshBasicMaterial;
    saltMat.opacity = this.save.upgrades.salt > 1 ? 0.14 + (this.save.upgrades.salt - 1) * 0.045 : 0;
    const saltScale = 1 + (this.save.upgrades.salt - 1) * 0.1;
    this.truck.saltGlow.scale.setScalar(saltScale);
  }

  private spawnVillagers(spawns: VillagerSpawn[]) {
    this.clearGroupChildren(this.villagerGroup);
    this.villagers = spawns.map((sp, i) => {
      const rig = createVillagerMesh(sp.coat, sp.scarf, sp.hat);
      const [sx, sz] = sp.waypoints[0];
      rig.root.position.set(sx, 0, sz);
      this.villagerGroup.add(rig.root);
      return {
        rig,
        waypoints: sp.waypoints,
        wpIdx: 1 % sp.waypoints.length,
        speed: sp.speed,
        x: sx,
        z: sz,
        phase: i * 1.3,
        hopTimer: 0,
        waveCooldown: 0,
      };
    });
  }

  private computeZoneCells(zone: ZoneDef): number[] {
    const indices: number[] = [];
    for (let gz = 0; gz < SNOW_GRID_RES; gz++) {
      const wz = ((gz + 0.5) / SNOW_GRID_RES - 0.5) * WORLD_SIZE;
      if (wz < zone.minZ || wz > zone.maxZ) continue;
      for (let gx = 0; gx < SNOW_GRID_RES; gx++) {
        const idx = gz * SNOW_GRID_RES + gx;
        if (this.roadMask[idx] !== 1) continue;
        const wx = ((gx + 0.5) / SNOW_GRID_RES - 0.5) * WORLD_SIZE;
        if (wx >= zone.minX && wx <= zone.maxX) {
          indices.push(idx);
        }
      }
    }
    return indices;
  }

  private refreshActiveZoneBeacon() {
    this.clearGroupChildren(this.beaconGroup);
    this.activeBeaconDiamond = null;
    this.activeBeaconRing = null;
    const az = this.zoneStates[this.activeZoneIndex];
    if (!az || az.status === 'completed') return;
    const { group, diamond, ring } = createZoneBeaconMesh(
      az.def.minX,
      az.def.maxX,
      az.def.minZ,
      az.def.maxZ,
      az.def.colorHex,
    );
    this.beaconGroup.add(group);
    this.activeBeaconDiamond = diamond;
    this.activeBeaconRing = ring;
  }

  private updateZoneProgress() {
    for (let i = 0; i < this.zoneStates.length; i++) {
      const zs = this.zoneStates[i];
      if (zs.status === 'completed') {
        zs.pct = 100;
        continue;
      }
      let cleared = 0;
      const cells = zs.cellIndices;
      for (let k = 0; k < cells.length; k++) {
        if (this.snowClearedFlag[cells[k]] === 1) cleared++;
      }
      zs.pct = cells.length > 0 ? Math.min(100, (cleared / cells.length) * 100) : 100;
    }
  }

  private clearGroupChildren(group: THREE.Group) {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  private setupShift(shiftNum: number, resetTruckPos = true) {
    this.shift = shiftNum;
    const cfg = getLevelConfig(shiftNum);
    this.applyBiome(cfg);
    this.currentSnowDepth = cfg.snowDepth;
    this.timeRemaining = cfg.duration;
    this.shiftScore = 0;
    this.shiftReward = 0;
    this.timeBonus = 0;
    this.comboBonus = 0;
    this.earnedStars = 0;
    this.comboPoints = 0;
    this.comboMultiplier = 1;
    this.comboCharge = 0;
    this.comboTimer = 0;
    this.boostEnergy = 1;
    this.isDrifting = false;
    this.onIce = false;
    this.lastComboPop = null;
    this.clearedRoadCells = 0;

    // Fill snow heightfield
    for (let i = 0; i < this.snowValues.length; i++) {
      const isRoad = this.roadMask[i] === 1;
      const gx = i % SNOW_GRID_RES;
      const gz = Math.floor(i / SNOW_GRID_RES);
      const wave = Math.sin(gx * 0.27) * Math.cos(gz * 0.23) * 0.18 + Math.sin((gx + gz) * 0.14) * 0.12;
      this.snowValues[i] = isRoad ? Math.max(0.75, 0.94 + wave) : 0.0;
      this.snowClearedFlag[i] = 0;
    }
    this.rebuildSnowGeometry();

    // Build sequential city district missions for this level
    this.zoneStates = cfg.zones.map((zId: ZoneId, idx: number) => {
      const def = DISTRICT_ZONES[zId];
      return {
        def,
        cellIndices: this.computeZoneCells(def),
        status: idx === 0 ? 'active' : 'pending',
        pct: 0,
      };
    });
    this.activeZoneIndex = 0;
    this.refreshActiveZoneBeacon();

    // Clear old snowdrift mounds and spawn fresh shift drifts
    this.clearGroupChildren(this.driftGroup);
    this.drifts = [];
    const pool = [...this.driftSpawns];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const spawnCount = Math.min(cfg.driftCount, pool.length);
    for (let i = 0; i < spawnCount; i++) {
      const pt = pool[i];
      if (Math.hypot(pt.x - -3, pt.z - 18.2) < 4.5) continue;
      const isGolden = i % 5 === 0;
      const mesh = createSnowDriftMesh(isGolden);
      mesh.position.set(pt.x, 0, pt.z);
      mesh.rotation.y = Math.random() * Math.PI * 2;
      this.driftGroup.add(mesh);
      this.drifts.push({ x: pt.x, z: pt.z, isGolden, cleared: false, mesh, phase: Math.random() * Math.PI * 2 });
    }

    // Spawn colorful gift presents
    this.clearGroupChildren(this.giftGroup);
    this.gifts = [];
    const gPool = [...this.giftSpawns];
    for (let i = gPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [gPool[i], gPool[j]] = [gPool[j], gPool[i]];
    }
    const giftCount = Math.min(cfg.giftCount, gPool.length);
    for (let i = 0; i < giftCount; i++) {
      const gp = gPool[i];
      const mesh = createGiftBoxMesh(i);
      mesh.position.set(gp.x, 0.05, gp.z);
      this.giftGroup.add(mesh);
      this.gifts.push({ x: gp.x, z: gp.z, collected: false, mesh, phase: Math.random() * Math.PI * 2 });
    }

    // Spawn slippery Ice Patches (dusk / aurora / sunset levels)
    this.clearGroupChildren(this.iceGroup);
    this.icePatches = [];
    const iceSpots = [
      { x: 18.2, z: 0, r: 3.1 },
      { x: -18.2, z: 0, r: 3.1 },
      { x: 0, z: -18.2, r: 3.2 },
      { x: 11.5, z: -18.2, r: 2.7 },
      { x: -11.5, z: 18.2, r: 2.7 },
      { x: 18.2, z: 12.2, r: 2.6 },
    ];
    for (let i = 0; i < Math.min(cfg.iceCount, iceSpots.length); i++) {
      const s = iceSpots[i];
      const mesh = createIcePatchMesh(s.r);
      mesh.position.set(s.x, 0, s.z);
      this.iceGroup.add(mesh);
      this.icePatches.push({ x: s.x, z: s.z, radius: s.r, mesh });
    }

    // Spawn rolling Snowball Hazards patrolling the ring road
    this.clearGroupChildren(this.snowballGroup);
    this.snowballs = [];
    for (let i = 0; i < cfg.snowballCount; i++) {
      const progress = (1.1 + (i * 3.4) / Math.max(1, cfg.snowballCount)) % 4;
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const speed = 0.16 + i * 0.025 + cfg.level * 0.012;
      ringProgressToPos(progress, _ringTmp);
      const mesh = createSnowballMesh();
      mesh.position.set(_ringTmp.x, 1.15, _ringTmp.z);
      this.snowballGroup.add(mesh);
      this.snowballs.push({
        progress,
        speed,
        dir,
        x: _ringTmp.x,
        z: _ringTmp.z,
        stunTimer: 0,
        mesh,
      });
    }

    // Spawn Starlight Crystals (aurora / sunset levels)
    this.clearGroupChildren(this.crystalGroup);
    this.crystals = [];
    const crystalSpots = [
      { x: 18.2, z: -18.2 },
      { x: -18.2, z: -18.2 },
      { x: 18.2, z: 18.2 },
      { x: -18.2, z: 18.2 },
      { x: 8.6, z: -18.2 },
      { x: -8.6, z: -18.2 },
      { x: 18.2, z: -8.6 },
      { x: -18.2, z: -8.6 },
    ];
    for (let i = 0; i < Math.min(cfg.crystalCount, crystalSpots.length); i++) {
      const pt = crystalSpots[i];
      const mesh = createStarCrystalMesh();
      mesh.position.set(pt.x, 0.08, pt.z);
      this.crystalGroup.add(mesh);
      this.crystals.push({ x: pt.x, z: pt.z, collected: false, mesh, phase: i * 0.9 });
    }

    // Spawn Geothermal Steam Vents (sunset level)
    this.clearGroupChildren(this.ventGroup);
    this.vents = [];
    const ventSpots = [
      { x: 0, z: -18.2 },
      { x: 18.2, z: 6 },
      { x: -18.2, z: -6 },
      { x: 10.5, z: 18.2 },
    ];
    for (let i = 0; i < Math.min(cfg.ventCount, ventSpots.length); i++) {
      const pt = ventSpots[i];
      const { group, core } = createSteamVentMesh();
      group.position.set(pt.x, 0, pt.z);
      this.ventGroup.add(group);
      this.vents.push({ x: pt.x, z: pt.z, cooldown: 0, puffTimer: 0.4 + i * 0.3, group, core });
    }

    this.freeBoostTimer = 0;

    if (resetTruckPos) {
      this.px = -3.0;
      this.pz = 18.2;
      this.vx = 0;
      this.vz = 0;
      this.heading = Math.PI / 2;
      this.angVel = 0;
      this.bodyRoll = 0;
      this.bodyPitch = 0;
      this.squashY = 1;
      this.truck.root.position.set(this.px, 0, this.pz);
      this.truck.root.rotation.y = this.heading;
    }
  }

  private rebuildSnowGeometry() {
    const pos = this.snowGeo.attributes.position as THREE.BufferAttribute;
    for (let gz = 0; gz < SNOW_GRID_RES; gz++) {
      for (let gx = 0; gx < SNOW_GRID_RES; gx++) {
        const idx = gz * SNOW_GRID_RES + gx;
        const val = this.snowValues[idx];
        const isRoad = this.roadMask[idx] === 1;
        let y: number;
        if (!isRoad) {
          // Slightly raised clean snow banks around town lawns & curbs
          y = 0.08 + Math.sin(gx * 0.45) * Math.cos(gz * 0.4) * 0.04;
        } else {
          // When cleared below 0.22, sink below asphalt plane (y=0) to reveal clean dark road!
          y = val < 0.2 ? -0.05 : val * this.currentSnowDepth;
        }
        pos.setY(idx, y);
      }
    }
    pos.needsUpdate = true;
    this.snowGeo.computeVertexNormals();
    this.snowDirty = false;
  }

  private clearSnowCircle(wx: number, wz: number, radius: number, strength = 1.0): { clearedAmount: number; newlyClearedCells: number } {
    const cellSize = WORLD_SIZE / SNOW_GRID_RES;
    const gcx = (wx / WORLD_SIZE + 0.5) * SNOW_GRID_RES;
    const gcz = (wz / WORLD_SIZE + 0.5) * SNOW_GRID_RES;
    const rCells = Math.ceil(radius / cellSize) + 1;
    const minX = Math.max(0, Math.floor(gcx - rCells));
    const maxX = Math.min(SNOW_GRID_RES - 1, Math.ceil(gcx + rCells));
    const minZ = Math.max(0, Math.floor(gcz - rCells));
    const maxZ = Math.min(SNOW_GRID_RES - 1, Math.ceil(gcz + rCells));
    const rSq = radius * radius;

    let clearedAmount = 0;
    let newlyClearedCells = 0;

    for (let gz = minZ; gz <= maxZ; gz++) {
      const cz = ((gz + 0.5) / SNOW_GRID_RES - 0.5) * WORLD_SIZE;
      const dz = cz - wz;
      for (let gx = minX; gx <= maxX; gx++) {
        const idx = gz * SNOW_GRID_RES + gx;
        if (this.roadMask[idx] !== 1) continue;
        const prev = this.snowValues[idx];
        if (prev <= 0.05) continue;
        const cx = ((gx + 0.5) / SNOW_GRID_RES - 0.5) * WORLD_SIZE;
        const dx = cx - wx;
        const distSq = dx * dx + dz * dz;
        if (distSq > rSq) continue;

        const falloff = 1 - distSq / rSq;
        const cut = Math.min(prev, strength * (0.65 + falloff * 0.65));
        const next = Math.max(0, prev - cut);
        if (next < 0.2 && this.snowClearedFlag[idx] === 0) {
          this.snowClearedFlag[idx] = 1;
          this.clearedRoadCells++;
          newlyClearedCells++;
        }
        this.snowValues[idx] = next;
        clearedAmount += cut;
        this.snowDirty = true;
      }
    }
    return { clearedAmount, newlyClearedCells };
  }

  private pushComboPop(amount: number, label: string, isPenalty = false) {
    this.comboPopSeq++;
    this.lastComboPop = { id: this.comboPopSeq, amount, label, isPenalty };
    this.lastComboPopTimer = 1.6;
  }

  private cashInCombo() {
    if (this.comboPoints <= 0) return;
    const total = Math.round(this.comboPoints * this.comboMultiplier);
    this.save.coins += total;
    this.save.totalCoinsEarned += total;
    this.shiftScore += total;
    if (this.shiftScore > this.save.bestShiftScore) {
      this.save.bestShiftScore = this.shiftScore;
    }
    writeSave(this.save);
    if (this.comboMultiplier >= 2 || total >= 25) {
      this.sound.playComboCashIn(this.comboMultiplier);
      this.pushComboPop(total, this.comboMultiplier >= 2 ? `x${this.comboMultiplier} Drift Bank` : 'Snow Bank');
    }
    this.comboPoints = 0;
    this.comboMultiplier = 1;
    this.comboCharge = 0;
    this.comboTimer = 0;
    this.emitHud();
  }

  private penalizeCombo() {
    if (this.comboPoints <= 0) return;
    const lost = Math.round(this.comboPoints * 0.45);
    this.comboPoints = Math.max(0, this.comboPoints - lost);
    this.comboMultiplier = Math.max(1, this.comboMultiplier - 1);
    this.comboCharge = 0;
    this.pushComboPop(lost, 'Bump', true);
  }

  private completeShift() {
    this.cashInCombo();
    const cfg = getLevelConfig(this.shift);
    let stars = 1;
    if (this.timeRemaining >= 24) stars = 2;
    if (this.timeRemaining >= 48) stars = 3;
    this.earnedStars = stars;
    const prevStars = this.save.levelStars[this.shift] ?? 0;
    if (stars > prevStars) {
      this.save.levelStars[this.shift] = stars;
    }

    const veh = this.getActiveVehicle();
    this.shiftReward = Math.round(cfg.reward * veh.coinMult);
    this.timeBonus = Math.round(this.timeRemaining * 1.1);
    this.comboBonus = Math.round(this.drifts.filter((d) => d.cleared).length * 5);
    const totalBonus = this.shiftReward + this.timeBonus + this.comboBonus;
    this.save.coins += totalBonus;
    this.save.totalCoinsEarned += totalBonus;
    this.shiftScore += totalBonus;
    if (this.shiftScore > this.save.bestShiftScore) {
      this.save.bestShiftScore = this.shiftScore;
    }
    if (this.shift + 1 > this.save.highestShift) {
      this.save.highestShift = this.shift + 1;
    }
    writeSave(this.save);
    this.sound.playShiftComplete();
    this.phase = 'shiftComplete';
    this.emitHud();
  }

  private failShift() {
    this.cashInCombo();
    this.sound.playShiftFailed();
    this.phase = 'shiftFailed';
    this.emitHud();
  }

  // Public API for React UI
  public startNewShift(shiftNum = this.shift) {
    this.sound.unlock();
    this.sound.playClick();
    this.setupShift(shiftNum, true);
    this.phase = 'playing';
    this.emitHud();
  }

  public selectLevel(levelNum: number) {
    if (levelNum > this.save.highestShift && levelNum > 1) return;
    this.startNewShift(levelNum);
  }

  public nextShift() {
    this.startNewShift(this.shift + 1);
  }

  public restartShift() {
    this.startNewShift(this.shift);
  }

  public setPhase(phase: GamePhase) {
    this.sound.unlock();
    this.sound.playClick();
    this.phase = phase;
    this.keys.clear();
    this.emitHud();
  }

  public openShop() {
    this.sound.unlock();
    this.sound.playClick();
    if (this.phase === 'shop') return;
    if (this.phase !== 'settings' && this.phase !== 'levels') {
      this.prevPhaseBeforeModal = this.phase;
    }
    this.phase = 'shop';
    this.keys.clear();
    this.emitHud();
  }

  public closeShop() {
    this.sound.unlock();
    this.sound.playClick();
    this.phase = this.prevPhaseBeforeModal;
    this.emitHud();
  }

  public openSettings() {
    this.sound.unlock();
    this.sound.playClick();
    if (this.phase === 'settings') return;
    if (this.phase !== 'shop' && this.phase !== 'levels') {
      this.prevPhaseBeforeModal = this.phase;
    }
    this.phase = 'settings';
    this.keys.clear();
    this.emitHud();
  }

  public closeSettings() {
    this.sound.unlock();
    this.sound.playClick();
    this.phase = this.prevPhaseBeforeModal;
    this.emitHud();
  }

  public openLevels() {
    this.sound.unlock();
    this.sound.playClick();
    if (this.phase === 'levels') return;
    if (this.phase !== 'shop' && this.phase !== 'settings') {
      this.prevPhaseBeforeModal = this.phase;
    }
    this.phase = 'levels';
    this.keys.clear();
    this.emitHud();
  }

  public closeLevels() {
    this.sound.unlock();
    this.sound.playClick();
    this.phase = this.prevPhaseBeforeModal;
    this.emitHud();
  }

  public setTouchMode(mode: TouchControlMode) {
    this.sound.unlock();
    this.sound.playClick();
    this.save.touchMode = mode;
    writeSave(this.save);
    this.emitHud();
  }

  public toggleMute() {
    this.sound.unlock();
    this.sound.toggleMute();
    this.emitHud();
  }

  public setTouchDrive(steer: number, throttle: number) {
    this.sound.unlock();
    this.touchSteer = THREE.MathUtils.clamp(steer, -1, 1);
    this.touchThrottle = THREE.MathUtils.clamp(throttle, -1, 1);
  }

  public setTouchDrift(held: boolean) {
    this.sound.unlock();
    this.touchDrift = held;
  }

  public setTouchBoost(held: boolean) {
    this.sound.unlock();
    this.touchBoost = held;
  }

  public adjustZoom(delta: number) {
    this.camZoomTarget = THREE.MathUtils.clamp(this.camZoomTarget + delta, 16, 34);
  }

  public buyUpgrade(key: UpgradeKey) {
    this.sound.unlock();
    const cfg = UPGRADES.find((u) => u.key === key);
    if (!cfg) return;
    const lv = this.save.upgrades[key];
    if (lv >= cfg.maxLevel) return;
    const cost = getUpgradeCost(cfg, lv);
    if (this.save.coins < cost) return;
    this.save.coins -= cost;
    this.save.upgrades[key] = lv + 1;
    writeSave(this.save);
    this.applyUpgradesToTruck();
    this.sound.playPurchase();
    this.squashY = 1.18;
    this.emitHud();
  }

  public selectOrBuyVehicle(vehicleId: VehicleId) {
    this.sound.unlock();
    const veh = VEHICLES.find((v) => v.id === vehicleId);
    if (!veh) return;
    if (this.save.ownedVehicles.includes(vehicleId)) {
      this.save.activeVehicleId = vehicleId;
      writeSave(this.save);
      this.rebuildVehicleRig();
      this.sound.playClick();
      this.emitHud();
      return;
    }
    if (this.save.coins < veh.cost) return;
    this.save.coins -= veh.cost;
    this.save.ownedVehicles.push(vehicleId);
    this.save.activeVehicleId = vehicleId;
    writeSave(this.save);
    this.rebuildVehicleRig();
    this.sound.playPurchase();
    this.squashY = 1.22;
    this.emitHud();
  }

  public selectOrBuyPaint(paintId: string) {
    this.sound.unlock();
    const paint = TRUCK_PAINTS.find((p) => p.id === paintId);
    if (!paint) return;
    if (this.save.ownedPaints.includes(paintId)) {
      this.save.activePaintId = paintId;
      writeSave(this.save);
      this.applyUpgradesToTruck();
      this.sound.playClick();
      this.emitHud();
      return;
    }
    if (this.save.coins < paint.cost) return;
    this.save.coins -= paint.cost;
    this.save.ownedPaints.push(paintId);
    this.save.activePaintId = paintId;
    writeSave(this.save);
    this.applyUpgradesToTruck();
    this.sound.playPurchase();
    this.emitHud();
  }

  private getClearedPct(): number {
    const az = this.zoneStates[this.activeZoneIndex];
    return az ? az.pct : Math.min(100, (this.clearedRoadCells / this.roadCellCount) * 100);
  }

  private emitHud() {
    const cfg = getLevelConfig(this.shift);
    const driftWindow = 2.0 + (this.save.upgrades.drift - 1) * 0.35;
    const az = this.zoneStates[this.activeZoneIndex];
    const targetPct = az ? az.def.targetPct : 75;
    const activeZoneName = az ? az.def.name : cfg.name;
    const activeZoneDistM = az
      ? Math.max(
          0,
          Math.round(
            Math.hypot(
              this.px - (az.def.minX + az.def.maxX) / 2,
              this.pz - (az.def.minZ + az.def.maxZ) / 2,
            ),
          ),
        )
      : 0;

    const collectibles: { x: number; z: number; kind: 'gift' | 'crystal' }[] = [];
    for (let i = 0; i < this.gifts.length; i++) {
      if (!this.gifts[i].collected) collectibles.push({ x: this.gifts[i].x, z: this.gifts[i].z, kind: 'gift' });
    }
    for (let i = 0; i < this.crystals.length; i++) {
      if (!this.crystals[i].collected) collectibles.push({ x: this.crystals[i].x, z: this.crystals[i].z, kind: 'crystal' });
    }

    this.onHud({
      phase: this.phase,
      shift: this.shift,
      shiftName: cfg.name,
      biome: cfg.biome,
      biomeAccent: az ? az.def.colorHex : cfg.accentHex,
      clearedPct: this.getClearedPct(),
      targetPct,
      activeZoneIndex: this.activeZoneIndex,
      totalZones: this.zoneStates.length,
      activeZoneName,
      activeZoneDistM,
      minimap: {
        playerX: this.px,
        playerZ: this.pz,
        heading: this.heading,
        zones: this.zoneStates.map((zs) => ({
          id: zs.def.id,
          name: zs.def.shortName,
          minX: zs.def.minX,
          maxX: zs.def.maxX,
          minZ: zs.def.minZ,
          maxZ: zs.def.maxZ,
          colorHex: zs.def.colorHex,
          status: zs.status,
          pct: zs.pct,
        })),
        snowballs: this.snowballs
          .filter((sb) => sb.stunTimer <= 0)
          .map((sb) => ({ x: sb.x, z: sb.z })),
        villagers: this.villagers.map((v) => ({ x: v.x, z: v.z })),
        collectibles,
      },
      timeRemaining: Math.max(0, this.timeRemaining),
      coins: this.save.coins,
      totalCoinsEarned: this.save.totalCoinsEarned,
      bestShiftScore: this.save.bestShiftScore,
      shiftScore: this.shiftScore,
      comboPoints: this.comboPoints,
      comboMultiplier: this.comboMultiplier,
      comboTimerRatio: this.comboTimer > 0 ? Math.min(1, this.comboTimer / driftWindow) : 0,
      isDrifting: this.isDrifting,
      onIce: this.onIce,
      boostRatio: this.boostEnergy,
      driftsCleared: this.drifts.filter((d) => d.cleared).length,
      driftsTotal: this.drifts.length,
      giftsCollected: this.gifts.filter((g) => g.collected).length,
      giftsTotal: this.gifts.length,
      crystalsCollected: this.crystals.filter((c) => c.collected).length,
      crystalsTotal: this.crystals.length,
      speedKph: Math.round(Math.hypot(this.vx, this.vz) * 3.1),
      muted: this.sound.isMuted(),
      touchMode: this.save.touchMode,
      upgrades: { ...this.save.upgrades },
      ownedPaints: [...this.save.ownedPaints],
      activePaintId: this.save.activePaintId,
      ownedVehicles: [...this.save.ownedVehicles],
      activeVehicleId: this.save.activeVehicleId,
      levelStars: { ...this.save.levelStars },
      highestUnlockedLevel: Math.max(1, this.save.highestShift),
      lastComboPop: this.lastComboPop,
      shiftReward: this.shiftReward,
      timeBonus: this.timeBonus,
      comboBonus: this.comboBonus,
      earnedStars: this.earnedStars,
    });
  }

  private stepSimulation(dt: number) {
    this.elapsedTime += dt;

    // Gentle zoom damping
    const zoomPrev = this.camZoom;
    this.camZoom = THREE.MathUtils.damp(this.camZoom, this.camZoomTarget, 7, dt);
    if (Math.abs(this.camZoom - zoomPrev) > 0.002) {
      const aspect = (this.container.clientWidth || window.innerWidth) / Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.left = (-this.camZoom * aspect) / 2;
      this.camera.right = (this.camZoom * aspect) / 2;
      this.camera.top = this.camZoom / 2;
      this.camera.bottom = -this.camZoom / 2;
      this.camera.updateProjectionMatrix();
    }

    // Update ambient snowflakes always
    const fPos = this.ambientFlakePos;
    const fCount = this.ambientFlakeSpeed.length;
    for (let i = 0; i < fCount; i++) {
      fPos[i * 3 + 1] -= this.ambientFlakeSpeed[i] * dt;
      fPos[i * 3] += Math.sin(this.elapsedTime * 0.7 + i) * dt * 0.45;
      if (fPos[i * 3 + 1] < 0) {
        fPos[i * 3 + 1] = 24 + Math.random() * 4;
        fPos[i * 3] = (Math.random() - 0.5) * 66;
        fPos[i * 3 + 2] = (Math.random() - 0.5) * 66;
      }
    }
    (this.ambientFlakes.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // Gentle village chimney smoke puffs
    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0 && this.chimneyTips.length > 0) {
      this.smokeTimer = 0.22;
      const tip = this.chimneyTips[Math.floor(Math.random() * this.chimneyTips.length)];
      this.spawnParticle(
        this.smokePool,
        tip.x + (Math.random() - 0.5) * 0.2,
        tip.y,
        tip.z + (Math.random() - 0.5) * 0.2,
        0.35 + Math.random() * 0.35,
        1.45 + Math.random() * 0.5,
        -0.2 + (Math.random() - 0.5) * 0.25,
        2.6 + Math.random() * 0.8,
        _colSmoke,
      );
    }

    // Animate snowdrift marker pennants & spinning golden crystal stars
    for (let i = 0; i < this.drifts.length; i++) {
      const d = this.drifts[i];
      if (!d.cleared) {
        d.mesh.position.y = Math.sin(this.elapsedTime * 2.4 + d.phase) * 0.04;
        if (d.isGolden) {
          const star = d.mesh.getObjectByName('crystalStar');
          if (star) {
            star.rotation.y += dt * 2.2;
            star.position.y = 1.98 + Math.sin(this.elapsedTime * 3.4 + d.phase) * 0.14;
          }
        }
      }
    }

    // Animate colorful bobbing holiday gift presents
    for (let i = 0; i < this.gifts.length; i++) {
      const g = this.gifts[i];
      if (!g.collected) {
        g.mesh.rotation.y += dt * 1.1;
        g.mesh.position.y = 0.06 + Math.sin(this.elapsedTime * 2.8 + g.phase) * 0.1;
      }
    }

    // Gentle festive twinkle on overhead string light bulbs & arch lanterns
    for (let i = 0; i < this.twinkleBulbs.length; i++) {
      const bulb = this.twinkleBulbs[i];
      const mat = bulb.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.05 + 0.65 * Math.sin(this.elapsedTime * 3.2 + i * 1.37);
    }

    // Animate Starlight Crystals & Geothermal Steam Vents
    for (let i = 0; i < this.crystals.length; i++) {
      const c = this.crystals[i];
      if (!c.collected) {
        c.mesh.rotation.y += dt * 1.9;
        c.mesh.position.y = 0.08 + Math.sin(this.elapsedTime * 3.2 + c.phase) * 0.16;
      }
    }

    for (let i = 0; i < this.vents.length; i++) {
      const v = this.vents[i];
      if (v.cooldown > 0) v.cooldown -= dt;
      const mat = v.core.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.85 + 0.5 * Math.sin(this.elapsedTime * 4.5 + i);
      v.puffTimer -= dt;
      if (v.puffTimer <= 0) {
        v.puffTimer = 0.28 + Math.random() * 0.25;
        this.spawnParticle(
          this.smokePool,
          v.x + (Math.random() - 0.5) * 0.7,
          0.35,
          v.z + (Math.random() - 0.5) * 0.7,
          (Math.random() - 0.5) * 0.4,
          1.8 + Math.random() * 0.9,
          (Math.random() - 0.5) * 0.4,
          1.2 + Math.random() * 0.5,
          _colSteam,
        );
      }
    }

    // Gentle Aurora Borealis ribbon shimmer
    if (this.auroraGroup.visible) {
      for (let i = 0; i < this.auroraMeshes.length; i++) {
        const am = this.auroraMeshes[i];
        am.position.y = (i === 1 ? 32 : i === 0 ? 28 : 26) + Math.sin(this.elapsedTime * 0.45 + i * 1.8) * 1.6;
        am.rotation.z = Math.sin(this.elapsedTime * 0.28 + i) * 0.04;
        const amat = am.material as THREE.MeshBasicMaterial;
        amat.opacity = 0.2 + 0.1 * Math.sin(this.elapsedTime * 0.85 + i * 2.1);
      }
    }

    // Animate strolling Alpine Villagers along sidewalks (wave & hop playfully when truck nears!)
    for (let i = 0; i < this.villagers.length; i++) {
      const v = this.villagers[i];
      if (v.waveCooldown > 0) v.waveCooldown -= dt;
      const distTruck = Math.hypot(v.x - this.px, v.z - this.pz);
      if (distTruck < 4.0) {
        // Cozy hop & friendly wave as snow plow passes by
        if (v.waveCooldown <= 0) {
          v.waveCooldown = 1.6;
          v.hopTimer = 0.5;
        }
        v.rig.root.rotation.y = Math.atan2(this.px - v.x, this.pz - v.z);
        v.rig.armR.rotation.x = -2.4 + Math.sin(this.elapsedTime * 16 + i) * 0.4;
        v.rig.armL.rotation.x = 0.2;
        v.rig.legL.rotation.x = 0;
        v.rig.legR.rotation.x = 0;
      } else {
        const [tx, tz] = v.waypoints[v.wpIdx];
        const dx = tx - v.x;
        const dz = tz - v.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.25) {
          v.wpIdx = (v.wpIdx + 1) % v.waypoints.length;
        } else {
          const step = Math.min(d, v.speed * dt);
          v.x += (dx / d) * step;
          v.z += (dz / d) * step;
          v.rig.root.rotation.y = Math.atan2(dx, dz);
        }
        const walk = Math.sin(this.elapsedTime * 7.2 + v.phase);
        v.rig.legL.rotation.x = walk * 0.48;
        v.rig.legR.rotation.x = -walk * 0.48;
        v.rig.armL.rotation.x = -walk * 0.36;
        v.rig.armR.rotation.x = walk * 0.36;
      }
      if (v.hopTimer > 0) {
        v.hopTimer = Math.max(0, v.hopTimer - dt);
        v.rig.root.position.set(v.x, Math.sin((v.hopTimer / 0.5) * Math.PI) * 0.38, v.z);
      } else {
        v.rig.root.position.set(v.x, 0, v.z);
      }
    }

    // Animate active 3D district beacon diamond & pulse ring
    if (this.activeBeaconDiamond) {
      this.activeBeaconDiamond.rotation.y += dt * 1.8;
      this.activeBeaconDiamond.position.y = 6.2 + Math.sin(this.elapsedTime * 2.8) * 0.55;
    }
    if (this.activeBeaconRing) {
      const s = 1 + Math.sin(this.elapsedTime * 3.4) * 0.14;
      this.activeBeaconRing.scale.setScalar(s);
    }

    // Spring-wobble decay for interactive snowmen
    for (let i = 0; i < this.snowmen.length; i++) {
      const sm = this.snowmen[i];
      if (sm.cooldown > 0) sm.cooldown -= dt;
      if (sm.wobble > 0.005) {
        sm.wobble *= Math.exp(-3.4 * dt);
        sm.mesh.rotation.z = Math.sin(this.elapsedTime * 22 + i) * sm.wobble * 0.34;
        const sc = 1 + Math.sin(this.elapsedTime * 26) * sm.wobble * 0.08;
        sm.mesh.scale.set(1 / Math.sqrt(sc), sc, 1 / Math.sqrt(sc));
      } else {
        sm.mesh.rotation.z = 0;
        sm.mesh.scale.set(1, 1, 1);
      }
    }

    // Spin beacon smoothly
    this.truck.beaconGroup.rotation.y += dt * (this.phase === 'playing' ? 7.5 : 3.2);

    // Hitstop freeze for tactile heavy drift impacts
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateParticles(dt * 0.2);
      return;
    }

    // Camera zoom hotkeys Q/E
    if (this.keys.has('KeyQ')) this.camZoomTarget = Math.min(34, this.camZoomTarget + dt * 14);
    if (this.keys.has('KeyE')) this.camZoomTarget = Math.max(16, this.camZoomTarget - dt * 14);

    if (this.phase === 'playing') {
      this.updateGameplay(dt);
    } else {
      this.sound.updateContinuous(0, 0, 0, false, false);
      if (this.phase === 'title') {
        this.titleOrbitAngle += dt * 0.11;
        const r = 46;
        this.camera.position.set(
          Math.cos(this.titleOrbitAngle) * r,
          34,
          Math.sin(this.titleOrbitAngle) * r,
        );
        this.camera.lookAt(0, 2.2, 0);
      }
    }

    this.updateParticles(dt);

    if (this.snowDirty) {
      this.rebuildSnowGeometry();
    }

    if (this.lastComboPopTimer > 0) {
      this.lastComboPopTimer -= dt;
      if (this.lastComboPopTimer <= 0 && this.lastComboPop !== null) {
        this.lastComboPop = null;
      }
    }

    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.08;
      this.emitHud();
    }
  }

  private updateGameplay(dt: number) {
    // Shift countdown timer
    this.timeRemaining -= dt;
    if (this.bumpCooldown > 0) this.bumpCooldown -= dt;

    // Upgrade & Vehicle driven stats (8 equipment upgrades Lv. 1..8)
    const veh = this.getActiveVehicle();
    const bladeLv = this.save.upgrades.blade;
    const engineLv = this.save.upgrades.engine;
    const driftLv = this.save.upgrades.drift;
    const saltLv = this.save.upgrades.salt;
    const boostLv = this.save.upgrades.boost;
    const blowerLv = this.save.upgrades.blower;
    const chainsLv = this.save.upgrades.chains;
    const magnetLv = this.save.upgrades.magnet;

    const maxSpeed = 12.6 * (1 + (engineLv - 1) * 0.1) * veh.speedMult;
    const accel = 21.5 * (1 + (engineLv - 1) * 0.09) * veh.speedMult;
    const bladeWidth = Math.max(2.1, 2.5 + (bladeLv - 1) * 0.44 + veh.bladeBonus);
    const driftWindow = 2.0 + (driftLv - 1) * 0.35;
    const valueMult = (1 + (saltLv - 1) * 0.16) * veh.coinMult;
    const boostDuration = 2.4 + (boostLv - 1) * 0.55;
    const chainGripBonus = 1 + (chainsLv - 1) * 0.18;
    const magnetRange = 2.0 + (magnetLv - 1) * 0.85;

    // Continuous inputs (keyboard + responsive multi-touch virtual joystick / buttons / steering)
    const kbThrottle = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
                       (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const kbSteer = (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
                    (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
    const throttle = Math.abs(this.touchThrottle) > 0.08 ? this.touchThrottle : kbThrottle;
    const steerInput = Math.abs(this.touchSteer) > 0.08 ? this.touchSteer : kbSteer;
    const handbrake = this.keys.has('Space') || this.touchDrift;

    if (this.freeBoostTimer > 0) this.freeBoostTimer = Math.max(0, this.freeBoostTimer - dt);
    const wantsBoost =
      this.freeBoostTimer > 0 ||
      ((this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBoost) &&
        throttle >= 0 &&
        this.boostEnergy > 0.05);

    const boosting = wantsBoost;
    if (boosting && this.freeBoostTimer <= 0) {
      this.boostEnergy = Math.max(0, this.boostEnergy - dt / boostDuration);
    } else if (!boosting) {
      const rechargeRate = this.isDrifting ? 0.22 + (boostLv - 1) * 0.035 : 0.08 + (boostLv - 1) * 0.015;
      this.boostEnergy = Math.min(1, this.boostEnergy + dt * rechargeRate);
    }

    // Check slippery ice patches
    this.onIce = false;
    for (let i = 0; i < this.icePatches.length; i++) {
      const ip = this.icePatches[i];
      if (Math.hypot(this.px - ip.x, this.pz - ip.z) < ip.radius + 0.65) {
        this.onIce = true;
        break;
      }
    }

    // Forward & right unit vectors (truck faces +Z in local space)
    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);

    // Decompose velocity into forward & lateral components
    let vFwd = this.vx * fwdX + this.vz * fwdZ;
    let vLat = this.vx * rightX + this.vz * rightZ;

    // Apply throttle & boost force
    const speedCap = boosting ? maxSpeed * 1.46 : maxSpeed;
    if (throttle > 0) {
      vFwd += (boosting ? accel * 1.62 : accel) * (this.onIce ? 0.85 : 1.0) * dt;
    } else if (throttle < 0) {
      vFwd -= accel * 0.78 * (this.onIce ? 0.7 : 1.0) * dt;
    } else {
      vFwd *= Math.exp((this.onIce ? -1.1 : -2.8) * dt);
    }
    vFwd = THREE.MathUtils.clamp(vFwd, -maxSpeed * 0.52, speedCap);

    // Responsive arcade steering (higher turn rate during drifts!)
    const speedFactor = Math.min(1, Math.abs(vFwd) / 4.2);
    const dirSign = vFwd >= -0.2 ? 1 : -1;
    const turnRate = (handbrake ? 3.55 + (driftLv - 1) * 0.12 : 2.65) * (0.35 + 0.65 * speedFactor);
    const targetAngVel = steerInput * turnRate * dirSign;
    this.angVel = THREE.MathUtils.damp(this.angVel, targetAngVel, handbrake || this.onIce ? 7.5 : 11, dt);
    this.heading += this.angVel * dt;

    // Compute lateral grip (Ice Chains + high-grip vehicles tame slick ice!)
    let latGrip = handbrake ? 1.55 : 6.2;
    if (this.onIce) {
      latGrip *= Math.min(0.98, 0.26 * veh.iceGrip * chainGripBonus);
    }
    vLat *= Math.exp(-latGrip * dt);

    // Slight forward drag during sharp drift
    if (handbrake && Math.abs(steerInput) > 0 && !this.onIce) {
      vFwd *= Math.exp(-0.55 * dt);
    }

    // Recompose world velocity
    const newFwdX = Math.sin(this.heading);
    const newFwdZ = Math.cos(this.heading);
    const newRightX = Math.cos(this.heading);
    const newRightZ = -Math.sin(this.heading);

    this.vx = newFwdX * vFwd + newRightX * vLat;
    this.vz = newFwdZ * vFwd + newRightZ * vLat;

    // Check drift state
    const speed = Math.hypot(this.vx, this.vz);
    this.isDrifting = (handbrake && speed > 3.8) || (Math.abs(vLat) > 2.6 && speed > 4.6);

    // Integrate position with forgiving sliding collision resolution
    this.px += this.vx * dt;
    this.pz += this.vz * dt;
    const truckRadius = 1.32;
    let collidedHard = false;
    let maxImpact = 0;

    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const closestX = THREE.MathUtils.clamp(this.px, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(this.pz, c.minZ, c.maxZ);
      const dx = this.px - closestX;
      const dz = this.pz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < truckRadius * truckRadius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = truckRadius - dist;
        this.px += nx * overlap;
        this.pz += nz * overlap;

        const vn = this.vx * nx + this.vz * nz;
        if (vn < 0) {
          const impact = -vn;
          this.vx -= nx * vn * 1.32;
          this.vz -= nz * vn * 1.32;
          if (impact > 4.5) {
            collidedHard = true;
            maxImpact = Math.max(maxImpact, impact);
          }
        }
      }
    }

    if (collidedHard && this.bumpCooldown <= 0) {
      this.bumpCooldown = 0.45;
      this.shakeIntensity = Math.min(0.95, 0.25 + maxImpact * 0.045);
      this.squashY = 0.84;
      this.sound.playBump(Math.min(1, maxImpact / 12));
      if (maxImpact > 7.5 && this.comboPoints >= 25) {
        this.penalizeCombo();
      }
    }

    // Plow snow along the curved front blade width (3 overlapping clear stamps across blade span!)
    const bladeCenterX = this.px + newFwdX * 2.18;
    const bladeCenterZ = this.pz + newFwdZ * 2.18;
    const stamps = bladeWidth > 3.9 ? 5 : 3;
    const stampRadius = (bladeWidth / stamps) * 0.92;
    let totalCleared = 0;
    let newlyCells = 0;

    for (let s = 0; s < stamps; s++) {
      const t = s / (stamps - 1) - 0.5;
      const offset = t * (bladeWidth - 0.6);
      const sx = bladeCenterX + newRightX * offset;
      const sz = bladeCenterZ + newRightZ * offset;
      const res = this.clearSnowCircle(sx, sz, stampRadius, 1.0);
      totalCleared += res.clearedAmount;
      newlyCells += res.newlyClearedCells;
    }

    // Heated Salt Rig bonus melt halo right around truck
    if (saltLv > 1) {
      const saltRes = this.clearSnowCircle(this.px, this.pz, 1.65 + (saltLv - 1) * 0.28, 0.52 + saltLv * 0.08);
      totalCleared += saltRes.clearedAmount * 0.65;
      newlyCells += saltRes.newlyClearedCells;
    }

    // Rotary Blower clears a wider circular swath beside the rig
    if (blowerLv > 1) {
      const blowR = bladeWidth * 0.46 + (blowerLv - 1) * 0.32;
      const blowRes = this.clearSnowCircle(bladeCenterX, bladeCenterZ, blowR, 0.72 + blowerLv * 0.06);
      totalCleared += blowRes.clearedAmount * 0.45;
      newlyCells += blowRes.newlyClearedCells;
    }

    // Harder, tighter economy so maxing out the garage takes real progression!
    if (totalCleared > 0.08) {
      const driftBoost = this.isDrifting ? 1.65 : 1.0;
      const pts = (newlyCells * 0.42 + totalCleared * 0.12) * valueMult * driftBoost;
      this.comboPoints += pts;
      this.comboTimer = driftWindow;

      const iceMult = this.onIce ? 1.45 : 1.0;
      const chargeRate = (this.isDrifting ? 0.14 : 0.04) * veh.driftBonus * iceMult * (1 + (driftLv - 1) * 0.08);
      this.comboCharge += totalCleared * chargeRate * 0.18;
      if (this.comboCharge >= 1.0 && this.comboMultiplier < 5) {
        this.comboCharge = 0;
        this.comboMultiplier++;
        this.sound.playComboTier(this.comboMultiplier);
        this.squashY = 1.1;
      }

      // Throw curling snow rooster-tails off the blade sides!
      const sprayCount = Math.min(8, Math.ceil(totalCleared * (this.isDrifting ? 2.4 : 1.15)));
      for (let k = 0; k < sprayCount; k++) {
        const side = Math.random() > 0.3 ? 1 : -1;
        const spread = (Math.random() * 0.5) * bladeWidth * side;
        const px = bladeCenterX + newRightX * spread;
        const pz = bladeCenterZ + newRightZ * spread;
        const eject = (this.isDrifting ? 5.6 : 3.2) + Math.random() * 2.8;
        this.spawnParticle(
          this.sprayPool,
          px,
          0.35 + Math.random() * 0.2,
          pz,
          newRightX * side * eject - this.vx * 0.15 + (Math.random() - 0.5) * 1.4,
          2.6 + Math.random() * 2.8,
          newRightZ * side * eject - this.vz * 0.15 + (Math.random() - 0.5) * 1.4,
          0.45 + Math.random() * 0.32,
          _colSnow,
        );
      }
    } else if (this.isDrifting && speed > 4.2) {
      // Drifting even on damp snow throws soft side spray & keeps combo warm
      this.comboTimer = Math.max(this.comboTimer, Math.min(driftWindow, this.comboTimer + dt * 0.5));
      if (Math.random() < 0.65) {
        const side = vLat >= 0 ? -1 : 1;
        this.spawnParticle(
          this.sprayPool,
          this.px - newFwdX * 0.8 + newRightX * side * 0.9,
          0.28,
          this.pz - newFwdZ * 0.8 + newRightZ * side * 0.9,
          newRightX * side * (2.5 + Math.random() * 2),
          1.4 + Math.random() * 1.5,
          newRightZ * side * (2.5 + Math.random() * 2),
          0.35 + Math.random() * 0.22,
          _colSnow,
        );
      }
    }

    // Exhaust steam burst during turbo boost
    if (boosting && Math.random() < 0.75) {
      this.truck.exhaustTip.getWorldPosition(_tmpVec);
      this.spawnParticle(
        this.smokePool,
        _tmpVec.x,
        _tmpVec.y,
        _tmpVec.z,
        (Math.random() - 0.5) * 0.8,
        2.2 + Math.random() * 1.2,
        (Math.random() - 0.5) * 0.8,
        0.55 + Math.random() * 0.25,
        _colExhaust,
      );
    }

    // Check bonus 3D snowdrift mound smashing!
    for (let i = 0; i < this.drifts.length; i++) {
      const d = this.drifts[i];
      if (d.cleared) continue;
      const dist = Math.hypot(d.x - bladeCenterX, d.z - bladeCenterZ);
      const distBody = Math.hypot(d.x - this.px, d.z - this.pz);
      if (dist < bladeWidth * 0.52 + 1.05 || distBody < 2.0) {
        d.cleared = true;
        d.mesh.visible = false;
        this.clearSnowCircle(d.x, d.z, 2.8, 1.0);
        const bonusPts = Math.round((d.isGolden ? 34 : 12) * valueMult);
        this.comboPoints += bonusPts;
        this.comboTimer = driftWindow;
        this.boostEnergy = Math.min(1, this.boostEnergy + (d.isGolden ? 0.42 : 0.18));
        this.hitstopTimer = d.isGolden ? 0.048 : 0.032;
        this.shakeIntensity = Math.min(0.85, this.shakeIntensity + (d.isGolden ? 0.42 : 0.24));
        this.squashY = 1.22;
        this.sound.playDriftBurst();
        this.pushComboPop(bonusPts, d.isGolden ? 'Golden Drift' : 'Drift Burst');

        const burstCount = d.isGolden ? 32 : 20;
        for (let b = 0; b < burstCount; b++) {
          const ang = (b / burstCount) * Math.PI * 2 + Math.random() * 0.2;
          const spd = 2.8 + Math.random() * 5.2;
          this.spawnParticle(
            this.sprayPool,
            d.x,
            0.6 + Math.random() * 0.4,
            d.z,
            Math.cos(ang) * spd,
            3.6 + Math.random() * 4.4,
            Math.sin(ang) * spd,
            0.55 + Math.random() * 0.35,
            d.isGolden && b % 2 === 0 ? _colGold : _colSnow,
          );
        }
      }
    }

    // Check colorful Holiday Gift Presents (Beacon Magnet gently attracts nearby collectibles!)
    for (let i = 0; i < this.gifts.length; i++) {
      const g = this.gifts[i];
      if (g.collected) continue;
      const distBody = Math.hypot(g.x - this.px, g.z - this.pz);
      if (magnetLv > 1 && distBody < magnetRange && distBody > 1.2) {
        const pull = (4.5 + magnetLv * 1.4) * dt;
        g.x += ((this.px - g.x) / distBody) * pull;
        g.z += ((this.pz - g.z) / distBody) * pull;
        g.mesh.position.x = g.x;
        g.mesh.position.z = g.z;
      }
      if (
        Math.hypot(g.x - bladeCenterX, g.z - bladeCenterZ) < bladeWidth * 0.55 + 0.95 ||
        distBody < 1.9
      ) {
        g.collected = true;
        g.mesh.visible = false;
        const coinGift = Math.round(35 * valueMult);
        this.save.coins += coinGift;
        this.save.totalCoinsEarned += coinGift;
        this.shiftScore += coinGift;
        writeSave(this.save);
        this.comboPoints += 14;
        this.comboTimer = driftWindow;
        this.squashY = 1.24;
        this.shakeIntensity = Math.min(0.65, this.shakeIntensity + 0.24);
        this.sound.playGiftPop();
        this.pushComboPop(coinGift, 'Gift Bonus');

        for (let b = 0; b < 30; b++) {
          const ang = (b / 30) * Math.PI * 2 + Math.random() * 0.25;
          const spd = 2.6 + Math.random() * 5.8;
          this.spawnParticle(
            this.sprayPool,
            g.x,
            0.85,
            g.z,
            Math.cos(ang) * spd,
            4.5 + Math.random() * 4.5,
            Math.sin(ang) * spd,
            0.75 + Math.random() * 0.45,
            _confettiPalette[b % _confettiPalette.length],
          );
        }
      }
    }

    // Check Starlight Crystals (Aurora & Summit bonus coins + full Turbo refill!)
    for (let i = 0; i < this.crystals.length; i++) {
      const c = this.crystals[i];
      if (c.collected) continue;
      const distBody = Math.hypot(c.x - this.px, c.z - this.pz);
      if (magnetLv > 1 && distBody < magnetRange + 0.6 && distBody > 1.2) {
        const pull = (5.0 + magnetLv * 1.5) * dt;
        c.x += ((this.px - c.x) / distBody) * pull;
        c.z += ((this.pz - c.z) / distBody) * pull;
        c.mesh.position.x = c.x;
        c.mesh.position.z = c.z;
      }
      if (
        Math.hypot(c.x - bladeCenterX, c.z - bladeCenterZ) < bladeWidth * 0.55 + 1.0 ||
        distBody < 2.0
      ) {
        c.collected = true;
        c.mesh.visible = false;
        const coinCrys = Math.round(52 * valueMult);
        this.save.coins += coinCrys;
        this.save.totalCoinsEarned += coinCrys;
        this.shiftScore += coinCrys;
        writeSave(this.save);
        this.boostEnergy = 1;
        this.comboPoints += 20;
        this.comboTimer = driftWindow;
        this.squashY = 1.22;
        this.shakeIntensity = Math.min(0.65, this.shakeIntensity + 0.2);
        this.sound.playBellBoost();
        this.pushComboPop(coinCrys, 'Star Crystal');

        for (let b = 0; b < 26; b++) {
          const ang = (b / 26) * Math.PI * 2;
          const spd = 2.5 + Math.random() * 5.2;
          this.spawnParticle(
            this.sprayPool,
            c.x,
            1.1,
            c.z,
            Math.cos(ang) * spd,
            3.8 + Math.random() * 4.2,
            Math.sin(ang) * spd,
            0.65 + Math.random() * 0.35,
            b % 2 === 0 ? _colCrystal : _colSnow,
          );
        }
      }
    }

    // Update & collide rolling Snowball Hazards patrolling ring road
    for (let i = 0; i < this.snowballs.length; i++) {
      const sb = this.snowballs[i];
      if (sb.stunTimer > 0) {
        sb.stunTimer -= dt;
        if (sb.stunTimer <= 0) {
          sb.mesh.visible = true;
        }
        continue;
      }
      const prevX = sb.x;
      const prevZ = sb.z;
      sb.progress = (sb.progress + sb.dir * sb.speed * dt + 4) % 4;
      ringProgressToPos(sb.progress, _ringTmp);
      sb.x = _ringTmp.x;
      sb.z = _ringTmp.z;
      const dxMove = sb.x - prevX;
      const dzMove = sb.z - prevZ;
      sb.mesh.position.set(sb.x, 1.15, sb.z);
      sb.mesh.rotation.x += dzMove * 0.85;
      sb.mesh.rotation.z -= dxMove * 0.85;

      const dBlade = Math.hypot(sb.x - bladeCenterX, sb.z - bladeCenterZ);
      const dBody = Math.hypot(sb.x - this.px, sb.z - this.pz);
      if (dBlade < bladeWidth * 0.45 + 1.15 || (boosting && dBody < 2.25)) {
        // Smash snowball cleanly with plow blade!
        sb.stunTimer = 5.5;
        sb.mesh.visible = false;
        sb.progress = (sb.progress + 2) % 4;
        ringProgressToPos(sb.progress, _ringTmp);
        sb.x = _ringTmp.x;
        sb.z = _ringTmp.z;
        const smashPts = Math.round(28 * valueMult);
        this.comboPoints += smashPts;
        this.comboTimer = driftWindow;
        this.hitstopTimer = 0.04;
        this.shakeIntensity = Math.min(0.85, this.shakeIntensity + 0.32);
        this.squashY = 1.18;
        this.sound.playDriftBurst();
        this.pushComboPop(smashPts, 'Snowball Smash');
        for (let b = 0; b < 22; b++) {
          const ang = (b / 22) * Math.PI * 2;
          const spd = 2.6 + Math.random() * 4.8;
          this.spawnParticle(
            this.sprayPool,
            prevX,
            1.1,
            prevZ,
            Math.cos(ang) * spd,
            3.0 + Math.random() * 4.0,
            Math.sin(ang) * spd,
            0.55 + Math.random() * 0.3,
            _colSnow,
          );
        }
      } else if (dBody < 2.15 && this.bumpCooldown <= 0) {
        // Glancing side hit bumps truck and trims combo
        const nx = (this.px - sb.x) / (dBody || 0.001);
        const nz = (this.pz - sb.z) / (dBody || 0.001);
        this.vx += nx * 8.5;
        this.vz += nz * 8.5;
        this.bumpCooldown = 0.55;
        this.shakeIntensity = Math.min(0.9, this.shakeIntensity + 0.45);
        this.squashY = 0.82;
        this.sound.playBump(0.85);
        this.penalizeCombo();
      }
    }

    // Check Geothermal Steam Vents (free turbo eruption + combo refresh!)
    for (let i = 0; i < this.vents.length; i++) {
      const v = this.vents[i];
      if (v.cooldown <= 0 && Math.hypot(v.x - this.px, v.z - this.pz) < 2.15) {
        v.cooldown = 4.5;
        this.freeBoostTimer = 1.8;
        this.boostEnergy = Math.min(1, this.boostEnergy + 0.35);
        this.comboTimer = Math.max(this.comboTimer, driftWindow);
        this.comboPoints += 20;
        this.squashY = 1.2;
        this.shakeIntensity = Math.min(0.6, this.shakeIntensity + 0.22);
        this.sound.playBellBoost();
        this.pushComboPop(20, 'Steam Surge');
        for (let b = 0; b < 22; b++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.4 + Math.random() * 3.2;
          this.spawnParticle(
            this.smokePool,
            v.x,
            0.5,
            v.z,
            Math.cos(ang) * spd,
            3.8 + Math.random() * 3.6,
            Math.sin(ang) * spd,
            1.1 + Math.random() * 0.6,
            _colSteam,
          );
        }
      }
    }

    // Check interactive Festival Boost Archways
    for (let i = 0; i < this.boostArches.length; i++) {
      const arch = this.boostArches[i];
      if (arch.cooldown > 0) {
        arch.cooldown -= dt;
        continue;
      }
      if (Math.hypot(arch.x - this.px, arch.z - this.pz) < 2.8) {
        arch.cooldown = 4.0;
        this.freeBoostTimer = 2.0;
        this.boostEnergy = Math.min(1, this.boostEnergy + 0.35);
        this.comboTimer = Math.max(this.comboTimer, driftWindow);
        this.comboPoints += 18;
        this.squashY = 1.18;
        this.shakeIntensity = Math.min(0.6, this.shakeIntensity + 0.2);
        this.sound.playBellBoost();
        this.pushComboPop(18, 'Arch Boost');

        for (let b = 0; b < 24; b++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.4 + Math.random() * 4.8;
          this.spawnParticle(
            this.sprayPool,
            arch.x,
            3.2,
            arch.z,
            Math.cos(ang) * spd,
            2.2 + Math.random() * 3.8,
            Math.sin(ang) * spd,
            0.7 + Math.random() * 0.4,
            _confettiPalette[b % _confettiPalette.length],
          );
        }
      }
    }

    // Check playful bouncy Snowmen proximity (wobble + boing + sparkles!)
    for (let i = 0; i < this.snowmen.length; i++) {
      const sm = this.snowmen[i];
      if (sm.cooldown <= 0 && Math.hypot(sm.x - this.px, sm.z - this.pz) < 3.4) {
        sm.wobble = 1.0;
        sm.cooldown = 2.4;
        this.sound.playSnowmanBoing();
        for (let b = 0; b < 14; b++) {
          const ang = (b / 14) * Math.PI * 2;
          this.spawnParticle(
            this.sprayPool,
            sm.x,
            1.2,
            sm.z,
            Math.cos(ang) * 2.4,
            3.2 + Math.random() * 2.5,
            Math.sin(ang) * 2.4,
            0.55 + Math.random() * 0.25,
            b % 2 === 0 ? _colSnow : _confettiPalette[b % _confettiPalette.length],
          );
        }
      }
    }

    // Combo decay timer -> bank coins automatically!
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.cashInCombo();
      }
    }

    // Continuous playful engine, snow scrape & drift spray audio
    this.sound.updateContinuous(
      speed / maxSpeed,
      Math.min(1, totalCleared * 0.35),
      this.isDrifting ? Math.min(1, (Math.abs(vLat) + 2) / 7) : 0,
      boosting,
      true,
    );

    // Visual truck animations (wheels, steering, chassis roll/pitch, squash & stretch)
    this.truck.root.position.set(this.px, 0, this.pz);
    this.truck.root.rotation.y = this.heading;

    this.wheelSpin += (vFwd / 0.46) * dt;
    this.truck.wheelMeshes.forEach((w) => {
      w.rotation.x = this.wheelSpin;
    });
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, steerInput * 0.45, 12, dt);
    this.truck.frontWheelPivots.forEach((p) => {
      p.rotation.y = this.steerAngle;
    });

    const targetRoll = THREE.MathUtils.clamp(-vLat * 0.032 - this.angVel * 0.055, -0.22, 0.22);
    const targetPitch = THREE.MathUtils.clamp(-throttle * 0.045 - (boosting ? 0.035 : 0), -0.1, 0.08);
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 10, dt);
    this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, targetPitch, 10, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 13, dt);
    const invXZ = 1 / Math.sqrt(Math.max(0.7, this.squashY));
    this.truck.bodyPivot.rotation.z = this.bodyRoll;
    this.truck.bodyPivot.rotation.x = this.bodyPitch;
    this.truck.bodyPivot.scale.set(invXZ, this.squashY, invXZ);

    // Smooth isometric chase camera with velocity look-ahead & decaying shake
    const lookAhead = 0.26;
    _camTarget.set(this.px + this.vx * lookAhead, 0.8, this.pz + this.vz * lookAhead);
    _camDesired.set(_camTarget.x + 28, 25, _camTarget.z + 28);
    const damp = 1 - Math.exp(-5.5 * dt);
    this.camera.position.lerp(_camDesired, damp);

    if (this.shakeIntensity > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.6;
      this.shakeIntensity *= Math.exp(-10 * dt);
    } else {
      this.shakeIntensity = 0;
    }

    _tmpVec2.set(this.camera.position.x - 28, 0.8, this.camera.position.z - 28);
    this.camera.lookAt(_tmpVec2);

    // Update sequential city district progress & advance beacon!
    if (newlyCells > 0) {
      this.updateZoneProgress();
    }
    const az = this.zoneStates[this.activeZoneIndex];
    if (az && az.pct >= az.def.targetPct) {
      az.status = 'completed';
      const zoneBonus = Math.round((65 + this.shift * 25) * valueMult);
      this.save.coins += zoneBonus;
      this.save.totalCoinsEarned += zoneBonus;
      this.shiftScore += zoneBonus;
      writeSave(this.save);
      this.sound.playComboCashIn(3);
      this.pushComboPop(zoneBonus, `${az.def.shortName} Cleared`);

      if (this.activeZoneIndex + 1 < this.zoneStates.length) {
        this.activeZoneIndex++;
        this.zoneStates[this.activeZoneIndex].status = 'active';
        this.refreshActiveZoneBeacon();
        this.emitHud();
      } else {
        this.refreshActiveZoneBeacon();
        this.completeShift();
        return;
      }
    }

    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.failShift();
    }
  }

  private updateParticles(dt: number) {
    // Snow spray with gravity
    const sp = this.sprayPool;
    let spDirty = false;
    for (let i = 0; i < sp.max; i++) {
      if (sp.life[i] > 0) {
        sp.life[i] -= dt;
        if (sp.life[i] <= 0) {
          sp.positions[i * 3 + 1] = -999;
        } else {
          sp.vy[i] -= 13.5 * dt;
          sp.positions[i * 3] += sp.vx[i] * dt;
          sp.positions[i * 3 + 1] += sp.vy[i] * dt;
          sp.positions[i * 3 + 2] += sp.vz[i] * dt;
          if (sp.positions[i * 3 + 1] < 0.05) {
            sp.positions[i * 3 + 1] = 0.05;
            sp.vy[i] *= -0.2;
            sp.vx[i] *= 0.6;
            sp.vz[i] *= 0.6;
          }
        }
        spDirty = true;
      }
    }
    if (spDirty) {
      (sp.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (sp.geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    }

    // Smoke rising gently
    const sm = this.smokePool;
    let smDirty = false;
    for (let i = 0; i < sm.max; i++) {
      if (sm.life[i] > 0) {
        sm.life[i] -= dt;
        if (sm.life[i] <= 0) {
          sm.positions[i * 3 + 1] = -999;
        } else {
          sm.positions[i * 3] += (sm.vx[i] + Math.sin(this.elapsedTime + i) * 0.15) * dt;
          sm.positions[i * 3 + 1] += sm.vy[i] * dt;
          sm.positions[i * 3 + 2] += sm.vz[i] * dt;
        }
        smDirty = true;
      }
    }
    if (smDirty) {
      (sm.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
    window.removeEventListener('blur', this.blurHandler);
    window.removeEventListener('resize', this.resizeHandler);
    this.container.removeEventListener('wheel', this.wheelHandler);
    this.sound.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
