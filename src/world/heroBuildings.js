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
    buildingCount += 1;
  }

  // =========================================================================
  // H2: EAST CURVED CREAM 3-STORY BUILDING WITH WHITE ARCADE (56.0, 0.0, -16.0)
  // =========================================================================
  {
    const h2 = HERO_BUILDINGS_SPEC.H2_CREAM_CURVED;
    // Two angled wings creating a graceful 145 deg crescent hugging East plaza
    const wings = [
      { cx: h2.x - 1.8, cz: h2.z - 6.6, w: 15.2, d: h2.d, h: h2.h, yaw: -Math.PI * 0.62 },
      { cx: h2.x + 1.2, cz: h2.z + 6.4, w: 15.2, d: h2.d, h: h2.h, yaw: -Math.PI * 0.42 },
    ];

    for (const wing of wings) {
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
    buildingCount += 1;
  }

  // =========================================================================
  // H5: SOUTH PINK CORNER TURRET BUILDING (26.0, 0.0, 66.0)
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

    colliders.addBox(x, z, w + 1.6, d + 1.6, 0);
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

    colliders.addBox(x, z, w + 2.0, d + 2.0, yaw);
    buildingCount += 1;
  }

  return { buildingCount };
}
