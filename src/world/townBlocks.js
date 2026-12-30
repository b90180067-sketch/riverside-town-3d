import { PALETTE, PASTEL_FACADES } from '../config/constants.js';
import { GARDEN_SPEC } from '../config/layoutData.js';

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

function localToWorld(cx, cz, yaw, lx, lz) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return {
    x: cx + lx * c + lz * s,
    z: cz - lx * s + lz * c,
  };
}

function shadeHex(hex, delta) {
  let r = ((hex >> 16) & 255) + Math.round(delta * 255);
  let g = ((hex >> 8) & 255) + Math.round(delta * 255);
  let b = (hex & 255) + Math.round(delta * 255);
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return (r << 16) | (g << 8) | b;
}

/**
 * Generates one detailed Mediterranean pastel townhouse directly into the GeometryBatcher.
 */
function addTownhouse(batcher, colliders, {
  x,
  y = 0,
  z,
  w,
  h,
  d,
  yaw = 0,
  wallColor,
  roofStyle = 'gable', // 'gable' | 'hip' | 'verdigris' | 'slate'
  roofColor = PALETTE.ROOF_TILE,
  hasArcade = false,
  hasChimney = true,
  addCollider = true,
  seedVal = 0,
}) {
  // Base plinth
  batcher.addBox('stone', w + 0.24, 0.55, d + 0.24, {
    x,
    y: y + 0.275,
    z,
    ry: yaw,
    color: PALETTE.PLAZA_STONE,
  });

  // Main pastel stucco body
  batcher.addBox('stucco', w, h, d, {
    x,
    y: y + h / 2,
    z,
    ry: yaw,
    color: wallColor,
  });

  // Top eaves cornice
  batcher.addBox('stone', w + 0.36, 0.28, d + 0.36, {
    x,
    y: y + h - 0.1,
    z,
    ry: yaw,
    color: PALETTE.TRIM_WHITE,
  });

  // Multi-story windows on front (+Z local) and back (-Z local)
  const floors = Math.max(2, Math.min(4, Math.round(h / 3.2)));
  const cols = Math.max(2, Math.min(4, Math.floor(w / 2.6)));
  const colSpan = w - 2.0;

  for (let f = 0; f < floors; f++) {
    const wy = y + 1.85 + f * ((h - 2.3) / floors);
    for (let c = 0; c < cols; c++) {
      const lx = cols === 1 ? 0 : -colSpan / 2 + (c / (cols - 1)) * colSpan;
      const isGroundDoor = f === 0 && (hasArcade || c === Math.floor(cols / 2));
      const winH = isGroundDoor ? 2.4 : 1.55;
      const winW = isGroundDoor ? 1.35 : 1.05;
      const litBucket = ((seedVal + f * 3 + c * 5) % 5 === 0) ? 'windowLit' : 'windowDark';

      // Front facade window
      const pf = localToWorld(x, z, yaw, lx, d / 2 + 0.05);
      batcher.addBox(litBucket, winW, winH, 0.14, {
        x: pf.x,
        y: isGroundDoor ? y + 1.25 : wy,
        z: pf.z,
        ry: yaw,
        color: PALETTE.WINDOW_DARK,
      });
      // Back facade window (upper floors)
      if (f > 0) {
        const pb = localToWorld(x, z, yaw, lx, -d / 2 - 0.05);
        batcher.addBox('windowDark', winW, winH, 0.14, {
          x: pb.x,
          y: wy,
          z: pb.z,
          ry: yaw,
          color: PALETTE.WINDOW_DARK,
        });
      }
    }
  }

  // Roof geometry
  const roofH = Math.min(3.6, Math.max(1.8, Math.min(w, d) * 0.28));
  if (roofStyle === 'verdigris') {
    batcher.addPyramid('verdigris', w + 0.65, roofH + 1.2, d + 0.65, {
      x,
      y: y + h + (roofH + 1.2) / 2,
      z,
      ry: yaw,
      color: PALETTE.VERDIGRIS,
    });
  } else if (roofStyle === 'slate') {
    batcher.addPyramid('slate', w + 0.55, roofH, d + 0.55, {
      x,
      y: y + h + roofH / 2,
      z,
      ry: yaw,
      color: PALETTE.ROOF_SLATE,
    });
  } else if (roofStyle === 'hip') {
    batcher.addPyramid('roofTile', w + 0.7, roofH, d + 0.7, {
      x,
      y: y + h + roofH / 2,
      z,
      ry: yaw,
      color: roofColor,
    });
  } else {
    batcher.addGableRoof('roofTile', w + 0.6, roofH, d + 0.6, {
      x,
      y: y + h,
      z,
      ry: yaw,
      color: roofColor,
    });
  }

  // Optional Mediterranean terracotta chimney
  if (hasChimney) {
    const ch = localToWorld(x, z, yaw, w * 0.24, -d * 0.15);
    batcher.addBox('stucco', 0.65, 1.35, 0.65, {
      x: ch.x,
      y: y + h + roofH * 0.62,
      z: ch.z,
      ry: yaw,
      color: PALETTE.PLAZA_STONE,
    });
  }

  if (addCollider) {
    colliders.addBox(x, z, w + 0.4, d + 0.4, yaw);
  }
}

/**
 * Populates all 4 pastel town districts + hillside farmhouses (target >= 95 town houses):
 * 1. South Old Town Quarter (including signature SE turquoise-spire corner & mint-shuttered house)
 * 2. West Bank Crescent (2 curved rows following river west bank)
 * 3. North-East & East Quarter (behind H1 Palazzo & H2 Curved Cream Building)
 * 4. Hillside Mediterranean Farmhouses perched on terraced hills
 */
export function buildTownBlocks(batcher, riverSystem, terrainSystem, bridgesSystem, colliders) {
  const rand = mulberry32(202607);
  const placed = []; // { x, z, r } to avoid overlaps

  // Pre-seed exclusion discs for Hero Buildings, Clock Tower, Mint Pavilion, Plaza, Garden
  const exclusions = [
    { x: 0, z: 0, r: 44.0 },          // Plaza + Amphitheater
    { x: -30, z: 4, r: 10.5 },        // Clock Tower
    { x: -36.5, z: 10, r: 9.5 },      // Mint Pavilion
    { x: -24, z: 17, r: 14.5 },       // Umbrella Market
    { x: 8, z: -56, r: 21.5 },        // H1 Palazzo
    { x: 56, z: -16, r: 20.5 },       // H2 Cream Curved
    { x: -18, z: 56, r: 9.5 },        // H3 West
    { x: -8, z: 56, r: 7.5 },         // H3 Yellow Arch passage
    { x: 1, z: 56, r: 8.5 },          // H3 East
    { x: 9.5, z: 62, r: 11.0 },       // H4 Blue Classic
    { x: 26, z: 66, r: 11.5 },        // H5 Pink Turret
    { x: -86, z: -16, r: 15.5 },      // H6 West Twin Spire
    { x: -92, z: 58, r: 22.0 },       // South Bridge approach
    { x: -54, z: -8, r: 21.0 },       // Central Bridge approach
    { x: -34, z: -95, r: 20.5 },      // North Bridge approach
    { x: GARDEN_SPEC.centerX, z: GARDEN_SPEC.centerZ, r: 25.0 }, // SW Vegetable Garden
  ];

  function canPlace(x, z, footR, allowHill = false) {
    // River clearance (>= 7.2m from riverbank edge)
    const rv = riverSystem.queryRiver(x, z);
    if (rv.bankDist < footR + 5.8) return false;

    // Bridge deck clearance
    const br = bridgesSystem.queryBridges(x, z);
    if (br.onBridge) return false;

    if (!allowHill) {
      // Keep town blocks inside town basin ring
      const distCenter = Math.hypot(x, z);
      if (distCenter > 136.0) return false;
      // Keep Walk Preset viewpoints clear
      if (Math.hypot(x - 14, z - 102) < 9.0) return false;
      if (Math.hypot(x + 41, z + 1.5) < 8.5) return false;
      if (Math.hypot(x + 68, z - 76) < 9.0) return false;
      if (Math.hypot(x + 18, z + 90) < 9.0) return false;
    }

    for (const ex of exclusions) {
      if (Math.hypot(x - ex.x, z - ex.z) < ex.r + footR * 0.55) return false;
    }
    for (const p of placed) {
      if (Math.hypot(x - p.x, z - p.z) < p.r + footR - 0.8) return false;
    }
    return true;
  }

  function pickRoofStyle(r) {
    if (r < 0.72) return rand() < 0.55 ? 'gable' : 'hip';
    if (r < 0.87) return 'verdigris';
    return 'slate';
  }

  function placeHouse(cfg) {
    addTownhouse(batcher, colliders, cfg);
    placed.push({ x: cfg.x, z: cfg.z, r: Math.hypot(cfg.w, cfg.d) * 0.52 });
  }

  // =========================================================================
  // 1. SOUTH OLD TOWN QUARTER (Hand-curated key landmarks + organic streets)
  // =========================================================================
  const southCurated = [
    // Signature SE turquoise-spire corner building (SPEC 3.6B)
    { x: 27.0, z: 40.0, w: 11.5, h: 11.6, d: 10.5, yaw: -0.12, wallColor: PALETTE.PINK_PALAZZO, roofStyle: 'verdigris', hasArcade: true },
    // Signature SE mint-green shuttered townhouse (SPEC 3.6B)
    { x: 39.0, z: 52.0, w: 11.0, h: 10.4, d: 9.8, yaw: -0.25, wallColor: PALETTE.MINT_PASTEL, roofStyle: 'gable' },
    // SW slate-roof row near South Bridge approach
    { x: -34.0, z: 48.0, w: 10.5, h: 10.8, d: 9.2, yaw: 0.14, wallColor: PALETTE.PINK_PALAZZO, roofStyle: 'slate' },
    { x: -45.0, z: 44.0, w: 10.2, h: 9.8, d: 9.0, yaw: 0.22, wallColor: PALETTE.OCHRE_YELLOW, roofStyle: 'slate' },
    { x: -32.0, z: 62.0, w: 10.8, h: 10.2, d: 9.6, yaw: 0.08, wallColor: PALETTE.CREAM_WALL, roofStyle: 'gable' },
    { x: -44.0, z: 60.0, w: 9.8, h: 9.2, d: 8.8, yaw: 0.18, wallColor: PALETTE.PEACH_WALL, roofStyle: 'hip' },
    { x: -55.0, z: 54.0, w: 9.5, h: 8.8, d: 8.6, yaw: 0.25, wallColor: PALETTE.PASTEL_BLUE, roofStyle: 'gable' },
    // South row framing the plaza southern edge (keeping z=26..33 open walkway)
    { x: 14.0, z: 42.0, w: 10.2, h: 9.6, d: 9.2, yaw: 0.02, wallColor: PALETTE.CREAM_WALL, roofStyle: 'gable', hasArcade: true },
    { x: 2.0, z: 40.5, w: 9.6, h: 9.0, d: 8.6, yaw: 0.0, wallColor: PALETTE.OCHRE_YELLOW, roofStyle: 'hip' },
    { x: -12.0, z: 38.0, w: 9.0, h: 8.8, d: 8.2, yaw: 0.05, wallColor: PALETTE.MINT_PASTEL, roofStyle: 'gable' },
    // Southern outer street (z = 74..86)
    { x: -16.0, z: 76.0, w: 10.5, h: 9.4, d: 9.0, yaw: 0.05, wallColor: PALETTE.PINK_PALAZZO, roofStyle: 'gable' },
    { x: -4.0, z: 78.0, w: 10.0, h: 9.8, d: 8.8, yaw: 0.0, wallColor: PALETTE.CREAM_WALL, roofStyle: 'hip' },
    { x: 10.0, z: 80.0, w: 10.8, h: 10.2, d: 9.2, yaw: -0.08, wallColor: PALETTE.OCHRE_YELLOW, roofStyle: 'gable' },
    { x: 24.0, z: 83.0, w: 10.4, h: 9.6, d: 9.0, yaw: -0.15, wallColor: PALETTE.PASTEL_BLUE, roofStyle: 'verdigris' },
    { x: 40.0, z: 70.0, w: 11.2, h: 10.0, d: 9.4, yaw: -0.32, wallColor: PALETTE.PEACH_WALL, roofStyle: 'gable' },
    { x: 52.0, z: 54.0, w: 10.8, h: 9.5, d: 9.0, yaw: -0.45, wallColor: PALETTE.CREAM_WALL, roofStyle: 'hip' },
    { x: 54.0, z: 38.0, w: 10.2, h: 9.8, d: 8.8, yaw: -0.52, wallColor: PALETTE.PINK_PALAZZO, roofStyle: 'gable' },
    { x: 42.0, z: 32.0, w: 10.0, h: 10.2, d: 8.8, yaw: -0.38, wallColor: PALETTE.OCHRE_YELLOW, roofStyle: 'gable' },
  ];

  for (let i = 0; i < southCurated.length; i++) {
    const item = southCurated[i];
    placeHouse({
      ...item,
      roofColor: shadeHex(PALETTE.ROOF_TILE, (rand() - 0.5) * 0.09),
      seedVal: i + 10,
    });
  }

  // =========================================================================
  // 2. WEST BANK CRESCENT (~44 pastel houses in 3 curving rows along river)
  // =========================================================================
  const westRows = [
    { offsetFromBank: 12.2, count: 28, tMin: 0.19, tMax: 0.69 },
    { offsetFromBank: 25.0, count: 28, tMin: 0.20, tMax: 0.68 },
    { offsetFromBank: 38.0, count: 22, tMin: 0.23, tMax: 0.65 },
  ];

  let westIdx = 0;
  for (const row of westRows) {
    for (let i = 0; i < row.count; i++) {
      const u = i / Math.max(1, row.count - 1);
      const t = row.tMin + u * (row.tMax - row.tMin);
      const pt = riverSystem.curve.getPoint(t);
      const rv = riverSystem.queryRiver(pt.x, pt.z);
      const dist = rv.halfWidth + row.offsetFromBank + (rand() - 0.5) * 1.8;
      // West bank is -normal
      const hx = pt.x - rv.nx * dist;
      const hz = pt.z - rv.nz * dist;
      const w = 7.8 + rand() * 3.0;
      const d = 7.0 + rand() * 2.4;
      const h = 7.6 + rand() * 4.4;
      const footR = Math.hypot(w, d) * 0.48;

      if (!canPlace(hx, hz, footR)) continue;

      // Face house toward river (+normal direction)
      const yaw = Math.atan2(rv.nx, rv.nz) + (rand() - 0.5) * 0.12;
      const wallColor = PASTEL_FACADES[Math.floor(rand() * PASTEL_FACADES.length)];
      const roofStyle = pickRoofStyle(rand());
      placeHouse({
        x: hx,
        z: hz,
        w,
        h,
        d,
        yaw,
        wallColor,
        roofStyle,
        roofColor: shadeHex(PALETTE.ROOF_TILE, (rand() - 0.5) * 0.1),
        hasArcade: row.offsetFromBank < 15 && rand() < 0.45,
        seedVal: 100 + westIdx++,
      });
    }
  }

  // =========================================================================
  // 3. NORTH-EAST & EAST QUARTER (~44 pastel houses behind H1 & H2 inside East Ring Road)
  // =========================================================================
  const neGrid = [];
  for (let gx = -18; gx <= 104; gx += 11.4) {
    for (let gz = -118; gz <= 74; gz += 11.2) {
      neGrid.push([gx + (rand() - 0.5) * 2.4, gz + (rand() - 0.5) * 2.4]);
    }
  }

  let neIdx = 0;
  for (const [hx, hz] of neGrid) {
    // Keep strictly inside East ring road envelope
    const radial = Math.hypot(hx - 20, hz + 10);
    if (radial > 100.0) continue;
    // Stay East of the river
    const rv = riverSystem.queryRiver(hx, hz);
    if (rv.signedDist < rv.halfWidth + 9.5) continue;

    const w = 7.8 + rand() * 3.0;
    const d = 7.2 + rand() * 2.4;
    const h = 7.4 + rand() * 4.6;
    const footR = Math.hypot(w, d) * 0.48;
    if (!canPlace(hx, hz, footR)) continue;

    // Orient gently toward town center (0, 0)
    const yaw = Math.atan2(-hx, -hz) + (rand() - 0.5) * 0.35;
    const wallColor = PASTEL_FACADES[Math.floor(rand() * PASTEL_FACADES.length)];
    const roofStyle = pickRoofStyle(rand());
    placeHouse({
      x: hx,
      z: hz,
      w,
      h,
      d,
      yaw,
      wallColor,
      roofStyle,
      roofColor: shadeHex(PALETTE.ROOF_TILE, (rand() - 0.5) * 0.1),
      seedVal: 300 + neIdx++,
    });
  }

  // =========================================================================
  // 4. HILLSIDE MEDITERRANEAN FARMHOUSES (10 charming red-roofed villas on slopes)
  // =========================================================================
  const hillsideCoords = [
    [-112, -172],
    [-64, -206],
    [42, -198],
    [125, -162],
    [188, -78],
    [194, 46],
    [-186, -92],
    [-196, 24],
    [92, -182],
    [-148, -148],
  ];
  for (let i = 0; i < hillsideCoords.length; i++) {
    const [fx, fz] = hillsideCoords[i];
    const fy = terrainSystem.getTerrainHeight(fx, fz) - 1.2;
    const wallColor = i % 2 === 0 ? PALETTE.CREAM_WALL : PALETTE.PEACH_WALL;
    placeHouse({
      x: fx,
      y: fy,
      z: fz,
      w: 9.2,
      h: 6.8,
      d: 7.4,
      yaw: Math.atan2(-fx, -fz),
      wallColor,
      roofStyle: 'gable',
      roofColor: PALETTE.ROOF_TILE,
      addCollider: false,
      seedVal: 500 + i,
    });
  }

  return {
    buildingCount: placed.length,
    placedFootprints: placed,
  };
}
