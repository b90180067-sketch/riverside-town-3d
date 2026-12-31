import { CAMERA_CONFIG } from '../config/constants.js';
import { PLAZA_SPEC } from '../config/layoutData.js';

/**
 * 2D Collision registry + continuous surface height solver getWalkableHeight(x, z)
 * Guarantees pedestrians walk smoothly across all 3 bridges and all 7 amphitheater steps
 * without ever sinking into the river, stepping off bridge sides, or clipping buildings.
 */
export function createColliderRegistry() {
  const circles = []; // { x, z, r }
  const boxes = [];   // { x, z, hw, hd, cos, sin }

  return {
    circles,
    boxes,
    addCircle(x, z, r) {
      circles.push({ x, z, r });
    },
    addBox(x, z, w, d, yaw = 0) {
      boxes.push({
        x,
        z,
        hw: w / 2,
        hd: d / 2,
        // Matches GeometryBatcher rotation: local +X -> (cos yaw, -sin yaw).
        // The inverse world->local rotation uses (cos yaw, sin yaw) below.
        cos: Math.cos(yaw),
        sin: Math.sin(yaw),
      });
    },
  };
}

export function createNavigationSystem(riverSystem, terrainSystem, bridgesSystem, colliders) {
  const amph = PLAZA_SPEC.amphitheater;
  const stepDepth = (amph.rOut - amph.rIn) / amph.steps;
  const _brScratch = { onBridge: false, onWalkDeck: false, height: 0 };
  const _brWalkA = { onBridge: false, onWalkDeck: false, height: 0 };
  const _brWalkB = { onBridge: false, onWalkDeck: false, height: 0 };
  const _rvWalk = { dist: 0, halfWidth: 0 };

  /**
   * Computes exact walkable floor height at (x, z):
   * 1. Priority: Bridge deck height across all 3 bridges (including approach ramps)
   * 2. Semi-circular 7-step Amphitheater (r in [26, 39], theta in [-112 deg, +20 deg])
   * 3. Valley terrain height clamped >= 0.0 in town basin
   */
  function getWalkableHeight(x, z) {
    const br = bridgesSystem.queryBridges(x, z, _brScratch);
    if (br.onBridge) {
      return br.height;
    }

    const r = Math.hypot(x, z);
    if (r >= amph.rIn && r <= amph.rOut) {
      const theta = Math.atan2(z, x);
      if (theta >= amph.angleStart && theta <= amph.angleEnd) {
        const stepIdx = Math.min(amph.steps, Math.floor((r - amph.rIn) / stepDepth) + 1);
        return stepIdx * amph.stepHeight;
      }
    }

    return Math.max(0.0, terrainSystem.getTerrainHeight(x, z));
  }

  function hitsStaticCollider(x, z, pad = CAMERA_CONFIG.playerRadius) {
    for (const c of colliders.circles) {
      const dx = x - c.x;
      const dz = z - c.z;
      const lim = c.r + pad;
      if (dx * dx + dz * dz < lim * lim) return true;
    }

    for (const b of colliders.boxes) {
      const dx = x - b.x;
      const dz = z - b.z;
      // Rotate delta into box local coordinates
      const lx = dx * b.cos - dz * b.sin;
      const lz = dx * b.sin + dz * b.cos;
      if (Math.abs(lx) < b.hw + pad && Math.abs(lz) < b.hd + pad) return true;
    }

    // Amphitheater back retaining wall & raised planter bed (r in 38.8..42.0 along NE arc)
    const r = Math.hypot(x, z);
    if (r > amph.rOut - 0.35 && r < amph.rOut + 2.75) {
      const theta = Math.atan2(z, x);
      if (theta >= amph.angleStart - 0.03 && theta <= amph.angleEnd + 0.03) {
        return true;
      }
    }

    return false;
  }

  function isWalkablePoint(x, z, prevX = null, prevZ = null) {
    if (Math.hypot(x, z) > CAMERA_CONFIG.worldWalkRadius) return false;

    const br = bridgesSystem.queryBridges(x, z, _brWalkA);
    const rv = riverSystem.queryRiver(x, z, _rvWalk);

    // Bridge side-parapet guard: if previously on a bridge deck over the river,
    // allow staying on walk deck or exiting cleanly onto dry bank (not sideways into water)
    if (prevX !== null && prevZ !== null) {
      const prevBr = bridgesSystem.queryBridges(prevX, prevZ, _brWalkB);
      if (prevBr.onBridge && Math.abs(prevBr.s) < prevBr.bridge.halfL - 0.8) {
        if (!br.onWalkDeck) return false;
      }
    }

    // River water exclusion unless safely on one of the 3 bridge walk decks
    if (!br.onWalkDeck && rv.dist < rv.halfWidth + 0.65) {
      return false;
    }

    // If on bridge deck, skip building colliders (never overlaps buildings, avoids bridge tower piers)
    if (br.onWalkDeck) {
      return true;
    }

    if (hitsStaticCollider(x, z)) return false;

    return true;
  }

  /**
   * Sliding 2D walk collision resolver (attempts full step, then X-slide, then Z-slide).
   */
  function resolveWalkMovement(curX, curZ, targetX, targetZ, out = null) {
    let rx = curX;
    let rz = curZ;
    if (isWalkablePoint(targetX, targetZ, curX, curZ)) {
      rx = targetX;
      rz = targetZ;
    } else if (isWalkablePoint(targetX, curZ, curX, curZ)) {
      rx = targetX;
    } else if (isWalkablePoint(curX, targetZ, curX, curZ)) {
      rz = targetZ;
    }
    if (out) {
      out.x = rx;
      out.z = rz;
      return out;
    }
    return { x: rx, z: rz };
  }

  /**
   * Finds nearest valid walk position when switching from Orbit -> Walk mode.
   */
  function findSafeWalkPosition(x, z) {
    if (isWalkablePoint(x, z)) return { x, z };
    // Spiral search outward up to 24m
    for (let rad = 2; rad <= 24; rad += 2.5) {
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        const cx = x + Math.cos(ang) * rad;
        const cz = z + Math.sin(ang) * rad;
        if (isWalkablePoint(cx, cz)) return { x: cx, z: cz };
      }
    }
    // Safe fallback: Circular Plaza south promenade (Preset 1)
    return { x: 0, z: 17 };
  }

  return {
    getWalkableHeight,
    isWalkablePoint,
    resolveWalkMovement,
    findSafeWalkPosition,
  };
}
