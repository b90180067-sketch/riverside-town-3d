import * as THREE from 'three';

/**
 * Shared Anime World 3D atmosphere, cel-shading, world wave, and JS<->GLSL dirt path utilities.
 *
 * Hard GLSL Invariants (SPEC.md Section 11.2):
 * 1. `discard` is strictly forbidden inside `COMMON` (vertex-safe). It exists ONLY inside `FRAG`.
 * 2. All hex palette colors pass through `hexToLinearVec3(hex)` (sRGB -> Linear via THREE.Color)
 *    and every custom ShaderMaterial ends with `#include <tonemapping_fragment>` + `#include <colorspace_fragment>`.
 * 3. `dirtPathDistJS(x, z)` and GLSL `dirtPathDist(vec2 xz)` share exact analytic formulas & constants.
 */

export const WAVE_CONFIG = {
  origin: [0, 0, 0],
  speed: 160.0,      // m/s: covers town (165m) in 1.03s, hills + 3 mountain rings (880m) in 5.5s (<= 8s at ?t=8)
  maxRadius: 880.0,  // exceeds outermost distant mountain ring (r ~ 820m)
  glowBandWidth: 4.5,
};

export const ANIME_UNIFORMS = {
  uTime:          { value: 0.0 },
  uWave:          { value: WAVE_CONFIG.maxRadius },
  uWaveMax:       { value: WAVE_CONFIG.maxRadius },
  uWaveOrigin:    { value: new THREE.Vector3(0, 0, 0) },
  uWaveGlowColor: { value: new THREE.Color(0.55, 1.0, 0.28) },
  uSun:           { value: new THREE.Vector3(-0.60, 0.70, 0.38).normalize() },
  uShade:         { value: new THREE.Color(0.24, 0.33, 0.54) },
  uSunTint:       { value: new THREE.Color(1.16, 1.06, 0.88) },
  uFogColor:      { value: new THREE.Color(0xd9d7ce) },
  uFogDensity:    { value: 0.00145 },
  uNightFactor:   { value: 0.0 },
};

/**
 * Converts a CSS/hex color string or number into a GLSL Linear RGB `vec3(...)` literal.
 */
export function hexToLinearVec3(hex) {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
}

/**
 * Analytic distance from (x, z) to hand-painted scenic dirt trails outside the stone town core.
 * MUST remain 100% identical to GLSL `dirtPathDist(vec2 xz)` inside `COMMON`.
 *
 * Trails:
 * 1. North riverside meadow trail: z in [-210, -118], x = -56 + sin(z * 0.045) * 9.0
 * 2. South-West garden & hillside trail: z in [116, 205], x = -98 + sin(z * 0.048) * 8.5
 * 3. South-East hillside promenade trail: x in [72, 165], z = 112 + sin(x * 0.05) * 7.5
 */
export function dirtPathDistJS(x, z) {
  // Trail 1: North riverside meadow trail (West bank above North Bridge)
  const cz1 = Math.max(-210.0, Math.min(-118.0, z));
  const px1 = -56.0 + Math.sin(cz1 * 0.045) * 9.0;
  const d1 = Math.hypot(x - px1, z - cz1);

  // Trail 2: South-West hillside walk south of vegetable garden
  const cz2 = Math.max(116.0, Math.min(205.0, z));
  const px2 = -98.0 + Math.sin(cz2 * 0.048) * 8.5;
  const d2 = Math.hypot(x - px2, z - cz2);

  // Trail 3: South-East orchard path
  const cx3 = Math.max(72.0, Math.min(165.0, x));
  const pz3 = 112.0 + Math.sin(cx3 * 0.05) * 7.5;
  const d3 = Math.hypot(x - cx3, z - pz3);

  return Math.min(d1, Math.min(d2, d3));
}

// Vertex- and Fragment-safe shared GLSL block (NO `discard` allowed here!)
export const COMMON = /* glsl */ `
uniform float uTime;
uniform float uWave;
uniform float uWaveMax;
uniform float uFogDensity;
uniform float uNightFactor;
uniform vec3 uSun;
uniform vec3 uShade;
uniform vec3 uSunTint;
uniform vec3 uFogColor;
uniform vec3 uWaveOrigin;
uniform vec3 uWaveGlowColor;

float hash1(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash1(i), hash1(i + vec2(1.0, 0.0)), f.x),
    mix(hash1(i + vec2(0.0, 1.0)), hash1(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float cel(vec3 n) {
  return smoothstep(-0.15, 0.65, dot(normalize(n), normalize(uSun)));
}

vec3 sunlit(vec3 paint, float light) {
  return paint * mix(uShade, uSunTint, light);
}

// Analytic distance matching dirtPathDistJS(x, z) 1:1
float dirtPathDist(vec2 xz) {
  float cz1 = clamp(xz.y, -210.0, -118.0);
  float px1 = -56.0 + sin(cz1 * 0.045) * 9.0;
  float d1 = length(vec2(xz.x - px1, xz.y - cz1));

  float cz2 = clamp(xz.y, 116.0, 205.0);
  float px2 = -98.0 + sin(cz2 * 0.048) * 8.5;
  float d2 = length(vec2(xz.x - px2, xz.y - cz2));

  float cx3 = clamp(xz.x, 72.0, 165.0);
  float pz3 = 112.0 + sin(cx3 * 0.05) * 7.5;
  float d3 = length(vec2(xz.x - cx3, xz.y - pz3));

  return min(d1, min(d2, d3));
}
`;

// Fragment-only GLSL block containing world reveal wave `uWave` clip & distance fog
export const FRAG = COMMON + /* glsl */ `
vec3 finish(vec3 col, vec3 w) {
  float d = length(w.xz - uWaveOrigin.xz);
  if (uWave < uWaveMax - 0.5 && d > uWave) discard;
  float dist = length(w - cameraPosition);
  float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.92));
  float waveEdge = smoothstep(4.5, 0.0, uWave - d) * step(uWave, uWaveMax - 0.5);
  return col + uWaveGlowColor * waveEdge;
}
`;

/**
 * Patches any Three.js built-in Material (MeshStandardMaterial / MeshBasicMaterial)
 * with synchronized `uWave` world reveal clipping & glowing edge band.
 * Safe for both regular meshes and InstancedMeshes (`USE_INSTANCING`).
 */
export function patchMaterialWithWave(material) {
  if (!material || material.userData?.animeWavePatched) return material;
  material.userData = material.userData || {};
  material.userData.animeWavePatched = true;

  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);

    shader.uniforms.uWave = ANIME_UNIFORMS.uWave;
    shader.uniforms.uWaveMax = ANIME_UNIFORMS.uWaveMax;
    shader.uniforms.uWaveOrigin = ANIME_UNIFORMS.uWaveOrigin;
    shader.uniforms.uWaveGlowColor = ANIME_UNIFORMS.uWaveGlowColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vAnimeWorldPos;`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
{
  vec4 _awPos = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    _awPos = instanceMatrix * _awPos;
  #endif
  _awPos = modelMatrix * _awPos;
  vAnimeWorldPos = _awPos.xyz;
}`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uWave;
uniform float uWaveMax;
uniform vec3 uWaveOrigin;
uniform vec3 uWaveGlowColor;
varying vec3 vAnimeWorldPos;`
      )
      .replace(
        '#include <tonemapping_fragment>',
        `{
  float _awDist = length(vAnimeWorldPos.xz - uWaveOrigin.xz);
  if (uWave < uWaveMax - 0.5 && _awDist > uWave) discard;
  float _awEdge = smoothstep(4.5, 0.0, uWave - _awDist) * step(uWave, uWaveMax - 0.5);
  gl_FragColor.rgb += uWaveGlowColor * _awEdge;
}
#include <tonemapping_fragment>`
      );
  };

  material.customProgramCacheKey = () => 'anime-wave-v2';
  material.needsUpdate = true;
  return material;
}
