// Palette, camera presets, lighting defaults & global simulation constants

export const PALETTE = {
  PLAZA_STONE: 0xe4d9c6,
  PLAZA_TERRA: 0xbc6f4e,
  VERDIGRIS: 0x4d9e8f,
  VERDIGRIS_LIGHT: 0x6ca89d,
  VERDIGRIS_DARK: 0x3b766c,
  MINT_PASTEL: 0x9ecdbb,
  PINK_PALAZZO: 0xe29e94,
  CORAL_PINK: 0xdf9586,
  TERRACOTTA_WALL: 0xd4826b,
  CREAM_WALL: 0xefe0bc,
  WARM_CREAM: 0xf4eacd,
  OCHRE_YELLOW: 0xe3b85b,
  PASTEL_BLUE: 0x8eb4ce,
  BLUE_ACCENT: 0x5d7e96,
  PEACH_WALL: 0xe4a882,
  ROOF_TILE: 0xb85a3f,
  ROOF_TILE_LIGHT: 0xc97354,
  ROOF_TILE_DARK: 0x9a4932,
  ROOF_SLATE: 0x5e6d75,
  BRIDGE_STONE: 0xcfc9bc,
  BRIDGE_STONE_DARK: 0xa69f92,
  TRUSS_STEEL: 0xb9d4cf,
  ROAD_ASPHALT: 0x5a5e63,
  RIVER_DEEP: 0x39574f,
  RIVER_SHALLOW: 0x648e84,
  HILL_GRASS: 0x6d8c46,
  VINEYARD: 0x85a353,
  FOREST_GREEN: 0x465436,
  WILLOW_GREEN: 0x5c6e46,
  WOOD_DARK: 0x6e4f35,
  SOIL_DARK: 0x4c3a2b,
  GARDEN_PATH: 0xb89f7d,
  WINDOW_DARK: 0x2c3b47,
  TRIM_WHITE: 0xf5efe2,
  LAMP_DARK: 0x2c3135,
  LAMP_GLOW: 0xffd27d,
  AWNING_RED: 0x9e463b,
};

export const PASTEL_FACADES = [
  PALETTE.PINK_PALAZZO,
  PALETTE.CREAM_WALL,
  PALETTE.OCHRE_YELLOW,
  PALETTE.PASTEL_BLUE,
  PALETTE.MINT_PASTEL,
  PALETTE.PEACH_WALL,
  PALETTE.WARM_CREAM,
  PALETTE.TERRACOTTA_WALL,
];

export const UMBRELLA_COLORS = [
  0xc84336, // Red
  0xe5b53b, // Sunny Yellow
  0x3b6fa8, // Cobalt Blue
  0xf2ece0, // Cream White
  0xd9783e, // Terracotta Orange
];

export const CAR_COLORS = [
  0xf0ece2, // White
  0x9e3430, // Wine Red
  0xb9c1c7, // Silver
  0x2e4c6b, // Navy Blue
  0xd8b16a, // Sand Gold
  0x4a6b5d, // Sage Green
  0xc96949, // Terracotta
  0x4a4e54, // Charcoal
];

export const ANIME_PALETTE = {
  GRASS_DARK: '#6CAD42',
  GRASS_LIGHT: '#AAD152',
  GRASS_ROOT: '#4B8033',
  EARTH_DARK: '#DAC388',
  EARTH_LIGHT: '#ECDAA2',
  BARK_DARK: '#6E5A48',
  BARK_LIGHT: '#9E866B',
  LEAF_GREEN: '#5E9E37',
  LEAF_GREEN_DEEP: '#508E30',
  LEAF_GREEN_BRIGHT: '#6EAD3E',
  LEAF_GOLD: '#C9A227',
  LEAF_GOLD_BRIGHT: '#D8B032',
  WILLOW_GREEN: '#5C7E42',
  WILLOW_LIGHT: '#7BA052',
  STONE_DARK: '#9B9F9F',
  STONE_LIGHT: '#CDC3AD',
  MOSS_DARK: '#4B8033',
  MOSS_LIGHT: '#88B64C',
  FLOWER_WHITE: '#F6F2E4',
  FLOWER_YELLOW: '#F2C94C',
  FLOWER_BLUE: '#7CAEE8',
  MUSHROOM_CAP_RED: '#D65A38',
  MUSHROOM_CAP_CREAM: '#E8D4B4',
  MUSHROOM_STEM: '#EFE8D8',
};

export const CAMERA_CONFIG = {
  fov: 45,
  near: 0.25,
  far: 1800,
  eyeHeight: 1.75,
  playerRadius: 0.55,
  walkSpeed: 6.5,
  sprintSpeed: 12.5,
  worldWalkRadius: 165.0,
};

export const WATER_LEVEL = -3.5;
export const RIVERBED_LEVEL = -5.5;

export const DEFAULT_TIME_OF_DAY = 16.4;

export const LIGHTING_PRESETS = {
  morning: 8.5,
  afternoon: 16.4,
  sunset: 19.3,
  night: 20.3,
};

export function hourToLightingPreset(hour) {
  if (hour < 11.5) return 'morning';
  if (hour < 18.0) return 'afternoon';
  if (hour < 19.8) return 'sunset';
  return 'night';
}

export function formatTimeVietnam(hour) {
  const totalMin = Math.round(hour * 60);
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const preset = hourToLightingPreset(hour);
  const labelMap = {
    morning: 'Sáng sớm',
    afternoon: 'Chiều vàng',
    sunset: 'Hoàng hôn',
    night: 'Đêm phố cổ',
  };
  return `${hh}:${mm} · ${labelMap[preset]}`;
}

// 6 standardized landmarks matching SPEC.md Section 4.3
export const LANDMARK_PRESETS = [
  {
    index: 0,
    id: 'overview',
    name: 'Toàn Cảnh Flycam',
    orbit: {
      position: [12, 74, 152],
      target: [-14, 4, -12],
    },
    walk: {
      position: [14, 102],
      lookAt: [-14, 4, -12],
    },
  },
  {
    index: 1,
    id: 'plaza',
    name: 'Quảng Trường Tròn',
    orbit: {
      position: [22, 18, 30],
      target: [0, 2, -2],
    },
    walk: {
      position: [0, 17],
      lookAt: [0, 2.5, -2],
    },
  },
  {
    index: 2,
    id: 'clock-market',
    name: 'Tháp Đồng Hồ & Chợ Dù',
    orbit: {
      position: [-6, 17, 32],
      target: [-30, 9, 4],
    },
    walk: {
      position: [-18, 22],
      lookAt: [-30, 9, 4],
    },
  },
  {
    index: 3,
    id: 'central-bridge',
    name: 'Cầu Trung Tâm & Tháp Đôi',
    orbit: {
      // Southwest river approach: frames the truss, both gatehouses, Twin-Spire H6 & North Bridge
      position: [-88, 27, 24],
      target: [-64, 4, -10],
    },
    walk: {
      position: [-41, -1.5],
      lookAt: [-86, 6, -16],
    },
  },
  {
    index: 4,
    id: 'south-bridge-garden',
    name: 'Cầu Nam & Vườn Rau',
    orbit: {
      // Southeast view over the allotment garden toward South Portal Bridge
      position: [-18, 28, 126],
      target: [-72, 2, 72],
    },
    walk: {
      position: [-68, 76],
      lookAt: [-92, 4, 58],
    },
  },
  {
    index: 5,
    id: 'north-bridge-valley',
    name: 'Cầu Đá Bắc & Thung Lũng',
    orbit: {
      // Elevated east-bank framing of the three stone arches, river & valley
      position: [-17, 27, -62],
      target: [-39, 3, -97],
    },
    walk: {
      position: [-18, -90],
      lookAt: [-34, 2.5, -95],
    },
  },
];
