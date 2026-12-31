import * as THREE from 'three';
import {
  DEFAULT_TIME_OF_DAY,
  LIGHTING_PRESETS,
  hourToLightingPreset,
} from '../config/constants.js';
import { ANIME_UNIFORMS, COMMON } from './animeAir.js';

const KEYFRAMES = [
  {
    hour: 6.0,
    azDeg: 82,
    elDeg: 7,
    sunColor: 0xffb17a,
    sunIntensity: 1.1,
    hemiSky: 0x7b98bf,
    hemiGround: 0x5c5147,
    hemiIntensity: 0.65,
    skyTop: 0x3b5984,
    skyMid: 0x7fa2c6,
    skyHorizon: 0xf0bd93,
    fogColor: 0xd1bba8,
    fogDensity: 0.0016,
    exposure: 0.96,
    shade: [0.22, 0.27, 0.48],
    sunTint: [1.14, 0.92, 0.78],
    cloudColor: [0.96, 0.86, 0.78],
    sunHalo: [1.02, 0.88, 0.72],
  },
  {
    hour: 8.5,
    azDeg: 105,
    elDeg: 32,
    sunColor: 0xfff3da,
    sunIntensity: 2.25,
    hemiSky: 0x9ec8ea,
    hemiGround: 0x7f7563,
    hemiIntensity: 0.92,
    skyTop: 0x2665b8,
    skyMid: 0x5ea5e0,
    skyHorizon: 0xd4e8f4,
    fogColor: 0xd4e6f2,
    fogDensity: 0.0012,
    exposure: 1.02,
    shade: [0.22, 0.34, 0.58],
    sunTint: [1.12, 1.08, 0.96],
    cloudColor: [0.95, 0.97, 1.00],
    sunHalo: [1.02, 0.99, 0.88],
  },
  {
    hour: 13.0,
    azDeg: 185,
    elDeg: 58,
    sunColor: 0xfff8ea,
    sunIntensity: 2.55,
    hemiSky: 0xaad0ee,
    hemiGround: 0x8b7e6b,
    hemiIntensity: 1.0,
    skyTop: 0x2060b8,
    skyMid: 0x58a4e2,
    skyHorizon: 0xd6e8f4,
    fogColor: 0xd8e4ee,
    fogDensity: 0.00112,
    exposure: 1.03,
    shade: [0.22, 0.34, 0.56],
    sunTint: [1.14, 1.08, 0.94],
    cloudColor: [0.96, 0.97, 1.00],
    sunHalo: [1.02, 0.99, 0.88],
  },
  {
    hour: 16.4,
    azDeg: 258,
    elDeg: 24,
    sunColor: 0xffe1b0,
    sunIntensity: 2.55,
    hemiSky: 0xb9d6ec,
    hemiGround: 0x8d7c68,
    hemiIntensity: 0.95,
    skyTop: 0x2c6eb8,
    skyMid: 0x6ea8dc,
    skyHorizon: 0xd9e4ec,
    fogColor: 0xd9d7ce,
    fogDensity: 0.00142,
    exposure: 1.02,
    shade: [0.24, 0.33, 0.54],
    sunTint: [1.16, 1.06, 0.88],
    cloudColor: [0.97, 0.95, 0.93],
    sunHalo: [1.02, 0.97, 0.84],
  },
  {
    hour: 19.3,
    azDeg: 284,
    elDeg: 5.5,
    sunColor: 0xff8e53,
    sunIntensity: 1.18,
    hemiSky: 0x6f759c,
    hemiGround: 0x5c473e,
    hemiIntensity: 0.62,
    skyTop: 0x242e56,
    skyMid: 0x6c5678,
    skyHorizon: 0xef9464,
    fogColor: 0xb88b7b,
    fogDensity: 0.00175,
    exposure: 0.95,
    shade: [0.22, 0.21, 0.42],
    sunTint: [1.22, 0.72, 0.52],
    cloudColor: [0.96, 0.72, 0.58],
    sunHalo: [1.04, 0.68, 0.45],
  },
  {
    hour: 20.5,
    azDeg: 312,
    elDeg: 32,
    sunColor: 0xa8c1ee,
    sunIntensity: 1.15,
    hemiSky: 0x5f7fb8,
    hemiGround: 0x343b4e,
    hemiIntensity: 0.86,
    skyTop: 0x0c1631,
    skyMid: 0x1c3055,
    skyHorizon: 0x354b70,
    fogColor: 0x23334d,
    fogDensity: 0.00165,
    exposure: 1.0,
    shade: [0.2, 0.27, 0.46],
    sunTint: [0.56, 0.66, 0.9],
    cloudColor: [0.31, 0.38, 0.55],
    sunHalo: [0.42, 0.5, 0.72],
  },
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Creates Sun DirectionalLight (single shadow caster), HemisphereLight, Sky Dome Shader,
 * FogExp2, and 4 strategic evening PointLights + emissive street/window/car light controls.
 */
export function createLightingSystem(scene, renderer, { dynamicMaterials, riverVisuals, onClockUpdate }) {
  // Single Shadow-Casting Sun DirectionalLight (SPEC Section 6: 2048x2048, frustum [-165, 165])
  const sunLight = new THREE.DirectionalLight(0xffe1b0, 2.6);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 520;
  sunLight.shadow.camera.left = -165;
  sunLight.shadow.camera.right = 165;
  sunLight.shadow.camera.top = 165;
  sunLight.shadow.camera.bottom = -165;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.04;
  sunLight.target.position.set(0, 0, 0);
  scene.add(sunLight, sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0xb9d6ec, 0x8d7c68, 0.95);
  scene.add(hemiLight);

  const fog = new THREE.FogExp2(0xd9d7ce, 0.00145);
  scene.fog = fog;

  // Procedural Anime Atmospheric Sky Dome with Exponential Gradient, Horizon Mist,
  // Sun Halo/Disc & 3-Frequency Drifting FBM Cumulus Clouds (SPEC Section 12.1)
  const skyUniforms = {
    uTime: ANIME_UNIFORMS.uTime,
    uWave: ANIME_UNIFORMS.uWave,
    uWaveMax: ANIME_UNIFORMS.uWaveMax,
    uSun: ANIME_UNIFORMS.uSun,
    uNightFactor: ANIME_UNIFORMS.uNightFactor,
    uTopColor: { value: new THREE.Color(0x2c6eb8) },
    uMidColor: { value: new THREE.Color(0x6ea8dc) },
    uHorizonColor: { value: new THREE.Color(0xd9e4ec) },
    uSunHaloColor: { value: new THREE.Color(1.02, 0.97, 0.84) },
    uCloudColor: { value: new THREE.Color(0.97, 0.95, 0.93) },
    uSunStrength: { value: 1.0 },
  };

  const skyGeo = new THREE.SphereGeometry(960, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: COMMON + /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunHaloColor;
      uniform vec3 uCloudColor;
      uniform float uSunStrength;
      varying vec3 vDir;

      void main() {
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        float toward = max(dot(d, normalize(uSun)), 0.0);

        // Anime exponential sky gradient + horizon mist (video-specs.md)
        vec3 c = mix(uTopColor, uMidColor, exp(-up * 2.8));
        c = mix(c, uHorizonColor, exp(-up * 5.2) * 0.92);
        // Soft banded horizon haze painted in broad cel steps
        c = mix(c, uHorizonColor * 0.94, smoothstep(0.16, 0.03, abs(d.y - 0.06)) * 0.22);

        // Soft sun glow halo & crisp sun disc (calibrated for ACESFilmic anti-blowout)
        c = mix(c, uSunHaloColor, pow(toward, 7.0) * 0.38 * uSunStrength);
        c = mix(c, uSunHaloColor * 0.55, pow(toward, 28.0) * 0.3 * uSunStrength);
        c = mix(c, vec3(2.2, 2.0, 1.62), smoothstep(0.9993, 0.9996, toward) * uSunStrength);
        // Cool full-moon disc & soft lunar halo during night hours
        float moonDisc = smoothstep(0.9991, 0.99955, toward) * uNightFactor;
        c = mix(c, vec3(1.2, 1.28, 1.5), moonDisc);
        c += vec3(0.28, 0.36, 0.52) * pow(toward, 42.0) * uNightFactor * 0.42;

        // Star field on the night sky (twinkling, deterministic, zero textures)
        if (uNightFactor > 0.02 && d.y > 0.02) {
          float az = atan(d.z, d.x);
          float el = asin(clamp(d.y, -1.0, 1.0));
          vec2 starUv = vec2(az * 3.2, el * 6.2);
          vec2 sCell = floor(starUv * 11.0);
          vec2 sPos = fract(starUv * 11.0) - 0.5;
          float sRand = hash1(sCell + 3.0);
          float twinkle = 0.62 + 0.38 * sin(uTime * 1.8 + sRand * 43.0);
          float star = step(0.972, sRand) * smoothstep(0.16, 0.015, length(sPos)) * twinkle;
          c += vec3(0.82, 0.9, 1.0) * star * uNightFactor * smoothstep(0.02, 0.28, d.y) * 0.9;
        }

        // 3-frequency FBM drifting cumulus clouds with sunlit crests + lavender-grey undersides
        vec2 q = d.xz / (up + 0.25) * 2.2 + vec2(uTime * 0.010, uTime * 0.004);
        float nLow = noise2(q) * 0.55 + noise2(q * 2.7) * 0.30 + noise2(q * 7.0) * 0.15;
        float cumulus = smoothstep(0.53, 0.7, nLow) * smoothstep(0.015, 0.14, d.y);
        float cloudBody = smoothstep(0.48, 0.74, nLow + (noise2(q * 4.6 + 3.1) - 0.5) * 0.22);

        vec2 qHigh = d.xz / (up + 0.40) * 3.8 + vec2(uTime * 0.006, -uTime * 0.002);
        float wispy = smoothstep(0.62, 0.80, noise2(qHigh) * 0.65 + noise2(qHigh * 3.1) * 0.35)
                    * smoothstep(0.16, 0.46, d.y) * 0.26;

        float cloudAlpha = clamp(cumulus + wispy, 0.0, 0.94) * (1.0 - uNightFactor * 0.58);
        // Sun-facing crest highlight + cool cel-shaded base
        float crest = smoothstep(0.62, 0.84, nLow) * (0.45 + 0.55 * pow(toward, 1.6));
        vec3 cloudBase = mix(uCloudColor * 0.78, uCloudColor * 0.96, cloudBody);
        vec3 cloudShaded = mix(cloudBase, uCloudColor * 1.08 + uSunHaloColor * 0.06, crest);
        cloudShaded += uSunHaloColor * pow(toward, 5.0) * 0.09;
        c = mix(c, cloudShaded, cloudAlpha);

        // Synchronize sky reveal with world wave uWave
        float waveSky = smoothstep(30.0, 260.0, uWave);
        c = mix(vec3(0.012), c, waveSky);

        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.name = 'AtmosphericSkyDome';
  scene.add(skyMesh);

  // 4 Strategic Evening PointLights (off during day, active at sunset/night per SPEC 5.3 & 6)
  const nightLightCoords = [
    [0, 5.5, 0],       // Central Plaza Fountain
    [-30, 5.8, 12],    // Clock Tower & Umbrella Market
    [-54, 6.2, -8],    // Central Truss Bridge
    [-34, 5.2, -95],   // North Stone Arch Bridge
  ];
  const nightLights = nightLightCoords.map(([lx, ly, lz]) => {
    const pl = new THREE.PointLight(0xffcb78, 0, 56, 1.55);
    pl.position.set(lx, ly, lz);
    pl.visible = false;
    scene.add(pl);
    return pl;
  });

  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const sunDir = new THREE.Vector3();

  let currentHour = DEFAULT_TIME_OF_DAY;
  let roundedHour = Math.round(currentHour * 100) / 100;
  let currentPreset = hourToLightingPreset(currentHour);

  function lerpColor(hexA, hexB, t, outColor) {
    cA.setHex(hexA);
    cB.setHex(hexB);
    outColor.copy(cA).lerp(cB, t);
  }

  function setTimeOfDay(hourOrPreset) {
    let targetHour = currentHour;
    if (typeof hourOrPreset === 'string') {
      const key = hourOrPreset.toLowerCase().trim();
      if (Object.prototype.hasOwnProperty.call(LIGHTING_PRESETS, key)) {
        targetHour = LIGHTING_PRESETS[key];
      } else {
        const parsed = Number(hourOrPreset);
        if (Number.isFinite(parsed)) targetHour = parsed;
      }
    } else if (typeof hourOrPreset === 'number' && Number.isFinite(hourOrPreset)) {
      targetHour = hourOrPreset;
    }

    currentHour = Math.max(6.0, Math.min(20.5, targetHour));
    roundedHour = Math.round(currentHour * 100) / 100;
    currentPreset = hourToLightingPreset(currentHour);

    // Find bracketing keyframes
    let k0 = KEYFRAMES[0];
    let k1 = KEYFRAMES[KEYFRAMES.length - 1];
    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      if (currentHour >= KEYFRAMES[i].hour && currentHour <= KEYFRAMES[i + 1].hour) {
        k0 = KEYFRAMES[i];
        k1 = KEYFRAMES[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, k1.hour - k0.hour);
    const t = Math.max(0, Math.min(1, (currentHour - k0.hour) / span));

    const azRad = THREE.MathUtils.degToRad(lerp(k0.azDeg, k1.azDeg, t));
    const elRad = THREE.MathUtils.degToRad(lerp(k0.elDeg, k1.elDeg, t));
    const sunDist = 240;

    // Azimuth: 90 deg = East (+X), 180 deg = South (+Z), 270 deg = West (-X)
    sunDir.set(
      Math.sin(azRad) * Math.cos(elRad),
      Math.sin(elRad),
      -Math.cos(azRad) * Math.cos(elRad)
    ).normalize();

    sunLight.position.copy(sunDir).multiplyScalar(sunDist);
    lerpColor(k0.sunColor, k1.sunColor, t, sunLight.color);
    sunLight.intensity = lerp(k0.sunIntensity, k1.sunIntensity, t);

    lerpColor(k0.hemiSky, k1.hemiSky, t, hemiLight.color);
    lerpColor(k0.hemiGround, k1.hemiGround, t, hemiLight.groundColor);
    hemiLight.intensity = lerp(k0.hemiIntensity, k1.hemiIntensity, t);

    lerpColor(k0.skyTop, k1.skyTop, t, skyUniforms.uTopColor.value);
    lerpColor(k0.skyMid, k1.skyMid, t, skyUniforms.uMidColor.value);
    lerpColor(k0.skyHorizon, k1.skyHorizon, t, skyUniforms.uHorizonColor.value);
    skyUniforms.uSunStrength.value = currentHour >= 19.9 ? 0.15 : (currentHour >= 18.8 ? 0.85 : 1.0);

    // Sync shared ANIME_UNIFORMS for all cel-shaded world systems (SPEC 12.1)
    ANIME_UNIFORMS.uSun.value.copy(sunDir);
    ANIME_UNIFORMS.uShade.value.setRGB(
      lerp(k0.shade[0], k1.shade[0], t),
      lerp(k0.shade[1], k1.shade[1], t),
      lerp(k0.shade[2], k1.shade[2], t)
    );
    ANIME_UNIFORMS.uSunTint.value.setRGB(
      lerp(k0.sunTint[0], k1.sunTint[0], t),
      lerp(k0.sunTint[1], k1.sunTint[1], t),
      lerp(k0.sunTint[2], k1.sunTint[2], t)
    );
    skyUniforms.uCloudColor.value.setRGB(
      lerp(k0.cloudColor[0], k1.cloudColor[0], t),
      lerp(k0.cloudColor[1], k1.cloudColor[1], t),
      lerp(k0.cloudColor[2], k1.cloudColor[2], t)
    );
    skyUniforms.uSunHaloColor.value.setRGB(
      lerp(k0.sunHalo[0], k1.sunHalo[0], t),
      lerp(k0.sunHalo[1], k1.sunHalo[1], t),
      lerp(k0.sunHalo[2], k1.sunHalo[2], t)
    );

    lerpColor(k0.fogColor, k1.fogColor, t, fog.color);
    fog.density = lerp(k0.fogDensity, k1.fogDensity, t);
    ANIME_UNIFORMS.uFogColor.value.copy(fog.color);
    ANIME_UNIFORMS.uFogDensity.value = fog.density;
    renderer.toneMappingExposure = lerp(k0.exposure, k1.exposure, t);

    // Sync river water shader with sun, sky, and fog
    if (riverVisuals && riverVisuals.waterUniforms) {
      riverVisuals.waterUniforms.uSunDir.value.copy(sunDir);
      riverVisuals.waterUniforms.uSunColor.value.copy(sunLight.color);
      riverVisuals.waterUniforms.uSkyColor.value.copy(skyUniforms.uMidColor.value);
      riverVisuals.waterUniforms.uFogColor.value.copy(fog.color);
      riverVisuals.waterUniforms.uFogDensity.value = fog.density;
    }

    // Evening / Night lamps, glowing windows, car headlights & 4 strategic PointLights
    let nightFactor = 0;
    if (currentHour >= 17.8) {
      nightFactor = Math.min(1, (currentHour - 17.8) / 1.7);
    } else if (currentHour <= 6.8) {
      nightFactor = Math.min(1, (6.8 - currentHour) / 0.8);
    }
    ANIME_UNIFORMS.uNightFactor.value = nightFactor;

    dynamicMaterials.lampGlowMat.emissiveIntensity = 0.12 + nightFactor * 2.4;
    dynamicMaterials.windowLitMat.emissiveIntensity = nightFactor * 1.45;
    dynamicMaterials.carHeadlightMat.emissiveIntensity = 0.1 + nightFactor * 2.1;
    dynamicMaterials.carTaillightMat.emissiveIntensity = 0.12 + nightFactor * 1.9;

    for (const pl of nightLights) {
      pl.visible = nightFactor > 0.08;
      pl.intensity = nightFactor * 36.0;
    }

    if (onClockUpdate) {
      onClockUpdate(currentHour);
    }

    return {
      timeOfDay: roundedHour,
      lightingPreset: currentPreset,
    };
  }

  // Apply default golden afternoon (16.4) immediately
  setTimeOfDay(DEFAULT_TIME_OF_DAY);

  return {
    sunLight,
    hemiLight,
    setTimeOfDay,
    getTimeOfDay: () => roundedHour,
    getLightingPreset: () => currentPreset,
  };
}
