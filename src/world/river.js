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
      uNightFactor: ANIME_UNIFORMS.uNightFactor,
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
          float wave = sin(uv.y * 5.2 - uTime * 1.45 + uv.x * 4.0) * 0.05
                     + cos(uv.y * 9.0 + uTime * 1.1 - uv.x * 6.5) * 0.032
                     + sin((position.x + position.z) * 0.32 + uTime * 0.8) * 0.022;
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
        uniform float uNightFactor;

        varying vec2 vUv;
        varying vec3 vWorldPos;

        float waterHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float waterNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(waterHash(i), waterHash(i + vec2(1.0, 0.0)), f.x),
            mix(waterHash(i + vec2(0.0, 1.0)), waterHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          float dWave = length(vWorldPos.xz - uWaveOrigin.xz);
          if (uWave < uWaveMax - 0.5 && dWave > uWave) discard;

          // Layered manga-water flow: long ribbons + broken glints + fine sparkle noise
          float flowT = uTime;
          float longBand = sin(vUv.y * 9.0 - flowT * 1.15 + sin(vUv.x * 7.0 + flowT * 0.25) * 1.3);
          float crossBand = sin(vUv.y * 21.0 - flowT * 1.65 + vUv.x * 15.0);
          float streakA = waterNoise(vec2(vUv.x * 13.0, vUv.y * 2.6 - flowT * 0.42));
          float streakB = waterNoise(vec2(vUv.x * 29.0 + 3.0, vUv.y * 5.2 - flowT * 0.7));
          float w1 = longBand * 0.55 + crossBand * 0.35 + (streakA - 0.5) * 1.4;
          float w2 = crossBand * 0.5 + (streakB - 0.5) * 1.6;
          float w3 = waterNoise(vWorldPos.xz * 0.33 + vec2(flowT * 0.2, -flowT * 0.16));

          vec3 normal = normalize(vec3(
            w1 * 0.085 + w2 * 0.045,
            1.0,
            w2 * 0.075 + (w1 - 0.1) * 0.03
          ));

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float ndotv = clamp(dot(normal, viewDir), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 3.0) * 0.62 + 0.06;

          // Painted river palette: cool deep centre, turquoise shallow glints, dark mossy banks
          float centerMix = smoothstep(0.25, 0.8, 0.5 + 0.5 * longBand + (streakA - 0.5) * 0.35);
          vec3 baseWater = mix(uDeepColor * 0.92, uShallowColor * 1.12, centerMix * 0.58);
          baseWater = mix(baseWater, vec3(0.32, 0.63, 0.64), smoothstep(0.62, 0.9, streakA) * 0.28);
          baseWater *= mix(1.0, 0.42, uNightFactor);

          float bankEdge = abs(vUv.x * 2.0 - 1.0);
          float bankShade = smoothstep(0.58, 0.98, bankEdge);
          baseWater = mix(baseWater, uBankShadowColor, bankShade * 0.68);

          // Sky reflection + warm town glow near the centre channel
          vec3 skyRefl = mix(uSkyColor * 0.92, uSunColor * 0.92, 0.22);
          vec3 color = mix(baseWater, skyRefl, clamp(fresnel, 0.0, 0.85));

          // Broad painterly light ribbons on the water surface
          float ribbon = smoothstep(0.58, 0.86, streakA) * smoothstep(0.35, 0.78, streakB);
          color = mix(color, color + uSunColor * 0.16, ribbon * 0.55 * (1.0 - uNightFactor * 0.7));

          // Crisp sun sparkles
          vec3 halfVec = normalize(uSunDir + viewDir);
          float spec = pow(max(dot(normal, halfVec), 0.0), 96.0);
          float sparkle = smoothstep(0.76, 0.94, streakB) * smoothstep(0.62, 0.9, crossBand * 0.5 + 0.5);
          color += uSunColor * (spec * 0.95 + sparkle * 0.13) * (1.0 - uNightFactor * 0.8);

          // Animated shore foam + wet edge shade
          float edgeNoise = waterNoise(vec2(vUv.x * 6.0, vUv.y * 3.2 - flowT * 0.6));
          float shoreFoam = smoothstep(0.88, 0.995, bankEdge + (edgeNoise - 0.5) * 0.075)
                          * (0.55 + 0.45 * sin(vUv.y * 4.0 - flowT * 1.8 + edgeNoise * 3.0));
          color = mix(color, vec3(0.84, 0.93, 0.9), shoreFoam * 0.42 * (1.0 - bankShade * 0.2));
          color *= 1.0 - smoothstep(0.93, 1.0, bankEdge) * 0.16;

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
