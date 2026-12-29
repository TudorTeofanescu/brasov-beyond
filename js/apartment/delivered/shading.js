// How the delivered model is lit. All light is either baked (the lightmaps) or
// worked out here per pixel from the lamps of the mesh's own room, so no light
// leaks through a wall and no live three.js light is needed.
import * as THREE from 'three';

export const ROOM_LAMPS = 12; // lamps a room's own meshes look at
export const SHELL_LAMPS = 44; // the walls are one mesh shared by every room

export function createShared(focus) {
  return {
    focus,
    uEve: { value: 0 }, // 0 day .. 1 evening, for baked light
    uLamps: { value: 0 }, // lamps fade in a little later than daylight fades out
    uDusk: { value: new THREE.Color(0.033, 0.037, 0.046) }, // what is left of the daylight
    uWarm: { value: new THREE.Color(1, 0.63, 0.34) },
    uFill: { value: 0.038 }, // light bounced round the room by each lamp
  };
}

/** Uniform arrays for a list of { position, power, spot, box }. */
export function lampUniforms(lamps, size) {
  const pos = [];
  const kind = [];
  const box = [];
  for (let i = 0; i < size; i++) {
    const l = lamps[i];
    pos.push(l ? new THREE.Vector4(...l.position, l.power) : new THREE.Vector4());
    kind.push(l?.spot ? 1 : 0);
    box.push(l ? new THREE.Vector4(...l.box) : new THREE.Vector4());
  }
  return { uCount: { value: Math.min(size, lamps.length) }, uLamp: { value: pos }, uSpot: { value: kind }, uBox: { value: box } };
}

/**
 * Rewrites a standard material's indirect light. With `evening` (a second
 * bake) the two lightmaps are blended; without it the daylight sinks to dusk
 * and the lamps take over.
 */
export function shade(material, shared, { lamps, size, walls = false, evening: eve = { value: null } }) {
  const evening = eve.value;
  const defines = `#define C11_N ${size}\n${walls ? '#define C11_WALLS\n' : ''}${evening ? '#define C11_BAKED\n' : ''}`;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lamps, {
      uFocusBox: shared.focus.box, uFocusAmount: shared.focus.amount,
      uEve: shared.uEve, uLamps: shared.uLamps, uDusk: shared.uDusk, uWarm: shared.uWarm, uFill: shared.uFill,
      uEveMap: eve, // shared, so the picture can be exchanged later
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vC11;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvC11 = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', /* glsl */`#include <common>
        ${defines}
        varying vec3 vC11;
        uniform vec4 uFocusBox; uniform float uFocusAmount;
        uniform float uEve; uniform float uLamps; uniform vec3 uDusk; uniform vec3 uWarm; uniform float uFill;
        uniform int uCount; uniform vec4 uLamp[C11_N]; uniform float uSpot[C11_N];
        #ifdef C11_WALLS
          uniform vec4 uBox[C11_N];
        #endif
        #ifdef C11_BAKED
          uniform sampler2D uEveMap;
        #endif
        vec3 c11Lamps(vec3 n) {
          float e = 0.0;
          vec3 q = vC11 + n * 0.07;
          for (int i = 0; i < C11_N; i++) {
            if (i >= uCount) break;
            #ifdef C11_WALLS
              // Full inside the lamp's room, gone within the thickness of its walls.
              vec2 o = max(uBox[i].xy - q.xz, q.xz - uBox[i].zw);
              float inside = 1.0 - smoothstep(0.0, 0.24, max(o.x, o.y));
              if (inside <= 0.0 || q.y < 0.0) continue;
            #else
              float inside = 1.0;
            #endif
            vec3 l = uLamp[i].xyz - vC11;
            float d2 = dot(l, l);
            l /= sqrt(d2 + 1e-4);
            float cone = mix(1.0, smoothstep(0.35, 0.95, l.y) * 1.25 + 0.06, uSpot[i]);
            float wrap = max(0.0, dot(n, l) * 0.85 + 0.15);
            e += inside * uLamp[i].w * (cone * wrap / (d2 + 0.22) + uFill / (1.0 + d2 * 0.12));
          }
          return uWarm * e;
        }`)
      .replace('#include <lights_fragment_maps>', /* glsl */`
        #if defined( RE_IndirectDiffuse ) && defined( USE_LIGHTMAP )
        {
          vec3 day = texture2D( lightMap, vLightMapUv ).rgb;
          #ifdef C11_WALLS
            // The tops of the walls lie under the ceiling, so their bake is black;
            // from above they are the section cut and take an even tone.
            bool cut = vC11.y > 2.2 && inverseTransformDirection( geometryNormal, viewMatrix ).y > 0.7;
            if ( cut ) day = vec3( 0.075, 0.066, 0.055 );
          #endif
          #ifdef C11_BAKED
            irradiance += mix( day, texture2D( uEveMap, vLightMapUv ).rgb, uEve ) * lightMapIntensity;
          #else
            irradiance += day * lightMapIntensity * mix( vec3( 1.0 ), uDusk, uEve );
            if ( uLamps > 0.001 ) {
              // The daylight bake still knows where corners are: keep that shading.
              float corner = smoothstep( 0.0, 0.16, dot( day, vec3( 0.333 ) ) );
              irradiance += c11Lamps( inverseTransformDirection( geometryNormal, viewMatrix ) ) * uLamps * mix( 0.45, 1.0, corner );
            }
          #endif
        }
        #endif
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          // Reflections only: the diffuse half of the surroundings is in the bake.
          radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
        #endif`)
      .replace('#include <opaque_fragment>', /* glsl */`{
          vec2 d2 = max( uFocusBox.xy - vC11.xz, vC11.xz - uFocusBox.zw );
          outgoingLight *= 1.0 - 0.6 * smoothstep( 0.0, 0.12, max( d2.x, d2.y ) ) * uFocusAmount;
        }
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `c11-delivered-${size}-${walls}-${Boolean(evening)}`;
}

/** The panorama round the building; its centre faces the balcony side (-x). */
export function createSky(day, evening) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    defines: evening ? { C11_BAKED: '' } : {},
    uniforms: { uDay: { value: day }, uNight: { value: evening }, uEve: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position.z = gl_Position.w * 0.99999;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir; uniform sampler2D uDay; uniform sampler2D uNight; uniform float uEve;
      void main() {
        vec3 d = normalize(vDir);
        vec2 uv = vec2(atan(-d.z, -d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
        vec3 day = texture2D(uDay, uv, -8.0).rgb; // no mipmaps: atan has a seam
        #ifdef C11_BAKED
          vec3 eve = texture2D(uNight, uv, -8.0).rgb;
        #else
          // Dusk graded from the day picture: blue snow, an afterglow where
          // the sun stood, and warm walls on the houses in the valley.
          float l = dot(day, vec3(0.3, 0.5, 0.2));
          vec3 eve = vec3(0.055, 0.085, 0.17) * (0.12 + 1.25 * l * l);
          float low = exp(-max(d.y, 0.0) * 5.0);
          float sky = smoothstep(0.02, 0.16, d.y);
          eve += vec3(0.10, 0.075, 0.10) * low * sky;
          eve += vec3(0.95, 0.36, 0.12) * pow(smoothstep(0.55, 1.0, day.r), 1.5) * step(0.05, d.y) * 0.55 * low;
          float house = smoothstep(0.02, 0.10, day.r - day.b * 0.93) * smoothstep(0.35, 0.7, day.r) * step(d.y, 0.04) * step(-0.14, d.y);
          // some of the windows are lit
          vec2 cell = uv * vec2(560.0, 330.0);
          vec2 in1 = abs(fract(cell) - 0.5);
          float lit = step(0.42, fract(sin(dot(floor(cell), vec2(12.9898, 78.233))) * 43758.5453)) * step(in1.x, 0.24) * step(in1.y, 0.28);
          eve += vec3(1.0, 0.45, 0.13) * house * (0.07 + 0.85 * lit);
        #endif
        gl_FragColor = vec4(mix(day, eve, uEve), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const geometry = new THREE.SphereGeometry(10, 48, 24);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Sky_view';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  mesh.raycast = () => {};
  return { mesh, set(v) { material.uniforms.uEve.value = v; }, setPicture(side, t) { material.uniforms[side === 'day' ? 'uDay' : 'uNight'].value = t; }, dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); } };
}
