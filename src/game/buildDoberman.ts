import * as THREE from "three";
import { getTerrainHeight } from "./terrainMath";

export interface DobermanRuntime {
  name: string;
  root: THREE.Group;
  hitMeshes: THREE.Object3D[];
  contactShadow: THREE.Mesh;
  x: number;
  z: number;
  facingAngle: number;
  isSitting: boolean;
  setSitting: (sitting: boolean) => void;
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerFacing: number,
    playerSpeed: number,
  ) => void;
  triggerHappyHop: () => void;
  dispose: () => void;
}

export function buildDoberman(
  scene: THREE.Scene,
  contactShadowTex: THREE.Texture,
): DobermanRuntime {
  const root = new THREE.Group();
  root.name = "DobermanPet";

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const hitMeshes: THREE.Object3D[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const addHit = <T extends THREE.Mesh>(m: T): T => {
    m.castShadow = true;
    m.receiveShadow = true;
    hitMeshes.push(m);
    return m;
  };

  // Signature sleek Doberman glossy black & rust-tan markings!
  const blackCoat = trackMat(new THREE.MeshStandardMaterial({ color: 0x161719, roughness: 0.36, metalness: 0.1 }));
  const tanCoat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb56632, roughness: 0.56 }));
  const redCollar = trackMat(new THREE.MeshStandardMaterial({ color: 0xc92b2b, roughness: 0.42 }));
  const goldTag = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.24, metalness: 0.9 }));
  const noseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0e0e0f, roughness: 0.22 }));
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b1b12, roughness: 0.18 }));

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Tall athletic chest & streamlined torso
  const torso = addHit(new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.22, 0.62, 8, 14)), blackCoat));
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.64, 0);
  bodyGroup.add(torso);

  // Iconic rust-tan Doberman chest mark
  const chestMark = addHit(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.185, 10, 10)), tanCoat));
  chestMark.position.set(0, 0.6, 0.34);
  chestMark.scale.set(0.88, 1.0, 0.72);
  bodyGroup.add(chestMark);

  // Tall proud muscular neck
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.72, 0.35);
  bodyGroup.add(neckPivot);

  const neck = addHit(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.16, 0.38, 10)), blackCoat));
  neck.position.set(0, 0.16, 0.08);
  neck.rotation.x = 0.42;
  neckPivot.add(neck);

  // Red leather collar with shining gold tag
  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.155, 0.028, 8, 16)), redCollar);
  collar.position.set(0, 0.14, 0.1);
  collar.rotation.x = Math.PI / 2 + 0.35;
  neckPivot.add(collar);

  const tag = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.015, 10)), goldTag);
  tag.position.set(0, 0.04, 0.25);
  tag.rotation.x = Math.PI / 2;
  neckPivot.add(tag);

  // Head with long noble Doberman muzzle, tan markings & upright cropped ears
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.36, 0.19);
  neckPivot.add(headGroup);

  const skull = addHit(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.21, 0.27)), blackCoat));
  skull.position.set(0, 0.05, 0);
  headGroup.add(skull);

  const snout = addHit(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.115, 0.26)), tanCoat));
  snout.position.set(0, 0.0, 0.21);
  headGroup.add(snout);

  const snoutTop = addHit(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.04, 0.24)), blackCoat));
  snoutTop.position.set(0, 0.06, 0.19);
  headGroup.add(snoutTop);

  const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 8)), noseMat);
  nose.position.set(0, 0.03, 0.34);
  headGroup.add(nose);

  // Signature tan eyebrow pips & dark glossy eyes
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 8)), eyeMat);
    eye.position.set(side * 0.088, 0.075, 0.125);
    headGroup.add(eye);

    const pip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.028, 0.025)), tanCoat);
    pip.position.set(side * 0.072, 0.12, 0.132);
    headGroup.add(pip);

    // Tall pointed cropped Doberman ears!
    const ear = addHit(new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.048, 0.22, 6)), blackCoat));
    ear.position.set(side * 0.085, 0.24, -0.04);
    ear.rotation.z = side * -0.1;
    ear.rotation.x = 0.08;
    headGroup.add(ear);
  });

  // Short sleek wagging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.72, -0.45);
  bodyGroup.add(tailPivot);
  const tail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.045, 0.28, 8)), blackCoat);
  tail.position.set(0, 0.12, -0.06);
  tail.rotation.x = -0.45;
  tailPivot.add(tail);

  // Tall sleek legs with rust-tan lower paws
  const buildLeg = (x: number, z: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.56, z);

    const upper = addHit(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.052, 0.32, 8)), blackCoat));
    upper.position.y = -0.16;
    pivot.add(upper);

    const lower = addHit(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.22, 8)), tanCoat));
    lower.position.y = -0.4;
    pivot.add(lower);

    const paw = addHit(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.06, 0.13)), tanCoat));
    paw.position.set(0, -0.52, 0.025);
    pivot.add(paw);
    return pivot;
  };

  const frontLeft = buildLeg(-0.15, 0.28);
  const frontRight = buildLeg(0.15, 0.28);
  const backLeft = buildLeg(-0.15, -0.3);
  const backRight = buildLeg(0.15, -0.3);
  bodyGroup.add(frontLeft, frontRight, backLeft, backRight);

  // Contact shadow
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    }),
  );
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.4, 1.4)), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.renderOrder = 2;

  scene.add(root);
  scene.add(contactShadow);

  let x = -1.6;
  let z = 6.2;
  let facingAngle = Math.PI;
  let isSitting = false;
  let hopHeight = 0;
  let hopVel = 0;
  let walkPhase = 0;

  const setSitting = (s: boolean) => {
    isSitting = s;
  };

  const triggerHappyHop = () => {
    if (hopHeight <= 0.01) {
      hopVel = 4.2;
    }
  };

  const update: DobermanRuntime["update"] = (
    dt,
    elapsed,
    playerX,
    playerZ,
    playerFacing,
    playerSpeed,
  ) => {
    let movingSpeed = 0;

    if (!isSitting) {
      // Loyal follower trotting cleanly to the player's left side!
      const sideX = Math.cos(playerFacing) * -1.45 - Math.sin(playerFacing) * 0.6;
      const sideZ = -Math.sin(playerFacing) * -1.45 - Math.cos(playerFacing) * 0.6;
      const tx = playerX + sideX;
      const tz = playerZ + sideZ;
      const dx = tx - x;
      const dz = tz - z;
      const dist = Math.hypot(dx, dz);

      if (dist > 14) {
        // Catch up instantly if player fast-traveled or zoomed on motorcycle
        x = tx;
        z = tz;
      } else if (dist > 0.35) {
        const followSpeed = Math.max(3.6, playerSpeed * 1.15);
        const step = Math.min(dist, followSpeed * dt);
        x += (dx / dist) * step;
        z += (dz / dist) * step;
        movingSpeed = step / Math.max(0.001, dt);

        const targetAngle = Math.atan2(dx, dz);
        let delta = targetAngle - facingAngle;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        facingAngle += delta * (1 - Math.exp(-9 * dt));
      } else {
        const targetAngle = Math.atan2(playerX - x, playerZ - z);
        let delta = targetAngle - facingAngle;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        facingAngle += delta * (1 - Math.exp(-6 * dt));
      }
    } else {
      // Face the player happily while seated & getting petted!
      const targetAngle = Math.atan2(playerX - x, playerZ - z);
      let delta = targetAngle - facingAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      facingAngle += delta * (1 - Math.exp(-9 * dt));
    }

    if (hopVel > 0 || hopHeight > 0) {
      hopVel -= 16 * dt;
      hopHeight += hopVel * dt;
      if (hopHeight <= 0) {
        hopHeight = 0;
        hopVel = 0;
      }
    }

    const groundY = getTerrainHeight(x, z);
    root.position.set(x, groundY + hopHeight, z);
    root.rotation.y = facingAngle;
    contactShadow.position.set(x, groundY + 0.035, z);

    // Animate sitting posture vs trotting stride!
    if (isSitting) {
      bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, -0.42, 10, dt);
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, -0.14, 10, dt);
      frontLeft.rotation.x = THREE.MathUtils.damp(frontLeft.rotation.x, 0.35, 10, dt);
      frontRight.rotation.x = THREE.MathUtils.damp(frontRight.rotation.x, 0.35, 10, dt);
      backLeft.rotation.x = THREE.MathUtils.damp(backLeft.rotation.x, -1.1, 10, dt);
      backRight.rotation.x = THREE.MathUtils.damp(backRight.rotation.x, -1.1, 10, dt);
      headGroup.rotation.x = 0.25 + Math.sin(elapsed * 5.0) * 0.08;
      // Super excited rapid tail wag while being petted!
      tailPivot.rotation.y = Math.sin(elapsed * 18.0) * 0.65;
    } else {
      bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, 0, 10, dt);
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, 0, 10, dt);
      if (movingSpeed > 0.25) {
        walkPhase += dt * (8 + movingSpeed * 1.4);
        const swing = Math.sin(walkPhase) * 0.58;
        frontLeft.rotation.x = swing;
        backRight.rotation.x = swing;
        frontRight.rotation.x = -swing;
        backLeft.rotation.x = -swing;
        bodyGroup.position.y = Math.abs(Math.sin(walkPhase)) * 0.04;
      } else {
        frontLeft.rotation.x = THREE.MathUtils.damp(frontLeft.rotation.x, 0, 10, dt);
        frontRight.rotation.x = THREE.MathUtils.damp(frontRight.rotation.x, 0, 10, dt);
        backLeft.rotation.x = THREE.MathUtils.damp(backLeft.rotation.x, 0, 10, dt);
        backRight.rotation.x = THREE.MathUtils.damp(backRight.rotation.x, 0, 10, dt);
      }
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, Math.sin(elapsed * 2.2) * 0.05, 8, dt);
      tailPivot.rotation.y = Math.sin(elapsed * 9.0) * 0.35;
    }
  };

  const dispose = () => {
    scene.remove(root);
    scene.remove(contactShadow);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    name: "Doberman",
    root,
    hitMeshes,
    contactShadow,
    get x() {
      return x;
    },
    get z() {
      return z;
    },
    get facingAngle() {
      return facingAngle;
    },
    get isSitting() {
      return isSitting;
    },
    setSitting,
    update,
    triggerHappyHop,
    dispose,
  };
}
