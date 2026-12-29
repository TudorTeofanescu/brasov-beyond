// The sculpted ground: decodes the elevation grid, builds the terrain and its
// plinth, and answers "how high is it here?" for everything placed on top.
// Model units: 1 = 1 km. x east, z south, y up (heights exaggerated by EX).

import * as THREE from 'three';
import * as D from './relief-data.js';

export const EX = 2.0;
const BASE_M = 470;
const NX = D.xs.length, NZ = D.zs.length;
export const BOUNDS = { w: D.xs[0], e: D.xs[NX - 1], n: D.zs[0], s: D.zs[NZ - 1] };

const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
let H, SKY;
function decode() {
  if (H) return;
  const view = new DataView(bytes(D.heights).buffer);
  H = new Float32Array(NX * NZ);
  for (let i = 0; i < H.length; i++) H[i] = view.getInt16(i * 2, true) / 10;
  SKY = bytes(D.sky);
}

export const project = (lat, lon) => [(lon - D.LON0) * D.KM_LON, -(lat - D.LAT0) * D.KM_LAT];
export const toY = (metres) => ((metres - BASE_M) / 1000) * EX;

function cell(axis, v) {
  let lo = 0, hi = axis.length - 1;
  v = Math.min(Math.max(v, axis[0]), axis[hi]);
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (axis[m] <= v) lo = m; else hi = m; }
  return [lo, (v - axis[lo]) / (axis[lo + 1] - axis[lo])];
}
/** Ground height in metres at model position x, z. */
export function metresAt(x, z) {
  decode();
  const [i, u] = cell(D.xs, x), [j, v] = cell(D.zs, z), k = j * NX + i;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + NX] * (1 - u) + H[k + NX + 1] * u) * v;
}
export const groundY = (x, z) => toY(metresAt(x, z));
/** Real slope (rise over run, not exaggerated) measured over about 120 m. */
export function slopeAt(x, z, r = 0.06) {
  const dx = metresAt(x + r, z) - metresAt(x - r, z), dz = metresAt(x, z + r) - metresAt(x, z - r);
  return Math.hypot(dx, dz) / (2000 * r);
}

// ---- small deterministic helpers ------------------------------------------
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function inside(poly, x, z) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}
const poly = (pts) => pts.map(([a, o]) => project(a, o));

// Hand-drawn outline of the built-up city and of the old town.
export const CITY = poly([
  [45.655, 25.552], [45.668, 25.548], [45.680, 25.575], [45.684, 25.610], [45.676, 25.645], [45.655, 25.660],
  [45.632, 25.665], [45.622, 25.650], [45.630, 25.630], [45.6375, 25.618], [45.6272, 25.6075], [45.6262, 25.6015],
  [45.6370, 25.6050], [45.6440, 25.6040], [45.6445, 25.5980], [45.6395, 25.5905], [45.6340, 25.5830],
  [45.6250, 25.5720], [45.6235, 25.5690], [45.6300, 25.5720], [45.6400, 25.5820], [45.6480, 25.5830], [45.6550, 25.5650],
]);
export const OLD_TOWN = poly([
  [45.6465, 25.5890], [45.6455, 25.5955], [45.6425, 25.5945], [45.6375, 25.5865], [45.6385, 25.5835], [45.6430, 25.5855],
]);

const P = (list) => list.map(([a, o]) => new THREE.Vector2(...project(a, o)));
export const PISTES = [
  { width: 0.085, points: P([[45.5712, 25.5660], [45.5740, 25.5590], [45.5785, 25.5535], [45.5830, 25.5490], [45.5880, 25.5475], [45.5930, 25.5515]]) },
  { width: 0.075, points: P([[45.5745, 25.5640], [45.5790, 25.5635], [45.5840, 25.5600], [45.5885, 25.5560], [45.5935, 25.5535]]) },
  { width: 0.060, points: P([[45.5790, 25.5635], [45.5815, 25.5570], [45.5860, 25.5535], [45.5930, 25.5530]]) },
];
const pisteSamples = PISTES.flatMap((p) => new THREE.SplineCurve(p.points).getPoints(40));
const POIANA = project(45.5955, 25.5530);

const TAMPA = project(45.6345, 25.5945);
/** Inside the built-up city, with a naturally ragged edge. */
export const inCity = (x, z) => inside(CITY, x + (noise(x * 2.1, z * 2.1) - 0.5) * 0.5 * smooth(1.6, 2.6, Math.hypot(x, z)), z + (noise(x * 2.1 + 9, z * 2.1) - 0.5) * 0.5 * smooth(1.6, 2.6, Math.hypot(x, z)));

/** 0..1, how wooded a spot is. Shared by the ground colour and the trees. */
export function forestAt(x, z) {
  const m = metresAt(x, z), s = slopeAt(x, z);
  let f = Math.max(smooth(0.13, 0.24, s), smooth(760, 900, m));
  f *= 1 - smooth(1620, 1780, m);
  const n = noise(x * 1.3 + 7, z * 1.3) * 0.65 + noise(x * 3.7, z * 3.7 + 3) * 0.35;
  // Open pasture country around Bran and Moieciu.
  const pasture = smooth(-9, -14, x) * smooth(9, 14, z) * (1 - smooth(1150, 1350, m));
  f *= Math.max(smooth(0.22 + pasture * 0.32, 0.34 + pasture * 0.32, n), 1 - smooth(1.0, 1.7, Math.hypot(x - TAMPA[0], z - TAMPA[1])));
  f *= smooth(0.35, 0.75, Math.hypot(x - POIANA[0], z - POIANA[1]));
  if (Math.abs(x - POIANA[0]) < 3 && Math.abs(z - POIANA[1]) < 4) {
    for (const p of pisteSamples) if (Math.hypot(p.x - x, p.y - z) < 0.065) return 0;
  }
  return f;
}

// ---- meshes -----------------------------------------------------------------
const NOISE_GLSL = /* glsl */ `
  float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float wn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(wh(i),wh(i+vec2(1,0)),f.x), mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x), f.y); }
  float wfbm(vec2 p){ return wn(p)*.55 + wn(p*2.7+3.1)*.3 + wn(p*7.3)*.15; }
`;

export function buildTerrain({ low, uniforms }) {
  decode();
  const st = low ? 2 : 1;
  const nx = (NX - 1) / st + 1, nz = (NZ - 1) / st + 1;
  const pos = new Float32Array(nx * nz * 3), info = new Float32Array(nx * nz * 3);
  for (let j = 0, k = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++, k++) {
      const x = D.xs[i * st], z = D.zs[j * st], q = j * st * NX + i * st;
      pos.set([x, toY(H[q]), z], k * 3);
      const city = inCity(x, z) ? 1 - smooth(0.12, 0.2, slopeAt(x, z)) : 0;
      info.set([city ? 0 : forestAt(x, z), city, SKY[q] / 255], k * 3);
    }
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  for (let j = 0, k = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx.set((i + j) & 1 ? [a, c, b, b, c, d] : [a, c, d, a, d, b], k); k += 6;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aInfo; varying vec3 vInfo; varying vec3 vPos; varying vec3 vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo = aInfo; vPos = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vInfo; varying vec3 vPos; varying vec3 vUp;
        uniform float uSnow, uEve; ${NOISE_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */ `
        float metres = vPos.y * ${(1000 / EX).toFixed(1)} + ${BASE_M.toFixed(1)};
        vec3 up = normalize(vUp);
        float steep = 1. - up.y;
        float n = wfbm(vPos.xz * 2.2), fine = wfbm(vPos.xz * 16.);
        float forest = smoothstep(.32, .62, vInfo.x + (fine - .5) * .5);
        float city = vInfo.y;
        // patchwork fields on the plain
        vec2 fq = mat2(.84,.54,-.54,.84) * vPos.xz * vec2(1.5, 3.4);
        float field = wh(floor(fq)) ;
        float plain = (1. - smoothstep(560., 640., metres)) * (1. - forest);
        vec3 meadow = mix(vec3(.20,.225,.10), vec3(.30,.30,.15), n);
        meadow = mix(meadow, mix(vec3(.17,.21,.09), vec3(.38,.33,.17), field), plain * .75);
        vec3 wood = mix(vec3(.028,.070,.052), vec3(.058,.115,.078), fine);
        vec3 rock = mix(vec3(.30,.29,.27), vec3(.46,.45,.42), fine);
        float high = smoothstep(1600., 1800., metres);
        float rocky = clamp(smoothstep(.34, .55, steep) * (.35 + .65 * high) + high * smoothstep(.16,.34,steep), 0., 1.);
        vec3 snowC = mix(vec3(.66,.72,.78), vec3(.84,.87,.90), n);
        snowC *= 1. - plain * .10 * field;
        vec3 openW = mix(snowC, rock * .75, rocky * .75);
        vec3 woodW = mix(wood * vec3(.62,.92,1.2), snowC, .10 + .16 * smoothstep(900.,1600.,metres) + .10 * fine);
        vec3 openC = mix(mix(meadow, rock, rocky), openW, uSnow);
        vec3 woodC = mix(wood, woodW, uSnow);
        vec3 col = mix(openC, woodC, forest);
        col = mix(col, mix(vec3(.25,.235,.21), vec3(.52,.54,.56), uSnow * .8), city * .8);
        // contour lines every 50 m, stronger every 250 m, like a drawn plan
        float cv = metres / 50., fw = fwidth(cv);
        float cl = (1. - smoothstep(.6, 1.5, abs(fract(cv - .5) - .5) / max(fw, 1e-5))) * (1. - smoothstep(.06, .22, fw));
        float bv = metres / 250., bw = fwidth(bv);
        float bl = (1. - smoothstep(.7, 1.7, abs(fract(bv - .5) - .5) / max(bw, 1e-5))) * (1. - smoothstep(.04, .16, bw));
        float onSnow = uSnow * (1. - forest);
        col = mix(col, mix(vec3(.72,.55,.28), vec3(.22,.27,.30), onSnow), (cl * .16 + bl * .22) * (1. - city) * (1. - forest * .75));
        float ao = mix(.42, 1.06, smoothstep(.45, 1., vInfo.z));
        diffuseColor.rgb = col * ao;`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.castShadow = true;
  return mesh;
}

/** Cut sides of the model, with fine brass strata, and a lit rim. */
export function buildPlinth() {
  decode();
  const floor = -1.5, g = new THREE.Group(), rim = [];
  const ring = [];
  for (let i = 0; i < NX; i++) ring.push([D.xs[i], D.zs[0]]);
  for (let j = 1; j < NZ; j++) ring.push([D.xs[NX - 1], D.zs[j]]);
  for (let i = NX - 2; i >= 0; i--) ring.push([D.xs[i], D.zs[NZ - 1]]);
  for (let j = NZ - 2; j >= 0; j--) ring.push([D.xs[0], D.zs[j]]);
  const pos = [], idx = [];
  ring.forEach(([x, z], k) => {
    const y = groundY(x, z);
    pos.push(x, y, z, x, floor, z);
    rim.push(new THREE.Vector3(x, y + 0.004, z));
    if (k) { const a = (k - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 p; void main(){
      float v = p.y / .25; float l = 1. - smoothstep(.5, 1.5, abs(fract(v - .5) - .5) / max(fwidth(v), 1e-5));
      float t = smoothstep(${floor.toFixed(1)}, 1.2, p.y);
      gl_FragColor = vec4(mix(vec3(.018,.028,.025), vec3(.075,.095,.085), t) + vec3(.30,.21,.09) * l * .28 * t, 1.);
      #include <colorspace_fragment>
    }`,
  });
  g.add(new THREE.Mesh(geo, mat));
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rim), new THREE.LineBasicMaterial({ color: 0xd8a548, transparent: true, opacity: 0.5 })));
  return g;
}
