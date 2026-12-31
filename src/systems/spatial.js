import * as THREE from 'three';

export const ROAD_HALF_WIDTH = 3.75;

/**
 * Bridge-aligned closed ring road.
 *
 * The previous loop only passed near the North & South bridge centres while
 * crossing their decks at 16-32 degrees, so the road ribbon (and the cars)
 * visibly drifted off the bridge deck. Building the crossing anchors directly
 * from each bridge's own axis keeps the asphalt ribbon, cars and bridge deck
 * aligned to a fraction of a degree.
 */
export function createRingRoadCurve(bridgesSystem) {
  const north = bridgesSystem?.bridges?.find((b) => b.id === 'north');
  const south = bridgesSystem?.bridges?.find((b) => b.id === 'south');
  if (!north || !south) {
    throw new Error('createRingRoadCurve requires north and south bridges');
  }

  const ax = (b, sign, dist) => [b.cx + b.dirX * sign * dist, b.cz + b.dirZ * sign * dist];
  const anchors = [
    [20, 128], [58, 106], [88, 72], [114, 38], [118, 8], [112, -32], [104, -66], [84, -94], [52, -96],
    // North bridge: travelling east -> west along the bridge axis
    ax(north, 1, 58), ax(north, 1, 36), ax(north, 1, 18.8), ax(north, 0, 0),
    ax(north, -1, 18.8), ax(north, -1, 36), ax(north, -1, 58),
    [-108, -92], [-136, -70], [-154, -34], [-159, 8], [-152, 22],
    // South bridge: travelling west -> east along the bridge axis
    ax(south, -1, 58), ax(south, -1, 36), ax(south, -1, 18.8), ax(south, 0, 0),
    ax(south, 1, 18.8), ax(south, 1, 36), ax(south, 1, 58),
    [-24, 106], [-4, 124],
  ];

  const points = anchors.map(([x, z]) => new THREE.Vector3(x, 0.06, z));
  return new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.4);
}

/**
 * Fast exact point-to-polyline distance sampler for the closed ring road.
 */
export function createRoadSampler(curve, sampleCount = 360) {
  const samples = new Float32Array(sampleCount * 2);
  for (let i = 0; i < sampleCount; i++) {
    const pt = curve.getPointAt(i / sampleCount);
    samples[i * 2] = pt.x;
    samples[i * 2 + 1] = pt.z;
  }

  function distanceSq(x, z) {
    let best = Infinity;
    for (let i = 0; i < sampleCount; i++) {
      const j = (i + 1) % sampleCount;
      const ax = samples[i * 2];
      const az = samples[i * 2 + 1];
      const bx = samples[j * 2];
      const bz = samples[j * 2 + 1];
      const dx = bx - ax;
      const dz = bz - az;
      const lenSq = dx * dx + dz * dz;
      let t = 0;
      if (lenSq > 1e-8) {
        t = ((x - ax) * dx + (z - az) * dz) / lenSq;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
      }
      const px = ax + dx * t;
      const pz = az + dz * t;
      const qx = x - px;
      const qz = z - pz;
      const d2 = qx * qx + qz * qz;
      if (d2 < best) best = d2;
      if (best < 1e-6) break;
    }
    return best;
  }

  return {
    curve,
    sampleCount,
    samples,
    distanceSq,
    distance(x, z) {
      return Math.sqrt(distanceSq(x, z));
    },
  };
}

/**
 * Oriented bounding box corners using the same Y-rotation convention as
 * GeometryBatcher (local +X -> (cos yaw, -sin yaw) in XZ).
 */
export function getObbCorners(x, z, w, d, yaw = 0, margin = 0) {
  const hw = w * 0.5 + margin;
  const hd = d * 0.5 + margin;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const local = [
    [-hw, -hd], [0, -hd], [hw, -hd],
    [hw, 0], [hw, hd], [0, hd],
    [-hw, hd], [-hw, 0],
  ];
  const out = new Array(local.length);
  for (let i = 0; i < local.length; i++) {
    const lx = local[i][0];
    const lz = local[i][1];
    out[i] = { x: x + lx * c + lz * s, z: z - lx * s + lz * c };
  }
  return out;
}

export function getObbSupportRadius(w, d) {
  return Math.hypot(w, d) * 0.5;
}

/**
 * Separating-axis test for two oriented rectangles in the XZ plane.
 * `gap` adds a uniform clearance between the two footprints.
 */
export function obbOverlap(a, b, gap = 0) {
  const A = getObbCorners(a.x, a.z, a.w, a.d, a.yaw || 0, gap * 0.5);
  const B = getObbCorners(b.x, b.z, b.w, b.d, b.yaw || 0, gap * 0.5);
  const axes = [
    [Math.cos(a.yaw || 0), -Math.sin(a.yaw || 0)],
    [Math.sin(a.yaw || 0), Math.cos(a.yaw || 0)],
    [Math.cos(b.yaw || 0), -Math.sin(b.yaw || 0)],
    [Math.sin(b.yaw || 0), Math.cos(b.yaw || 0)],
  ];
  for (let k = 0; k < 4; k++) {
    const ax = axes[k][0];
    const az = axes[k][1];
    let amin = Infinity;
    let amax = -Infinity;
    let bmin = Infinity;
    let bmax = -Infinity;
    for (let i = 0; i < A.length; i++) {
      const v = A[i].x * ax + A[i].z * az;
      if (v < amin) amin = v;
      if (v > amax) amax = v;
    }
    for (let i = 0; i < B.length; i++) {
      const v = B[i].x * ax + B[i].z * az;
      if (v < bmin) bmin = v;
      if (v > bmax) bmax = v;
    }
    if (amax < bmin - 1e-6 || bmax < amin - 1e-6) return false;
  }
  return true;
}

export function pointInsideObb(px, pz, obb, margin = 0) {
  const c = Math.cos(obb.yaw || 0);
  const s = Math.sin(obb.yaw || 0);
  const dx = px - obb.x;
  const dz = pz - obb.z;
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.abs(lx) <= obb.w * 0.5 + margin && Math.abs(lz) <= obb.d * 0.5 + margin;
}

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
