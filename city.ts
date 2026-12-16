import * as THREE from 'three';
import {
  createAsphaltTextures,
  createBarkTexture,
  createBuildingFacadeTextures,
  createLeafClusterTexture,
  createPalmFrondTexture,
  createSidewalkTexture,
  createSignTexture,
  createTerrainTextures,
  createWaterBumpTexture,
} from './textures';

export interface CityCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CityBuildResult {
  group: THREE.Group;
  colliders: CityCollider[];
  lampLights: THREE.MeshStandardMaterial[];
  facadeLitMaterials: THREE.MeshStandardMaterial[];
  roadCoords: { x: number; z: number; w: number; h: number }[];
  poolWaterBump: THREE.CanvasTexture;
}

export function buildGarasiyaCity(maxAnisotropy: number, isSoftwareGl: boolean): CityBuildResult {
  const group = new THREE.Group();
  const colliders: CityCollider[] = [];
  const lampLights: THREE.MeshStandardMaterial[] = [];
  const facadeLitMaterials: THREE.MeshStandardMaterial[] = [];
  const roadCoords: { x: number; z: number; w: number; h: number }[] = [];

  // 1. Expansive Terrain (organic grass & earth bump relief)
  const terrainTex = createTerrainTextures(maxAnisotropy);
  const terrainMat = new THREE.MeshStandardMaterial({
    map: terrainTex.map,
    bumpMap: terrainTex.bumpMap,
    bumpScale: 0.35,
    roughness: 0.94,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), terrainMat);
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.y = 0;
  terrain.receiveShadow = !isSoftwareGl;
  group.add(terrain);

  // 2. Raised Concrete Sidewalk Blocks & Curbs across the entire 4x4 city grid
  const sidewalkTex = createSidewalkTexture(maxAnisotropy);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: sidewalkTex,
    roughness: 0.85,
    metalness: 0.04,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.82,
    metalness: 0.06,
  });

  const blockCenters = [-120, -40, 40, 120];
  blockCenters.forEach((bx) => {
    blockCenters.forEach((bz) => {
      // Raised sidewalk pad (62x62m inside 80m grid leaving 18m for 4-lane roads)
      const blockPad = new THREE.Mesh(new THREE.BoxGeometry(61.5, 0.12, 61.5), sidewalkMat);
      blockPad.position.set(bx, 0.04, bz);
      blockPad.receiveShadow = !isSoftwareGl;
      group.add(blockPad);

      // Crisp outer curb lip
      const curb = new THREE.Mesh(new THREE.BoxGeometry(62.2, 0.09, 62.2), curbMat);
      curb.position.set(bx, 0.02, bz);
      curb.receiveShadow = !isSoftwareGl;
      group.add(curb);
    });
  });

  // 3. GTA-Style 4-Lane Asphalt Roads (18m wide) with Arrows, Manholes & Tire Tracks
  const roadTexV = createAsphaltTextures(maxAnisotropy, false);
  roadTexV.map.repeat.set(1, 20);
  roadTexV.bumpMap.repeat.set(1, 20);
  const roadMatV = new THREE.MeshStandardMaterial({
    map: roadTexV.map,
    bumpMap: roadTexV.bumpMap,
    bumpScale: 0.08,
    roughness: 0.65,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const roadTexH = createAsphaltTextures(maxAnisotropy, true);
  roadTexH.map.repeat.set(1, 20);
  roadTexH.bumpMap.repeat.set(1, 20);
  const roadMatH = new THREE.MeshStandardMaterial({
    map: roadTexH.map,
    bumpMap: roadTexH.bumpMap,
    bumpScale: 0.08,
    roughness: 0.65,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const junctionMat = new THREE.MeshStandardMaterial({
    color: 0x1e2127,
    bumpMap: roadTexV.bumpMap,
    bumpScale: 0.06,
    roughness: 0.68,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const roadPositions = [-160, -80, 0, 80, 160];
  const roadSpan = 500;
  const roadWidth = 18;

  roadPositions.forEach((rx) => {
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadSpan), roadMatV);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(rx, 0.03, 0);
    rMesh.receiveShadow = !isSoftwareGl;
    group.add(rMesh);
    roadCoords.push({ x: rx, z: 0, w: roadWidth, h: roadSpan });
  });

  roadPositions.forEach((rz) => {
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(roadSpan, roadWidth), roadMatH);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(0, 0.035, rz);
    rMesh.receiveShadow = !isSoftwareGl;
    group.add(rMesh);
    roadCoords.push({ x: 0, z: rz, w: roadSpan, h: roadWidth });
  });

  // Intersections + 4-way Zebra Crosswalks + Stop Bars + Traffic Signal Poles
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const signalPoleMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.78, roughness: 0.28 });
  const redSignalMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.3 });
  const greenSignalMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.3 });

  roadPositions.forEach((rx) => {
    roadPositions.forEach((rz) => {
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth + 0.5, roadWidth + 0.5), junctionMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(rx, 0.042, rz);
      pad.receiveShadow = !isSoftwareGl;
      group.add(pad);

      if (Math.abs(rx) <= 80 && Math.abs(rz) <= 80) {
        // Crosswalks on 4 sides + stop bars
        for (let s = -6; s <= 6; s += 2.2) {
          const zNorth = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.8), stripeMat);
          zNorth.rotation.x = -Math.PI / 2;
          zNorth.position.set(rx + s, 0.05, rz + 10.4);
          const zSouth = zNorth.clone();
          zSouth.position.set(rx + s, 0.05, rz - 10.4);
          group.add(zNorth, zSouth);

          const zEast = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.1), stripeMat);
          zEast.rotation.x = -Math.PI / 2;
          zEast.position.set(rx + 10.4, 0.05, rz + s);
          const zWest = zEast.clone();
          zWest.position.set(rx - 10.4, 0.05, rz + s);
          group.add(zEast, zWest);
        }

        // Traffic Signal Pole
        const poleGroup = new THREE.Group();
        poleGroup.position.set(rx + 10.2, 0, rz + 10.2);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.4, 8), signalPoleMat);
        post.position.y = 2.7;
        poleGroup.add(post);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.14), signalPoleMat);
        arm.position.set(-1.5, 5.2, 0);
        poleGroup.add(arm);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 0.42), signalPoleMat);
        box.position.set(-2.5, 4.9, 0);
        poleGroup.add(box);
        const lightBulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 8, 8),
          (rx + rz) % 160 === 0 ? greenSignalMat : redSignalMat
        );
        lightBulb.position.set(-2.5, 5.1, 0.22);
        poleGroup.add(lightBulb);
        group.add(poleGroup);
      }
    });
  });

  // Raised Boulevard Center Dividers (between intersections along main X=0 and Z=0 avenues)
  const medianMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
  const segmentCenters = [-120, -40, 40, 120];
  segmentCenters.forEach((sc) => {
    // North-South Central Avenue Median (avoid z=28..35 spawn spot by keeping median slender)
    const medV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 52), medianMat);
    medV.position.set(0, 0.09, sc);
    group.add(medV);

    const medH = new THREE.Mesh(new THREE.BoxGeometry(52, 0.18, 1.1), medianMat);
    medH.position.set(sc, 0.09, 0);
    group.add(medH);
  });

  // Highway Steel Guardrails along outer ring edges
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.32 });
  segmentCenters.forEach((sc) => {
    [-170.5, 170.5].forEach((edgeX) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 54), railMat);
      rail.position.set(edgeX, 0.55, sc);
      group.add(rail);
    });
    [-170.5, 170.5].forEach((edgeZ) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(54, 0.45, 0.18), railMat);
      rail.position.set(sc, 0.55, edgeZ);
      group.add(rail);
    });
  });

  // Airport Runway in South-West
  const runwayMat = new THREE.MeshStandardMaterial({
    color: 0x181b21,
    bumpMap: roadTexV.bumpMap,
    bumpScale: 0.05,
    roughness: 0.76,
  });
  const runway = new THREE.Mesh(new THREE.BoxGeometry(28, 0.08, 170), runwayMat);
  runway.position.set(-208, 0.04, 185);
  runway.receiveShadow = !isSoftwareGl;
  group.add(runway);
  roadCoords.push({ x: -208, z: 185, w: 28, h: 170 });

  // 4. Dense Urban GTA Architecture (Glass Towers, Brick Apartments, Storefronts, Billboards)
  const trimDarkMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.52, metalness: 0.38 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.22, metalness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2b303b, roughness: 0.85, metalness: 0.1 });
  const awningColors = [0xb91c1c, 0x0f766e, 0xd97706, 0x1d4ed8, 0x6d28d9];

  const facadePalettes: [string, string, string, boolean][] = [
    ['#2a303d', '#111827', '#fbbf24', false],
    ['#6b4436', '#141923', '#fde68a', true],  // Brick / Terracotta Apartment
    ['#202b3a', '#0f172a', '#93c5fd', false], // Modern Glass Curtain Tower
    ['#4a4e58', '#171a22', '#fed7aa', true],  // Concrete Urban Block
    ['#3b2a34', '#16111b', '#fda4af', false],
  ];

  const facadeMats = facadePalettes.map(([base, win, lit, isBrick]) => {
    const texSet = createBuildingFacadeTextures(base, win, lit, maxAnisotropy, isBrick);
    const mat = new THREE.MeshStandardMaterial({
      map: texSet.map,
      roughnessMap: texSet.roughnessMap,
      roughness: 0.9,
      metalness: isBrick ? 0.14 : 0.34,
      emissive: new THREE.Color(lit),
      emissiveMap: texSet.emissiveMap,
      emissiveIntensity: 0.28,
      envMapIntensity: 1.25,
    });
    facadeLitMaterials.push(mat);
    return mat;
  });

  const addBuilding = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    matIndex: number,
    sign?: { title: string; sub: string; accent?: string },
    hasUpperStep = false
  ) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);

    // Commercial ground-floor podium
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 3.2, d + 1.2), trimDarkMat);
    plinth.position.y = 1.6;
    plinth.castShadow = !isSoftwareGl;
    plinth.receiveShadow = !isSoftwareGl;
    bGroup.add(plinth);

    // Main shaft
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMats[matIndex % facadeMats.length]);
    body.position.y = 3.2 + h / 2;
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = !isSoftwareGl;
    bGroup.add(body);

    let topY = 3.2 + h;

    // Optional stepped skyscraper upper tier
    if (hasUpperStep && h > 22) {
      const upperH = h * 0.35;
      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.7, upperH, d * 0.7),
        facadeMats[(matIndex + 2) % facadeMats.length]
      );
      upper.position.y = topY + upperH / 2;
      upper.castShadow = !isSoftwareGl;
      bGroup.add(upper);
      topY += upperH;
    }

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w * (hasUpperStep ? 0.74 : 1.04), 0.9, d * (hasUpperStep ? 0.74 : 1.04)), trimDarkMat);
    cornice.position.y = topY + 0.45;
    bGroup.add(cornice);

    // Rooftop HVAC & Antenna Mast
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, 1.6, d * 0.28), roofMat);
    hvac.position.set(w * 0.14, topY + 1.6, -d * 0.12);
    bGroup.add(hvac);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 5.2, 8), goldTrimMat);
    spire.position.set(-w * 0.16, topY + 3.2, d * 0.12);
    bGroup.add(spire);

    // Ground floor illuminated storefront awning
    const awningMat = new THREE.MeshStandardMaterial({
      color: awningColors[matIndex % awningColors.length],
      roughness: 0.45,
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 0.4, 2.4), awningMat);
    canopy.position.set(0, 3.4, d / 2 + 1.1);
    bGroup.add(canopy);

    if (sign) {
      const signTex = createSignTexture(sign.title, sign.sub, '#0d1018', sign.accent || '#d4af37');
      const signMat = new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: 0xffffff,
        emissiveMap: signTex,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      });
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w * 0.85, 10.5), 2.8, 0.35), signMat);
      signBoard.position.set(0, 6.2, d / 2 + 0.75);
      bGroup.add(signBoard);
    }

    group.add(bGroup);
    colliders.push({
      minX: x - w / 2 - 0.7,
      maxX: x + w / 2 + 0.7,
      minZ: z - d / 2 - 0.7,
      maxZ: z + d / 2 + 0.7,
    });
  };

  // --- BLOCK (-40, -40): Downtown NW (Keep (-28, -12) Ramu meet point open!) ---
  addBuilding(-50, -52, 20, 18, 38, 0, { title: 'GARASIYA BANK', sub: 'DOWNTOWN CENTRAL' }, true);
  addBuilding(-24, -52, 16, 16, 26, 2, { title: 'CITY EXCHANGE', sub: 'FINANCIAL HUB' });
  addBuilding(-52, -24, 16, 18, 22, 1, { title: 'CAFE DESI', sub: 'OPEN 24 HOURS', accent: '#f59e0b' });

  // --- BLOCK (40, -40): Downtown NE ---
  addBuilding(34, -50, 20, 18, 44, 2, { title: 'GRAND HOTEL', sub: 'DOWNTOWN PLAZA' }, true);
  addBuilding(56, -26, 16, 20, 28, 1, { title: 'ROYAL JEWELLERS', sub: 'GOLD & DIAMONDS', accent: '#facc15' });
  addBuilding(24, -24, 15, 14, 18, 3);

  // --- BLOCK (-40, 40): Downtown SW ---
  addBuilding(-48, 36, 18, 20, 32, 1, { title: 'CITY TOWER', sub: 'GARASIYA HUB' }, true);
  addBuilding(-24, 54, 16, 16, 20, 3, { title: 'GARASIYA TIMES', sub: 'MEDIA HOUSE', accent: '#38bdf8' });
  addBuilding(-54, 56, 14, 14, 15, 4);

  // --- BLOCK (40, 40): Downtown SE ---
  addBuilding(46, 36, 18, 18, 28, 3, { title: 'ROYAL MARKET', sub: '24x7 PLAZA' });
  addBuilding(24, 54, 16, 15, 22, 2);
  addBuilding(56, 56, 15, 15, 19, 1);

  // --- BLOCK (120, 40): Shopping Plaza North ---
  addBuilding(120, 36, 24, 18, 26, 2, { title: 'SHOPPING MALL', sub: 'GARASIYA BAZAAR', accent: '#ec4899' }, true);
  addBuilding(140, 56, 14, 14, 16, 1);

  // --- BLOCK (120, 120): Shopping District South (Keep (120, 95) Roshni & Payal open!) ---
  addBuilding(134, 128, 18, 16, 20, 4, { title: 'FASHION EMPORIUM', sub: 'ROSHNI PLAZA', accent: '#f472b6' });
  addBuilding(102, 134, 18, 16, 18, 1, { title: 'SUPER MART', sub: 'CITY GROCERS', accent: '#22c55e' });

  // --- BLOCK (40, 120) & (-40, 120): Mid-town Apartments ---
  addBuilding(34, 118, 20, 18, 24, 1);
  addBuilding(56, 138, 16, 14, 17, 3);
  addBuilding(-34, 122, 20, 18, 21, 1);
  addBuilding(-56, 104, 15, 15, 16, 4);

  // --- BLOCK (-120, -120): Police HQ & Residences ---
  addBuilding(-122, -118, 24, 18, 14, 2, { title: 'POLICE STATION', sub: 'GARASIYA HQ', accent: '#3b82f6' });
  addBuilding(-140, -138, 16, 14, 18, 1);

  // --- Hospital SE ---
  addBuilding(118, 198, 26, 20, 18, 2, { title: 'CITY HOSPITAL', sub: 'EMERGENCY CARE', accent: '#10b981' });

  // --- BLOCK (-120, 40) & (-120, 120): Gangster District (Keep (-135, 95) & (-145, 120) open!) ---
  addBuilding(-122, 36, 22, 18, 18, 4, { title: 'UNDERWORLD CLUB', sub: 'GANGSTER DISTRICT', accent: '#ef4444' });
  addBuilding(-104, 136, 18, 16, 16, 1, { title: 'GARASIYA MOTORS', sub: 'CUSTOM PARTS', accent: '#f97316' });
  addBuilding(-198, 118, 24, 22, 15, 3);
  addBuilding(-118, 198, 22, 18, 16, 1);

  // --- BLOCK (120, -40): Garasiya Garage (Keep (95, -60) open!) ---
  addBuilding(124, -34, 24, 18, 12, 0, { title: 'GARASIYA GARAGE', sub: 'SCORPIO CUSTOMS', accent: '#38bdf8' });
  addBuilding(138, -56, 14, 14, 15, 3);

  // Roadside Tall Advertising Billboards (GTA Style)
  const addBillboard = (x: number, z: number, rotY: number, title: string, sub: string, accent: string) => {
    const bb = new THREE.Group();
    bb.position.set(x, 0, z);
    bb.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 7.5, 8), signalPoleMat);
    post.position.y = 3.75;
    bb.add(post);
    const tex = createSignTexture(title, sub, '#11131a', accent);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 3.8, 0.45),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45, roughness: 0.3 })
    );
    board.position.y = 8.8;
    bb.add(board);
    group.add(bb);
  };

  addBillboard(-14, -92, 0.3, 'SCORPIO BLACK', 'KING OF GARASIYA ROADS', '#d4af37');
  addBillboard(14, 92, Math.PI - 0.3, 'JEEVAN ESTATE', 'VIP COLONY LUXURY', '#f59e0b');
  addBillboard(-92, 14, Math.PI / 2, 'UNDERWORLD', 'ENTER IF YOU DARE', '#ef4444');

  // Petrol Pump
  const pumpGroup = new THREE.Group();
  pumpGroup.position.set(36, 0, -118);
  const pumpRoof = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 12), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35 }));
  pumpRoof.position.y = 5.4;
  pumpGroup.add(pumpRoof);
  [-6, 6].forEach((px) => {
    [-4, 4].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5.2, 10), trimDarkMat);
      col.position.set(px, 2.6, pz);
      pumpGroup.add(col);
    });
  });
  const pumpSign = createSignTexture('PETROL PUMP', 'GARASIYA FUEL', '#991b1b', '#facc15');
  const pumpBoard = new THREE.Mesh(
    new THREE.BoxGeometry(12, 1.6, 0.3),
    new THREE.MeshStandardMaterial({ map: pumpSign, emissive: 0xffffff, emissiveMap: pumpSign, emissiveIntensity: 0.45 })
  );
  pumpBoard.position.set(0, 6.1, 6.1);
  pumpGroup.add(pumpBoard);
  group.add(pumpGroup);

  // 5. Jeevan Lal's VIP Mansion Compound + Animated Ripple Pool
  const mansion = new THREE.Group();
  mansion.position.set(140, 0, -145);

  const marbleMat = new THREE.MeshPhysicalMaterial({ color: 0xebe6dc, roughness: 0.25, metalness: 0.08, clearcoat: 0.5 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.45, metalness: 0.35 });
  const poolWaterBump = createWaterBumpTexture();
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    bumpMap: poolWaterBump,
    bumpScale: 0.06,
    envMapIntensity: 1.4,
  });

  const terrace = new THREE.Mesh(new THREE.BoxGeometry(44, 0.4, 34), marbleMat);
  terrace.position.set(0, 0.2, 0);
  terrace.receiveShadow = !isSoftwareGl;
  mansion.add(terrace);

  const villaBody = new THREE.Mesh(new THREE.BoxGeometry(28, 9.5, 16), marbleMat);
  villaBody.position.set(0, 5.15, -6);
  villaBody.castShadow = !isSoftwareGl;
  villaBody.receiveShadow = !isSoftwareGl;
  mansion.add(villaBody);

  const upperWing = new THREE.Mesh(new THREE.BoxGeometry(18, 5.5, 12), darkSlateMat);
  upperWing.position.set(0, 12.6, -6);
  upperWing.castShadow = !isSoftwareGl;
  mansion.add(upperWing);

  const mansionSignTex = createSignTexture('JEEVAN MANSION', 'VIP COLONY ESTATE', '#0c0d12', '#d4af37');
  const mansionSign = new THREE.Mesh(
    new THREE.BoxGeometry(11, 2.4, 0.3),
    new THREE.MeshStandardMaterial({ map: mansionSignTex, emissive: 0xffffff, emissiveMap: mansionSignTex, emissiveIntensity: 0.5 })
  );
  mansionSign.position.set(0, 9.2, 2.2);
  mansion.add(mansionSign);

  const pool = new THREE.Mesh(new THREE.BoxGeometry(16, 0.25, 9), waterMat);
  pool.position.set(-10, 0.35, 9);
  mansion.add(pool);

  const helipad = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.15, 24), darkSlateMat);
  helipad.position.set(14, 0.45, 9);
  mansion.add(helipad);
  const heliRing = new THREE.Mesh(new THREE.RingGeometry(5.2, 5.8, 24), goldTrimMat);
  heliRing.rotation.x = -Math.PI / 2;
  heliRing.position.set(14, 0.54, 9);
  mansion.add(heliRing);

  group.add(mansion);
  colliders.push({ minX: 125, maxX: 155, minZ: -159, maxZ: -143 });

  // 6. Village Huts
  const hutWallMat = new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.9 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x7f5539, roughness: 0.95 });
  for (let i = 0; i < 6; i++) {
    const hx = -210 + (i % 3) * 18;
    const hz = -190 + Math.floor(i / 3) * 22;
    const hut = new THREE.Group();
    hut.position.set(hx, 0, hz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.0, 3.2, 12), hutWallMat);
    base.position.y = 1.6;
    base.castShadow = !isSoftwareGl;
    hut.add(base);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.6, 12), thatchMat);
    roof.position.y = 4.5;
    hut.add(roof);
    group.add(hut);
    colliders.push({ minX: hx - 3.8, maxX: hx + 3.8, minZ: hz - 3.8, maxZ: hz + 3.8 });
  }

  // 7. Secret Underground City Tunnel Entrance
  const tunnelGroup = new THREE.Group();
  tunnelGroup.position.set(-185, 0, 10);
  const archMat = new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.45, metalness: 0.45 });
  const portalGlow = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x9333ea,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  const archLeft = new THREE.Mesh(new THREE.BoxGeometry(2, 6, 8), archMat);
  archLeft.position.set(0, 3, -5);
  tunnelGroup.add(archLeft);
  const archRight = new THREE.Mesh(new THREE.BoxGeometry(2, 6, 8), archMat);
  archRight.position.set(0, 3, 5);
  tunnelGroup.add(archRight);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2, 12), archMat);
  archTop.position.set(0, 6.5, 0);
  tunnelGroup.add(archTop);
  const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 9), portalGlow);
  neonStrip.position.set(1.1, 5.6, 0);
  tunnelGroup.add(neonStrip);
  group.add(tunnelGroup);

  // 8. Highway Overpass Bridge
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.78 });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(46, 1.2, 18), bridgeMat);
  bridge.position.set(0, 6.5, -160);
  group.add(bridge);
  [-20, 20].forEach((bx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 6.5, 16), bridgeMat);
    pillar.position.set(bx, 3.25, -160);
    group.add(pillar);
    colliders.push({ minX: bx - 1.4, maxX: bx + 1.4, minZ: -168.5, maxZ: -151.5 });
  });

  // 9. Natural Horizon Mountains
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x3b4439, roughness: 0.96, flatShading: true });
  const ridgeCount = 42;
  for (let i = 0; i < ridgeCount; i++) {
    const angle = (i / ridgeCount) * Math.PI * 2;
    const dist = 345 + (i % 3) * 30;
    const mx = Math.cos(angle) * dist;
    const mz = Math.sin(angle) * dist;
    const h = 42 + (i % 5) * 18;
    const r = 38 + (i % 4) * 14;
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mountainMat);
    mtn.position.set(mx, h / 2 - 2, mz);
    mtn.rotation.y = i * 0.7;
    group.add(mtn);
  }

  // 10. REAL GTA-STYLE FOLIAGE: Palm Trees (Curved Trunks + Arching Feathered Fronds) & Leafy Canopy Trees & Shrubs
  const barkTex = createBarkTexture(maxAnisotropy);
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.92, metalness: 0.02 });
  const frondTex = createPalmFrondTexture(maxAnisotropy);
  const frondMat = new THREE.MeshStandardMaterial({
    map: frondTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  const leafTex = createLeafClusterTexture(maxAnisotropy);
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });

  // Palm Tree Spots along Boulevards, Shopping Plaza & VIP Mansion
  const palmSpots: [number, number][] = [];
  [-134, -106, -54, -26, 26, 54, 106, 134].forEach((coord) => {
    palmSpots.push([10.6, coord]);
    palmSpots.push([-10.6, coord]);
    palmSpots.push([coord, 10.6]);
    palmSpots.push([coord, -10.6]);
  });
  // Extra VIP Mansion palms
  palmSpots.push([122, -135], [158, -135], [122, -155], [158, -155]);

  // Curved palm trunk geometry
  const palmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.25, 3.0, 0.1),
    new THREE.Vector3(0.45, 6.2, 0.2),
    new THREE.Vector3(0.3, 9.2, 0.05),
  ]);
  const palmTrunkGeo = new THREE.TubeGeometry(palmCurve, 10, 0.24, 7, false);
  const palmTrunkInst = new THREE.InstancedMesh(palmTrunkGeo, barkMat, palmSpots.length);

  // Arching palm frond blade geometry (curved downward along +Z)
  const frondGeo = new THREE.PlaneGeometry(1.75, 4.4, 2, 6);
  frondGeo.translate(0, 2.2, 0);
  const fPos = frondGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const py = fPos.getY(i);
    const t = py / 4.4;
    // Bend outward & droop realistically
    fPos.setZ(i, t * 2.8);
    fPos.setY(i, Math.sin(t * Math.PI * 0.72) * 1.45 - t * t * 0.65);
  }
  frondGeo.computeVertexNormals();

  const frondsPerPalm = 8;
  const palmFrondInst = new THREE.InstancedMesh(frondGeo, frondMat, palmSpots.length * frondsPerPalm);
  const dummy = new THREE.Object3D();

  palmSpots.forEach(([px, pz], idx) => {
    const scale = 0.88 + ((idx * 19) % 24) * 0.01;
    const rotY = (idx * 1.7) % (Math.PI * 2);
    dummy.position.set(px, 0, pz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    palmTrunkInst.setMatrixAt(idx, dummy.matrix);

    // Crown top position in world space
    const crownX = px + Math.cos(-rotY) * 0.3 * scale + Math.sin(rotY) * 0.05 * scale;
    const crownZ = pz - Math.sin(-rotY) * 0.3 * scale + Math.cos(rotY) * 0.05 * scale;
    const crownY = 9.0 * scale;

    for (let f = 0; f < frondsPerPalm; f++) {
      const fIdx = idx * frondsPerPalm + f;
      dummy.position.set(crownX, crownY, crownZ);
      dummy.rotation.set(0.15 + (f % 2) * 0.22, rotY + (f / frondsPerPalm) * Math.PI * 2, 0);
      dummy.scale.setScalar(scale * (0.9 + (f % 3) * 0.08));
      dummy.updateMatrix();
      palmFrondInst.setMatrixAt(fIdx, dummy.matrix);
    }
  });

  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmFrondInst.instanceMatrix.needsUpdate = true;
  palmTrunkInst.computeBoundingSphere();
  palmFrondInst.computeBoundingSphere();
  palmTrunkInst.castShadow = !isSoftwareGl;
  palmFrondInst.castShadow = !isSoftwareGl;
  group.add(palmTrunkInst, palmFrondInst);

  // Leafy Shade Trees (Village, Parks, Perimeter Groves) using Crossed Alpha Leaf Cards
  const shadeSpots: [number, number][] = [];
  for (let i = 0; i < 120; i++) {
    const tx = Math.sin(i * 12.9898) * 265;
    const tz = Math.cos(i * 78.233) * 265;
    const onRoad = roadPositions.some((r) => Math.abs(tx - r) < 14 || Math.abs(tz - r) < 14);
    const inAirport = tx < -175 && tz > 95;
    const inCore = Math.abs(tx) < 155 && Math.abs(tz) < 155;
    if (!onRoad && !inAirport && !inCore) {
      shadeSpots.push([tx, tz]);
    }
  }

  if (shadeSpots.length > 0) {
    const sTrunkGeo = new THREE.CylinderGeometry(0.24, 0.45, 4.0, 8);
    sTrunkGeo.translate(0, 2.0, 0);
    const sTrunkInst = new THREE.InstancedMesh(sTrunkGeo, barkMat, shadeSpots.length);

    // 4 crossed leaf cluster cards per tree for volumetric real foliage look
    const cardGeo = new THREE.PlaneGeometry(4.4, 4.4);
    const cardsPerTree = 4;
    const leafCardInst = new THREE.InstancedMesh(cardGeo, leafMat, shadeSpots.length * cardsPerTree);
    const tint = new THREE.Color();

    shadeSpots.forEach(([tx, tz], idx) => {
      const s = 0.85 + ((idx * 37) % 30) * 0.01;
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      sTrunkInst.setMatrixAt(idx, dummy.matrix);

      for (let c = 0; c < cardsPerTree; c++) {
        const cIdx = idx * cardsPerTree + c;
        const angle = (c / cardsPerTree) * Math.PI;
        dummy.position.set(tx + (c === 3 ? 0 : Math.cos(angle) * 0.4), (4.6 + (c % 2) * 0.7) * s, tz + (c === 3 ? 0 : Math.sin(angle) * 0.4));
        dummy.rotation.set(c === 3 ? Math.PI / 2 : 0.15, angle + idx * 0.5, 0);
        dummy.scale.setScalar(s * (c === 3 ? 1.15 : 1.0));
        dummy.updateMatrix();
        leafCardInst.setMatrixAt(cIdx, dummy.matrix);
        tint.setHSL(0.28 + (idx % 5) * 0.015, 0.45, 0.75 + (c % 2) * 0.12);
        leafCardInst.setColorAt(cIdx, tint);
      }
    });

    sTrunkInst.instanceMatrix.needsUpdate = true;
    leafCardInst.instanceMatrix.needsUpdate = true;
    if (leafCardInst.instanceColor) leafCardInst.instanceColor.needsUpdate = true;
    sTrunkInst.computeBoundingSphere();
    leafCardInst.computeBoundingSphere();
    sTrunkInst.castShadow = !isSoftwareGl;
    group.add(sTrunkInst, leafCardInst);
  }

  // Ornamental Sidewalk Shrubs / Planter Bushes in Downtown & VIP Colony
  const shrubSpots: [number, number][] = [
    [-20, -20], [20, -20], [-20, 20], [20, 20],
    [-60, -20], [60, -20], [-60, 20], [60, 20],
    [126, -125], [134, -125], [146, -125], [154, -125],
    [102, 82], [138, 82], [-102, 82], [-138, 82],
  ];
  const shrubGeo = new THREE.PlaneGeometry(2.1, 1.5);
  const shrubInst = new THREE.InstancedMesh(shrubGeo, leafMat, shrubSpots.length * 2);
  shrubSpots.forEach(([sx, sz], idx) => {
    for (let k = 0; k < 2; k++) {
      dummy.position.set(sx, 0.72, sz);
      dummy.rotation.set(0, k * (Math.PI / 2) + idx * 0.4, 0);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(idx * 2 + k, dummy.matrix);
    }
  });
  shrubInst.instanceMatrix.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  group.add(shrubInst);

  // 11. Instanced Streetlights along Avenues & Medians
  const lampPositions: [number, number][] = [];
  [-160, -80, 0, 80, 160].forEach((rx) => {
    for (let z = -190; z <= 190; z += 48) {
      if (Math.abs(z % 80) > 10) {
        lampPositions.push([rx + 10.2, z]);
      }
    }
  });

  if (lampPositions.length > 0) {
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.17, 6.4, 8);
    poleGeo.translate(0, 3.2, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.78, roughness: 0.28 });
    const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);

    const bulbGeo = new THREE.BoxGeometry(0.95, 0.28, 0.48);
    bulbGeo.translate(-0.35, 6.4, 0);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    });
    lampLights.push(bulbMat);
    const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPositions.length);

    lampPositions.forEach(([lx, lz], idx) => {
      dummy.position.set(lx, 0, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleInst.setMatrixAt(idx, dummy.matrix);
      bulbInst.setMatrixAt(idx, dummy.matrix);
    });
    poleInst.instanceMatrix.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;
    poleInst.computeBoundingSphere();
    bulbInst.computeBoundingSphere();
    group.add(poleInst, bulbInst);
  }

  return { group, colliders, lampLights, facadeLitMaterials, roadCoords, poolWaterBump };
}
