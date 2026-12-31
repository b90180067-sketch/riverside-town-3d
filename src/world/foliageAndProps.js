import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ANIME_PALETTE, PALETTE } from '../config/constants.js';
import { ANIME_UNIFORMS, COMMON, FRAG, hexToLinearVec3 } from '../systems/animeAir.js';
import { ROAD_HALF_WIDTH, createRoadSampler, pointInsideObb } from '../systems/spatial.js';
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

// 11-Cluster canopy layout from anime-world-3d/references/video-specs.md
const CLUSTERS = [
  [ 0.10, 5.70,  0.00, 2.00, 1.55],
  [ 2.35, 4.85,  0.35, 1.55, 1.08],
  [ 1.00, 4.70,  2.15, 1.50, 1.00],
  [-1.45, 4.95,  1.85, 1.45, 1.10],
  [-2.50, 4.75, -0.35, 1.55, 1.02],
  [-0.95, 5.00, -2.20, 1.45, 1.10],
  [ 1.45, 4.80, -1.90, 1.50, 1.05],
  [ 1.20, 6.55,  0.95, 1.35, 1.10],
  [-1.25, 6.60,  0.55, 1.40, 1.15],
  [ 0.15, 6.50, -1.30, 1.35, 1.05],
  [ 0.05, 7.35,  0.05, 1.30, 0.95],
];

/**
 * Builds a single merged trunk + 4 forked branches geometry for 11-cluster anime trees.
 * Base trunk: (0,0,0) -> (0,3,0), r0=0.40, r1=0.31; 4 branches into CLUSTERS[0,1,3,5].
 */
function createBranchedTrunkGeometry() {
  const parts = [];
  const up = new THREE.Vector3(0, 1, 0);

  function addLimb(a, b, r0, r1, radialSegs = 7) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, radialSegs, 1, true);
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
    const mid = a.clone().addScaledVector(dir, 0.5);
    const mat = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(mat);
    parts.push(g);
  }

  const root = new THREE.Vector3(0, -0.2, 0);
  const fork = new THREE.Vector3(0, 3.0, 0);
  addLimb(root, fork, 0.42, 0.31, 8);

  const branchTargets = [CLUSTERS[0], CLUSTERS[1], CLUSTERS[3], CLUSTERS[5]];
  for (const c of branchTargets) {
    addLimb(fork, new THREE.Vector3(c[0] * 0.88, c[1] * 0.88, c[2] * 0.88), 0.25, 0.08, 6);
  }

  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  merged.computeVertexNormals();
  return merged;
}

/**
 * Builds a stylized hanging weeping willow canopy geometry with radial cluster normals.
 */
function createWillowCanopyGeometry() {
  const parts = [];
  const lobes = [
    { x: 0.0, y: 3.9, z: 0.0, rx: 2.35, ry: 1.85, rz: 2.35 },
    { x: 1.35, y: 2.85, z: 0.6, rx: 1.55, ry: 1.65, rz: 1.55 },
    { x: -1.35, y: 2.9, z: 0.55, rx: 1.55, ry: 1.65, rz: 1.55 },
    { x: 0.2, y: 2.75, z: -1.4, rx: 1.6, ry: 1.65, rz: 1.6 },
  ];
  const v = new THREE.Vector3();
  for (const lb of lobes) {
    const g = new THREE.IcosahedronGeometry(1.0, 1);
    const p = g.attributes.position;
    const nArr = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const len = v.length() || 1;
      // Radial cluster normal for soft cloud-like cel shading
      nArr[i * 3] = v.x / len;
      nArr[i * 3 + 1] = v.y / len;
      nArr[i * 3 + 2] = v.z / len;
      // Slight downward drape on lower hemisphere
      const drape = v.y < 0 ? 1.25 : 0.92;
      p.setXYZ(i, lb.x + v.x * lb.rx, lb.y + v.y * lb.ry * drape, lb.z + v.z * lb.rz);
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nArr, 3));
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * Deterministic triangle wave ping-pong in [0, 1] for ?t= freeze consistency.
 */
function pingPong01(val) {
  const m = ((val % 2) + 2) % 2;
  return m <= 1 ? m : 2 - m;
}

/**
 * Populates instanced anime foliage, riverside weeping willows, distant hill LOD forest,
 * classical street lamps, and deterministic strolling pedestrians:
 * - >= 64 Town/Park Anime 11-Cluster Trees (branched bark + 1 InstancedMesh leaves with aClusterNormal)
 *   including >= 14 Golden Autumn accent trees (#C9A227)
 * - ~74 Riverside Anime Weeping Willows with radial cluster normals & gentle wind sway
 * - ~295 Distant Hillside LOD Forest Trees (r > 165m, castShadow=false, cel-shaded)
 * - ~36 Classical Street Lamps + 34 Deterministic Pedestrians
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
    roadCurve,
    colliders = null,
    solidFootprints = [],
  }
) {
  const rand = mulberry32(998877);
  const exclusion = createExclusionChecker({
    riverSystem,
    bridgesSystem,
    roadCurve,
    placedFootprints,
  });
  const roadSampler = createRoadSampler(roadCurve, 420);
  let instancedMeshCount = 0;

  const townClusterTrees = []; // { x, y, z, scale, rotY, isGolden, tintHex }
  const hillTrees = [];        // { x, y, z, scaleH, scaleR, rotY, color, isCypress }
  const willowTrees = [];      // { x, y, z, scale, rotY, color }

  const animeGreens = [
    ANIME_PALETTE.LEAF_GREEN,
    ANIME_PALETTE.LEAF_GREEN_DEEP,
    ANIME_PALETTE.LEAF_GREEN_BRIGHT,
  ];
  const animeGolds = [
    ANIME_PALETTE.LEAF_GOLD,
    ANIME_PALETTE.LEAF_GOLD_BRIGHT,
  ];
  const hillGreens = [0x4b7834, 0x5d8c3c, 0x436d30, 0x6ea043, 0x528238, 0x3f652c];
  const willowGreens = [ANIME_PALETTE.WILLOW_GREEN, ANIME_PALETTE.WILLOW_LIGHT, '#53733d'];

  function hitsTownStructure(x, z, pad = 2.6) {
    return exclusion.isExcluded(x, z, {
      riverMargin: 3.3,
      plazaRadius: 42.9,
      roadMargin: 5.1,
      dirtPathMargin: 3.0,
      buildingPad: pad,
      allowTownCore: true,
    });
  }

  // 1. 9 Amphitheater back planter trees (2 golden accents framing the curved amphitheater!)
  for (let i = 0; i < amphitheaterTreePositions.length; i++) {
    const [tx, ty, tz] = amphitheaterTreePositions[i];
    const isGolden = i === 1 || i === 7;
    townClusterTrees.push({
      x: tx,
      y: ty,
      z: tz,
      scale: 0.72 + rand() * 0.16,
      rotY: tx * 0.7 + tz,
      isGolden,
      tintHex: isGolden
        ? animeGolds[i % animeGolds.length]
        : animeGreens[i % animeGreens.length],
    });
  }

  // 2. Curated Golden Autumn Accent Trees (#C9A227) at scenic focal points (12 curated + 2 amphitheater = >=14!)
  const curatedGoldenSpots = [
    [-22.0, 29.5, 0.78],   // South edge of Umbrella Market
    [-38.0, -18.5, 0.86],  // East approach to Central Truss Bridge
    [-70.0, -25.0, 0.88],  // West Bank park near Twin Spire
    [-73.5, 39.0, 0.82],   // Riverside promenade north of South Bridge
    [-24.0, 96.0, 0.84],   // East edge of Vegetable Garden
    [-72.0, 98.0, 0.85],   // West edge of Vegetable Garden
    [40.0, -34.0, 0.80],   // Courtyard between Palazzo & Cream Curved
    [68.0, 14.0, 0.86],    // East boulevard green belt
    [62.0, 74.0, 0.88],    // South-East park vista
    [-108.0, 26.0, 0.85],  // West Bank crescent garden
    [-10.0, -82.0, 0.82],  // East bank near North Stone Bridge
    [-58.0, -112.0, 0.90], // North-West riverside meadow trail entrance
    [28.0, 102.0, 0.86],   // South foreground meadow (clearly visible in Flycam preset 0)
    [-118.0, -42.0, 0.88], // West crescent north park
  ];

  for (let i = 0; i < curatedGoldenSpots.length; i++) {
    const [gx, gz, gScale] = curatedGoldenSpots[i];
    if (hitsTownStructure(gx, gz, 3.0)) continue;
    let tooCloseToTree = false;
    for (let j = 0; j < townClusterTrees.length; j++) {
      if (Math.hypot(gx - townClusterTrees[j].x, gz - townClusterTrees[j].z) < 5.8) {
        tooCloseToTree = true;
        break;
      }
    }
    if (tooCloseToTree) continue;
    const gy = Math.max(0.0, terrainSystem.getTerrainHeight(gx, gz));
    townClusterTrees.push({
      x: gx,
      y: gy,
      z: gz,
      scale: gScale,
      rotY: gx * 0.7 + gz,
      isGolden: true,
      tintHex: animeGolds[i % animeGolds.length],
    });
  }

  // 3. Remaining Town Avenue & Park 11-Cluster Trees (bring townClusterTrees up to 76 total!)
  for (let i = 0; i < 460 && townClusterTrees.length < 76; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 43 + rand() * 124;
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;
    if (hitsTownStructure(tx, tz, 3.1)) continue;
    // Keep walk preset viewpoints clear
    if (Math.hypot(tx - 14, tz - 102) < 8.0) continue;
    if (Math.hypot(tx + 41, tz + 1.5) < 8.0) continue;
    if (Math.hypot(tx + 68, tz - 76) < 8.0) continue;
    if (Math.hypot(tx + 18, tz + 90) < 8.0) continue;
    // Avoid overlapping existing town cluster trees
    let tooClose = false;
    for (let j = 0; j < townClusterTrees.length; j++) {
      if (Math.hypot(tx - townClusterTrees[j].x, tz - townClusterTrees[j].z) < 6.2) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const ty = Math.max(0, terrainSystem.getTerrainHeight(tx, tz));
    const isGolden = rand() < 0.08;
    townClusterTrees.push({
      x: tx,
      y: ty,
      z: tz,
      scale: 0.74 + rand() * 0.34,
      rotY: tx * 0.7 + tz,
      isGolden,
      tintHex: isGolden
        ? animeGolds[Math.floor(rand() * animeGolds.length)]
        : animeGreens[Math.floor(rand() * animeGreens.length)],
    });
  }

  // 4. Weeping Willows along the S-curve riverbanks (clear of buildings, road, quay promenade)
  for (let i = 0; i < 96; i++) {
    const t = 0.035 + (i / 95) * 0.93;
    const pt = riverSystem.curve.getPoint(t);
    const rv = riverSystem.queryRiver(pt.x, pt.z);
    const side = i % 2 === 0 ? 1 : -1;
    const isTownCore = pt.z > -105 && pt.z < 68;
    if (isTownCore && i % 3 === 1) continue;

    // Natural banks slope down over ~9.5 m outside the quay town core; keep
    // willows on the dry shoulder so trunks are grounded rather than floating.
    const offset = rv.halfWidth + (isTownCore ? 3.6 : 8.2 + rand() * 3.2);
    const wx = pt.x + rv.nx * side * offset;
    const wz = pt.z + rv.nz * side * offset;
    if (bridgesSystem.queryBridges(wx, wz).onBridge) continue;
    if (exclusion.isExcluded(wx, wz, {
      riverMargin: 3.15,
      plazaRadius: 44.5,
      roadMargin: 5.6,
      dirtPathMargin: 3.4,
      buildingPad: 3.0,
      allowTownCore: true,
    })) continue;
    // Avoid blocking viewpoints & walk approach lanes
    if (Math.hypot(wx - 14, wz - 102) < 9) continue;
    if (Math.hypot(wx + 41, wz + 1.5) < 8.5) continue;
    if (Math.hypot(wx + 68, wz - 76) < 8.5) continue;
    if (Math.hypot(wx + 18, wz + 90) < 8.5) continue;

    let tooClose = false;
    for (let j = 0; j < willowTrees.length; j++) {
      if (Math.hypot(wx - willowTrees[j].x, wz - willowTrees[j].z) < 8.0) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const wy = terrainSystem.getTerrainHeight(wx, wz);
    if (wy < -0.35) continue;
    willowTrees.push({
      x: wx,
      y: wy,
      z: wz,
      scale: 0.82 + rand() * 0.42,
      rotY: (i * 0.91) % (Math.PI * 2),
      color: willowGreens[Math.floor(rand() * willowGreens.length)],
    });
  }

  // 5. ~295 Surrounding Valley Hillside & Vineyard Forest Trees (r > 165m, LOD)
  for (let i = 0; i < 20; i++) {
    const gx = -42 + (i % 5) * 14 + (rand() - 0.5) * 5;
    const gz = -222 - Math.floor(i / 5) * 10 + (rand() - 0.5) * 5;
    // The northern valley grove crosses the river corridor; skip wet cells
    const rvGrove = riverSystem.queryRiver(gx, gz);
    if (rvGrove.bankDist < 5.0) continue;
    if (hitsTownStructure(gx, gz, 4.4)) continue;
    const gy = terrainSystem.getTerrainHeight(gx, gz);
    if (gy < 0.5) continue;
    hillTrees.push({
      x: gx,
      y: gy,
      z: gz,
      scaleH: 1.45 + rand() * 0.65,
      scaleR: 1.4 + rand() * 0.6,
      rotY: (i * 1.37) % Math.PI,
      color: hillGreens[Math.floor(rand() * hillGreens.length)],
      isCypress: false,
    });
  }

  for (let i = 0; i < 680 && hillTrees.length < 298; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 166 + Math.pow(rand(), 0.85) * 242;
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;

    const rvHill = riverSystem.queryRiver(tx, tz);
    if (rvHill.bankDist < 5.0) continue;
    if (hitsTownStructure(tx, tz, 4.4)) continue;

    const ty = terrainSystem.getTerrainHeight(tx, tz);
    if (ty < 0.5) continue;

    const isCypress = rand() < 0.18;
    // Occasional distant autumn gold tree on the hillsides for visual harmony
    const colHex = !isCypress && rand() < 0.06
      ? 0xc9a227
      : hillGreens[Math.floor(rand() * hillGreens.length)];
    hillTrees.push({
      x: tx,
      y: ty - 0.3,
      z: tz,
      scaleH: isCypress ? 1.45 + rand() * 0.65 : 1.05 + rand() * 0.85,
      scaleR: isCypress ? 0.52 + rand() * 0.18 : 1.05 + rand() * 0.85,
      rotY: (i * 1.37) % Math.PI,
      color: colHex,
      isCypress,
    });
  }

  // =========================================================================
  // SHARED ANIME BARK SHADER MATERIAL (#6E5A48 / #9E866B vertical grain)
  // =========================================================================
  const barkMat = new THREE.ShaderMaterial({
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
        vec3 n = normalize(vWorldNormal);
        float grain = step(0.55, noise2(vec2(atan(n.x, n.z) * 7.0, vWorldPos.y * 0.8)));
        vec3 paint = mix(
          ${hexToLinearVec3(ANIME_PALETTE.BARK_DARK)},
          ${hexToLinearVec3(ANIME_PALETTE.BARK_LIGHT)},
          grain
        );
        vec3 col = finish(sunlit(paint, cel(n)), vWorldPos);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // =========================================================================
  // INSTANCED MESH 1 & 2: TOWN 11-CLUSTER ANIME TREES (TRUNKS + ALL LEAVES)
  // =========================================================================
  const branchedTrunkGeo = createBranchedTrunkGeometry();
  const townTrunkInst = new THREE.InstancedMesh(branchedTrunkGeo, barkMat, townClusterTrees.length);
  townTrunkInst.name = 'InstancedAnimeClusterTrunks';
  townTrunkInst.castShadow = false;
  townTrunkInst.receiveShadow = false;

  for (let i = 0; i < townClusterTrees.length; i++) {
    const tr = townClusterTrees[i];
    dummy.position.set(tr.x, tr.y, tr.z);
    dummy.rotation.set(0, tr.rotY, 0);
    dummy.scale.setScalar(tr.scale);
    dummy.updateMatrix();
    townTrunkInst.setMatrixAt(i, dummy.matrix);
  }
  townTrunkInst.instanceMatrix.needsUpdate = true;
  townTrunkInst.computeBoundingSphere();
  scene.add(townTrunkInst);
  instancedMeshCount += 1;

  // All 11-cluster leaves across all town trees combined into 1 single InstancedMesh!
  // 10 lush multi-petal leaf cards/cluster * 11 clusters = 110 cards/tree (1 draw call)
  const LEAVES_PER_CLUSTER = 10;
  const totalLeaves = townClusterTrees.length * CLUSTERS.length * LEAVES_PER_CLUSTER;
  const leafGeo = new THREE.PlaneGeometry(1.18, 1.32);

  const leafNormals = new Float32Array(totalLeaves * 3);
  const leafTints = new Float32Array(totalLeaves * 3);

  const leafMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    side: THREE.DoubleSide,
    vertexShader: COMMON + /* glsl */ `
      attribute vec3 aClusterNormal;
      attribute vec3 aLeafTint;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;
      varying vec3 vTint;

      void main() {
        vUv = uv;
        vTint = aLeafTint;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        // Gentle anime canopy breeze
        float flutter = sin(uTime * 1.85 + wp.x * 0.45 + wp.z * 0.35 + wp.y * 0.25) * 0.065 * uv.y;
        wp.x += flutter;
        wp.z += flutter * 0.6;
        vWorldPos = wp.xyz;
        // Fake cluster sphere normal -> smooth painterly canopy clouds, zero noisy speckles!
        vWorldNormal = normalize(aClusterNormal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: FRAG + /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;
      varying vec3 vTint;

      void main() {
        // Fluffy 3-leaf anime foliage sprig cutout (discard strictly in FRAG)
        vec2 p = vUv - 0.5;
        float d1 = length((p - vec2(0.0, 0.14)) * vec2(1.45, 1.25));
        float d2 = length((p - vec2(-0.18, -0.08)) * vec2(1.55, 1.45));
        float d3 = length((p - vec2(0.18, -0.08)) * vec2(1.55, 1.45));
        float sprig = min(d1, min(d2, d3));
        if (sprig > 0.36) discard;

        // Subtle painterly depth tint inside each foliage sprig
        float shadeHint = 0.94 + 0.08 * smoothstep(0.36, 0.10, sprig);
        vec3 col = finish(sunlit(vTint * shadeHint, cel(vWorldNormal)), vWorldPos);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, totalLeaves);
  leafInst.name = 'InstancedAnimeClusterLeaves';
  leafInst.castShadow = false;
  leafInst.receiveShadow = false;

  const treeMat = new THREE.Matrix4();
  const leafLocalMat = new THREE.Matrix4();
  const finalLeafMat = new THREE.Matrix4();
  const leafObj = new THREE.Object3D();
  const dVec = new THREE.Vector3();
  const goldenAngleStep = Math.PI * (3 - Math.sqrt(5));
  let leafIdx = 0;

  let leafSeed = 31337;
  const leafRnd = () => (leafSeed = (leafSeed * 16807) % 2147483647) / 2147483647;

  for (let tIdx = 0; tIdx < townClusterTrees.length; tIdx++) {
    const tr = townClusterTrees[tIdx];
    const cosY = Math.cos(tr.rotY);
    const sinY = Math.sin(tr.rotY);

    dummy.position.set(tr.x, tr.y, tr.z);
    dummy.rotation.set(0, tr.rotY, 0);
    dummy.scale.setScalar(tr.scale);
    dummy.updateMatrix();
    treeMat.copy(dummy.matrix);

    color.set(tr.tintHex);

    for (let cIdx = 0; cIdx < CLUSTERS.length; cIdx++) {
      const [cx, cy, cz, rx, ry] = CLUSTERS[cIdx];
      for (let k = 0; k < LEAVES_PER_CLUSTER; k++) {
        // Fibonacci sphere distribution + slight jitter so every cluster forms a full fluffy crown
        const u = 1 - ((k + 0.5) / LEAVES_PER_CLUSTER) * 2 + (leafRnd() - 0.5) * 0.16;
        const uc = Math.max(-0.98, Math.min(0.98, u));
        const a = k * goldenAngleStep + cIdx * 1.1 + (leafRnd() - 0.5) * 0.35;
        const s = Math.sqrt(1 - uc * uc);
        dVec.set(s * Math.cos(a), uc, s * Math.sin(a)).normalize();

        const rFill = 0.72 + leafRnd() * 0.34;
        leafObj.position.set(
          cx + dVec.x * rx * rFill,
          cy + dVec.y * ry * rFill,
          cz + dVec.z * rx * rFill
        );
        leafObj.rotation.set(leafRnd() * 6.283, leafRnd() * 6.283, leafRnd() * 6.283);
        const lScale = 0.85 + leafRnd() * 0.38;
        leafObj.scale.setScalar(lScale);
        leafObj.updateMatrix();
        leafLocalMat.copy(leafObj.matrix);

        finalLeafMat.multiplyMatrices(treeMat, leafLocalMat);
        leafInst.setMatrixAt(leafIdx, finalLeafMat);

        // Rotate radial cluster normal by treeYaw ONLY (world-space fake normal!)
        const wnx = dVec.x * cosY + dVec.z * sinY;
        const wny = dVec.y;
        const wnz = -dVec.x * sinY + dVec.z * cosY;
        leafNormals[leafIdx * 3] = wnx;
        leafNormals[leafIdx * 3 + 1] = wny;
        leafNormals[leafIdx * 3 + 2] = wnz;

        // Slight natural tint variance per cluster
        const vShift = 0.94 + (cIdx % 3) * 0.05;
        leafTints[leafIdx * 3] = color.r * vShift;
        leafTints[leafIdx * 3 + 1] = color.g * vShift;
        leafTints[leafIdx * 3 + 2] = color.b * vShift;

        leafIdx += 1;
      }
    }
  }

  leafGeo.setAttribute('aClusterNormal', new THREE.InstancedBufferAttribute(leafNormals, 3));
  leafGeo.setAttribute('aLeafTint', new THREE.InstancedBufferAttribute(leafTints, 3));
  leafInst.instanceMatrix.needsUpdate = true;
  leafInst.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 210);
  scene.add(leafInst);
  instancedMeshCount += 1;

  // =========================================================================
  // INSTANCED MESH 3 & 4: ANIME WEEPING WILLOWS ALONG RIVERBANKS
  // =========================================================================
  const wTrunkGeo = new THREE.CylinderGeometry(0.22, 0.42, 3.0, 6, 1, true);
  const wTrunkInst = new THREE.InstancedMesh(wTrunkGeo, barkMat, willowTrees.length);
  wTrunkInst.name = 'InstancedWillowTrunks';

  const wCrownGeo = createWillowCanopyGeometry();
  const wCrownTints = new Float32Array(willowTrees.length * 3);
  const wCrownMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    vertexShader: COMMON + /* glsl */ `
      attribute vec3 aWillowTint;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vTint;

      void main() {
        vTint = aWillowTint;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        // Hanging willow fronds gently sway in the breeze
        float swayAmt = smoothstep(5.5, 1.5, position.y) * 0.14;
        wp.x += sin(uTime * 1.45 + wp.z * 0.25) * swayAmt;
        wp.z += cos(uTime * 1.25 + wp.x * 0.25) * swayAmt * 0.7;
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
        float strand = noise2(vec2(atan(vWorldNormal.x, vWorldNormal.z) * 10.0, vWorldPos.y * 1.4));
        vec3 paint = vTint * (0.88 + 0.22 * strand);
        vec3 col = finish(sunlit(paint, cel(vWorldNormal)), vWorldPos);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const wCrownInst = new THREE.InstancedMesh(wCrownGeo, wCrownMat, willowTrees.length);
  wCrownInst.name = 'InstancedWillowCanopies';
  wCrownInst.castShadow = false;
  wCrownInst.receiveShadow = false;

  for (let i = 0; i < willowTrees.length; i++) {
    const wt = willowTrees[i];
    dummy.position.set(wt.x, wt.y + 1.4 * wt.scale, wt.z);
    dummy.rotation.set(0, wt.rotY, 0);
    dummy.scale.setScalar(wt.scale);
    dummy.updateMatrix();
    wTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(wt.x, wt.y, wt.z);
    dummy.scale.set(wt.scale * 1.12, wt.scale * 1.0, wt.scale * 1.12);
    dummy.updateMatrix();
    wCrownInst.setMatrixAt(i, dummy.matrix);

    color.set(wt.color);
    color.toArray(wCrownTints, i * 3);
  }
  wCrownGeo.setAttribute('aWillowTint', new THREE.InstancedBufferAttribute(wCrownTints, 3));
  wTrunkInst.instanceMatrix.needsUpdate = true;
  wCrownInst.instanceMatrix.needsUpdate = true;
  wTrunkInst.computeBoundingSphere();
  wCrownInst.computeBoundingSphere();
  scene.add(wTrunkInst, wCrownInst);
  instancedMeshCount += 2;

  // =========================================================================
  // INSTANCED MESH 5 & 6: DISTANT HILLSIDE LOD FOREST (r > 165m, cel-shaded)
  // =========================================================================
  const hTrunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 2.8, 6, 1, true);
  const hTrunkInst = new THREE.InstancedMesh(hTrunkGeo, barkMat, hillTrees.length);
  hTrunkInst.name = 'InstancedHillTreeTrunks';
  hTrunkInst.castShadow = false;
  hTrunkInst.receiveShadow = false;

  // Distant LOD canopy: 20 triangles per tree with smooth radial normals
  // (saves ~18k triangles across the 298 hillside trees while keeping round shading)
  const hCrownGeo = new THREE.IcosahedronGeometry(2.3, 0);
  {
    const hPos = hCrownGeo.attributes.position;
    const hNormals = new Float32Array(hPos.count * 3);
    for (let i = 0; i < hPos.count; i++) {
      const nx = hPos.getX(i);
      const ny = hPos.getY(i);
      const nz = hPos.getZ(i);
      const len = Math.hypot(nx, ny, nz) || 1;
      hNormals[i * 3] = nx / len;
      hNormals[i * 3 + 1] = ny / len;
      hNormals[i * 3 + 2] = nz / len;
    }
    hCrownGeo.setAttribute('normal', new THREE.BufferAttribute(hNormals, 3));
  }
  const hCrownTints = new Float32Array(hillTrees.length * 3);
  const hCrownMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    vertexShader: COMMON + /* glsl */ `
      attribute vec3 aHillTint;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vTint;

      void main() {
        vTint = aHillTint;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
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
        vec3 col = finish(sunlit(vTint, cel(vWorldNormal)), vWorldPos);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const hCrownInst = new THREE.InstancedMesh(hCrownGeo, hCrownMat, hillTrees.length);
  hCrownInst.name = 'InstancedHillTreeCanopies';
  hCrownInst.castShadow = false;
  hCrownInst.receiveShadow = false;

  for (let i = 0; i < hillTrees.length; i++) {
    const tr = hillTrees[i];
    const trunkH = 2.6 * tr.scaleH;
    dummy.position.set(tr.x, tr.y + trunkH * 0.48, tr.z);
    dummy.rotation.set(0, tr.rotY, 0);
    dummy.scale.set(tr.scaleR, tr.scaleH, tr.scaleR);
    dummy.updateMatrix();
    hTrunkInst.setMatrixAt(i, dummy.matrix);

    const crownY = tr.y + trunkH * 0.95 + (tr.isCypress ? 2.1 * tr.scaleH : 1.15 * tr.scaleH);
    dummy.position.set(tr.x, crownY, tr.z);
    dummy.scale.set(tr.scaleR, tr.isCypress ? tr.scaleH * 1.65 : tr.scaleH * 0.95, tr.scaleR);
    dummy.updateMatrix();
    hCrownInst.setMatrixAt(i, dummy.matrix);

    color.setHex(tr.color);
    color.toArray(hCrownTints, i * 3);
  }
  hCrownGeo.setAttribute('aHillTint', new THREE.InstancedBufferAttribute(hCrownTints, 3));
  hTrunkInst.instanceMatrix.needsUpdate = true;
  hCrownInst.instanceMatrix.needsUpdate = true;
  hTrunkInst.computeBoundingSphere();
  hCrownInst.computeBoundingSphere();
  scene.add(hTrunkInst, hCrownInst);
  instancedMeshCount += 2;

  // =========================================================================
  // INSTANCED MESH 7 & 8: CLASSICAL STREET LAMPS
  // =========================================================================
  const lampPositions = [...plazaLampPositions, ...bridgeLampPositions];
  function addLampIfClear(lx, lz, y = 0.08) {
    if (exclusion.isExcluded(lx, lz, {
      riverMargin: 1.25,
      plazaRadius: 25.9,
      roadMargin: 4.65,
      dirtPathMargin: 2.6,
      buildingPad: 0.9,
      allowTownCore: true,
    })) return;
    // Avoid double-posting on top of another lamp or tree trunk
    for (let k = 0; k < lampPositions.length; k++) {
      if (Math.hypot(lx - lampPositions[k][0], lz - lampPositions[k][2]) < 2.4) return;
    }
    for (let k = 0; k < willowTrees.length; k++) {
      if (Math.hypot(lx - willowTrees[k].x, lz - willowTrees[k].z) < 2.2) return;
    }
    lampPositions.push([lx, y, lz]);
    if (colliders) colliders.addCircle(lx, lz, 0.2);
  }

  const promenadeTs = [0.28, 0.34, 0.42, 0.49, 0.57, 0.64];
  for (const t of promenadeTs) {
    const pt = riverSystem.curve.getPoint(t);
    const rv = riverSystem.queryRiver(pt.x, pt.z);
    for (const side of [-1, 1]) {
      const lx = pt.x + rv.nx * side * (rv.halfWidth + 2.1);
      const lz = pt.z + rv.nz * side * (rv.halfWidth + 2.1);
      if (bridgesSystem.queryBridges(lx, lz).onBridge) continue;
      addLampIfClear(lx, lz, 0.08);
    }
  }
  const fixedStreetLamps = [
    [-12.5, 48.0],
    [-3.5, 48.0],
    [-8.0, 65.5],
    [16.0, 31.0],
    [-15.0, 29.0],
    [-38.0, 0.5],
    [29.0, 16.0],
    [-40.0, 84.0],
    [-17.0, 96.0],
    [33.0, 56.0],
    [48.0, -42.0],
    [-66.0, -30.0],
  ];
  for (let i = 0; i < fixedStreetLamps.length; i++) {
    addLampIfClear(fixedStreetLamps[i][0], fixedStreetLamps[i][1], 0.05);
  }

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

  // =========================================================================
  // INSTANCED MESH 9 & 10: DETERMINISTIC ANIMATED PEDESTRIANS (34)
  // =========================================================================
  const pedCount = 34;
  const outfitColors = [0xc94a3b, 0x3b6fa8, 0xe2b144, 0x4d8d78, 0x8b5b7a, 0xd9804c, 0xf0eadc, 0x5c6f82];
  const pedStates = [];

  for (let i = 0; i < pedCount; i++) {
    if (i < 16) {
      pedStates.push({
        kind: 'plazaRing',
        radius: 8.5 + (i % 4) * 2.9 + rand() * 1.0,
        angle0: (i / 16) * Math.PI * 2,
        speed: (i % 2 === 0 ? 1 : -1) * (0.055 + rand() * 0.045),
        phase: rand() * Math.PI * 2,
        color: outfitColors[i % outfitColors.length],
      });
    } else if (i < 26) {
      const idx = i - 16;
      pedStates.push({
        kind: 'line',
        x0: -31.8,
        z0: 18.55 + (idx % 3 - 1) * 0.55,
        x1: -15.2,
        z1: 17.75 + (idx % 3 - 1) * 0.55,
        t0: rand(),
        dir: idx % 2 === 0 ? 1 : -1,
        speed: 0.06 + rand() * 0.04,
        phase: rand() * Math.PI * 2,
        color: outfitColors[i % outfitColors.length],
      });
    } else {
      const idx = i - 26;
      const b = bridgesSystem.bridges[1];
      const sSpan = (b.halfL - 1.0) * 2;
      // Central bridge sidewalks are centred at ±(halfW - 0.6); keep pedestrians
      // on the raised sidewalk instead of walking in the car lane.
      const side = idx % 2 === 0 ? 1 : -1;
      pedStates.push({
        kind: 'bridge',
        bridge: b,
        sMin: -b.halfL + 1.0,
        sSpan,
        u0: (idx + 0.5) / 8,
        lat: side * (b.halfW - 0.62) + (rand() - 0.5) * 0.28,
        dir: idx % 2 === 0 ? 1 : -1,
        speed: (1.15 + rand() * 0.45) / sSpan,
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

  function updatePedestrians(_dt, elapsed) {
    for (let i = 0; i < pedCount; i++) {
      const p = pedStates[i];
      let px = 0;
      let py = 0.04;
      let pz = 0;

      if (p.kind === 'plazaRing') {
        const ang = p.angle0 + elapsed * p.speed;
        px = Math.cos(ang) * p.radius;
        pz = Math.sin(ang) * p.radius;
      } else if (p.kind === 'line') {
        const u = pingPong01(p.t0 + elapsed * p.speed * p.dir);
        px = p.x0 + (p.x1 - p.x0) * u;
        pz = p.z0 + (p.z1 - p.z0) * u;
      } else {
        const b = p.bridge;
        const u = pingPong01(p.u0 + elapsed * p.speed * p.dir);
        const s = p.sMin + u * p.sSpan;
        px = b.cx + b.dirX * s + b.latX * p.lat;
        pz = b.cz + b.dirZ * s + b.latZ * p.lat;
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

  const goldenTreePositions = townClusterTrees
    .filter((t) => t.isGolden)
    .map((t) => ({ x: t.x, y: t.y, z: t.z, scale: t.scale }));

  const clusterTreePositions = townClusterTrees.map((t) => ({
    x: t.x,
    y: t.y,
    z: t.z,
    r: 1.4 * t.scale,
  }));

  function checkFoliagePlacements() {
    let treeRoadViolations = 0;
    let treeRiverViolations = 0;
    let treeBuildingViolations = 0;
    let lampRoadViolations = 0;
    let lampRiverViolations = 0;
    let lampBuildingViolations = 0;
    let floatingWillows = 0;

    function insideBuilding(x, z) {
      for (let i = 0; i < solidFootprints.length; i++) {
        const fp = solidFootprints[i];
        if (fp.w && fp.d) {
          if (pointInsideObb(x, z, fp, 0.12)) return true;
        } else if (Math.hypot(x - fp.x, z - fp.z) < fp.r) {
          return true;
        }
      }
      return false;
    }

    function checkTree(x, z) {
      const rv = riverSystem.queryRiver(x, z);
      if (rv.bankDist < 0.0) treeRiverViolations += 1;
      if (roadSampler.distance(x, z) < ROAD_HALF_WIDTH) treeRoadViolations += 1;
      if (insideBuilding(x, z)) treeBuildingViolations += 1;
    }

    for (let i = 0; i < townClusterTrees.length; i++) checkTree(townClusterTrees[i].x, townClusterTrees[i].z);
    for (let i = 0; i < willowTrees.length; i++) {
      const w = willowTrees[i];
      checkTree(w.x, w.z);
      if (Math.abs(w.y - terrainSystem.getTerrainHeight(w.x, w.z)) > 0.05) floatingWillows += 1;
    }
    for (let i = 0; i < hillTrees.length; i++) checkTree(hillTrees[i].x, hillTrees[i].z);

    for (let i = 0; i < lampPositions.length; i++) {
      const lx = lampPositions[i][0];
      const lz = lampPositions[i][2];
      if (bridgesSystem.queryBridges(lx, lz).onBridge) continue; // mounted on bridge parapets
      const rv = riverSystem.queryRiver(lx, lz);
      if (rv.bankDist < 0.0) lampRiverViolations += 1;
      if (roadSampler.distance(lx, lz) < ROAD_HALF_WIDTH) lampRoadViolations += 1;
      if (insideBuilding(lx, lz)) lampBuildingViolations += 1;
    }

    return {
      checkedTrees: townClusterTrees.length + willowTrees.length + hillTrees.length,
      checkedWillows: willowTrees.length,
      checkedLamps: lampPositions.length,
      treeRoadViolations,
      treeRiverViolations,
      treeBuildingViolations,
      floatingWillows,
      lampRoadViolations,
      lampRiverViolations,
      lampBuildingViolations,
    };
  }

  return {
    treeCount: townClusterTrees.length + hillTrees.length + willowTrees.length,
    clusterTreeCount: townClusterTrees.length,
    goldenTreeCount: goldenTreePositions.length,
    clusterTreePositions,
    goldenTreePositions,
    willowPositions: willowTrees.map((w) => ({ x: w.x, y: w.y, z: w.z, r: 2.1 * w.scale })),
    treeShadowAnchors: [
      ...townClusterTrees.map((t) => ({ x: t.x, y: t.y, z: t.z, r: 2.4 * t.scale })),
      ...willowTrees.map((w) => ({ x: w.x, y: w.y, z: w.z, r: 2.2 * w.scale })),
    ],
    lampPositions,
    instancedMeshCount,
    checkFoliagePlacements,
    update: updatePedestrians,
  };
}
