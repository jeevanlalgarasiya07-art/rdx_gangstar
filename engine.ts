import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CharacterId,
  CHARACTERS,
  DISTRICTS,
  GraphicsQuality,
  HudSnapshot,
  MissionDef,
  PHASE1_MISSIONS,
  SaveState,
  TimeOfDay,
  VEHICLE_DEFS,
  VehicleKind,
} from './types';
import { buildGarasiyaCity, CityBuildResult } from './city';
import { animateCharacterRig, AnimState, CharacterRig, createCharacterRig, getCharacterDef } from './characters';
import { createVehicle, updateVehicleAppearance, VehicleInstance } from './vehicles';
import { gameAudio } from './audio';

// Module-level reusable math helpers (Zero GC in tick)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();

interface EnemyActor {
  rig: CharacterRig;
  x: number;
  z: number;
  hp: number;
  alive: boolean;
  hitFlash: number;
}

interface TrafficCar {
  mesh: VehicleInstance;
  axis: 'x' | 'z';
  lanePos: number;
  dir: 1 | -1;
  pos: number;
  speed: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onMissionEvent: (type: 'start' | 'complete', mission: MissionDef) => void;
  onContextLost: (lost: boolean) => void;
  onSaveRequested: () => void;
}

export class GarasiyaEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyMat!: THREE.ShaderMaterial;
  private skyMesh!: THREE.Mesh;
  private city!: CityBuildResult;

  private playerRig!: CharacterRig;
  private playerId: CharacterId = 'jeevan';
  private playerPos = new THREE.Vector3(0, 0, 32);
  private playerVelY = 0;
  private playerRotY = Math.PI;
  private onGround = true;
  private playerHealth = 100;
  private money = 25000;

  private vehicles: VehicleInstance[] = [];
  private scorpioMain!: VehicleInstance;
  private currentVehicle: VehicleInstance | null = null;

  private enemies: EnemyActor[] = [];
  private trafficCars: TrafficCar[] = [];

  private beaconGroup!: THREE.Group;
  private beaconRing!: THREE.Mesh;
  private beaconBeam!: THREE.Mesh;

  // Camera & Input State
  private camYaw = 0;
  private camPitch = 0.28;
  private camDist = 6.2;
  private cameraSensitivity = 1.0;

  private keys: Record<string, boolean> = {};
  private joyX = 0;
  private joyY = 0;
  private touchSprint = false;
  private touchGas = false;
  private touchBrake = false;
  private touchSteer = 0; // -1 left, 1 right

  // Mode & Mission State
  private mode: 'menu' | 'character_select' | 'playing' | 'paused' = 'menu';
  private activeMission: MissionDef | null = null;
  private missionStepIndex = 0;
  private completedMissions: number[] = [];

  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private hudTimer = 0;
  private footstepTimer = 0.05;
  private lastCryAt = -10;
  private timeOfDay: TimeOfDay = 'sunset';

  constructor(container: HTMLElement, save: SaveState, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.playerId = save.selectedCharacter;
    this.money = save.money;
    this.completedMissions = [...save.completedMissions];
    this.playerPos.set(save.playerPos.x, 0, save.playerPos.z);
    this.playerRotY = save.playerPos.rotY;
    this.timeOfDay = save.timeOfDay;
    this.cameraSensitivity = save.cameraSensitivity;
    gameAudio.setEnabled(save.soundEnabled);

    this.initRendererAndScene(save);
    this.bindEvents();
    this.startMissionById(save.activeMissionId);
    this.tick();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private initRendererAndScene(save: SaveState) {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && save.graphicsQuality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.applyGraphicsQuality(save.graphicsQuality);
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Mandatory studio environment map for crisp metallic/glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      60,
      (this.container.clientWidth || window.innerWidth) / (this.container.clientHeight || window.innerHeight),
      0.2,
      750
    );

    // Procedural Atmospheric Sky Dome Shader (Horizon -> Zenith + Sun Halo + Stars)
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x1e293b) },
        uHorizonColor: { value: new THREE.Color(0xf97316) },
        uSunDir: { value: new THREE.Vector3(-0.6, 0.28, 0.6).normalize() },
        uSunColor: { value: new THREE.Color(0xfdba74) },
        uStarIntensity: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = position;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uStarIntensity;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.55));
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * (pow(sunDot, 14.0) * 0.45 + pow(sunDot, 180.0) * 0.9);
          if (uStarIntensity > 0.01 && h > 0.08) {
            float star = step(0.9965, hash(floor(dir * 260.0)));
            col += vec3(0.95, 0.97, 1.0) * star * uStarIntensity * smoothstep(0.08, 0.35, h);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 20), this.skyMat);
    this.scene.add(this.skyMesh);

    // 3-Point Warm/Cool Outdoor Rig
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x3b2f26, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    this.sunLight.position.set(80, 120, 60);
    this.sunLight.castShadow = !this.isSoftwareGl;
    const shadowSize = save.graphicsQuality === 'high' ? 2048 : 1024;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 240;
    const d = 55;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.018;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.city = buildGarasiyaCity(maxAniso, this.isSoftwareGl);
    this.scene.add(this.city.group);

    this.applyTimeOfDay(this.timeOfDay);

    // Spawn Playable Character
    this.spawnPlayerRig(this.playerId);

    // Spawn Fleet Vehicles around Garasiya City
    this.spawnVehicles(save);

    // Spawn NPC Crew Members at District Hubs
    this.spawnCrewNpcs();

    // Spawn Ambient AI Traffic
    this.spawnTraffic();

    // Mission 3D Golden Beacon
    this.createMissionBeacon();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private spawnPlayerRig(charId: CharacterId) {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
    }
    this.playerId = charId;
    const def = getCharacterDef(charId);
    this.playerRig = createCharacterRig(def, this.isSoftwareGl, false);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
    this.scene.add(this.playerRig.root);
  }

  private spawnVehicles(save: SaveState) {
    // 1. Signature Black Scorpio near Downtown & Garage
    this.scorpioMain = createVehicle('scorpio_main', 'scorpio_black', this.isSoftwareGl, save.scorpioColor, save.scorpioPlate);
    this.scorpioMain.root.position.set(12, 0, 22);
    this.scorpioMain.root.rotation.y = -Math.PI / 4;
    this.scene.add(this.scorpioMain.root);
    this.vehicles.push(this.scorpioMain);

    // 2. Scorpio N at VIP Mansion
    const scorpioN = createVehicle('scorpio_vip', 'scorpio_n', this.isSoftwareGl, undefined, 'VIP 001');
    scorpioN.root.position.set(132, 0, -124);
    scorpioN.root.rotation.y = Math.PI;
    this.scene.add(scorpioN.root);
    this.vehicles.push(scorpioN);

    // 3. Thar 4x4 at Gangster District
    const thar = createVehicle('thar_gang', 'thar_red', this.isSoftwareGl, undefined, 'RAMU 07');
    thar.root.position.set(-128, 0, 86);
    thar.root.rotation.y = Math.PI / 2;
    this.scene.add(thar.root);
    this.vehicles.push(thar);

    // 4. Police Car at Police Station
    const police = createVehicle('police_hq', 'police_car', this.isSoftwareGl, undefined, 'GAR POL');
    police.root.position.set(-96, 0, -96);
    police.root.rotation.y = 0;
    this.scene.add(police.root);
    this.vehicles.push(police);

    // 5. Super Sports Bike at Shopping Market
    const bike = createVehicle('bike_market', 'sports_bike', this.isSoftwareGl, undefined, 'MONU 99');
    bike.root.position.set(110, 0, 92);
    bike.root.rotation.y = -Math.PI / 2;
    this.scene.add(bike.root);
    this.vehicles.push(bike);
  }

  private spawnCrewNpcs() {
    const spots: { id: CharacterId; x: number; z: number; rot: number }[] = [
      { id: 'ramu', x: -28, z: -12, rot: 0.4 },
      { id: 'monu', x: -135, z: 95, rot: 0.8 },
      { id: 'roshni', x: 120, z: 95, rot: -0.6 },
      { id: 'payal', x: 123, z: 94, rot: -0.9 },
    ];
    spots.forEach((s) => {
      const rig = createCharacterRig(getCharacterDef(s.id), this.isSoftwareGl, false);
      rig.root.position.set(s.x, 0, s.z);
      rig.root.rotation.y = s.rot;
      rig.introTimer = 0;
      this.scene.add(rig.root);
    });
  }

  private spawnTraffic() {
    const specs: { kind: VehicleKind; axis: 'x' | 'z'; lane: number; dir: 1 | -1; pos: number; speed: number }[] = [
      { kind: 'scorpio_n', axis: 'z', lane: 3.8, dir: 1, pos: -120, speed: 12 },
      { kind: 'thar_red', axis: 'z', lane: -83.8, dir: -1, pos: 110, speed: 11 },
      { kind: 'police_car', axis: 'x', lane: 83.8, dir: 1, pos: -130, speed: 13 },
      { kind: 'scorpio_black', axis: 'x', lane: -83.8, dir: -1, pos: 140, speed: 10 },
    ];
    specs.forEach((sp, i) => {
      const v = createVehicle(`traffic_${i}`, sp.kind, true, undefined, `GC 0${i + 1}`);
      if (sp.axis === 'z') {
        v.root.position.set(sp.lane, 0, sp.pos);
        v.root.rotation.y = sp.dir > 0 ? 0 : Math.PI;
      } else {
        v.root.position.set(sp.pos, 0, sp.lane);
        v.root.rotation.y = sp.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      this.scene.add(v.root);
      this.trafficCars.push({
        mesh: v,
        axis: sp.axis,
        lanePos: sp.lane,
        dir: sp.dir,
        pos: sp.pos,
        speed: sp.speed,
      });
    });
  }

  private createMissionBeacon() {
    this.beaconGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(2.2, 2.8, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    this.beaconRing = new THREE.Mesh(ringGeo, ringMat);
    this.beaconRing.rotation.x = -Math.PI / 2;
    this.beaconRing.position.y = 0.09;
    this.beaconGroup.add(this.beaconRing);

    const beamGeo = new THREE.CylinderGeometry(1.1, 1.5, 22, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.beaconBeam = new THREE.Mesh(beamGeo, beamMat);
    this.beaconBeam.position.y = 11;
    this.beaconGroup.add(this.beaconBeam);

    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    const dom = this.renderer.domElement;
    dom.addEventListener('webglcontextlost', this.onWebglLost);
    dom.addEventListener('webglcontextrestored', this.onWebglRestored);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    dom.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'playing') return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!dragging || this.mode !== 'playing') return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      this.camYaw -= dx * 0.0055 * this.cameraSensitivity;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004 * this.cameraSensitivity, 0.05, 0.95);
    });

    window.addEventListener('pointerup', () => {
      dragging = false;
    });

    dom.addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'playing') return;
        this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.004, 3.8, 12.5);
      },
      { passive: true }
    );
  }

  private onWebglLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onWebglRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys[e.code] = true;
    if (this.mode !== 'playing') return;

    if (e.code === 'KeyE') {
      this.toggleEnterExitVehicle();
    } else if (e.code === 'KeyF') {
      this.triggerPunch();
    } else if (e.code === 'KeyH' && this.currentVehicle) {
      this.playCurrentHorn();
    } else if (e.code === 'KeyL' && this.currentVehicle) {
      this.toggleHeadlights();
    } else if (e.code === 'KeyV' && !this.currentVehicle) {
      this.triggerShout();
    } else if (e.code === 'KeyB' && !this.currentVehicle) {
      this.triggerCry();
    } else if (e.code === 'KeyC' && !this.currentVehicle) {
      const idx = CHARACTERS.findIndex((c) => c.id === this.playerId);
      const next = CHARACTERS[(idx + 1) % CHARACTERS.length];
      this.switchCharacter(next.id);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  // --- PUBLIC API FOR UI ---

  public setMode(mode: 'menu' | 'character_select' | 'playing' | 'paused') {
    this.mode = mode;
    if (mode === 'playing') {
      gameAudio.unlock();
    } else {
      gameAudio.updateEngineSound(false, this.currentVehicle?.kind || 'scorpio_black', 0);
      gameAudio.stopPoliceSiren();
    }
  }

  public switchCharacter(charId: CharacterId) {
    if (this.currentVehicle) {
      this.exitVehicle();
    }
    this.spawnPlayerRig(charId);
    gameAudio.playClick();
    gameAudio.playShout(charId, true);
  }

  public customizeScorpio(colorHex: number, plateText: string) {
    updateVehicleAppearance(this.scorpioMain, colorHex, plateText);
  }

  public addMoney(amount: number) {
    if (amount <= 0) return;
    this.money += amount;
    this.emitHud();
    this.callbacks.onSaveRequested();
  }

  public summonScorpioToPlayer() {
    if (this.currentVehicle === this.scorpioMain) return;
    const aheadX = this.playerPos.x + Math.sin(this.playerRotY) * 6;
    const aheadZ = this.playerPos.z + Math.cos(this.playerRotY) * 6;
    this.scorpioMain.root.position.set(aheadX, 0, aheadZ);
    this.scorpioMain.root.rotation.y = this.playerRotY + Math.PI / 2;
    this.scorpioMain.speed = 0;
    this.scorpioMain.health = 100;
  }

  public teleportToDistrict(districtId: string) {
    const d = DISTRICTS.find((item) => item.id === districtId);
    if (!d) return;
    if (this.currentVehicle) {
      this.currentVehicle.root.position.set(d.x, 0, d.z);
      this.currentVehicle.speed = 0;
    } else {
      this.playerPos.set(d.x, 0, d.z);
      this.playerRig.root.position.copy(this.playerPos);
    }
  }

  public applyGraphicsQuality(q: GraphicsQuality) {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const pr = q === 'low' ? 1 : q === 'medium' ? Math.min(window.devicePixelRatio, 1.5) : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = q !== 'low';
  }

  public applyTimeOfDay(tod: TimeOfDay) {
    this.timeOfDay = tod;
    if (tod === 'day') {
      const fogColor = 0xa8c8e8;
      this.scene.fog = new THREE.FogExp2(fogColor, 0.0026);
      this.skyMat.uniforms.uTopColor.value.setHex(0x2563eb);
      this.skyMat.uniforms.uHorizonColor.value.setHex(fogColor);
      this.skyMat.uniforms.uSunDir.value.set(0.65, 0.72, 0.45).normalize();
      this.skyMat.uniforms.uSunColor.value.setHex(0xfffbeb);
      this.skyMat.uniforms.uStarIntensity.value = 0.0;
      this.sunLight.color.setHex(0xfffbeb);
      this.sunLight.intensity = 2.35;
      this.hemiLight.color.setHex(0x93c5fd);
      this.hemiLight.groundColor.setHex(0x4b5542);
      this.hemiLight.intensity = 0.9;
      this.city.lampLights.forEach((m) => (m.emissiveIntensity = 0.1));
      this.city.facadeLitMaterials.forEach((m) => (m.emissiveIntensity = 0.08));
    } else if (tod === 'sunset') {
      const fogColor = 0x563242;
      this.scene.fog = new THREE.FogExp2(fogColor, 0.0032);
      this.skyMat.uniforms.uTopColor.value.setHex(0x161930);
      this.skyMat.uniforms.uHorizonColor.value.setHex(0xea580c);
      this.skyMat.uniforms.uSunDir.value.set(-0.72, 0.22, 0.65).normalize();
      this.skyMat.uniforms.uSunColor.value.setHex(0xfdba74);
      this.skyMat.uniforms.uStarIntensity.value = 0.2;
      this.sunLight.color.setHex(0xfb923c);
      this.sunLight.intensity = 2.1;
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x1f2430);
      this.hemiLight.intensity = 0.7;
      this.city.lampLights.forEach((m) => (m.emissiveIntensity = 1.05));
      this.city.facadeLitMaterials.forEach((m) => (m.emissiveIntensity = 0.45));
    } else {
      const fogColor = 0x0b101b;
      this.scene.fog = new THREE.FogExp2(fogColor, 0.0038);
      this.skyMat.uniforms.uTopColor.value.setHex(0x03060d);
      this.skyMat.uniforms.uHorizonColor.value.setHex(0x111a2e);
      this.skyMat.uniforms.uSunDir.value.set(0.4, 0.6, -0.5).normalize();
      this.skyMat.uniforms.uSunColor.value.setHex(0xcbd5e1);
      this.skyMat.uniforms.uStarIntensity.value = 1.0;
      this.sunLight.color.setHex(0x94a3b8);
      this.sunLight.intensity = 0.75;
      this.hemiLight.color.setHex(0x1e293b);
      this.hemiLight.groundColor.setHex(0x0b0d12);
      this.hemiLight.intensity = 0.55;
      this.city.lampLights.forEach((m) => (m.emissiveIntensity = 1.55));
      this.city.facadeLitMaterials.forEach((m) => (m.emissiveIntensity = 0.85));
    }
  }

  public setCameraSensitivity(val: number) {
    this.cameraSensitivity = val;
  }

  public setTouchInput(joyX: number, joyY: number, sprint: boolean) {
    this.joyX = joyX;
    this.joyY = joyY;
    this.touchSprint = sprint;
  }

  public setDriveButtons(gas: boolean, brake: boolean, steer: number) {
    this.touchGas = gas;
    this.touchBrake = brake;
    this.touchSteer = steer;
  }

  public rotateCameraBy(dx: number, dy: number) {
    this.camYaw -= dx * 0.006 * this.cameraSensitivity;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045 * this.cameraSensitivity, 0.05, 0.95);
  }

  public triggerJump() {
    if (this.currentVehicle || !this.onGround || this.mode !== 'playing') return;
    this.playerVelY = 7.8;
    this.onGround = false;
    gameAudio.playJump(this.playerId);
  }

  public triggerShout() {
    if (this.mode !== 'playing') return;
    gameAudio.playShout(this.playerId, false);
  }

  public triggerCry() {
    if (this.mode !== 'playing') return;
    gameAudio.playCry(this.playerId);
  }

  public playCurrentHorn() {
    if (!this.currentVehicle || this.mode !== 'playing') return;
    gameAudio.playHorn(this.currentVehicle.kind);
  }

  public triggerPunch() {
    if (this.currentVehicle || this.mode !== 'playing') return;
    if (this.playerRig.punchTimer > 0) return;
    this.playerRig.punchTimer = 0.35;

    let hitAny = false;
    const power = getCharacterDef(this.playerId).powerMul;
    this.enemies.forEach((enemy) => {
      if (!enemy.alive) return;
      const dist = Math.hypot(enemy.x - this.playerPos.x, enemy.z - this.playerPos.z);
      if (dist < 2.8) {
        enemy.hp -= 38 * power;
        enemy.hitFlash = 0.2;
        hitAny = true;
        if (enemy.hp <= 0) {
          enemy.alive = false;
          enemy.rig.root.rotation.x = -Math.PI / 2;
          enemy.rig.root.position.y = 0.25;
          gameAudio.playCry('ramu');
        }
      }
    });
    gameAudio.playPunch(hitAny, this.playerId);
  }

  public toggleHeadlights() {
    if (!this.currentVehicle) return;
    const v = this.currentVehicle;
    v.headlightsOn = !v.headlightsOn;
    v.headlightMaterial.emissiveIntensity = v.headlightsOn ? 0.95 : 0.05;
    v.headlightBeams.forEach((b) => (b.intensity = v.headlightsOn ? 14 : 0));
  }

  public toggleEnterExitVehicle() {
    if (this.mode !== 'playing') return;
    if (this.currentVehicle) {
      this.exitVehicle();
      return;
    }
    const nearest = this.findNearestVehicle(4.4);
    if (nearest) {
      this.currentVehicle = nearest;
      this.playerRig.root.visible = false;
      this.camYaw = nearest.root.rotation.y + Math.PI;
      gameAudio.playVehicleEnter(nearest.kind);
    }
  }

  private exitVehicle() {
    if (!this.currentVehicle) return;
    const v = this.currentVehicle;
    const exitX = v.root.position.x + Math.cos(v.root.rotation.y) * 2.3;
    const exitZ = v.root.position.z - Math.sin(v.root.rotation.y) * 2.3;
    this.playerPos.set(exitX, 0, exitZ);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.visible = true;
    this.currentVehicle = null;
    gameAudio.updateEngineSound(false, v.kind, 0);
    gameAudio.playVehicleExit(v.kind);
  }

  private findNearestVehicle(maxDist: number): VehicleInstance | null {
    let best: VehicleInstance | null = null;
    let bestDist = maxDist;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.root.position.x - this.playerPos.x, v.root.position.z - this.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  // --- MISSIONS ---

  public startMissionById(missionId: number | null) {
    this.clearMissionEnemies();
    if (!missionId) {
      this.activeMission = null;
      this.missionStepIndex = 0;
      return;
    }
    const found = PHASE1_MISSIONS.find((m) => m.id === missionId) || null;
    this.activeMission = found;
    this.missionStepIndex = 0;
    if (found) {
      this.setupCurrentStep();
      if (this.mode === 'playing') {
        this.callbacks.onMissionEvent('start', found);
      }
    }
  }

  private setupCurrentStep() {
    this.clearMissionEnemies();
    if (!this.activeMission) return;
    const step = this.activeMission.steps[this.missionStepIndex];
    if (!step) return;
    if (step.type === 'defeat_enemies' && step.enemyCount) {
      for (let i = 0; i < step.enemyCount; i++) {
        const angle = (i / step.enemyCount) * Math.PI * 2;
        const ex = step.targetX + Math.cos(angle) * 4.5;
        const ez = step.targetZ + Math.sin(angle) * 4.5;
        const rig = createCharacterRig(getCharacterDef('ramu'), this.isSoftwareGl, true);
        rig.root.position.set(ex, 0, ez);
        rig.introTimer = 0;
        this.scene.add(rig.root);
        this.enemies.push({ rig, x: ex, z: ez, hp: 100, alive: true, hitFlash: 0 });
      }
    }
  }

  private clearMissionEnemies() {
    this.enemies.forEach((e) => this.scene.remove(e.rig.root));
    this.enemies = [];
  }

  private updateMissions(dt: number) {
    if (!this.activeMission) {
      this.beaconGroup.visible = false;
      return;
    }
    const step = this.activeMission.steps[this.missionStepIndex];
    if (!step) return;

    this.beaconGroup.visible = true;
    this.beaconGroup.position.set(step.targetX, 0, step.targetZ);
    this.beaconRing.scale.setScalar(1 + Math.sin(this.elapsed * 4) * 0.12);
    this.beaconBeam.rotation.y += dt * 1.4;

    const px = this.currentVehicle ? this.currentVehicle.root.position.x : this.playerPos.x;
    const pz = this.currentVehicle ? this.currentVehicle.root.position.z : this.playerPos.z;
    const dist = Math.hypot(px - step.targetX, pz - step.targetZ);

    let stepDone = false;
    if (step.type === 'reach') {
      stepDone = dist <= step.radius;
    } else if (step.type === 'drive_vehicle') {
      stepDone = this.currentVehicle !== null && (!step.requiredVehicle || this.currentVehicle.kind === step.requiredVehicle);
    } else if (step.type === 'defeat_enemies') {
      stepDone = this.enemies.length > 0 && this.enemies.every((e) => !e.alive);
    }

    if (stepDone) {
      if (this.missionStepIndex < this.activeMission.steps.length - 1) {
        this.missionStepIndex++;
        this.setupCurrentStep();
        gameAudio.playClick();
      } else {
        const finished = this.activeMission;
        this.money += finished.reward;
        if (!this.completedMissions.includes(finished.id)) {
          this.completedMissions.push(finished.id);
        }
        gameAudio.playMissionComplete();
        const nextMission = PHASE1_MISSIONS.find((m) => m.id === finished.id + 1) || null;
        this.activeMission = nextMission;
        this.missionStepIndex = 0;
        this.setupCurrentStep();
        this.callbacks.onMissionEvent('complete', finished);
        this.callbacks.onSaveRequested();
      }
    }
  }

  // --- COLLISIONS & PHYSICS ---

  private resolveCollisions(x: number, z: number, radius: number): { x: number; z: number; hit: boolean } {
    let nx = THREE.MathUtils.clamp(x, -295, 295);
    let nz = THREE.MathUtils.clamp(z, -295, 295);
    let hit = nx !== x || nz !== z;

    for (const c of this.city.colliders) {
      const closestX = THREE.MathUtils.clamp(nx, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(nz, c.minZ, c.maxZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = radius - dist;
        nx += (dx / dist) * overlap;
        nz += (dz / dist) * overlap;
      }
    }
    return { x: nx, z: nz, hit };
  }

  private updatePlayerOnFoot(dt: number) {
    const moveForward = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) - this.joyY;
    const moveRight = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) + this.joyX;

    if (this.keys['Space'] && this.onGround) {
      this.triggerJump();
    }

    const inputMag = Math.min(1, Math.hypot(moveForward, moveRight));
    const isSprinting = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.touchSprint);
    const charSpeedMul = getCharacterDef(this.playerId).speedMul;
    const speed = (isSprinting ? 10.5 : 5.4) * charSpeedMul;

    let animState: AnimState = 'idle';
    if (inputMag > 0.08 && this.playerRig.punchTimer <= 0) {
      // Camera-relative movement direction
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const dirX = -sinY * moveForward + cosY * moveRight;
      const dirZ = -cosY * moveForward - sinY * moveRight;
      const len = Math.hypot(dirX, dirZ) || 1;
      const nx = dirX / len;
      const nz = dirZ / len;

      const targetYaw = Math.atan2(nx, nz);
      // Shortest-angle lerp
      let diff = targetYaw - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * Math.min(1, dt * 12);

      const nextX = this.playerPos.x + nx * speed * inputMag * dt;
      const nextZ = this.playerPos.z + nz * speed * inputMag * dt;
      const res = this.resolveCollisions(nextX, nextZ, 0.55);
      this.playerPos.x = res.x;
      this.playerPos.z = res.z;
      animState = isSprinting ? 'run' : 'walk';

      if (this.onGround) {
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          gameAudio.playFootstep(isSprinting);
          this.footstepTimer = isSprinting ? 0.27 : 0.45;
        }
      }
    } else {
      this.footstepTimer = 0.05;
    }

    // Gravity
    const wasInAir = !this.onGround;
    if (!this.onGround || this.playerVelY !== 0) {
      this.playerVelY -= 21 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.playerVelY = 0;
        this.onGround = true;
        if (wasInAir) {
          gameAudio.playLand();
        }
      } else {
        animState = 'jump';
      }
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
    animateCharacterRig(this.playerRig, animState, this.elapsed, dt);
  }

  private updateVehicleDriving(dt: number) {
    const v = this.currentVehicle!;
    const def = VEHICLE_DEFS[v.kind];

    const throttle = (this.keys['KeyW'] || this.keys['ArrowUp'] || this.touchGas ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] || this.touchBrake ? 1 : 0) -
      this.joyY;
    const steerInput = (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
      this.joyX -
      this.touchSteer;

    const handbrake = Boolean(this.keys['Space']);

    if (throttle > 0.05) {
      v.speed += def.accel * throttle * dt;
    } else if (throttle < -0.05) {
      if (v.speed > 1.5) {
        v.speed -= def.accel * 1.8 * dt; // braking
      } else {
        v.speed += def.accel * 0.6 * throttle * dt; // reverse
      }
    } else {
      v.speed = THREE.MathUtils.damp(v.speed, 0, 2.2, dt);
    }

    if (handbrake) {
      v.speed = THREE.MathUtils.damp(v.speed, 0, 6.5, dt);
    }

    if ((handbrake || (throttle < -0.1 && v.speed > 5)) && Math.abs(v.speed) > 7) {
      gameAudio.playBrakeScreech();
    }

    v.speed = THREE.MathUtils.clamp(v.speed, -14, def.topSpeed);

    // Steering proportional to speed
    const targetSteer = THREE.MathUtils.clamp(steerInput, -1, 1) * 0.55;
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, targetSteer, 9, dt);

    if (Math.abs(v.speed) > 0.35) {
      const turnDir = v.speed >= 0 ? 1 : -1;
      const speedFactor = Math.min(1, Math.abs(v.speed) / 8);
      v.root.rotation.y += v.steerAngle * def.handling * speedFactor * turnDir * dt;
    }

    const forwardX = Math.sin(v.root.rotation.y);
    const forwardZ = Math.cos(v.root.rotation.y);
    const nextX = v.root.position.x + forwardX * v.speed * dt;
    const nextZ = v.root.position.z + forwardZ * v.speed * dt;
    const res = this.resolveCollisions(nextX, nextZ, v.kind === 'sports_bike' ? 1.1 : 1.75);

    if (res.hit && Math.abs(v.speed) > 6) {
      gameAudio.playCrash(Math.abs(v.speed) / def.topSpeed);
      v.health = Math.max(15, v.health - Math.abs(v.speed) * 0.35);
      v.speed *= -0.3;
    }

    v.root.position.x = res.x;
    v.root.position.z = res.z;

    // Keep player synced to vehicle position
    this.playerPos.set(res.x, 0, res.z);
    this.playerRotY = v.root.rotation.y;

    // Spin & steer wheels + subtle suspension body roll
    v.frontWheelPivots.forEach((p) => (p.rotation.y = v.steerAngle * 0.75));
    const wheelSpin = v.speed * dt * 2.2;
    v.wheels.forEach((w) => (w.rotation.x += wheelSpin));
    v.chassisGroup.rotation.z = THREE.MathUtils.damp(v.chassisGroup.rotation.z, -v.steerAngle * Math.min(1, Math.abs(v.speed) / 25) * 0.08, 8, dt);
    v.chassisGroup.rotation.x = THREE.MathUtils.damp(v.chassisGroup.rotation.x, -throttle * 0.025, 6, dt);

    // Smoothly center chase cam behind vehicle when driving unless dragging
    let yawDiff = v.root.rotation.y + Math.PI - this.camYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.camYaw += yawDiff * Math.min(1, dt * 2.4);

    gameAudio.updateEngineSound(true, v.kind, v.speed / def.topSpeed);
  }

  private updateEnemiesAndTraffic(dt: number) {
    // Rival Mission Enemies
    this.enemies.forEach((e) => {
      if (!e.alive) return;
      const dx = this.playerPos.x - e.x;
      const dz = this.playerPos.z - e.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 22 && dist > 1.7 && !this.currentVehicle) {
        const nx = dx / dist;
        const nz = dz / dist;
        e.x += nx * 3.1 * dt;
        e.z += nz * 3.1 * dt;
        e.rig.root.position.set(e.x, 0, e.z);
        e.rig.root.rotation.y = Math.atan2(nx, nz);
        animateCharacterRig(e.rig, 'walk', this.elapsed, dt);
      } else {
        animateCharacterRig(e.rig, 'idle', this.elapsed, dt);
      }
      if (dist < 1.85 && !this.currentVehicle) {
        this.playerHealth = Math.max(10, this.playerHealth - 7 * dt);
        gameAudio.playHurt(this.playerId);
        if (this.playerHealth < 30 && this.elapsed - this.lastCryAt > 3.5) {
          this.lastCryAt = this.elapsed;
          gameAudio.playCry(this.playerId);
        }
      }
    });

    // Ambient Traffic Vehicles
    this.trafficCars.forEach((tc) => {
      tc.pos += tc.dir * tc.speed * dt;
      if (tc.pos > 235) tc.pos = -235;
      if (tc.pos < -235) tc.pos = 235;
      if (tc.axis === 'z') {
        tc.mesh.root.position.set(tc.lanePos, 0, tc.pos);
      } else {
        tc.mesh.root.position.set(tc.pos, 0, tc.lanePos);
      }
      tc.mesh.wheels.forEach((w) => (w.rotation.x += tc.speed * dt * 2.0));
    });
  }

  private updateCamera(dt: number) {
    if (this.mode === 'menu') {
      // Dramatic rotating hero showcase around player & Black Scorpio
      const angle = this.elapsed * 0.25;
      const focusX = this.scorpioMain.root.position.x * 0.4 + this.playerPos.x * 0.6;
      const focusZ = this.scorpioMain.root.position.z * 0.4 + this.playerPos.z * 0.6;
      _camPos.set(focusX + Math.sin(angle) * 11.5, 4.2, focusZ + Math.cos(angle) * 11.5);
      _camLook.set(focusX, 1.5, focusZ);
      this.camera.position.lerp(_camPos, Math.min(1, dt * 4));
      this.camera.lookAt(_camLook);
      return;
    }

    if (this.mode === 'character_select') {
      // Close-up 360 showcase of selected playable character
      const angle = this.elapsed * 0.55;
      _camPos.set(
        this.playerPos.x + Math.sin(angle) * 3.4,
        1.65,
        this.playerPos.z + Math.cos(angle) * 3.4
      );
      _camLook.set(this.playerPos.x, 1.15, this.playerPos.z);
      this.camera.position.lerp(_camPos, Math.min(1, dt * 7));
      this.camera.lookAt(_camLook);
      animateCharacterRig(this.playerRig, 'idle', this.elapsed, dt);
      return;
    }

    // Gameplay Follow / Driving Chase Camera
    const targetDist = this.currentVehicle ? Math.max(this.camDist, 7.6) : this.camDist;
    const targetHeight = this.currentVehicle ? 2.4 : 1.7;
    const tx = this.currentVehicle ? this.currentVehicle.root.position.x : this.playerPos.x;
    const tz = this.currentVehicle ? this.currentVehicle.root.position.z : this.playerPos.z;

    const horiz = Math.cos(this.camPitch) * targetDist;
    const vert = Math.sin(this.camPitch) * targetDist + targetHeight;

    _vec3A.set(tx + Math.sin(this.camYaw) * horiz, vert, tz + Math.cos(this.camYaw) * horiz);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _vec3A.x, 10, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _vec3A.y, 10, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _vec3A.z, 10, dt);

    _vec3B.set(tx, targetHeight * 0.85, tz);
    this.camera.lookAt(_vec3B);

    // Dynamic FOV widening when speeding
    const speedRatio = this.currentVehicle ? Math.abs(this.currentVehicle.speed) / 40 : 0;
    const desiredFov = 60 + speedRatio * 14;
    if (Math.abs(this.camera.fov - desiredFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    // Keep shadow frustum centered near player
    this.sunLight.target.position.set(tx, 0, tz);
    this.sunLight.position.set(tx + 75, 115, tz + 55);
  }

  private getCurrentDistrict() {
    let best = DISTRICTS[0];
    let bestD = Infinity;
    for (const d of DISTRICTS) {
      const dist = Math.hypot(d.x - this.playerPos.x, d.z - this.playerPos.z);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    return best.name;
  }

  public getSaveSnapshot(base: SaveState): SaveState {
    return {
      ...base,
      selectedCharacter: this.playerId,
      money: this.money,
      completedMissions: [...this.completedMissions],
      activeMissionId: this.activeMission ? this.activeMission.id : null,
      playerPos: {
        x: Math.round(this.playerPos.x * 10) / 10,
        y: 0,
        z: Math.round(this.playerPos.z * 10) / 10,
        rotY: this.playerRotY,
      },
      timeOfDay: this.timeOfDay,
    };
  }

  private emitHud() {
    const step = this.activeMission?.steps[this.missionStepIndex] ?? null;
    const nearV = !this.currentVehicle ? this.findNearestVehicle(4.4) : null;
    const speedKmh = this.currentVehicle ? Math.round(Math.abs(this.currentVehicle.speed) * 3.6) : 0;
    const gear: 'P' | 'D' | 'R' = !this.currentVehicle
      ? 'P'
      : this.currentVehicle.speed < -0.5
        ? 'R'
        : this.currentVehicle.speed > 0.5
          ? 'D'
          : 'P';

    this.callbacks.onHudUpdate({
      health: Math.round(this.playerHealth),
      maxHealth: 100,
      money: this.money,
      inVehicle: Boolean(this.currentVehicle),
      vehicleName: this.currentVehicle ? VEHICLE_DEFS[this.currentVehicle.kind].name : null,
      vehicleHealth: this.currentVehicle ? Math.round(this.currentVehicle.health) : 100,
      speedKmh,
      gear,
      headlightsOn: this.currentVehicle ? this.currentVehicle.headlightsOn : false,
      nearVehicleName: nearV ? VEHICLE_DEFS[nearV.kind].name : null,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerRotY: this.playerRotY,
      districtName: this.getCurrentDistrict(),
      activeMission: this.activeMission,
      missionStepIndex: this.missionStepIndex,
      missionTarget: step ? { x: step.targetX, z: step.targetZ } : null,
      enemiesRemaining: this.enemies.filter((e) => e.alive).length,
      vehicles: this.vehicles.map((v) => ({ x: v.root.position.x, z: v.root.position.z, kind: v.kind })),
      enemies: this.enemies.map((e) => ({ x: e.x, z: e.z, alive: e.alive })),
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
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
    const dt = Math.min(this.clock.getDelta(), 0.08);
    this.elapsed += dt;

    if (this.mode === 'playing') {
      if (this.currentVehicle) {
        this.updateVehicleDriving(dt);
      } else {
        this.updatePlayerOnFoot(dt);
      }
      this.updateMissions(dt);
      this.updateEnemiesAndTraffic(dt);

      this.hudTimer += dt;
      if (this.hudTimer >= 0.08) {
        this.hudTimer = 0;
        this.emitHud();
      }
    } else if (this.mode === 'menu' || this.mode === 'character_select') {
      this.updateEnemiesAndTraffic(dt);
    }

    // Subtle animated pool ripples & sky dome tracking
    this.city.poolWaterBump.offset.x = (this.elapsed * 0.03) % 1;
    this.city.poolWaterBump.offset.y = (this.elapsed * 0.02) % 1;

    this.updateCamera(dt);
    this.skyMesh.position.copy(this.camera.position);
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
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onWebglLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onWebglRestored);
    gameAudio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
