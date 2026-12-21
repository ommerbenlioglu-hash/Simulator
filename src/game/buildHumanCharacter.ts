import * as THREE from "three";
import type { CharacterPalette, HairStyleId } from "../types";

export interface HumanRigOptions {
  build?: "muscular" | "broad" | "regular" | "slim";
  hairStyle?: HairStyleId;
  hasBeard?: boolean;
  isSeated?: boolean;
  holdsCoffee?: boolean;
  isBarberCutting?: boolean;
  hasSunglasses?: boolean;
  hasChain?: boolean;
  hasTracksuitStripes?: boolean;
  hasCrossbodyBag?: boolean;
  hasBucketHat?: boolean;
  sneakerTexture?: THREE.Texture;
  uniformMode?: "default" | "pizzaci" | "police" | "courier";
  courierColor?: number;
  isEatingProp?: boolean;
  gender?: "male" | "female";
}

export interface HumanCharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  contactShadow: THREE.Mesh;
  materials: {
    tunic: THREE.MeshStandardMaterial;
    scarf: THREE.MeshStandardMaterial;
    hair: THREE.MeshStandardMaterial;
    satchel: THREE.MeshStandardMaterial;
    trousers: THREE.MeshStandardMaterial;
    skin: THREE.MeshStandardMaterial;
  };
  applyPalette: (palette: CharacterPalette) => void;
  setHairStyle: (style: HairStyleId) => void;
  setHoldingCoffee: (active: boolean) => void;
  setUniformMode: (mode: "default" | "pizzaci" | "police" | "courier") => void;
  updateAnimation: (params: {
    speedRatio: number;
    isSprinting: boolean;
    isGrounded: boolean;
    verticalVelocity: number;
    playerY: number;
    dt: number;
    elapsed: number;
    isRiding?: boolean;
    isSeatedPose?: boolean;
    isDrinking?: boolean;
    isEating?: boolean;
    isPetting?: boolean;
    attackType?: "punch" | "kick" | null;
    attackProgress?: number;
    hitRecoil?: number;
    isKnockedDown?: boolean;
  }) => void;
  triggerLandingSquash: () => void;
  dispose: () => void;
}

export function buildHumanCharacter(
  initialPalette: CharacterPalette,
  contactShadowTex: THREE.Texture,
  options: HumanRigOptions = {},
): HumanCharacterRig {
  const build = options.build ?? "muscular";
  const isSeated = options.isSeated ?? false;
  const holdsCoffee = options.holdsCoffee ?? false;
  const isBarberCutting = options.isBarberCutting ?? false;

  const shoulderScale =
    build === "muscular" ? 1.24 : build === "broad" ? 1.18 : build === "slim" ? 0.92 : 1.04;
  const armThickness =
    build === "muscular" ? 1.26 : build === "broad" ? 1.16 : build === "slim" ? 0.88 : 1.0;
  const legThickness =
    build === "muscular" ? 1.14 : build === "broad" ? 1.12 : build === "slim" ? 0.92 : 1.0;
  const waistScale =
    build === "muscular" ? 0.96 : build === "broad" ? 1.22 : build === "slim" ? 0.86 : 1.0;

  const root = new THREE.Group();
  root.name = "HumanCharacterRoot";

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const allMaterials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    allMaterials.push(m);
    return m;
  };

  // Realistic varied PBR roughness & metalness across skin, cotton, denim, leather, metal
  const tunicMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.tunic),
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const scarfMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.scarf),
      roughness: 0.84,
      metalness: 0.0,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.hair),
      roughness: 0.65,
      metalness: 0.04,
    }),
  );
  const fadeSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.hair).lerp(new THREE.Color(initialPalette.skin), 0.55),
      roughness: 0.72,
      metalness: 0.02,
    }),
  );
  const satchelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.satchel),
      roughness: 0.52,
      metalness: 0.08,
    }),
  );
  const trousersMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.trousers),
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.skin),
      roughness: 0.62,
      metalness: 0.0,
    }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: options.sneakerTexture ? 0xffffff : 0x26282c,
      map: options.sneakerTexture ?? null,
      roughness: 0.56,
      metalness: 0.05,
    }),
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d4d8,
      roughness: 0.22,
      metalness: 0.9,
    }),
  );
  const cupMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6f3ec,
      roughness: 0.2,
      metalness: 0.05,
    }),
  );
  const coffeeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a2010,
      roughness: 0.15,
    }),
  );
  const eyeWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfcfbf7, roughness: 0.2 }));
  const eyeDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1e1c, roughness: 0.16 }));

  const enableShadow = (mesh: THREE.Mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Contact shadow
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    }),
  );
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 1.18)), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.renderOrder = 2;

  // --- LEGS ---
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.145, 0.8, 0);

    const thigh = enableShadow(
      new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.092 * legThickness, 0.36, 6, 12)),
        trousersMat,
      ),
    );
    thigh.position.y = -0.24;
    pivot.add(thigh);

    const calf = enableShadow(
      new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.088 * legThickness, 0.078 * legThickness, 0.24, 12)),
        trousersMat,
      ),
    );
    calf.position.y = -0.52;
    pivot.add(calf);

    const shoe = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18 * legThickness, 0.145, 0.31)), shoeMat),
    );
    shoe.position.set(0, -0.705, 0.065);
    pivot.add(shoe);

    const toeCap = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.088 * legThickness, 10, 8)), shoeMat),
    );
    toeCap.scale.set(0.95, 0.72, 1.15);
    toeCap.position.set(0, -0.72, 0.2);
    pivot.add(toeCap);

    const sole = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.192 * legThickness, 0.045, 0.34)),
      cupMat,
    );
    sole.position.set(0, -0.768, 0.075);
    pivot.add(sole);

    if (options.hasTracksuitStripes) {
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.024, 0.62, 0.036)),
        cupMat,
      );
      stripe.position.set(side * 0.092 * legThickness, -0.34, 0.008);
      pivot.add(stripe);
    }

    return pivot;
  };

  const leftLegPivot = buildLeg(-1);
  const rightLegPivot = buildLeg(1);
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // --- ATHLETIC / MUSCULAR V-TAPER TORSO ---
  const hips = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24 * waistScale, 0.23 * waistScale, 0.22, 16)), trousersMat),
  );
  hips.position.y = 0.8;
  hips.scale.set(1.06, 1.0, 0.78);
  bodyGroup.add(hips);

  const belt = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.252 * waistScale, 0.25 * waistScale, 0.07, 16)), satchelMat),
  );
  belt.position.y = 0.91;
  belt.scale.set(1.06, 1.0, 0.79);
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.075, 0.04)), metalMat);
  buckle.position.set(0, 0.91, 0.2 * waistScale);
  bodyGroup.add(buckle);

  // Chest tapers wider toward shoulders for muscular guys!
  const chestProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.23 * waistScale, 0.0),
    new THREE.Vector2(0.255 * waistScale, 0.16),
    new THREE.Vector2(0.295 * shoulderScale, 0.36),
    new THREE.Vector2(0.275 * shoulderScale, 0.5),
    new THREE.Vector2(0.14, 0.54),
    new THREE.Vector2(0.0, 0.54),
  ];
  const torsoMesh = enableShadow(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(chestProfile, 18)), tunicMat));
  torsoMesh.position.y = 0.9;
  torsoMesh.scale.set(1.04, 1.0, 0.74);
  bodyGroup.add(torsoMesh);

  // Subtle sculpted pectorals on muscular build
  if (build === "muscular" || build === "broad") {
    [-1, 1].forEach((side) => {
      const pec = enableShadow(
        new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 12, 10)), tunicMat),
      );
      pec.position.set(side * 0.115 * shoulderScale, 1.24, 0.145);
      pec.scale.set(1.12, 0.78, 0.72);
      bodyGroup.add(pec);
    });
  }

  // Collar / neck trim accent
  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.135, 0.028, 8, 16)), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.42, 0);
  bodyGroup.add(collar);

  // Shiny chain necklace for street/keko style
  if (options.hasChain) {
    const chain = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.148, 0.014, 6, 18, Math.PI * 1.15)),
      metalMat,
    );
    chain.position.set(0, 1.32, 0.14);
    chain.rotation.set(0.38, 0, Math.PI * 0.925);
    bodyGroup.add(chain);
  }

  // Street crossbody chest bag
  if (options.hasCrossbodyBag) {
    const bagMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.45 }));
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.56, 0.03)), bagMat);
    strap.position.set(0, 1.18, 0.195);
    strap.rotation.z = 0.58;
    bodyGroup.add(strap);

    const pouch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.13, 0.06)), bagMat);
    pouch.position.set(-0.08, 1.11, 0.215);
    bodyGroup.add(pouch);

    const zip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.015, 0.01)), metalMat);
    zip.position.set(-0.08, 1.14, 0.248);
    bodyGroup.add(zip);
  }

  // --- MUSCULAR ARMS (Deltoids + Biceps + Forearms + Hands) ---
  const buildArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31 * shoulderScale, 1.33, 0);

    const deltoid = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105 * armThickness, 10, 10)), tunicMat),
    );
    pivot.add(deltoid);

    const bicepSleeve = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.072 * armThickness, 0.15, 6, 10)), tunicMat),
    );
    bicepSleeve.position.set(side * 0.025, -0.1, 0);
    pivot.add(bicepSleeve);

    // Bare muscular forearm below t-shirt sleeve
    const bicep = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.068 * armThickness, 0.15, 6, 10)), skinMat),
    );
    bicep.position.set(side * 0.032, -0.22, 0.01);
    pivot.add(bicep);

    const forearm = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.058 * armThickness, 0.048 * armThickness, 0.24, 10)), skinMat),
    );
    forearm.position.set(side * 0.038, -0.35, 0.03);
    forearm.rotation.x = -0.18;
    pivot.add(forearm);

    const hand = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 10, 10)), skinMat),
    );
    hand.position.set(side * 0.04, -0.47, 0.055);
    pivot.add(hand);

    if (options.hasTracksuitStripes) {
      const whiteCuff = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.076 * armThickness, 0.074 * armThickness, 0.085, 10)),
        cupMat,
      );
      whiteCuff.position.set(side * 0.026, -0.17, 0);
      pivot.add(whiteCuff);

      const aStripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.02, 0.2, 0.024)),
        cupMat,
      );
      aStripe.position.set(side * 0.092 * armThickness, -0.09, 0);
      pivot.add(aStripe);
    }

    // Dynamic coffee cup (visible for shop owner, seated cafe patrons, or player drinking coffee!)
    if (side === 1) {
      const coffeeGroup = new THREE.Group();
      coffeeGroup.name = "CoffeeCupProp";
      const saucer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.065, 0.015, 12)), cupMat);
      saucer.position.set(0.04, -0.46, 0.14);
      coffeeGroup.add(saucer);

      const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.075, 12)), cupMat);
      cup.position.set(0.04, -0.42, 0.14);
      coffeeGroup.add(cup);

      const liquid = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.044, 10)), coffeeMat);
      liquid.rotation.x = -Math.PI / 2;
      liquid.position.set(0.04, -0.382, 0.14);
      coffeeGroup.add(liquid);

      coffeeGroup.visible = holdsCoffee;
      pivot.add(coffeeGroup);
    }

    // Optional fork prop for seated diners in the restaurant
    if (options.isEatingProp && side === 1) {
      const fork = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.015, 0.012, 0.18)), metalMat);
      fork.position.set(0.04, -0.46, 0.16);
      pivot.add(fork);
    }

    // Active barber holding shiny metal scissors!
    if (isBarberCutting && side === 1) {
      const blade1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.012, 0.22)), metalMat);
      blade1.position.set(0.04, -0.47, 0.18);
      blade1.rotation.y = 0.12;
      pivot.add(blade1);

      const blade2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.012, 0.22)), metalMat);
      blade2.position.set(0.04, -0.47, 0.18);
      blade2.rotation.y = -0.12;
      pivot.add(blade2);
    }

    return pivot;
  };

  const leftArmPivot = buildArm(-1);
  const rightArmPivot = buildArm(1);
  bodyGroup.add(leftArmPivot, rightArmPivot);

  // --- STYLIZED EXPRESSIVE CARICATURE HEAD & FACE (Turkish street style!) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0.01);
  headGroup.scale.setScalar(1.22);
  bodyGroup.add(headGroup);

  const neck = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.098, 0.14, 12)), skinMat),
  );
  neck.position.y = 0.02;
  headGroup.add(neck);

  const headMesh = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.242, 20, 16)), skinMat),
  );
  headMesh.position.y = 0.28;
  headMesh.scale.set(0.92, 1.07, 1.0);
  headGroup.add(headMesh);

  // Expressive sculpted jawline & rounded chin
  const jaw = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.255, 0.13, 0.26)), skinMat),
  );
  jaw.position.set(0, 0.16, 0.045);
  headGroup.add(jaw);

  // Optional neat beard / stubble
  if (options.hasBeard) {
    const beard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.265, 0.105, 0.225)), hairMat);
    beard.position.set(0, 0.14, 0.082);
    headGroup.add(beard);
  }

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 8, 8)), skinMat);
    ear.position.set(side * 0.228, 0.265, -0.015);
    ear.scale.set(0.55, 0.98, 0.78);
    headGroup.add(ear);
  });

  // Eyes & bold eyebrows
  [-1, 1].forEach((side) => {
    const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 8, 8)), eyeWhiteMat);
    sclera.position.set(side * 0.082, 0.3, 0.214);
    sclera.scale.set(0.95, 0.95, 0.55);
    headGroup.add(sclera);

    const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.021, 8, 8)), eyeDarkMat);
    pupil.position.set(side * 0.082, 0.299, 0.232);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.088, 0.022, 0.024)), hairMat);
    brow.position.set(side * 0.084, 0.358, 0.218);
    brow.rotation.z = side * -0.1;
    headGroup.add(brow);
  });

  // Sporty iridescent blue-violet street sunglasses (iconic screenshot silhouette!)
  if (options.hasSunglasses) {
    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.22, metalness: 0.65 }),
    );
    const lensMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2a45a8,
        emissive: 0x1a1e4d,
        emissiveIntensity: 0.22,
        roughness: 0.08,
        metalness: 0.9,
        clearcoat: 1.0,
      }),
    );
    const frameBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.024, 0.03)), frameMat);
    frameBar.position.set(0, 0.325, 0.244);
    headGroup.add(frameBar);
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.018, 0.25)), frameMat);
      arm.position.set(side * 0.175, 0.31, 0.13);
      headGroup.add(arm);

      const lens = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 12, 10)), lensMat);
      lens.scale.set(1.05, 0.68, 0.42);
      lens.position.set(side * 0.082, 0.298, 0.244);
      headGroup.add(lens);
    });
  }

  // Prominent stylized caricature nose (distinctive bridge + tip matching screenshot!)
  const noseBridge = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.056, 0.145, 10)), skinMat);
  noseBridge.position.set(0, 0.245, 0.275);
  noseBridge.rotation.x = Math.PI * 0.44;
  noseBridge.scale.set(0.88, 1.0, 0.92);
  headGroup.add(noseBridge);
  const noseTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 10, 8)), skinMat);
  noseTip.position.set(0, 0.222, 0.318);
  headGroup.add(noseTip);

  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.048, 0.175, 0.224),
    new THREE.Vector3(0, 0.16, 0.235),
    new THREE.Vector3(0.048, 0.175, 0.224),
  ]);
  const smile = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(smileCurve, 8, 0.009, 5, false)), hairMat);
  headGroup.add(smile);

  // --- SWAPPABLE 3D HAIRSTYLE CONTAINER ---
  const hairContainer = new THREE.Group();
  headGroup.add(hairContainer);

  const populateHair = (style: HairStyleId) => {
    while (hairContainer.children.length > 0) {
      hairContainer.remove(hairContainer.children[0]);
    }

    if (style === "normal") {
      // Classic full combed hair
      const cap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.258, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        hairMat,
      );
      cap.position.set(0, 0.305, -0.01);
      cap.rotation.x = -0.18;
      cap.castShadow = true;
      hairContainer.add(cap);

      const front = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.14)), hairMat);
      front.position.set(0, 0.44, 0.14);
      front.rotation.set(0.2, 0, 0.08);
      front.castShadow = true;
      hairContainer.add(front);
    } else if (style === "amerikan") {
      // Crisp high-cropped Amerikan Tıraşı (short sides, tidy flat-textured top)
      const sides = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.238, 0.232, 0.14, 16)),
        fadeSideMat,
      );
      sides.position.set(0, 0.35, -0.01);
      hairContainer.add(sides);

      const topBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.29, 0.1, 0.33)), hairMat);
      topBlock.position.set(0, 0.495, 0.01);
      topBlock.castShadow = true;
      hairContainer.add(topBlock);

      const frontLine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.295, 0.05, 0.06)), hairMat);
      frontLine.position.set(0, 0.47, 0.175);
      hairContainer.add(frontLine);
    } else if (style === "lowfade") {
      // Modern Low Fade (clean tapered lower fade + lush sculpted wavy top!)
      const lowRing = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.244, 0.234, 0.11, 16)),
        fadeSideMat,
      );
      lowRing.position.set(0, 0.34, -0.01);
      hairContainer.add(lowRing);

      const midCrown = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.252, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)),
        hairMat,
      );
      midCrown.position.set(0, 0.34, -0.01);
      midCrown.castShadow = true;
      hairContainer.add(midCrown);

      // Swept forward modern texture
      for (let i = -1; i <= 1; i++) {
        const wave = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.085, 0.16)), hairMat);
        wave.position.set(i * 0.085, 0.49, 0.11 + (i === 0 ? 0.03 : 0));
        wave.rotation.x = -0.26;
        wave.castShadow = true;
        hairContainer.add(wave);
      }
    } else if (style === "hirt") {
      // Bold spiky / messy street "Hırt" cut with shaved side contrast!
      const shavedSides = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.235, 0.232, 0.15, 16)),
        fadeSideMat,
      );
      shavedSides.position.set(0, 0.34, -0.01);
      hairContainer.add(shavedSides);

      // Shaved side razor accent line
      const lineAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.02, 0.18)), skinMat);
      lineAccent.position.set(0.235, 0.36, 0.02);
      lineAccent.rotation.x = 0.28;
      hairContainer.add(lineAccent);

      const topBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.09, 0.32)), hairMat);
      topBase.position.set(0, 0.47, 0.02);
      topBase.castShadow = true;
      hairContainer.add(topBase);

      // Sharp dramatic spikes angled up & forward
      const spikes: Array<[number, number, number, number]> = [
        [-0.09, 0.56, 0.12, -0.35],
        [0, 0.6, 0.14, -0.45],
        [0.09, 0.56, 0.1, -0.32],
        [-0.06, 0.57, -0.02, -0.15],
        [0.06, 0.58, -0.04, -0.18],
        [0, 0.55, -0.14, 0.1],
      ];
      spikes.forEach(([sx, sy, sz, tilt]) => {
        const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.18, 6)), hairMat);
        cone.position.set(sx, sy, sz);
        cone.rotation.x = tilt;
        cone.castShadow = true;
        hairContainer.add(cone);
      });
    }
  };

  populateHair(options.hasBucketHat ? "normal" : (options.hairStyle ?? "lowfade"));
  if (options.hasBucketHat) {
    hairContainer.scale.set(0.92, 0.72, 0.92);
    hairContainer.position.y = -0.02;
  }

  // Optional iconic black street bucket hat ("balıkçı şapkası" from the screenshot!)
  if (options.hasBucketHat) {
    const bucketMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1d1f23, roughness: 0.88, metalness: 0.03 }),
    );
    const hatCrown = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.235, 0.24, 20)), bucketMat),
    );
    hatCrown.position.set(0, 0.48, -0.005);
    headGroup.add(hatCrown);

    const hatBand = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.239, 0.242, 0.032, 20)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x2f3238, roughness: 0.82 })),
    );
    hatBand.position.set(0, 0.39, -0.005);
    headGroup.add(hatBand);

    const hatBrim = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.325, 0.085, 22, 1, true)), bucketMat),
    );
    hatBrim.position.set(0, 0.355, -0.005);
    hatBrim.material = bucketMat.clone();
    hatBrim.material.side = THREE.DoubleSide;
    trackMat(hatBrim.material);
    headGroup.add(hatBrim);
  }

  // --- ROLE UNIFORMS (Pizzacı apron & cap, Trafik Polisi vest & cap, Kurye insulated backpack) ---
  const pizzaciBodyGroup = new THREE.Group();
  const pizzaciApronMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb82424, roughness: 0.78 }));
  const whiteClothMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.85 }));
  const apronFront = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.56, 0.08)), pizzaciApronMat),
  );
  apronFront.position.set(0, 0.88, 0.215);
  pizzaciBodyGroup.add(apronFront);
  const apronPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.14, 0.03)), whiteClothMat);
  apronPocket.position.set(0, 0.82, 0.26);
  pizzaciBodyGroup.add(apronPocket);
  const apronBib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.28, 0.06)), pizzaciApronMat);
  apronBib.position.set(0, 1.24, 0.205);
  pizzaciBodyGroup.add(apronBib);
  const tie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.055, 0.08)), whiteClothMat);
  tie.position.set(0, 1.0, 0.195);
  pizzaciBodyGroup.add(tie);
  bodyGroup.add(pizzaciBodyGroup);

  const pizzaciCapGroup = new THREE.Group();
  const capCrown = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.23, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), pizzaciApronMat),
  );
  capCrown.position.set(0, 0.42, 0);
  pizzaciCapGroup.add(capCrown);
  const capBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.232, 0.236, 0.055, 16)), whiteClothMat);
  capBand.position.set(0, 0.41, 0);
  pizzaciCapGroup.add(capBand);
  const capVisor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.025, 0.18)), pizzaciApronMat);
  capVisor.position.set(0, 0.4, 0.22);
  capVisor.rotation.x = 0.16;
  pizzaciCapGroup.add(capVisor);
  headGroup.add(pizzaciCapGroup);

  const policeBodyGroup = new THREE.Group();
  const neonVestMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbe82e, emissive: 0x3b4800, emissiveIntensity: 0.2, roughness: 0.6 }));
  const silverStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.22, metalness: 0.85 }));
  const vest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.285 * shoulderScale, 0.26 * waistScale, 0.48, 14)), neonVestMat);
  vest.position.set(0, 1.15, 0);
  vest.scale.set(1.06, 1.0, 0.78);
  policeBodyGroup.add(vest);
  [1.03, 1.18].forEach((sy) => {
    const rBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.29 * shoulderScale, 0.29 * shoulderScale, 0.045, 14)), silverStripeMat);
    rBand.position.set(0, sy, 0);
    rBand.scale.set(1.07, 1.0, 0.8);
    policeBodyGroup.add(rBand);
  });
  bodyGroup.add(policeBodyGroup);

  const policeCapGroup = new THREE.Group();
  const navyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16294a, roughness: 0.72 }));
  const pCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.245, 0.22, 0.15, 16)), navyMat);
  pCrown.position.set(0, 0.46, 0);
  policeCapGroup.add(pCrown);
  const pBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.226, 0.228, 0.04, 16)), whiteClothMat);
  pBand.position.set(0, 0.4, 0);
  policeCapGroup.add(pBand);
  const pVisor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.025, 0.16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.28 })),
  );
  pVisor.position.set(0, 0.39, 0.22);
  pVisor.rotation.x = 0.2;
  policeCapGroup.add(pVisor);
  headGroup.add(policeCapGroup);

  const courierBodyGroup = new THREE.Group();
  const boxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: options.courierColor ?? 0xfa0050, roughness: 0.42 }),
  );
  const deliveryBox = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.56, 0.42)), boxMat),
  );
  deliveryBox.position.set(0, 1.18, -0.34);
  courierBodyGroup.add(deliveryBox);
  const boxLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.08, 0.44)), whiteClothMat);
  boxLid.position.set(0, 1.46, -0.34);
  courierBodyGroup.add(boxLid);
  const boxBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.57, 0.07, 0.03)), silverStripeMat);
  boxBand.position.set(0, 1.18, -0.555);
  courierBodyGroup.add(boxBand);
  bodyGroup.add(courierBodyGroup);

  const applyUniformMode = (mode: "default" | "pizzaci" | "police" | "courier") => {
    pizzaciBodyGroup.visible = mode === "pizzaci";
    pizzaciCapGroup.visible = mode === "pizzaci";
    policeBodyGroup.visible = mode === "police";
    policeCapGroup.visible = mode === "police";
    courierBodyGroup.visible = mode === "courier";
  };
  applyUniformMode(options.uniformMode ?? "default");

  // Pose immediately if seated (barber shop owner Kemal Usta sipping coffee!)
  if (isSeated) {
    bodyGroup.position.y = -0.34;
    leftLegPivot.rotation.x = -Math.PI / 2 + 0.1;
    rightLegPivot.rotation.x = -Math.PI / 2 + 0.1;
    leftArmPivot.rotation.x = -0.55;
    rightArmPivot.rotation.x = -0.85;
  }

  let walkPhase = 0;
  let squash = 0;

  const coffeePropRef = rightArmPivot.getObjectByName("CoffeeCupProp") as THREE.Object3D | undefined;

  const updateAnimation: HumanCharacterRig["updateAnimation"] = ({
    speedRatio,
    isSprinting,
    isGrounded,
    verticalVelocity,
    playerY,
    dt,
    elapsed,
    isRiding = false,
    isSeatedPose = false,
    isDrinking = false,
    isEating = false,
    isPetting = false,
    attackType = null,
    attackProgress = 0,
    hitRecoil = 0,
    isKnockedDown = false,
  }) => {
    if (isKnockedDown) {
      // Playful cartoonish knocked-back-on-ground tumble!
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, -0.58, 12, dt);
      bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, -1.35, 10, dt);
      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, -0.8, 10, dt);
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.6, 10, dt);
      leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0.25, 10, dt);
      rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -0.15, 10, dt);
      headGroup.rotation.z = Math.sin(elapsed * 8.0) * 0.22;
      return;
    }

    if (hitRecoil > 0.01) {
      // Quick backward stagger flinch when punched or kicked!
      bodyGroup.rotation.x = -0.38 * hitRecoil;
      bodyGroup.position.y = -0.06 * hitRecoil;
      headGroup.rotation.x = -0.25 * hitRecoil;
      leftArmPivot.rotation.x = -0.75 * hitRecoil;
      rightArmPivot.rotation.x = -0.75 * hitRecoil;
      return;
    } else {
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, 0, 12, dt);
    }

    if (attackType === "punch") {
      // Snappy forward boxing hook/jab punch!
      const snap = Math.sin(Math.min(1, attackProgress) * Math.PI);
      bodyGroup.rotation.y = THREE.MathUtils.damp(bodyGroup.rotation.y, -0.45 * snap, 22, dt);
      bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, 0.16 * snap, 20, dt);
      rightArmPivot.rotation.x = -1.65 * snap - 0.35;
      rightArmPivot.rotation.z = 0.18 * snap;
      leftArmPivot.rotation.x = -0.85;
      leftLegPivot.rotation.x = 0.18 * snap;
      rightLegPivot.rotation.x = -0.18 * snap;
      return;
    }

    if (attackType === "kick") {
      // High forward flying round/front kick!
      const snap = Math.sin(Math.min(1, attackProgress) * Math.PI);
      bodyGroup.rotation.y = THREE.MathUtils.damp(bodyGroup.rotation.y, 0.32 * snap, 18, dt);
      bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, -0.28 * snap, 18, dt);
      rightLegPivot.rotation.x = -1.82 * snap;
      leftLegPivot.rotation.x = 0.15 * snap;
      leftArmPivot.rotation.x = -0.65 * snap;
      rightArmPivot.rotation.x = 0.5 * snap;
      bodyGroup.position.y = 0.08 * snap;
      return;
    }

    bodyGroup.rotation.y = THREE.MathUtils.damp(bodyGroup.rotation.y, 0, 16, dt);

    if (isPetting) {
      // Kneel/crouch warmly and gently stroke Doberman with right hand!
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, -0.34, 12, dt);
      bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, 0.34, 12, dt);
      leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, -0.85, 12, dt);
      rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -0.85, 12, dt);
      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, -0.45, 10, dt);
      rightArmPivot.rotation.x = THREE.MathUtils.damp(
        rightArmPivot.rotation.x,
        -1.05 + Math.sin(elapsed * 8.5) * 0.25,
        14,
        dt,
      );
      rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, -0.1, 10, dt);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, 0.26, 10, dt);
      return;
    }

    const seatedNow = isSeated || isSeatedPose;
    if (seatedNow) {
      const breath = Math.sin(elapsed * 2.0) * 0.01;
      headGroup.rotation.x = Math.sin(elapsed * 1.1) * 0.04;
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, -0.34 + breath, 12, dt);
      bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, 0.02, 10, dt);
      leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, -Math.PI / 2 + 0.1, 12, dt);
      rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -Math.PI / 2 + 0.1, 12, dt);
      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, -0.55, 10, dt);

      if (holdsCoffee || isDrinking) {
        const sipCycle = Math.max(0, Math.sin(elapsed * 1.4 - 0.5));
        rightArmPivot.rotation.x = THREE.MathUtils.damp(
          rightArmPivot.rotation.x,
          -0.82 - sipCycle * 0.72,
          12,
          dt,
        );
        rightArmPivot.rotation.z = THREE.MathUtils.damp(
          rightArmPivot.rotation.z,
          -0.12 - sipCycle * 0.15,
          12,
          dt,
        );
      } else if (options.isEatingProp || isEating) {
        const bite = Math.max(0, Math.sin(elapsed * 2.6));
        rightArmPivot.rotation.x = THREE.MathUtils.damp(
          rightArmPivot.rotation.x,
          -0.8 - bite * 0.65,
          14,
          dt,
        );
        rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, -0.14, 10, dt);
      } else {
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.55, 10, dt);
        rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 0, 10, dt);
      }
      return;
    }

    if (isBarberCutting) {
      // Active hair cutting snipping motion!
      leftArmPivot.rotation.x = -0.95 + Math.sin(elapsed * 2.8) * 0.08;
      rightArmPivot.rotation.x = -1.05 + Math.sin(elapsed * 7.5) * 0.22;
      rightArmPivot.rotation.z = -0.18 + Math.cos(elapsed * 6.0) * 0.12;
      headGroup.rotation.x = 0.12;
      bodyGroup.position.y = Math.sin(elapsed * 2.1) * 0.012;
      return;
    }

    if (isRiding) {
      // Seated athletic posture riding the 3D motorcycle!
      leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, -0.78, 12, dt);
      rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -0.78, 12, dt);
      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, -1.05, 12, dt);
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -1.05, 12, dt);
      rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 0, 12, dt);
      bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, 0.24, 12, dt);
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, -0.12, 12, dt);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, -0.14, 12, dt);
      contactShadow.scale.set(0.95, 0.95, 1);
      return;
    }

    const moving = speedRatio > 0.04;
    if (isGrounded && moving) {
      walkPhase += dt * (isSprinting ? 14.5 : 9.8) * Math.max(0.45, speedRatio);
    }

    const stride = isGrounded ? Math.sin(walkPhase) * Math.min(1, speedRatio) : 0.45;
    const legSwing = isGrounded
      ? stride * (isSprinting ? 0.72 : 0.52)
      : verticalVelocity > 0
        ? 0.35
        : -0.28;
    const armSwing = isGrounded ? -stride * (isSprinting ? 0.78 : 0.5) : -0.35;

    leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, legSwing, 14, dt);
    rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -legSwing, 14, dt);
    leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, armSwing, 14, dt);

    if (isDrinking) {
      const sip = Math.max(0, Math.sin(elapsed * 2.2));
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.88 - sip * 0.58, 12, dt);
      rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, -0.14, 10, dt);
    } else {
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -armSwing, 14, dt);
      rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 0, 10, dt);
    }

    const idleBreath = Math.sin(elapsed * 2.2) * 0.014;
    const walkBob =
      isGrounded && moving ? Math.abs(Math.sin(walkPhase)) * (isSprinting ? 0.095 : 0.055) : 0;
    bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, walkBob + idleBreath, 16, dt);

    const targetLean = moving ? (isSprinting ? 0.16 : 0.08) * speedRatio : 0;
    bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, targetLean, 10, dt);

    headGroup.rotation.x = THREE.MathUtils.damp(
      headGroup.rotation.x,
      moving ? -targetLean * 0.5 : Math.sin(elapsed * 1.4) * 0.025,
      10,
      dt,
    );

    squash = THREE.MathUtils.damp(squash, 0, 12, dt);
    const stretchY = isGrounded
      ? 1 - squash * 0.18
      : THREE.MathUtils.clamp(1 + verticalVelocity * 0.025, 0.9, 1.14);
    const scaleXZ = 1 / Math.sqrt(stretchY);
    bodyGroup.scale.set(scaleXZ, stretchY, scaleXZ);

    const shadowScale = THREE.MathUtils.clamp(1 - playerY * 0.14, 0.52, 1.0);
    contactShadow.scale.set(shadowScale, shadowScale, 1);
    shadowMat.opacity = THREE.MathUtils.clamp(0.58 - playerY * 0.16, 0.16, 0.58);
  };

  return {
    root,
    bodyGroup,
    headGroup,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    contactShadow,
    materials: {
      tunic: tunicMat,
      scarf: scarfMat,
      hair: hairMat,
      satchel: satchelMat,
      trousers: trousersMat,
      skin: skinMat,
    },
    applyPalette: (palette) => {
      tunicMat.color.set(palette.tunic);
      scarfMat.color.set(palette.scarf);
      hairMat.color.set(palette.hair);
      fadeSideMat.color.copy(hairMat.color).lerp(new THREE.Color(palette.skin), 0.55);
      satchelMat.color.set(palette.satchel);
      trousersMat.color.set(palette.trousers);
      skinMat.color.set(palette.skin);
    },
    setHairStyle: (style) => {
      populateHair(style);
    },
    setHoldingCoffee: (active) => {
      if (coffeePropRef) coffeePropRef.visible = active;
    },
    setUniformMode: (mode) => {
      applyUniformMode(mode);
    },
    updateAnimation,
    triggerLandingSquash: () => {
      squash = 1.0;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
