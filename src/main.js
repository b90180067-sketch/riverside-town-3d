import * as THREE from 'three';
import {
  CAMERA_CONFIG,
  DEFAULT_TIME_OF_DAY,
  LANDMARK_PRESETS,
  hourToLightingPreset,
} from './config/constants.js';
import {
  ANIME_UNIFORMS,
  WAVE_CONFIG,
  patchMaterialWithWave,
} from './systems/animeAir.js';
import { GeometryBatcher } from './systems/batcher.js';
import { createMaterialLibrary } from './systems/textures.js';
import { createLightingSystem } from './systems/lighting.js';
import { createColliderRegistry, createNavigationSystem } from './systems/navigation.js';
import { createControlsSystem } from './systems/controls.js';
import {
  ROAD_HALF_WIDTH,
  createRingRoadCurve,
  getObbCorners,
  obbOverlap,
} from './systems/spatial.js';
import { createRiverSystem } from './world/river.js';
import { createTerrainSystem } from './world/terrain.js';
import { createBridgesSystem } from './world/bridges.js';
import { buildPlazaAndAmphitheater } from './world/plaza.js';
import { buildClockTowerAndMarket } from './world/clockTowerMarket.js';
import { buildHeroBuildings } from './world/heroBuildings.js';
import { buildTownBlocks } from './world/townBlocks.js';
import { buildGardenAndRoads } from './world/gardenAndRoads.js';
import { buildFoliageAndProps } from './world/foliageAndProps.js';
import { buildAnimeRocksAndDistantHills } from './world/animeRocksAndDistantHills.js';
import { buildAnimeGrassAndEcosystem } from './world/animeGrassAndFlowers.js';
import { buildAnimeParticles } from './world/animeParticles.js';
import { buildAmbientDetails } from './world/ambientDetails.js';
import { createHudSystem } from './ui/hud.js';

function showFatalError(message) {
  const overlay = document.getElementById('loading-overlay');
  if (overlay) overlay.classList.add('hidden');
  const banner = document.getElementById('error-banner');
  const msg = document.getElementById('error-message');
  if (banner && msg) {
    banner.classList.remove('hidden');
    msg.textContent = message;
  }
}

function createLandmarksTelemetryObject() {
  const list = LANDMARK_PRESETS.map((p) => ({
    index: p.index,
    id: p.id,
    name: p.name,
    position: [...p.orbit.position],
  }));

  // All 16 EVAL_CRITERIA.md boolean flags; values are filled from actual
  // built systems via syncLandmarkFlags() once construction finishes.
  Object.assign(list, {
    sCurveRiver: false,
    southPortalBridge: false,
    middleTrussBridge: false,
    northStoneArchBridge: false,
    concentricPlaza: false,
    animatedFountain: false,
    amphitheaterSteps: false,
    clockTower: false,
    marketUmbrellas: false,
    northPinkPalazzo: false,
    eastCurvedCreamBuilding: false,
    southYellowArchBridge: false,
    southClassicBlueFacade: false,
    westTwinSpireBuilding: false,
    southwestGardenPlots: false,
    surroundingHills: false,
  });

  return list;
}

function parseFrozenTimeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawT = params.get('t');
  const parsedT = rawT !== null && rawT.trim() !== '' ? Number(rawT) : NaN;
  const frozenTime = Number.isFinite(parsedT) ? Math.max(0, parsedT) : null;
  const startWithWaveIntro = frozenTime === null && params.get('wave') === '1';
  return { frozenTime, startWithWaveIntro };
}

function computeViewportQuality() {
  const isMobile = window.innerWidth <= 768;
  const cap = isMobile ? 1.5 : 2.0;
  const effectivePixelRatio = Math.min(window.devicePixelRatio || 1, cap);
  return {
    isMobile,
    qualityTier: isMobile ? 'mobile' : 'desktop',
    effectivePixelRatio,
  };
}

function init() {
  const canvas = document.getElementById('scene-canvas');
  if (!canvas) {
    showFatalError('Không tìm thấy phần tử canvas #scene-canvas.');
    return;
  }

  const { frozenTime, startWithWaveIntro } = parseFrozenTimeFromUrl();
  let vpQuality = computeViewportQuality();

  // Initialize telemetry placeholder before ready (100% v1.0.0 backward-compatible + v2.0.0 animeUpgrade)
  const landmarksObj = createLandmarksTelemetryObject();
  const animeUpgradeStats = {
    version: '2.0.0',
    celShadingEnabled: true,
    proceduralClouds: true,
    grassClumpCount: 0,
    clusterTreeCount: 0,
    animeClusterTreeCount: 0,
    goldenTreeCount: 0,
    mossyBoulderCount: 0,
    wildflowerCount: 0,
    bushCount: 0,
    mushroomCount: 0,
    distantMountainLayerCount: 0,
    analyticParticleCount: 0,
    softGlowEnabled: true,
    waveRadius: WAVE_CONFIG.maxRadius,
    waveMax: WAVE_CONFIG.maxRadius,
    waveActive: false,
    waveComplete: true,
    waveProgress: 1.0,
    frozenTime,
    qualityTier: vpQuality.qualityTier,
    mobileReduced: vpQuality.isMobile,
    effectivePixelRatio: vpQuality.effectivePixelRatio,
    shaderErrorCount: 0,
    maskViolations: {
      river: 0,
      plaza: 0,
      bridges: 0,
      road: 0,
      buildings: 0,
    },
  };

  const stats = {
    ready: false,
    mode: 'orbit',
    timeOfDay: DEFAULT_TIME_OF_DAY,
    lightingPreset: hourToLightingPreset(DEFAULT_TIME_OF_DAY),
    activeLandmark: 0,
    activePreset: 0,
    bridgeCount: 3,
    buildingCount: 0,
    treeCount: 0,
    umbrellaCount: 12,
    carCount: 8,
    instancedMeshCount: 0,
    drawCalls: 0,
    triangles: 0,
    fps: 60,
    camera: {
      position: [...LANDMARK_PRESETS[0].orbit.position],
      target: [...LANDMARK_PRESETS[0].orbit.target],
    },
    cameraPosition: [...LANDMARK_PRESETS[0].orbit.position],
    cameraTarget: [...LANDMARK_PRESETS[0].orbit.target],
    memory: {
      geometries: 0,
      textures: 0,
    },
    landmarks: landmarksObj,
    animeUpgrade: animeUpgradeStats,
  };
  window.__SCENE_STATS__ = stats;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    showFatalError(`Trình duyệt không khởi tạo được ngữ cảnh WebGL: ${err?.message || err}`);
    return;
  }

  renderer.setPixelRatio(vpQuality.effectivePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    CAMERA_CONFIG.fov,
    window.innerWidth / Math.max(1, window.innerHeight),
    CAMERA_CONFIG.near,
    CAMERA_CONFIG.far
  );

  // Shared materials, batcher & walk colliders
  const { materials, dynamicMaterials } = createMaterialLibrary();
  const batcher = new GeometryBatcher();
  const colliders = createColliderRegistry();

  // --- Build Core World Systems (#1.1 -> #1.3 + #2.1 -> #2.4) ---
  const riverSystem = createRiverSystem();
  const terrainSystem = createTerrainSystem(riverSystem);
  terrainSystem.buildTerrain(scene);

  const riverVisuals = riverSystem.buildRiverVisuals(scene, batcher);
  const bridgesSystem = createBridgesSystem(riverSystem);
  const { bridgeLampPositions } = bridgesSystem.buildBridges(batcher);

  const roadCurve = createRingRoadCurve(bridgesSystem);

  const plazaSystem = buildPlazaAndAmphitheater(scene, batcher, colliders);
  const clockMarketSystem = buildClockTowerAndMarket(scene, batcher, colliders);
  const heroResult = buildHeroBuildings(batcher, colliders);
  const townResult = buildTownBlocks(
    batcher,
    riverSystem,
    terrainSystem,
    bridgesSystem,
    colliders,
    roadCurve,
    heroResult.footprints,
    clockMarketSystem.footprints
  );

  const gardenRoadsSystem = buildGardenAndRoads(
    scene,
    batcher,
    bridgesSystem,
    terrainSystem,
    dynamicMaterials,
    colliders,
    roadCurve
  );

  // Derive the 16 landmark telemetry flags from the systems that were actually built.
  {
    const heroGroups = new Set(heroResult.footprints.map((f) => f.group));
    Object.assign(landmarksObj, {
      sCurveRiver: Boolean(riverVisuals.waterMesh?.geometry?.attributes?.position?.count > 0),
      southPortalBridge: bridgesSystem.bridges.some((b) => b.id === 'south' && b.type === 'southPortal'),
      middleTrussBridge: bridgesSystem.bridges.some((b) => b.id === 'central' && b.type === 'centralTruss'),
      northStoneArchBridge: bridgesSystem.bridges.some((b) => b.id === 'north' && b.type === 'northStone'),
      concentricPlaza: plazaSystem.plazaRadius >= 25 && plazaSystem.benchCount >= 8,
      animatedFountain: plazaSystem.fountainParticleCount >= 200,
      amphitheaterSteps: plazaSystem.amphitheaterStepCount === 7,
      clockTower: clockMarketSystem.clockTowerBuilt === true && clockMarketSystem.buildingCount >= 2,
      marketUmbrellas: clockMarketSystem.umbrellaCount >= 12,
      northPinkPalazzo: heroGroups.has('H1'),
      eastCurvedCreamBuilding: heroGroups.has('H2'),
      southYellowArchBridge: heroGroups.has('H3'),
      southClassicBlueFacade: heroGroups.has('H4'),
      westTwinSpireBuilding: heroGroups.has('H6'),
      southwestGardenPlots: gardenRoadsSystem.gardenBedCount >= 16,
      surroundingHills: terrainSystem.getTerrainHeight(-320, -100) > 8,
    });
  }

  const foliageSystem = buildFoliageAndProps(scene, {
    riverSystem,
    terrainSystem,
    bridgesSystem,
    plazaLampPositions: plazaSystem.plazaLampPositions,
    amphitheaterTreePositions: plazaSystem.amphitheaterTreePositions,
    bridgeLampPositions,
    placedFootprints: townResult.placedFootprints,
    dynamicMaterials,
    roadCurve,
    colliders,
    solidFootprints: [
      ...heroResult.footprints,
      ...clockMarketSystem.footprints,
      ...townResult.placedFootprints.filter((f) => !f.isHill),
    ],
  });

  // --- Build Anime World 3D Upgrade Systems (#2.2, #2.3, #2.4) ---
  const rocksAndHillsSystem = buildAnimeRocksAndDistantHills(scene, {
    riverSystem,
    terrainSystem,
    bridgesSystem,
    roadCurve: gardenRoadsSystem.roadCurve,
    placedFootprints: townResult.placedFootprints,
    colliders,
  });

  const grassEcosystem = buildAnimeGrassAndEcosystem(scene, {
    riverSystem,
    terrainSystem,
    bridgesSystem,
    roadCurve: gardenRoadsSystem.roadCurve,
    placedFootprints: townResult.placedFootprints,
    boulderPositions: rocksAndHillsSystem.boulderPositions,
    clusterTreePositions: foliageSystem.clusterTreePositions,
    qualityTier: vpQuality.qualityTier,
  });

  const particlesSystem = buildAnimeParticles(scene, {
    goldenTreePositions: foliageSystem.goldenTreePositions,
    plazaCenter: [0, 1.8, 0],
    lampPositions: foliageSystem.lampPositions,
  });

  const ambientDetails = buildAmbientDetails(scene, {
    batcher,
    riverSystem,
    terrainSystem,
    bridgesSystem,
    treeShadowAnchors: foliageSystem.treeShadowAnchors,
    boulderPositions: rocksAndHillsSystem.boulderPositions,
  });

  // Finalize static merged geometry buckets into low-draw-call Meshes
  const batchedGroup = batcher.build(materials, {
    stucco: { cast: true, receive: true },
    roofTile: { cast: true, receive: true },
    verdigris: { cast: true, receive: true },
    stone: { cast: true, receive: true },
    slate: { cast: true, receive: true },
    truss: { cast: true, receive: true },
    wood: { cast: false, receive: true },
    windowDark: { cast: false, receive: true },
    windowLit: { cast: false, receive: true },
    asphalt: { cast: false, receive: true },
    detail: { cast: false, receive: true },
    lampGlow: { cast: false, receive: false },
  });
  scene.add(batchedGroup);

  // Patch every built-in MeshStandardMaterial / MeshBasicMaterial in the scene with synchronized uWave
  let actualInstancedCount = 0;
  scene.traverse((obj) => {
    if (obj.isInstancedMesh) actualInstancedCount += 1;
    if (obj.isMesh && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        if (m && (m.isMeshStandardMaterial || m.isMeshBasicMaterial)) {
          patchMaterialWithWave(m);
        }
      }
    }
  });

  // --- Build Interactive Systems (#1.4 + #2.1 + #2.4) ---
  const lightingSystem = createLightingSystem(scene, renderer, {
    dynamicMaterials,
    riverVisuals,
    onClockUpdate: (hr) => clockMarketSystem.updateClockHour(hr),
  });

  const navigationSystem = createNavigationSystem(
    riverSystem,
    terrainSystem,
    bridgesSystem,
    colliders
  );

  let hudSystem = null;
  const controlsSystem = createControlsSystem(
    camera,
    canvas,
    navigationSystem,
    terrainSystem,
    (newMode) => {
      if (hudSystem) hudSystem.syncMode(newMode);
    }
  );

  // --- Initialize World Reveal Wave & Deterministic ?t= State ---
  let waveSpeed = WAVE_CONFIG.speed;
  let waveActive = false;
  let wavePinnedInFrozen = false;

  if (frozenTime !== null) {
    ANIME_UNIFORMS.uTime.value = frozenTime;
    const frozenWave = Math.min(WAVE_CONFIG.maxRadius, frozenTime * WAVE_CONFIG.speed);
    ANIME_UNIFORMS.uWave.value = frozenWave;
    waveActive = frozenWave < WAVE_CONFIG.maxRadius - 0.5;
    wavePinnedInFrozen = true;
  } else if (startWithWaveIntro) {
    ANIME_UNIFORMS.uTime.value = 0.0;
    ANIME_UNIFORMS.uWave.value = 0.0;
    waveActive = true;
  } else {
    ANIME_UNIFORMS.uTime.value = 0.0;
    ANIME_UNIFORMS.uWave.value = WAVE_CONFIG.maxRadius;
    waveActive = false;
  }

  // Deterministic placement of all dynamic systems at initial time (critical for ?t=8)
  const initialElapsed = frozenTime !== null ? frozenTime : 0.0;
  riverVisuals.update(initialElapsed);
  plazaSystem.update(initialElapsed);
  gardenRoadsSystem.update(0, initialElapsed);
  foliageSystem.update(0, initialElapsed);
  particlesSystem.update();

  // Audit spatial exclusion zones once at startup for telemetry + expose G5.3 API
  function checkExclusionZones() {
    const gAudit = grassEcosystem.checkExclusions();
    const bAudit = rocksAndHillsSystem.checkExclusions();
    const riverViolations = gAudit.riverViolations + bAudit.riverViolations;
    const plazaViolations = gAudit.plazaViolations + bAudit.plazaViolations;
    const bridgeViolations = gAudit.bridgeViolations + bAudit.bridgeViolations;
    const roadViolations = (gAudit.roadViolations || 0) + (bAudit.roadViolations || 0);
    const buildingViolations = (gAudit.buildingViolations || 0) + (bAudit.buildingViolations || 0);
    const foliage = foliageSystem.checkFoliagePlacements();
    const foliageViolations = foliage.treeRoadViolations + foliage.treeRiverViolations + foliage.treeBuildingViolations
      + foliage.floatingWillows + foliage.lampRoadViolations + foliage.lampRiverViolations + foliage.lampBuildingViolations;
    return {
      ok: riverViolations === 0 && plazaViolations === 0 && bridgeViolations === 0 && roadViolations === 0
        && buildingViolations === 0 && foliageViolations === 0,
      riverViolations,
      plazaViolations,
      bridgeViolations,
      roadViolations,
      buildingViolations,
      foliageViolations,
      foliage,
      checkedGrassCount: gAudit.checkedGrassCount,
      checkedBoulderCount: bAudit.checkedBoulderCount,
    };
  }
  const initialExclusionAudit = checkExclusionZones();

  function checkObjectPlacements() {
    const groups = [];
    heroResult.footprints.forEach((f) => groups.push(f));
    clockMarketSystem.footprints.forEach((f) => groups.push(f));
    townResult.placedFootprints.forEach((f, idx) => {
      if (!f.isHill) groups.push({ ...f, group: `town-${idx}` });
    });

    let overlapCount = 0;
    const overlapPairs = [];
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const a = groups[i];
        const b = groups[j];
        if (a.group === b.group) continue;
        if (obbOverlap(a, b, 0)) {
          overlapCount += 1;
          if (overlapPairs.length < 6) overlapPairs.push(`${a.group}×${b.group}`);
        }
      }
    }

    let roadConflicts = 0;
    let riverConflicts = 0;
    let bridgeConflicts = 0;
    for (let i = 0; i < groups.length; i++) {
      const f = groups[i];
      const pts = getObbCorners(f.x, f.z, f.w, f.d, f.yaw || 0);
      let roadHit = false;
      let riverHit = false;
      let bridgeHit = false;
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k];
        if (townResult.roadSampler.distance(p.x, p.z) < ROAD_HALF_WIDTH + 0.05) roadHit = true;
        const rv = riverSystem.queryRiver(p.x, p.z);
        if (rv.bankDist < -0.1) riverHit = true;
        for (let bi = 0; bi < bridgesSystem.bridges.length; bi++) {
          const b = bridgesSystem.bridges[bi];
          const dx = p.x - b.cx;
          const dz = p.z - b.cz;
          const s = dx * b.dirX + dz * b.dirZ;
          const lat = dx * b.latX + dz * b.latZ;
          if (Math.abs(s) <= b.halfL + b.rampLen && Math.abs(lat) <= b.halfW + 0.1) bridgeHit = true;
        }
      }
      if (roadHit) roadConflicts += 1;
      if (riverHit) riverConflicts += 1;
      if (bridgeHit) bridgeConflicts += 1;
    }

    // Road ribbon & vehicle lanes must stay on bridge decks wherever over water
    let roadOverWaterOffBridge = 0;
    let maxRoadLatOnBridge = 0;
    for (let i = 0; i < 480; i++) {
      const t = i / 480;
      const pt = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t).normalize();
      const nx = tan.z;
      const nz = -tan.x;
      for (const off of [-1.55, 0, 1.55]) {
        const px = pt.x + nx * off;
        const pz = pt.z + nz * off;
        const rv = riverSystem.queryRiver(px, pz);
        if (rv.dist < rv.halfWidth) {
          const br = bridgesSystem.queryBridges(px, pz);
          if (!br.onBridge) roadOverWaterOffBridge += 1;
          else maxRoadLatOnBridge = Math.max(maxRoadLatOnBridge, Math.abs(br.lat));
        }
      }
    }

    const foliage = foliageSystem.checkFoliagePlacements();
    const foliageViolations = foliage.treeRoadViolations + foliage.treeRiverViolations + foliage.treeBuildingViolations
      + foliage.floatingWillows + foliage.lampRoadViolations + foliage.lampRiverViolations + foliage.lampBuildingViolations;

    return {
      ok: overlapCount === 0 && roadConflicts === 0 && riverConflicts === 0 && bridgeConflicts === 0
        && roadOverWaterOffBridge === 0 && foliageViolations === 0,
      roadOverWaterOffBridge,
      maxRoadLatOnBridge: Math.round(maxRoadLatOnBridge * 100) / 100,
      foliage,
      overlapCount,
      overlapPairs,
      roadConflicts,
      riverConflicts,
      bridgeConflicts,
      checkedGroups: groups.length,
      townGroundHouses: townResult.groundHouseCount,
      townHillsideHouses: townResult.hillsideHouseCount,
      roadSkewDeg: bridgesSystem.bridges
        .filter((b) => b.id === 'north' || b.id === 'south')
        .map((b) => {
          let best = Infinity;
          let bestT = 0;
          for (let i = 0; i < 600; i++) {
            const pt = roadCurve.getPointAt(i / 600);
            const d = Math.hypot(pt.x - b.cx, pt.z - b.cz);
            if (d < best) { best = d; bestT = i / 600; }
          }
          const tan = roadCurve.getTangentAt(bestT).normalize();
          const dot = Math.min(1, Math.abs(tan.x * b.dirX + tan.z * b.dirZ));
          return Math.round((Math.acos(dot) * 180 / Math.PI) * 100) / 100;
        }),
    };
  }
  const objectPlacementAudit = checkObjectPlacements();

  // Populate static telemetry counts
  stats.bridgeCount = bridgesSystem.bridges.length;
  stats.buildingCount = clockMarketSystem.buildingCount + heroResult.buildingCount + townResult.buildingCount;
  stats.treeCount = foliageSystem.treeCount;
  stats.umbrellaCount = clockMarketSystem.umbrellaCount;
  stats.carCount = gardenRoadsSystem.carCount;
  stats.instancedMeshCount = actualInstancedCount;

  animeUpgradeStats.clusterTreeCount = foliageSystem.clusterTreeCount;
  animeUpgradeStats.animeClusterTreeCount = foliageSystem.clusterTreeCount;
  animeUpgradeStats.goldenTreeCount = foliageSystem.goldenTreeCount;
  animeUpgradeStats.mossyBoulderCount = rocksAndHillsSystem.mossyBoulderCount;
  animeUpgradeStats.wildflowerCount = grassEcosystem.wildflowerCount;
  animeUpgradeStats.bushCount = grassEcosystem.bushCount;
  animeUpgradeStats.mushroomCount = grassEcosystem.mushroomCount;
  animeUpgradeStats.distantMountainLayerCount = rocksAndHillsSystem.distantMountainLayerCount;
  animeUpgradeStats.analyticParticleCount = particlesSystem.analyticParticleCount;
  animeUpgradeStats.softGlowEnabled = particlesSystem.softGlowEnabled;
  animeUpgradeStats.reedClumpCount = ambientDetails.reedCount;
  animeUpgradeStats.lilyPadCount = ambientDetails.lilyPadCount;
  animeUpgradeStats.rowboatCount = ambientDetails.rowboatCount;
  animeUpgradeStats.contactShadowCount = ambientDetails.contactShadowCount;
  animeUpgradeStats.maskViolations.river = initialExclusionAudit.riverViolations;
  animeUpgradeStats.maskViolations.plaza = initialExclusionAudit.plazaViolations;
  animeUpgradeStats.maskViolations.bridges = initialExclusionAudit.bridgeViolations;
  animeUpgradeStats.maskViolations.road = initialExclusionAudit.roadViolations;
  animeUpgradeStats.maskViolations.buildings = initialExclusionAudit.buildingViolations;
  animeUpgradeStats.foliageAudit = initialExclusionAudit.foliage;
  stats.objectPlacementAudit = objectPlacementAudit;

  function syncTelemetryFromRender() {
    const activeIdx = controlsSystem.getActiveLandmark();
    stats.mode = controlsSystem.getMode();
    stats.timeOfDay = lightingSystem.getTimeOfDay();
    stats.lightingPreset = lightingSystem.getLightingPreset();
    stats.activeLandmark = activeIdx;
    stats.activePreset = activeIdx;
    stats.drawCalls = renderer.info.render.calls;
    stats.triangles = renderer.info.render.triangles;
    controlsSystem.syncCameraArrays(
      stats.camera.position,
      stats.camera.target,
      stats.cameraPosition,
      stats.cameraTarget
    );
    stats.memory.geometries = renderer.info.memory.geometries;
    stats.memory.textures = renderer.info.memory.textures;

    const wVal = ANIME_UNIFORMS.uWave.value;
    const wMax = WAVE_CONFIG.maxRadius;
    const wDone = wVal >= wMax - 0.5;
    animeUpgradeStats.grassClumpCount = grassEcosystem.getGrassClumpCount();
    animeUpgradeStats.waveRadius = Math.round(wVal * 100) / 100;
    animeUpgradeStats.waveMax = wMax;
    animeUpgradeStats.waveActive = waveActive && !wDone;
    animeUpgradeStats.waveComplete = wDone;
    animeUpgradeStats.waveProgress = Math.max(0, Math.min(1, Math.round((wVal / wMax) * 1000) / 1000));
    animeUpgradeStats.qualityTier = vpQuality.qualityTier;
    animeUpgradeStats.mobileReduced = vpQuality.isMobile;
    animeUpgradeStats.effectivePixelRatio = vpQuality.effectivePixelRatio;
  }

  function triggerWave(options = {}) {
    if (options && options.instantComplete === true) {
      ANIME_UNIFORMS.uWave.value = WAVE_CONFIG.maxRadius;
      waveActive = false;
      wavePinnedInFrozen = false;
    } else {
      const hasStart = typeof options?.startRadius === 'number' && Number.isFinite(options.startRadius);
      const startRadius = hasStart
        ? Math.max(0, Math.min(WAVE_CONFIG.maxRadius, options.startRadius))
        : 0.0;
      waveSpeed =
        typeof options?.speed === 'number' && Number.isFinite(options.speed) && options.speed > 0
          ? options.speed
          : WAVE_CONFIG.speed;
      ANIME_UNIFORMS.uWave.value = startRadius;
      wavePinnedInFrozen = frozenTime !== null && hasStart;
      waveActive = startRadius < WAVE_CONFIG.maxRadius - 0.5;
    }
    renderer.render(scene, camera);
    syncTelemetryFromRender();
    return {
      ok: true,
      waveRadius: animeUpgradeStats.waveRadius,
      waveMax: animeUpgradeStats.waveMax,
      waveActive: animeUpgradeStats.waveActive,
      waveComplete: animeUpgradeStats.waveComplete,
      waveProgress: animeUpgradeStats.waveProgress,
    };
  }

  hudSystem = createHudSystem({
    controls: controlsSystem,
    lighting: lightingSystem,
    riverSystem,
    bridgesSystem,
    roadCurve: gardenRoadsSystem.roadCurve,
    frozenTime,
    onTriggerWave: () => triggerWave({ startRadius: 0.0 }),
    onSyncStats: () => {
      particlesSystem.update();
      renderer.render(scene, camera);
      syncTelemetryFromRender();
    },
  });

  // --- Global Automation & Verification API (v1.0.0 + v2.0.0) ---
  window.__TELEPORT_TO__ = (index, options = {}) => {
    const result = controlsSystem.teleportTo(index, options);
    if (!result.ok) {
      return result;
    }
    hudSystem.syncActiveLandmark(index);
    hudSystem.syncMode(controlsSystem.getMode());
    renderer.render(scene, camera);
    syncTelemetryFromRender();
    result.camera = {
      position: [...stats.camera.position],
      target: [...stats.camera.target],
    };
    return result;
  };

  window.__SET_MODE__ = (mode) => {
    const res = controlsSystem.setMode(mode);
    if (!res.ok) return res;
    hudSystem.syncMode(res.mode);
    renderer.render(scene, camera);
    syncTelemetryFromRender();
    return res;
  };

  window.__SET_TIME_OF_DAY__ = (hourOrPreset) => {
    const res = lightingSystem.setTimeOfDay(hourOrPreset);
    hudSystem.syncTime(res.timeOfDay);
    particlesSystem.update();
    renderer.render(scene, camera);
    syncTelemetryFromRender();
    return { ok: true, ...res };
  };

  window.__TRIGGER_WAVE__ = triggerWave;
  window.__CHECK_EXCLUSION_ZONES__ = checkExclusionZones;
  window.__CHECK_OBJECT_PLACEMENT__ = checkObjectPlacements;

  // --- Resize & Mobile Quality Tier Sync (Zero Buffer Reallocation) ---
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    vpQuality = computeViewportQuality();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(vpQuality.effectivePixelRatio);
    renderer.setSize(w, h, false);
    grassEcosystem.setQualityTier(vpQuality.qualityTier);
    syncTelemetryFromRender();
  });

  let contextLost = false;
  const contextNotice = document.getElementById('context-notice');

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    contextLost = true;
    if (contextNotice) contextNotice.classList.remove('hidden');
  });

  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    if (contextNotice) contextNotice.classList.add('hidden');
  });

  // --- Pre-compile Shaders & Verify GLSL Program Link Status (G5.1) ---
  renderer.compile(scene, camera);
  renderer.render(scene, camera);

  const gl = renderer.getContext();
  let shaderErrCount = 0;
  if (gl) {
    const programs = renderer.info.programs || [];
    for (let i = 0; i < programs.length; i++) {
      const p = programs[i];
      if (p && p.program && !gl.getProgramParameter(p.program, gl.LINK_STATUS)) {
        shaderErrCount += 1;
      }
    }
    if (gl.getError() !== gl.NO_ERROR) {
      shaderErrCount += 1;
    }
  }
  animeUpgradeStats.shaderErrorCount = shaderErrCount;

  syncTelemetryFromRender();
  stats.ready = true;

  // Fade out loading overlay smoothly
  const loadingOverlay = document.getElementById('loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.classList.add('fade-out');
    setTimeout(() => loadingOverlay.classList.add('hidden'), 380);
  }

  // --- Main Render Loop (Zero Per-Frame Heap Allocations) ---
  const clock = new THREE.Clock();
  let elapsedTotal = initialElapsed;
  let fpsAccumFrames = 0;
  let fpsAccumTime = 0;
  let hudTimer = 0;
  const hudFramePayload = {
    fps: stats.fps,
    cameraPos: stats.cameraPosition,
    cameraTarget: stats.cameraTarget,
  };

  function animate() {
    requestAnimationFrame(animate);
    if (contextLost) return;

    const rawDt = Math.min(clock.getDelta(), 0.05);

    if (frozenTime === null) {
      elapsedTotal += rawDt;
      ANIME_UNIFORMS.uTime.value = elapsedTotal;

      controlsSystem.update(rawDt);
      riverVisuals.update(elapsedTotal);
      plazaSystem.update(elapsedTotal);
      gardenRoadsSystem.update(rawDt, elapsedTotal);
      foliageSystem.update(rawDt, elapsedTotal);
    } else {
      // Deterministic frozen time (?t=8): keep all animations pinned identically at frozenTime
      ANIME_UNIFORMS.uTime.value = frozenTime;
      controlsSystem.update(0);
    }

    // Advance world reveal wave if active and not explicitly pinned at a test radius
    if (waveActive && !wavePinnedInFrozen) {
      const nextR = ANIME_UNIFORMS.uWave.value + rawDt * waveSpeed;
      if (nextR >= WAVE_CONFIG.maxRadius - 0.5) {
        ANIME_UNIFORMS.uWave.value = WAVE_CONFIG.maxRadius;
        waveActive = false;
      } else {
        ANIME_UNIFORMS.uWave.value = nextR;
      }
    }

    particlesSystem.update();
    renderer.render(scene, camera);

    // Sliding 500ms FPS calculation
    fpsAccumFrames += 1;
    fpsAccumTime += rawDt;
    if (fpsAccumTime >= 0.5) {
      stats.fps = Math.max(1, Math.round(fpsAccumFrames / fpsAccumTime));
      fpsAccumFrames = 0;
      fpsAccumTime = 0;
    }

    syncTelemetryFromRender();

    // Refresh minimap & HUD text at ~15 Hz (skip DOM churn when frozenTime is pinned and steady)
    hudTimer += rawDt;
    if (hudTimer >= 0.066) {
      hudTimer = 0;
      hudFramePayload.fps = stats.fps;
      hudSystem.updateFrame(hudFramePayload);
    }
  }

  requestAnimationFrame(animate);
}

try {
  init();
} catch (err) {
  showFatalError(`Lỗi khởi chạy cảnh 3D: ${err?.message || err}`);
}
