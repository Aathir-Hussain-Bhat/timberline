import * as THREE from 'three';
import { ColliderBox, WORLD_SIZE } from './types';
import {
  createBoostArch,
  createChalet,
  createClockTower,
  createMarketStall,
  createPineTreeGeometryData,
  createSnowman,
  createStreetLamp,
  createStringLightGarland,
  createTimberStackMesh,
} from './models';
import {
  createRoadBumpTexture,
  createShingleTexture,
  createStoneTexture,
  createWoodSidingTexture,
} from './textures';

export interface InteractiveSnowman {
  mesh: THREE.Group;
  x: number;
  z: number;
  wobble: number;
  cooldown: number;
}

export interface BoostArchState {
  group: THREE.Group;
  x: number;
  z: number;
  cooldown: number;
  lanternMeshes: THREE.Mesh[];
}

export interface VillagerSpawn {
  waypoints: [number, number][];
  speed: number;
  coat: number;
  scarf: number;
  hat: number;
}

export interface TownBuildResult {
  townGroup: THREE.Group;
  colliders: ColliderBox[];
  chimneyTips: THREE.Vector3[];
  driftSpawns: { x: number; z: number }[];
  giftSpawns: { x: number; z: number }[];
  villagerSpawns: VillagerSpawn[];
  snowmen: InteractiveSnowman[];
  boostArches: BoostArchState[];
  twinkleBulbs: THREE.Mesh[];
  isRoadAt: (x: number, z: number) => boolean;
  roadMask: Uint8Array;
  roadCellCount: number;
}

export function buildAlpineTown(
  snowRes: number,
  maxAnisotropy: number,
  contactShadowTex: THREE.Texture,
): TownBuildResult {
  const townGroup = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const chimneyTips: THREE.Vector3[] = [];

  // Shared procedural textures
  const stoneTex = createStoneTexture(maxAnisotropy);
  const roadBump = createRoadBumpTexture(maxAnisotropy);
  const roofDark = createShingleTexture('#43505e', maxAnisotropy);
  const roofWarm = createShingleTexture('#5e4338', maxAnisotropy);
  const roofGreen = createShingleTexture('#354f47', maxAnisotropy);

  const wallRed = createWoodSidingTexture('#a84639', maxAnisotropy);
  const wallCream = createWoodSidingTexture('#d6cbb8', maxAnisotropy);
  const wallSage = createWoodSidingTexture('#527462', maxAnisotropy);
  const wallOchre = createWoodSidingTexture('#c28c3a', maxAnisotropy);
  const wallBlue = createWoodSidingTexture('#4a6984', maxAnisotropy);

  // Expanded city layout: Core Village + East Market Yard + West Timber Depot + North Pine Overlook
  const isRoadAt = (x: number, z: number): boolean => {
    const ax = Math.abs(x);
    const az = Math.abs(z);
    // Core ring loop
    const onRingX = ax >= 14.8 && ax <= 21.6 && az <= 21.6;
    const onRingZ = az >= 14.8 && az <= 21.6 && ax <= 21.6;
    // Cross avenues extending into expanded outer districts
    const onCrossX = az <= 3.6 && ax <= 32.0;
    const onCrossZ = ax <= 3.6 && z >= -32.0 && z <= 21.6;
    // Central cozy town square (excluding clock tower island)
    const distCenter = Math.hypot(x, z);
    const onPlaza = distCenter >= 3.2 && distCenter <= 8.8;
    // Inner driveways
    const onNorthBay = x >= -10.5 && x <= -5.5 && z >= -15.2 && z <= -10.4;
    const onSouthBay = x >= 5.5 && x <= 10.5 && z >= 10.4 && z <= 15.2;
    // Expanded Districts:
    const onEastMarket = x >= 21.2 && x <= 31.4 && az <= 10.8;
    const onWestDepot = x <= -21.2 && x >= -31.4 && az <= 10.8;
    const onNorthOverlook = ax <= 13.0 && z <= -21.2 && z >= -31.4;
    return (
      onRingX ||
      onRingZ ||
      onCrossX ||
      onCrossZ ||
      onPlaza ||
      onNorthBay ||
      onSouthBay ||
      onEastMarket ||
      onWestDepot ||
      onNorthOverlook
    );
  };

  // Precompute road mask over the snow grid
  const roadMask = new Uint8Array(snowRes * snowRes);
  let roadCellCount = 0;
  for (let gz = 0; gz < snowRes; gz++) {
    for (let gx = 0; gx < snowRes; gx++) {
      const wx = ((gx + 0.5) / snowRes - 0.5) * WORLD_SIZE;
      const wz = ((gz + 0.5) / snowRes - 0.5) * WORLD_SIZE;
      if (isRoadAt(wx, wz)) {
        roadMask[gz * snowRes + gx] = 1;
        roadCellCount++;
      }
    }
  }

  // Paint high-res road & district courtyard texture (under deformable snow)
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = 768;
  baseCanvas.height = 768;
  const ctx = baseCanvas.getContext('2d')!;
  const C = 768;

  ctx.fillStyle = '#dce8f2';
  ctx.fillRect(0, 0, C, C);

  const toPx = (v: number) => (v / WORLD_SIZE + 0.5) * C;
  const drawWorldRect = (x: number, z: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(toPx(x - w / 2), toPx(z - h / 2), (w / WORLD_SIZE) * C, (h / WORLD_SIZE) * C);
  };

  const curbColor = '#8f99a3';
  drawWorldRect(0, -18.2, 44.0, 7.6, curbColor);
  drawWorldRect(0, 18.2, 44.0, 7.6, curbColor);
  drawWorldRect(-18.2, 0, 7.6, 44.0, curbColor);
  drawWorldRect(18.2, 0, 7.6, 44.0, curbColor);
  drawWorldRect(0, 0, 65.0, 8.0, curbColor);
  drawWorldRect(0, -5.2, 8.0, 54.4, curbColor);
  drawWorldRect(-8, -12.8, 5.8, 5.4, curbColor);
  drawWorldRect(8, 12.8, 5.8, 5.4, curbColor);
  // Expanded district curbs
  drawWorldRect(26.4, 0, 11.4, 22.8, curbColor);
  drawWorldRect(-26.4, 0, 11.4, 22.8, curbColor);
  drawWorldRect(0, -26.4, 27.2, 11.4, curbColor);

  ctx.beginPath();
  ctx.arc(toPx(0), toPx(0), (9.3 / WORLD_SIZE) * C, 0, Math.PI * 2);
  ctx.fillStyle = curbColor;
  ctx.fill();

  // Slate asphalt roads
  const roadColor = '#3a424c';
  drawWorldRect(0, -18.2, 42.6, 6.6, roadColor);
  drawWorldRect(0, 18.2, 42.6, 6.6, roadColor);
  drawWorldRect(-18.2, 0, 6.6, 42.6, roadColor);
  drawWorldRect(18.2, 0, 6.6, 42.6, roadColor);
  drawWorldRect(0, 0, 63.4, 7.0, roadColor);
  drawWorldRect(0, -5.2, 7.0, 53.0, roadColor);
  drawWorldRect(-8, -12.8, 4.8, 4.8, '#4a5159');
  drawWorldRect(8, 12.8, 4.8, 4.8, '#4a5159');

  // Distinct district courtyard paving colors so each district feels memorable when cleared!
  drawWorldRect(26.4, 0, 10.2, 21.4, '#5a534c'); // East Market warm sandstone cobble
  drawWorldRect(-26.4, 0, 10.2, 21.4, '#4d4843'); // West Timber yard slate
  drawWorldRect(0, -26.4, 25.8, 10.2, '#475563'); // North Pine Overlook terrace

  // Central cobblestone town plaza
  ctx.beginPath();
  ctx.arc(toPx(0), toPx(0), (8.8 / WORLD_SIZE) * C, 0, Math.PI * 2);
  ctx.fillStyle = '#53575e';
  ctx.fill();

  ctx.strokeStyle = 'rgba(220, 210, 195, 0.25)';
  ctx.lineWidth = 2.5;
  [4.8, 6.4, 8.0].forEach((rad) => {
    ctx.beginPath();
    ctx.arc(toPx(0), toPx(0), (rad / WORLD_SIZE) * C, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Painted warm amber dashed centerlines
  ctx.strokeStyle = '#e5b961';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([10, 11]);
  ctx.strokeRect(toPx(-18.2), toPx(-18.2), (36.4 / WORLD_SIZE) * C, (36.4 / WORLD_SIZE) * C);
  ctx.beginPath();
  ctx.moveTo(toPx(-22), toPx(0));
  ctx.lineTo(toPx(-8.8), toPx(0));
  ctx.moveTo(toPx(8.8), toPx(0));
  ctx.lineTo(toPx(22), toPx(0));
  ctx.moveTo(toPx(0), toPx(-22));
  ctx.lineTo(toPx(0), toPx(-8.8));
  ctx.moveTo(toPx(0), toPx(8.8));
  ctx.lineTo(toPx(0), toPx(15));
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp crosswalks at intersections
  const drawCrosswalk = (cx: number, cz: number, horiz: boolean) => {
    for (let i = -2; i <= 2; i++) {
      if (horiz) drawWorldRect(cx, cz + i * 1.1, 1.5, 0.55, 'rgba(240, 236, 224, 0.72)');
      else drawWorldRect(cx + i * 1.1, cz, 0.55, 1.5, 'rgba(240, 236, 224, 0.72)');
    }
  };
  drawCrosswalk(-13.6, 0, true);
  drawCrosswalk(13.6, 0, true);
  drawCrosswalk(0, -13.6, false);
  drawCrosswalk(0, 13.6, false);
  drawCrosswalk(21.4, 0, true);
  drawCrosswalk(-21.4, 0, true);
  drawCrosswalk(0, -21.4, false);

  const baseTex = new THREE.CanvasTexture(baseCanvas);
  baseTex.colorSpace = THREE.SRGBColorSpace;
  baseTex.anisotropy = Math.min(8, maxAnisotropy || 1);

  const basePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
    new THREE.MeshStandardMaterial({
      map: baseTex,
      bumpMap: roadBump,
      bumpScale: 0.04,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );
  basePlane.rotation.x = -Math.PI / 2;
  basePlane.position.y = 0;
  basePlane.receiveShadow = true;
  townGroup.add(basePlane);

  // Extended alpine snow valley floor surrounding the expanded city
  const valleyGeo = new THREE.PlaneGeometry(290, 290, 48, 48);
  valleyGeo.rotateX(-Math.PI / 2);
  const vPos = valleyGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const x = vPos.getX(i);
    const z = vPos.getZ(i);
    const dist = Math.max(Math.abs(x), Math.abs(z));
    if (dist > 37) {
      const t = Math.min(1, (dist - 37) / 54);
      const ridge =
        Math.sin(x * 0.08 + 0.5) * Math.cos(z * 0.07) * 11.5 +
        Math.sin((x + z) * 0.045) * 6.5;
      const bowl = t * t * 26 + Math.max(0, ridge) * t;
      vPos.setY(i, bowl - 0.14);
    } else {
      vPos.setY(i, -0.06);
    }
  }
  valleyGeo.computeVertexNormals();
  const valleyMesh = new THREE.Mesh(
    valleyGeo,
    new THREE.MeshStandardMaterial({ color: 0xe3edf5, roughness: 0.92, metalness: 0.02 }),
  );
  valleyMesh.receiveShadow = true;
  townGroup.add(valleyMesh);

  // Distant faceted alpine peaks
  const peakMat = new THREE.MeshStandardMaterial({ color: 0x7b93ab, roughness: 0.92, flatShading: true });
  const peakSnowMat = new THREE.MeshStandardMaterial({ color: 0xf0f6fc, roughness: 0.88, flatShading: true });
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + (i % 2) * 0.08;
    const dist = 88 + (i % 3) * 16;
    const h = 32 + (i % 4) * 12;
    const r = 20 + (i % 3) * 8;
    const peak = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), peakMat);
    rock.position.y = h / 2 - 2;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.52, h * 0.52, 6), peakSnowMat);
    cap.position.y = h * 0.74 - 2;
    peak.add(rock, cap);
    peak.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    peak.rotation.y = i * 1.1;
    townGroup.add(peak);
  }

  // Centerpiece Clock Tower
  const tower = createClockTower(stoneTex, roofDark, contactShadowTex);
  tower.position.set(0, 0, 0);
  townGroup.add(tower);
  colliders.push({ minX: -2.4, maxX: 2.4, minZ: -2.4, maxZ: 2.4, kind: 'building' });

  // Cozy Alpine Chalets (core village + framing outer expanded districts)
  const chaletSpecs = [
    { x: -9.8, z: -9.0, w: 5.4, d: 4.4, h: 3.1, ry: 0, wall: wallRed, roof: roofDark, trim: 0xf2eadf },
    { x: 9.8, z: -9.6, w: 6.0, d: 4.6, h: 3.6, ry: Math.PI / 2, wall: wallOchre, roof: roofWarm, trim: 0x5c3a21 },
    { x: -9.8, z: 9.8, w: 5.8, d: 4.6, h: 3.4, ry: -Math.PI / 2, wall: wallSage, roof: roofGreen, trim: 0xf2eadf },
    { x: 10.6, z: 8.6, w: 5.0, d: 4.2, h: 3.0, ry: Math.PI, wall: wallBlue, roof: roofDark, trim: 0xe9dfd0 },
    // Outer district framing chalets (set back cleanly from expanded yards!)
    { x: -27.5, z: -20.5, w: 7.2, d: 4.8, h: 3.8, ry: 0, wall: wallCream, roof: roofWarm, trim: 0x5a3b26 },
    { x: 27.5, z: -20.5, w: 6.4, d: 4.6, h: 3.5, ry: 0, wall: wallRed, roof: roofDark, trim: 0xf2eadf },
    { x: -27.5, z: 20.5, w: 6.0, d: 4.8, h: 3.4, ry: 0, wall: wallSage, roof: roofDark, trim: 0xf2eadf },
    { x: 27.5, z: 20.5, w: 6.2, d: 4.8, h: 3.6, ry: 0, wall: wallBlue, roof: roofGreen, trim: 0xf2eadf },
    { x: 0, z: -36.2, w: 8.4, d: 4.8, h: 4.0, ry: 0, wall: wallOchre, roof: roofWarm, trim: 0xf2eadf },
  ];

  chaletSpecs.forEach((s) => {
    const { group, chimneyTip } = createChalet({
      width: s.w,
      depth: s.d,
      height: s.h,
      wallTex: s.wall,
      roofTex: s.roof,
      stoneTex,
      trimColor: s.trim,
      contactShadowTex,
    });
    group.position.set(s.x, 0, s.z);
    group.rotation.y = s.ry;
    townGroup.add(group);

    if (chimneyTip) {
      const worldTip = chimneyTip.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), s.ry);
      worldTip.x += s.x;
      worldTip.z += s.z;
      chimneyTips.push(worldTip);
    }

    const rotated = Math.abs(Math.sin(s.ry)) > 0.7;
    const hw = (rotated ? s.d : s.w) / 2 + 0.35;
    const hd = (rotated ? s.w : s.d) / 2 + 0.35;
    colliders.push({ minX: s.x - hw, maxX: s.x + hw, minZ: s.z - hd, maxZ: s.z + hd, kind: 'building' });
  });

  // East Market Yard colorful striped stalls (along east edge)
  const marketStallSpecs: [number, number, number, number][] = [
    [32.2, -6.5, -Math.PI / 2, 0xc84b3a],
    [32.2, 0, -Math.PI / 2, 0x2a9d8f],
    [32.2, 6.5, -Math.PI / 2, 0xd98a2b],
    // Inner square stalls
    [-11.8, -5.6, 0.35, 0xc84b3a],
    [11.8, 5.6, -2.75, 0x2a9d8f],
    [5.8, 12.6, Math.PI / 2, 0xd98a2b],
    [-5.8, -12.6, -Math.PI / 2, 0xe76f51],
  ];
  marketStallSpecs.forEach(([sx, sz, ry, col]) => {
    const stall = createMarketStall(col);
    stall.position.set(sx, 0, sz);
    stall.rotation.y = ry;
    townGroup.add(stall);
  });

  // West Timber Depot log stacks (along west edge)
  [
    [-32.2, -6.6],
    [-32.2, 6.6],
    [-32.2, 0],
  ].forEach(([tx, tz]) => {
    const stack = createTimberStackMesh();
    stack.position.set(tx, 0, tz);
    stack.rotation.y = Math.PI / 2;
    townGroup.add(stack);
  });

  // Streetlamps across core village & expanded districts
  const lampCoords: [number, number, number][] = [
    [-4.8, -4.8, Math.PI * 0.25],
    [4.8, -4.8, Math.PI * 0.75],
    [-4.8, 4.8, -Math.PI * 0.25],
    [4.8, 4.8, -Math.PI * 0.75],
    [-14.2, -14.2, Math.PI * 0.25],
    [14.2, -14.2, Math.PI * 0.75],
    [-14.2, 14.2, -Math.PI * 0.25],
    [14.2, 14.2, -Math.PI * 0.75],
    // District lamps
    [31.8, -10.8, Math.PI],
    [31.8, 10.8, Math.PI],
    [-31.8, -10.8, 0],
    [-31.8, 10.8, 0],
    [-13.4, -31.8, Math.PI / 2],
    [13.4, -31.8, Math.PI / 2],
    [0, 22.4, -Math.PI / 2],
  ];
  lampCoords.forEach(([lx, lz, ry]) => {
    const lamp = createStreetLamp();
    lamp.position.set(lx, 0, lz);
    lamp.rotation.y = ry;
    townGroup.add(lamp);
  });

  // Bouncy Snowmen
  const snowmen: InteractiveSnowman[] = [];
  const snowmenCoords: [number, number, number][] = [
    [-6.6, 6.6, 0.4],
    [7.2, -6.2, -0.8],
    [-12.5, -13.2, 0.9],
    [12.4, 12.6, -1.2],
    [29.8, -12.8, 0.2],
    [-15.2, -28.0, 1.1],
  ];
  snowmenCoords.forEach(([sx, sz, ry]) => {
    const sm = createSnowman();
    sm.position.set(sx, 0, sz);
    sm.rotation.y = ry;
    townGroup.add(sm);
    snowmen.push({ mesh: sm, x: sx, z: sz, wobble: 0, cooldown: 0 });
  });

  // Festive overhead string light garlands
  const twinkleBulbs: THREE.Mesh[] = [];
  const garlandPairs: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(-4.8, 3.25, -4.8), new THREE.Vector3(4.8, 3.25, -4.8)],
    [new THREE.Vector3(-4.8, 3.25, 4.8), new THREE.Vector3(4.8, 3.25, 4.8)],
    [new THREE.Vector3(-4.8, 3.25, -4.8), new THREE.Vector3(-4.8, 3.25, 4.8)],
    [new THREE.Vector3(4.8, 3.25, -4.8), new THREE.Vector3(4.8, 3.25, 4.8)],
    [new THREE.Vector3(31.8, 3.25, -10.8), new THREE.Vector3(31.8, 3.25, 10.8)],
    [new THREE.Vector3(-13.4, 3.25, -31.8), new THREE.Vector3(13.4, 3.25, -31.8)],
  ];
  garlandPairs.forEach(([a, b]) => {
    const { group, bulbs } = createStringLightGarland(a, b);
    townGroup.add(group);
    twinkleBulbs.push(...bulbs);
  });

  // Interactive Festival Boost Archways
  const boostArches: BoostArchState[] = [];
  const archSpecs: { x: number; z: number; ry: number; color: number }[] = [
    { x: 0, z: -18.2, ry: Math.PI / 2, color: 0x2ec4b6 },
    { x: 18.2, z: 0, ry: 0, color: 0xf4a261 },
    { x: -18.2, z: 0, ry: 0, color: 0xe76f51 },
    { x: 0, z: -21.6, ry: 0, color: 0x74b9ff },
  ];
  archSpecs.forEach((a) => {
    const { group, lanternMeshes } = createBoostArch(a.color);
    group.position.set(a.x, 0, a.z);
    group.rotation.y = a.ry;
    townGroup.add(group);
    twinkleBulbs.push(...lanternMeshes);
    boostArches.push({ group, x: a.x, z: a.z, cooldown: 0, lanternMeshes });
  });

  // Instanced snow-laden pine trees
  const treePositions: { x: number; z: number; scale: number; rot: number; tint: number }[] = [];
  const innerTrees: [number, number][] = [
    [-12.8, -6.4], [-6.4, -13.0],
    [6.4, -12.6], [13.0, -6.4],
    [-13.0, 6.4], [-6.4, 12.6],
    [12.8, 6.4], [6.4, 12.2],
  ];
  innerTrees.forEach(([x, z], i) => {
    if (!isRoadAt(x, z)) {
      treePositions.push({ x, z, scale: 0.78 + (i % 3) * 0.12, rot: i * 1.4, tint: i % 3 });
    }
  });

  let seed = 9001;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 210; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 37 + rand() * 38;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (Math.abs(x) < 36 && Math.abs(z) < 36) continue;
    treePositions.push({
      x,
      z,
      scale: 0.9 + rand() * 0.85,
      rot: rand() * Math.PI * 2,
      tint: Math.floor(rand() * 3),
    });
  }

  const geo = createPineTreeGeometryData();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2e, roughness: 0.92 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.9 });

  const count = treePositions.length;
  const iTrunk = new THREE.InstancedMesh(geo.trunkGeo, trunkMat, count);
  const iCone1 = new THREE.InstancedMesh(geo.cone1, foliageMat, count);
  const iCone2 = new THREE.InstancedMesh(geo.cone2, foliageMat, count);
  const iCone3 = new THREE.InstancedMesh(geo.cone3, foliageMat, count);
  const iSnow1 = new THREE.InstancedMesh(geo.snow1, snowCapMat, count);
  const iSnow2 = new THREE.InstancedMesh(geo.snow2, snowCapMat, count);
  const iSnow3 = new THREE.InstancedMesh(geo.snow3, snowCapMat, count);

  iTrunk.castShadow = true;
  iCone1.castShadow = true;
  iCone2.castShadow = true;
  iCone3.castShadow = true;
  iCone1.receiveShadow = true;
  iCone2.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const palette = [new THREE.Color(0x2d5948), new THREE.Color(0x366651), new THREE.Color(0x264b42)];

  treePositions.forEach((tp, idx) => {
    const dist = Math.max(Math.abs(tp.x), Math.abs(tp.z));
    let groundY = 0;
    if (dist > 37) {
      const t = Math.min(1, (dist - 37) / 54);
      const ridge =
        Math.sin(tp.x * 0.08 + 0.5) * Math.cos(tp.z * 0.07) * 11.5 +
        Math.sin((tp.x + tp.z) * 0.045) * 6.5;
      groundY = t * t * 26 + Math.max(0, ridge) * t - 0.35;
    }
    dummy.position.set(tp.x, groundY, tp.z);
    dummy.rotation.set(0, tp.rot, 0);
    dummy.scale.setScalar(tp.scale);
    dummy.updateMatrix();
    iTrunk.setMatrixAt(idx, dummy.matrix);
    iCone1.setMatrixAt(idx, dummy.matrix);
    iCone2.setMatrixAt(idx, dummy.matrix);
    iCone3.setMatrixAt(idx, dummy.matrix);
    iSnow1.setMatrixAt(idx, dummy.matrix);
    iSnow2.setMatrixAt(idx, dummy.matrix);
    iSnow3.setMatrixAt(idx, dummy.matrix);

    const c = palette[tp.tint % palette.length];
    iCone1.setColorAt(idx, c);
    iCone2.setColorAt(idx, c);
    iCone3.setColorAt(idx, c);
  });

  [iTrunk, iCone1, iCone2, iCone3, iSnow1, iSnow2, iSnow3].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    townGroup.add(m);
  });
  [iCone1, iCone2, iCone3].forEach((m) => {
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  // Outer perimeter wooden guard rails around the expanded city
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x7b5638, roughness: 0.88 });
  const postGeo = new THREE.BoxGeometry(0.24, 0.92, 0.24);
  const railGeo = new THREE.BoxGeometry(5.6, 0.14, 0.12);
  const fenceBound = 33.4;
  const railSlots = [-30, -24.5, -19, -13.5, -8, -2.5, 3, 8.5, 14, 19.5, 25, 30.5];
  const addFenceLine = (fixed: number, alongZ: boolean) => {
    railSlots.forEach((p) => {
      const f = new THREE.Group();
      const railTop = new THREE.Mesh(railGeo, fenceMat);
      railTop.position.y = 0.68;
      const railMid = new THREE.Mesh(railGeo, fenceMat);
      railMid.position.y = 0.36;
      const p1 = new THREE.Mesh(postGeo, fenceMat);
      p1.position.set(-2.7, 0.46, 0);
      const p2 = new THREE.Mesh(postGeo, fenceMat);
      p2.position.set(2.7, 0.46, 0);
      f.add(railTop, railMid, p1, p2);
      if (alongZ) {
        f.position.set(fixed, 0, p);
        f.rotation.y = Math.PI / 2;
      } else {
        f.position.set(p, 0, fixed);
      }
      townGroup.add(f);
    });
  };
  addFenceLine(-fenceBound, false);
  addFenceLine(23.2, false); // snug southern border just below South Gate Road
  addFenceLine(-fenceBound, true);
  addFenceLine(fenceBound, true);

  // Outer fence colliders
  colliders.push({ minX: -40, maxX: 40, minZ: -40, maxZ: -32.6, kind: 'fence' });
  colliders.push({ minX: -40, maxX: 40, minZ: 22.7, maxZ: 40, kind: 'fence' });
  colliders.push({ minX: -40, maxX: -32.6, minZ: -40, maxZ: 40, kind: 'fence' });
  colliders.push({ minX: 32.6, maxX: 40, minZ: -40, maxZ: 40, kind: 'fence' });

  // Sidewalk patrol paths for cozy walking alpine villagers!
  const villagerSpawns: VillagerSpawn[] = [
    { waypoints: [[-13.5, 22.0], [13.5, 22.0]], speed: 1.55, coat: 0xc84b3a, scarf: 0xf6e6c2, hat: 0x2a9d8f },
    { waypoints: [[12.5, 22.2], [-10.0, 22.2]], speed: 1.3, coat: 0x3a6e8c, scarf: 0xffd166, hat: 0xd9434f },
    { waypoints: [[-13.6, -4.4], [-5.2, -4.4], [-5.2, -13.2]], speed: 1.4, coat: 0x3b8c6e, scarf: 0xf4a261, hat: 0x2c3e50 },
    { waypoints: [[13.6, 4.4], [5.2, 4.4], [5.2, 13.0]], speed: 1.45, coat: 0xd98a2b, scarf: 0xfff3d6, hat: 0x5c3a21 },
    { waypoints: [[29.8, -9.2], [29.8, 9.2]], speed: 1.35, coat: 0x8e44ad, scarf: 0xffe599, hat: 0x2a9d8f },
    { waypoints: [[-29.8, 8.8], [-29.8, -8.8]], speed: 1.5, coat: 0x2a9d8f, scarf: 0xe76f51, hat: 0xf0b24a },
    { waypoints: [[-10.8, -31.8], [10.8, -31.8]], speed: 1.4, coat: 0xe76f51, scarf: 0xfff3d6, hat: 0x326d96 },
    { waypoints: [[10.2, -31.6], [-8.5, -31.6]], speed: 1.25, coat: 0x456990, scarf: 0xffcf5c, hat: 0xc84b3a },
  ];

  // Candidate spawns for chunky 3D snowdrift mounds across ALL districts
  const driftSpawns: { x: number; z: number }[] = [
    { x: -18.2, z: -12 }, { x: -18.2, z: -6 }, { x: -18.2, z: 6 }, { x: -18.2, z: 12 },
    { x: 18.2, z: -12 }, { x: 18.2, z: -6 }, { x: 18.2, z: 6 }, { x: 18.2, z: 12 },
    { x: -12, z: -18.2 }, { x: -5, z: -18.2 }, { x: 5, z: -18.2 }, { x: 12, z: -18.2 },
    { x: -12, z: 18.2 }, { x: -5, z: 18.2 }, { x: 5, z: 18.2 }, { x: 12, z: 18.2 },
    { x: -18.2, z: -18.2 }, { x: 18.2, z: -18.2 }, { x: -18.2, z: 18.2 }, { x: 18.2, z: 18.2 },
    { x: -11.5, z: 0 }, { x: 11.5, z: 0 }, { x: 0, z: -11.5 }, { x: 0, z: 11.5 },
    { x: -5.8, z: -3.2 }, { x: 5.8, z: -3.2 }, { x: -5.8, z: 3.2 }, { x: 5.8, z: 3.2 },
    // Expanded district mounds
    { x: 26.2, z: -6.2 }, { x: 26.2, z: 0 }, { x: 26.2, z: 6.2 },
    { x: -26.2, z: -6.2 }, { x: -26.2, z: 0 }, { x: -26.2, z: 6.2 },
    { x: -7.2, z: -26.2 }, { x: 0, z: -26.2 }, { x: 7.2, z: -26.2 },
  ];

  // Candidate spawns for Gift Presents across core + expanded districts
  const giftSpawns: { x: number; z: number }[] = [
    { x: -16.8, z: -16.8 }, { x: 16.8, z: -16.8 },
    { x: -16.8, z: 16.8 }, { x: 16.8, z: 16.8 },
    { x: -6.2, z: 0 }, { x: 6.2, z: 0 },
    { x: 0, z: -6.2 }, { x: 0, z: 6.2 },
    { x: 26.8, z: -7.6 }, { x: 26.8, z: 7.6 },
    { x: -26.8, z: -7.6 }, { x: -26.8, z: 7.6 },
    { x: -8.8, z: -27.2 }, { x: 8.8, z: -27.2 },
  ];

  return {
    townGroup,
    colliders,
    chimneyTips,
    driftSpawns,
    giftSpawns,
    villagerSpawns,
    snowmen,
    boostArches,
    twinkleBulbs,
    isRoadAt,
    roadMask,
    roadCellCount,
  };
}
