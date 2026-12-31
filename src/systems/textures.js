import * as THREE from 'three';
import { PALETTE } from '../config/constants.js';
import { patchMaterialWithWave } from './animeAir.js';

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1024x1024 Circular Plaza Paver Texture:
 * Concentric stone & terracotta rings + 12 radial spokes
 */
export function createPlazaTexture() {
  const size = 1024;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2;

  // Base stone color
  ctx.fillStyle = '#E4D9C6';
  ctx.fillRect(0, 0, size, size);

  const toPx = (meters) => (meters / 26.0) * R;

  // Concentric bands (SPEC 3.1)
  const bands = [
    { r0: 0, r1: 7.5, color: '#E4D9C6' },
    { r0: 7.5, r1: 10.5, color: '#BC6F4E' },
    { r0: 10.5, r1: 15.0, color: '#E4D9C6' },
    { r0: 15.0, r1: 18.5, color: '#BC6F4E' },
    { r0: 18.5, r1: 24.5, color: '#E4D9C6' },
    { r0: 24.5, r1: 26.2, color: '#BC6F4E' },
  ];

  for (const b of bands) {
    ctx.beginPath();
    ctx.arc(cx, cy, toPx(b.r1), 0, Math.PI * 2);
    ctx.arc(cx, cy, toPx(b.r0), 0, Math.PI * 2, true);
    ctx.fillStyle = b.color;
    ctx.fill();
  }

  // Subtle concentric stone grout lines
  ctx.strokeStyle = 'rgba(110, 92, 74, 0.24)';
  ctx.lineWidth = 2;
  for (let m = 6.0; m <= 26.0; m += 1.5) {
    ctx.beginPath();
    ctx.arc(cx, cy, toPx(m), 0, Math.PI * 2);
    ctx.stroke();
  }

  // 12 radial terracotta spokes (every 30 deg, width 0.85m)
  const spokeWidth = toPx(0.85);
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 6);
    ctx.fillStyle = '#BC6F4E';
    ctx.fillRect(toPx(5.2), -spokeWidth / 2, toPx(20.8), spokeWidth);
    ctx.strokeStyle = 'rgba(244, 234, 205, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(toPx(5.2), -spokeWidth / 2, toPx(20.8), spokeWidth);
    ctx.restore();
  }
  ctx.restore();

  // Subtle fan-paver speckles for organic stone look
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3200; i++) {
    const a = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * R;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.09)' : 'rgba(90,72,56,0.09)';
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = finalizeTexture(canvas, { repeatX: 1, repeatY: 1 });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Subtle neutral stucco plaster grain (white-centered so vertexColors tint accurately)
 */
export function createStuccoTexture() {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f6f4ef';
  ctx.fillRect(0, 0, size, size);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 8;
    const h = 2 + rand() * 6;
    const v = 228 + Math.floor(rand() * 27);
    ctx.fillStyle = `rgb(${v},${v - 2},${v - 4})`;
    ctx.fillRect(x, y, w, h);
  }

  // Faint horizontal plaster course lines
  ctx.strokeStyle = 'rgba(180, 170, 155, 0.14)';
  ctx.lineWidth = 1;
  for (let y = 0; y < size; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, { repeatX: 2, repeatY: 2 });
}

/**
 * Subtle terracotta roof tile pattern (neutral light tone for vertexColor multiplication)
 */
export function createRoofTileTexture() {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#efefef';
  ctx.fillRect(0, 0, size, size);

  const rowH = 16;
  const colW = 16;
  for (let y = 0; y < size; y += rowH) {
    const offset = ((y / rowH) % 2) * (colW / 2);
    for (let x = -colW; x < size + colW; x += colW) {
      const shade = 220 + (((x * 13 + y * 7) & 31));
      ctx.fillStyle = `rgb(${shade},${shade - 6},${shade - 10})`;
      ctx.fillRect(x + offset, y, colW - 1, rowH - 2);
    }
    ctx.fillStyle = 'rgba(90, 60, 45, 0.25)';
    ctx.fillRect(0, y + rowH - 2, size, 2);
  }

  return finalizeTexture(canvas, { repeatX: 3, repeatY: 3 });
}

/**
 * Stone masonry texture for bridges, quays, and amphitheater
 */
export function createStoneTexture() {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ece9e1';
  ctx.fillRect(0, 0, size, size);

  const rowH = 24;
  for (let row = 0; row < size / rowH; row++) {
    const y = row * rowH;
    const offset = (row % 2) * 24;
    for (let x = -48; x < size + 48; x += 48) {
      const shade = 226 + (((row * 17 + x * 5) & 23));
      ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 6})`;
      ctx.fillRect(x + offset + 1, y + 1, 46, rowH - 2);
    }
  }
  ctx.strokeStyle = 'rgba(110, 102, 92, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += rowH) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, { repeatX: 2, repeatY: 2 });
}

/**
 * Asphalt road with dashed white center line
 */
export function createRoadTexture() {
  const w = 128;
  const h = 256;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5a5e63';
  ctx.fillRect(0, 0, w, h);

  // Edge curbs
  ctx.fillStyle = '#8b8a82';
  ctx.fillRect(0, 0, 8, h);
  ctx.fillRect(w - 8, 0, 8, h);

  // Subtle grain
  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 800; i++) {
    const x = 8 + rand() * (w - 16);
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Center dashed white stripe
  ctx.fillStyle = '#ece9df';
  ctx.fillRect(w / 2 - 2.5, 24, 5, 92);
  ctx.fillRect(w / 2 - 2.5, 152, 5, 92);

  return finalizeTexture(canvas, { repeatX: 1, repeatY: 1 });
}

/**
 * Dynamic Clock Face Texture (hands updated as timeOfDay changes)
 */
export function createClockFaceHandle() {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function draw(hourValue) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.45;

    ctx.clearRect(0, 0, size, size);

    // Outer brass/stone rim
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = '#8b7350';
    ctx.fill();

    // Cream dial
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#fbf6e8';
    ctx.fill();

    ctx.strokeStyle = '#3c3832';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 12 hour markers
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 - Math.PI / 2;
      const major = i % 3 === 0;
      const r0 = major ? r * 0.72 : r * 0.8;
      const r1 = r * 0.92;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.strokeStyle = '#2c2924';
      ctx.lineWidth = major ? 6 : 3;
      ctx.stroke();
    }

    // Hour & Minute hands
    const hrs = hourValue % 12;
    const mins = (hourValue - Math.floor(hourValue)) * 60;

    const hourAngle = ((hrs + mins / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const minAngle = (mins / 60) * Math.PI * 2 - Math.PI / 2;

    // Hour hand
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hourAngle) * (r * 0.52), cy + Math.sin(hourAngle) * (r * 0.52));
    ctx.strokeStyle = '#24211d';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Minute hand
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAngle) * (r * 0.76), cy + Math.sin(minAngle) * (r * 0.76));
    ctx.strokeStyle = '#24211d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Center cap
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#9d7c4a';
    ctx.fill();

    tex.needsUpdate = true;
  }

  draw(16.4);
  return { texture: tex, updateHour: draw };
}

/**
 * Shared PBR material library used across the batched world & hero landmarks
 */
export function createMaterialLibrary() {
  const stuccoTex = createStuccoTexture();
  const roofTex = createRoofTileTexture();
  const stoneTex = createStoneTexture();

  const windowLitMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.15,
    emissive: new THREE.Color(0xffca6b),
    emissiveIntensity: 0.0,
  });

  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    roughness: 0.3,
    metalness: 0.0,
    emissive: new THREE.Color(PALETTE.LAMP_GLOW),
    emissiveIntensity: 0.15,
  });

  const carHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    roughness: 0.2,
    emissive: new THREE.Color(0xffe9a6),
    emissiveIntensity: 0.1,
  });

  const carTaillightMat = new THREE.MeshStandardMaterial({
    color: 0xb02822,
    roughness: 0.3,
    emissive: new THREE.Color(0xff3824),
    emissiveIntensity: 0.1,
  });

  const materials = {
    stucco: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stuccoTex,
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.0,
    }),
    roofTile: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roofTex,
      vertexColors: true,
      roughness: 0.76,
      metalness: 0.02,
    }),
    verdigris: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.52,
      metalness: 0.22,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stoneTex,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.0,
    }),
    slate: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.08,
    }),
    truss: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.38,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
    }),
    windowDark: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.2,
    }),
    windowLit: windowLitMat,
    asphalt: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
    }),
    lampGlow: lampGlowMat,
    carHeadlight: carHeadlightMat,
    carTaillight: carTaillightMat,
  };

  // Inject synchronized world reveal wave `uWave` across all architectural & vehicle materials
  for (const mat of Object.values(materials)) {
    patchMaterialWithWave(mat);
  }

  return {
    materials,
    dynamicMaterials: {
      windowLitMat,
      lampGlowMat,
      carHeadlightMat,
      carTaillightMat,
    },
  };
}
