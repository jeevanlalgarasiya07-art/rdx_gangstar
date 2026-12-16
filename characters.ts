import * as THREE from 'three';
import { CharacterDef, CHARACTERS } from './types';
import { createContactShadowTexture } from './textures';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  coatTail?: THREE.Mesh;
  introTimer: number;
  punchTimer: number;
}

export type AnimState = 'idle' | 'walk' | 'run' | 'jump' | 'punch';

let sharedShadowTex: THREE.CanvasTexture | null = null;

function getShadowTex(): THREE.CanvasTexture {
  if (!sharedShadowTex) {
    sharedShadowTex = createContactShadowTexture();
  }
  return sharedShadowTex;
}

export function createCharacterRig(def: CharacterDef, isSoftwareGl: boolean, isEnemy = false): CharacterRig {
  const root = new THREE.Group();

  const shadowGeo = new THREE.PlaneGeometry(1.35, 1.35);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getShadowTex(),
    transparent: true,
    depthWrite: false,
    opacity: 0.5,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.045;
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const outfitMat = new THREE.MeshPhysicalMaterial({
    color: isEnemy ? 0x3b1318 : def.outfitColor,
    roughness: def.isHero ? 0.32 : 0.65,
    metalness: def.isHero ? 0.25 : 0.08,
    clearcoat: def.isHero ? 0.35 : 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isEnemy ? 0xef4444 : def.accentColor,
    roughness: 0.24,
    metalness: 0.84,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isEnemy ? 0x18181b : def.pantsColor,
    roughness: 0.82,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: def.skinColor,
    roughness: 0.54,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: def.hairColor,
    roughness: 0.68,
    metalness: 0.1,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x0b0c10,
    roughness: 0.35,
    metalness: 0.22,
  });

  // Tapered Sculpted Torso & Shoulders
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.66, 12), outfitMat);
  torso.scale.set(1.05, 1, 0.62);
  torso.position.y = 1.24;
  torso.castShadow = !isSoftwareGl;
  bodyPivot.add(torso);

  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.32, 6, 10), outfitMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.y = 1.52;
  shoulders.castShadow = !isSoftwareGl;
  bodyPivot.add(shoulders);

  // Waist Belt & Metallic Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 12), bootMat);
  belt.scale.set(1.06, 1, 0.66);
  belt.position.y = 0.93;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.05), accentMat);
  buckle.position.set(0, 0.93, 0.14);
  bodyPivot.add(buckle);

  let coatTail: THREE.Mesh | undefined;
  if (def.isHero && !isEnemy) {
    // Jeevan Lal's signature flared trench coat & gold collar lapel
    const coatMat = outfitMat.clone();
    coatMat.side = THREE.DoubleSide;
    coatTail = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.5, 12, 1, true), coatMat);
    coatTail.scale.set(1.08, 1, 0.68);
    coatTail.position.set(0, 0.68, -0.01);
    coatTail.castShadow = !isSoftwareGl;
    bodyPivot.add(coatTail);

    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.38, 0.26), accentMat);
    lapel.position.set(0, 1.32, 0.03);
    bodyPivot.add(lapel);
  } else {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.12, 10), accentMat);
    collar.position.set(0, 1.56, 0);
    bodyPivot.add(collar);
  }

  // Neck + Anatomical Rounded Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 10), skinMat);
  neck.position.y = 1.62;
  bodyPivot.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.66, 0);
  bodyPivot.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), skinMat);
  cranium.scale.set(0.92, 1.08, 0.96);
  cranium.position.y = 0.17;
  cranium.castShadow = !isSoftwareGl;
  head.add(cranium);

  // Subtle nose bridge for profile realism
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.07, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.16, 0.165);
  head.add(nose);

  // Sculpted Hair Dome
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.172, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairTop.scale.set(0.95, 1.05, 1.0);
  hairTop.position.set(0, 0.18, -0.015);
  hairTop.rotation.x = -0.22;
  head.add(hairTop);

  if (def.id === 'roshni' || def.id === 'payal') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hairMat);
    bun.position.set(0, 0.21, -0.19);
    head.add(bun);
  } else if (def.id === 'ramu') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.055, 14), accentMat);
    band.position.set(0, 0.23, 0);
    head.add(band);
  } else if (def.isHero) {
    const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 4, 8), hairMat);
    crest.rotation.x = Math.PI / 2 - 0.25;
    crest.position.set(0, 0.34, 0.03);
    head.add(crest);
  }

  // Glossy Aviator Sunglasses or Expressive Eyes
  if ((def.hasSunglasses || isEnemy) && def.id !== 'roshni' && def.id !== 'payal') {
    const shadeMat = new THREE.MeshPhysicalMaterial({
      color: 0x050608,
      roughness: 0.05,
      metalness: 0.92,
      clearcoat: 1.0,
    });
    [-0.06, 0.06].forEach((lx) => {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.062, 0.03), shadeMat);
      lens.position.set(lx, 0.185, 0.148);
      head.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.025), accentMat);
    bridge.position.set(0, 0.208, 0.15);
    head.add(bridge);
  } else {
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 });
    [-0.055, 0.055].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
      eye.position.set(ex, 0.185, 0.148);
      head.add(eye);
    });
  }

  // Smooth Cylindrical Articulated Arms
  const makeArm = (xOffset: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.52, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.32, 6, 10), outfitMat);
    sleeve.position.y = -0.2;
    sleeve.castShadow = !isSoftwareGl;
    armPivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.18, 6, 8), skinMat);
    forearm.position.y = -0.45;
    armPivot.add(forearm);

    bodyPivot.add(armPivot);
    return armPivot;
  };

  const leftArm = makeArm(-0.32);
  const rightArm = makeArm(0.32);

  // Smooth Cylindrical Articulated Legs & Boots
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.9, 0);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.54, 6, 10), pantsMat);
    leg.position.y = -0.36;
    leg.castShadow = !isSoftwareGl;
    legPivot.add(leg);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.25), bootMat);
    boot.position.set(0, -0.81, 0.035);
    legPivot.add(boot);

    bodyPivot.add(legPivot);
    return legPivot;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);

  return {
    root,
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    coatTail,
    introTimer: def.isHero && !isEnemy ? 1.15 : 0,
    punchTimer: 0,
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  state: AnimState,
  time: number,
  dt: number
) {
  if (rig.introTimer > 0) {
    rig.introTimer = Math.max(0, rig.introTimer - dt);
    const p = rig.introTimer / 1.15;
    rig.bodyPivot.position.y = Math.sin(p * Math.PI) * 1.4;
    rig.bodyPivot.rotation.y = p * Math.PI * 2;
    rig.leftArm.rotation.z = -0.7 * p;
    rig.rightArm.rotation.z = 0.7 * p;
    rig.leftArm.rotation.x = -0.5 * p;
    rig.rightArm.rotation.x = -0.5 * p;
    return;
  }

  rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, 0, 12, dt);

  if (rig.punchTimer > 0) {
    rig.punchTimer = Math.max(0, rig.punchTimer - dt);
    const swing = Math.sin((1 - rig.punchTimer / 0.35) * Math.PI);
    rig.rightArm.rotation.x = -1.75 * swing;
    rig.rightArm.rotation.y = -0.4 * swing;
    rig.leftArm.rotation.x = 0.45 * swing;
    rig.bodyPivot.rotation.y = -0.35 * swing;
    return;
  }

  if (state === 'jump') {
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -2.1, 12, dt);
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -2.1, 12, dt);
    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0.45, 12, dt);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -0.35, 12, dt);
    return;
  }

  if (state === 'walk' || state === 'run') {
    const freq = state === 'run' ? 12 : 7.5;
    const amp = state === 'run' ? 0.9 : 0.55;
    const wave = Math.sin(time * freq);
    rig.leftLeg.rotation.x = wave * amp;
    rig.rightLeg.rotation.x = -wave * amp;
    rig.leftArm.rotation.x = -wave * amp * 0.85;
    rig.rightArm.rotation.x = wave * amp * 0.85;
    rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, -0.08, 10, dt);
    rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0.08, 10, dt);
    rig.bodyPivot.position.y = Math.abs(Math.cos(time * freq)) * (state === 'run' ? 0.09 : 0.04);
    if (rig.coatTail) {
      rig.coatTail.rotation.x = (state === 'run' ? 0.28 : 0.14) + Math.abs(wave) * 0.12;
    }
    return;
  }

  const breath = Math.sin(time * 2.2);
  rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, dt);
  rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, dt);
  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, breath * 0.04, 10, dt);
  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -breath * 0.04, 10, dt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, -0.06, 10, dt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0.06, 10, dt);
  rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, breath * 0.015, 8, dt);
  if (rig.coatTail) {
    rig.coatTail.rotation.x = THREE.MathUtils.damp(rig.coatTail.rotation.x, 0.04, 8, dt);
  }
}

export function getCharacterDef(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}
