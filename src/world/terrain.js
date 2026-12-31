import * as THREE from 'three';
import { ANIME_PALETTE, PALETTE, RIVERBED_LEVEL } from '../config/constants.js';
import { HILLSIDE_FARMHOUSES } from '../config/layoutData.js';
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

  function getNaturalTerrainHeight(x, z) {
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

  // Hillside farmhouse plateaus: a broad level cut with a soft earthen blend
  // into the surrounding slope. The flat radius is wide enough that every
  // triangle of the terrain mesh under each house is level (no floating corners).
  const terracePads = HILLSIDE_FARMHOUSES.map((farm) => {
    const padRadius = Math.hypot(farm.w + 1.8, farm.d + 1.8) * 0.5 + 0.8;
    return {
      x: farm.x,
      z: farm.z,
      h: getNaturalTerrainHeight(farm.x, farm.z),
      flatR: padRadius + 6.0,
      blendR: padRadius + 15.0,
    };
  });

  function getTerrainHeight(x, z) {
    let h = getNaturalTerrainHeight(x, z);
    for (let i = 0; i < terracePads.length; i++) {
      const pad = terracePads[i];
      const dx = x - pad.x;
      const dz = z - pad.z;
      const d = Math.hypot(dx, dz);
      if (d >= pad.blendR) continue;
      const w = 1.0 - smoothstep(pad.flatR, pad.blendR, d);
      h = h * (1.0 - w) + pad.h * w;
    }
    return h;
  }

  // Non-uniform grid: 3.24 m cells across the town/river basin (|x|,|z| <= 240 m)
  // and 16.25 m cells on the distant hills. This resolves the carved river banks
  // and farmhouse plateaus without paying for a dense 1000 m grid.
  const TERRAIN_GRID = 180;
  const TERRAIN_INNER_WORLD = 240;
  const TERRAIN_INNER_CELLS_PER_AXIS = 148;
  const TERRAIN_GRID_HALF = 500 * (TERRAIN_INNER_CELLS_PER_AXIS / TERRAIN_GRID);
  function warpTerrainCoord(v) {
    const a = Math.abs(v);
    if (a <= TERRAIN_GRID_HALF) {
      return Math.sign(v) * (a / TERRAIN_GRID_HALF) * TERRAIN_INNER_WORLD;
    }
    return Math.sign(v) * (TERRAIN_INNER_WORLD + ((a - TERRAIN_GRID_HALF) / (500 - TERRAIN_GRID_HALF)) * (500 - TERRAIN_INNER_WORLD));
  }

  function buildTerrain(scene) {
    const size = 1000;
    const segments = TERRAIN_GRID;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position;
    const vertCount = posAttr.count;
    // aZoneMask: x = townCobbleWeight, y = vineyardStripeWeight, z = riverbedWeight, w = elevForestWeight
    const zoneMask = new Float32Array(vertCount * 4);
    const hedgerowAttr = new Float32Array(vertCount);

    for (let i = 0; i < vertCount; i++) {
      const x = warpTerrainCoord(posAttr.getX(i));
      const z = warpTerrainCoord(posAttr.getZ(i));
      const y = getTerrainHeight(x, z);
      posAttr.setXYZ(i, x, y, z);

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
      lights: true,
      uniforms: Object.assign({}, THREE.UniformsLib.lights, ANIME_UNIFORMS),
      vertexShader: /* glsl */ `
        #include <common>
        #include <shadowmap_pars_vertex>
        attribute vec4 aZoneMask;
        attribute float aHedgerow;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec4 vZoneMask;
        varying float vHedgerow;

        void main() {
          vec3 transformed = position;
          vec3 objectNormal = normal;
          vec3 transformedNormal = normalMatrix * objectNormal;
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          #include <shadowmap_vertex>
          vWorldPos = worldPosition.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vZoneMask = aZoneMask;
          vHedgerow = aHedgerow;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: FRAG + /* glsl */ `
        #include <common>
        #include <packing>
        #include <lights_pars_begin>
        #include <shadowmap_pars_fragment>
        #include <shadowmask_pars_fragment>
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec4 vZoneMask;
        varying float vHedgerow;

        void main() {
          vec3 w = vWorldPos;

          // Hand-painted 2-tone anime meadow with broad sun-bleached brush fields
          float tone = noise2(w.xz * 0.08) * 0.45 + noise2(w.xz * 0.42) * 0.35 + noise2(w.xz * 1.8) * 0.20;
          float sunField = noise2(w.xz * 0.028 + vec2(13.1, 7.7));
          vec3 green = mix(
            ${hexToLinearVec3(ANIME_PALETTE.GRASS_DARK)},
            ${hexToLinearVec3(ANIME_PALETTE.GRASS_LIGHT)},
            smoothstep(0.26, 0.74, tone)
          );
          green = mix(green, ${hexToLinearVec3(0xd5cf72)}, smoothstep(0.66, 0.92, sunField) * 0.26);
          // Directional hand-painted grass strokes
          float strokes = noise2(vec2(w.x * 0.95 + sin(w.z * 0.21) * 1.4, w.z * 0.22 + w.y * 0.16));
          green *= 0.92 + strokes * 0.16;

          // Hand-painted natural dirt trails with ragged noise edges (#DAC388 -> #ECDAA2)
          vec3 earth = mix(
            ${hexToLinearVec3(ANIME_PALETTE.EARTH_DARK)},
            ${hexToLinearVec3(ANIME_PALETTE.EARTH_LIGHT)},
            noise2(w.xz * 0.75) * 0.6 + noise2(w.xz * 1.8) * 0.4
          );
          float pathDist = dirtPathDist(w.xz);
          float raggedEdge = (noise2(w.xz * 0.55) - 0.5) * 2.2 + (noise2(w.xz * 1.4) - 0.5) * 0.8;
          float soilMask = (1.0 - smoothstep(1.8, 3.6, pathDist + raggedEdge)) * (1.0 - vZoneMask.z);
          earth = mix(earth, earth * vec3(0.9, 0.86, 0.8), smoothstep(0.55, 0.85, noise2(w.xz * 5.5)) * 0.3);
          vec3 groundPaint = mix(green, earth, soilMask);

          // Warm Mediterranean limestone cobble ground inside town core with subtle paver joints
          vec3 cobbleBase = mix(
            ${hexToLinearVec3(0xc9b99c)},
            ${hexToLinearVec3(0xd9ccb3)},
            noise2(w.xz * 0.65)
          );
          vec2 paverUv = w.xz * 0.52;
          vec2 paverCell = abs(fract(paverUv + vec2(0.5)) - 0.5);
          float paverJoint = smoothstep(0.38, 0.5, max(paverCell.x, paverCell.y));
          float paverTone = hash1(floor(paverUv) + 7.0);
          cobbleBase *= 0.9 + paverTone * 0.17;
          cobbleBase = mix(cobbleBase, cobbleBase * 0.72, paverJoint * 0.62);
          groundPaint = mix(groundPaint, cobbleBase, vZoneMask.x);

          // Terraced vineyard stripes & dark hedgerows on surrounding valley hills
          vec3 vineyardCol = ${hexToLinearVec3(PALETTE.VINEYARD)};
          vec3 forestCol = ${hexToLinearVec3(PALETTE.FOREST_GREEN)};
          float vineRow = smoothstep(0.36, 0.52, sin(w.y * 3.8 + w.x * 0.05) * 0.5 + 0.5);
          vec3 vinePaint = mix(vineyardCol * 0.78, vineyardCol * 1.13, vineRow);
          groundPaint = mix(groundPaint, vinePaint, vZoneMask.y * 0.62);
          groundPaint = mix(groundPaint, forestCol, vHedgerow * 0.52);
          groundPaint = mix(groundPaint, forestCol, vZoneMask.w * 0.68);

          // Mossy dark riverbed + pale pebble shoreline band near the waterline
          vec3 riverbedCol = mix(
            ${hexToLinearVec3(0x2c3627)},
            ${hexToLinearVec3(0x4a4f35)},
            noise2(w.xz * 1.7)
          );
          float shoreBand = (1.0 - smoothstep(0.15, 1.15, abs(w.y + 3.5))) * (1.0 - vZoneMask.x);
          vec3 shoreCol = mix(${hexToLinearVec3(0xb9aa83)}, ${hexToLinearVec3(0x8f8b70)}, noise2(w.xz * 3.2));
          groundPaint = mix(groundPaint, shoreCol, shoreBand * 0.72);
          groundPaint = mix(groundPaint, riverbedCol, vZoneMask.z);

          float light = cel(vWorldNormal);
          vec3 finalCol = sunlit(groundPaint, light);

          // Real sun-shadow receiving on the custom shader (cool blue-tinted shade)
          float shadowMask = getShadowMask();
          vec3 shadowTint = vec3(0.42, 0.54, 0.78);
          finalCol *= mix(shadowTint, vec3(1.0), shadowMask);

          finalCol = finish(finalCol, w);
          gl_FragColor = vec4(finalCol, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.name = 'ValleyTerrain';
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = false;
    scene.add(terrainMesh);

    return terrainMesh;
  }

  return {
    getTerrainHeight,
    buildTerrain,
  };
}
