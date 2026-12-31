import * as THREE from 'three';
import { WATER_LEVEL } from '../config/constants.js';
import { ANIME_UNIFORMS, COMMON, FRAG } from '../systems/animeAir.js';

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

function localPoint(cx, cz, yaw, lx, lz) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x: cx + lx * c + lz * s, z: cz - lx * s + lz * c };
}

function addBoatBox(batcher, bucket, sx, sy, sz, cx, cz, yaw, lx, ly, lz, color, extra = {}) {
  const p = localPoint(cx, cz, yaw, lx, lz);
  batcher.addBox(bucket, sx, sy, sz, {
    x: p.x,
    y: ly,
    z: p.z,
    ry: (extra.ry ?? 0) + yaw,
    rx: extra.rx ?? 0,
    rz: extra.rz ?? 0,
    color,
  });
}

/**
 * Builds a crossed-blade reed clump with a brown cattail head (7 tris).
 */
function createReedClumpGeometry() {
  const positions = [];
  const normals = [];
  const colors = [];

  const cBottom = new THREE.Color(0x3f6b33);
  const cTop = new THREE.Color(0x98b755);
  const cTail = new THREE.Color(0x68452d);

  function pushTri(a, b, c, ca, cb, cc) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = ab[1] * ac[2] - ab[2] * ac[1];
    let ny = ab[2] * ac[0] - ab[0] * ac[2];
    let nz = ab[0] * ac[1] - ab[1] * ac[0];
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    for (const [p, col] of [[a, ca], [b, cb], [c, cc]]) {
      positions.push(p[0], p[1], p[2]);
      normals.push(nx, ny, nz);
      colors.push(col.r, col.g, col.b);
    }
  }

  // Three upright tapered blades fanned in different directions
  for (let k = 0; k < 3; k++) {
    const ang = k * 2.12 + 0.4;
    const ox = Math.cos(ang) * 0.035;
    const oz = Math.sin(ang) * 0.035;
    const tx = Math.cos(ang + Math.PI * 0.5) * 0.085;
    const tz = Math.sin(ang + Math.PI * 0.5) * 0.085;
    const h = 1.25 + (k % 2) * 0.26;
    const lean = Math.cos(ang) * 0.15;
    const leanZ = Math.sin(ang) * 0.15;
    pushTri(
      [ox - tx, 0, oz - tz],
      [ox + tx, 0, oz + tz],
      [ox + lean, h, oz + leanZ],
      cBottom, cBottom, cTop
    );
  }

  // Cattail head: crossed vertical quads near the top
  for (let q = 0; q < 2; q++) {
    const ang = q * Math.PI * 0.5;
    const tx = Math.cos(ang) * 0.065;
    const tz = Math.sin(ang) * 0.065;
    const y0 = 1.05;
    const y1 = 1.44;
    pushTri([-tx, y0, -tz], [tx, y0, tz], [tx, y1, tz], cTail, cTail, cTail);
    pushTri([-tx, y0, -tz], [tx, y1, tz], [-tx, y1, -tz], cTail, cTail, cTail);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normals), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
  return geo;
}

/**
 * Ambient finishing layer:
 *  - reeds & cattails on natural riverbanks (outside the stone quay walls)
 *  - lily pads + tiny water blossoms floating on calm inlets
 *  - 3 moored wooden rowboats
 *  - soft contact-shadow blobs under town trees, willows and boulders
 *
 * Keeps draw calls low (5 instanced meshes + batched boat props) and adds no
 * collision-blocking geometry to walk paths.
 */
export function buildAmbientDetails(
  scene,
  {
    batcher,
    riverSystem,
    terrainSystem,
    bridgesSystem,
    treeShadowAnchors = [],
    boulderPositions = [],
  }
) {
  const rand = mulberry32(774411);
  let instancedMeshCount = 0;

  // =========================================================================
  // 1. REEDS & CATTAILS ALONG NATURAL RIVERBANKS
  // =========================================================================
  function nearBridgeCorridor(x, z, pad = 5.5) {
    for (const b of bridgesSystem.bridges) {
      const dx = x - b.cx;
      const dz = z - b.cz;
      const s = dx * b.dirX + dz * b.dirZ;
      const lat = dx * b.latX + dz * b.latZ;
      if (Math.abs(s) <= b.halfL + b.rampLen + pad && Math.abs(lat) <= b.halfW + pad) return true;
    }
    return false;
  }

  const reedSpots = [];
  for (let i = 0; i < 420 && reedSpots.length < 190; i++) {
    const t = 0.025 + rand() * 0.95;
    const pt = riverSystem.curve.getPoint(t);
    // Keep the formal stone-quay town core mostly clear; scatter a few clumps
    // only at the transition edges where the walls end.
    if (pt.z > -112 && pt.z < 76) {
      if (rand() < 0.82) continue;
    }
    const rv = riverSystem.queryRiver(pt.x, pt.z);
    const side = rand() < 0.5 ? -1 : 1;
    const offset = rv.halfWidth + 0.35 + rand() * 2.2;
    const rx = pt.x + rv.nx * side * offset;
    const rz = pt.z + rv.nz * side * offset;
    if (nearBridgeCorridor(rx, rz, 6.0)) continue;

    const groundY = terrainSystem.getTerrainHeight(rx, rz);
    const baseY = Math.max(groundY, WATER_LEVEL - 0.38);
    if (baseY > WATER_LEVEL + 1.0) continue;
    let tooClose = false;
    for (let k = 0; k < reedSpots.length; k++) {
      if (Math.hypot(rx - reedSpots[k].x, rz - reedSpots[k].z) < 0.72) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    reedSpots.push({
      x: rx,
      y: baseY,
      z: rz,
      ry: rand() * Math.PI * 2,
      scale: 0.72 + rand() * 0.72,
    });
  }

  const reedGeo = createReedClumpGeometry();
  const reedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const reedMesh = new THREE.InstancedMesh(reedGeo, reedMat, reedSpots.length);
  reedMesh.name = 'InstancedRiverReedClumps';
  reedMesh.castShadow = false;
  reedMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < reedSpots.length; i++) {
    const r = reedSpots[i];
    dummy.position.set(r.x, r.y, r.z);
    dummy.rotation.set(0, r.ry, 0);
    dummy.scale.setScalar(r.scale);
    dummy.updateMatrix();
    reedMesh.setMatrixAt(i, dummy.matrix);
  }
  reedMesh.instanceMatrix.needsUpdate = true;
  reedMesh.computeBoundingSphere();
  scene.add(reedMesh);
  instancedMeshCount += 1;

  // =========================================================================
  // 2. LILY PADS & SMALL WATER BLOSSOMS IN CALM INLETS
  // =========================================================================
  const lilyPositions = [];
  for (let i = 0; i < 240 && lilyPositions.length < 44; i++) {
    const t = 0.06 + rand() * 0.88;
    const pt = riverSystem.curve.getPoint(t);
    const rv = riverSystem.queryRiver(pt.x, pt.z);
    const side = rand() < 0.5 ? -1 : 1;
    const offset = side * (rv.halfWidth * (0.52 + rand() * 0.24));
    const lx = pt.x + rv.nx * offset;
    const lz = pt.z + rv.nz * offset;
    if (nearBridgeCorridor(lx, lz, 6.5)) continue;
    let tooClose = false;
    for (let k = 0; k < lilyPositions.length; k++) {
      if (Math.hypot(lx - lilyPositions[k].x, lz - lilyPositions[k].z) < 1.1) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    lilyPositions.push({
      x: lx,
      y: WATER_LEVEL + 0.045 + (lilyPositions.length % 3) * 0.006,
      z: lz,
      ry: rand() * Math.PI * 2,
      scale: 0.68 + rand() * 0.7,
      tint: [0x4f8b48, 0x5f9b4c, 0x457c45][lilyPositions.length % 3],
    });
  }

  const lilyGeo = new THREE.CircleGeometry(0.46, 9);
  lilyGeo.rotateX(-Math.PI / 2);
  const lilyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.7,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const lilyMesh = new THREE.InstancedMesh(lilyGeo, lilyMat, lilyPositions.length);
  lilyMesh.name = 'InstancedWaterLilyPads';
  lilyMesh.castShadow = false;
  lilyMesh.receiveShadow = false;
  const lilyColor = new THREE.Color();
  for (let i = 0; i < lilyPositions.length; i++) {
    const lp = lilyPositions[i];
    dummy.position.set(lp.x, lp.y, lp.z);
    dummy.rotation.set(0, lp.ry, 0);
    dummy.scale.set(lp.scale * 1.06, 1, lp.scale * 0.82);
    dummy.updateMatrix();
    lilyMesh.setMatrixAt(i, dummy.matrix);
    lilyColor.setHex(lp.tint);
    lilyMesh.setColorAt(i, lilyColor);
  }
  lilyMesh.instanceMatrix.needsUpdate = true;
  if (lilyMesh.instanceColor) lilyMesh.instanceColor.needsUpdate = true;
  lilyMesh.computeBoundingSphere();
  scene.add(lilyMesh);
  instancedMeshCount += 1;

  // Tiny pink/cream blossoms on every third lily pad
  const blossomSpots = lilyPositions.filter((_, i) => i % 3 === 0);
  const blossomGeo = new THREE.ConeGeometry(0.16, 0.15, 6, 1, true);
  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.66,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const blossomMesh = new THREE.InstancedMesh(blossomGeo, blossomMat, blossomSpots.length);
  blossomMesh.name = 'InstancedWaterBlossoms';
  const blossomColor = new THREE.Color();
  const blossomPalette = [0xf6d7df, 0xf8efe2, 0xf1b7c8];
  for (let i = 0; i < blossomSpots.length; i++) {
    const bp = blossomSpots[i];
    dummy.position.set(bp.x, bp.y + 0.11, bp.z);
    dummy.rotation.set(0, bp.ry, 0);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.12);
    dummy.updateMatrix();
    blossomMesh.setMatrixAt(i, dummy.matrix);
    blossomColor.setHex(blossomPalette[i % blossomPalette.length]);
    blossomMesh.setColorAt(i, blossomColor);
  }
  blossomMesh.instanceMatrix.needsUpdate = true;
  if (blossomMesh.instanceColor) blossomMesh.instanceColor.needsUpdate = true;
  blossomMesh.computeBoundingSphere();
  scene.add(blossomMesh);
  instancedMeshCount += 1;

  // =========================================================================
  // 3. MOORED WOODEN ROWBOATS
  // =========================================================================
  const boatSpots = [];
  const targetZs = [-138, 22, 118];
  for (let bi = 0; bi < targetZs.length; bi++) {
    let bestT = 0.2;
    let bestScore = Infinity;
    for (let s = 0; s < 600; s++) {
      const t = 0.05 + (s / 600) * 0.9;
      const pt = riverSystem.curve.getPoint(t);
      const rv = riverSystem.queryRiver(pt.x, pt.z);
      const side = bi % 2 === 0 ? 1 : -1;
      const offset = side * rv.halfWidth * 0.42;
      const bx = pt.x + rv.nx * offset;
      const bz = pt.z + rv.nz * offset;
      if (nearBridgeCorridor(bx, bz, 10.0)) continue;
      const score = Math.abs(pt.z - targetZs[bi]);
      if (score < bestScore) {
        bestScore = score;
        bestT = t;
      }
    }
    const pt = riverSystem.curve.getPoint(bestT);
    const tan = riverSystem.curve.getTangent(bestT).normalize();
    const rv = riverSystem.queryRiver(pt.x, pt.z);
    const side = bi % 2 === 0 ? 1 : -1;
    const offset = side * rv.halfWidth * 0.42;
    const bx = pt.x + rv.nx * offset;
    const bz = pt.z + rv.nz * offset;
    const yaw = Math.atan2(tan.x, tan.z) + (bi === 1 ? 0.08 : -0.06);
    boatSpots.push({ x: bx, z: bz, yaw, color: bi === 1 ? 0x9c6b47 : 0x835438 });
  }

  const hullGeo = new THREE.CapsuleGeometry(0.55, 2.35, 2, 8);
  hullGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < boatSpots.length; i++) {
    const boat = boatSpots[i];
    const y = WATER_LEVEL + 0.11;
    batcher.addGeometry('wood', hullGeo, {
      x: boat.x,
      y: y + 0.05,
      z: boat.z,
      ry: boat.yaw,
      sx: 0.92,
      sy: 0.52,
      sz: 0.92,
      color: boat.color,
    });
    // Gunwale rim, inner planks, thwarts (seats) and crossed oars
    addBoatBox(batcher, 'wood', 0.92, 0.08, 2.45, boat.x, boat.z, boat.yaw, 0, y + 0.17, 0, 0xc49365);
    addBoatBox(batcher, 'wood', 1.06, 0.11, 0.3, boat.x, boat.z, boat.yaw, 0, y + 0.25, 0.62, 0x9c6d48);
    addBoatBox(batcher, 'wood', 1.06, 0.11, 0.3, boat.x, boat.z, boat.yaw, 0, y + 0.25, -0.62, 0x9c6d48);
    addBoatBox(batcher, 'detail', 0.07, 0.055, 2.5, boat.x, boat.z, boat.yaw, 0.48, y + 0.33, 0.05, 0xd0a476, { rz: 0.13 });
    addBoatBox(batcher, 'detail', 0.07, 0.055, 2.5, boat.x, boat.z, boat.yaw, -0.5, y + 0.33, -0.05, 0xd0a476, { rz: -0.1 });
  }
  hullGeo.dispose();

  // =========================================================================
  // 4. SOFT CONTACT SHADOW BLOBS (grounding trees / willows / boulders)
  // =========================================================================
  const shadowSpots = [];
  for (let i = 0; i < treeShadowAnchors.length; i++) {
    const a = treeShadowAnchors[i];
    if (Math.hypot(a.x, a.z) < 150 && a.y < 4.0) {
      shadowSpots.push({ x: a.x, y: a.y, z: a.z, r: a.r * 1.08 });
    }
  }
  for (let i = 0; i < boulderPositions.length; i++) {
    const b = boulderPositions[i];
    if (Math.hypot(b.x, b.z) < 150 && b.y < 4.0) {
      shadowSpots.push({ x: b.x, y: b.y, z: b.z, r: b.r * 1.25 });
    }
  }

  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: COMMON + /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: FRAG + /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        float dWave = length(vWorldPos.xz - uWaveOrigin.xz);
        if (uWave < uWaveMax - 0.5 && dWave > uWave) discard;
        vec2 c = vUv - 0.5;
        float d = length(c * vec2(1.0, 1.16)) * 2.0;
        float alpha = smoothstep(1.0, 0.12, d) * 0.3;
        if (alpha <= 0.004) discard;
        vec3 col = vec3(0.035, 0.065, 0.09);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const shadowMesh = new THREE.InstancedMesh(shadowGeo, shadowMat, shadowSpots.length);
  shadowMesh.name = 'InstancedContactShadows';
  shadowMesh.renderOrder = 1;
  shadowMesh.frustumCulled = false;
  for (let i = 0; i < shadowSpots.length; i++) {
    const s = shadowSpots[i];
    dummy.position.set(s.x, s.y + 0.045, s.z);
    dummy.rotation.set(0, (i * 1.37) % Math.PI, 0);
    dummy.scale.set(s.r * 2.3, 1, s.r * 2.05);
    dummy.updateMatrix();
    shadowMesh.setMatrixAt(i, dummy.matrix);
  }
  shadowMesh.instanceMatrix.needsUpdate = true;
  shadowMesh.computeBoundingSphere();
  scene.add(shadowMesh);
  instancedMeshCount += 1;

  return {
    reedCount: reedSpots.length,
    lilyPadCount: lilyPositions.length,
    rowboatCount: boatSpots.length,
    contactShadowCount: shadowSpots.length,
    instancedMeshCount,
  };
}
