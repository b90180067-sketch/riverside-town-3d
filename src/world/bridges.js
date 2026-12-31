import * as THREE from 'three';
import { PALETTE, RIVERBED_LEVEL } from '../config/constants.js';
import { BRIDGE_SPECS } from '../config/layoutData.js';

/**
 * Builds the 3 signature bridges aligned perpendicular to the S-curve river:
 * 1. South Portal Bridge (2 stone arch spans + 2 coral-pink gatehouse towers with verdigris spires)
 * 2. Central Truss Bridge (2 pink gatehouse towers + central white/turquoise steel Warren truss span)
 * 3. North Stone Arch Bridge (3 classic round stone arches + 6 classical bridge lamps)
 *
 * Also exposes queryBridges(x, z) for smooth walk-mode height & car road following.
 */
export function createBridgesSystem(riverSystem) {
  const bridges = BRIDGE_SPECS.map((spec) => {
    const [cx, cz] = spec.center;
    const rv = riverSystem.queryRiver(cx, cz);
    // Bridge local +s axis points from West bank -> East bank (river normal nx, nz)
    const dirX = rv.nx;
    const dirZ = rv.nz;
    // Lateral +u axis points roughly South along river tangent (tx, tz)
    const latX = rv.tx;
    const latZ = rv.tz;
    // Yaw angle in Three.js so local +X maps to (dirX, 0, dirZ)
    // In Three.js rotating by ry maps local +X -> (cos(ry), 0, -sin(ry))
    const ry = Math.atan2(-dirZ, dirX);

    return {
      ...spec,
      cx,
      cz,
      dirX,
      dirZ,
      latX,
      latZ,
      ry,
      halfL: spec.length / 2,
      halfW: spec.width / 2,
      halfWalkW: spec.walkWidth / 2,
      rampLen: 2.2,
    };
  });

  function deckHeightAt(b, s) {
    const clampedS = Math.max(-b.halfL, Math.min(b.halfL, s));
    const u = (2 * clampedS) / b.length; // -1..1
    return b.yEnd + (b.yPeak - b.yEnd) * (1 - u * u);
  }

  /**
   * Transform local bridge coords (s along span, y up, lat across width) to world coords
   */
  function toWorld(b, s, y, lat) {
    return {
      x: b.cx + b.dirX * s + b.latX * lat,
      y,
      z: b.cz + b.dirZ * s + b.latZ * lat,
    };
  }

  /**
   * Query whether (x, z) is on any of the 3 bridges (including gentle approach ramps).
   */
  function queryBridges(x, z, out = null) {
    for (let i = 0; i < bridges.length; i++) {
      const b = bridges[i];
      const dx = x - b.cx;
      const dz = z - b.cz;
      const s = dx * b.dirX + dz * b.dirZ;
      const lat = dx * b.latX + dz * b.latZ;
      const absS = Math.abs(s);
      const absLat = Math.abs(lat);

      if (absS <= b.halfL + b.rampLen && absLat <= b.halfW + 0.4) {
        let height;
        if (absS <= b.halfL) {
          height = deckHeightAt(b, s);
        } else {
          // Smooth approach ramp from yEnd at |s|=halfL to 0.0 at |s|=halfL+rampLen
          const rampT = 1 - (absS - b.halfL) / b.rampLen;
          height = b.yEnd * Math.max(0, rampT);
        }
        if (out) {
          out.onBridge = true;
          out.onWalkDeck = absLat <= b.halfWalkW;
          out.bridge = b;
          out.bridgeId = b.id;
          out.s = s;
          out.lat = lat;
          out.height = height;
          return out;
        }
        return {
          onBridge: true,
          onWalkDeck: absLat <= b.halfWalkW,
          bridge: b,
          bridgeId: b.id,
          s,
          lat,
          height,
        };
      }
    }
    if (out) {
      out.onBridge = false;
      out.onWalkDeck = false;
      out.bridge = null;
      out.bridgeId = null;
      out.s = 0;
      out.lat = 0;
      out.height = 0;
      return out;
    }
    return { onBridge: false, onWalkDeck: false, height: 0 };
  }

  function addBridgeBox(batcher, b, bucket, sx, sy, sz, localS, localY, localLat, color, extraRz = 0) {
    const wp = toWorld(b, localS, localY, localLat);
    // Align local +X with bridge span (dirX, dirZ) via ry = b.ry
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3(wp.x, wp.y, wp.z);
    const euler = new THREE.Euler(0, b.ry, extraRz, 'YXZ');
    const quat = new THREE.Quaternion().setFromEuler(euler);
    const scale = new THREE.Vector3(sx, sy, sz);
    m.compose(pos, quat, scale);
    batcher.addGeometry(bucket, batcher.getBox(1, 1, 1), { matrix: m, color });
  }

  function addGatehouseTower(batcher, b, sPos, towerW = 4.6, towerDepth = null, towerH = 9.8) {
    const baseY = deckHeightAt(b, sPos);
    const totalW = towerDepth ?? (b.width + 1.4);
    const passageW = b.walkWidth + 0.2;
    const pillarThick = Math.max(1.3, (totalW - passageW) / 2);
    const pillarLat = passageW / 2 + pillarThick / 2;
    const archClearH = 4.6;

    // Left & right side piers flanking the bridge roadway (wide enough for pedestrians & cars)
    for (const side of [-1, 1]) {
      // Lower stone plinth
      addBridgeBox(
        batcher,
        b,
        'stone',
        towerW + 0.35,
        1.4,
        pillarThick + 0.25,
        sPos,
        baseY + 0.7,
        side * pillarLat,
        PALETTE.BRIDGE_STONE
      );
      // Pink coral tower leg
      addBridgeBox(
        batcher,
        b,
        'stucco',
        towerW,
        archClearH,
        pillarThick,
        sPos,
        baseY + archClearH / 2,
        side * pillarLat,
        PALETTE.PINK_PALAZZO
      );
    }

    // Upper gatehouse block bridging over the arch opening
    const upperH = towerH - archClearH;
    addBridgeBox(
      batcher,
      b,
      'stucco',
      towerW,
      upperH,
      totalW,
      sPos,
      baseY + archClearH + upperH / 2,
      0,
      PALETTE.PINK_PALAZZO
    );

    // Cream stone cornice belt below roof and above arch
    addBridgeBox(
      batcher,
      b,
      'stone',
      towerW + 0.5,
      0.45,
      totalW + 0.5,
      sPos,
      baseY + archClearH + 0.15,
      0,
      PALETTE.PLAZA_STONE
    );
    addBridgeBox(
      batcher,
      b,
      'stone',
      towerW + 0.6,
      0.55,
      totalW + 0.6,
      sPos,
      baseY + towerH + 0.1,
      0,
      PALETTE.PLAZA_STONE
    );

    // Decorative arched windows on front/back of upper gatehouse
    for (const face of [-1, 1]) {
      for (const wLat of [-1.8, 0, 1.8]) {
        addBridgeBox(
          batcher,
          b,
          'windowDark',
          0.16,
          1.7,
          0.95,
          sPos + face * (towerW / 2 + 0.04),
          baseY + archClearH + upperH * 0.52,
          wLat,
          PALETTE.WINDOW_DARK
        );
      }
    }

    // Twin turquoise verdigris pyramidal spires (or one broad hipped turquoise spire on each tower)
    // Reference photo shows prominent turquoise hipped/pyramid roofs crowning each coral gatehouse!
    const roofH = 4.6;
    const wpRoof = toWorld(b, sPos, baseY + towerH + 0.35 + roofH / 2, 0);
    batcher.addPyramid('verdigris', towerW + 0.9, roofH, totalW + 0.9, {
      x: wpRoof.x,
      y: wpRoof.y,
      z: wpRoof.z,
      ry: b.ry,
      color: PALETTE.VERDIGRIS,
    });

    // Small brass/verdigris pinnacle at peak + gilded orb & fluttering pennant
    const wpTop = toWorld(b, sPos, baseY + towerH + 0.35 + roofH + 0.45, 0);
    batcher.addCylinder('verdigris', 0.06, 0.14, 1.1, 6, {
      x: wpTop.x,
      y: wpTop.y,
      z: wpTop.z,
      color: PALETTE.VERDIGRIS_LIGHT,
    });
    const finialY = baseY + towerH + 0.35 + roofH + 1.1;
    batcher.addCylinder('verdigris', 0.16, 0.16, 0.24, 8, {
      x: wpTop.x,
      y: finialY,
      z: wpTop.z,
      color: 0xd9b96f,
    });
    const flagPoleS = sPos;
    addBridgeBox(batcher, b, 'detail', 0.075, 1.85, 0.075, flagPoleS, finialY + 1.0, 0, 0x4d4335);
    const flagCol = b.id === 'south' ? 0xb9433a : 0x3f7f78;
    addBridgeBox(batcher, b, 'detail', 0.065, 0.58, 1.05, flagPoleS, finialY + 1.55, 0.58, flagCol);
    addBridgeBox(batcher, b, 'detail', 0.07, 0.12, 1.1, flagPoleS, finialY + 1.24, 0.60, 0xd9b96f);
    // Hanging brass lanterns on the outer approach faces
    for (const faceSign of [-1, 1]) {
      for (const latSide of [-1, 1]) {
        const ls = sPos + faceSign * (towerW / 2 + 0.17);
        addBridgeBox(batcher, b, 'detail', 0.28, 0.08, 0.28, ls, baseY + 3.22, latSide * (totalW / 2 - 0.72), 0x3a3731);
        addBridgeBox(batcher, b, 'lampGlow', 0.2, 0.3, 0.2, ls + faceSign * 0.09, baseY + 3.0, latSide * (totalW / 2 - 0.72), PALETTE.LAMP_GLOW);
      }
    }
  }

  function addStoneArchSpan(batcher, b, sStart, sEnd, width) {
    const segs = 10;
    const spanLen = sEnd - sStart;
    const midS = (sStart + sEnd) / 2;

    for (let i = 0; i < segs; i++) {
      const u0 = i / segs;
      const u1 = (i + 1) / segs;
      const um = (u0 + u1) * 0.5;
      const s = sStart + um * spanLen;
      const dx = spanLen / segs;

      const deckY = deckHeightAt(b, s);
      // Arch soffit curves highest at center of span, lower near piers
      const archNorm = Math.sin(um * Math.PI); // 0 at ends, 1 at crown
      const soffitY = -1.6 + archNorm * (deckY + 0.3);
      const spandrelH = Math.max(0.55, deckY - soffitY);

      addBridgeBox(
        batcher,
        b,
        'stone',
        dx + 0.18,
        spandrelH,
        width - 0.15,
        s,
        deckY - spandrelH / 2 - 0.15,
        0,
        PALETTE.BRIDGE_STONE
      );
    }

    // Keystone accent at crown on both sides
    const crownY = deckHeightAt(b, midS);
    for (const side of [-1, 1]) {
      addBridgeBox(
        batcher,
        b,
        'stone',
        0.75,
        0.85,
        0.3,
        midS,
        crownY - 0.55,
        side * (width / 2),
        PALETTE.PLAZA_STONE
      );
    }
  }

  function addBridgePier(batcher, b, sPos, width) {
    const topY = deckHeightAt(b, sPos) - 0.4;
    const botY = RIVERBED_LEVEL - 0.5;
    const h = topY - botY;
    addBridgeBox(
      batcher,
      b,
      'stone',
      2.4,
      h,
      width + 0.8,
      sPos,
      botY + h / 2,
      0,
      PALETTE.BRIDGE_STONE_DARK
    );
    // Cutwater nose on upstream/downstream sides
    for (const side of [-1, 1]) {
      const wp = toWorld(b, sPos, botY + h * 0.42, side * (width / 2 + 0.7));
      batcher.addCylinder('stone', 0.9, 1.15, h * 0.84, 6, {
        x: wp.x,
        y: wp.y,
        z: wp.z,
        color: PALETTE.BRIDGE_STONE,
      });
    }
  }

  function buildBridges(batcher) {
    const bridgeLampPositions = [];

    for (const b of bridges) {
      // 1. Parabolic segmented deck (roadway + twin sidewalks + stone parapets)
      const deckSegs = 16;
      const segLen = b.length / deckSegs;

      for (let i = 0; i < deckSegs; i++) {
        const s0 = -b.halfL + i * segLen;
        const s1 = s0 + segLen;
        const sm = (s0 + s1) * 0.5;
        const y0 = deckHeightAt(b, s0);
        const y1 = deckHeightAt(b, s1);
        const ym = (y0 + y1) * 0.5;
        const slope = Math.atan2(y1 - y0, segLen);

        // Structural stone slab
        addBridgeBox(
          batcher,
          b,
          'stone',
          segLen + 0.14,
          0.42,
          b.width,
          sm,
          ym - 0.22,
          0,
          PALETTE.BRIDGE_STONE,
          slope
        );

        // Roadway asphalt surface
        addBridgeBox(
          batcher,
          b,
          'asphalt',
          segLen + 0.1,
          0.08,
          b.width - 2.2,
          sm,
          ym - 0.01,
          0,
          PALETTE.ROAD_ASPHALT,
          slope
        );

        // Sidewalks & low stone parapets on both edges
        for (const side of [-1, 1]) {
          addBridgeBox(
            batcher,
            b,
            'stone',
            segLen + 0.1,
            0.16,
            1.15,
            sm,
            ym + 0.06,
            side * (b.halfW - 0.6),
            PALETTE.PLAZA_STONE,
            slope
          );
          addBridgeBox(
            batcher,
            b,
            'stone',
            segLen + 0.1,
            1.02,
            0.36,
            sm,
            ym + 0.55,
            side * (b.halfW - 0.18),
            PALETTE.BRIDGE_STONE,
            slope
          );
          // Pale limestone coping cap on each parapet segment
          addBridgeBox(
            batcher,
            b,
            'detail',
            segLen + 0.14,
            0.13,
            0.5,
            sm,
            ym + 1.11,
            side * (b.halfW - 0.18),
            PALETTE.PLAZA_STONE,
            slope
          );
        }
      }

      // Gentle approach ramps at both ends (s = ±(halfL + rampLen/2))
      for (const endSign of [-1, 1]) {
        const sRamp = endSign * (b.halfL + b.rampLen / 2);
        const slope = Math.atan2(-endSign * b.yEnd, b.rampLen);
        addBridgeBox(
          batcher,
          b,
          'asphalt',
          b.rampLen + 0.2,
          0.16,
          b.width - 0.4,
          sRamp,
          b.yEnd * 0.5 - 0.06,
          0,
          PALETTE.ROAD_ASPHALT,
          slope
        );
      }

      // 2. Bridge-specific arches, piers, gatehouses & steel truss
      if (b.type === 'southPortal') {
        // 2 wide arch spans + center pier + 2 coral-pink gatehouses with turquoise spires
        addBridgePier(batcher, b, 0, b.width);
        addBridgePier(batcher, b, -b.halfL + 1.5, b.width);
        addBridgePier(batcher, b, b.halfL - 1.5, b.width);
        addStoneArchSpan(batcher, b, -b.halfL + 2.2, -1.0, b.width);
        addStoneArchSpan(batcher, b, 1.0, b.halfL - 2.2, b.width);

        addGatehouseTower(batcher, b, -b.gateOffset, 4.6, b.width + 1.8, 10.2);
        addGatehouseTower(batcher, b, b.gateOffset, 4.6, b.width + 1.8, 10.2);
      } else if (b.type === 'centralTruss') {
        // 2 side stone arches + 2 coral-pink gatehouses at s = ±9.5m + central Warren steel truss
        addBridgePier(batcher, b, -b.gateOffset, b.width);
        addBridgePier(batcher, b, b.gateOffset, b.width);
        addStoneArchSpan(batcher, b, -b.halfL + 1.0, -b.gateOffset - 1.0, b.width);
        addStoneArchSpan(batcher, b, b.gateOffset + 1.0, b.halfL - 1.0, b.width);

        addGatehouseTower(batcher, b, -b.gateOffset, 4.2, b.width + 1.6, 9.6);
        addGatehouseTower(batcher, b, b.gateOffset, 4.2, b.width + 1.6, 9.6);

        // Central steel Warren/Pratt truss spanning between the two gatehouses
        const trussSpan = b.trussLength; // 16m
        const trussH = b.trussHeight;    // 4.6m
        const bays = 6;
        const bayW = trussSpan / bays;
        const chordLat = b.halfW - 0.25;

        for (const side of [-1, 1]) {
          // Bottom & top steel chords
          const midDeckY = deckHeightAt(b, 0);
          addBridgeBox(batcher, b, 'truss', trussSpan, 0.32, 0.32, 0, midDeckY + 0.35, side * chordLat, PALETTE.TRUSS_STEEL);
          addBridgeBox(batcher, b, 'truss', trussSpan, 0.34, 0.34, 0, midDeckY + trussH, side * chordLat, PALETTE.TRUSS_STEEL);

          // Vertical posts & diagonals
          for (let k = 0; k <= bays; k++) {
            const sk = -trussSpan / 2 + k * bayW;
            const yBase = deckHeightAt(b, sk);
            const hPost = midDeckY + trussH - yBase;
            addBridgeBox(batcher, b, 'truss', 0.26, hPost, 0.26, sk, yBase + hPost / 2, side * chordLat, PALETTE.TRUSS_STEEL);

            if (k < bays) {
              const sm = sk + bayW / 2;
              const diagLen = Math.hypot(bayW, trussH - 0.4);
              const diagAngle = Math.atan2(trussH - 0.4, bayW) * (k % 2 === 0 ? 1 : -1);
              addBridgeBox(
                batcher,
                b,
                'truss',
                diagLen,
                0.2,
                0.2,
                sm,
                midDeckY + trussH * 0.52,
                side * chordLat,
                PALETTE.TRUSS_STEEL,
                diagAngle
              );
            }
          }
        }

        // Overhead lateral steel cross-beams connecting left & right top chords
        const topY = deckHeightAt(b, 0) + trussH;
        for (let k = 1; k < bays; k++) {
          const sk = -trussSpan / 2 + k * bayW;
          addBridgeBox(batcher, b, 'truss', 0.24, 0.24, b.width - 0.5, sk, topY, 0, PALETTE.TRUSS_STEEL);
        }
      } else if (b.type === 'northStone') {
        // 3 classic round stone arches (center 10.5m, two sides 7.5m) + 2 river piers + 6 lamps
        addBridgePier(batcher, b, -5.6, b.width);
        addBridgePier(batcher, b, 5.6, b.width);
        addBridgePier(batcher, b, -b.halfL + 1.4, b.width);
        addBridgePier(batcher, b, b.halfL - 1.4, b.width);

        addStoneArchSpan(batcher, b, -b.halfL + 2.0, -6.5, b.width);
        addStoneArchSpan(batcher, b, -4.7, 4.7, b.width);
        addStoneArchSpan(batcher, b, 6.5, b.halfL - 2.0, b.width);

        // End stone bollards
        for (const endSign of [-1, 1]) {
          const sEnd = endSign * (b.halfL - 0.4);
          const yEnd = deckHeightAt(b, sEnd);
          for (const side of [-1, 1]) {
            addBridgeBox(batcher, b, 'stone', 0.9, 1.45, 0.9, sEnd, yEnd + 0.72, side * (b.halfW - 0.2), PALETTE.PLAZA_STONE);
          }
        }

        // 6 classical lamp post mounts (3 per side at s = -9, 0, +9m)
        for (const sLamp of b.lampOffsets) {
          const yDeck = deckHeightAt(b, sLamp);
          for (const side of [-1, 1]) {
            const wp = toWorld(b, sLamp, yDeck + 1.0, side * (b.halfW - 0.2));
            bridgeLampPositions.push([wp.x, wp.y, wp.z]);
          }
        }
      }
    }

    return {
      bridges,
      bridgeLampPositions,
    };
  }

  return {
    bridges,
    queryBridges,
    buildBridges,
  };
}
