import { PALETTE } from '../config/constants.js';
import { HERO_BUILDINGS_SPEC } from '../config/layoutData.js';

/**
 * Helper to place a rotated local offset relative to a building center (cx, cz, yaw).
 * Local +X is right, local +Z is front.
 */
function localToWorld(cx, cz, yaw, lx, lz) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return {
    x: cx + lx * c + lz * s,
    z: cz - lx * s + lz * c,
  };
}

/** Adds a small trim box in a building's local frame (non-shadow-casting detail batch). */
function addHeroDetail(batcher, sx, sy, sz, cx, cz, yaw, lx, ly, lz, color = 0xf5efe2, extra = {}) {
  const p = localToWorld(cx, cz, yaw, lx, lz);
  batcher.addBox('detail', sx, sy, sz, {
    x: p.x,
    y: ly,
    z: p.z,
    ry: yaw + (extra.ry ?? 0),
    rx: extra.rx ?? 0,
    rz: extra.rz ?? 0,
    color,
  });
}

/**
 * Adds sill + painted shutter dressing around a window already built on a facade.
 * axis 'z' means the facade faces ±Z, axis 'x' means it faces ±X.
 */
function dressWindow(batcher, {
  cx, cz, yaw = 0, axis = 'z', sign = 1, face,
  along, y, w = 1.5, h = 2.1, shutterColor = 0x4d7a76,
  sills = true, shutters = true, trimColor = 0xf5efe2,
}) {
  const sy = y;
  if (axis === 'z') {
    const fz = sign * (face + 0.11);
    if (sills) addHeroDetail(batcher, w + 0.36, 0.13, 0.28, cx, cz, yaw, along, sy - h * 0.5 - 0.08, fz, trimColor);
    if (shutters) {
      const off = w * 0.5 + 0.24;
      addHeroDetail(batcher, 0.34, h + 0.08, 0.085, cx, cz, yaw, along - off, sy, sign * (face + 0.045), shutterColor);
      addHeroDetail(batcher, 0.34, h + 0.08, 0.085, cx, cz, yaw, along + off, sy, sign * (face + 0.045), shutterColor);
    }
  } else {
    const fx = sign * (face + 0.11);
    if (sills) addHeroDetail(batcher, 0.28, 0.13, w + 0.36, cx, cz, yaw, fx, sy - h * 0.5 - 0.08, along, trimColor);
    if (shutters) {
      const off = w * 0.5 + 0.24;
      addHeroDetail(batcher, 0.085, h + 0.08, 0.34, cx, cz, yaw, sign * (face + 0.045), sy, along - off, shutterColor);
      addHeroDetail(batcher, 0.085, h + 0.08, 0.34, cx, cz, yaw, sign * (face + 0.045), sy, along + off, shutterColor);
    }
  }
}

/** Framed entrance door with step and little brass handle on a ±Z facade. */
function addHeroDoor(batcher, { cx, cz, yaw = 0, faceZ, lx = 0, yBase = 0, width = 1.25, color = 0x5e4230, trimColor = 0xf5efe2 }) {
  addHeroDetail(batcher, width, 2.38, 0.18, cx, cz, yaw, lx, yBase + 1.22, faceZ + 0.07, color);
  addHeroDetail(batcher, 0.18, 2.72, 0.28, cx, cz, yaw, lx - width * 0.5 - 0.15, yBase + 1.36, faceZ + 0.09, trimColor);
  addHeroDetail(batcher, 0.18, 2.72, 0.28, cx, cz, yaw, lx + width * 0.5 + 0.15, yBase + 1.36, faceZ + 0.09, trimColor);
  addHeroDetail(batcher, width + 0.66, 0.22, 0.32, cx, cz, yaw, lx, yBase + 2.7, faceZ + 0.1, trimColor);
  addHeroDetail(batcher, width + 0.62, 0.16, 0.58, cx, cz, yaw, lx, yBase + 0.09, faceZ + 0.27, 0xcabfa6);
  addHeroDetail(batcher, 0.1, 0.13, 0.08, cx, cz, yaw, lx + width * 0.32, yBase + 1.22, faceZ + 0.17, 0xd9b96f);
}

/** Painted balcony with slab, brackets, rail and balusters on a +Z facade. */
function addHeroBalcony(batcher, { cx, cz, yaw = 0, faceZ, lx = 0, y, width = 2.4, color = 0xd4c7ae }) {
  const bz = faceZ + 0.45;
  addHeroDetail(batcher, width, 0.16, 0.9, cx, cz, yaw, lx, y, bz, color);
  addHeroDetail(batcher, width, 0.09, 0.1, cx, cz, yaw, lx, y + 0.92, bz + 0.4, 0x464644);
  const bars = 4;
  for (let i = 0; i < bars; i++) {
    const ox = -width * 0.5 + 0.12 + (i / (bars - 1)) * (width - 0.24);
    addHeroDetail(batcher, 0.075, 0.92, 0.075, cx, cz, yaw, lx + ox, y + 0.5, bz + 0.4, 0x464644);
  }
  addHeroDetail(batcher, 0.28, 0.42, 0.42, cx, cz, yaw, lx - width * 0.32, y - 0.35, bz - 0.28, 0x5f6f4e);
  addHeroDetail(batcher, 0.32, 0.16, 0.32, cx, cz, yaw, lx - width * 0.32, y - 0.09, bz - 0.28, 0xd97666);
}

/** Paired hanging shop/crest banners. */
function addHeroBanner(batcher, { cx, cz, yaw = 0, lx, yTop, lz, color = 0xb9433a, trim = 0xf1d78a }) {
  addHeroDetail(batcher, 0.1, 2.8, 0.1, cx, cz, yaw, lx, yTop + 1.4, lz, 0x4d4335);
  addHeroDetail(batcher, 0.95, 1.5, 0.07, cx, cz, yaw, lx + 0.50, yTop + 1.95, lz, color);
  addHeroDetail(batcher, 0.95, 0.16, 0.09, cx, cz, yaw, lx + 0.50, yTop + 1.2, lz, trim);
}

/**
 * Builds the 6 Hero Landmarks (H1..H6) matching SPEC.md Section 3.6A & EVAL_CRITERIA G2.3:
 * - H1: North 3-story Symmetrical Pink Palazzo (8, 0, -56)
 * - H2: East Curved Cream Building with 8-bay white arcade (56, 0, -16)
 * - H3: South Yellow Arch Skybridge + West/East flank buildings (-8, 0, 56)
 * - H4: South Classic Powder-Blue 3-Arch Facade (9.5, 0, 62)
 * - H5: South Pink Corner Turret Building (26, 0, 66)
 * - H6: West Bank Twin Turquoise-Spire Building (-86, 0, -16)
 */
export function buildHeroBuildings(batcher, colliders) {
  let buildingCount = 0;
  const footprints = [];

  // =========================================================================
  // H1: NORTH SYMMETRICAL 3-STORY PINK PALAZZO (8.0, 0.0, -56.0)
  // =========================================================================
  {
    const h1 = HERO_BUILDINGS_SPEC.H1_PALAZZO;
    const { x, z, w, h, d } = h1;

    // Main 3-story pink stucco block
    batcher.addBox('stucco', w, h, d, {
      x,
      y: h / 2,
      z,
      color: PALETTE.PINK_PALAZZO,
    });
    // Stone plinth & floor stringcourses
    batcher.addBox('stone', w + 0.4, 0.7, d + 0.4, {
      x,
      y: 0.35,
      z,
      color: PALETTE.PLAZA_STONE,
    });
    for (const cy of [4.6, 8.8, h - 0.1]) {
      batcher.addBox('stone', w + 0.65, 0.35, d + 0.65, {
        x,
        y: cy,
        z,
        color: PALETTE.TRIM_WHITE,
      });
    }

    // Projecting central pavilion (width 9.0m, +1.2m toward South plaza)
    batcher.addBox('stucco', 9.2, h + 0.8, 1.4, {
      x,
      y: (h + 0.8) / 2,
      z: z + d / 2 + 0.6,
      color: 0xe8a89c,
    });
    // Signature 2-story arched blue-grey central glass feature (#5D7E96)
    batcher.addBox('windowLit', 4.4, 6.2, 0.25, {
      x,
      y: 8.6,
      z: z + d / 2 + 1.28,
      color: PALETTE.BLUE_ACCENT,
    });
    // White arch frame around central glass feature
    batcher.addBox('stone', 5.0, 0.4, 0.35, {
      x,
      y: 11.85,
      z: z + d / 2 + 1.3,
      color: PALETTE.TRIM_WHITE,
    });
    batcher.addBox('stone', 0.45, 6.6, 0.35, { x: x - 2.35, y: 8.6, z: z + d / 2 + 1.3, color: PALETTE.TRIM_WHITE });
    batcher.addBox('stone', 0.45, 6.6, 0.35, { x: x + 2.35, y: 8.6, z: z + d / 2 + 1.3, color: PALETTE.TRIM_WHITE });

    // 7 ground-floor arcade bays on South facade
    const baySpacing = 4.3;
    for (let i = -3; i <= 3; i++) {
      const bx = x + i * baySpacing;
      const bz = z + d / 2 + (Math.abs(i) <= 1 ? 1.26 : 0.08);
      batcher.addBox('windowDark', 2.4, 3.6, 0.22, {
        x: bx,
        y: 2.0,
        z: bz,
        color: PALETTE.WINDOW_DARK,
      });
      // Stone pilaster between bays
      batcher.addBox('stone', 0.55, 4.2, 0.35, {
        x: bx + baySpacing / 2,
        y: 2.2,
        z: z + d / 2 + 0.12,
        color: PALETTE.PLAZA_STONE,
      });
    }

    // Upper floor symmetrical window grid (floors 2 & 3 on wings)
    for (const wy of [6.8, 10.9]) {
      for (const i of [-3, -2, 2, 3]) {
        const wx = x + i * baySpacing;
        const lit = (i + Math.round(wy)) % 2 === 0 ? 'windowLit' : 'windowDark';
        batcher.addBox(lit, 1.55, 2.3, 0.18, {
          x: wx,
          y: wy,
          z: z + d / 2 + 0.06,
          color: PALETTE.WINDOW_DARK,
        });
        batcher.addBox('stone', 1.85, 0.22, 0.28, {
          x: wx,
          y: wy - 1.22,
          z: z + d / 2 + 0.08,
          color: PALETTE.TRIM_WHITE,
        });
        // Rear windows on North side too
        batcher.addBox('windowDark', 1.55, 2.2, 0.18, {
          x: wx,
          y: wy,
          z: z - d / 2 - 0.06,
          color: PALETTE.WINDOW_DARK,
        });
      }
    }

    // Hero facade dressing: sills, shutters, side windows, grand doorway, balcony & banners
    const h1Shutter = 0x55778c;
    for (const wy of [6.8, 10.9]) {
      for (const i of [-3, -2, 2, 3]) {
        const wx = i * baySpacing;
        dressWindow(batcher, { cx: x, cz: z, yaw: 0, axis: 'z', sign: 1, face: d / 2, along: wx, y: wy, w: 1.55, h: 2.3, shutterColor: h1Shutter, sills: true, shutters: true });
        for (const sx of [-1, 1]) {
          const sideFace = sx * (w / 2 + 0.05);
          batcher.addBox('windowDark', 0.18, 2.2, 1.35, { x: x + sideFace, y: wy, z: z - 3.0, color: PALETTE.WINDOW_DARK });
          batcher.addBox('windowDark', 0.18, 2.2, 1.35, { x: x + sideFace, y: wy, z: z + 3.0, color: PALETTE.WINDOW_DARK });
          dressWindow(batcher, { cx: x, cz: z, yaw: 0, axis: 'x', sign: sx, face: w / 2, along: -3.0, y: wy, w: 1.35, h: 2.2, shutterColor: h1Shutter, sills: true, shutters: wy < 10.0 });
          dressWindow(batcher, { cx: x, cz: z, yaw: 0, axis: 'x', sign: sx, face: w / 2, along: 3.0, y: wy, w: 1.35, h: 2.2, shutterColor: h1Shutter, sills: true, shutters: wy < 10.0 });
        }
      }
    }
    addHeroDoor(batcher, { cx: x, cz: z, yaw: 0, faceZ: d / 2 + 1.3, lx: 0, width: 2.25, color: 0x5a4634 });
    addHeroDetail(batcher, 1.65, 0.16, 0.82, x, z, 0, 0, 3.85, d / 2 + 1.78, 0x4d7a76, { rx: 0.25 });
    addHeroDetail(batcher, 1.65, 0.16, 0.82, x, z, 0, -4.3, 3.85, d / 2 + 0.40, 0x9e463b, { rx: 0.25 });
    addHeroDetail(batcher, 1.65, 0.16, 0.82, x, z, 0, 4.3, 3.85, d / 2 + 0.40, 0x9e463b, { rx: 0.25 });
    addHeroBalcony(batcher, { cx: x, cz: z, yaw: 0, faceZ: d / 2 + 1.3, lx: 0, y: 5.0, width: 4.2 });
    for (const lx of [-2.5, 2.5]) {
      addHeroDetail(batcher, 0.22, 0.08, 0.32, x, z, 0, lx, 3.55, d / 2 + 1.46, 0x3a3731);
      batcher.addBox('lampGlow', 0.20, 0.32, 0.20, { x: x + lx, y: 3.32, z: z + d / 2 + 1.62, color: PALETTE.LAMP_GLOW });
    }
    addHeroBanner(batcher, { cx: x, cz: z, yaw: 0, lx: -14.8, yTop: h + 0.2, lz: d / 2 + 0.28, color: 0xb9433a });
    addHeroBanner(batcher, { cx: x, cz: z, yaw: 0, lx: 14.8, yTop: h + 0.2, lz: d / 2 + 0.28, color: 0x4d7a76 });
    for (let k = -5; k <= 5; k++) {
      if (k === 0) continue;
      addHeroDetail(batcher, 0.22, 0.62, 0.22, x, z, 0, k * 2.8, h + 0.66, d / 2 - 0.15, PALETTE.TRIM_WHITE);
    }

    // Roof balustrade & gentle vaulted glass/slate skylight crown
    batcher.addBox('stone', w + 0.2, 1.0, 0.38, { x, y: h + 0.5, z: z + d / 2 - 0.15, color: PALETTE.TRIM_WHITE });
    batcher.addBox('stone', w + 0.2, 1.0, 0.38, { x, y: h + 0.5, z: z - d / 2 + 0.15, color: PALETTE.TRIM_WHITE });
    batcher.addBox('stone', 0.38, 1.0, d, { x: x - w / 2 + 0.15, y: h + 0.5, z, color: PALETTE.TRIM_WHITE });
    batcher.addBox('stone', 0.38, 1.0, d, { x: x + w / 2 - 0.15, y: h + 0.5, z, color: PALETTE.TRIM_WHITE });
    // Low hipped terracotta inner roof + light skylight cupola
    batcher.addPyramid('roofTile', w - 1.8, 2.2, d - 1.8, {
      x,
      y: h + 1.1,
      z,
      color: PALETTE.ROOF_TILE_LIGHT,
    });
    batcher.addCylinder('verdigris', 2.4, 3.6, 1.4, 10, {
      x,
      y: h + 2.35,
      z,
      color: 0x7ca2ac,
    });

    colliders.addBox(x, z, w + 0.8, d + 2.2, 0);
    footprints.push({ x, z: z + 0.55, w: w + 1.0, d: d + 2.2, yaw: 0, group: 'H1' });
    buildingCount += 1;
  }

  // =========================================================================
  // H2: EAST CURVED CREAM 3-STORY BUILDING WITH WHITE ARCADE (56.0, 0.0, -16.0)
  // =========================================================================
  {
    const h2 = HERO_BUILDINGS_SPEC.H2_CREAM_CURVED;
    // Two angled wings creating a graceful crescent hugging East plaza.
    // Separated enough that the two volumes no longer interpenetrate; the
    // cylindrical knuckle at (55.5, -16) stitches them together cleanly.
    const wings = [
      { cx: 51.5, cz: -25.0, w: 15.2, d: h2.d, h: h2.h, yaw: -Math.PI * 0.66 },
      { cx: 56.0, cz: -7.2, w: 15.2, d: h2.d, h: h2.h, yaw: -Math.PI * 0.37 },
    ];

    for (let wIdx = 0; wIdx < wings.length; wIdx++) {
      const wing = wings[wIdx];
      // Main cream facade block
      batcher.addBox('stucco', wing.w, wing.h, wing.d, {
        x: wing.cx,
        y: wing.h / 2,
        z: wing.cz,
        ry: wing.yaw,
        color: PALETTE.CREAM_WALL,
      });
      // Cornices
      for (const cy of [4.3, 8.3, wing.h - 0.1]) {
        batcher.addBox('stone', wing.w + 0.45, 0.32, wing.d + 0.45, {
          x: wing.cx,
          y: cy,
          z: wing.cz,
          ry: wing.yaw,
          color: PALETTE.TRIM_WHITE,
        });
      }
      // 4 crisp ground-floor white-pillared arcade bays per wing (8 total) facing plaza (+Z local)
      for (let i = 0; i < 4; i++) {
        const lx = -wing.w / 2 + 2.0 + i * 3.7;
        const pArc = localToWorld(wing.cx, wing.cz, wing.yaw, lx, wing.d / 2 + 0.06);
        batcher.addBox('windowDark', 2.2, 3.5, 0.22, {
          x: pArc.x,
          y: 1.85,
          z: pArc.z,
          ry: wing.yaw,
          color: PALETTE.WINDOW_DARK,
        });
        // White arcade column beside bay
        const pCol = localToWorld(wing.cx, wing.cz, wing.yaw, lx - 1.8, wing.d / 2 + 0.22);
        batcher.addBox('stone', 0.55, 4.1, 0.55, {
          x: pCol.x,
          y: 2.05,
          z: pCol.z,
          ry: wing.yaw,
          color: PALETTE.TRIM_WHITE,
        });
        // Upper 2 floors of windows
        for (const wy of [6.4, 10.2]) {
          const pWin = localToWorld(wing.cx, wing.cz, wing.yaw, lx, wing.d / 2 + 0.08);
          batcher.addBox(i % 2 === 0 ? 'windowLit' : 'windowDark', 1.45, 2.05, 0.18, {
            x: pWin.x,
            y: wy,
            z: pWin.z,
            ry: wing.yaw,
            color: PALETTE.WINDOW_DARK,
          });
          dressWindow(batcher, {
            cx: wing.cx, cz: wing.cz, yaw: wing.yaw, axis: 'z', sign: 1, face: wing.d / 2,
            along: lx, y: wy, w: 1.45, h: 2.05, shutterColor: 0x4d7a76, sills: true, shutters: true,
          });
        }
        // Striped canvas awning over each arcade bay
        const awningCols = [0x9e463b, 0x4d7a76, 0xb07d35, 0x6a6687];
        addHeroDetail(batcher, 2.72, 0.13, 1.05, wing.cx, wing.cz, wing.yaw, lx, 4.02, wing.d / 2 + 0.52, awningCols[(i + wIdx) % awningCols.length], { rx: 0.24 });
        if (i % 2 === 0) {
          addHeroDetail(batcher, 1.68, 0.18, 0.32, wing.cx, wing.cz, wing.yaw, lx, 4.95, wing.d / 2 + 0.17, 0x654631);
          addHeroDetail(batcher, 0.28, 0.17, 0.25, wing.cx, wing.cz, wing.yaw, lx - 0.35, 5.1, wing.d / 2 + 0.17, 0xd97666);
          addHeroDetail(batcher, 0.28, 0.15, 0.25, wing.cx, wing.cz, wing.yaw, lx + 0.35, 5.09, wing.d / 2 + 0.17, 0xf0e4d0);
        }
      }
      // Warm lanterns at both ends of the arcade + a little iron balcony on the wing
      for (const endSign of [-1, 1]) {
        const llx = endSign * (wing.w / 2 - 1.0);
        addHeroDetail(batcher, 0.22, 0.08, 0.32, wing.cx, wing.cz, wing.yaw, llx, 4.32, wing.d / 2 + 0.28, 0x3a3731);
        const pLamp = localToWorld(wing.cx, wing.cz, wing.yaw, llx, wing.d / 2 + 0.43);
        batcher.addBox('lampGlow', 0.20, 0.30, 0.20, { x: pLamp.x, y: 4.1, z: pLamp.z, ry: wing.yaw, color: PALETTE.LAMP_GLOW });
      }
      addHeroBalcony(batcher, { cx: wing.cx, cz: wing.cz, yaw: wing.yaw, faceZ: wing.d / 2, lx: 0, y: 5.25, width: 2.6 });
      // Rear upper windows with simple sills (keeps the back of the crescent readable)
      for (const wy of [6.4, 10.2]) {
        for (let bi = 0; bi < 4; bi++) {
          const blx = -wing.w / 2 + 2.0 + bi * 3.7;
          const pBack = localToWorld(wing.cx, wing.cz, wing.yaw, blx, -wing.d / 2 - 0.06);
          batcher.addBox('windowDark', 1.45, 2.05, 0.18, { x: pBack.x, y: wy, z: pBack.z, ry: wing.yaw, color: PALETTE.WINDOW_DARK });
          dressWindow(batcher, { cx: wing.cx, cz: wing.cz, yaw: wing.yaw, axis: 'z', sign: -1, face: wing.d / 2, along: blx, y: wy, w: 1.45, h: 2.05, sills: true, shutters: false });
        }
      }
      // Low hipped terracotta roof
      batcher.addPyramid('roofTile', wing.w + 0.8, 2.8, wing.d + 0.8, {
        x: wing.cx,
        y: wing.h + 1.4,
        z: wing.cz,
        ry: wing.yaw,
        color: PALETTE.ROOF_TILE,
      });

      colliders.addBox(wing.cx, wing.cz, wing.w + 0.6, wing.d + 0.6, wing.yaw);
      footprints.push({ x: wing.cx, z: wing.cz, w: wing.w + 0.8, d: wing.d + 0.8, yaw: wing.yaw, group: 'H2' });
    }

    // Center curved knuckle cylinder joining the two wings seamlessly
    batcher.addCylinder('stucco', 5.9, 5.9, h2.h, 14, {
      x: h2.x - 0.5,
      y: h2.h / 2,
      z: h2.z,
      color: PALETTE.CREAM_WALL,
    });
    batcher.addCylinder('roofTile', 1.2, 6.2, 2.7, 14, {
      x: h2.x - 0.5,
      y: h2.h + 1.35,
      z: h2.z,
      color: PALETTE.ROOF_TILE,
    });
    // Knuckle windows looking toward the plaza
    for (const deg of [125, 180, 235]) {
      const theta = (deg * Math.PI) / 180;
      for (const wy of [6.4, 10.2]) {
        const wx = h2.x - 0.5 + Math.cos(theta) * 5.96;
        const wz = h2.z + Math.sin(theta) * 5.96;
        const ry = Math.PI / 2 - theta;
        batcher.addBox('windowDark', 1.22, 2.05, 0.16, { x: wx, y: wy, z: wz, ry, color: PALETTE.WINDOW_DARK });
        const sx = h2.x - 0.5 + Math.cos(theta) * 6.07;
        const sz = h2.z + Math.sin(theta) * 6.07;
        batcher.addBox('detail', 1.5, 0.13, 0.26, { x: sx, y: wy - 1.08, z: sz, ry, color: PALETTE.TRIM_WHITE });
        const rr = 6.04;
        for (const side of [-1, 1]) {
          const tx = -Math.sin(theta) * side * 0.88;
          const tz = Math.cos(theta) * side * 0.88;
          batcher.addBox('detail', 0.31, 2.13, 0.08, {
            x: sx + tx, y: wy, z: sz + tz, ry, color: 0x4d7a76,
          });
        }
      }
    }
    colliders.addCircle(h2.x - 0.5, h2.z, 6.15);
    footprints.push({ x: h2.x - 0.5, z: h2.z, w: 12.6, d: 12.6, yaw: 0, group: 'H2' });
    buildingCount += 1;
  }

  // =========================================================================
  // H3: SOUTH YELLOW ARCH SKYBRIDGE CONNECTING TWO FLANK BUILDINGS (-8.0, 0.0, 56.0)
  // =========================================================================
  {
    const h3 = HERO_BUILDINGS_SPEC.H3_YELLOW_ARCH;
    // West flank house (-18, 0, 56) — coral-ochre townhouse
    batcher.addBox('stucco', 11.5, 11.2, 11.0, {
      x: h3.westX,
      y: 5.6,
      z: h3.z,
      color: PALETTE.PEACH_WALL,
    });
    batcher.addGableRoof('roofTile', 12.2, 3.0, 11.6, {
      x: h3.westX,
      y: 11.2,
      z: h3.z,
      color: PALETTE.ROOF_TILE,
    });
    for (const wy of [4.2, 8.0]) {
      for (const wxOff of [-3.2, 0, 3.2]) {
        batcher.addBox('windowLit', 1.4, 2.0, 0.18, {
          x: h3.westX + wxOff,
          y: wy,
          z: h3.z + 5.56,
          color: PALETTE.WINDOW_DARK,
        });
      }
    }
    colliders.addBox(h3.westX, h3.z, 11.8, 11.2, 0);
    colliders.addBox(h3.x - 3.35, h3.z, 1.95, h3.spanD, 0);
    colliders.addBox(h3.x + 3.35, h3.z, 1.95, h3.spanD, 0);

    // East flank house (1.0, 0, 56) — ochre yellow townhouse
    batcher.addBox('stucco', 9.0, 10.6, 10.5, {
      x: h3.eastX,
      y: 5.3,
      z: h3.z,
      color: PALETTE.OCHRE_YELLOW,
    });
    batcher.addGableRoof('roofTile', 9.6, 2.8, 11.0, {
      x: h3.eastX,
      y: 10.6,
      z: h3.z,
      color: PALETTE.ROOF_TILE_LIGHT,
    });
    for (const wy of [4.0, 7.6]) {
      for (const wxOff of [-2.2, 2.2]) {
        batcher.addBox('windowDark', 1.4, 2.0, 0.18, {
          x: h3.eastX + wxOff,
          y: wy,
          z: h3.z + 5.3,
          color: PALETTE.WINDOW_DARK,
        });
      }
    }
    colliders.addBox(h3.eastX, h3.z, 9.2, 10.8, 0);

    // Signature Yellow Skybridge spanning x = -12.2 .. -3.5 with OPEN walkthrough arch (y = 0..4.2m)
    const archCenterX = h3.x;
    const upperH = h3.topH - h3.archH; // 4.6m
    // Side arch piers leaving 4.8m clear walkway in center
    batcher.addBox('stucco', 1.85, h3.archH, h3.spanD, {
      x: archCenterX - 3.35,
      y: h3.archH / 2,
      z: h3.z,
      color: PALETTE.OCHRE_YELLOW,
    });
    batcher.addBox('stucco', 1.85, h3.archH, h3.spanD, {
      x: archCenterX + 3.35,
      y: h3.archH / 2,
      z: h3.z,
      color: PALETTE.OCHRE_YELLOW,
    });
    // Arch spandrel corners (angled haunches)
    batcher.addBox('stone', 1.1, 1.1, h3.spanD + 0.16, {
      x: archCenterX - 2.1,
      y: h3.archH - 0.4,
      z: h3.z,
      rz: 0.78,
      color: PALETTE.PLAZA_STONE,
    });
    batcher.addBox('stone', 1.1, 1.1, h3.spanD + 0.16, {
      x: archCenterX + 2.1,
      y: h3.archH - 0.4,
      z: h3.z,
      rz: -0.78,
      color: PALETTE.PLAZA_STONE,
    });

    // Upper ochre-yellow gallery bridging across the street (y = 4.2 .. 8.8m)
    batcher.addBox('stucco', h3.spanW + 0.4, upperH, h3.spanD, {
      x: archCenterX,
      y: h3.archH + upperH / 2,
      z: h3.z,
      color: PALETTE.OCHRE_YELLOW,
    });
    // Cream cornice & white-framed gallery windows on North & South faces
    batcher.addBox('stone', h3.spanW + 0.8, 0.35, h3.spanD + 0.4, {
      x: archCenterX,
      y: h3.archH + 0.15,
      z: h3.z,
      color: PALETTE.TRIM_WHITE,
    });
    batcher.addBox('stone', h3.spanW + 0.8, 0.35, h3.spanD + 0.4, {
      x: archCenterX,
      y: h3.topH,
      z: h3.z,
      color: PALETTE.TRIM_WHITE,
    });
    for (const faceZ of [-1, 1]) {
      for (const wx of [-1.7, 1.7]) {
        batcher.addBox('windowLit', 1.45, 2.2, 0.2, {
          x: archCenterX + wx,
          y: h3.archH + upperH * 0.52,
          z: h3.z + faceZ * (h3.spanD / 2 + 0.05),
          color: PALETTE.WINDOW_DARK,
        });
      }
    }
    // Pitched terracotta tile roof over yellow skybridge
    batcher.addGableRoof('roofTile', h3.spanW + 0.8, 2.2, h3.spanD + 0.7, {
      x: archCenterX,
      y: h3.topH + 0.12,
      z: h3.z,
      color: PALETTE.ROOF_TILE,
    });
    // Rich street-facing dressing for the yellow skybridge ensemble
    const h3Shutter = 0x4d7a76;
    for (const wy of [4.2, 8.0]) {
      for (const ox of [-3.2, 0, 3.2]) {
        dressWindow(batcher, { cx: h3.westX, cz: h3.z, yaw: 0, axis: 'z', sign: 1, face: 5.5, along: ox, y: wy, w: 1.4, h: 2.0, shutterColor: h3Shutter, sills: true, shutters: wy > 5 });
      }
    }
    for (const wy of [4.0, 7.6]) {
      for (const ox of [-2.2, 2.2]) {
        dressWindow(batcher, { cx: h3.eastX, cz: h3.z, yaw: 0, axis: 'z', sign: 1, face: 5.25, along: ox, y: wy, w: 1.4, h: 2.0, shutterColor: 0x8f4738, sills: true, shutters: wy > 5 });
      }
    }
    addHeroDoor(batcher, { cx: h3.westX, cz: h3.z, faceZ: 5.5, lx: 0, width: 1.22, color: 0x5e4230 });
    addHeroDoor(batcher, { cx: h3.eastX, cz: h3.z, faceZ: 5.25, lx: 0, width: 1.18, color: 0x3f5a68 });
    // Rear (-Z) windows on the two flank houses
    for (const wy of [4.2, 8.0]) {
      for (const ox of [-3.2, 0, 3.2]) {
        addHeroDetail(batcher, 1.4, 2.0, 0.18, h3.westX, h3.z, 0, ox, wy, -5.56, PALETTE.WINDOW_DARK);
        dressWindow(batcher, { cx: h3.westX, cz: h3.z, yaw: 0, axis: 'z', sign: -1, face: 5.5, along: ox, y: wy, w: 1.4, h: 2.0, sills: true, shutters: false });
      }
    }
    for (const wy of [4.0, 7.6]) {
      for (const ox of [-2.2, 2.2]) {
        addHeroDetail(batcher, 1.4, 2.0, 0.18, h3.eastX, h3.z, 0, ox, wy, -5.31, PALETTE.WINDOW_DARK);
        dressWindow(batcher, { cx: h3.eastX, cz: h3.z, yaw: 0, axis: 'z', sign: -1, face: 5.25, along: ox, y: wy, w: 1.4, h: 2.0, sills: true, shutters: false });
      }
    }
    // Outer side windows on the two flank houses
    for (const sx of [-1, 1]) {
      const house = sx < 0 ? { cx: h3.westX, face: 5.75, ys: [4.2, 8.0] } : { cx: h3.eastX, face: 4.5, ys: [4.0, 7.6] };
      const faceSign = sx;
      for (const wy of house.ys) {
        for (const oz of [-2.5, 2.5]) {
          addHeroDetail(batcher, 0.16, 1.95, 1.35, house.cx, h3.z, 0, faceSign * (house.face + 0.05), wy, oz, PALETTE.WINDOW_DARK);
          dressWindow(batcher, { cx: house.cx, cz: h3.z, yaw: 0, axis: 'x', sign: faceSign, face: house.face, along: oz, y: wy, w: 1.35, h: 1.95, shutterColor: sx < 0 ? h3Shutter : 0x8f4738, sills: true, shutters: true });
        }
      }
    }
    // Sills, shutters & flower boxes on the gallery windows above the arch
    for (const faceSign of [-1, 1]) {
      for (const wx of [-1.7, 1.7]) {
        dressWindow(batcher, { cx: archCenterX, cz: h3.z, yaw: 0, axis: 'z', sign: faceSign, face: h3.spanD / 2, along: wx, y: h3.archH + upperH * 0.52, w: 1.45, h: 2.2, shutterColor: 0x55778c, sills: true, shutters: true });
      }
    }
    // Hanging market sign under the arch + bunting banners on the gallery
    addHeroDetail(batcher, 2.1, 0.68, 0.14, archCenterX, h3.z, 0, 0, 3.72, h3.spanD / 2 + 0.18, 0x6b4a31);
    addHeroDetail(batcher, 2.25, 0.11, 0.18, archCenterX, h3.z, 0, 0, 4.08, h3.spanD / 2 + 0.2, 0xd9b96f);
    addHeroDetail(batcher, 0.07, 0.45, 0.07, archCenterX, h3.z, 0, -0.75, 4.25, h3.spanD / 2 + 0.18, 0x3a3731);
    addHeroDetail(batcher, 0.07, 0.45, 0.07, archCenterX, h3.z, 0, 0.75, 4.25, h3.spanD / 2 + 0.18, 0x3a3731);
    for (const lx of [-3.0, 3.0]) {
      addHeroDetail(batcher, 0.85, 1.35, 0.07, archCenterX, h3.z, 0, lx, 6.55, h3.spanD / 2 + 0.1, lx < 0 ? 0xb9433a : 0x4d7a76);
    }
    for (const lx of [-2.9, -1.6, 0, 1.6, 2.9]) {
      addHeroDetail(batcher, 0.54, 0.18, 0.3, archCenterX, h3.z, 0, lx, 5.26, h3.spanD / 2 + 0.17, 0x5b6f4e);
    }
    addHeroDetail(batcher, 0.22, 0.08, 0.32, archCenterX, h3.z, 0, -1.35, 3.0, 3.18, 0x3a3731);
    batcher.addBox('lampGlow', 0.2, 0.3, 0.2, { x: archCenterX - 1.35, y: 2.78, z: h3.z + 3.32, color: PALETTE.LAMP_GLOW });
    addHeroDetail(batcher, 0.22, 0.08, 0.32, archCenterX, h3.z, 0, 1.35, 3.0, 3.18, 0x3a3731);
    batcher.addBox('lampGlow', 0.2, 0.3, 0.2, { x: archCenterX + 1.35, y: 2.78, z: h3.z + 3.32, color: PALETTE.LAMP_GLOW });

    footprints.push(
      { x: h3.westX, z: h3.z, w: 12.0, d: 11.8, yaw: 0, group: 'H3' },
      { x: h3.eastX, z: h3.z, w: 9.8, d: 11.3, yaw: 0, group: 'H3' },
      { x: archCenterX, z: h3.z, w: 9.6, d: 6.8, yaw: 0, group: 'H3' }
    );
    buildingCount += 3;
  }

  // =========================================================================
  // H4: SOUTH CLASSIC POWDER-BLUE 3-ARCH FACADE (9.5, 0.0, 62.0)
  // =========================================================================
  {
    const h4 = HERO_BUILDINGS_SPEC.H4_BLUE_CLASSIC;
    const { x, z, w, h, d } = h4;

    batcher.addBox('stucco', w, h, d, {
      x,
      y: h / 2,
      z,
      color: PALETTE.PASTEL_BLUE,
    });
    // White classical trim moldings & pilasters
    for (const cy of [4.8, 9.0, h - 0.1]) {
      batcher.addBox('stone', w + 0.5, 0.36, d + 0.5, {
        x,
        y: cy,
        z,
        color: PALETTE.TRIM_WHITE,
      });
    }
    // 3 ground-floor dark recessed arches (center 4.2m high, sides 3.2m high) on South (+Z)
    batcher.addBox('windowDark', 2.8, 4.2, 0.24, {
      x,
      y: 2.1,
      z: z + d / 2 + 0.06,
      color: PALETTE.WINDOW_DARK,
    });
    for (const sx of [-4.4, 4.4]) {
      batcher.addBox('windowDark', 2.2, 3.2, 0.24, {
        x: x + sx,
        y: 1.6,
        z: z + d / 2 + 0.06,
        color: PALETTE.WINDOW_DARK,
      });
    }
    // 2nd floor central iron-railed balcony & tall French door
    batcher.addBox('stone', 4.4, 0.26, 1.3, {
      x,
      y: 5.0,
      z: z + d / 2 + 0.65,
      color: PALETTE.TRIM_WHITE,
    });
    batcher.addBox('windowDark', 4.3, 0.85, 0.12, {
      x,
      y: 5.55,
      z: z + d / 2 + 1.24,
      color: 0x262d33,
    });
    for (const wy of [6.9, 10.9]) {
      for (const sx of [-4.4, 0, 4.4]) {
        batcher.addBox(sx === 0 ? 'windowLit' : 'windowDark', 1.7, 2.35, 0.2, {
          x: x + sx,
          y: wy,
          z: z + d / 2 + 0.08,
          color: PALETTE.WINDOW_DARK,
        });
        batcher.addBox('stone', 2.05, 0.22, 0.26, {
          x: x + sx,
          y: wy + 1.25,
          z: z + d / 2 + 0.1,
          color: PALETTE.TRIM_WHITE,
        });
      }
    }
    // Hero window dressing, central double door, balcony rail & side facades
    const h4Shutter = 0x4d7a76;
    for (const wy of [6.9, 10.9]) {
      for (const sx of [-4.4, 0, 4.4]) {
        dressWindow(batcher, { cx: x, cz: z, yaw: 0, axis: 'z', sign: 1, face: d / 2, along: sx, y: wy, w: 1.7, h: 2.35, shutterColor: h4Shutter, sills: true, shutters: sx !== 0 });
      }
      for (const side of [-1, 1]) {
        for (const oz of [-2.8, 2.8]) {
          batcher.addBox('windowDark', 0.16, 2.25, 1.35, { x: x + side * (w / 2 + 0.05), y: wy, z: z + oz, color: PALETTE.WINDOW_DARK });
          dressWindow(batcher, { cx: x, cz: z, yaw: 0, axis: 'x', sign: side, face: w / 2, along: oz, y: wy, w: 1.35, h: 2.25, shutterColor: h4Shutter, sills: true, shutters: true });
        }
      }
    }
    // Rear (-Z) facade: ground arches + upper windows with sills
    for (const sx of [-4.4, 0, 4.4]) {
      addHeroDetail(batcher, sx === 0 ? 2.4 : 2.1, 3.5, 0.18, x, z, 0, sx, 1.86, -d / 2 - 0.06, PALETTE.WINDOW_DARK);
      addHeroDetail(batcher, (sx === 0 ? 2.4 : 2.1) + 0.36, 0.14, 0.26, x, z, 0, sx, 0.12, -d / 2 - 0.13, PALETTE.TRIM_WHITE);
    }
    for (const wy of [6.9, 10.9]) {
      for (const sx of [-4.4, 0, 4.4]) {
        addHeroDetail(batcher, 1.7, 2.35, 0.18, x, z, 0, sx, wy, -d / 2 - 0.06, PALETTE.WINDOW_DARK);
        dressWindow(batcher, { cx: x, cz: z, yaw: 0, axis: 'z', sign: -1, face: d / 2, along: sx, y: wy, w: 1.7, h: 2.35, sills: true, shutters: false });
      }
    }

    // Grand arched double door + gold accents
    addHeroDetail(batcher, 2.5, 3.55, 0.18, x, z, 0, 0, 1.82, d / 2 + 0.16, 0x4d3b30);
    addHeroDetail(batcher, 0.12, 3.55, 0.22, x, z, 0, 0, 1.82, d / 2 + 0.18, 0xc8a15c);
    addHeroDetail(batcher, 0.9, 0.16, 0.12, x, z, 0, -0.7, 2.65, d / 2 + 0.27, 0xc8a15c);
    addHeroDetail(batcher, 0.9, 0.16, 0.12, x, z, 0, 0.7, 2.65, d / 2 + 0.27, 0xc8a15c);
    addHeroDetail(batcher, 3.2, 0.2, 0.72, x, z, 0, 0, 0.1, d / 2 + 0.4, 0xcfc3aa);
    addHeroDetail(batcher, 3.7, 0.16, 1.0, x, z, 0, 0, -0.08, d / 2 + 0.62, 0xcfc3aa);
    for (const lx of [-2.35, 2.35]) {
      addHeroDetail(batcher, 0.22, 0.08, 0.32, x, z, 0, lx, 3.62, d / 2 + 0.24, 0x3a3731);
      batcher.addBox('lampGlow', 0.2, 0.3, 0.2, { x: x + lx, y: 3.4, z: z + d / 2 + 0.38, color: PALETTE.LAMP_GLOW });
    }
    // Iron rail on the existing second-floor balcony slab
    addHeroDetail(batcher, 4.32, 0.09, 0.09, x, z, 0, 0, 5.98, d / 2 + 1.3, 0x40433f);
    for (const lx of [-2.05, -1.2, -0.4, 0.4, 1.2, 2.05]) {
      addHeroDetail(batcher, 0.075, 0.98, 0.075, x, z, 0, lx, 5.51, d / 2 + 1.3, 0x40433f);
    }
    // Flower boxes on the upper windows
    for (const lx of [-4.4, 4.4]) {
      addHeroDetail(batcher, 1.96, 0.18, 0.3, x, z, 0, lx, 9.5, d / 2 + 0.23, 0x654631);
      addHeroDetail(batcher, 0.32, 0.16, 0.26, x, z, 0, lx - 0.4, 9.65, d / 2 + 0.23, 0xd97666);
      addHeroDetail(batcher, 0.3, 0.15, 0.25, x, z, 0, lx + 0.36, 9.64, d / 2 + 0.23, 0xf0e4d0);
    }
    // Gold pediment medallion + roof finial + flanking red banners
    addHeroDetail(batcher, 0.95, 0.95, 0.16, x, z, 0, 0, h + 1.85, d / 2 + 0.22, 0xd9b96f);
    addHeroDetail(batcher, 0.55, 0.55, 0.18, x, z, 0, 0, h + 1.85, d / 2 + 0.28, 0x4d7a76);
    addHeroBanner(batcher, { cx: x, cz: z, yaw: 0, lx: -5.6, yTop: h + 0.55, lz: d / 2 + 0.18, color: 0xb9433a });
    addHeroBanner(batcher, { cx: x, cz: z, yaw: 0, lx: 5.6, yTop: h + 0.55, lz: d / 2 + 0.18, color: 0xb9433a });

    // Stepped curved classical white-rimmed pediment crowning South facade
    batcher.addBox('stucco', 9.2, 1.6, 0.9, { x, y: h + 0.8, z: z + d / 2 - 0.3, color: PALETTE.PASTEL_BLUE });
    batcher.addBox('stucco', 5.6, 1.4, 0.9, { x, y: h + 2.1, z: z + d / 2 - 0.3, color: PALETTE.PASTEL_BLUE });
    batcher.addBox('stone', 9.8, 0.3, 1.1, { x, y: h + 1.65, z: z + d / 2 - 0.3, color: PALETTE.TRIM_WHITE });
    batcher.addBox('stone', 6.2, 0.3, 1.1, { x, y: h + 2.85, z: z + d / 2 - 0.3, color: PALETTE.TRIM_WHITE });

    // Slate/terracotta hipped roof behind pediment
    batcher.addGableRoof('slate', w + 0.4, 2.9, d - 0.8, {
      x,
      y: h,
      z: z - 0.4,
      color: PALETTE.ROOF_SLATE,
    });

    colliders.addBox(x, z, w + 0.6, d + 1.4, 0);
    footprints.push({ x, z, w: w + 1.1, d: d + 1.7, yaw: 0, group: 'H4' });
    buildingCount += 1;
  }

  // =========================================================================
  // H5: SOUTH PINK CORNER TURRET BUILDING (30.5, 0.0, 66.0)
  // =========================================================================
  {
    const h5 = HERO_BUILDINGS_SPEC.H5_PINK_TURRET;
    const { x, z, w, h, d, turretR } = h5;

    // Main terracotta-pink 3-story house
    batcher.addBox('stucco', w, h, d, {
      x,
      y: h / 2,
      z,
      color: PALETTE.TERRACOTTA_WALL,
    });
    batcher.addBox('stone', w + 0.45, 0.35, d + 0.45, {
      x,
      y: h - 0.1,
      z,
      color: PALETTE.TRIM_WHITE,
    });
    batcher.addGableRoof('roofTile', w + 0.9, 3.2, d + 0.9, {
      x,
      y: h,
      z,
      color: PALETTE.ROOF_TILE,
    });

    // Cylindrical projecting corner bay turret on SW corner (signature powder-blue/coral accent)
    const tx = x - w / 2 + 0.8;
    const tz = z + d / 2 - 0.8;
    batcher.addCylinder('stucco', turretR, turretR, h + 1.4, 14, {
      x: tx,
      y: (h + 1.4) / 2,
      z: tz,
      color: PALETTE.BLUE_ACCENT,
    });
    batcher.addCylinder('stone', turretR + 0.28, turretR + 0.28, 0.35, 14, {
      x: tx,
      y: h + 1.4,
      z: tz,
      color: PALETTE.TRIM_WHITE,
    });
    // Conical turquoise/slate turret roof
    batcher.addCylinder('verdigris', 0.1, turretR + 0.45, 3.8, 14, {
      x: tx,
      y: h + 3.4,
      z: tz,
      color: PALETTE.VERDIGRIS,
    });

    // Facade windows on South & East faces
    for (const wy of [3.8, 7.6, 10.6]) {
      for (const ox of [-1.5, 2.2, 5.0]) {
        batcher.addBox(ox === 2.2 ? 'windowLit' : 'windowDark', 1.4, 1.95, 0.2, {
          x: x + ox,
          y: wy,
          z: z + d / 2 + 0.06,
          color: PALETTE.WINDOW_DARK,
        });
      }
    }

    // Facade dressing: window sills/shutters, side windows, central door + balcony
    const h5Shutter = 0x8f4738;
    for (const wy of [3.8, 7.6, 10.6]) {
      for (const ox of [-1.5, 2.2, 5.0]) {
        dressWindow(batcher, { cx: x, cz: z, yaw: 0, axis: 'z', sign: 1, face: d / 2, along: ox, y: wy, w: 1.4, h: 1.95, shutterColor: h5Shutter, sills: true, shutters: ox !== 2.2 && wy < 10.0 });
      }
    }
    for (const side of [-1, 1]) {
      for (const wy of [7.6, 10.6]) {
        for (const oz of [-2.4, 2.4]) {
          batcher.addBox('windowDark', 0.16, 1.9, 1.3, { x: x + side * (w / 2 + 0.05), y: wy, z: z + oz, color: PALETTE.WINDOW_DARK });
          dressWindow(batcher, { cx: x, cz: z, yaw: 0, axis: 'x', sign: side, face: w / 2, along: oz, y: wy, w: 1.3, h: 1.9, shutterColor: h5Shutter, sills: true, shutters: side > 0 });
        }
      }
    }
    addHeroDoor(batcher, { cx: x, cz: z, faceZ: d / 2, lx: 2.2, width: 1.28, color: 0x3f5a68 });
    addHeroBalcony(batcher, { cx: x, cz: z, yaw: 0, faceZ: d / 2, lx: 2.2, y: 5.92, width: 2.6 });
    // Rear (-Z) facade windows
    for (const wy of [3.8, 7.6, 10.6]) {
      for (const ox of [-4.0, 0, 4.0]) {
        addHeroDetail(batcher, 1.36, 1.95, 0.18, x, z, 0, ox, wy, -d / 2 - 0.06, PALETTE.WINDOW_DARK);
        dressWindow(batcher, { cx: x, cz: z, yaw: 0, axis: 'z', sign: -1, face: d / 2, along: ox, y: wy, w: 1.36, h: 1.95, sills: true, shutters: ox !== 0 && wy < 10.0 });
      }
    }
    for (const ox of [-1.5, 5.0]) {
      addHeroDetail(batcher, 1.7, 0.17, 0.3, x, z, 0, ox, 5.95, d / 2 + 0.21, 0x654631);
      addHeroDetail(batcher, 0.27, 0.16, 0.24, x, z, 0, ox - 0.3, 6.09, d / 2 + 0.21, 0xe5b03f);
      addHeroDetail(batcher, 0.25, 0.15, 0.23, x, z, 0, ox + 0.3, 6.08, d / 2 + 0.21, 0xd85f59);
    }
    for (const lx of [0.65, 3.75]) {
      addHeroDetail(batcher, 0.22, 0.08, 0.32, x, z, 0, lx, 3.28, d / 2 + 0.28, 0x3a3731);
      batcher.addBox('lampGlow', 0.2, 0.3, 0.2, { x: x + lx, y: 3.06, z: z + d / 2 + 0.42, color: PALETTE.LAMP_GLOW });
    }
    // Turret windows & gold finial
    for (const deg of [45, 90, 135, 180, 225]) {
      const theta = (deg * Math.PI) / 180;
      for (const wy of [5.0, 8.8]) {
        const wp = { x: tx + Math.cos(theta) * (turretR + 0.06), z: tz + Math.sin(theta) * (turretR + 0.06) };
        const ry = Math.PI / 2 - theta;
        batcher.addBox('windowDark', 0.95, 1.7, 0.14, { x: wp.x, y: wy, z: wp.z, ry, color: PALETTE.WINDOW_DARK });
        batcher.addBox('detail', 1.22, 0.12, 0.24, { x: tx + Math.cos(theta) * (turretR + 0.17), y: wy - 0.92, z: tz + Math.sin(theta) * (turretR + 0.17), ry, color: PALETTE.TRIM_WHITE });
        if (deg === 90 || deg === 180) {
          batcher.addBox('detail', 0.3, 1.76, 0.075, { x: wp.x - Math.sin(theta) * 0.67, y: wy, z: wp.z + Math.cos(theta) * 0.67, ry, color: h5Shutter });
          batcher.addBox('detail', 0.3, 1.76, 0.075, { x: wp.x + Math.sin(theta) * 0.67, y: wy, z: wp.z - Math.cos(theta) * 0.67, ry, color: h5Shutter });
        }
      }
    }
    addHeroDetail(batcher, 0.16, 0.95, 0.16, tx, tz, 0, 0, h + 5.72, 0, 0xd9b96f);
    addHeroDetail(batcher, 0.42, 0.42, 0.42, tx, tz, 0, 0, h + 5.18, 0, 0xd9b96f);

    colliders.addBox(x, z, w + 1.6, d + 1.6, 0);
    colliders.addCircle(tx, tz, turretR + 0.35);
    footprints.push(
      { x, z, w: w + 1.9, d: d + 1.9, yaw: 0, group: 'H5' },
      { x: tx, z: tz, w: (turretR + 0.2) * 2, d: (turretR + 0.2) * 2, yaw: 0, group: 'H5' }
    );
    buildingCount += 1;
  }

  // =========================================================================
  // H6: WEST BANK TWIN VERDIGRIS SPIRE BUILDING (-86.0, 0.0, -16.0)
  // =========================================================================
  {
    const h6 = HERO_BUILDINGS_SPEC.H6_WEST_TWIN_SPIRE;
    const { x, z, w, h, d, yaw } = h6;

    // Main terracotta brick 3-story body facing ESE toward Central Bridge
    batcher.addBox('stucco', w, h, d, {
      x,
      y: h / 2,
      z,
      ry: yaw,
      color: PALETTE.TERRACOTTA_WALL,
    });
    batcher.addBox('stone', w + 0.5, 0.4, d + 0.5, {
      x,
      y: h - 0.1,
      z,
      ry: yaw,
      color: PALETTE.PLAZA_STONE,
    });
    batcher.addGableRoof('roofTile', w + 0.6, 2.8, d + 0.6, {
      x,
      y: h,
      z,
      ry: yaw,
      color: PALETTE.ROOF_TILE_DARK,
    });

    // Arched windows facing the river (+X local face)
    for (let i = -2; i <= 2; i++) {
      const pG = localToWorld(x, z, yaw, w / 2 + 0.06, i * 2.2);
      batcher.addBox('windowDark', 0.2, 3.0, 1.35, {
        x: pG.x,
        y: 1.7,
        z: pG.z,
        ry: yaw,
        color: PALETTE.WINDOW_DARK,
      });
      for (const wy of [5.8, 9.2]) {
        const pW = localToWorld(x, z, yaw, w / 2 + 0.06, i * 2.2);
        batcher.addBox(i % 2 === 0 ? 'windowLit' : 'windowDark', 0.18, 1.9, 1.15, {
          x: pW.x,
          y: wy,
          z: pW.z,
          ry: yaw,
          color: PALETTE.WINDOW_DARK,
        });
      }
    }

    // Twin prominent square towers (4.4 x 4.4m) rising to 19.5m & 17.5m with pointed turquoise spires!
    const towers = [
      { lx: 4.5, lz: -5.4, shaftTop: 14.5, spireH: 5.4 }, // North-East spire (total 19.9m)
      { lx: 4.5, lz: 5.4, shaftTop: 13.0, spireH: 4.8 },  // South-East spire (total 17.8m)
    ];
    for (const tw of towers) {
      const wp = localToWorld(x, z, yaw, tw.lx, tw.lz);
      // Terracotta tower shaft
      batcher.addBox('stucco', 4.4, tw.shaftTop, 4.4, {
        x: wp.x,
        y: tw.shaftTop / 2,
        z: wp.z,
        ry: yaw,
        color: PALETTE.TERRACOTTA_WALL,
      });
      // Stone cornice collar
      batcher.addBox('stone', 4.9, 0.45, 4.9, {
        x: wp.x,
        y: tw.shaftTop,
        z: wp.z,
        ry: yaw,
        color: PALETTE.PLAZA_STONE,
      });
      // Upper arched tower windows on all 4 sides
      batcher.addBox('windowLit', 4.54, 1.8, 1.15, {
        x: wp.x,
        y: tw.shaftTop - 1.9,
        z: wp.z,
        ry: yaw,
        color: PALETTE.WINDOW_DARK,
      });
      batcher.addBox('windowLit', 1.15, 1.8, 4.54, {
        x: wp.x,
        y: tw.shaftTop - 1.9,
        z: wp.z,
        ry: yaw,
        color: PALETTE.WINDOW_DARK,
      });
      // Pointed turquoise verdigris spire
      batcher.addPyramid('verdigris', 5.1, tw.spireH, 5.1, {
        x: wp.x,
        y: tw.shaftTop + 0.2 + tw.spireH / 2,
        z: wp.z,
        ry: yaw,
        color: PALETTE.VERDIGRIS,
      });
      // Spire finial pin
      batcher.addCylinder('verdigris', 0.05, 0.12, 1.1, 6, {
        x: wp.x,
        y: tw.shaftTop + tw.spireH + 0.7,
        z: wp.z,
        color: PALETTE.VERDIGRIS_LIGHT,
      });
    }

    // Window dressing on the river-facing (+X) facade
    const h6Shutter = 0x4d7a76;
    for (const wy of [5.8, 9.2]) {
      for (let i = -2; i <= 2; i++) {
        dressWindow(batcher, { cx: x, cz: z, yaw, axis: 'x', sign: 1, face: w / 2, along: i * 2.2, y: wy, w: 1.15, h: 1.9, shutterColor: h6Shutter, sills: true, shutters: true });
      }
    }
    for (let i = -2; i <= 2; i++) {
      dressWindow(batcher, { cx: x, cz: z, yaw, axis: 'x', sign: 1, face: w / 2, along: i * 2.2, y: 1.7, w: 1.35, h: 3.0, shutterColor: h6Shutter, sills: true, shutters: false });
    }
    // Back (-X) windows + ground floor
    for (const wy of [1.7, 5.8, 9.2]) {
      const hWin = wy < 3 ? 3.0 : 1.9;
      const wWin = wy < 3 ? 1.35 : 1.15;
      for (let i = -2; i <= 2; i++) {
        const pBack = localToWorld(x, z, yaw, -w / 2 - 0.05, i * 2.2);
        batcher.addBox(wy < 3 ? 'windowDark' : (i % 2 === 0 ? 'windowLit' : 'windowDark'), 0.18, hWin, wWin, { x: pBack.x, y: wy, z: pBack.z, ry: yaw, color: PALETTE.WINDOW_DARK });
        dressWindow(batcher, { cx: x, cz: z, yaw, axis: 'x', sign: -1, face: w / 2, along: i * 2.2, y: wy, w: wWin, h: hWin, shutterColor: h6Shutter, sills: true, shutters: wy > 3 });
      }
    }
    // Side (±Z local) windows on the clear left bay
    for (const zSign of [-1, 1]) {
      for (const wy of [5.8, 9.2]) {
        for (const lx of [-5.3, -1.4]) {
          const pSide = localToWorld(x, z, yaw, lx, zSign * (d / 2 + 0.05));
          batcher.addBox(lx < -3 ? 'windowDark' : 'windowLit', 1.15, 1.9, 0.16, { x: pSide.x, y: wy, z: pSide.z, ry: yaw, color: PALETTE.WINDOW_DARK });
          dressWindow(batcher, { cx: x, cz: z, yaw, axis: 'z', sign: zSign, face: d / 2, along: lx, y: wy, w: 1.15, h: 1.9, shutterColor: h6Shutter, sills: true, shutters: true });
        }
      }
    }
    // Framed wooden entry on the +X local face
    addHeroDetail(batcher, 0.2, 2.4, 1.2, x, z, yaw, w / 2 + 0.16, 1.22, 0, 0x5e4230);
    addHeroDetail(batcher, 0.32, 2.76, 0.2, x, z, yaw, w / 2 + 0.2, 1.38, -0.78, PALETTE.TRIM_WHITE);
    addHeroDetail(batcher, 0.32, 2.76, 0.2, x, z, yaw, w / 2 + 0.2, 1.38, 0.78, PALETTE.TRIM_WHITE);
    addHeroDetail(batcher, 0.34, 0.24, 1.98, x, z, yaw, w / 2 + 0.22, 2.72, 0, PALETTE.TRIM_WHITE);
    addHeroDetail(batcher, 0.56, 0.16, 1.95, x, z, yaw, w / 2 + 0.38, 0.09, 0, 0xcabfa6);
    addHeroDetail(batcher, 0.1, 0.14, 0.1, x, z, yaw, w / 2 + 0.28, 1.24, 0.34, 0xd9b96f);
    // Facade banners flanking the river-facing windows + small gold tower pennant
    for (const lz of [-5.4, 5.4]) {
      addHeroDetail(batcher, 0.1, 2.3, 0.88, x, z, yaw, w / 2 + 0.16, 10.25, lz, lz > 0 ? 0x4d7a76 : 0xb9433a);
      addHeroDetail(batcher, 0.12, 0.16, 0.96, x, z, yaw, w / 2 + 0.18, 9.1, lz, 0xd9b96f);
    }
    addHeroDetail(batcher, 0.11, 0.8, 0.11, x, z, yaw, 5.8, 14.0, 5.4, 0xd9b96f);
    addHeroDetail(batcher, 0.07, 0.46, 0.78, x, z, yaw, 5.77, 13.95, 5.82, 0xc94336);

    colliders.addBox(x, z, w + 2.0, d + 2.0, yaw);
    footprints.push({ x, z, w: w + 1.6, d: d + 1.6, yaw, group: 'H6' });
    buildingCount += 1;
  }

  return { buildingCount, footprints };
}
