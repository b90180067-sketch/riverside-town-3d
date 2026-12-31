import {
  LANDMARK_PRESETS,
  PALETTE,
  PASTEL_FACADES,
} from '../config/constants.js';
import {
  CLOCK_TOWER_SPEC,
  GARDEN_SPEC,
  HILLSIDE_FARMHOUSES,
  MINT_PAVILION_SPEC,
  PLAZA_SPEC,
} from '../config/layoutData.js';
import {
  ROAD_HALF_WIDTH,
  createRingRoadCurve,
  createRoadSampler,
  getObbCorners,
  obbOverlap,
} from '../systems/spatial.js';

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

const AWNING_COLORS = [0x9e463b, 0x3f7f78, 0x415f86, 0xc9973d, 0x8b5a77, 0x4d7a52];
const DOOR_COLORS = [0x5e4230, 0x3f5a68, 0x704b3d, 0x455c4b, 0x763f33, 0x4d5b72];
const SHUTTER_COLORS = [0x4d7a76, 0x57778c, 0x8f4738, 0x677f58, 0x7d604b, 0x6b5579];
const FLOWER_COLORS = [0xd85f59, 0xe5b03f, 0xf0e4d0, 0x8f9dd6, 0xd97d8d];

function addLocalBox(batcher, bucket, sx, sy, sz, cx, cz, yaw, lx, ly, lz, color, extra = {}) {
  const p = localToWorld(cx, cz, yaw, lx, lz);
  batcher.addBox(bucket, sx, sy, sz, {
    x: p.x,
    y: ly,
    z: p.z,
    ry: (extra.ry ?? 0) + yaw,
    rx: extra.rx ?? 0,
    rz: extra.rz ?? 0,
    color,
  });
}

/**
 * Generates one detailed Mediterranean pastel townhouse directly into the GeometryBatcher.
 * Adds painted shutters, stone sills, framed doors, awnings, flower boxes, balconies, roof
 * ridges/finials, wall lanterns and side facades so every side reads as a finished building.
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
  isHill = false,
  apron = true,
}) {
  const trimColor = PALETTE.TRIM_WHITE;
  const shutterColor = SHUTTER_COLORS[(seedVal * 5 + Math.round(h * 3)) % SHUTTER_COLORS.length];
  const doorColor = DOOR_COLORS[(seedVal * 3 + 1) % DOOR_COLORS.length];
  const awningColor = AWNING_COLORS[seedVal % AWNING_COLORS.length];

  // Soft paved apron / doorstep foundation (grounds the building on cobbles or lawn)
  if (apron) {
    addLocalBox(batcher, 'detail', w + 1.5, 0.09, d + 1.5, x, z, yaw, 0, y + 0.045, 0, 0xd4c7ae);
  }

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
    color: trimColor,
  });

  const floors = Math.max(2, Math.min(4, Math.round(h / 3.2)));
  const cols = Math.max(2, Math.min(4, Math.floor(w / 2.6)));
  const colSpan = w - 2.0;
  const floorStep = (h - 2.3) / floors;
  const doorCol = Math.floor(cols / 2);

  // -----------------------------------------------------------------------
  // Front (+Z) and rear (-Z) facades
  // -----------------------------------------------------------------------
  for (let f = 0; f < floors; f++) {
    const wy = y + 1.85 + f * floorStep;

    for (let c = 0; c < cols; c++) {
      const lx = cols === 1 ? 0 : -colSpan / 2 + (c / (cols - 1)) * colSpan;
      const isGroundDoor = f === 0 && (hasArcade || c === doorCol);
      const litBucket = ((seedVal + f * 3 + c * 5) % 5 === 0) ? 'windowLit' : 'windowDark';

      if (isGroundDoor && f === 0) {
        // Proper framed wooden entrance instead of a black window slab
        addLocalBox(batcher, 'wood', 1.22, 2.35, 0.18, x, z, yaw, lx, y + 1.22, d / 2 + 0.06, doorColor);
        addLocalBox(batcher, 'detail', 0.18, 2.72, 0.26, x, z, yaw, lx - 0.76, y + 1.36, d / 2 + 0.08, trimColor);
        addLocalBox(batcher, 'detail', 0.18, 2.72, 0.26, x, z, yaw, lx + 0.76, y + 1.36, d / 2 + 0.08, trimColor);
        addLocalBox(batcher, 'detail', 1.96, 0.22, 0.3, x, z, yaw, lx, y + 2.68, d / 2 + 0.09, trimColor);
        addLocalBox(batcher, 'detail', 1.92, 0.15, 0.52, x, z, yaw, lx, y + 0.1, d / 2 + 0.26, 0xcfc3aa);
        addLocalBox(batcher, 'detail', 0.1, 0.12, 0.08, x, z, yaw, lx + 0.33, y + 1.22, d / 2 + 0.17, 0xd9b96f);
        continue;
      }

      const winH = 1.55;
      const winW = 1.05;
      const faceZ = d / 2 + 0.055;
      addLocalBox(batcher, litBucket, winW, winH, 0.14, x, z, yaw, lx, wy, faceZ, PALETTE.WINDOW_DARK);
      // White sill
      addLocalBox(batcher, 'detail', winW + 0.36, 0.13, 0.28, x, z, yaw, lx, wy - winH / 2 - 0.08, faceZ + 0.07, trimColor);

      // Painted shutters on about half of the upper windows (kept light on triangles)
      if (f > 0 && ((seedVal + c + f) % 2 === 0)) {
        const shOff = winW / 2 + 0.24;
        addLocalBox(batcher, 'detail', 0.34, winH + 0.08, 0.08, x, z, yaw, lx - shOff, wy, faceZ + 0.04, shutterColor);
        addLocalBox(batcher, 'detail', 0.34, winH + 0.08, 0.08, x, z, yaw, lx + shOff, wy, faceZ + 0.04, shutterColor);
      }

      // Occasional flower box under upper windows
      if (f > 0 && ((seedVal + c * 7 + f) % 5 === 0)) {
        addLocalBox(batcher, 'detail', winW + 0.18, 0.18, 0.3, x, z, yaw, lx, wy - winH / 2 - 0.3, faceZ + 0.16, 0x654631);
        const flowerA = FLOWER_COLORS[(seedVal + c) % FLOWER_COLORS.length];
        const flowerB = FLOWER_COLORS[(seedVal + c + 2) % FLOWER_COLORS.length];
        addLocalBox(batcher, 'detail', 0.24, 0.17, 0.24, x, z, yaw, lx - 0.25, wy - winH / 2 - 0.15, faceZ + 0.16, flowerA);
        addLocalBox(batcher, 'detail', 0.22, 0.15, 0.22, x, z, yaw, lx + 0.24, wy - winH / 2 - 0.16, faceZ + 0.16, flowerB);
      }
    }
  }

  // Rear upper-floor windows (plain inset panels keep the back facade readable
  // from the overview without duplicating every front trim box)
  for (let f = 1; f < floors; f++) {
    const wy = y + 1.85 + f * floorStep;
    for (let c = 0; c < cols; c++) {
      const lx = cols === 1 ? 0 : -colSpan / 2 + (c / (cols - 1)) * colSpan;
      const litBucket = ((seedVal + f * 3 + c * 5 + 2) % 5 === 0) ? 'windowLit' : 'windowDark';
      const faceZ = -d / 2 - 0.055;
      addLocalBox(batcher, litBucket, 1.05, 1.55, 0.14, x, z, yaw, lx, wy, faceZ, PALETTE.WINDOW_DARK);
    }
  }

  // -----------------------------------------------------------------------
  // Side (±X) facades - windows with sills so sides are never blank boxes
  // -----------------------------------------------------------------------
  for (const side of [-1, 1]) {
    const faceX = side * (w / 2 + 0.055);
    for (let f = 1; f < floors; f++) {
      const wy = y + 1.85 + f * floorStep;
      // One offset window per side per upper floor, alternating along the wall
      const sCol = ((seedVal + f + (side > 0 ? 1 : 0)) % 2 === 0) ? 1 : -1;
      const lz = sCol * d * 0.2;
      const litBucket = ((seedVal + f * 2 + sCol + (side > 0 ? 1 : 0)) % 6 === 0) ? 'windowLit' : 'windowDark';
      addLocalBox(batcher, litBucket, 0.14, 1.5, 1.0, x, z, yaw, faceX, wy, lz, PALETTE.WINDOW_DARK);
      addLocalBox(batcher, 'detail', 0.27, 0.13, 1.34, x, z, yaw, faceX + side * 0.07, wy - 0.82, lz, trimColor);
    }
    // Ground-floor side window on one side only (breaks the blank wall without clutter)
    if ((seedVal + (side > 0 ? 1 : 0)) % 2 === 0) {
      const lz = side * d * 0.16;
      addLocalBox(batcher, 'windowDark', 0.14, 1.45, 0.95, x, z, yaw, faceX, y + 1.85, lz, PALETTE.WINDOW_DARK);
      addLocalBox(batcher, 'detail', 0.27, 0.13, 1.28, x, z, yaw, faceX + side * 0.07, y + 1.04, lz, trimColor);
    }
  }

  // -----------------------------------------------------------------------
  // Ground-floor awnings, balconies & warm wall lanterns
  // -----------------------------------------------------------------------
  if (seedVal % 3 === 0) {
    for (let c = 0; c < cols; c++) {
      const isDoor = hasArcade || c === doorCol;
      if (isDoor) continue;
      const lx = cols === 1 ? 0 : -colSpan / 2 + (c / (cols - 1)) * colSpan;
      addLocalBox(batcher, 'detail', 1.56, 0.13, 0.95, x, z, yaw, lx, y + 2.62, d / 2 + 0.43, awningColor, { rx: 0.24 });
    }
  }

  if (seedVal % 4 === 0 && floors >= 2) {
    const balconyCol = cols % 2 === 0 ? doorCol - 1 : doorCol;
    const lx = cols === 1 ? 0 : -colSpan / 2 + (balconyCol / (cols - 1)) * colSpan;
    const by = y + 1.85 + floorStep - 0.98;
    const bz = d / 2 + 0.42;
    addLocalBox(batcher, 'detail', 1.9, 0.16, 0.86, x, z, yaw, lx, by, bz, 0xd4c7ae);
    addLocalBox(batcher, 'detail', 1.9, 0.1, 0.1, x, z, yaw, lx, by + 0.86, bz + 0.36, 0x4a4a48);
    for (const rx of [-0.8, -0.27, 0.27, 0.8]) {
      addLocalBox(batcher, 'detail', 0.08, 0.86, 0.08, x, z, yaw, lx + rx, by + 0.46, bz + 0.36, 0x4a4a48);
    }
    addLocalBox(batcher, 'detail', 0.36, 0.5, 0.36, x, z, yaw, lx - 0.55, by - 0.32, bz - 0.28, 0x67734f);
    addLocalBox(batcher, 'detail', 0.4, 0.2, 0.4, x, z, yaw, lx - 0.55, by - 0.02, bz - 0.28, 0xd97666);
  }

  if (seedVal % 5 !== 0) {
    const lanternSide = seedVal % 2 === 0 ? 1 : -1;
    const lx = (cols === 1 ? 0 : -colSpan / 2 + (doorCol / (cols - 1)) * colSpan) + lanternSide * (1.0 + (hasArcade ? 0.4 : 0));
    addLocalBox(batcher, 'detail', 0.22, 0.08, 0.3, x, z, yaw, lx, y + 2.85, d / 2 + 0.14, 0x3a3731);
    addLocalBox(batcher, 'lampGlow', 0.18, 0.28, 0.18, x, z, yaw, lx, y + 2.66, d / 2 + 0.28, PALETTE.LAMP_GLOW);
  }

  // -----------------------------------------------------------------------
  // Roof, ridge cap / finial, chimney with terracotta pot
  // -----------------------------------------------------------------------
  const roofH = Math.min(3.6, Math.max(1.8, Math.min(w, d) * 0.28));
  if (roofStyle === 'verdigris') {
    batcher.addPyramid('verdigris', w + 0.65, roofH + 1.2, d + 0.65, {
      x,
      y: y + h + (roofH + 1.2) / 2,
      z,
      ry: yaw,
      color: PALETTE.VERDIGRIS,
    });
    addLocalBox(batcher, 'verdigris', 0.12, 0.95, 0.12, x, z, yaw, 0, y + h + roofH + 1.65, 0, PALETTE.VERDIGRIS_LIGHT);
  } else if (roofStyle === 'slate') {
    batcher.addPyramid('slate', w + 0.55, roofH, d + 0.55, {
      x,
      y: y + h + roofH / 2,
      z,
      ry: yaw,
      color: PALETTE.ROOF_SLATE,
    });
    addLocalBox(batcher, 'verdigris', 0.09, 0.72, 0.09, x, z, yaw, 0, y + h + roofH + 0.3, 0, PALETTE.VERDIGRIS_LIGHT);
  } else if (roofStyle === 'hip') {
    batcher.addPyramid('roofTile', w + 0.7, roofH, d + 0.7, {
      x,
      y: y + h + roofH / 2,
      z,
      ry: yaw,
      color: roofColor,
    });
    addLocalBox(batcher, 'verdigris', 0.07, 0.6, 0.07, x, z, yaw, 0, y + h + roofH + 0.22, 0, 0xc89e56);
  } else {
    batcher.addGableRoof('roofTile', w + 0.6, roofH, d + 0.6, {
      x,
      y: y + h,
      z,
      ry: yaw,
      color: roofColor,
    });
    // Layered terracotta ridge cap
    addLocalBox(batcher, 'detail', w + 0.76, 0.16, 0.24, x, z, yaw, 0, y + h + roofH + 0.03, 0, shadeHex(roofColor, -0.04));
    addLocalBox(batcher, 'detail', 0.32, 0.22, 0.32, x, z, yaw, w * 0.28, y + h + roofH + 0.1, 0, shadeHex(roofColor, 0.06));
    addLocalBox(batcher, 'detail', 0.32, 0.22, 0.32, x, z, yaw, -w * 0.28, y + h + roofH + 0.1, 0, shadeHex(roofColor, 0.06));
  }

  if (hasChimney) {
    const ch = localToWorld(x, z, yaw, w * 0.24, -d * 0.15);
    const chimneyTop = y + h + roofH * 0.62 + 0.72;
    batcher.addBox('stucco', 0.65, 1.35, 0.65, {
      x: ch.x,
      y: y + h + roofH * 0.62,
      z: ch.z,
      ry: yaw,
      color: PALETTE.PLAZA_STONE,
    });
    addLocalBox(batcher, 'detail', 0.84, 0.13, 0.84, x, z, yaw, w * 0.24, chimneyTop, -d * 0.15, trimColor);
    addLocalBox(batcher, 'detail', 0.34, 0.34, 0.34, x, z, yaw, w * 0.24, chimneyTop + 0.2, -d * 0.15, PALETTE.ROOF_TILE_DARK);
  }

  if (addCollider) {
    colliders.addBox(x, z, w + 0.4, d + 0.4, yaw);
  }
}

/**
 * Populates all 4 pastel town districts + terraced hillside farmhouses.
 * Every candidate passes an exact oriented-footprint validator against river,
 * bridge approaches, ring road, plaza/amphitheatre, hero buildings, market,
 * garden, viewpoints and already-placed houses.
 */
export function buildTownBlocks(
  batcher,
  riverSystem,
  terrainSystem,
  bridgesSystem,
  colliders,
  roadCurve = null,
  heroFootprints = null,
  clockMarketFootprints = null
) {
  const rand = mulberry32(202607);
  const activeRoadCurve = roadCurve || createRingRoadCurve(bridgesSystem);
  const roadSampler = createRoadSampler(activeRoadCurve, 420);
  const placed = [];
  const amph = PLAZA_SPEC.amphitheater;
  const walkPresetPositions = LANDMARK_PRESETS.map((p) => p.walk?.position).filter(Boolean);

  const fixedObbs = [
    ...(Array.isArray(heroFootprints) ? heroFootprints : []),
    ...(Array.isArray(clockMarketFootprints) ? clockMarketFootprints : [
      { x: CLOCK_TOWER_SPEC.x, z: CLOCK_TOWER_SPEC.z, w: CLOCK_TOWER_SPEC.width + 0.9, d: CLOCK_TOWER_SPEC.depth + 0.9, yaw: 0, group: 'clock' },
      { x: MINT_PAVILION_SPEC.x, z: MINT_PAVILION_SPEC.z, w: MINT_PAVILION_SPEC.width + 0.9, d: MINT_PAVILION_SPEC.depth + 0.9, yaw: 0, group: 'mint' },
    ]),
    {
      x: GARDEN_SPEC.centerX,
      z: GARDEN_SPEC.centerZ,
      w: GARDEN_SPEC.width + 3.0,
      d: GARDEN_SPEC.depth + 3.0,
      yaw: 0,
      group: 'garden',
    },
    { x: -24.5, z: 16.5, w: 21.8, d: 16.8, yaw: 0, group: 'market' },
  ];

  function canPlace(cfg, options = {}) {
    const { allowHill = false } = options;
    const yaw = cfg.yaw || 0;
    const w = cfg.w;
    const d = cfg.d;
    const footW = w + 0.5;
    const footD = d + 0.5;
    const candidateObb = { x: cfg.x, z: cfg.z, w: footW, d: footD, yaw };
    const perimeter = getObbCorners(cfg.x, cfg.z, footW, footD, yaw);

    if (!allowHill && Math.hypot(cfg.x, cfg.z) > 140.0) return false;

    for (let i = 0; i < perimeter.length; i++) {
      const p = perimeter[i];

      // River bank clearance (promenade / stone quay breathing room)
      const rv = riverSystem.queryRiver(p.x, p.z);
      if (rv.bankDist < 3.9) return false;

      // Circular plaza promenade + NE amphitheatre envelope
      const r = Math.hypot(p.x, p.z);
      if (r < 31.2) return false;
      if (r < 42.8) {
        const theta = Math.atan2(p.z, p.x);
        if (theta >= amph.angleStart - 0.05 && theta <= amph.angleEnd + 0.05) return false;
      }

      // Ring road asphalt + curb/sidewalk clearance
      if (roadSampler.distance(p.x, p.z) < ROAD_HALF_WIDTH + 1.4) return false;

      // All bridge decks, parapets and approach ramps
      for (let bIdx = 0; bIdx < bridgesSystem.bridges.length; bIdx++) {
        const b = bridgesSystem.bridges[bIdx];
        const dx = p.x - b.cx;
        const dz = p.z - b.cz;
        const s = dx * b.dirX + dz * b.dirZ;
        const lat = dx * b.latX + dz * b.latZ;
        if (Math.abs(s) <= b.halfL + b.rampLen + 4.5 && Math.abs(lat) <= b.halfW + 3.2) {
          return false;
        }
      }
    }

    // Keep every walk preset viewpoint open
    for (let i = 0; i < walkPresetPositions.length; i++) {
      const vp = walkPresetPositions[i];
      if (Math.hypot(cfg.x - vp[0], cfg.z - vp[1]) < 8.5) return false;
    }

    // Hero structures, clock tower, market pavilion, garden, market stalls
    for (let i = 0; i < fixedObbs.length; i++) {
      if (obbOverlap(candidateObb, fixedObbs[i], 1.0)) return false;
    }

    // Existing houses (oriented, with roof overhang + clearance alley)
    for (let i = 0; i < placed.length; i++) {
      if (obbOverlap(candidateObb, placed[i].foot, 1.1)) return false;
    }

    return true;
  }

  function pickRoofStyle(r) {
    if (r < 0.60) return rand() < 0.58 ? 'gable' : 'hip';
    if (r < 0.80) return 'verdigris';
    if (r < 0.9) return 'slate';
    return 'hip';
  }

  function placeHouse(cfg, overrideFoot = null) {
    addTownhouse(batcher, colliders, cfg);
    const foot = overrideFoot || {
      x: cfg.x,
      z: cfg.z,
      w: cfg.w + 0.7,
      d: cfg.d + 0.7,
      yaw: cfg.yaw || 0,
    };
    placed.push({
      x: cfg.x,
      z: cfg.z,
      w: cfg.w,
      d: cfg.d,
      yaw: cfg.yaw || 0,
      r: Math.hypot(cfg.w + 0.6, cfg.d + 0.6) * 0.5,
      isHill: !!cfg.isHill,
      foot,
    });
  }

  // =========================================================================
  // 1. SOUTH OLD TOWN QUARTER (curated landmarks, all validated)
  // =========================================================================
  const southCurated = [
    // Signature SE turquoise-spire corner building
    { x: 27.0, z: 40.0, w: 11.5, h: 11.6, d: 10.5, yaw: -0.12, wallColor: PALETTE.PINK_PALAZZO, roofStyle: 'verdigris', hasArcade: true },
    // Signature SE mint-green shuttered townhouse
    { x: 41.0, z: 49.0, w: 10.6, h: 10.4, d: 9.2, yaw: -0.25, wallColor: PALETTE.MINT_PASTEL, roofStyle: 'gable' },
    // SW slate-roof row near South Bridge approach
    { x: -34.0, z: 48.0, w: 10.5, h: 10.8, d: 9.2, yaw: 0.14, wallColor: PALETTE.PINK_PALAZZO, roofStyle: 'slate' },
    { x: -45.0, z: 44.0, w: 10.2, h: 9.8, d: 9.0, yaw: 0.22, wallColor: PALETTE.OCHRE_YELLOW, roofStyle: 'slate' },
    { x: -32.0, z: 62.0, w: 10.8, h: 10.2, d: 9.6, yaw: 0.08, wallColor: PALETTE.CREAM_WALL, roofStyle: 'gable' },
    { x: -44.0, z: 60.0, w: 9.8, h: 9.2, d: 8.8, yaw: 0.18, wallColor: PALETTE.PEACH_WALL, roofStyle: 'hip' },
    { x: -55.0, z: 54.0, w: 9.5, h: 8.8, d: 8.6, yaw: 0.25, wallColor: PALETTE.PASTEL_BLUE, roofStyle: 'gable' },
    // South row framing the plaza southern edge (keeping z=26..33 open promenade)
    { x: 14.0, z: 42.0, w: 10.2, h: 9.6, d: 9.2, yaw: 0.02, wallColor: PALETTE.CREAM_WALL, roofStyle: 'gable', hasArcade: true },
    { x: 2.0, z: 40.5, w: 9.6, h: 9.0, d: 8.6, yaw: 0.0, wallColor: PALETTE.OCHRE_YELLOW, roofStyle: 'hip' },
    { x: -12.0, z: 38.0, w: 9.0, h: 8.8, d: 8.2, yaw: 0.05, wallColor: PALETTE.MINT_PASTEL, roofStyle: 'gable' },
    // Southern outer street (z = 74..86)
    { x: -16.0, z: 76.0, w: 10.5, h: 9.4, d: 9.0, yaw: 0.05, wallColor: PALETTE.PINK_PALAZZO, roofStyle: 'gable' },
    { x: -4.0, z: 78.0, w: 10.0, h: 9.8, d: 8.8, yaw: 0.0, wallColor: PALETTE.CREAM_WALL, roofStyle: 'hip' },
    { x: 10.0, z: 80.0, w: 10.8, h: 10.2, d: 9.2, yaw: -0.08, wallColor: PALETTE.OCHRE_YELLOW, roofStyle: 'gable' },
    { x: 24.0, z: 84.0, w: 10.4, h: 9.6, d: 9.0, yaw: -0.15, wallColor: PALETTE.PASTEL_BLUE, roofStyle: 'verdigris' },
    { x: 47.0, z: 73.0, w: 10.5, h: 10.0, d: 9.2, yaw: -0.32, wallColor: PALETTE.PEACH_WALL, roofStyle: 'gable' },
    { x: 52.0, z: 53.0, w: 10.4, h: 9.5, d: 8.8, yaw: -0.45, wallColor: PALETTE.CREAM_WALL, roofStyle: 'hip' },
    { x: 55.0, z: 38.0, w: 10.2, h: 9.8, d: 8.8, yaw: -0.52, wallColor: PALETTE.PINK_PALAZZO, roofStyle: 'gable' },
    { x: 43.0, z: 31.0, w: 10.0, h: 10.2, d: 8.8, yaw: -0.38, wallColor: PALETTE.OCHRE_YELLOW, roofStyle: 'gable' },
  ];

  let seedCounter = 10;
  for (let i = 0; i < southCurated.length; i++) {
    const item = southCurated[i];
    const cfg = {
      ...item,
      roofColor: shadeHex(PALETTE.ROOF_TILE, (rand() - 0.5) * 0.09),
      seedVal: seedCounter++,
    };
    if (canPlace(cfg)) placeHouse(cfg);
  }

  // =========================================================================
  // 2. WEST BANK CRESCENT (curved rows following the river west bank)
  // =========================================================================
  const westRows = [
    { offsetFromBank: 12.4, count: 36, tMin: 0.18, tMax: 0.70 },
    { offsetFromBank: 24.8, count: 36, tMin: 0.19, tMax: 0.69 },
    { offsetFromBank: 37.2, count: 32, tMin: 0.22, tMax: 0.66 },
  ];

  for (const row of westRows) {
    for (let i = 0; i < row.count; i++) {
      const u = i / Math.max(1, row.count - 1);
      const t = row.tMin + u * (row.tMax - row.tMin);
      const pt = riverSystem.curve.getPoint(t);
      const rv = riverSystem.queryRiver(pt.x, pt.z);
      const dist = rv.halfWidth + row.offsetFromBank + (rand() - 0.5) * 1.8;
      const hx = pt.x - rv.nx * dist;
      const hz = pt.z - rv.nz * dist;
      const w = 7.8 + rand() * 3.0;
      const d = 7.0 + rand() * 2.4;
      const h = 7.6 + rand() * 4.4;
      const yaw = Math.atan2(rv.nx, rv.nz) + (rand() - 0.5) * 0.12;
      const cfg = {
        x: hx,
        z: hz,
        w,
        h,
        d,
        yaw,
        wallColor: PASTEL_FACADES[Math.floor(rand() * PASTEL_FACADES.length)],
        roofStyle: pickRoofStyle(rand()),
        roofColor: shadeHex(PALETTE.ROOF_TILE, (rand() - 0.5) * 0.1),
        hasArcade: row.offsetFromBank < 15 && rand() < 0.45,
        seedVal: seedCounter++,
      };
      if (canPlace(cfg)) {
        placeHouse(cfg);
        seedCounter++;
      }
    }
  }

  // =========================================================================
  // 3. NORTH-EAST & EAST QUARTER (ordered grid, strict road/hero/bridge checks)
  // =========================================================================
  const neGrid = [];
  for (let gx = -20; gx <= 110; gx += 10.8) {
    for (let gz = -122; gz <= 78; gz += 10.8) {
      neGrid.push([gx + (rand() - 0.5) * 2.2, gz + (rand() - 0.5) * 2.2]);
    }
  }

  for (let i = 0; i < neGrid.length; i++) {
    const [hx, hz] = neGrid[i];
    const radial = Math.hypot(hx - 20, hz + 10);
    if (radial > 112.0) continue;
    const rv = riverSystem.queryRiver(hx, hz);
    if (rv.signedDist < rv.halfWidth + 8.0) continue;

    const w = 7.8 + rand() * 3.0;
    const d = 7.2 + rand() * 2.4;
    const h = 7.4 + rand() * 4.6;
    const yaw = Math.atan2(-hx, -hz) + (rand() - 0.5) * 0.3;
    const cfg = {
      x: hx,
      z: hz,
      w,
      h,
      d,
      yaw,
      wallColor: PASTEL_FACADES[Math.floor(rand() * PASTEL_FACADES.length)],
      roofStyle: pickRoofStyle(rand()),
      roofColor: shadeHex(PALETTE.ROOF_TILE, (rand() - 0.5) * 0.1),
      seedVal: seedCounter++,
    };
    if (canPlace(cfg)) {
      placeHouse(cfg);
      seedCounter++;
    }
  }

  // Deterministic infill pass to preserve the baseline density (80 ground houses).
  const TARGET_GROUND_HOUSES = 80;
  const infillCandidates = [];
  for (let gx = -128; gx <= 124; gx += 9.6) {
    for (let gz = -124; gz <= 124; gz += 9.6) {
      infillCandidates.push([
        gx + (rand() - 0.5) * 4.0,
        gz + (rand() - 0.5) * 4.0,
      ]);
    }
  }
  // Shuffle deterministically so infill distributes around the whole available ring.
  for (let i = infillCandidates.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = infillCandidates[i];
    infillCandidates[i] = infillCandidates[j];
    infillCandidates[j] = tmp;
  }
  let groundCount = placed.filter((p) => !p.isHill).length;
  for (let i = 0; i < infillCandidates.length && groundCount < TARGET_GROUND_HOUSES; i++) {
    const [hx, hz] = infillCandidates[i];
    if (Math.hypot(hx, hz) > 138.0) continue;
    const w = 7.9 + rand() * 2.8;
    const d = 7.2 + rand() * 2.2;
    const h = 7.6 + rand() * 4.2;
    const yaw = Math.atan2(-hx, -hz) + (rand() - 0.5) * 0.24;
    const cfg = {
      x: hx,
      z: hz,
      w,
      h,
      d,
      yaw,
      wallColor: PASTEL_FACADES[Math.floor(rand() * PASTEL_FACADES.length)],
      roofStyle: pickRoofStyle(rand()),
      roofColor: shadeHex(PALETTE.ROOF_TILE, (rand() - 0.5) * 0.1),
      seedVal: seedCounter++,
    };
    if (canPlace(cfg)) {
      placeHouse(cfg);
      groundCount += 1;
      seedCounter++;
    }
  }

  // =========================================================================
  // 4. HILLSIDE MEDITERRANEAN FARMHOUSES (on terrain-cut plateaus, zero float)
  // =========================================================================
  for (let i = 0; i < HILLSIDE_FARMHOUSES.length; i++) {
    const farm = HILLSIDE_FARMHOUSES[i];
    const yaw = Math.atan2(-farm.x, -farm.z);
    const topY = terrainSystem.getTerrainHeight(farm.x, farm.z) + 0.03;

    // Shallow stone foundation skirt hides any interpolated terrain edge and
    // anchors the house visually; terrain.js flattens a broad terrace beneath it.
    batcher.addBox('stone', farm.w + 1.9, 0.32, farm.d + 1.9, {
      x: farm.x,
      y: topY + 0.06,
      z: farm.z,
      ry: yaw,
      color: PALETTE.BRIDGE_STONE,
    });
    batcher.addBox('stone', farm.w + 0.8, 1.5, farm.d + 0.8, {
      x: farm.x,
      y: topY - 0.7,
      z: farm.z,
      ry: yaw,
      color: PALETTE.BRIDGE_STONE_DARK,
    });

    placeHouse({
      x: farm.x,
      y: topY + 0.12,
      z: farm.z,
      w: farm.w,
      h: farm.h,
      d: farm.d,
      yaw,
      wallColor: i % 2 === 0 ? PALETTE.CREAM_WALL : PALETTE.PEACH_WALL,
      roofStyle: 'gable',
      roofColor: PALETTE.ROOF_TILE,
      addCollider: false,
      seedVal: 500 + i,
      isHill: true,
      apron: false,
    });
  }

  return {
    buildingCount: placed.length,
    placedFootprints: placed.map((p) => ({
      x: p.x,
      z: p.z,
      w: p.w,
      d: p.d,
      yaw: p.yaw,
      r: p.r,
      isHill: p.isHill,
    })),
    groundHouseCount: placed.filter((p) => !p.isHill).length,
    hillsideHouseCount: placed.filter((p) => p.isHill).length,
    roadSampler,
  };
}
