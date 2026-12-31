import * as THREE from 'three';
import { ANIME_PALETTE } from '../config/constants.js';
import { ANIME_UNIFORMS, COMMON, FRAG, hexToLinearVec3 } from '../systems/animeAir.js';
import { createExclusionChecker } from './animeGrassAndFlowers.js';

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
 * Deterministic 2D value noise matching video-specs.md flake frequencies (4,6), (9,15), (19,34).
 */
function hash2(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function flakes(x, y, fx, fy) {
  const px = x * fx;
  const py = y * fy;
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const tx = px - ix;
  const ty = py - iy;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
}

/**
 * Builds a single planar-sliced + 3-frequency flaked boulder BufferGeometry
 * per anime-world-3d/references/video-specs.md & assets/starter/src/rocks.ts.
 */
function createBoulderGeometry({ detail = 2, scaleVec = [1.38, 0.90, 1.10], seedOffset = 0 }) {
  const geo = new THREE.IcosahedronGeometry(1.0, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  // Base planar slicing planes from rocks.ts & video-specs.md, subtly perturbed per variant
  const rawPlanes = [
    [[-0.97, 0.24, 0.08], 0.80],
    [[ 0.00, 1.00, 0.00], 0.62],
    [[ 0.70, 0.30, 0.65], 0.75],
    [[ 0.20, 0.40,-0.90], 0.80],
    [[ 0.90, 0.10,-0.40], 0.85],
    [[-0.35, 0.38,-0.82], 0.78],
  ];

  const planes = rawPlanes.map(([n, d], idx) => {
    const rot = seedOffset * 0.65 + idx * 0.21;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const nx = n[0] * c - n[2] * s;
    const nz = n[0] * s + n[2] * c;
    return [new THREE.Vector3(nx, n[1], nz).normalize(), d + Math.sin(seedOffset + idx) * 0.04];
  });

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    // 1. Planar rock slicing: project protruding vertices back onto each plane
    for (let p = 0; p < planes.length; p++) {
      const [u, dPlane] = planes[p];
      const over = v.dot(u) - dPlane;
      if (over > 0) {
        v.addScaledVector(u, -over);
      }
    }

    // 2. 3-frequency stone flaking (4,6), (9,15), (19,34) from video-specs.md
    const uCoord = Math.atan2(v.z, v.x) / (Math.PI * 2) + 0.5 + seedOffset * 0.13;
    const vCoord = v.y * 0.5 + 0.5 + seedOffset * 0.07;
    const fCoarse = flakes(uCoord, vCoord, 4, 6);
    const fMid = flakes(uCoord, vCoord, 9, 15);
    const fFine = flakes(uCoord, vCoord, 19, 34);

    const flakeHigh = fCoarse * 0.6 + fMid * 0.4;
    const sWeight = 1.0 - Math.max(0, v.y) * 0.45; // crisp side chipping, flatter mossy top
    let rad = v.length();
    rad -= 0.200 * sWeight * (flakeHigh - 0.10) * 0.42;
    rad -= 0.060 * sWeight * (flakeHigh - 0.10) * fFine * 0.65;
    rad *= 1.0 + 0.04 * Math.sin(v.x * 7.0 + v.y * 5.0) * Math.sin(v.z * 6.0);

    if (v.lengthSq() > 1e-6) {
      v.normalize().multiplyScalar(Math.max(0.32, rad));
    }

    pos.setXYZ(i, v.x * scaleVec[0], v.y * scaleVec[1], v.z * scaleVec[2]);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one concentric rolling mountain silhouette ring for far-layer atmospheric depth.
 */
function createDistantMountainRingGeometry({
  radius,
  baseY,
  minHeight,
  maxHeight,
  radialSegs = 96,
  heightSegs = 4,
  seed = 1.0,
}) {
  const vertsPerRing = radialSegs + 1;
  const vertCount = vertsPerRing * (heightSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let row = 0; row <= heightSegs; row++) {
    const v = row / heightSegs; // 0 = base, 1 = ridge peak
    for (let col = 0; col <= radialSegs; col++) {
      const u = col / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Dramatic multi-peak alpine silhouette, tallest in North (-Z: sinT < 0)
      const northBias = 0.55 + 0.45 * Math.max(0, -sinT);
      const wave1 = Math.sin(theta * 5.0 + seed * 1.7) * 0.45;
      const wave2 = Math.cos(theta * 9.0 - seed * 2.3) * 0.28;
      const wave3 = Math.sin(theta * 17.0 + seed * 0.9) * 0.14;
      const ridgeProfile = Math.max(0.15, Math.min(1.0, 0.52 + wave1 + wave2 + wave3));

      // Gentle valley opening near river North entry (theta ~ -PI/2) and SW exit
      const peakH = (minHeight + (maxHeight - minHeight) * ridgeProfile) * northBias;

      // Taper slightly inward toward ridge crest so mountain slopes look natural
      const slopeRadius = radius - (1.0 - v) * 32.0 + Math.sin(theta * 6.0 + seed) * 14.0;
      const px = cosT * slopeRadius;
      const pz = sinT * slopeRadius;
      const py = baseY + v * peakH;

      const idx = row * vertsPerRing + col;
      positions[idx * 3] = px;
      positions[idx * 3 + 1] = py;
      positions[idx * 3 + 2] = pz;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let row = 0; row < heightSegs; row++) {
    for (let col = 0; col < radialSegs; col++) {
      const a = row * vertsPerRing + col;
      const b = a + 1;
      const c = a + vertsPerRing;
      const d = c + 1;
      // Front faces point inward toward town center (0, 0, 0)
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds:
 * 1. >= 44 Mossy Faceted Anime Boulders (4 InstancedMesh variants: 1 Hero detail=3 + 3 Mid detail=2)
 *    with planar slicing, 3-frequency flaking, linear stone cracks & upward-facing moss
 * 2. 3 Concentric Distant Misty Mountain Layers (r = 520m, 640m, 780m) for 3-layer anime depth
 */
export function buildAnimeRocksAndDistantHills(
  scene,
  {
    riverSystem,
    terrainSystem,
    bridgesSystem,
    roadCurve,
    placedFootprints,
    colliders,
  }
) {
  const rand = mulberry32(884422);
  const exclusion = createExclusionChecker({
    riverSystem,
    bridgesSystem,
    roadCurve,
    placedFootprints,
  });

  // =========================================================================
  // 1. MOSSY FACETED BOULDERS (4 variants, >= 44 boulders total)
  // =========================================================================
  const rockMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    vertexShader: COMMON + /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: FRAG + /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 w = vWorldPos;
        vec3 n = normalize(vWorldNormal);

        float k = noise2(w.xz * 2.0 + w.y);
        vec3 stone = mix(
          ${hexToLinearVec3(ANIME_PALETTE.STONE_DARK)},
          ${hexToLinearVec3(ANIME_PALETTE.STONE_LIGHT)},
          k
        );

        // Crisp stylized stone cracks using ridge noise
        float crackField = abs(noise2(w.xz * 4.2 + vec2(w.y * 2.1, -w.y * 1.4)) - 0.5);
        float crack = 1.0 - smoothstep(0.014, 0.044, crackField);
        stone = mix(stone, stone * 0.52, crack * 0.68);

        // Upward-facing moss cap ONLY (smoothstep(0.46, 0.62, look))
        float look = n.y * 0.72 + noise2(w.xz * 2.8) * 0.28;
        float moss = smoothstep(0.46, 0.62, look);
        vec3 mossCol = mix(
          ${hexToLinearVec3(ANIME_PALETTE.MOSS_DARK)},
          ${hexToLinearVec3(ANIME_PALETTE.MOSS_LIGHT)},
          k
        );

        vec3 paint = mix(stone, mossCol, moss);
        vec3 col = finish(sunlit(paint, cel(n)), w);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  // Hand-curated scenic hero boulder anchors (outside all exclusion zones)
  const heroSeeds = [
    [-25.5, 118.0, 1.45],  // South-West meadow near garden & foreground
    [22.0, 108.0, 1.38],   // South foreground meadow (visible in Flycam preset 0)
    [-76.0, 32.0, 1.42],   // Riverside park north of South Bridge
    [-74.0, -34.0, 1.50],  // West Bank riverside park
    [-16.0, -118.0, 1.46], // North Bridge riverside valley bank
    [-60.0, -132.0, 1.55], // Along North dirt trail
    [82.0, 48.0, 1.48],    // East boulevard park margin
    [94.0, -48.0, 1.40],   // North-East meadow slope
    [-108.0, 112.0, 1.52], // South-West hillside trail
    [54.0, 116.0, 1.42],   // South-East orchard trail
  ];

  const variantBuckets = [[], [], [], []]; // 0: hero (detail=3), 1..3: mid/sub (detail=2)
  const boulderPositions = [];
  const boulderAuditCoords = [];

  function tryAddBoulder(x, z, scale, variantIdx) {
    if (exclusion.isExcluded(x, z, {
      riverMargin: 2.6,
      plazaRadius: 28.0,
      roadMargin: 5.2,
      dirtPathMargin: 3.0,
      buildingPad: 2.0,
      allowTownCore: false,
    })) {
      return false;
    }
    const y = terrainSystem.getTerrainHeight(x, z);
    if (y < -0.25 || y > 48.0) return false;

    // Avoid blocking walk preset viewpoints
    if (Math.hypot(x - 14, z - 102) < 6.5) return false;
    if (Math.hypot(x + 41, z + 1.5) < 6.5) return false;

    const rotY = x * 0.43 + z * 0.31;
    variantBuckets[variantIdx].push({ x, y: y + 0.22 * scale, z, scale, rotY });
    boulderPositions.push({ x, y, z, r: 1.25 * scale });
    boulderAuditCoords.push(x, z);

    // Register walk collider for boulders inside walkable town radius
    if (colliders && Math.hypot(x, z) <= 162.0 && scale >= 0.75) {
      colliders.addCircle(x, z, 1.15 * scale);
    }
    return true;
  }

  // Place hero boulders (first 6 use detail=3 hero mesh, rest use detail=2) + companion sub-rocks
  for (let i = 0; i < heroSeeds.length; i++) {
    const [hx, hz, hs] = heroSeeds[i];
    const mainVariant = i < 6 ? 0 : 3;
    if (tryAddBoulder(hx, hz, hs, mainVariant)) {
      const subAng1 = rand() * Math.PI * 2;
      tryAddBoulder(
        hx + Math.cos(subAng1) * (1.8 * hs),
        hz + Math.sin(subAng1) * (1.8 * hs),
        hs * (0.48 + rand() * 0.22),
        1 + (i % 3)
      );
      if (i % 2 === 0) {
        const subAng2 = subAng1 + 1.9 + rand() * 0.8;
        tryAddBoulder(
          hx + Math.cos(subAng2) * (2.2 * hs),
          hz + Math.sin(subAng2) * (2.2 * hs),
          hs * (0.36 + rand() * 0.18),
          1 + ((i + 1) % 3)
        );
      }
    }
  }

  // Fill additional natural boulder clusters around riverbanks, parks & foothills up to 46 total
  for (let i = 0; i < 320 && boulderPositions.length < 46; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 52 + rand() * 145;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;

    let tooClose = false;
    for (let j = 0; j < boulderPositions.length; j++) {
      if (Math.hypot(bx - boulderPositions[j].x, bz - boulderPositions[j].z) < 6.5) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const variantIdx = variantBuckets[0].length < 6 ? 0 : (1 + (i % 3));
    const scale = variantIdx === 0 ? (1.15 + rand() * 0.55) : (0.72 + rand() * 0.72);
    if (tryAddBoulder(bx, bz, scale, variantIdx) && boulderPositions.length < 46 && rand() < 0.5) {
      const ca = rand() * Math.PI * 2;
      tryAddBoulder(
        bx + Math.cos(ca) * (1.7 * scale),
        bz + Math.sin(ca) * (1.7 * scale),
        scale * (0.45 + rand() * 0.25),
        1 + ((i + 2) % 3)
      );
    }
  }

  const variantSpecs = [
    { detail: 3, scaleVec: [1.38, 0.90, 1.10], seedOffset: 0.3 }, // Hero block
    { detail: 2, scaleVec: [0.93, 0.64, 0.88], seedOffset: 1.7 }, // Companion block A
    { detail: 2, scaleVec: [0.80, 0.35, 0.75], seedOffset: 3.1 }, // Flat companion slab B
    { detail: 2, scaleVec: [1.18, 0.78, 1.02], seedOffset: 4.5 }, // Mid faceted boulder C
  ];

  const dummy = new THREE.Object3D();
  let instancedMeshCount = 0;

  for (let vIdx = 0; vIdx < variantSpecs.length; vIdx++) {
    const items = variantBuckets[vIdx];
    if (items.length === 0) continue;

    const geo = createBoulderGeometry(variantSpecs[vIdx]);
    const inst = new THREE.InstancedMesh(geo, rockMat, items.length);
    inst.name = `InstancedMossyBoulders_${vIdx}`;
    inst.castShadow = false;
    inst.receiveShadow = false;

    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
    instancedMeshCount += 1;
  }

  // =========================================================================
  // 2. 3 CONCENTRIC DISTANT MISTY MOUNTAIN LAYERS (r = 520m, 640m, 780m)
  // =========================================================================
  const mountainLayerConfigs = [
    {
      name: 'DistantMountainLayer1',
      radius: 520,
      baseY: -8,
      minHeight: 85,
      maxHeight: 152,
      seed: 1.2,
      layerFog: 0.42,
      baseHex: '#4f7a58',
      ridgeHex: '#6c9278',
    },
    {
      name: 'DistantMountainLayer2',
      radius: 640,
      baseY: -12,
      minHeight: 120,
      maxHeight: 198,
      seed: 2.8,
      layerFog: 0.62,
      baseHex: '#5c7c82',
      ridgeHex: '#7d9aa6',
    },
    {
      name: 'DistantMountainLayer3',
      radius: 780,
      baseY: -16,
      minHeight: 155,
      maxHeight: 242,
      seed: 4.5,
      layerFog: 0.80,
      baseHex: '#6d88a2',
      ridgeHex: '#94acc4',
    },
  ];

  for (let i = 0; i < mountainLayerConfigs.length; i++) {
    const cfg = mountainLayerConfigs[i];
    const geo = createDistantMountainRingGeometry({
      radius: cfg.radius,
      baseY: cfg.baseY,
      minHeight: cfg.minHeight,
      maxHeight: cfg.maxHeight,
      radialSegs: 96,
      heightSegs: 4,
      seed: cfg.seed,
    });

    const mat = new THREE.ShaderMaterial({
      uniforms: ANIME_UNIFORMS,
      side: THREE.DoubleSide,
      vertexShader: COMMON + /* glsl */ `
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: FRAG + /* glsl */ `
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec2 vUv;

        void main() {
          vec3 w = vWorldPos;
          float d = length(w.xz - uWaveOrigin.xz);
          if (uWave < uWaveMax - 0.5 && d > uWave) discard;

          float strata = noise2(w.xz * 0.015 + vUv.y * 2.5);
          vec3 baseCol = mix(
            ${hexToLinearVec3(cfg.baseHex)},
            ${hexToLinearVec3(cfg.ridgeHex)},
            smoothstep(0.15, 0.85, vUv.y + (strata - 0.5) * 0.25)
          );
          vec3 lit = sunlit(baseCol, 0.35 + 0.65 * cel(vWorldNormal));

          // Layered anime atmospheric perspective: stronger mist near valley base & outer rings
          float mist = clamp(${cfg.layerFog.toFixed(2)} + (1.0 - vUv.y) * 0.26, 0.0, 0.94);
          vec3 col = mix(lit, uFogColor, mist);

          float waveEdge = smoothstep(6.0, 0.0, uWave - d) * step(uWave, uWaveMax - 0.5);
          col += uWaveGlowColor * waveEdge * 0.7;

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = cfg.name;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    scene.add(mesh);
  }

  return {
    mossyBoulderCount: boulderPositions.length,
    distantMountainLayerCount: mountainLayerConfigs.length,
    boulderPositions,
    instancedMeshCount,
    checkExclusions() {
      return {
        ...exclusion.auditPoints(boulderAuditCoords),
        checkedBoulderCount: boulderPositions.length,
      };
    },
  };
}
