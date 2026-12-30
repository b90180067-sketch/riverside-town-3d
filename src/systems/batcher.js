import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

/**
 * Prepares a BufferGeometry so mergeGeometries never fails:
 * - non-indexed
 * - has position, normal, uv, and linear vertex color attribute
 * - transformed in-place into world space
 */
function normalizeGeometry(sourceGeo, matrix, hexColor) {
  const geo = sourceGeo.index ? sourceGeo.toNonIndexed() : sourceGeo.clone();
  geo.applyMatrix4(matrix);

  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }

  const posCount = geo.attributes.position.count;
  if (!geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(posCount * 2), 2));
  }

  // Keep only position, normal, uv, color so every geometry in a bucket shares exact attributes
  for (const attrName of Object.keys(geo.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      geo.deleteAttribute(attrName);
    }
  }

  _color.setHex(hexColor ?? 0xffffff);
  const colors = new Float32Array(posCount * 3);
  for (let i = 0; i < posCount; i++) {
    colors[i * 3] = _color.r;
    colors[i * 3 + 1] = _color.g;
    colors[i * 3 + 2] = _color.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Collects static procedural geometries grouped by material key and merges each bucket
 * into a single draw-call Mesh. Keeps draw calls low (well under 180) while preserving
 * per-part pastel color variation via vertexColors.
 */
export class GeometryBatcher {
  constructor() {
    this.buckets = new Map();
    this.primitiveCache = new Map();
  }

  getBox(w = 1, h = 1, d = 1) {
    const key = `box:${w}:${h}:${d}`;
    let g = this.primitiveCache.get(key);
    if (!g) {
      g = new THREE.BoxGeometry(w, h, d);
      this.primitiveCache.set(key, g);
    }
    return g;
  }

  getCylinder(rt, rb, h, segs = 10) {
    const key = `cyl:${rt}:${rb}:${h}:${segs}`;
    let g = this.primitiveCache.get(key);
    if (!g) {
      g = new THREE.CylinderGeometry(rt, rb, h, segs);
      this.primitiveCache.set(key, g);
    }
    return g;
  }

  getCone(r, h, segs = 4) {
    const key = `cone:${r}:${h}:${segs}`;
    let g = this.primitiveCache.get(key);
    if (!g) {
      g = new THREE.ConeGeometry(r, h, segs);
      this.primitiveCache.set(key, g);
    }
    return g;
  }

  addGeometry(bucketKey, sourceGeo, {
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
    color = 0xffffff,
    matrix = null,
  } = {}) {
    let list = this.buckets.get(bucketKey);
    if (!list) {
      list = [];
      this.buckets.set(bucketKey, list);
    }
    if (matrix) {
      _mat4.copy(matrix);
    } else {
      _pos.set(x, y, z);
      _euler.set(rx, ry, rz, 'YXZ');
      _quat.setFromEuler(_euler);
      _scale.set(sx, sy, sz);
      _mat4.compose(_pos, _quat, _scale);
    }
    list.push(normalizeGeometry(sourceGeo, _mat4, color));
  }

  addBox(bucketKey, w, h, d, opts = {}) {
    this.addGeometry(bucketKey, this.getBox(1, 1, 1), {
      ...opts,
      sx: (opts.sx ?? 1) * w,
      sy: (opts.sy ?? 1) * h,
      sz: (opts.sz ?? 1) * d,
    });
  }

  addCylinder(bucketKey, rt, rb, h, segs, opts = {}) {
    this.addGeometry(bucketKey, this.getCylinder(rt, rb, h, segs), opts);
  }

  addPyramid(bucketKey, baseW, h, baseD, opts = {}) {
    // 4-sided cone rotated 45 deg around Y so edges align with X/Z axes
    const r = Math.SQRT1_2;
    this.addGeometry(bucketKey, this.getCone(r, 1, 4), {
      ...opts,
      ry: (opts.ry ?? 0) + Math.PI / 4,
      sx: (opts.sx ?? 1) * baseW,
      sy: (opts.sy ?? 1) * h,
      sz: (opts.sz ?? 1) * baseD,
    });
  }

  addGableRoof(bucketKey, w, h, d, opts = {}) {
    // Triangular prism roof: ridge along X axis, width w, height h, depth d
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0);
    shape.lineTo(d / 2, 0);
    shape.lineTo(0, h);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: w,
      bevelEnabled: false,
    });
    // Center along X (extrusion was along +Z, rotate around Y by +90 deg)
    geo.translate(0, 0, -w / 2);
    geo.rotateY(Math.PI / 2);
    this.addGeometry(bucketKey, geo, opts);
    geo.dispose();
  }

  build(materialsMap, shadowConfig = {}) {
    const group = new THREE.Group();
    group.name = 'BatchedWorldGeometry';

    for (const [key, geoList] of this.buckets.entries()) {
      if (!geoList.length) continue;
      const merged = mergeGeometries(geoList, false);
      for (const g of geoList) g.dispose();
      if (!merged) continue;
      merged.computeBoundingSphere();

      const mat = materialsMap[key];
      const mesh = new THREE.Mesh(merged, mat);
      mesh.name = `Batch_${key}`;
      const cfg = shadowConfig[key] || { cast: true, receive: true };
      mesh.castShadow = cfg.cast;
      mesh.receiveShadow = cfg.receive;
      group.add(mesh);
    }

    // Cleanup primitive cache
    for (const g of this.primitiveCache.values()) g.dispose();
    this.primitiveCache.clear();
    this.buckets.clear();
    return group;
  }
}
