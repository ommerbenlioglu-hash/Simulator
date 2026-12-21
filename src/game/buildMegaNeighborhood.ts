import * as THREE from "three";
import { buildHumanCharacter, type HumanCharacterRig } from "./buildHumanCharacter";
import type { ProceduralTextureSet } from "./proceduralTextures";
import type { BenchSeat, BoxCollider, CircleCollider } from "./buildNeighborhoodWorld";

export interface MegaNeighborhoodHandle {
  group: THREE.Group;
  boxColliders: BoxCollider[];
  circleColliders: CircleCollider[];
  benches: BenchSeat[];
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

function makeFacadeTex(baseHex: string, trimHex: string, floors: number, cols = 4): THREE.CanvasTexture {
  const w = 384;
  const h = 384;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical weathered Turkish plaster patina + stone subasman base
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0, "rgba(30,26,22,0.22)");
  vGrad.addColorStop(0.2, "rgba(255,250,240,0.06)");
  vGrad.addColorStop(0.84, "rgba(0,0,0,0.06)");
  vGrad.addColorStop(1, "rgba(28,24,20,0.28)");
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  const groundH = Math.round(h / (floors + 0.35));
  const upperBandH = (h - groundH) / Math.max(1, floors - 1);

  // Ground stone base band & cornice
  ctx.fillStyle = "#9c9486";
  ctx.fillRect(0, h - 18, w, 18);
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, h - groundH - 6, w, 8);
  ctx.fillStyle = "rgba(30,24,20,0.16)";
  ctx.fillRect(0, h - groundH, w, groundH);

  // Ground-floor storefronts with warm interior glow & timber mullions
  const cellW = w / cols;
  for (let c = 0; c < cols; c++) {
    const wx = c * cellW + cellW * 0.12;
    const ww = cellW * 0.76;
    const wy = h - groundH + 14;
    const wh = groundH - 22;
    ctx.fillStyle = "#2b241d";
    ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
    const gl = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    gl.addColorStop(0, "#4c5c66");
    gl.addColorStop(0.45, c === 1 ? "#6e5235" : "#38464f");
    gl.addColorStop(1, "#252b30");
    ctx.fillStyle = gl;
    ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = "rgba(255,222,150,0.2)";
    ctx.fillRect(wx + 4, wy + 5, ww - 8, wh * 0.38);
    // Mullion divider
    ctx.fillStyle = "#2b241d";
    ctx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
  }

  // Upper residential windows with deep frames, curtains, reflection diagonal, and projecting sills
  for (let f = 1; f < floors; f++) {
    const rowTop = h - groundH - f * upperBandH;
    ctx.fillStyle = "rgba(32,28,24,0.2)";
    ctx.fillRect(0, rowTop + 2, w, 4);
    for (let c = 0; c < cols; c++) {
      const ww = cellW * 0.52;
      const wh = upperBandH * 0.58;
      const wx = c * cellW + (cellW - ww) * 0.5;
      const wy = rowTop + upperBandH * 0.22;

      ctx.fillStyle = trimHex;
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      ctx.fillStyle = "#2b2824";
      ctx.fillRect(wx, wy, ww, wh);

      const glassGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      glassGrad.addColorStop(0, (f + c) % 3 === 0 ? "#5a7282" : "#42515c");
      glassGrad.addColorStop(0.55, "#2b363e");
      glassGrad.addColorStop(1, (f + c) % 4 === 1 ? "#7d6242" : "#1f272d");
      ctx.fillStyle = glassGrad;
      ctx.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);

      // Soft cream curtain drape on side
      if ((f + c) % 2 === 0) {
        ctx.fillStyle = "rgba(240,232,216,0.34)";
        ctx.fillRect(wx + 4, wy + 4, (ww - 8) * 0.28, wh - 8);
      }
      // Subtle specular streak
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(wx + 6, wy + 6, 4, wh - 14);
      // White PVC frame cross
      ctx.fillStyle = "#dcd5c8";
      ctx.fillRect(wx + ww * 0.5 - 1.5, wy + 2, 3, wh - 4);
      ctx.fillRect(wx + 2, wy + wh * 0.46, ww - 4, 2.5);
      // Projecting marble sill
      ctx.fillStyle = "#d6cec0";
      ctx.fillRect(wx - 6, wy + wh + 2, ww + 12, 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRoofTileTex(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#964631";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = "rgba(42,16,10,0.3)";
    ctx.fillRect(0, y, 256, 4);
    for (let x = 0; x < 256; x += 28) {
      const off = (y / 24) % 2 === 0 ? 0 : 14;
      ctx.fillStyle = (x + y) % 56 === 0 ? "#a9523b" : "#873c2a";
      ctx.fillRect((x + off) % 256, y + 4, 24, 18);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignTex(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  textHex = "#ffffff",
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 108;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 384, 108);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 7;
  ctx.strokeRect(6, 6, 372, 96);
  ctx.fillStyle = textHex;
  ctx.font = "800 42px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 192, subtitle ? 42 : 56);
  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = "700 17px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(subtitle, 192, 82);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeStripedAwningTex(hexA: string, hexB = "#efe9dd"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  const stripes = 12;
  const sw = 192 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? hexA : hexB;
    ctx.fillRect(i * sw, 0, sw, 96);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeAsphaltTex(maxAnisotropy: number, repeatX: number, repeatY = 1): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#3c4043";
  ctx.fillRect(0, 0, 384, 192);
  for (let i = 0; i < 900; i++) {
    const px = (i * 97) % 384;
    const py = (i * 53) % 192;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.08)";
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.fillStyle = "#ece6d6";
  for (let x = 16; x < 384; x += 96) {
    ctx.fillRect(x, 91, 48, 8);
  }
  ctx.fillStyle = "rgba(235,230,220,0.6)";
  ctx.fillRect(0, 8, 384, 4);
  ctx.fillRect(0, 180, 384, 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Huge Southern Turkish Urban Neighborhood ("BÜYÜK MAHALLE"):
 * Optimized with cached facade textures & shared geometries for silky-smooth FPS!
 * Features realistic pitched terracotta roofs, brick chimneys, satellite dishes,
 * split AC units, open iron balcony railings, storefront windows, grand meydan,
 * Halı Saha, Çocuk Parkı & realistic parked cars.
 */
export function buildMegaNeighborhood(
  textures: ProceduralTextureSet,
  maxAnisotropy: number,
): MegaNeighborhoodHandle {
  const group = new THREE.Group();
  group.name = "MegaNeighborhood";

  const boxColliders: BoxCollider[] = [];
  const circleColliders: CircleCollider[] = [];
  const benches: BenchSeat[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const localTextures: THREE.Texture[] = [];
  const rigs: HumanCharacterRig[] = [];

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

  // Cached facade/side materials to avoid 18 duplicate GPU textures!
  const facadeMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const sideMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getSideMat = (hex: string) => {
    let m = sideMatCache.get(hex);
    if (!m) {
      m = trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9 }));
      sideMatCache.set(hex, m);
    }
    return m;
  };
  const getFacadeMat = (hex: string, floors: number, cols: number) => {
    const key = `${hex}_${floors}_${cols}`;
    let m = facadeMatCache.get(key);
    if (!m) {
      m = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeFacadeTex(hex, "#d5cdc0", floors, cols)), roughness: 0.86 }));
      facadeMatCache.set(key, m);
    }
    return m;
  };

  // Shared materials
  const kilitColor = trackTex(textures.kilitPlaza.clone());
  kilitColor.needsUpdate = true;
  kilitColor.repeat.set(24, 18);
  const plazaBlockMat = trackMat(new THREE.MeshStandardMaterial({ map: kilitColor, roughness: 0.9 }));

  const meydanColor = trackTex(textures.kilitPlaza.clone());
  meydanColor.needsUpdate = true;
  meydanColor.repeat.set(8, 8);
  const meydanMat = trackMat(new THREE.MeshStandardMaterial({ map: meydanColor, roughness: 0.86 }));

  const curbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa49e94, roughness: 0.9 }));
  const stonePlinthMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbdb4a3, roughness: 0.9 }));
  const roofTileMat = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeRoofTileTex()), roughness: 0.78 }));
  const roofDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4042, roughness: 0.84 }));
  const brickMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f4d3b, roughness: 0.9 }));
  const balcSlabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.85 }));
  const acWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.55 }));
  const dishMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdeddd8, roughness: 0.45, metalness: 0.25 }));
  const marbleMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.veinedMarble, roughness: 0.3 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodGrain, color: 0x945d3a, roughness: 0.8 }));
  const metalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x202428, roughness: 0.5, metalness: 0.72 }));
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.9 }));
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.25, metalness: 0.8 }));
  const headMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffeaa0, emissiveIntensity: 0.5, roughness: 0.16 }));
  const tailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc91c22, emissive: 0x99121a, emissiveIntensity: 0.45, roughness: 0.18 }));
  const carGlassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a2835, roughness: 0.08, metalness: 0.75, envMapIntensity: 1.4 }));
  const warmLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffd584, emissiveIntensity: 0.85, roughness: 0.25 }));
  const flowerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc93b32, roughness: 0.85 }));
  const awningRedMat = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeStripedAwningTex("#9e2b2b")), roughness: 0.78 }));
  const awningGreenMat = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeStripedAwningTex("#1d6b45")), roughness: 0.78 }));
  const awningBlueMat = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeStripedAwningTex("#1d456b")), roughness: 0.78 }));
  const awningBrownMat = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeStripedAwningTex("#6e4122")), roughness: 0.78 }));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.treeBark, roughness: 0.94 }));
  const leafLightMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.leafCanopy, color: 0xc4db98, roughness: 0.88 }));
  const leafDeepMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.leafCanopy, color: 0x8ea86c, roughness: 0.92 }));

  // Shared reusable geometries (MASSIVE draw/memory savings!)
  const balcSlabGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.14, 0.92));
  const railTopGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.06, 0.06));
  const spindleGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.66, 0.04));
  const acBoxGeo = trackGeo(new THREE.BoxGeometry(0.66, 0.44, 0.3));
  const acFanGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 10));
  const chimneyGeo = trackGeo(new THREE.BoxGeometry(0.76, 1.35, 0.76));
  const dishGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.1, 0.12, 10));
  const planterGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.18, 0.24));
  const sconceGeo = trackGeo(new THREE.SphereGeometry(0.12, 8, 8));
  const treeTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.3, 3.0, 7));
  const treeC1Geo = trackGeo(new THREE.IcosahedronGeometry(1.5, 1));
  const treeC2Geo = trackGeo(new THREE.IcosahedronGeometry(1.12, 1));
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 7));
  const lampBulbGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 8));
  const benchSlatGeo = trackGeo(new THREE.BoxGeometry(2.15, 0.055, 0.14));
  const benchBackGeo = trackGeo(new THREE.BoxGeometry(2.15, 0.11, 0.05));
  const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.46, 0.46));

  // Realistic shared parked sedan geometries
  const pCarLowerGeo = trackGeo(new THREE.BoxGeometry(4.24, 0.56, 1.78));
  const pCarHoodGeo = trackGeo(new THREE.BoxGeometry(1.25, 0.08, 1.72));
  const pCarCabinGeo = trackGeo(new THREE.BoxGeometry(2.05, 0.52, 1.56));
  const pCarGlassGeo = trackGeo(new THREE.BoxGeometry(2.14, 0.38, 1.5));
  const pCarBumperGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.22, 1.84));
  const pCarLightGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.16, 0.36));
  const pCarMirrorGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.22));
  const pCarWheelGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12));
  const pCarRimGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 10));

  // =========================================================================
  // 1. ROAD GRID & KİLİT TAŞI SIDEWALKS
  // =========================================================================
  const roadHorizMat = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeAsphaltTex(maxAnisotropy, 14)), roughness: 0.9 }));
  const roadVertMat = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeAsphaltTex(maxAnisotropy, 10)), roughness: 0.9 }));

  const mainVertRoad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(86, 8.2)), roadVertMat);
  mainVertRoad.rotation.x = -Math.PI / 2;
  mainVertRoad.rotation.z = Math.PI / 2;
  mainVertRoad.position.set(0, 0.026, 70);
  mainVertRoad.receiveShadow = true;
  group.add(mainVertRoad);

  const ave1 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(144, 7.6)), roadHorizMat);
  ave1.rotation.x = -Math.PI / 2;
  ave1.position.set(0, 0.028, 58);
  ave1.receiveShadow = true;
  group.add(ave1);

  const ave2 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 7.6)), roadHorizMat);
  ave2.rotation.x = -Math.PI / 2;
  ave2.position.set(0, 0.028, 92);
  ave2.receiveShadow = true;
  group.add(ave2);

  [-65, 65].forEach((sx) => {
    const ringStreet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(46, 6.8)), roadVertMat);
    ringStreet.rotation.x = -Math.PI / 2;
    ringStreet.rotation.z = Math.PI / 2;
    ringStreet.position.set(sx, 0.027, 75);
    ringStreet.receiveShadow = true;
    group.add(ringStreet);
  });

  const addBlockPad = (x: number, z: number, w: number, d: number) => {
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.08, d)), plazaBlockMat);
    pad.position.set(x, 0.03, z);
    pad.receiveShadow = true;
    group.add(pad);
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.35, 0.1, d + 0.35)), curbMat);
    curb.position.set(x, 0.015, z);
    group.add(curb);
  };

  addBlockPad(-34, 48.2, 56, 12.2);
  addBlockPad(34, 48.2, 56, 12.2);
  addBlockPad(-34, 75, 56, 26.2);
  addBlockPad(34, 75, 56, 26.2);
  addBlockPad(0, 105.5, 118, 17.5);

  // =========================================================================
  // 2. GRAND CENTRAL MEYDAN & OCTAGONAL FOUNTAIN (x = 0, z = 75)
  // =========================================================================
  const meydan = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(13.2, 28)), meydanMat);
  meydan.rotation.x = -Math.PI / 2;
  meydan.position.set(0, 0.038, 75);
  meydan.receiveShadow = true;
  group.add(meydan);

  const fBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 4.0, 0.28, 8)), marbleMat);
  fBase.position.set(0, 0.14, 75);
  fBase.receiveShadow = true;
  group.add(fBase);
  const fWall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.35, 0.72, 8)), marbleMat);
  fWall.position.set(0, 0.56, 75);
  fWall.castShadow = true;
  group.add(fWall);
  const fWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.85, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6d82, roughness: 0.08, metalness: 0.55, envMapIntensity: 1.5 })),
  );
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.set(0, 0.94, 75);
  group.add(fWater);
  const fSpire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.44, 2.2, 8)), marbleMat);
  fSpire.position.set(0, 1.35, 75);
  group.add(fSpire);
  const fBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.92, 0.34, 0.28, 8)), marbleMat);
  fBowl.position.set(0, 2.35, 75);
  group.add(fBowl);
  circleColliders.push({ x: 0, z: 75, radius: 3.7 });

  // Entrance Arch Banner
  const archTex = trackTex(makeSignTex("BÜYÜK MAHALLE", "MEYDAN · HALI SAHA · PARK", "#1e3a34", "#f2c94c"));
  const archSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(8.8, 2.1)),
    trackMat(new THREE.MeshBasicMaterial({ map: archTex, side: THREE.DoubleSide })),
  );
  archSign.position.set(0, 6.2, 54.0);
  group.add(archSign);
  [-4.6, 4.6].forEach((px) => {
    const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 6.4, 8)), metalMat);
    pillar.position.set(px, 3.2, 54.0);
    group.add(pillar);
    circleColliders.push({ x: px, z: 54.0, radius: 0.36 });
  });

  // =========================================================================
  // 3. 18 REALISTIC TURKISH APARTMENT BLOCKS (Pitched Roofs, Chimneys, Balconies, AC!)
  // =========================================================================
  const aptPalette = ["#ccb697", "#8f9e8d", "#a6624d", "#9aa6ac", "#d4c3aa", "#b88a68", "#7e8e94"];
  const awnings = [awningRedMat, awningGreenMat, awningBlueMat, awningBrownMat];

  const buildApt = (
    ax: number,
    az: number,
    w: number,
    h: number,
    d: number,
    colorHex: string,
    facingRotY: number,
    awningIdx: number,
    shopSign?: { title: string; sub: string; bg: string; accent: string },
  ) => {
    const grp = new THREE.Group();
    grp.position.set(ax, 0, az);
    grp.rotation.y = facingRotY;

    const floors = Math.max(3, Math.floor(h / 2.6));
    const cols = Math.max(3, Math.round(w / 3.0));
    const sMat = getSideMat(colorHex);
    const fMat = getFacadeMat(colorHex, floors, cols);

    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h, d)),
      [sMat, sMat, roofDarkMat, roofDarkMat, fMat, sMat],
    );
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    // Stone base subasman trim + upper eaves cornice
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.18, 0.42, d + 0.18)), stonePlinthMat);
    plinth.position.y = 0.21;
    grp.add(plinth);
    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.48, 0.26, d + 0.48)), stonePlinthMat);
    cornice.position.y = h + 0.06;
    grp.add(cornice);

    // Realistic pitched terracotta tiled roof + brick chimney + satellite dish!
    const roofPeak = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 2.15, 4)),
      roofTileMat,
    );
    roofPeak.rotation.y = Math.PI / 4;
    roofPeak.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roofPeak.position.y = h + 1.22;
    grp.add(roofPeak);

    const chimney = new THREE.Mesh(chimneyGeo, brickMat);
    chimney.position.set(w * 0.24, h + 1.65, -d * 0.18);
    grp.add(chimney);

    const dish = new THREE.Mesh(dishGeo, dishMat);
    dish.position.set(-w * 0.28, h + 0.95, d * 0.15);
    dish.rotation.x = 0.65;
    dish.rotation.z = 0.35;
    grp.add(dish);

    // Striped shop awning + warm exterior entrance wall sconces
    const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.9, 0.14, 1.45)), awnings[awningIdx % awnings.length]);
    awning.position.set(0, 2.88, d / 2 + 0.66);
    awning.rotation.x = 0.26;
    grp.add(awning);

    [-w * 0.38, w * 0.38].forEach((lx) => {
      const sconce = new THREE.Mesh(sconceGeo, warmLightMat);
      sconce.position.set(lx, 2.48, d / 2 + 0.14);
      grp.add(sconce);
    });

    // Open wrought-iron Turkish balconies with vertical spindles, flower boxes & AC units!
    const balcLevels = Math.min(floors - 1, 3);
    for (let fl = 1; fl <= balcLevels; fl++) {
      const by = fl * 2.65 + 0.68;
      if (by > h - 1.1) continue;
      const sideShift = (fl % 2 === 0 ? -1 : 1) * (w * 0.16);
      const balc = new THREE.Mesh(balcSlabGeo, balcSlabMat);
      balc.position.set(sideShift, by, d / 2 + 0.44);
      grp.add(balc);
      const railTop = new THREE.Mesh(railTopGeo, metalMat);
      railTop.position.set(sideShift, by + 0.68, d / 2 + 0.86);
      grp.add(railTop);
      for (let rx = -1.2; rx <= 1.21; rx += 0.48) {
        const sp = new THREE.Mesh(spindleGeo, metalMat);
        sp.position.set(sideShift + rx, by + 0.36, d / 2 + 0.86);
        grp.add(sp);
      }
      if (fl === 1) {
        const planter = new THREE.Mesh(planterGeo, flowerMat);
        planter.position.set(sideShift, by + 0.72, d / 2 + 0.82);
        grp.add(planter);
      }
      // Split-unit AC outdoor box on opposite side
      if (fl === 2) {
        const ac = new THREE.Mesh(acBoxGeo, acWhiteMat);
        ac.position.set(-sideShift, by + 0.35, d / 2 + 0.16);
        grp.add(ac);
        const fan = new THREE.Mesh(acFanGeo, metalMat);
        fan.rotation.x = Math.PI / 2;
        fan.position.set(-sideShift - 0.1, by + 0.35, d / 2 + 0.32);
        grp.add(fan);
      }
    }

    if (shopSign) {
      const sTex = trackTex(makeSignTex(shopSign.title, shopSign.sub, shopSign.bg, shopSign.accent));
      const sign = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(Math.min(w - 1.2, 5.2), 1.3)),
        trackMat(new THREE.MeshBasicMaterial({ map: sTex })),
      );
      sign.position.set(0, 3.85, d / 2 + 0.15);
      grp.add(sign);
    }

    group.add(grp);

    const rot90 = Math.abs(Math.sin(facingRotY)) > 0.7;
    const hw = (rot90 ? d : w) / 2 + 0.25;
    const hd = (rot90 ? w : d) / 2 + 0.25;
    boxColliders.push({ minX: ax - hw, maxX: ax + hw, minZ: az - hd, maxZ: az + hd });
  };

  // NW Block
  buildApt(-54, 48.2, 9.6, 10.5, 8.2, aptPalette[0], 0, 0);
  buildApt(-42, 48.2, 10.0, 12.2, 8.2, aptPalette[1], 0, 1, { title: "ECZANE", sub: "NÖBETÇİ · 7/24", bg: "#b8292f", accent: "#ffffff" });
  buildApt(-29, 48.2, 9.8, 9.4, 8.2, aptPalette[2], 0, 2, { title: "EKMEK FIRINI", sub: "TAZE PİDE · SİMİT", bg: "#6b3820", accent: "#f2c94c" });
  buildApt(-17, 48.2, 9.2, 13.0, 8.2, aptPalette[3], 0, 3);

  // NE Block
  buildApt(17, 48.2, 9.6, 11.4, 8.2, aptPalette[4], 0, 1, { title: "MAHALLE BÜFE", sub: "İÇECEK · ATIŞTIRMALIK", bg: "#175e3c", accent: "#f2c94c" });
  buildApt(29, 48.2, 9.8, 9.8, 8.2, aptPalette[5], 0, 0, { title: "KIRAATHANE", sub: "ÇAY · TAVLA · SOHBET", bg: "#4a2e1a", accent: "#e6b655" });
  buildApt(42, 48.2, 10.2, 12.8, 8.2, aptPalette[6], 0, 2, { title: "OTO TAMİR", sub: "BMW · MERCEDES · TOFAŞ", bg: "#26323a", accent: "#f2c94c" });
  buildApt(54, 48.2, 9.6, 10.8, 8.2, aptPalette[0], 0, 3);

  // SW / SE mid blocks
  buildApt(-54, 66.8, 9.8, 11.5, 8.0, aptPalette[2], Math.PI, 0);
  buildApt(-16, 66.8, 9.8, 10.2, 8.0, aptPalette[1], Math.PI, 2);
  buildApt(16, 66.8, 9.8, 12.0, 8.0, aptPalette[3], Math.PI, 3);
  buildApt(54, 66.8, 9.8, 10.6, 8.0, aptPalette[5], Math.PI, 1);

  // Far South Grand Avenue Row
  buildApt(-48, 104.5, 11.5, 13.5, 8.8, aptPalette[6], Math.PI, 2);
  buildApt(-33, 104.5, 11.0, 10.8, 8.8, aptPalette[0], Math.PI, 0, { title: "MANAV", sub: "TAZE MEYVE SEBZE", bg: "#1e6e3e", accent: "#f2d6a2" });
  buildApt(-18, 104.5, 10.8, 14.0, 8.8, aptPalette[4], Math.PI, 3);
  buildApt(18, 104.5, 10.8, 12.4, 8.8, aptPalette[2], Math.PI, 1, { title: "ÇORBACI", sub: "24 SAAT AÇIK", bg: "#7a1f1f", accent: "#f2c94c" });
  buildApt(33, 104.5, 11.2, 11.2, 8.8, aptPalette[1], Math.PI, 0);
  buildApt(48, 104.5, 11.5, 13.0, 8.8, aptPalette[5], Math.PI, 2);

  // =========================================================================
  // 4. HALI SAHA FOOTBALL PITCH (x = -35, z = 78.5)
  // =========================================================================
  const px = -35;
  const pz = 78.5;
  const pW = 24;
  const pD = 14.5;
  const turfMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8c48, roughness: 0.92 }));
  const lineMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4f4f0 }));
  const pitch = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(pW, pD)), turfMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(px, 0.08, pz);
  pitch.receiveShadow = true;
  group.add(pitch);

  const midLine = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.22, pD - 0.6)), lineMat);
  midLine.rotation.x = -Math.PI / 2;
  midLine.position.set(px, 0.09, pz);
  group.add(midLine);
  const midCircle = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.1, 2.3, 24)), lineMat);
  midCircle.rotation.x = -Math.PI / 2;
  midCircle.position.set(px, 0.09, pz);
  group.add(midCircle);

  const whiteMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.4, metalness: 0.5 }));
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 7));
  const barGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.9, 7));
  const floodPoleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 7.6, 7));
  const floodBulbGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.35, 0.45));
  [-1, 1].forEach((side) => {
    const gx = px + side * (pW / 2 - 0.35);
    [-1.9, 1.9].forEach((gz) => {
      const post = new THREE.Mesh(postGeo, whiteMetalMat);
      post.position.set(gx, 1.15, pz + gz);
      group.add(post);
    });
    const bar = new THREE.Mesh(barGeo, whiteMetalMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(gx, 2.22, pz);
    group.add(bar);
    [-pD / 2, pD / 2].forEach((sz) => {
      const fPole = new THREE.Mesh(floodPoleGeo, metalMat);
      fPole.position.set(px + side * (pW / 2), 3.8, pz + sz);
      group.add(fPole);
      const bulb = new THREE.Mesh(floodBulbGeo, warmLightMat);
      bulb.position.set(px + side * (pW / 2), 7.6, pz + sz);
      group.add(bulb);
    });
  });

  [-pD / 2, pD / 2].forEach((sz) => {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pW, 0.1, 0.1)), whiteMetalMat);
    rail.position.set(px, 1.35, pz + sz);
    group.add(rail);
  });

  // =========================================================================
  // 5. ÇOCUK PARKI PLAYGROUND (x = +35, z = 78.5)
  // =========================================================================
  const kx = 35;
  const kz = 78.5;
  const parkPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22, 0.08, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xcfa978, roughness: 0.94 })),
  );
  parkPad.position.set(kx, 0.06, kz);
  parkPad.receiveShadow = true;
  group.add(parkPad);

  const slideTower = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.4, 2.4, 2.4)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x2673a8, roughness: 0.5 })),
  );
  slideTower.position.set(kx - 4.2, 1.25, kz);
  slideTower.castShadow = true;
  group.add(slideTower);
  const slideRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.1, 1.3, 4)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd93838, roughness: 0.5 })),
  );
  slideRoof.rotation.y = Math.PI / 4;
  slideRoof.position.set(kx - 4.2, 3.1, kz);
  group.add(slideRoof);
  const slideChute = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.6, 0.16, 1.2)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf2bf24, roughness: 0.35 })),
  );
  slideChute.position.set(kx - 1.7, 1.2, kz);
  slideChute.rotation.z = -0.52;
  group.add(slideChute);

  const swingBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 5.2, 7)), metalMat);
  swingBar.rotation.z = Math.PI / 2;
  swingBar.position.set(kx + 4.4, 2.75, kz);
  group.add(swingBar);
  [-2.5, 2.5].forEach((ox) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 7)), metalMat);
    leg.position.set(kx + 4.4 + ox, 1.4, kz);
    group.add(leg);
  });

  // =========================================================================
  // 6. STREET TREES, STREETLIGHTS, BENCHES & TEA DRINKER (Shared Geos!)
  // =========================================================================
  const addTree = (tx: number, tz: number, sc = 1.0) => {
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    t.scale.setScalar(sc);
    const trunk = new THREE.Mesh(treeTrunkGeo, trunkMat);
    trunk.position.y = 1.5;
    t.add(trunk);
    const c1 = new THREE.Mesh(treeC1Geo, leafDeepMat);
    c1.position.y = 3.7;
    c1.castShadow = true;
    t.add(c1);
    const c2 = new THREE.Mesh(treeC2Geo, leafLightMat);
    c2.position.set(0.45, 4.5, 0.25);
    t.add(c2);
    group.add(t);
    circleColliders.push({ x: tx, z: tz, radius: 0.44 * sc });
  };

  const treeSpots: Array<[number, number, number]> = [
    [-9.5, 65.5, 1.2], [9.5, 65.5, 1.18], [-9.5, 84.5, 1.22], [9.5, 84.5, 1.2],
    [-22, 53.5, 1.05], [-46, 53.5, 1.08], [22, 53.5, 1.06], [46, 53.5, 1.08],
    [-22, 86.8, 1.1], [-48, 86.8, 1.15], [22, 86.8, 1.12], [48, 86.8, 1.15],
    [-58, 97.5, 1.25], [-40, 97.5, 1.15], [-24, 97.5, 1.1], [24, 97.5, 1.1], [40, 97.5, 1.18], [58, 97.5, 1.25],
    [-70, 52, 1.3], [-70, 74, 1.28], [-70, 96, 1.3], [70, 52, 1.3], [70, 74, 1.28], [70, 96, 1.3],
    [-12, 42, 1.15], [12, 42, 1.15], [-30, 42, 1.22], [30, 42, 1.22],
  ];
  treeSpots.forEach(([x, z, s]) => addTree(x, z, s));

  const addLamp = (lx: number, lz: number) => {
    const p = new THREE.Mesh(lampPoleGeo, metalMat);
    p.position.set(lx, 2.3, lz);
    group.add(p);
    const bulb = new THREE.Mesh(lampBulbGeo, warmLightMat);
    bulb.position.set(lx, 4.65, lz);
    group.add(bulb);
    circleColliders.push({ x: lx, z: lz, radius: 0.25 });
  };
  [-52, -32, -14, 14, 32, 52].forEach((lx) => {
    addLamp(lx, 54.0);
    addLamp(lx, 62.0);
    addLamp(lx, 88.2);
  });
  [40, 52, 68, 82, 98].forEach((lz) => {
    addLamp(-4.5, lz);
    addLamp(4.5, lz);
  });

  const addBench = (id: string, bx: number, bz: number, rotY: number) => {
    const b = new THREE.Group();
    b.position.set(bx, 0, bz);
    b.rotation.y = rotY;
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(benchSlatGeo, woodMat);
      slat.position.set(0, 0.45, -0.17 + s * 0.17);
      b.add(slat);
      const back = new THREE.Mesh(benchBackGeo, woodMat);
      back.position.set(0, 0.62 + s * 0.14, -0.25 - s * 0.025);
      back.rotation.x = -0.18;
      b.add(back);
    }
    [-0.92, 0.92].forEach((lx) => {
      const leg = new THREE.Mesh(benchLegGeo, metalMat);
      leg.position.set(lx, 0.23, 0);
      b.add(leg);
    });
    group.add(b);
    circleColliders.push({ x: bx, z: bz, radius: 0.72 });
    benches.push({ id, x: bx, z: bz, facingAngle: rotY, seatY: 0.42 });
  };

  addBench("mega_bench_1", -7.8, 70.2, 0.75);
  addBench("mega_bench_2", 7.8, 70.2, -0.75);
  addBench("mega_bench_3", -7.8, 79.8, 2.35);
  addBench("mega_bench_4", 7.8, 79.8, -2.35);
  addBench("mega_bench_pitch", -22.2, 74.0, -Math.PI / 2);
  addBench("mega_bench_park", 24.0, 74.0, Math.PI / 2);

  // Friendly seated tea drinker outside Kıraathane
  const teaTable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.07, 12)), marbleMat);
  teaTable.position.set(29, 0.84, 53.6);
  group.add(teaTable);
  const teaLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.22, 0.76, 8)), metalMat);
  teaLeg.position.set(29, 0.42, 53.6);
  group.add(teaLeg);
  const uncle = buildHumanCharacter(
    { tunic: "#5c4a38", scarf: "#e6b655", hair: "#7e7e7e", satchel: "#333", trousers: "#2b3036", skin: "#e3b28d" },
    textures.contactShadow,
    { build: "broad", hairStyle: "normal", hasBeard: true, isSeated: true, holdsCoffee: true },
  );
  uncle.root.position.set(28.1, 0.42, 53.6);
  uncle.root.rotation.y = Math.PI / 2;
  group.add(uncle.root);
  rigs.push(uncle);

  // =========================================================================
  // 7. REALISTIC PARKED NEIGHBORHOOD CARS (Curbside clear of lanes!)
  // =========================================================================
  const addParkedCar = (cx: number, cz: number, colorHex: number, rotY: number) => {
    const c = new THREE.Group();
    c.position.set(cx, 0.03, cz);
    c.rotation.y = rotY;
    const pMat = trackMat(
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.16, metalness: 0.65, envMapIntensity: 1.45 }),
    );
    const body = new THREE.Mesh(pCarLowerGeo, pMat);
    body.position.y = 0.62;
    body.castShadow = true;
    c.add(body);
    const hood = new THREE.Mesh(pCarHoodGeo, pMat);
    hood.position.set(1.38, 0.92, 0);
    hood.rotation.z = -0.04;
    c.add(hood);
    const cab = new THREE.Mesh(pCarCabinGeo, pMat);
    cab.position.set(-0.2, 1.18, 0);
    c.add(cab);
    const glass = new THREE.Mesh(pCarGlassGeo, carGlassMat);
    glass.position.set(-0.2, 1.18, 0);
    c.add(glass);
    const bumperF = new THREE.Mesh(pCarBumperGeo, metalMat);
    bumperF.position.set(2.18, 0.4, 0);
    c.add(bumperF);
    const bumperR = new THREE.Mesh(pCarBumperGeo, metalMat);
    bumperR.position.set(-2.18, 0.4, 0);
    c.add(bumperR);
    [-0.58, 0.58].forEach((lz) => {
      const hl = new THREE.Mesh(pCarLightGeo, headMat);
      hl.position.set(2.13, 0.72, lz);
      c.add(hl);
      const tl = new THREE.Mesh(pCarLightGeo, tailMat);
      tl.position.set(-2.13, 0.74, lz);
      c.add(tl);
    });
    [-0.98, 0.98].forEach((mz) => {
      const mir = new THREE.Mesh(pCarMirrorGeo, pMat);
      mir.position.set(0.45, 0.96, mz);
      c.add(mir);
    });
    [
      [1.28, 0.88], [1.28, -0.88], [-1.28, 0.88], [-1.28, -0.88],
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(pCarWheelGeo, tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.34, wz);
      c.add(wheel);
      const rim = new THREE.Mesh(pCarRimGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, 0.34, wz);
      c.add(rim);
    });
    group.add(c);
    circleColliders.push({ x: cx, z: cz, radius: 1.5 });
  };

  // Properly parked on curbside edges, completely clear of active asphalt road lanes!
  addParkedCar(-42, 53.1, 0x134e94, 0); // BMW Blue near Eczane
  addParkedCar(42, 53.1, 0xc8ced4, Math.PI); // Mercedes Silver near Oto Tamir
  addParkedCar(-28, 86.7, 0x595e66, 0);
  addParkedCar(26, 86.7, 0xf2bf24, Math.PI);
  addParkedCar(-46, 97.4, 0xf2f0ea, 0);
  addParkedCar(44, 97.4, 0x1c1f24, Math.PI);

  const update = (elapsed: number, dt: number) => {
    for (const r of rigs) {
      r.updateAnimation({
        speedRatio: 0,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        playerY: 0,
        dt,
        elapsed,
      });
    }
  };

  const dispose = () => {
    rigs.forEach((r) => r.dispose());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    localTextures.forEach((t) => t.dispose());
  };

  return {
    group,
    boxColliders,
    circleColliders,
    benches,
    update,
    dispose,
  };
}
