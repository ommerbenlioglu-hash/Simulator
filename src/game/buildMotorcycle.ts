import * as THREE from "three";

export interface MotorcycleRig {
  root: THREE.Group;
  tiltGroup: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  contactShadow: THREE.Mesh;
  updateWheelsAndLean: (speedMps: number, steerAngle: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Sleek aggressive Turkish street super-sportbike matching the reference style:
 * crimson anodized alloy rims, pearl-white/silver/crimson angular full fairing,
 * smoked windscreen, twin front forks, dual brake discs, chunky black swingarm & exhaust.
 */
export function buildMotorcycle(contactShadowTex: THREE.Texture): MotorcycleRig {
  const root = new THREE.Group();
  root.name = "PlayerMotorcycle";

  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Glossy pearl-white / silver upper fairing panels + deep crimson racing accents
  const whiteFairingMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xeaecef,
      roughness: 0.16,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );
  const redAccentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9e1820,
      roughness: 0.2,
      metalness: 0.65,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    }),
  );
  const rimRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc01e24,
      roughness: 0.28,
      metalness: 0.72,
    }),
  );
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c1e22,
      roughness: 0.44,
      metalness: 0.68,
    }),
  );
  const engineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2c2f34,
      roughness: 0.52,
      metalness: 0.58,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9dde2,
      roughness: 0.15,
      metalness: 0.94,
    }),
  );
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181a1c,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const seatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x201e1e,
      roughness: 0.78,
      metalness: 0.03,
    }),
  );
  const smokedGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x151c24,
      transparent: true,
      opacity: 0.78,
      roughness: 0.08,
      metalness: 0.3,
      clearcoat: 1.0,
    }),
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef8e6,
      emissive: 0xffe49e,
      emissiveIntensity: 1.5,
      roughness: 0.08,
    }),
  );
  const tailLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2f28,
      emissive: 0xd81812,
      emissiveIntensity: 1.4,
      roughness: 0.18,
    }),
  );

  // Sportbike wheel builder: fat slick rubber tire, bright crimson anodized rim, 5 Y-spokes, drilled steel brake disc!
  const buildWheel = (zOffset: number, tubeRadius: number): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(0, 0.36, zOffset);

    const tire = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.285, tubeRadius, 14, 28)),
      tireMat,
    );
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);

    const rimOuter = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.215, 0.026, 10, 24)),
      rimRedMat,
    );
    rimOuter.rotation.y = Math.PI / 2;
    wg.add(rimOuter);

    const rimInner = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.205, 0.205, tubeRadius * 1.45, 20, 1, true)),
      rimRedMat,
    );
    rimInner.rotation.z = Math.PI / 2;
    wg.add(rimInner);

    // 5 sporty spokes so rotation reads crisply at speed
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.38, 0.028)), rimRedMat);
      spoke.rotation.x = a;
      wg.add(spoke);
    }

    // Stainless steel brake disc rotor
    const disc = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.095, 0.165, 20)),
      chromeMat,
    );
    disc.rotation.y = Math.PI / 2;
    disc.position.x = tubeRadius * 0.86;
    wg.add(disc);
    const discL = disc.clone();
    discL.rotation.y = -Math.PI / 2;
    discL.position.x = -tubeRadius * 0.86;
    wg.add(discL);

    const hub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.22, 12)),
      frameMat,
    );
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);

    return wg;
  };

  // Motorcycle faces +Z (matching human character rig!)
  const frontWheel = buildWheel(0.76, 0.072);
  const rearWheel = buildWheel(-0.74, 0.098);
  tiltGroup.add(frontWheel, rearWheel);

  // Twin-spar dark alloy chassis frame rails
  [-0.17, 0.17].forEach((fx) => {
    const spar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.11, 0.92)), frameMat);
    spar.position.set(fx, 0.72, 0.14);
    spar.rotation.x = -0.22;
    spar.castShadow = true;
    tiltGroup.add(spar);

    // Chunky sculpted rear swingarm connecting chassis to rear axle
    const swing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.14, 0.62)), frameMat);
    swing.position.set(fx * 0.96, 0.39, -0.44);
    swing.rotation.x = 0.08;
    swing.castShadow = true;
    tiltGroup.add(swing);
  });

  // Compact inline-4 engine block & dark radiator
  const engine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.36, 0.56)), engineMat);
  engine.position.set(0, 0.48, 0.06);
  engine.castShadow = true;
  tiltGroup.add(engine);

  const bellyPan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.12, 0.72)), frameMat);
  bellyPan.position.set(0, 0.26, 0.12);
  bellyPan.rotation.x = 0.06;
  bellyPan.castShadow = true;
  tiltGroup.add(bellyPan);

  // Aggressive full side fairings (dark crimson base + sharp pearl-white upper stripe wing!)
  [-1, 1].forEach((side) => {
    const sideShape = new THREE.Shape();
    sideShape.moveTo(-0.22, 0.0);
    sideShape.lineTo(0.45, 0.08);
    sideShape.lineTo(0.62, 0.46);
    sideShape.lineTo(0.28, 0.62);
    sideShape.lineTo(-0.18, 0.38);
    sideShape.closePath();
    const fairingGeo = trackGeo(
      new THREE.ExtrudeGeometry(sideShape, {
        depth: 0.055,
        bevelEnabled: true,
        bevelSize: 0.015,
        bevelThickness: 0.015,
        bevelSegments: 2,
      }),
    );
    const fairing = new THREE.Mesh(fairingGeo, redAccentMat);
    fairing.rotation.y = Math.PI / 2;
    fairing.position.set(side * 0.19 - 0.025, 0.36, 0.36);
    fairing.castShadow = true;
    tiltGroup.add(fairing);

    // Crisp pearl-white aero wing decal across side fairing
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.16, 0.58)), whiteFairingMat);
    stripe.position.set(side * 0.22, 0.72, 0.38);
    stripe.rotation.x = -0.34;
    tiltGroup.add(stripe);
  });

  // Sculpted angular fuel tank (crimson core + silver-white knee flank plates)
  const tankShape = new THREE.Shape();
  tankShape.moveTo(-0.28, 0.0);
  tankShape.lineTo(0.28, 0.04);
  tankShape.lineTo(0.32, 0.24);
  tankShape.lineTo(0.08, 0.36);
  tankShape.lineTo(-0.18, 0.26);
  tankShape.closePath();
  const tankGeo = trackGeo(
    new THREE.ExtrudeGeometry(tankShape, {
      depth: 0.32,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 3,
    }),
  );
  tankGeo.center();
  const tank = new THREE.Mesh(tankGeo, redAccentMat);
  tank.rotation.y = Math.PI / 2;
  tank.position.set(0, 0.9, 0.16);
  tank.castShadow = true;
  tiltGroup.add(tank);

  const tankStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.48)), whiteFairingMat);
  tankStripe.position.set(0, 1.07, 0.18);
  tankStripe.rotation.x = 0.28;
  tiltGroup.add(tankStripe);

  // Recessed black sport rider seat + sharp swept-up white/red tail section!
  const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.27, 0.09, 0.44)), seatMat);
  seat.position.set(0, 0.8, -0.24);
  seat.rotation.x = 0.08;
  seat.castShadow = true;
  tiltGroup.add(seat);

  const tailCowl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.14, 0.54)), whiteFairingMat);
  tailCowl.position.set(0, 0.94, -0.66);
  tailCowl.rotation.x = -0.34;
  tailCowl.castShadow = true;
  tiltGroup.add(tailCowl);

  const tailAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.27, 0.055, 0.48)), redAccentMat);
  tailAccent.position.set(0, 0.89, -0.65);
  tailAccent.rotation.x = -0.34;
  tiltGroup.add(tailAccent);

  const tailLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.055, 0.04)), tailLightMat);
  tailLight.position.set(0, 1.02, -0.92);
  tiltGroup.add(tailLight);

  // Rear license plate holder fender
  const plateBracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.26, 0.06)), frameMat);
  plateBracket.position.set(0, 0.78, -0.88);
  plateBracket.rotation.x = 0.48;
  tiltGroup.add(plateBracket);

  // Aggressive sportbike nose cowl + dual sharp headlights + smoked windscreen bubble
  const noseCowl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.26, 0.44)), whiteFairingMat);
  noseCowl.position.set(0, 0.95, 0.68);
  noseCowl.rotation.x = 0.34;
  noseCowl.castShadow = true;
  tiltGroup.add(noseCowl);

  [-0.12, 0.12].forEach((hx) => {
    const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.065, 0.05)), headlightMat);
    hl.position.set(hx, 0.92, 0.9);
    hl.rotation.z = hx < 0 ? 0.16 : -0.16;
    tiltGroup.add(hl);
  });

  const windscreen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.04)), smokedGlassMat);
  windscreen.position.set(0, 1.15, 0.63);
  windscreen.rotation.x = -0.65;
  tiltGroup.add(windscreen);

  // Front mudguard hugging front wheel
  const frontFender = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.07, 0.38)), redAccentMat);
  frontFender.position.set(0, 0.66, 0.74);
  frontFender.rotation.x = 0.18;
  frontFender.castShadow = true;
  tiltGroup.add(frontFender);

  // Inverted twin telescopic front forks (gold/chrome lower stanchions)
  [-0.115, 0.115].forEach((fx) => {
    const fork = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8)), chromeMat);
    fork.position.set(fx, 0.65, 0.66);
    fork.rotation.x = -0.34;
    fork.castShadow = true;
    tiltGroup.add(fork);
  });

  // Clip-on racing handlebars + mirrors
  const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8)), frameMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.04, 0.48);
  tiltGroup.add(bar);

  [-0.33, 0.33].forEach((gx) => {
    const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.13, 8)), tireMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 1.04, 0.48);
    tiltGroup.add(grip);

    const mirrorStem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.14, 0.018)), frameMat);
    mirrorStem.position.set(gx * 0.68, 1.15, 0.68);
    mirrorStem.rotation.z = gx < 0 ? 0.36 : -0.36;
    tiltGroup.add(mirrorStem);

    const mirror = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.055, 0.03)), frameMat);
    mirror.position.set(gx * 0.78, 1.22, 0.68);
    tiltGroup.add(mirror);
  });

  // Angled sporty right-side stubby exhaust muffler canister (carbon/chrome tip!)
  const exhaustBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.058, 0.044, 0.56, 12)), frameMat);
  exhaustBody.rotation.x = Math.PI / 2 + 0.42;
  exhaustBody.position.set(0.24, 0.48, -0.52);
  exhaustBody.castShadow = true;
  tiltGroup.add(exhaustBody);

  const exhaustTip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.056, 0.08, 12)), chromeMat);
  exhaustTip.rotation.x = Math.PI / 2 + 0.42;
  exhaustTip.position.set(0.24, 0.59, -0.78);
  tiltGroup.add(exhaustTip);

  // Ground contact shadow
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 2.35)), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.renderOrder = 2;

  let currentLean = 0;

  return {
    root,
    tiltGroup,
    frontWheel,
    rearWheel,
    contactShadow,
    updateWheelsAndLean(speedMps, steerAngle, dt) {
      const spinDelta = (speedMps / 0.32) * dt;
      frontWheel.rotation.x += spinDelta;
      rearWheel.rotation.x += spinDelta;

      const targetLean = THREE.MathUtils.clamp(
        -steerAngle * Math.min(1, Math.abs(speedMps) / 10) * 0.36,
        -0.36,
        0.36,
      );
      currentLean = THREE.MathUtils.damp(currentLean, targetLean, 9, dt);
      tiltGroup.rotation.z = currentLean;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
