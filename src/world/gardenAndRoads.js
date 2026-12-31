import * as THREE from 'three';
import { PALETTE, CAR_COLORS } from '../config/constants.js';
import { GARDEN_SPEC } from '../config/layoutData.js';
import { ROAD_HALF_WIDTH, createRingRoadCurve } from '../systems/spatial.js';
import { createRoadTexture } from '../systems/textures.js';

/**
 * Builds:
 * 1. Southwest Square-Grid Allotment Vegetable Garden (16 raised wooden beds, 2 pergolas, 1 shed, instanced crops)
 * 2. Closed Asphalt Ring Road wrapping the town and linking North & South bridges
 * 3. 8 Animated Low-Poly Cars (using 5 InstancedMeshes for crisp performance)
 */
export function buildGardenAndRoads(scene, batcher, bridgesSystem, terrainSystem, dynamicMaterials, colliders, prebuiltRoadCurve = null) {
  let instancedMeshCount = 0;

  // =========================================================================
  // 1. SOUTHWEST SQUARE-GRID VEGETABLE GARDEN (-48, 0, 98)
  // =========================================================================
  const g = GARDEN_SPEC;
  // Compacted sandy earth garden pad
  batcher.addBox('wood', g.width + 2.4, 0.14, g.depth + 2.4, {
    x: g.centerX,
    y: 0.04,
    z: g.centerZ,
    color: PALETTE.GARDEN_PATH,
  });

  // Low timber perimeter fence with a proper 3.6 m south gate opening
  const fenceHalfW = g.width / 2 + 1.0;
  const fenceHalfD = g.depth / 2 + 1.0;
  const gateHalfW = 1.8;
  const southFenceZ = g.centerZ + fenceHalfD;
  const northFenceZ = g.centerZ - fenceHalfD;
  const southSegmentW = fenceHalfW - gateHalfW;
  const southLeftX = g.centerX - (fenceHalfW + gateHalfW) / 2;
  const southRightX = g.centerX + (fenceHalfW + gateHalfW) / 2;
  batcher.addBox('wood', g.width + 2.0, 0.65, 0.18, { x: g.centerX, y: 0.35, z: northFenceZ, color: PALETTE.WOOD_DARK });
  batcher.addBox('wood', southSegmentW, 0.65, 0.18, { x: southLeftX, y: 0.35, z: southFenceZ, color: PALETTE.WOOD_DARK });
  batcher.addBox('wood', southSegmentW, 0.65, 0.18, { x: southRightX, y: 0.35, z: southFenceZ, color: PALETTE.WOOD_DARK });
  batcher.addBox('wood', 0.18, 0.65, g.depth + 2.0, { x: g.centerX - fenceHalfW, y: 0.35, z: g.centerZ, color: PALETTE.WOOD_DARK });
  batcher.addBox('wood', 0.18, 0.65, g.depth + 2.0, { x: g.centerX + fenceHalfW, y: 0.35, z: g.centerZ, color: PALETTE.WOOD_DARK });
  // Gate posts + little timber lintel marking the south entrance
  for (const side of [-1, 1]) {
    batcher.addBox('wood', 0.32, 1.85, 0.32, {
      x: g.centerX + side * (gateHalfW + 0.08),
      y: 0.92,
      z: southFenceZ,
      color: 0x7a5a3c,
    });
    batcher.addBox('detail', 0.44, 0.13, 0.44, {
      x: g.centerX + side * (gateHalfW + 0.08),
      y: 1.86,
      z: southFenceZ,
      color: 0xcfc3aa,
    });
  }
  batcher.addBox('wood', gateHalfW * 2 + 0.65, 0.22, 0.26, {
    x: g.centerX,
    y: 2.04,
    z: southFenceZ,
    color: 0x6e4f35,
  });

  // Fence colliders (leave the 3.6 m gate open)
  colliders.addBox(g.centerX, northFenceZ, g.width + 2.0, 0.34, 0);
  colliders.addBox(southLeftX, southFenceZ, southSegmentW, 0.34, 0);
  colliders.addBox(southRightX, southFenceZ, southSegmentW, 0.34, 0);
  colliders.addBox(g.centerX - fenceHalfW, g.centerZ, 0.34, g.depth + 2.0, 0);
  colliders.addBox(g.centerX + fenceHalfW, g.centerZ, 0.34, g.depth + 2.0, 0);

  // 4 x 4 = 16 Raised Timber Garden Beds (6.2m x 5.2m, 1.6m paths)
  const totalGridW = g.cols * g.bedW + (g.cols - 1) * g.gap;
  const totalGridD = g.rows * g.bedD + (g.rows - 1) * g.gap;
  const startX = g.centerX - totalGridW / 2 + g.bedW / 2;
  const startZ = g.centerZ - totalGridD / 2 + g.bedD / 2;

  const cropInstances = [];
  const cropPalette = [0x5d8d3b, 0x79a84b, 0x477434, 0x8fb555, 0x568247, 0xd48b45, 0x9a6b9e, 0xc4b24d];

  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.cols; c++) {
      const bx = startX + c * (g.bedW + g.gap);
      const bz = startZ + r * (g.bedD + g.gap);

      // Timber bed frame (height 0.32m)
      batcher.addBox('wood', g.bedW, 0.32, g.bedD, {
        x: bx,
        y: 0.16,
        z: bz,
        color: PALETTE.WOOD_DARK,
      });
      // Rich dark soil top inside timber border
      batcher.addBox('wood', g.bedW - 0.34, 0.36, g.bedD - 0.34, {
        x: bx,
        y: 0.18,
        z: bz,
        color: PALETTE.SOIL_DARK,
      });
      // Solid raised bed blocks walking through crops while leaving 1.6 m paths readable
      colliders.addBox(bx, bz, g.bedW - 0.25, g.bedD - 0.25, 0);

      // Populate neat rows of vegetable mounds/cabbages inside each bed (16 crops per bed -> 256 total!)
      const rowColor = cropPalette[(r * 3 + c) % cropPalette.length];
      for (let mr = 0; mr < 4; mr++) {
        for (let mc = 0; mc < 4; mc++) {
          const cx = bx - g.bedW / 2 + 0.9 + mc * ((g.bedW - 1.8) / 3);
          const cz = bz - g.bedD / 2 + 0.8 + mr * ((g.bedD - 1.6) / 3);
          const scale = 0.42 + (((r + c + mr + mc) % 3) * 0.12);
          cropInstances.push({ x: cx, y: 0.46, z: cz, scale, color: rowColor });
        }
      }
    }
  }

  // InstancedMesh for all 256 vegetable crops
  const cropGeo = new THREE.DodecahedronGeometry(0.45, 0);
  const cropMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
  });
  const cropInstanced = new THREE.InstancedMesh(cropGeo, cropMat, cropInstances.length);
  cropInstanced.name = 'InstancedGardenCrops';
  cropInstanced.castShadow = false;
  cropInstanced.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < cropInstances.length; i++) {
    const ci = cropInstances[i];
    dummy.position.set(ci.x, ci.y, ci.z);
    dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
    dummy.scale.set(ci.scale * 1.15, ci.scale * 0.75, ci.scale * 1.15);
    dummy.updateMatrix();
    cropInstanced.setMatrixAt(i, dummy.matrix);
    color.setHex(ci.color);
    cropInstanced.setColorAt(i, color);
  }
  cropInstanced.instanceMatrix.needsUpdate = true;
  if (cropInstanced.instanceColor) cropInstanced.instanceColor.needsUpdate = true;
  cropInstanced.computeBoundingSphere();
  scene.add(cropInstanced);
  instancedMeshCount += 1;

  // 2 Timber Trellis Pergolas centered in the 1.6 m horizontal walkway gaps
  // (previous spans 3.6 m x 2.2 m overlapped the raised beds on both sides)
  for (const [px, pz] of [[-48.0, 91.2], [-48.0, 104.8]]) {
    for (const dx of [-0.72, 0.72]) {
      for (const dz of [-0.68, 0.68]) {
        batcher.addBox('wood', 0.14, 2.5, 0.14, { x: px + dx, y: 1.25, z: pz + dz, color: PALETTE.WOOD_DARK });
      }
    }
    for (let beam = -0.72; beam <= 0.73; beam += 0.36) {
      batcher.addBox('wood', 0.11, 0.13, 1.55, { x: px + beam, y: 2.52, z: pz, color: PALETTE.WOOD_DARK });
    }
    for (const dx of [-0.76, 0.76]) {
      batcher.addBox('wood', 0.12, 0.12, 1.55, { x: px + dx, y: 2.44, z: pz, color: 0x7a5a3c });
    }
  }

  // 1 Garden Tool Shed at (-56.0, 0, 112.0)
  const [sx, sz] = g.shedPos;
  batcher.addBox('wood', 4.6, 2.7, 3.4, { x: sx, y: 1.35, z: sz, color: 0x9b7954 });
  batcher.addGableRoof('roofTile', 5.2, 1.4, 4.0, { x: sx, y: 2.7, z: sz, color: PALETTE.ROOF_TILE });
  batcher.addBox('wood', 1.1, 2.0, 0.16, { x: sx, y: 1.0, z: sz - 1.72, color: PALETTE.WOOD_DARK });
  // Shed window, roof ridge and trim
  batcher.addBox('windowLit', 1.0, 0.85, 0.14, { x: sx + 1.25, y: 1.55, z: sz - 1.72, color: PALETTE.WINDOW_DARK });
  batcher.addBox('detail', 1.26, 0.12, 0.24, { x: sx + 1.25, y: 1.08, z: sz - 1.75, color: PALETTE.TRIM_WHITE });
  batcher.addBox('detail', 1.26, 0.12, 0.24, { x: sx + 1.25, y: 2.02, z: sz - 1.75, color: PALETTE.TRIM_WHITE });
  batcher.addBox('detail', 0.11, 0.85, 0.2, { x: sx + 0.68, y: 1.55, z: sz - 1.75, color: PALETTE.TRIM_WHITE });
  batcher.addBox('detail', 0.11, 0.85, 0.2, { x: sx + 1.82, y: 1.55, z: sz - 1.75, color: PALETTE.TRIM_WHITE });
  batcher.addBox('detail', 5.35, 0.13, 0.22, { x: sx, y: 4.12, z: sz, color: PALETTE.ROOF_TILE_DARK });
  // Scarecrow tucked into the raised bed corner beside the crossing (clear of walkway)
  const scX = -49.6;
  const scZ = 99.4;
  batcher.addBox('detail', 0.16, 2.45, 0.16, { x: scX, y: 1.22, z: scZ, color: 0x6e4f35 });
  batcher.addBox('detail', 1.6, 0.14, 0.14, { x: scX, y: 1.72, z: scZ, color: 0x6e4f35 });
  batcher.addBox('detail', 0.92, 0.82, 0.32, { x: scX, y: 1.45, z: scZ, color: 0x8f4d3d });
  batcher.addBox('detail', 0.68, 0.42, 0.26, { x: scX, y: 1.05, z: scZ, color: 0x415f79 });
  batcher.addCylinder('detail', 0.25, 0.25, 0.42, 8, { x: scX, y: 2.06, z: scZ, color: 0xe6cda7 });
  batcher.addCylinder('detail', 0.42, 0.42, 0.07, 10, { x: scX, y: 2.31, z: scZ, color: 0xc59c48 });
  batcher.addCylinder('detail', 0.14, 0.28, 0.42, 8, { x: scX, y: 2.47, z: scZ, color: 0xc59c48 });
  // Decorative fence posts & rose/flower corner planters
  const fenceCols = [0xd85f59, 0xe5b03f, 0xf0e4d0, 0xd97d8d];
  let fIdx = 0;
  for (const fz of [northFenceZ, southFenceZ]) {
    const isSouth = fz === southFenceZ;
    for (let k = -2; k <= 2; k++) {
      if (isSouth && k === 0) continue; // keep the central south gateway clear
      batcher.addBox('detail', 0.26, 0.86, 0.26, { x: g.centerX + k * 9.2, y: 0.43, z: fz, color: 0x7a5a3c });
      batcher.addBox('detail', 0.34, 0.1, 0.34, { x: g.centerX + k * 9.2, y: 0.91, z: fz, color: 0xcfc3aa });
    }
  }
  for (const fx of [g.centerX - fenceHalfW, g.centerX + fenceHalfW]) {
    for (const fzOff of [-7.0, 0.0, 7.0]) {
      batcher.addBox('detail', 0.26, 0.86, 0.26, { x: fx, y: 0.43, z: g.centerZ + fzOff, color: 0x7a5a3c });
      batcher.addBox('detail', 0.56, 0.32, 0.56, { x: fx + (fx < g.centerX ? -0.6 : 0.6), y: 0.24, z: g.centerZ + fzOff, color: 0x6b4a31 });
      batcher.addBox('detail', 0.46, 0.32, 0.46, { x: fx + (fx < g.centerX ? -0.6 : 0.6), y: 0.56, z: g.centerZ + fzOff, color: 0x5c8644 });
      batcher.addBox('detail', 0.3, 0.22, 0.3, { x: fx + (fx < g.centerX ? -0.6 : 0.6), y: 0.82, z: g.centerZ + fzOff, color: fenceCols[fIdx++ % fenceCols.length] });
    }
  }
  colliders.addBox(sx, sz, 4.9, 3.7, 0);

  // =========================================================================
  // 2. CLOSED ASPHALT RING ROAD RIBBON
  // =========================================================================
  const roadCurve = prebuiltRoadCurve || createRingRoadCurve(bridgesSystem);

  const roadSegs = 260;
  const roadHalfW = ROAD_HALF_WIDTH; // 7.5m wide asphalt road
  const rPositions = new Float32Array((roadSegs + 1) * 2 * 3);
  const rUvs = new Float32Array((roadSegs + 1) * 2 * 2);
  const rIndices = [];

  for (let i = 0; i <= roadSegs; i++) {
    const t = i / roadSegs;
    const pt = roadCurve.getPointAt(t);
    const tan = roadCurve.getTangentAt(t).normalize();
    const nx = tan.z;
    const nz = -tan.x;

    // If passing across a bridge deck, drop road ribbon slightly beneath deck so bridge deck renders cleanly
    const br = bridgesSystem.queryBridges(pt.x, pt.z);
    const groundY = Math.max(0.0, terrainSystem.getTerrainHeight(pt.x, pt.z));
    const ry = br.onBridge ? br.height - 0.14 : groundY + 0.065;

    const idx = i * 2;
    rPositions[idx * 3] = pt.x - nx * roadHalfW;
    rPositions[idx * 3 + 1] = ry;
    rPositions[idx * 3 + 2] = pt.z - nz * roadHalfW;

    rPositions[(idx + 1) * 3] = pt.x + nx * roadHalfW;
    rPositions[(idx + 1) * 3 + 1] = ry;
    rPositions[(idx + 1) * 3 + 2] = pt.z + nz * roadHalfW;

    const vCoord = t * 54.0;
    rUvs[idx * 2] = 0;
    rUvs[idx * 2 + 1] = vCoord;
    rUvs[(idx + 1) * 2] = 1;
    rUvs[(idx + 1) * 2 + 1] = vCoord;
  }

  for (let i = 0; i < roadSegs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    rIndices.push(a, c, b, b, c, d);
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.BufferAttribute(rPositions, 3));
  roadGeo.setAttribute('uv', new THREE.BufferAttribute(rUvs, 2));
  roadGeo.setIndex(rIndices);
  roadGeo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    map: createRoadTexture(),
    roughness: 0.9,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.name = 'TownRingRoad';
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  // =========================================================================
  // 3. 8 ANIMATED LOW-POLY CARS (5 InstancedMeshes for low draw calls)
  // =========================================================================
  const carCount = 8;
  const roadTotalLen = roadCurve.getLength();

  const carsState = [];
  for (let i = 0; i < carCount; i++) {
    const laneSign = i % 2 === 0 ? 1 : -1; // right/left lanes driving opposite directions
    const t0 = (i / carCount + 0.03) % 1.0;
    carsState.push({
      t0,
      t: t0,
      speed: (7.4 + (i % 4) * 1.1) / roadTotalLen, // 7.4..10.7 m/s converted to normalized curve speed
      dir: laneSign,
      laneOffset: laneSign * 1.55,
      color: CAR_COLORS[i % CAR_COLORS.length],
    });
  }

  // Chassis
  const bodyGeo = new THREE.BoxGeometry(1.78, 0.68, 3.95);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.25 });
  const bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, carCount);
  bodyInst.castShadow = true;
  bodyInst.receiveShadow = true;
  bodyInst.name = 'InstancedCarBodies';

  // Cabin glass/roof
  const cabinGeo = new THREE.BoxGeometry(1.52, 0.56, 2.05);
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x334756, roughness: 0.2, metalness: 0.45 });
  const cabinInst = new THREE.InstancedMesh(cabinGeo, cabinMat, carCount);
  cabinInst.castShadow = true;
  cabinInst.name = 'InstancedCarCabins';

  // 4 Wheels per car (32 total)
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222427, roughness: 0.9 });
  const wheelInst = new THREE.InstancedMesh(wheelGeo, wheelMat, carCount * 4);
  wheelInst.name = 'InstancedCarWheels';

  // Headlights (2 per car) & Taillights (2 per car)
  const lightGeo = new THREE.BoxGeometry(0.34, 0.18, 0.12);
  const headInst = new THREE.InstancedMesh(lightGeo, dynamicMaterials.carHeadlightMat, carCount * 2);
  headInst.name = 'InstancedCarHeadlights';
  const tailInst = new THREE.InstancedMesh(lightGeo, dynamicMaterials.carTaillightMat, carCount * 2);
  tailInst.name = 'InstancedCarTaillights';

  for (let i = 0; i < carCount; i++) {
    color.setHex(carsState[i].color);
    bodyInst.setColorAt(i, color);
  }
  if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;

  // Conservative bounding sphere enclosing the entire ring-road loop so dynamic cars never suffer stale frame-0 culling
  const carRingBounds = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 220);
  bodyInst.boundingSphere = carRingBounds;
  cabinInst.boundingSphere = carRingBounds.clone();
  wheelInst.boundingSphere = carRingBounds.clone();
  headInst.boundingSphere = carRingBounds.clone();
  tailInst.boundingSphere = carRingBounds.clone();

  scene.add(bodyInst, cabinInst, wheelInst, headInst, tailInst);
  instancedMeshCount += 5;

  // Reusable scratch objects (zero per-frame heap allocation)
  const _pt = new THREE.Vector3();
  const _ptAhead = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _scale = new THREE.Vector3(1, 1, 1);
  const _mat = new THREE.Matrix4();
  const _localOff = new THREE.Vector3();
  const _brRoadScratch = { onBridge: false, height: 0 };
  const WHEEL_OFFSETS = [
    [-0.86, 0.32, 1.2],
    [0.86, 0.32, 1.2],
    [-0.86, 0.32, -1.2],
    [0.86, 0.32, -1.2],
  ];

  function sampleRoadSurfaceY(x, z) {
    const br = bridgesSystem.queryBridges(x, z, _brRoadScratch);
    if (br.onBridge) return br.height;
    return Math.max(0.0, terrainSystem.getTerrainHeight(x, z)) + 0.06;
  }

  function updateCars(dt, elapsed = null) {
    for (let i = 0; i < carCount; i++) {
      const c = carsState[i];
      if (elapsed !== null) {
        const raw = c.t0 + elapsed * c.speed * c.dir;
        c.t = ((raw % 1.0) + 1.0) % 1.0;
      } else {
        c.t = (c.t + dt * c.speed * c.dir + 1.0) % 1.0;
      }

      roadCurve.getPointAt(c.t, _pt);
      // Zero-allocation curve tangent (avoids Curve.getTangentAt internal Vector3 allocations)
      roadCurve.getPointAt((c.t + 0.002) % 1.0, _tan);
      _tan.sub(_pt).normalize();

      // Lateral right-hand vector relative to curve tangent
      const nx = _tan.z;
      const nz = -_tan.x;
      const cx = _pt.x + nx * c.laneOffset;
      const cz = _pt.z + nz * c.laneOffset;
      const cy = sampleRoadSurfaceY(cx, cz);

      // Compute forward heading and bridge pitch
      const tAhead = (c.t + 0.004 * c.dir + 1.0) % 1.0;
      roadCurve.getPointAt(tAhead, _ptAhead);
      const ax = _ptAhead.x + nx * c.laneOffset;
      const az = _ptAhead.z + nz * c.laneOffset;
      const ay = sampleRoadSurfaceY(ax, az);

      const dx = ax - cx;
      const dy = ay - cy;
      const dz = az - cz;
      const horiz = Math.hypot(dx, dz) || 1;
      const yaw = Math.atan2(dx, dz);
      const pitch = -Math.atan2(dy, horiz);

      _euler.set(pitch, yaw, 0, 'YXZ');
      _quat.setFromEuler(_euler);

      // Chassis
      _localOff.set(0, 0.56, 0).applyQuaternion(_quat);
      _pos.set(cx + _localOff.x, cy + _localOff.y, cz + _localOff.z);
      _mat.compose(_pos, _quat, _scale);
      bodyInst.setMatrixAt(i, _mat);

      // Cabin
      _localOff.set(0, 1.12, -0.18).applyQuaternion(_quat);
      _pos.set(cx + _localOff.x, cy + _localOff.y, cz + _localOff.z);
      _mat.compose(_pos, _quat, _scale);
      cabinInst.setMatrixAt(i, _mat);

      // 4 Wheels
      for (let wIdx = 0; wIdx < 4; wIdx++) {
        const wOff = WHEEL_OFFSETS[wIdx];
        _localOff.set(wOff[0], wOff[1], wOff[2]).applyQuaternion(_quat);
        _pos.set(cx + _localOff.x, cy + _localOff.y, cz + _localOff.z);
        _mat.compose(_pos, _quat, _scale);
        wheelInst.setMatrixAt(i * 4 + wIdx, _mat);
      }

      // Headlights & Taillights
      for (let side = 0; side < 2; side++) {
        const lx = side === 0 ? -0.58 : 0.58;
        _localOff.set(lx, 0.58, 1.98).applyQuaternion(_quat);
        _pos.set(cx + _localOff.x, cy + _localOff.y, cz + _localOff.z);
        _mat.compose(_pos, _quat, _scale);
        headInst.setMatrixAt(i * 2 + side, _mat);

        _localOff.set(lx, 0.58, -1.98).applyQuaternion(_quat);
        _pos.set(cx + _localOff.x, cy + _localOff.y, cz + _localOff.z);
        _mat.compose(_pos, _quat, _scale);
        tailInst.setMatrixAt(i * 2 + side, _mat);
      }
    }

    bodyInst.instanceMatrix.needsUpdate = true;
    cabinInst.instanceMatrix.needsUpdate = true;
    wheelInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
    tailInst.instanceMatrix.needsUpdate = true;
  }

  // Place cars immediately on frame 0
  updateCars(0);

  return {
    carCount,
    instancedMeshCount,
    roadCurve,
    gardenBedCount: g.rows * g.cols,
    update: updateCars,
  };
}
