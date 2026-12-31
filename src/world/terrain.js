import * as THREE from 'three';
import { ANIME_PALETTE, PALETTE, RIVERBED_LEVEL } from '../config/constants.js';
import { ANIME_UNIFORMS, FRAG, hexToLinearVec3 } from '../systems/animeAir.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic multi-octave smooth rolling hills around the town valley.
 */
function hillWaveHeight(x, z) {
  const w1 = Math.sin(x * 0.0115 + 0.6) * Math.cos(z * 0.0105 - 0.4) * 26.0;
  const w2 = Math.sin((x * 0.019 - z * 0.017) + 1.3) * 14.0;
  const w3 = Math.cos((x * 0.031 + z * 0.027) - 0.8) * 6.5;
  const w4 = Math.sin(x * 0.0065 - z * 0.0075) * 16.0;
  return w1 + w2 + w3 + w4;
}

/**
 * Creates the valley terrain system + getTerrainHeight(x, z).
 * - Flat basin (y = 0) inside r <= 155m (100% preserved from v1.0.0)
 * - Smooth river channel carved to y = -5.5m along S-curve
 * - Rolling green hills & terraced vineyards rising to 45..115m in r = 165..480m
 * - Upgraded v2.0.0 ShaderMaterial: hand-painted 2-tone grass + ragged dirt trails + vineyard terraces + uWave
 */
export function createTerrainSystem(riverSystem) {
  const _rvScratch = { dist: 0, halfWidth: 0, bankDist: 0 };

  function getTerrainHeight(x, z) {
    const r = Math.hypot(x, z);
    const rv = riverSystem.queryRiver(x, z, _rvScratch);

    // 1. Base surrounding hills outside the town basin
    let h = 0.0;
    if (r > 152.0) {
      const ramp = smoothstep(152.0, 200.0, r);
      const outerRamp = smoothstep(180.0, 440.0, r);

      // Higher scenic mountains in the North (-Z), NW, and NE (background of reference photo)
      const northBoost = smoothstep(80.0, -260.0, z) * 32.0;
      const sideBoost = smoothstep(140.0, 320.0, Math.abs(x)) * 18.0;
      const baseHill = 26.0 + outerRamp * 56.0 + northBoost + sideBoost;
      const rawHill = Math.max(8.0, baseHill + hillWaveHeight(x, z));

      // Carve valley corridor where the river flows in from North & out to SW
      const valleyFactor = smoothstep(rv.halfWidth + 8.0, rv.halfWidth + 68.0, rv.dist);
      h = rawHill * ramp * (0.06 + 0.94 * valleyFactor);

      // Subtle terraced vineyard steps on middle slopes (r in 175..360)
      if (h > 4.0 && h < 68.0) {
        const terraceStrength = smoothstep(170.0, 210.0, r) * (1.0 - smoothstep(320.0, 390.0, r));
        const stepH = 3.2;
        const stepped = Math.floor(h / stepH) * stepH + smoothstep(0.0, 0.45, (h % stepH) / stepH) * stepH;
        h = h * (1.0 - terraceStrength * 0.35) + stepped * (terraceStrength * 0.35);
      }
    }

    // 2. River channel carving
    const isTownQuay = z >= -118.0 && z <= 82.0;
    const bankSlopeWidth = isTownQuay ? 2.4 : 9.5;
    const channelEdge = rv.halfWidth + bankSlopeWidth;

    if (rv.dist < channelEdge) {
      const innerEdge = Math.max(2.0, rv.halfWidth - (isTownQuay ? 1.2 : 3.5));
      const carveT = 1.0 - smoothstep(innerEdge, channelEdge, rv.dist);
      const bedY = RIVERBED_LEVEL + (1.0 - carveT) * 1.4;
      h = h * (1.0 - carveT) + bedY * carveT;
    }

    return h;
  }

  function buildTerrain(scene) {
    const size = 1000;
    const segments = 128;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position;
    const vertCount = posAttr.count;
    // aZoneMask: x = townCobbleWeight, y = vineyardStripeWeight, z = riverbedWeight, w = elevForestWeight
    const zoneMask = new Float32Array(vertCount * 4);
    const hedgerowAttr = new Float32Array(vertCount);

    for (let i = 0; i < vertCount; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = getTerrainHeight(x, z);
      posAttr.setY(i, y);

      const r = Math.hypot(x, z);
      const rv = riverSystem.queryRiver(x, z, _rvScratch);

      let townCobble = 0.0;
      let vineyardStripe = 0.0;
      let riverbed = 0.0;
      let elevForest = 0.0;
      let hedgerow = 0.0;

      if (y < -1.2) {
        riverbed = smoothstep(-1.2, -2.8, y);
      }

      if (r < 112.0 && rv.bankDist > 2.4) {
        const coreMix = 1.0 - smoothstep(42.0, 96.0, r);
        const riverGrass = 1.0 - smoothstep(2.4, 18.5, rv.bankDist);
        townCobble = coreMix * (1.0 - riverGrass * 0.85) * (1.0 - riverbed);
      }

      if (r > 158.0 && y > 2.5) {
        const elevT = smoothstep(2.0, 75.0, y);
        const contourWave = Math.sin(y * 1.45 + x * 0.015 - z * 0.012);
        const isVineyardZone = smoothstep(160.0, 185.0, r)
          * (1.0 - smoothstep(345.0, 390.0, r))
          * smoothstep(3.0, 7.0, y)
          * (1.0 - smoothstep(55.0, 72.0, y));

        vineyardStripe = smoothstep(-0.25, 0.35, contourWave) * isVineyardZone;
        const ridgeBand = Math.abs(Math.sin(x * 0.022 + z * 0.018));
        hedgerow = (1.0 - smoothstep(0.08, 0.16, ridgeBand)) * isVineyardZone;
        elevForest = smoothstep(0.42, 0.92, elevT) * 0.72;
      }

      const idx4 = i * 4;
      zoneMask[idx4] = townCobble;
      zoneMask[idx4 + 1] = vineyardStripe;
      zoneMask[idx4 + 2] = riverbed;
      zoneMask[idx4 + 3] = elevForest;
      hedgerowAttr[i] = hedgerow;
    }

    geo.setAttribute('aZoneMask', new THREE.BufferAttribute(zoneMask, 4));
    geo.setAttribute('aHedgerow', new THREE.BufferAttribute(hedgerowAttr, 1));
    geo.computeVertexNormals();

    const terrainMat = new THREE.ShaderMaterial({
      uniforms: ANIME_UNIFORMS,
      vertexShader: /* glsl */ `
        attribute vec4 aZoneMask;
        attribute float aHedgerow;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec4 vZoneMask;
        varying float vHedgerow;

        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vZoneMask = aZoneMask;
          vHedgerow = aHedgerow;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: FRAG + /* glsl */ `
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec4 vZoneMask;
        varying float vHedgerow;

        void main() {
          vec3 w = vWorldPos;

          // Hand-painted 2-tone anime grass (video-specs.md: #6CAD42 -> #AAD152)
          float tone = noise2(w.xz * 0.08) * 0.45 + noise2(w.xz * 0.42) * 0.35 + noise2(w.xz * 1.8) * 0.20;
          vec3 green = mix(
            ${hexToLinearVec3(ANIME_PALETTE.GRASS_DARK)},
            ${hexToLinearVec3(ANIME_PALETTE.GRASS_LIGHT)},
            smoothstep(0.28, 0.72, tone)
          );

          // Hand-painted natural dirt trails with ragged noise edges (#DAC388 -> #ECDAA2)
          vec3 earth = mix(
            ${hexToLinearVec3(ANIME_PALETTE.EARTH_DARK)},
            ${hexToLinearVec3(ANIME_PALETTE.EARTH_LIGHT)},
            noise2(w.xz * 0.75) * 0.6 + noise2(w.xz * 1.8) * 0.4
          );
          float pathDist = dirtPathDist(w.xz);
          float raggedEdge = (noise2(w.xz * 0.55) - 0.5) * 2.2 + (noise2(w.xz * 1.4) - 0.5) * 0.8;
          float soilMask = (1.0 - smoothstep(1.8, 3.6, pathDist + raggedEdge)) * (1.0 - vZoneMask.z);
          vec3 groundPaint = mix(green, earth, soilMask);

          // Warm Mediterranean limestone cobble ground inside town core
          vec3 cobbleBase = mix(
            ${hexToLinearVec3(0xc9b99c)},
            ${hexToLinearVec3(0xd9ccb3)},
            noise2(w.xz * 0.65)
          );
          groundPaint = mix(groundPaint, cobbleBase, vZoneMask.x);

          // Terraced vineyard stripes & dark hedgerows on surrounding valley hills
          vec3 vineyardCol = ${hexToLinearVec3(PALETTE.VINEYARD)};
          vec3 forestCol = ${hexToLinearVec3(PALETTE.FOREST_GREEN)};
          groundPaint = mix(groundPaint, vineyardCol, vZoneMask.y * 0.58);
          groundPaint = mix(groundPaint, forestCol, vHedgerow * 0.52);
          groundPaint = mix(groundPaint, forestCol, vZoneMask.w * 0.68);

          // Mossy dark riverbed beneath the S-curve water
          vec3 riverbedCol = ${hexToLinearVec3(0x2c3627)};
          groundPaint = mix(groundPaint, riverbedCol, vZoneMask.z);

          float light = cel(vWorldNormal);
          vec3 finalCol = finish(sunlit(groundPaint, light), w);

          gl_FragColor = vec4(finalCol, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.name = 'ValleyTerrain';
    terrainMesh.receiveShadow = false;
    terrainMesh.castShadow = false;
    scene.add(terrainMesh);

    return terrainMesh;
  }

  return {
    getTerrainHeight,
    buildTerrain,
  };
}
