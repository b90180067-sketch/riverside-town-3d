import * as THREE from 'three';
import { PALETTE } from '../config/constants.js';
import { GARDEN_SPEC } from '../config/layoutData.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Populates instanced foliage, riverside weeping willows, classical street lamps,
 * and stylized strolling pedestrians:
 * - >= 380 total trees (round Mediterranean/olive/cypress trees + riverbank weeping willows)
 * - ~140 vineyard & park bushes
 * - 36 classical street lamps (Plaza, North Stone Bridge, River Promenade, Old Town)
 * - 34 animated pedestrians walking in plaza, market & across Central Bridge
 */
export function buildFoliageAndProps(
  scene,
  {
    riverSystem,
    terrainSystem,
    bridgesSystem,
    plazaLampPositions,
    amphitheaterTreePositions,
    bridgeLampPositions,
    placedFootprints,
    dynamicMaterials,
  }
) {
  const rand = mulberry32(998877);
  let instancedMeshCount = 0;

  const regularTrees = []; // { x, y, z, scaleH, scaleR, color, isCypress }
  const willowTrees = [];  // { x, y, z, scale, color }
  const bushes = [];       // { x, y, z, scale, color }

  const treeGreens = [0x4b6938, 0x5d7d42, 0x425c31, 0x6f8e4d, 0x516e3c, 0x3f542d];
  const willowGreens = [0x5c7644, 0x68834d, 0x51693d];

  function hitsTownStructure(x, z, pad = 2.5) {
    if (Math.hypot(x, z) < 39.5) return true; // plaza & amphitheater interior
    if (Math.abs(x - GARDEN_SPEC.centerX) < 19.5 && Math.abs(z - GARDEN_SPEC.centerZ) < 17.5) return true;
    if (bridgesSystem.queryBridges(x, z).onBridge) return true;
    for (const f of placedFootprints) {
      if (Math.hypot(x - f.x, z - f.z) < f.r + pad) return true;
    }
    return false;
  }

  // 1. 9 Amphitheater back planter trees (SPEC 3.2)
  for (const [tx, ty, tz] of amphitheaterTreePositions) {
    regularTrees.push({
      x: tx,
      y: ty,
      z: tz,
      scaleH: 0.95 + rand() * 0.25,
      scaleR: 0.9 + rand() * 0.22,
      color: treeGreens[Math.floor(rand() * treeGreens.length)],
      isCypress: false,
    });
  }

  // 2. ~76 Weeping Willows lining the S-curve riverbanks (especially North & SW banks + riverside green strip)
  for (let i = 0; i < 88; i++) {
    const t = 0.04 + (i / 87) * 0.92;
    const pt = riverSystem.curve.getPoint(t);
    const rv = riverSystem.queryRiver(pt.x, pt.z);
    const side = i % 2 === 0 ? 1 : -1;
    // Denser along natural banks (North z < -105 & South z > 65), spaced nicely along town promenade
    const isTownCore = pt.z > -105 && pt.z < 68;
    if (isTownCore && i % 3 === 1) continue;

    const offset = rv.halfWidth + (isTownCore ? 2.8 : 4.2 + rand() * 4.5);
    const wx = pt.x + rv.nx * side * offset;
    const wz = pt.z + rv.nz * side * offset;
    if (bridgesSystem.queryBridges(wx, wz).onBridge) continue;
    if (Math.hypot(wx + 30, wz - 4) < 7.5 || Math.hypot(wx + 36.5, wz - 10) < 7.5) continue;

    const wy = Math.max(-0.4, terrainSystem.getTerrainHeight(wx, wz));
    willowTrees.push({
      x: wx,
      y: wy,
      z: wz,
      scale: 0.85 + rand() * 0.52,
      color: willowGreens[Math.floor(rand() * willowGreens.length)],
    });
  }

  // 3. ~55 Town avenue & green belt trees (along East ring road, South park, garden edge, West bank edge)
  for (let i = 0; i < 160 && regularTrees.length < 72; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 52 + rand() * 98;
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;
    const rv = riverSystem.queryRiver(tx, tz);
    if (rv.bankDist < 5.0) continue;
    if (hitsTownStructure(tx, tz, 3.2)) continue;
    // Avoid blocking walk preset viewpoints
    if (Math.hypot(tx - 14, tz - 102) < 7.0) continue;
    if (Math.hypot(tx + 41, tz + 1.5) < 7.0) continue;

    const ty = Math.max(0, terrainSystem.getTerrainHeight(tx, tz));
    regularTrees.push({
      x: tx,
      y: ty,
      z: tz,
      scaleH: 0.85 + rand() * 0.55,
      scaleR: 0.8 + rand() * 0.45,
      color: treeGreens[Math.floor(rand() * treeGreens.length)],
      isCypress: rand() < 0.25,
    });
  }

  // 4. ~295 Surrounding Valley Hillside & Vineyard Forest Trees (r = 158..410m)
  // Add a lush grove framing the North river valley exit so river blends into wooded hills
  for (let i = 0; i < 20; i++) {
    const gx = -42 + (i % 5) * 14 + (rand() - 0.5) * 5;
    const gz = -222 - Math.floor(i / 5) * 10 + (rand() - 0.5) * 5;
    const gy = Math.max(-1.0, terrainSystem.getTerrainHeight(gx, gz));
    regularTrees.push({
      x: gx,
      y: gy,
      z: gz,
      scaleH: 1.5 + rand() * 0.7,
      scaleR: 1.45 + rand() * 0.65,
      color: treeGreens[Math.floor(rand() * treeGreens.length)],
      isCypress: false,
    });
  }

  for (let i = 0; i < 440 && regularTrees.length < 365; i++) {
    const angle = rand() * Math.PI * 2;
    // Bias slightly more trees toward North (-Z), NW, NE visible in Flycam vista
    const rad = 156 + Math.pow(rand(), 0.85) * 250;
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;

    const rv = riverSystem.queryRiver(tx, tz);
    if (rv.bankDist < 8.0) continue;

    const ty = terrainSystem.getTerrainHeight(tx, tz);
    if (ty < 0.5) continue;

    const isCypress = rand() < 0.18;
    regularTrees.push({
      x: tx,
      y: ty - 0.3,
      z: tz,
      scaleH: isCypress ? 1.45 + rand() * 0.65 : 1.05 + rand() * 0.85,
      scaleR: isCypress ? 0.52 + rand() * 0.18 : 1.05 + rand() * 0.85,
      color: treeGreens[Math.floor(rand() * treeGreens.length)],
      isCypress,
    });
  }

  // 5. ~140 Hillside Bushes & Vineyard Hedgerows
  for (let i = 0; i < 140; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 95 + rand() * 235;
    const bx = Math.cos(angle) * rad;
    const bz = Math.sin(angle) * rad;
    const rv = riverSystem.queryRiver(bx, bz);
    if (rv.bankDist < 4.5) continue;
    if (rad < 150 && hitsTownStructure(bx, bz, 2.2)) continue;
    const by = Math.max(0, terrainSystem.getTerrainHeight(bx, bz));
    bushes.push({
      x: bx,
      y: by + 0.4,
      z: bz,
      scale: 0.7 + rand() * 1.1,
      color: treeGreens[Math.floor(rand() * treeGreens.length)],
    });
  }

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // --- InstancedMesh 1..3: Regular Trees (Trunks + Split Town/Hillside Canopies per SPEC Section 6) ---
  // Partition canopies by sun shadow frustum boundary (r <= 165m casts shadow; r > 165m skips shadow pass)
  const SHADOW_RADIUS = 165.0;
  const townTrees = [];
  const hillTrees = [];
  for (let i = 0; i < regularTrees.length; i++) {
    const tr = regularTrees[i];
    tr.rotY = (i * 1.37) % Math.PI;
    if (Math.hypot(tr.x, tr.z) <= SHADOW_RADIUS) {
      townTrees.push(tr);
    } else {
      hillTrees.push(tr);
    }
  }

  // openEnded=true removes hidden caps buried in ground and inside tree crowns (-50% trunk triangles)
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 2.8, 6, 1, true);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x674b36, roughness: 0.92 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, regularTrees.length);
  trunkInst.name = 'InstancedTreeTrunks';
  trunkInst.castShadow = false;
  trunkInst.receiveShadow = true;

  for (let i = 0; i < regularTrees.length; i++) {
    const tr = regularTrees[i];
    const trunkH = 2.6 * tr.scaleH;
    dummy.position.set(tr.x, tr.y + trunkH * 0.48, tr.z);
    dummy.rotation.set(0, tr.rotY, 0);
    dummy.scale.set(tr.scaleR, tr.scaleH, tr.scaleR);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  scene.add(trunkInst);
  instancedMeshCount += 1;

  const crownGeo = new THREE.IcosahedronGeometry(2.3, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });

  function buildCrownInstancedMesh(treeList, name, castShadow) {
    const inst = new THREE.InstancedMesh(crownGeo, crownMat, treeList.length);
    inst.name = name;
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    for (let i = 0; i < treeList.length; i++) {
      const tr = treeList[i];
      const trunkH = 2.6 * tr.scaleH;
      const crownY = tr.y + trunkH * 0.95 + (tr.isCypress ? 2.1 * tr.scaleH : 1.15 * tr.scaleH);
      dummy.position.set(tr.x, crownY, tr.z);
      dummy.rotation.set(0, tr.rotY, 0);
      dummy.scale.set(tr.scaleR, tr.isCypress ? tr.scaleH * 1.65 : tr.scaleH * 0.95, tr.scaleR);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      color.setHex(tr.color);
      inst.setColorAt(i, color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
    instancedMeshCount += 1;
    return inst;
  }

  if (townTrees.length > 0) {
    buildCrownInstancedMesh(townTrees, 'InstancedTownTreeCanopies', true);
  }
  if (hillTrees.length > 0) {
    buildCrownInstancedMesh(hillTrees, 'InstancedHillTreeCanopies', false);
  }

  // --- InstancedMesh 4 & 5: Weeping Willows along Riverbanks ---
  const wTrunkGeo = new THREE.CylinderGeometry(0.22, 0.42, 3.0, 6, 1, true);
  const wTrunkInst = new THREE.InstancedMesh(wTrunkGeo, trunkMat, willowTrees.length);
  wTrunkInst.name = 'InstancedWillowTrunks';

  const wCrownGeo = new THREE.ConeGeometry(3.2, 4.4, 8);
  const wCrownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const wCrownInst = new THREE.InstancedMesh(wCrownGeo, wCrownMat, willowTrees.length);
  wCrownInst.name = 'InstancedWillowCanopies';
  wCrownInst.castShadow = true;
  wCrownInst.receiveShadow = true;

  for (let i = 0; i < willowTrees.length; i++) {
    const wt = willowTrees[i];
    dummy.position.set(wt.x, wt.y + 1.4 * wt.scale, wt.z);
    dummy.rotation.set(0, (i * 0.91) % Math.PI, 0);
    dummy.scale.set(wt.scale, wt.scale, wt.scale);
    dummy.updateMatrix();
    wTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(wt.x, wt.y + 3.4 * wt.scale, wt.z);
    dummy.scale.set(wt.scale * 1.15, wt.scale * 0.92, wt.scale * 1.15);
    dummy.updateMatrix();
    wCrownInst.setMatrixAt(i, dummy.matrix);
    color.setHex(wt.color);
    wCrownInst.setColorAt(i, color);
  }
  wTrunkInst.instanceMatrix.needsUpdate = true;
  wCrownInst.instanceMatrix.needsUpdate = true;
  if (wCrownInst.instanceColor) wCrownInst.instanceColor.needsUpdate = true;
  wTrunkInst.computeBoundingSphere();
  wCrownInst.computeBoundingSphere();
  scene.add(wTrunkInst, wCrownInst);
  instancedMeshCount += 2;

  // --- InstancedMesh 6: Hillside & Park Bushes ---
  const bushGeo = new THREE.IcosahedronGeometry(1.15, 0);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushes.length);
  bushInst.name = 'InstancedHillsideBushes';
  bushInst.receiveShadow = true;
  for (let i = 0; i < bushes.length; i++) {
    const b = bushes[i];
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(0, i * 0.6, 0);
    dummy.scale.set(b.scale * 1.3, b.scale * 0.72, b.scale * 1.2);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
    color.setHex(b.color);
    bushInst.setColorAt(i, color);
  }
  bushInst.instanceMatrix.needsUpdate = true;
  if (bushInst.instanceColor) bushInst.instanceColor.needsUpdate = true;
  bushInst.computeBoundingSphere();
  scene.add(bushInst);
  instancedMeshCount += 1;

  // --- InstancedMesh 7 & 8: Classical Street Lamps (Plaza + North Bridge + Promenade) ---
  const lampPositions = [...plazaLampPositions, ...bridgeLampPositions];
  // Add riverside promenade & old town avenue lamps
  const promenadeTs = [0.28, 0.34, 0.42, 0.49, 0.57, 0.64];
  for (const t of promenadeTs) {
    const pt = riverSystem.curve.getPoint(t);
    const rv = riverSystem.queryRiver(pt.x, pt.z);
    for (const side of [-1, 1]) {
      const lx = pt.x + rv.nx * side * (rv.halfWidth + 2.1);
      const lz = pt.z + rv.nz * side * (rv.halfWidth + 2.1);
      if (bridgesSystem.queryBridges(lx, lz).onBridge) continue;
      lampPositions.push([lx, 0.08, lz]);
    }
  }
  // Old town plaza approaches & yellow arch entrance lamps
  lampPositions.push(
    [-12.5, 0.05, 48.0],
    [-3.5, 0.05, 48.0],
    [-8.0, 0.05, 65.5],
    [16.0, 0.05, 31.0],
    [-15.0, 0.05, 29.0],
    [-38.0, 0.05, 0.5],
    [29.0, 0.05, 16.0],
    [-40.0, 0.05, 84.0]
  );

  const poleGeo = new THREE.CylinderGeometry(0.06, 0.12, 4.0, 6, 1, true);
  const poleMat = new THREE.MeshStandardMaterial({ color: PALETTE.LAMP_DARK, roughness: 0.5, metalness: 0.45 });
  const lampPoleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  lampPoleInst.name = 'InstancedStreetLampPoles';

  const globeGeo = new THREE.OctahedronGeometry(0.26, 1);
  const lampGlobeInst = new THREE.InstancedMesh(globeGeo, dynamicMaterials.lampGlowMat, lampPositions.length);
  lampGlobeInst.name = 'InstancedStreetLampGlobes';

  for (let i = 0; i < lampPositions.length; i++) {
    const [lx, ly, lz] = lampPositions[i];
    dummy.position.set(lx, ly + 2.0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, ly + 4.15, lz);
    dummy.updateMatrix();
    lampGlobeInst.setMatrixAt(i, dummy.matrix);
  }
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampGlobeInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.computeBoundingSphere();
  lampGlobeInst.computeBoundingSphere();
  scene.add(lampPoleInst, lampGlobeInst);
  instancedMeshCount += 2;

  // --- InstancedMesh 8 & 9: Animated Stylized Pedestrians (34 strolling townsfolk) ---
  const pedCount = 34;
  const outfitColors = [0xc94a3b, 0x3b6fa8, 0xe2b144, 0x4d8d78, 0x8b5b7a, 0xd9804c, 0xf0eadc, 0x5c6f82];
  const pedStates = [];

  for (let i = 0; i < pedCount; i++) {
    if (i < 16) {
      // Strolling circularly around the Circular Plaza
      pedStates.push({
        kind: 'plazaRing',
        radius: 8.5 + (i % 4) * 3.8 + rand() * 1.4,
        angle: (i / 16) * Math.PI * 2,
        speed: (i % 2 === 0 ? 1 : -1) * (0.055 + rand() * 0.045),
        phase: rand() * Math.PI * 2,
        color: outfitColors[i % outfitColors.length],
      });
    } else if (i < 26) {
      // Browsing along the Umbrella Market walkway
      const idx = i - 16;
      pedStates.push({
        kind: 'line',
        x0: -32.5,
        z0: 18.6 + (idx % 3 - 1) * 0.9,
        x1: -15.5,
        z1: 17.6 + (idx % 3 - 1) * 0.9,
        t: rand(),
        dir: idx % 2 === 0 ? 1 : -1,
        speed: 0.06 + rand() * 0.04,
        phase: rand() * Math.PI * 2,
        color: outfitColors[i % outfitColors.length],
      });
    } else {
      // Walking back and forth across Central Truss Bridge
      const idx = i - 26;
      pedStates.push({
        kind: 'bridge',
        bridge: bridgesSystem.bridges[1], // Central Bridge
        s: -14 + (idx / 8) * 28,
        lat: (idx % 2 === 0 ? 1 : -1) * (1.2 + rand() * 1.2),
        dir: idx % 2 === 0 ? 1 : -1,
        speed: 1.15 + rand() * 0.45,
        phase: rand() * Math.PI * 2,
        color: outfitColors[i % outfitColors.length],
      });
    }
  }

  const pedBodyGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.15, 7);
  const pedBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const pedBodyInst = new THREE.InstancedMesh(pedBodyGeo, pedBodyMat, pedCount);
  pedBodyInst.castShadow = true;
  pedBodyInst.name = 'InstancedPedestrianBodies';

  const pedHeadGeo = new THREE.SphereGeometry(0.19, 7, 6);
  const pedHeadMat = new THREE.MeshStandardMaterial({ color: 0xebd0b4, roughness: 0.78 });
  const pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, pedHeadMat, pedCount);
  pedHeadInst.name = 'InstancedPedestrianHeads';

  for (let i = 0; i < pedCount; i++) {
    color.setHex(pedStates[i].color);
    pedBodyInst.setColorAt(i, color);
  }
  if (pedBodyInst.instanceColor) pedBodyInst.instanceColor.needsUpdate = true;

  // Conservative bounding sphere enclosing all pedestrian paths (Plaza ring, Market aisle & Central Bridge)
  const pedBounds = new THREE.Sphere(new THREE.Vector3(-24, 3, 0), 68);
  pedBodyInst.boundingSphere = pedBounds;
  pedHeadInst.boundingSphere = pedBounds.clone();

  scene.add(pedBodyInst, pedHeadInst);
  instancedMeshCount += 2;

  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3(1, 1, 1);
  const _mat = new THREE.Matrix4();
  const _brPedScratch = { onBridge: false, height: 0 };

  function updatePedestrians(dt, elapsed) {
    for (let i = 0; i < pedCount; i++) {
      const p = pedStates[i];
      let px = 0;
      let py = 0.04;
      let pz = 0;

      if (p.kind === 'plazaRing') {
        p.angle += dt * p.speed;
        px = Math.cos(p.angle) * p.radius;
        pz = Math.sin(p.angle) * p.radius;
      } else if (p.kind === 'line') {
        p.t += dt * p.speed * p.dir;
        if (p.t > 1) {
          p.t = 1;
          p.dir = -1;
        } else if (p.t < 0) {
          p.t = 0;
          p.dir = 1;
        }
        px = p.x0 + (p.x1 - p.x0) * p.t;
        pz = p.z0 + (p.z1 - p.z0) * p.t;
      } else {
        const b = p.bridge;
        p.s += dt * p.speed * p.dir;
        if (p.s > b.halfL - 1.0) {
          p.s = b.halfL - 1.0;
          p.dir = -1;
        } else if (p.s < -b.halfL + 1.0) {
          p.s = -b.halfL + 1.0;
          p.dir = 1;
        }
        px = b.cx + b.dirX * p.s + b.latX * p.lat;
        pz = b.cz + b.dirZ * p.s + b.latZ * p.lat;
        const br = bridgesSystem.queryBridges(px, pz, _brPedScratch);
        py = br.onBridge ? br.height : 0.05;
      }

      const bob = Math.abs(Math.sin(elapsed * 5.2 + p.phase)) * 0.07;

      _pos.set(px, py + 0.58 + bob, pz);
      _mat.compose(_pos, _quat, _scale);
      pedBodyInst.setMatrixAt(i, _mat);

      _pos.set(px, py + 1.32 + bob, pz);
      _mat.compose(_pos, _quat, _scale);
      pedHeadInst.setMatrixAt(i, _mat);
    }

    pedBodyInst.instanceMatrix.needsUpdate = true;
    pedHeadInst.instanceMatrix.needsUpdate = true;
  }

  updatePedestrians(0, 0);

  return {
    treeCount: regularTrees.length + willowTrees.length,
    instancedMeshCount,
    update: updatePedestrians,
  };
}
