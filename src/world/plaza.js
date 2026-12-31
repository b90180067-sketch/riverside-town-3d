import * as THREE from 'three';
import { PALETTE } from '../config/constants.js';
import { PLAZA_SPEC, UMBRELLA_POSITIONS } from '../config/layoutData.js';
import { createPlazaBumpTexture, createPlazaTexture } from '../systems/textures.js';

/**
 * Builds:
 * - Circular concentric brick/stone plaza at (0, 0, 0), R = 26m
 * - 3-tier verdigris fountain with animated water jets/droplets & rippling basin
 * - 7-step semi-circular stone amphitheater hugging NE arc (-112 deg .. +20 deg)
 * - 8 stone benches + 8 plaza lamp positions + 9 amphitheater planter tree positions
 */
export function buildPlazaAndAmphitheater(scene, batcher, colliders) {
  const { radius, fountainRadius, amphitheater } = PLAZA_SPEC;

  // 1. Circular Plaza Disc with 1024x1024 procedural concentric + 12-spoke texture
  const plazaTex = createPlazaTexture();
  const plazaGeo = new THREE.CircleGeometry(radius, 64);
  plazaGeo.rotateX(-Math.PI / 2);
  const plazaMat = new THREE.MeshStandardMaterial({
    map: plazaTex,
    bumpMap: createPlazaBumpTexture(),
    bumpScale: 0.055,
    roughness: 0.86,
    metalness: 0.0,
  });
  const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
  plazaMesh.position.set(0, 0.025, 0);
  plazaMesh.receiveShadow = true;
  plazaMesh.name = 'CentralCircularPlaza';
  scene.add(plazaMesh);

  // Outer plaza curb ring (subtle stone trim at r = 26m)
  const curbSegs = 48;
  for (let i = 0; i < curbSegs; i++) {
    const a = (i / curbSegs) * Math.PI * 2;
    // Skip curb along amphitheater inner edge so steps connect smoothly
    const normA = Math.atan2(Math.sin(a), Math.cos(a));
    if (normA >= amphitheater.angleStart && normA <= amphitheater.angleEnd) continue;
    const cx = Math.cos(a) * (radius + 0.25);
    const cz = Math.sin(a) * (radius + 0.25);
    batcher.addBox('stone', 0.55, 0.12, (2 * Math.PI * radius) / curbSegs + 0.15, {
      x: cx,
      y: 0.06,
      z: cz,
      ry: -a,
      color: PALETTE.PLAZA_STONE,
    });
  }

  // 2. Central Multi-Tier Verdigris Fountain at (0, 0, 0)
  // Step plinth (r = 5.8m, h = 0.22m)
  batcher.addCylinder('stone', fountainRadius, fountainRadius + 0.15, 0.22, 32, {
    x: 0,
    y: 0.11,
    z: 0,
    color: PALETTE.PLAZA_STONE,
  });

  // Circular basin rim built with 24 segments (r_out = 5.2, r_in = 4.65, h = 0.70)
  const basinSegs = 28;
  const rMid = 4.925;
  const rimThick = 0.58;
  const segArc = (2 * Math.PI * rMid) / basinSegs + 0.1;
  for (let i = 0; i < basinSegs; i++) {
    const a = (i / basinSegs) * Math.PI * 2;
    batcher.addBox('stone', rimThick, 0.7, segArc, {
      x: Math.cos(a) * rMid,
      y: 0.35,
      z: Math.sin(a) * rMid,
      ry: -a,
      color: PALETTE.PLAZA_STONE,
    });
    // Rounded coping cap on basin edge
    batcher.addBox('stone', rimThick + 0.16, 0.14, segArc, {
      x: Math.cos(a) * rMid,
      y: 0.73,
      z: Math.sin(a) * rMid,
      ry: -a,
      color: PALETTE.TRIM_WHITE,
    });
  }

  // Fountain dark basin floor
  batcher.addCylinder('stone', 4.7, 4.7, 0.2, 24, {
    x: 0,
    y: 0.22,
    z: 0,
    color: 0x2c6862,
  });

  // Animated turquoise water surface in basin (r = 4.65m, y = 0.58m)
  const basinWaterGeo = new THREE.CircleGeometry(4.68, 32);
  basinWaterGeo.rotateX(-Math.PI / 2);
  const basinWaterMat = new THREE.MeshStandardMaterial({
    color: 0x3eb5a8,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.92,
  });
  const basinWaterMesh = new THREE.Mesh(basinWaterGeo, basinWaterMat);
  basinWaterMesh.position.set(0, 0.58, 0);
  basinWaterMesh.name = 'FountainBasinWater';
  scene.add(basinWaterMesh);

  // 3-tier verdigris bronze column & bowls (SPEC 3.1)
  batcher.addCylinder('verdigris', 0.65, 1.05, 1.3, 14, {
    x: 0,
    y: 0.85,
    z: 0,
    color: PALETTE.VERDIGRIS_DARK,
  });
  // Tier 1 bowl (r = 2.10m at y = 1.65m)
  batcher.addCylinder('verdigris', 2.1, 1.15, 0.42, 18, {
    x: 0,
    y: 1.62,
    z: 0,
    color: PALETTE.VERDIGRIS,
  });
  batcher.addCylinder('verdigris', 1.92, 1.92, 0.08, 18, {
    x: 0,
    y: 1.84,
    z: 0,
    color: 0x57cfc2,
  });

  // Middle stem
  batcher.addCylinder('verdigris', 0.42, 0.58, 1.15, 12, {
    x: 0,
    y: 2.32,
    z: 0,
    color: PALETTE.VERDIGRIS_DARK,
  });
  // Tier 2 bowl (r = 1.35m at y = 2.95m)
  batcher.addCylinder('verdigris', 1.35, 0.72, 0.36, 16, {
    x: 0,
    y: 2.92,
    z: 0,
    color: PALETTE.VERDIGRIS,
  });
  batcher.addCylinder('verdigris', 1.18, 1.18, 0.07, 16, {
    x: 0,
    y: 3.11,
    z: 0,
    color: 0x57cfc2,
  });

  // Upper stem & Tier 3 crown finial (y = 4.10 .. 4.85m)
  batcher.addCylinder('verdigris', 0.25, 0.38, 1.0, 10, {
    x: 0,
    y: 3.55,
    z: 0,
    color: PALETTE.VERDIGRIS_DARK,
  });
  batcher.addCylinder('verdigris', 0.65, 0.32, 0.26, 12, {
    x: 0,
    y: 4.12,
    z: 0,
    color: PALETTE.VERDIGRIS,
  });
  batcher.addCylinder('verdigris', 0.08, 0.22, 0.65, 10, {
    x: 0,
    y: 4.55,
    z: 0,
    color: PALETTE.VERDIGRIS_LIGHT,
  });

  // Animated Fountain Water Particles (8 top parabolic jets + 12 middle overflow streams + central plume)
  const particleCount = 220;
  const pPositions = new Float32Array(particleCount * 3);
  const pMeta = [];
  for (let i = 0; i < particleCount; i++) {
    let type;
    let angle;
    let phase;
    let speed;
    if (i < 44) {
      // Central vertical plume
      type = 0;
      angle = (i / 44) * Math.PI * 2;
      phase = (i % 22) / 22;
      speed = 1.15;
    } else if (i < 132) {
      // 8 top-tier parabolic arcs falling into tier 1/basin
      type = 1;
      const jetIdx = i % 8;
      angle = (jetIdx / 8) * Math.PI * 2;
      phase = ((i - 44) / 88 + jetIdx * 0.13) % 1;
      speed = 0.85;
    } else {
      // 12 lower rim jets arcing into basin
      type = 2;
      const jetIdx = i % 12;
      angle = (jetIdx / 12) * Math.PI * 2 + 0.12;
      phase = ((i - 132) / 88 + jetIdx * 0.09) % 1;
      speed = 0.95;
    }
    pMeta.push({ type, angle, phase, speed });
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  pGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3.2, 0), 5.0);
  const pMat = new THREE.PointsMaterial({
    color: 0xe6faf8,
    size: 0.28,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const fountainParticles = new THREE.Points(pGeo, pMat);
  fountainParticles.name = 'AnimatedFountainJets';
  scene.add(fountainParticles);

  // Expanding ripple ring on basin surface
  const rippleGeo = new THREE.RingGeometry(1.4, 1.56, 32);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xc9f4ef,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const rippleRing = new THREE.Mesh(rippleGeo, rippleMat);
  rippleRing.position.set(0, 0.605, 0);
  scene.add(rippleRing);

  // Register circular walk collider for fountain
  colliders.addCircle(0, 0, fountainRadius + 0.15);

  // 3. Semi-Circular Amphitheater Steps (NE arc: -112 deg to +20 deg, 7 steps, R=26..39m)
  const { rIn, rOut, steps, stepHeight, angleStart, angleEnd, stairAngles } = amphitheater;
  const stepDepth = (rOut - rIn) / steps;
  const arcSegs = 26;
  const arcTotal = angleEnd - angleStart;
  const segAngle = arcTotal / arcSegs;

  for (let s = 0; s < steps; s++) {
    const r0 = rIn + s * stepDepth;
    const r1 = r0 + stepDepth + 0.08;
    const rMidStep = (r0 + r1) * 0.5;
    const topY = (s + 1) * stepHeight;

    for (let k = 0; k < arcSegs; k++) {
      const a = angleStart + (k + 0.5) * segAngle;
      const chordLen = rMidStep * segAngle + 0.16;
      const cx = Math.cos(a) * rMidStep;
      const cz = Math.sin(a) * rMidStep;

      // Solid stone step block from ground up to topY
      batcher.addBox('stone', stepDepth + 0.12, topY, chordLen, {
        x: cx,
        y: topY / 2,
        z: cz,
        ry: -a,
        color: s % 2 === 0 ? PALETTE.PLAZA_STONE : 0xdad0bd,
      });

      // Subtle darker nosing trim on front edge of each step
      batcher.addBox('stone', 0.16, 0.08, chordLen, {
        x: Math.cos(a) * (r0 + 0.06),
        y: topY - 0.04,
        z: Math.sin(a) * (r0 + 0.06),
        ry: -a,
        color: PALETTE.BRIDGE_STONE_DARK,
      });
    }
  }

  // 3 radial intermediate staircases at -90 deg, -45 deg, 0 deg (width 2.2m)
  for (const sa of stairAngles) {
    const cosA = Math.cos(sa);
    const sinA = Math.sin(sa);
    for (let s = 0; s < steps; s++) {
      const rHalf = rIn + s * stepDepth + stepDepth * 0.32;
      const yHalf = s * stepHeight + stepHeight * 0.5;
      batcher.addBox('stone', stepDepth * 0.52, yHalf, 2.2, {
        x: cosA * rHalf,
        y: yHalf / 2,
        z: sinA * rHalf,
        ry: -sa,
        color: PALETTE.TRIM_WHITE,
      });
    }
  }

  // Back retaining wall & raised planter bed behind top step (r = 39.0..41.5m, y = 3.15..3.90m)
  const topStepY = steps * stepHeight; // 3.15m
  const wallR = rOut + 0.45;
  for (let k = 0; k < arcSegs; k++) {
    const a = angleStart + (k + 0.5) * segAngle;
    const chord = wallR * segAngle + 0.2;
    batcher.addBox('stone', 0.9, topStepY + 0.85, chord, {
      x: Math.cos(a) * wallR,
      y: (topStepY + 0.85) / 2,
      z: Math.sin(a) * wallR,
      ry: -a,
      color: PALETTE.PLAZA_STONE,
    });
    // Planter earth backing behind retaining wall
    const planR = rOut + 1.65;
    batcher.addBox('wood', 1.7, topStepY + 0.2, planR * segAngle + 0.2, {
      x: Math.cos(a) * planR,
      y: (topStepY + 0.2) / 2,
      z: Math.sin(a) * planR,
      ry: -a,
      color: PALETTE.SOIL_DARK,
    });
  }

  // 9 planter trees evenly spaced along amphitheater back arc
  const amphitheaterTreePositions = [];
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9;
    const a = angleStart + u * arcTotal;
    const tr = rOut + 1.6;
    amphitheaterTreePositions.push([Math.cos(a) * tr, topStepY + 0.15, Math.sin(a) * tr]);
  }
  // Flower-filled timber planters between the amphitheater trees
  const flowerCols = [0xd85f59, 0xe5b03f, 0xf0e4d0, 0xd97d8d, 0x8f9dd6];
  for (let i = 0; i < 8; i++) {
    const a = angleStart + ((i + 1) / 9) * arcTotal;
    const tr = rOut + 1.6;
    const px = Math.cos(a) * tr;
    const pz = Math.sin(a) * tr;
    batcher.addBox('detail', 1.75, 0.42, 1.5, { x: px, y: topStepY + 0.31, z: pz, ry: -a, color: 0x6b4a31 });
    for (let k = 0; k < 3; k++) {
      const ox = (k - 1) * 0.48;
      const p = { x: px + ox * Math.cos(a) - 0.22 * Math.sin(a), z: pz + ox * Math.sin(a) + 0.22 * Math.cos(a) };
      batcher.addBox('detail', 0.44, 0.32, 0.42, { x: p.x, y: topStepY + 0.66, z: p.z, ry: -a, color: 0x5f8a45 });
      batcher.addBox('detail', 0.26, 0.18, 0.26, { x: p.x, y: topStepY + 0.88, z: p.z, ry: -a, color: flowerCols[(i + k) % flowerCols.length] });
    }
  }
  // Fountain crown finial + bronze spouts around tier 1
  batcher.addCylinder('verdigris', 0.16, 0.16, 0.26, 8, { x: 0, y: 4.98, z: 0, color: 0xd9b96f });
  batcher.addCylinder('verdigris', 0.04, 0.07, 0.75, 6, { x: 0, y: 5.45, z: 0, color: PALETTE.VERDIGRIS_LIGHT });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    batcher.addBox('verdigris', 0.42, 0.12, 0.12, {
      x: Math.cos(a) * 2.08,
      y: 1.86,
      z: Math.sin(a) * 2.08,
      ry: -a,
      color: 0x57cfc2,
    });
  }

  // 4. 8 Curved Stone Benches along South & West plaza perimeter (r = 23.0m)
  for (let i = 0; i < 8; i++) {
    const a = (32 + i * 25.5) * (Math.PI / 180); // covers +32 deg (ESE) through South to +210 deg (WNW)
    const bx = Math.cos(a) * 23.0;
    const bz = Math.sin(a) * 23.0;
    batcher.addBox('stone', 0.72, 0.5, 2.7, {
      x: bx,
      y: 0.25,
      z: bz,
      ry: -a,
      color: PALETTE.PLAZA_STONE,
    });
    batcher.addBox('stone', 0.82, 0.12, 2.85, {
      x: bx,
      y: 0.54,
      z: bz,
      ry: -a,
      color: PALETTE.TRIM_WHITE,
    });
    // Backrest + curved armrests (stone/iron garden bench silhouette)
    batcher.addBox('stone', 0.14, 0.72, 2.7, {
      x: Math.cos(a) * 23.42,
      y: 0.9,
      z: Math.sin(a) * 23.42,
      ry: -a,
      color: PALETTE.PLAZA_STONE,
    });
    for (const tSign of [-1, 1]) {
      const tx = Math.cos(a) * 23.1 - Math.sin(a) * tSign * 1.3;
      const tz = Math.sin(a) * 23.1 + Math.cos(a) * tSign * 1.3;
      batcher.addBox('stone', 0.78, 0.14, 0.16, {
        x: tx,
        y: 0.78,
        z: tz,
        ry: -a,
        color: PALETTE.TRIM_WHITE,
      });
      batcher.addBox('stone', 0.16, 0.62, 0.16, {
        x: tx,
        y: 0.44,
        z: tz,
        ry: -a,
        color: PALETTE.PLAZA_STONE,
      });
    }
    colliders.addBox(bx, bz, 1.0, 3.05, -a);
  }

  // 5. 8 Classical Plaza Lamp Positions around r = 25.2m
  // Keep lamp posts clear of the umbrella market canopies (west-south arc)
  const plazaLampPositions = [];
  const lampAngles = [0.22, 0.22 + Math.PI / 4, 0.22 + Math.PI / 2, 0.22 + Math.PI * 0.75,
    0.22 + Math.PI, 0.22 + Math.PI * 1.25, 0.22 + Math.PI * 1.5, 0.22 + Math.PI * 1.75];
  function lampClearOfMarket(lx, lz) {
    for (let i = 0; i < UMBRELLA_POSITIONS.length; i++) {
      const ux = UMBRELLA_POSITIONS[i][0];
      const uz = UMBRELLA_POSITIONS[i][1];
      if (Math.hypot(lx - ux, lz - uz) < 2.85) return false;
    }
    return true;
  }
  for (let i = 0; i < lampAngles.length; i++) {
    const a = lampAngles[i];
    const lx = Math.cos(a) * 25.2;
    const lz = Math.sin(a) * 25.2;
    if (!lampClearOfMarket(lx, lz)) continue;
    plazaLampPositions.push([lx, 0.05, lz]);
    colliders.addCircle(lx, lz, 0.22);
  }
  // Replacement for any lamp skipped in the market arc (west-north gap near clock tower)
  const fallbackLampAngles = [170, 186, 8, 205].map((d) => (d * Math.PI) / 180);
  for (let i = 0; i < fallbackLampAngles.length && plazaLampPositions.length < 8; i++) {
    const a = fallbackLampAngles[i];
    const lx = Math.cos(a) * 25.2;
    const lz = Math.sin(a) * 25.2;
    if (!lampClearOfMarket(lx, lz)) continue;
    let duplicate = false;
    for (let k = 0; k < plazaLampPositions.length; k++) {
      if (Math.hypot(lx - plazaLampPositions[k][0], lz - plazaLampPositions[k][2]) < 3.0) { duplicate = true; break; }
    }
    if (duplicate) continue;
    plazaLampPositions.push([lx, 0.05, lz]);
    colliders.addCircle(lx, lz, 0.22);
  }

  function update(elapsed) {
    const posArr = pGeo.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
      const m = pMeta[i];
      const t = (elapsed * m.speed + m.phase) % 1.0;
      let px;
      let py;
      let pz;

      if (m.type === 0) {
        // Central vertical plume rising from y = 4.85 to 6.1 and falling back into upper bowl
        const rad = 0.08 + t * 0.52;
        px = Math.cos(m.angle + elapsed * 0.6) * rad;
        pz = Math.sin(m.angle + elapsed * 0.6) * rad;
        py = 4.82 + 2.5 * t - 3.6 * t * t;
      } else if (m.type === 1) {
        // 8 top-tier arcs from r = 0.55, y = 4.15 -> basin r = 3.1, y = 0.6
        const rad = 0.55 + t * 2.55;
        px = Math.cos(m.angle) * rad;
        pz = Math.sin(m.angle) * rad;
        py = 4.15 + 1.15 * t - 4.7 * t * t;
      } else {
        // 12 lower-tier arcs from r = 1.95, y = 1.85 -> basin r = 3.7, y = 0.6
        const rad = 1.95 + t * 1.75;
        px = Math.cos(m.angle) * rad;
        pz = Math.sin(m.angle) * rad;
        py = 1.85 + 0.65 * t - 1.9 * t * t;
      }

      posArr[i * 3] = px;
      posArr[i * 3 + 1] = Math.max(0.58, py);
      posArr[i * 3 + 2] = pz;
    }
    pGeo.attributes.position.needsUpdate = true;

    // Gentle expanding water ripple ring inside basin
    const rCycle = (elapsed * 0.45) % 1.0;
    const scale = 0.6 + rCycle * 2.2;
    rippleRing.scale.set(scale, 1, scale);
    rippleMat.opacity = (1.0 - rCycle) * 0.45;
  }

  // Run initial particle placement so frame 1 already shows active fountain jets
  update(0.1);

  return {
    plazaLampPositions,
    amphitheaterTreePositions,
    plazaRadius: radius,
    fountainParticleCount: particleCount,
    amphitheaterStepCount: steps,
    benchCount: 8,
    update,
  };
}
