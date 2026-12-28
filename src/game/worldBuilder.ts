import * as THREE from 'three';
import { createCharpai, createLivestock, createTree, createVehicleModel } from './models';
import { TextureLibrary } from './textures';
import { InteractPrompt, JobId, MinimapMarker, ShopPanelType, VehicleType } from './types';

export interface BoxCollider {
  id?: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  active: boolean;
}

export interface FloorSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Constant Y or linear ramp along Z or X */
  getY: (x: number, z: number) => number;
}

export interface InteriorZone {
  name: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface DoorObject {
  id: string;
  pivot: THREE.Group;
  collider: BoxCollider;
  open: boolean;
  targetAngle: number;
  currentAngle: number;
  worldPos: THREE.Vector3;
  label: string;
  locked?: () => boolean;
  lockedMsg?: string;
}

export interface InteractablePoint {
  id: string;
  pos: THREE.Vector3;
  radius: number;
  prompt: InteractPrompt;
  actionType:
    | 'door'
    | 'sleep'
    | 'wardrobe'
    | 'shop'
    | 'job'
    | 'life'
    | 'farm_plot'
    | 'animal'
    | 'bus_to_city'
    | 'bus_to_village';
  lifeAction?:
    | 'pray'
    | 'relax_chowk'
    | 'relax_naher'
    | 'relax_park'
    | 'wuzu_fresh'
    | 'home_meal'
    | 'home_fresh'
    | 'pick_mango'
    | 'medical'
    | 'park_juice'
    | 'chai_hangout'
    | 'gym_workout'
    | 'salon_groom'
    | 'villa_fountain';
  plotIndex?: number;
  animalAction?: 'feed_buffalo' | 'milk_buffalo' | 'feed_hens' | 'collect_eggs';
  doorId?: string;
  panel?: ShopPanelType;
  jobId?: JobId;
}

export interface JobStationSet {
  pickups: THREE.Vector3[];
  dropoffs: THREE.Vector3[];
}

export interface FarmPlotVisual {
  soil: THREE.Mesh;
  cropGroup: THREE.Group;
  plants: THREE.Mesh[];
  marker: THREE.Mesh;
}

export interface WorldData {
  colliders: BoxCollider[];
  floors: FloorSurface[];
  interiors: InteriorZone[];
  doors: DoorObject[];
  interactables: InteractablePoint[];
  jobStations: Record<JobId, JobStationSet>;
  markers: MinimapMarker[];
  nightLights: THREE.PointLight[];
  lampBulbs: THREE.Mesh[];
  animals: { group: THREE.Group; head: THREE.Group; phase: number }[];
  hens: { group: THREE.Group; head: THREE.Mesh; phase: number }[];
  farmPlotVisuals: FarmPlotVisual[];
  buffaloStatusGem: THREE.Mesh;
  hensStatusGem: THREE.Mesh;
  trafficPaths: { axis: 'z' | 'x'; coord: number; min: number; max: number; dir: 1 | -1 }[];
  npcWalkPaths: { points: THREE.Vector3[]; zone: 'village' | 'city' }[];
  showroomSpots: { type: VehicleType; pos: THREE.Vector3; yaw: number }[];
  targetBeacon: THREE.Group;
  guidePathGroup: THREE.Group;
  guidePathSegments: THREE.Mesh[];
  villageHomeLv2: THREE.Group;
  villageHomeLv3: THREE.Group;
  wheatMesh: THREE.InstancedMesh | null;
  dispose: () => void;
}

export function buildWorld(scene: THREE.Scene, textures: TextureLibrary): WorldData {
  const colliders: BoxCollider[] = [];
  const floors: FloorSurface[] = [];
  const interiors: InteriorZone[] = [];
  const doors: DoorObject[] = [];
  const interactables: InteractablePoint[] = [];
  const markers: MinimapMarker[] = [];
  const nightLights: THREE.PointLight[] = [];
  const lampBulbs: THREE.Mesh[] = [];
  const animals: { group: THREE.Group; head: THREE.Group; phase: number }[] = [];
  const hens: { group: THREE.Group; head: THREE.Mesh; phase: number }[] = [];
  const farmPlotVisuals: FarmPlotVisual[] = [];

  const group = new THREE.Group();
  scene.add(group);

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    collide = true,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    group.add(mesh);
    if (collide) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y,
        maxY: y + h,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        active: true,
      });
    }
    return mesh;
  };

  const addDoor = (
    id: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    axis: 'x' | 'z',
    hingeSign: 1 | -1,
    mat: THREE.Material,
    label: string,
    openDir: 1 | -1 = 1
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const thickness = 0.09;
    const leaf = new THREE.Mesh(
      axis === 'x'
        ? new THREE.BoxGeometry(width, height, thickness)
        : new THREE.BoxGeometry(thickness, height, width),
      mat
    );
    if (axis === 'x') {
      leaf.position.set(-hingeSign * (width / 2), height / 2, 0);
    } else {
      leaf.position.set(0, height / 2, -hingeSign * (width / 2));
    }
    leaf.castShadow = true;
    pivot.add(leaf);
    // Brass handle
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.06, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xc9a043, metalness: 0.85, roughness: 0.25 })
    );
    if (axis === 'x') {
      handle.position.set(-hingeSign * (width - 0.18), 1.0, 0);
    } else {
      handle.position.set(0, 1.0, -hingeSign * (width - 0.18));
    }
    pivot.add(handle);
    group.add(pivot);

    const cx = axis === 'x' ? x - hingeSign * (width / 2) : x;
    const cz = axis === 'z' ? z - hingeSign * (width / 2) : z;
    const collider: BoxCollider = {
      id,
      minX: axis === 'x' ? cx - width / 2 : cx - 0.12,
      maxX: axis === 'x' ? cx + width / 2 : cx + 0.12,
      minY: y,
      maxY: y + height,
      minZ: axis === 'z' ? cz - width / 2 : cz - 0.12,
      maxZ: axis === 'z' ? cz + width / 2 : cz + 0.12,
      active: true,
    };
    colliders.push(collider);

    doors.push({
      id,
      pivot,
      collider,
      open: false,
      targetAngle: 0,
      currentAngle: 0,
      worldPos: new THREE.Vector3(cx, y + 1.1, cz),
      label,
    });
    // Store open angle via userData
    pivot.userData.openAngle = openDir * (Math.PI * 0.52);

    interactables.push({
      id: `interact_${id}`,
      pos: new THREE.Vector3(cx, y, cz),
      radius: 2.35,
      actionType: 'door',
      doorId: id,
      prompt: { id, label: `Open ${label}`, kind: 'door' },
    });
  };

  const addSignBoard = (
    title: string,
    subtitle: string,
    bg: string,
    fg: string,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rotY = 0
  ) => {
    const tex = textures.getSign(title, subtitle, bg, fg);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.12),
      [
        new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 }),
      ]
    );
    board.position.set(x, y, z);
    board.rotation.y = rotY;
    board.castShadow = true;
    group.add(board);
  };

  const addStreetLight = (x: number, z: number, warm = true) => {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x343a40, roughness: 0.55, metalness: 0.65 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 5.6, 8), poleMat);
    pole.position.set(x, 2.8, z);
    pole.castShadow = true;
    group.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), poleMat);
    arm.position.set(x + (x < 0 ? 0.45 : -0.45), 5.55, z);
    group.add(arm);
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.12, 0.22),
      new THREE.MeshStandardMaterial({
        color: warm ? 0xffdfb0 : 0xddeeff,
        emissive: warm ? 0xffb85c : 0xaaccff,
        emissiveIntensity: 0.15,
      })
    );
    bulb.position.set(x + (x < 0 ? 0.85 : -0.85), 5.45, z);
    group.add(bulb);
    lampBulbs.push(bulb);
  };

  const addPointLamp = (x: number, y: number, z: number, color = 0xffca7a, intensity = 6, dist = 16) => {
    const pl = new THREE.PointLight(color, intensity, dist, 1.8);
    pl.position.set(x, y, z);
    scene.add(pl);
    nightLights.push(pl);
  };

  // Matte zero-reflection building materials so RoomEnvironment never casts weird glare on walls/floors
  const mudMat = new THREE.MeshStandardMaterial({ map: textures.mudWall, roughness: 0.98, envMapIntensity: 0 });
  const brickMat = new THREE.MeshStandardMaterial({ map: textures.redBrick, roughness: 0.94, envMapIntensity: 0.05 });
  const concMat = new THREE.MeshStandardMaterial({ map: textures.concreteWall, roughness: 0.92, envMapIntensity: 0.04 });
  const plasterMat = new THREE.MeshStandardMaterial({ map: textures.plasterCream, roughness: 0.94, envMapIntensity: 0.02 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.88, envMapIntensity: 0.04 });
  const tinMat = new THREE.MeshStandardMaterial({ map: textures.tinRoof, roughness: 0.62, metalness: 0.42, envMapIntensity: 0.3 });
  const tileMat = new THREE.MeshStandardMaterial({ map: textures.tileFloor, roughness: 0.84, envMapIntensity: 0.06 });
  const marbleMat = new THREE.MeshStandardMaterial({ map: textures.marbleFloor, roughness: 0.48, metalness: 0.05, envMapIntensity: 0.14 });
  const awningGreen = new THREE.MeshStandardMaterial({ map: textures.awningStripeGreen, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0 });
  const awningRed = new THREE.MeshStandardMaterial({ map: textures.awningStripeRed, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x3b5870,
    roughness: 0.2,
    metalness: 0.3,
    transparent: true,
    opacity: 0.5,
    envMapIntensity: 0.4,
  });
  const shelfMat = new THREE.MeshStandardMaterial({ map: textures.shopShelf, roughness: 0.86, envMapIntensity: 0.04 });
  const winFacadeMat = new THREE.MeshStandardMaterial({ map: textures.windowGrid, roughness: 0.78, envMapIntensity: 0.15 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.52, metalness: 0.62, envMapIntensity: 0.35 });
  const creamWall = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.88, envMapIntensity: 0.02 });

  // ================= TERRAIN & TWO SEPARATE MULTI-STREET MAPS =================
  // Huge ground plane extending cleanly past distant horizon fog (matte, zero fake reflection!)
  const terrain = new THREE.Mesh(
    new THREE.PlaneGeometry(820, 880),
    new THREE.MeshStandardMaterial({ map: textures.grassGround, roughness: 1.0, metalness: 0, envMapIntensity: 0 })
  );
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.set(0, 0, -90);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Rolling horizon hills pushed further back so both Village and City feel vast
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x7a804d, roughness: 1.0, metalness: 0, envMapIntensity: 0 });
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const dist = 240 + (i % 3) * 42;
    const hx = Math.cos(angle) * dist;
    const hz = -90 + Math.sin(angle) * (dist * 1.15);
    const hill = new THREE.Mesh(new THREE.ConeGeometry(58 + (i % 4) * 16, 18 + (i % 3) * 9, 7), hillMat);
    hill.position.set(hx, 6, hz);
    hill.scale.set(1.5, 1, 1.0);
    group.add(hill);
  }

  // City urban sidewalk pad (y = 0.026, matte zero reflection)
  const cityPad = new THREE.Mesh(
    new THREE.PlaneGeometry(176, 174),
    new THREE.MeshStandardMaterial({ map: textures.sidewalkTile, roughness: 0.96, metalness: 0, envMapIntensity: 0 })
  );
  cityPad.rotation.x = -Math.PI / 2;
  cityPad.position.set(0, 0.026, -194);
  cityPad.receiveShadow = true;
  group.add(cityPad);

  // Main GT Road Highway (strictly split before canal at z=59 & stops at Villa gate z=-235.5! y = 0.076)
  const roadMainMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughness: 0.96,
    metalness: 0,
    envMapIntensity: 0,
  });
  const roadMain = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 294.5), roadMainMat);
  roadMain.rotation.x = -Math.PI / 2;
  roadMain.position.set(0, 0.076, -88.25); // spans z = -235.5 to +59.0
  roadMain.receiveShadow = true;
  group.add(roadMain);
  // Short south approach road beyond the canal bridge (spans z = 70.0 to 84.0)
  const roadSouthApproach = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 14), roadMainMat);
  roadSouthApproach.rotation.x = -Math.PI / 2;
  roadSouthApproach.position.set(0, 0.076, 77);
  group.add(roadSouthApproach);

  // === VILLAGE MULTI-STREET DIRT LANE NETWORK (Strict separate Y for E-W vs N-S: ZERO z-fighting!) ===
  const dirtLaneMat = new THREE.MeshStandardMaterial({
    map: textures.dirtRoad,
    roughness: 1.0,
    metalness: 0,
    envMapIntensity: 0,
  });
  const addDirtLane = (w: number, d: number, x: number, z: number, y: number) => {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), dirtLaneMat);
    lane.rotation.x = -Math.PI / 2;
    lane.position.set(x, y, z);
    lane.receiveShadow = true;
    group.add(lane);
  };
  // East-West village lanes (y = 0.044)
  addDirtLane(182, 7.6, 0, 28, 0.044);   // Main Village Bazaar Gali
  addDirtLane(182, 6.4, 0, 52, 0.044);   // South Masjid & Naher (Canal) Road
  addDirtLane(182, 6.2, 0, -2, 0.044);   // North Khet & Bus Terminal Road
  // North-South village mohalla lanes (y = 0.052 — strictly above E-W!)
  addDirtLane(6.2, 82, -30, 32, 0.052);  // West Mohalla Lane (Homes, Dairy, Wheat Farm)
  addDirtLane(6.2, 82, 28, 32, 0.052);   // East Bazaar Lane (Kiryana, Dhaba, Workshop, Site)
  addDirtLane(5.6, 58, -66, 26, 0.052);  // Far-West Farm Track
  addDirtLane(5.6, 58, 60, 26, 0.052);   // Far-East Orchard Track

  // Village Chowk moved cleanly OFF THE ROAD onto a shady grass corner at (-11.0, 35.8)!
  const chowkPad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 3.55, 0.14, 18),
    brickMat
  );
  chowkPad.position.set(-11.0, 0.07, 35.8);
  group.add(chowkPad);
  const chowkTree = createTree('neem', 1.28);
  chowkTree.position.set(-13.1, 0, 37.3);
  group.add(chowkTree);
  const chowkCharpai1 = createCharpai(textures);
  chowkCharpai1.position.set(-10.2, 0.14, 34.7);
  group.add(chowkCharpai1);
  const chowkCharpai2 = createCharpai(textures);
  chowkCharpai2.position.set(-10.2, 0.14, 36.9);
  group.add(chowkCharpai2);
  const chowkMatka = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xa45638, roughness: 0.9, envMapIntensity: 0 })
  );
  chowkMatka.position.set(-12.2, 0.32, 35.8);
  group.add(chowkMatka);
  addPointLamp(-11.0, 2.8, 35.8, 0xffc670, 5, 11);

  // Shimmering Pakistani Village Canal (Naher) running east-west south of village at Z = +64.5
  const canalWater = new THREE.Mesh(
    new THREE.PlaneGeometry(210, 9.5),
    new THREE.MeshStandardMaterial({ color: 0x2a7b94, roughness: 0.38, metalness: 0.12, envMapIntensity: 0.28 })
  );
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(0, 0.032, 64.5);
  group.add(canalWater);
  // Brick embankments & wooden bridge across the canal at X = 0
  addBox(210, 0.38, 0.9, 0, 0, 59.6, brickMat, false);
  addBox(210, 0.38, 0.9, 0, 0, 69.4, brickMat, false);
  // Keep players out of deep water on either side of the wooden bridge
  addBox(98, 1.4, 9.4, -53.8, 0, 64.5, brickMat, true, false, false).visible = false;
  addBox(98, 1.4, 9.4, 53.8, 0, 64.5, brickMat, true, false, false).visible = false;
  addBox(9.2, 0.26, 11.4, 0, 0.12, 64.5, woodMat, false);
  floors.push({
    minX: -4.4,
    maxX: 4.4,
    minZ: 58.6,
    maxZ: 70.4,
    getY: (_x, z) => {
      if (z < 60.2) return ((z - 58.6) / 1.6) * 0.38;
      if (z > 68.8) return ((70.4 - z) / 1.6) * 0.38;
      return 0.38;
    },
  });
  addBox(0.28, 1.0, 11.4, -4.4, 0.32, 64.5, woodMat, true);
  addBox(0.28, 1.0, 11.4, 4.4, 0.32, 64.5, woodMat, true);
  // Shady Neem Tree & wooden sitting bench beside the canal bank (off the bridge road!)
  const naherTree = createTree('neem', 1.2);
  naherTree.position.set(-10.8, 0, 56.2);
  group.add(naherTree);
  const naherBench = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 0.65), woodMat);
  naherBench.position.set(-9.2, 0.225, 58.0);
  naherBench.castShadow = true;
  group.add(naherBench);
  colliders.push({ minX: -10.35, maxX: -8.05, minY: 0, maxY: 0.6, minZ: 57.65, maxZ: 58.35, active: true });
  markers.push({ x: -9.4, z: 57.6, label: 'Naher Bank', kind: 'home' });

  // Sarson (bright yellow mustard) field on North-East edge of village (y = 0.014, matte)
  const sarsonGround = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 24),
    new THREE.MeshStandardMaterial({ color: 0xc4a428, roughness: 1.0, metalness: 0, envMapIntensity: 0 })
  );
  sarsonGround.rotation.x = -Math.PI / 2;
  sarsonGround.position.set(62, 0.014, -20);
  group.add(sarsonGround);

  // Mango Orchard patch on South-East side of village (y = 0.014, matte)
  const orchardPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 22),
    new THREE.MeshStandardMaterial({ color: 0x4b6e32, roughness: 1.0, metalness: 0, envMapIntensity: 0 })
  );
  orchardPatch.rotation.x = -Math.PI / 2;
  orchardPatch.position.set(64, 0.014, 42);
  group.add(orchardPatch);

  // === CITY MULTI-BLOCK STREET GRID (Strict separate Y heights + no slicing through Villa!) ===
  const cityCrossTex = textures.asphalt.clone();
  cityCrossTex.needsUpdate = true;
  cityCrossTex.repeat.set(1, 10);
  const cityCrossMat = new THREE.MeshStandardMaterial({
    map: cityCrossTex,
    roughness: 0.96,
    metalness: 0,
    envMapIntensity: 0,
  });
  // East-West City Streets (y = 0.058)
  [-134, -172, -208].forEach((cz) => {
    const cr = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 162), cityCrossMat);
    cr.rotation.x = -Math.PI / 2;
    cr.rotation.z = Math.PI / 2;
    cr.position.set(0, 0.058, cz);
    cr.receiveShadow = true;
    group.add(cr);
  });
  // Northernmost cross street split into West & East wings so it doesn't slice through Greenview Villa!
  [-45, 45].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 70), cityCrossMat);
    wing.rotation.x = -Math.PI / 2;
    wing.rotation.z = Math.PI / 2;
    wing.position.set(wx, 0.058, -248);
    wing.receiveShadow = true;
    group.add(wing);
  });
  // North-South City Parallel Avenues (y = 0.066 — strictly above E-W!)
  [-42, 46].forEach((cx) => {
    const av = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 152), cityCrossMat);
    av.rotation.x = -Math.PI / 2;
    av.position.set(cx, 0.066, -190);
    av.receiveShadow = true;
    group.add(av);
  });

  // === VILLAGE EXIT ARCHWAY & CITY WELCOME GATE (Clear psychological boundary!) ===
  const addRoadArch = (z: number, title: string, subtitle: string, colorHex: number, bgCss: string, fgCss: string) => {
    const pMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6 });
    addBox(1.2, 6.2, 1.2, -7.2, 0, z, creamWall, true);
    addBox(1.2, 6.2, 1.2, 7.2, 0, z, creamWall, true);
    addBox(15.8, 1.35, 1.4, 0, 5.4, z, pMat, false);
    addSignBoard(title, subtitle, bgCss, fgCss, 11.2, 1.3, 0, 6.1, z + 0.78);
    addSignBoard(title, subtitle, bgCss, fgCss, 11.2, 1.3, 0, 6.1, z - 0.78, Math.PI);
  };
  addRoadArch(-13, 'GAON EXIT -> GT ROAD', 'BUS / VAN / DRIVE TO SHEHR', 0x1a5c39, '#164d30', '#ffd97d');
  addRoadArch(-112, 'WELCOME TO SHEHR', 'CITY MARKETS · JOBS · PLAZAS', 0x1b3654, '#13283d', '#f5cb5c');

  // Highway milestones & utility poles along GT Road (-14 to -114)
  for (let z = -18; z >= -112; z -= 22) {
    addStreetLight(-7.2, z, true);
    addStreetLight(7.2, z, true);
    const ms = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.25), creamWall);
    ms.position.set(6.4, 0.45, z + 6);
    ms.castShadow = true;
    group.add(ms);
  }
  // City avenue streetlights
  for (let z = -126; z >= -232; z -= 24) {
    addStreetLight(-6.8, z, false);
    addStreetLight(6.8, z, false);
  }

  // Helper to build a real hollow enterable room with a front doorway
  const buildEnterableRoom = (opts: {
    cx: number;
    cz: number;
    y: number;
    w: number;
    d: number;
    h: number;
    wallMat: THREE.Material;
    floorMat: THREE.Material;
    roofMat: THREE.Material;
    doorSide: 'north' | 'south' | 'east' | 'west';
    doorW?: number;
    doorH?: number;
    interiorName: string;
    hasDoorLeaf?: boolean;
    doorId?: string;
    doorMat?: THREE.Material;
    windowGlass?: boolean;
  }) => {
    const {
      cx, cz, y, w, d, h, wallMat, floorMat, roofMat,
      doorSide, interiorName, hasDoorLeaf = true, doorId, doorMat = woodMat, windowGlass = false,
    } = opts;
    const t = 0.28;
    const dw = opts.doorW ?? 1.6;
    const dh = opts.doorH ?? 2.35;

    // Floor slab (lifted strictly above all ground/road layers for ground-level rooms so ZERO z-fighting!)
    const floorTopY = y === 0 ? 0.094 : y + 0.02;
    addBox(w, 0.14, d, cx, floorTopY - 0.14, cz, floorMat, false, false, true);
    // Roof slab
    addBox(w + 0.5, 0.26, d + 0.5, cx, y + h, cz, roofMat, false, true, true);

    const buildWallWithDoor = (side: 'north' | 'south' | 'east' | 'west', hasDoor: boolean) => {
      if (side === 'north' || side === 'south') {
        const wz = side === 'south' ? cz + d / 2 - t / 2 : cz - d / 2 + t / 2;
        if (!hasDoor) {
          addBox(w, h, t, cx, y, wz, wallMat);
        } else {
          const seg = (w - dw) / 2;
          addBox(seg, h, t, cx - w / 2 + seg / 2, y, wz, wallMat);
          addBox(seg, h, t, cx + w / 2 - seg / 2, y, wz, wallMat);
          addBox(dw, h - dh, t, cx, y + dh, wz, wallMat);
          if (hasDoorLeaf && doorId) {
            addDoor(doorId, cx - dw / 2, y, wz, dw, dh, 'x', -1, doorMat, interiorName, side === 'south' ? -1 : 1);
          }
        }
      } else {
        const wx = side === 'east' ? cx + w / 2 - t / 2 : cx - w / 2 + t / 2;
        if (!hasDoor) {
          addBox(t, h, d - t * 2, wx, y, cz, wallMat);
        } else {
          const seg = (d - dw) / 2;
          addBox(t, h, seg, wx, y, cz - d / 2 + seg / 2, wallMat);
          addBox(t, h, seg, wx, y, cz + d / 2 - seg / 2, wallMat);
          addBox(t, h - dh, dw, wx, y + dh, cz, wallMat);
          if (hasDoorLeaf && doorId) {
            addDoor(doorId, wx, y, cz - dw / 2, dw, dh, 'z', -1, doorMat, interiorName, side === 'east' ? 1 : -1);
          }
        }
      }
    };

    buildWallWithDoor('north', doorSide === 'north');
    buildWallWithDoor('south', doorSide === 'south');
    buildWallWithDoor('east', doorSide === 'east');
    buildWallWithDoor('west', doorSide === 'west');

    if (windowGlass) {
      const wg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.3), glassMat);
      wg.position.set(cx + (w / 2) * 0.62, y + 1.65, cz + d / 2 + 0.02);
      if (doorSide === 'north') wg.position.z = cz - d / 2 - 0.02;
      if (doorSide === 'north') wg.rotation.y = Math.PI;
      group.add(wg);
    }

    interiors.push({
      name: interiorName,
      minX: cx - w / 2 + t,
      maxX: cx + w / 2 - t,
      minY: y - 0.2,
      maxY: y + h + 0.2,
      minZ: cz - d / 2 + t,
      maxZ: cz + d / 2 - t,
    });
  };

  // ================= 1. PAKISTANI VILLAGE ZONE (z: -8 .. +65) =================

  // (A) Player's Small Village Mud House (Enterable!) at (-18, 0, 18)
  buildEnterableRoom({
    cx: -18, cz: 18, y: 0, w: 7.4, d: 6.4, h: 3.1,
    wallMat: mudMat, floorMat: plasterMat, roofMat: mudMat,
    doorSide: 'south', doorW: 1.5, doorH: 2.2,
    interiorName: 'Village Mud House',
    doorId: 'door_village_home',
    doorMat: woodMat,
  });
  // Courtyard boundary wall with open front gate
  addBox(12, 1.25, 0.25, -18, 0, 13.5, mudMat);
  addBox(0.25, 1.25, 10, -24, 0, 18.5, mudMat);
  addBox(0.25, 1.25, 10, -12, 0, 18.5, mudMat);
  addBox(4.2, 1.25, 0.25, -22, 0, 23.5, mudMat);
  addBox(4.2, 1.25, 0.25, -14, 0, 23.5, mudMat);
  // Roof parapet & bamboo awning
  addBox(7.9, 0.4, 0.25, -18, 3.35, 14.8, mudMat, false);
  addBox(7.9, 0.4, 0.25, -18, 3.35, 21.2, mudMat, false);
  // Interior furnishings: Charpai (Sleep), Wooden Trunk (Wardrobe), Clay Stove & Matka
  const homeCharpai = createCharpai(textures);
  homeCharpai.position.set(-20.2, 0.02, 17.2);
  group.add(homeCharpai);
  colliders.push({ minX: -20.8, maxX: -19.6, minY: 0, maxY: 0.65, minZ: 16.2, maxZ: 18.2, active: true });
  interactables.push({
    id: 'sleep_village',
    pos: new THREE.Vector3(-19.2, 0, 17.2),
    radius: 2.0,
    actionType: 'sleep',
    prompt: { id: 'sleep_village', label: 'Rest & Sleep', sublabel: 'Restore energy · Next day', kind: 'sleep' },
  });
  // Wardrobe trunk
  addBox(1.4, 0.85, 0.75, -15.6, 0.02, 15.8, woodMat);
  interactables.push({
    id: 'wardrobe_village',
    pos: new THREE.Vector3(-15.6, 0, 16.5),
    radius: 2.0,
    actionType: 'wardrobe',
    prompt: { id: 'wardrobe_village', label: 'Change Clothes', sublabel: 'Wardrobe & home meal', kind: 'wardrobe' },
  });
  // Outdoor courtyard Village Chulha Kitchen (replaces old overlapping charpai!)
  const kitchenX = -23.15;
  const kitchenZ = 21.7;
  // Mud plaster base slab & counter along west courtyard wall (clear of doorway at x=-18)
  addBox(1.18, 0.08, 2.35, kitchenX, 0, kitchenZ, plasterMat, false, false, true);
  addBox(0.92, 0.68, 2.15, kitchenX - 0.1, 0.08, kitchenZ, mudMat);
  // Clay raised twin chulha firebox + warm glowing embers
  addBox(0.62, 0.2, 0.92, kitchenX - 0.06, 0.76, kitchenZ + 0.36, new THREE.MeshStandardMaterial({ color: 0x8f5938, roughness: 0.95 }), false);
  const emberMat = new THREE.MeshStandardMaterial({ color: 0xff6b2b, emissive: 0xff4500, emissiveIntensity: 1.5, roughness: 0.6 });
  const ember1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.08, 10), emberMat);
  ember1.position.set(kitchenX - 0.02, 0.96, kitchenZ + 0.56);
  group.add(ember1);
  const ember2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.08, 10), emberMat);
  ember2.position.set(kitchenX - 0.02, 0.96, kitchenZ + 0.16);
  group.add(ember2);
  // Steel degchi/handi pot & black tawa on chulha
  const steelMatK = new THREE.MeshStandardMaterial({ color: 0xc2c8ce, metalness: 0.78, roughness: 0.26 });
  const handiPot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.22, 12), steelMatK);
  handiPot.position.set(kitchenX - 0.02, 1.07, kitchenZ + 0.56);
  handiPot.castShadow = true;
  group.add(handiPot);
  const handiLid = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12), steelMatK);
  handiLid.position.set(kitchenX - 0.02, 1.19, kitchenZ + 0.56);
  group.add(handiLid);
  const tawa = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.03, 12), darkMetal);
  tawa.position.set(kitchenX - 0.02, 1.0, kitchenZ + 0.16);
  group.add(tawa);
  // Tea kettle + stacked clay plates & wooden chakla/belan on prep side
  const kettleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.18, 10), steelMatK);
  kettleBody.position.set(kitchenX - 0.05, 0.85, kitchenZ - 0.34);
  group.add(kettleBody);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xb96a42, roughness: 0.82 });
  for (let pi = 0; pi < 3; pi++) {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.025, 10), plateMat);
    pl.position.set(kitchenX - 0.08, 0.78 + pi * 0.028, kitchenZ - 0.72);
    group.add(pl);
  }
  // Firewood sticks tucked beside base & wooden masala shelf with colorful jars
  addBox(0.32, 0.12, 0.52, kitchenX + 0.18, 0.08, kitchenZ + 0.36, woodMat, false);
  addBox(0.28, 0.06, 1.5, kitchenX - 0.48, 1.56, kitchenZ, woodMat, false);
  const jarColors = [0xd4a428, 0xc83e2b, 0xede6d5, 0x3b7a38];
  jarColors.forEach((jc, ji) => {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: jc, roughness: 0.45 })
    );
    jar.position.set(kitchenX - 0.45, 1.66, kitchenZ - 0.5 + ji * 0.32);
    group.add(jar);
  });
  // Small bamboo kitchen shade awning & warm bulb
  addBox(1.38, 0.08, 2.55, kitchenX + 0.05, 2.25, kitchenZ, woodMat, false);
  addPointLamp(kitchenX + 0.55, 2.05, kitchenZ, 0xffb866, 3.6, 8);
  // Water matka beside the kitchen
  const matka = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xa45638, roughness: 0.85 })
  );
  matka.position.set(-14.8, 0.34, 19.6);
  group.add(matka);
  interactables.push({
    id: 'life_wuzu_home',
    pos: new THREE.Vector3(-14.8, 0, 21.8),
    radius: 2.3,
    actionType: 'life',
    lifeAction: 'wuzu_fresh',
    prompt: { id: 'life_wuzu_home', label: 'Pani Piyo & Wuzu', sublabel: 'Drink cool matka water (+Pani, +Fresh)', kind: 'life' },
  });
  interactables.push({
    id: 'life_home_meal',
    pos: new THREE.Vector3(-21.65, 0, 21.7),
    radius: 2.4,
    actionType: 'life',
    lifeAction: 'home_meal',
    prompt: { id: 'life_home_meal', label: 'Village Chulha Kitchen', sublabel: 'Cook fresh roti, dal & chai (+Food, +Mood)', kind: 'life' },
  });
  addPointLamp(-18, 2.7, 18, 0xffc978, 7, 14);

  // === VISUAL 3D VILLAGE HOUSE UPGRADES (Lv 2 Paka Brick, Lv 3 Double-Story Pakka Haveli) ===
  const villageHomeLv2 = new THREE.Group();
  // Brick front & side trim keeping the 1.5m x 2.2m front doorway 100% open!
  const lv2Left = new THREE.Mesh(new THREE.BoxGeometry(2.95, 3.2, 0.16), brickMat);
  lv2Left.position.set(-20.32, 1.6, 21.25);
  const lv2Right = new THREE.Mesh(new THREE.BoxGeometry(2.95, 3.2, 0.16), brickMat);
  lv2Right.position.set(-15.68, 1.6, 21.25);
  const lv2Top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 0.18), creamWall);
  lv2Top.position.set(-18, 2.72, 21.26);
  villageHomeLv2.add(lv2Left, lv2Right, lv2Top);
  const lv2Awning = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 1.6), awningGreen);
  lv2Awning.position.set(-18, 2.6, 22.05);
  lv2Awning.rotation.x = 0.18;
  villageHomeLv2.add(lv2Awning);
  const lv2Tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 1.15, 12),
    new THREE.MeshStandardMaterial({ color: 0x2680b8, roughness: 0.45 })
  );
  lv2Tank.name = 'village_water_tank';
  lv2Tank.position.set(-20.4, 3.9, 16.5);
  villageHomeLv2.add(lv2Tank);
  [-19.8, -16.2].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.1, 0.65), brickMat);
    pillar.position.set(px, 1.05, 23.5);
    villageHomeLv2.add(pillar);
  });
  villageHomeLv2.visible = false;
  group.add(villageHomeLv2);

  const villageHomeLv3 = new THREE.Group();
  // Full 2nd-story pakka upper room + balcony + green sloped roof + proud veranda trim
  const lv3Upper = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.0, 5.2), creamWall);
  lv3Upper.position.set(-18, 4.85, 17.4);
  villageHomeLv3.add(lv3Upper);
  const lv3UpperRoof = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.34, 6.2),
    new THREE.MeshStandardMaterial({ color: 0x1e6b43, roughness: 0.55 })
  );
  lv3UpperRoof.position.set(-18, 6.5, 17.4);
  villageHomeLv3.add(lv3UpperRoof);
  const lv3Balcony = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.9, 0.14), darkMetal);
  lv3Balcony.position.set(-18, 3.85, 21.15);
  villageHomeLv3.add(lv3Balcony);
  const lv3Win = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.3, 0.12), winFacadeMat);
  lv3Win.position.set(-18, 5.1, 20.05);
  villageHomeLv3.add(lv3Win);
  // Keep front lawn strictly OUTSIDE the house south wall (z > 21.3)
  const lv3Lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(11.4, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 1.0, metalness: 0, envMapIntensity: 0 })
  );
  lv3Lawn.rotation.x = -Math.PI / 2;
  lv3Lawn.position.set(-18, 0.086, 22.9);
  villageHomeLv3.add(lv3Lawn);
  villageHomeLv3.visible = false;
  group.add(villageHomeLv3);

  // Visible signpost for Village Home Upgrade spot
  addSignBoard('UPGRADE HOME', 'KACHA · PAKA · HAVELI', '#263829', '#ffd97d', 3.0, 0.85, -13.8, 2.2, 23.8);
  addBox(0.14, 1.85, 0.14, -13.8, 0, 23.8, darkMetal);
  interactables.push({
    id: 'panel_house_upgrade',
    pos: new THREE.Vector3(-13.8, 0, 24.4),
    radius: 2.5,
    actionType: 'shop',
    panel: 'house_upgrade',
    prompt: { id: 'panel_house_upgrade', label: 'Upgrade Village Home', sublabel: 'Kacha -> Paka -> Haveli', kind: 'shop' },
  });

  // Village Small Business Board right beside Kiryana Store!
  addSignBoard('GAON BUSINESS', 'CHAI · KIRYANA · DAIRY', '#184e34', '#ffd97d', 3.4, 1.0, 9.6, 2.35, 19.8);
  addBox(0.18, 2.0, 0.18, 9.6, 0, 19.8, darkMetal);
  interactables.push({
    id: 'panel_village_business',
    pos: new THREE.Vector3(9.6, 0, 21.4),
    radius: 2.6,
    actionType: 'shop',
    panel: 'business_village',
    prompt: { id: 'panel_village_business', label: 'Village Businesses', sublabel: 'Start & expand your own shop', kind: 'shop' },
  });

  markers.push({ x: -18, z: 18, label: 'Home', kind: 'home' });

  // Neighboring village mud & brick houses (visual richness)
  addBox(7.2, 3.2, 6.2, -31, 0, 16, mudMat);
  addBox(7.6, 0.35, 6.6, -31, 3.2, 16, mudMat, false);
  addBox(1.3, 2.1, 0.14, -31, 0, 19.12, woodMat, false);

  addBox(7.8, 3.8, 6.6, 28, 0, 38, brickMat);
  addBox(8.2, 0.35, 7.0, 28, 3.8, 38, concMat, false);
  addBox(1.4, 2.2, 0.14, 28, 0, 34.68, woodMat, false);

  addBox(6.8, 3.1, 5.8, -16, 0, 42, brickMat);
  addBox(7.2, 0.3, 6.2, -16, 3.1, 42, tinMat, false);
  addBox(1.3, 2.1, 0.14, -16, 0, 39.08, woodMat, false);

  // Additional realistic village kachay & pakay houses
  addBox(6.8, 3.1, 5.6, -32, 0, 42, mudMat);
  addBox(7.2, 0.3, 6.0, -32, 3.1, 42, mudMat, false);
  addBox(1.2, 2.0, 0.14, -32, 0, 39.18, woodMat, false);

  addBox(7.6, 3.6, 6.2, 28, 0, 12, brickMat);
  addBox(8.0, 0.34, 6.6, 28, 3.6, 12, concMat, false);
  addBox(1.4, 2.2, 0.14, 28, 0, 15.12, woodMat, false);

  addBox(6.6, 3.0, 5.4, -22, 0, -2, mudMat);
  addBox(7.0, 0.3, 5.8, -22, 3.0, -2, mudMat, false);
  addBox(1.2, 2.0, 0.14, -22, 0, 0.72, woodMat, false);

  // Village Masjid (authentic Pakistani village landmark with green dome & minaret)
  addBox(9.2, 4.1, 7.6, -4.5, 0, 46.5, creamWall);
  addBox(9.6, 0.32, 8.0, -4.5, 4.1, 46.5, new THREE.MeshStandardMaterial({ color: 0x1e6b43, roughness: 0.6 }), false);
  const masjidDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x1e6b43, roughness: 0.38, metalness: 0.15 })
  );
  masjidDome.position.set(-4.5, 4.35, 46.5);
  group.add(masjidDome);
  const minaret = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.56, 8.4, 10),
    creamWall
  );
  minaret.position.set(-0.2, 4.2, 43.2);
  group.add(minaret);
  const minaretCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.6, 1.3, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e6b43, roughness: 0.4 })
  );
  minaretCap.position.set(-0.2, 9.0, 43.2);
  group.add(minaretCap);
  addBox(1.8, 2.5, 0.18, -4.5, 0, 42.68, new THREE.MeshStandardMaterial({ color: 0x1a4d32, roughness: 0.7 }), false);
  addSignBoard('JAMA MASJID', 'VILLAGE MOSQUE', '#145333', '#f7f3e8', 4.6, 0.95, -4.5, 3.65, 42.55, Math.PI);
  interactables.push({
    id: 'life_pray_masjid',
    pos: new THREE.Vector3(-4.5, 0, 40.6),
    radius: 3.0,
    actionType: 'life',
    lifeAction: 'pray',
    prompt: { id: 'life_pray_masjid', label: 'Pray Namaz', sublabel: 'Peace of mind (+Mood, +Fresh)', kind: 'life' },
  });
  markers.push({ x: -4.5, z: 44, label: 'Masjid', kind: 'home' });

  // Calm Village Chowk Hangout & Shaded Neem Tree Seating (OFF THE ROAD!)
  interactables.push({
    id: 'life_chowk_chill',
    pos: new THREE.Vector3(-10.4, 0, 35.8),
    radius: 3.0,
    actionType: 'life',
    lifeAction: 'relax_chowk',
    prompt: { id: 'life_chowk_chill', label: 'Sit Under Neem Tree', sublabel: 'Relax on charpai in shade (+Mood, +Energy)', kind: 'life' },
  });
  markers.push({ x: -10.6, z: 35.8, label: 'Chowk Tree', kind: 'home' });

  // Naher (Village Canal Bank) Relax Spot under Shady Tree (OFF THE BRIDGE ROAD!)
  interactables.push({
    id: 'life_naher_chill',
    pos: new THREE.Vector3(-9.4, 0, 57.6),
    radius: 3.0,
    actionType: 'life',
    lifeAction: 'relax_naher',
    prompt: { id: 'life_naher_chill', label: 'Relax by the Naher', sublabel: 'Cool shade by the canal (+Mood, +Energy)', kind: 'life' },
  });

  // Outer Village Mohallas: more kachay & pakay villager homes spread across East/West/South lanes
  const extraHomes: [number, number, number, number, number, boolean][] = [
    [-46, 18, 6.8, 3.1, 5.6, true],
    [-46, -12, 7.2, 3.4, 5.8, false],
    [-18, -12, 6.4, 3.0, 5.4, true],
    [18, 48, 7.2, 3.6, 5.8, false],
    [40, 48, 6.8, 3.2, 5.4, true],
    [54, 16, 7.4, 3.5, 6.0, false],
    [54, 28, 6.6, 3.1, 5.6, true],
    [-54, 52, 7.0, 3.2, 5.8, true],
    [-76, 32, 6.8, 3.0, 5.6, true],
    [72, 22, 7.0, 3.3, 5.8, false],
  ];
  extraHomes.forEach(([hx, hz, hw, hh, hd, isMud]) => {
    addBox(hw, hh, hd, hx, 0, hz, isMud ? mudMat : brickMat);
    addBox(hw + 0.4, 0.3, hd + 0.4, hx, hh, hz, isMud ? mudMat : concMat, false);
    addBox(1.25, 2.0, 0.14, hx, 0, hz + (hz > 28 ? -hd / 2 - 0.04 : hd / 2 + 0.04), woodMat, false);
  });

  // Extra village neighborhood shops (Darzi Outfit Shop, Medical Store, Sabzi Mandi) — all interactive!
  addBox(6.2, 3.1, 5.0, 28, 0, 58, brickMat);
  addBox(6.6, 0.25, 5.4, 28, 3.1, 58, tinMat, false);
  // Cloth awning & colorful hanging shalwar kameez display + 2 wooden mannequins
  addBox(6.0, 0.14, 1.5, 28, 2.55, 54.8, awningRed, false);
  [0xe6e0d2, 0xc98a2c, 0x235b44, 0x6b2f3d].forEach((clr, ci) => {
    addBox(0.7, 1.15, 0.18, 26.2 + ci * 1.2, 1.0, 55.38, new THREE.MeshStandardMaterial({ color: clr, roughness: 0.78 }), false);
  });
  addBox(1.8, 0.08, 0.1, 28, 2.15, 55.35, darkMetal, false);
  // Tailoring stand/table outside left & right dressed mannequins
  addBox(0.55, 1.35, 0.35, 25.4, 0.12, 54.6, new THREE.MeshStandardMaterial({ color: 0x235b44, roughness: 0.8 }), false);
  addBox(0.55, 1.35, 0.35, 30.6, 0.12, 54.6, new THREE.MeshStandardMaterial({ color: 0xc98a2c, roughness: 0.8 }), false);
  addSignBoard('DARZI OUTFIT SHOP', 'SHALWAR · KURTA · JUMMAH SUIT', '#4b2a5a', '#f7e9c4', 5.2, 0.98, 28, 3.68, 55.4, Math.PI);
  interactables.push({
    id: 'shop_darzi',
    pos: new THREE.Vector3(28, 0, 53.6),
    radius: 3.0,
    actionType: 'shop',
    panel: 'darzi',
    prompt: { id: 'shop_darzi', label: 'Darzi Outfit Shop', sublabel: 'Affordable village shalwar, kurta & suits', kind: 'shop' },
  });
  markers.push({ x: 28, z: 54, label: 'Darzi', kind: 'shop' });

  addBox(5.8, 3.0, 4.8, 12, 0, 58, plasterMat);
  addBox(6.2, 0.24, 5.2, 12, 3.0, 58, tinMat, false);
  addSignBoard('MEDICAL STORE', 'HAKEEM & CLINIC', '#1b5e4a', '#ffffff', 4.4, 0.9, 12, 3.55, 55.5, Math.PI);
  interactables.push({
    id: 'shop_medical',
    pos: new THREE.Vector3(12, 0, 53.6),
    radius: 2.8,
    actionType: 'shop',
    panel: 'medical',
    prompt: { id: 'shop_medical', label: 'Medical Store & Clinic', sublabel: 'Tonic, soap & checkup', kind: 'shop' },
  });

  addBox(5.8, 2.9, 4.8, -42, 0, 54, mudMat);
  addBox(6.2, 0.24, 5.2, -42, 2.9, 54, tinMat, false);
  addSignBoard('SABZI MANDI', 'FRESH VILLAGE PRODUCE', '#2e6b29', '#ffe17d', 4.4, 0.9, -42, 3.45, 51.5, Math.PI);
  interactables.push({
    id: 'shop_sabzi',
    pos: new THREE.Vector3(-42, 0, 49.6),
    radius: 2.8,
    actionType: 'shop',
    panel: 'sabzi',
    prompt: { id: 'shop_sabzi', label: 'Sabzi Mandi', sublabel: 'Buy/Sell fresh sabzi & fruit', kind: 'shop' },
  });

  // Shaded Mango Orchard trees in SE village + free-roam mango picking!
  [[56, 38], [64, 38], [72, 38], [58, 46], [66, 46], [74, 46]].forEach(([ox, oz]) => {
    const t = createTree('neem', 1.12);
    t.position.set(ox, 0, oz);
    group.add(t);
  });
  interactables.push({
    id: 'life_mango_orchard',
    pos: new THREE.Vector3(60, 0, 42),
    radius: 3.4,
    actionType: 'life',
    lifeAction: 'pick_mango',
    prompt: { id: 'life_mango_orchard', label: 'Pick Fresh Mangoes', sublabel: 'Enjoy free orchard fruit (+Mood)', kind: 'life' },
  });

  // (B) Enterable Village Kiryana Grocery Shop at (16, 0, 18)
  buildEnterableRoom({
    cx: 16, cz: 18, y: 0, w: 8.6, d: 6.8, h: 3.4,
    wallMat: brickMat, floorMat: tileMat, roofMat: concMat,
    doorSide: 'south', doorW: 2.2, doorH: 2.45,
    interiorName: 'Kiryana Store',
    doorId: 'door_kiryana',
    doorMat: woodMat,
  });
  // Signboard & awning (real daily-life grocery store — NO parcel jobs!)
  addSignBoard('KIRYANA STORE', 'ATTA · CHINI · OIL · DAAL · MILK', '#1b4332', '#f7f3e8', 6.2, 1.4, 16, 4.1, 21.55);
  const kAwning = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.12, 2.2), awningGreen);
  kAwning.position.set(16, 2.85, 22.3);
  kAwning.rotation.x = 0.25;
  kAwning.castShadow = true;
  group.add(kAwning);
  // Shelves & counter inside
  addBox(7.6, 2.1, 0.65, 16, 0.02, 15.1, shelfMat);
  addBox(3.4, 1.0, 0.85, 13.4, 0.02, 18.8, woodMat);
  // Flour sacks near doorway
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xcab48e, roughness: 0.92 });
  for (let i = 0; i < 3; i++) {
    const sack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.36, 0.45), sackMat);
    sack.position.set(18.6, 0.2 + i * 0.34, 19.6);
    sack.rotation.y = i * 0.2;
    sack.castShadow = true;
    group.add(sack);
  }
  interactables.push({
    id: 'shop_kiryana',
    pos: new THREE.Vector3(14.5, 0, 20.6),
    radius: 3.1,
    actionType: 'shop',
    panel: 'kiryana',
    prompt: { id: 'shop_kiryana', label: 'Kiryana Store', sublabel: 'Daily groceries, snacks & sell goods', kind: 'shop' },
  });
  addPointLamp(16, 3.0, 18, 0xffe2a8, 8, 16);
  markers.push({ x: 16, z: 18, label: 'Kiryana', kind: 'shop' });

  // (C) Roadside Chai Dhaba (Open timber tea stall) at (16, 0, 36)
  addBox(8.2, 0.14, 5.8, 16, 0, 36, tileMat, false, false, true);
  // Roof posts & tin roof
  [
    [12.2, 33.4], [19.8, 33.4], [12.2, 38.6], [19.8, 38.6],
  ].forEach(([px, pz]) => addBox(0.22, 3.1, 0.22, px, 0, pz, woodMat));
  addBox(9.2, 0.22, 6.8, 16, 3.1, 36, tinMat, false);
  addSignBoard('CHAI DHABA', 'DOODH PATTI · PARATHA', '#6b2c1d', '#f5ecd8', 5.4, 1.25, 16, 3.85, 32.7, Math.PI);
  // Counter & tea stove
  addBox(3.2, 1.05, 0.9, 14.5, 0.14, 34.4, woodMat);
  const kettle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.24, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0xbec3c7, metalness: 0.85, roughness: 0.25 })
  );
  kettle.position.set(14.3, 1.4, 34.4);
  group.add(kettle);
  // Wooden benches & charpai
  const dCharpai = createCharpai(textures);
  dCharpai.position.set(17.9, 0.14, 36.8);
  group.add(dCharpai);
  addBox(2.2, 0.52, 0.55, 14.6, 0.14, 36.8, woodMat);
  interactables.push({
    id: 'shop_dhaba',
    pos: new THREE.Vector3(14.5, 0, 35.6),
    radius: 2.8,
    actionType: 'shop',
    panel: 'dhaba',
    prompt: { id: 'shop_dhaba', label: 'Chai Dhaba', sublabel: 'Tea & hot paratha', kind: 'shop' },
  });
  interactables.push({
    id: 'life_dhaba_hangout',
    pos: new THREE.Vector3(17.9, 0.14, 36.8),
    radius: 2.4,
    actionType: 'life',
    lifeAction: 'chai_hangout',
    prompt: { id: 'life_dhaba_hangout', label: 'Sit & Gup-Shup', sublabel: 'Relax with friends on charpai (+Mood)', kind: 'life' },
  });
  addPointLamp(16, 2.8, 36, 0xffaa55, 9, 16);
  markers.push({ x: 16, z: 36, label: 'Dhaba', kind: 'shop' });

  // (D) Real Village Khet (6 interactive crop & vegetable plots — matte soil, zero reflection!)
  const fieldSoil = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 28),
    new THREE.MeshStandardMaterial({ color: 0x5c462c, roughness: 1.0, metalness: 0, envMapIntensity: 0 })
  );
  fieldSoil.rotation.x = -Math.PI / 2;
  fieldSoil.position.set(-48, 0.022, 36);
  fieldSoil.receiveShadow = true;
  group.add(fieldSoil);

  // Decorative outer wheat border strip (keeps the 6 active plots cleanly readable)
  const wheatGeo = new THREE.BoxGeometry(0.18, 0.95, 0.18);
  wheatGeo.translate(0, 0.475, 0);
  const wheatMat = new THREE.MeshStandardMaterial({ color: 0xc9a84c, roughness: 0.9 });
  const wheatCount = 120;
  const wheatMesh = new THREE.InstancedMesh(wheatGeo, wheatMat, wheatCount);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  let wi = 0;
  for (let rx = -63.5; rx <= -32.5; rx += 2.2) {
    for (const rz of [23.2, 48.6]) {
      if (wi >= wheatCount) break;
      dummy.position.set(rx + (Math.random() - 0.5) * 0.4, 0, rz + (Math.random() - 0.5) * 0.4);
      dummy.scale.set(1.2, 0.85 + Math.random() * 0.3, 1.2);
      dummy.rotation.y = Math.random() * Math.PI;
      dummy.updateMatrix();
      wheatMesh.setMatrixAt(wi, dummy.matrix);
      cTmp.setHSL(0.11 + (Math.random() - 0.5) * 0.02, 0.56, 0.5);
      wheatMesh.setColorAt(wi, cTmp);
      wi++;
    }
  }
  wheatMesh.count = wi;
  wheatMesh.instanceMatrix.needsUpdate = true;
  if (wheatMesh.instanceColor) wheatMesh.instanceColor.needsUpdate = true;
  wheatMesh.computeBoundingSphere();
  group.add(wheatMesh);

  // 6 Interactive Farm Plots (3x2 grid)
  const plotCoords: [number, number][] = [
    [-56, 30.5], [-48, 30.5], [-40, 30.5],
    [-56, 41.0], [-48, 41.0], [-40, 41.0],
  ];
  const plantUnitGeo = new THREE.BoxGeometry(0.42, 0.72, 0.42);
  plantUnitGeo.translate(0, 0.36, 0);
  plotCoords.forEach(([px, pz], idx) => {
    // Low timber kiari frame
    addBox(6.2, 0.14, 0.18, px, 0, pz - 3.0, woodMat, false);
    addBox(6.2, 0.14, 0.18, px, 0, pz + 3.0, woodMat, false);
    addBox(0.18, 0.14, 6.0, px - 3.0, 0, pz, woodMat, false);
    addBox(0.18, 0.14, 6.0, px + 3.0, 0, pz, woodMat, false);

    // Individual soil surface (changes color dry vs wet watered!)
    const soil = new THREE.Mesh(
      new THREE.PlaneGeometry(5.85, 5.85),
      new THREE.MeshStandardMaterial({ color: 0x7a5c3a, roughness: 1.0, metalness: 0, envMapIntensity: 0 })
    );
    soil.rotation.x = -Math.PI / 2;
    soil.position.set(px, 0.04, pz);
    group.add(soil);

    // Crop plant cluster (scaled & recolored live by Engine according to stage & crop)
    const cropGroup = new THREE.Group();
    cropGroup.position.set(px, 0.06, pz);
    const plants: THREE.Mesh[] = [];
    for (let cx = -2.0; cx <= 2.01; cx += 1.0) {
      for (let cz = -2.0; cz <= 2.01; cz += 1.33) {
        const pm = new THREE.Mesh(
          plantUnitGeo,
          new THREE.MeshStandardMaterial({ color: 0x5c8a32, roughness: 0.85 })
        );
        pm.position.set(cx, 0, cz);
        cropGroup.add(pm);
        plants.push(pm);
      }
    }
    group.add(cropGroup);

    // Floating status gem above plot (empty=tan, water=cyan, growing=amber, ready=bright green)
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0xcab48e, emissive: 0x222222, roughness: 0.3 })
    );
    marker.position.set(px, 1.85, pz);
    group.add(marker);

    farmPlotVisuals.push({ soil, cropGroup, plants, marker });
    interactables.push({
      id: `farm_plot_${idx}`,
      pos: new THREE.Vector3(px, 0, pz),
      radius: 3.15,
      actionType: 'farm_plot',
      plotIndex: idx,
      prompt: { id: `farm_plot_${idx}`, label: `Khet Plot ${idx + 1}`, sublabel: 'Plant, water & harvest', kind: 'life' },
    });
  });

  // Tube-well pump shed + Khet signboard
  addBox(3.4, 2.3, 3.0, -34, 0, 47, brickMat);
  addBox(3.8, 0.2, 3.4, -34, 2.3, 47, tinMat, false);
  addSignBoard('APNA KHET', 'BEEJNA · PANI · KATNA', '#2b5e27', '#ffe680', 4.4, 1.0, -48, 2.6, 25.0);
  markers.push({ x: -48, z: 36, label: 'Khet', kind: 'home' });

  // (E) Active Livestock Dairy Pen (Buffaloes: Chara/Pani + Real Milking!) at (-44, 0, 2)
  addBox(16, 1.05, 0.22, -44, 0, -5, woodMat);
  addBox(16, 1.05, 0.22, -44, 0, 9, woodMat);
  addBox(0.22, 1.05, 14, -52, 0, 2, woodMat);
  addBox(0.22, 1.05, 5.2, -36, 0, -2.4, woodMat);
  addBox(0.22, 1.05, 5.2, -36, 0, 6.4, woodMat);
  // Hay shed
  addBox(5.5, 0.16, 4.0, -48, 0, -2, mudMat, false);
  addBox(5.8, 0.18, 4.4, -48, 2.5, -2, tinMat, false);
  // Troughs
  addBox(2.4, 0.52, 0.85, -42, 0, -3.4, concMat);
  addBox(2.4, 0.52, 0.85, -42, 0, 7.2, concMat);
  addSignBoard('JANWAR PEN', 'CHARA · PANI · DOODH', '#4f3820', '#ffe599', 4.2, 0.95, -42, 2.8, 9.2);
  // Realistic multi-part buffaloes & goats
  const cowPositions: [number, number, 'buffalo' | 'goat', number][] = [
    [-45, 0, 'buffalo', 0.4],
    [-40, 2.4, 'buffalo', -1.8],
    [-47, 5.2, 'buffalo', 1.1],
    [-43, 4.2, 'goat', 2.4],
    [-39, -1.8, 'goat', -0.9],
  ];
  cowPositions.forEach(([ax, az, kind, yaw], idx) => {
    const animal = createLivestock(kind);
    animal.group.position.set(ax, 0, az);
    animal.group.rotation.y = yaw;
    group.add(animal.group);
    animals.push({ ...animal, phase: idx * 1.3 });
  });
  const buffaloStatusGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
  );
  buffaloStatusGem.position.set(-37.8, 2.5, 2.0);
  group.add(buffaloStatusGem);
  interactables.push({
    id: 'animal_feed_buffalo',
    pos: new THREE.Vector3(-37.2, 0, 0.2),
    radius: 2.6,
    actionType: 'animal',
    animalAction: 'feed_buffalo',
    prompt: { id: 'animal_feed_buffalo', label: 'Bhains: Chara & Pani', sublabel: 'Feed buffaloes to make fresh milk', kind: 'life' },
  });
  interactables.push({
    id: 'animal_milk_buffalo',
    pos: new THREE.Vector3(-37.2, 0, 4.2),
    radius: 2.6,
    actionType: 'animal',
    animalAction: 'milk_buffalo',
    prompt: { id: 'animal_milk_buffalo', label: 'Doodh Nikalein', sublabel: 'Get fresh milk into your bag', kind: 'life' },
  });
  markers.push({ x: -42, z: 2, label: 'Bhains', kind: 'home' });

  // (E2) Active Murghi Khana (Chicken Coop with 5 real pecking 3D hens — Dana/Pani & Fresh Eggs!) at (-31, 0, -4.5)
  addBox(6.8, 0.14, 5.2, -31, 0, -4.5, mudMat, false);
  addBox(2.8, 1.9, 2.2, -31, 0.14, -5.8, woodMat);
  addBox(3.3, 0.18, 2.7, -31, 2.04, -5.8, tinMat, false);
  addBox(6.8, 0.72, 0.12, -31, 0, -1.9, woodMat, false);
  addBox(0.12, 0.72, 5.2, -34.4, 0, -4.5, woodMat, false);
  addBox(0.12, 0.72, 5.2, -27.6, 0, -4.5, woodMat, false);
  addSignBoard('MURGHI KHANA', 'DANA · PANI · ANDAY', '#6e3a1e', '#fff3c4', 3.4, 0.85, -31, 2.75, -1.8);
  const henColors = [0xf2ece1, 0xa86434, 0xf2ece1, 0x7c4824, 0xd8a86a];
  [[-32.5, -3.5], [-30.6, -3.0], [-29.0, -3.9], [-32.0, -2.5], [-29.8, -2.6]].forEach(([hx, hz], idx) => {
    const hGroup = new THREE.Group();
    const hMat = new THREE.MeshStandardMaterial({ color: henColors[idx % henColors.length], roughness: 0.88 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.5), hMat);
    body.position.set(0, 0.28, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.22), hMat);
    head.position.set(0, 0.46, 0.24);
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: 0xc92a2a }));
    comb.position.set(0, 0.14, 0);
    head.add(comb);
    hGroup.add(body, head);
    hGroup.position.set(hx, 0.14, hz);
    hGroup.rotation.y = idx * 1.4;
    group.add(hGroup);
    hens.push({ group: hGroup, head, phase: idx * 1.9 });
  });
  const hensStatusGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
  );
  hensStatusGem.position.set(-31, 2.0, -1.8);
  group.add(hensStatusGem);
  interactables.push({
    id: 'animal_feed_hens',
    pos: new THREE.Vector3(-32.2, 0, -0.6),
    radius: 2.3,
    actionType: 'animal',
    animalAction: 'feed_hens',
    prompt: { id: 'animal_feed_hens', label: 'Murghi: Dana & Pani', sublabel: 'Feed hens for fresh desi eggs', kind: 'life' },
  });
  interactables.push({
    id: 'animal_collect_eggs',
    pos: new THREE.Vector3(-29.2, 0, -0.6),
    radius: 2.3,
    actionType: 'animal',
    animalAction: 'collect_eggs',
    prompt: { id: 'animal_collect_eggs', label: 'Anday Collect Karein', sublabel: 'Collect fresh desi eggs into bag', kind: 'life' },
  });

  // (F) Construction Site (Construction Worker job) at (42, 0, 18)
  addBox(12, 0.18, 10, 42, 0, 18, concMat, false, false, true);
  // Half-built brick walls
  addBox(10, 2.1, 0.35, 42, 0.18, 13.5, brickMat);
  addBox(0.35, 2.6, 8.2, 37.2, 0.18, 17.5, brickMat);
  addBox(0.35, 1.9, 8.2, 46.8, 0.18, 17.5, brickMat);
  // Scaffolding poles
  for (let sx = 38; sx <= 46; sx += 4) {
    addBox(0.14, 4.2, 0.14, sx, 0.18, 14.3, darkMetal, false);
  }
  addBox(9.2, 0.12, 0.8, 42, 2.3, 14.3, woodMat, false);
  // Brick stacks & cement bags
  addBox(1.8, 0.9, 1.2, 33.5, 0, 22.8, brickMat);
  addBox(1.6, 0.7, 1.1, 35.8, 0, 23.0, concMat);
  addSignBoard('CONSTRUCTION SITE', 'DAILY WAGE MASONRY', '#8c3b20', '#faf3e0', 4.6, 1.1, 42, 3.6, 13.5);
  interactables.push({
    id: 'job_construction',
    pos: new THREE.Vector3(34.5, 0, 24.4),
    radius: 3.0,
    actionType: 'job',
    jobId: 'construction',
    prompt: { id: 'job_construction', label: 'Work: Mistri Builder', sublabel: 'PKR 1,400 · Haul bricks', kind: 'job' },
  });
  interactables.push({
    id: 'job_village_electrician',
    pos: new THREE.Vector3(-8.2, 0, 23.6),
    radius: 2.8,
    actionType: 'job',
    jobId: 'village_electrician',
    prompt: { id: 'job_village_electrician', label: 'Work: Bijli Mistri', sublabel: 'PKR 1,650 · Solar & tube-well', kind: 'job' },
  });
  interactables.push({
    id: 'job_village_mechanic',
    pos: new THREE.Vector3(36.2, 0, 34.4),
    radius: 2.6,
    actionType: 'job',
    jobId: 'village_mechanic',
    prompt: { id: 'job_village_mechanic', label: 'Work: Mechanic', sublabel: 'PKR 1,500 · Bike & rickshaw', kind: 'job' },
  });
  interactables.push({
    id: 'job_village_taxi',
    pos: new THREE.Vector3(5.8, 0, 4.2),
    radius: 3.0,
    actionType: 'job',
    jobId: 'village_taxi',
    prompt: { id: 'job_village_taxi', label: 'Village Taxi / Sawari', sublabel: 'PKR 2,800 · Gaon ↔ Shehr trips', kind: 'job' },
  });
  markers.push({ x: 42, z: 18, label: 'Site', kind: 'job' });

  // (G) Village Workshop & Garage at (40, 0, 38) — interactive bicycle & repair spot
  addBox(7.2, 3.2, 5.2, 40, 0, 38, brickMat);
  addBox(7.8, 0.22, 5.8, 40, 3.2, 38, tinMat, false);
  addBox(3.4, 2.3, 0.2, 40, 0, 35.35, darkMetal, false);
  addSignBoard('USTAD WORKSHOP', 'CYCLE · BIKE · RICKSHAW · CAR', '#253237', '#f5cb5c', 5.2, 1.1, 40, 3.85, 35.2, Math.PI);
  interactables.push({
    id: 'shop_workshop_village',
    pos: new THREE.Vector3(40, 0, 33.4),
    radius: 3.0,
    actionType: 'shop',
    panel: 'workshop',
    prompt: { id: 'shop_workshop_village', label: 'Ustad Workshop', sublabel: 'Buy vehicles & service', kind: 'shop' },
  });
  markers.push({ x: 40, z: 36, label: 'Workshop', kind: 'shop' });

  // (H) Village Bus Stop at (8.5, 0, -2)
  addBox(4.8, 0.18, 2.8, 9.2, 0, -2, concMat, false, false, true);
  addBox(4.6, 2.7, 0.24, 9.2, 0.18, -3.2, concMat);
  addBox(0.24, 2.7, 2.6, 7.0, 0.18, -2, concMat);
  addBox(0.24, 2.7, 2.6, 11.4, 0.18, -2, concMat);
  addBox(5.2, 0.22, 3.2, 9.2, 2.88, -2, new THREE.MeshStandardMaterial({ color: 0x1e5c3a, roughness: 0.55 }), false);
  addBox(3.4, 0.48, 0.6, 9.2, 0.18, -2.5, woodMat);
  addSignBoard('VILLAGE BUS STOP', 'BUS PKR 150 · VAN PKR 280', '#165232', '#ffffff', 5.0, 1.1, 9.2, 3.65, -0.5);
  // Parked white Hiace passenger van
  const vanBodyMat = new THREE.MeshStandardMaterial({ color: 0xebeae4, roughness: 0.42, metalness: 0.12 });
  const vanStripeMat = new THREE.MeshStandardMaterial({ color: 0x1e5c3a, roughness: 0.5 });
  const vanWinMat = new THREE.MeshStandardMaterial({ color: 0x22303e, roughness: 0.18, metalness: 0.4 });
  addBox(1.88, 1.65, 4.35, 13.8, 0.32, 0.8, vanBodyMat, true);
  addBox(1.92, 0.2, 4.38, 13.8, 0.88, 0.8, vanStripeMat, false);
  addBox(1.9, 0.52, 3.1, 13.8, 1.25, 0.7, vanWinMat, false);
  addBox(0.45, 0.6, 0.6, 13.0, 0.0, -0.7, darkMetal, false);
  addBox(0.45, 0.6, 0.6, 14.6, 0.0, -0.7, darkMetal, false);
  addBox(0.45, 0.6, 0.6, 13.0, 0.0, 2.2, darkMetal, false);
  addBox(0.45, 0.6, 0.6, 14.6, 0.0, 2.2, darkMetal, false);
  interactables.push({
    id: 'bus_village',
    pos: new THREE.Vector3(8.5, 0, 0.2),
    radius: 3.2,
    actionType: 'shop',
    panel: 'bus_village',
    prompt: { id: 'bus_village', label: 'Travel to City', sublabel: 'Bus PKR 150 · Van PKR 280', kind: 'travel' },
  });
  markers.push({ x: 9, z: -2, label: 'Bus/Van', kind: 'bus' });

  // ================= 2. PAKISTANI CITY ZONE (z: -115 .. -255) =================

  // (A) City Bus Stand at (9.5, 0, -124)
  addBox(7.2, 0.22, 3.8, 10.2, 0, -124, concMat, false, false, true);
  addBox(6.8, 3.1, 0.28, 10.2, 0.22, -125.7, concMat);
  addBox(7.6, 0.26, 4.4, 10.2, 3.3, -124, new THREE.MeshStandardMaterial({ color: 0x1e5c3a, roughness: 0.5 }), false);
  addSignBoard('CITY BUS STAND', 'BUS PKR 150 · VAN PKR 280', '#165232', '#ffd24d', 6.0, 1.3, 10.2, 4.15, -122.0);
  // Parked city-to-village coach bus
  const busBodyMat = new THREE.MeshStandardMaterial({ color: 0x1d5e3a, roughness: 0.45, metalness: 0.15 });
  addBox(2.45, 2.25, 7.6, 16.5, 0.4, -123.5, busBodyMat, true);
  addBox(2.48, 0.72, 6.8, 16.5, 1.65, -123.5, vanWinMat, false);
  addBox(2.49, 0.22, 7.62, 16.5, 1.2, -123.5, new THREE.MeshStandardMaterial({ color: 0xe5b13a, roughness: 0.45 }), false);
  addBox(0.55, 0.75, 0.75, 15.4, 0.0, -126.2, darkMetal, false);
  addBox(0.55, 0.75, 0.75, 17.6, 0.0, -126.2, darkMetal, false);
  addBox(0.55, 0.75, 0.75, 15.4, 0.0, -120.8, darkMetal, false);
  addBox(0.55, 0.75, 0.75, 17.6, 0.0, -120.8, darkMetal, false);
  interactables.push({
    id: 'bus_city',
    pos: new THREE.Vector3(9.0, 0, -121.0),
    radius: 3.4,
    actionType: 'shop',
    panel: 'bus_city',
    prompt: { id: 'bus_city', label: 'Travel to Village', sublabel: 'Bus PKR 150 · Van PKR 280', kind: 'travel' },
  });
  markers.push({ x: 10, z: -124, label: 'Bus/Van', kind: 'bus' });

  // (B) Enterable City Plaza Apartment Building with REAL WALKABLE STAIRS! (-24, 0, -150)
  // Ground floor lobby/shop shell
  addBox(12, 3.3, 9.6, -24, 0, -150, winFacadeMat);
  addSignBoard('CITY PLAZA', 'APARTMENTS & FLATS', '#1f364d', '#f7f3e8', 6.4, 1.35, -24, 3.8, -145.0);
  // Real external staircase on the right (east) side leading from Y=0 (z=-144.8) up to Y=3.3 (z=-151.6)
  const stairX = -16.8;
  const stairW = 2.4;
  const stairSteps = 12;
  const stairStartZ = -144.2;
  const stairEndZ = -150.2;
  for (let i = 0; i < stairSteps; i++) {
    const t = i / stairSteps;
    const stepY = t * 3.3;
    const stepZ = THREE.MathUtils.lerp(stairStartZ, stairEndZ, t);
    const stepD = (Math.abs(stairEndZ - stairStartZ) / stairSteps) + 0.08;
    addBox(stairW, 0.24, stepD, stairX, stepY, stepZ, concMat, false, true, true);
  }
  // Smooth ramp floor surface for walking/running up stairs seamlessly!
  floors.push({
    minX: stairX - stairW / 2 - 0.1,
    maxX: stairX + stairW / 2 + 0.1,
    minZ: stairEndZ - 0.3,
    maxZ: stairStartZ + 0.3,
    getY: (_x, z) => {
      const t = THREE.MathUtils.clamp((stairStartZ - z) / (stairStartZ - stairEndZ), 0, 1);
      return t * 3.3;
    },
  });
  // Upper balcony landing
  addBox(15.2, 0.22, 4.4, -23.0, 3.18, -152.4, concMat, false, true, true);
  floors.push({
    minX: -30.6, maxX: -15.4, minZ: -154.6, maxZ: -150.2,
    getY: () => 3.3,
  });
  // Balcony railing
  addBox(12.2, 1.0, 0.18, -24.4, 3.3, -154.45, darkMetal);
  // Enterable 2nd-floor apartment flat at Y = 3.3!
  buildEnterableRoom({
    cx: -24, cz: -148.5, y: 3.3, w: 9.2, d: 6.4, h: 3.1,
    wallMat: creamWall, floorMat: tileMat, roofMat: concMat,
    doorSide: 'north', doorW: 1.5, doorH: 2.25,
    interiorName: 'City Plaza Flat',
    doorId: 'door_city_flat',
    doorMat: woodMat,
    windowGlass: true,
  });
  floors.push({
    minX: -29.0, maxX: -19.0, minZ: -152.0, maxZ: -145.0,
    getY: () => 3.3,
  });
  // Flat furnishings (Bed + Modern City Mini Kitchenette + Mini Fridge + Wardrobe)
  addBox(1.8, 0.55, 2.2, -26.8, 3.32, -147.2, new THREE.MeshStandardMaterial({ color: 0x365578, roughness: 0.8 }));
  // Modern kitchenette counter along east side of City Flat
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.35, metalness: 0.15 });
  const fridgeMat = new THREE.MeshStandardMaterial({ color: 0xd0d7de, roughness: 0.3, metalness: 0.45 });
  const stoveGlowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.0, roughness: 0.4 });
  addBox(2.2, 0.78, 0.82, -21.1, 3.32, -146.9, plasterMat);
  addBox(2.24, 0.06, 0.86, -21.1, 4.1, -146.9, graniteMat, false);
  // Dual induction/gas stove + steel pot + sink & faucet + overhead cabinet + mini fridge
  const burner1 = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.13, 14), stoveGlowMat);
  burner1.rotation.x = -Math.PI / 2;
  burner1.position.set(-21.6, 4.17, -146.88);
  group.add(burner1);
  const flatPot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.17, 12), new THREE.MeshStandardMaterial({ color: 0xc2c8ce, metalness: 0.8, roughness: 0.22 }));
  flatPot.position.set(-21.6, 4.25, -146.88);
  group.add(flatPot);
  addBox(0.55, 0.04, 0.42, -20.55, 4.16, -146.9, new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.7, roughness: 0.25 }), false);
  addBox(0.05, 0.26, 0.05, -20.55, 4.2, -146.72, darkMetal, false);
  addBox(1.85, 0.52, 0.42, -21.1, 5.15, -146.65, woodMat, false);
  addBox(0.68, 1.48, 0.68, -22.65, 3.32, -146.9, fridgeMat);
  // Wardrobe
  addBox(1.1, 1.85, 0.65, -21.0, 3.32, -150.2, woodMat);
  interactables.push({
    id: 'flat_panel',
    pos: new THREE.Vector3(-24, 3.3, -152.5),
    radius: 2.3,
    actionType: 'shop',
    panel: 'property_flat',
    prompt: { id: 'flat_panel', label: 'City Flat Deed', sublabel: 'Rent PKR 1,500/day · Buy PKR 320k', kind: 'shop' },
  });
  interactables.push({
    id: 'sleep_flat',
    pos: new THREE.Vector3(-25.8, 3.3, -147.5),
    radius: 2.0,
    actionType: 'sleep',
    prompt: { id: 'sleep_flat', label: 'Sleep in Flat', sublabel: 'Restore energy · Next day', kind: 'sleep' },
  });
  interactables.push({
    id: 'flat_kitchen',
    pos: new THREE.Vector3(-21.2, 3.3, -147.9),
    radius: 2.0,
    actionType: 'life',
    lifeAction: 'home_meal',
    prompt: { id: 'flat_kitchen', label: 'Flat Modern Kitchen', sublabel: 'Cook warm meal & chai (+Food, +Mood)', kind: 'life' },
  });
  interactables.push({
    id: 'flat_fresh',
    pos: new THREE.Vector3(-26.8, 3.3, -150.4),
    radius: 1.8,
    actionType: 'life',
    lifeAction: 'home_fresh',
    prompt: { id: 'flat_fresh', label: 'Shower & Fresh Up', sublabel: 'Full freshness (+Mood)', kind: 'life' },
  });
  interactables.push({
    id: 'flat_wardrobe',
    pos: new THREE.Vector3(-21.8, 3.3, -150.2),
    radius: 1.8,
    actionType: 'wardrobe',
    prompt: { id: 'flat_wardrobe', label: 'Flat Wardrobe', sublabel: 'Change outfits & suits', kind: 'wardrobe' },
  });
  addPointLamp(-24, 5.9, -148.5, 0xffe4b8, 8, 16);
  markers.push({ x: -24, z: -150, label: 'Flat', kind: 'home' });

  // (C) Enterable Biryani House Restaurant & Hotel at (24, 0, -148)
  buildEnterableRoom({
    cx: 24, cz: -148, y: 0, w: 12.4, d: 9.6, h: 3.9,
    wallMat: creamWall, floorMat: marbleMat, roofMat: concMat,
    doorSide: 'west', doorW: 2.4, doorH: 2.55,
    interiorName: 'Biryani House',
    doorId: 'door_restaurant',
    doorMat: glassMat,
    windowGlass: true,
  });
  addSignBoard('BIRYANI HOUSE', 'HOTEL · KARAHI · DELIVERY', '#8d2420', '#ffd97d', 7.4, 1.5, 17.6, 4.5, -148, -Math.PI / 2);
  const rAwning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 11.4), awningRed);
  rAwning.position.set(16.9, 3.15, -148);
  rAwning.rotation.z = -0.22;
  group.add(rAwning);
  // Restaurant kitchen counter & dining tables
  addBox(1.1, 1.0, 5.8, 28.5, 0.02, -148, woodMat);
  [
    [22.2, -145.4], [22.2, -150.6], [25.6, -145.4], [25.6, -150.6],
  ].forEach(([tx, tz]) => addBox(1.5, 0.78, 1.1, tx, 0.02, tz, woodMat));
  interactables.push({
    id: 'shop_restaurant',
    pos: new THREE.Vector3(27.2, 0, -148),
    radius: 2.6,
    actionType: 'shop',
    panel: 'restaurant',
    prompt: { id: 'shop_restaurant', label: 'Biryani House Menu', sublabel: 'Meals & energy', kind: 'shop' },
  });
  interactables.push({
    id: 'job_restaurant',
    pos: new THREE.Vector3(27.0, 0, -145.2),
    radius: 2.5,
    actionType: 'job',
    jobId: 'restaurant_worker',
    prompt: { id: 'job_restaurant', label: 'Work: Restaurant', sublabel: 'PKR 4,800 · Serve tables', kind: 'job' },
  });
  interactables.push({
    id: 'job_delivery_rider',
    pos: new THREE.Vector3(16.2, 0, -144.2),
    radius: 2.6,
    actionType: 'job',
    jobId: 'delivery_rider',
    prompt: { id: 'job_delivery_rider', label: 'Work: Delivery Rider', sublabel: 'PKR 9,500 · Bike/vehicle', kind: 'job' },
  });
  interactables.push({
    id: 'job_taxi_driver',
    pos: new THREE.Vector3(6.6, 0, -130.0),
    radius: 3.0,
    actionType: 'job',
    jobId: 'taxi_driver',
    prompt: { id: 'job_taxi_driver', label: 'City Taxi (Shehr ↔ Gaon)', sublabel: 'PKR 16,500 · Taxi/Car/Rickshaw', kind: 'job' },
  });
  addPointLamp(24, 3.4, -148, 0xffd28c, 10, 18);
  markers.push({ x: 24, z: -148, label: 'Hotel', kind: 'shop' });

  // (D) Enterable Office / Business Center at (-26, 0, -190)
  buildEnterableRoom({
    cx: -26, cz: -190, y: 0, w: 13.0, d: 11.0, h: 4.0,
    wallMat: new THREE.MeshStandardMaterial({ color: 0x354656, roughness: 0.42, metalness: 0.3 }),
    floorMat: marbleMat, roofMat: concMat,
    doorSide: 'east', doorW: 2.4, doorH: 2.6,
    interiorName: 'Business Center',
    doorId: 'door_office',
    doorMat: glassMat,
  });
  // Upper glass office tower mass
  addBox(13.0, 7.6, 11.0, -26, 4.25, -190, winFacadeMat, false);
  addSignBoard('BUSINESS CENTER', 'OFFICE JOBS & FRANCHISES', '#0f2537', '#e8b954', 7.8, 1.5, -19.2, 4.6, -190, Math.PI / 2);
  // Reception & office desks
  addBox(1.2, 1.0, 3.8, -22.8, 0.02, -190, woodMat);
  addBox(2.0, 0.78, 1.0, -29.2, 0.02, -187.2, woodMat);
  addBox(2.0, 0.78, 1.0, -29.2, 0.02, -192.8, woodMat);
  interactables.push({
    id: 'job_office',
    pos: new THREE.Vector3(-23.8, 0, -188.0),
    radius: 2.5,
    actionType: 'job',
    jobId: 'office_assistant',
    prompt: { id: 'job_office', label: 'Work: Office Assistant', sublabel: 'PKR 7,500 · Deliver files', kind: 'job' },
  });
  interactables.push({
    id: 'panel_business',
    pos: new THREE.Vector3(-23.8, 0, -192.0),
    radius: 2.6,
    actionType: 'shop',
    panel: 'business',
    prompt: { id: 'panel_business', label: 'Business Franchises', sublabel: 'Daily passive income', kind: 'shop' },
  });
  addPointLamp(-26, 3.5, -190, 0xe8f2ff, 10, 18);
  markers.push({ x: -26, z: -190, label: 'Office', kind: 'job' });

  // (E) Textile Factory / Workshop at (32, 0, -190)
  buildEnterableRoom({
    cx: 32, cz: -190, y: 0, w: 15.0, d: 11.4, h: 4.8,
    wallMat: concMat, floorMat: concMat, roofMat: tinMat,
    doorSide: 'west', doorW: 4.2, doorH: 3.4,
    interiorName: 'Textile Mill',
    hasDoorLeaf: false,
  });
  addSignBoard('TEXTILE MILL', 'FACTORY SHIFT · PKR 5,200', '#2b3036', '#f2b705', 8.0, 1.5, 24.2, 4.9, -190, -Math.PI / 2);
  // Loom machines & cloth crates
  addBox(2.8, 1.6, 4.2, 36.2, 0.02, -187.4, darkMetal);
  addBox(2.8, 1.6, 4.2, 36.2, 0.02, -192.6, darkMetal);
  addBox(1.5, 1.1, 1.5, 28.4, 0.02, -194.2, woodMat);
  interactables.push({
    id: 'job_factory',
    pos: new THREE.Vector3(26.6, 0, -189.0),
    radius: 3.0,
    actionType: 'job',
    jobId: 'factory_worker',
    prompt: { id: 'job_factory', label: 'Work: Factory', sublabel: 'PKR 5,200 · Move cloth bales', kind: 'job' },
  });
  addPointLamp(32, 4.2, -190, 0xfff0d4, 9, 20);
  markers.push({ x: 32, z: -190, label: 'Factory', kind: 'job' });

  // (F) Bazaar & Clothing Market at (-26, 0, -224)
  buildEnterableRoom({
    cx: -26, cz: -224, y: 0, w: 12.2, d: 8.6, h: 3.6,
    wallMat: plasterMat, floorMat: tileMat, roofMat: concMat,
    doorSide: 'north', doorW: 2.6, doorH: 2.5,
    interiorName: 'City Bazaar',
    doorId: 'door_bazaar',
    doorMat: glassMat,
  });
  addSignBoard('ANARKALI BOUTIQUE', 'FASHION · SUITS · BAZAAR', '#5e1f3a', '#f7e6c4', 7.8, 1.45, -26, 4.25, -219.4, Math.PI);
  addBox(9.2, 2.0, 0.65, -26, 0.02, -227.5, shelfMat);
  addBox(1.8, 1.2, 0.9, -29.2, 0.02, -223.8, awningRed);
  addBox(1.8, 1.2, 0.9, -22.8, 0.02, -223.8, awningGreen);
  // Display fashion mannequins outside Boutique entrance
  [
    { x: -30.2, c: 0x2d5375 },
    { x: -28.6, c: 0x6b1d2f },
    { x: -21.8, c: 0x1c232d },
  ].forEach(({ x, c }) => {
    addBox(0.56, 1.42, 0.36, x, 0.08, -218.9, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }), false);
  });
  addPointLamp(-26, 3.2, -223.5, 0xffe8cc, 7, 15);
  interactables.push({
    id: 'shop_bazaar',
    pos: new THREE.Vector3(-26, 0, -226.0),
    radius: 2.6,
    actionType: 'shop',
    panel: 'bazaar',
    prompt: { id: 'shop_bazaar', label: 'Anarkali Bazaar', sublabel: 'Wholesale cloth, electronics & trade', kind: 'shop' },
  });
  interactables.push({
    id: 'shop_boutique',
    pos: new THREE.Vector3(-29.0, 0, -221.2),
    radius: 2.6,
    actionType: 'shop',
    panel: 'boutique',
    prompt: { id: 'shop_boutique', label: 'City Fashion Boutique', sublabel: 'Buy jackets, designer coats & suits', kind: 'shop' },
  });
  interactables.push({
    id: 'job_bazaar',
    pos: new THREE.Vector3(-22.2, 0, -221.2),
    radius: 2.4,
    actionType: 'job',
    jobId: 'shop_employee',
    prompt: { id: 'job_bazaar', label: 'Work: Shop Employee', sublabel: 'PKR 4,400 · Stock stalls', kind: 'job' },
  });
  markers.push({ x: -26, z: -224, label: 'Boutique', kind: 'shop' });

  // (G) Vehicle Showroom & Garage at (28, 0, -224)
  addBox(18.0, 0.16, 12.6, 28, 0, -224, marbleMat, false, false, true);
  addBox(18.6, 0.35, 13.2, 28, 4.3, -224, concMat, false);
  // Open glass front showroom with back & side walls
  addBox(18.0, 4.3, 0.35, 28, 0, -230.2, concMat);
  addBox(0.35, 4.3, 12.4, 36.8, 0, -224, concMat);
  addBox(0.35, 4.3, 12.4, 19.2, 0, -224, concMat);
  addSignBoard('MOTOR SHOWROOM', 'BIKES · RICKSHAWS · CARS · TAXIS', '#181c22', '#e5b13a', 9.2, 1.6, 28, 4.95, -217.5);
  // Display models inside showroom
  const showroomSpots: { type: VehicleType; pos: THREE.Vector3; yaw: number }[] = [
    { type: 'bicycle', pos: new THREE.Vector3(21.8, 0.16, -222.5), yaw: Math.PI * 0.12 },
    { type: 'motorcycle', pos: new THREE.Vector3(24.6, 0.16, -222.5), yaw: Math.PI * 0.08 },
    { type: 'rickshaw', pos: new THREE.Vector3(28.0, 0.16, -223.8), yaw: Math.PI * 0.0 },
    { type: 'car', pos: new THREE.Vector3(32.0, 0.16, -224.2), yaw: -Math.PI * 0.08 },
    { type: 'taxi', pos: new THREE.Vector3(34.6, 0.16, -220.6), yaw: -Math.PI * 0.25 },
  ];
  showroomSpots.forEach((s) => {
    const vm = createVehicleModel(s.type, textures);
    vm.group.position.copy(s.pos);
    vm.group.rotation.y = s.yaw;
    group.add(vm.group);
  });
  interactables.push({
    id: 'shop_showroom',
    pos: new THREE.Vector3(27.5, 0, -218.2),
    radius: 3.6,
    actionType: 'shop',
    panel: 'showroom',
    prompt: { id: 'shop_showroom', label: 'Vehicle Showroom', sublabel: 'Buy cycle, bike, rickshaw, car, taxi', kind: 'shop' },
  });
  addPointLamp(28, 3.8, -223, 0xffffff, 12, 22);
  markers.push({ x: 28, z: -224, label: 'Motors', kind: 'shop' });

  // City Service Garage & Mechanic Bay at (32, 0, -162)
  addBox(10.0, 3.6, 7.0, 32, 0, -162, concMat);
  addBox(10.6, 0.25, 7.6, 32, 3.6, -162, tinMat, false);
  addBox(4.8, 2.6, 0.2, 26.9, 0, -162, darkMetal, false);
  addSignBoard('CITY AUTO GARAGE', 'REPAIR · TUNE-UP · SERVICE', '#1d2b36', '#ffd24d', 6.2, 1.2, 26.75, 4.1, -162, -Math.PI / 2);
  interactables.push({
    id: 'shop_garage_city',
    pos: new THREE.Vector3(24.6, 0, -162),
    radius: 3.2,
    actionType: 'shop',
    panel: 'workshop',
    prompt: { id: 'shop_garage_city', label: 'City Auto Garage', sublabel: 'Service vehicle & summon', kind: 'shop' },
  });
  markers.push({ x: 32, z: -162, label: 'Garage', kind: 'shop' });

  // (H) Wealthy Goal: Greenview Modern Villa at (0, 0, -244)
  addBox(22, 0.22, 16, 0, 0, -244, marbleMat, false, false, true);
  // Gated low walls
  addBox(7.2, 1.8, 0.35, -7.4, 0, -236.2, creamWall);
  addBox(7.2, 1.8, 0.35, 7.4, 0, -236.2, creamWall);
  // Villa main structure
  buildEnterableRoom({
    cx: 0, cz: -246, y: 0.22, w: 12.6, d: 8.8, h: 3.6,
    wallMat: creamWall, floorMat: marbleMat, roofMat: concMat,
    doorSide: 'south', doorW: 2.2, doorH: 2.6,
    interiorName: 'Greenview Modern Villa',
    doorId: 'door_villa',
    doorMat: woodMat,
    windowGlass: true,
  });
  addBox(13.2, 3.4, 8.6, 0, 3.9, -246, creamWall, false);
  // Villa interior furnishings: Luxury Bed, Executive Kitchen & Wardrobe
  addBox(2.2, 0.62, 2.4, 0, 0.24, -248.4, new THREE.MeshStandardMaterial({ color: 0x3b4e66, roughness: 0.7 }));
  addBox(2.8, 0.85, 0.9, 4.3, 0.24, -245.5, marbleMat);
  addBox(2.86, 0.07, 0.94, 4.3, 1.09, -245.5, new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.3 }), false);
  const villaPot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0xd0d6dc, metalness: 0.85, roughness: 0.2 }));
  villaPot.position.set(4.1, 1.26, -245.5);
  group.add(villaPot);
  addBox(0.85, 1.95, 0.78, 5.2, 0.24, -248.2, new THREE.MeshStandardMaterial({ color: 0xc8cfd6, metalness: 0.55, roughness: 0.28 }));
  addBox(1.5, 2.0, 0.7, -4.6, 0.24, -245.5, woodMat);
  addPointLamp(0, 3.3, -246, 0xffebd2, 9, 18);
  // Ornamental reflecting fountain in front courtyard
  addBox(3.4, 0.48, 2.2, 0, 0.22, -239.2, new THREE.MeshStandardMaterial({ color: 0x2f7d99, roughness: 0.15, metalness: 0.25 }));
  addSignBoard('GREENVIEW VILLA', 'PKR 1,200,000', '#182421', '#d9a441', 5.8, 1.15, -5.8, 2.5, -235.9);
  interactables.push({
    id: 'villa_deed',
    pos: new THREE.Vector3(-4.2, 0, -235.2),
    radius: 2.8,
    actionType: 'shop',
    panel: 'property_villa',
    prompt: { id: 'villa_deed', label: 'Greenview Villa', sublabel: 'Final Stage 12 Residence', kind: 'shop' },
  });
  interactables.push({
    id: 'sleep_villa',
    pos: new THREE.Vector3(0, 0.22, -246.2),
    radius: 2.4,
    actionType: 'sleep',
    prompt: { id: 'sleep_villa', label: 'Rest in Villa', sublabel: 'Restore full energy', kind: 'sleep' },
  });
  interactables.push({
    id: 'villa_kitchen',
    pos: new THREE.Vector3(3.4, 0.22, -245.5),
    radius: 2.2,
    actionType: 'life',
    lifeAction: 'home_meal',
    prompt: { id: 'villa_kitchen', label: 'Villa Modern Kitchen', sublabel: 'Fresh family meal (+Food, +Mood)', kind: 'life' },
  });
  interactables.push({
    id: 'villa_wardrobe',
    pos: new THREE.Vector3(-3.8, 0.22, -245.5),
    radius: 2.2,
    actionType: 'wardrobe',
    prompt: { id: 'villa_wardrobe', label: 'Villa Wardrobe', sublabel: 'Change executive suits', kind: 'wardrobe' },
  });
  interactables.push({
    id: 'villa_fountain',
    pos: new THREE.Vector3(0, 0.22, -237.4),
    radius: 2.4,
    actionType: 'life',
    lifeAction: 'villa_fountain',
    prompt: { id: 'villa_fountain', label: 'Courtyard Fountain', sublabel: 'Relax & cool off (+Mood, +Fresh)', kind: 'life' },
  });
  markers.push({ x: 0, z: -244, label: 'Villa', kind: 'home' });

  // Extra city background buildings, Central Clock Tower Park & Entrance Fuel Station
  // City Entrance Petrol Pump (PSO-style) at (-18, 0, -116)
  addBox(12, 0.14, 8, -18, 0, -116, concMat, false, false, true);
  addBox(0.35, 4.2, 0.35, -22.5, 0, -118.5, darkMetal);
  addBox(0.35, 4.2, 0.35, -13.5, 0, -118.5, darkMetal);
  addBox(12.6, 0.45, 7.6, -18, 4.2, -116, new THREE.MeshStandardMaterial({ color: 0x1e6b43, roughness: 0.45 }), false);
  addBox(0.8, 1.4, 0.6, -19.5, 0.14, -116, new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.4 }));
  addBox(0.8, 1.4, 0.6, -16.5, 0.14, -116, new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.4 }));
  addSignBoard('GT FUEL STATION', 'PETROL · JUICE · SNACKS', '#135733', '#ffd24d', 8.0, 1.2, -18, 5.0, -112.1);
  interactables.push({
    id: 'shop_fuel_city',
    pos: new THREE.Vector3(-18, 0, -113.5),
    radius: 3.4,
    actionType: 'shop',
    panel: 'fuel',
    prompt: { id: 'shop_fuel_city', label: 'GT Fuel & Mart', sublabel: 'Petrol refresh, juice & snacks', kind: 'shop' },
  });

  // City Central Clock Tower Park (Ghanta Ghar) off traffic at (14, 0, -190)
  const parkLawn = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 16),
    new THREE.MeshStandardMaterial({ color: 0x3f6e33, roughness: 1.0, metalness: 0, envMapIntensity: 0 })
  );
  parkLawn.rotation.x = -Math.PI / 2;
  parkLawn.position.set(14, 0.086, -190);
  group.add(parkLawn);
  const parkTree = createTree('neem', 1.15);
  parkTree.position.set(10.6, 0, -184.0);
  group.add(parkTree);
  const parkBench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.46, 0.65), woodMat);
  parkBench.position.set(11.6, 0.28, -186.2);
  parkBench.castShadow = true;
  group.add(parkBench);
  colliders.push({ minX: 10.5, maxX: 12.7, minY: 0, maxY: 0.65, minZ: -186.55, maxZ: -185.85, active: true });
  addBox(2.4, 9.5, 2.4, 14, 0, -190, brickMat, true);
  addBox(2.8, 1.6, 2.8, 14, 9.5, -190, creamWall, false);
  const towerSpire = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e5c3a, roughness: 0.45, envMapIntensity: 0.15 })
  );
  towerSpire.position.set(14, 12.7, -190);
  group.add(towerSpire);
  // Active Fresh Juice Stall inside Clock Tower Park
  addBox(2.4, 1.0, 1.2, 18.2, 0.09, -186.2, woodMat);
  addBox(2.8, 0.16, 1.6, 18.2, 2.25, -186.2, awningGreen, false);
  interactables.push({
    id: 'life_park_chill',
    pos: new THREE.Vector3(12.2, 0, -185.2),
    radius: 3.0,
    actionType: 'life',
    lifeAction: 'relax_park',
    prompt: { id: 'life_park_chill', label: 'Sit Under Park Tree', sublabel: 'City breeze by Clock Tower (+Mood, +Energy)', kind: 'life' },
  });
  interactables.push({
    id: 'life_park_juice',
    pos: new THREE.Vector3(18.2, 0, -184.6),
    radius: 2.5,
    actionType: 'life',
    lifeAction: 'park_juice',
    prompt: { id: 'life_park_juice', label: 'Park Juice Stall', sublabel: 'PKR 180 · Fresh mango juice', kind: 'life' },
  });
  markers.push({ x: 14, z: -190, label: 'Clock Tower', kind: 'home' });

  // ======== ACTIVE CITY REAL-LIFE BUILDINGS (ZERO dead showpieces along West & East avenues!) ========
  // Helper for tall active city storefront blocks with awning, lit front, sign & walkway apron
  const addActiveCityBlock = (
    bx: number,
    bz: number,
    bw: number,
    bh: number,
    bd: number,
    faceDir: 'east' | 'west',
    awningColor: number,
    signTitle: string,
    signSub: string,
    signBg: string,
    signFg: string
  ) => {
    addBox(bw, bh, bd, bx, 0, bz, winFacadeMat, true, true, true);
    addBox(bw + 0.4, 0.45, bd + 0.4, bx, bh, bz, concMat, false);
    const faceX = faceDir === 'east' ? bx + bw / 2 : bx - bw / 2;
    const outDir = faceDir === 'east' ? 1 : -1;
    const rotY = faceDir === 'east' ? Math.PI / 2 : -Math.PI / 2;
    // Paved storefront sidewalk apron
    addBox(3.4, 0.12, bd + 0.6, faceX + outDir * 1.7, 0, bz, tileMat, false, false, true);
    // Bright storefront awning & glass doorway visual
    addBox(1.8, 0.22, bd - 2.2, faceX + outDir * 0.9, 3.3, bz, new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.55 }), false);
    addBox(0.18, 2.7, 3.2, faceX + outDir * 0.05, 0.12, bz, glassMat, false);
    // High-contrast Pakistani storefront board
    addSignBoard(signTitle, signSub, signBg, signFg, 8.2, 1.45, faceX + outDir * 0.28, 4.45, bz, rotY);
  };

  // 1) CITY SUPERMARKET / UTILITY STORE (-58, -144) — Buy daily groceries, milk, eggs, sabzi, snacks & sell!
  addActiveCityBlock(-58, -144, 14, 13, 14, 'east', 0x1f6b43, 'CITY SUPERMARKET', 'GROCERIES · DAIRY · SNACKS', '#124a2e', '#ffd97d');
  addBox(0.8, 0.95, 2.2, -49.6, 0.12, -147.8, new THREE.MeshStandardMaterial({ color: 0xf0a824, roughness: 0.65 }));
  addBox(0.8, 0.95, 2.2, -49.6, 0.12, -140.2, new THREE.MeshStandardMaterial({ color: 0x3f8f3b, roughness: 0.78 }));
  interactables.push({
    id: 'shop_supermarket_city',
    pos: new THREE.Vector3(-48.6, 0, -144),
    radius: 3.4,
    actionType: 'shop',
    panel: 'supermarket',
    prompt: { id: 'shop_supermarket_city', label: 'City Supermarket', sublabel: 'Groceries, milk, eggs & snacks', kind: 'shop' },
  });
  markers.push({ x: -50, z: -144, label: 'Mart', kind: 'shop' });

  // 2) CITY HOSPITAL & PHARMACY (62, -144) — Instant doctor checkup + tonic & soap + Pharmacist Job
  addActiveCityBlock(62, -144, 14, 15, 14, 'west', 0xd64545, 'CITY HOSPITAL', 'CLINIC · PHARMACY · TONIC', '#851e1e', '#ffffff');
  addBox(0.35, 1.8, 0.55, 54.6, 5.8, -144, new THREE.MeshBasicMaterial({ color: 0xe84848 }), false);
  addBox(0.35, 0.55, 1.8, 54.6, 6.42, -144, new THREE.MeshBasicMaterial({ color: 0xe84848 }), false);
  interactables.push({
    id: 'shop_hospital_city',
    pos: new THREE.Vector3(52.6, 0, -144),
    radius: 3.2,
    actionType: 'shop',
    panel: 'medical',
    prompt: { id: 'shop_hospital_city', label: 'City Hospital & Clinic', sublabel: 'Checkup PKR 350 · Tonic & soap', kind: 'shop' },
  });
  interactables.push({
    id: 'job_city_pharmacist',
    pos: new THREE.Vector3(52.6, 0, -148.2),
    radius: 2.6,
    actionType: 'job',
    jobId: 'city_pharmacist',
    prompt: { id: 'job_city_pharmacist', label: 'Work: Pharmacy Staff', sublabel: 'PKR 7,200 · Hospital duty', kind: 'job' },
  });
  markers.push({ x: 54, z: -144, label: 'Hospital', kind: 'shop' });

  // 3) CITY BAKERY & CHAI CAFE (-58, -186) — Samosa, Cake Rusk, Roll Paratha, Pastry + Hangout!
  addActiveCityBlock(-58, -186, 13, 18, 14, 'east', 0xd98a2b, 'CITY BAKERY & CAFE', 'SAMOSA · ROLL · CAKE RUSK · CHAI', '#5c3114', '#ffe09c');
  addBox(1.1, 0.78, 1.1, -49.2, 0.12, -182.2, woodMat);
  addBox(1.1, 0.78, 1.1, -49.2, 0.12, -189.8, woodMat);
  interactables.push({
    id: 'shop_bakery_city',
    pos: new THREE.Vector3(-48.6, 0, -186),
    radius: 3.2,
    actionType: 'shop',
    panel: 'bakery',
    prompt: { id: 'shop_bakery_city', label: 'City Bakery & Cafe', sublabel: 'Samosa, rolls, pastry & chai', kind: 'shop' },
  });
  interactables.push({
    id: 'life_bakery_hangout',
    pos: new THREE.Vector3(-48.6, 0, -181.6),
    radius: 2.6,
    actionType: 'life',
    lifeAction: 'chai_hangout',
    prompt: { id: 'life_bakery_hangout', label: 'Cafe Gup-Shup', sublabel: 'Relax with friends (+Mood, +Energy)', kind: 'life' },
  });
  markers.push({ x: -50, z: -186, label: 'Bakery', kind: 'shop' });

  // 4) CITY BANK & ATM (62, -186) — Save/withdraw cash + Bank Officer Job
  addActiveCityBlock(62, -186, 14, 12, 15, 'west', 0x1a4f7a, 'CITY BANK & ATM', 'DEPOSIT · WITHDRAW · SAVINGS', '#0f2d47', '#ffd24d');
  addBox(0.55, 1.85, 1.0, 54.4, 0.12, -189.6, new THREE.MeshStandardMaterial({ color: 0x1b6ca8, roughness: 0.35, metalness: 0.35 }));
  interactables.push({
    id: 'shop_bank_city',
    pos: new THREE.Vector3(52.6, 0, -186),
    radius: 3.2,
    actionType: 'shop',
    panel: 'bank',
    prompt: { id: 'shop_bank_city', label: 'City Bank & ATM', sublabel: 'Save cash & check daily bills', kind: 'shop' },
  });
  interactables.push({
    id: 'job_city_banker',
    pos: new THREE.Vector3(52.6, 0, -190.4),
    radius: 2.6,
    actionType: 'job',
    jobId: 'city_banker',
    prompt: { id: 'job_city_banker', label: 'Work: Bank Officer', sublabel: 'PKR 9,800 · Cash & ATMs', kind: 'job' },
  });
  markers.push({ x: 54, z: -186, label: 'Bank', kind: 'shop' });

  // 5) CITY BARBER & SALON (-58, -226) — Haircut & grooming for full Freshness & Mood
  addActiveCityBlock(-58, -226, 13, 14, 14, 'east', 0x2a6a8a, 'GENTS SALON & BARBER', 'HAIRCUT · SHAVE · PKR 250', '#16384a', '#a3e4ff');
  interactables.push({
    id: 'life_salon_city',
    pos: new THREE.Vector3(-48.6, 0, -226),
    radius: 3.2,
    actionType: 'life',
    lifeAction: 'salon_groom',
    prompt: { id: 'life_salon_city', label: 'Barber & Salon', sublabel: 'PKR 250 · Fresh cut (+Full Fresh, +Mood)', kind: 'life' },
  });
  markers.push({ x: -50, z: -226, label: 'Salon', kind: 'home' });

  // 6) CITY GYM & FITNESS (62, -226) — Real-life workout routine + Gym Trainer Job
  addActiveCityBlock(62, -226, 14, 16, 14, 'west', 0xb85b1d, 'FITNESS GYM CLUB', 'WORKOUT · PKR 300 · HEALTH', '#3a1d0b', '#ffd07d');
  interactables.push({
    id: 'life_gym_city',
    pos: new THREE.Vector3(52.6, 0, -226),
    radius: 3.2,
    actionType: 'life',
    lifeAction: 'gym_workout',
    prompt: { id: 'life_gym_city', label: 'City Fitness Gym', sublabel: 'PKR 300 · Workout (+Mood, +Fresh)', kind: 'life' },
  });
  interactables.push({
    id: 'job_city_gym_trainer',
    pos: new THREE.Vector3(52.6, 0, -230.4),
    radius: 2.6,
    actionType: 'job',
    jobId: 'city_gym_trainer',
    prompt: { id: 'job_city_gym_trainer', label: 'Work: Gym Trainer', sublabel: 'PKR 6,800 · Coach members', kind: 'job' },
  });
  markers.push({ x: 54, z: -226, label: 'Gym', kind: 'home' });

  // 7) CITY JAMIA MASJID (-28, -264) — Grand Pakistani city mosque with green dome & twin minarets
  addBox(15, 5.2, 10.5, -28, 0, -264, creamWall, true);
  addBox(15.6, 0.35, 11.1, -28, 5.2, -264, new THREE.MeshStandardMaterial({ color: 0x1e6b43, roughness: 0.5 }), false);
  const cityDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x1f7a48, roughness: 0.35 })
  );
  cityDome.position.set(-28, 5.55, -264);
  group.add(cityDome);
  [[-34.6, -259.6], [-21.4, -259.6]].forEach(([mx, mz]) => {
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 11.5, 10), creamWall);
    minaret.position.set(mx, 5.75, mz);
    group.add(minaret);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.8, 10), new THREE.MeshStandardMaterial({ color: 0x1f7a48, roughness: 0.35 }));
    cap.position.set(mx, 12.2, mz);
    group.add(cap);
  });
  addBox(2.4, 2.8, 0.2, -28, 0, -258.7, woodMat, false);
  addSignBoard('CITY JAMIA MASJID', 'NAMAZ · DUA · WUZU', '#134d30', '#ffe49e', 7.4, 1.25, -28, 4.15, -258.4);
  interactables.push({
    id: 'life_city_masjid',
    pos: new THREE.Vector3(-28, 0, -256.2),
    radius: 3.0,
    actionType: 'life',
    lifeAction: 'pray',
    prompt: { id: 'life_city_masjid', label: 'City Jamia Masjid', sublabel: 'Pray Namaz & Dua (+Mood, +Fresh)', kind: 'life' },
  });
  interactables.push({
    id: 'life_city_wuzu',
    pos: new THREE.Vector3(-23.2, 0, -256.2),
    radius: 2.3,
    actionType: 'life',
    lifeAction: 'wuzu_fresh',
    prompt: { id: 'life_city_wuzu', label: 'Pani & Wuzu', sublabel: 'Drink cool water & fresh-up (+Pani, +Fresh)', kind: 'life' },
  });
  markers.push({ x: -28, z: -260, label: 'Masjid', kind: 'home' });

  // 8) SHEHR HEIGHTS PLAZA (28, -264) — Signed northern skyline tower
  addBox(16, 14, 11, 28, 0, -264, winFacadeMat, true, true, true);
  addBox(16.4, 0.45, 11.4, 28, 14, -264, concMat, false);
  addSignBoard('SHEHR HEIGHTS', 'CITY COMMERCIAL TOWER', '#1a2738', '#e5b852', 8.4, 1.4, 28, 4.6, -258.2);

  // ================= NATURAL PERIMETER TREES (Neem & Date Palms) =================
  const treeCoords: [number, number, 'neem' | 'palm', number][] = [
    [-26, 36, 'neem', 1.05], [-10, 38, 'neem', 0.92], [-4, 48, 'palm', 1.05],
    [8, 48, 'palm', 0.95], [26, 26, 'neem', 1.0], [32, 6, 'neem', 1.15],
    [-26, -8, 'neem', 1.08], [-12, -16, 'palm', 1.1], [18, -18, 'neem', 1.0],
    [-16, -42, 'neem', 1.05], [16, -46, 'palm', 1.08], [-18, -68, 'palm', 0.98],
    [18, -74, 'neem', 1.1], [-16, -96, 'neem', 1.0], [16, -100, 'palm', 1.05],
    [-64, 18, 'neem', 1.2], [-66, 38, 'neem', 1.15], [58, 14, 'neem', 1.15],
    [58, 36, 'palm', 1.1], [-58, -16, 'neem', 1.12], [58, -22, 'neem', 1.1],
    [-10, -236, 'palm', 0.95], [10, -236, 'palm', 0.95],
    [-38, -242, 'neem', 1.0], [38, -242, 'neem', 1.0],
    [-58, -138, 'neem', 1.1], [62, -162, 'neem', 1.1],
  ];
  treeCoords.forEach(([tx, tz, kind, sc]) => {
    const t = createTree(kind, sc);
    t.position.set(tx, 0, tz);
    group.add(t);
    colliders.push({ minX: tx - 0.55, maxX: tx + 0.55, minY: 0, maxY: 5, minZ: tz - 0.55, maxZ: tz + 0.55, active: true });
  });

  // Job stations (physical pickup & dropoff waypoints for ALL Village & City jobs, incl. round-trip Taxi!)
  const jobStations: Record<JobId, JobStationSet> = {
    construction: {
      pickups: [new THREE.Vector3(33.5, 0, 22.8)],
      dropoffs: [
        new THREE.Vector3(39.0, 0, 15.2),
        new THREE.Vector3(42.0, 0, 15.2),
        new THREE.Vector3(45.0, 0, 15.2),
      ],
    },
    village_electrician: {
      pickups: [
        new THREE.Vector3(-8.2, 0, 23.6),
        new THREE.Vector3(-12.0, 0, 38.0),
        new THREE.Vector3(12.0, 0, 48.0),
      ],
      dropoffs: [
        new THREE.Vector3(-6.8, 0, 40.6),
        new THREE.Vector3(-38.0, 0, 26.0),
        new THREE.Vector3(-9.4, 0, 57.6),
      ],
    },
    village_mechanic: {
      pickups: [
        new THREE.Vector3(36.2, 0, 34.4),
        new THREE.Vector3(18.0, 0, 35.0),
        new THREE.Vector3(10.0, 0, 2.0),
      ],
      dropoffs: [
        new THREE.Vector3(38.0, 0, 36.2),
        new THREE.Vector3(39.5, 0, 34.2),
        new THREE.Vector3(40.5, 0, 36.0),
      ],
    },
    village_taxi: {
      // Trip 1: Local Village -> Khet/Mandi | Trip 2: Roadside Village Chowk -> City Bus Stand | Trip 3: City Mandi -> Village Masjid (return!)
      pickups: [
        new THREE.Vector3(5.2, 0, 3.2),
        new THREE.Vector3(5.2, 0, 24.0),
        new THREE.Vector3(-9.5, 0, -128.0),
      ],
      dropoffs: [
        new THREE.Vector3(-34.0, 0, 32.0),
        new THREE.Vector3(5.8, 0, -124.0),
        new THREE.Vector3(-7.0, 0, 38.0),
      ],
    },
    factory_worker: {
      pickups: [
        new THREE.Vector3(33.8, 0, -187.4),
        new THREE.Vector3(33.8, 0, -192.6),
      ],
      dropoffs: [
        new THREE.Vector3(26.5, 0, -193.5),
        new THREE.Vector3(24.0, 0, -190.0),
      ],
    },
    restaurant_worker: {
      pickups: [new THREE.Vector3(27.2, 0, -148.0)],
      dropoffs: [
        new THREE.Vector3(22.2, 0, -144.4),
        new THREE.Vector3(22.2, 0, -149.6),
        new THREE.Vector3(25.6, 0, -144.4),
      ],
    },
    shop_employee: {
      pickups: [new THREE.Vector3(-26.0, 0, -220.6)],
      dropoffs: [
        new THREE.Vector3(-29.2, 0, -225.0),
        new THREE.Vector3(-26.0, 0, -226.4),
        new THREE.Vector3(-22.8, 0, -225.0),
      ],
    },
    office_assistant: {
      pickups: [new THREE.Vector3(-22.8, 0, -190.0)],
      dropoffs: [
        new THREE.Vector3(-28.0, 0, -187.2),
        new THREE.Vector3(-28.0, 0, -192.8),
        new THREE.Vector3(-29.0, 0, -190.0),
        new THREE.Vector3(-24.5, 0, -186.2),
      ],
    },
    city_pharmacist: {
      pickups: [
        new THREE.Vector3(52.6, 0, -148.2),
        new THREE.Vector3(52.6, 0, -144.0),
        new THREE.Vector3(52.6, 0, -148.2),
      ],
      dropoffs: [
        new THREE.Vector3(-19.5, 0, -146.5),
        new THREE.Vector3(-22.0, 0, -220.0),
        new THREE.Vector3(18.0, 0, -186.0),
      ],
    },
    city_banker: {
      pickups: [
        new THREE.Vector3(52.6, 0, -190.4),
        new THREE.Vector3(-22.8, 0, -190.0),
        new THREE.Vector3(52.6, 0, -186.0),
      ],
      dropoffs: [
        new THREE.Vector3(-48.6, 0, -144.0),
        new THREE.Vector3(52.6, 0, -186.0),
        new THREE.Vector3(24.0, 0, -218.0),
      ],
    },
    city_gym_trainer: {
      pickups: [
        new THREE.Vector3(52.6, 0, -230.4),
        new THREE.Vector3(52.6, 0, -226.0),
        new THREE.Vector3(14.0, 0, -186.0),
      ],
      dropoffs: [
        new THREE.Vector3(16.0, 0, -189.0),
        new THREE.Vector3(52.6, 0, -228.0),
        new THREE.Vector3(-48.6, 0, -186.0),
      ],
    },
    delivery_rider: {
      pickups: [new THREE.Vector3(16.2, 0, -144.2)],
      dropoffs: [
        new THREE.Vector3(-14.0, 0, -145.0),
        new THREE.Vector3(-17.0, 0, -190.0),
        new THREE.Vector3(18.0, 0, -216.0),
      ],
    },
    taxi_driver: {
      // Trip 1: City Taxi Stand -> City Bank | Trip 2: Clock Tower -> Village Bus Stand | Trip 3: Village Bus Stand -> Greenview Villa (return!)
      pickups: [
        new THREE.Vector3(3.2, 0, -126.0),
        new THREE.Vector3(6.2, 0, -186.0),
        new THREE.Vector3(-3.2, 0, 1.5),
      ],
      dropoffs: [
        new THREE.Vector3(49.5, 0, -186.0),
        new THREE.Vector3(5.8, 0, 1.5),
        new THREE.Vector3(-2.5, 0, -234.0),
      ],
    },
  };

  // ======== CITY WHOLESALE MANDI (Buy/Sell Trade Hub at -14, 0, -124) ========
  addBox(8.4, 0.16, 4.6, -14.5, 0, -124, tileMat, false, false, true);
  [[-18.3, -126.0], [-10.7, -126.0], [-18.3, -122.0], [-10.7, -122.0]].forEach(([px, pz]) =>
    addBox(0.22, 3.0, 0.22, px, 0, pz, darkMetal)
  );
  addBox(9.0, 0.22, 5.2, -14.5, 3.0, -124, awningGreen, false);
  addSignBoard('CITY WHOLESALE MANDI', 'BUY & SELL WHEAT · MILK · MANGOES', '#144d32', '#ffd97d', 6.4, 1.25, -14.5, 3.7, -121.4);
  // Crates of colorful produce on the mandi stall
  addBox(1.8, 0.85, 1.1, -16.8, 0.16, -124.2, woodMat);
  addBox(1.8, 0.85, 1.1, -12.2, 0.16, -124.2, woodMat);
  const mangoPileMat = new THREE.MeshStandardMaterial({ color: 0xf0a824, roughness: 0.65 });
  const orangePileMat = new THREE.MeshStandardMaterial({ color: 0xd9611e, roughness: 0.7 });
  const greenVegMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3b, roughness: 0.78 });
  addBox(1.2, 0.32, 0.72, -16.8, 1.01, -124.2, mangoPileMat, false);
  addBox(1.2, 0.32, 0.72, -12.2, 1.01, -124.2, greenVegMat, false);
  interactables.push({
    id: 'shop_mandi',
    pos: new THREE.Vector3(-14.5, 0, -122.2),
    radius: 3.6,
    actionType: 'shop',
    panel: 'mandi',
    prompt: { id: 'shop_mandi', label: 'Wholesale Mandi', sublabel: 'Sell farm goods for profit', kind: 'shop' },
  });
  markers.push({ x: -14.5, z: -124, label: 'Mandi', kind: 'shop' });

  // ======== LIVELY PAKISTANI STREET PROPS (Rerhi Fruit Cart & Festive Bunting Flags) ========
  // Wooden fruit handcart (Rerhi) right on the main village lane beside Kiryana Store
  const addRerhi = (rx: number, rz: number, rotY = 0) => {
    const cart = new THREE.Group();
    cart.position.set(rx, 0, rz);
    cart.rotation.y = rotY;
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 2.1), woodMat);
    bed.position.y = 0.78;
    cart.add(bed);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 2.18), new THREE.MeshStandardMaterial({ color: 0x1d5e3a, roughness: 0.7 }));
    rim.position.y = 0.92;
    cart.add(rim);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 0.75), mangoPileMat);
    p1.position.set(-0.26, 1.08, -0.45);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.26, 0.75), orangePileMat);
    p2.position.set(0.28, 1.06, 0.35);
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.65), greenVegMat);
    p3.position.set(-0.28, 1.06, 0.48);
    cart.add(p1, p2, p3);
    [[-0.68, -0.3], [0.68, -0.3]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 12), darkMetal);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.38, wz);
      cart.add(w);
    });
    group.add(cart);
    colliders.push({ minX: rx - 0.9, maxX: rx + 0.9, minY: 0, maxY: 1.3, minZ: rz - 1.2, maxZ: rz + 1.2, active: true });
  };
  addRerhi(9.6, 24.4, Math.PI * 0.48);
  addRerhi(-8.6, 24.4, -Math.PI * 0.42);
  addRerhi(-18.5, -138.0, 0.1);

  // Colorful Pakistani bunting flags strung across the village lane & city bazaar
  const flagColors = [0x1e7a48, 0xe8b931, 0xd63e2d, 0xf5f3ee, 0x2684b8];
  const addBunting = (zPos: number, yPos: number, span: number) => {
    const count = 12;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = -span / 2 + t * span;
      const sag = Math.sin(t * Math.PI) * 0.55;
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.26, 0.52, 3),
        new THREE.MeshBasicMaterial({ color: flagColors[i % flagColors.length] })
      );
      flag.rotation.z = Math.PI;
      flag.position.set(x, yPos - sag, zPos);
      group.add(flag);
    }
  };
  addBunting(25.0, 4.9, 14);
  addBunting(19.5, 4.8, 12);
  addBunting(-140.0, 5.4, 15);
  addBunting(-214.0, 5.2, 16);

  // ======== COLOR-CODED 3D GROUND INTERACTION PADS (Every Shop, Job, Door, Travel Spot!) ========
  interactables.forEach((pt) => {
    if (pt.actionType === 'door') return; // doors keep clean entrances with subtle threshold
    const color =
      pt.actionType === 'shop'
        ? 0x2ecc71 // bright emerald = Buy/Sell Shop / Showroom / Property
        : pt.actionType === 'job'
          ? 0xf2b705 // golden yellow = Optional Job Work Shift
          : pt.actionType === 'life'
            ? 0x4fd1c5 // calm teal = Real-life relax / pray / fresh / chill
            : pt.actionType === 'sleep' || pt.actionType === 'wardrobe'
              ? 0xf5f3ee // clean warm white = Home Rest / Wardrobe
              : 0x38bdf8; // sky blue = Bus/Van Travel

    const pad = new THREE.Group();
    pad.position.set(pt.pos.x, pt.pos.y + 0.105, pt.pos.z);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1.18, 22),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.006;
    pad.add(outerRing);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.88, 20),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    disc.rotation.x = -Math.PI / 2;
    pad.add(disc);

    // Subtle floating diamond above shop/job pad so players spot it across the street!
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88 })
    );
    marker.position.y = 2.0;
    pad.add(marker);

    group.add(pad);
  });

  // Glowing objective beacon for active job waypoint
  const targetBeacon = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf2b705,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.32, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.13;
  const col = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 6.5, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf2b705, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
  );
  col.position.y = 3.25;
  targetBeacon.add(ring, col);
  targetBeacon.visible = false;
  scene.add(targetBeacon);

  // Ground GPS route line segments (flat glowing ribbons laid cleanly above roads with polygonOffset!)
  const guidePathGroup = new THREE.Group();
  const guidePathSegments: THREE.Mesh[] = [];
  const segGeo = new THREE.PlaneGeometry(0.42, 1.55);
  segGeo.rotateX(-Math.PI / 2); // flat on ground, long edge along Z
  for (let si = 0; si < 48; si++) {
    const segMat = new THREE.MeshBasicMaterial({
      color: 0xffd24d,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const seg = new THREE.Mesh(segGeo, segMat);
    seg.visible = false;
    seg.renderOrder = 6;
    guidePathGroup.add(seg);
    guidePathSegments.push(seg);
  }
  scene.add(guidePathGroup);

  const trafficPaths: WorldData['trafficPaths'] = [
    { axis: 'z', coord: -2.8, min: -232, max: 52, dir: -1 },
    { axis: 'z', coord: 2.8, min: -232, max: 52, dir: 1 },
    { axis: 'x', coord: -131.6, min: -52, max: 52, dir: 1 },
    { axis: 'x', coord: -136.4, min: -52, max: 52, dir: -1 },
    { axis: 'x', coord: -170.0, min: -52, max: 52, dir: 1 },
  ];

  const npcWalkPaths: WorldData['npcWalkPaths'] = [
    {
      zone: 'village',
      points: [new THREE.Vector3(-12, 0, 26), new THREE.Vector3(12, 0, 26), new THREE.Vector3(12, 0, 32), new THREE.Vector3(-12, 0, 32)],
    },
    {
      zone: 'village',
      points: [new THREE.Vector3(-28, 0, 25), new THREE.Vector3(-8, 0, 25), new THREE.Vector3(-8, 0, 4)],
    },
    {
      zone: 'village',
      points: [new THREE.Vector3(8, 0, 24), new THREE.Vector3(32, 0, 24), new THREE.Vector3(32, 0, 32)],
    },
    {
      zone: 'city',
      points: [new THREE.Vector3(-10, 0, -138), new THREE.Vector3(-10, 0, -214)],
    },
    {
      zone: 'city',
      points: [new THREE.Vector3(10, 0, -138), new THREE.Vector3(10, 0, -214)],
    },
    {
      zone: 'city',
      points: [new THREE.Vector3(-26, 0, -166), new THREE.Vector3(24, 0, -166)],
    },
  ];

  return {
    colliders,
    floors,
    interiors,
    doors,
    interactables,
    jobStations,
    markers,
    nightLights,
    lampBulbs,
    animals,
    hens,
    farmPlotVisuals,
    buffaloStatusGem,
    hensStatusGem,
    trafficPaths,
    npcWalkPaths,
    showroomSpots,
    targetBeacon,
    guidePathGroup,
    guidePathSegments,
    villageHomeLv2,
    villageHomeLv3,
    wheatMesh,
    dispose: () => {
      scene.remove(group);
      scene.remove(targetBeacon);
      scene.remove(guidePathGroup);
      nightLights.forEach((l) => scene.remove(l));
    },
  };
}
