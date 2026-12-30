import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE, UMBRELLA_COLORS } from '../config/constants.js';
import {
  CLOCK_TOWER_SPEC,
  MINT_PAVILION_SPEC,
  UMBRELLA_POSITIONS,
} from '../config/layoutData.js';
import { createClockFaceHandle } from '../systems/textures.js';

/**
 * Builds:
 * - 25.5m Clock Tower at (-30, 0, 4) with 4 live clock faces, open belfry + bronze bell & turquoise spire
 * - Mint-Green Arched Market Pavilion at (-36.5, 0, 10)
 * - Colorful Umbrella Market (12 umbrellas + 12 stalls via InstancedMesh)
 */
export function buildClockTowerAndMarket(scene, batcher, colliders) {
  const ct = CLOCK_TOWER_SPEC;
  const cx = ct.x;
  const cz = ct.z;
  const w = ct.width; // 6.2
  const d = ct.depth; // 6.2

  // --- 1. CLOCK TOWER (-30, 0, 4), total height 25.5m + finial ---
  // Tier 1: Stone Base Plinth (y = 0..4.2m) with 4 dark arched portals
  batcher.addBox('stone', w + 0.4, 4.2, d + 0.4, {
    x: cx,
    y: 2.1,
    z: cz,
    color: PALETTE.PLAZA_STONE,
  });
  // Dark recessed arches on 4 sides of base
  batcher.addBox('windowDark', 2.2, 3.2, d + 0.56, {
    x: cx,
    y: 1.6,
    z: cz,
    color: PALETTE.WINDOW_DARK,
  });
  batcher.addBox('windowDark', w + 0.56, 3.2, 2.2, {
    x: cx,
    y: 1.6,
    z: cz,
    color: PALETTE.WINDOW_DARK,
  });
  // Stone belt cornice at y = 4.2m
  batcher.addBox('stone', w + 0.85, 0.42, d + 0.85, {
    x: cx,
    y: 4.25,
    z: cz,
    color: PALETTE.TRIM_WHITE,
  });

  // Tier 2: Warm Cream Stucco Tower Shaft (y = 4.2..14.5m)
  batcher.addBox('stucco', w, 10.3, d, {
    x: cx,
    y: 9.35,
    z: cz,
    color: PALETTE.CREAM_WALL,
  });
  // Corner stone quoins (4 vertical corner strips)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      batcher.addBox('stone', 0.52, 10.2, 0.52, {
        x: cx + sx * (w / 2 - 0.12),
        y: 9.35,
        z: cz + sz * (d / 2 - 0.12),
        color: PALETTE.PLAZA_STONE,
      });
    }
  }
  // Narrow windows on 2 levels on all 4 faces
  for (const wy of [7.6, 11.4]) {
    batcher.addBox('windowLit', 1.05, 2.0, d + 0.14, {
      x: cx,
      y: wy,
      z: cz,
      color: PALETTE.WINDOW_DARK,
    });
    batcher.addBox('windowLit', w + 0.14, 2.0, 1.05, {
      x: cx,
      y: wy,
      z: cz,
      color: PALETTE.WINDOW_DARK,
    });
    // White window sills
    batcher.addBox('stone', 1.35, 0.18, d + 0.24, {
      x: cx,
      y: wy - 1.05,
      z: cz,
      color: PALETTE.TRIM_WHITE,
    });
    batcher.addBox('stone', w + 0.24, 0.18, 1.35, {
      x: cx,
      y: wy - 1.05,
      z: cz,
      color: PALETTE.TRIM_WHITE,
    });
  }

  // Tier 3: Clock Tier (y = 14.5..18.6m) with projecting cornices
  batcher.addBox('stone', w + 0.72, 0.42, d + 0.72, {
    x: cx,
    y: 14.55,
    z: cz,
    color: PALETTE.PLAZA_STONE,
  });
  batcher.addBox('stucco', w + 0.2, 3.9, d + 0.2, {
    x: cx,
    y: 16.65,
    z: cz,
    color: PALETTE.WARM_CREAM,
  });
  batcher.addBox('stone', w + 0.9, 0.45, d + 0.9, {
    x: cx,
    y: 18.65,
    z: cz,
    color: PALETTE.TRIM_WHITE,
  });

  // 4 Live Clock Faces (diameter 2.4m) mounted on ±X, ±Z at y = 16.65m (merged into 1 draw call)
  const clockHandle = createClockFaceHandle();
  const clockDialMat = new THREE.MeshStandardMaterial({
    map: clockHandle.texture,
    roughness: 0.45,
    metalness: 0.05,
  });
  const baseDialGeo = new THREE.CircleGeometry(1.22, 24);
  const dialOffset = w / 2 + 0.18;
  const dialTransforms = [
    { pos: [cx, 16.65, cz + dialOffset], ry: 0 },
    { pos: [cx, 16.65, cz - dialOffset], ry: Math.PI },
    { pos: [cx + dialOffset, 16.65, cz], ry: Math.PI / 2 },
    { pos: [cx - dialOffset, 16.65, cz], ry: -Math.PI / 2 },
  ];
  const dialParts = dialTransforms.map((dt) => {
    const g = baseDialGeo.clone();
    if (dt.ry !== 0) g.rotateY(dt.ry);
    g.translate(dt.pos[0], dt.pos[1], dt.pos[2]);
    return g;
  });
  const mergedDialGeo = mergeGeometries(dialParts, false);
  baseDialGeo.dispose();
  for (const g of dialParts) g.dispose();
  mergedDialGeo.computeBoundingSphere();

  const dialMesh = new THREE.Mesh(mergedDialGeo, clockDialMat);
  dialMesh.name = 'ClockTowerDials';
  scene.add(dialMesh);

  // Tier 4: Open Arched Belfry (y = 18.6..21.4m) with 4 corner pillars, balustrade & bronze bell
  const belfryBaseY = 18.85;
  const belfryH = 2.55;
  const pOff = w / 2 - 0.55;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      batcher.addBox('stone', 0.9, belfryH, 0.9, {
        x: cx + sx * pOff,
        y: belfryBaseY + belfryH / 2,
        z: cz + sz * pOff,
        color: PALETTE.PLAZA_STONE,
      });
    }
  }
  // Belfry stone parapet/balustrade
  batcher.addBox('stone', w + 0.25, 0.72, 0.3, { x: cx, y: belfryBaseY + 0.36, z: cz + pOff + 0.25, color: PALETTE.PLAZA_STONE });
  batcher.addBox('stone', w + 0.25, 0.72, 0.3, { x: cx, y: belfryBaseY + 0.36, z: cz - pOff - 0.25, color: PALETTE.PLAZA_STONE });
  batcher.addBox('stone', 0.3, 0.72, d + 0.25, { x: cx + pOff + 0.25, y: belfryBaseY + 0.36, z: cz, color: PALETTE.PLAZA_STONE });
  batcher.addBox('stone', 0.3, 0.72, d + 0.25, { x: cx - pOff - 0.25, y: belfryBaseY + 0.36, z: cz, color: PALETTE.PLAZA_STONE });

  // Hanging dark bronze bell inside belfry
  batcher.addCylinder('wood', 0.38, 0.78, 1.05, 10, {
    x: cx,
    y: belfryBaseY + 1.45,
    z: cz,
    color: 0x5b4631,
  });

  // Top entablature below spire
  batcher.addBox('stone', w + 0.5, 0.45, d + 0.5, {
    x: cx,
    y: 21.45,
    z: cz,
    color: PALETTE.PLAZA_STONE,
  });

  // Tier 5: Steep Turquoise Verdigris Pyramidal Spire (y = 21.4..25.5m) + finial to 26.3m
  const spireH = 4.2;
  batcher.addPyramid('verdigris', w + 0.7, spireH, d + 0.7, {
    x: cx,
    y: 21.65 + spireH / 2,
    z: cz,
    color: PALETTE.VERDIGRIS,
  });
  // Orb & lightning finial
  batcher.addCylinder('verdigris', 0.22, 0.22, 0.36, 8, {
    x: cx,
    y: 25.85,
    z: cz,
    color: 0xd8b86a,
  });
  batcher.addCylinder('verdigris', 0.04, 0.08, 0.9, 6, {
    x: cx,
    y: 26.4,
    z: cz,
    color: PALETTE.VERDIGRIS_LIGHT,
  });

  // Walk collider for Clock Tower
  colliders.addBox(cx, cz, w + 0.6, d + 0.6, 0);

  // --- 2. MINT ARCHED PAVILION (-36.5, 0, 10.0) ---
  const mp = MINT_PAVILION_SPEC;
  // Main 2-story mint stucco volume
  batcher.addBox('stucco', mp.width, mp.height - 1.8, mp.depth, {
    x: mp.x,
    y: (mp.height - 1.8) / 2,
    z: mp.z,
    color: PALETTE.MINT_PASTEL,
  });
  // 3 arched dark-glass storefronts on South face (+Z)
  for (let i = -1; i <= 1; i++) {
    batcher.addBox('windowLit', 1.8, 2.7, 0.2, {
      x: mp.x + i * 2.7,
      y: 1.5,
      z: mp.z + mp.depth / 2 + 0.04,
      color: PALETTE.WINDOW_DARK,
    });
    batcher.addBox('windowLit', 1.35, 1.65, 0.2, {
      x: mp.x + i * 2.7,
      y: 4.7,
      z: mp.z + mp.depth / 2 + 0.04,
      color: PALETTE.WINDOW_DARK,
    });
  }
  // 3 arched storefronts on East face (+X)
  for (let i = -1; i <= 1; i++) {
    batcher.addBox('windowLit', 0.2, 2.7, 1.7, {
      x: mp.x + mp.width / 2 + 0.04,
      y: 1.5,
      z: mp.z + i * 2.4,
      color: PALETTE.WINDOW_DARK,
    });
  }
  // White cornice & vaulted silver-mint roof
  batcher.addBox('stone', mp.width + 0.45, 0.35, mp.depth + 0.45, {
    x: mp.x,
    y: mp.height - 1.7,
    z: mp.z,
    color: PALETTE.TRIM_WHITE,
  });
  batcher.addCylinder('verdigris', mp.depth * 0.48, mp.depth * 0.48, mp.width + 0.2, 12, {
    x: mp.x,
    y: mp.height - 1.6,
    z: mp.z,
    rz: Math.PI / 2,
    sy: 1,
    sx: 0.48,
    color: 0xa8c2bc,
  });
  // Burgundy canvas awning on SW corner
  batcher.addBox('stucco', 4.2, 0.22, 2.1, {
    x: mp.x - 2.2,
    y: 3.1,
    z: mp.z + mp.depth / 2 + 0.9,
    rx: 0.22,
    color: PALETTE.AWNING_RED,
  });

  colliders.addBox(mp.x, mp.z, mp.width + 0.4, mp.depth + 0.4, 0);

  // --- 3. COLORFUL UMBRELLA MARKET (12 Umbrellas & 12 Stalls via InstancedMesh) ---
  const umbrellaCount = UMBRELLA_POSITIONS.length; // 12

  // InstancedMesh A: 12 Colorful Square-Pyramid Umbrella Canopies
  const canopyGeo = new THREE.ConeGeometry(2.15, 0.95, 4);
  canopyGeo.rotateY(Math.PI / 4);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.0,
  });
  const canopyInstanced = new THREE.InstancedMesh(canopyGeo, canopyMat, umbrellaCount);
  canopyInstanced.castShadow = true;
  canopyInstanced.receiveShadow = true;
  canopyInstanced.name = 'InstancedMarketUmbrellas';

  // InstancedMesh B: 12 Wooden Umbrella Poles (openEnded=true removes buried caps, sub-texel shadow skipped under canopy)
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.075, 2.65, 6, 1, true);
  const poleMat = new THREE.MeshStandardMaterial({
    color: PALETTE.WOOD_DARK,
    roughness: 0.88,
  });
  const poleInstanced = new THREE.InstancedMesh(poleGeo, poleMat, umbrellaCount);
  poleInstanced.castShadow = false;
  poleInstanced.name = 'InstancedMarketPoles';

  // InstancedMesh C: 12 Market Wooden Stall Tables
  const stallGeo = new THREE.BoxGeometry(2.0, 0.85, 0.88);
  const stallMat = new THREE.MeshStandardMaterial({
    color: 0x9b744d,
    roughness: 0.86,
  });
  const stallInstanced = new THREE.InstancedMesh(stallGeo, stallMat, umbrellaCount);
  stallInstanced.castShadow = true;
  stallInstanced.receiveShadow = true;
  stallInstanced.name = 'InstancedMarketStalls';

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const crateColors = [0xd64f38, 0x699b42, 0xe8b944, 0xdf7b3d, 0x5c8b51];

  for (let i = 0; i < umbrellaCount; i++) {
    const [ux, uz] = UMBRELLA_POSITIONS[i];
    const yaw = (i % 2 === 0 ? 0.08 : -0.06) + ((i * 7) % 5) * 0.03;

    // Canopy at y = 2.75m
    dummy.position.set(ux, 2.75, uz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    canopyInstanced.setMatrixAt(i, dummy.matrix);
    color.setHex(UMBRELLA_COLORS[i % UMBRELLA_COLORS.length]);
    canopyInstanced.setColorAt(i, color);

    // Pole
    dummy.position.set(ux, 1.325, uz);
    dummy.updateMatrix();
    poleInstanced.setMatrixAt(i, dummy.matrix);

    // Stall table slightly offset from pole
    dummy.position.set(ux, 0.425, uz + 0.35);
    dummy.updateMatrix();
    stallInstanced.setMatrixAt(i, dummy.matrix);

    // Produce crates & goods on top of stall table (batched statically)
    for (let c = -1; c <= 1; c++) {
      batcher.addBox('stucco', 0.48, 0.24, 0.42, {
        x: ux + c * 0.56,
        y: 0.96,
        z: uz + 0.35,
        ry: yaw,
        color: crateColors[(i + c + 5) % crateColors.length],
      });
    }

    // Small walk collider for each stall table (leaves wide 3.6m central aisle walkable)
    colliders.addCircle(ux, uz + 0.2, 0.85);
  }

  canopyInstanced.instanceMatrix.needsUpdate = true;
  if (canopyInstanced.instanceColor) canopyInstanced.instanceColor.needsUpdate = true;
  poleInstanced.instanceMatrix.needsUpdate = true;
  stallInstanced.instanceMatrix.needsUpdate = true;

  canopyInstanced.computeBoundingSphere();
  poleInstanced.computeBoundingSphere();
  stallInstanced.computeBoundingSphere();

  scene.add(canopyInstanced, poleInstanced, stallInstanced);

  return {
    umbrellaCount,
    buildingCount: 2, // Clock Tower + Mint Pavilion
    instancedMeshCount: 3,
    updateClockHour(hour) {
      clockHandle.updateHour(hour);
    },
  };
}
