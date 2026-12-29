// Winter air: a fog wall behind the apartment and slow snow around it.
import * as THREE from 'three';

/** A full-frame sheet of fog at a chosen depth: it hides what lies behind it
 *  and never what is in front. */
export function createVeil() {
  const uniforms = {
    uDepth: { value: 1 }, uOpacity: { value: 1 }, uEve: { value: 1 },
    uGlow: { value: new THREE.Vector2() }, uSpread: { value: new THREE.Vector2(1, 1) },
  };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      uniform float uDepth; varying vec2 vP;
      void main() { vP = position.xy; gl_Position = vec4(position.xy, uDepth, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity, uEve; uniform vec2 uGlow, uSpread; varying vec2 vP;
      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        float h = smoothstep(-1.0, 1.0, vP.y);
        // written as they should look on screen
        vec3 eve = mix(vec3(0.035, 0.057, 0.054), vec3(0.062, 0.098, 0.106), h);
        vec3 day = mix(vec3(0.38, 0.46, 0.47), vec3(0.56, 0.64, 0.65), h);
        float d = length((vP - uGlow) / uSpread);
        eve += vec3(0.150, 0.098, 0.040) * exp(-d * d * 1.5);
        day += vec3(0.07, 0.065, 0.05) * exp(-d * d * 1.2);
        vec3 c = mix(day, eve, uEve) + (grain(gl_FragCoord.xy) - 0.5) / 160.0;
        gl_FragColor = vec4(c, uOpacity);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Hero_veil';
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  return { mesh, uniforms, dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); } };
}

/** Snow that falls in a box round the apartment and leaves its inside dry. */
export function createSnow(bounds, count) {
  const min = new THREE.Vector3(...bounds.min), max = new THREE.Vector3(...bounds.max);
  const size = new THREE.Vector3(44, 26, 48);
  const origin = min.clone().add(max).multiplyScalar(0.5).addScaledVector(size, -0.5);
  origin.y += 3;
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const uniforms = {
    uTime: { value: 0 }, uScale: { value: 1 }, uRatio: { value: 1 }, uEve: { value: 1 },
    uOrigin: { value: origin }, uSize: { value: size },
    uMin: { value: min.clone().subScalar(0.35) }, uMax: { value: max.clone().addScalar(0.35) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      attribute vec4 aSeed;
      uniform float uTime, uScale, uRatio; uniform vec3 uOrigin, uSize, uMin, uMax;
      varying float vA;
      void main() {
        float speed = 0.35 + aSeed.w * 0.4;
        vec3 p = aSeed.xyz;
        p.y = fract(p.y - uTime * speed / uSize.y);
        p.x = fract(p.x + uTime * 0.12 / uSize.x);
        float edge = smoothstep(0.0, 0.12, p.y) * smoothstep(1.0, 0.88, p.y);
        p = uOrigin + p * uSize;
        p.x += sin(uTime * 0.5 + aSeed.w * 40.0) * 0.3;
        p.z += cos(uTime * 0.37 + aSeed.x * 40.0) * 0.3;
        vec3 inside = step(uMin, p) * step(p, uMax);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float px = (0.022 + aSeed.w * 0.026) * uScale / max(0.1, -mv.z);
        gl_PointSize = clamp(px, 1.1 * uRatio, 4.5 * uRatio);
        vA = edge * (0.25 + 0.6 * aSeed.w) * smoothstep(1.0, 4.0, -mv.z) * min(1.0, 0.45 + px / (3.0 * uRatio));
        gl_Position = inside.x * inside.y * inside.z > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uEve; varying float vA;
      void main() {
        float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * vA;
        gl_FragColor = vec4(mix(vec3(1.0), vec3(0.80, 0.85, 0.86), uEve), a * mix(0.9, 0.7, uEve));
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'Hero_snow';
  points.frustumCulled = false;
  points.renderOrder = 5;
  return { points, uniforms, dispose() { points.removeFromParent(); geometry.dispose(); material.dispose(); } };
}
