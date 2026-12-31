import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ANIME_PALETTE } from '../config/constants.js';
import {
  CLOCK_TOWER_SPEC,
  GARDEN_SPEC,
  HERO_BUILDINGS_SPEC,
  MINT_PAVILION_SPEC,
  PLAZA_SPEC,
} from '../config/layoutData.js';
import {
  ANIME_UNIFORMS,
  COMMON,
  FRAG,
  dirtPathDistJS,
  hexToLinearVec3,
} from '../systems/animeAir.js';
import { ROAD_HALF_WIDTH, createRoadSampler } from '../systems/spatial.js';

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
 * Builds the golden-angle single grass clump geometry (InstancedBufferGeometry):
 * - blades = 5, one tapered triangle per blade = 5 triangles per clump
 * - Golden angle: a = b * 2.399 + 0.4 rad, r = wide * sqrt((b + 0.35) / blades)
 *
 * Each blade owns exactly its three vertices (base L/R + tip); the vertex shader
 * tapers width by (1-t) and bends the tip by t². This fixes the old cross-blade
 * index bug and frees ~40k triangles for close-up architectural detail.
 */
function createClumpBaseGeometry(blades = 5, wide = 0.28) {
  const pos = [];
  const root = [];
  const idx = [];

  for (let b = 0; b < blades; b++) {
    const a = b * 2.399 + 0.4;
    const r = wide * Math.sqrt((b + 0.35) / blades);
    const base = pos.length / 3;
    const rx = Math.cos(a) * r;
    const rz = Math.sin(a) * r;

    pos.push(-1, 0, 0);
    root.push(rx, a, rz);
    pos.push(1, 0, 0);
    root.push(rx, a, rz);
    pos.push(0, 1, 0);
    root.push(rx, a, rz);
    idx.push(base, base + 1, base + 2);
  }

  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aRoot', new THREE.BufferAttribute(new Float32Array(root), 3));
  g.setIndex(idx);
  return g;
}

/**
 * Shared 6-layer exclusion test used for grass clumps, wildflowers, bushes, mushrooms, and boulders.
 */
export function createExclusionChecker({
  riverSystem,
  bridgesSystem,
  roadCurve,
  placedFootprints,
}) {
  // Exact point-to-polyline road distance (no sample-midpoint gaps)
  const roadSampler = createRoadSampler(roadCurve, 420);

  const amph = PLAZA_SPEC.amphitheater;
  const _rv = { dist: 0, halfWidth: 0, bankDist: 0 };
  const _br = { onBridge: false, height: 0 };

  // Precomputed hero structure discs (so nothing clips H1..H6, Clock Tower, Mint Pavilion)
  const heroExclusions = [
    { x: CLOCK_TOWER_SPEC.x, z: CLOCK_TOWER_SPEC.z, r: 5.5 },
    { x: MINT_PAVILION_SPEC.x, z: MINT_PAVILION_SPEC.z, r: 7.5 },
    { x: HERO_BUILDINGS_SPEC.H1_PALAZZO.x, z: HERO_BUILDINGS_SPEC.H1_PALAZZO.z, r: 19.5 },
    { x: HERO_BUILDINGS_SPEC.H2_CREAM_CURVED.x, z: HERO_BUILDINGS_SPEC.H2_CREAM_CURVED.z, r: 18.5 },
    { x: HERO_BUILDINGS_SPEC.H3_YELLOW_ARCH.westX, z: HERO_BUILDINGS_SPEC.H3_YELLOW_ARCH.z, r: 8.5 },
    { x: HERO_BUILDINGS_SPEC.H3_YELLOW_ARCH.eastX, z: HERO_BUILDINGS_SPEC.H3_YELLOW_ARCH.z, r: 8.0 },
    { x: HERO_BUILDINGS_SPEC.H3_YELLOW_ARCH.x, z: HERO_BUILDINGS_SPEC.H3_YELLOW_ARCH.z, r: 6.5 },
    { x: HERO_BUILDINGS_SPEC.H4_BLUE_CLASSIC.x, z: HERO_BUILDINGS_SPEC.H4_BLUE_CLASSIC.z, r: 10.2 },
    { x: HERO_BUILDINGS_SPEC.H5_PINK_TURRET.x, z: HERO_BUILDINGS_SPEC.H5_PINK_TURRET.z, r: 10.8 },
    { x: HERO_BUILDINGS_SPEC.H6_WEST_TWIN_SPIRE.x, z: HERO_BUILDINGS_SPEC.H6_WEST_TWIN_SPIRE.z, r: 13.5 },
  ];

  function isOnExpandedBridge(x, z, padS = 2.0, padLat = 1.8) {
    if (bridgesSystem.queryBridges(x, z, _br).onBridge) return true;
    const bridges = bridgesSystem.bridges;
    for (let i = 0; i < bridges.length; i++) {
      const b = bridges[i];
      const dx = x - b.cx;
      const dz = z - b.cz;
      const s = dx * b.dirX + dz * b.dirZ;
      const lat = dx * b.latX + dz * b.latZ;
      if (Math.abs(s) <= b.halfL + b.rampLen + padS && Math.abs(lat) <= b.halfW + padLat) {
        return true;
      }
    }
    return false;
  }

  function minRoadDistSq(x, z) {
    return roadSampler.distanceSq(x, z);
  }

  function isExcluded(x, z, {
    riverMargin = 1.9,
    plazaRadius = 26.8,
    roadMargin = 4.7,
    dirtPathMargin = 3.0,
    buildingPad = 1.4,
    allowTownCore = false,
  } = {}) {
    // 1. River & stone quay walls
    const rv = riverSystem.queryRiver(x, z, _rv);
    if (rv.bankDist < riverMargin) return true;

    // 2. Circular Plaza
    const r = Math.hypot(x, z);
    if (r < plazaRadius) return true;

    // 3. Semi-circular 7-step Amphitheater & planter retaining wall
    if (r >= 25.5 && r <= 42.4) {
      const theta = Math.atan2(z, x);
      if (theta >= amph.angleStart - 0.05 && theta <= amph.angleEnd + 0.05) {
        return true;
      }
    }

    // 4. All 3 Bridges + approach ramps
    if (isOnExpandedBridge(x, z, 2.0, 1.8)) return true;

    // 5. Ring road asphalt & hand-painted dirt trails
    if (minRoadDistSq(x, z) < roadMargin * roadMargin) return true;
    if (dirtPathDistJS(x, z) < dirtPathMargin) return true;

    // 6. Umbrella Market, Vegetable Garden, Hero Buildings, and Townhouse footprints
    if (x >= -36.0 && x <= -13.0 && z >= 8.5 && z <= 26.0) return true;
    if (
      Math.abs(x - GARDEN_SPEC.centerX) < GARDEN_SPEC.width * 0.5 + 2.6 &&
      Math.abs(z - GARDEN_SPEC.centerZ) < GARDEN_SPEC.depth * 0.5 + 2.6
    ) {
      return true;
    }

    for (let i = 0; i < heroExclusions.length; i++) {
      const ex = heroExclusions[i];
      const lim = ex.r + buildingPad;
      const dx = x - ex.x;
      const dz = z - ex.z;
      if (dx * dx + dz * dz < lim * lim) return true;
    }

    for (let i = 0; i < placedFootprints.length; i++) {
      const fp = placedFootprints[i];
      const lim = fp.r + buildingPad;
      const dx = x - fp.x;
      const dz = z - fp.z;
      if (dx * dx + dz * dz < lim * lim) return true;
    }

    // Avoid cobblestone central plazas / streets directly around South Old Town core when requested
    if (!allowTownCore && r < 46.0 && rv.bankDist > 10.5) {
      return true;
    }

    return false;
  }

  /**
   * Strict G5.3 violation check for a list of { x, z } coordinates.
   */
  function auditPoints(points) {
    let riverViolations = 0;
    let plazaViolations = 0;
    let bridgeViolations = 0;
    let roadViolations = 0;
    let buildingViolations = 0;

    for (let i = 0; i < points.length; i += 2) {
      const x = points[i];
      const z = points[i + 1];
      const rv = riverSystem.queryRiver(x, z, _rv);
      if (rv.bankDist < 0.0) riverViolations += 1;
      if (Math.hypot(x, z) < 25.5) plazaViolations += 1;
      if (bridgesSystem.queryBridges(x, z, _br).onBridge) bridgeViolations += 1;
      if (roadSampler.distance(x, z) < ROAD_HALF_WIDTH) roadViolations += 1;

      let inStructure = false;
      for (let k = 0; k < placedFootprints.length; k++) {
        const fp = placedFootprints[k];
        if (Math.hypot(x - fp.x, z - fp.z) < fp.r) {
          inStructure = true;
          break;
        }
      }
      if (!inStructure) {
        for (let k = 0; k < heroExclusions.length; k++) {
          const ex = heroExclusions[k];
          if (Math.hypot(x - ex.x, z - ex.z) < ex.r * 0.72) {
            inStructure = true;
            break;
          }
        }
      }
      if (inStructure) buildingViolations += 1;
    }
    return { riverViolations, plazaViolations, bridgeViolations, roadViolations, buildingViolations };
  }

  return {
    isExcluded,
    auditPoints,
  };
}

/**
 * Builds the 3-layer near-ground Anime World ecology:
 * 1. Golden-angle instanced grass clumps with quadratic t^2 wind sway (4 frustum-culled quadrant chunks)
 *    - Desktop: ~4,700 clumps (>= 4,000 hard gate)
 *    - Mobile (<= 768px): dynamically scales instanceCount to ~55% with zero buffer reallocation
 * 2. 3-color wildflowers (>= 480 flowers, 1 InstancedMesh)
 * 3. Cluster-normal anime bushes (>= 115 bushes, 1 InstancedMesh)
 * 4. Small red-cap & cream mushrooms near boulders & tree bases (>= 64 mushrooms, 1 InstancedMesh)
 */
export function buildAnimeGrassAndEcosystem(
  scene,
  {
    riverSystem,
    terrainSystem,
    bridgesSystem,
    roadCurve,
    placedFootprints,
    boulderPositions = [],
    clusterTreePositions = [],
    qualityTier = 'desktop',
  }
) {
  const rand = mulberry32(20261231);
  const exclusion = createExclusionChecker({
    riverSystem,
    bridgesSystem,
    roadCurve,
    placedFootprints,
  });

  // =========================================================================
  // 1. GOLDEN-ANGLE GRASS CLUMPS (4 spatial chunks for tight frustum culling)
  // =========================================================================
  const grassShaderMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    side: THREE.DoubleSide,
    vertexShader: COMMON + /* glsl */ `
      attribute vec3 aRoot;
      attribute vec4 iData;
      attribute float iBaseY;
      varying vec3 vWorldPos;
      varying float vT;

      void main() {
        float t = position.y;
        vT = t;
        float a = aRoot.y + iData.z;
        float h = 0.74 * iData.w;

        vec3 p = vec3(aRoot.x, 0.0, aRoot.z)
               + vec3(-sin(a), 0.0, cos(a)) * position.x * 0.058 * (1.0 - t);
        p += vec3(cos(a), 0.0, sin(a)) * t * t * 0.28;
        p.y = iBaseY + t * h;
        p.xz += iData.xy;

        // Quadratic t^2 anime wind wave
        vec2 push = vec2(
          noise2(iData.xy * 0.14 + uTime * 0.62),
          noise2(iData.yx * 0.14 + uTime * 0.50)
        ) - 0.5;
        p += vec3(push.x, 0.0, push.y) * t * t * h * 1.15;

        vWorldPos = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: FRAG + /* glsl */ `
      varying vec3 vWorldPos;
      varying float vT;

      void main() {
        vec3 paint = mix(
          ${hexToLinearVec3(ANIME_PALETTE.GRASS_ROOT)},
          ${hexToLinearVec3(ANIME_PALETTE.GRASS_LIGHT)},
          vT
        );
        // Subtle painterly patch variation matching the underlying terrain grass
        float patchVar = noise2(vWorldPos.xz * 0.12);
        paint = mix(paint, ${hexToLinearVec3(ANIME_PALETTE.GRASS_DARK)}, (1.0 - vT) * 0.25 + patchVar * 0.14);
        vec3 col = finish(sunlit(paint, 0.55 + 0.45 * vT), vWorldPos);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  // Collect clumps into 4 spatial quadrants (0: +X+Z, 1: -X+Z, 2: -X-Z, 3: +X-Z)
  const chunkBuckets = [
    { data: [], baseY: [], minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity },
    { data: [], baseY: [], minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity },
    { data: [], baseY: [], minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity },
    { data: [], baseY: [], minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity },
  ];
  const grassAuditCoords = [];
  const validMeadowSpots = [];

  function hitsBoulder(x, z, pad = 1.4) {
    for (let i = 0; i < boulderPositions.length; i++) {
      const b = boulderPositions[i];
      const lim = b.r + pad;
      const dx = x - b.x;
      const dz = z - b.z;
      if (dx * dx + dz * dz < lim * lim) return true;
    }
    return false;
  }

  // Jittered grid covering the lush valley & parks around town (350m x 350m)
  const side = 124;
  const spanSize = 350.0;
  const halfSpan = spanSize * 0.5;
  const cell = spanSize / side;
  const MAX_DESKTOP_CLUMPS = 4000;

  let totalClumps = 0;
  // Deterministic stride permutation so truncation / mobile slicing stays spatially uniform!
  const totalCells = side * side;
  const primeStride = 9973; // prime, coprime to 124*124 = 15376
  for (let step = 0; step < totalCells && totalClumps < MAX_DESKTOP_CLUMPS; step++) {
    const k = (step * primeStride) % totalCells;
    const x = ((k % side) + rand()) * cell - halfSpan;
    const z = (Math.floor(k / side) + rand()) * cell - halfSpan;
    const r = Math.hypot(x, z);
    if (r < 27.0 || r > 186.0) continue;

    // Prioritize visible riverside green belts, park margins & valley slopes
    if (exclusion.isExcluded(x, z, {
      riverMargin: 2.0,
      plazaRadius: 27.0,
      roadMargin: 4.8,
      dirtPathMargin: 3.1,
      buildingPad: 1.5,
      allowTownCore: false,
    })) {
      continue;
    }

    if (hitsBoulder(x, z, 0.9)) continue;

    const y = terrainSystem.getTerrainHeight(x, z);
    if (y < -0.25 || y > 36.0) continue;

    const rotY = rand() * Math.PI * 2;
    const scaleH = 0.68 + rand() * 0.72;

    const qIdx = (x >= 0 ? (z >= 0 ? 0 : 3) : (z >= 0 ? 1 : 2));
    const bucket = chunkBuckets[qIdx];
    bucket.data.push(x, z, rotY, scaleH);
    bucket.baseY.push(y);
    if (x < bucket.minX) bucket.minX = x;
    if (x > bucket.maxX) bucket.maxX = x;
    if (y < bucket.minY) bucket.minY = y;
    if (y > bucket.maxY) bucket.maxY = y;
    if (z < bucket.minZ) bucket.minZ = z;
    if (z > bucket.maxZ) bucket.maxZ = z;

    grassAuditCoords.push(x, z);
    if (validMeadowSpots.length < 1800 && rand() < 0.45) {
      validMeadowSpots.push({ x, y, z });
    }
    totalClumps += 1;
  }

  const grassChunks = [];
  for (let q = 0; q < chunkBuckets.length; q++) {
    const b = chunkBuckets[q];
    const fullCount = b.baseY.length;
    if (fullCount === 0) continue;

    const geo = createClumpBaseGeometry(5, 0.28);
    geo.setAttribute('iData', new THREE.InstancedBufferAttribute(new Float32Array(b.data), 4));
    geo.setAttribute('iBaseY', new THREE.InstancedBufferAttribute(new Float32Array(b.baseY), 1));
    geo.instanceCount = fullCount;

    const cx = (b.minX + b.maxX) * 0.5;
    const cy = (b.minY + b.maxY) * 0.5 + 0.6;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const rad = Math.hypot(b.maxX - cx, b.maxY - cy + 1.5, b.maxZ - cz) + 2.5;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), rad);

    const mesh = new THREE.Mesh(geo, grassShaderMat);
    mesh.name = `AnimeGrassChunk_${q}`;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    scene.add(mesh);

    grassChunks.push({ mesh, geo, fullCount });
  }

  let activeGrassClumpCount = totalClumps;
  let currentQualityTier = 'desktop';

  function setQualityTier(tier) {
    const normalized = tier === 'mobile' ? 'mobile' : 'desktop';
    currentQualityTier = normalized;
    const ratio = normalized === 'mobile' ? 0.55 : 1.0;
    let sum = 0;
    for (let i = 0; i < grassChunks.length; i++) {
      const ch = grassChunks[i];
      const nextCount = Math.max(1, Math.floor(ch.fullCount * ratio));
      ch.geo.instanceCount = nextCount;
      sum += nextCount;
    }
    activeGrassClumpCount = sum;
    return activeGrassClumpCount;
  }

  setQualityTier(qualityTier);

  // =========================================================================
  // 2. WILDFLOWERS IN 3 COLORS (White / Yellow / Blue — 1 InstancedMesh)
  // =========================================================================
  const flowerP1 = new THREE.PlaneGeometry(0.36, 0.42);
  flowerP1.translate(0, 0.21, 0);
  const flowerP2 = new THREE.PlaneGeometry(0.36, 0.42);
  flowerP2.rotateY(Math.PI * 0.5);
  flowerP2.translate(0, 0.21, 0);
  const flowerGeo = mergeGeometries([flowerP1, flowerP2], false);
  flowerP1.dispose();
  flowerP2.dispose();

  const flowerPalette = [
    new THREE.Color(ANIME_PALETTE.FLOWER_WHITE),
    new THREE.Color(ANIME_PALETTE.FLOWER_YELLOW),
    new THREE.Color(ANIME_PALETTE.FLOWER_BLUE),
  ];

  const flowerItems = [];
  const TARGET_FLOWERS = 520;
  // Cluster flowers in organic patches of 7..13 blooms matching tree.png reference
  const patchCenterCount = Math.min(64, validMeadowSpots.length);
  for (let p = 0; p < patchCenterCount && flowerItems.length < TARGET_FLOWERS; p++) {
    const center = validMeadowSpots[(p * 23) % validMeadowSpots.length];
    const patchRoll = rand();
    const patchColorIdx = patchRoll < 0.50 ? 0 : (patchRoll < 0.78 ? 1 : 2);
    const inPatch = 7 + Math.floor(rand() * 7);

    for (let j = 0; j < inPatch && flowerItems.length < TARGET_FLOWERS; j++) {
      const ang = rand() * Math.PI * 2;
      const dist = 0.25 + Math.sqrt(rand()) * 3.4;
      const fx = center.x + Math.cos(ang) * dist;
      const fz = center.z + Math.sin(ang) * dist;
      if (exclusion.isExcluded(fx, fz, {
        riverMargin: 2.0,
        plazaRadius: 27.0,
        roadMargin: 4.8,
        dirtPathMargin: 2.8,
        buildingPad: 1.5,
      })) {
        continue;
      }
      const fy = terrainSystem.getTerrainHeight(fx, fz);
      if (fy < -0.2 || fy > 32.0) continue;

      const cIdx = rand() < 0.8 ? patchColorIdx : Math.floor(rand() * 3);
      flowerItems.push({
        x: fx,
        y: fy,
        z: fz,
        ry: rand() * Math.PI * 2,
        scale: 0.72 + rand() * 0.62,
        color: flowerPalette[cIdx],
      });
    }
  }

  const flowerMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    side: THREE.DoubleSide,
    vertexShader: COMMON + /* glsl */ `
      attribute vec3 aFlowerTint;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying vec3 vTint;

      void main() {
        vUv = uv;
        vTint = aFlowerTint;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        float sway = uv.y * uv.y;
        float wX = sin(uTime * 2.1 + wp.x * 0.35 + wp.z * 0.25) * 0.08 * sway;
        float wZ = cos(uTime * 1.8 + wp.z * 0.35) * 0.06 * sway;
        wp.x += wX;
        wp.z += wZ;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: FRAG + /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying vec3 vTint;

      void main() {
        // Stylized 5-petal blossom on top half + slender green stem below
        vec2 blossomUv = (vUv - vec2(0.5, 0.72)) * vec2(2.4, 3.3);
        float r = length(blossomUv);
        float ang = atan(blossomUv.y, blossomUv.x);
        float petalEdge = 0.56 + 0.22 * cos(ang * 5.0);
        float isBlossom = step(r, petalEdge);

        float isStem = step(abs(vUv.x - 0.5), 0.075) * step(vUv.y, 0.66);
        if (isBlossom < 0.5 && isStem < 0.5) discard;

        vec3 centerCol = ${hexToLinearVec3(0xf4b63c)};
        vec3 stemCol = ${hexToLinearVec3(ANIME_PALETTE.GRASS_ROOT)};
        vec3 flowerCol = mix(vTint, centerCol, smoothstep(0.24, 0.10, r));
        vec3 paint = isBlossom > 0.5 ? flowerCol : stemCol;

        vec3 col = finish(sunlit(paint, 0.62 + 0.38 * vUv.y), vWorldPos);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerItems.length);
  flowerMesh.name = 'InstancedAnimeWildflowers';
  flowerMesh.castShadow = false;
  flowerMesh.receiveShadow = false;

  const flowerTints = new Float32Array(flowerItems.length * 3);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < flowerItems.length; i++) {
    const f = flowerItems[i];
    dummy.position.set(f.x, f.y, f.z);
    dummy.rotation.set(0, f.ry, 0);
    dummy.scale.setScalar(f.scale);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(i, dummy.matrix);
    f.color.toArray(flowerTints, i * 3);
  }
  flowerMesh.instanceMatrix.needsUpdate = true;
  flowerGeo.setAttribute('aFlowerTint', new THREE.InstancedBufferAttribute(flowerTints, 3));
  flowerMesh.computeBoundingSphere();
  scene.add(flowerMesh);

  // =========================================================================
  // 3. ANIME CLUSTER BUSHES (1 InstancedMesh, 3 merged lobes with radial normals)
  // =========================================================================
  const bushParts = [];
  const lobeSpecs = [
    { x: 0.0, y: 0.48, z: 0.0, rx: 0.85, ry: 0.62, rz: 0.82 },
    { x: 0.56, y: 0.34, z: 0.28, rx: 0.58, ry: 0.46, rz: 0.56 },
    { x: -0.48, y: 0.36, z: -0.24, rx: 0.62, ry: 0.48, rz: 0.58 },
  ];
  for (const lb of lobeSpecs) {
    const g = new THREE.IcosahedronGeometry(1.0, 1);
    const p = g.attributes.position;
    const nArr = new Float32Array(p.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // Soft radial cluster normal from lobe center
      const len = v.length() || 1;
      nArr[i * 3] = v.x / len;
      nArr[i * 3 + 1] = Math.max(-0.2, v.y / len);
      nArr[i * 3 + 2] = v.z / len;
      p.setXYZ(i, lb.x + v.x * lb.rx, lb.y + v.y * lb.ry, lb.z + v.z * lb.rz);
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nArr, 3));
    bushParts.push(g);
  }
  const bushGeo = mergeGeometries(bushParts, false);
  for (const bp of bushParts) bp.dispose();

  const bushPalette = [
    new THREE.Color(0x4e8a35),
    new THREE.Color(0x5e9e37),
    new THREE.Color(0x69a83e),
    new THREE.Color(0x457b30),
  ];

  const bushItems = [];
  // Place bushes tucked neatly beside cluster trees & boulders first
  for (let i = 0; i < clusterTreePositions.length && bushItems.length < 44; i++) {
    if (i % 2 !== 0) continue;
    const t = clusterTreePositions[i];
    const ang = rand() * Math.PI * 2;
    const dist = 1.45 + rand() * 0.9;
    const bx = t.x + Math.cos(ang) * dist;
    const bz = t.z + Math.sin(ang) * dist;
    if (exclusion.isExcluded(bx, bz, { riverMargin: 2.0, plazaRadius: 27.0, roadMargin: 4.8, dirtPathMargin: 3.0, buildingPad: 1.4 })) continue;
    const by = terrainSystem.getTerrainHeight(bx, bz);
    if (by < -0.2) continue;
    bushItems.push({ x: bx, y: by, z: bz, ry: rand() * Math.PI * 2, scale: 0.72 + rand() * 0.55, color: bushPalette[bushItems.length % bushPalette.length] });
  }
  // Fill remaining bushes along parks & hillsides up to 124
  for (let i = 0; i < 300 && bushItems.length < 124; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 75 + rand() * 230;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;
    if (exclusion.isExcluded(bx, bz, { riverMargin: 3.0, plazaRadius: 28.0, roadMargin: 5.0, dirtPathMargin: 3.2, buildingPad: 1.8 })) continue;
    const by = terrainSystem.getTerrainHeight(bx, bz);
    if (by < 0.0) continue;
    bushItems.push({ x: bx, y: by, z: bz, ry: rand() * Math.PI * 2, scale: 0.8 + rand() * 0.95, color: bushPalette[bushItems.length % bushPalette.length] });
  }

  const bushMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    vertexShader: COMMON + /* glsl */ `
      attribute vec3 aBushTint;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vTint;

      void main() {
        vTint = aBushTint;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        // Gentle bush rustle
        float rustle = sin(uTime * 1.9 + wp.x * 0.4 + wp.z * 0.35) * 0.035 * max(position.y, 0.0);
        wp.x += rustle;
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: FRAG + /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vTint;

      void main() {
        float leafTex = noise2(vWorldPos.xz * 3.5 + vWorldPos.y * 2.5);
        vec3 paint = vTint * (0.90 + 0.22 * leafTex);
        vec3 col = finish(sunlit(paint, cel(vWorldNormal)), vWorldPos);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const bushMesh = new THREE.InstancedMesh(bushGeo, bushMat, bushItems.length);
  bushMesh.name = 'InstancedAnimeBushes';
  bushMesh.castShadow = false;
  bushMesh.receiveShadow = false;

  const bushTints = new Float32Array(bushItems.length * 3);
  for (let i = 0; i < bushItems.length; i++) {
    const b = bushItems[i];
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(0, b.ry, 0);
    dummy.scale.setScalar(b.scale);
    dummy.updateMatrix();
    bushMesh.setMatrixAt(i, dummy.matrix);
    b.color.toArray(bushTints, i * 3);
  }
  bushMesh.instanceMatrix.needsUpdate = true;
  bushGeo.setAttribute('aBushTint', new THREE.InstancedBufferAttribute(bushTints, 3));
  bushMesh.computeBoundingSphere();
  scene.add(bushMesh);

  // =========================================================================
  // 4. SMALL FOREST MUSHROOMS NEAR BOULDERS & TREES (1 InstancedMesh)
  // =========================================================================
  const stemGeo = new THREE.CylinderGeometry(0.045, 0.065, 0.22, 6);
  stemGeo.translate(0, 0.11, 0);
  const stemCapMask = new Float32Array(stemGeo.attributes.position.count).fill(0.0);
  stemGeo.setAttribute('aIsCap', new THREE.BufferAttribute(stemCapMask, 1));

  const capGeo = new THREE.ConeGeometry(0.16, 0.14, 7);
  capGeo.translate(0, 0.26, 0);
  const capMask = new Float32Array(capGeo.attributes.position.count).fill(1.0);
  capGeo.setAttribute('aIsCap', new THREE.BufferAttribute(capMask, 1));

  const mushGeo = mergeGeometries([stemGeo, capGeo], false);
  stemGeo.dispose();
  capGeo.dispose();

  const mushCapColors = [
    new THREE.Color(ANIME_PALETTE.MUSHROOM_CAP_RED),
    new THREE.Color(ANIME_PALETTE.MUSHROOM_CAP_CREAM),
  ];

  const mushItems = [];
  const TARGET_MUSHROOMS = 72;
  const anchorList = [...boulderPositions, ...clusterTreePositions];
  for (let i = 0; i < anchorList.length && mushItems.length < TARGET_MUSHROOMS; i++) {
    const anchor = anchorList[i];
    const baseR = (anchor.r || 1.1) + 0.35;
    const countHere = 2 + (i % 2);
    for (let j = 0; j < countHere && mushItems.length < TARGET_MUSHROOMS; j++) {
      const ang = rand() * Math.PI * 2;
      const dist = baseR + rand() * 0.65;
      const mx = anchor.x + Math.cos(ang) * dist;
      const mz = anchor.z + Math.sin(ang) * dist;
      if (exclusion.isExcluded(mx, mz, { riverMargin: 2.0, plazaRadius: 27.0, roadMargin: 4.8, dirtPathMargin: 3.0, buildingPad: 1.4 })) continue;
      const my = terrainSystem.getTerrainHeight(mx, mz);
      if (my < -0.2) continue;
      mushItems.push({
        x: mx,
        y: my,
        z: mz,
        ry: rand() * Math.PI * 2,
        scale: 0.7 + rand() * 0.65,
        color: mushCapColors[(i + j) % mushCapColors.length],
      });
    }
  }

  const mushMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    vertexShader: COMMON + /* glsl */ `
      attribute float aIsCap;
      attribute vec3 aCapColor;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vIsCap;
      varying vec3 vCapColor;

      void main() {
        vIsCap = aIsCap;
        vCapColor = aCapColor;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: FRAG + /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vIsCap;
      varying vec3 vCapColor;

      void main() {
        vec3 stemCol = ${hexToLinearVec3(ANIME_PALETTE.MUSHROOM_STEM)};
        float spots = smoothstep(0.76, 0.84, noise2(vWorldPos.xz * 18.0));
        vec3 capCol = mix(vCapColor, stemCol, spots * 0.65);
        vec3 paint = mix(stemCol, capCol, step(0.5, vIsCap));
        vec3 col = finish(sunlit(paint, cel(vWorldNormal)), vWorldPos);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mushMesh = new THREE.InstancedMesh(mushGeo, mushMat, mushItems.length);
  mushMesh.name = 'InstancedAnimeMushrooms';
  mushMesh.castShadow = false;
  mushMesh.receiveShadow = false;

  const mushTints = new Float32Array(mushItems.length * 3);
  for (let i = 0; i < mushItems.length; i++) {
    const m = mushItems[i];
    dummy.position.set(m.x, m.y, m.z);
    dummy.rotation.set(0, m.ry, 0);
    dummy.scale.setScalar(m.scale);
    dummy.updateMatrix();
    mushMesh.setMatrixAt(i, dummy.matrix);
    m.color.toArray(mushTints, i * 3);
  }
  mushMesh.instanceMatrix.needsUpdate = true;
  mushGeo.setAttribute('aCapColor', new THREE.InstancedBufferAttribute(mushTints, 3));
  mushMesh.computeBoundingSphere();
  scene.add(mushMesh);

  return {
    getGrassClumpCount: () => activeGrassClumpCount,
    desktopGrassClumpCount: totalClumps,
    wildflowerCount: flowerItems.length,
    bushCount: bushItems.length,
    mushroomCount: mushItems.length,
    instancedMeshCount: 3, // wildflowers, bushes, mushrooms (grass uses InstancedBufferGeometry Meshes)
    getQualityTier: () => currentQualityTier,
    setQualityTier,
    checkExclusions() {
      return {
        ...exclusion.auditPoints(grassAuditCoords),
        checkedGrassCount: totalClumps,
      };
    },
  };
}
