// Declarative spatial layout for river, bridges, plaza, hero buildings, market, garden, roads

export const RIVER_CONTROL_POINTS = [
  [-15, -3.5, -230],
  [-26, -3.5, -162],
  [-34, -3.5, -95],  // North Stone Bridge
  [-54, -3.5, -8],   // Central Truss Bridge
  [-92, -3.5, 58],   // South Portal Bridge
  [-118, -3.5, 132],
  [-145, -3.5, 220],
];

export function getRiverHalfWidth(t) {
  if (t <= 0.35) return 11.0;
  if (t <= 0.65) {
    const k = (t - 0.35) / 0.3;
    return 11.0 + k * 1.5;
  }
  const k = Math.min(1, (t - 0.65) / 0.35);
  return 12.5 + k * 1.5;
}

export const PLAZA_SPEC = {
  centerX: 0,
  centerZ: 0,
  radius: 26.0,
  fountainRadius: 5.8,
  amphitheater: {
    rIn: 26.0,
    rOut: 39.0,
    steps: 7,
    stepHeight: 0.45,
    angleStart: (-112 * Math.PI) / 180,
    angleEnd: (20 * Math.PI) / 180,
    stairAngles: [(-90 * Math.PI) / 180, (-45 * Math.PI) / 180, 0],
    stairHalfAngle: 0.042,
  },
};

export const BRIDGE_SPECS = [
  {
    id: 'south',
    name: 'Cầu Nam',
    center: [-92.0, 58.0],
    length: 38.0,
    width: 8.6,
    walkWidth: 7.4,
    yEnd: 0.15,
    yPeak: 2.6,
    type: 'southPortal',
    gateOffset: 15.2,
    lampCount: 0,
  },
  {
    id: 'central',
    name: 'Cầu Trung Tâm',
    center: [-54.0, -8.0],
    length: 35.0,
    width: 8.2,
    walkWidth: 7.2,
    yEnd: 0.15,
    yPeak: 2.8,
    type: 'centralTruss',
    gateOffset: 9.5,
    trussLength: 16.0,
    trussHeight: 4.6,
    lampCount: 0,
  },
  {
    id: 'north',
    name: 'Cầu Đá Phía Bắc',
    center: [-34.0, -95.0],
    length: 34.0,
    width: 7.2,
    walkWidth: 6.2,
    yEnd: 0.1,
    yPeak: 2.2,
    type: 'northStone',
    lampOffsets: [-9, 0, 9],
  },
];

export const CLOCK_TOWER_SPEC = {
  x: -30.0,
  z: 4.0,
  width: 6.2,
  depth: 6.2,
  height: 25.5,
};

export const MINT_PAVILION_SPEC = {
  // Shifted west of the Clock Tower by a 2.1 m clear alley (was intersecting its corner).
  x: -40.5,
  z: 9.8,
  width: 9.0,
  depth: 8.0,
  height: 8.2,
};

// 12 umbrellas in 2 neat rows leaving a 3.6m walkway down the middle
export const UMBRELLA_POSITIONS = [
  // Row A (north-west row)
  [-32.5, 16.2],
  [-28.5, 15.4],
  [-24.5, 14.8],
  [-20.5, 14.4],
  [-16.5, 14.2],
  [-26.5, 10.8],
  // Row B (south-east row)
  [-32.0, 22.4],
  [-28.0, 21.8],
  [-24.0, 21.2],
  [-20.0, 20.8],
  [-16.0, 20.6],
  [-21.8, 10.5],
];

export const GARDEN_SPEC = {
  centerX: -48.0,
  centerZ: 98.0,
  width: 36.0,
  depth: 34.0, // extended south strip clears shed from last bed row (1.4 m gap)
  cols: 4,
  rows: 4,
  bedW: 6.2,
  bedD: 5.2,
  gap: 1.6,
  shedPos: [-56.0, 113.9],
};

// Schematic closed ring road control points. The runtime road curve is rebuilt
// from each bridge's exact axis in `systems/spatial.js` so it crosses straight.
export const RING_ROAD_LOOP = [
  [20, 128],
  [58, 106],
  [88, 72],
  [114, 38],
  [118, 8],
  [112, -32],
  [104, -66],
  [72, -106],
  [26, -110],
  [-8, -98],
  [-34, -95],  // North Stone Bridge center
  [-62, -92],
  [-104, -84],
  [-134, -66],
  [-154, -26],
  [-156, 18],
  [-142, 54],
  [-116, 62],
  [-92, 58],   // South Portal Bridge center
  [-70, 56],
  [-68, 78],
  [-32, 124],
];

// Hillside farmhouses are placed on terrain-cut terraces (see terrain.js) so
// their full footprint is supported by level ground instead of a tall plinth.
export const HILLSIDE_FARMHOUSES = [
  { x: -112, z: -170, w: 9.2, d: 7.4, h: 6.8 },
  { x: -64, z: -204, w: 9.2, d: 7.4, h: 6.8 },
  { x: 42, z: -196, w: 9.2, d: 7.4, h: 6.8 },
  { x: 126, z: -162, w: 9.2, d: 7.4, h: 6.8 },
  { x: 188, z: -78, w: 9.2, d: 7.4, h: 6.8 },
  { x: 194, z: 46, w: 9.2, d: 7.4, h: 6.8 },
  { x: -184, z: -92, w: 9.2, d: 7.4, h: 6.8 },
  { x: -194, z: 24, w: 9.2, d: 7.4, h: 6.8 },
  { x: 92, z: -180, w: 9.2, d: 7.4, h: 6.8 },
  { x: -148, z: -146, w: 9.2, d: 7.4, h: 6.8 },
];

export const HERO_BUILDINGS_SPEC = {
  H1_PALAZZO: { x: 8.0, z: -56.0, w: 34.0, h: 13.5, d: 16.0, yaw: 0 },
  H2_CREAM_CURVED: { x: 56.0, z: -16.0, wingW: 15.0, h: 12.5, d: 11.5 },
  H3_YELLOW_ARCH: {
    x: -8.0,
    z: 56.0,
    spanW: 8.5,
    spanD: 6.0,
    archH: 4.2,
    topH: 8.8,
    westX: -18.0,
    eastX: 1.0,
  },
  // H4/H5 nudged east to remove the 3.25 m plan overlap with H3's east flank and H4.
  H4_BLUE_CLASSIC: { x: 14.0, z: 62.0, w: 14.5, h: 13.0, d: 12.0 },
  H5_PINK_TURRET: { x: 31.8, z: 66.0, w: 14.0, h: 12.2, d: 13.0, turretR: 3.2 },
  H6_WEST_TWIN_SPIRE: { x: -86.0, z: -16.0, w: 18.0, h: 11.5, d: 13.0, yaw: 0.25 },
};
