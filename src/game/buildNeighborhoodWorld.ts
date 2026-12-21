import * as THREE from "three";
import { buildHumanCharacter, type HumanCharacterRig } from "./buildHumanCharacter";
import { buildExtraDistricts } from "./buildExtraDistricts";
import { buildMegaNeighborhood } from "./buildMegaNeighborhood";
import { buildDealership } from "./buildDealership";
import type { ProceduralTextureSet } from "./proceduralTextures";
import type { ShopType } from "../types";

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
}

export interface BenchSeat {
  id: string;
  x: number;
  z: number;
  facingAngle: number;
  seatY: number;
}

export interface NeighborhoodWorldHandle {
  group: THREE.Group;
  arenaRadius: number;
  boxColliders: BoxCollider[];
  circleColliders: CircleCollider[];
  houseZoneCenter: { x: number; z: number; radius: number };
  barberZoneCenter: { x: number; z: number; radius: number };
  marketZoneCenter: { x: number; z: number; radius: number };
  cafeZoneCenter: { x: number; z: number; radius: number };
  restaurantZoneCenter: { x: number; z: number; radius: number };
  dominosZone: { x: number; z: number; radius: number };
  burgerZone: { x: number; z: number; radius: number };
  pizzaciZone: { x: number; z: number; radius: number };
  firmPlotZone: { x: number; z: number; radius: number };
  dealershipZone: { x: number; z: number; radius: number };
  dealershipDeliverySpot: { x: number; z: number; angle: number };
  restaurantSeat: BenchSeat;
  setPlayerDish: (visible: boolean, colorHex?: string) => void;
  foundPlayerShop: (name: string, type: ShopType) => void;
  setShopReadyCount: (count: number) => void;
  setShopBaking: (active: boolean) => void;
  addShopFurniture: (itemId: string) => void;
  setShopStateForUpdate: (founded: boolean, readyCount: number) => void;
  forestBenchSeats: BenchSeat[];
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

function makeSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  textHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 144);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 128);

  ctx.fillStyle = textHex;
  ctx.font = "700 66px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, subtitle ? 56 : 74);

  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(subtitle, 256, 108);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeAsphaltTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#3f4346";
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 2400; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 256;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.09)";
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = "#ece6d6";
  for (let x = 20; x < 512; x += 120) {
    ctx.fillRect(x, 122, 64, 12);
  }

  ctx.fillStyle = "rgba(235,230,220,0.65)";
  ctx.fillRect(0, 10, 512, 5);
  ctx.fillRect(0, 241, 512, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(15, 1);
  tex.anisotropy = anisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCheckeredTileTexture(lightHex = "#ebe7df", darkHex = "#2f3538"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const size = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? lightHex : darkHex;
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBarberPoleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f7f5f0";
  ctx.fillRect(0, 0, 128, 256);

  ctx.lineWidth = 22;
  for (let y = -128; y < 384; y += 64) {
    ctx.strokeStyle = "#c93632";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 64);
    ctx.stroke();

    ctx.strokeStyle = "#1f569c";
    ctx.beginPath();
    ctx.moveTo(0, y + 32);
    ctx.lineTo(128, y + 96);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoofTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#a84c32";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = y % 48 === 0 ? "#964129" : "#b8563a";
    ctx.fillRect(0, y, 256, 22);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(0, y + 22, 256, 2);
    for (let x = (y % 48 === 0 ? 0 : 16); x < 256; x += 32) {
      ctx.fillRect(x, y, 2, 22);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStripedAwningTexture(stripeHex: string, creamHex = "#ebe4d8"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const stripes = 12;
  const w = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeHex : creamHex;
    ctx.fillRect(i * w, 0, w, 128);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, 128);
  shade.addColorStop(0, "rgba(0,0,0,0.22)");
  shade.addColorStop(0.85, "rgba(0,0,0,0.02)");
  shade.addColorStop(1, "rgba(0,0,0,0.3)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeApartmentFacadeTexture(
  baseHex: string,
  trimHex: string,
  floors: number,
  cols = 3,
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Gritty weathered vertical plaster patina
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0, "rgba(35,30,24,0.2)");
  vGrad.addColorStop(0.18, "rgba(255,250,240,0.04)");
  vGrad.addColorStop(0.75, "rgba(0,0,0,0.04)");
  vGrad.addColorStop(1, "rgba(28,24,20,0.28)");
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle speckle noise
  for (let i = 0; i < 1400; i++) {
    const px = (i * 193) % w;
    const py = (i * 317 + Math.floor(i / 5) * 23) % h;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,250,242,0.05)" : "rgba(30,24,18,0.08)";
    ctx.fillRect(px, py, 3, 2);
  }

  // Ground-floor stone shopfront plinth band
  const groundH = Math.round(h / (floors + 0.35));
  const upperBandH = (h - groundH) / Math.max(1, floors - 1);
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, h - groundH - 8, w, 10);
  ctx.fillStyle = "rgba(40,34,28,0.18)";
  ctx.fillRect(0, h - groundH, w, groundH);

  // Ground shop windows & door framing
  const cellW = w / cols;
  for (let c = 0; c < cols; c++) {
    const wx = c * cellW + cellW * 0.14;
    const ww = cellW * 0.72;
    const wy = h - groundH + 22;
    const wh = groundH - 30;
    ctx.fillStyle = "#3a3128";
    ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
    ctx.fillStyle = c === Math.floor(cols / 2) ? "#4b382a" : "#3a4950";
    ctx.fillRect(wx, wy, ww, wh);
    // Warm subtle shop reflection
    ctx.fillStyle = "rgba(255,222,164,0.16)";
    ctx.fillRect(wx + 6, wy + 6, ww - 12, wh * 0.45);
    // Wooden mullions
    ctx.fillStyle = "#2c241d";
    ctx.fillRect(wx + ww * 0.5 - 3, wy, 6, wh);
    ctx.fillRect(wx, wy + wh * 0.52, ww, 5);
  }

  // Upper residential windows with deep frames, stone sills & subtle grime streaks!
  for (let f = 1; f < floors; f++) {
    const rowTop = h - groundH - f * upperBandH;
    // Floor cornice line
    ctx.fillStyle = "rgba(38,32,26,0.18)";
    ctx.fillRect(0, rowTop + 2, w, 5);
    ctx.fillStyle = "rgba(245,238,225,0.18)";
    ctx.fillRect(0, rowTop, w, 2);

    for (let c = 0; c < cols; c++) {
      const ww = cellW * 0.48;
      const wh = upperBandH * 0.56;
      const wx = c * cellW + (cellW - ww) * 0.5;
      const wy = rowTop + upperBandH * 0.24;

      // Rain grime streak under sill
      const grime = ctx.createLinearGradient(0, wy + wh, 0, wy + wh + 32);
      grime.addColorStop(0, "rgba(28,24,20,0.28)");
      grime.addColorStop(1, "rgba(28,24,20,0)");
      ctx.fillStyle = grime;
      ctx.fillRect(wx - 2, wy + wh + 6, ww + 4, 30);

      // Stone outer trim & recessed frame
      ctx.fillStyle = trimHex;
      ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
      ctx.fillStyle = "#2f2c28";
      ctx.fillRect(wx, wy, ww, wh);

      // Muted reflective glass panes
      const gGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      gGrad.addColorStop(0, "#506470");
      gGrad.addColorStop(0.5, "#3a4850");
      gGrad.addColorStop(1, "#2a3338");
      ctx.fillStyle = gGrad;
      ctx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);

      // Subtle light curtain drape on side
      ctx.fillStyle = "rgba(232,224,210,0.24)";
      ctx.fillRect(wx + 5, wy + 5, (ww - 10) * 0.28, wh - 10);

      // Window cross mullions
      ctx.fillStyle = "#d9d2c4";
      ctx.fillRect(wx + ww * 0.5 - 2.5, wy + 2, 5, wh - 4);
      ctx.fillRect(wx + 2, wy + wh * 0.48, ww - 4, 4);

      // Projecting window sill
      ctx.fillStyle = "#d2cab8";
      ctx.fillRect(wx - 9, wy + wh + 3, ww + 18, 7);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildNeighborhoodWorld(
  textures: ProceduralTextureSet,
  maxAnisotropy: number,
): NeighborhoodWorldHandle {
  const group = new THREE.Group();
  group.name = "NeighborhoodWorld";

  const arenaRadius = 136.0;
  const boxColliders: BoxCollider[] = [];
  const circleColliders: CircleCollider[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const localTextures: THREE.Texture[] = [];
  const interiorRigs: HumanCharacterRig[] = [];
  const forestBenchSeats: BenchSeat[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    localTextures.push(t);
    return t;
  };

  // --- Shared PBR Materials (Stylized Semi-Realistic Turkish Neighborhood!) ---
  const grassMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.meadowGrass, roughness: 0.96 }));
  const dirtPathMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.sandPath, roughness: 0.96 }));
  const asphaltTex = trackTex(makeAsphaltTexture(maxAnisotropy));
  const roadMat = trackMat(new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.9 }));

  const northPaverColor = trackTex(textures.kilitPlaza.clone());
  northPaverColor.needsUpdate = true;
  northPaverColor.repeat.set(30, 3.2);
  const northPaverBump = trackTex(textures.kilitPlazaBump.clone());
  northPaverBump.needsUpdate = true;
  northPaverBump.repeat.set(30, 3.2);
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: northPaverColor,
      bumpMap: northPaverBump,
      bumpScale: 0.045,
      roughness: 0.88,
    }),
  );

  const plazaPaverColor = trackTex(textures.kilitPlaza.clone());
  plazaPaverColor.needsUpdate = true;
  plazaPaverColor.repeat.set(7.5, 4.2);
  const plazaPaverBump = trackTex(textures.kilitPlazaBump.clone());
  plazaPaverBump.needsUpdate = true;
  plazaPaverBump.repeat.set(7.5, 4.2);
  const plazaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plazaPaverColor,
      bumpMap: plazaPaverBump,
      bumpScale: 0.05,
      roughness: 0.86,
    }),
  );

  const eastPlazaColor = trackTex(textures.kilitPlaza.clone());
  eastPlazaColor.needsUpdate = true;
  eastPlazaColor.repeat.set(4.5, 4.5);
  const eastPlazaBump = trackTex(textures.kilitPlazaBump.clone());
  eastPlazaBump.needsUpdate = true;
  eastPlazaBump.repeat.set(4.5, 4.5);
  const eastPlazaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: eastPlazaColor,
      bumpMap: eastPlazaBump,
      bumpScale: 0.05,
      roughness: 0.86,
    }),
  );

  const curbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa6a096, roughness: 0.9 }));
  const stonePlinthMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.limestoneWall, color: 0xc2b9a8, roughness: 0.9 }));
  const wallCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xddd2be, roughness: 0.88 }));
  const wallWarmStuccoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9c6aa, roughness: 0.88 }));
  const wallDarkWoodMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodGrain, color: 0x7a5c44, roughness: 0.82 }));
  const woodDeckMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodGrain, color: 0x9b7049, roughness: 0.82 }));
  const benchWoodMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodGrain, color: 0x965e3a, roughness: 0.78 }));
  const brickMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.brickFacade, roughness: 0.88 }));
  const roofTileTex = trackTex(makeRoofTileTexture());
  const terracottaRoofMat = trackMat(new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.76 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.16, metalness: 0.92 }));
  const leatherBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x222526, roughness: 0.44, metalness: 0.12 }));
  const mirrorMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xdceef2, roughness: 0.05, metalness: 0.85, clearcoat: 1.0 }),
  );
  const marbleMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.veinedMarble, roughness: 0.32, metalness: 0.05 }));
  const linenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.92 }));
  const greenAwningMat = trackMat(
    new THREE.MeshStandardMaterial({ map: trackTex(makeStripedAwningTexture("#1d6b45")), roughness: 0.78 }),
  );
  const navyAwningMat = trackMat(
    new THREE.MeshStandardMaterial({ map: trackTex(makeStripedAwningTexture("#1d3f5e")), roughness: 0.78 }),
  );
  const cafeAwningMat = trackMat(
    new THREE.MeshStandardMaterial({ map: trackTex(makeStripedAwningTexture("#6c3e22")), roughness: 0.78 }),
  );
  const redAwningMat = trackMat(
    new THREE.MeshStandardMaterial({ map: trackTex(makeStripedAwningTexture("#8c2d27")), roughness: 0.78 }),
  );
  const roofDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4042, roughness: 0.84 }));
  const frameDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x202325, roughness: 0.5, metalness: 0.72 }));
  const shutterGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d5840, roughness: 0.8 }));
  const fenceWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e1d6, roughness: 0.84 }));
  const cupMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.22 }));
  const coffeeLiquidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3a1f0e, roughness: 0.15 }));
  const warmLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffd584, emissiveIntensity: 0.85, roughness: 0.24 }),
  );
  const windowGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x627885, emissive: 0xffd088, emissiveIntensity: 0.16, roughness: 0.18, metalness: 0.25 }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xbdd4e0, transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0.15 }),
  );

  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.treeBark,
      bumpMap: textures.treeBarkBump,
      bumpScale: 0.08,
      roughness: 0.94,
    }),
  );
  const pineMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.leafCanopy,
      color: 0x9ec082,
      roughness: 0.9,
    }),
  );
  const oakMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.leafCanopy,
      color: 0xc8de9e,
      roughness: 0.88,
    }),
  );
  const oakDeepMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.leafCanopy,
      color: 0x8ea86c,
      roughness: 0.92,
    }),
  );
  const hedgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.leafCanopy,
      color: 0xa6be7c,
      roughness: 0.92,
    }),
  );

  // --- GROUND, LONG ASPHALT ROAD & FOREST TRAIL ---
  const baseGrass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(280, 64)), grassMat);
  baseGrass.rotation.x = -Math.PI / 2;
  baseGrass.receiveShadow = true;
  group.add(baseGrass);

  const road = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(156, 7.6)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.025, 1.6);
  road.receiveShadow = true;
  group.add(road);

  const stripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.78 }));
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.6, 5.4)), stripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(i * 1.1, 0.032, 1.6);
    stripe.receiveShadow = true;
    group.add(stripe);
  }

  // North continuous shopfront, house & neighborhoods sidewalk
  const northSidewalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(154, 0.12, 14.5)), sidewalkMat);
  northSidewalk.position.set(0, 0.04, -9.4);
  northSidewalk.receiveShadow = true;
  group.add(northSidewalk);

  const northCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(154, 0.14, 0.35)), curbMat);
  northCurb.position.set(0, 0.05, -2.25);
  group.add(northCurb);

  // South park sidewalk
  const southCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(154, 0.14, 0.35)), curbMat);
  southCurb.position.set(0, 0.05, 5.45);
  group.add(southCurb);

  const southSidewalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(154, 0.1, 2.2)), sidewalkMat);
  southSidewalk.position.set(0, 0.03, 6.6);
  southSidewalk.receiveShadow = true;
  group.add(southSidewalk);

  // Iconic Central Red-Striped Interlocking Cobblestone ("kilit taşı") Plaza Square right where the player spawns!
  const centerPlaza = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(22.5, 7.7)), plazaMat);
  centerPlaza.rotation.x = -Math.PI / 2;
  centerPlaza.position.set(-1.5, 0.028, 11.55);
  centerPlaza.receiveShadow = true;
  group.add(centerPlaza);

  const plazaBorder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22.8, 0.06, 0.28)), curbMat);
  plazaBorder.position.set(-1.5, 0.03, 15.4);
  group.add(plazaBorder);

  // Winding dirt trail leading south into the Forest & Benches clearing
  const mainTrail = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 21.5)), dirtPathMat);
  mainTrail.rotation.x = -Math.PI / 2;
  mainTrail.position.set(0, 0.022, 18.2);
  mainTrail.receiveShadow = true;
  group.add(mainTrail);

  const branchTrail = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(24, 2.6)), dirtPathMat);
  branchTrail.rotation.x = -Math.PI / 2;
  branchTrail.position.set(0, 0.021, 18.2);
  branchTrail.receiveShadow = true;
  group.add(branchTrail);

  const clearingPatch = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.8, 24)), dirtPathMat);
  clearingPatch.rotation.x = -Math.PI / 2;
  clearingPatch.position.set(0, 0.023, 21.2);
  clearingPatch.receiveShadow = true;
  group.add(clearingPatch);

  // Helper: small coffee cup on table
  const addTableCoffeeCup = (x: number, y: number, z: number) => {
    const saucer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.07, 0.015, 10)), cupMat);
    saucer.position.set(x, y, z);
    group.add(saucer);
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.042, 0.08, 10)), cupMat);
    cup.position.set(x, y + 0.045, z);
    group.add(cup);
    const liq = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.044, 10)), coffeeLiquidMat);
    liq.rotation.x = -Math.PI / 2;
    liq.position.set(x, y + 0.086, z);
    group.add(liq);
  };

  // =========================================================================
  // 1. REALISTIC TWO-STORY HOUSE ("EVİM" at x = -23.5, z = -9.5)
  // =========================================================================
  const hx = -23.5;
  const hz = -9.5;
  const hW = 9.2;
  const hD = 7.6;

  // Garden lawn yard pad & stone walkway to street
  const yardPath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.08, 4.4)), stonePlinthMat);
  yardPath.position.set(hx, 0.09, hz + hD / 2 + 2.2);
  yardPath.receiveShadow = true;
  group.add(yardPath);

  // Stone foundation plinth
  const foundation = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hW + 0.4, 0.48, hD + 0.4)), stonePlinthMat);
  foundation.position.set(hx, 0.24, hz);
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  group.add(foundation);

  // Two-story warm stucco body
  const groundFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hW, 3.1, hD)), wallWarmStuccoMat);
  groundFloor.position.set(hx, 2.0, hz);
  groundFloor.castShadow = true;
  groundFloor.receiveShadow = true;
  group.add(groundFloor);

  const floorBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hW + 0.28, 0.22, hD + 0.28)), stonePlinthMat);
  floorBand.position.set(hx, 3.6, hz);
  group.add(floorBand);

  const upperFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hW, 2.9, hD)), wallCreamMat);
  upperFloor.position.set(hx, 5.1, hz);
  upperFloor.castShadow = true;
  upperFloor.receiveShadow = true;
  group.add(upperFloor);

  // Corner stone pilasters
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const pilaster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 6.2, 0.32)), stonePlinthMat);
      pilaster.position.set(hx + sx * (hW / 2 - 0.02), 3.5, hz + sz * (hD / 2 - 0.02));
      group.add(pilaster);
    });
  });

  // Pitched Terracotta Tiled Roof (front slope + back slope + ridge beam + chimney)
  const roofWidth = hW + 1.1;
  const slopeLen = 5.4;
  const slopeAngle = 0.48;
  const roofPeakY = 7.75;

  const frontRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roofWidth, 0.28, slopeLen)), terracottaRoofMat);
  frontRoof.position.set(hx, roofPeakY - 0.9, hz + 2.15);
  frontRoof.rotation.x = slopeAngle;
  frontRoof.castShadow = true;
  group.add(frontRoof);

  const backRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roofWidth, 0.28, slopeLen)), terracottaRoofMat);
  backRoof.position.set(hx, roofPeakY - 0.9, hz - 2.15);
  backRoof.rotation.x = -slopeAngle;
  backRoof.castShadow = true;
  group.add(backRoof);

  const ridgeBeam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, roofWidth, 8)), brickMat);
  ridgeBeam.rotation.z = Math.PI / 2;
  ridgeBeam.position.set(hx, roofPeakY + 0.18, hz);
  group.add(ridgeBeam);

  // Gable triangle fillers
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-hD / 2, 0);
  gableShape.lineTo(hD / 2, 0);
  gableShape.lineTo(0, 1.85);
  gableShape.closePath();
  const gableGeo = trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: hW, bevelEnabled: false }));
  gableGeo.center();
  const gableFill = new THREE.Mesh(gableGeo, wallCreamMat);
  gableFill.rotation.y = Math.PI / 2;
  gableFill.position.set(hx, 6.9, hz);
  group.add(gableFill);

  // Brick chimney
  const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.2, 0.95)), brickMat);
  chimney.position.set(hx + 2.6, 8.2, hz - 1.2);
  chimney.castShadow = true;
  group.add(chimney);
  const chimneyCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.18, 1.18)), stonePlinthMat);
  chimneyCap.position.set(hx + 2.6, 9.35, hz - 1.2);
  group.add(chimneyCap);

  // Covered front porch + steps + wooden pillars + oak door
  const porchFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.36, 1.9)), stonePlinthMat);
  porchFloor.position.set(hx, 0.25, hz + hD / 2 + 0.95);
  porchFloor.receiveShadow = true;
  group.add(porchFloor);

  const porchStep = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.18, 0.55)), stonePlinthMat);
  porchStep.position.set(hx, 0.12, hz + hD / 2 + 2.05);
  group.add(porchStep);

  [-1.85, 1.85].forEach((px) => {
    const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 3.0, 0.22)), wallDarkWoodMat);
    pillar.position.set(hx + px, 1.9, hz + hD / 2 + 1.65);
    pillar.castShadow = true;
    group.add(pillar);
  });

  // Upper Balcony Deck (right above porch!) + iron railing
  const balconySlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.22, 2.0)), stonePlinthMat);
  balconySlab.position.set(hx, 3.6, hz + hD / 2 + 1.0);
  balconySlab.castShadow = true;
  group.add(balconySlab);

  const railTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.3, 0.08, 0.08)), frameDarkMat);
  railTop.position.set(hx, 4.55, hz + hD / 2 + 1.9);
  group.add(railTop);
  for (let rx = -2.0; rx <= 2.01; rx += 0.4) {
    const baluster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.88, 0.05)), frameDarkMat);
    baluster.position.set(hx + rx, 4.12, hz + hD / 2 + 1.9);
    group.add(baluster);
  }
  [-2.1, 2.1].forEach((sx) => {
    const sideRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 1.9)), frameDarkMat);
    sideRail.position.set(hx + sx, 4.55, hz + hD / 2 + 0.95);
    group.add(sideRail);
  });

  // Front oak door + brass handle + warm porch lamp
  const houseDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 2.35, 0.14)), wallDarkWoodMat);
  houseDoor.position.set(hx, 1.6, hz + hD / 2 + 0.05);
  group.add(houseDoor);
  const doorHandle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 8)), chromeMat);
  doorHandle.position.set(hx + 0.45, 1.5, hz + hD / 2 + 0.15);
  group.add(doorHandle);
  const porchLamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 10)), warmLightMat);
  porchLamp.position.set(hx + 0.95, 2.35, hz + hD / 2 + 0.22);
  group.add(porchLamp);

  // Balcony French door
  const balcDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 2.1, 0.12)), windowGlowMat);
  balcDoor.position.set(hx, 4.78, hz + hD / 2 + 0.05);
  group.add(balcDoor);

  // Framed windows with shutters & stone sills (ground & upper floors)
  const addHouseWindow = (wx: number, wy: number, wz: number) => {
    const pane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 1.35, 0.08)), windowGlowMat);
    pane.position.set(wx, wy, wz);
    group.add(pane);
    const frameH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.12, 0.18)), stonePlinthMat);
    frameH.position.set(wx, wy - 0.72, wz + 0.05);
    group.add(frameH);
    const mullionV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.35, 0.1)), wallCreamMat);
    mullionV.position.set(wx, wy, wz + 0.03);
    group.add(mullionV);
    const mullionH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.06, 0.1)), wallCreamMat);
    mullionH.position.set(wx, wy, wz + 0.03);
    group.add(mullionH);
    [-0.86, 0.86].forEach((ox) => {
      const shutter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 1.38, 0.07)), shutterGreenMat);
      shutter.position.set(wx + ox, wy, wz + 0.02);
      group.add(shutter);
    });
  };
  addHouseWindow(hx - 2.85, 2.1, hz + hD / 2 + 0.04);
  addHouseWindow(hx + 2.85, 2.1, hz + hD / 2 + 0.04);
  addHouseWindow(hx - 2.85, 5.1, hz + hD / 2 + 0.04);
  addHouseWindow(hx + 2.85, 5.1, hz + hD / 2 + 0.04);

  // Subtle house plaque "EVİM"
  const houseSignTex = trackTex(makeSignTexture("EVİM", "DİNLEN & KAHVE", "#6b3c28", "#f2d6a2", "#ffffff"));
  const houseSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.6, 0.72)),
    trackMat(new THREE.MeshBasicMaterial({ map: houseSignTex })),
  );
  houseSign.position.set(hx, 3.3, hz + hD / 2 + 2.02);
  group.add(houseSign);

  // Front garden hedges & white picket fence (with open gate walkway!)
  [-3.3, 3.3].forEach((fx) => {
    const hedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.8, 0.75)), hedgeMat);
    hedge.position.set(hx + fx, 0.46, hz + hD / 2 + 1.1);
    hedge.castShadow = true;
    group.add(hedge);

    const fenceRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.09, 0.08)), fenceWhiteMat);
    fenceRail.position.set(hx + fx, 0.72, hz + hD / 2 + 2.6);
    group.add(fenceRail);
    for (let px = -1.4; px <= 1.45; px += 0.4) {
      const picket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.9, 0.06)), fenceWhiteMat);
      picket.position.set(hx + fx + px, 0.48, hz + hD / 2 + 2.6);
      group.add(picket);
    }
  });

  // Mailbox beside front gate
  const mailboxPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.05, 0.12)), wallDarkWoodMat);
  mailboxPost.position.set(hx + 1.5, 0.52, hz + hD / 2 + 2.8);
  group.add(mailboxPost);
  const mailboxBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.48)), redAwningMat);
  mailboxBox.position.set(hx + 1.5, 1.12, hz + hD / 2 + 2.8);
  group.add(mailboxBox);

  boxColliders.push({
    minX: hx - hW / 2 - 0.2,
    maxX: hx + hW / 2 + 0.2,
    minZ: hz - hD / 2 - 0.2,
    maxZ: hz + hD / 2 + 1.75,
  });

  // =========================================================================
  // 2. WALK-IN "BERBER" SHOP (x = -12.5, z = -8.6 — OPEN FRONT!)
  // =========================================================================
  const bx = -12.5;
  const bz = -8.6;
  const bW = 9.0;
  const bD = 7.2;
  const bH = 4.2;

  const barberFloorTex = trackTex(makeCheckeredTileTexture("#ebe7df", "#2f3538"));
  const barberFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(bW, 0.14, bD)),
    trackMat(new THREE.MeshStandardMaterial({ map: barberFloorTex, roughness: 0.35 })),
  );
  barberFloor.position.set(bx, 0.075, bz);
  barberFloor.receiveShadow = true;
  group.add(barberFloor);

  const bBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bW, bH, 0.38)), wallCreamMat);
  bBackWall.position.set(bx, bH / 2, bz - bD / 2);
  bBackWall.castShadow = true;
  group.add(bBackWall);

  const bLeftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, bH, bD)), wallDarkWoodMat);
  bLeftWall.position.set(bx - bW / 2, bH / 2, bz);
  group.add(bLeftWall);

  const bRightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, bH, bD)), wallDarkWoodMat);
  bRightWall.position.set(bx + bW / 2, bH / 2, bz);
  group.add(bRightWall);

  const bFrontLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, bH, 0.3)), wallDarkWoodMat);
  bFrontLeft.position.set(bx - 3.4, bH / 2, bz + bD / 2);
  group.add(bFrontLeft);
  const bFrontRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, bH, 0.3)), wallDarkWoodMat);
  bFrontRight.position.set(bx + 3.4, bH / 2, bz + bD / 2);
  group.add(bFrontRight);

  const bTransom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 1.0, 0.25)), glassMat);
  bTransom.position.set(bx, bH - 0.5, bz + bD / 2);
  group.add(bTransom);

  const bRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bW + 0.8, 0.35, bD + 0.8)), roofDarkMat);
  bRoof.position.set(bx, bH + 0.16, bz);
  bRoof.castShadow = true;
  group.add(bRoof);

  const barberSignTex = trackTex(makeSignTexture("BERBER", "SAÇ & SAKAL · 10 TL", "#172c40", "#e6b655", "#f7f4ec"));
  const barberSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.6, 1.45)),
    trackMat(new THREE.MeshBasicMaterial({ map: barberSignTex })),
  );
  barberSign.position.set(bx, bH + 1.08, bz + bD / 2 + 0.38);
  group.add(barberSign);
  const barberSignBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.85, 1.65, 0.22)), navyAwningMat);
  barberSignBack.position.set(bx, bH + 1.08, bz + bD / 2 + 0.25);
  group.add(barberSignBack);

  const bAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bW + 0.4, 0.22, 1.5)), navyAwningMat);
  bAwning.position.set(bx, 3.1, bz + bD / 2 + 0.85);
  bAwning.rotation.x = 0.26;
  group.add(bAwning);

  const poleTex = trackTex(makeBarberPoleTexture());
  const barberPoleMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 1.05, 16)),
    trackMat(new THREE.MeshStandardMaterial({ map: poleTex, roughness: 0.25 })),
  );
  barberPoleMesh.position.set(bx + 2.7, 2.05, bz + bD / 2 + 0.35);
  group.add(barberPoleMesh);
  const poleTop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 10)), chromeMat);
  poleTop.position.set(bx + 2.7, 2.62, bz + bD / 2 + 0.35);
  group.add(poleTop);
  const poleBot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 10)), chromeMat);
  poleBot.position.set(bx + 2.7, 1.48, bz + bD / 2 + 0.35);
  group.add(poleBot);

  const barberLight = new THREE.PointLight(0xffedd2, 4.0, 13, 1.3);
  barberLight.position.set(bx, 3.55, bz + 0.4);
  group.add(barberLight);

  const marbleCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.92, 0.72)), marbleMat);
  marbleCounter.position.set(bx - 0.6, 0.54, bz - bD / 2 + 0.58);
  group.add(marbleCounter);

  const buildBarberStation = (offsetX: number, customerPalette: { tunic: string; hair: string; skin: string }) => {
    const sx = bx + offsetX;
    const sz = bz - 1.4;

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 1.85, 0.08)), chromeMat);
    frame.position.set(sx, 1.95, bz - bD / 2 + 0.24);
    group.add(frame);
    const mirror = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.7, 1.7)), mirrorMat);
    mirror.position.set(sx, 1.95, bz - bD / 2 + 0.29);
    group.add(mirror);

    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 14)), chromeMat);
    base.position.set(sx, 0.18, sz);
    group.add(base);
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.48, 10)), chromeMat);
    stem.position.set(sx, 0.44, sz);
    group.add(stem);
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.16, 0.68)), leatherBlackMat);
    seat.position.set(sx, 0.72, sz);
    group.add(seat);
    const backRest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.78, 0.14)), leatherBlackMat);
    backRest.position.set(sx, 1.12, sz + 0.3);
    backRest.rotation.x = 0.12;
    group.add(backRest);

    const customer = buildHumanCharacter(
      {
        tunic: customerPalette.tunic,
        scarf: "#f2f0ec",
        hair: customerPalette.hair,
        satchel: "#333333",
        trousers: "#2d353c",
        skin: customerPalette.skin,
      },
      textures.contactShadow,
      { build: "regular", hairStyle: "normal", isSeated: true },
    );
    customer.root.position.set(sx, 0.55, sz - 0.02);
    customer.root.rotation.y = Math.PI;
    group.add(customer.root);
    interiorRigs.push(customer);

    const barber = buildHumanCharacter(
      {
        tunic: "#1e2428",
        scarf: "#c87a19",
        hair: "#241913",
        satchel: "#443022",
        trousers: "#1f2428",
        skin: "#e3b08c",
      },
      textures.contactShadow,
      { build: "muscular", hairStyle: "lowfade", hasBeard: true, isBarberCutting: true },
    );
    barber.root.position.set(sx + 0.76, 0.14, sz + 0.18);
    barber.root.rotation.y = -Math.PI * 0.62;
    group.add(barber.root);
    interiorRigs.push(barber);
  };

  buildBarberStation(-2.4, { tunic: "#355c7d", hair: "#3d281c", skin: "#ebc09b" });
  buildBarberStation(0.3, { tunic: "#6c4f3d", hair: "#211915", skin: "#d9a37c" });

  // Shop owner Kemal Usta sipping Turkish coffee
  const ownerX = bx + 3.05;
  const ownerZ = bz - 0.25;
  const ownerChair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.55, 0.92)), leatherBlackMat);
  ownerChair.position.set(ownerX, 0.4, ownerZ);
  group.add(ownerChair);
  const ownerChairBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.9, 0.18)), leatherBlackMat);
  ownerChairBack.position.set(ownerX + 0.45, 0.78, ownerZ);
  group.add(ownerChairBack);
  const coffeeTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.45, 0.95)), wallDarkWoodMat);
  coffeeTable.position.set(ownerX - 0.95, 0.34, ownerZ);
  group.add(coffeeTable);

  const ownerRig = buildHumanCharacter(
    {
      tunic: "#6b3e2e",
      scarf: "#e0b05e",
      hair: "#6e6e6e",
      satchel: "#3d2b1f",
      trousers: "#2d3033",
      skin: "#e3b28d",
    },
    textures.contactShadow,
    { build: "broad", hairStyle: "normal", hasBeard: true, isSeated: true, holdsCoffee: true },
  );
  ownerRig.root.position.set(ownerX, 0.5, ownerZ);
  ownerRig.root.rotation.y = -Math.PI / 2;
  group.add(ownerRig.root);
  interiorRigs.push(ownerRig);

  boxColliders.push(
    { minX: bx - bW / 2 - 0.2, maxX: bx + bW / 2 + 0.2, minZ: bz - bD / 2 - 0.3, maxZ: bz - bD / 2 + 0.95 },
    { minX: bx - bW / 2 - 0.3, maxX: bx - bW / 2 + 0.3, minZ: bz - bD / 2, maxZ: bz + bD / 2 },
    { minX: bx + bW / 2 - 0.3, maxX: bx + bW / 2 + 0.3, minZ: bz - bD / 2, maxZ: bz + bD / 2 },
    { minX: bx - bW / 2, maxX: bx - 2.3, minZ: bz + bD / 2 - 0.2, maxZ: bz + bD / 2 + 0.25 },
    { minX: bx + 2.3, maxX: bx + bW / 2, minZ: bz + bD / 2 - 0.2, maxZ: bz + bD / 2 + 0.25 },
  );

  // =========================================================================
  // 3. "MARKET" SHOP (x = -1.5, z = -8.6)
  // =========================================================================
  const mx = -1.5;
  const mz = -8.6;
  const mW = 8.6;
  const mD = 7.2;
  const mH = 4.2;

  const marketBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mW, mH, mD)), brickMat);
  marketBody.position.set(mx, mH / 2, mz);
  marketBody.castShadow = true;
  marketBody.receiveShadow = true;
  group.add(marketBody);
  const marketRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mW + 0.7, 0.38, mD + 0.7)), roofDarkMat);
  marketRoof.position.set(mx, mH + 0.18, mz);
  group.add(marketRoof);

  const marketSignTex = trackTex(makeSignTexture("MARKET · BAKKAL", "TAZE EKMEK · YİYECEK", "#165c3a", "#f2c94c", "#ffffff"));
  const marketSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.6, 1.45)),
    trackMat(new THREE.MeshBasicMaterial({ map: marketSignTex })),
  );
  marketSign.position.set(mx, mH + 1.08, mz + mD / 2 + 0.35);
  group.add(marketSign);
  const marketSignBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.85, 1.65, 0.24)), greenAwningMat);
  marketSignBack.position.set(mx, mH + 1.08, mz + mD / 2 + 0.22);
  group.add(marketSignBack);

  const mAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mW + 0.4, 0.22, 1.6)), greenAwningMat);
  mAwning.position.set(mx, 3.1, mz + mD / 2 + 0.85);
  mAwning.rotation.x = 0.26;
  group.add(mAwning);

  const mGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.2, 2.3)), warmLightMat);
  mGlass.position.set(mx, 1.65, mz + mD / 2 + 0.04);
  group.add(mGlass);
  const mDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 2.3, 0.1)), wallDarkWoodMat);
  mDoor.position.set(mx, 1.25, mz + mD / 2 + 0.06);
  group.add(mDoor);

  // Fresh Golden Turkish Bakery Bread Rack & Crates ("Taze Ekmekler") right at the Bakkal entrance!
  const breadCrustMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc98a3b, roughness: 0.72 }));
  const breadGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdba04a, roughness: 0.68 }));
  const basketMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodGrain, color: 0x8a5b32, roughness: 0.85 }));

  const breadSignTex = trackTex(makeSignTexture("TAZE EKMEK", "SICAK PİDE · SİMİT", "#8c4a1d", "#f2c94c", "#ffffff"));
  const breadBanner = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.3, 0.62)),
    trackMat(new THREE.MeshBasicMaterial({ map: breadSignTex })),
  );
  breadBanner.position.set(mx + 2.25, 2.28, mz + mD / 2 + 0.24);
  group.add(breadBanner);

  // Two wooden produce & fresh bread stands overflowing with golden loaves, pides & simits!
  const crateColors = [0xd94336, 0xeb9b34, 0x5ca342];
  [-2.5, 2.5].forEach((cx, sideIdx) => {
    const stand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.95, 0.76, 0.88)), basketMat);
    stand.position.set(mx + cx, 0.44, mz + mD / 2 + 0.94);
    stand.castShadow = true;
    group.add(stand);

    if (sideIdx === 1) {
      // Right rack: overflowing basket of Taze Ekmek loaves, Pide & Simit!
      const tray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.14, 0.78)), basketMat);
      tray.position.set(mx + cx, 0.86, mz + mD / 2 + 0.94);
      group.add(tray);
      for (let b = 0; b < 5; b++) {
        const loaf = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.11, 0.24, 5, 8)),
          b % 2 === 0 ? breadCrustMat : breadGoldMat,
        );
        loaf.rotation.x = Math.PI / 2;
        loaf.rotation.z = (b % 2 === 0 ? 0.14 : -0.14);
        loaf.position.set(mx + cx - 0.64 + b * 0.32, 0.98, mz + mD / 2 + 0.94 + (b % 2 === 0 ? 0.08 : -0.06));
        group.add(loaf);
      }
      // Second upper basket shelf with warm sesame simit rings & pides!
      const upperShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.1, 0.68)), basketMat);
      upperShelf.position.set(mx + cx, 1.38, mz + mD / 2 + 0.82);
      group.add(upperShelf);
      [-0.55, 0, 0.55].forEach((ox) => {
        const pide = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 12)), breadGoldMat);
        pide.position.set(mx + cx + ox, 1.46, mz + mD / 2 + 0.82);
        group.add(pide);
      });
    } else {
      crateColors.forEach((col, i) => {
        const pile = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.46, 0.24, 0.6)),
          trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })),
        );
        pile.position.set(mx + cx - 0.54 + i * 0.54, 0.9, mz + mD / 2 + 0.94);
        group.add(pile);
      });
      // Extra fresh ekmek crate right in front of window too!
      for (let b = 0; b < 3; b++) {
        const loaf = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.1, 0.22, 5, 8)), breadGoldMat);
        loaf.rotation.x = Math.PI / 2;
        loaf.position.set(mx + cx - 0.5 + b * 0.5, 1.12, mz + mD / 2 + 0.94);
        group.add(loaf);
      }
    }
  });

  boxColliders.push({
    minX: mx - mW / 2 - 0.2,
    maxX: mx + mW / 2 + 0.2,
    minZ: mz - mD / 2 - 0.2,
    maxZ: mz + mD / 2 + 0.6,
  });

  // =========================================================================
  // 4. "KAFE" COFFEE SHOP (x = 9.5, z = -8.6 — outdoor terrace & coffee drinkers!)
  // =========================================================================
  const kx = 9.5;
  const kz = -8.6;
  const kW = 8.8;
  const kD = 6.8;
  const kH = 4.2;

  const cafeBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(kW, kH, kD)), wallWarmStuccoMat);
  cafeBody.position.set(kx, kH / 2, kz);
  cafeBody.castShadow = true;
  cafeBody.receiveShadow = true;
  group.add(cafeBody);

  const cafeWoodTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(kW + 0.16, 1.35, kD + 0.16)), wallDarkWoodMat);
  cafeWoodTrim.position.set(kx, 0.72, kz);
  group.add(cafeWoodTrim);

  const cafeRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(kW + 0.7, 0.36, kD + 0.7)), roofDarkMat);
  cafeRoof.position.set(kx, kH + 0.18, kz);
  group.add(cafeRoof);

  const cafeSignTex = trackTex(makeSignTexture("KAFE", "TÜRK KAHVESİ · LATTE", "#4a2c18", "#f2d6a2", "#ffffff"));
  const cafeSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.5, 1.42)),
    trackMat(new THREE.MeshBasicMaterial({ map: cafeSignTex })),
  );
  cafeSign.position.set(kx, kH + 1.08, kz + kD / 2 + 0.34);
  group.add(cafeSign);
  const cafeSignBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.75, 1.62, 0.24)), cafeAwningMat);
  cafeSignBack.position.set(kx, kH + 1.08, kz + kD / 2 + 0.22);
  group.add(cafeSignBack);

  const cafeAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(kW + 0.4, 0.22, 2.2)), cafeAwningMat);
  cafeAwning.position.set(kx, 3.15, kz + kD / 2 + 1.15);
  cafeAwning.rotation.x = 0.22;
  cafeAwning.castShadow = true;
  group.add(cafeAwning);

  const cafeGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.4, 2.25)), windowGlowMat);
  cafeGlass.position.set(kx, 1.85, kz + kD / 2 + 0.09);
  group.add(cafeGlass);

  // Wooden outdoor terrace deck with 2 bistro tables & seated people sipping coffee!
  const cafeDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.12, 2.6)), woodDeckMat);
  cafeDeck.position.set(kx, 0.09, kz + kD / 2 + 1.35);
  cafeDeck.receiveShadow = true;
  group.add(cafeDeck);

  [-2.3, 2.3].forEach((tx, idx) => {
    const cx = kx + tx;
    const cz = kz + kD / 2 + 1.5;

    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.24, 0.72, 10)), frameDarkMat);
    leg.position.set(cx, 0.46, cz);
    group.add(leg);
    const top = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.07, 16)), marbleMat);
    top.position.set(cx, 0.84, cz);
    top.castShadow = true;
    group.add(top);

    addTableCoffeeCup(cx - 0.16, 0.88, cz);
    addTableCoffeeCup(cx + 0.18, 0.88, cz + 0.1);

    // Bistro chair + seated customer sipping coffee
    const chairSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.1, 0.52)), wallDarkWoodMat);
    chairSeat.position.set(cx - 0.86, 0.5, cz);
    group.add(chairSeat);
    const chairBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.55, 0.52)), wallDarkWoodMat);
    chairBack.position.set(cx - 1.12, 0.78, cz);
    group.add(chairBack);

    const patron = buildHumanCharacter(
      {
        tunic: idx === 0 ? "#2e5f7a" : "#704258",
        scarf: "#e6b655",
        hair: idx === 0 ? "#2e1f16" : "#4a3326",
        satchel: "#3d2c20",
        trousers: "#2d353c",
        skin: "#ebc09b",
      },
      textures.contactShadow,
      { build: idx === 0 ? "muscular" : "regular", hairStyle: idx === 0 ? "lowfade" : "normal", isSeated: true, holdsCoffee: true },
    );
    patron.root.position.set(cx - 0.84, 0.44, cz);
    patron.root.rotation.y = Math.PI / 2;
    group.add(patron.root);
    interiorRigs.push(patron);
  });

  boxColliders.push({
    minX: kx - kW / 2 - 0.2,
    maxX: kx + kW / 2 + 0.2,
    minZ: kz - kD / 2 - 0.2,
    maxZ: kz + kD / 2 + 0.7,
  });

  // =========================================================================
  // 5. WALK-IN "RESTORAN" (x = 22.0, z = -8.8 — Sit Down & Eat!)
  // =========================================================================
  const rx = 22.0;
  const rz = -8.8;
  const rW = 10.6;
  const rD = 7.6;
  const rH = 4.3;

  const restFloorTex = trackTex(makeCheckeredTileTexture("#e8dcc5", "#996548"));
  const restFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(rW, 0.14, rD)),
    trackMat(new THREE.MeshStandardMaterial({ map: restFloorTex, roughness: 0.42 })),
  );
  restFloor.position.set(rx, 0.075, rz);
  restFloor.receiveShadow = true;
  group.add(restFloor);

  const rBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rW, rH, 0.38)), stonePlinthMat);
  rBackWall.position.set(rx, rH / 2, rz - rD / 2);
  rBackWall.castShadow = true;
  group.add(rBackWall);
  const rLeftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, rH, rD)), brickMat);
  rLeftWall.position.set(rx - rW / 2, rH / 2, rz);
  group.add(rLeftWall);
  const rRightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, rH, rD)), brickMat);
  rRightWall.position.set(rx + rW / 2, rH / 2, rz);
  group.add(rRightWall);

  // Open front flanks so the player walks right inside to sit down at the table!
  const rFrontLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, rH, 0.3)), brickMat);
  rFrontLeft.position.set(rx - 4.3, rH / 2, rz + rD / 2);
  group.add(rFrontLeft);
  const rFrontRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, rH, 0.3)), brickMat);
  rFrontRight.position.set(rx + 4.3, rH / 2, rz + rD / 2);
  group.add(rFrontRight);

  const rRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rW + 0.8, 0.38, rD + 0.8)), roofDarkMat);
  rRoof.position.set(rx, rH + 0.18, rz);
  rRoof.castShadow = true;
  group.add(rRoof);

  const restSignTex = trackTex(makeSignTexture("RESTORAN", "KEBAP · PİDE · ÇORBA", "#7a1f1f", "#f2c94c", "#ffffff"));
  const restSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.2, 1.5)),
    trackMat(new THREE.MeshBasicMaterial({ map: restSignTex })),
  );
  restSign.position.set(rx, rH + 1.12, rz + rD / 2 + 0.36);
  group.add(restSign);
  const restSignBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.45, 1.7, 0.24)), redAwningMat);
  restSignBack.position.set(rx, rH + 1.12, rz + rD / 2 + 0.24);
  group.add(restSignBack);

  const rAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rW + 0.4, 0.22, 1.55)), redAwningMat);
  rAwning.position.set(rx, 3.2, rz + rD / 2 + 0.88);
  rAwning.rotation.x = 0.24;
  group.add(rAwning);

  const restLight = new THREE.PointLight(0xffe7bf, 4.5, 15, 1.3);
  restLight.position.set(rx, 3.6, rz + 0.6);
  group.add(restLight);

  // Back kitchen pass counter + chef/waiter standing inside
  const kitchenPass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 1.0, 0.9)), wallDarkWoodMat);
  kitchenPass.position.set(rx, 0.56, rz - rD / 2 + 0.85);
  group.add(kitchenPass);

  const waiter = buildHumanCharacter(
    {
      tunic: "#f6f3ec",
      scarf: "#9e2d2d",
      hair: "#241913",
      satchel: "#1e2421",
      trousers: "#1f2428",
      skin: "#e3b08c",
    },
    textures.contactShadow,
    { build: "regular", hairStyle: "normal", hasBeard: true },
  );
  waiter.root.position.set(rx, 0.14, rz - 1.9);
  waiter.root.rotation.y = 0;
  group.add(waiter.root);
  interiorRigs.push(waiter);

  // Dining tables inside RESTORAN
  const buildDiningTable = (tx: number, tz: number, hasDiners: boolean) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.28, 0.72, 10)), frameDarkMat);
    leg.position.set(tx, 0.46, tz);
    group.add(leg);
    const tabletop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.08, 1.25)), linenMat);
    tabletop.position.set(tx, 0.86, tz);
    tabletop.castShadow = true;
    group.add(tabletop);

    [-1.12, 1.12].forEach((cx) => {
      const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.1, 0.54)), wallDarkWoodMat);
      seat.position.set(tx + cx, 0.52, tz);
      group.add(seat);
      const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.62, 0.54)), wallDarkWoodMat);
      back.position.set(tx + cx + (cx < 0 ? -0.25 : 0.25), 0.84, tz);
      group.add(back);
    });

    if (hasDiners) {
      const plate1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.18, 0.04, 14)), cupMat);
      plate1.position.set(tx - 0.5, 0.92, tz);
      group.add(plate1);
      const food1 = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.15, 0.14, 0.05, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xb84a32, roughness: 0.6 })),
      );
      food1.position.set(tx - 0.5, 0.95, tz);
      group.add(food1);

      const diner = buildHumanCharacter(
        {
          tunic: "#2c4c63",
          scarf: "#d9922b",
          hair: "#241913",
          satchel: "#333333",
          trousers: "#2d3033",
          skin: "#e3b28d",
        },
        textures.contactShadow,
        { build: "broad", hairStyle: "amerikan", hasBeard: true, isSeated: true, isEatingProp: true },
      );
      diner.root.position.set(tx - 1.1, 0.45, tz);
      diner.root.rotation.y = Math.PI / 2;
      group.add(diner.root);
      interiorRigs.push(diner);
    }
  };

  // Player's reserved open dining table on the LEFT inside the restaurant!
  const pTableX = rx - 2.35;
  const pTableZ = rz + 1.0;
  buildDiningTable(pTableX, pTableZ, false);
  // Two occupied lively tables on the RIGHT!
  buildDiningTable(rx + 2.4, rz + 0.9, true);

  // Dynamic plate that appears right in front of the player when ordering at the restaurant!
  const playerPlateGroup = new THREE.Group();
  playerPlateGroup.position.set(pTableX - 0.48, 0.92, pTableZ);
  const pPlate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.19, 0.04, 16)), cupMat);
  playerPlateGroup.add(pPlate);
  const pFoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f3224, roughness: 0.55 }));
  const pFood = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.16, 0.06, 12)), pFoodMat);
  pFood.position.y = 0.045;
  playerPlateGroup.add(pFood);
  playerPlateGroup.visible = false;
  group.add(playerPlateGroup);

  const restaurantSeat: BenchSeat = {
    id: "restaurant_player_seat",
    x: pTableX - 1.08,
    z: pTableZ,
    facingAngle: Math.PI / 2,
    seatY: 0.45,
  };

  boxColliders.push(
    { minX: rx - rW / 2 - 0.2, maxX: rx + rW / 2 + 0.2, minZ: rz - rD / 2 - 0.3, maxZ: rz - rD / 2 + 1.25 },
    { minX: rx - rW / 2 - 0.3, maxX: rx - rW / 2 + 0.3, minZ: rz - rD / 2, maxZ: rz + rD / 2 },
    { minX: rx + rW / 2 - 0.3, maxX: rx + rW / 2 + 0.3, minZ: rz - rD / 2, maxZ: rz + rD / 2 },
    { minX: rx - rW / 2, maxX: rx - 3.3, minZ: rz + rD / 2 - 0.2, maxZ: rz + rD / 2 + 0.25 },
    { minX: rx + 3.3, maxX: rx + rW / 2, minZ: rz + rD / 2 - 0.2, maxZ: rz + rD / 2 + 0.25 },
  );

  // =========================================================================
  // 6. STREETLIGHTS, PARK, EXPANDED FOREST & WOODEN BENCHES WITH SEATED PEOPLE
  // =========================================================================
  const buildStreetLight = (x: number, z: number) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 4.4, 8)), frameDarkMat);
    pole.position.set(x, 2.2, z);
    pole.castShadow = true;
    group.add(pole);
    const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 10)), warmLightMat);
    lamp.position.set(x, 4.45, z);
    group.add(lamp);
    circleColliders.push({ x, z, radius: 0.28 });
  };

  [-60, -45, -28, -17.5, -7, 4, 15, 28, 45, 60].forEach((lx) => buildStreetLight(lx, -2.5));
  [-56, -42, -20, -8, 4, 16, 28, 44, 58].forEach((lx) => buildStreetLight(lx, 5.7));

  const buildParkTree = (x: number, z: number, kind: "oak" | "pine", scale = 1.0) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(scale);

    // Tall sturdy bark trunk with slight organic root flare matching the screenshot!
    const rootFlare = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 0.55, 10)), trunkMat);
    rootFlare.position.y = 0.27;
    rootFlare.castShadow = true;
    rootFlare.receiveShadow = true;
    t.add(rootFlare);

    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.26, 2.8, 10)), trunkMat);
    trunk.position.y = 1.65;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    t.add(trunk);

    if (kind === "pine") {
      // Rich layered leafy Turkish cedar/pine cluster silhouette
      const c1 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.48, 2)), oakDeepMat);
      c1.scale.set(1.05, 0.95, 1.05);
      c1.position.y = 3.25;
      c1.castShadow = true;
      c1.receiveShadow = true;
      t.add(c1);
      const c2 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.18, 2)), pineMat);
      c2.scale.set(1.0, 1.05, 1.0);
      c2.position.set(0.12, 4.45, -0.08);
      c2.castShadow = true;
      t.add(c2);
      const c3 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.84, 1)), oakMat);
      c3.position.set(-0.65, 3.65, 0.45);
      c3.castShadow = true;
      t.add(c3);
      const c4 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.82, 1)), pineMat);
      c4.position.set(0.62, 3.7, -0.4);
      c4.castShadow = true;
      t.add(c4);
    } else {
      // Lush dense broad-leaf plaza tree with overlapping rounded foliage puffs!
      const puffs: Array<[number, number, number, number, THREE.Material]> = [
        [0, 3.85, 0, 1.45, oakDeepMat],
        [-0.78, 3.45, 0.45, 0.98, oakDeepMat],
        [0.82, 3.48, 0.25, 1.02, oakMat],
        [0.2, 3.55, -0.78, 1.0, oakDeepMat],
        [-0.42, 4.42, -0.25, 1.02, oakMat],
        [0.48, 4.35, 0.35, 0.94, oakMat],
        [0, 4.92, 0.05, 0.85, oakMat],
      ];
      puffs.forEach(([px, py, pz, rad, mat]) => {
        const lobe = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(rad, 1)), mat);
        lobe.position.set(px, py, pz);
        lobe.scale.set(1.04, 0.92, 1.02);
        lobe.castShadow = true;
        lobe.receiveShadow = true;
        t.add(lobe);
      });
    }
    group.add(t);
    circleColliders.push({ x, z, radius: 0.42 * scale });
  };

  // Rich street & forest trees (plaza tree framing right on the edge of the cobblestone square!)
  const treeCoords: Array<[number, number, "oak" | "pine", number]> = [
    [-10.2, 8.2, "oak", 1.12],
    [7.2, 8.2, "oak", 1.08],
    [-28, 12, "oak", 1.25],
    [-21, 14, "pine", 1.2],
    [-16.5, 17, "oak", 1.15],
    [-15, 23, "pine", 1.28],
    [-9.5, 25, "oak", 1.18],
    [-11, 14.5, "pine", 1.12],
    [-5.5, 27, "pine", 1.25],
    [4.5, 26.5, "oak", 1.2],
    [10, 24.5, "pine", 1.22],
    [15.5, 15.5, "pine", 1.18],
    [19.5, 21, "oak", 1.24],
    [25, 13.5, "pine", 1.2],
    [-29, -15, "pine", 1.3],
    [29, -14, "oak", 1.3],
    [-6, 13.5, "oak", 0.98],
    [6.5, 13.5, "pine", 1.05],
    [12.5, 11.0, "oak", 1.08],
    [-16.5, 9.5, "pine", 1.08],
  ];
  treeCoords.forEach(([tx, tz, kind, sc]) => buildParkTree(tx, tz, kind, sc));

  // Forest Bench builder (optional seated NPC right on the bench + open seat for player!)
  const addForestBench = (
    id: string,
    x: number,
    z: number,
    rotY: number,
    seatedSpec?: {
      tunic: string;
      scarf: string;
      hair: string;
      skin: string;
      build: "muscular" | "broad" | "regular" | "slim";
      holdsCoffee?: boolean;
      hasSunglasses?: boolean;
    },
  ) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = rotY;

    // Rich multi-slat walnut wooden seat & backrest with dark wrought-iron armrests & legs!
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.055, 0.14)), benchWoodMat);
      slat.position.set(0, 0.45, -0.17 + s * 0.17);
      slat.castShadow = true;
      slat.receiveShadow = true;
      bench.add(slat);
    }
    for (let s = 0; s < 3; s++) {
      const backSlat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.11, 0.05)), benchWoodMat);
      backSlat.position.set(0, 0.62 + s * 0.14, -0.25 - s * 0.025);
      backSlat.rotation.x = -0.18;
      backSlat.castShadow = true;
      bench.add(backSlat);
    }

    [-0.92, 0, 0.92].forEach((lx) => {
      const frontLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.46, 0.06)), frameDarkMat);
      frontLeg.position.set(lx, 0.23, 0.19);
      bench.add(frontLeg);
      const backLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.92, 0.06)), frameDarkMat);
      backLeg.position.set(lx, 0.46, -0.24);
      backLeg.rotation.x = -0.14;
      bench.add(backLeg);
      const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.46)), frameDarkMat);
      cross.position.set(lx, 0.22, -0.02);
      bench.add(cross);
      if (lx !== 0) {
        const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.045, 0.48)), frameDarkMat);
        arm.position.set(lx, 0.64, -0.01);
        bench.add(arm);
        const armPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.2, 0.045)), frameDarkMat);
        armPost.position.set(lx, 0.54, 0.2);
        bench.add(armPost);
      }
    });

    // Slim classic park lantern post next to the bench
    const bollard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.95, 8)), frameDarkMat);
    bollard.position.set(1.42, 0.47, 0.1);
    bench.add(bollard);
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), warmLightMat);
    bulb.position.set(1.42, 1.0, 0.1);
    bench.add(bulb);

    group.add(bench);
    circleColliders.push({ x, z, radius: 0.72 });

    // Seat position offset (world coords) for player sitting on the open right half of the bench
    const playerLocalX = seatedSpec ? 0.52 : 0;
    const wx = x + Math.cos(rotY) * playerLocalX;
    const wz = z - Math.sin(rotY) * playerLocalX;
    forestBenchSeats.push({
      id,
      x: wx,
      z: wz,
      facingAngle: rotY,
      seatY: 0.42,
    });

    if (seatedSpec) {
      const npcRig = buildHumanCharacter(
        {
          tunic: seatedSpec.tunic,
          scarf: seatedSpec.scarf,
          hair: seatedSpec.hair,
          satchel: "#333333",
          trousers: "#2d353c",
          skin: seatedSpec.skin,
        },
        textures.contactShadow,
        {
          build: seatedSpec.build,
          hairStyle: seatedSpec.hasSunglasses ? "hirt" : "normal",
          isSeated: true,
          holdsCoffee: seatedSpec.holdsCoffee,
          hasSunglasses: seatedSpec.hasSunglasses,
          hasBeard: true,
        },
      );
      const localX = -0.45;
      npcRig.root.position.set(x + Math.cos(rotY) * localX, 0.42, z - Math.sin(rotY) * localX);
      npcRig.root.rotation.y = rotY;
      group.add(npcRig.root);
      interiorRigs.push(npcRig);
    }
  };

  // 6 wooden forest benches with seated people relaxing & drinking coffee!
  addForestBench("bench_1", -11.5, 16.5, 0.2, {
    tunic: "#48634a",
    scarf: "#e6b655",
    hair: "#3d281c",
    skin: "#e8b48e",
    build: "broad",
    holdsCoffee: true,
  });
  addForestBench("bench_2", -4.8, 20.5, 0.45, {
    tunic: "#1f2428",
    scarf: "#d92b2b",
    hair: "#1c1512",
    skin: "#e0ab84",
    build: "muscular",
    hasSunglasses: true,
  });
  addForestBench("bench_3", 4.8, 20.5, -0.45, {
    tunic: "#2d5573",
    scarf: "#f2ece2",
    hair: "#7c7c7c",
    skin: "#ebc09b",
    build: "regular",
    holdsCoffee: true,
  });
  addForestBench("bench_4", 11.2, 16.8, -0.25, {
    tunic: "#733f4a",
    scarf: "#f2d6a2",
    hair: "#2e1f16",
    skin: "#e3af89",
    build: "slim",
  });
  addForestBench("bench_5", -1.6, 24.8, Math.PI, {
    tunic: "#3d4d59",
    scarf: "#c87a19",
    hair: "#241913",
    skin: "#ddb08c",
    build: "muscular",
    holdsCoffee: true,
  });
  addForestBench("bench_6", -7.25, 7.9, Math.PI); // Street-side open park bench!

  // =========================================================================
  // 7. BATI KEKO MAHALLESİ (x = -40.5 — Apartments, Basketball Hoop & Turf!)
  // =========================================================================
  const aptColors = ["#cbb799", "#8d9d8b", "#a45f4b", "#9ca7ac"];
  const buildApartment = (ax: number, az: number, hexColor: string, h: number, w = 7.4, d = 6.8) => {
    const floors = Math.max(2, Math.floor(h / 2.4));
    const facadeTex = trackTex(makeApartmentFacadeTexture(hexColor, "#ccc3b2", floors, 3));
    const sideMat = trackMat(new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.9 }));
    const frontMat = trackMat(new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.88 }));

    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h, d)),
      [sideMat, sideMat, roofDarkMat, roofDarkMat, frontMat, sideMat],
    );
    body.position.set(ax, h / 2, az);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Classic Turkish roof parapet cornice & slight overhang
    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.36, 0.28, d + 0.36)), stonePlinthMat);
    cornice.position.set(ax, h + 0.08, az);
    cornice.castShadow = true;
    group.add(cornice);

    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.1, 0.32, d - 0.1)), roofDarkMat);
    roof.position.set(ax, h + 0.24, az);
    group.add(roof);

    // Ground-floor striped fabric shop awning!
    const awning = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.6, 0.16, 1.3)),
      hexColor === "#a45f4b" ? greenAwningMat : redAwningMat,
    );
    awning.position.set(ax, 2.75, az + d / 2 + 0.56);
    awning.rotation.x = 0.28;
    awning.castShadow = true;
    group.add(awning);

    boxColliders.push({
      minX: ax - w / 2 - 0.2,
      maxX: ax + w / 2 + 0.2,
      minZ: az - d / 2 - 0.2,
      maxZ: az + d / 2 + 0.2,
    });
  };

  buildApartment(-58.5, -10.0, aptColors[0], 7.8);
  buildApartment(-49.5, -10.0, aptColors[1], 6.4);

  const westSignTex = trackTex(makeSignTexture("BATI MAH.", "KEKO EKİBİ · BASKET", "#2f2942", "#f2c94c", "#ffffff"));
  const westSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.6, 1.4)),
    trackMat(new THREE.MeshBasicMaterial({ map: westSignTex })),
  );
  westSign.position.set(-54.0, 5.4, -4.4);
  group.add(westSign);

  // Street basketball court pad & hoop in Batı Mahallesi (south of road)
  const court = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(11, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4b5861, roughness: 0.85 })),
  );
  court.rotation.x = -Math.PI / 2;
  court.position.set(-54.0, 0.03, 12.2);
  court.receiveShadow = true;
  group.add(court);

  const hoopPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 3.6, 8)), frameDarkMat);
  hoopPole.position.set(-54.0, 1.8, 15.8);
  group.add(hoopPole);
  const backboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 1.2, 0.1)), linenMat);
  backboard.position.set(-54.0, 3.4, 15.3);
  group.add(backboard);
  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.04, 8, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd9482b, roughness: 0.4 })),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(-54.0, 2.95, 14.95);
  group.add(rim);

  // =========================================================================
  // 8. DOĞU ÇARŞI & MEYDAN MAHALLESİ (x = +47.0 — Clear between Domino's & Napoliten!)
  // =========================================================================
  buildApartment(46.5, -10.2, aptColors[2], 7.4);

  const eastSignTex = trackTex(makeSignTexture("DOĞU MAH.", "MEYDAN & SÜS HAVUZU", "#1f4e56", "#f2d6a2", "#ffffff"));
  const eastSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.8, 1.4)),
    trackMat(new THREE.MeshBasicMaterial({ map: eastSignTex })),
  );
  eastSign.position.set(47.0, 5.4, -4.4);
  group.add(eastSign);

  // Kilit taşı plaza & stepped octagonal veined marble fountain (süs havuzu!) in Doğu Mahallesi
  const eastPlaza = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(7.6, 28)), eastPlazaMat);
  eastPlaza.rotation.x = -Math.PI / 2;
  eastPlaza.position.set(47.0, 0.032, 13.0);
  eastPlaza.receiveShadow = true;
  group.add(eastPlaza);

  const fBaseStep = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.65, 2.75, 0.2, 8)), marbleMat);
  fBaseStep.position.set(47.0, 0.1, 13.0);
  fBaseStep.receiveShadow = true;
  group.add(fBaseStep);

  const fWall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.28, 2.38, 0.56, 8, 1, false)), marbleMat);
  fWall.position.set(47.0, 0.44, 13.0);
  fWall.castShadow = true;
  fWall.receiveShadow = true;
  group.add(fWall);

  const fRimLip = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.14, 0.2, 8, 8)), marbleMat);
  fRimLip.rotation.x = Math.PI / 2;
  fRimLip.rotation.z = Math.PI / 8;
  fRimLip.position.set(47.0, 0.72, 13.0);
  fRimLip.castShadow = true;
  group.add(fRimLip);

  const fWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(1.98, 8)),
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0x3b6c7d, roughness: 0.08, metalness: 0.28, clearcoat: 1.0 })),
  );
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.set(47.0, 0.73, 13.0);
  group.add(fWater);

  const fSpire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 1.55, 8)), marbleMat);
  fSpire.position.set(47.0, 1.0, 13.0);
  fSpire.castShadow = true;
  group.add(fSpire);

  const fBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.24, 0.22, 8)), marbleMat);
  fBowl.position.set(47.0, 1.62, 13.0);
  group.add(fBowl);
  circleColliders.push({ x: 47.0, z: 13.0, radius: 2.55 });

  // Extra street benches in both new neighborhoods & Keko Crew hangout benches!
  addForestBench("bench_crew_center", -4.4, 7.9, 0);
  addForestBench("bench_crew_west", -53.95, 9.6, 0);
  addForestBench("bench_west", -48.5, 11.2, Math.PI / 2);
  addForestBench("bench_east", 42.2, 13.0, -Math.PI / 2);

  // --- Mount Expanded Districts (Domino's, Burger Evi, Napoliten, Firma Kurma Yeri, extra houses/trees/benches) ---
  const extra = buildExtraDistricts(textures);
  group.add(extra.group);
  boxColliders.push(...extra.boxColliders);
  circleColliders.push(...extra.circleColliders);
  forestBenchSeats.push(...extra.extraBenches);

  // --- Mount HUGE Southern Neighborhood ("BÜYÜK MAHALLE": x=-72..+72, z=40..114) ---
  const mega = buildMegaNeighborhood(textures, maxAnisotropy);
  group.add(mega.group);
  boxColliders.push(...mega.boxColliders);
  circleColliders.push(...mega.circleColliders);
  forestBenchSeats.push(...mega.benches);

  // --- Mount HUGE Walk-In Luxury Car Dealership ("OTO GALERİ" at x=43, z=31.5) ---
  const dealership = buildDealership(textures);
  group.add(dealership.group);
  boxColliders.push(...dealership.boxColliders);

  // Distant horizon skyline & lush leafy treeline surrounding ALL expanded neighborhoods!
  const treeCount = 160;
  const iTrunk = new THREE.InstancedMesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 3.6, 6)), trunkMat, treeCount);
  const iCrown = new THREE.InstancedMesh(trackGeo(new THREE.IcosahedronGeometry(2.5, 1)), oakDeepMat, treeCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2;
    const dist = 142 + ((i * 11.3) % 24);
    const tx = Math.cos(a) * dist;
    const tz = Math.sin(a) * dist;
    const sc = 0.95 + ((i * 17) % 45) / 100;
    dummy.position.set(tx, 1.8 * sc, tz);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    iTrunk.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 4.7 * sc, tz);
    dummy.scale.set(sc * 1.15, sc * 0.95, sc * 1.12);
    dummy.updateMatrix();
    iCrown.setMatrixAt(i, dummy.matrix);
  }
  iTrunk.instanceMatrix.needsUpdate = true;
  iCrown.instanceMatrix.needsUpdate = true;
  iTrunk.computeBoundingSphere();
  iCrown.computeBoundingSphere();
  group.add(iTrunk, iCrown);

  // Subtle distant Turkish apartment silhouette blocks behind the expanded north street!
  const bgSpecs: Array<[number, number, number, number, number, string]> = [
    [-62, -27, 9.5, 12.5, 8, "#cbb89c"],
    [-46, -26, 9, 13.5, 8, "#92a090"],
    [-32, -26, 9, 13, 8, "#cbb89c"],
    [-19, -27, 10, 11.5, 8.5, "#92a090"],
    [-7, -26, 9.5, 14.5, 8, "#a2624e"],
    [6, -27, 10, 12.8, 8.5, "#a6afb2"],
    [19, -26, 9, 13.5, 8, "#c9b394"],
    [33, -27, 10.5, 12, 8.5, "#986350"],
    [48, -26, 9.5, 13.2, 8, "#a6afb2"],
    [62, -27, 10, 12.0, 8.5, "#c9b394"],
  ];
  bgSpecs.forEach(([bx0, bz0, bw, bh, bd, col]) => {
    const fTex = trackTex(makeApartmentFacadeTexture(col, "#cfc7b7", Math.floor(bh / 2.6), 3));
    const sMat = trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.94 }));
    const fMat = trackMat(new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.92 }));
    const bgBldg = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw, bh, bd)),
      [sMat, sMat, roofDarkMat, roofDarkMat, fMat, sMat],
    );
    bgBldg.position.set(bx0, bh / 2, bz0);
    group.add(bgBldg);
    const bgCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw + 0.35, 0.35, bd + 0.35)), stonePlinthMat);
    bgCap.position.set(bx0, bh + 0.16, bz0);
    group.add(bgCap);
  });

  let shopFoundedFlag = false;
  let shopReadyCountVal = 0;

  const setPlayerDish = (visible: boolean, colorHex?: string) => {
    playerPlateGroup.visible = visible;
    if (colorHex) {
      pFoodMat.color.set(colorHex);
    }
  };

  const setShopStateForUpdate = (founded: boolean, readyCount: number) => {
    shopFoundedFlag = founded;
    shopReadyCountVal = readyCount;
  };

  const update = (elapsed: number, dt: number) => {
    barberPoleMesh.rotation.y += dt * 2.2;
    for (const rig of interiorRigs) {
      rig.updateAnimation({
        speedRatio: 0,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        playerY: 0,
        dt,
        elapsed,
      });
    }
    extra.update(elapsed, dt, shopFoundedFlag, shopReadyCountVal);
    mega.update(elapsed, dt);
    dealership.update(elapsed, dt);
  };

  const dispose = () => {
    dealership.dispose();
    mega.dispose();
    extra.dispose();
    interiorRigs.forEach((r) => r.dispose());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    localTextures.forEach((t) => t.dispose());
  };

  return {
    group,
    arenaRadius,
    boxColliders,
    circleColliders,
    houseZoneCenter: { x: hx, z: hz + hD / 2 + 2.2, radius: 4.0 },
    barberZoneCenter: { x: bx, z: bz + 1.8, radius: 4.5 },
    marketZoneCenter: { x: mx, z: mz + mD / 2 + 1.8, radius: 3.8 },
    cafeZoneCenter: { x: kx, z: kz + kD / 2 + 1.8, radius: 4.2 },
    restaurantZoneCenter: { x: rx - 1.5, z: rz + 1.5, radius: 5.2 },
    dominosZone: extra.dominosZone,
    burgerZone: extra.burgerZone,
    pizzaciZone: extra.pizzaciZone,
    firmPlotZone: extra.firmPlotZone,
    dealershipZone: dealership.zoneCenter,
    dealershipDeliverySpot: dealership.deliverySpot,
    restaurantSeat,
    setPlayerDish,
    foundPlayerShop: (name: string, type: ShopType) => {
      shopFoundedFlag = true;
      extra.foundPlayerShop(name, type);
    },
    setShopReadyCount: (count: number) => {
      shopReadyCountVal = count;
      extra.setReadyItemsCount(count);
    },
    setShopBaking: (active: boolean) => {
      extra.setBakingActive(active);
    },
    addShopFurniture: (itemId: string) => {
      extra.addShopFurniture(itemId);
    },
    setShopStateForUpdate,
    forestBenchSeats,
    update,
    dispose,
  };
}
