import * as THREE from "three";
import { getTerrainHeight } from "./terrainMath";

export interface DogSpec {
  id: string;
  name: string;
  coatColor: number;
  bellyColor: number;
  earColor: number;
  collarColor: number;
  scale: number;
  followsPlayer: boolean;
  waypoints?: Array<[number, number]>;
}

export interface DogRuntime {
  spec: DogSpec;
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  x: number;
  z: number;
  facingAngle: number;
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerSpeed: number,
  ) => void;
  triggerHappyHop: () => void;
  dispose: () => void;
}

export const FOREST_DOG_SPECS: DogSpec[] = [
  {
    id: "pasa",
    name: "Paşa",
    coatColor: 0xc9924d,
    bellyColor: 0xedd3a6,
    earColor: 0x8a5b2b,
    collarColor: 0xc44536,
    scale: 1.0,
    followsPlayer: true,
  },
  {
    id: "pamuk",
    name: "Pamuk",
    coatColor: 0xebe6db,
    bellyColor: 0xf7f4ee,
    earColor: 0xc4b092,
    collarColor: 0x26736e,
    scale: 0.9,
    followsPlayer: false,
    waypoints: [
      [5.5, 2.2],
      [7.8, 1.5],
      [6.2, 5.2],
      [3.8, 3.6],
    ],
  },
  {
    id: "karamel",
    name: "Karamel",
    coatColor: 0x7a4e32,
    bellyColor: 0xb88b61,
    earColor: 0x4b2f1c,
    collarColor: 0xd99b26,
    scale: 1.08,
    followsPlayer: false,
    waypoints: [
      [-3.8, -3.5],
      [-5.5, -1.8],
      [-2.2, -2.5],
      [-4.2, -5.2],
    ],
  },
];

export function buildForestDogs(
  scene: THREE.Scene,
  contactShadowTex: THREE.Texture,
): DogRuntime[] {
  return FOREST_DOG_SPECS.map((spec, idx) => {
    const root = new THREE.Group();
    root.name = `Dog_${spec.id}`;
    root.scale.setScalar(spec.scale);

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

    const coatMat = trackMat(new THREE.MeshStandardMaterial({ color: spec.coatColor, roughness: 0.85 }));
    const bellyMat = trackMat(new THREE.MeshStandardMaterial({ color: spec.bellyColor, roughness: 0.9 }));
    const earMat = trackMat(new THREE.MeshStandardMaterial({ color: spec.earColor, roughness: 0.88 }));
    const collarMat = trackMat(new THREE.MeshStandardMaterial({ color: spec.collarColor, roughness: 0.52 }));
    const noseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.25 }));
    const tagMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.28, metalness: 0.88 }));

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Torso & soft belly
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.21, 0.52, 8, 12)), coatMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.44, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 10, 10)), bellyMat);
    chest.position.set(0, 0.42, 0.25);
    chest.scale.set(0.95, 0.92, 0.9);
    bodyGroup.add(chest);

    // Collar + shiny brass tag
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.175, 0.032, 8, 16)), collarMat);
    collar.position.set(0, 0.52, 0.34);
    collar.rotation.x = Math.PI / 3;
    bodyGroup.add(collar);

    const tag = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.015, 10)), tagMat);
    tag.position.set(0, 0.39, 0.44);
    tag.rotation.x = Math.PI / 2;
    bodyGroup.add(tag);

    // Head, snout, floppy ears & expressive eyes
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.62, 0.42);
    bodyGroup.add(headGroup);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 12, 10)), coatMat);
    skull.scale.set(0.98, 0.95, 1.05);
    skull.castShadow = true;
    headGroup.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.11, 0.19)), bellyMat);
    snout.position.set(0, -0.04, 0.17);
    snout.castShadow = true;
    headGroup.add(snout);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 8)), noseMat);
    nose.position.set(0, -0.01, 0.27);
    headGroup.add(nose);

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 8)), noseMat);
      eye.position.set(side * 0.085, 0.045, 0.155);
      headGroup.add(eye);

      const ear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.21, 0.12)), earMat);
      ear.position.set(side * 0.185, -0.01, -0.01);
      ear.rotation.z = side * 0.28;
      ear.rotation.x = 0.18;
      ear.castShadow = true;
      headGroup.add(ear);
    });

    // Wagging Tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.52, -0.4);
    const tail = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.045, 0.28, 6, 8)), earMat);
    tail.position.set(0, 0.12, -0.1);
    tail.rotation.x = -0.7;
    tail.castShadow = true;
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);

    // 4 Articulated Legs
    const legPivots: THREE.Group[] = [];
    const legPositions: Array<[number, number, number]> = [
      [-0.12, 0.34, 0.24],
      [0.12, 0.34, 0.24],
      [-0.12, 0.34, -0.24],
      [0.12, 0.34, -0.24],
    ];
    legPositions.forEach(([lx, ly, lz]) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.045, 0.3, 8)), coatMat);
      leg.position.y = -0.15;
      leg.castShadow = true;
      pivot.add(leg);

      const paw = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), bellyMat);
      paw.scale.set(1.0, 0.65, 1.25);
      paw.position.set(0, -0.31, 0.03);
      pivot.add(paw);

      bodyGroup.add(pivot);
      legPivots.push(pivot);
    });

    // Soft Ground Contact Shadow
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      }),
    );
    const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 1.15)), shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.renderOrder = 2;

    const startX = spec.followsPlayer ? 1.45 : spec.waypoints?.[0][0] ?? 4;
    const startZ = spec.followsPlayer ? 5.2 : spec.waypoints?.[0][1] ?? 2;
    const startY = getTerrainHeight(startX, startZ);

    root.position.set(startX, startY, startZ);
    contactShadow.position.set(startX, startY + 0.03, startZ);
    scene.add(root);
    scene.add(contactShadow);

    let x = startX;
    let z = startZ;
    let facingAngle = Math.PI;
    let stridePhase = idx * 1.3;
    let waypointIndex = 1;
    let pauseTimer = 0.5 * idx;
    let hopY = 0;
    let hopVel = 0;

    const runtime: DogRuntime = {
      spec,
      root,
      contactShadow,
      x,
      z,
      facingAngle,
      triggerHappyHop() {
        if (hopY <= 0.01) {
          hopVel = 4.6;
        }
      },
      update(dt, elapsed, playerX, playerZ, playerSpeed) {
        let speed = 0;

        if (spec.followsPlayer) {
          // Follow loyally at a comfortable heel offset beside the player
          const targetX = playerX + 1.45;
          const targetZ = playerZ + 0.65;
          const dx = targetX - x;
          const dz = targetZ - z;
          const dist = Math.hypot(dx, dz);

          if (dist > 0.75) {
            const desiredSpeed = Math.min(7.5, Math.max(2.2, dist * 1.9 + playerSpeed * 0.4));
            const step = Math.min(dist - 0.3, desiredSpeed * dt);
            x += (dx / dist) * step;
            z += (dz / dist) * step;
            speed = desiredSpeed;

            const targetAngle = Math.atan2(dx, dz);
            let delta = targetAngle - facingAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            facingAngle += delta * (1 - Math.exp(-10 * dt));
          } else {
            // Look playfully toward player when idle nearby
            const targetAngle = Math.atan2(playerX - x, playerZ - z);
            let delta = targetAngle - facingAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            facingAngle += delta * (1 - Math.exp(-4 * dt));
          }
        } else if (spec.waypoints && spec.waypoints.length > 0) {
          if (pauseTimer > 0) {
            pauseTimer -= dt;
          } else {
            const [tx, tz] = spec.waypoints[waypointIndex % spec.waypoints.length];
            const dx = tx - x;
            const dz = tz - z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.3) {
              waypointIndex = (waypointIndex + 1) % spec.waypoints.length;
              pauseTimer = 1.5 + (idx % 2) * 1.1;
            } else {
              const walkSpd = 1.85;
              const step = Math.min(dist, walkSpd * dt);
              x += (dx / dist) * step;
              z += (dz / dist) * step;
              speed = walkSpd;

              const targetAngle = Math.atan2(dx, dz);
              let delta = targetAngle - facingAngle;
              while (delta > Math.PI) delta -= Math.PI * 2;
              while (delta < -Math.PI) delta += Math.PI * 2;
              facingAngle += delta * (1 - Math.exp(-8 * dt));
            }
          }
        }

        if (hopY > 0 || hopVel > 0) {
          hopVel -= 15 * dt;
          hopY += hopVel * dt;
          if (hopY <= 0) {
            hopY = 0;
            hopVel = 0;
          }
        }

        const moving = speed > 0.2;
        if (moving) {
          stridePhase += dt * (speed > 4.5 ? 16 : 11);
        }
        const legAmp = moving ? Math.min(0.68, speed * 0.14) : 0;

        legPivots[0].rotation.x = THREE.MathUtils.damp(legPivots[0].rotation.x, Math.sin(stridePhase) * legAmp, 14, dt);
        legPivots[1].rotation.x = THREE.MathUtils.damp(legPivots[1].rotation.x, -Math.sin(stridePhase) * legAmp, 14, dt);
        legPivots[2].rotation.x = THREE.MathUtils.damp(legPivots[2].rotation.x, -Math.sin(stridePhase) * legAmp, 14, dt);
        legPivots[3].rotation.x = THREE.MathUtils.damp(legPivots[3].rotation.x, Math.sin(stridePhase) * legAmp, 14, dt);

        // Joyful constant tail wag (faster when near player or hopping!)
        const wagFreq = moving || hopY > 0 ? 18 : 9;
        tailPivot.rotation.z = Math.sin(elapsed * wagFreq + idx) * 0.45;
        bodyGroup.position.y = moving ? Math.abs(Math.sin(stridePhase)) * 0.055 : Math.sin(elapsed * 2.5 + idx) * 0.012;

        const gy = getTerrainHeight(x, z);
        root.position.set(x, gy + hopY, z);
        root.rotation.y = facingAngle;
        contactShadow.position.set(x, gy + 0.035, z);
        const s = THREE.MathUtils.clamp(1 - hopY * 0.2, 0.55, 1.0);
        contactShadow.scale.set(s, s, 1);

        runtime.x = x;
        runtime.z = z;
        runtime.facingAngle = facingAngle;
      },
      dispose() {
        scene.remove(root);
        scene.remove(contactShadow);
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
      },
    };

    return runtime;
  });
}
