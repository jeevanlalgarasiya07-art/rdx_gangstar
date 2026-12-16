import * as THREE from 'three';
import { VEHICLE_DEFS, VehicleKind } from './types';
import { createContactShadowTexture, createPlateTexture } from './textures';

export interface VehicleInstance {
  id: string;
  kind: VehicleKind;
  root: THREE.Group;
  chassisGroup: THREE.Group;
  wheels: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  bodyMaterial: THREE.MeshPhysicalMaterial;
  headlightMaterial: THREE.MeshStandardMaterial;
  headlightBeams: THREE.SpotLight[];
  plateMesh: THREE.Mesh;
  speed: number;
  steerAngle: number;
  health: number;
  maxHealth: number;
  headlightsOn: boolean;
}

let shadowTex: THREE.CanvasTexture | null = null;

function buildSculptedSuvBodyGeometry(isSedan: boolean, isThar: boolean): THREE.ExtrudeGeometry {
  // Side profile in X (forward +Z in world after rotation) & Y (height)
  // Profile drawn in (z, y) where z goes from rear (-halfLen) to front (+halfLen)
  const s = new THREE.Shape();
  if (isSedan) {
    s.moveTo(-2.22, 0.34);
    s.lineTo(2.24, 0.34);
    s.lineTo(2.28, 0.72);
    s.lineTo(1.18, 0.88); // hood slope
    s.lineTo(0.55, 1.44); // raked windshield
    s.lineTo(-0.88, 1.44); // roof
    s.lineTo(-1.58, 0.94); // rear glass fastback
    s.lineTo(-2.25, 0.86); // trunk deck
    s.closePath();
  } else if (isThar) {
    // Rugged boxy 4x4 Jeep profile
    s.moveTo(-2.02, 0.42);
    s.lineTo(2.04, 0.42);
    s.lineTo(2.08, 1.02);
    s.lineTo(0.95, 1.12);
    s.lineTo(0.68, 1.78);
    s.lineTo(-1.82, 1.78);
    s.lineTo(-1.98, 1.05);
    s.closePath();
  } else {
    // Signature Scorpio SUV silhouette: muscular hood, bold stance, raked windshield, high roof
    s.moveTo(-2.26, 0.42);
    s.lineTo(2.28, 0.42);
    s.lineTo(2.32, 0.98);
    s.lineTo(1.12, 1.14); // sculpted hood
    s.lineTo(0.56, 1.78); // raked A-pillar windshield
    s.lineTo(-1.95, 1.78); // long SUV roof
    s.lineTo(-2.26, 1.12); // D-pillar tailgate
    s.closePath();
  }

  const extrudeWidth = 1.84;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: extrudeWidth,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 8,
  });

  // Center along Z and rotate so X-axis profile becomes Z-axis length
  geo.translate(0, 0, -extrudeWidth / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createVehicle(
  id: string,
  kind: VehicleKind,
  isSoftwareGl: boolean,
  customColor?: number,
  plateText = 'JEEVAN'
): VehicleInstance {
  const def = VEHICLE_DEFS[kind];
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  if (!shadowTex) shadowTex = createContactShadowTexture();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(kind === 'sports_bike' ? 1.8 : 3.4, kind === 'sports_bike' ? 3.1 : 5.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.62 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.048;
  root.add(shadow);

  const paintColor = customColor ?? def.defaultColor;
  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    metalness: 0.72,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x12141a,
    roughness: 0.62,
    metalness: 0.28,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.95,
    roughness: 0.1,
    envMapIntensity: 1.4,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x070b12,
    metalness: 0.15,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.5,
  });

  const headlightMaterial = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfef08a,
    emissiveIntensity: 1.05,
    roughness: 0.12,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.95,
    roughness: 0.18,
  });

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.88, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.92, roughness: 0.15 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.35 });

  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  const makeWheel = (x: number, y: number, z: number, radius: number, width: number, isFront: boolean) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = !isSoftwareGl;
    spinGroup.add(tire);

    // Inner brake disc rotor
    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width * 0.5, 16), rotorMat);
    rotor.rotation.z = Math.PI / 2;
    spinGroup.add(rotor);

    // Outer alloy rim barrel
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.62, 0.035, 8, 20), rimMat);
    rimRing.rotation.y = Math.PI / 2;
    rimRing.position.x = x >= 0 ? width / 2 - 0.01 : -width / 2 + 0.01;
    spinGroup.add(rimRing);

    // 5-Spoke Alloy Rim Geometry
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, radius * 1.18, 0.045), rimMat);
      spoke.rotation.x = (s / 5) * Math.PI;
      spoke.position.x = x >= 0 ? width / 2 - 0.015 : -width / 2 + 0.015;
      spinGroup.add(spoke);
    }

    // Center cap
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width + 0.03, 12), trimMat);
    cap.rotation.z = Math.PI / 2;
    spinGroup.add(cap);

    pivot.add(spinGroup);
    root.add(pivot);
    wheels.push(spinGroup);
    if (isFront) frontWheelPivots.push(pivot);
  };

  let plateMesh: THREE.Mesh;
  const plateTex = createPlateTexture(plateText);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.3 });

  if (kind === 'sports_bike') {
    const frame = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.25, 6, 12), bodyMaterial);
    frame.rotation.x = Math.PI / 2;
    frame.position.set(0, 0.72, 0);
    frame.castShadow = !isSoftwareGl;
    chassisGroup.add(frame);

    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), bodyMaterial);
    tank.scale.set(0.85, 0.72, 1.5);
    tank.position.set(0, 0.96, 0.25);
    chassisGroup.add(tank);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.35, 0.04), glassMat);
    windshield.position.set(0, 1.16, 0.68);
    windshield.rotation.x = -0.55;
    chassisGroup.add(windshield);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.75), trimMat);
    seat.position.set(0, 0.9, -0.3);
    chassisGroup.add(seat);

    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 8), chromeMat);
    forkL.position.set(-0.14, 0.72, 0.64);
    forkL.rotation.x = -0.35;
    const forkR = forkL.clone();
    forkR.position.x = 0.14;
    chassisGroup.add(forkL, forkR);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.1, 0.54);
    chassisGroup.add(handlebar);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.1), headlightMaterial);
    hl.position.set(0, 0.96, 0.88);
    chassisGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.08), taillightMat);
    tl.position.set(0, 0.88, -0.92);
    chassisGroup.add(tl);

    plateMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.04), plateMat);
    plateMesh.position.set(0, 0.72, -0.95);
    chassisGroup.add(plateMesh);

    makeWheel(0.0, 0.38, 0.78, 0.38, 0.16, true);
    makeWheel(0.0, 0.38, -0.78, 0.38, 0.22, false);
  } else {
    const isSedan = kind === 'police_car';
    const isThar = kind === 'thar_red';
    const length = isThar ? 4.1 : 4.58;
    const width = 2.02;

    // Sculpted beveled ExtrudeGeometry body
    const sculptedGeo = buildSculptedSuvBodyGeometry(isSedan, isThar);
    const sculptedBody = new THREE.Mesh(sculptedGeo, bodyMaterial);
    sculptedBody.castShadow = !isSoftwareGl;
    sculptedBody.receiveShadow = !isSoftwareGl;
    chassisGroup.add(sculptedBody);

    // Lower matte skid bumpers & wheel arch trim
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, 0.24, 0.22), trimMat);
    frontBumper.position.set(0, 0.48, length / 2 + 0.04);
    const rearBumper = frontBumper.clone();
    rearBumper.position.z = -length / 2 - 0.04;
    chassisGroup.add(frontBumper, rearBumper);

    // Raked front windshield glass + side cabin glass
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(width - 0.24, 0.56, 0.06), glassMat);
    windshield.position.set(0, isSedan ? 1.15 : 1.44, isSedan ? 0.88 : 0.84);
    windshield.rotation.x = isThar ? -0.38 : -0.68;
    chassisGroup.add(windshield);

    const sideGlass = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.02, isSedan ? 0.42 : 0.52, isSedan ? 1.52 : 2.35),
      glassMat
    );
    sideGlass.position.set(0, isSedan ? 1.14 : 1.44, isSedan ? -0.22 : -0.65);
    chassisGroup.add(sideGlass);

    // Side Wing Mirrors
    [-width / 2 - 0.11, width / 2 + 0.11].forEach((mx) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.16), bodyMaterial);
      mirror.position.set(mx, isSedan ? 0.96 : 1.24, 0.62);
      chassisGroup.add(mirror);
    });

    // Signature Scorpio Chrome Slatted Grille & LED Headlight Assembly
    const grilleY = isSedan ? 0.66 : 0.88;
    const grilleZ = length / 2 + 0.08;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.3, 0.08), trimMat);
    grille.position.set(0, grilleY, grilleZ);
    chassisGroup.add(grille);

    for (let s = -2; s <= 2; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.1), chromeMat);
      slat.position.set(s * 0.19, grilleY, grilleZ + 0.01);
      chassisGroup.add(slat);
    }

    // Twin Headlights + LED DRLs & Vertical Tail Lamps
    [-0.76, 0.76].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headlightMaterial);
      hl.position.set(lx, grilleY + 0.02, grilleZ + 0.01);
      chassisGroup.add(hl);

      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.08), headlightMaterial);
      drl.position.set(lx, 0.56, grilleZ + 0.04);
      chassisGroup.add(drl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.08), taillightMat);
      tl.position.set(lx * 1.06, isSedan ? 0.78 : 1.02, -length / 2 - 0.04);
      chassisGroup.add(tl);
    });

    // Side Footsteps & Roof Rails for SUVs
    if (!isSedan) {
      [-width / 2 - 0.06, width / 2 + 0.06].forEach((sx) => {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 2.2), chromeMat);
        step.position.set(sx, 0.38, -0.1);
        chassisGroup.add(step);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.1), chromeMat);
        rail.position.set(sx * 0.72, 1.88, -0.68);
        chassisGroup.add(rail);
      });
    }

    // Police lightbar
    if (isSedan) {
      const barRed = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.12, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.25 })
      );
      barRed.position.set(-0.24, 1.56, -0.15);
      const barBlue = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.12, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.25 })
      );
      barBlue.position.set(0.24, 1.56, -0.15);
      chassisGroup.add(barRed, barBlue);
    }

    // Rear mounted spare wheel on Thar & Scorpio
    if (isThar || kind === 'scorpio_black') {
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 18), tireMat);
      spare.rotation.x = Math.PI / 2;
      spare.position.set(0, 0.96, -length / 2 - 0.15);
      chassisGroup.add(spare);
    }

    // Front & Rear License Plates
    plateMesh = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.17, 0.04), plateMat);
    plateMesh.position.set(0, 0.54, grilleZ + 0.06);
    chassisGroup.add(plateMesh);

    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.17, 0.04), plateMat);
    rearPlate.position.set(0, 0.56, -length / 2 - 0.08);
    chassisGroup.add(rearPlate);

    const wheelRadius = isSedan ? 0.36 : 0.44;
    const wheelY = wheelRadius;
    const wheelZ = length * 0.33;
    const wheelX = width * 0.52;

    makeWheel(-wheelX, wheelY, wheelZ, wheelRadius, 0.28, true);
    makeWheel(wheelX, wheelY, wheelZ, wheelRadius, 0.28, true);
    makeWheel(-wheelX, wheelY, -wheelZ, wheelRadius, 0.28, false);
    makeWheel(wheelX, wheelY, -wheelZ, wheelRadius, 0.28, false);
  }

  const headlightBeams: THREE.SpotLight[] = [];
  if (!isSoftwareGl) {
    const beam = new THREE.SpotLight(0xfffbeb, 18, 56, Math.PI / 5, 0.45, 1.4);
    beam.position.set(0, 1.0, 2.3);
    beam.target.position.set(0, 0.2, 20);
    chassisGroup.add(beam);
    chassisGroup.add(beam.target);
    headlightBeams.push(beam);
  }

  return {
    id,
    kind,
    root,
    chassisGroup,
    wheels,
    frontWheelPivots,
    bodyMaterial,
    headlightMaterial,
    headlightBeams,
    plateMesh,
    speed: 0,
    steerAngle: 0,
    health: 100,
    maxHealth: 100,
    headlightsOn: true,
  };
}

export function updateVehicleAppearance(vehicle: VehicleInstance, colorHex: number, plateText: string) {
  vehicle.bodyMaterial.color.setHex(colorHex);
  const tex = createPlateTexture(plateText);
  const mat = vehicle.plateMesh.material as THREE.MeshStandardMaterial;
  if (mat.map) mat.map.dispose();
  mat.map = tex;
  mat.needsUpdate = true;
}
