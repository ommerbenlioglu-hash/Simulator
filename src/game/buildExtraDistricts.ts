import * as THREE from "three";
import { buildHumanCharacter, type HumanCharacterRig } from "./buildHumanCharacter";
import type { ProceduralTextureSet } from "./proceduralTextures";
import type { BenchSeat, BoxCollider, CircleCollider } from "./buildNeighborhoodWorld";
import type { ShopType } from "../types";

export interface ExtraDistrictsHandle {
  group: THREE.Group;
  boxColliders: BoxCollider[];
  circleColliders: CircleCollider[];
  extraBenches: BenchSeat[];
  dominosZone: { x: number; z: number; radius: number };
  burgerZone: { x: number; z: number; radius: number };
  pizzaciZone: { x: number; z: number; radius: number };
  firmPlotZone: { x: number; z: number; radius: number };
  foundPlayerShop: (name: string, type: ShopType) => void;
  setReadyItemsCount: (count: number) => void;
  setBakingActive: (active: boolean) => void;
  addShopFurniture: (itemId: string) => void;
  update: (elapsed: number, dt: number, shopFounded: boolean, readyCount: number) => void;
  dispose: () => void;
}

function makeBannerTex(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  textHex = "#ffffff",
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
  ctx.font = "800 56px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, subtitle ? 56 : 74);
  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(subtitle, 256, 108);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeStripedTex(a: string, b = "#f2ede3"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const n = 10;
  const w = 256 / n;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 === 0 ? a : b;
    ctx.fillRect(i * w, 0, w, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCheckerTex(c1: string, c2: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Adds the expanded Turkish neighborhood districts:
 * - Walk-in Domino's Pizza, Burger Evi, and Napoliten Pizza shops with 3D pizzas/burgers on counters!
 * - Interactive FİRMA KURMA YERİ lot that transforms into the player's own walk-in pizza/burger shop!
 * - Purchasable 3D furniture (Sehpa, Masa & Sandalye, Ekstra Fırın, Süs Bitkileri, Geniş Teras)!
 * - 6 lively customers queuing in front of the player's shop once founded!
 * - 3 additional Turkish terracotta-roof houses, more wooden benches, and deeper outer forest groves!
 */
export function buildExtraDistricts(textures: ProceduralTextureSet): ExtraDistrictsHandle {
  const group = new THREE.Group();
  group.name = "ExtraDistricts";

  const boxColliders: BoxCollider[] = [];
  const circleColliders: CircleCollider[] = [];
  const extraBenches: BenchSeat[] = [];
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

  // Shared materials
  const wallCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xded4c2, roughness: 0.88 }));
  const brickMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.brickFacade, roughness: 0.88 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.woodGrain, color: 0x8f623d, roughness: 0.82 }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x202428, roughness: 0.48, metalness: 0.72 }));
  const marbleMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.veinedMarble, roughness: 0.34 }));
  const roofDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4042, roughness: 0.84 }));
  const roofTileMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.74 }));
  const ovenGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff7b29, emissive: 0xff5a00, emissiveIntensity: 1.5, roughness: 0.3 }),
  );
  const warmBulbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffcf78, emissiveIntensity: 0.9, roughness: 0.2 }),
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.treeBark,
      bumpMap: textures.treeBarkBump,
      bumpScale: 0.08,
      roughness: 0.94,
    }),
  );
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.leafCanopy, color: 0xc2d896, roughness: 0.88 }));
  const leafDeepMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.leafCanopy, color: 0x8aa668, roughness: 0.92 }));

  // Helper: 3D appetizing Pizza on tray!
  const makePizzaMesh = (x: number, y: number, z: number, parent: THREE.Object3D = group): THREE.Group => {
    const p = new THREE.Group();
    const crust = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.33, 0.045, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xd49c54, roughness: 0.8 })),
    );
    p.add(crust);
    const cheese = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.27, 0.27, 0.052, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b83e, roughness: 0.65 })),
    );
    cheese.position.y = 0.008;
    p.add(cheese);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pep = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x9e251f, roughness: 0.6 })),
      );
      pep.position.set(Math.cos(a) * 0.14, 0.036, Math.sin(a) * 0.14);
      p.add(pep);
    }
    p.position.set(x, y, z);
    parent.add(p);
    return p;
  };

  // Helper: 3D juicy layered Hamburger on tray!
  const makeBurgerMesh = (x: number, y: number, z: number, parent: THREE.Object3D = group): THREE.Group => {
    const b = new THREE.Group();
    const bunBot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.17, 0.06, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xd69b52, roughness: 0.8 })),
    );
    b.add(bunBot);
    const patty = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.065, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x4f2a17, roughness: 0.85 })),
    );
    patty.position.y = 0.06;
    b.add(patty);
    const cheddar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 0.025, 0.32)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.45 })),
    );
    cheddar.position.y = 0.1;
    b.add(cheddar);
    const lettuce = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.2, 0.19, 0.028, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x56a642, roughness: 0.78 })),
    );
    lettuce.position.y = 0.125;
    b.add(lettuce);
    const bunTop = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.185, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xd69b52, roughness: 0.76 })),
    );
    bunTop.position.y = 0.13;
    b.add(bunTop);
    b.position.set(x, y, z);
    parent.add(b);
    return b;
  };

  // Helper: Walk-in Competitor Restaurant Builder (open front so player walks RIGHT IN!)
  const buildWalkInFoodShop = (
    cx: number,
    cz: number,
    title: string,
    subtitle: string,
    brandHex: string,
    tileLight: string,
    tileDark: string,
    foodKind: "pizza" | "burger",
  ) => {
    const w = 9.4;
    const d = 7.4;
    const h = 4.3;

    const floorTex = trackTex(makeCheckerTex(tileLight, tileDark));
    const floor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 0.14, d)),
      trackMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.4 })),
    );
    floor.position.set(cx, 0.075, cz);
    floor.receiveShadow = true;
    group.add(floor);

    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.86 }));
    const brandMat = trackMat(new THREE.MeshStandardMaterial({ color: brandHex, roughness: 0.65 }));

    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.36)), wallMat);
    backWall.position.set(cx, h / 2, cz - d / 2);
    backWall.castShadow = true;
    group.add(backWall);

    const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, h, d)), brandMat);
    leftWall.position.set(cx - w / 2, h / 2, cz);
    leftWall.castShadow = true;
    group.add(leftWall);

    const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, h, d)), brandMat);
    rightWall.position.set(cx + w / 2, h / 2, cz);
    rightWall.castShadow = true;
    group.add(rightWall);

    const frontL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, h, 0.3)), brandMat);
    frontL.position.set(cx - 3.7, h / 2, cz + d / 2);
    group.add(frontL);
    const frontR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, h, 0.3)), brandMat);
    frontR.position.set(cx + 3.7, h / 2, cz + d / 2);
    group.add(frontR);

    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.8, 0.36, d + 0.8)), roofDarkMat);
    roof.position.set(cx, h + 0.18, cz);
    roof.castShadow = true;
    group.add(roof);

    const signTex = trackTex(makeBannerTex(title, subtitle, brandHex, "#f7f4ec"));
    const sign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(6.2, 1.5)),
      trackMat(new THREE.MeshBasicMaterial({ map: signTex })),
    );
    sign.position.set(cx, h + 1.12, cz + d / 2 + 0.36);
    group.add(sign);
    const signBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.45, 1.7, 0.24)), brandMat);
    signBack.position.set(cx, h + 1.12, cz + d / 2 + 0.22);
    group.add(signBack);

    const awningMat = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeStripedTex(brandHex)), roughness: 0.78 }));
    const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.4, 0.2, 1.65)), awningMat);
    awning.position.set(cx, 3.15, cz + d / 2 + 0.9);
    awning.rotation.x = 0.26;
    awning.castShadow = true;
    group.add(awning);

    // Interior display counter + warm stone oven / grill + 3D pizzas or burgers!
    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 1.0, 0.95)), marbleMat);
    counter.position.set(cx, 0.56, cz - 0.6);
    counter.castShadow = true;
    group.add(counter);

    if (foodKind === "pizza") {
      // Wood-fired glowing brick oven + stacked delivery boxes + 4 display pizzas!
      const oven = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 2.0, 1.4)), brickMat);
      oven.position.set(cx - 2.6, 1.05, cz - d / 2 + 1.05);
      group.add(oven);
      const mouth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.75, 0.2)), ovenGlowMat);
      mouth.position.set(cx - 2.6, 1.25, cz - d / 2 + 1.72);
      group.add(mouth);

      [-2.1, -0.7, 0.7, 2.1].forEach((ox) => makePizzaMesh(cx + ox, 1.12, cz - 0.6));

      // Stacked pizza boxes on side table
      for (let i = 0; i < 4; i++) {
        const box = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.68, 0.1, 0.68)),
          trackMat(new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf5f2eb : brandHex, roughness: 0.7 })),
        );
        box.position.set(cx + 2.8, 1.14 + i * 0.11, cz - 0.6);
        group.add(box);
      }
    } else {
      // Sizzling grill hood + 5 juicy stacked hamburgers!
      const grill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.05, 1.1)), darkMetalMat);
      grill.position.set(cx - 1.9, 0.56, cz - d / 2 + 0.9);
      group.add(grill);
      const embers = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.3, 0.7)), ovenGlowMat);
      embers.rotation.x = -Math.PI / 2;
      embers.position.set(cx - 1.9, 1.1, cz - d / 2 + 0.9);
      group.add(embers);

      [-2.3, -1.2, 0, 1.2, 2.3].forEach((ox) => makeBurgerMesh(cx + ox, 1.12, cz - 0.6));
    }

    // Staff worker wearing crisp uniform right behind counter
    const staff = buildHumanCharacter(
      {
        tunic: brandHex,
        scarf: "#ffffff",
        hair: "#241913",
        satchel: "#222222",
        trousers: "#1f2428",
        skin: "#e3b08c",
      },
      textures.contactShadow,
      {
        build: "regular",
        hairStyle: "lowfade",
        uniformMode: foodKind === "pizza" ? "pizzaci" : "default",
        sneakerTexture: textures.sneakerPattern,
      },
    );
    staff.root.position.set(cx + 0.6, 0.14, cz - 1.75);
    staff.root.rotation.y = 0;
    group.add(staff.root);
    rigs.push(staff);

    boxColliders.push(
      { minX: cx - w / 2 - 0.2, maxX: cx + w / 2 + 0.2, minZ: cz - d / 2 - 0.3, maxZ: cz - d / 2 + 1.25 },
      { minX: cx - w / 2 - 0.3, maxX: cx - w / 2 + 0.3, minZ: cz - d / 2, maxZ: cz + d / 2 },
      { minX: cx + w / 2 - 0.3, maxX: cx + w / 2 + 0.3, minZ: cz - d / 2, maxZ: cz + d / 2 },
      { minX: cx - w / 2, maxX: cx - 2.65, minZ: cz + d / 2 - 0.2, maxZ: cz + d / 2 + 0.25 },
      { minX: cx + 2.65, maxX: cx + w / 2, minZ: cz + d / 2 - 0.2, maxZ: cz + d / 2 + 0.25 },
    );
  };

  // --- 1. COMPETITOR WALK-IN SHOPS (Domino's, Burger Evi, Napoliten Pizza) ---
  buildWalkInFoodShop(34.5, -8.8, "DOMİNO'S", "30 DK SICAK PİZZA", "#006491", "#f1f4f8", "#1d4e89", "pizza");
  buildWalkInFoodShop(-36.0, -8.8, "BURGER EVİ", "IZGARA HAMBURGER", "#d35400", "#f4ece2", "#5c3b28", "burger");
  buildWalkInFoodShop(59.0, -8.8, "NAPOLİTEN", "ODUN ATEŞİ PİZZA", "#1e7a46", "#f2efe8", "#2d6a4f", "pizza");

  // --- 2. FİRMA KURMA YERİ (x = 19.5, z = 12.2) -> Transforms into Player's Own Shop! ---
  const fx = 19.5;
  const fz = 12.2;

  // Before founding: open cobblestone lot with crisp sign & construction cones!
  const plotPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.6, 0.08, 6.8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xc2b8a5, roughness: 0.9 })),
  );
  plotPad.position.set(fx, 0.04, fz);
  plotPad.receiveShadow = true;
  group.add(plotPad);

  const preFoundGroup = new THREE.Group();
  const plotSignTex = trackTex(makeBannerTex("FİRMA KURMA YERİ", "E: KENDİ DÜKKÂNINI AÇ", "#b8292f", "#f2c94c"));
  const plotSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.8, 1.35)),
    trackMat(new THREE.MeshBasicMaterial({ map: plotSignTex })),
  );
  plotSign.position.set(fx, 2.35, fz - 1.2);
  preFoundGroup.add(plotSign);
  const plotSignBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 1.5, 0.2)), darkMetalMat);
  plotSignBack.position.set(fx, 2.35, fz - 1.32);
  preFoundGroup.add(plotSignBack);
  [-1.9, 1.9].forEach((px) => {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 2.4, 8)), darkMetalMat);
    post.position.set(fx + px, 1.2, fz - 1.3);
    preFoundGroup.add(post);
  });
  const coneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }));
  [
    [-3.6, -2.8],
    [3.6, -2.8],
    [-3.6, 2.6],
    [3.6, 2.6],
  ].forEach(([cx, cz]) => {
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.65, 8)), coneMat);
    cone.position.set(fx + cx, 0.36, fz + cz);
    preFoundGroup.add(cone);
  });
  group.add(preFoundGroup);

  // After founding: Player's own charming walk-in shop facing NORTH (-Z) toward the main road!
  const myShopGroup = new THREE.Group();
  myShopGroup.visible = false;
  const sw = 8.4;
  const sd = 6.2;
  const sh = 4.0;

  const myFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(sw, 0.14, sd)),
    trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeCheckerTex("#f6f2e9", "#9e2d2d")), roughness: 0.4 })),
  );
  myFloor.position.set(fx, 0.08, fz);
  myFloor.receiveShadow = true;
  myShopGroup.add(myFloor);

  // Back wall sits SOUTH (fz + sd/2), open entrance faces NORTH (fz - sd/2) so boulevard customers walk right in!
  const myBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, sh, 0.34)), wallCreamMat);
  myBackWall.position.set(fx, sh / 2, fz + sd / 2);
  myBackWall.castShadow = true;
  myShopGroup.add(myBackWall);

  const myBrandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb8292f, roughness: 0.68 }));
  const myLeftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, sh, sd)), myBrandMat);
  myLeftWall.position.set(fx - sw / 2, sh / 2, fz);
  myShopGroup.add(myLeftWall);
  const myRightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, sh, sd)), myBrandMat);
  myRightWall.position.set(fx + sw / 2, sh / 2, fz);
  myShopGroup.add(myRightWall);

  const myRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw + 0.7, 0.34, sd + 0.7)), roofDarkMat);
  myRoof.position.set(fx, sh + 0.17, fz);
  myRoof.castShadow = true;
  myShopGroup.add(myRoof);

  // Dynamic Custom Sign (updated with user's Firma Adı!)
  let customSignTex = trackTex(makeBannerTex("BENİM FİRMAM", "TAZE PİZZA · 5 TL", "#b8292f", "#f2c94c"));
  const customSignMat = trackMat(new THREE.MeshBasicMaterial({ map: customSignTex }));
  const customSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.0, 1.45)), customSignMat);
  customSign.rotation.y = Math.PI;
  customSign.position.set(fx, sh + 1.06, fz - sd / 2 - 0.34);
  myShopGroup.add(customSign);
  const customSignBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.25, 1.65, 0.24)), myBrandMat);
  customSignBack.position.set(fx, sh + 1.06, fz - sd / 2 - 0.2);
  myShopGroup.add(customSignBack);

  const myAwningMat = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(makeStripedTex("#b8292f")), roughness: 0.78 }));
  const myAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw + 0.4, 0.2, 1.55)), myAwningMat);
  myAwning.position.set(fx, 3.05, fz - sd / 2 - 0.85);
  myAwning.rotation.x = -0.24;
  myShopGroup.add(myAwning);

  // Shop oven + display counter + ready pizza/burger slots!
  const mainOven = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 1.9, 1.3)), brickMat);
  mainOven.position.set(fx - 2.4, 1.0, fz + sd / 2 - 0.9);
  myShopGroup.add(mainOven);
  const mainOvenGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.65, 0.2)), ovenGlowMat);
  mainOvenGlow.position.set(fx - 2.4, 1.2, fz + sd / 2 - 1.55);
  myShopGroup.add(mainOvenGlow);
  mainOvenGlow.visible = false;

  const myCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 1.0, 0.92)), marbleMat);
  myCounter.position.set(fx + 0.2, 0.56, fz - 0.55);
  myShopGroup.add(myCounter);

  const readyFoodSlots: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const slot = makePizzaMesh(fx - 1.7 + i * 0.72, 1.12, fz - 0.55, myShopGroup);
    slot.visible = false;
    readyFoodSlots.push(slot);
  }

  // Dynamic Purchasable 3D Furniture Containers!
  const furnitureGroups: Record<string, THREE.Group> = {};

  // 1) Sehpa (100 TL)
  const sehpaGrp = new THREE.Group();
  const sTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.08, 0.75)), woodMat);
  sTop.position.set(fx - 2.6, 0.56, fz - sd / 2 - 1.35);
  sehpaGrp.add(sTop);
  [-0.42, 0.42].forEach((lx) => {
    [-0.25, 0.25].forEach((lz) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.54, 0.08)), darkMetalMat);
      leg.position.set(fx - 2.6 + lx, 0.27, fz - sd / 2 - 1.35 + lz);
      sehpaGrp.add(leg);
    });
  });
  sehpaGrp.visible = false;
  myShopGroup.add(sehpaGrp);
  furnitureGroups["sehpa"] = sehpaGrp;

  // 2) Masa & Sandalye (100 TL)
  const masaGrp = new THREE.Group();
  const mTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.08, 1.1)), woodMat);
  mTop.position.set(fx + 2.5, 0.82, fz - sd / 2 - 1.45);
  masaGrp.add(mTop);
  const mLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.24, 0.8, 10)), darkMetalMat);
  mLeg.position.set(fx + 2.5, 0.4, fz - sd / 2 - 1.45);
  masaGrp.add(mLeg);
  [-1.02, 1.02].forEach((cx) => {
    const ch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.1, 0.48)), woodMat);
    ch.position.set(fx + 2.5 + cx, 0.48, fz - sd / 2 - 1.45);
    masaGrp.add(ch);
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.52, 0.48)), woodMat);
    back.position.set(fx + 2.5 + cx + (cx < 0 ? -0.2 : 0.2), 0.76, fz - sd / 2 - 1.45);
    masaGrp.add(back);
  });
  masaGrp.visible = false;
  myShopGroup.add(masaGrp);
  furnitureGroups["masa_sandalye"] = masaGrp;

  // 3) Ekstra Taş Fırın (200 TL)
  const extraOvenGrp = new THREE.Group();
  const eo = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.9, 1.3)), brickMat);
  eo.position.set(fx + 2.4, 1.0, fz + sd / 2 - 0.9);
  extraOvenGrp.add(eo);
  const eog = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.65, 0.2)), ovenGlowMat);
  eog.position.set(fx + 2.4, 1.2, fz + sd / 2 - 1.55);
  extraOvenGrp.add(eog);
  extraOvenGrp.visible = false;
  myShopGroup.add(extraOvenGrp);
  furnitureGroups["ek_firin"] = extraOvenGrp;

  // 4) Süs Bitkileri (75 TL)
  const plantGrp = new THREE.Group();
  [-4.4, 4.4].forEach((ox) => {
    const pot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.52, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x995236, roughness: 0.8 })),
    );
    pot.position.set(fx + ox, 0.26, fz - sd / 2 - 0.4);
    plantGrp.add(pot);
    const bush = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.48, 1)), leafMat);
    bush.position.set(fx + ox, 0.82, fz - sd / 2 - 0.4);
    plantGrp.add(bush);
  });
  plantGrp.visible = false;
  myShopGroup.add(plantGrp);
  furnitureGroups["bitki"] = plantGrp;

  // 5) Genişletilmiş Teras (250 TL)
  const terasGrp = new THREE.Group();
  const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 0.12, 3.2)), woodMat);
  deck.position.set(fx, 0.06, fz - sd / 2 - 1.75);
  deck.receiveShadow = true;
  terasGrp.add(deck);
  const tAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.4, 0.14, 3.0)), myAwningMat);
  tAwning.position.set(fx, 2.85, fz - sd / 2 - 1.65);
  tAwning.rotation.x = -0.14;
  terasGrp.add(tAwning);
  [-4.4, 4.4].forEach((px) => {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8)), darkMetalMat);
    post.position.set(fx + px, 1.4, fz - sd / 2 - 3.0);
    terasGrp.add(post);
  });
  terasGrp.visible = false;
  myShopGroup.add(terasGrp);
  furnitureGroups["teras"] = terasGrp;

  // Lively queuing customers who walk up right in front of the player's shop once founded!
  const customerSpecs = [
    { name: "customer1", tunic: "#2e5f7a", x: fx - 2.0, z: fz - sd / 2 - 1.9 },
    { name: "customer2", tunic: "#8c3b4a", x: fx - 0.6, z: fz - sd / 2 - 2.2 },
    { name: "customer3", tunic: "#3d6b47", x: fx + 0.8, z: fz - sd / 2 - 1.9 },
    { name: "customer4", tunic: "#5c4d7d", x: fx + 2.2, z: fz - sd / 2 - 2.3 },
    { name: "customer5", tunic: "#c47d2a", x: fx - 1.2, z: fz - sd / 2 - 3.2 },
    { name: "customer6", tunic: "#2f3d44", x: fx + 1.4, z: fz - sd / 2 - 3.1 },
  ];
  const customerRigs: HumanCharacterRig[] = customerSpecs.map((c, i) => {
    const rig = buildHumanCharacter(
      {
        tunic: c.tunic,
        scarf: "#f2c94c",
        hair: i % 2 === 0 ? "#241913" : "#4a3326",
        satchel: "#333333",
        trousers: "#2d353c",
        skin: "#e3af89",
      },
      textures.contactShadow,
      {
        build: i % 3 === 0 ? "muscular" : "regular",
        hairStyle: i % 2 === 0 ? "lowfade" : "normal",
        sneakerTexture: textures.sneakerPattern,
      },
    );
    rig.root.position.set(c.x, 0, c.z);
    rig.root.rotation.y = 0; // facing south toward player's shop counter!
    rig.root.visible = false;
    rig.contactShadow.visible = false;
    myShopGroup.add(rig.root);
    return rig;
  });

  group.add(myShopGroup);

  // --- 3. EXTRA HOUSES ("Yeni Evler") along expanded avenues ---
  const addExtraHouse = (hx: number, hz: number, wallHex: string) => {
    const hW = 8.4;
    const hD = 6.8;
    const wMat = trackMat(new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.86 }));
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hW, 5.6, hD)), wMat);
    body.position.set(hx, 2.8, hz);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const fRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hW + 0.8, 0.28, 4.8)), roofTileMat);
    fRoof.position.set(hx, 6.2, hz + 1.85);
    fRoof.rotation.x = 0.44;
    fRoof.castShadow = true;
    group.add(fRoof);
    const bRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hW + 0.8, 0.28, 4.8)), roofTileMat);
    bRoof.position.set(hx, 6.2, hz - 1.85);
    bRoof.rotation.x = -0.44;
    group.add(bRoof);

    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 2.2, 0.14)), woodMat);
    door.position.set(hx, 1.15, hz + hD / 2 + 0.05);
    group.add(door);

    [-2.4, 2.4].forEach((wx) => {
      [2.0, 4.3].forEach((wy) => {
        const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 1.2, 0.1)), warmBulbMat);
        win.position.set(hx + wx, wy, hz + hD / 2 + 0.04);
        group.add(win);
      });
    });

    boxColliders.push({
      minX: hx - hW / 2 - 0.2,
      maxX: hx + hW / 2 + 0.2,
      minZ: hz - hD / 2 - 0.2,
      maxZ: hz + hD / 2 + 0.2,
    });
  };

  addExtraHouse(-65.5, -10.2, "#decbb2");
  addExtraHouse(68.0, 12.0, "#ccd6cc");
  addExtraHouse(-42.0, 24.5, "#d8bfb0");

  // --- 4. NEW FOREST GROVES & WOODEN BENCHES ("Yeni Ormanlar & Banklar") ---
  const addForestTree = (x: number, z: number, scale = 1.0) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(scale);
    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.3, 3.0, 8)), trunkMat);
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    t.add(trunk);
    const c1 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(1.5, 1)), leafDeepMat);
    c1.position.y = 3.7;
    c1.castShadow = true;
    t.add(c1);
    const c2 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(1.1, 1)), leafMat);
    c2.position.set(0.45, 4.55, 0.25);
    c2.castShadow = true;
    t.add(c2);
    group.add(t);
    circleColliders.push({ x, z, radius: 0.44 * scale });
  };

  const extraTreeCoords: Array<[number, number, number]> = [
    [-34, 24, 1.25], [-29, 28, 1.3], [-24, 33, 1.18], [-16, 32, 1.26], [-8, 35, 1.22],
    [0, 36, 1.3], [9, 34, 1.24], [18, 32, 1.18], [26, 29, 1.28], [25, 25, 1.15],
    [60, 29, 1.2], [54, 24, 1.3], [60, 18, 1.15], [-49, 28, 1.28], [-62, 18, 1.22],
    [-64, 25, 1.2], [29, 16, 1.08], [36, 19, 1.15], [-19, 36, 1.25], [22, 36, 1.3],
  ];
  extraTreeCoords.forEach(([x, z, s]) => addForestTree(x, z, s));

  const addExtraBench = (id: string, x: number, z: number, rotY: number) => {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    b.rotation.y = rotY;
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.055, 0.14)), woodMat);
      slat.position.set(0, 0.45, -0.17 + s * 0.17);
      slat.castShadow = true;
      b.add(slat);
      const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.11, 0.05)), woodMat);
      back.position.set(0, 0.62 + s * 0.14, -0.25 - s * 0.025);
      back.rotation.x = -0.18;
      b.add(back);
    }
    [-0.9, 0.9].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.46, 0.46)), darkMetalMat);
      leg.position.set(lx, 0.23, 0);
      b.add(leg);
    });
    group.add(b);
    circleColliders.push({ x, z, radius: 0.72 });
    extraBenches.push({ id, x, z, facingAngle: rotY, seatY: 0.42 });
  };

  addExtraBench("bench_deep_1", -12.5, 30.0, 0.2);
  addExtraBench("bench_deep_2", 6.5, 30.5, -0.2);
  addExtraBench("bench_deep_3", 24.5, 25.0, -0.4);
  addExtraBench("bench_deep_4", -28.0, 21.0, 0.4);
  addExtraBench("bench_east_2", 52.5, 13.0, Math.PI / 2);

  // Public dynamic controls for Player's Shop
  const foundPlayerShop = (name: string, type: ShopType) => {
    preFoundGroup.visible = false;
    myShopGroup.visible = true;

    const accent = type === "pizza" ? "#b8292f" : "#d35400";
    myBrandMat.color.set(accent);
    const nextTex = trackTex(
      makeBannerTex(
        name.toUpperCase().slice(0, 16) || "BENİM FİRMAM",
        type === "pizza" ? "TAZE PİZZA · 5 TL" : "IZGARA BURGER · 5 TL",
        accent,
        "#f2c94c",
      ),
    );
    customSignMat.map = nextTex;
    customSignMat.needsUpdate = true;
    customSignTex.dispose();
    customSignTex = nextTex;

    // Show lively queuing customers outside!
    customerRigs.forEach((cr) => {
      cr.root.visible = true;
    });
  };

  const setReadyItemsCount = (count: number) => {
    readyFoodSlots.forEach((slot, i) => {
      slot.visible = i < count;
    });
  };

  const setBakingActive = (active: boolean) => {
    mainOvenGlow.visible = active;
  };

  const addShopFurniture = (itemId: string) => {
    const grp = furnitureGroups[itemId];
    if (grp) grp.visible = true;
  };

  const update = (elapsed: number, dt: number, shopFounded: boolean, readyCount: number) => {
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
    if (shopFounded) {
      setReadyItemsCount(readyCount);
      customerRigs.forEach((cr, i) => {
        // Gentle idle bob/breathing waiting happily in line
        cr.updateAnimation({
          speedRatio: 0,
          isSprinting: false,
          isGrounded: true,
          verticalVelocity: 0,
          playerY: 0,
          dt,
          elapsed: elapsed + i * 1.1,
        });
      });
    }
  };

  const dispose = () => {
    rigs.forEach((r) => r.dispose());
    customerRigs.forEach((r) => r.dispose());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    localTextures.forEach((t) => t.dispose());
  };

  return {
    group,
    boxColliders,
    circleColliders,
    extraBenches,
    dominosZone: { x: 34.5, z: -2.9, radius: 5.0 },
    burgerZone: { x: -36.0, z: -2.9, radius: 5.0 },
    pizzaciZone: { x: 59.0, z: -2.9, radius: 5.0 },
    firmPlotZone: { x: fx, z: fz - 2.6, radius: 5.8 },
    foundPlayerShop,
    setReadyItemsCount,
    setBakingActive,
    addShopFurniture,
    update,
    dispose,
  };
}
