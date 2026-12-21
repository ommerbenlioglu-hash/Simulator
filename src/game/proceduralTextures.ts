import * as THREE from "three";

export interface ProceduralTextureSet {
  flagstone: THREE.CanvasTexture;
  kilitPlaza: THREE.CanvasTexture;
  kilitPlazaBump: THREE.CanvasTexture;
  sandPath: THREE.CanvasTexture;
  meadowGrass: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  limestoneWall: THREE.CanvasTexture;
  treeBark: THREE.CanvasTexture;
  treeBarkBump: THREE.CanvasTexture;
  leafCanopy: THREE.CanvasTexture;
  brickFacade: THREE.CanvasTexture;
  veinedMarble: THREE.CanvasTexture;
  woodGrain: THREE.CanvasTexture;
  sneakerPattern: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX: number,
  repeatY: number,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Seeded deterministic pseudo-random helper so procedural textures never flicker or vary across reloads.
 */
function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Iconic Turkish interlocking concrete cobblestone ("kilit taşı") with terracotta/red stripes!
 */
function makeKilitPlazaCanvases(): { color: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  const rand = seededRand(20261220);

  // Dark weathered mortar joints between stones
  ctx.fillStyle = "#4d4b48";
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#181818";
  bCtx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 16;
  const cellW = size / cols;
  const cellH = size / rows;

  const drawInterlockStone = (
    target: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    inset: number,
  ) => {
    const ix = x + inset;
    const iy = y + inset;
    const iw = w - inset * 2;
    const ih = h - inset * 2;
    const neck = ih * 0.22;
    target.fillStyle = fill;
    target.beginPath();
    target.moveTo(ix + 2, iy);
    target.lineTo(ix + iw - 2, iy);
    target.lineTo(ix + iw, iy + neck);
    target.lineTo(ix + iw - 3, iy + ih * 0.5);
    target.lineTo(ix + iw, iy + ih - neck);
    target.lineTo(ix + iw - 2, iy + ih);
    target.lineTo(ix + 2, iy + ih);
    target.lineTo(ix, iy + ih - neck);
    target.lineTo(ix + 3, iy + ih * 0.5);
    target.lineTo(ix, iy + neck);
    target.closePath();
    target.fill();
  };

  for (let r = 0; r < rows; r++) {
    const offsetX = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let c = -1; c <= cols; c++) {
      // Terracotta red accent band running straight along column 0 and column 4!
      const colMod = ((c % cols) + cols) % cols;
      const isRedBand = colMod === 2 || colMod === 6;

      const x = c * cellW + offsetX;
      const y = r * cellH;
      const v = (rand() - 0.5) * 18;

      let fill: string;
      let hi: string;
      if (isRedBand) {
        const rr = Math.round(172 + v);
        const gg = Math.round(92 + v * 0.7);
        const bb = Math.round(78 + v * 0.6);
        fill = `rgb(${rr}, ${gg}, ${bb})`;
        hi = `rgba(235, 165, 148, 0.25)`;
      } else {
        const base = Math.round(166 + v);
        fill = `rgb(${base}, ${base - 3}, ${base - 8})`;
        hi = `rgba(240, 236, 228, 0.22)`;
      }

      drawInterlockStone(ctx, x, y, cellW, cellH, fill, 2.2);
      // Inner bevel highlight for tactile 3D relief
      ctx.strokeStyle = hi;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Bump height (raised stone plateau)
      const bv = Math.round(205 + (rand() - 0.5) * 32);
      drawInterlockStone(bCtx, x, y, cellW, cellH, `rgb(${bv},${bv},${bv})`, 2.8);
    }
  }

  // Subtle gritty urban dust & weathering speckles
  for (let i = 0; i < 2600; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const light = rand() > 0.55;
    ctx.fillStyle = light ? "rgba(255,250,242,0.08)" : "rgba(42,38,34,0.11)";
    ctx.fillRect(px, py, 2 + rand() * 2, 1.5 + rand() * 1.5);
  }

  return { color: colorCanvas, bump: bumpCanvas };
}

function makeFlagstoneCanvas(): HTMLCanvasElement {
  return makeKilitPlazaCanvases().color;
}

function makeTreeBarkCanvases(): { color: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const w = 256;
  const h = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;

  const rand = seededRand(994411);

  ctx.fillStyle = "#5c4632";
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = "#7f7f7f";
  bCtx.fillRect(0, 0, w, h);

  // Deep vertical furrowed bark ridges
  for (let i = 0; i < 85; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rw = 4 + rand() * 10;
    const rh = 40 + rand() * 120;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? `rgba(52,36,22,${0.4 + rand() * 0.35})` : `rgba(128,104,78,${0.32 + rand() * 0.25})`;
    ctx.fillRect(x, y, rw, rh);
    if (y + rh > h) ctx.fillRect(x, y - h, rw, rh);

    bCtx.fillStyle = dark ? "rgba(35,35,35,0.65)" : "rgba(215,215,215,0.5)";
    bCtx.fillRect(x, y, rw, rh);
  }

  // Subtle horizontal bark cracks & mossy touch
  for (let i = 0; i < 120; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = "rgba(38,26,16,0.45)";
    ctx.fillRect(x, y, 8 + rand() * 14, 1.5);
  }
  for (let i = 0; i < 24; i++) {
    const x = rand() * w;
    const y = h * 0.55 + rand() * h * 0.45;
    ctx.fillStyle = "rgba(86,108,58,0.22)";
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + rand() * 10, 12 + rand() * 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return { color: colorCanvas, bump: bumpCanvas };
}

/**
 * Dense painterly leafy foliage texture so rounded canopies look rich, organic & full of individual leaves!
 */
function makeLeafCanopyCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRand(448822);

  // Deep shaded green interior base
  ctx.fillStyle = "#263f1c";
  ctx.fillRect(0, 0, size, size);

  const greens = [
    "#2f4f20",
    "#3a6026",
    "#46732d",
    "#538433",
    "#63943c",
    "#72a445",
    "#82b04e",
  ];

  // Layered leaf clusters across entire tile (wrapped at edges for seamless tiling)
  for (let i = 0; i < 680; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 5 + rand() * 9;
    const ry = 3.5 + rand() * 6;
    const angle = rand() * Math.PI;
    // Slight brighter bias toward higher index for layered depth
    const colIdx = Math.min(greens.length - 1, Math.floor((i / 680) * greens.length));
    ctx.fillStyle = greens[colIdx];

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (cx + ox > -20 && cx + ox < size + 20 && cy + oy > -20 && cy + oy < size + 20) {
          ctx.save();
          ctx.translate(cx + ox, cy + oy);
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  return canvas;
}

function makeBrickFacadeCanvas(): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRand(515151);

  ctx.fillStyle = "#7a6658";
  ctx.fillRect(0, 0, size, size);

  const brickH = 18;
  const brickW = 46;
  const rows = Math.ceil(size / brickH);
  const cols = Math.ceil(size / brickW) + 1;

  for (let r = 0; r < rows; r++) {
    const shift = r % 2 === 0 ? 0 : brickW * 0.5;
    for (let c = -1; c < cols; c++) {
      const v = (rand() - 0.5) * 28;
      const red = Math.round(148 + v);
      const grn = Math.round(78 + v * 0.65);
      const blu = Math.round(58 + v * 0.5);
      ctx.fillStyle = `rgb(${red},${grn},${blu})`;
      ctx.fillRect(c * brickW + shift + 1.5, r * brickH + 1.5, brickW - 3, brickH - 3);
    }
  }

  // Subtle grime & weathering gradient
  const grime = ctx.createLinearGradient(0, 0, 0, size);
  grime.addColorStop(0, "rgba(35,28,22,0.18)");
  grime.addColorStop(0.5, "rgba(0,0,0,0)");
  grime.addColorStop(1, "rgba(42,32,24,0.22)");
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, size, size);

  return canvas;
}

function makeVeinedMarbleCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRand(772299);

  ctx.fillStyle = "#dcd6cc";
  ctx.fillRect(0, 0, size, size);

  // Soft cloudy stone mottling
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 36;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,252,246,0.22)" : "rgba(155,148,136,0.16)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle diagonal marble veins
  ctx.strokeStyle = "rgba(128,120,108,0.28)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += 18 + (rand() - 0.3) * 20;
      y += 10 + (rand() - 0.45) * 26;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return canvas;
}

function makeWoodGrainCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRand(616161);

  ctx.fillStyle = "#6c4327";
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const v = Math.round((rand() - 0.5) * 24 + Math.sin(y * 0.25) * 8);
    ctx.fillStyle = `rgb(${108 + v}, ${67 + Math.round(v * 0.7)}, ${39 + Math.round(v * 0.5)})`;
    ctx.fillRect(0, y, size, 2);
  }
  return canvas;
}

function makeSneakerPatternCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  // Dark athletic sneaker base with crisp white wave stripes (matches screenshot vibes!)
  ctx.fillStyle = "#222428";
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = "#e6e8ec";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, 42);
  ctx.bezierCurveTo(36, 18, 72, 48, 120, 26);
  ctx.stroke();
  ctx.strokeStyle = "#b0b6be";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(8, 52);
  ctx.bezierCurveTo(42, 30, 82, 54, 120, 38);
  ctx.stroke();
  ctx.fillStyle = "#e46b32";
  ctx.fillRect(96, 48, 14, 6);
  return canvas;
}

function makeSandPathCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRand(121212);

  ctx.fillStyle = "#d9c5a2";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1 + rand() * 2.2;
    ctx.fillStyle = i % 4 === 0 ? "rgba(255,248,232,0.34)" : "rgba(148,118,80,0.22)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 36; i++) {
    const px = rand() * 490 + 11;
    const py = rand() * 490 + 11;
    ctx.fillStyle = i % 2 === 0 ? "rgba(164, 148, 124, 0.65)" : "rgba(206, 194, 174, 0.7)";
    ctx.beginPath();
    ctx.ellipse(px, py, 5 + rand() * 4, 3 + rand() * 3, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

function makeMeadowGrassCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRand(343434);

  ctx.fillStyle = "#5c7d42";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 110; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rad = 20 + rand() * 34;
    ctx.fillStyle = i % 2 === 0 ? "rgba(74, 108, 46, 0.28)" : "rgba(116, 146, 74, 0.24)";
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 1100; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.strokeStyle = i % 3 === 0 ? "rgba(148, 178, 92, 0.42)" : "rgba(56, 80, 34, 0.35)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y - 5 - rand() * 6);
    ctx.stroke();
  }

  return canvas;
}

function makeTerracottaCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#b55a38";
  ctx.fillRect(0, 0, 256, 256);

  const cols = 8;
  const w = 256 / cols;
  for (let c = 0; c < cols; c++) {
    const grad = ctx.createLinearGradient(c * w, 0, (c + 1) * w, 0);
    grad.addColorStop(0, "#833b20");
    grad.addColorStop(0.5, "#cb7046");
    grad.addColorStop(1, "#7d371e");
    ctx.fillStyle = grad;
    ctx.fillRect(c * w, 0, w, 256);
  }
  for (let r = 0; r < 6; r++) {
    ctx.fillStyle = "rgba(50, 20, 8, 0.28)";
    ctx.fillRect(0, r * 42 + 40, 256, 3);
  }

  return canvas;
}

function makeLimestoneWallCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#cfc3ad";
  ctx.fillRect(0, 0, 512, 256);

  const rows = 4;
  const h = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const shift = r % 2 === 0 ? 0 : 48;
    for (let c = -1; c < 6; c++) {
      const shade = 208 + ((r * 17 + c * 23) % 18) - 9;
      ctx.fillStyle = `rgb(${shade}, ${shade - 10}, ${shade - 24})`;
      ctx.fillRect(c * 96 + shift + 2, r * h + 2, 92, h - 4);
      ctx.strokeStyle = "rgba(116, 102, 82, 0.34)";
      ctx.lineWidth = 2;
      ctx.strokeRect(c * 96 + shift + 2, r * h + 2, 92, h - 4);
    }
  }

  return canvas;
}

function makeContactShadowCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, "rgba(22, 26, 22, 0.56)");
  grad.addColorStop(0.55, "rgba(22, 26, 22, 0.25)");
  grad.addColorStop(1, "rgba(22, 26, 22, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const kilit = makeKilitPlazaCanvases();
  const kilitPlaza = finalizeTexture(kilit.color, maxAnisotropy, 16, 4, true);
  const kilitPlazaBump = finalizeTexture(kilit.bump, maxAnisotropy, 16, 4, false);

  const bark = makeTreeBarkCanvases();
  const treeBark = finalizeTexture(bark.color, maxAnisotropy, 2, 2, true);
  const treeBarkBump = finalizeTexture(bark.bump, maxAnisotropy, 2, 2, false);

  const flagstone = finalizeTexture(makeFlagstoneCanvas(), maxAnisotropy, 3, 3, true);
  const sandPath = finalizeTexture(makeSandPathCanvas(), maxAnisotropy, 5, 5, true);
  const meadowGrass = finalizeTexture(makeMeadowGrassCanvas(), maxAnisotropy, 22, 22, true);
  const terracotta = finalizeTexture(makeTerracottaCanvas(), maxAnisotropy, 2, 1, true);
  const limestoneWall = finalizeTexture(makeLimestoneWallCanvas(), maxAnisotropy, 3, 1, true);
  const leafCanopy = finalizeTexture(makeLeafCanopyCanvas(), maxAnisotropy, 2, 2, true);
  const brickFacade = finalizeTexture(makeBrickFacadeCanvas(), maxAnisotropy, 3, 2, true);
  const veinedMarble = finalizeTexture(makeVeinedMarbleCanvas(), maxAnisotropy, 2, 1, true);
  const woodGrain = finalizeTexture(makeWoodGrainCanvas(), maxAnisotropy, 2, 1, true);
  const sneakerPattern = finalizeTexture(makeSneakerPatternCanvas(), maxAnisotropy, 1, 1, true);

  const contactShadow = new THREE.CanvasTexture(makeContactShadowCanvas());
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  return {
    flagstone,
    kilitPlaza,
    kilitPlazaBump,
    sandPath,
    meadowGrass,
    terracotta,
    limestoneWall,
    treeBark,
    treeBarkBump,
    leafCanopy,
    brickFacade,
    veinedMarble,
    woodGrain,
    sneakerPattern,
    contactShadow,
    dispose: () => {
      flagstone.dispose();
      kilitPlaza.dispose();
      kilitPlazaBump.dispose();
      sandPath.dispose();
      meadowGrass.dispose();
      terracotta.dispose();
      limestoneWall.dispose();
      treeBark.dispose();
      treeBarkBump.dispose();
      leafCanopy.dispose();
      brickFacade.dispose();
      veinedMarble.dispose();
      woodGrain.dispose();
      sneakerPattern.dispose();
      contactShadow.dispose();
    },
  };
}
