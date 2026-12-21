import * as THREE from "three";
import { buildHumanCharacter, type HumanCharacterRig } from "./buildHumanCharacter";
import type { ProceduralTextureSet } from "./proceduralTextures";
import type { BoxCollider } from "./buildNeighborhoodWorld";
import { DEALERSHIP_CARS, type DealershipCarSpec, type ShowroomCarId } from "../types";

export interface DealershipHandle {
  group: THREE.Group;
  boxColliders: BoxCollider[];
  zoneCenter: { x: number; z: number; radius: number };
  deliverySpot: { x: number; z: number; angle: number };
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

function makeBoardTex(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  priceHex = "#f2c94c",
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 50px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, 66);
  ctx.fillStyle = priceHex;
  ctx.font = "800 40px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(subtitle, 256, 134);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMonitorTex(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 224;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0e1726";
  ctx.fillRect(0, 0, 384, 224);
  ctx.fillStyle = "#16243d";
  ctx.fillRect(10, 10, 364, 34);
  ctx.fillStyle = "#4ade80";
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.fillText("OTO GALERİ · KASA FİYAT LİSTESİ", 20, 33);

  const rows: Array<[string, string, string]> = [
    ["TOFAŞ DOĞAN SLX", "50 TL", "#f8fafc"],
    ["BMW 320i M-SPORT", "250 TL", "#60a5fa"],
    ["MERCEDES-AMG C200", "500 TL", "#cbd5e1"],
    ["FERRARİ F8 TRİBUTO", "1000 TL", "#f87171"],
    ["BUGATTİ CHİRON", "1000 TL", "#38bdf8"],
  ];
  rows.forEach(([name, price, col], i) => {
    const ry = 68 + i * 29;
    ctx.fillStyle = i % 2 === 0 ? "#162033" : "#121b2b";
    ctx.fillRect(14, ry - 18, 356, 25);
    ctx.fillStyle = col;
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText(name, 22, ry);
    ctx.fillStyle = "#facc15";
    ctx.textAlign = "right";
    ctx.fillText(price, 360, ry);
    ctx.textAlign = "left";
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared 3D detailed exotic & classic car builder used BOTH inside the showroom
 * AND for the player's drivable purchased vehicle!
 */
export function buildDetailedCarMesh(
  spec: DealershipCarSpec,
  geometriesToTrack?: THREE.BufferGeometry[],
  materialsToTrack?: THREE.Material[],
): { group: THREE.Group; wheels: THREE.Group[] } {
  const g = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const tGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometriesToTrack?.push(geo);
    return geo;
  };
  const tMat = <T extends THREE.Material>(mat: T): T => {
    materialsToTrack?.push(mat);
    return mat;
  };

  const isExotic = spec.id === "ferrari" || spec.id === "bugatti";
  const isTofas = spec.id === "tofas";
  const paintMat = tMat(
    new THREE.MeshStandardMaterial({
      color: spec.colorHex,
      roughness: isTofas ? 0.25 : isExotic ? 0.1 : 0.14,
      metalness: isTofas ? 0.28 : isExotic ? 0.78 : 0.68,
      envMapIntensity: isExotic ? 1.65 : 1.4,
    }),
  );
  const accentMat = tMat(
    new THREE.MeshStandardMaterial({
      color: spec.accentHex ?? "#14171c",
      roughness: 0.22,
      metalness: 0.65,
      envMapIntensity: 1.35,
    }),
  );
  const glassMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x101d29,
      roughness: 0.05,
      metalness: 0.78,
      envMapIntensity: 1.6,
    }),
  );
  const blackMat = tMat(new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.75 }));
  const tireMat = tMat(new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.9 }));
  const rimMat = tMat(
    new THREE.MeshStandardMaterial({
      color: spec.id === "ferrari" ? 0xe5e7eb : spec.id === "bugatti" ? 0x60a5fa : 0xdde2e8,
      roughness: 0.2,
      metalness: 0.88,
    }),
  );
  const caliperMat = tMat(
    new THREE.MeshStandardMaterial({
      color: spec.id === "ferrari" ? 0xfacc15 : spec.id === "bmw" ? 0x1c69d4 : 0xdc2626,
      roughness: 0.35,
    }),
  );
  const headMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: isExotic || spec.id === "bmw" || spec.id === "mercedes" ? 0xe0f2fe : 0xffeaa0,
      emissiveIntensity: 0.9,
      roughness: 0.12,
    }),
  );
  const tailMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.75,
      roughness: 0.14,
    }),
  );
  const chromeMat = tMat(new THREE.MeshStandardMaterial({ color: 0xe5ebf0, roughness: 0.12, metalness: 0.95 }));

  if (spec.id === "ferrari") {
    // Low-slung Ferrari F8 Tributo wedge supercar!
    const sh = new THREE.Shape();
    sh.moveTo(-2.22, 0.24);
    sh.lineTo(2.18, 0.24);
    sh.quadraticCurveTo(2.44, 0.34, 2.38, 0.56);
    sh.quadraticCurveTo(1.75, 0.82, 1.0, 0.84);
    sh.quadraticCurveTo(0.28, 1.24, -0.45, 1.22);
    sh.quadraticCurveTo(-1.35, 1.12, -2.05, 0.88);
    sh.lineTo(-2.28, 0.62);
    sh.closePath();
    const bGeo = tGeo(new THREE.ExtrudeGeometry(sh, { depth: 1.88, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 2 }));
    bGeo.translate(0, 0, -0.94);
    const body = new THREE.Mesh(bGeo, paintMat);
    body.castShadow = true;
    g.add(body);

    // Tinted canopy dome + rear engine glass
    const canopy = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.78, 0.34, 1.54)), glassMat);
    canopy.position.set(0.05, 1.04, 0);
    g.add(canopy);
    const engineLouvers = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.15, 0.08, 1.16)), accentMat);
    engineLouvers.position.set(-1.18, 1.0, 0);
    engineLouvers.rotation.z = 0.16;
    g.add(engineLouvers);

    // Carbon front splitter & aggressive rear diffuser + quad tail lights + spoiler lip
    const splitter = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.45, 0.09, 1.98)), blackMat);
    splitter.position.set(2.26, 0.26, 0);
    g.add(splitter);
    const spoiler = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.32, 0.08, 1.88)), accentMat);
    spoiler.position.set(-2.2, 0.96, 0);
    g.add(spoiler);
    const diffuser = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.2, 0.2, 1.66)), blackMat);
    diffuser.position.set(-2.28, 0.34, 0);
    g.add(diffuser);
    [-0.64, -0.44, 0.44, 0.64].forEach((tz) => {
      const roundTail = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 12)), tailMat);
      roundTail.rotation.z = Math.PI / 2;
      roundTail.position.set(-2.28, 0.72, tz);
      g.add(roundTail);
    });
    [-0.16, 0.16].forEach((ez) => {
      const ex = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 10)), chromeMat);
      ex.rotation.z = Math.PI / 2;
      ex.position.set(-2.36, 0.34, ez);
      g.add(ex);
    });
    [-0.66, 0.66].forEach((lz) => {
      const hl = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.28, 0.1, 0.38)), headMat);
      hl.position.set(2.04, 0.66, lz);
      hl.rotation.z = -0.18;
      g.add(hl);
    });
    // Side air intakes
    [-1.02, 1.02].forEach((sz) => {
      const intake = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.65, 0.28, 0.08)), blackMat);
      intake.position.set(-0.68, 0.66, sz);
      g.add(intake);
    });
  } else if (spec.id === "bugatti") {
    // Iconic Bugatti Chiron French Blue / Black two-tone hypercar!
    const sh = new THREE.Shape();
    sh.moveTo(-2.26, 0.25);
    sh.lineTo(2.2, 0.25);
    sh.quadraticCurveTo(2.44, 0.42, 2.34, 0.66);
    sh.quadraticCurveTo(1.62, 0.86, 0.94, 0.89);
    sh.quadraticCurveTo(0.25, 1.28, -0.58, 1.26);
    sh.quadraticCurveTo(-1.42, 1.18, -2.08, 0.88);
    sh.lineTo(-2.3, 0.64);
    sh.closePath();
    const bGeo = tGeo(new THREE.ExtrudeGeometry(sh, { depth: 1.94, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.055, bevelSegments: 2 }));
    bGeo.translate(0, 0, -0.97);
    const body = new THREE.Mesh(bGeo, paintMat);
    body.castShadow = true;
    g.add(body);

    // Signature black front nose / rear contrast cladding
    const frontNose = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.18, 0.6, 1.96)), accentMat);
    frontNose.position.set(1.68, 0.56, 0);
    g.add(frontNose);
    // Iconic Horseshoe Grille
    const grilleRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.25, 0.045, 8, 16)), chromeMat);
    grilleRing.rotation.y = Math.PI / 2;
    grilleRing.position.set(2.3, 0.48, 0);
    g.add(grilleRing);
    const grilleCore = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.06, 0.42, 0.42)), blackMat);
    grilleCore.position.set(2.28, 0.48, 0);
    g.add(grilleCore);

    // Full-width glowing red LED rear lightbar + raised active aero wing!
    const ledBar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.08, 0.08, 1.88)), tailMat);
    ledBar.position.set(-2.32, 0.72, 0);
    g.add(ledBar);
    const wing = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.42, 0.08, 1.94)), accentMat);
    wing.position.set(-2.12, 1.14, 0);
    g.add(wing);
    [-0.58, 0.58].forEach((pz) => {
      const strut = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.14, 0.28, 0.08)), blackMat);
      strut.position.set(-2.12, 0.98, pz);
      g.add(strut);
    });
    // Signature C-curve side trim arch
    [-1.02, 1.02].forEach((sz) => {
      const cTrim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.46, 0.045, 8, 16, Math.PI * 1.15)), chromeMat);
      cTrim.position.set(-0.22, 0.78, sz);
      cTrim.rotation.z = -Math.PI * 0.58;
      g.add(cTrim);
    });
    const canopy = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.76, 0.36, 1.56)), glassMat);
    canopy.position.set(0.04, 1.06, 0);
    g.add(canopy);
    [-0.68, 0.68].forEach((lz) => {
      const hl = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.14, 0.1, 0.44)), headMat);
      hl.position.set(2.26, 0.66, lz);
      g.add(hl);
    });
  } else if (isTofas) {
    // Classic Tofaş Doğan SLX
    const lower = new THREE.Mesh(tGeo(new THREE.BoxGeometry(4.2, 0.56, 1.74)), paintMat);
    lower.position.y = 0.62;
    lower.castShadow = true;
    g.add(lower);
    const roof = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.5, 0.54, 1.54)), paintMat);
    roof.position.set(-0.2, 1.18, 0);
    roof.castShadow = true;
    g.add(roof);
    const glass = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.58, 0.4, 1.5)), glassMat);
    glass.position.set(-0.2, 1.18, 0);
    g.add(glass);
    const fB = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.26, 0.22, 1.82)), blackMat);
    fB.position.set(2.14, 0.4, 0);
    g.add(fB);
    const rB = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.26, 0.22, 1.82)), blackMat);
    rB.position.set(-2.14, 0.4, 0);
    g.add(rB);
    const grille = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.06, 0.2, 0.86)), blackMat);
    grille.position.set(2.12, 0.72, 0);
    g.add(grille);
    [-0.58, 0.58].forEach((lz) => {
      const hl = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.06, 0.2, 0.3)), headMat);
      hl.position.set(2.12, 0.72, lz);
      g.add(hl);
      const tl = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.06, 0.2, 0.36)), tailMat);
      tl.position.set(-2.12, 0.72, lz);
      g.add(tl);
    });
  } else {
    // Sleek BMW 320i / Mercedes-AMG C200 Sedan
    const sh = new THREE.Shape();
    sh.moveTo(-2.22, 0.32);
    sh.lineTo(2.2, 0.32);
    sh.quadraticCurveTo(2.38, 0.48, 2.3, 0.74);
    sh.quadraticCurveTo(1.94, 0.96, 1.18, 0.98);
    sh.quadraticCurveTo(0.46, 1.48, -0.26, 1.5);
    sh.quadraticCurveTo(-1.08, 1.48, -1.68, 1.02);
    sh.quadraticCurveTo(-2.24, 0.98, -2.28, 0.68);
    sh.closePath();
    const bGeo = tGeo(new THREE.ExtrudeGeometry(sh, { depth: 1.84, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 2 }));
    bGeo.translate(0, 0, -0.92);
    const body = new THREE.Mesh(bGeo, paintMat);
    body.castShadow = true;
    g.add(body);
    const glass = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.15, 0.38, 1.62)), glassMat);
    glass.position.set(-0.22, 1.19, 0);
    g.add(glass);
    if (spec.id === "bmw") {
      [-0.22, 0.22].forEach((kz) => {
        const kidney = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.08, 0.24, 0.3)), chromeMat);
        kidney.position.set(2.35, 0.68, kz);
        g.add(kidney);
      });
    } else {
      const mGrille = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.08, 0.24, 0.88)), chromeMat);
      mGrille.position.set(2.35, 0.68, 0);
      g.add(mGrille);
      const star = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.075, 0.015, 6, 12)), chromeMat);
      star.rotation.y = Math.PI / 2;
      star.position.set(2.38, 0.72, 0);
      g.add(star);
    }
    [-0.64, 0.64].forEach((lz) => {
      const hl = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.12, 0.16, 0.42)), headMat);
      hl.position.set(2.26, 0.74, lz);
      g.add(hl);
      const tl = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.1, 0.18, 0.44)), tailMat);
      tl.position.set(-2.3, 0.8, lz);
      g.add(tl);
    });
    [-0.56, 0.56].forEach((ez) => {
      const ex = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.22, 8)), chromeMat);
      ex.rotation.z = Math.PI / 2;
      ex.position.set(-2.36, 0.32, ez);
      g.add(ex);
    });
  }

  // 4 Sporty Wheels with visible colored brake calipers!
  const wR = isExotic ? 0.35 : 0.34;
  const wZ = isTofas ? 0.86 : 0.96;
  const tireGeo = tGeo(new THREE.CylinderGeometry(wR, wR, 0.26, 16));
  const rimGeo = tGeo(new THREE.CylinderGeometry(wR * 0.66, wR * 0.66, 0.28, 12));
  const calGeo = tGeo(new THREE.BoxGeometry(0.14, 0.22, 0.16));
  [
    [1.3, wZ],
    [1.3, -wZ],
    [-1.3, wZ],
    [-1.3, -wZ],
  ].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wR, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.x = Math.PI / 2;
    wg.add(tire);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = Math.PI / 2;
    wg.add(rim);
    const cal = new THREE.Mesh(calGeo, caliperMat);
    cal.position.set(0.1, 0, wz > 0 ? 0.06 : -0.06);
    wg.add(cal);
    g.add(wg);
    wheels.push(wg);
  });

  return { group: g, wheels };
}

/**
 * Huge Walk-In Luxury Car Dealership ("OTO GALERİ") at (x = 43.0, z = 31.5)
 * Open front entrance facing North (-z) toward Doğu Meydan & Main Boulevard.
 * Features:
 * - 5 illuminated pedestals: Tofaş (50 TL), BMW (250 TL), Mercedes (500 TL), Ferrari (1000 TL), Bugatti (1000 TL)
 * - Readable price stands beside each car
 * - 5 dedicated customers examining each car + 2 helpful sales assistants
 * - Cashier checkout desk with 3 glowing computers showing live car price lists!
 */
export function buildDealership(textures: ProceduralTextureSet): DealershipHandle {
  const group = new THREE.Group();
  group.name = "OtoGaleriShowroom";

  const cx = 43.0;
  const cz = 31.5;
  const sW = 28.0;
  const sD = 13.0;
  const sH = 6.0;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const localTexs: THREE.Texture[] = [];
  const rigs: HumanCharacterRig[] = [];
  const boxColliders: BoxCollider[] = [];

  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const tTex = <T extends THREE.Texture>(t: T): T => {
    localTexs.push(t);
    return t;
  };

  // Glossy dark graphite showroom floor tile + bright LED ceiling strips
  const floorMat = tMat(new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.22, metalness: 0.35, envMapIntensity: 1.3 }));
  const wallMat = tMat(new THREE.MeshStandardMaterial({ color: 0xe6e4df, roughness: 0.82 }));
  const frameMat = tMat(new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.45, metalness: 0.78 }));
  const glassWallMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0xaad4ec, transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.5 }),
  );
  const ceilingLightMat = tMat(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeef6ff, emissiveIntensity: 0.9 }));
  const pedMat = tMat(new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.26, metalness: 0.5 }));
  const pedRingMat = tMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 }));
  const deskMat = tMat(new THREE.MeshStandardMaterial({ map: textures.woodGrain, color: 0x5c3c24, roughness: 0.48 }));
  const marbleTopMat = tMat(new THREE.MeshStandardMaterial({ map: textures.veinedMarble, roughness: 0.24 }));

  // Floor & front driveway apron
  const floor = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sW, 0.14, sD)), floorMat);
  floor.position.set(cx, 0.07, cz);
  floor.receiveShadow = true;
  group.add(floor);

  const apron = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sW + 2, 0.08, 6.4)), pedMat);
  apron.position.set(cx, 0.04, cz - sD / 2 - 3.2);
  apron.receiveShadow = true;
  group.add(apron);

  // Back wall, side glass walls & roof canopy with wide open entrance!
  const backWall = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sW, sH, 0.36)), wallMat);
  backWall.position.set(cx, sH / 2, cz + sD / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  [-1, 1].forEach((side) => {
    const sx = cx + side * (sW / 2);
    const sideGlass = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.18, sH - 0.6, sD - 0.8)), glassWallMat);
    sideGlass.position.set(sx, sH / 2, cz);
    group.add(sideGlass);
    const sideFrameTop = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.32, 0.45, sD)), frameMat);
    sideFrameTop.position.set(sx, sH - 0.22, cz);
    group.add(sideFrameTop);
    // Corner structural steel columns
    [-1, 1].forEach((sz) => {
      const col = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.45, sH, 0.45)), frameMat);
      col.position.set(sx, sH / 2, cz + sz * (sD / 2 - 0.2));
      group.add(col);
    });
  });

  // Roof slab + LED strip light bars
  const roof = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sW + 0.9, 0.45, sD + 1.2)), frameMat);
  roof.position.set(cx, sH + 0.22, cz - 0.25);
  roof.castShadow = true;
  group.add(roof);

  [-9, -3, 3, 9].forEach((lx) => {
    const led = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.6, 0.08, 0.42)), ceilingLightMat);
    led.position.set(cx + lx, sH - 0.04, cz - 1.5);
    group.add(led);
  });

  // Iconic Illuminated Rooftop Signboard
  const mainSignTex = tTex(makeBoardTex("OTO GALERİ", "TOFAŞ · BMW · MERCEDES · FERRARİ · BUGATTİ", "#0f172a", "#facc15", "#38bdf8"));
  const mainSign = new THREE.Mesh(
    tGeo(new THREE.PlaneGeometry(13.5, 2.2)),
    tMat(new THREE.MeshBasicMaterial({ map: mainSignTex, side: THREE.DoubleSide })),
  );
  mainSign.position.set(cx, sH + 1.48, cz - sD / 2 - 0.72);
  mainSign.rotation.y = Math.PI; // Faces north toward Doğu Meydan & Main Boulevard!
  group.add(mainSign);

  // Back wall brand header banner
  const innerBannerTex = tTex(makeBoardTex("LÜKS ARAÇ SATIŞ & KASA", "SATIN AL · ANAHTARI AL · HEMEN SÜR", "#111827", "#22c55e", "#4ade80"));
  const innerBanner = new THREE.Mesh(
    tGeo(new THREE.PlaneGeometry(11.0, 1.85)),
    tMat(new THREE.MeshBasicMaterial({ map: innerBannerTex })),
  );
  innerBanner.position.set(cx, 4.4, cz + sD / 2 - 0.22);
  innerBanner.rotation.y = Math.PI;
  group.add(innerBanner);

  // Wall & desk colliders (Front entrance wide open so player walks straight in!)
  boxColliders.push(
    { minX: cx - sW / 2 - 0.2, maxX: cx + sW / 2 + 0.2, minZ: cz + sD / 2 - 0.2, maxZ: cz + sD / 2 + 0.4 },
    { minX: cx - sW / 2 - 0.3, maxX: cx - sW / 2 + 0.3, minZ: cz - sD / 2, maxZ: cz + sD / 2 },
    { minX: cx + sW / 2 - 0.3, maxX: cx + sW / 2 + 0.3, minZ: cz - sD / 2, maxZ: cz + sD / 2 },
  );

  // =========================================================================
  // 5 SHOWROOM CARS ON PEDESTALS + PRICE STANDS + DEDICATED CUSTOMERS!
  // =========================================================================
  const slotXs = [-10.4, -5.2, 0.0, 5.2, 10.4];
  const customerPalettes = [
    { tunic: "#355c7d", scarf: "#f8b195", hair: "#2b1e16", satchel: "#222", trousers: "#222831", skin: "#e6b892" },
    { tunic: "#6c5b7b", scarf: "#f2c94c", hair: "#1a1410", satchel: "#222", trousers: "#1f2428", skin: "#e0ac84" },
    { tunic: "#2c7a52", scarf: "#e6e1d6", hair: "#3d2b1f", satchel: "#333", trousers: "#263238", skin: "#ecc2a0" },
    { tunic: "#9e2b2b", scarf: "#f2d6a2", hair: "#1e1612", satchel: "#111", trousers: "#1b1d1e", skin: "#dfa882" },
    { tunic: "#1f2937", scarf: "#38bdf8", hair: "#2c1e16", satchel: "#111", trousers: "#111827", skin: "#e8b48e" },
  ];

  const pedGeo = tGeo(new THREE.CylinderGeometry(2.35, 2.45, 0.14, 24));
  const pedRingGeo = tGeo(new THREE.TorusGeometry(2.36, 0.04, 8, 28));
  const standPoleGeo = tGeo(new THREE.CylinderGeometry(0.04, 0.06, 1.15, 8));
  const standBoardGeo = tGeo(new THREE.PlaneGeometry(1.72, 0.72));

  DEALERSHIP_CARS.forEach((spec, idx) => {
    const sx = cx + slotXs[idx];
    const sz = cz - 1.75;

    // Pedestal + glowing ring
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.set(sx, 0.21, sz);
    ped.receiveShadow = true;
    group.add(ped);
    const ring = new THREE.Mesh(pedRingGeo, pedRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sx, 0.28, sz);
    group.add(ring);

    // 3D Car angled cleanly toward the showroom entrance!
    const built = buildDetailedCarMesh(spec, geometries, materials);
    built.group.position.set(sx, 0.28, sz);
    built.group.rotation.y = Math.PI / 2 + (idx % 2 === 0 ? 0.18 : -0.18);
    group.add(built.group);

    // Price Stand beside every car
    const standX = sx + 1.55;
    const standZ = sz - 2.35;
    const pole = new THREE.Mesh(standPoleGeo, frameMat);
    pole.position.set(standX, 0.68, standZ);
    group.add(pole);
    const boardTex = tTex(makeBoardTex(spec.brand, `${spec.priceTl} TL`, "#0f172a", "#facc15", "#4ade80"));
    const board = new THREE.Mesh(standBoardGeo, tMat(new THREE.MeshBasicMaterial({ map: boardTex, side: THREE.DoubleSide })));
    board.position.set(standX, 1.32, standZ);
    board.rotation.y = Math.PI; // readable walking in from north entrance!
    group.add(board);

    // Dedicated Customer NPC admiring THIS exact car!
    const cust = buildHumanCharacter(customerPalettes[idx], textures.contactShadow, {
      build: idx % 2 === 0 ? "regular" : "slim",
      hairStyle: idx % 2 === 0 ? "lowfade" : "normal",
      hasSunglasses: idx >= 3,
      hasBeard: idx % 2 === 0,
    });
    cust.root.position.set(sx - 1.55, 0.14, sz - 2.05);
    cust.root.rotation.y = 0.65;
    group.add(cust.root);
    rigs.push(cust);
  });

  // 2 Helpful Sales Assistants standing in the showroom aisle helping customers!
  [
    { x: cx - 7.8, z: cz + 1.4, rot: Math.PI },
    { x: cx + 7.8, z: cz + 1.4, rot: Math.PI },
  ].forEach((pos) => {
    const staff = buildHumanCharacter(
      { tunic: "#1e293b", scarf: "#facc15", hair: "#1a1410", satchel: "#111", trousers: "#0f172a", skin: "#e3af89" },
      textures.contactShadow,
      { build: "regular", hairStyle: "amerikan", hasBeard: true },
    );
    staff.root.position.set(pos.x, 0.14, pos.z);
    staff.root.rotation.y = pos.rot;
    group.add(staff.root);
    rigs.push(staff);
  });

  // =========================================================================
  // CHECKOUT COUNTER ("KASA") WITH 3 GLOWING COMPUTERS & CASHIER!
  // =========================================================================
  const deskZ = cz + 4.35;
  const desk = new THREE.Mesh(tGeo(new THREE.BoxGeometry(9.6, 1.05, 1.45)), deskMat);
  desk.position.set(cx, 0.66, deskZ);
  desk.castShadow = true;
  group.add(desk);
  const deskTop = new THREE.Mesh(tGeo(new THREE.BoxGeometry(9.85, 0.1, 1.62)), marbleTopMat);
  deskTop.position.set(cx, 1.22, deskZ);
  group.add(deskTop);
  boxColliders.push({ minX: cx - 4.9, maxX: cx + 4.9, minZ: deskZ - 0.85, maxZ: deskZ + 0.85 });

  // 3 Computer Monitors displaying live car prices!
  const monTex = tTex(makeMonitorTex());
  const monScreenMat = tMat(new THREE.MeshBasicMaterial({ map: monTex }));
  [-3.1, 0, 3.1].forEach((ox) => {
    const stand = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.14, 0.28, 0.14)), frameMat);
    stand.position.set(cx + ox, 1.4, deskZ + 0.12);
    group.add(stand);
    const frame = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.18, 0.72, 0.08)), frameMat);
    frame.position.set(cx + ox, 1.72, deskZ + 0.12);
    group.add(frame);
    const screen = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(1.08, 0.62)), monScreenMat);
    screen.position.set(cx + ox, 1.72, deskZ + 0.07);
    screen.rotation.y = Math.PI; // Faces showroom visitors!
    group.add(screen);
    const kb = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.56, 0.04, 0.2)), frameMat);
    kb.position.set(cx + ox, 1.29, deskZ - 0.22);
    group.add(kb);
  });

  // Friendly Cashier NPC behind the computers
  const cashier = buildHumanCharacter(
    { tunic: "#0f6e6e", scarf: "#f2c94c", hair: "#2b1c12", satchel: "#111", trousers: "#1e2421", skin: "#ecc2a0" },
    textures.contactShadow,
    { build: "regular", hairStyle: "normal" },
  );
  cashier.root.position.set(cx, 0.14, deskZ + 1.15);
  cashier.root.rotation.y = Math.PI;
  group.add(cashier.root);
  rigs.push(cashier);

  const update = (elapsed: number, dt: number) => {
    for (let i = 0; i < rigs.length; i++) {
      rigs[i].updateAnimation({
        speedRatio: 0,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        playerY: 0,
        dt,
        elapsed: elapsed + i * 0.9,
      });
    }
  };

  const dispose = () => {
    rigs.forEach((r) => r.dispose());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    localTexs.forEach((t) => t.dispose());
  };

  return {
    group,
    boxColliders,
    zoneCenter: { x: cx, z: cz - sD / 2 - 1.5, radius: 13.5 },
    deliverySpot: { x: cx, z: cz - sD / 2 - 4.2, angle: Math.PI },
    update,
    dispose,
  };
}

export function getDealershipCarSpec(id: ShowroomCarId): DealershipCarSpec {
  return DEALERSHIP_CARS.find((c) => c.id === id) ?? DEALERSHIP_CARS[0];
}
