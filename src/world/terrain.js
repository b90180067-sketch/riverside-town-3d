import * as THREE from 'three';
import { PALETTE, RIVERBED_LEVEL } from '../config/constants.js';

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
 * - Flat basin (y = 0) inside r <= 155m
 * - Smooth river channel carved to y = -5.5m along S-curve
 * - Rolling green hills & terraced vineyards rising to 45..115m in r = 165..480m
 * - Valley notches carved for North river entrance & SW river exit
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
    const segments = 144;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position;
    const vertCount = posAttr.count;
    const colors = new Float32Array(vertCount * 3);

    const cTownGround = new THREE.Color(0xd2c4aa);
    const cMeadow = new THREE.Color(PALETTE.HILL_GRASS);
    const cVineyard = new THREE.Color(PALETTE.VINEYARD);
    const cForest = new THREE.Color(PALETTE.FOREST_GREEN);
    const cRiverbed = new THREE.Color(0x2c3627);
    const cGrassSoft = new THREE.Color(0x7c9751);
    const tmp = new THREE.Color();

    for (let i = 0; i < vertCount; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = getTerrainHeight(x, z);
      posAttr.setY(i, y);

      const r = Math.hypot(x, z);
      const rv = riverSystem.queryRiver(x, z);

      if (y < -1.8) {
        tmp.copy(cRiverbed);
      } else if (r < 142.0 && rv.bankDist > 2.5) {
        // Town ground: warm limestone cobble/earth inside town core, soft green grass near outskirts & river parks
        const coreMix = 1.0 - smoothstep(68.0, 138.0, r);
        const riverGrass = 1.0 - smoothstep(2.5, 16.0, rv.bankDist);
        tmp.copy(cGrassSoft).lerp(cTownGround, coreMix * (1.0 - riverGrass * 0.72));
      } else {
        // Surrounding valley hills with terraced vineyard stripes along elevation contours
        const elevT = smoothstep(2.0, 75.0, y);
        const contourWave = Math.sin(y * 1.45 + x * 0.015 - z * 0.012);
        const isVineyardZone = r > 165.0 && r < 375.0 && y > 3.5 && y < 65.0;

        tmp.copy(cMeadow);
        if (isVineyardZone) {
          const stripe = smoothstep(-0.25, 0.35, contourWave);
          tmp.lerp(cVineyard, stripe * 0.75);
          // Darker hedgerow divider lines between vineyard terraces
          const ridgeBand = Math.abs(Math.sin(x * 0.022 + z * 0.018));
          if (ridgeBand < 0.14) {
            tmp.lerp(cForest, 0.52);
          }
        }
        // Higher ridges turn deeper forest green
        tmp.lerp(cForest, smoothstep(0.45, 0.95, elevT) * 0.65);

        // Soft organic variation
        const n = Math.sin(x * 0.045) * Math.cos(z * 0.045) * 0.04;
        tmp.offsetHSL(0, 0, n);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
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
