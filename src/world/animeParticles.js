import * as THREE from 'three';
import { ANIME_PALETTE } from '../config/constants.js';
import { ANIME_UNIFORMS, COMMON, hexToLinearVec3 } from '../systems/animeAir.js';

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
 * Builds GPU-only analytic particle systems (zero per-frame CPU updates, 100% deterministic for ?t=8):
 * 1. 180 Four-point Magic Sparkles with exact drag & gravity formula:
 *      drag = 1.3, g = -5.5
 *      decay = exp(-drag * age), q = (1.0 - decay) / drag
 *      p = aFrom.xyz + aGo.xyz * q + vec3(0.0, g * (age - q) / drag, 0.0)
 *    Distributed around Central Plaza Fountain, Umbrella Market, and riverside promenades.
 * 2. 80 Drifting Golden/Green Leaves from anime cluster tree canopies (exact analytic drag/gravity + sway).
 * 3. Soft selective lamp halo sprites (active only at sunset/night, zero multi-pass bloom cost).
 */
export function buildAnimeParticles(
  scene,
  {
    goldenTreePositions = [],
    plazaCenter = [0, 1.8, 0],
    lampPositions = [],
  }
) {
  const rand = mulberry32(551199);

  // =========================================================================
  // 1. 180 ANALYTIC 4-POINT SPARKLES WITH SOFT HALO (drag=1.3, g=-5.5)
  // =========================================================================
  const sparkleCount = 180;
  const sFrom = new Float32Array(sparkleCount * 4);
  const sGo = new Float32Array(sparkleCount * 4);
  const sPos = new Float32Array(sparkleCount * 3);

  const sparkleClusters = [
    { x: plazaCenter[0], y: plazaCenter[1] + 0.6, z: plazaCenter[2], count: 80, spread: 4.5 },
    { x: -24.0, y: 1.6, z: 18.0, count: 50, spread: 5.5 },   // Umbrella Market
    { x: -46.0, y: 1.8, z: -4.0, count: 25, spread: 4.8 },   // Central Bridge Promenade
    { x: -74.0, y: 1.8, z: 54.0, count: 25, spread: 4.8 },   // South Bridge Riverside
  ];

  let sIdx = 0;
  for (const cl of sparkleClusters) {
    for (let i = 0; i < cl.count && sIdx < sparkleCount; i++, sIdx++) {
      const a = rand() * Math.PI * 2;
      const rOff = Math.sqrt(rand()) * cl.spread;
      const ox = cl.x + Math.cos(a) * rOff;
      const oy = cl.y + rand() * 1.4;
      const oz = cl.z + Math.sin(a) * rOff;

      const burstA = rand() * Math.PI * 2;
      const outSpeed = 1.0 + rand() * 5.2;
      const upSpeed = 2.0 + rand() * 4.8;

      sFrom[sIdx * 4] = ox;
      sFrom[sIdx * 4 + 1] = oy;
      sFrom[sIdx * 4 + 2] = oz;
      sFrom[sIdx * 4 + 3] = rand() * 3.0; // phase offset in [0, 3s] cycle

      sGo[sIdx * 4] = Math.cos(burstA) * outSpeed;
      sGo[sIdx * 4 + 1] = upSpeed;
      sGo[sIdx * 4 + 2] = Math.sin(burstA) * outSpeed;
      sGo[sIdx * 4 + 3] = 1.1 + rand() * 1.45; // life in [1.1, 2.55s]

      sPos[sIdx * 3] = ox;
      sPos[sIdx * 3 + 1] = oy;
      sPos[sIdx * 3 + 2] = oz;
    }
  }

  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sparkleGeo.setAttribute('aFrom', new THREE.BufferAttribute(sFrom, 4));
  sparkleGeo.setAttribute('aGo', new THREE.BufferAttribute(sGo, 4));
  sparkleGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(-25, 4, 15), 115);

  const sparkleMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: COMMON + /* glsl */ `
      attribute vec4 aFrom;
      attribute vec4 aGo;
      varying float vFade;
      varying vec3 vWorldPos;

      void main() {
        float age = mod(uTime - aFrom.w, 3.0);
        float life = aGo.w;
        float drag = 1.3;
        float g = -5.5;
        float decay = exp(-drag * age);
        float q = (1.0 - decay) / drag;

        vec3 p = aFrom.xyz + aGo.xyz * q;
        p.y += g * (age - q) / drag;
        p.y = max(0.35, p.y);

        vWorldPos = p;
        vFade = step(age, life) * (1.0 - age / life) * smoothstep(0.0, 0.12, age);

        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(240.0 / max(1.0, -mv.z), 3.0, 26.0);
      }
    `,
    fragmentShader: COMMON + /* glsl */ `
      varying float vFade;
      varying vec3 vWorldPos;

      void main() {
        float dWave = length(vWorldPos.xz - uWaveOrigin.xz);
        if (uWave < uWaveMax - 0.5 && dWave > uWave) discard;
        if (vFade <= 0.005) discard;

        vec2 c = abs(gl_PointCoord - 0.5);
        // Crisp 4-point anime sparkle core + soft selective halo (anti-blowout calibrated)
        float star = smoothstep(0.022, 0.0, c.x * c.y) * smoothstep(0.5, 0.0, c.x + c.y);
        float halo = smoothstep(0.48, 0.0, length(c)) * 0.28;
        float shape = (star + halo) * vFade;
        if (shape <= 0.004) discard;

        vec3 col = mix(vec3(0.76, 0.96, 0.38), vec3(1.0, 0.90, 0.55), 0.35 + uNightFactor * 0.55);
        gl_FragColor = vec4(col * shape * 0.78, shape * 0.85);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const sparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
  sparklePoints.name = 'AnalyticAnimeSparkles';
  sparklePoints.frustumCulled = false;
  scene.add(sparklePoints);

  // =========================================================================
  // 2. 80 ANALYTIC DRIFTING AUTUMN & GREEN LEAVES (GPU-only, ?t= deterministic)
  // =========================================================================
  const leafCount = 80;
  const lFrom = new Float32Array(leafCount * 4);
  const lGo = new Float32Array(leafCount * 4);
  const lPos = new Float32Array(leafCount * 3);
  const lTint = new Float32Array(leafCount * 3);

  const fallbackAnchors = [
    { x: -22, y: 0, z: 29.5, scale: 0.8 },
    { x: -38, y: 0, z: -18.5, scale: 0.85 },
    { x: 28, y: 0, z: 102, scale: 0.85 },
    { x: 40, y: 0, z: -34, scale: 0.8 },
  ];
  const leafSources = goldenTreePositions.length > 0 ? goldenTreePositions : fallbackAnchors;
  const cGold = new THREE.Color(ANIME_PALETTE.LEAF_GOLD_BRIGHT);
  const cGreen = new THREE.Color(ANIME_PALETTE.LEAF_GREEN_BRIGHT);

  for (let i = 0; i < leafCount; i++) {
    const src = leafSources[i % leafSources.length];
    const ang = rand() * Math.PI * 2;
    const rad = 0.6 + rand() * 2.4 * (src.scale || 1);
    const ox = src.x + Math.cos(ang) * rad;
    const oy = src.y + (4.2 + rand() * 2.6) * (src.scale || 1);
    const oz = src.z + Math.sin(ang) * rad;

    lFrom[i * 4] = ox;
    lFrom[i * 4 + 1] = oy;
    lFrom[i * 4 + 2] = oz;
    lFrom[i * 4 + 3] = rand() * 6.0; // phase in 6s cycle

    // Gentle wind drift vector + life
    lGo[i * 4] = 1.6 + rand() * 2.6;
    lGo[i * 4 + 1] = 0.5 + rand() * 1.1;
    lGo[i * 4 + 2] = (rand() - 0.5) * 2.4;
    lGo[i * 4 + 3] = 3.8 + rand() * 2.0;

    lPos[i * 3] = ox;
    lPos[i * 3 + 1] = oy;
    lPos[i * 3 + 2] = oz;

    const cPick = i % 4 === 0 ? cGreen : cGold;
    cPick.toArray(lTint, i * 3);
  }

  const leafPartGeo = new THREE.BufferGeometry();
  leafPartGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3));
  leafPartGeo.setAttribute('aFrom', new THREE.BufferAttribute(lFrom, 4));
  leafPartGeo.setAttribute('aGo', new THREE.BufferAttribute(lGo, 4));
  leafPartGeo.setAttribute('aLeafColor', new THREE.BufferAttribute(lTint, 3));
  leafPartGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 0), 175);

  const leafPartMat = new THREE.ShaderMaterial({
    uniforms: ANIME_UNIFORMS,
    transparent: true,
    depthWrite: false,
    vertexShader: COMMON + /* glsl */ `
      attribute vec4 aFrom;
      attribute vec4 aGo;
      attribute vec3 aLeafColor;
      varying float vFade;
      varying float vSpin;
      varying vec3 vColor;
      varying vec3 vWorldPos;

      void main() {
        float age = mod(uTime - aFrom.w, 6.0);
        float life = aGo.w;
        float drag = 1.3;
        float g = -1.25;
        float decay = exp(-drag * age);
        float q = (1.0 - decay) / drag;

        vec3 p = aFrom.xyz + aGo.xyz * q;
        p.y += g * (age - q) / drag;
        // Sinusoidal leaf flutter as it glides down
        p.x += sin(age * 2.8 + aFrom.w * 3.0) * 0.65;
        p.z += cos(age * 2.2 + aFrom.w * 2.0) * 0.55;
        p.y = max(0.18, p.y);

        vWorldPos = p;
        vColor = aLeafColor;
        vSpin = age * 3.2 + aFrom.w * 5.0;
        vFade = step(age, life) * smoothstep(0.0, 0.35, age) * (1.0 - smoothstep(life * 0.72, life, age));

        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(210.0 / max(1.0, -mv.z), 3.0, 16.0);
      }
    `,
    fragmentShader: COMMON + /* glsl */ `
      varying float vFade;
      varying float vSpin;
      varying vec3 vColor;
      varying vec3 vWorldPos;

      void main() {
        float dWave = length(vWorldPos.xz - uWaveOrigin.xz);
        if (uWave < uWaveMax - 0.5 && dWave > uWave) discard;
        if (vFade <= 0.01) discard;

        vec2 p = gl_PointCoord - 0.5;
        float cs = cos(vSpin);
        float sn = sin(vSpin);
        vec2 r = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);

        // Pointed leaf diamond/ellipse shape
        float leafMask = smoothstep(0.38, 0.24, length(vec2(r.x * 1.55, r.y * 0.92)));
        if (leafMask <= 0.02) discard;

        vec3 lit = sunlit(vColor, 0.78);
        gl_FragColor = vec4(lit, leafMask * vFade * 0.92);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const leafPoints = new THREE.Points(leafPartGeo, leafPartMat);
  leafPoints.name = 'AnalyticDriftingLeaves';
  leafPoints.frustumCulled = false;
  scene.add(leafPoints);

  // =========================================================================
  // 3. SOFT NIGHT STREET LAMP HALOS (zero daytime cost, soft selective glow)
  // =========================================================================
  let lampHaloPoints = null;
  if (lampPositions.length > 0) {
    const hPos = new Float32Array(lampPositions.length * 3);
    for (let i = 0; i < lampPositions.length; i++) {
      hPos[i * 3] = lampPositions[i][0];
      hPos[i * 3 + 1] = lampPositions[i][1] + 4.15;
      hPos[i * 3 + 2] = lampPositions[i][2];
    }
    const haloGeo = new THREE.BufferGeometry();
    haloGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    haloGeo.computeBoundingSphere();

    const haloMat = new THREE.ShaderMaterial({
      uniforms: ANIME_UNIFORMS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: COMMON + /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vec4 mv = viewMatrix * wp;
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(520.0 / max(1.0, -mv.z), 6.0, 44.0);
        }
      `,
      fragmentShader: COMMON + /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          float dWave = length(vWorldPos.xz - uWaveOrigin.xz);
          if (uWave < uWaveMax - 0.5 && dWave > uWave) discard;
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float glow = pow(max(0.0, 1.0 - d), 2.4) * uNightFactor * 0.55;
          if (glow <= 0.004) discard;
          vec3 col = ${hexToLinearVec3(0xffcf7a)};
          gl_FragColor = vec4(col * glow, glow);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    lampHaloPoints = new THREE.Points(haloGeo, haloMat);
    lampHaloPoints.name = 'SoftLampGlowHalos';
    lampHaloPoints.visible = false;
    scene.add(lampHaloPoints);
  }

  return {
    analyticParticleCount: sparkleCount + leafCount,
    softGlowEnabled: true,
    update() {
      if (lampHaloPoints) {
        lampHaloPoints.visible = ANIME_UNIFORMS.uNightFactor.value > 0.05;
      }
    },
  };
}
