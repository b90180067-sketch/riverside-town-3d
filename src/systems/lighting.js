import * as THREE from 'three';
import {
  DEFAULT_TIME_OF_DAY,
  LIGHTING_PRESETS,
  hourToLightingPreset,
} from '../config/constants.js';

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
    fogDensity: 0.0017,
    exposure: 0.96,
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
    skyTop: 0x4f8ec7,
    skyMid: 0x89bce5,
    skyHorizon: 0xd8e7f2,
    fogColor: 0xd8e7f2,
    fogDensity: 0.00125,
    exposure: 1.03,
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
    skyTop: 0x4688c7,
    skyMid: 0x86bce6,
    skyHorizon: 0xdbe8f2,
    fogColor: 0xdce5ec,
    fogDensity: 0.00115,
    exposure: 1.05,
  },
  {
    hour: 16.4,
    azDeg: 258,
    elDeg: 24,
    sunColor: 0xffe1b0,
    sunIntensity: 2.6,
    hemiSky: 0xb9d6ec,
    hemiGround: 0x8d7c68,
    hemiIntensity: 0.95,
    skyTop: 0x5c8fbe,
    skyMid: 0x94bddb,
    skyHorizon: 0xdce4ec,
    fogColor: 0xd9d7ce,
    fogDensity: 0.00145,
    exposure: 1.05,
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
    skyTop: 0x2c365c,
    skyMid: 0x76617e,
    skyHorizon: 0xf29b6b,
    fogColor: 0xb88b7b,
    fogDensity: 0.0018,
    exposure: 0.95,
  },
  {
    hour: 20.5,
    azDeg: 298,
    elDeg: 14,
    sunColor: 0x6e88b8,
    sunIntensity: 0.42,
    hemiSky: 0x2b3c5e,
    hemiGround: 0x242126,
    hemiIntensity: 0.42,
    skyTop: 0x0e1629,
    skyMid: 0x1a2844,
    skyHorizon: 0x2c3c5a,
    fogColor: 0x1b263b,
    fogDensity: 0.002,
    exposure: 0.88,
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

  // Procedural Atmospheric Sky Dome with Sun Disc Halo
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x5c8fbe) },
    uMidColor: { value: new THREE.Color(0x94bddb) },
    uHorizonColor: { value: new THREE.Color(0xdce4ec) },
    uSunDir: { value: new THREE.Vector3(-0.9, 0.4, 0.2).normalize() },
    uSunColor: { value: new THREE.Color(0xffe1b0) },
    uSunStrength: { value: 1.0 },
  };

  const skyGeo = new THREE.SphereGeometry(760, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunStrength;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.88, h));

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        float halo = pow(sunAmt, 14.0) * 0.35 * uSunStrength;
        float disc = smoothstep(0.9975, 0.9992, sunAmt) * 0.95 * uSunStrength;
        col += uSunColor * (halo + disc);

        gl_FragColor = vec4(col, 1.0);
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
    const pl = new THREE.PointLight(0xffcb78, 0, 52, 1.6);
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
    skyUniforms.uSunDir.value.copy(sunDir);
    skyUniforms.uSunColor.value.copy(sunLight.color);
    skyUniforms.uSunStrength.value = currentHour >= 19.9 ? 0.15 : 1.0;

    lerpColor(k0.fogColor, k1.fogColor, t, fog.color);
    fog.density = lerp(k0.fogDensity, k1.fogDensity, t);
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

    dynamicMaterials.lampGlowMat.emissiveIntensity = 0.12 + nightFactor * 2.4;
    dynamicMaterials.windowLitMat.emissiveIntensity = nightFactor * 1.45;
    dynamicMaterials.carHeadlightMat.emissiveIntensity = 0.1 + nightFactor * 2.1;
    dynamicMaterials.carTaillightMat.emissiveIntensity = 0.12 + nightFactor * 1.9;

    for (const pl of nightLights) {
      pl.visible = nightFactor > 0.08;
      pl.intensity = nightFactor * 24.0;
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
