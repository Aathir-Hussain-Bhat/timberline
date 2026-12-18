import * as THREE from 'three';

export interface PlowTruckRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  bladeGroup: THREE.Group;
  bladeMesh: THREE.Mesh;
  beaconGroup: THREE.Group;
  frontWheelPivots: THREE.Group[];
  wheelMeshes: THREE.Mesh[];
  paintMaterials: THREE.MeshPhysicalMaterial[];
  accentMaterials: THREE.MeshStandardMaterial[];
  saltGlow: THREE.Mesh;
  exhaustTip: THREE.Object3D;
}

export function createPlowTruck(contactShadowTex: THREE.Texture): PlowTruckRig {
  const root = new THREE.Group();

  // Contact shadow flush with ground
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.2), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.03, 0.15);
  shadowPlane.renderOrder = 1;
  root.add(shadowPlane);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xc84b3a,
    roughness: 0.34,
    metalness: 0.18,
    clearcoat: 0.72,
    clearcoatRoughness: 0.22,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf0b24a,
    roughness: 0.35,
    metalness: 0.35,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x262d36,
    roughness: 0.72,
    metalness: 0.55,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e2ea,
    roughness: 0.18,
    metalness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x9b6b43,
    roughness: 0.85,
    metalness: 0.02,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x213647,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    opacity: 0.86,
    transparent: true,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1d2024,
    roughness: 0.92,
    metalness: 0.04,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff6d1,
    emissive: 0xffd27a,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xd93829,
    emissive: 0xff3b2f,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });

  // 1. Chassis Frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.36, 3.3), chassisMat);
  chassis.position.set(0, 0.62, -0.05);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyPivot.add(chassis);

  // 2. Sculpted Extruded Cab Profile (faces +Z)
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-0.78, 0.0);
  cabShape.lineTo(0.95, 0.0);
  cabShape.lineTo(0.95, 0.62);
  cabShape.quadraticCurveTo(0.95, 0.72, 0.82, 0.72);
  cabShape.lineTo(0.42, 0.76);
  cabShape.lineTo(0.18, 1.38);
  cabShape.quadraticCurveTo(0.12, 1.48, -0.02, 1.48);
  cabShape.lineTo(-0.68, 1.48);
  cabShape.quadraticCurveTo(-0.78, 1.48, -0.78, 1.36);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.46,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  // Extrude runs along +Z; rotate so shape X maps to +Z (forward) and depth centers on X
  cabGeo.translate(0, 0, -0.73);
  cabGeo.rotateY(-Math.PI / 2);

  const cabMesh = new THREE.Mesh(cabGeo, paintMat);
  cabMesh.position.set(0, 0.76, 0.35);
  cabMesh.castShadow = true;
  cabMesh.receiveShadow = true;
  bodyPivot.add(cabMesh);

  // 3. Windshield + Side Windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.52, 0.12), glassMat);
  windshield.position.set(0, 1.82, 0.68);
  windshield.rotation.x = -0.38;
  bodyPivot.add(windshield);

  const sideWinGeo = new THREE.BoxGeometry(1.66, 0.44, 0.78);
  const sideWindows = new THREE.Mesh(sideWinGeo, glassMat);
  sideWindows.position.set(0, 1.82, 0.12);
  bodyPivot.add(sideWindows);

  // 4. Front Grille & Headlights & Bumper
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 0.1), chromeMat);
  grille.position.set(0, 1.12, 1.34);
  bodyPivot.add(grille);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.24), chromeMat);
  bumper.position.set(0, 0.76, 1.56);
  bumper.castShadow = true;
  bodyPivot.add(bumper);

  [-0.64, 0.64].forEach((xPos) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14), headlightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(xPos, 1.15, 1.37);
    bodyPivot.add(lamp);

    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), chromeMat);
    mirrorArm.position.set(xPos > 0 ? 0.94 : -0.94, 1.72, 0.46);
    bodyPivot.add(mirrorArm);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.14), chassisMat);
    mirror.position.set(xPos > 0 ? 1.06 : -1.06, 1.72, 0.44);
    bodyPivot.add(mirror);
  });

  // 5. Roof Rack & Spinning Amber Beacon
  const roofBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.28), chassisMat);
  roofBar.position.set(0, 2.34, 0.06);
  bodyPivot.add(roofBar);

  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 2.44, 0.06);
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.08, 12), chassisMat);
  beaconGroup.add(beaconBase);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffb32b,
    emissive: 0xff9500,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1,
  });
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.22, 12), beaconMat);
  beaconDome.position.y = 0.14;
  beaconGroup.add(beaconDome);
  const beaconCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.1), accentMat);
  beaconCap.position.y = 0.18;
  beaconGroup.add(beaconCap);
  bodyPivot.add(beaconGroup);

  // 6. Side Exhaust Stack
  const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 1.38, 10), chromeMat);
  exhaustPipe.position.set(-0.88, 1.54, -0.44);
  exhaustPipe.castShadow = true;
  bodyPivot.add(exhaustPipe);
  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(-0.88, 2.28, -0.44);
  bodyPivot.add(exhaustTip);

  // 7. Flatbed Cargo Area (wooden slats, salt bags, fuel can, taillights)
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.14, 1.6), woodMat);
  bedFloor.position.set(0, 0.86, -1.04);
  bedFloor.castShadow = true;
  bedFloor.receiveShadow = true;
  bodyPivot.add(bedFloor);

  [-0.82, 0.82].forEach((xSide) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 1.58), woodMat);
    rail.position.set(xSide, 1.12, -1.04);
    rail.castShadow = true;
    bodyPivot.add(rail);
  });
  const tailGate = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.42, 0.1), paintMat);
  tailGate.position.set(0, 1.12, -1.8);
  tailGate.castShadow = true;
  bodyPivot.add(tailGate);

  [-0.65, 0.65].forEach((xPos) => {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.08), taillightMat);
    tail.position.set(xPos, 0.96, -1.86);
    bodyPivot.add(tail);
  });

  // Cozy salt bags & spare yellow crate inside bed
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.9 });
  const bagGeo = new THREE.BoxGeometry(0.62, 0.24, 0.42);
  const bag1 = new THREE.Mesh(bagGeo, bagMat);
  bag1.position.set(-0.34, 1.05, -0.85);
  bag1.rotation.y = 0.08;
  bodyPivot.add(bag1);
  const bag2 = new THREE.Mesh(bagGeo, bagMat);
  bag2.position.set(-0.28, 1.28, -0.88);
  bag2.rotation.y = -0.14;
  bodyPivot.add(bag2);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.56), accentMat);
  crate.position.set(0.36, 1.14, -1.24);
  crate.rotation.y = 0.18;
  crate.castShadow = true;
  bodyPivot.add(crate);

  // 8. Front Plow Mount & Curved Extruded Blade
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.44, 2.08);
  bodyPivot.add(bladeGroup);

  const armGeo = new THREE.BoxGeometry(0.14, 0.14, 0.68);
  [-0.48, 0.48].forEach((xPos) => {
    const arm = new THREE.Mesh(armGeo, chassisMat);
    arm.position.set(xPos, 0.12, -0.34);
    arm.castShadow = true;
    bladeGroup.add(arm);
  });

  // Curved C-section snow plow blade
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.0, -0.36);
  bladeShape.lineTo(0.24, -0.34);
  bladeShape.quadraticCurveTo(0.08, 0.05, 0.18, 0.44);
  bladeShape.lineTo(0.02, 0.5);
  bladeShape.quadraticCurveTo(-0.14, 0.08, 0.0, -0.36);

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 2.8,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -1.4);
  bladeGeo.rotateY(Math.PI / 2);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xf0b24a,
    roughness: 0.3,
    metalness: 0.62,
  });
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.position.set(0, 0.04, 0.08);
  bladeMesh.rotation.y = -0.14; // slight angled push for style
  bladeMesh.castShadow = true;
  bladeMesh.receiveShadow = true;
  bladeGroup.add(bladeMesh);

  // Subtle heated salt ring indicator beneath truck (visible when salt rig upgraded)
  const saltGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffd08a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const saltGlow = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.2, 28), saltGlowMat);
  saltGlow.rotation.x = -Math.PI / 2;
  saltGlow.position.y = 0.05;
  root.add(saltGlow);

  // 9. Four Chunky Wheels with Steering Front Pivots
  const frontWheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.36, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.39, 10);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelPositions: { x: number; z: number; front: boolean }[] = [
    { x: -0.92, z: 0.88, front: true },
    { x: 0.92, z: 0.88, front: true },
    { x: -0.92, z: -0.92, front: false },
    { x: 0.92, z: -0.92, front: false },
  ];

  wheelPositions.forEach((wp) => {
    const pivot = new THREE.Group();
    pivot.position.set(wp.x, 0.46, wp.z);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    tire.add(rim);
    pivot.add(tire);
    root.add(pivot);
    wheelMeshes.push(tire);
    if (wp.front) frontWheelPivots.push(pivot);
  });

  return {
    root,
    bodyPivot,
    bladeGroup,
    bladeMesh,
    beaconGroup,
    frontWheelPivots,
    wheelMeshes,
    paintMaterials: [paintMat],
    accentMaterials: [accentMat, bladeMat],
    saltGlow,
    exhaustTip,
  };
}

export interface ChaletOptions {
  width: number;
  depth: number;
  height: number;
  wallTex: THREE.Texture;
  roofTex: THREE.Texture;
  stoneTex: THREE.Texture;
  trimColor: number;
  contactShadowTex: THREE.Texture;
  hasChimney?: boolean;
}

export function createChalet(opts: ChaletOptions): { group: THREE.Group; chimneyTip?: THREE.Vector3 } {
  const group = new THREE.Group();

  const shadowMat = new THREE.MeshBasicMaterial({
    map: opts.contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.38,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(opts.width * 1.45, opts.depth * 1.45), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  // Stone foundation
  const foundMat = new THREE.MeshStandardMaterial({ map: opts.stoneTex, roughness: 0.9, metalness: 0.04 });
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(opts.width + 0.35, 0.65, opts.depth + 0.35), foundMat);
  foundation.position.y = 0.325;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  group.add(foundation);

  // Timber walls
  const wallMat = new THREE.MeshStandardMaterial({ map: opts.wallTex, roughness: 0.78, metalness: 0.02 });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(opts.width, opts.height, opts.depth), wallMat);
  walls.position.y = 0.65 + opts.height / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Gable pitched roof (ExtrudeGeometry triangle + snow cap)
  const roofH = Math.max(2.1, opts.width * 0.48);
  const overhang = 0.55;
  const hw = opts.width / 2 + overhang;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-hw, 0);
  roofShape.lineTo(hw, 0);
  roofShape.lineTo(0, roofH);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: opts.depth + overhang * 2,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -(opts.depth / 2 + overhang));
  const roofMat = new THREE.MeshStandardMaterial({ map: opts.roofTex, roughness: 0.85, metalness: 0.04 });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 0.6 + opts.height;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Thick fluffy snow blanket atop the pitched roof
  const snowCapShape = new THREE.Shape();
  const sw = hw + 0.08;
  snowCapShape.moveTo(-sw, -0.05);
  snowCapShape.lineTo(0, roofH + 0.34);
  snowCapShape.lineTo(sw, -0.05);
  snowCapShape.lineTo(sw - 0.16, 0.2);
  snowCapShape.lineTo(0, roofH + 0.06);
  snowCapShape.lineTo(-(sw - 0.16), 0.2);
  snowCapShape.closePath();
  const snowCapGeo = new THREE.ExtrudeGeometry(snowCapShape, {
    depth: opts.depth + overhang * 2 + 0.12,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  snowCapGeo.translate(0, 0, -(opts.depth / 2 + overhang + 0.06));
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.9, metalness: 0.02 });
  const snowCap = new THREE.Mesh(snowCapGeo, snowMat);
  snowCap.position.y = 0.66 + opts.height;
  snowCap.castShadow = true;
  snowCap.receiveShadow = true;
  group.add(snowCap);

  // Wooden door + glowing warm alpine windows
  const trimMat = new THREE.MeshStandardMaterial({ color: opts.trimColor, roughness: 0.72 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.8, 0.14), trimMat);
  door.position.set(0, 0.65 + 0.9, opts.depth / 2 + 0.05);
  group.add(door);

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xffaa38,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });

  const makeWindow = (x: number, y: number, z: number, ry = 0) => {
    const wg = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.06, 0.12), trimMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.14), winMat);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.16), trimMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.16), trimMat);
    wg.add(frame, pane, crossH, crossV);
    wg.position.set(x, y, z);
    wg.rotation.y = ry;
    return wg;
  };

  const wy = 0.65 + opts.height * 0.56;
  if (opts.width >= 4.8) {
    group.add(makeWindow(-opts.width * 0.3, wy, opts.depth / 2 + 0.04));
    group.add(makeWindow(opts.width * 0.3, wy, opts.depth / 2 + 0.04));
    group.add(makeWindow(-opts.width * 0.3, wy, -opts.depth / 2 - 0.04, Math.PI));
    group.add(makeWindow(opts.width * 0.3, wy, -opts.depth / 2 - 0.04, Math.PI));
  } else {
    group.add(makeWindow(0, wy + 0.5, opts.depth / 2 + 0.04));
  }
  group.add(makeWindow(-opts.width / 2 - 0.04, wy, 0, -Math.PI / 2));
  group.add(makeWindow(opts.width / 2 + 0.04, wy, 0, Math.PI / 2));

  // Optional stone chimney
  let chimneyTip: THREE.Vector3 | undefined;
  if (opts.hasChimney !== false) {
    const chimH = roofH + 0.95;
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.82, chimH, 0.82), foundMat);
    const cx = opts.width * 0.25;
    const cz = -opts.depth * 0.18;
    chim.position.set(cx, 0.65 + opts.height + chimH * 0.35, cz);
    chim.castShadow = true;
    group.add(chim);

    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 1.0), foundMat);
    chimCap.position.set(cx, 0.65 + opts.height + chimH * 0.86, cz);
    group.add(chimCap);

    chimneyTip = new THREE.Vector3(cx, 0.65 + opts.height + chimH * 0.94, cz);
  }

  return { group, chimneyTip };
}

export function createClockTower(stoneTex: THREE.Texture, roofTex: THREE.Texture, contactShadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.44 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  g.add(shadow);

  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.82 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b65c, roughness: 0.26, metalness: 0.82 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 1.1, 8), stoneMat);
  base.position.y = 0.55;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.9, 2.5), stoneMat);
  shaft.position.y = 3.45;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.36, 2.9), woodMat);
  collar.position.y = 6.0;
  collar.castShadow = true;
  g.add(collar);

  const clockBox = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.2, 2.35), new THREE.MeshStandardMaterial({ color: 0xede3d2, roughness: 0.65 }));
  clockBox.position.y = 7.2;
  clockBox.castShadow = true;
  g.add(clockBox);

  // Glowing clock faces on all 4 sides
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    emissive: 0xffd27a,
    emissiveIntensity: 0.6,
    roughness: 0.3,
  });
  const faceGeo = new THREE.CircleGeometry(0.68, 20);
  const handGeo = new THREE.BoxGeometry(0.08, 0.44, 0.04);
  const handMat = new THREE.MeshStandardMaterial({ color: 0x1d2630, roughness: 0.5 });

  const dirs = [
    { x: 0, z: 1.19, ry: 0 },
    { x: 0, z: -1.19, ry: Math.PI },
    { x: 1.19, z: 0, ry: Math.PI / 2 },
    { x: -1.19, z: 0, ry: -Math.PI / 2 },
  ];
  dirs.forEach((d) => {
    const face = new THREE.Mesh(faceGeo, faceMat);
    face.position.set(d.x, 7.25, d.z);
    face.rotation.y = d.ry;
    g.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 8, 20), brassMat);
    rim.position.set(d.x, 7.25, d.z);
    rim.rotation.y = d.ry;
    g.add(rim);
    const hand = new THREE.Mesh(handGeo, handMat);
    hand.position.set(d.x * 1.02, 7.36, d.z * 1.02);
    hand.rotation.y = d.ry;
    g.add(hand);
  });

  // Steep alpine spire roof + snow cap + brass finial
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.15, 3.6, 4), roofMat);
  spire.position.y = 10.1;
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  g.add(spire);

  const spireSnow = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.3, 4), snowMat);
  spireSnow.position.y = 10.8;
  spireSnow.rotation.y = Math.PI / 4;
  g.add(spireSnow);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), brassMat);
  finial.position.y = 12.1;
  g.add(finial);

  return g;
}

export function createStreetLamp(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x26323a, roughness: 0.42, metalness: 0.72 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb84d,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.45, 8), postMat);
  base.position.y = 0.225;
  base.castShadow = true;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.0, 8), postMat);
  pole.position.y = 1.9;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), postMat);
  arm.position.set(0.28, 3.32, 0);
  g.add(arm);

  const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.34, 8), bulbMat);
  globe.position.set(0.54, 3.08, 0);
  g.add(globe);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 8), postMat);
  cap.position.set(0.54, 3.32, 0);
  g.add(cap);

  return g;
}

export function createSnowman(): THREE.Group {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6f9fc, roughness: 0.88 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xc84b3a, roughness: 0.85 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.7 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.6 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), snowMat);
  b1.position.y = 0.4;
  b1.castShadow = true;
  g.add(b1);

  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), snowMat);
  b2.position.y = 0.98;
  b2.castShadow = true;
  g.add(b2);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.24;
  g.add(scarf);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), snowMat);
  head.position.y = 1.44;
  head.castShadow = true;
  g.add(head);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 8), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.44, 0.3);
  g.add(nose);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 12), hatMat);
  brim.position.y = 1.66;
  g.add(brim);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.28, 12), hatMat);
  top.position.y = 1.81;
  g.add(top);

  return g;
}

export function createSnowDriftMesh(isGolden = false): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: isGolden ? 0xfff5d4 : 0xf4f9ff,
    emissive: isGolden ? 0xffb338 : 0x000000,
    emissiveIntensity: isGolden ? 0.32 : 0,
    roughness: 0.86,
    metalness: 0.02,
  });

  // 3 overlapping sculpted snow lobes for organic snowdrift mound
  const main = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 10), mat);
  main.scale.set(1.25, 0.56, 0.95);
  main.position.y = 0.18;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  const lobeA = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8), mat);
  lobeA.scale.set(1.15, 0.52, 0.9);
  lobeA.position.set(0.68, 0.14, 0.25);
  lobeA.castShadow = true;
  g.add(lobeA);

  const lobeB = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 8), mat);
  lobeB.scale.set(1.1, 0.46, 0.95);
  lobeB.position.set(-0.62, 0.12, -0.2);
  lobeB.castShadow = true;
  g.add(lobeB);

  // Subtle amber marker flag / floating crystal star so players spot bonus drifts immediately
  const poleMat = new THREE.MeshStandardMaterial({ color: isGolden ? 0xf2b035 : 0xd96b43, roughness: 0.4, metalness: 0.35 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6), poleMat);
  pole.position.set(0, 0.85, 0);
  g.add(pole);
  const pennant = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.55, 3),
    new THREE.MeshStandardMaterial({
      color: isGolden ? 0xffc845 : 0xe05a47,
      emissive: isGolden ? 0xffa600 : 0x000000,
      emissiveIntensity: isGolden ? 0.5 : 0,
      roughness: 0.45,
    }),
  );
  pennant.rotation.z = -Math.PI / 2;
  pennant.position.set(0.24, 1.36, 0);
  g.add(pennant);

  if (isGolden) {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffe482,
        emissive: 0xffa822,
        emissiveIntensity: 1.15,
        roughness: 0.16,
        metalness: 0.72,
      }),
    );
    star.name = 'crystalStar';
    star.position.set(0, 1.98, 0);
    g.add(star);
  }

  return g;
}

const GIFT_PALETTES = [
  { box: 0xd9434f, ribbon: 0xffd166 }, // berry crimson + gold
  { box: 0x2a9d8f, ribbon: 0xfff3d6 }, // glacier teal + cream
  { box: 0xe76f51, ribbon: 0xffe599 }, // cozy coral + warm yellow
  { box: 0x5c7cfa, ribbon: 0xffcf5c }, // cobalt alpine + gold
  { box: 0x3b8c6e, ribbon: 0xf4a261 }, // pine emerald + amber
];

export function createGiftBoxMesh(colorIdx: number): THREE.Group {
  const g = new THREE.Group();
  const pal = GIFT_PALETTES[colorIdx % GIFT_PALETTES.length];
  const boxMat = new THREE.MeshPhysicalMaterial({
    color: pal.box,
    roughness: 0.38,
    metalness: 0.08,
    clearcoat: 0.35,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: pal.ribbon,
    emissive: pal.ribbon,
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.45,
  });

  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.9, 1.06), boxMat);
  cube.position.y = 0.45;
  cube.castShadow = true;
  cube.receiveShadow = true;
  g.add(cube);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 1.16), boxMat);
  lid.position.y = 0.95;
  lid.castShadow = true;
  g.add(lid);

  const ribX = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.08, 0.18), ribMat);
  ribX.position.y = 0.54;
  g.add(ribX);

  const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.08, 1.2), ribMat);
  ribZ.position.y = 0.54;
  g.add(ribZ);

  // Sculpted bow loops
  const loopGeo = new THREE.TorusGeometry(0.18, 0.06, 8, 14);
  const bowL = new THREE.Mesh(loopGeo, ribMat);
  bowL.position.set(-0.18, 1.18, 0);
  bowL.rotation.set(0.3, 0.25, 0.55);
  g.add(bowL);

  const bowR = new THREE.Mesh(loopGeo, ribMat);
  bowR.position.set(0.18, 1.18, 0);
  bowR.rotation.set(0.3, -0.25, -0.55);
  g.add(bowR);

  // Soft hover ring base so it reads as an interactive collectible
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.96, 20),
    new THREE.MeshBasicMaterial({ color: pal.ribbon, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.05;
  g.add(halo);

  return g;
}

export function createBoostArch(accentColor = 0x2ec4b6): { group: THREE.Group; bannerMeshes: THREE.Mesh[]; lanternMeshes: THREE.Mesh[] } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b65c, roughness: 0.26, metalness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  // Twin alpine timber posts spanning across the 6.8m road width
  const halfSpan = 3.55;
  [-halfSpan, halfSpan].forEach((x) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.55, 8), brassMat);
    base.position.set(x, 0.275, 0);
    base.castShadow = true;
    group.add(base);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.9, 8), woodMat);
    post.position.set(x, 2.75, 0);
    post.castShadow = true;
    group.add(post);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), accentMat);
    finial.position.set(x, 5.4, 0);
    group.add(finial);
  });

  // Curved overhead arch beam
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-halfSpan, 4.7, 0),
    new THREE.Vector3(-1.8, 5.85, 0),
    new THREE.Vector3(0, 6.2, 0),
    new THREE.Vector3(1.8, 5.85, 0),
    new THREE.Vector3(halfSpan, 4.7, 0),
  ]);
  const archGeo = new THREE.TubeGeometry(curve, 24, 0.16, 10, false);
  const arch = new THREE.Mesh(archGeo, brassMat);
  arch.castShadow = true;
  group.add(arch);

  // Colorful festival bunting flags hanging from arch
  const flagColors = [0xe85d5d, 0xf6b84b, 0x38b2ac, 0xf472b6, 0x60a5fa, 0x34d399];
  const bannerMeshes: THREE.Mesh[] = [];
  const lanternMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const t = 0.14 + (i / 6) * 0.72;
    const pt = curve.getPoint(t);
    const col = flagColors[i % flagColors.length];
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.62, 3),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }),
    );
    flag.rotation.x = Math.PI;
    flag.position.set(pt.x, pt.y - 0.44, 0);
    group.add(flag);
    bannerMeshes.push(flag);

    if (i % 2 === 1) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 10),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.5,
          roughness: 0.2,
        }),
      );
      bulb.position.set(pt.x, pt.y - 0.16, 0.14);
      group.add(bulb);
      lanternMeshes.push(bulb);
    }
  }

  // Subtle glowing ground boost strip across the lane
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 1.3),
    new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.y = 0.04;
  group.add(strip);

  return { group, bannerMeshes, lanternMeshes };
}

export function createStringLightGarland(
  start: THREE.Vector3,
  end: THREE.Vector3,
): { group: THREE.Group; bulbs: THREE.Mesh[] } {
  const group = new THREE.Group();
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  mid.y -= 1.05;
  const curve = new THREE.CatmullRomCurve3([start, mid, end]);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 18, 0.035, 6, false),
    new THREE.MeshStandardMaterial({ color: 0x262f38, roughness: 0.8 }),
  );
  group.add(wire);

  const bulbPalette = [0xff6b6b, 0xffd166, 0x4ecdc4, 0xff9f68, 0x7bd389, 0x74b9ff];
  const bulbs: THREE.Mesh[] = [];
  const count = 9;
  for (let i = 1; i < count; i++) {
    const pt = curve.getPoint(i / count);
    const col = bulbPalette[i % bulbPalette.length];
    const bulbMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bulbMat);
    bulb.position.set(pt.x, pt.y - 0.14, pt.z);
    group.add(bulb);
    bulbs.push(bulb);
  }
  return { group, bulbs };
}

export function createMarketStall(stripeColor: number): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x805536, roughness: 0.84 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7f1e5, roughness: 0.78 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.72 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.3), woodMat);
  counter.position.y = 0.525;
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  [[-1.18, -0.54], [1.18, -0.54], [-1.18, 0.54], [1.18, 0.54]].forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.35, 8), woodMat);
    post.position.set(x, 1.175, z);
    g.add(post);
  });

  // Striped colorful awning slats
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.12, 1.85),
      i % 2 === 0 ? stripeMat : creamMat,
    );
    slat.position.set(-1.2 + i * 0.48, 2.38, 0.12);
    slat.rotation.x = 0.24;
    slat.castShadow = true;
    g.add(slat);
  }

  // Warm little hanging lantern
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffaa38,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    }),
  );
  lantern.position.set(0, 2.02, 0.65);
  g.add(lantern);

  return g;
}

export function createVehicleRig(vehicleId: string, contactShadowTex: THREE.Texture): PlowTruckRig {
  if (vehicleId === 'frost-buggy') return createFrostBuggy(contactShadowTex);
  if (vehicleId === 'glacier-cat') return createGlacierCat(contactShadowTex);
  if (vehicleId === 'summit-rig') return createSummitRig(contactShadowTex);
  if (vehicleId === 'timber-wolf') return createTimberWolf(contactShadowTex);
  if (vehicleId === 'aurora-titan') return createAuroraTitan(contactShadowTex);
  return createPlowTruck(contactShadowTex);
}

function createFrostBuggy(contactShadowTex: THREE.Texture): PlowTruckRig {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 4.4),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.52 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0.1);
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const paintMat = new THREE.MeshPhysicalMaterial({ color: 0x2a9d8f, roughness: 0.3, metalness: 0.2, clearcoat: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.32, metalness: 0.42 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x202830, roughness: 0.72, metalness: 0.5 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdde6ee, roughness: 0.2, metalness: 0.9 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.92 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xffd268, emissiveIntensity: 1.8 });

  // Low sporty chassis tub
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.48, 2.55), paintMat);
  tub.position.set(0, 0.68, -0.08);
  tub.castShadow = true;
  bodyPivot.add(tub);

  // Sloped nose hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.34, 1.0), paintMat);
  hood.position.set(0, 0.96, 0.68);
  hood.rotation.x = 0.2;
  hood.castShadow = true;
  bodyPivot.add(hood);

  // Tubular roll cage
  const cagePosts = [
    [-0.64, 1.38, -0.82],
    [0.64, 1.38, -0.82],
    [-0.6, 1.38, 0.25],
    [0.6, 1.38, 0.25],
  ];
  cagePosts.forEach(([x, y, z], i) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8), accentMat);
    post.position.set(x, y, z);
    if (i >= 2) post.rotation.x = -0.35;
    post.castShadow = true;
    bodyPivot.add(post);
  });
  const roofFrame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 1.15), accentMat);
  roofFrame.position.set(0, 1.86, -0.36);
  bodyPivot.add(roofFrame);

  // Glowing LED rally bar
  const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.16), ledMat);
  ledBar.position.set(0, 1.96, 0.22);
  bodyPivot.add(ledBar);

  // Compact spinning beacon
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 2.02, -0.5);
  const bDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x4ecdc4, emissive: 0x2ec4b6, emissiveIntensity: 1.6 }),
  );
  beaconGroup.add(bDome);
  bodyPivot.add(beaconGroup);

  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(0.56, 1.12, -1.35);
  bodyPivot.add(exhaustTip);

  // Sporty twin bucket seats silhouette
  [-0.36, 0.36].forEach((x) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.22), darkMat);
    seat.position.set(x, 1.18, -0.45);
    seat.rotation.x = -0.18;
    bodyPivot.add(seat);
  });

  // Compact angled agile blade
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.42, 1.68);
  bodyPivot.add(bladeGroup);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.28, metalness: 0.65 });
  const bladeMesh = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.72, 0.24), bladeMat);
  bladeMesh.position.set(0, 0.04, 0.1);
  bladeMesh.rotation.y = -0.16;
  bladeMesh.castShadow = true;
  bladeGroup.add(bladeMesh);

  const saltGlow = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 2.05, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0, depthWrite: false }),
  );
  saltGlow.rotation.x = -Math.PI / 2;
  saltGlow.position.y = 0.05;
  root.add(saltGlow);

  // Oversized chunky rally tires
  const frontWheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Mesh[] = [];
  const wGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.48, 16);
  wGeo.rotateZ(Math.PI / 2);
  const rGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.52, 8);
  rGeo.rotateZ(Math.PI / 2);

  [
    { x: -1.02, z: 0.85, f: true },
    { x: 1.02, z: 0.85, f: true },
    { x: -1.05, z: -0.92, f: false },
    { x: 1.05, z: -0.92, f: false },
  ].forEach((wp) => {
    const p = new THREE.Group();
    p.position.set(wp.x, 0.56, wp.z);
    const tire = new THREE.Mesh(wGeo, tireMat);
    tire.castShadow = true;
    tire.add(new THREE.Mesh(rGeo, chromeMat));
    p.add(tire);
    root.add(p);
    wheelMeshes.push(tire);
    if (wp.f) frontWheelPivots.push(p);
  });

  return {
    root,
    bodyPivot,
    bladeGroup,
    bladeMesh,
    beaconGroup,
    frontWheelPivots,
    wheelMeshes,
    paintMaterials: [paintMat],
    accentMaterials: [accentMat, bladeMat],
    saltGlow,
    exhaustTip,
  };
}

function createGlacierCat(contactShadowTex: THREE.Texture): PlowTruckRig {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 5.2),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.58 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0.12);
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const paintMat = new THREE.MeshPhysicalMaterial({ color: 0xd98a2b, roughness: 0.34, metalness: 0.22, clearcoat: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x353c45, roughness: 0.5, metalness: 0.6 });
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.92, metalness: 0.08 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1e3645, roughness: 0.08, clearcoat: 1, opacity: 0.85, transparent: true });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff5c7, emissive: 0xffc857, emissiveIntensity: 1.7 });

  // Wide caterpillar track pods
  const wheelMeshes: THREE.Mesh[] = [];
  const rollerGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.72, 12);
  rollerGeo.rotateZ(Math.PI / 2);
  [-1.22, 1.22].forEach((x) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 3.25), trackMat);
    pod.position.set(x, 0.44, -0.05);
    pod.castShadow = true;
    root.add(pod);
    [-1.05, 0, 1.05].forEach((z) => {
      const roller = new THREE.Mesh(rollerGeo, accentMat);
      roller.position.set(x, 0.42, z);
      root.add(roller);
      wheelMeshes.push(roller);
    });
  });

  // Heavy lower deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 2.85), accentMat);
  deck.position.set(0, 0.88, -0.08);
  deck.castShadow = true;
  bodyPivot.add(deck);

  // Panoramic alpine snowcat cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.38, 1.72), paintMat);
  cab.position.set(0, 1.74, 0.25);
  cab.castShadow = true;
  bodyPivot.add(cab);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.78, 1.34), glassMat);
  glass.position.set(0, 1.88, 0.34);
  bodyPivot.add(glass);

  // Engine rear cowling
  const rear = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.92, 1.1), accentMat);
  rear.position.set(0, 1.48, -1.0);
  rear.castShadow = true;
  bodyPivot.add(rear);

  // Roof floodlights
  [-0.58, 0.58].forEach((x) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.14), lampMat);
    l.position.set(x, 2.5, 0.98);
    bodyPivot.add(l);
  });

  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 2.56, 0.35);
  beaconGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.24, 12), lampMat));
  bodyPivot.add(beaconGroup);

  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(-0.72, 2.25, -0.88);
  bodyPivot.add(exhaustTip);

  // Extra-wide curved snowcat groomer blade
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.5, 2.02);
  bodyPivot.add(bladeGroup);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe9b44c, roughness: 0.32, metalness: 0.72 });
  const bladeMesh = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.92, 0.32), bladeMat);
  bladeMesh.position.set(0, 0.08, 0.12);
  bladeMesh.castShadow = true;
  bladeGroup.add(bladeMesh);

  const saltGlow = new THREE.Mesh(
    new THREE.RingGeometry(1.85, 2.35, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0, depthWrite: false }),
  );
  saltGlow.rotation.x = -Math.PI / 2;
  saltGlow.position.y = 0.05;
  root.add(saltGlow);

  return {
    root,
    bodyPivot,
    bladeGroup,
    bladeMesh,
    beaconGroup,
    frontWheelPivots: [],
    wheelMeshes,
    paintMaterials: [paintMat],
    accentMaterials: [accentMat, bladeMat],
    saltGlow,
    exhaustTip,
  };
}

function createSummitRig(contactShadowTex: THREE.Texture): PlowTruckRig {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 6.2),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.6 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0.1);
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const paintMat = new THREE.MeshPhysicalMaterial({ color: 0x285f85, roughness: 0.3, metalness: 0.28, clearcoat: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xc9964e, roughness: 0.28, metalness: 0.72 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe3ebf2, roughness: 0.16, metalness: 0.94 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.92 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1a2c38, roughness: 0.08, clearcoat: 1, opacity: 0.88, transparent: true });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffb32b, emissiveIntensity: 1.75 });

  // Heavy expedition frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.48, 4.35), new THREE.MeshStandardMaterial({ color: 0x232a32, roughness: 0.7, metalness: 0.5 }));
  frame.position.set(0, 0.74, -0.15);
  frame.castShadow = true;
  bodyPivot.add(frame);

  // Tall flat-front expedition cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.56, 1.65), paintMat);
  cab.position.set(0, 1.72, 0.96);
  cab.castShadow = true;
  bodyPivot.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.62, 0.12), glassMat);
  windshield.position.set(0, 2.02, 1.76);
  bodyPivot.add(windshield);

  // Expedition rear utility pod
  const pod = new THREE.Mesh(new THREE.BoxGeometry(1.98, 1.62, 2.25), paintMat);
  pod.position.set(0, 1.76, -1.1);
  pod.castShadow = true;
  bodyPivot.add(pod);
  const bronzeBelt = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.34, 4.05), accentMat);
  bronzeBelt.position.set(0, 1.24, -0.12);
  bodyPivot.add(bronzeBelt);

  // Dual tall chrome exhaust stacks
  [-1.02, 1.02].forEach((x) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.95, 10), chromeMat);
    stack.position.set(x, 2.15, 0.05);
    stack.castShadow = true;
    bodyPivot.add(stack);
  });
  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(1.02, 3.16, 0.05);
  bodyPivot.add(exhaustTip);

  // Triple amber roof beacons
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 2.6, 1.15);
  [-0.58, 0, 0.58].forEach((x) => {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10), lampMat);
    d.position.x = x;
    beaconGroup.add(d);
  });
  bodyPivot.add(beaconGroup);

  // Massive curved bronze V-plow blade
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.52, 2.38);
  bodyPivot.add(bladeGroup);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xdba656, roughness: 0.24, metalness: 0.8 });
  const bladeMesh = new THREE.Group();
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.04, 0.34), bladeMat);
  wingL.position.set(-0.98, 0.1, -0.12);
  wingL.rotation.y = 0.26;
  wingL.castShadow = true;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.04, 0.34), bladeMat);
  wingR.position.set(0.98, 0.1, -0.12);
  wingR.rotation.y = -0.26;
  wingR.castShadow = true;
  bladeMesh.add(wingL, wingR);
  bladeGroup.add(bladeMesh);

  const saltGlow = new THREE.Mesh(
    new THREE.RingGeometry(1.95, 2.5, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0, depthWrite: false }),
  );
  saltGlow.rotation.x = -Math.PI / 2;
  saltGlow.position.y = 0.05;
  root.add(saltGlow);

  // Twin rear axle (6 chunky expedition wheels!)
  const frontWheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Mesh[] = [];
  const wGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.42, 16);
  wGeo.rotateZ(Math.PI / 2);
  const rGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.45, 10);
  rGeo.rotateZ(Math.PI / 2);
  [
    { x: -1.04, z: 1.15, f: true },
    { x: 1.04, z: 1.15, f: true },
    { x: -1.04, z: -0.68, f: false },
    { x: 1.04, z: -0.68, f: false },
    { x: -1.04, z: -1.85, f: false },
    { x: 1.04, z: -1.85, f: false },
  ].forEach((wp) => {
    const p = new THREE.Group();
    p.position.set(wp.x, 0.54, wp.z);
    const tire = new THREE.Mesh(wGeo, tireMat);
    tire.castShadow = true;
    tire.add(new THREE.Mesh(rGeo, accentMat));
    p.add(tire);
    root.add(p);
    wheelMeshes.push(tire);
    if (wp.f) frontWheelPivots.push(p);
  });

  return {
    root,
    bodyPivot,
    bladeGroup,
    bladeMesh: bladeMesh as unknown as THREE.Mesh,
    beaconGroup,
    frontWheelPivots,
    wheelMeshes,
    paintMaterials: [paintMat],
    accentMaterials: [accentMat, bladeMat],
    saltGlow,
    exhaustTip,
  };
}

function createTimberWolf(contactShadowTex: THREE.Texture): PlowTruckRig {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 6.2),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.56 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0.25);
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const paintMat = new THREE.MeshPhysicalMaterial({ color: 0x3b424a, roughness: 0.36, metalness: 0.55, clearcoat: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xc9733f, roughness: 0.32, metalness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x22272c, roughness: 0.45, metalness: 0.78 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1a2833, roughness: 0.1, metalness: 0.25, clearcoat: 1 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16191c, roughness: 0.92 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 2.0 });

  // Armored chassis bed
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 4.3), steelMat);
  deck.position.set(0, 0.85, -0.15);
  deck.castShadow = true;
  bodyPivot.add(deck);

  // Sloped armored hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.82, 1.55), paintMat);
  hood.position.set(0, 1.46, 1.12);
  hood.castShadow = true;
  bodyPivot.add(hood);

  // Copper grille bar
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 0.14), accentMat);
  grille.position.set(0, 1.44, 1.9);
  bodyPivot.add(grille);

  // Armored twin-pane cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.24, 1.65), paintMat);
  cab.position.set(0, 1.96, -0.15);
  cab.castShadow = true;
  bodyPivot.add(cab);

  const windL = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.12), glassMat);
  windL.position.set(-0.42, 2.08, 0.68);
  const windR = windL.clone();
  windR.position.x = 0.42;
  bodyPivot.add(windL, windR);

  // Rear hopper cargo bay with copper rails
  const hopper = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 1.38), steelMat);
  hopper.position.set(0, 1.5, -1.62);
  hopper.castShadow = true;
  bodyPivot.add(hopper);
  [-0.95, 0.95].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 1.48), accentMat);
    rail.position.set(x, 1.92, -1.62);
    bodyPivot.add(rail);
  });

  // Heavy twin vertical exhaust stacks
  [-1.08, 1.08].forEach((x) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.05, 8), accentMat);
    stack.position.set(x, 2.25, -0.68);
    stack.castShadow = true;
    bodyPivot.add(stack);
  });
  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(1.08, 3.3, -0.68);
  bodyPivot.add(exhaustTip);

  // Wide amber roof lightbar beacon
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 2.7, 0.15);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.18, 0.28), lampMat);
  beaconGroup.add(bar);
  bodyPivot.add(beaconGroup);

  // Twin-hinged massive steel V-plow
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.56, 2.45);
  bodyPivot.add(bladeGroup);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xc9733f, roughness: 0.28, metalness: 0.76 });
  const bladeMesh = new THREE.Group();
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.1, 0.36), bladeMat);
  wingL.position.set(-1.06, 0.12, -0.1);
  wingL.rotation.y = 0.28;
  wingL.castShadow = true;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.1, 0.36), bladeMat);
  wingR.position.set(1.06, 0.12, -0.1);
  wingR.rotation.y = -0.28;
  wingR.castShadow = true;
  bladeMesh.add(wingL, wingR);
  bladeGroup.add(bladeMesh);

  const saltGlow = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.7, 28),
    new THREE.MeshBasicMaterial({ color: 0xffb36b, transparent: true, opacity: 0, depthWrite: false }),
  );
  saltGlow.rotation.x = -Math.PI / 2;
  saltGlow.position.y = 0.05;
  root.add(saltGlow);

  // Oversized spiked winter tires
  const frontWheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Mesh[] = [];
  const wGeo = new THREE.CylinderGeometry(0.64, 0.64, 0.56, 16);
  wGeo.rotateZ(Math.PI / 2);
  const rGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.6, 8);
  rGeo.rotateZ(Math.PI / 2);
  [
    { x: -1.16, z: 1.25, f: true },
    { x: 1.16, z: 1.25, f: true },
    { x: -1.18, z: -1.18, f: false },
    { x: 1.18, z: -1.18, f: false },
  ].forEach((wp) => {
    const p = new THREE.Group();
    p.position.set(wp.x, 0.64, wp.z);
    const tire = new THREE.Mesh(wGeo, tireMat);
    tire.castShadow = true;
    tire.add(new THREE.Mesh(rGeo, accentMat));
    p.add(tire);
    root.add(p);
    wheelMeshes.push(tire);
    if (wp.f) frontWheelPivots.push(p);
  });

  return {
    root,
    bodyPivot,
    bladeGroup,
    bladeMesh: bladeMesh as unknown as THREE.Mesh,
    beaconGroup,
    frontWheelPivots,
    wheelMeshes,
    paintMaterials: [paintMat],
    accentMaterials: [accentMat, bladeMat],
    saltGlow,
    exhaustTip,
  };
}

function createAuroraTitan(contactShadowTex: THREE.Texture): PlowTruckRig {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 6.8),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.6 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0.25);
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const paintMat = new THREE.MeshPhysicalMaterial({ color: 0x1e5c6b, roughness: 0.24, metalness: 0.45, clearcoat: 0.9 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xdab25d, roughness: 0.22, metalness: 0.85 });
  const cyanMat = new THREE.MeshStandardMaterial({ color: 0x8ef5ec, emissive: 0x2fd6c8, emissiveIntensity: 1.9, roughness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x14222c, roughness: 0.55, metalness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x102838, roughness: 0.08, metalness: 0.25, clearcoat: 1 });
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x151a20, roughness: 0.9 });

  // Colossal expedition hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.88, 4.75), darkMat);
  hull.position.set(0, 0.96, -0.15);
  hull.castShadow = true;
  bodyPivot.add(hull);

  // Armored forward nose + glowing aurora trim strips
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.92, 1.85), paintMat);
  nose.position.set(0, 1.65, 1.18);
  nose.castShadow = true;
  bodyPivot.add(nose);

  [-1.08, 1.08].forEach((x) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 4.1), cyanMat);
    strip.position.set(x, 1.56, -0.1);
    bodyPivot.add(strip);
  });

  // High command cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.38, 1.9), paintMat);
  cab.position.set(0, 2.25, 0.05);
  cab.castShadow = true;
  bodyPivot.add(cab);

  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 0.14), glassMat);
  wind.position.set(0, 2.38, 1.0);
  bodyPivot.add(wind);

  // Rear science / salt generator pods
  const pod = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 1.68), paintMat);
  pod.position.set(0, 1.82, -1.78);
  pod.castShadow = true;
  bodyPivot.add(pod);
  const coreGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 16), cyanMat);
  coreGlow.position.set(0, 2.42, -1.78);
  bodyPivot.add(coreGlow);

  // Rotating cyan aurora dome beacon
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 3.05, 0.25);
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.26, 12), cyanMat);
  beaconGroup.add(dome);
  bodyPivot.add(beaconGroup);

  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(1.18, 3.1, -0.95);
  bodyPivot.add(exhaustTip);

  // Massive sculpted Aurora V-Plow blade
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.58, 2.62);
  bodyPivot.add(bladeGroup);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x3b8f9c, roughness: 0.2, metalness: 0.78 });
  const bladeMesh = new THREE.Group();
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.24, 0.4), bladeMat);
  wingL.position.set(-1.18, 0.18, -0.1);
  wingL.rotation.y = 0.24;
  wingL.castShadow = true;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.24, 0.4), bladeMat);
  wingR.position.set(1.18, 0.18, -0.1);
  wingR.rotation.y = -0.24;
  wingR.castShadow = true;
  const ledEdge = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.12, 0.14), cyanMat);
  ledEdge.position.set(0, -0.35, 0.28);
  bladeMesh.add(wingL, wingR, ledEdge);
  bladeGroup.add(bladeMesh);

  const saltGlow = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.95, 32),
    new THREE.MeshBasicMaterial({ color: 0x64f4ea, transparent: true, opacity: 0, depthWrite: false }),
  );
  saltGlow.rotation.x = -Math.PI / 2;
  saltGlow.position.y = 0.05;
  root.add(saltGlow);

  // Quad expedition crawler tracks (triangular silhouette)
  const frontWheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Mesh[] = [];
  const tGeo = new THREE.BoxGeometry(0.62, 0.92, 1.55);
  const hubGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.68, 10);
  hubGeo.rotateZ(Math.PI / 2);
  [
    { x: -1.32, z: 1.32, f: true },
    { x: 1.32, z: 1.32, f: true },
    { x: -1.32, z: -1.35, f: false },
    { x: 1.32, z: -1.35, f: false },
  ].forEach((tp) => {
    const p = new THREE.Group();
    p.position.set(tp.x, 0.52, tp.z);
    const podTrack = new THREE.Mesh(tGeo, trackMat);
    podTrack.castShadow = true;
    const wheel = new THREE.Mesh(hubGeo, accentMat);
    p.add(podTrack, wheel);
    root.add(p);
    wheelMeshes.push(wheel);
    if (tp.f) frontWheelPivots.push(p);
  });

  return {
    root,
    bodyPivot,
    bladeGroup,
    bladeMesh: bladeMesh as unknown as THREE.Mesh,
    beaconGroup,
    frontWheelPivots,
    wheelMeshes,
    paintMaterials: [paintMat],
    accentMaterials: [accentMat, bladeMat],
    saltGlow,
    exhaustTip,
  };
}

export interface VillagerRig {
  root: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
}

export function createVillagerMesh(
  coatColor: number,
  scarfColor: number,
  hatColor: number,
): VillagerRig {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.85 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2a333d, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c7a5, roughness: 0.65 });

  // Pivoted legs
  const legGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.52, 8);
  legGeo.translate(0, -0.26, 0);
  const legL = new THREE.Mesh(legGeo, pantsMat);
  legL.position.set(-0.11, 0.52, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, pantsMat);
  legR.position.set(0.11, 0.52, 0);
  legR.castShadow = true;
  root.add(legL, legR);

  // Cozy winter coat
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.68, 10), coatMat);
  torso.position.y = 0.82;
  torso.castShadow = true;
  root.add(torso);

  // Wool scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.18;
  root.add(scarf);

  // Arms
  const armGeo = new THREE.CylinderGeometry(0.065, 0.06, 0.48, 8);
  armGeo.translate(0, -0.22, 0);
  const armL = new THREE.Mesh(armGeo, coatMat);
  armL.position.set(-0.27, 1.1, 0);
  armL.castShadow = true;
  const armR = new THREE.Mesh(armGeo, coatMat);
  armR.position.set(0.27, 1.1, 0);
  armR.castShadow = true;
  root.add(armL, armR);

  // Head + knit beanie + pom-pom
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), skinMat);
  head.position.y = 1.38;
  head.castShadow = true;
  root.add(head);

  const beanie = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hatMat,
  );
  beanie.position.y = 1.41;
  root.add(beanie);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), scarfMat);
  pom.position.y = 1.66;
  root.add(pom);

  return { root, legL, legR, armL, armR };
}

export function createTimberStackMesh(): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x61402a, roughness: 0.92 });
  const endMat = new THREE.MeshStandardMaterial({ color: 0xc2986b, roughness: 0.85 });
  const logGeo = new THREE.CylinderGeometry(0.26, 0.28, 3.2, 9);
  logGeo.rotateZ(Math.PI / 2);
  const capGeo = new THREE.CircleGeometry(0.25, 9);

  const rows = [
    [-0.55, 0.26],
    [0, 0.26],
    [0.55, 0.26],
    [-0.28, 0.72],
    [0.28, 0.72],
    [0, 1.16],
  ];
  rows.forEach(([z, y]) => {
    const log = new THREE.Mesh(logGeo, barkMat);
    log.position.set(0, y, z);
    log.castShadow = true;
    log.receiveShadow = true;
    g.add(log);
    const cL = new THREE.Mesh(capGeo, endMat);
    cL.position.set(-1.61, y, z);
    cL.rotation.y = -Math.PI / 2;
    const cR = new THREE.Mesh(capGeo, endMat);
    cR.position.set(1.61, y, z);
    cR.rotation.y = Math.PI / 2;
    g.add(cL, cR);
  });
  return g;
}

export function createZoneBeaconMesh(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  colorHex: string,
): { group: THREE.Group; diamond: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const w = maxX - minX;
  const d = maxZ - minZ;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const col = new THREE.Color(colorHex);

  // Subtle glowing outline frame resting gently above snow surface
  const edgeMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const barH = 0.08;
  const barThick = 0.36;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, barH, barThick), edgeMat);
  topBar.position.set(cx, 0.42, minZ);
  const botBar = topBar.clone();
  botBar.position.z = maxZ;
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, barH, d), edgeMat);
  leftBar.position.set(minX, 0.42, cz);
  const rightBar = leftBar.clone();
  rightBar.position.x = maxX;
  group.add(topBar, botBar, leftBar, rightBar);

  // Glowing corner beacon pylons
  const pylonGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.2, 8);
  const pylonMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55 });
  [
    [minX, minZ],
    [maxX, minZ],
    [minX, maxZ],
    [maxX, maxZ],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(pylonGeo, pylonMat);
    p.position.set(px, 1.1, pz);
    group.add(p);
  });

  // Elevated rotating diamond objective marker above the center
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.15, 0),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.88 }),
  );
  diamond.position.set(cx, 6.2, cz);
  group.add(diamond);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.85, 28),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(cx, 0.46, cz);
  group.add(ring);

  return { group, diamond, ring };
}

export function createIcePatchMesh(radius: number): THREE.Group {
  const g = new THREE.Group();
  const ice = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x99e0ff,
      emissive: 0x45a3d9,
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    }),
  );
  ice.rotation.x = -Math.PI / 2;
  ice.position.y = 0.055;
  g.add(ice);

  const rim = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.18, radius + 0.06, 24),
    new THREE.MeshBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.58, depthWrite: false }),
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.06;
  g.add(rim);
  return g;
}

export function createSnowballMesh(): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    roughness: 0.85,
    metalness: 0.04,
  });
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.18, 1), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createStarCrystalMesh(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x8ef5ec,
    emissive: 0x2fd6c8,
    emissiveIntensity: 1.1,
    roughness: 0.12,
    metalness: 0.35,
    clearcoat: 1,
  });
  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mat);
  shard.scale.set(0.75, 1.45, 0.75);
  shard.position.y = 1.25;
  g.add(shard);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.06, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xc2fffa, transparent: true, opacity: 0.65 }),
  );
  ring.position.y = 1.25;
  ring.rotation.x = Math.PI / 2.6;
  g.add(ring);

  const groundGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.88, 18),
    new THREE.MeshBasicMaterial({ color: 0x5ef2e6, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.06;
  g.add(groundGlow);
  return g;
}

export function createSteamVentMesh(): { group: THREE.Group; core: THREE.Mesh } {
  const group = new THREE.Group();
  const rock = new THREE.Mesh(
    new THREE.TorusGeometry(1.2, 0.32, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x524542, roughness: 0.9 }),
  );
  rock.rotation.x = Math.PI / 2;
  rock.position.y = 0.1;
  group.add(rock);

  const core = new THREE.Mesh(
    new THREE.CircleGeometry(1.02, 16),
    new THREE.MeshStandardMaterial({
      color: 0xffa652,
      emissive: 0xff6b2b,
      emissiveIntensity: 1.1,
      roughness: 0.4,
    }),
  );
  core.rotation.x = -Math.PI / 2;
  core.position.y = 0.07;
  group.add(core);

  return { group, core };
}

export function createAuroraRibbon(colorHex: number, zOffset: number, height: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(110, 14, 32, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin(x * 0.08 + zOffset) * 8);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, height, zOffset);
  return mesh;
}


export function createPineTreeGeometryData() {
  // Returns trunk & foliage geometries suitable for InstancedMesh or composite placement
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.7, 7);
  trunkGeo.translate(0, 0.85, 0);

  const cone1 = new THREE.ConeGeometry(1.55, 2.3, 8);
  cone1.translate(0, 2.2, 0);

  const cone2 = new THREE.ConeGeometry(1.18, 2.0, 8);
  cone2.translate(0, 3.45, 0);

  const cone3 = new THREE.ConeGeometry(0.76, 1.6, 8);
  cone3.translate(0, 4.5, 0);

  const snow1 = new THREE.ConeGeometry(1.1, 0.9, 8);
  snow1.translate(0, 2.96, 0);

  const snow2 = new THREE.ConeGeometry(0.78, 0.82, 8);
  snow2.translate(0, 4.12, 0);

  const snow3 = new THREE.ConeGeometry(0.48, 0.72, 8);
  snow3.translate(0, 5.02, 0);

  return { trunkGeo, cone1, cone2, cone3, snow1, snow2, snow3 };
}
