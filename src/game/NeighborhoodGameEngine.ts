import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildNeighborhoodWorld, type BenchSeat } from "./buildNeighborhoodWorld";
import { buildForestPeople, type ForestNpcRuntime } from "./buildForestPeople";
import { buildForestDogs, type DogRuntime } from "./buildDog";
import { buildDoberman, type DobermanRuntime } from "./buildDoberman";
import { buildTrafficCars, type TrafficCarRuntime } from "./buildCar";
import { buildMotorcycle, type MotorcycleRig } from "./buildMotorcycle";
import { buildDetailedCarMesh, getDealershipCarSpec } from "./buildDealership";
import { buildHumanCharacter } from "./buildHumanCharacter";
import { createProceduralTextures } from "./proceduralTextures";
import { getTerrainHeight } from "./terrainMath";
import { soundFx } from "../audio/soundFx";
import {
  MAP_PLACES,
  type ActiveDialogue,
  type CameraPreset,
  type CharacterPalette,
  type CharacterUniformMode,
  type CompetitorShopId,
  type DealershipCarSpec,
  type GameState,
  type HairStyleId,
  type HeartBurstEvent,
  type HitBurstEvent,
  type JoystickVector,
  type MapPlaceId,
  type NearbyZone,
  type NpcScreenMarker,
  type PlayerTelemetry,
  type PressedKeysState,
  type RestaurantItem,
  type ShopType,
  type ShowroomCarId,
} from "../types";

export interface NeighborhoodEngineCallbacks {
  onTelemetry: (telemetry: PlayerTelemetry) => void;
  onKeysChange: (keys: PressedKeysState) => void;
  onNpcMarkers: (markers: NpcScreenMarker[]) => void;
  onTalkNpc: (dialogue: ActiveDialogue | null) => void;
  onOpenBarber: () => void;
  onOpenMarket: () => void;
  onOpenCafe: () => void;
  onOpenRestaurant: () => void;
  onOpenFirmSetup: () => void;
  onOpenMyShop: () => void;
  onOpenCompetitorShop: (shopId: CompetitorShopId) => void;
  onOpenDealership: () => void;
  onToggleMap: () => void;
  onTogglePhone: () => void;
  onHeartBurst: (event: HeartBurstEvent) => void;
  onHitBurst: (event: HitBurstEvent) => void;
  onToast: (message: string) => void;
  onContextLost: () => void;
}

const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGl(): boolean {
  try {
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return true;
    const ext = probe.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param) ?? "");
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function computeFacingLabel(dx: number, dz: number, lastAngle: number): string {
  const moving = Math.hypot(dx, dz) > 0.05;
  const angle = moving ? Math.atan2(dx, dz) : lastAngle;
  const deg = (THREE.MathUtils.radToDeg(angle) + 360) % 360;
  if (deg >= 337.5 || deg < 22.5) return "Güney";
  if (deg < 67.5) return "Güneydoğu";
  if (deg < 112.5) return "Doğu";
  if (deg < 157.5) return "Kuzeydoğu";
  if (deg < 202.5) return "Kuzey";
  if (deg < 247.5) return "Kuzeybatı";
  if (deg < 292.5) return "Batı";
  return "Güneybatı";
}

export class NeighborhoodGameEngine {
  private container: HTMLElement;
  private callbacks: NeighborhoodEngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ReturnType<typeof createProceduralTextures>;
  private world: ReturnType<typeof buildNeighborhoodWorld>;
  private npcs: ForestNpcRuntime[];
  private dogs: DogRuntime[];
  private doberman: DobermanRuntime;
  private cars: TrafficCarRuntime[];
  private motorcycle: MotorcycleRig;
  private character: ReturnType<typeof buildHumanCharacter>;
  private envTexture: THREE.Texture;

  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsed = 0;
  private lastTelemetryAt = 0;
  private lastMarkerAt = 0;
  private nextHeartId = 1;

  // Game & player state
  private gameState: GameState = "PLAYING";
  private cameraPreset: CameraPreset = "follow";
  private talkingNpcId: string | null = null;
  private nearbyNpc: ForestNpcRuntime | null = null;
  private nearbyZone: NearbyZone = null;
  private nearbyBench: BenchSeat | null = null;
  private distanceWalked = 0;
  private hunger = 86;
  private budgetTl = 1000;
  private hairStyle: HairStyleId = "lowfade";
  private kekoFollowMode = false; // Crew chills seated in neighborhood unless player summons!
  private shopFounded = false;
  private shopName = "";
  private shopType: ShopType = "pizza";
  private wearingUniform = false;

  // Interactive activity & combat states
  private coffeeDrinkTimer = 0;
  private coffeeBoostTimer = 0;
  private eatTimer = 0;
  private petTimer = 0;
  private heartEmitTimer = 0;
  private attackType: "punch" | "kick" | null = null;
  private attackTimer = 0;
  private attackDuration = 0.34;
  private attackHitDone = false;
  private camShake = 0;
  private nextHitId = 1;
  private isSeatedAtTable = false;
  private isSeatedOnBench = false;
  private activeSeat: BenchSeat | null = null;
  private savedStandX = 0;
  private savedStandZ = 0;

  // Third-person touch/mouse orbit camera!
  private camYaw = 0; // 0 = camera sits south (+Z) looking north (-Z) toward shops!
  private camPitch = 0.42; // Comfortable over-the-shoulder / 3rd-person angle
  private activePointerId: number | null = null;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerLastX = 0;
  private pointerLastY = 0;
  private pointerMovedDist = 0;

  // Player kinematics
  private playerX = 0;
  private playerHeightOffset = 0;
  private playerZ = 7.4;
  private velX = 0;
  private velY = 0;
  private velZ = 0;
  private facingAngle = Math.PI;
  private isGrounded = true;
  private playerRadius = 0.44;

  // Motorcycle state (MAX 100 km/s! Parked safely on south edge clear of traffic!)
  private isRiding = false;
  private bikeX = 2.6;
  private bikeZ = 4.6;
  private bikeAngle = Math.PI / 2;
  private bikeSpeedMps = 0;

  // Dealership purchased & drivable car state
  private ownedCars: ShowroomCarId[] = [];
  private activeCarId: ShowroomCarId | null = null;
  private isDrivingCar = false;
  private ownedCarX = 43.0;
  private ownedCarZ = 20.8;
  private ownedCarAngle = Math.PI;
  private ownedCarSpeedMps = 0;
  private ownedCarGroup: THREE.Group | null = null;
  private ownedCarWheels: THREE.Group[] = [];
  private ownedCarShadow: THREE.Group | null = null;
  private ownedCarGeos: THREE.BufferGeometry[] = [];
  private ownedCarMats: THREE.Material[] = [];

  // Input state
  private keyMap = new Set<string>();
  private joystickVec: JoystickVector = { x: 0, y: 0, magnitude: 0 };
  private lastKeysSignature = "";

  // Bound event listeners
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundResize: () => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundContextLost: (e: Event) => void;

  constructor(
    container: HTMLElement,
    initialPalette: CharacterPalette,
    callbacks: NeighborhoodEngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.touchAction = "none";
    this.renderer.domElement.style.cursor = "grab";
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x9bc0e2);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xb8cbe0, 0.0044);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.2, 440);
    this.camera.position.set(0, 5.2, 16.0);
    _currentLookAt.set(0, 1.5, 6.0);
    this.camera.lookAt(_currentLookAt);

    const hemi = new THREE.HemisphereLight(0xc2dcf5, 0x8b7e6d, 0.92);
    hemi.position.set(0, 55, 0);
    this.scene.add(hemi);

    const sunKey = new THREE.DirectionalLight(0xfff3da, 2.25);
    sunKey.position.set(34, 46, 26);
    sunKey.castShadow = !this.isSoftwareGl;
    sunKey.shadow.mapSize.set(1024, 1024);
    sunKey.shadow.camera.near = 4;
    sunKey.shadow.camera.far = 220;
    sunKey.shadow.camera.left = -88;
    sunKey.shadow.camera.right = 88;
    sunKey.shadow.camera.top = 88;
    sunKey.shadow.camera.bottom = -88;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.025;
    this.scene.add(sunKey);

    const rimLight = new THREE.DirectionalLight(0xaad0f0, 0.45);
    rimLight.position.set(-28, 18, -24);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.world = buildNeighborhoodWorld(this.textures, maxAniso);
    this.scene.add(this.world.group);

    this.npcs = buildForestPeople(
      this.scene,
      this.textures.contactShadow,
      this.textures.sneakerPattern,
    );
    this.dogs = buildForestDogs(this.scene, this.textures.contactShadow);

    // Player's loyal sleek black-and-tan Doberman!
    this.doberman = buildDoberman(this.scene, this.textures.contactShadow);

    // Passing 3D cars & yellow Taksi driving along both lanes!
    this.cars = buildTrafficCars(this.scene, this.textures.contactShadow);

    this.motorcycle = buildMotorcycle(this.textures.contactShadow);
    this.motorcycle.root.position.set(this.bikeX, 0.02, this.bikeZ);
    this.motorcycle.root.rotation.y = this.bikeAngle;
    this.motorcycle.contactShadow.position.set(this.bikeX, 0.035, this.bikeZ);
    this.motorcycle.contactShadow.rotation.z = -this.bikeAngle;
    this.scene.add(this.motorcycle.root);
    this.scene.add(this.motorcycle.contactShadow);

    this.character = buildHumanCharacter(initialPalette, this.textures.contactShadow, {
      build: "muscular",
      hairStyle: this.hairStyle,
      hasBeard: false,
      hasSunglasses: true,
      hasTracksuitStripes: true,
      sneakerTexture: this.textures.sneakerPattern,
    });
    this.character.root.position.set(this.playerX, 0, this.playerZ);
    this.character.root.rotation.y = this.facingAngle;
    this.character.contactShadow.position.set(this.playerX, 0.035, this.playerZ);
    this.scene.add(this.character.root);
    this.scene.add(this.character.contactShadow);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.handleBlur.bind(this);
    this.boundResize = this.handleResize.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost();
    };

    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", this.boundPointerDown);
    dom.addEventListener("pointermove", this.boundPointerMove);
    dom.addEventListener("pointerup", this.boundPointerUp);
    dom.addEventListener("pointercancel", this.boundPointerUp);
    dom.addEventListener("webglcontextlost", this.boundContextLost);

    window.addEventListener("keydown", this.boundKeyDown, { passive: false });
    window.addEventListener("keyup", this.boundKeyUp);
    window.addEventListener("blur", this.boundBlur);
    window.addEventListener("resize", this.boundResize);

    this.lastTimestamp = performance.now();
    this.emitKeysIfChanged();
    this.emitTelemetry();
    this.emitNpcMarkers();
    this.tick();
  }

  // --- Touch & Mouse Drag 3rd-Person Orbit Camera + Tap-to-Pet Doberman! ---
  private handlePointerDown(e: PointerEvent): void {
    if (this.gameState !== "PLAYING") return;
    if (this.activePointerId !== null) return;
    this.activePointerId = e.pointerId;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.pointerLastX = e.clientX;
    this.pointerLastY = e.clientY;
    this.pointerMovedDist = 0;
    this.renderer.domElement.setPointerCapture(e.pointerId);
    this.renderer.domElement.style.cursor = "grabbing";
  }

  private handlePointerMove(e: PointerEvent): void {
    if (e.pointerId !== this.activePointerId) return;
    const dx = e.clientX - this.pointerLastX;
    const dy = e.clientY - this.pointerLastY;
    this.pointerLastX = e.clientX;
    this.pointerLastY = e.clientY;
    this.pointerMovedDist += Math.hypot(dx, dy);

    // Dragging RIGHT rotates camera smoothly right (panning view toward right)!
    this.camYaw += dx * 0.0068;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.16, 1.05);
  }

  private handlePointerUp(e: PointerEvent): void {
    if (e.pointerId !== this.activePointerId) return;
    if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
      this.renderer.domElement.releasePointerCapture(e.pointerId);
    }
    this.activePointerId = null;
    this.renderer.domElement.style.cursor = "grab";

    // Short tap / click: check if player tapped directly on Motorcycle or Doberman!
    if (this.pointerMovedDist < 10 && this.gameState === "PLAYING") {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, this.camera);
      if (!this.isRiding && !this.isDrivingCar) {
        if (this.ownedCarGroup) {
          const carHits = _raycaster.intersectObject(this.ownedCarGroup, true);
          if (carHits.length > 0) {
            const distCar = Math.hypot(this.playerX - this.ownedCarX, this.playerZ - this.ownedCarZ);
            if (distCar < 8.5) {
              this.toggleOwnedCar(true);
              return;
            }
          }
        }
        const bikeHits = _raycaster.intersectObject(this.motorcycle.root, true);
        if (bikeHits.length > 0) {
          const distBike = Math.hypot(this.playerX - this.bikeX, this.playerZ - this.bikeZ);
          if (distBike < 7.5) {
            this.toggleMotorcycle(true);
            return;
          }
        }
      }
      const hits = _raycaster.intersectObjects(this.doberman.hitMeshes, false);
      if (hits.length > 0) {
        this.petDoberman();
      }
    }
  }

  public petDoberman(): void {
    if (this.gameState !== "PLAYING" || this.isRiding || this.isDrivingCar) return;
    if (this.isSeatedAtTable || this.isSeatedOnBench) this.standUp();

    // Bring player close beside Doberman gently if slightly away
    const dist = Math.hypot(this.playerX - this.doberman.x, this.playerZ - this.doberman.z);
    if (dist > 2.2 && dist < 10) {
      const angle = Math.atan2(this.playerX - this.doberman.x, this.playerZ - this.doberman.z);
      this.playerX = this.doberman.x + Math.sin(angle) * 1.1;
      this.playerZ = this.doberman.z + Math.cos(angle) * 1.1;
    }

    // Turn player to face Doberman warmly
    this.facingAngle = Math.atan2(this.doberman.x - this.playerX, this.doberman.z - this.playerZ);
    this.petTimer = 3.2;
    this.heartEmitTimer = 0.0;
    this.doberman.setSitting(true);
    this.doberman.triggerHappyHop();
    soundFx.playHappyBark();
    this.emitHeartOverDoberman();
    this.callbacks.onToast("Doberman seni çok sevdi! ❤️");
    this.emitTelemetry();
  }

  private emitHeartOverDoberman(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;
    _projVec.set(this.doberman.x, getTerrainHeight(this.doberman.x, this.doberman.z) + 1.4, this.doberman.z).project(this.camera);
    const sx = (_projVec.x * 0.5 + 0.5) * width;
    const sy = (-_projVec.y * 0.5 + 0.5) * height;
    this.callbacks.onHeartBurst({
      id: this.nextHeartId++,
      screenX: sx,
      screenY: sy,
    });
  }

  public triggerPunch(): void {
    if (this.gameState !== "PLAYING" || this.isRiding || this.isDrivingCar || this.attackTimer > 0) return;
    if (this.isSeatedAtTable || this.isSeatedOnBench) this.standUp();
    this.petTimer = 0;
    this.attackType = "punch";
    this.attackDuration = 0.3;
    this.attackTimer = this.attackDuration;
    this.attackHitDone = false;
    soundFx.playPunch(false);
  }

  public triggerKick(): void {
    if (this.gameState !== "PLAYING" || this.isRiding || this.isDrivingCar || this.attackTimer > 0) return;
    if (this.isSeatedAtTable || this.isSeatedOnBench) this.standUp();
    this.petTimer = 0;
    this.attackType = "kick";
    this.attackDuration = 0.38;
    this.attackTimer = this.attackDuration;
    this.attackHitDone = false;
    soundFx.playKick(false);
  }

  private resolveCombatHit(type: "punch" | "kick"): void {
    const reach = type === "kick" ? 3.4 : 2.9;
    const damage = type === "kick" ? 40 : 25;
    const pushStrength = type === "kick" ? 8.5 : 5.4;

    let closest: ForestNpcRuntime | null = null;
    let closestDist = reach;
    for (const npc of this.npcs) {
      if (npc.isKnockedDown) continue;
      const d = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
      if (d < closestDist) {
        closestDist = d;
        closest = npc;
      }
    }

    if (!closest) return;

    const dx = closest.x - this.playerX;
    const dz = closest.z - this.playerZ;
    const dist = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / dist;
    const nz = dz / dist;
    this.facingAngle = Math.atan2(nx, nz);

    const res = closest.receiveHit(damage, nx * pushStrength, nz * pushStrength);
    this.camShake = type === "kick" ? 0.24 : 0.14;
    if (type === "kick") soundFx.playKick(true);
    else soundFx.playPunch(true);

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width > 0 && height > 0) {
      _projVec.set(closest.x, getTerrainHeight(closest.x, closest.z) + 1.85, closest.z).project(this.camera);
      const sx = (_projVec.x * 0.5 + 0.5) * width;
      const sy = (-_projVec.y * 0.5 + 0.5) * height;
      const label = res.knockedDown ? "💥 K.O.!" : type === "kick" ? "GÜM!" : "ŞAK!";
      this.callbacks.onHitBurst({
        id: this.nextHitId++,
        screenX: sx,
        screenY: sy,
        label,
        isKick: type === "kick",
      });
    }

    if (res.knockedDown) {
      this.callbacks.onToast(`${closest.spec.name}: "Abi tamam vurma!"`);
    }
  }

  public toggleKekoFollow(): void {
    this.kekoFollowMode = !this.kekoFollowMode;
    this.callbacks.onToast(
      this.kekoFollowMode
        ? "Keko Ekibin: Seni takip ediyor!"
        : "Keko Ekibin: Mahallede oturuyor",
    );
    this.emitTelemetry();
  }

  public setGameState(state: GameState): void {
    this.gameState = state;
    if (state === "PLAYING") {
      this.lastTimestamp = performance.now();
    } else {
      this.keyMap.clear();
      this.joystickVec = { x: 0, y: 0, magnitude: 0 };
      this.emitKeysIfChanged();
    }
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.cameraPreset = preset;
  }

  public applyCharacterPalette(palette: CharacterPalette): void {
    this.character.applyPalette(palette);
  }

  public setTalkingNpcId(npcId: string | null): void {
    this.talkingNpcId = npcId;
  }

  public setJoystickVector(vec: JoystickVector): void {
    this.joystickVec = vec;
    this.emitKeysIfChanged();
  }

  public teleportToPlace(placeId: MapPlaceId): void {
    const place = MAP_PLACES.find((p) => p.id === placeId);
    if (!place) return;

    this.isRiding = false;
    if (this.isDrivingCar) {
      this.isDrivingCar = false;
      this.ownedCarSpeedMps = 0;
      this.character.root.visible = true;
    }
    this.isSeatedAtTable = false;
    this.isSeatedOnBench = false;
    this.petTimer = 0;
    this.doberman.setSitting(false);
    this.activeSeat = null;
    this.talkingNpcId = null;
    this.world.setPlayerDish(false);
    this.callbacks.onTalkNpc(null);

    if (placeId === "motorcycle") {
      this.playerX = this.bikeX;
      this.playerZ = Math.min(this.world.arenaRadius - 2, this.bikeZ + 1.85);
      this.facingAngle = Math.PI;
    } else {
      this.playerX = place.spawnX;
      this.playerZ = place.spawnZ;
      this.facingAngle = place.spawnFacing;
    }
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;
    this.playerHeightOffset = 0;
    this.isGrounded = true;

    soundFx.playJump();
    this.callbacks.onToast(`${place.name} konumuna geldin`);
    this.emitTelemetry();
  }

  public buyHaircut(style: HairStyleId, priceTl: number): boolean {
    if (this.budgetTl < priceTl) return false;
    this.budgetTl -= priceTl;
    this.hairStyle = style;
    this.character.setHairStyle(style);
    soundFx.playScissors();
    soundFx.playCash();
    this.callbacks.onToast("Yeni tıraşın hayırlı olsun!");
    this.emitTelemetry();
    return true;
  }

  public buyFood(priceTl: number, restoreHunger: number): boolean {
    if (this.budgetTl < priceTl) return false;
    this.budgetTl -= priceTl;
    this.hunger = Math.min(100, this.hunger + restoreHunger);
    soundFx.playCash();
    this.doberman.triggerHappyHop();
    this.callbacks.onToast("Afiyet olsun!");
    this.emitTelemetry();
    return true;
  }

  public buyCoffee(priceTl: number, restoreHunger: number, boostSeconds: number, name: string): boolean {
    if (this.budgetTl < priceTl) return false;
    this.budgetTl -= priceTl;
    this.hunger = Math.min(100, this.hunger + restoreHunger);
    this.coffeeDrinkTimer = 8.0;
    this.coffeeBoostTimer = Math.max(this.coffeeBoostTimer, boostSeconds);
    this.character.setHoldingCoffee(true);
    soundFx.playCash();
    soundFx.playSip();
    this.callbacks.onToast(`${name} hazır! Enerjin yükseldi`);
    this.emitTelemetry();
    return true;
  }

  public sitAtRestaurantTable(): void {
    if (this.isRiding) return;
    this.savedStandX = this.playerX;
    this.savedStandZ = this.playerZ;
    this.isSeatedOnBench = false;
    this.isSeatedAtTable = true;
    this.activeSeat = this.world.restaurantSeat;
    this.playerX = this.activeSeat.x;
    this.playerZ = this.activeSeat.z;
    this.facingAngle = this.activeSeat.facingAngle;
    this.velX = 0;
    this.velZ = 0;
    this.callbacks.onOpenRestaurant();
    this.emitTelemetry();
  }

  public orderRestaurantMeal(item: RestaurantItem): boolean {
    if (this.budgetTl < item.priceTl) return false;
    this.budgetTl -= item.priceTl;
    this.hunger = Math.min(100, this.hunger + item.restoreHunger);
    this.eatTimer = 7.0;
    this.world.setPlayerDish(true, item.plateColor);
    soundFx.playCash();
    this.callbacks.onToast(`${item.name} servis edildi. Afiyet olsun!`);
    this.emitTelemetry();
    return true;
  }

  public standUp(): void {
    if (!this.isSeatedAtTable && !this.isSeatedOnBench) return;
    const wasTable = this.isSeatedAtTable;
    this.isSeatedAtTable = false;
    this.isSeatedOnBench = false;
    this.activeSeat = null;
    this.eatTimer = 0;
    if (wasTable) {
      this.world.setPlayerDish(false);
    }
    this.playerX = this.savedStandX;
    this.playerZ = this.savedStandZ;
    soundFx.playFootstep(false);
    this.emitTelemetry();
  }

  public sitOnNearbyBench(): void {
    if (!this.nearbyBench || this.isRiding) return;
    this.savedStandX = this.playerX;
    this.savedStandZ = this.playerZ;
    this.isSeatedOnBench = true;
    this.isSeatedAtTable = false;
    this.activeSeat = this.nearbyBench;
    this.playerX = this.activeSeat.x;
    this.playerZ = this.activeSeat.z;
    this.facingAngle = this.activeSeat.facingAngle;
    this.velX = 0;
    this.velZ = 0;
    soundFx.playLand();
    this.callbacks.onToast("Banka oturdun · Kalkmak için E veya yürü");
    this.emitTelemetry();
  }

  public restAtHouse(): void {
    this.hunger = Math.min(100, this.hunger + 15);
    this.coffeeDrinkTimer = 6.5;
    this.coffeeBoostTimer = Math.max(this.coffeeBoostTimer, 15);
    this.character.setHoldingCoffee(true);
    soundFx.playSip();
    this.callbacks.onToast("Evinde dinlendin ve sıcak Türk kahvesi içtin!");
    this.emitTelemetry();
  }

  public foundPlayerShop(name: string, type: ShopType): void {
    this.shopFounded = true;
    this.shopName = name;
    this.shopType = type;
    this.wearingUniform = true;
    this.world.foundPlayerShop(name, type);
    this.character.setUniformMode("pizzaci");
    soundFx.playCash();
    this.callbacks.onToast(`${name} açıldı! Müşteriler geliyor!`);
    this.emitTelemetry();
  }

  public setShopReadyCount(count: number): void {
    this.world.setShopReadyCount(count);
  }

  public setShopBaking(active: boolean): void {
    this.world.setShopBaking(active);
  }

  public addShopFurniture(itemId: string): void {
    this.world.addShopFurniture(itemId);
    soundFx.playCash();
    this.emitTelemetry();
  }

  public setPlayerUniformMode(mode: CharacterUniformMode): void {
    this.wearingUniform = mode === "pizzaci";
    this.character.setUniformMode(mode);
    this.emitTelemetry();
  }

  public adjustBudget(deltaTl: number): boolean {
    if (deltaTl < 0 && this.budgetTl < Math.abs(deltaTl)) return false;
    this.budgetTl = Math.max(0, this.budgetTl + deltaTl);
    if (deltaTl > 0) soundFx.playCash();
    this.emitTelemetry();
    return true;
  }

  public eatFood(priceTl: number, restoreHunger: number, label: string): boolean {
    if (this.budgetTl < priceTl) return false;
    this.budgetTl -= priceTl;
    this.hunger = Math.min(100, this.hunger + restoreHunger);
    soundFx.playCash();
    this.callbacks.onToast(`${label} afiyet olsun!`);
    this.emitTelemetry();
    return true;
  }

  private disposeOwnedCar(): void {
    if (this.ownedCarGroup) {
      this.scene.remove(this.ownedCarGroup);
      this.ownedCarGroup = null;
    }
    if (this.ownedCarShadow) {
      this.scene.remove(this.ownedCarShadow);
      this.ownedCarShadow = null;
    }
    this.ownedCarWheels = [];
    this.ownedCarGeos.forEach((g) => g.dispose());
    this.ownedCarMats.forEach((m) => m.dispose());
    this.ownedCarGeos = [];
    this.ownedCarMats = [];
  }

  public buyShowroomCar(car: DealershipCarSpec): boolean {
    if (this.ownedCars.includes(car.id)) {
      this.spawnOwnedCar(car.id);
      return true;
    }
    if (this.budgetTl < car.priceTl) {
      this.callbacks.onToast("Yetersiz bakiye!");
      return false;
    }
    this.budgetTl -= car.priceTl;
    this.ownedCars.push(car.id);
    soundFx.playCash();
    this.spawnOwnedCar(car.id);
    this.callbacks.onToast(`${car.name} satın alındı! Galeri önünde hazır (G)`);
    this.emitTelemetry();
    return true;
  }

  public spawnOwnedCar(carId: ShowroomCarId): void {
    if (!this.ownedCars.includes(carId)) {
      this.callbacks.onToast("Önce galeriden satın almalısın!");
      return;
    }
    if (this.isDrivingCar) {
      this.isDrivingCar = false;
      this.ownedCarSpeedMps = 0;
      this.character.root.visible = true;
    }
    this.disposeOwnedCar();

    const spec = getDealershipCarSpec(carId);
    const built = buildDetailedCarMesh(spec, this.ownedCarGeos, this.ownedCarMats);
    const wrapper = new THREE.Group();
    // Orient local +X car nose toward +Z so angle/Math.sin/cos match world kinematics!
    built.group.rotation.y = -Math.PI / 2;
    wrapper.add(built.group);

    const spot = this.world.dealershipDeliverySpot;
    this.ownedCarX = spot.x;
    this.ownedCarZ = spot.z;
    this.ownedCarAngle = spot.angle;
    this.ownedCarSpeedMps = 0;

    wrapper.position.set(this.ownedCarX, 0.02, this.ownedCarZ);
    wrapper.rotation.y = this.ownedCarAngle;
    this.scene.add(wrapper);

    const shadowGeo = new THREE.PlaneGeometry(2.6, 5.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.ownedCarGeos.push(shadowGeo);
    this.ownedCarMats.push(shadowMat);
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    const shadowGroup = new THREE.Group();
    shadowGroup.add(shadowMesh);
    shadowGroup.position.set(this.ownedCarX, 0.035, this.ownedCarZ);
    shadowGroup.rotation.y = this.ownedCarAngle;
    this.scene.add(shadowGroup);

    this.ownedCarGroup = wrapper;
    this.ownedCarWheels = built.wheels;
    this.ownedCarShadow = shadowGroup;
    this.activeCarId = carId;
    this.emitTelemetry();
  }

  public toggleOwnedCar(forceAllowFar = false): void {
    if (this.gameState !== "PLAYING" || this.talkingNpcId) return;
    if (!this.ownedCarGroup || !this.activeCarId) {
      this.callbacks.onToast("Önce galeriden araba satın almalısın!");
      return;
    }
    if (this.isSeatedAtTable || this.isSeatedOnBench) this.standUp();
    if (this.isDrivingCar) {
      this.isDrivingCar = false;
      this.playerX = this.ownedCarX + Math.cos(this.ownedCarAngle) * 1.95;
      this.playerZ = this.ownedCarZ - Math.sin(this.ownedCarAngle) * 1.95;
      this.velX = 0;
      this.velZ = 0;
      this.ownedCarSpeedMps = 0;
      this.character.root.visible = true;
      this.character.contactShadow.visible = true;
      soundFx.playLand();
      this.emitTelemetry();
    } else {
      const distCar = Math.hypot(this.playerX - this.ownedCarX, this.playerZ - this.ownedCarZ);
      if (forceAllowFar || distCar < 5.5) {
        this.isRiding = false;
        this.isDrivingCar = true;
        this.playerHeightOffset = 0;
        this.velY = 0;
        this.isGrounded = true;
        this.petTimer = 0;
        this.doberman.setSitting(false);
        this.coffeeDrinkTimer = 0;
        this.character.setHoldingCoffee(false);
        this.character.root.visible = false;
        this.character.contactShadow.visible = false;
        const spec = getDealershipCarSpec(this.activeCarId);
        soundFx.playJump();
        this.callbacks.onToast(`${spec.name} çalıştı! Gazla: W/↑ · İn: G`);
        this.emitTelemetry();
      } else {
        this.callbacks.onToast("Arabana biraz daha yaklaş");
      }
    }
  }

  public toggleMotorcycle(forceAllowFar = false): void {
    if (this.gameState !== "PLAYING" || this.talkingNpcId) return;
    if (this.isSeatedAtTable || this.isSeatedOnBench) this.standUp();
    if (this.isDrivingCar) {
      this.toggleOwnedCar(true);
      return;
    }
    if (this.isRiding) {
      this.isRiding = false;
      this.playerX = this.bikeX + Math.cos(this.bikeAngle) * 1.1;
      this.playerZ = this.bikeZ - Math.sin(this.bikeAngle) * 1.1;
      this.velX = 0;
      this.velZ = 0;
      this.bikeSpeedMps = 0;
      soundFx.playLand();
      this.emitTelemetry();
    } else {
      const distBike = Math.hypot(this.playerX - this.bikeX, this.playerZ - this.bikeZ);
      const distCar = this.ownedCarGroup
        ? Math.hypot(this.playerX - this.ownedCarX, this.playerZ - this.ownedCarZ)
        : Infinity;
      if (!forceAllowFar && this.ownedCarGroup && distCar < 5.5 && distCar <= distBike) {
        this.toggleOwnedCar(true);
        return;
      }
      if (forceAllowFar || distBike < 5.5) {
        this.isRiding = true;
        this.playerHeightOffset = 0;
        this.velY = 0;
        this.isGrounded = true;
        this.petTimer = 0;
        this.doberman.setSitting(false);
        this.coffeeDrinkTimer = 0;
        this.character.setHoldingCoffee(false);
        soundFx.playJump();
        this.callbacks.onToast("Motora bindin! Gazla: W/↑ · İn: G");
        this.emitTelemetry();
      } else if (this.ownedCarGroup && distCar < 5.5) {
        this.toggleOwnedCar(true);
      } else {
        this.callbacks.onToast("Motora veya arabana yaklaş");
      }
    }
  }

  public triggerJump(): void {
    if (this.gameState !== "PLAYING" || this.talkingNpcId || this.isRiding || this.isDrivingCar) return;
    if (this.isSeatedAtTable || this.isSeatedOnBench) {
      this.standUp();
      return;
    }
    if (this.isGrounded) {
      this.velY = 6.9;
      this.isGrounded = false;
      soundFx.playJump();
      this.doberman.triggerHappyHop();
    }
  }

  public triggerInteract(): void {
    if (this.gameState !== "PLAYING") return;

    if (this.isSeatedAtTable) {
      this.callbacks.onOpenRestaurant();
      return;
    }
    if (this.isSeatedOnBench) {
      this.standUp();
      return;
    }
    if (this.nearbyZone === "dealership" && !this.isRiding && !this.isDrivingCar) {
      this.callbacks.onOpenDealership();
      return;
    }
    if (this.nearbyZone === "owned_car" && !this.isRiding && !this.isDrivingCar) {
      this.toggleOwnedCar(true);
      return;
    }
    if (this.nearbyZone === "firm_plot" && !this.isRiding && !this.isDrivingCar) {
      this.callbacks.onOpenFirmSetup();
      return;
    }
    if (this.nearbyZone === "my_shop" && !this.isRiding && !this.isDrivingCar) {
      this.callbacks.onOpenMyShop();
      return;
    }
    if (this.nearbyZone === "dominos" && !this.isRiding && !this.isDrivingCar) {
      this.callbacks.onOpenCompetitorShop("dominos");
      return;
    }
    if (this.nearbyZone === "burger" && !this.isRiding && !this.isDrivingCar) {
      this.callbacks.onOpenCompetitorShop("burger");
      return;
    }
    if (this.nearbyZone === "pizzaci" && !this.isRiding && !this.isDrivingCar) {
      this.callbacks.onOpenCompetitorShop("pizzaci");
      return;
    }
    if (this.nearbyZone === "barber" && !this.isRiding && !this.isDrivingCar) {
      this.callbacks.onOpenBarber();
      return;
    }
    if (this.nearbyZone === "market" && !this.isRiding && !this.isDrivingCar) {
      this.callbacks.onOpenMarket();
      return;
    }
    if (this.nearbyZone === "cafe" && !this.isRiding && !this.isDrivingCar) {
      this.callbacks.onOpenCafe();
      return;
    }
    if (this.nearbyZone === "restaurant" && !this.isRiding && !this.isDrivingCar) {
      this.sitAtRestaurantTable();
      return;
    }
    if (this.nearbyZone === "house" && !this.isRiding && !this.isDrivingCar) {
      this.restAtHouse();
      return;
    }
    if (this.nearbyZone === "bench" && !this.isRiding && !this.isDrivingCar) {
      this.sitOnNearbyBench();
      return;
    }
    if (this.nearbyZone === "doberman" && !this.isRiding && !this.isDrivingCar) {
      this.petDoberman();
      return;
    }
    if (this.nearbyNpc && !this.isRiding && !this.isDrivingCar) {
      const npc = this.nearbyNpc;
      const firstMeet = !npc.met;
      npc.met = true;
      this.talkingNpcId = npc.spec.id;
      soundFx.playCollect(firstMeet ? 3 : 1);
      this.callbacks.onTalkNpc({
        id: npc.spec.id,
        name: npc.spec.name,
        role: npc.spec.role,
        greeting: npc.spec.greeting,
        details: npc.spec.details,
        lineIndex: 0,
      });
      this.emitTelemetry();
      return;
    }
    if (this.nearbyZone === "motorcycle") {
      this.toggleMotorcycle();
    }
  }

  public resetGame(): void {
    this.isRiding = false;
    this.isDrivingCar = false;
    this.ownedCarSpeedMps = 0;
    this.ownedCars = [];
    this.activeCarId = null;
    this.disposeOwnedCar();
    this.character.root.visible = true;
    this.isSeatedAtTable = false;
    this.isSeatedOnBench = false;
    this.activeSeat = null;
    this.coffeeDrinkTimer = 0;
    this.coffeeBoostTimer = 0;
    this.eatTimer = 0;
    this.petTimer = 0;
    this.doberman.setSitting(false);
    this.kekoFollowMode = false;
    this.attackType = null;
    this.attackTimer = 0;
    this.character.setHoldingCoffee(false);
    this.world.setPlayerDish(false);
    this.camYaw = 0;
    this.camPitch = 0.42;
    this.playerX = 0;
    this.playerHeightOffset = 0;
    this.playerZ = 7.4;
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;
    this.facingAngle = Math.PI;
    this.bikeX = 2.6;
    this.bikeZ = 4.6;
    this.bikeAngle = Math.PI / 2;
    this.bikeSpeedMps = 0;
    this.isGrounded = true;
    this.distanceWalked = 0;
    this.hunger = 86;
    this.budgetTl = 1000;
    this.hairStyle = "lowfade";
    this.character.setHairStyle("lowfade");
    this.talkingNpcId = null;
    this.npcs.forEach((n) => {
      n.met = false;
    });
    this.keyMap.clear();
    this.joystickVec = { x: 0, y: 0, magnitude: 0 };
    this.callbacks.onTalkNpc(null);
    this.gameState = "PLAYING";
    this.emitKeysIfChanged();
    this.emitTelemetry();
  }

  private isTypingInInput(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName.toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.isTypingInInput(e.target)) return;

    const code = e.code;
    const key = e.key.toLowerCase();
    const isNavKey =
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight" ||
      code === "Space" ||
      key === "w" ||
      key === "a" ||
      key === "s" ||
      key === "d";

    if (isNavKey) e.preventDefault();

    if (key === "m" && !e.repeat) {
      this.callbacks.onToggleMap();
      return;
    }

    if (key === "r" && !e.repeat) {
      this.callbacks.onTogglePhone();
      return;
    }

    if (this.gameState !== "PLAYING") return;

    if (key === "k" && !e.repeat) {
      this.toggleKekoFollow();
      return;
    }

    if (key === "f" && !e.repeat) {
      this.petDoberman();
      return;
    }

    if ((key === "j" || key === "z") && !e.repeat) {
      this.triggerPunch();
      return;
    }

    if ((key === "l" || key === "x") && !e.repeat) {
      this.triggerKick();
      return;
    }

    if (key === "e" && !e.repeat) {
      if (this.talkingNpcId) {
        this.talkingNpcId = null;
        this.callbacks.onTalkNpc(null);
      } else {
        this.triggerInteract();
      }
      return;
    }

    if (key === "g" && !e.repeat) {
      this.toggleMotorcycle();
      return;
    }

    if (code === "Space" && !e.repeat) {
      this.triggerJump();
    }

    this.keyMap.add(code);
    this.keyMap.add(key);
    this.emitKeysIfChanged();
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keyMap.delete(e.code);
    this.keyMap.delete(e.key.toLowerCase());
    this.emitKeysIfChanged();
  }

  private handleBlur(): void {
    this.keyMap.clear();
    this.joystickVec = { x: 0, y: 0, magnitude: 0 };
    this.emitKeysIfChanged();
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.gameState !== "PLAYING") {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private readKeysState(): PressedKeysState {
    const up =
      this.keyMap.has("ArrowUp") ||
      this.keyMap.has("KeyW") ||
      this.keyMap.has("w") ||
      this.joystickVec.y < -0.25;
    const down =
      this.keyMap.has("ArrowDown") ||
      this.keyMap.has("KeyS") ||
      this.keyMap.has("s") ||
      this.joystickVec.y > 0.25;
    const left =
      this.keyMap.has("ArrowLeft") ||
      this.keyMap.has("KeyA") ||
      this.keyMap.has("a") ||
      this.joystickVec.x < -0.25;
    const right =
      this.keyMap.has("ArrowRight") ||
      this.keyMap.has("KeyD") ||
      this.keyMap.has("d") ||
      this.joystickVec.x > 0.25;
    const sprint =
      this.keyMap.has("ShiftLeft") ||
      this.keyMap.has("ShiftRight") ||
      this.keyMap.has("shift");
    const jump = this.keyMap.has("Space") || this.keyMap.has(" ");
    return { up, down, left, right, sprint, jump };
  }

  private emitKeysIfChanged(): void {
    const k = this.readKeysState();
    const sig = `${k.up}${k.down}${k.left}${k.right}${k.sprint}${k.jump}`;
    if (sig !== this.lastKeysSignature) {
      this.lastKeysSignature = sig;
      this.callbacks.onKeysChange(k);
    }
  }

  private resolveWorldCollisions(x: number, z: number, radius: number): [number, number] {
    let nx = x;
    let nz = z;

    const r = Math.hypot(nx, nz);
    if (r > this.world.arenaRadius) {
      const s = this.world.arenaRadius / r;
      nx *= s;
      nz *= s;
    }

    for (const box of this.world.boxColliders) {
      const closestX = THREE.MathUtils.clamp(nx, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(nz, box.minZ, box.maxZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const dist = Math.hypot(dx, dz);
      if (dist < radius) {
        if (dist > 0.0001) {
          nx += (dx / dist) * (radius - dist);
          nz += (dz / dist) * (radius - dist);
        } else {
          nz += radius;
        }
      }
    }

    for (const c of this.world.circleColliders) {
      const dx = nx - c.x;
      const dz = nz - c.z;
      const dist = Math.hypot(dx, dz);
      const minDist = radius + c.radius;
      if (dist < minDist && dist > 0.0001) {
        nx += (dx / dist) * (minDist - dist);
        nz += (dz / dist) * (minDist - dist);
      }
    }

    for (const car of this.cars) {
      if (car.speed !== 0) continue;
      const halfX = 2.22;
      const halfZ = 0.96;
      const closestX = THREE.MathUtils.clamp(nx, car.x - halfX, car.x + halfX);
      const closestZ = THREE.MathUtils.clamp(nz, car.z - halfZ, car.z + halfZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const dist = Math.hypot(dx, dz);
      if (dist < radius) {
        if (dist > 0.0001) {
          nx += (dx / dist) * (radius - dist);
          nz += (dz / dist) * (radius - dist);
        } else {
          nz += radius;
        }
      }
    }

    return [nx, nz];
  }

  private stepSimulation(dt: number): void {
    const keys = this.readKeysState();

    // Timers for coffee, eating, and petting Doberman
    if (this.coffeeDrinkTimer > 0) {
      this.coffeeDrinkTimer = Math.max(0, this.coffeeDrinkTimer - dt);
      if (this.coffeeDrinkTimer === 0) this.character.setHoldingCoffee(false);
    }
    if (this.coffeeBoostTimer > 0) {
      this.coffeeBoostTimer = Math.max(0, this.coffeeBoostTimer - dt);
    }
    if (this.eatTimer > 0) {
      this.eatTimer = Math.max(0, this.eatTimer - dt);
    }
    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 1.4);
    }
    if (this.attackTimer > 0 && this.attackType) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
      const progress = 1 - this.attackTimer / this.attackDuration;
      if (!this.attackHitDone && progress >= 0.32) {
        this.attackHitDone = true;
        this.resolveCombatHit(this.attackType);
      }
      if (this.attackTimer === 0) {
        this.attackType = null;
      }
    }
    if (this.petTimer > 0) {
      this.petTimer = Math.max(0, this.petTimer - dt);
      this.heartEmitTimer -= dt;
      if (this.heartEmitTimer <= 0) {
        this.heartEmitTimer = 0.55;
        this.emitHeartOverDoberman();
      }
      if (this.petTimer === 0) {
        this.doberman.setSitting(false);
      }
    }

    // Raw joystick/keyboard input (screen-space)
    let rawX = 0;
    let rawZ = 0;
    let inputMag = 0;

    if (this.gameState === "PLAYING" && !this.talkingNpcId) {
      if (this.joystickVec.magnitude > 0.05) {
        rawX = this.joystickVec.x;
        rawZ = this.joystickVec.y;
        inputMag = this.joystickVec.magnitude;
      } else {
        if (this.keyMap.has("ArrowLeft") || this.keyMap.has("KeyA") || this.keyMap.has("a")) rawX -= 1;
        if (this.keyMap.has("ArrowRight") || this.keyMap.has("KeyD") || this.keyMap.has("d")) rawX += 1;
        if (this.keyMap.has("ArrowUp") || this.keyMap.has("KeyW") || this.keyMap.has("w")) rawZ -= 1;
        if (this.keyMap.has("ArrowDown") || this.keyMap.has("KeyS") || this.keyMap.has("s")) rawZ += 1;
        const len = Math.hypot(rawX, rawZ);
        if (len > 0) {
          rawX /= len;
          rawZ /= len;
          inputMag = 1;
        }
      }
    }

    // Camera-relative movement direction! (Up/Forward always follows where the 3rd-person camera looks!)
    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const inputX = rawX * cosY + rawZ * sinY;
    const inputZ = -rawX * sinY + rawZ * cosY;

    if (this.petTimer > 0 && inputMag > 0.35) {
      this.petTimer = 0;
      this.doberman.setSitting(false);
    }

    if ((this.isSeatedAtTable || this.isSeatedOnBench) && inputMag > 0.35 && this.gameState === "PLAYING") {
      this.standUp();
    }

    if (this.attackType) {
      this.character.contactShadow.visible = true;
      this.character.root.position.set(this.playerX, getTerrainHeight(this.playerX, this.playerZ), this.playerZ);
      this.character.root.rotation.y = this.facingAngle;
      this.character.updateAnimation({
        speedRatio: 0,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        playerY: 0,
        dt,
        elapsed: this.elapsed,
        attackType: this.attackType,
        attackProgress: 1 - this.attackTimer / this.attackDuration,
      });
    } else if (this.petTimer > 0) {
      this.character.contactShadow.visible = true;
      this.character.root.position.set(this.playerX, getTerrainHeight(this.playerX, this.playerZ), this.playerZ);
      this.character.root.rotation.y = this.facingAngle;
      this.character.updateAnimation({
        speedRatio: 0,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        playerY: 0,
        dt,
        elapsed: this.elapsed,
        isPetting: true,
      });
    } else if (this.isSeatedAtTable || this.isSeatedOnBench) {
      const seat = this.activeSeat!;
      this.character.contactShadow.visible = false;
      this.character.root.position.set(seat.x, seat.seatY, seat.z);
      this.character.root.rotation.y = seat.facingAngle;
      this.character.updateAnimation({
        speedRatio: 0,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        playerY: 0,
        dt,
        elapsed: this.elapsed,
        isSeatedPose: true,
        isDrinking: this.coffeeDrinkTimer > 0,
        isEating: this.eatTimer > 0 || this.isSeatedAtTable,
      });
    } else if (this.isRiding) {
      const MAX_SPEED_MPS = 20.5;
      const targetSpeed = inputMag > 0.05 ? inputMag * MAX_SPEED_MPS * (keys.sprint ? 1.0 : 0.92) : 0;
      const accelRate = targetSpeed > this.bikeSpeedMps ? 2.6 : 3.2;
      this.bikeSpeedMps = THREE.MathUtils.damp(this.bikeSpeedMps, targetSpeed, accelRate, dt);

      let steerDelta = 0;
      if (inputMag > 0.05) {
        const targetAngle = Math.atan2(inputX, inputZ);
        steerDelta = targetAngle - this.bikeAngle;
        while (steerDelta > Math.PI) steerDelta -= Math.PI * 2;
        while (steerDelta < -Math.PI) steerDelta += Math.PI * 2;
        this.bikeAngle += steerDelta * (1 - Math.exp(-5.0 * dt));
      }

      const vx = Math.sin(this.bikeAngle) * this.bikeSpeedMps;
      const vz = Math.cos(this.bikeAngle) * this.bikeSpeedMps;
      const prevX = this.bikeX;
      const prevZ = this.bikeZ;
      [this.bikeX, this.bikeZ] = this.resolveWorldCollisions(this.bikeX + vx * dt, this.bikeZ + vz * dt, 0.72);
      const actualMoved = Math.hypot(this.bikeX - prevX, this.bikeZ - prevZ);
      this.distanceWalked += actualMoved;
      if (actualMoved < Math.abs(this.bikeSpeedMps * dt) * 0.35) {
        this.bikeSpeedMps *= 0.6;
      }

      const speedKmh = Math.min(100, Math.round((Math.abs(this.bikeSpeedMps) / MAX_SPEED_MPS) * 100));
      if (speedKmh > 6) soundFx.playEnginePulse(speedKmh);

      this.velX = vx;
      this.velZ = vz;
      this.playerX = this.bikeX;
      this.playerZ = this.bikeZ;
      this.facingAngle = this.bikeAngle;

      this.motorcycle.root.position.set(this.bikeX, 0.02, this.bikeZ);
      this.motorcycle.root.rotation.y = this.bikeAngle;
      this.motorcycle.contactShadow.position.set(this.bikeX, 0.035, this.bikeZ);
      this.motorcycle.contactShadow.rotation.z = -this.bikeAngle;
      this.motorcycle.updateWheelsAndLean(this.bikeSpeedMps, steerDelta, dt);

      this.character.root.position.set(this.bikeX, 0.48, this.bikeZ);
      this.character.root.rotation.y = this.bikeAngle;
      this.character.contactShadow.visible = false;
      this.character.updateAnimation({
        speedRatio: 0,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        playerY: 0,
        dt,
        elapsed: this.elapsed,
        isRiding: true,
      });

      const targetFov = 50 + (speedKmh / 100) * 11;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
        this.camera.updateProjectionMatrix();
      }

      if (this.gameState === "PLAYING") {
        this.hunger = Math.max(0, this.hunger - 0.4 * dt);
      }
    } else if (this.isDrivingCar && this.ownedCarGroup && this.activeCarId) {
      const spec = getDealershipCarSpec(this.activeCarId);
      const maxMps = 18 + (spec.topSpeedKmh / 320) * 18;
      const targetSpeed = inputMag > 0.05 ? inputMag * maxMps * (keys.sprint ? 1.0 : 0.9) : 0;
      const accelRate = targetSpeed > this.ownedCarSpeedMps ? 2.8 : 3.6;
      this.ownedCarSpeedMps = THREE.MathUtils.damp(this.ownedCarSpeedMps, targetSpeed, accelRate, dt);

      if (inputMag > 0.05) {
        const targetAngle = Math.atan2(inputX, inputZ);
        let steerDelta = targetAngle - this.ownedCarAngle;
        while (steerDelta > Math.PI) steerDelta -= Math.PI * 2;
        while (steerDelta < -Math.PI) steerDelta += Math.PI * 2;
        this.ownedCarAngle += steerDelta * (1 - Math.exp(-4.6 * dt));
      }

      const vx = Math.sin(this.ownedCarAngle) * this.ownedCarSpeedMps;
      const vz = Math.cos(this.ownedCarAngle) * this.ownedCarSpeedMps;
      const prevX = this.ownedCarX;
      const prevZ = this.ownedCarZ;
      [this.ownedCarX, this.ownedCarZ] = this.resolveWorldCollisions(
        this.ownedCarX + vx * dt,
        this.ownedCarZ + vz * dt,
        1.45,
      );
      const actualMoved = Math.hypot(this.ownedCarX - prevX, this.ownedCarZ - prevZ);
      this.distanceWalked += actualMoved;
      if (actualMoved < Math.abs(this.ownedCarSpeedMps * dt) * 0.35) {
        this.ownedCarSpeedMps *= 0.55;
      }

      const speedKmh = Math.min(
        spec.topSpeedKmh,
        Math.round((Math.abs(this.ownedCarSpeedMps) / maxMps) * spec.topSpeedKmh),
      );
      if (speedKmh > 8) soundFx.playEnginePulse(Math.min(100, (speedKmh / spec.topSpeedKmh) * 100));

      this.velX = vx;
      this.velZ = vz;
      this.playerX = this.ownedCarX;
      this.playerZ = this.ownedCarZ;
      this.facingAngle = this.ownedCarAngle;

      this.ownedCarGroup.position.set(this.ownedCarX, 0.02, this.ownedCarZ);
      this.ownedCarGroup.rotation.y = this.ownedCarAngle;
      if (this.ownedCarShadow) {
        this.ownedCarShadow.position.set(this.ownedCarX, 0.035, this.ownedCarZ);
        this.ownedCarShadow.rotation.y = this.ownedCarAngle;
      }
      const wheelSpin = (this.ownedCarSpeedMps / 0.35) * dt;
      for (const w of this.ownedCarWheels) {
        w.rotation.z -= wheelSpin;
      }

      this.character.root.visible = false;
      this.character.contactShadow.visible = false;
      this.character.root.position.set(this.ownedCarX, 0.4, this.ownedCarZ);

      const targetFov = 50 + (speedKmh / Math.max(100, spec.topSpeedKmh)) * 13;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
        this.camera.updateProjectionMatrix();
      }
      if (this.gameState === "PLAYING") {
        this.hunger = Math.max(0, this.hunger - 0.25 * dt);
      }
    } else {
      this.character.root.visible = true;
      this.character.contactShadow.visible = true;
      this.motorcycle.updateWheelsAndLean(0, 0, dt);

      if (Math.abs(this.camera.fov - 50) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 50, 4, dt);
        this.camera.updateProjectionMatrix();
      }

      const coffeeMult = this.coffeeBoostTimer > 0 ? 1.28 : 1.0;
      const maxSpeed = (keys.sprint ? 7.8 : 5.4) * coffeeMult;
      const damping = inputMag > 0 ? 12 : 14;
      this.velX = THREE.MathUtils.damp(this.velX, inputX * maxSpeed, damping, dt);
      this.velZ = THREE.MathUtils.damp(this.velZ, inputZ * maxSpeed, damping, dt);

      const prevX = this.playerX;
      const prevZ = this.playerZ;
      [this.playerX, this.playerZ] = this.resolveWorldCollisions(
        this.playerX + this.velX * dt,
        this.playerZ + this.velZ * dt,
        this.playerRadius,
      );
      const moved = Math.hypot(this.playerX - prevX, this.playerZ - prevZ);
      this.distanceWalked += moved;

      if (this.gameState === "PLAYING" && !this.talkingNpcId) {
        const drain = moved > 0.01 ? (keys.sprint ? 1.6 : 0.72) : 0.12;
        this.hunger = Math.max(0, this.hunger - drain * dt);
      }

      const groundY = getTerrainHeight(this.playerX, this.playerZ);
      if (!this.isGrounded || this.velY > 0) {
        this.velY -= 18.5 * dt;
        this.playerHeightOffset += this.velY * dt;
        if (this.playerHeightOffset <= 0) {
          this.playerHeightOffset = 0;
          this.velY = 0;
          this.isGrounded = true;
          this.character.triggerLandingSquash();
          soundFx.playLand();
        }
      }

      const speed = Math.hypot(this.velX, this.velZ);
      const speedRatio = THREE.MathUtils.clamp(speed / 4.8, 0, 1.6);

      if (inputMag > 0.05) {
        const targetAngle = Math.atan2(inputX, inputZ);
        let deltaAngle = targetAngle - this.facingAngle;
        while (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
        while (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;
        this.facingAngle += deltaAngle * (1 - Math.exp(-13 * dt));

        if (this.isGrounded && speed > 1.2) {
          soundFx.playFootstep(keys.sprint);
        }
      }

      this.character.root.position.set(this.playerX, groundY + this.playerHeightOffset, this.playerZ);
      this.character.root.rotation.y = this.facingAngle;
      this.character.contactShadow.position.set(this.playerX, groundY + 0.035, this.playerZ);
      this.character.updateAnimation({
        speedRatio,
        isSprinting: keys.sprint && speed > 5.0,
        isGrounded: this.isGrounded,
        verticalVelocity: this.velY,
        playerY: this.playerHeightOffset,
        dt,
        elapsed: this.elapsed,
        isRiding: false,
        isDrinking: this.coffeeDrinkTimer > 0,
      });
    }

    // --- Nearby interactive zone detection ---
    let closestBench: BenchSeat | null = null;
    let closestBenchDist = 2.6;
    for (const bench of this.world.forestBenchSeats) {
      const d = Math.hypot(this.playerX - bench.x, this.playerZ - bench.z);
      if (d < closestBenchDist) {
        closestBenchDist = d;
        closestBench = bench;
      }
    }
    this.nearbyBench = closestBench;

    const dHouse = Math.hypot(this.playerX - this.world.houseZoneCenter.x, this.playerZ - this.world.houseZoneCenter.z);
    const dBarber = Math.hypot(this.playerX - this.world.barberZoneCenter.x, this.playerZ - this.world.barberZoneCenter.z);
    const dMarket = Math.hypot(this.playerX - this.world.marketZoneCenter.x, this.playerZ - this.world.marketZoneCenter.z);
    const dCafe = Math.hypot(this.playerX - this.world.cafeZoneCenter.x, this.playerZ - this.world.cafeZoneCenter.z);
    const dRest = Math.hypot(
      this.playerX - this.world.restaurantZoneCenter.x,
      this.playerZ - this.world.restaurantZoneCenter.z,
    );
    const dDominos = Math.hypot(this.playerX - this.world.dominosZone.x, this.playerZ - this.world.dominosZone.z);
    const dBurger = Math.hypot(this.playerX - this.world.burgerZone.x, this.playerZ - this.world.burgerZone.z);
    const dPizzaci = Math.hypot(this.playerX - this.world.pizzaciZone.x, this.playerZ - this.world.pizzaciZone.z);
    const dDealership = Math.hypot(
      this.playerX - this.world.dealershipZone.x,
      this.playerZ - this.world.dealershipZone.z,
    );
    const dOwnedCar = this.ownedCarGroup
      ? Math.hypot(this.playerX - this.ownedCarX, this.playerZ - this.ownedCarZ)
      : Infinity;
    const dFirm = Math.hypot(this.playerX - this.world.firmPlotZone.x, this.playerZ - this.world.firmPlotZone.z);
    const dDoberman = Math.hypot(this.playerX - this.doberman.x, this.playerZ - this.doberman.z);
    const dBike = Math.hypot(this.playerX - this.bikeX, this.playerZ - this.bikeZ);

    // IMPORTANT FIX: Vehicle & Showroom checks come cleanly before Doberman!
    if (this.isSeatedAtTable) {
      this.nearbyZone = "restaurant";
    } else if (this.isSeatedOnBench) {
      this.nearbyZone = "bench";
    } else if (this.isRiding || this.isDrivingCar) {
      this.nearbyZone = null;
    } else if (dOwnedCar < 4.8) {
      this.nearbyZone = "owned_car";
    } else if (dDealership < this.world.dealershipZone.radius) {
      this.nearbyZone = "dealership";
    } else if (dFirm < this.world.firmPlotZone.radius) {
      this.nearbyZone = this.shopFounded ? "my_shop" : "firm_plot";
    } else if (dDominos < this.world.dominosZone.radius) {
      this.nearbyZone = "dominos";
    } else if (dBurger < this.world.burgerZone.radius) {
      this.nearbyZone = "burger";
    } else if (dPizzaci < this.world.pizzaciZone.radius) {
      this.nearbyZone = "pizzaci";
    } else if (dBarber < this.world.barberZoneCenter.radius) {
      this.nearbyZone = "barber";
    } else if (dMarket < this.world.marketZoneCenter.radius) {
      this.nearbyZone = "market";
    } else if (dCafe < this.world.cafeZoneCenter.radius) {
      this.nearbyZone = "cafe";
    } else if (dRest < this.world.restaurantZoneCenter.radius) {
      this.nearbyZone = "restaurant";
    } else if (dHouse < this.world.houseZoneCenter.radius) {
      this.nearbyZone = "house";
    } else if (closestBench) {
      this.nearbyZone = "bench";
    } else if (dBike < 4.5) {
      this.nearbyZone = "motorcycle";
    } else if (dDoberman < 2.8) {
      this.nearbyZone = "doberman";
    } else {
      this.nearbyZone = null;
    }

    // Update NPCs & player's loyal Keko Crew
    let closestNpc: ForestNpcRuntime | null = null;
    let closestNpcDist = 3.0;
    for (const npc of this.npcs) {
      npc.update(
        dt,
        this.elapsed,
        this.playerX,
        this.playerZ,
        this.facingAngle,
        this.talkingNpcId === npc.spec.id,
        this.kekoFollowMode,
      );
      const d = Math.hypot(this.playerX - npc.x, this.playerZ - npc.z);
      if (d < closestNpcDist) {
        closestNpcDist = d;
        closestNpc = npc;
      }
    }
    this.nearbyNpc = closestNpc;

    const playerSpeed = Math.hypot(this.velX, this.velZ);
    this.doberman.update(dt, this.elapsed, this.playerX, this.playerZ, this.facingAngle, Math.min(12, playerSpeed));
    for (const dog of this.dogs) {
      dog.update(dt, this.elapsed, this.playerX, this.playerZ, Math.min(8.5, playerSpeed));
    }

    // Update passing cars & yellow Taksi traffic along the main road!
    for (const car of this.cars) {
      car.update(dt, this.playerX, this.playerZ, () => soundFx.playHorn());
    }

    this.world.update(this.elapsed, dt);

    // --- True 3rd-Person Orbit Camera (follows player + rotatable by touch/mouse drag!) ---
    const groundY = getTerrainHeight(this.playerX, this.playerZ);
    if (this.isSeatedAtTable) {
      _camTargetPos.set(this.playerX + 0.6, 2.35, this.playerZ + 4.4);
      _camLookAt.set(this.playerX + 0.8, 1.35, this.playerZ);
    } else if (this.cameraPreset === "overview") {
      _camTargetPos.set(this.playerX, 34.0, this.playerZ + 32.0);
      _camLookAt.set(this.playerX, 0.5, this.playerZ);
    } else {
      const dist = this.cameraPreset === "closeup" ? 4.4 : this.isDrivingCar ? 10.6 : this.isRiding ? 8.6 : 7.2;
      const horiz = Math.cos(this.camPitch) * dist;
      const vert = Math.sin(this.camPitch) * dist + (this.isDrivingCar ? 2.2 : 1.6);
      _camTargetPos.set(
        this.playerX + Math.sin(this.camYaw) * horiz,
        groundY + vert,
        this.playerZ + Math.cos(this.camYaw) * horiz,
      );
      _camLookAt.set(this.playerX, groundY + (this.petTimer > 0 ? 1.0 : this.isDrivingCar ? 1.2 : 1.55), this.playerZ);
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 8.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 8.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 8.5, dt);

    if (this.camShake > 0.005) {
      this.camera.position.x += (Math.sin(this.elapsed * 65) * this.camShake) * 0.45;
      this.camera.position.y += (Math.cos(this.elapsed * 58) * this.camShake) * 0.35;
    }

    _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _camLookAt.x, 10, dt);
    _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _camLookAt.y, 10, dt);
    _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _camLookAt.z, 10, dt);
    this.camera.lookAt(_currentLookAt);

    const now = performance.now();
    if (now - this.lastTelemetryAt > 150) {
      this.lastTelemetryAt = now;
      this.emitTelemetry();
    }
    if (now - this.lastMarkerAt > 70) {
      this.lastMarkerAt = now;
      this.emitNpcMarkers();
    }
  }

  private emitNpcMarkers(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const markers: NpcScreenMarker[] = [];

    // Doberman overhead clickable tag!
    _projVec
      .set(this.doberman.x, getTerrainHeight(this.doberman.x, this.doberman.z) + 1.35, this.doberman.z)
      .project(this.camera);
    if (_projVec.z >= -1 && _projVec.z <= 1) {
      const sx = (_projVec.x * 0.5 + 0.5) * width;
      const sy = (-_projVec.y * 0.5 + 0.5) * height;
      const dist = Math.hypot(this.playerX - this.doberman.x, this.playerZ - this.doberman.z);
      markers.push({
        id: "doberman",
        name: "Doberman",
        role: "Köpeğim",
        screenX: sx,
        screenY: sy,
        isNearby: !this.isRiding && dist < 3.2,
        isPet: true,
        met: true,
        visible: dist < 24 && sx > 24 && sx < width - 24 && sy > 20 && sy < height - 20,
      });
    }

    for (const npc of this.npcs) {
      const ny = getTerrainHeight(npc.x, npc.z) + 2.38 * npc.spec.scale;
      _projVec.set(npc.x, ny, npc.z).project(this.camera);
      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const sx = (_projVec.x * 0.5 + 0.5) * width;
      const sy = (-_projVec.y * 0.5 + 0.5) * height;
      const dist = Math.hypot(this.playerX - npc.x, this.playerZ - npc.z);
      markers.push({
        id: npc.spec.id,
        name: npc.spec.name,
        role: npc.spec.role,
        screenX: sx,
        screenY: sy,
        isNearby: !this.isRiding && this.nearbyNpc?.spec.id === npc.spec.id,
        isKeko: npc.spec.isKeko,
        isCrew: npc.spec.isCrew,
        hp: npc.hp,
        maxHp: npc.maxHp,
        isKnockedDown: npc.isKnockedDown,
        met: npc.met,
        visible: inFront && dist < 26 && sx > 24 && sx < width - 24 && sy > 20 && sy < height - 20,
      });
    }

    if (!this.isRiding && !this.isDrivingCar) {
      _projVec.set(this.bikeX, 1.85, this.bikeZ).project(this.camera);
      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const sx = (_projVec.x * 0.5 + 0.5) * width;
      const sy = (-_projVec.y * 0.5 + 0.5) * height;
      const dist = Math.hypot(this.playerX - this.bikeX, this.playerZ - this.bikeZ);
      markers.push({
        id: "motorcycle",
        name: "Motorum",
        role: "Araç",
        screenX: sx,
        screenY: sy,
        isNearby: this.nearbyZone === "motorcycle",
        met: true,
        visible: inFront && dist < 26 && sx > 24 && sx < width - 24 && sy > 20 && sy < height - 20,
      });

      if (this.ownedCarGroup && this.activeCarId) {
        const spec = getDealershipCarSpec(this.activeCarId);
        _projVec.set(this.ownedCarX, 2.05, this.ownedCarZ).project(this.camera);
        const cInFront = _projVec.z >= -1 && _projVec.z <= 1;
        const cx = (_projVec.x * 0.5 + 0.5) * width;
        const cy = (-_projVec.y * 0.5 + 0.5) * height;
        const cDist = Math.hypot(this.playerX - this.ownedCarX, this.playerZ - this.ownedCarZ);
        markers.push({
          id: "owned_car",
          name: spec.brand,
          role: "Arabam",
          screenX: cx,
          screenY: cy,
          isNearby: this.nearbyZone === "owned_car",
          met: true,
          visible: cInFront && cDist < 34 && cx > 24 && cx < width - 24 && cy > 20 && cy < height - 20,
        });
      }
    }

    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      if (car.speed !== 0) continue;
      _projVec.set(car.x, 1.82, car.z).project(this.camera);
      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const sx = (_projVec.x * 0.5 + 0.5) * width;
      const sy = (-_projVec.y * 0.5 + 0.5) * height;
      const dist = Math.hypot(this.playerX - car.x, this.playerZ - car.z);
      markers.push({
        id: `car_showcase_${i}`,
        name: car.label,
        role: "Otomobil",
        screenX: sx,
        screenY: sy,
        isNearby: false,
        met: true,
        visible: inFront && dist < 18 && sx > 24 && sx < width - 24 && sy > 20 && sy < height - 20,
      });
    }

    this.callbacks.onNpcMarkers(markers);
  }

  private emitTelemetry(): void {
    const speed = Math.hypot(this.velX, this.velZ);
    let speedKmh = 0;
    if (this.isDrivingCar && this.activeCarId) {
      const spec = getDealershipCarSpec(this.activeCarId);
      const maxMps = 18 + (spec.topSpeedKmh / 320) * 18;
      speedKmh = Math.min(
        spec.topSpeedKmh,
        Math.round((Math.abs(this.ownedCarSpeedMps) / maxMps) * spec.topSpeedKmh),
      );
    } else if (this.isRiding) {
      speedKmh = Math.min(100, Math.round((Math.abs(this.bikeSpeedMps) / 20.5) * 100));
    }
    const metCount = this.npcs.filter((n) => n.met).length;

    const dBike = Math.hypot(this.playerX - this.bikeX, this.playerZ - this.bikeZ);
    const dCar = this.ownedCarGroup
      ? Math.hypot(this.playerX - this.ownedCarX, this.playerZ - this.ownedCarZ)
      : Infinity;
    this.callbacks.onTelemetry({
      x: this.playerX,
      y: this.playerHeightOffset,
      z: this.playerZ,
      facingAngle: this.facingAngle,
      speed,
      speedKmh,
      isRiding: this.isRiding,
      canBoardBike: !this.isRiding && !this.isDrivingCar && dBike < 5.5,
      isSeatedAtTable: this.isSeatedAtTable,
      isSeatedOnBench: this.isSeatedOnBench,
      isPettingDoberman: this.petTimer > 0,
      isDrinkingCoffee: this.coffeeDrinkTimer > 0,
      coffeeBoostSeconds: Math.ceil(this.coffeeBoostTimer),
      kekoFollowMode: this.kekoFollowMode,
      bikeX: this.bikeX,
      bikeZ: this.bikeZ,
      facingLabel: computeFacingLabel(this.velX, this.velZ, this.facingAngle),
      isMoving: speed > 0.2,
      isGrounded: this.isGrounded,
      isSprinting: this.readKeysState().sprint && speed > 5.0,
      metCount,
      totalPeople: this.npcs.length,
      nearbyNpcId: this.nearbyNpc?.spec.id ?? null,
      nearbyNpcName: this.nearbyNpc?.spec.name ?? null,
      nearbyZone: this.nearbyZone,
      hunger: Math.round(this.hunger),
      budgetTl: this.budgetTl,
      hairStyle: this.hairStyle,
      nearbyFoodName: this.nearbyZone === "market" ? "Market" : null,
      distanceWalked: this.distanceWalked,
      npcDots: this.npcs.map((n) => ({
        x: n.x,
        z: n.z,
        isKeko: n.spec.isKeko,
        isCrew: n.spec.isCrew,
        roleKind: n.spec.roleKind,
      })),
      shopFounded: this.shopFounded,
      shopName: this.shopName,
      shopType: this.shopType,
      wearingUniform: this.wearingUniform,
      ownedCars: [...this.ownedCars],
      activeCarId: this.activeCarId,
      isDrivingCar: this.isDrivingCar,
      canEnterOwnedCar: !this.isRiding && !this.isDrivingCar && dCar < 5.5,
      ownedCarX: this.ownedCarX,
      ownedCarZ: this.ownedCarZ,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    if (this.gameState === "PLAYING") {
      this.elapsed += dt;
      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);
    } else if (this.elapsed === 0) {
      // Render initial backdrop frame cleanly once while welcome/pause modal is open
      this.elapsed = 0.001;
      this.stepSimulation(0.016);
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener("pointerdown", this.boundPointerDown);
    dom.removeEventListener("pointermove", this.boundPointerMove);
    dom.removeEventListener("pointerup", this.boundPointerUp);
    dom.removeEventListener("pointercancel", this.boundPointerUp);
    dom.removeEventListener("webglcontextlost", this.boundContextLost);

    window.removeEventListener("keydown", this.boundKeyDown);
    window.removeEventListener("keyup", this.boundKeyUp);
    window.removeEventListener("blur", this.boundBlur);
    window.removeEventListener("resize", this.boundResize);

    this.disposeOwnedCar();
    this.cars.forEach((c) => c.dispose());
    this.doberman.dispose();
    this.dogs.forEach((d) => d.dispose());
    this.npcs.forEach((npc) => npc.dispose());
    this.motorcycle.dispose();
    this.character.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
