// Illustrative surroundings: a gradient sky, a snow-dusted valley with small
// roofs, layered forested ridges and one larger wooded mountain to the west.
// It is an illustration, not a survey of the real view.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from './random.js';

const VALLEY = -15;
const CENTRE = [3, 6.6];

const hash = (x, z) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(z - zi);
  const m = (a, b, t) => a + (b - a) * t;
  return m(m(hash(xi, zi), hash(xi + 1, zi), u), m(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
const fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1 + 7, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3 + 3) * 0.17;
const bump = (t) => Math.exp(-t * t);
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

// Height of the land. a = 0 is due west, positive towards the north.
function land(x, z) {
  const dx = x - CENTRE[0];
  const dz = z - CENTRE[1];
  const r = Math.hypot(dx, dz);
  const a = Math.atan2(-dz, -dx);
  const west = 0.5 + 0.5 * Math.cos(a);
  const wob = noise(a * 3 + 10, 1.5) * 14;
  // near wooded hills, then a farther ridge, then distant blue mountains
  const near = bump((r - 74 - wob) / 17) * (6 + 5 * west * (0.35 + noise(a * 2.6 + 4, 9)));
  const mid = bump((r - 122 - wob) / 24) * (12 + 13 * west * noise(a * 3.4 + 21, 2));
  const far = bump((r - 186) / 26) * (16 + 17 * noise(a * 4 + 40, 5) + 6 * noise(a * 13, 8));
  // the larger mountain: a long ridge with a steep southern shoulder
  const u = (a + 0.30) / 0.30;
  const crest = u > 0 ? bump(u * 0.8) : bump(u * 1.35);
  const big = bump((r - 128) / 30) * crest * 42;
  const rough = (fbm(x * 0.05, z * 0.05) - 0.5) * 7 * smooth(38, 80, r);
  return VALLEY + Math.max(near, big, mid) * 0.8 + (near + mid + big) * 0.12 + far * smooth(140, 178, r) + rough
    + (fbm(x * 0.03 + 9, z * 0.03) - 0.5) * 3;
}

const HAZE = /* glsl */`
  uniform float uEve;
  uniform vec3 uSun;
  vec3 haze(vec3 col, float d, float y) {
    vec3 day = vec3(0.74, 0.83, 0.90);
    vec3 eve = vec3(0.095, 0.115, 0.185);
    float k = 1.0 - exp(-max(0.0, d - 24.0) * 0.0036 - max(0.0, -y - 10.0) * 0.022);
    return mix(col, mix(day, eve, uEve), clamp(k, 0.0, 0.93));
  }
  vec3 lit(vec3 base, vec3 n) {
    float l = max(0.0, dot(n, normalize(vec3(0.42, 0.62, 0.66))));
    vec3 day = base * (vec3(0.34, 0.42, 0.52) + vec3(1.15, 1.0, 0.78) * l);
    float rim = max(0.0, dot(n, normalize(vec3(-0.9, 0.35, 0.1))));
    vec3 eve = base * (vec3(0.085, 0.11, 0.19) + vec3(0.16, 0.085, 0.07) * rim);
    return mix(day, eve, uEve);
  }`;

function landMaterial(uniforms, instanced) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */`
      attribute vec3 tint;
      attribute float aGlow;
      varying vec3 vTint; varying vec3 vN; varying vec3 vP; varying float vD; varying float vGlow;
      void main() {
        ${instanced ? 'mat4 m = modelMatrix * instanceMatrix;' : 'mat4 m = modelMatrix;'}
        vec4 w = m * vec4(position, 1.0);
        vTint = tint; vP = w.xyz; vGlow = aGlow;
        vN = normalize(mat3(m) * normal);
        vD = distance(w.xyz, vec3(3.0, 0.0, 6.6));
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vTint; varying vec3 vN; varying vec3 vP; varying float vD; varying float vGlow;
      ${HAZE}
      void main() {
        vec3 c = haze(lit(vTint, normalize(vN)), vD, vP.y);
        c = mix(c, vec3(1.0, 0.56, 0.20), step(0.5, vGlow) * uEve);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

function terrain(quality) {
  const rings = quality === 'low' ? 44 : 64;
  const segs = quality === 'low' ? 128 : 220;
  const pos = [], tint = [], glow = [], idx = [];
  const forest = new THREE.Color(0x263f35);
  const forest2 = new THREE.Color(0x3d5746);
  const snow = new THREE.Color(0xdfe7ea);
  const meadow = new THREE.Color(0xc6cfca);
  const c = new THREE.Color();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const r = t ** 1.35 * 240;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const x = CENTRE[0] + Math.cos(a) * r;
      const z = CENTRE[1] + Math.sin(a) * r;
      const y = land(x, z);
      pos.push(x, y, z);
      const f = fbm(x * 0.08, z * 0.08);
      const h = y - VALLEY;
      c.copy(forest).lerp(forest2, smooth(0.3, 0.7, f));
      const woods = smooth(2.5, 6, h + (f - 0.5) * 6);
      c.lerp(meadow, 1 - woods);
      const e = land(x + 1.5, z) - y;
      const e2 = land(x, z + 1.5) - y;
      const flat = 1 - Math.min(1, Math.hypot(e, e2) / 1.5);
      c.lerp(snow, Math.min(0.85, smooth(0.52, 0.78, f + h * 0.004) * 0.5 + smooth(26, 46, h) * 0.55 * (0.4 + flat)));
      tint.push(c.r, c.g, c.b);
      glow.push(0);
      if (i < rings && j < segs) {
        const k = i * (segs + 1) + j;
        idx.push(k, k + 1, k + segs + 1, k + 1, k + segs + 2, k + segs + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
  g.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function paint(g, hex, glow = 0) {
  const n = g.attributes.position.count;
  const c = new THREE.Color(hex);
  const t = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) t.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('tint', new THREE.BufferAttribute(t, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}

function spruce() {
  const parts = [];
  [[0.5, 0.95, 0.5], [0.36, 0.8, 0.95], [0.2, 0.62, 1.38]].forEach(([r, h, y], i) => {
    const cone = new THREE.ConeGeometry(r, h, 6, 1, true);
    cone.translate(0, y, 0);
    parts.push(paint(cone, [0x1c3029, 0x2b463b, 0x6f8b80][i]));
  });
  return mergeGeometries(parts);
}

function house() {
  const walls = paint(new THREE.BoxGeometry(1.5, 1, 1).translate(0, 0.5, 0), 0xd8cdb8);
  const roof = new THREE.BufferGeometry();
  const v = [[-0.85, 0.95, 0.62], [0.85, 0.95, 0.62], [0.85, 1.75, 0], [-0.85, 1.75, 0], [-0.85, 0.95, -0.62], [0.85, 0.95, -0.62]];
  const faces = [[0, 1, 2], [0, 2, 3], [5, 4, 3], [5, 3, 2], [4, 0, 3], [1, 5, 2]];
  roof.setAttribute('position', new THREE.Float32BufferAttribute(faces.flat().flatMap((i) => v[i]), 3));
  roof.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(36).fill(0), 2));
  roof.computeVertexNormals();
  const parts = [walls, paint(roof, 0x9c5a45)];
  for (const [x, z] of [[-0.42, 0.505], [0.1, 0.505], [0.5, 0.505], [-0.42, -0.505], [0.4, -0.505]]) {
    parts.push(paint(new THREE.BoxGeometry(0.2, 0.28, 0.02).translate(x, 0.55, z), 0x4b5a60, 1));
  }
  for (const z of [-0.2, 0.2]) parts.push(paint(new THREE.BoxGeometry(0.02, 0.28, 0.2).translate(0.755, 0.55, z), 0x4b5a60, 1));
  return mergeGeometries(parts);
}

export function createBackdrop(quality) {
  const group = new THREE.Group();
  group.name = 'Backdrop_';
  const rnd = seeded(12);
  const uniforms = {
    uEve: { value: 0 },
    uSun: { value: new THREE.Vector3(-0.75, 0.5, 0.42).normalize() },
  };
  const disposables = [];
  const add = (mesh, name) => {
    mesh.name = `Backdrop_${name}`;
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    disposables.push(mesh.geometry, mesh.material);
    group.add(mesh);
    return mesh;
  };

  // Sky. Pinned to the far plane, so it never clips.
  const sky = add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      uniform float uEve; uniform vec3 uSun;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(vDir);
        float y = max(d.y, 0.0);
        float west = 0.5 - 0.5 * d.x;
        vec3 day = mix(vec3(0.80, 0.86, 0.90), vec3(0.30, 0.48, 0.70), pow(y, 0.55));
        day += vec3(0.20, 0.13, 0.04) * pow(west, 3.0) * exp(-y * 6.0);
        day += vec3(1.0, 0.9, 0.7) * (0.35 * pow(max(dot(d, uSun), 0.0), 24.0) + smoothstep(0.9993, 0.9997, dot(d, uSun)));
        vec3 eve = mix(vec3(0.075, 0.115, 0.215), vec3(0.012, 0.022, 0.058), pow(y, 0.5));
        eve += vec3(0.60, 0.27, 0.09) * pow(west, 6.0) * exp(-y * 13.0);
        eve += vec3(0.075, 0.045, 0.075) * pow(west, 2.0) * exp(-y * 4.0);
        // thin high cloud
        vec2 q = d.xz / (d.y + 0.16) * 1.3;
        float c = vn(q * vec2(0.9, 2.6)) * 0.55 + vn(q * vec2(2.1, 6.0) + 4.0) * 0.3 + vn(q * 9.0) * 0.15;
        c = smoothstep(0.5, 0.85, c) * smoothstep(0.02, 0.2, d.y);
        day = mix(day, vec3(0.94, 0.94, 0.93), c * 0.55);
        eve = mix(eve, eve * 1.5 + vec3(0.07, 0.03, 0.03) * west, c * 0.6);
        // stars
        vec2 s = vec2(atan(d.z, d.x) * 90.0, d.y * 110.0);
        vec2 cell = floor(s);
        float r = h21(cell);
        float star = step(0.985, r) * smoothstep(0.32, 0.0, length(fract(s) - 0.5)) * smoothstep(0.12, 0.45, d.y);
        eve += star * (0.35 + 0.65 * h21(cell + 3.0));
        gl_FragColor = vec4(mix(day, eve, uEve), 1.0);
        #include <colorspace_fragment>
      }`,
  })), 'sky');
  sky.renderOrder = -10;

  add(new THREE.Mesh(terrain(quality), landMaterial(uniforms, false)), 'hills');

  // Forest: spruces on the hillsides, thicker towards the west.
  const count = quality === 'low' ? 900 : 3400;
  const trees = add(new THREE.InstancedMesh(spruce(), landMaterial(uniforms, true), count), 'forest');
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  let n = 0;
  for (let guard = 0; n < count && guard < count * 30; guard++) {
    const a = Math.PI + (rnd() - 0.5) * Math.PI * (rnd() < 0.75 ? 1.15 : 2);
    const r = 36 + rnd() ** 0.8 * 104;
    const x = CENTRE[0] + Math.cos(a) * r;
    const z = CENTRE[1] + Math.sin(a) * r;
    const y = land(x, z);
    const h = y - VALLEY;
    if (h < 2.6 + rnd() * 3 && rnd() > 0.03) continue;
    const s = 1.7 + rnd() * 1.5;
    m.compose(new THREE.Vector3(x, y - 0.3, z), q.setFromAxisAngle(up, rnd() * 6.3), new THREE.Vector3(s, s * (1 + rnd() * 0.5), s));
    trees.setMatrixAt(n++, m);
  }
  trees.count = n;

  // A few streets of small roofs on the valley floor.
  const homes = add(new THREE.InstancedMesh(house(), landMaterial(uniforms, true), quality === 'low' ? 90 : 220), 'roofs');
  const placed = [];
  n = 0;
  for (let guard = 0; n < homes.instanceMatrix.count && guard < 8000; guard++) {
    const a = rnd() * Math.PI * 2;
    const r = 20 + rnd() * 42;
    const x = CENTRE[0] + Math.cos(a) * r;
    const z = CENTRE[1] + Math.sin(a) * r;
    const y = land(x, z);
    if (y - VALLEY > 4.2 || placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < 3.1)) continue;
    placed.push([x, z]);
    const s = 1.25 + rnd() * 0.6;
    m.compose(new THREE.Vector3(x, y - 0.25, z), q.setFromAxisAngle(up, Math.round(rnd() * 3) * 1.571 + 0.35), new THREE.Vector3(s, s, s));
    homes.setMatrixAt(n++, m);
  }
  homes.count = n;

  return {
    group,
    setEvening(v) { uniforms.uEve.value = v; },
    dispose() {
      group.removeFromParent();
      disposables.forEach((d) => d.dispose());
      trees.dispose();
      homes.dispose();
    },
  };
}
