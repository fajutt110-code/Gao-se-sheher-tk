import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import { createHumanRig, createVehicleModel, HumanRig, VehicleModel } from './models';
import { clearSave, createInitialSave, hasSavedGame, loadSave, writeSave } from './save';
import { createTextureLibrary, TextureLibrary } from './textures';
import {
  ActiveJobState,
  BUS_FARE,
  BUSINESSES,
  BusinessId,
  CROP_DEFS,
  CropId,
  FOODS,
  HudSnapshot,
  InteractPrompt,
  JobId,
  JOBS,
  MinimapMarker,
  OUTFITS,
  OutfitId,
  PROPERTIES,
  SaveData,
  ShopPanelType,
  STAGES,
  TRADE_GOODS,
  TradeGoodId,
  VAN_FARE,
  VEHICLES,
  VehicleDef,
  VehicleType,
  VILLAGE_HOME_LEVELS,
  WeatherMode,
  ZoneId,
} from './types';
import { buildWorld, WorldData } from './worldBuilder';

// Pre-allocated math helpers (zero GC inside frame loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _skyDay = new THREE.Color(0x8ec3e6);
const _skySunset = new THREE.Color(0xe69f68);
const _skyNight = new THREE.Color(0x162133);
const _skyRain = new THREE.Color(0x637280);
const _fogColor = new THREE.Color();
const _sunColor = new THREE.Color();
const _sunDay = new THREE.Color(0xfff1d6);
const _sunSunset = new THREE.Color(0xff9b54);
const _sunNight = new THREE.Color(0x5b7ab8);

interface OwnedVehicleEntity {
  def: VehicleDef;
  model: VehicleModel;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  steer: number;
}

interface TrafficEntity {
  model: VehicleModel;
  axis: 'x' | 'z';
  coord: number;
  min: number;
  max: number;
  dir: 1 | -1;
  pos: number;
  speed: number;
}

interface NpcEntity {
  rig: HumanRig;
  points: THREE.Vector3[];
  idx: number;
  forward: boolean;
  speed: number;
  x: number;
  z: number;
  yaw: number;
}

export class GameEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: TextureLibrary;
  private world: WorldData;
  private audio = new GameAudio();
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private rainPoints: THREE.Points;

  private playerRig: HumanRig;
  private taxiPassengerRig: HumanRig;
  private playerX = -12;
  private playerY = 0;
  private playerZ = 28;
  private playerVy = 0;
  private playerYaw = Math.PI * 0.72;
  private playerSpeed = 0;
  private isGrounded = true;

  // Third-person camera orbit (locked pitch, silky-smooth damped yaw)
  private camYaw = Math.PI;
  private targetCamYaw = Math.PI;
  private readonly camPitch = 0.28;
  private camDist = 6.4;
  private curCamDist = 6.4;
  private cameraModeIdx = 0;
  private readonly camDistances = [6.4, 8.6, 4.6];
  private camFocusY = 1.45;
  private lastOrbitTime = -10;
  private camInitialized = false;

  // Control inputs
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private mobileRun = false;
  private mobileGas = 0; // -1..1
  private mobileSteer = 0; // -1..1

  // State — start immediately playable in 16:9 fullscreen landscape
  private started = true;
  private hasSave = false;
  private saveData: SaveData;
  private activeJob: ActiveJobState | null = null;
  private trackedGoal: { x: number; z: number; label: string } | null = null;
  private activeVehicle: OwnedVehicleEntity | null = null;
  private ownedVehicles = new Map<VehicleType, OwnedVehicleEntity>();
  private traffic: TrafficEntity[] = [];
  private npcs: NpcEntity[] = [];
  private stationaryNpcs: { x: number; y: number; z: number; role: string }[] = [];
  private nearestNpcLabel: string | null = null;
  private chatSeq = 0;
  private openPanel: ShopPanelType = null;
  private activePlotIndex: number | null = null;
  private nearestInteract: InteractPrompt | null = null;
  private nearestInteractIdx = -1;
  private nearestVehicle: OwnedVehicleEntity | null = null;
  private toast: { id: number; text: string; tone: 'neutral' | 'gain' | 'warn'; timer: number } | null = null;
  private toastSeq = 0;
  private trafficHornCooldown = 0;

  // Real human life states (sleep/wake sequence, eating/drinking gesture, fatigue warnings)
  private sleepPhase: 'none' | 'closing' | 'asleep' | 'waking' = 'none';
  private sleepTimer = 0;
  private sleepFade = 0;
  private sleepText: string | null = null;
  private actionAnim: 'none' | 'eat' | 'drink' = 'none';
  private actionAnimTimer = 0;
  private lowNeedCooldown = 6;
  private tiredSprintWarnCooldown = 0;

  // Loop
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private snapTimer = 0;
  private disposed = false;

  private resizeObserver: ResizeObserver;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(container: HTMLElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.hasSave = hasSavedGame();
    this.saveData = loadSave() ?? createInitialSave();

    // Detect software WebGL strictly from GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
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

    // Prioritize silky-smooth FPS on mobile (cap pixel ratio, disable heavy real-time shadow map, rely on clean contact shadows)
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.shadowMap.enabled = false;
    this.renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
    };
    this.onContextRestoredBound = () => {
      this.renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8ec3e6);
    this.scene.fog = new THREE.FogExp2(0x8ec3e6, 0.0068);

    // Soft procedural environment map so vehicles/chrome gleam softly without casting bright glare on ground
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.24;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.2,
      460
    );

    // Balanced warm/cool outdoor rig
    this.hemiLight = new THREE.HemisphereLight(0xb5d9f5, 0x8a6f4b, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    this.sunLight.position.set(45, 72, 42);
    this.sunLight.castShadow = false;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x8eb3d9, 0.35);
    this.fillLight.position.set(-40, 26, -35);
    this.scene.add(this.fillLight);

    // Textures & World
    this.textures = createTextureLibrary(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildWorld(this.scene, this.textures);

    // Rain particle system (toggled for monsoon rain weather)
    this.rainPoints = this.createRainSystem();
    this.scene.add(this.rainPoints);

    // Player articulated human rig
    this.playerRig = createHumanRig(this.textures, this.saveData.currentOutfit);
    this.scene.add(this.playerRig.root);

    // Visible waiting NPC passenger for Village & City Taxi / Sawari jobs
    this.taxiPassengerRig = createHumanRig(this.textures, 'cotton_clean', { skinColor: 0xc29268 });
    this.taxiPassengerRig.root.visible = false;
    this.scene.add(this.taxiPassengerRig.root);
    this.applyLoadedPosition();

    // Restore owned vehicles into world
    this.syncOwnedVehicles();

    // Ambient NPC villagers & city citizens
    this.spawnNpcs();

    // Moving traffic along GT Road & City avenues
    this.spawnTraffic();

    // Pre-warm shaders once on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Keyboard listeners
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    // Responsive resize
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastTime = performance.now();
    this.emitSnapshot();
    this.startLoop();
  }

  private createRainSystem(): THREE.Points {
    const count = 420;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = Math.random() * 20;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xc8d8e6, size: 0.14, transparent: true, opacity: 0.58 });
    const pts = new THREE.Points(geo, mat);
    pts.visible = false;
    pts.frustumCulled = false;
    return pts;
  }

  private applyLoadedPosition(): void {
    this.playerX = this.saveData.playerX;
    this.playerY = this.saveData.playerY;
    this.playerZ = this.saveData.playerZ;
    this.playerYaw = this.saveData.playerYaw;
    // Place camera cleanly behind the player's back (+PI offset since face is +Z)
    this.camYaw = this.playerYaw + Math.PI;
    this.targetCamYaw = this.camYaw;
    this.curCamDist = this.getInsideBuilding() ? 2.65 : this.camDist;
    this.camFocusY = this.playerY + 1.45;
    this.camInitialized = false;
    this.playerRig.applyOutfit(this.saveData.currentOutfit);
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.syncVillageHomeVisual();
  }

  private syncVillageHomeVisual(): void {
    const lv = this.saveData.villageHomeLevel ?? 1;
    this.world.villageHomeLv2.visible = lv >= 2;
    this.world.villageHomeLv3.visible = lv >= 3;
    const tank = this.world.villageHomeLv2.getObjectByName('village_water_tank');
    if (tank) {
      // Lift blue rooftop tank onto the 2nd-story Haveli roof when upgraded to Lv 3!
      tank.position.set(lv >= 3 ? -20.0 : -20.4, lv >= 3 ? 7.25 : 3.9, 16.5);
    }
    this.syncFarmAndAnimalVisuals();
  }

  private syncFarmAndAnimalVisuals(): void {
    // 6 Interactive Farm Plots
    this.saveData.farmPlots.forEach((plot, idx) => {
      const vis = this.world.farmPlotVisuals[idx];
      if (!vis) return;
      const soilMat = vis.soil.material as THREE.MeshStandardMaterial;
      const markerMat = vis.marker.material as THREE.MeshStandardMaterial;
      if (plot.stage === 'empty') {
        soilMat.color.setHex(0x7a5c3a);
        vis.cropGroup.visible = false;
        markerMat.color.setHex(0xcab48e);
        markerMat.emissive.setHex(0x221910);
      } else {
        const cdef = CROP_DEFS.find((c) => c.id === plot.crop) ?? CROP_DEFS[0];
        vis.cropGroup.visible = true;
        if (plot.stage === 'needs_water') {
          soilMat.color.setHex(0x8e6b43);
          markerMat.color.setHex(0x38bdf8);
          markerMat.emissive.setHex(0x0c4a6e);
          vis.plants.forEach((pm) => {
            pm.scale.set(0.55, 0.28, 0.55);
            (pm.material as THREE.MeshStandardMaterial).color.setHex(cdef.plantColor);
          });
        } else if (plot.stage === 'growing') {
          soilMat.color.setHex(0x3b2c1a); // dark watered wet soil
          markerMat.color.setHex(0xf2b705);
          markerMat.emissive.setHex(0x523b00);
          const scY = 0.35 + (plot.progress / 100) * 0.58;
          vis.plants.forEach((pm) => {
            pm.scale.set(0.85, scY, 0.85);
            (pm.material as THREE.MeshStandardMaterial).color.setHex(cdef.plantColor);
          });
        } else {
          // Ready to harvest!
          soilMat.color.setHex(0x4f3b24);
          markerMat.color.setHex(0x2ecc71);
          markerMat.emissive.setHex(0x0f5132);
          vis.plants.forEach((pm) => {
            pm.scale.set(1.08, 1.05, 1.08);
            (pm.material as THREE.MeshStandardMaterial).color.setHex(cdef.ripeColor);
          });
        }
      }
    });

    // Buffalo & Hen floating status gems
    const ac = this.saveData.animalCare;
    const bMat = this.world.buffaloStatusGem.material as THREE.MeshStandardMaterial;
    if (ac.buffaloProgress >= 100) {
      bMat.color.setHex(0x2ecc71);
      bMat.emissive.setHex(0x0f5132);
    } else if (ac.buffaloFed) {
      bMat.color.setHex(0xf2b705);
      bMat.emissive.setHex(0x523b00);
    } else {
      bMat.color.setHex(0x38bdf8);
      bMat.emissive.setHex(0x0c4a6e);
    }

    const hMat = this.world.hensStatusGem.material as THREE.MeshStandardMaterial;
    if (ac.hensProgress >= 100) {
      hMat.color.setHex(0x2ecc71);
      hMat.emissive.setHex(0x0f5132);
    } else if (ac.hensFed) {
      hMat.color.setHex(0xf2b705);
      hMat.emissive.setHex(0x523b00);
    } else {
      hMat.color.setHex(0x38bdf8);
      hMat.emissive.setHex(0x0c4a6e);
    }
  }

  private syncOwnedVehicles(): void {
    this.saveData.ownedVehicles.forEach((vType, idx) => {
      if (this.ownedVehicles.has(vType)) return;
      const def = VEHICLES.find((v) => v.id === vType);
      if (!def) return;
      const model = createVehicleModel(vType, this.textures);
      const savedPos = this.saveData.vehiclePositions[vType];
      const x = savedPos ? savedPos[0] : 16 + idx * 3.5;
      const y = savedPos ? savedPos[1] : 0.02;
      const z = savedPos ? savedPos[2] : -214;
      const yaw = savedPos ? savedPos[3] : Math.PI;
      model.group.position.set(x, y, z);
      model.group.rotation.y = yaw;
      this.scene.add(model.group);
      this.ownedVehicles.set(vType, { def, model, x, y, z, yaw, speed: 0, steer: 0 });
    });
  }

  private spawnNpcs(): void {
    const outfits: OutfitId[] = ['village_worn', 'cotton_clean', 'smart_casual', 'cotton_clean', 'village_worn', 'smart_casual'];
    const skins = [0xa87148, 0xb8845d, 0x99643f, 0xc18f68];
    this.world.npcWalkPaths.forEach((path, i) => {
      const rig = createHumanRig(this.textures, outfits[i % outfits.length], {
        skinColor: skins[i % skins.length],
      });
      const start = path.points[0];
      rig.root.position.set(start.x, 0, start.z);
      this.scene.add(rig.root);
      this.npcs.push({
        rig,
        points: path.points,
        idx: 1,
        forward: true,
        speed: path.zone === 'village' ? 1.55 + (i % 2) * 0.3 : 2.0 + (i % 2) * 0.35,
        x: start.x,
        z: start.z,
        yaw: 0,
      });
    });

    // Living stationary NPCs: sitting at Dhaba/Restaurant, working at Farm/Site/Factory, tending shops
    const stationarySpecs: { x: number; y: number; z: number; yaw: number; outfit: OutfitId; seated: boolean; working: boolean; role: string }[] = [
      { x: 14.6, y: 0.14, z: 36.8, yaw: Math.PI, outfit: 'village_worn', seated: true, working: false, role: 'Dost' },
      { x: 17.9, y: 0.14, z: 36.8, yaw: -Math.PI / 2, outfit: 'cotton_clean', seated: true, working: false, role: 'Chacha' },
      { x: 14.5, y: 0.14, z: 33.8, yaw: 0, outfit: 'cotton_clean', seated: false, working: true, role: 'Chai Wallah' },
      { x: 13.4, y: 0.02, z: 17.8, yaw: 0, outfit: 'cotton_clean', seated: false, working: false, role: 'Shopkeeper' },
      { x: 41.2, y: 0.18, z: 15.2, yaw: Math.PI, outfit: 'village_worn', seated: false, working: true, role: 'Mistri' },
      { x: -46.0, y: 0.0, z: 34.0, yaw: 0.5, outfit: 'village_worn', seated: false, working: true, role: 'Kisan' },
      { x: 22.2, y: 0.02, z: -146.5, yaw: 0, outfit: 'smart_casual', seated: true, working: false, role: 'Customer' },
      { x: 25.6, y: 0.02, z: -149.4, yaw: Math.PI, outfit: 'executive_suit', seated: true, working: false, role: 'Businessman' },
      { x: 28.8, y: 0.02, z: -148.0, yaw: -Math.PI / 2, outfit: 'smart_casual', seated: false, working: true, role: 'Chef' },
      { x: -26.0, y: 0.02, z: -226.8, yaw: 0, outfit: 'smart_casual', seated: false, working: false, role: 'Tailor' },
      { x: 35.0, y: 0.02, z: -189.0, yaw: -Math.PI / 2, outfit: 'village_worn', seated: false, working: true, role: 'Worker' },
      { x: -22.2, y: 0.02, z: -190.0, yaw: Math.PI / 2, outfit: 'executive_suit', seated: false, working: false, role: 'Receptionist' },
      { x: 40.0, y: 0.0, z: 34.4, yaw: Math.PI, outfit: 'village_worn', seated: false, working: true, role: 'Ustad Mechanic' },
      { x: 25.8, y: 0.0, z: -162.0, yaw: -Math.PI / 2, outfit: 'smart_casual', seated: false, working: true, role: 'Auto Mechanic' },
      { x: -6.8, y: 0.0, z: 41.8, yaw: Math.PI, outfit: 'cotton_clean', seated: false, working: false, role: 'Imam Sahab' },
      { x: -10.2, y: 0.14, z: 34.7, yaw: 0, outfit: 'cotton_clean', seated: true, working: false, role: 'Chacha' },
      { x: 28.0, y: 0.0, z: 54.5, yaw: Math.PI, outfit: 'cotton_clean', seated: false, working: false, role: 'Darzi' },
      { x: -42.0, y: 0.0, z: 50.8, yaw: 0, outfit: 'village_worn', seated: false, working: true, role: 'Sabzi Wala' },
      { x: -7.8, y: 0.0, z: 58.0, yaw: -Math.PI / 2, outfit: 'village_worn', seated: false, working: false, role: 'Villager' },
      { x: -16.2, y: 0.0, z: -115.0, yaw: 0, outfit: 'smart_casual', seated: false, working: true, role: 'Attendant' },
      { x: 16.2, y: 0.0, z: -187.5, yaw: Math.PI, outfit: 'executive_suit', seated: true, working: false, role: 'Citizen' },
      { x: -49.8, y: 0.12, z: -144.0, yaw: Math.PI / 2, outfit: 'smart_casual', seated: false, working: false, role: 'Store Manager' },
      { x: 53.8, y: 0.12, z: -144.0, yaw: -Math.PI / 2, outfit: 'cotton_clean', seated: false, working: false, role: 'Doctor' },
      { x: -49.8, y: 0.12, z: -186.0, yaw: Math.PI / 2, outfit: 'cotton_clean', seated: false, working: true, role: 'Baker' },
      { x: 53.8, y: 0.12, z: -186.0, yaw: -Math.PI / 2, outfit: 'executive_suit', seated: false, working: false, role: 'Bank Manager' },
      { x: -49.8, y: 0.12, z: -226.0, yaw: Math.PI / 2, outfit: 'smart_casual', seated: false, working: true, role: 'Barber' },
      { x: 53.8, y: 0.12, z: -226.0, yaw: -Math.PI / 2, outfit: 'smart_casual', seated: false, working: true, role: 'Gym Coach' },
      { x: -28.0, y: 0.0, z: -257.6, yaw: 0, outfit: 'cotton_clean', seated: false, working: false, role: 'Imam Sahab' },
    ];
    this.stationaryNpcs = stationarySpecs.map((s) => ({ x: s.x, y: s.y, z: s.z, role: s.role }));
    stationarySpecs.forEach((s, idx) => {
      const rig = createHumanRig(this.textures, s.outfit, { skinColor: skins[idx % skins.length] });
      rig.root.position.set(s.x, s.y, s.z);
      rig.root.rotation.y = s.yaw;
      rig.animate(0.016, 0, false, true, s.working, s.seated, idx);
      this.scene.add(rig.root);
    });
  }

  private spawnTraffic(): void {
    const types: VehicleType[] = ['rickshaw', 'car', 'taxi', 'motorcycle', 'rickshaw'];
    const paints = [0x1f6b43, 0xcfd6dc, 0xe0aa24, 0x9e2a2b, 0x2a5a7a];
    this.world.trafficPaths.forEach((tp, i) => {
      const type = types[i % types.length];
      const model = createVehicleModel(type, this.textures, paints[i % paints.length]);
      const startPos = tp.min + ((i * 55) % Math.max(40, tp.max - tp.min));
      const ent: TrafficEntity = {
        model,
        axis: tp.axis,
        coord: tp.coord,
        min: tp.min,
        max: tp.max,
        dir: tp.dir,
        pos: startPos,
        speed: type === 'rickshaw' ? 7.5 : type === 'motorcycle' ? 10.5 : 12.0,
      };
      this.positionTrafficEntity(ent);
      this.scene.add(model.group);
      this.traffic.push(ent);
    });
  }

  private positionTrafficEntity(t: TrafficEntity): void {
    if (t.axis === 'z') {
      t.model.group.position.set(t.coord, 0.04, t.pos);
      t.model.group.rotation.y = t.dir === 1 ? 0 : Math.PI;
    } else {
      t.model.group.position.set(t.pos, 0.04, t.coord);
      t.model.group.rotation.y = t.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    }
  }

  // ============== PUBLIC CONTROLS API ==============
  startGame(newGame: boolean): void {
    this.audio.unlock();
    if (newGame) {
      clearSave();
      this.saveData = createInitialSave();
      this.ownedVehicles.forEach((v) => this.scene.remove(v.model.group));
      this.ownedVehicles.clear();
      this.activeVehicle = null;
      this.activeJob = null;
      this.trackedGoal = null;
      this.applyLoadedPosition();
      this.syncOwnedVehicles();
      this.hasSave = false;
      this.showToast('Free roam! Relax, meet people, explore, or work whenever you want.', 'neutral');
    } else {
      this.showToast(`Welcome back · Day ${this.saveData.day} — enjoy your free life!`, 'neutral');
    }
    this.started = true;
    this.requestLandscapeFullscreen();
    this.emitSnapshot();
  }

  requestLandscapeFullscreen(): void {
    const lockOrient = () => {
      try {
        const orient = screen.orientation as unknown as { lock?: (mode: string) => Promise<void> };
        if (orient && typeof orient.lock === 'function') {
          orient.lock('landscape').catch(() => {});
        }
      } catch {
        // Unsupported browser (e.g. iOS Safari) stays seamlessly rotated via CSS landscape stage
      }
      window.setTimeout(() => this.handleResize(), 60);
    };

    try {
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      const fsActive = !!(document.fullscreenElement || (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement);
      if (!fsActive) {
        if (typeof el.requestFullscreen === 'function') {
          const maybePromise = el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.then(lockOrient).catch(lockOrient);
            return;
          }
        } else if (typeof el.webkitRequestFullscreen === 'function') {
          el.webkitRequestFullscreen();
        }
      }
      lockOrient();
    } catch {
      lockOrient();
    }
  }

  setJoystick(x: number, y: number): void {
    this.joyX = THREE.MathUtils.clamp(x, -1, 1);
    this.joyY = THREE.MathUtils.clamp(y, -1, 1);
  }

  setMobileRun(run: boolean): void {
    this.mobileRun = run;
  }

  setMobileDrive(gas: number, steer: number): void {
    this.mobileGas = THREE.MathUtils.clamp(gas, -1, 1);
    this.mobileSteer = THREE.MathUtils.clamp(steer, -1, 1);
  }

  orbitCamera(dx: number, _dy: number): void {
    if (!this.started || this.openPanel || this.sleepPhase !== 'none') return;
    // Ignore tiny accidental micro-jitters; gentle controlled drag sensitivity (extra calm inside rooms)
    if (Math.abs(dx) < 1.0) return;
    const clampedDx = THREE.MathUtils.clamp(dx, -18, 18);
    const inside = this.getInsideBuilding() !== null;
    const sens = inside ? 0.0018 : 0.0025;
    this.targetCamYaw -= clampedDx * sens;
    this.lastOrbitTime = this.elapsed;
  }

  cycleCamera(): void {
    this.cameraModeIdx = (this.cameraModeIdx + 1) % this.camDistances.length;
    this.camDist = this.camDistances[this.cameraModeIdx];
  }

  jump(): void {
    if (!this.started || this.openPanel || this.activeVehicle || this.sleepPhase !== 'none') return;
    if (this.saveData.energy < 10) {
      this.showToast('Bahut thak gaye ho! Pehle khana/pani lo ya so jao.', 'warn');
      return;
    }
    if (this.isGrounded) {
      this.playerVy = 6.9;
      this.isGrounded = false;
      this.saveData.energy = Math.max(0, this.saveData.energy - 1.5);
      this.saveData.thirst = Math.max(0, this.saveData.thirst - 1.2);
      this.audio.playAction();
    }
  }

  honk(): void {
    if (this.activeVehicle) {
      this.audio.playHorn();
    }
  }

  toggleMute(): void {
    this.audio.toggleMute();
    this.emitSnapshot();
  }

  closePanel(): void {
    this.openPanel = null;
    this.emitSnapshot();
  }

  toggleWeather(): void {
    const order: WeatherMode[] = ['clear', 'breeze', 'rain'];
    const next = order[(order.indexOf(this.saveData.weather) + 1) % order.length];
    this.saveData.weather = next;
    this.rainPoints.visible = next === 'rain';
    this.showToast(`Weather: ${next === 'clear' ? 'Sunny Clear' : next === 'breeze' ? 'Warm Breeze' : 'Light Monsoon Rain'}`, 'neutral');
    this.saveNow();
  }

  manualSave(): void {
    this.saveNow();
    this.showToast('Progress saved', 'gain');
    this.emitSnapshot();
  }

  toggleVehicle(): void {
    if (!this.started || this.openPanel || this.sleepPhase !== 'none') return;
    this.audio.unlock();
    if (this.activeVehicle) {
      // Exit vehicle cleanly without clipping into walls
      const v = this.activeVehicle;
      const candidates: [number, number][] = [
        [v.x + Math.cos(v.yaw) * -1.55, v.z - Math.sin(v.yaw) * -1.55],
        [v.x + Math.cos(v.yaw) * 1.55, v.z - Math.sin(v.yaw) * 1.55],
        [v.x - Math.sin(v.yaw) * 2.1, v.z - Math.cos(v.yaw) * 2.1],
      ];
      let chosenX = candidates[0][0];
      let chosenZ = candidates[0][1];
      for (const [cx, cz] of candidates) {
        const [rx, rz] = this.resolveCollisions(cx, cz, v.y, 0.36);
        if (Math.hypot(rx - cx, rz - cz) < 0.08) {
          chosenX = rx;
          chosenZ = rz;
          break;
        }
        chosenX = rx;
        chosenZ = rz;
      }
      this.playerX = chosenX;
      this.playerZ = chosenZ;
      this.playerY = this.getGroundHeight(chosenX, chosenZ, v.y);
      this.playerYaw = v.yaw;
      this.saveData.vehiclePositions[v.def.id] = [v.x, v.y, v.z, v.yaw];
      v.speed = 0;
      this.activeVehicle = null;
      this.audio.updateEngine(false, 0, true);
      this.saveNow();
      this.emitSnapshot();
      return;
    }
    if (this.nearestVehicle) {
      this.activeVehicle = this.nearestVehicle;
      this.audio.playAction();
      this.showToast(`Driving ${this.activeVehicle.def.name}`, 'neutral');
      this.emitSnapshot();
    }
  }

  interact(): void {
    if (!this.started || this.openPanel || this.sleepPhase !== 'none') return;
    this.audio.unlock();

    // Check active job pickup/dropoff first if close (wider radius for taxi & delivery from inside vehicle!)
    if (this.activeJob) {
      const def = JOBS.find((j) => j.id === this.activeJob!.jobId);
      const isVehicleJob = def?.mode === 'taxi' || def?.id === 'delivery_rider';
      const maxDist = isVehicleJob && this.activeVehicle ? 6.5 : def?.mode === 'taxi' ? 5.2 : 3.6;
      const dist = Math.hypot(this.playerX - this.activeJob.targetX, this.playerZ - this.activeJob.targetZ);
      if (dist < maxDist && Math.abs(this.playerY - this.activeJob.targetY) < 2.6) {
        this.advanceActiveJob();
        return;
      }
    }

    // While seated inside a vehicle, allow only active job pickup/delivery (for delivery/taxi)
    if (this.activeVehicle) {
      return;
    }

    if (this.nearestInteractIdx < 0) {
      if (this.nearestNpcLabel) {
        this.talkToNpc(this.nearestNpcLabel);
        return;
      }
      if (this.nearestVehicle) {
        this.toggleVehicle();
      }
      return;
    }

    const pt = this.world.interactables[this.nearestInteractIdx];
    if (pt.actionType === 'door' && pt.doorId) {
      const door = this.world.doors.find((d) => d.id === pt.doorId);
      if (!door) return;
      // Lock check for City Flat or Luxury Villa
      if (door.id === 'door_city_flat' && !this.saveData.rentedFlat && !this.saveData.ownedProperties.includes('city_flat')) {
        this.openPanel = 'property_flat';
        this.showToast('Rent or buy the City Flat first to move inside.', 'warn');
        this.emitSnapshot();
        return;
      }
      if (door.id === 'door_villa' && !this.saveData.ownedProperties.includes('luxury_villa')) {
        this.openPanel = 'property_villa';
        this.showToast('Purchase Greenview Villa (PKR 1,200,000) to enter.', 'warn');
        this.emitSnapshot();
        return;
      }
      door.open = !door.open;
      const openAngle = (door.pivot.userData.openAngle as number) || Math.PI * 0.52;
      door.targetAngle = door.open ? openAngle : 0;
      door.collider.active = !door.open;
      this.audio.playDoor();
      this.emitSnapshot();
    } else if (pt.actionType === 'sleep') {
      this.sleepNextDay();
    } else if (pt.actionType === 'wardrobe') {
      this.openPanel = 'wardrobe';
      this.emitSnapshot();
    } else if (pt.actionType === 'shop' && pt.panel) {
      this.openPanel = pt.panel;
      this.emitSnapshot();
    } else if (pt.actionType === 'farm_plot' && typeof pt.plotIndex === 'number') {
      this.interactFarmPlot(pt.plotIndex);
    } else if (pt.actionType === 'animal' && pt.animalAction) {
      this.performAnimalAction(pt.animalAction);
    } else if (pt.actionType === 'life' && pt.lifeAction) {
      this.performLifeAction(pt.lifeAction);
    } else if (pt.actionType === 'job' && pt.jobId) {
      this.startJob(pt.jobId);
    } else if (pt.actionType === 'bus_to_city') {
      this.travelByBus('city');
    } else if (pt.actionType === 'bus_to_village') {
      this.travelByBus('village');
    }
  }

  private interactFarmPlot(idx: number): void {
    const plot = this.saveData.farmPlots[idx];
    if (!plot) return;
    if (plot.stage === 'empty') {
      this.activePlotIndex = idx;
      this.openPanel = 'farm_plot';
      this.emitSnapshot();
      return;
    }
    if (plot.stage === 'needs_water') {
      plot.stage = 'growing';
      plot.progress = Math.max(12, plot.progress);
      this.saveData.mood = Math.min(100, this.saveData.mood + 6);
      this.saveData.energy = Math.max(4, this.saveData.energy - 4);
      this.saveData.thirst = Math.max(4, this.saveData.thirst - 3);
      this.syncFarmAndAnimalVisuals();
      this.audio.playAction();
      const cdef = CROP_DEFS.find((c) => c.id === plot.crop);
      this.showToast(`${cdef?.localName ?? 'Crop'} ko pani de diya! Growing...`, 'gain');
      this.saveNow();
      this.emitSnapshot();
      return;
    }
    if (plot.stage === 'growing') {
      const cdef = CROP_DEFS.find((c) => c.id === plot.crop);
      this.showToast(`${cdef?.localName ?? 'Crop'} growing (${Math.round(plot.progress)}%) — sleep speeds it up!`, 'neutral');
      return;
    }
    if (plot.stage === 'ready' && plot.crop) {
      const cdef = CROP_DEFS.find((c) => c.id === plot.crop)!;
      this.saveData.inventory[cdef.id] = (this.saveData.inventory[cdef.id] ?? 0) + cdef.yieldCount;
      this.saveData.mood = Math.min(100, this.saveData.mood + 14);
      this.saveData.energy = Math.max(4, this.saveData.energy - 6);
      this.saveData.thirst = Math.max(4, this.saveData.thirst - 5);
      this.saveData.hunger = Math.max(4, this.saveData.hunger - 3);
      plot.stage = 'empty';
      plot.crop = null;
      plot.progress = 0;
      this.syncFarmAndAnimalVisuals();
      this.audio.playCoin();
      this.showToast(`Harvested +${cdef.yieldCount} ${cdef.localName} (${cdef.name}) into your Bag!`, 'gain');
      this.updateProgression();
      this.saveNow();
      this.emitSnapshot();
    }
  }

  plantCrop(plotIndex: number, cropId: CropId): void {
    const plot = this.saveData.farmPlots[plotIndex];
    const cdef = CROP_DEFS.find((c) => c.id === cropId);
    if (!plot || !cdef) return;
    if (this.saveData.cash < cdef.seedCost) {
      this.showToast(`Need PKR ${cdef.seedCost} for ${cdef.localName} seeds.`, 'warn');
      return;
    }
    this.spendCash(cdef.seedCost);
    plot.stage = 'needs_water';
    plot.crop = cropId;
    plot.progress = 5;
    this.openPanel = null;
    this.activePlotIndex = null;
    this.syncFarmAndAnimalVisuals();
    this.audio.playCoin();
    this.showToast(`Planted ${cdef.localName}! Now give it water (Pani dein).`, 'gain');
    this.saveNow();
    this.emitSnapshot();
  }

  private performAnimalAction(action: 'feed_buffalo' | 'milk_buffalo' | 'feed_hens' | 'collect_eggs'): void {
    const ac = this.saveData.animalCare;
    if (action === 'feed_buffalo') {
      if (ac.buffaloFed && ac.buffaloProgress < 100) {
        this.showToast(`Bhains khana kha chuki — Milk ready at 100% (${Math.round(ac.buffaloProgress)}%)`, 'neutral');
        return;
      }
      if (ac.buffaloProgress >= 100) {
        this.showToast('Doodh tayar hai! Milking spot par jayein.', 'gain');
        return;
      }
      if (this.saveData.cash < 60) {
        this.showToast('Need PKR 60 for chara (fodder).', 'warn');
        return;
      }
      this.spendCash(60);
      ac.buffaloFed = true;
      ac.buffaloProgress = 12;
      this.saveData.mood = Math.min(100, this.saveData.mood + 10);
      this.syncFarmAndAnimalVisuals();
      this.audio.playAction();
      this.showToast('Bhains ko chara & pani diya! Doodh tayar ho raha hai.', 'gain');
    } else if (action === 'milk_buffalo') {
      if (ac.buffaloProgress < 100) {
        this.showToast(
          ac.buffaloFed ? `Abhi doodh ban raha hai (${Math.round(ac.buffaloProgress)}%)` : 'Pehle bhains ko chara & pani dein!',
          'warn'
        );
        return;
      }
      this.saveData.inventory.milk = (this.saveData.inventory.milk ?? 0) + 2;
      ac.buffaloFed = false;
      ac.buffaloProgress = 0;
      this.saveData.mood = Math.min(100, this.saveData.mood + 14);
      this.syncFarmAndAnimalVisuals();
      this.audio.playCoin();
      this.showToast('+2 Fresh Milk (Doodh) added to your Bag!', 'gain');
      this.updateProgression();
    } else if (action === 'feed_hens') {
      if (ac.hensFed && ac.hensProgress < 100) {
        this.showToast(`Murghian dana kha chuki — Eggs at ${Math.round(ac.hensProgress)}%`, 'neutral');
        return;
      }
      if (ac.hensProgress >= 100) {
        this.showToast('Desi anday tayar hain! Collect spot par jayein.', 'gain');
        return;
      }
      if (this.saveData.cash < 30) {
        this.showToast('Need PKR 30 for grain (dana).', 'warn');
        return;
      }
      this.spendCash(30);
      ac.hensFed = true;
      ac.hensProgress = 15;
      this.saveData.mood = Math.min(100, this.saveData.mood + 8);
      this.syncFarmAndAnimalVisuals();
      this.audio.playAction();
      this.showToast('Murghion ko dana & pani diya! Anday jaldi tayar honge.', 'gain');
    } else if (action === 'collect_eggs') {
      if (ac.hensProgress < 100) {
        this.showToast(
          ac.hensFed ? `Anday tayar ho rahe hain (${Math.round(ac.hensProgress)}%)` : 'Pehle murghion ko dana & pani dein!',
          'warn'
        );
        return;
      }
      this.saveData.inventory.eggs = (this.saveData.inventory.eggs ?? 0) + 3;
      ac.hensFed = false;
      ac.hensProgress = 0;
      this.saveData.mood = Math.min(100, this.saveData.mood + 12);
      this.syncFarmAndAnimalVisuals();
      this.audio.playCoin();
      this.showToast('+3 Desi Eggs (Anday) added to your Bag!', 'gain');
      this.updateProgression();
    }
    this.saveNow();
    this.emitSnapshot();
  }

  private performLifeAction(action: NonNullable<WorldData['interactables'][number]['lifeAction']>): void {
    switch (action) {
      case 'pray':
        this.saveData.mood = Math.min(100, this.saveData.mood + 35);
        this.saveData.freshness = Math.min(100, this.saveData.freshness + 20);
        this.saveData.energy = Math.min(100, this.saveData.energy + 18);
        this.audio.playCoin();
        this.showToast('Namaz & Dua done — dil ko bara sukoon mila (+Mood, +Fresh)', 'gain');
        break;
      case 'relax_chowk':
        this.saveData.mood = Math.min(100, this.saveData.mood + 22);
        this.saveData.energy = Math.min(100, this.saveData.energy + 22);
        this.audio.playAction();
        this.showToast('Neem ki chhaon mein araam kia (+Mood, +Energy)', 'gain');
        break;
      case 'relax_naher':
        this.saveData.mood = Math.min(100, this.saveData.mood + 30);
        this.saveData.energy = Math.min(100, this.saveData.energy + 26);
        this.saveData.thirst = Math.min(100, this.saveData.thirst + 45);
        this.saveData.freshness = Math.min(100, this.saveData.freshness + 14);
        this.triggerActionAnim('drink');
        this.showToast('Naher ka thanda pani aur hawa — bilkul fresh! (+Pani, +Mood)', 'gain');
        break;
      case 'relax_park':
        this.saveData.mood = Math.min(100, this.saveData.mood + 28);
        this.saveData.energy = Math.min(100, this.saveData.energy + 24);
        this.audio.playAction();
        this.showToast('Clock Tower Park mein sukoon se waqt guzara (+Mood, +Energy)', 'gain');
        break;
      case 'wuzu_fresh':
        this.saveData.freshness = 100;
        this.saveData.thirst = 100;
        this.saveData.mood = Math.min(100, this.saveData.mood + 18);
        this.saveData.energy = Math.min(100, this.saveData.energy + 18);
        this.triggerActionAnim('drink');
        this.showToast('Thanda pani piya aur wuzu kia! (+Full Pani, +Fresh)', 'gain');
        break;
      case 'home_meal':
        this.saveData.hunger = Math.min(100, this.saveData.hunger + 48);
        this.saveData.thirst = Math.min(100, this.saveData.thirst + 35);
        this.saveData.energy = Math.min(100, this.saveData.energy + 30);
        this.saveData.mood = Math.min(100, this.saveData.mood + 16);
        this.triggerActionAnim('eat');
        this.showToast('Ghar ki garam roti, daal aur thanda pani! (+Food, +Pani)', 'gain');
        break;
      case 'pick_mango':
        this.saveData.inventory.mangoes = (this.saveData.inventory.mangoes ?? 0) + 1;
        this.saveData.mood = Math.min(100, this.saveData.mood + 18);
        this.saveData.hunger = Math.min(100, this.saveData.hunger + 12);
        this.saveData.thirst = Math.min(100, this.saveData.thirst + 10);
        this.triggerActionAnim('eat');
        this.showToast('Taaza aam tora aur khaya! +1 Mango crate in bag', 'gain');
        break;
      case 'medical': {
        const isCityMed = this.playerZ < -105;
        const medCost = isCityMed ? 350 : 150;
        if (this.saveData.cash < medCost) {
          this.showToast(`Need PKR ${medCost} for checkup & tonic.`, 'warn');
          return;
        }
        this.spendCash(medCost);
        this.saveData.energy = 100;
        this.saveData.thirst = 100;
        this.saveData.hunger = Math.max(this.saveData.hunger, 65);
        this.saveData.freshness = 100;
        this.saveData.mood = Math.min(100, this.saveData.mood + 25);
        this.triggerActionAnim('drink');
        this.showToast(`${isCityMed ? 'City Hospital' : 'Village Clinic'} checkup & tonic done! (-PKR ${medCost})`, 'gain');
        break;
      }
      case 'park_juice':
        if (this.saveData.cash < 180) {
          this.showToast('Need PKR 180 for fresh mango juice.', 'warn');
          return;
        }
        this.spendCash(180);
        this.saveData.energy = Math.min(100, this.saveData.energy + 32);
        this.saveData.thirst = Math.min(100, this.saveData.thirst + 60);
        this.saveData.freshness = Math.min(100, this.saveData.freshness + 26);
        this.saveData.mood = Math.min(100, this.saveData.mood + 24);
        this.triggerActionAnim('drink');
        this.showToast('Thanda fresh mango juice piya! (+Pani, +Fresh · -PKR 180)', 'gain');
        break;
      case 'chai_hangout': {
        const banter = [
          'Doston ke saath gup-shup aur chai ka maza!',
          'Gaon ki sham aur doston ki mehfil — best life!',
          'Chacha keh rahay thay Shehr mein wholesale mandi ka rate tez hai.',
          'Kaam hota rahega bhai, pehlay araam se betho.',
        ];
        this.saveData.mood = Math.min(100, this.saveData.mood + 26);
        this.saveData.energy = Math.min(100, this.saveData.energy + 18);
        this.saveData.thirst = Math.min(100, this.saveData.thirst + 26);
        this.triggerActionAnim('drink');
        this.showToast(banter[this.chatSeq++ % banter.length], 'gain');
        break;
      }
      case 'home_fresh':
        this.saveData.freshness = 100;
        this.saveData.thirst = Math.min(100, this.saveData.thirst + 55);
        this.saveData.mood = Math.min(100, this.saveData.mood + 18);
        this.triggerActionAnim('drink');
        this.showToast('Thanda shower aur pani le kar bilkul fresh ho gaye!', 'gain');
        break;
      case 'salon_groom':
        if (this.saveData.cash < 250) {
          this.showToast('Need PKR 250 for city haircut & grooming.', 'warn');
          return;
        }
        this.spendCash(250);
        this.saveData.freshness = 100;
        this.saveData.mood = Math.min(100, this.saveData.mood + 30);
        this.audio.playCoin();
        this.showToast('Fresh haircut & shave — bilkul smart lag rahe ho! (-PKR 250)', 'gain');
        break;
      case 'gym_workout':
        if (this.saveData.cash < 300) {
          this.showToast('Need PKR 300 for city gym workout.', 'warn');
          return;
        }
        if (this.saveData.energy < 22 || this.saveData.thirst < 18) {
          this.showToast('Too tired or thirsty for gym — eat, drink water or rest first!', 'warn');
          return;
        }
        this.spendCash(300);
        this.saveData.energy = Math.max(8, this.saveData.energy - 16);
        this.saveData.thirst = Math.max(6, this.saveData.thirst - 24);
        this.saveData.hunger = Math.max(6, this.saveData.hunger - 12);
        this.saveData.mood = Math.min(100, this.saveData.mood + 40);
        this.saveData.freshness = Math.min(100, this.saveData.freshness + 35);
        this.audio.playCoin();
        this.showToast('Mast workout done! Ab thora pani pi lena (-PKR 300)', 'gain');
        break;
      case 'villa_fountain':
        this.saveData.mood = Math.min(100, this.saveData.mood + 30);
        this.saveData.energy = Math.min(100, this.saveData.energy + 25);
        this.saveData.thirst = Math.min(100, this.saveData.thirst + 45);
        this.saveData.freshness = Math.min(100, this.saveData.freshness + 25);
        this.triggerActionAnim('drink');
        this.showToast('Villa fountain ke paas sukoon aur thanda pani! (+Pani, +Mood)', 'gain');
        break;
    }
    this.saveNow();
    this.emitSnapshot();
  }

  private talkToNpc(role: string): void {
    const lines: Record<string, string[]> = {
      'Imam Sahab': ['Assalam-o-Alaikum beta, Masjid aate raha karo, sukoon milega.', 'Allah barkat de aap ke kaam aur zindagi mein.'],
      'Chai Wallah': ['Garama-garam doodh patti tayar hai bhai!', 'Jab mood fresh karna ho to yahin beth jao.'],
      'Dost': ['Oye bhai kahan ghoom raha hai? Aao betho gup-shup lagate hain!', 'Gaon ki zindagi ka apna sukoon hai yaar.'],
      'Chacha': ['Beta mehnat bhi karo, lekin apna dil aur sehat bhi khush rakho.', 'Naher par ja kar thandi hawa khao, mood acha ho jata hai.'],
      'Shopkeeper': ['Jo marzi dekho bhai, koi zbrdsti nahi!', 'Aam aur gandum shehr mandi mein mehngay biktay hain.'],
      'Ustad Mechanic': ['Cycle ya bike ki service chahiye ho to bta dena.', 'Chhoti si cycle se bhi lamba safar shuru hota hai.'],
      'Darzi': ['Eid ke liye naye kapray silwane hain to zaroor aana!', 'Achay kapron se banda fresh aur confident lagta hai.'],
      'Sabzi Wala': ['Taaza sabzi aur phal hain bhai, ghar le jao!'],
      'Villager': ['Assalam-o-Alaikum! Aaj mausam kitna pyara hai na?', 'Aage se naher guzarti hai, shaam ko wahan bohat acha lagta hai.'],
      'Businessman': ['Shehr mein sab se zyada faida business aur trade se hai bhai.'],
      'Store Manager': ['Welcome to City Supermarket! Rozana ka saman, doodh aur sabzi sab milegi.', 'Gaon se layi cheezein yahan achay city rate par sell kar sakte hain.'],
      'Doctor': ['Sehat sab se bari daulat hai — zaroorat paray to checkup ya tonic le lo.'],
      'Baker': ['Garama-garam samosay, roll paratha aur cake rusk bilkul fresh hain!'],
      'Bank Manager': ['Apni kamai bank mein save rakhein taake flat, car aur business asani se le sakein.'],
      'Barber': ['Aaj fresh cut karwao bhai, poora mood aur look change ho jayega!'],
      'Gym Coach': ['Rozana thori exercise karo — sehat aur energy hamesha top par rahegi!'],
    };
    const pool = lines[role] ?? [
      'Assalam-o-Alaikum bhai! Kya haal hain?',
      'Aaj apni marzi se ghoom phir kar enjoy karo!',
      'Zindagi mein kaam ke saath sukoon aur dosti bhi zaroori hai.',
    ];
    const line = pool[this.chatSeq++ % pool.length];
    this.saveData.mood = Math.min(100, this.saveData.mood + 8);
    this.audio.playAction();
    this.showToast(`${role}: "${line}" (+Mood)`, 'neutral');
    this.emitSnapshot();
  }

  // ============== ECONOMY & SHOP ACTIONS ==============
  private triggerActionAnim(kind: 'eat' | 'drink'): void {
    this.actionAnim = kind;
    this.actionAnimTimer = 1.65;
    if (kind === 'drink') this.audio.playDrink();
    else this.audio.playEat();
  }

  private getFatigueLevel(): number {
    const eLow = this.saveData.energy < 35 ? (35 - this.saveData.energy) / 35 : 0;
    const hLow = this.saveData.hunger < 28 ? (28 - this.saveData.hunger) / 28 : 0;
    const tLow = this.saveData.thirst < 28 ? (28 - this.saveData.thirst) / 28 : 0;
    return THREE.MathUtils.clamp(Math.max(eLow, hLow * 0.85, tLow * 0.9), 0, 1);
  }

  buyFood(foodId: string): void {
    const food = FOODS.find((f) => f.id === foodId);
    if (!food) return;
    if (food.price > 0 && this.saveData.cash < food.price) {
      this.showToast(`Need PKR ${food.price.toLocaleString()} cash.`, 'warn');
      return;
    }
    this.spendCash(food.price);
    this.saveData.energy = Math.min(100, this.saveData.energy + food.energy);
    this.saveData.hunger = Math.min(100, this.saveData.hunger + food.hunger);
    if (food.thirst) this.saveData.thirst = Math.min(100, this.saveData.thirst + food.thirst);
    this.saveData.mood = Math.min(100, this.saveData.mood + (food.isDrink ? 10 : 14));
    this.triggerActionAnim(food.isDrink ? 'drink' : 'eat');
    this.showToast(
      food.isDrink
        ? `Pi liya: ${food.name} (+Pani, +Energy)`
        : `Kha liya: ${food.name} (+Food, +Energy)`,
      'gain'
    );
    this.saveNow();
    this.emitSnapshot();
  }

  // Real Buy & Sell Trading System (Village Kiryana / Sabzi <-> City Supermarket / Mandi / Bazaar / Medical / Fuel)
  buyGood(goodId: TradeGoodId, vendor: 'kiryana' | 'supermarket' | 'sabzi' | 'mandi' | 'bazaar' | 'medical' | 'fuel'): void {
    const good = TRADE_GOODS.find((g) => g.id === goodId);
    if (!good) return;
    const isVillage = vendor === 'kiryana' || vendor === 'sabzi';
    const price = isVillage ? good.villagePrice : good.cityPrice;
    if (this.saveData.cash < price) {
      this.showToast(`Need PKR ${price.toLocaleString()} to buy ${good.shortLabel}.`, 'warn');
      return;
    }
    this.spendCash(price);
    this.saveData.inventory[goodId] = (this.saveData.inventory[goodId] ?? 0) + 1;
    this.audio.playCoin();
    this.showToast(`Bought 1 ${good.shortLabel} into Bag (-PKR ${price.toLocaleString()})`, 'neutral');
    this.updateProgression();
    this.saveNow();
    this.emitSnapshot();
  }

  sellGood(goodId: TradeGoodId, vendor: 'kiryana' | 'supermarket' | 'sabzi' | 'mandi' | 'bazaar' | 'medical' | 'fuel'): void {
    const good = TRADE_GOODS.find((g) => g.id === goodId);
    if (!good) return;
    const qty = this.saveData.inventory[goodId] ?? 0;
    if (qty <= 0) return;
    const isVillage = vendor === 'kiryana' || vendor === 'sabzi';
    const price = isVillage ? good.villagePrice : good.cityPrice;
    this.saveData.inventory[goodId] = qty - 1;
    this.saveData.cash += price;
    this.saveData.totalEarned += price;
    this.audio.playCoin();
    this.showToast(`Sold 1 ${good.shortLabel} (+PKR ${price.toLocaleString()})`, 'gain');
    this.updateProgression();
    this.saveNow();
    this.emitSnapshot();
  }

  sellAllGoods(vendor: 'kiryana' | 'supermarket' | 'sabzi' | 'mandi' | 'bazaar' | 'medical' | 'fuel'): void {
    let earned = 0;
    let soldCount = 0;
    const isVillage = vendor === 'kiryana' || vendor === 'sabzi';
    TRADE_GOODS.forEach((good) => {
      const qty = this.saveData.inventory[good.id] ?? 0;
      if (qty > 0) {
        const price = isVillage ? good.villagePrice : good.cityPrice;
        earned += qty * price;
        soldCount += qty;
        this.saveData.inventory[good.id] = 0;
      }
    });
    if (soldCount === 0) {
      this.showToast('Bag is empty — nothing to sell.', 'warn');
      return;
    }
    this.saveData.cash += earned;
    this.saveData.totalEarned += earned;
    this.audio.playCoin();
    this.showToast(`Sold ${soldCount} items (+PKR ${earned.toLocaleString()})`, 'gain');
    this.updateProgression();
    this.saveNow();
    this.emitSnapshot();
  }

  useItem(goodId: TradeGoodId): void {
    const good = TRADE_GOODS.find((g) => g.id === goodId);
    const qty = this.saveData.inventory[goodId] ?? 0;
    if (!good || !good.useEffect || qty <= 0) return;
    this.saveData.inventory[goodId] = qty - 1;
    const eff = good.useEffect;
    if (eff.energy) this.saveData.energy = Math.min(100, this.saveData.energy + eff.energy);
    if (eff.hunger) this.saveData.hunger = Math.min(100, this.saveData.hunger + eff.hunger);
    if (eff.thirst) this.saveData.thirst = Math.min(100, this.saveData.thirst + eff.thirst);
    if (eff.mood) this.saveData.mood = Math.min(100, this.saveData.mood + eff.mood);
    if (eff.freshness) this.saveData.freshness = Math.min(100, this.saveData.freshness + eff.freshness);
    if (eff.kind === 'drink') this.triggerActionAnim('drink');
    else if (eff.kind === 'eat') this.triggerActionAnim('eat');
    else this.audio.playAction();
    this.showToast(`${eff.label}: used 1 ${good.shortLabel}!`, 'gain');
    this.saveNow();
    this.emitSnapshot();
  }

  fuelStationRefresh(): void {
    const cost = 320;
    if (this.saveData.cash < cost) {
      this.showToast(`Need PKR ${cost} for city fuel & pit-stop refresh.`, 'warn');
      return;
    }
    this.spendCash(cost);
    this.saveData.energy = Math.min(100, this.saveData.energy + 35);
    this.saveData.thirst = Math.min(100, this.saveData.thirst + 45);
    this.saveData.freshness = Math.min(100, this.saveData.freshness + 25);
    this.triggerActionAnim('drink');
    this.showToast('Petrol topped up & cold drink refresh! (-PKR 320)', 'gain');
    this.saveNow();
    this.emitSnapshot();
  }

  medicalCheckup(): void {
    this.performLifeAction('medical');
  }

  trackPoint(x: number, z: number, label: string): void {
    this.trackedGoal = { x, z, label };
    this.audio.playAction();
    this.showToast(`Guide set: ${label}`, 'neutral');
    this.emitSnapshot();
  }

  clearTrackedGoal(): void {
    this.trackedGoal = null;
    this.emitSnapshot();
  }

  private findSafeVehicleSpawn(): [number, number, number, number] {
    if (this.openPanel === 'workshop') {
      // Village Ustad Workshop (z > 0) vs City Auto Garage (z < 0)
      if (this.playerZ > 0) {
        const [rx, rz] = this.resolveCollisions(35.8, 30.8, 0.02, 1.15);
        return [rx, 0.02, rz, -Math.PI / 2];
      }
      const [rx, rz] = this.resolveCollisions(20.5, -162.0, 0.02, 1.15);
      return [rx, 0.02, rz, Math.PI];
    }
    const [rx, rz] = this.resolveCollisions(23.2 + (Math.random() - 0.5) * 2.2, -213.0, 0.02, 1.15);
    return [rx, 0.02, rz, Math.PI];
  }

  serviceAtWorkshop(): void {
    const cost = 200;
    if (this.saveData.cash < cost) {
      this.showToast(`Need PKR ${cost} for workshop tune-up.`, 'warn');
      return;
    }
    this.spendCash(cost);
    this.saveData.energy = Math.min(100, this.saveData.energy + 35);
    const owned = this.saveData.ownedVehicles;
    if (owned.length > 0) {
      const latest = owned[owned.length - 1];
      const veh = this.ownedVehicles.get(latest);
      if (veh) {
        const [sx, sy, sz, syaw] = this.findSafeVehicleSpawn();
        veh.x = sx;
        veh.y = sy;
        veh.z = sz;
        veh.yaw = syaw;
        veh.speed = 0;
        veh.model.group.position.set(veh.x, veh.y, veh.z);
        veh.model.group.rotation.y = veh.yaw;
      }
      this.showToast(`Serviced & parked ${latest} outside!`, 'gain');
    } else {
      this.showToast('Workshop refresh done (+energy). Buy a bicycle to ride!', 'gain');
    }
    this.audio.playCoin();
    this.saveNow();
    this.emitSnapshot();
  }

  buyOrEquipOutfit(id: OutfitId): void {
    const outfit = OUTFITS.find((o) => o.id === id);
    if (!outfit) return;
    if (!this.saveData.ownedOutfits.includes(id)) {
      if (this.saveData.cash < outfit.price) {
        this.showToast(`Need PKR ${outfit.price.toLocaleString()} to buy.`, 'warn');
        return;
      }
      this.spendCash(outfit.price);
      this.saveData.ownedOutfits.push(id);
      this.audio.playCoin();
      this.showToast(`Bought & equipped ${outfit.name}`, 'gain');
    } else {
      this.audio.playAction();
      this.showToast(`Wearing ${outfit.name}`, 'neutral');
    }
    this.saveData.currentOutfit = id;
    this.playerRig.applyOutfit(id);
    this.updateProgression();
    this.saveNow();
    this.emitSnapshot();
  }

  buyVehicle(type: VehicleType): void {
    const def = VEHICLES.find((v) => v.id === type);
    if (!def) return;
    const spotName = this.openPanel === 'workshop' ? (this.playerZ > 0 ? 'Ustad Workshop' : 'City Auto Garage') : 'Showroom';
    if (this.saveData.ownedVehicles.includes(type)) {
      const ent = this.ownedVehicles.get(type);
      if (ent) {
        const [sx, sy, sz, syaw] = this.findSafeVehicleSpawn();
        ent.x = sx;
        ent.y = sy;
        ent.z = sz;
        ent.yaw = syaw;
        ent.speed = 0;
        ent.model.group.position.set(ent.x, ent.y, ent.z);
        ent.model.group.rotation.y = ent.yaw;
      }
      this.showToast(`${def.name} parked outside ${spotName}.`, 'neutral');
      this.openPanel = null;
      this.emitSnapshot();
      return;
    }
    if (this.saveData.cash < def.price) {
      this.showToast(`Need PKR ${def.price.toLocaleString()} cash.`, 'warn');
      return;
    }
    this.spendCash(def.price);
    this.saveData.ownedVehicles.push(type);
    const [sx, sy, sz, syaw] = this.findSafeVehicleSpawn();
    this.saveData.vehiclePositions[type] = [sx, sy, sz, syaw];
    this.syncOwnedVehicles();
    this.audio.playCoin();
    this.showToast(`Purchased ${def.name}! Parked outside ${spotName}.`, 'gain');
    this.updateProgression();
    this.openPanel = null;
    this.saveNow();
    this.emitSnapshot();
  }

  rentCityFlat(): void {
    if (this.saveData.ownedProperties.includes('city_flat')) return;
    const flat = PROPERTIES.find((p) => p.id === 'city_flat')!;
    if (this.saveData.rentedFlat) {
      this.showToast('You already rent this flat.', 'neutral');
      return;
    }
    if (this.saveData.cash < flat.rentPerDay) {
      this.showToast(`Need PKR ${flat.rentPerDay} first day rent.`, 'warn');
      return;
    }
    this.spendCash(flat.rentPerDay);
    this.saveData.rentedFlat = true;
    this.audio.playCoin();
    this.showToast('Rented City Plaza Flat! Door unlocked.', 'gain');
    this.updateProgression();
    this.openPanel = null;
    this.saveNow();
    this.emitSnapshot();
  }

  buyProperty(id: 'city_flat' | 'luxury_villa'): void {
    if (this.saveData.ownedProperties.includes(id)) return;
    const prop = PROPERTIES.find((p) => p.id === id);
    if (!prop) return;
    if (this.saveData.cash < prop.buyPrice) {
      this.showToast(`Need PKR ${prop.buyPrice.toLocaleString()} cash.`, 'warn');
      return;
    }
    this.spendCash(prop.buyPrice);
    this.saveData.ownedProperties.push(id);
    if (id === 'city_flat') this.saveData.rentedFlat = false;
    this.audio.playCoin();
    this.showToast(
      id === 'luxury_villa'
        ? 'Congratulations! Greenview Modern Villa purchased!'
        : `Purchased ${prop.name}! No more daily rent.`,
      'gain'
    );
    this.updateProgression();
    this.openPanel = null;
    this.saveNow();
    this.emitSnapshot();
  }

  buyBusiness(id: BusinessId): void {
    if (this.saveData.ownedBusinesses.includes(id)) return;
    const biz = BUSINESSES.find((b) => b.id === id);
    if (!biz) return;
    if (this.saveData.cash < biz.cost) {
      this.showToast(`Need PKR ${biz.cost.toLocaleString()} cash.`, 'warn');
      return;
    }
    this.spendCash(biz.cost);
    this.saveData.ownedBusinesses.push(id);
    this.saveData.businessLevels[id] = 1;
    this.audio.playCoin();
    this.showToast(`Acquired ${biz.name} (+PKR ${biz.dailyProfit.toLocaleString()}/day)`, 'gain');
    this.updateProgression();
    this.saveNow();
    this.emitSnapshot();
  }

  expandBusiness(id: BusinessId): void {
    if (!this.saveData.ownedBusinesses.includes(id)) return;
    const biz = BUSINESSES.find((b) => b.id === id);
    if (!biz) return;
    const currentLv = this.saveData.businessLevels[id] ?? 1;
    if (currentLv >= 3) {
      this.showToast(`${biz.name} is already at max Level 3.`, 'neutral');
      return;
    }
    const upgradeCost = Math.round(biz.cost * 0.65 * currentLv);
    if (this.saveData.cash < upgradeCost) {
      this.showToast(`Need PKR ${upgradeCost.toLocaleString()} to expand.`, 'warn');
      return;
    }
    this.spendCash(upgradeCost);
    this.saveData.businessLevels[id] = currentLv + 1;
    this.audio.playCoin();
    this.showToast(`${biz.name} expanded to Level ${currentLv + 1}! Higher daily profit.`, 'gain');
    this.updateProgression();
    this.saveNow();
    this.emitSnapshot();
  }

  depositBank(amount: number): void {
    const val = Math.min(amount, this.saveData.cash);
    if (val <= 0) return;
    this.saveData.cash -= val;
    this.saveData.bank += val;
    this.audio.playAction();
    this.showToast(`Saved PKR ${val.toLocaleString()} to bank.`, 'neutral');
    this.saveNow();
    this.emitSnapshot();
  }

  withdrawBank(amount: number): void {
    const val = Math.min(amount, this.saveData.bank);
    if (val <= 0) return;
    this.saveData.bank -= val;
    this.saveData.cash += val;
    this.audio.playAction();
    this.showToast(`Withdrew PKR ${val.toLocaleString()} cash.`, 'neutral');
    this.saveNow();
    this.emitSnapshot();
  }

  travelByBus(dest: 'city' | 'village', mode: 'bus' | 'van' = 'bus'): void {
    if (this.activeVehicle) {
      this.showToast('Exit your vehicle before boarding.', 'warn');
      return;
    }
    const fare = mode === 'van' ? VAN_FARE : BUS_FARE;
    const label = mode === 'van' ? 'Express Van' : 'Bus';
    if (this.saveData.cash < fare) {
      this.showToast(`Need PKR ${fare} ${label} fare.`, 'warn');
      return;
    }
    this.spendCash(fare);
    if (dest === 'city') {
      this.playerX = 8.5;
      this.playerY = 0;
      this.playerZ = -120;
      this.playerYaw = Math.PI;
      this.saveData.visitedCity = true;
      this.showToast(`Arrived at City Bus Stand via ${label} (-PKR ${fare})`, 'neutral');
    } else {
      this.playerX = 8.5;
      this.playerY = 0;
      this.playerZ = 3.5;
      this.playerYaw = 0;
      this.showToast(`Arrived at Village Bus Stop via ${label} (-PKR ${fare})`, 'neutral');
    }
    this.openPanel = null;
    this.camYaw = this.playerYaw + Math.PI;
    this.targetCamYaw = this.camYaw;
    this.camInitialized = false;
    this.audio.playAction();
    this.updateProgression();
    this.saveNow();
    this.emitSnapshot();
  }

  private sleepNextDay(): void {
    if (this.sleepPhase !== 'none') return;
    this.openPanel = null;
    this.mobileRun = false;
    this.sleepPhase = 'closing';
    this.sleepTimer = 0;
    this.sleepFade = 0;
    this.sleepText = 'So rahe hain...';
    this.audio.playSleep(false);
    this.emitSnapshot();
  }

  private advanceNewDay(fromSleep: boolean): void {
    this.saveData.day += 1;
    const homeLv = this.saveData.villageHomeLevel ?? 1;
    if (fromSleep) {
      this.saveData.timeOfDay = 6.5;
      this.saveData.energy = 100;
      this.saveData.mood = Math.min(100, this.saveData.mood + (homeLv === 3 ? 55 : homeLv === 2 ? 40 : 28));
      this.saveData.freshness = Math.min(100, this.saveData.freshness + (homeLv === 3 ? 38 : homeLv === 2 ? 28 : 18));
      this.saveData.hunger = Math.max(35, this.saveData.hunger - 16);
      this.saveData.thirst = Math.max(32, this.saveData.thirst - 20);
    }

    // Overnight natural growth for ALL watered crops and fed animals!
    this.saveData.farmPlots.forEach((plot) => {
      if (plot.stage === 'growing') {
        plot.progress = 100;
        plot.stage = 'ready';
      }
    });
    if (this.saveData.animalCare.buffaloFed) {
      this.saveData.animalCare.buffaloProgress = 100;
    }
    if (this.saveData.animalCare.hensFed) {
      this.saveData.animalCare.hensProgress = 100;
    }
    this.syncFarmAndAnimalVisuals();

    // Daily living expenses (real-life bills, ration & rent)
    const homeDef = VILLAGE_HOME_LEVELS.find((h) => h.level === homeLv) ?? VILLAGE_HOME_LEVELS[0];
    const villageBill = homeDef.dailyBill;
    this.spendCash(villageBill, true);

    let cityBill = 0;
    if (this.saveData.visitedCity && (this.saveData.rentedFlat || this.saveData.ownedProperties.includes('city_flat') || this.saveData.ownedProperties.includes('luxury_villa'))) {
      cityBill = 950;
      this.spendCash(cityBill, true);
    }

    let rentPaid = 0;
    if (this.saveData.rentedFlat && !this.saveData.ownedProperties.includes('city_flat')) {
      rentPaid = 1500;
      this.spendCash(rentPaid, true);
    }

    // Daily business passive profits scaled by expansion level (1..3)
    let bizProfit = 0;
    this.saveData.ownedBusinesses.forEach((bId) => {
      const b = BUSINESSES.find((x) => x.id === bId);
      const lv = this.saveData.businessLevels[bId] ?? 1;
      if (b) bizProfit += b.dailyProfit * lv;
    });
    if (bizProfit > 0) {
      this.saveData.cash += bizProfit;
      this.saveData.totalEarned += bizProfit;
    }
    this.audio.playCoin();
    const totalBills = villageBill + cityBill;
    const parts = [fromSleep ? `Day ${this.saveData.day}` : `Midnight · Day ${this.saveData.day}`];
    if (bizProfit > 0) parts.push(`+PKR ${bizProfit.toLocaleString()} profit`);
    if (rentPaid > 0) parts.push(`-PKR ${rentPaid} rent`);
    parts.push(`-PKR ${totalBills} bills`);
    this.showToast(parts.join(' · '), bizProfit >= rentPaid + totalBills ? 'gain' : 'neutral');
    this.updateProgression();
    this.saveNow();
    this.emitSnapshot();
  }

  upgradeVillageHome(): void {
    const curLv = this.saveData.villageHomeLevel ?? 1;
    const nextDef = VILLAGE_HOME_LEVELS.find((h) => h.level === curLv + 1);
    if (!nextDef) {
      this.showToast('Village home is already maxed out at Haveli level!', 'neutral');
      return;
    }
    if (this.saveData.cash < nextDef.upgradeCost) {
      this.showToast(`Need PKR ${nextDef.upgradeCost.toLocaleString()} to upgrade.`, 'warn');
      return;
    }
    this.spendCash(nextDef.upgradeCost);
    this.saveData.villageHomeLevel = nextDef.level;
    this.saveData.mood = 100;
    this.syncVillageHomeVisual();
    this.audio.playCoin();
    this.showToast(`Upgraded to ${nextDef.name}! Look at your house!`, 'gain');
    this.updateProgression();
    this.saveNow();
    this.emitSnapshot();
  }

  // ============== JOBS SYSTEM ==============
  cancelJob(): void {
    this.activeJob = null;
    this.world.targetBeacon.visible = false;
    this.taxiPassengerRig.root.visible = false;
    this.emitSnapshot();
  }

  startJob(jobId: JobId): void {
    const def = JOBS.find((j) => j.id === jobId);
    if (!def) return;
    if (this.saveData.energy < def.energyCost * 0.6) {
      this.showToast('Too tired! Eat food at a shop or rest at home.', 'warn');
      return;
    }
    if (def.requiresVehicle && def.requiresVehicle.length > 0) {
      const hasAny = def.requiresVehicle.some((vt) => this.saveData.ownedVehicles.includes(vt));
      if (!hasAny) {
        this.showToast(`Buy a ${def.requiresVehicle[0]} at the City Showroom or Workshop first.`, 'warn');
        return;
      }
    }
    const stations = this.world.jobStations[jobId];
    const p = stations.pickups[0];
    const taxiPickLabel = this.getTaxiStopLabel(jobId, 0, false);
    const startLabel =
      def.mode === 'taxi'
        ? taxiPickLabel
        : def.mode === 'service'
          ? `Go inspect (${def.locationLabel})`
          : `Pick up (${def.locationLabel})`;
    this.activeJob = {
      jobId,
      title: def.title,
      step: 0,
      totalSteps: def.tasksRequired,
      carrying: false,
      targetLabel: startLabel,
      targetX: p.x,
      targetY: p.y,
      targetZ: p.z,
    };
    this.openPanel = null;
    this.audio.playAction();
    this.showToast(
      def.mode === 'taxi'
        ? `${def.title}: Pick up waiting sawari at the gold marker!`
        : `${def.title}: follow the gold marker`,
      'neutral'
    );
    this.emitSnapshot();
  }

  private getTaxiStopLabel(jobId: JobId, step: number, isDropoff: boolean): string {
    if (jobId === 'village_taxi') {
      const trips = [
        ['Sawari: Village Bus Stand', 'Drop Sawari: Khet / Sabzi Mandi'],
        ['Sawari: Village Chowk', 'Drop Sawari: City Bus Stand (Shehr!)'],
        ['Return Sawari: City Mandi', 'Drop Sawari: Village Masjid (Wapsi!)'],
      ];
      const t = trips[step % trips.length];
      return isDropoff ? t[1] : t[0];
    }
    if (jobId === 'taxi_driver') {
      const trips = [
        ['Sawari: City Taxi Stand', 'Drop Sawari: City Bank & ATM'],
        ['Sawari: Clock Tower Park', 'Drop Sawari: Village Bus Stand (Gaon!)'],
        ['Return Sawari: Village Stand', 'Drop Sawari: Greenview Villa (Shehr!)'],
      ];
      const t = trips[step % trips.length];
      return isDropoff ? t[1] : t[0];
    }
    return isDropoff ? 'Drop off passenger' : 'Pick up waiting passenger';
  }

  private advanceActiveJob(): void {
    if (!this.activeJob) return;
    const def = JOBS.find((j) => j.id === this.activeJob!.jobId)!;
    const stations = this.world.jobStations[this.activeJob.jobId];
    const isTaxi = def.mode === 'taxi';
    const isService = def.mode === 'service';

    if (!this.activeJob.carrying) {
      this.activeJob.carrying = true;
      const drop = stations.dropoffs[this.activeJob.step % stations.dropoffs.length];
      this.activeJob.targetX = drop.x;
      this.activeJob.targetY = drop.y;
      this.activeJob.targetZ = drop.z;
      this.activeJob.targetLabel = isTaxi
        ? this.getTaxiStopLabel(def.id, this.activeJob.step, true)
        : isService
          ? 'Complete check / repair'
          : 'Deliver to marker';
      this.audio.playAction();
      this.showToast(
        isTaxi
          ? `Sawari beth gayi! "${this.activeJob.targetLabel}"`
          : isService
            ? 'Tools ready! Go complete the repair/check.'
            : 'Picked up! Take it to the next gold marker.',
        'neutral'
      );
    } else {
      this.activeJob.carrying = false;
      this.activeJob.step += 1;
      if (this.activeJob.step >= this.activeJob.totalSteps) {
        // Complete shift & pay player
        this.saveData.cash += def.payPerShift;
        this.saveData.totalEarned += def.payPerShift;
        this.saveData.energy = Math.max(4, this.saveData.energy - def.energyCost);
        this.saveData.hunger = Math.max(4, this.saveData.hunger - Math.round(def.energyCost * 0.55));
        this.saveData.thirst = Math.max(4, this.saveData.thirst - Math.round(def.energyCost * 0.72));
        this.saveData.mood = Math.max(15, this.saveData.mood - 6);
        this.saveData.freshness = Math.max(12, this.saveData.freshness - 10);
        this.saveData.jobCounts[def.id] = (this.saveData.jobCounts[def.id] ?? 0) + 1;
        this.activeJob = null;
        this.world.targetBeacon.visible = false;
        this.taxiPassengerRig.root.visible = false;
        this.audio.playCoin();
        this.showToast(
          isTaxi
            ? `Sawari shift poori! +PKR ${def.payPerShift.toLocaleString()} kiraya mila!`
            : `Shift done! +PKR ${def.payPerShift.toLocaleString()}`,
          'gain'
        );
        this.updateProgression();
        this.saveNow();
      } else {
        const pick = stations.pickups[this.activeJob.step % stations.pickups.length];
        this.activeJob.targetX = pick.x;
        this.activeJob.targetY = pick.y;
        this.activeJob.targetZ = pick.z;
        this.activeJob.targetLabel = isTaxi
          ? this.getTaxiStopLabel(def.id, this.activeJob.step, false)
          : isService
            ? 'Go to next service spot'
            : 'Pick up next load';
        this.audio.playAction();
        this.showToast(
          isTaxi
            ? `Sawari pohanch gayi! (${this.activeJob.step}/${this.activeJob.totalSteps}) Next passenger waiting!`
            : `Task ${this.activeJob.step}/${this.activeJob.totalSteps} done`,
          'gain'
        );
      }
    }
    this.emitSnapshot();
  }

  private spendCash(amount: number, allowPartial = false): void {
    const spent = allowPartial ? Math.min(this.saveData.cash, amount) : amount;
    this.saveData.cash -= spent;
    this.saveData.totalExpenses += spent;
  }

  private updateProgression(): void {
    let s = 1;
    const totalJobs = Object.values(this.saveData.jobCounts).reduce((a, b) => a + (b ?? 0), 0);
    const cityJobIds: JobId[] = [
      'factory_worker',
      'restaurant_worker',
      'shop_employee',
      'office_assistant',
      'city_pharmacist',
      'city_banker',
      'city_gym_trainer',
      'delivery_rider',
      'taxi_driver',
    ];
    const hasCityJob = cityJobIds.some((id) => (this.saveData.jobCounts[id] ?? 0) > 0);
    const hasExpanded =
      this.saveData.ownedBusinesses.length >= 2 ||
      Object.values(this.saveData.businessLevels).some((lv) => (lv ?? 1) >= 2);
    const hasVilla = this.saveData.ownedProperties.includes('luxury_villa');

    if (totalJobs >= 1 || this.saveData.totalEarned >= 400) s = Math.max(s, 2);
    if (this.saveData.totalEarned >= 2500 || this.saveData.ownedOutfits.length > 1 || this.saveData.ownedVehicles.includes('bicycle')) s = Math.max(s, 3);
    if (this.saveData.visitedCity) s = Math.max(s, 4);
    if (this.saveData.rentedFlat || this.saveData.ownedProperties.includes('city_flat')) s = Math.max(s, 5);
    if (this.saveData.ownedVehicles.includes('motorcycle')) s = Math.max(s, 6);
    if (hasCityJob) s = Math.max(s, 7);
    if (this.saveData.ownedVehicles.includes('car') || this.saveData.ownedVehicles.includes('taxi')) s = Math.max(s, 8);
    if (this.saveData.ownedBusinesses.length >= 1) s = Math.max(s, 9);
    if (this.saveData.ownedProperties.includes('city_flat') || hasVilla) s = Math.max(s, 10);
    if (hasExpanded) s = Math.max(s, 11);
    if (hasVilla && hasExpanded && this.saveData.totalEarned >= 500000) s = 12;

    if (s > this.saveData.stage) {
      this.saveData.stage = s;
      const st = STAGES.find((x) => x.stage === s);
      if (st) {
        this.showToast(`Stage ${st.stage}/12: ${st.title}`, 'gain');
      }
    }
  }

  private showToast(text: string, tone: 'neutral' | 'gain' | 'warn'): void {
    this.toastSeq += 1;
    this.toast = { id: this.toastSeq, text, tone, timer: 3.4 };
  }

  private saveNow(): void {
    this.saveData.playerX = this.playerX;
    this.saveData.playerY = this.playerY;
    this.saveData.playerZ = this.playerZ;
    this.saveData.playerYaw = this.playerYaw;
    this.ownedVehicles.forEach((v, id) => {
      this.saveData.vehiclePositions[id] = [v.x, v.y, v.z, v.yaw];
    });
    writeSave(this.saveData);
    this.hasSave = true;
  }

  // ============== INPUT & RESIZE ==============
  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (!this.started) return;
    if (code === 'KeyE') this.interact();
    else if (code === 'KeyF') this.toggleVehicle();
    else if (code === 'Space') this.jump();
    else if (code === 'KeyH') this.honk();
    else if (code === 'KeyC') this.cycleCamera();
    else if (code === 'Escape' && this.openPanel) this.closePanel();
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // ============== SIMULATION LOOP ==============
  private startLoop(): void {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private getZone(z: number): ZoneId {
    if (z < -114) return 'city';
    if (z < -8) return 'highway';
    return 'village';
  }

  private getGroundHeight(x: number, z: number, currentY: number): number {
    let best = 0;
    for (let i = 0; i < this.world.floors.length; i++) {
      const f = this.world.floors[i];
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
        const fy = f.getY(x, z);
        if (fy <= currentY + 1.1 && fy > best) {
          best = fy;
        }
      }
    }
    return best;
  }

  private resolveCollisions(x: number, z: number, y: number, radius: number): [number, number] {
    let nx = THREE.MathUtils.clamp(x, -96, 96);
    let nz = THREE.MathUtils.clamp(z, -270, 82);
    for (let i = 0; i < this.world.colliders.length; i++) {
      const c = this.world.colliders[i];
      if (!c.active) continue;
      if (y + 1.6 <= c.minY || y + 0.15 >= c.maxY) continue;
      const closestX = THREE.MathUtils.clamp(nx, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(nz, c.minZ, c.maxZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          // Inside box: push out along nearest face
          const toMinX = Math.abs(nx - c.minX);
          const toMaxX = Math.abs(c.maxX - nx);
          const toMinZ = Math.abs(nz - c.minZ);
          const toMaxZ = Math.abs(c.maxZ - nz);
          const m = Math.min(toMinX, toMaxX, toMinZ, toMaxZ);
          if (m === toMinX) nx = c.minX - radius;
          else if (m === toMaxX) nx = c.maxX + radius;
          else if (m === toMinZ) nz = c.minZ - radius;
          else nz = c.maxZ + radius;
        }
      }
    }
    return [nx, nz];
  }

  private update(dt: number): void {
    // Toast timer
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }

    // Smooth sleep / wake eyelids transition (Sona & Jagna)
    if (this.sleepPhase !== 'none') {
      this.sleepTimer += dt;
      if (this.sleepPhase === 'closing') {
        this.sleepFade = Math.min(1, this.sleepTimer / 0.75);
        this.sleepText = 'So rahe hain...';
        if (this.sleepTimer >= 0.75) {
          this.advanceNewDay(true);
          this.sleepPhase = 'asleep';
          this.sleepTimer = 0;
          this.sleepText = `Subah ho rahi hai · Day ${this.saveData.day}`;
        }
      } else if (this.sleepPhase === 'asleep') {
        this.sleepFade = 1;
        if (this.sleepTimer >= 0.75) {
          this.sleepPhase = 'waking';
          this.sleepTimer = 0;
          this.sleepText = `Subah Bakhair! Day ${this.saveData.day} · 06:30`;
          this.audio.playSleep(true);
        }
      } else if (this.sleepPhase === 'waking') {
        this.sleepFade = Math.max(0, 1 - this.sleepTimer / 0.95);
        if (this.sleepTimer >= 0.95) {
          this.sleepPhase = 'none';
          this.sleepFade = 0;
          this.sleepText = null;
        }
      }
    }

    // Eating / drinking hand-to-mouth gesture countdown
    if (this.actionAnimTimer > 0) {
      this.actionAnimTimer -= dt;
      if (this.actionAnimTimer <= 0) {
        this.actionAnim = 'none';
        this.actionAnimTimer = 0;
      }
    }
    if (this.tiredSprintWarnCooldown > 0) this.tiredSprintWarnCooldown -= dt;

    // Day/night cycle + midnight rollover + realistic human needs (Khana, Pina, Thakna, Neend)
    if (this.started && !this.openPanel && this.sleepPhase === 'none') {
      const prevTime = this.saveData.timeOfDay;
      const nextTime = prevTime + dt * 0.025;
      if (nextTime >= 24) {
        this.saveData.timeOfDay = nextTime % 24;
        this.advanceNewDay(false);
      } else {
        this.saveData.timeOfDay = nextTime;
      }
      const isNightHours = this.saveData.timeOfDay >= 22 || this.saveData.timeOfDay < 5.5;
      const thirstDrain = this.saveData.weather === 'rain' ? 0.06 : 0.095;
      this.saveData.thirst = Math.max(0, this.saveData.thirst - dt * thirstDrain);
      this.saveData.hunger = Math.max(0, this.saveData.hunger - dt * 0.068);
      const freshDrain = this.saveData.weather === 'rain' ? 0.036 : 0.022;
      this.saveData.freshness = Math.max(0, this.saveData.freshness - dt * freshDrain);
      // Natural awake tiredness (faster late at night!)
      const awakeTiredDrain = isNightHours ? 0.095 : 0.036;
      this.saveData.energy = Math.max(0, this.saveData.energy - dt * awakeTiredDrain);

      if (this.saveData.hunger < 25 || this.saveData.thirst < 25 || this.saveData.freshness < 25) {
        this.saveData.mood = Math.max(0, this.saveData.mood - dt * 0.05);
      }
      if (this.saveData.hunger < 14 || this.saveData.thirst < 14) {
        this.saveData.energy = Math.max(0, this.saveData.energy - dt * 0.22);
      }
      if (this.saveData.energy < 14 && this.mobileRun) {
        this.mobileRun = false;
      }

      // Helpful low-need reminders with cooldown (never spam)
      this.lowNeedCooldown -= dt;
      if (this.lowNeedCooldown <= 0) {
        if (this.saveData.thirst < 22) {
          this.showToast('Piyas lagi hai! Pani piyein (Matka, Masjid, Kiryana ya Bag).', 'warn');
          this.lowNeedCooldown = 28;
        } else if (this.saveData.hunger < 22) {
          this.showToast('Bhook lagi hai! Ghar ki roti, Dhaba ya Bag se khana khayein.', 'warn');
          this.lowNeedCooldown = 28;
        } else if (this.saveData.energy < 22) {
          this.showToast('Bahut thakawat aur neend aa rahi hai! Bed/Charpai par so jayein.', 'warn');
          this.lowNeedCooldown = 28;
        }
      }
    }
    this.updateLightingAndWeather(dt);

    // Doors swing smoothly
    for (let i = 0; i < this.world.doors.length; i++) {
      const door = this.world.doors[i];
      door.currentAngle = THREE.MathUtils.damp(door.currentAngle, door.targetAngle, 8, dt);
      door.pivot.rotation.y = door.currentAngle;
    }

    // Animals idle head-bob + hens pecking + live farm/animal growth!
    for (let i = 0; i < this.world.animals.length; i++) {
      const a = this.world.animals[i];
      a.head.rotation.x = Math.sin(this.elapsed * 0.9 + a.phase) * 0.22;
    }
    for (let i = 0; i < this.world.hens.length; i++) {
      const h = this.world.hens[i];
      h.head.rotation.x = Math.max(0, Math.sin(this.elapsed * 3.8 + h.phase)) * 0.55;
      h.group.rotation.y += Math.sin(this.elapsed * 0.7 + h.phase) * dt * 0.3;
    }
    // Live farm crop growth & animal milk/egg production
    if (this.started && !this.openPanel) {
      let farmDirty = false;
      this.saveData.farmPlots.forEach((plot) => {
        if (plot.stage === 'growing' && plot.crop) {
          const cdef = CROP_DEFS.find((c) => c.id === plot.crop) ?? CROP_DEFS[0];
          plot.progress = Math.min(100, plot.progress + (100 / cdef.growSeconds) * dt);
          if (plot.progress >= 100) plot.stage = 'ready';
          farmDirty = true;
        }
      });
      const ac = this.saveData.animalCare;
      if (ac.buffaloFed && ac.buffaloProgress < 100) {
        ac.buffaloProgress = Math.min(100, ac.buffaloProgress + (100 / 32) * dt);
        farmDirty = true;
      }
      if (ac.hensFed && ac.hensProgress < 100) {
        ac.hensProgress = Math.min(100, ac.hensProgress + (100 / 26) * dt);
        farmDirty = true;
      }
      if (farmDirty) this.syncFarmAndAnimalVisuals();
    }
    // Bob status gems gently so active spots feel alive
    this.world.farmPlotVisuals.forEach((v, idx) => {
      v.marker.rotation.y += dt * 1.4;
      v.marker.position.y = 1.85 + Math.sin(this.elapsed * 2.4 + idx) * 0.1;
    });
    this.world.buffaloStatusGem.rotation.y += dt * 1.5;
    this.world.buffaloStatusGem.position.y = 2.5 + Math.sin(this.elapsed * 2.2) * 0.12;
    this.world.hensStatusGem.rotation.y += dt * 1.7;
    this.world.hensStatusGem.position.y = 2.0 + Math.sin(this.elapsed * 2.6 + 1) * 0.1;

    // NPC pedestrians walk along routes
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const tgt = n.points[n.idx];
      const dx = tgt.x - n.x;
      const dz = tgt.z - n.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.6) {
        if (n.forward) {
          if (n.idx < n.points.length - 1) n.idx++;
          else { n.forward = false; n.idx = Math.max(0, n.idx - 1); }
        } else {
          if (n.idx > 0) n.idx--;
          else { n.forward = true; n.idx = Math.min(n.points.length - 1, n.idx + 1); }
        }
      } else {
        n.x += (dx / dist) * n.speed * dt;
        n.z += (dz / dist) * n.speed * dt;
        n.yaw = Math.atan2(dx, dz);
      }
      n.rig.root.position.set(n.x, 0, n.z);
      n.rig.root.rotation.y = n.yaw;
      n.rig.animate(dt, n.speed, false, true, false, false, this.elapsed);
    }

    // Moving traffic with gentle real-life horn & side nudge
    if (this.trafficHornCooldown > 0) this.trafficHornCooldown -= dt;
    for (let i = 0; i < this.traffic.length; i++) {
      const t = this.traffic[i];
      t.pos += t.dir * t.speed * dt;
      if (t.dir === 1 && t.pos > t.max) t.pos = t.min;
      if (t.dir === -1 && t.pos < t.min) t.pos = t.max;
      this.positionTrafficEntity(t);
      t.model.wheels.forEach((w) => {
        w.rotation.x += t.speed * dt * 2.2;
      });
      if (this.started && !this.openPanel) {
        const tx = t.model.group.position.x;
        const tz = t.model.group.position.z;
        const dPlayer = Math.hypot(this.playerX - tx, this.playerZ - tz);
        if (dPlayer < (this.activeVehicle ? 2.8 : 2.1)) {
          if (this.trafficHornCooldown <= 0) {
            this.audio.playHorn();
            this.trafficHornCooldown = 2.4;
          }
          if (!this.activeVehicle) {
            const nx = t.axis === 'z' ? (this.playerX >= tx ? 1 : -1) : 0;
            const nz = t.axis === 'x' ? (this.playerZ >= tz ? 1 : -1) : 0;
            const [rx, rz] = this.resolveCollisions(this.playerX + nx * 1.1 * dt * 4, this.playerZ + nz * 1.1 * dt * 4, this.playerY, 0.36);
            this.playerX = rx;
            this.playerZ = rz;
          }
        }
      }
    }

    // Active job beacon & animated ground GPS path line toward current job or tracked shop/goal
    const navTargetX = this.activeJob ? this.activeJob.targetX : this.trackedGoal?.x ?? null;
    const navTargetZ = this.activeJob ? this.activeJob.targetZ : this.trackedGoal?.z ?? null;
    const navTargetY = this.activeJob ? this.activeJob.targetY : 0;

    const segs = this.world.guidePathSegments;
    if (navTargetX !== null && navTargetZ !== null) {
      const distToNav = Math.hypot(navTargetX - this.playerX, navTargetZ - this.playerZ);
      this.world.targetBeacon.visible = this.activeJob !== null || distToNav > 4.5;
      this.world.targetBeacon.position.set(navTargetX, navTargetY, navTargetZ);
      this.world.targetBeacon.rotation.y += dt * 1.6;

      if (distToNav > 3.2) {
        // Build clean road-aware polyline on the ground (routes via GT Road x=0 if crossing Gaon <-> Shehr)
        const waypoints: [number, number][] = [[this.playerX, this.playerZ]];
        const playerInCity = this.playerZ < -105;
        const targetInCity = navTargetZ < -105;
        if (playerInCity !== targetInCity && (Math.abs(this.playerX) > 4 || Math.abs(navTargetX) > 4)) {
          waypoints.push([0, this.playerZ]);
          waypoints.push([0, navTargetZ]);
        }
        waypoints.push([navTargetX, navTargetZ]);

        // Cumulative distances along polyline
        const cumDist: number[] = [0];
        let totalLen = 0;
        for (let w = 1; w < waypoints.length; w++) {
          const d = Math.hypot(waypoints[w][0] - waypoints[w - 1][0], waypoints[w][1] - waypoints[w - 1][1]);
          totalLen += d;
          cumDist.push(totalLen);
        }

        const spacing = 2.35;
        const startOffset = 1.65;
        const routeColor = this.activeJob ? 0xffd24d : 0x35e082;
        const wavePhase = this.elapsed * 5.2;

        let used = 0;
        for (let s = 0; s < segs.length; s++) {
          const targetD = startOffset + s * spacing;
          if (targetD >= totalLen - 1.0) break;

          // Locate polyline segment containing targetD
          let wi = 0;
          while (wi < cumDist.length - 2 && cumDist[wi + 1] < targetD) wi++;
          const segStart = cumDist[wi];
          const segLen = Math.max(0.001, cumDist[wi + 1] - segStart);
          const t = (targetD - segStart) / segLen;
          const p0 = waypoints[wi];
          const p1 = waypoints[wi + 1];
          const sx = p0[0] + (p1[0] - p0[0]) * t;
          const sz = p0[1] + (p1[1] - p0[1]) * t;
          const yaw = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
          const gy = this.getGroundHeight(sx, sz, s < 4 ? this.playerY : 0.4);

          const mesh = segs[s];
          mesh.visible = true;
          mesh.position.set(sx, gy + 0.125, sz);
          mesh.rotation.y = yaw;
          const mat = mesh.material as THREE.MeshBasicMaterial;
          mat.color.setHex(routeColor);
          const pulse = 0.5 + 0.5 * Math.sin(wavePhase - s * 0.65);
          const distFade = Math.max(0.35, 1 - s / (segs.length * 1.15));
          mat.opacity = (0.38 + 0.56 * pulse) * distFade;
          used++;
        }
        for (let s = used; s < segs.length; s++) {
          segs[s].visible = false;
        }
      } else {
        for (let s = 0; s < segs.length; s++) segs[s].visible = false;
        if (!this.activeJob && this.trackedGoal) {
          this.trackedGoal = null;
        }
      }
    } else {
      this.world.targetBeacon.visible = false;
      for (let s = 0; s < segs.length; s++) segs[s].visible = false;
    }

    // Show waiting 3D NPC passenger inside the pickup beacon during Taxi / Sawari jobs!
    const activeJobDef = this.activeJob ? JOBS.find((j) => j.id === this.activeJob!.jobId) : undefined;
    if (this.activeJob && activeJobDef?.mode === 'taxi' && !this.activeJob.carrying) {
      this.taxiPassengerRig.root.visible = true;
      this.taxiPassengerRig.root.position.set(this.activeJob.targetX, this.activeJob.targetY, this.activeJob.targetZ);
      this.taxiPassengerRig.root.rotation.y = Math.atan2(
        this.playerX - this.activeJob.targetX,
        this.playerZ - this.activeJob.targetZ
      );
      this.taxiPassengerRig.animate(dt, 0, false, true, false, false, this.elapsed);
    } else {
      this.taxiPassengerRig.root.visible = false;
    }

    if (!this.started) {
      // Live animated cinematic village orbit camera behind title screen!
      const angle = this.elapsed * 0.14;
      this.camera.position.set(Math.sin(angle) * 28, 12.5, 22 + Math.cos(angle) * 26);
      this.camera.lookAt(0, 2.2, 22);
      this.playerRig.animate(dt, 0, false, true, false, false, this.elapsed);
      return;
    }

    const carryHands = !!this.activeJob?.carrying && (!activeJobDef?.mode || activeJobDef.mode === 'cargo');
    const tiredVal = this.getFatigueLevel();
    const curAction: 'none' | 'eat' | 'drink' | 'sleep' = this.sleepPhase !== 'none' ? 'sleep' : this.actionAnim;
    if (!this.openPanel && this.sleepPhase === 'none') {
      if (this.activeVehicle) {
        this.updateDriving(dt);
      } else {
        this.updatePlayerOnFoot(dt);
      }
    } else {
      this.playerRig.animate(dt, 0, false, this.isGrounded, carryHands, !!this.activeVehicle && this.sleepPhase === 'none', this.elapsed, {
        tired: tiredVal,
        action: curAction,
      });
    }

    // Check entering city for Stage 4 progression
    if (!this.saveData.visitedCity && this.playerZ < -116) {
      this.saveData.visitedCity = true;
      this.showToast('Welcome to the City! Better jobs & higher living costs.', 'gain');
      this.updateProgression();
      this.saveNow();
    }

    this.updateNearbyInteractables();
    this.updateCamera(dt);

    // Throttled HUD snapshot push (~12 Hz so React never bogs down WebGL)
    this.snapTimer += dt;
    if (this.snapTimer >= 0.085) {
      this.snapTimer = 0;
      this.emitSnapshot();
    }
  }

  private updatePlayerOnFoot(dt: number): void {
    let inputX = this.joyX;
    let inputY = this.joyY; // negative = forward on screen joystick
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputY += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;

    const mag = Math.hypot(inputX, inputY);
    if (mag > 1) {
      inputX /= mag;
      inputY /= mag;
    }

    const tiredVal = this.getFatigueLevel();
    const wantRun = this.mobileRun || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const canRun = this.saveData.energy >= 14 && this.saveData.thirst >= 8;
    const isRunning = wantRun && canRun;
    if (wantRun && !canRun && mag > 0.15 && this.tiredSprintWarnCooldown <= 0) {
      this.showToast(
        this.saveData.thirst < 8
          ? 'Piyas se bura haal — pani piyein!'
          : 'Thak gaye ho — araam karo ya so jao!',
        'warn'
      );
      this.tiredSprintWarnCooldown = 7;
    }
    // Realistic fatigue slowdown when tired / hungry / thirsty
    const fatiguedWalk =
      this.saveData.energy < 12 || this.saveData.thirst < 6 || this.saveData.hunger < 6
        ? 2.35
        : this.saveData.energy < 30 || this.saveData.thirst < 20 || this.saveData.hunger < 20
          ? 3.15
          : 4.2;
    const maxSpeed = isRunning ? 7.6 : fatiguedWalk;

    if (mag > 0.08) {
      // Move relative to camera yaw
      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      const moveX = rightX * inputX + forwardX * -inputY;
      const moveZ = rightZ * inputX + forwardZ * -inputY;
      const len = Math.hypot(moveX, moveZ) || 1;
      const nx = moveX / len;
      const nz = moveZ / len;

      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, maxSpeed * Math.min(1, mag), 10, dt);
      const stepX = this.playerX + nx * this.playerSpeed * dt;
      const stepZ = this.playerZ + nz * this.playerSpeed * dt;
      const [rx, rz] = this.resolveCollisions(stepX, stepZ, this.playerY, 0.36);
      this.playerX = rx;
      this.playerZ = rz;

      const targetYaw = Math.atan2(nx, nz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 11);

      if (isRunning) {
        this.saveData.energy = Math.max(0, this.saveData.energy - dt * 1.65);
        this.saveData.thirst = Math.max(0, this.saveData.thirst - dt * 0.6);
        this.saveData.hunger = Math.max(0, this.saveData.hunger - dt * 0.22);
        this.saveData.freshness = Math.max(0, this.saveData.freshness - dt * 0.075);
      } else {
        this.saveData.energy = Math.max(0, this.saveData.energy - dt * 0.09);
        this.saveData.thirst = Math.max(0, this.saveData.thirst - dt * 0.05);
      }
      this.audio.playStep(dt, this.playerSpeed, isRunning);
    } else {
      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, 0, 12, dt);
      // Standing still lets you catch your breath slowly if hunger & thirst aren't critical
      if (this.saveData.hunger > 20 && this.saveData.thirst > 20 && this.saveData.energy < 32) {
        this.saveData.energy = Math.min(32, this.saveData.energy + dt * 0.45);
      }
    }

    // Gravity & ground/stair elevation
    const groundY = this.getGroundHeight(this.playerX, this.playerZ, this.playerY);
    this.playerVy -= 18.5 * dt;
    this.playerY += this.playerVy * dt;
    if (this.playerY <= groundY) {
      this.playerY = groundY;
      this.playerVy = 0;
      this.isGrounded = true;
    } else if (this.playerY - groundY < 0.25 && this.playerVy <= 0) {
      this.playerY = groundY;
      this.playerVy = 0;
      this.isGrounded = true;
    }

    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    const footJobDef = this.activeJob ? JOBS.find((j) => j.id === this.activeJob!.jobId) : undefined;
    const carryPose = !!this.activeJob?.carrying && (!footJobDef?.mode || footJobDef.mode === 'cargo');
    this.playerRig.animate(dt, this.playerSpeed, isRunning, this.isGrounded, carryPose, false, this.elapsed, {
      tired: tiredVal,
      action: this.actionAnim,
    });
  }

  private updateDriving(dt: number): void {
    const v = this.activeVehicle!;
    let throttle = this.mobileGas;
    let steerInput = this.mobileSteer;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) throttle -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steerInput += 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steerInput -= 1;
    throttle = THREE.MathUtils.clamp(throttle, -1, 1);
    steerInput = THREE.MathUtils.clamp(steerInput, -1, 1);

    if (throttle > 0.05) {
      v.speed += v.def.accel * throttle * dt;
    } else if (throttle < -0.05) {
      v.speed += v.def.accel * throttle * 0.72 * dt;
    } else {
      v.speed *= Math.max(0, 1 - dt * 2.6);
    }
    v.speed = THREE.MathUtils.clamp(v.speed, -v.def.maxSpeed * 0.35, v.def.maxSpeed);

    if (Math.abs(v.speed) > 0.3) {
      const dirSign = v.speed >= 0 ? 1 : -1;
      v.yaw += steerInput * v.def.turnSpeed * dirSign * Math.min(1, Math.abs(v.speed) / 4.5) * dt;
    }

    const vx = Math.sin(v.yaw) * v.speed;
    const vz = Math.cos(v.yaw) * v.speed;
    const [rx, rz] = this.resolveCollisions(v.x + vx * dt, v.z + vz * dt, v.y, Math.max(0.7, v.def.width * 0.58));
    if (Math.abs(rx - (v.x + vx * dt)) > 0.02 || Math.abs(rz - (v.z + vz * dt)) > 0.02) {
      v.speed *= 0.25;
    }
    v.x = rx;
    v.z = rz;
    v.y = this.getGroundHeight(v.x, v.z, v.y) + 0.02;

    v.model.group.position.set(v.x, v.y, v.z);
    v.model.group.rotation.y = v.yaw;
    v.model.wheels.forEach((w) => {
      w.rotation.x += v.speed * dt * 2.8;
    });

    // Place seated player inside/on vehicle
    _v1.copy(v.model.seatOffset).applyAxisAngle(_v2.set(0, 1, 0), v.yaw);
    this.playerX = v.x + _v1.x;
    this.playerY = v.y + _v1.y;
    this.playerZ = v.z + _v1.z;
    this.playerYaw = v.yaw;
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = v.yaw;
    this.playerRig.animate(dt, 0, false, true, false, true, this.elapsed);

    // Smooth camera follows vehicle heading gently ONLY when player hasn't manually turned camera recently
    if (Math.abs(v.speed) > 2.2 && this.elapsed - this.lastOrbitTime > 1.8) {
      const targetCam = v.yaw + Math.PI;
      let diff = targetCam - this.targetCamYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.targetCamYaw += diff * Math.min(1, dt * 2.4);
    }

    this.audio.updateEngine(true, v.speed / v.def.maxSpeed, v.def.id === 'bicycle');
  }

  private getInsideBuildingZone(): WorldData['interiors'][number] | null {
    for (let i = 0; i < this.world.interiors.length; i++) {
      const z = this.world.interiors[i];
      if (
        this.playerX >= z.minX && this.playerX <= z.maxX &&
        this.playerY >= z.minY && this.playerY <= z.maxY &&
        this.playerZ >= z.minZ && this.playerZ <= z.maxZ
      ) {
        return z;
      }
    }
    return null;
  }

  private clampCameraAgainstWalls(px: number, py: number, pz: number, camPos: THREE.Vector3): void {
    const dx = camPos.x - px;
    const dy = camPos.y - py;
    const dz = camPos.z - pz;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.05) return;
    // Sample along ray from player head toward camera; pull forward if a tall wall blocks view
    const steps = 6;
    let bestT = 1.0;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = px + dx * t;
      const sy = py + dy * t;
      const sz = pz + dz * t;
      let hit = false;
      for (let i = 0; i < this.world.colliders.length; i++) {
        const c = this.world.colliders[i];
        if (!c.active) continue;
        // Skip low furniture / curbs / beds so camera floats cleanly over them
        if (c.maxY - c.minY < 1.65) continue;
        if (
          sx >= c.minX - 0.18 && sx <= c.maxX + 0.18 &&
          sz >= c.minZ - 0.18 && sz <= c.maxZ + 0.18 &&
          sy >= c.minY && sy <= c.maxY
        ) {
          hit = true;
          break;
        }
      }
      if (hit) {
        bestT = Math.max(0.28, (s - 1) / steps);
        break;
      }
    }
    if (bestT < 1.0) {
      camPos.set(px + dx * bestT, py + dy * bestT, pz + dz * bestT);
    }
  }

  private updateCamera(dt: number): void {
    const isDriving = !!this.activeVehicle;
    const room = this.getInsideBuildingZone();
    const inside = room !== null;

    // Smooth shortest-angle yaw damping (silky camera turns, zero whips or snaps)
    let yawDiff = this.targetCamYaw - this.camYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.camYaw += yawDiff * (1 - Math.exp(-13 * dt));

    // Smoothly adjust distance entering/exiting buildings & vehicles
    const targetDist = inside ? 2.65 : isDriving ? this.camDist + 1.6 : this.camDist;
    this.curCamDist = THREE.MathUtils.damp(this.curCamDist, targetDist, 9, dt);

    const groundRefY = this.isGrounded || isDriving ? this.playerY : Math.min(this.camFocusY - 1.45, this.playerY);
    const targetH = inside ? 1.46 : isDriving ? 1.5 : 1.45;
    this.camFocusY = THREE.MathUtils.damp(this.camFocusY, groundRefY + targetH, 8, dt);

    // Keep FOV steady — zero zoom-pumping sickness
    if (Math.abs(this.camera.fov - 60) > 0.05) {
      this.camera.fov = 60;
      this.camera.updateProjectionMatrix();
    }

    _camTarget.set(this.playerX, this.camFocusY, this.playerZ);
    const pitch = inside ? 0.22 : this.camPitch;
    const horiz = Math.cos(pitch) * this.curCamDist;
    const vert = Math.sin(pitch) * this.curCamDist;
    _camPos.set(
      this.playerX + Math.sin(this.camYaw) * horiz,
      this.camFocusY + vert,
      this.playerZ + Math.cos(this.camYaw) * horiz
    );

    if (room) {
      // Keep camera comfortably inside the room's inner walls & below ceiling
      const pad = 0.34;
      _camPos.x = THREE.MathUtils.clamp(_camPos.x, room.minX + pad, room.maxX - pad);
      _camPos.z = THREE.MathUtils.clamp(_camPos.z, room.minZ + pad, room.maxZ - pad);
      _camPos.y = Math.min(_camPos.y, room.maxY - 0.38);
    } else {
      // Outdoors: prevent camera from clipping behind tall building walls
      this.clampCameraAgainstWalls(this.playerX, this.camFocusY, this.playerZ, _camPos);
    }

    if (!this.camInitialized) {
      this.camera.position.copy(_camPos);
      this.camInitialized = true;
    } else {
      const alpha = 1 - Math.exp(-12 * dt);
      this.camera.position.lerp(_camPos, alpha);
    }
    this.camera.lookAt(_camTarget);
  }

  private updateLightingAndWeather(dt: number): void {
    const t = this.saveData.timeOfDay;
    const isRain = this.saveData.weather === 'rain';
    // Daytime arc 6..18
    let dayFactor = 0;
    if (t >= 6 && t <= 18) {
      dayFactor = Math.sin(((t - 6) / 12) * Math.PI);
    }
    const duskFactor = Math.max(0, 1 - Math.abs(t - 17.6) / 2.2) + Math.max(0, 1 - Math.abs(t - 6.4) / 2.0);
    const isNight = dayFactor < 0.22;

    if (isRain) {
      _fogColor.copy(_skyRain).lerp(_skyNight, isNight ? 0.55 : 0.08);
      this.sunLight.intensity = 0.65;
      this.hemiLight.intensity = 0.62;
    } else {
      _fogColor.copy(_skyNight).lerp(_skyDay, dayFactor).lerp(_skySunset, Math.min(0.75, duskFactor * 0.72));
      _sunColor.copy(_sunNight).lerp(_sunDay, dayFactor).lerp(_sunSunset, Math.min(0.65, duskFactor * 0.68));
      this.sunLight.color.copy(_sunColor);
      this.sunLight.intensity = 0.35 + dayFactor * 1.65;
      this.hemiLight.intensity = 0.3 + dayFactor * 0.5;
    }

    this.scene.background = _fogColor;
    (this.scene.fog as THREE.FogExp2).color.copy(_fogColor);
    (this.scene.fog as THREE.FogExp2).density = isRain ? 0.0125 : isNight ? 0.0102 : 0.0086;

    // Streetlamps & warm dhaba lanterns glow at dusk/night
    const lampStrength = isNight ? 1.0 : duskFactor > 0.35 ? 0.65 : 0.0;
    for (let i = 0; i < this.world.nightLights.length; i++) {
      this.world.nightLights[i].intensity = lampStrength * 9.5;
    }
    for (let i = 0; i < this.world.lampBulbs.length; i++) {
      const mat = this.world.lampBulbs[i].material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.15 + lampStrength * 2.1;
    }

    // Rain animation around player
    if (isRain) {
      this.rainPoints.visible = true;
      const posAttr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let ry = posAttr.getY(i) - 18 * dt;
        if (ry < 0) ry = 18;
        posAttr.setY(i, ry);
      }
      posAttr.needsUpdate = true;
      this.rainPoints.position.set(this.playerX, 0, this.playerZ);
    } else {
      this.rainPoints.visible = false;
    }
  }

  private updateNearbyInteractables(): void {
    // Check active job waypoint first (including picking up / dropping off passengers from inside taxi!)
    if (this.activeJob) {
      const def = JOBS.find((j) => j.id === this.activeJob!.jobId);
      const isVehicleJob = def?.mode === 'taxi' || def?.id === 'delivery_rider';
      const maxDist = isVehicleJob && this.activeVehicle ? 6.5 : def?.mode === 'taxi' ? 5.2 : 3.6;
      const dJob = Math.hypot(this.playerX - this.activeJob.targetX, this.playerZ - this.activeJob.targetZ);
      if (dJob < maxDist && Math.abs(this.playerY - this.activeJob.targetY) < 2.6) {
        const label =
          def?.mode === 'taxi'
            ? this.activeJob.carrying
              ? 'Drop Off Sawari'
              : 'Pick Up Sawari'
            : def?.mode === 'service'
              ? this.activeJob.carrying
                ? 'Finish Repair / Check'
                : 'Start Inspection'
              : this.activeJob.carrying
                ? 'Deliver Load'
                : 'Pick Up Load';
        this.nearestInteract = {
          id: 'job_step',
          label,
          sublabel: `${this.activeJob.step}/${this.activeJob.totalSteps} · ${this.activeJob.targetLabel}`,
          kind: 'job',
        };
        this.nearestInteractIdx = -1;
        return;
      }
    }

    // Suppress foot-only interactions while driving
    if (this.activeVehicle) {
      this.nearestInteractIdx = -1;
      this.nearestNpcLabel = null;
      this.nearestInteract = null;
      this.nearestVehicle = null;
      return;
    }

    // Check closest static interactable
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < this.world.interactables.length; i++) {
      const pt = this.world.interactables[i];
      if (Math.abs(this.playerY - pt.pos.y) > 2.2) continue;
      const d = Math.hypot(this.playerX - pt.pos.x, this.playerZ - pt.pos.z);
      if (d < pt.radius && d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    this.nearestInteractIdx = bestIdx;
    this.nearestNpcLabel = null;
    if (bestIdx >= 0) {
      const pt = this.world.interactables[bestIdx];
      if (pt.actionType === 'door' && pt.doorId) {
        const door = this.world.doors.find((d) => d.id === pt.doorId);
        this.nearestInteract = {
          ...pt.prompt,
          label: door?.open ? `Close ${door.label}` : `Open ${door?.label ?? 'Door'}`,
        };
      } else if (pt.actionType === 'farm_plot' && typeof pt.plotIndex === 'number') {
        const plot = this.saveData.farmPlots[pt.plotIndex];
        const cdef = plot?.crop ? CROP_DEFS.find((c) => c.id === plot.crop) : null;
        if (!plot || plot.stage === 'empty') {
          this.nearestInteract = { id: pt.id, label: `Khet Plot ${pt.plotIndex + 1}: Beejna`, sublabel: 'Choose crop or sabzi to plant', kind: 'life' };
        } else if (plot.stage === 'needs_water') {
          this.nearestInteract = { id: pt.id, label: `Pani Dein (${cdef?.localName ?? 'Crop'})`, sublabel: 'Water to start growing', kind: 'life' };
        } else if (plot.stage === 'growing') {
          this.nearestInteract = { id: pt.id, label: `${cdef?.localName ?? 'Crop'} (${Math.round(plot.progress)}%)`, sublabel: 'Growing — sleep speeds up!', kind: 'life' };
        } else {
          this.nearestInteract = { id: pt.id, label: `Katna: ${cdef?.localName ?? 'Crop'}!`, sublabel: `+${cdef?.yieldCount ?? 3} into your Bag`, kind: 'life' };
        }
      } else if (pt.actionType === 'animal' && pt.animalAction) {
        const ac = this.saveData.animalCare;
        if (pt.animalAction === 'feed_buffalo') {
          this.nearestInteract = ac.buffaloProgress >= 100
            ? { id: pt.id, label: 'Doodh Tayar Hai!', sublabel: 'Go to milking spot for +2 Doodh', kind: 'life' }
            : ac.buffaloFed
              ? { id: pt.id, label: `Bhains Fed (${Math.round(ac.buffaloProgress)}%)`, sublabel: 'Making fresh milk...', kind: 'life' }
              : { id: pt.id, label: 'Bhains: Chara & Pani', sublabel: 'PKR 60 · Feed to make milk', kind: 'life' };
        } else if (pt.animalAction === 'milk_buffalo') {
          this.nearestInteract = ac.buffaloProgress >= 100
            ? { id: pt.id, label: 'Doodh Nikalein (+2)', sublabel: 'Fresh milk straight into Bag!', kind: 'life' }
            : { id: pt.id, label: 'Doodh Abhi Tayar Nahi', sublabel: ac.buffaloFed ? `${Math.round(ac.buffaloProgress)}% ready` : 'Feed chara & pani first', kind: 'life' };
        } else if (pt.animalAction === 'feed_hens') {
          this.nearestInteract = ac.hensProgress >= 100
            ? { id: pt.id, label: 'Anday Tayar Hain!', sublabel: 'Go to egg spot for +3 Anday', kind: 'life' }
            : ac.hensFed
              ? { id: pt.id, label: `Murghian Fed (${Math.round(ac.hensProgress)}%)`, sublabel: 'Laying desi eggs...', kind: 'life' }
              : { id: pt.id, label: 'Murghi: Dana & Pani', sublabel: 'PKR 30 · Feed for desi eggs', kind: 'life' };
        } else {
          this.nearestInteract = ac.hensProgress >= 100
            ? { id: pt.id, label: 'Anday Uthayein (+3)', sublabel: 'Fresh desi eggs into Bag!', kind: 'life' }
            : { id: pt.id, label: 'Anday Abhi Tayar Nahi', sublabel: ac.hensFed ? `${Math.round(ac.hensProgress)}% ready` : 'Give dana & pani first', kind: 'life' };
        }
      } else {
        this.nearestInteract = pt.prompt;
      }
    } else {
      // Free-roam social check: Talk to nearby villagers or city NPCs!
      let closestNpc: string | null = null;
      let closestNpcDist = 2.9;
      for (let i = 0; i < this.stationaryNpcs.length; i++) {
        const npc = this.stationaryNpcs[i];
        if (Math.abs(this.playerY - npc.y) > 1.8) continue;
        const d = Math.hypot(this.playerX - npc.x, this.playerZ - npc.z);
        if (d < closestNpcDist) {
          closestNpcDist = d;
          closestNpc = npc.role;
        }
      }
      for (let i = 0; i < this.npcs.length; i++) {
        const npc = this.npcs[i];
        const d = Math.hypot(this.playerX - npc.x, this.playerZ - npc.z);
        if (d < closestNpcDist) {
          closestNpcDist = d;
          closestNpc = this.getZone(this.playerZ) === 'city' ? 'Citizen' : 'Villager';
        }
      }
      if (closestNpc) {
        this.nearestNpcLabel = closestNpc;
        this.nearestInteract = {
          id: 'talk_npc',
          label: `Talk to ${closestNpc}`,
          sublabel: 'Say Assalam-o-Alaikum (+Mood)',
          kind: 'talk',
        };
      } else {
        this.nearestInteract = null;
      }
    }

    // Check closest owned vehicle
    let bestVeh: OwnedVehicleEntity | null = null;
    let bestVDist = 3.2;
    this.ownedVehicles.forEach((v) => {
      const d = Math.hypot(this.playerX - v.x, this.playerZ - v.z);
      if (d < bestVDist) {
        bestVDist = d;
        bestVeh = v;
      }
    });
    this.nearestVehicle = bestVeh;
  }

  private getInsideBuilding(): string | null {
    for (let i = 0; i < this.world.interiors.length; i++) {
      const z = this.world.interiors[i];
      if (
        this.playerX >= z.minX && this.playerX <= z.maxX &&
        this.playerY >= z.minY && this.playerY <= z.maxY &&
        this.playerZ >= z.minZ && this.playerZ <= z.maxZ
      ) {
        return z.name;
      }
    }
    return null;
  }

  private emitSnapshot(): void {
    const stageDef = STAGES.find((s) => s.stage === this.saveData.stage) ?? STAGES[0];
    const markers: MinimapMarker[] = [...this.world.markers];
    this.ownedVehicles.forEach((v) => {
      markers.push({ x: v.x, z: v.z, label: v.def.name, kind: 'vehicle' });
    });
    if (this.activeJob) {
      markers.push({ x: this.activeJob.targetX, z: this.activeJob.targetZ, label: 'Task', kind: 'target' });
    } else if (this.trackedGoal) {
      markers.push({ x: this.trackedGoal.x, z: this.trackedGoal.z, label: this.trackedGoal.label, kind: 'target' });
    }

    this.onSnapshot({
      started: this.started,
      hasSave: this.hasSave,
      cash: Math.round(this.saveData.cash),
      bank: Math.round(this.saveData.bank),
      totalEarned: Math.round(this.saveData.totalEarned),
      totalExpenses: Math.round(this.saveData.totalExpenses),
      day: this.saveData.day,
      timeOfDay: this.saveData.timeOfDay,
      energy: Math.round(this.saveData.energy),
      hunger: Math.round(this.saveData.hunger),
      thirst: Math.round(this.saveData.thirst),
      mood: Math.round(this.saveData.mood),
      freshness: Math.round(this.saveData.freshness),
      fatigueLevel: this.getFatigueLevel(),
      sleepFade: this.sleepFade,
      sleepText: this.sleepText,
      actionAnim: this.sleepPhase !== 'none' ? 'sleep' : this.actionAnim,
      zone: this.getZone(this.playerZ),
      weather: this.saveData.weather,
      stage: this.saveData.stage,
      stageTitle: stageDef.title,
      stageGoal: stageDef.goal,
      insideBuilding: this.getInsideBuilding(),
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      inVehicle: this.activeVehicle ? this.activeVehicle.def.id : null,
      vehicleSpeedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 3.6) : 0,
      isRunning:
        (this.mobileRun || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
        this.saveData.energy >= 14 &&
        this.saveData.thirst >= 8,
      muted: this.audio.isMuted(),
      currentOutfit: this.saveData.currentOutfit,
      ownedOutfits: [...this.saveData.ownedOutfits],
      ownedVehicles: [...this.saveData.ownedVehicles],
      rentedFlat: this.saveData.rentedFlat,
      villageHomeLevel: this.saveData.villageHomeLevel ?? 1,
      ownedProperties: [...this.saveData.ownedProperties],
      ownedBusinesses: [...this.saveData.ownedBusinesses],
      businessLevels: { ...this.saveData.businessLevels },
      inventory: { ...this.saveData.inventory },
      farmPlots: this.saveData.farmPlots.map((p) => ({ ...p })),
      activePlotIndex: this.activePlotIndex,
      animalCare: { ...this.saveData.animalCare },
      jobCounts: { ...this.saveData.jobCounts },
      activeJob: this.activeJob ? { ...this.activeJob } : null,
      trackedLabel: this.activeJob ? null : this.trackedGoal?.label ?? null,
      targetDistanceM: this.activeJob
        ? Math.round(Math.hypot(this.playerX - this.activeJob.targetX, this.playerZ - this.activeJob.targetZ))
        : this.trackedGoal
          ? Math.round(Math.hypot(this.playerX - this.trackedGoal.x, this.playerZ - this.trackedGoal.z))
          : null,
      interactPrompt: this.nearestInteract,
      vehiclePrompt: this.activeVehicle ? `Exit ${this.activeVehicle.def.name}` : this.nearestVehicle ? `Drive ${this.nearestVehicle.def.name}` : null,
      openPanel: this.openPanel,
      toast: this.toast ? { id: this.toast.id, text: this.toast.text, tone: this.toast.tone } : null,
      markers,
    });
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
    this.audio.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
