import * as THREE from "three";

export type CarModelKind = "tofas" | "fluence" | "bmw" | "mercedes";

export interface TrafficCarRuntime {
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  model: CarModelKind;
  label: string;
  x: number;
  z: number;
  direction: 1 | -1; // +1 eastbound (+x), -1 westbound (-x)
  speed: number;
  update: (dt: number, playerX: number, playerZ: number, onNearHonk: () => void) => void;
  dispose: () => void;
}

interface CarSpec {
  model: CarModelKind;
  label: string;
  plate: string;
  color: string;
  isTaxi?: boolean;
  laneZ: number;
  direction: 1 | -1;
  startX: number;
  speed: number;
  parked?: boolean;
}

const CAR_SPECS: CarSpec[] = [
  // Eastbound traffic lane (z = 3.3)
  { model: "tofas", label: "Tofaş Şahin", plate: "34 TFS 01", color: "#f1efe9", laneZ: 3.3, direction: 1, startX: -62, speed: 9.8 },
  { model: "tofas", label: "Tofaş Taksi", plate: "34 TKS 42", color: "#f2bf24", isTaxi: true, laneZ: 3.3, direction: 1, startX: -30, speed: 9.2 },
  { model: "bmw", label: "BMW 320i M-Sport", plate: "34 BMW 320", color: "#14488a", laneZ: 3.3, direction: 1, startX: 4, speed: 12.2 },
  { model: "tofas", label: "Tofaş Doğan SLX", plate: "06 SLX 92", color: "#9e2124", laneZ: 3.3, direction: 1, startX: 38, speed: 10.4 },
  { model: "mercedes", label: "Mercedes C200", plate: "34 AMG 200", color: "#c5cbd2", laneZ: 3.3, direction: 1, startX: 66, speed: 11.8 },

  // Westbound traffic lane (z = -0.1)
  { model: "fluence", label: "Renault Fluence", plate: "34 FLN 16", color: "#eeece6", laneZ: -0.1, direction: -1, startX: 62, speed: 10.8 },
  { model: "bmw", label: "BMW 520d", plate: "06 M 520", color: "#20242a", laneZ: -0.1, direction: -1, startX: 28, speed: 11.9 },
  { model: "tofas", label: "Tofaş Şahin", plate: "01 ADN 94", color: "#f2f0ea", laneZ: -0.1, direction: -1, startX: -12, speed: 9.5 },
  { model: "mercedes", label: "Mercedes E220", plate: "34 MBZ 22", color: "#171a1f", laneZ: -0.1, direction: -1, startX: -48, speed: 11.5 },

  // Parked curbside showcase cars (BMW, Mercedes, Tofaş & Fluence!)
  { model: "tofas", label: "Tofaş Şahin", plate: "34 SAH 93", color: "#f4f2ec", laneZ: 7.05, direction: 1, startX: -23.5, speed: 0, parked: true },
  { model: "bmw", label: "BMW 320i", plate: "34 BMW 01", color: "#134e94", laneZ: 7.05, direction: 1, startX: -12.8, speed: 0, parked: true },
  { model: "mercedes", label: "Mercedes C200", plate: "34 MRZ 99", color: "#1e2228", laneZ: 7.05, direction: -1, startX: 12.2, speed: 0, parked: true },
  { model: "fluence", label: "Renault Fluence", plate: "34 FLN 20", color: "#595e66", laneZ: 7.05, direction: -1, startX: 24.5, speed: 0, parked: true },
];

function makeLicensePlateTexture(plateText: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f4f4f2";
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = "#1446a0";
  ctx.fillRect(0, 0, 32, 64);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TR", 16, 44);
  ctx.strokeStyle = "#16181a";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = "#0e1012";
  ctx.font = "800 28px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(plateText, 144, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCarPaintSideTexture(
  baseHex: string,
  model: CarModelKind,
  isTaxi?: boolean,
): THREE.CanvasTexture {
  const w = 384;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Realistic sky-to-road metallic reflection gradient
  const sheen = ctx.createLinearGradient(0, 0, 0, h);
  sheen.addColorStop(0, "rgba(255,255,255,0.28)");
  sheen.addColorStop(0.24, "rgba(255,255,255,0.06)");
  sheen.addColorStop(0.46, "rgba(18,22,28,0.2)");
  sheen.addColorStop(0.55, "rgba(255,255,255,0.22)");
  sheen.addColorStop(0.84, "rgba(14,18,22,0.18)");
  sheen.addColorStop(1, "rgba(8,10,12,0.48)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Door shut lines & crisp character crease
  ctx.strokeStyle = "rgba(12,15,19,0.5)";
  ctx.lineWidth = 2;
  [120, 204, 282].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 10);
    ctx.lineTo(x + (model === "tofas" ? 0 : -6), h - 14);
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.moveTo(56, h - 18);
  ctx.lineTo(w - 56, h - 18);
  ctx.stroke();

  // Sharp body crease highlight
  ctx.fillStyle = "rgba(255,255,255,0.24)";
  ctx.fillRect(10, model === "tofas" ? 44 : 38, w - 20, 3);

  // Door handles
  [184, 258].forEach((hx) => {
    ctx.fillStyle = model === "tofas" ? "#191b1e" : "#d6dce2";
    ctx.fillRect(hx, 26, 20, 7);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(hx, 33, 20, 2.5);
  });

  // Side fender marker / BMW M-badge stripe
  if (model === "bmw") {
    ctx.fillStyle = "#1c69d4";
    ctx.fillRect(290, 44, 5, 10);
    ctx.fillStyle = "#0b2e5e";
    ctx.fillRect(295, 44, 5, 10);
    ctx.fillStyle = "#e01a22";
    ctx.fillRect(300, 44, 5, 10);
  } else {
    ctx.fillStyle = "#ea8c1e";
    ctx.fillRect(292, 44, 11, 6);
  }

  // Fuel filler cap
  ctx.strokeStyle = "rgba(18,20,24,0.5)";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(84, 28, 20, 18);

  if (isTaxi) {
    const sq = 11;
    for (let x = 116; x < 284; x += sq) {
      ctx.fillStyle = Math.floor(x / sq) % 2 === 0 ? "#181a1c" : "#f6f3ec";
      ctx.fillRect(x, 62, sq, sq);
      ctx.fillStyle = Math.floor(x / sq) % 2 === 0 ? "#f6f3ec" : "#181a1c";
      ctx.fillRect(x, 73, sq, sq);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeGrilleTexture(model: CarModelKind): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#101215";
  ctx.fillRect(0, 0, 256, 96);

  if (model === "bmw") {
    // Iconic BMW Twin Kidney Grille with vertical glossy slats & chrome surround!
    [48, 134].forEach((kx) => {
      ctx.fillStyle = "#08090b";
      ctx.beginPath();
      ctx.roundRect(kx, 10, 74, 76, 18);
      ctx.fill();
      ctx.strokeStyle = "#e2e7ed";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = "#2b3038";
      for (let s = 12; s < 64; s += 9) {
        ctx.fillRect(kx + s, 16, 4, 64);
      }
    });
    // Blue/white roundel hint above grille
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(128, 7, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c69d4";
    ctx.beginPath();
    ctx.arc(128, 7, 4, 0, Math.PI);
    ctx.fill();
  } else if (model === "mercedes") {
    // Iconic Mercedes-Benz diamond chrome grille + centered Three-Pointed Star!
    ctx.fillStyle = "#0b0d10";
    ctx.fillRect(10, 10, 236, 76);
    ctx.strokeStyle = "#dce2e8";
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 236, 76);
    // Horizontal chrome twin louver wing
    ctx.fillStyle = "#e6ebf0";
    ctx.fillRect(14, 42, 228, 11);
    // Outer ring
    ctx.fillStyle = "#0c0e11";
    ctx.beginPath();
    ctx.arc(128, 48, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#eef2f6";
    ctx.lineWidth = 6;
    ctx.stroke();
    // Three-pointed star
    ctx.strokeStyle = "#f2f5f8";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(128, 48);
      ctx.lineTo(128 + Math.cos(a) * 29, 48 + Math.sin(a) * 29);
      ctx.stroke();
    }
  } else if (model === "tofas") {
    for (let y = 8; y < 88; y += 13) {
      ctx.fillStyle = "#2b2f36";
      ctx.fillRect(6, y, 244, 6);
      ctx.fillStyle = "#0b0c0e";
      ctx.fillRect(6, y + 6, 244, 7);
    }
    ctx.fillStyle = "#0c0e11";
    ctx.fillRect(102, 16, 52, 62);
    ctx.strokeStyle = "#adb5bd";
    ctx.lineWidth = 3;
    ctx.strokeRect(104, 18, 48, 58);
    ctx.fillStyle = "#e1e5ea";
    ctx.fillRect(110, 26, 36, 9);
    ctx.fillRect(123, 26, 10, 44);
  } else {
    // Renault Fluence
    ctx.fillStyle = "#dde2e8";
    ctx.fillRect(0, 24, 256, 12);
    ctx.fillRect(16, 52, 224, 6);
    ctx.fillStyle = "#0e1013";
    ctx.beginPath();
    ctx.arc(128, 44, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8ecf0";
    ctx.beginPath();
    ctx.moveTo(128, 10);
    ctx.lineTo(154, 44);
    ctx.lineTo(128, 78);
    ctx.lineTo(102, 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1c2026";
    ctx.beginPath();
    ctx.moveTo(128, 24);
    ctx.lineTo(141, 44);
    ctx.lineTo(128, 64);
    ctx.lineTo(115, 44);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeHeadlightTexture(model: CarModelKind): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 80;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#12151a";
  ctx.fillRect(0, 0, 160, 80);

  if (model === "bmw") {
    // Iconic dual glowing BMW Angel Eyes LED DRL rings!
    [46, 114].forEach((cx) => {
      ctx.strokeStyle = "#f2f8ff";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, 42, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#cce8ff";
      ctx.beginPath();
      ctx.arc(cx, 42, 10, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (model === "mercedes") {
    // Sleek Mercedes LED eyebrow DRL + projector core
    ctx.strokeStyle = "#f4faff";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, 18);
    ctx.quadraticCurveTo(80, 10, 146, 26);
    ctx.stroke();
    ctx.fillStyle = "#eef6ff";
    ctx.fillRect(36, 36, 34, 24);
    ctx.fillRect(92, 36, 34, 24);
  } else {
    const grad = ctx.createRadialGradient(80, 40, 6, 80, 40, 72);
    grad.addColorStop(0, "#fffef4");
    grad.addColorStop(0.55, "#ebe8dc");
    grad.addColorStop(1, "#9aa0a6");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 80);
    ctx.strokeStyle = "rgba(80,90,100,0.28)";
    ctx.lineWidth = 2;
    for (let x = 8; x < 160; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, 4);
      ctx.lineTo(x, 76);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "#2b2f35";
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 156, 76);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeTailClusterTexture(model: CarModelKind): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 80;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#1b1d20";
  ctx.fillRect(0, 0, 160, 80);
  if (model === "tofas") {
    ctx.fillStyle = "#c91c22";
    ctx.fillRect(6, 6, 86, 68);
    ctx.fillStyle = "#e58917";
    ctx.fillRect(96, 6, 58, 34);
    ctx.fillStyle = "#eceae2";
    ctx.fillRect(96, 44, 58, 30);
  } else if (model === "bmw") {
    // Classic BMW L-shaped glowing red LED tailbars!
    ctx.fillStyle = "#9b0f18";
    ctx.fillRect(6, 6, 148, 68);
    ctx.fillStyle = "#ff2e38";
    ctx.fillRect(14, 16, 132, 12);
    ctx.fillRect(14, 38, 132, 12);
    ctx.fillRect(14, 52, 42, 14);
  } else if (model === "mercedes") {
    // Elegant Mercedes twin horizontal ruby LED ribbons
    ctx.fillStyle = "#7a0c14";
    ctx.fillRect(6, 6, 148, 68);
    ctx.fillStyle = "#ff424e";
    ctx.fillRect(14, 18, 132, 9);
    ctx.fillRect(14, 48, 132, 9);
    ctx.fillStyle = "#f2f0ea";
    ctx.fillRect(90, 32, 52, 10);
  } else {
    ctx.fillStyle = "#b8141c";
    ctx.fillRect(6, 6, 148, 68);
    ctx.fillStyle = "#ff4d4d";
    ctx.fillRect(14, 18, 132, 10);
    ctx.fillStyle = "#f2f0ea";
    ctx.fillRect(18, 44, 54, 16);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeWheelFaceTexture(model: CarModelKind): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  const cx = 96;
  const cy = 96;

  ctx.fillStyle = "#141619";
  ctx.fillRect(0, 0, 192, 192);
  ctx.fillStyle = "#1f2328";
  ctx.beginPath();
  ctx.arc(cx, cy, 93, 0, Math.PI * 2);
  ctx.fill();

  // Inner brake disc & caliper
  ctx.fillStyle = "#26292e";
  ctx.beginPath();
  ctx.arc(cx, cy, 65, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6e757e";
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();
  if (model === "bmw") {
    ctx.fillStyle = "#1c69d4"; // Blue M-Sport brake caliper!
    ctx.fillRect(cx + 22, cy - 16, 16, 32);
  } else if (model === "mercedes") {
    ctx.fillStyle = "#c92a2a"; // Red AMG brake caliper!
    ctx.fillRect(cx + 22, cy - 14, 15, 28);
  }

  ctx.strokeStyle = "#dfe4ea";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 63, 0, Math.PI * 2);
  ctx.stroke();

  if (model === "tofas") {
    ctx.fillStyle = "#dfe4ea";
    ctx.beginPath();
    ctx.arc(cx, cy, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#202428";
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
      ctx.rotate(a);
      ctx.fillRect(-10, -14, 20, 28);
      ctx.restore();
    }
  } else {
    const spokeCount = model === "bmw" ? 10 : model === "mercedes" ? 7 : 5;
    ctx.fillStyle = model === "bmw" ? "#d5dbe2" : "#e6ebf0";
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      if (model === "fluence") {
        ctx.fillRect(-7, -62, 5, 52);
        ctx.fillRect(2, -62, 5, 52);
      } else {
        ctx.fillRect(-4.5, -62, 9, 54);
      }
      ctx.restore();
    }
  }

  ctx.fillStyle = "#bfc6ce";
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = model === "bmw" ? "#1c69d4" : "#181a1e";
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeTaxiSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f4c430";
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = "#181a1c";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = "#15171a";
  ctx.font = "900 54px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TAKSİ", 128, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildTrafficCars(
  scene: THREE.Scene,
  contactShadowTex: THREE.Texture,
): TrafficCarRuntime[] {
  const MIN_X = -76;
  const MAX_X = 76;

  // Shared geometries & materials across ALL traffic cars -> massive FPS & VRAM boost!
  const sharedGeos: THREE.BufferGeometry[] = [];
  const sharedMats: THREE.Material[] = [];
  const sharedTexs: THREE.Texture[] = [];

  const sGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    sharedGeos.push(g);
    return g;
  };
  const sMat = <T extends THREE.Material>(m: T): T => {
    sharedMats.push(m);
    return m;
  };
  const sTex = <T extends THREE.Texture>(t: T): T => {
    sharedTexs.push(t);
    return t;
  };

  // Glossy automotive materials (MeshStandardMaterial with high envMapIntensity runs 2x faster than Physical clearcoat!)
  const blackPlasticMat = sMat(new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.72, metalness: 0.1 }));
  const darkCavityMat = sMat(new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.94 }));
  const tireMat = sMat(new THREE.MeshStandardMaterial({ color: 0x151719, roughness: 0.88 }));
  const chromeMat = sMat(new THREE.MeshStandardMaterial({ color: 0xe4e9ef, roughness: 0.14, metalness: 0.95, envMapIntensity: 1.5 }));
  const glassMat = sMat(
    new THREE.MeshStandardMaterial({
      color: 0x142230,
      roughness: 0.06,
      metalness: 0.68,
      envMapIntensity: 1.6,
      transparent: true,
      opacity: 0.84,
    }),
  );
  const interiorMat = sMat(new THREE.MeshStandardMaterial({ color: 0x1f2226, roughness: 0.86 }));
  const amberMat = sMat(new THREE.MeshStandardMaterial({ color: 0xea8c1e, emissive: 0xc26c0c, emissiveIntensity: 0.35, roughness: 0.2 }));
  const shadowMat = sMat(
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.56 }),
  );
  const taxiTex = sTex(makeTaxiSignTexture());
  const taxiSideMat = sMat(new THREE.MeshStandardMaterial({ map: taxiTex, emissive: 0xf2c94c, emissiveIntensity: 0.4 }));
  const taxiBaseMat = sMat(new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.3 }));

  // Cache per-model textures & materials
  const wheelMatCache = new Map<CarModelKind, THREE.MeshStandardMaterial>();
  const grilleMatCache = new Map<CarModelKind, THREE.MeshBasicMaterial>();
  const hlMatCache = new Map<CarModelKind, THREE.MeshStandardMaterial>();
  const tailMatCache = new Map<CarModelKind, THREE.MeshStandardMaterial>();

  (["tofas", "fluence", "bmw", "mercedes"] as CarModelKind[]).forEach((m) => {
    wheelMatCache.set(m, sMat(new THREE.MeshStandardMaterial({ map: sTex(makeWheelFaceTexture(m)), roughness: 0.22, metalness: 0.72 })));
    grilleMatCache.set(m, sMat(new THREE.MeshBasicMaterial({ map: sTex(makeGrilleTexture(m)) })));
    hlMatCache.set(
      m,
      sMat(
        new THREE.MeshStandardMaterial({
          map: sTex(makeHeadlightTexture(m)),
          emissive: m === "tofas" || m === "fluence" ? 0xffeaa0 : 0xdff2ff,
          emissiveIntensity: m === "bmw" || m === "mercedes" ? 0.58 : 0.38,
          roughness: 0.14,
        }),
      ),
    );
    tailMatCache.set(
      m,
      sMat(
        new THREE.MeshStandardMaterial({
          map: sTex(makeTailClusterTexture(m)),
          emissive: 0xa0121a,
          emissiveIntensity: 0.45,
          roughness: 0.16,
        }),
      ),
    );
  });

  // Shared sculpted sedan chassis ExtrudeGeometry (reused by Fluence, BMW, Mercedes!)
  const makeSedanGeo = (bodyZ: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(-2.22, 0.34);
    sh.lineTo(2.2, 0.34);
    sh.quadraticCurveTo(2.38, 0.48, 2.3, 0.74);
    sh.quadraticCurveTo(1.94, 0.96, 1.18, 0.98);
    sh.quadraticCurveTo(0.46, 1.48, -0.26, 1.5);
    sh.quadraticCurveTo(-1.08, 1.48, -1.68, 1.02);
    sh.quadraticCurveTo(-2.24, 0.98, -2.28, 0.68);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: bodyZ - 0.16,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.055,
      bevelSegments: 2,
    });
    g.translate(0, 0, -(bodyZ - 0.16) / 2);
    return sGeo(g);
  };
  const sedanBodyGeo = makeSedanGeo(1.86);

  const winShape = new THREE.Shape();
  winShape.moveTo(-1.34, 0.98);
  winShape.lineTo(0.9, 0.98);
  winShape.quadraticCurveTo(0.42, 1.38, -0.24, 1.4);
  winShape.quadraticCurveTo(-0.9, 1.38, -1.34, 0.98);
  const sedanWinGeo = sGeo(new THREE.ExtrudeGeometry(winShape, { depth: 1.9, bevelEnabled: false }));
  sedanWinGeo.translate(0, 0, -0.95);

  // Shared component geometries
  const wheelTofasGeo = sGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16));
  const wheelSedanGeo = sGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 16));
  const wheelWellGeo = sGeo(new THREE.CylinderGeometry(0.41, 0.41, 0.26, 12));
  const tofasLowerGeo = sGeo(new THREE.BoxGeometry(4.22, 0.56, 1.74));
  const tofasHoodGeo = sGeo(new THREE.BoxGeometry(1.4, 0.08, 1.7));
  const tofasTrunkGeo = sGeo(new THREE.BoxGeometry(0.96, 0.1, 1.7));
  const tofasRoofGeo = sGeo(new THREE.BoxGeometry(1.44, 0.08, 1.54));
  const tofasGlassGeo = sGeo(new THREE.BoxGeometry(1.56, 0.45, 1.52));
  const bumperGeo = sGeo(new THREE.BoxGeometry(0.28, 0.24, 1.84));
  const exhaustGeo = sGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 8));
  const shadowGeo = sGeo(new THREE.PlaneGeometry(5.2, 2.4));
  const plateGeo = sGeo(new THREE.PlaneGeometry(0.56, 0.14));
  const seatGeo = sGeo(new THREE.BoxGeometry(0.28, 0.42, 0.42));
  const dashGeo = sGeo(new THREE.BoxGeometry(0.44, 0.22, 1.32));
  const mirrorSedanGeo = sGeo(new THREE.BoxGeometry(0.2, 0.11, 0.24));
  const bPillarGeo = sGeo(new THREE.BoxGeometry(0.11, 0.4, 1.92));
  const grillePlaneGeo = sGeo(new THREE.PlaneGeometry(0.96, 0.26));
  const hlSedanGeo = sGeo(new THREE.BoxGeometry(0.12, 0.17, 0.44));
  const tlSedanGeo = sGeo(new THREE.PlaneGeometry(0.48, 0.22));
  const taxiBoxGeo = sGeo(new THREE.BoxGeometry(0.24, 0.18, 0.62));
  const sidePanelGeo = sGeo(new THREE.PlaneGeometry(3.2, 0.56));
  const sharkFinGeo = sGeo(new THREE.ConeGeometry(0.055, 0.15, 4));

  let remainingCars = CAR_SPECS.length;

  return CAR_SPECS.map((spec) => {
    const root = new THREE.Group();
    const localMats: THREE.Material[] = [];
    const localTexs: THREE.Texture[] = [];
    const wheels: THREE.Group[] = [];

    const lMat = <T extends THREE.Material>(m: T): T => {
      localMats.push(m);
      return m;
    };
    const lTex = <T extends THREE.Texture>(t: T): T => {
      localTexs.push(t);
      return t;
    };

    const isTofas = spec.model === "tofas";
    const isLuxury = spec.model === "bmw" || spec.model === "mercedes";

    const bodyMat = lMat(
      new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: isTofas ? 0.26 : isLuxury ? 0.13 : 0.18,
        metalness: isTofas ? 0.25 : isLuxury ? 0.78 : 0.58,
        envMapIntensity: isLuxury ? 1.55 : 1.25,
      }),
    );
    const sidePaintMat = lMat(
      new THREE.MeshStandardMaterial({
        map: lTex(makeCarPaintSideTexture(spec.color, spec.model, spec.isTaxi)),
        roughness: isTofas ? 0.26 : 0.15,
        metalness: isTofas ? 0.24 : isLuxury ? 0.72 : 0.52,
        envMapIntensity: 1.4,
      }),
    );
    const plateMat = lMat(new THREE.MeshBasicMaterial({ map: lTex(makeLicensePlateTexture(spec.plate)) }));

    // Interior seats & dash visible through glossy tinted windows
    const dash = new THREE.Mesh(dashGeo, interiorMat);
    dash.position.set(0.55, 0.98, 0);
    root.add(dash);
    [-0.36, 0.36].forEach((sz) => {
      const seat = new THREE.Mesh(seatGeo, interiorMat);
      seat.position.set(-0.08, 1.07, sz);
      seat.rotation.z = 0.16;
      root.add(seat);
    });

    const wheelZ = isTofas ? 0.85 : 0.93;
    const wheelR = isTofas ? 0.34 : 0.36;

    // Recessed dark wheel wells
    [1.3, -1.3].forEach((wx) => {
      [-wheelZ + 0.12, wheelZ - 0.12].forEach((wz) => {
        const well = new THREE.Mesh(wheelWellGeo, darkCavityMat);
        well.rotation.x = Math.PI / 2;
        well.position.set(wx, wheelR + 0.02, wz);
        root.add(well);
      });
    });

    if (isTofas) {
      // TOFAŞ KUŞ SERİSİ (ŞAHİN / DOĞAN SLX / TAKSİ)
      const bodyZ = 1.74;
      const lower = new THREE.Mesh(tofasLowerGeo, [bodyMat, bodyMat, bodyMat, darkCavityMat, sidePaintMat, sidePaintMat]);
      lower.position.set(0, 0.62, 0);
      lower.castShadow = true;
      lower.receiveShadow = true;
      root.add(lower);

      const hood = new THREE.Mesh(tofasHoodGeo, bodyMat);
      hood.position.set(1.38, 0.92, 0);
      hood.rotation.z = -0.04;
      root.add(hood);

      const trunk = new THREE.Mesh(tofasTrunkGeo, bodyMat);
      trunk.position.set(-1.62, 0.92, 0);
      root.add(trunk);

      const roof = new THREE.Mesh(tofasRoofGeo, bodyMat);
      roof.position.set(-0.24, 1.49, 0);
      roof.castShadow = true;
      root.add(roof);

      const sideGlass = new THREE.Mesh(tofasGlassGeo, glassMat);
      sideGlass.position.set(-0.22, 1.2, 0);
      root.add(sideGlass);

      [-1, 1].forEach((sz) => {
        const mirror = new THREE.Mesh(mirrorSedanGeo, blackPlasticMat);
        mirror.position.set(0.45, 0.96, sz * (bodyZ / 2 + 0.1));
        root.add(mirror);
        const strip = new THREE.Mesh(sGeo(new THREE.BoxGeometry(3.78, 0.075, 0.04)), blackPlasticMat);
        strip.position.set(0, 0.56, sz * (bodyZ / 2 + 0.01));
        root.add(strip);
      });

      const fBumper = new THREE.Mesh(bumperGeo, blackPlasticMat);
      fBumper.position.set(2.16, 0.41, 0);
      root.add(fBumper);
      const rBumper = new THREE.Mesh(bumperGeo, blackPlasticMat);
      rBumper.position.set(-2.16, 0.41, 0);
      root.add(rBumper);

      const grille = new THREE.Mesh(sGeo(new THREE.PlaneGeometry(0.86, 0.22)), grilleMatCache.get("tofas")!);
      grille.rotation.y = Math.PI / 2;
      grille.position.set(2.12, 0.72, 0);
      root.add(grille);

      [-0.59, 0.59].forEach((lz) => {
        const hl = new THREE.Mesh(sGeo(new THREE.BoxGeometry(0.06, 0.22, 0.31)), hlMatCache.get("tofas")!);
        hl.position.set(2.11, 0.72, lz);
        root.add(hl);
        const sig = new THREE.Mesh(sGeo(new THREE.BoxGeometry(0.08, 0.22, 0.1)), amberMat);
        sig.position.set(2.1, 0.72, lz + (lz > 0 ? 0.2 : -0.2));
        root.add(sig);
        const tl = new THREE.Mesh(sGeo(new THREE.PlaneGeometry(0.36, 0.2)), tailMatCache.get("tofas")!);
        tl.rotation.y = -Math.PI / 2;
        tl.position.set(-2.14, 0.74, lz);
        root.add(tl);
      });

      const exhaust = new THREE.Mesh(exhaustGeo, chromeMat);
      exhaust.rotation.z = Math.PI / 2;
      exhaust.position.set(-2.24, 0.27, -0.58);
      root.add(exhaust);

      const fPlate = new THREE.Mesh(plateGeo, plateMat);
      fPlate.rotation.y = Math.PI / 2;
      fPlate.position.set(2.31, 0.42, 0);
      root.add(fPlate);
      const rPlate = new THREE.Mesh(plateGeo, plateMat);
      rPlate.rotation.y = -Math.PI / 2;
      rPlate.position.set(-2.15, 0.74, 0);
      root.add(rPlate);
    } else {
      // REALISTIC BMW / MERCEDES / RENAULT FLUENCE SEDAN
      const bodyZ = 1.86;
      const body = new THREE.Mesh(sedanBodyGeo, bodyMat);
      body.castShadow = true;
      body.receiveShadow = true;
      root.add(body);

      [-1, 1].forEach((sz) => {
        const panel = new THREE.Mesh(sidePanelGeo, sidePaintMat);
        panel.position.set(0, 0.67, sz * (bodyZ / 2 + 0.01));
        if (sz < 0) panel.rotation.y = Math.PI;
        root.add(panel);
        const mirror = new THREE.Mesh(mirrorSedanGeo, bodyMat);
        mirror.position.set(0.55, 0.97, sz * (bodyZ / 2 + 0.11));
        root.add(mirror);
        const chromeTrim = new THREE.Mesh(sGeo(new THREE.BoxGeometry(2.2, 0.032, 0.02)), chromeMat);
        chromeTrim.position.set(-0.22, 0.99, sz * (bodyZ / 2 + 0.025));
        root.add(chromeTrim);
      });

      const glass = new THREE.Mesh(sedanWinGeo, glassMat);
      root.add(glass);

      const bPillar = new THREE.Mesh(bPillarGeo, blackPlasticMat);
      bPillar.position.set(-0.2, 1.2, 0);
      root.add(bPillar);

      const grille = new THREE.Mesh(grillePlaneGeo, grilleMatCache.get(spec.model)!);
      grille.rotation.y = Math.PI / 2;
      grille.position.set(2.36, 0.68, 0);
      root.add(grille);

      // Sporty lower front bumper air intake
      const intake = new THREE.Mesh(sGeo(new THREE.BoxGeometry(0.06, 0.15, 1.28)), blackPlasticMat);
      intake.position.set(2.34, 0.42, 0);
      root.add(intake);

      [-0.64, 0.64].forEach((lz) => {
        const hl = new THREE.Mesh(hlSedanGeo, hlMatCache.get(spec.model)!);
        hl.position.set(2.28, 0.74, lz);
        hl.rotation.y = lz > 0 ? -0.22 : 0.22;
        root.add(hl);

        const tl = new THREE.Mesh(tlSedanGeo, tailMatCache.get(spec.model)!);
        tl.rotation.y = -Math.PI / 2 + (lz > 0 ? 0.14 : -0.14);
        tl.position.set(-2.31, 0.81, lz);
        root.add(tl);
      });

      // Rear diffuser + twin chrome exhaust tips on BMW & Mercedes!
      const diffuser = new THREE.Mesh(sGeo(new THREE.BoxGeometry(0.1, 0.18, 1.52)), blackPlasticMat);
      diffuser.position.set(-2.29, 0.37, 0);
      root.add(diffuser);
      const exhaustOffsets = isLuxury ? [-0.56, 0.56] : [-0.58];
      exhaustOffsets.forEach((ez) => {
        const pipe = new THREE.Mesh(exhaustGeo, chromeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(-2.36, 0.31, ez);
        root.add(pipe);
      });

      // Mercedes upright star hood emblem hint!
      if (spec.model === "mercedes") {
        const emblem = new THREE.Mesh(sGeo(new THREE.TorusGeometry(0.05, 0.01, 6, 12)), chromeMat);
        emblem.position.set(2.14, 0.96, 0);
        emblem.rotation.y = Math.PI / 2;
        root.add(emblem);
      }

      const sharkFin = new THREE.Mesh(sharkFinGeo, bodyMat);
      sharkFin.position.set(-0.92, 1.55, 0);
      root.add(sharkFin);

      const fPlate = new THREE.Mesh(plateGeo, plateMat);
      fPlate.rotation.y = Math.PI / 2;
      fPlate.position.set(2.38, 0.49, 0);
      root.add(fPlate);
      const rPlate = new THREE.Mesh(plateGeo, plateMat);
      rPlate.rotation.y = -Math.PI / 2;
      rPlate.position.set(-2.35, 0.67, 0);
      root.add(rPlate);
    }

    if (spec.isTaxi) {
      const taxiSign = new THREE.Mesh(taxiBoxGeo, [taxiSideMat, taxiSideMat, taxiBaseMat, taxiBaseMat, taxiBaseMat, taxiBaseMat]);
      taxiSign.position.set(-0.14, 1.62, 0);
      root.add(taxiSign);
    }

    // 4 Spinning Wheels (no castShadow on individual wheels -> saves 44 shadow draws!)
    const wGeo = isTofas ? wheelTofasGeo : wheelSedanGeo;
    const wFaceMat = wheelMatCache.get(spec.model)!;
    [
      [1.3, wheelZ],
      [1.3, -wheelZ],
      [-1.3, wheelZ],
      [-1.3, -wheelZ],
    ].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wheelR, wz);
      const tire = new THREE.Mesh(wGeo, [tireMat, wFaceMat, wFaceMat]);
      tire.rotation.x = Math.PI / 2;
      wg.add(tire);
      root.add(wg);
      wheels.push(wg);
    });

    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.renderOrder = 2;

    let x = spec.startX;
    const z = spec.laneZ;
    let honkCooldown = 0;

    root.position.set(x, 0.02, z);
    root.rotation.y = spec.direction === 1 ? 0 : Math.PI;
    contactShadow.position.set(x, 0.032, z);
    scene.add(root);
    scene.add(contactShadow);

    const update: TrafficCarRuntime["update"] = (dt, playerX, playerZ, onNearHonk) => {
      if (spec.parked) return;
      if (honkCooldown > 0) honkCooldown -= dt;

      const aheadDistX = (playerX - x) * spec.direction;
      const lateralDist = Math.abs(playerZ - z);
      const blockedByPlayer = aheadDistX > 1.2 && aheadDistX < 6.8 && lateralDist < 1.65;

      const curSpeed = blockedByPlayer ? 0 : spec.speed;
      if (blockedByPlayer && honkCooldown <= 0) {
        honkCooldown = 3.2;
        onNearHonk();
      }

      x += spec.direction * curSpeed * dt;
      if (spec.direction === 1 && x > MAX_X) x = MIN_X;
      if (spec.direction === -1 && x < MIN_X) x = MAX_X;

      root.position.set(x, 0.02, z);
      contactShadow.position.set(x, 0.032, z);

      const spinDelta = (curSpeed / wheelR) * dt;
      for (const w of wheels) {
        w.rotation.z -= spinDelta;
      }
    };

    const dispose = () => {
      scene.remove(root);
      scene.remove(contactShadow);
      localMats.forEach((m) => m.dispose());
      localTexs.forEach((t) => t.dispose());
      remainingCars -= 1;
      if (remainingCars <= 0) {
        sharedGeos.forEach((g) => g.dispose());
        sharedMats.forEach((m) => m.dispose());
        sharedTexs.forEach((t) => t.dispose());
      }
    };

    return {
      root,
      contactShadow,
      model: spec.model,
      label: spec.label,
      get x() {
        return x;
      },
      z,
      direction: spec.direction,
      speed: spec.speed,
      update,
      dispose,
    };
  });
}
