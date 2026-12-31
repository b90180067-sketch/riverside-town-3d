import * as THREE from 'three';
import { PALETTE, WATER_LEVEL } from '../config/constants.js';
import { RIVER_CONTROL_POINTS, getRiverHalfWidth } from '../config/layoutData.js';
import { ANIME_UNIFORMS } from '../systems/animeAir.js';

/**
 * Builds the S-curve river spline, fast spatial query helper,
 * animated Fresnel/ripple ShaderMaterial water surface, and town stone quay walls.
 */
export function createRiverSystem() {
  const controlVecs = RIVER_CONTROL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(controlVecs, false, 'centripetal', 0.5);

  const SAMPLE_COUNT = 260;
  const samples = [];
  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    const t = i / SAMPLE_COUNT;
    const pt = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    // Normal pointing toward East bank (+X when tangent points South +Z)
    const nx = tan.z;
    const nz = -tan.x;
    const nLen = Math.hypot(nx, nz) || 1;
    samples.push({
      t,
      x: pt.x,
      z: pt.z,
      tx: tan.x,
      tz: tan.z,
      nx: nx / nLen,
      nz: nz / nLen,
      halfWidth: getRiverHalfWidth(t),
    });
  }

  /**
   * Fast spatial query from any (x, z) to the river centerline.
   * Returns distance, signed lateral distance (+ = East bank, - = West bank),
   * halfWidth at closest point, and tangent/normal vectors.
   */
  function queryRiver(x, z, out = null) {
    let bestIdx = 0;
    let bestDistSq = Infinity;
    // Coarse pass (step 4)
    for (let i = 0; i <= SAMPLE_COUNT; i += 4) {
      const s = samples[i];
      const dx = x - s.x;
      const dz = z - s.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    // Fine local refinement
    const start = Math.max(0, bestIdx - 4);
    const end = Math.min(SAMPLE_COUNT, bestIdx + 4);
    for (let i = start; i <= end; i++) {
      const s = samples[i];
      const dx = x - s.x;
      const dz = z - s.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }

    // Sub-segment projection for smoothness (unrolled: zero per-call array allocation)
    const s0 = samples[bestIdx];
    const sNext = samples[Math.min(SAMPLE_COUNT, bestIdx + 1)];
    const sPrev = samples[Math.max(0, bestIdx - 1)];

    let closestX = s0.x;
    let closestZ = s0.z;
    let t = s0.t;
    let halfWidth = s0.halfWidth;
    let tx = s0.tx;
    let tz = s0.tz;
    let nx = s0.nx;
    let nz = s0.nz;

    for (let k = 0; k < 2; k++) {
      const s1 = k === 0 ? sNext : sPrev;
      if (s1 === s0) continue;
      const segX = s1.x - s0.x;
      const segZ = s1.z - s0.z;
      const segLenSq = segX * segX + segZ * segZ;
      if (segLenSq < 1e-6) continue;
      const proj = Math.max(0, Math.min(1, ((x - s0.x) * segX + (z - s0.z) * segZ) / segLenSq));
      const px = s0.x + segX * proj;
      const pz = s0.z + segZ * proj;
      const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        closestX = px;
        closestZ = pz;
        t = s0.t + (s1.t - s0.t) * proj;
        halfWidth = s0.halfWidth + (s1.halfWidth - s0.halfWidth) * proj;
        tx = s0.tx + (s1.tx - s0.tx) * proj;
        tz = s0.tz + (s1.tz - s0.tz) * proj;
        const tLen = Math.hypot(tx, tz) || 1;
        tx /= tLen;
        tz /= tLen;
        nx = tz;
        nz = -tx;
      }
    }

    const dx = x - closestX;
    const dz = z - closestZ;
    const dist = Math.sqrt(bestDistSq);
    const signedDist = dx * nx + dz * nz;

    if (out) {
      out.dist = dist;
      out.signedDist = signedDist;
      out.t = t;
      out.halfWidth = halfWidth;
      out.bankDist = dist - halfWidth;
      out.closestX = closestX;
      out.closestZ = closestZ;
      out.tx = tx;
      out.tz = tz;
      out.nx = nx;
      out.nz = nz;
      return out;
    }

    return {
      dist,
      signedDist,
      t,
      halfWidth,
      bankDist: dist - halfWidth,
      closestX,
      closestZ,
      tx,
      tz,
      nx,
      nz,
    };
  }

  function buildRiverVisuals(scene, batcher) {
    // 1. Water Ribbon Geometry along S-curve (180 length segs x 8 width segs)
    const lengthSegs = 180;
    const widthSegs = 8;
    const vertCount = (lengthSegs + 1) * (widthSegs + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    for (let i = 0; i <= lengthSegs; i++) {
      const t = i / lengthSegs;
      const pt = curve.getPoint(t);
      const tan = curve.getTangent(t).normalize();
      const nx = tan.z;
      const nz = -tan.x;
      const nLen = Math.hypot(nx, nz) || 1;
      const ux = nx / nLen;
      const uz = nz / nLen;
      // Slightly wider than carved bank so water never leaves dry gaps against quay walls
      const hw = getRiverHalfWidth(t) + 1.8;

      for (let j = 0; j <= widthSegs; j++) {
        const v = j / widthSegs; // 0 = west bank, 1 = east bank
        const offset = (v * 2 - 1) * hw;
        const idx = i * (widthSegs + 1) + j;
        positions[idx * 3] = pt.x + ux * offset;
        positions[idx * 3 + 1] = WATER_LEVEL;
        positions[idx * 3 + 2] = pt.z + uz * offset;
        uvs[idx * 2] = v;
        uvs[idx * 2 + 1] = t * 18.0;
      }
    }

    for (let i = 0; i < lengthSegs; i++) {
      for (let j = 0; j < widthSegs; j++) {
        const a = i * (widthSegs + 1) + j;
        const b = a + 1;
        const c = a + (widthSegs + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const waterGeo = new THREE.BufferGeometry();
    waterGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    waterGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    waterGeo.setIndex(indices);
    waterGeo.computeVertexNormals();

    const waterUniforms = {
      uTime: { value: 0 },
      uWave: ANIME_UNIFORMS.uWave,
      uWaveMax: ANIME_UNIFORMS.uWaveMax,
      uWaveOrigin: ANIME_UNIFORMS.uWaveOrigin,
      uWaveGlowColor: ANIME_UNIFORMS.uWaveGlowColor,
      uSunDir: { value: new THREE.Vector3(-0.85, 0.42, 0.25).normalize() },
      uSunColor: { value: new THREE.Color(0xffe1b0) },
      uSkyColor: { value: new THREE.Color(0x95bddc) },
      uDeepColor: { value: new THREE.Color(PALETTE.RIVER_DEEP) },
      uShallowColor: { value: new THREE.Color(PALETTE.RIVER_SHALLOW) },
      uBankShadowColor: { value: new THREE.Color(0x283520) },
      uFogColor: { value: new THREE.Color(0xd9d7ce) },
      uFogDensity: { value: 0.00145 },
    };

    const waterMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave = sin(uv.y * 5.2 - uTime * 1.45 + uv.x * 4.0) * 0.045
                     + cos(uv.y * 9.0 + uTime * 1.1 - uv.x * 6.5) * 0.028;
          pos.y += wave;
          vec4 worldPos = modelMatrix * vec4(pos, 1.0);
          vWorldPos = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uWave;
        uniform float uWaveMax;
        uniform vec3 uWaveOrigin;
        uniform vec3 uWaveGlowColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyColor;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uBankShadowColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;

        varying vec2 vUv;
        varying vec3 vWorldPos;

        void main() {
          float dWave = length(vWorldPos.xz - uWaveOrigin.xz);
          if (uWave < uWaveMax - 0.5 && dWave > uWave) discard;

          // Animated dual-layer water ripples
          float w1 = sin(vUv.y * 14.0 - uTime * 1.9 + sin(vUv.x * 8.0) * 1.4);
          float w2 = cos(vUv.y * 23.0 - uTime * 2.4 - vUv.x * 13.0);
          float w3 = sin((vWorldPos.x * 0.25 + vWorldPos.z * 0.18) + uTime * 1.2);
          vec3 normal = normalize(vec3(
            (w1 * 0.065 + w2 * 0.045),
            1.0,
            (w2 * 0.055 + w3 * 0.04)
          ));

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float ndotv = clamp(dot(normal, viewDir), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 3.0) * 0.62 + 0.08;

          // Mossy river tint darker near stone/willow banks, lighter in center channel
          float bankEdge = abs(vUv.x * 2.0 - 1.0);
          float bankShade = smoothstep(0.62, 0.98, bankEdge);
          vec3 baseWater = mix(uShallowColor, uDeepColor, 0.55 + 0.25 * w3);
          baseWater = mix(baseWater, uBankShadowColor, bankShade * 0.68);

          // Sky reflection + subtle warm pastel town bounce
          vec3 skyRefl = mix(uSkyColor, uSunColor * 0.85, 0.18);
          vec3 color = mix(baseWater, skyRefl, fresnel);

          // Sun specular sparkle
          vec3 halfVec = normalize(uSunDir + viewDir);
          float spec = pow(max(dot(normal, halfVec), 0.0), 72.0);
          color += uSunColor * spec * 0.72;

          // Subtle foam/shimmer along edges
          float rippleLine = smoothstep(0.84, 0.98, bankEdge) * (0.5 + 0.5 * w1);
          color += vec3(0.14, 0.16, 0.14) * rippleLine * 0.35;

          // Exponential squared fog matching scene FogExp2
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
          color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

          float waveEdge = smoothstep(4.5, 0.0, uWave - dWave) * step(uWave, uWaveMax - 0.5);
          color += uWaveGlowColor * waveEdge;

          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.name = 'SCurveRiverWater';
    waterMesh.receiveShadow = false;
    waterMesh.castShadow = false;
    scene.add(waterMesh);

    // 2. Town Stone Quay Walls & Promenade Coping along z in [-116, 78]
    const quaySteps = 68;
    for (let i = 0; i < quaySteps; i++) {
      const t0 = 0.19 + (i / quaySteps) * 0.53; // covers z ~ -116 to +78
      const t1 = 0.19 + ((i + 1) / quaySteps) * 0.53;
      const tm = (t0 + t1) * 0.5;
      const p0 = curve.getPoint(t0);
      const p1 = curve.getPoint(t1);
      const pm = curve.getPoint(tm);
      if (pm.z < -118 || pm.z > 82) continue;

      const segDx = p1.x - p0.x;
      const segDz = p1.z - p0.z;
      const segLen = Math.hypot(segDx, segDz) + 0.35;
      const yaw = Math.atan2(segDx, segDz);
      const tanX = segDx / (segLen - 0.35 || 1);
      const tanZ = segDz / (segLen - 0.35 || 1);
      const nx = tanZ;
      const nz = -tanX;
      const hw = getRiverHalfWidth(tm);

      for (const side of [-1, 1]) {
        const wallDist = hw + 0.55;
        const wx = pm.x + nx * side * wallDist;
        const wz = pm.z + nz * side * wallDist;

        // Vertical/battered stone retaining wall from y=-4.5 to y=0.15
        batcher.addBox('stone', 1.2, 4.65, segLen, {
          x: wx,
          y: -2.175,
          z: wz,
          ry: yaw,
          color: PALETTE.BRIDGE_STONE_DARK,
        });

        // Bright limestone quay coping cap along top edge
        batcher.addBox('stone', 1.45, 0.24, segLen, {
          x: wx + nx * side * 0.1,
          y: 0.14,
          z: wz + nz * side * 0.1,
          ry: yaw,
          color: PALETTE.PLAZA_STONE,
        });
      }
    }

    return {
      waterMesh,
      waterUniforms,
      update(elapsed) {
        waterUniforms.uTime.value = elapsed;
      },
    };
  }

  return {
    curve,
    samples,
    queryRiver,
    buildRiverVisuals,
  };
}
