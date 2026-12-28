import * as THREE from 'three';
import { OUTFITS, OutfitId, VehicleType } from './types';
import { TextureLibrary } from './textures';

export interface HumanRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  carryProp: THREE.Mesh;
  shirtMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  waistcoatMesh: THREE.Mesh;
  kameezSkirt: THREE.Mesh;
  applyOutfit: (id: OutfitId) => void;
  animate: (
    dt: number,
    speed: number,
    isRunning: boolean,
    isGrounded: boolean,
    carrying: boolean,
    seated: boolean,
    time: number,
    lifeOpts?: { tired?: number; action?: 'none' | 'eat' | 'drink' | 'sleep' }
  ) => void;
}

export function createHumanRig(
  textures: TextureLibrary,
  outfitId: OutfitId,
  options?: { skinColor?: number; hairColor?: number; isFemale?: boolean }
): HumanRig {
  const root = new THREE.Group();
  const skinColor = options?.skinColor ?? 0xb47f57;
  const hairColor = options?.hairColor ?? 0x1c1714;
  const outfit = OUTFITS.find((o) => o.id === outfitId) ?? OUTFITS[0];

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, metalness: 0.0 });
  const faceMat = new THREE.MeshStandardMaterial({ map: textures.faceSkin, roughness: 0.68, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: outfit.shirtColor, roughness: 0.82, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: outfit.pantsColor, roughness: 0.84, metalness: 0.0 });
  const accentMat = new THREE.MeshStandardMaterial({ color: outfit.accentColor, roughness: 0.78, metalness: 0.04 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: outfit.shoeColor, roughness: 0.55, metalness: 0.08 });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.52 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Hips at realistic human height (~0.94m)
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.21), pantsMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Torso (realistic V-taper human chest)
  const torso = new THREE.Group();
  torso.position.y = 0.07;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.22), shirtMat);
  chest.position.y = 0.24;
  chest.castShadow = true;
  torso.add(chest);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.07, 10), shirtMat);
  collar.position.y = 0.47;
  torso.add(collar);

  // Kameez lower skirt (shown for shalwar outfits)
  const kameezSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.34, 0.23), shirtMat);
  kameezSkirt.position.y = -0.1;
  kameezSkirt.castShadow = true;
  torso.add(kameezSkirt);

  // Waistcoat / jacket overlay (shown for executive suit)
  const waistcoatMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.24), accentMat);
  waistcoatMesh.position.y = 0.23;
  waistcoatMesh.castShadow = true;
  torso.add(waistcoatMesh);

  // Neck & Head
  const head = new THREE.Group();
  head.position.y = 0.52;
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.1, 10), skinMat);
  neck.position.y = 0.02;
  head.add(neck);

  // Sculpted human head box-rounded proportions (front face uses +Z)
  const headMaterials = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.23, 0.205), headMaterials);
  skull.position.y = 0.17;
  skull.castShadow = true;
  head.add(skull);

  const hairCap = new THREE.Mesh(new THREE.BoxGeometry(0.198, 0.085, 0.218), hairMat);
  hairCap.position.set(0, 0.265, -0.01);
  head.add(hairCap);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.16, 0.06), hairMat);
  hairBack.position.set(0, 0.19, -0.092);
  head.add(hairBack);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.05, 0.032), skinMat);
  nose.position.set(0, 0.155, 0.105);
  head.add(nose);

  // Arms
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.23, 0.42, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.064, 8, 8), shirtMat);
    arm.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.29, 8), shirtMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.y = -0.29;
    arm.add(forearm);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.25, 8), skinMat);
    lower.position.y = -0.125;
    lower.castShadow = true;
    forearm.add(lower);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.04), skinMat);
    hand.position.y = -0.27;
    forearm.add(hand);

    torso.add(arm);
    return { arm, forearm };
  };

  const lA = makeArm(-1);
  const rA = makeArm(1);

  // Legs
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.098, -0.03, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.43, 8), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.y = -0.43;
    leg.add(shin);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.042, 0.41, 8), pantsMat);
    calf.position.y = -0.205;
    calf.castShadow = true;
    shin.add(calf);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.07, 0.22), shoeMat);
    shoe.position.set(0, -0.445, 0.045);
    shoe.castShadow = true;
    shin.add(shoe);

    hips.add(leg);
    return { leg, shin };
  };

  const lL = makeLeg(-1);
  const rL = makeLeg(1);

  // Carry prop (for jobs: wheat/bricks/parcels/trays/files)
  const carryProp = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.24, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xb05a3a, roughness: 0.78 })
  );
  carryProp.position.set(0, 0.22, 0.36);
  carryProp.visible = false;
  carryProp.castShadow = true;
  torso.add(carryProp);

  const applyOutfit = (id: OutfitId) => {
    const o = OUTFITS.find((x) => x.id === id) ?? OUTFITS[0];
    shirtMat.color.setHex(o.shirtColor);
    pantsMat.color.setHex(o.pantsColor);
    accentMat.color.setHex(o.accentColor);
    shoeMat.color.setHex(o.shoeColor);
    kameezSkirt.visible = o.style === 'shalwar';
    waistcoatMesh.visible = o.style === 'suit';
  };
  applyOutfit(outfitId);

  let phase = Math.random() * Math.PI * 2;
  const animate = (
    dt: number,
    speed: number,
    isRunning: boolean,
    isGrounded: boolean,
    carrying: boolean,
    seated: boolean,
    time: number,
    lifeOpts?: { tired?: number; action?: 'none' | 'eat' | 'drink' | 'sleep' }
  ) => {
    const action = lifeOpts?.action ?? 'none';
    const tired = THREE.MathUtils.clamp(lifeOpts?.tired ?? 0, 0, 1);
    carryProp.visible = carrying && !seated && action !== 'sleep';

    if (action === 'sleep') {
      hips.position.y = THREE.MathUtils.damp(hips.position.y, 0.56, 8, dt);
      hips.rotation.x = THREE.MathUtils.damp(hips.rotation.x, -Math.PI / 2, 8, dt);
      const sleepBreath = Math.sin(time * 1.4);
      torso.rotation.x = sleepBreath * 0.025;
      torso.rotation.y = 0;
      head.rotation.x = 0.08 + sleepBreath * 0.02;
      lL.leg.rotation.x = 0.08;
      rL.leg.rotation.x = -0.05;
      lL.shin.rotation.x = 0.1;
      rL.shin.rotation.x = 0.14;
      lA.arm.rotation.x = -0.15;
      rA.arm.rotation.x = -0.25;
      lA.forearm.rotation.x = -0.25;
      rA.forearm.rotation.x = -0.5;
      return;
    } else {
      hips.rotation.x = THREE.MathUtils.damp(hips.rotation.x, 0, 10, dt);
    }

    if (seated) {
      hips.position.y = 0.74;
      torso.rotation.x = 0.12 + tired * 0.12;
      lL.leg.rotation.x = -1.35;
      rL.leg.rotation.x = -1.35;
      lL.shin.rotation.x = 1.25;
      rL.shin.rotation.x = 1.25;
      lA.arm.rotation.x = -0.85;
      rA.arm.rotation.x = -0.85;
      lA.forearm.rotation.x = -0.35;
      rA.forearm.rotation.x = -0.35;
      head.rotation.x = tired * 0.18;
      return;
    }

    if (!isGrounded) {
      torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, 0.14, 10, dt);
      lL.leg.rotation.x = THREE.MathUtils.damp(lL.leg.rotation.x, -0.45, 10, dt);
      rL.leg.rotation.x = THREE.MathUtils.damp(rL.leg.rotation.x, 0.35, 10, dt);
      lL.shin.rotation.x = 0.65;
      rL.shin.rotation.x = 0.45;
      lA.arm.rotation.x = THREE.MathUtils.damp(lA.arm.rotation.x, -0.6, 10, dt);
      rA.arm.rotation.x = THREE.MathUtils.damp(rA.arm.rotation.x, 0.35, 10, dt);
      return;
    }

    if (speed > 0.35) {
      const rate = (isRunning ? 12.5 : 7.8) * (1 - tired * 0.28);
      phase += dt * rate;
      const swing = (isRunning ? 0.85 : 0.48) * (1 - tired * 0.2);
      const armSwing = carrying ? 0.08 : swing * 0.82;
      const s = Math.sin(phase);
      const c = Math.cos(phase);

      hips.position.y = 0.94 - tired * 0.03 + Math.abs(s) * (isRunning ? 0.055 : 0.025);
      torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, (isRunning ? 0.18 : 0.06) + tired * 0.18, 12, dt);
      torso.rotation.y = s * 0.08;

      lL.leg.rotation.x = s * swing;
      rL.leg.rotation.x = -s * swing;
      lL.shin.rotation.x = Math.max(0, -c * (isRunning ? 0.9 : 0.55));
      rL.shin.rotation.x = Math.max(0, c * (isRunning ? 0.9 : 0.55));

      if (carrying) {
        lA.arm.rotation.x = -1.1;
        rA.arm.rotation.x = -1.1;
        lA.forearm.rotation.x = -0.35;
        rA.forearm.rotation.x = -0.35;
      } else {
        lA.arm.rotation.x = -s * armSwing;
        rA.arm.rotation.x = s * armSwing;
        lA.forearm.rotation.x = -0.25 - Math.max(0, s) * 0.4;
        rA.forearm.rotation.x = -0.25 - Math.max(0, -s) * 0.4;
      }
      head.rotation.x = isRunning ? -0.1 : tired * 0.2;
    } else {
      // Natural breathing idle (heavier panting when tired)
      const breathRate = 2.1 + tired * 2.2;
      const breathAmp = 0.008 + tired * 0.015;
      const breath = Math.sin(time * breathRate);
      hips.position.y = THREE.MathUtils.damp(hips.position.y, 0.94 - tired * 0.035 + breath * breathAmp, 10, dt);
      torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, tired * 0.18 + breath * (0.015 + tired * 0.025), 8, dt);
      torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, 0, 8, dt);
      lL.leg.rotation.x = THREE.MathUtils.damp(lL.leg.rotation.x, 0, 10, dt);
      rL.leg.rotation.x = THREE.MathUtils.damp(rL.leg.rotation.x, 0, 10, dt);
      lL.shin.rotation.x = THREE.MathUtils.damp(lL.shin.rotation.x, 0, 10, dt);
      rL.shin.rotation.x = THREE.MathUtils.damp(rL.shin.rotation.x, 0, 10, dt);
      const armRest = carrying ? -1.05 : tired * 0.08;
      lA.arm.rotation.x = THREE.MathUtils.damp(lA.arm.rotation.x, armRest, 10, dt);
      rA.arm.rotation.x = THREE.MathUtils.damp(rA.arm.rotation.x, armRest, 10, dt);
      lA.forearm.rotation.x = THREE.MathUtils.damp(lA.forearm.rotation.x, carrying ? -0.35 : -0.12, 10, dt);
      rA.forearm.rotation.x = THREE.MathUtils.damp(rA.forearm.rotation.x, carrying ? -0.35 : -0.12, 10, dt);
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, tired * 0.22 + breath * tired * 0.04, 8, dt);
    }

    // Override right arm & head for realistic eating / drinking gesture!
    if (action === 'eat') {
      const chew = Math.sin(time * 9.0);
      rA.arm.rotation.x = THREE.MathUtils.damp(rA.arm.rotation.x, -1.55 + chew * 0.16, 14, dt);
      rA.forearm.rotation.x = THREE.MathUtils.damp(rA.forearm.rotation.x, -1.15 + chew * 0.18, 14, dt);
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, 0.12 + chew * 0.05, 12, dt);
    } else if (action === 'drink') {
      const sip = Math.sin(time * 4.5);
      rA.arm.rotation.x = THREE.MathUtils.damp(rA.arm.rotation.x, -1.85 + sip * 0.06, 14, dt);
      rA.forearm.rotation.x = THREE.MathUtils.damp(rA.forearm.rotation.x, -1.05, 14, dt);
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, -0.22 + sip * 0.04, 12, dt);
    }
  };

  return {
    root,
    hips,
    torso,
    head,
    leftArm: lA.arm,
    rightArm: rA.arm,
    leftForearm: lA.forearm,
    rightForearm: rA.forearm,
    leftLeg: lL.leg,
    rightLeg: rL.leg,
    leftShin: lL.shin,
    rightShin: rL.shin,
    carryProp,
    shirtMat,
    pantsMat,
    accentMat,
    shoeMat,
    waistcoatMesh,
    kameezSkirt,
    applyOutfit,
    animate,
  };
}

export interface VehicleModel {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  headlights: THREE.Mesh[];
  seatOffset: THREE.Vector3;
}

function makeWheel(radius: number, width: number, rimColor = 0xb8bec4): THREE.Group {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.9, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.28, metalness: 0.85 });
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.015, 10), rimMat);
  rim.rotation.z = Math.PI / 2;
  g.add(rim);
  return g;
}

export function createVehicleModel(type: VehicleType, textures: TextureLibrary, paintOverride?: number): VehicleModel {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const headlights: THREE.Mesh[] = [];

  const metalDark = new THREE.MeshStandardMaterial({ color: 0x222529, roughness: 0.55, metalness: 0.65 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd9dde0, roughness: 0.2, metalness: 0.92 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x1e2c3a,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
  });
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffe49e,
    emissiveIntensity: 0.25,
    roughness: 0.15,
  });
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xa11c1c,
    emissive: 0xd92626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1c1816, roughness: 0.8 });

  // Ground shadow decal
  const shadowScale = type === 'bicycle' || type === 'motorcycle' ? [1.2, 2.5] : type === 'rickshaw' ? [2.1, 3.2] : [2.6, 4.9];
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowScale[0], shadowScale[1]),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  let seatOffset = new THREE.Vector3(0, 0.2, 0);

  if (type === 'bicycle') {
    const frameMat = new THREE.MeshStandardMaterial({ color: paintOverride ?? 0x1e3528, roughness: 0.42, metalness: 0.6 });
    const wF = makeWheel(0.36, 0.06, 0xd4d8dc);
    wF.position.set(0, 0.36, 0.62);
    const wR = makeWheel(0.36, 0.06, 0xd4d8dc);
    wR.position.set(0, 0.36, -0.62);
    group.add(wF, wR);
    wheels.push(wF, wR);

    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), frameMat);
    topTube.rotation.x = Math.PI / 2;
    topTube.position.set(0, 0.74, 0.05);
    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.54, 8), frameMat);
    seatPost.position.set(0, 0.6, -0.22);
    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), frameMat);
    downTube.rotation.x = 0.78;
    downTube.position.set(0, 0.52, 0.12);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.68, 8), frameMat);
    fork.rotation.x = -0.24;
    fork.position.set(0, 0.64, 0.52);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 8), chrome);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 0.98, 0.42);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.26), seatMat);
    saddle.position.set(0, 0.91, -0.25);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 8), hlMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.86, 0.54);
    headlights.push(hl);
    group.add(topTube, seatPost, downTube, fork, handle, saddle, hl);
    seatOffset = new THREE.Vector3(0, 0.14, -0.18);
  } else if (type === 'motorcycle') {
    const paint = new THREE.MeshStandardMaterial({
      color: paintOverride ?? 0xa12622,
      roughness: 0.34,
      metalness: 0.45,
    });
    const wF = makeWheel(0.32, 0.1, 0xcfd4d8);
    wF.position.set(0, 0.32, 0.72);
    const wR = makeWheel(0.32, 0.11, 0xcfd4d8);
    wR.position.set(0, 0.32, -0.68);
    group.add(wF, wR);
    wheels.push(wF, wR);

    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.44), metalDark);
    engine.position.set(0, 0.39, 0.02);
    engine.castShadow = true;
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.54), paint);
    tank.position.set(0, 0.74, 0.22);
    tank.castShadow = true;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.76), seatMat);
    seat.position.set(0, 0.69, -0.36);
    seat.castShadow = true;
    const mudF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.44), chrome);
    mudF.position.set(0, 0.64, 0.72);
    const mudR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.48), paint);
    mudR.position.set(0, 0.66, -0.78);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.028, 0.64, 8), chrome);
    fork.rotation.x = -0.32;
    fork.position.set(0, 0.62, 0.59);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 8), chrome);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 0.94, 0.44);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.95, 8), chrome);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.2, 0.28, -0.32);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.12, 12), hlMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.86, 0.62);
    headlights.push(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.05), tlMat);
    tl.position.set(0, 0.7, -0.96);
    group.add(engine, tank, seat, mudF, mudR, fork, handle, exhaust, hl, tl);
    seatOffset = new THREE.Vector3(0, 0.08, -0.18);
  } else if (type === 'rickshaw') {
    const green = new THREE.MeshStandardMaterial({ color: paintOverride ?? 0x1b643f, roughness: 0.4, metalness: 0.22 });
    const yellow = new THREE.MeshStandardMaterial({ color: 0xe2b22c, roughness: 0.45, metalness: 0.1 });
    const stripeMat = new THREE.MeshStandardMaterial({ map: textures.truckArtStripe, roughness: 0.5 });

    const wF = makeWheel(0.26, 0.14);
    wF.position.set(0, 0.26, 0.95);
    const wRL = makeWheel(0.26, 0.15);
    wRL.position.set(-0.62, 0.26, -0.82);
    const wRR = makeWheel(0.26, 0.15);
    wRR.position.set(0.62, 0.26, -0.82);
    group.add(wF, wRL, wRR);
    wheels.push(wF, wRL, wRR);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 2.38), metalDark);
    chassis.position.set(0, 0.34, -0.02);
    chassis.castShadow = true;
    const frontApron = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.9, 0.44), green);
    frontApron.position.set(0, 0.82, 0.95);
    frontApron.castShadow = true;
    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.46), stripeMat);
    trimBand.position.set(0, 0.72, 0.96);
    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.78, 1.38), green);
    rearBody.position.set(0, 0.76, -0.58);
    rearBody.castShadow = true;
    const rearUpper = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.78, 0.88), yellow);
    rearUpper.position.set(0, 1.48, -0.82);
    rearUpper.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 2.18), yellow);
    roof.position.set(0, 1.88, -0.06);
    roof.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.56, 0.06), glass);
    windshield.position.set(0, 1.52, 0.95);
    // Pillars
    [-0.52, 0.52].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.9, 6), metalDark);
      p.position.set(px, 1.44, 0.92);
      group.add(p);
    });
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.08, 12), hlMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.78, 1.2);
    headlights.push(hl);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.5), seatMat);
    bench.position.set(0, 0.68, -0.6);
    const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.36), seatMat);
    driverSeat.position.set(0, 0.68, 0.35);
    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.05), tlMat);
    tlL.position.set(-0.5, 0.62, -1.28);
    const tlR = tlL.clone();
    tlR.position.x = 0.5;
    group.add(chassis, frontApron, trimBand, rearBody, rearUpper, roof, windshield, hl, bench, driverSeat, tlL, tlR);
    seatOffset = new THREE.Vector3(0, -0.04, 0.25);
  } else {
    // Car (hatchback) or Taxi (yellow/black sedan)
    const isTaxi = type === 'taxi';
    const bodyColor = paintOverride ?? (isTaxi ? 0xe0aa24 : 0xdadce0);
    const paint = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.3,
      metalness: isTaxi ? 0.32 : 0.45,
    });
    const accent = isTaxi ? new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.38, metalness: 0.35 }) : paint;

    const length = isTaxi ? 4.2 : 3.8;
    const wPosZ = isTaxi ? 1.3 : 1.18;
    const wPosX = 0.86;
    [
      [-wPosX, 0.33, wPosZ],
      [wPosX, 0.33, wPosZ],
      [-wPosX, 0.33, -wPosZ],
      [wPosX, 0.33, -wPosZ],
    ].forEach(([wx, wy, wz]) => {
      const w = makeWheel(0.33, 0.22);
      w.position.set(wx, wy, wz);
      group.add(w);
      wheels.push(w);
    });

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, length), paint);
    lowerBody.position.set(0, 0.62, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 1.25), accent);
    hood.position.set(0, 0.92, length * 0.32);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.58, isTaxi ? 2.0 : 2.15), paint);
    cabin.position.set(0, 1.18, isTaxi ? -0.1 : -0.22);
    cabin.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.46, 0.08), glass);
    windshield.rotation.x = -0.34;
    windshield.position.set(0, 1.16, (isTaxi ? 0.89 : 0.84));
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.44, 0.08), glass);
    rearGlass.rotation.x = 0.32;
    rearGlass.position.set(0, 1.16, isTaxi ? -1.08 : -1.28);
    const sideGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, isTaxi ? 1.65 : 1.75), glass);
    sideGlassL.position.set(-0.81, 1.2, isTaxi ? -0.1 : -0.22);
    const sideGlassR = sideGlassL.clone();
    sideGlassR.position.x = 0.81;

    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.18, 0.16), metalDark);
    bumperF.position.set(0, 0.42, length / 2 + 0.02);
    const bumperR = bumperF.clone();
    bumperR.position.z = -length / 2 - 0.02;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.06), metalDark);
    grille.position.set(0, 0.64, length / 2 + 0.01);

    [-0.64, 0.64].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), hlMat);
      hl.position.set(hx, 0.72, length / 2 + 0.02);
      headlights.push(hl);
      group.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.06), tlMat);
      tl.position.set(hx, 0.72, -length / 2 - 0.02);
      group.add(tl);
    });

    if (isTaxi) {
      const signBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.16, 0.24),
        new THREE.MeshStandardMaterial({
          map: textures.getSign('TAXI', '', '#14171a', '#ffd24d', '#ffd24d'),
          emissive: 0x3b2c08,
          emissiveIntensity: 0.7,
        })
      );
      signBox.position.set(0, 1.54, -0.05);
      group.add(signBox);
    }

    group.add(lowerBody, hood, cabin, windshield, rearGlass, sideGlassL, sideGlassR, bumperF, bumperR, grille);
    seatOffset = new THREE.Vector3(-0.32, -0.1, 0.05);
  }

  return { group, wheels, headlights, seatOffset };
}

export function createLivestock(kind: 'buffalo' | 'goat'): { group: THREE.Group; head: THREE.Group } {
  const group = new THREE.Group();
  const isBuffalo = kind === 'buffalo';
  const bodyColor = isBuffalo ? 0x2a2625 : 0xcbc2b4;
  const mat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.88, metalness: 0.0 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x3a322c, roughness: 0.6 });

  const scale = isBuffalo ? 1 : 0.48;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.78 * scale, 0.72 * scale, 1.55 * scale), mat);
  body.position.y = 1.05 * scale;
  body.castShadow = true;
  group.add(body);

  // Legs
  [
    [-0.25, -0.52],
    [0.25, -0.52],
    [-0.25, 0.52],
    [0.25, 0.52],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.065 * scale, 0.78 * scale, 7), mat);
    leg.position.set(lx * scale, 0.39 * scale, lz * scale);
    leg.castShadow = true;
    group.add(leg);
  });

  const head = new THREE.Group();
  head.position.set(0, 1.28 * scale, 0.78 * scale);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.38 * scale, 0.36 * scale, 0.58 * scale), mat);
  snout.position.z = 0.25 * scale;
  snout.castShadow = true;
  head.add(snout);

  [-0.22, 0.22].forEach((hx) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055 * scale, 0.34 * scale, 6), hornMat);
    horn.position.set(hx * scale, 0.22 * scale, 0.08 * scale);
    horn.rotation.z = hx < 0 ? 0.85 : -0.85;
    head.add(horn);
  });
  group.add(head);

  return { group, head };
}

export function createTree(kind: 'neem' | 'palm', heightScale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: kind === 'palm' ? 0x6f553c : 0x4f3b2a, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: kind === 'palm' ? 0x3b6130 : 0x3e6632,
    roughness: 0.86,
  });

  if (kind === 'palm') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 7.2 * heightScale, 8), trunkMat);
    trunk.position.y = 3.6 * heightScale;
    trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 2.7), leafMat);
      frond.position.set(Math.cos(a) * 1.15, 7.1 * heightScale, Math.sin(a) * 1.15);
      frond.rotation.y = -a + Math.PI / 2;
      frond.rotation.x = 0.38;
      frond.castShadow = true;
      g.add(frond);
    }
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 3.2 * heightScale, 8), trunkMat);
    trunk.position.y = 1.6 * heightScale;
    trunk.castShadow = true;
    g.add(trunk);
    const offsets: [number, number, number, number][] = [
      [0, 3.9, 0, 1.85],
      [1.05, 3.4, 0.55, 1.25],
      [-1.0, 3.5, -0.45, 1.3],
      [0.35, 4.75, -0.35, 1.2],
    ];
    offsets.forEach(([ox, oy, oz, r]) => {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r * heightScale, 1), leafMat);
      crown.position.set(ox * heightScale, oy * heightScale, oz * heightScale);
      crown.scale.y = 0.78;
      crown.castShadow = true;
      g.add(crown);
    });
  }
  return g;
}

export function createCharpai(textures: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.85 });
  const rope = new THREE.MeshStandardMaterial({ map: textures.charpaiWeave, roughness: 0.92 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.1, 1.95), rope);
  frame.position.y = 0.46;
  frame.castShadow = true;
  frame.receiveShadow = true;
  g.add(frame);
  [
    [-0.48, -0.9],
    [0.48, -0.9],
    [-0.48, 0.9],
    [0.48, 0.9],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.52, 8), wood);
    leg.position.set(lx, 0.26, lz);
    leg.castShadow = true;
    g.add(leg);
  });
  // Side rails
  [-0.51, 0.51].forEach((sx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 1.98), wood);
    rail.position.set(sx, 0.46, 0);
    g.add(rail);
  });
  return g;
}
