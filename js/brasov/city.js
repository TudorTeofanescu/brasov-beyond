// The city up close: real streets and house footprints of the old town, Schei
// and Racadau, with the landmarks modelled one by one. It fades in as the
// camera comes near and replaces the loose sketch drawn in dressing.js.
// Data: js/brasov/city-data.js, (c) OpenStreetMap contributors (ODbL).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FADE, box, cone, dress, drum, gable, instanced, paint } from './dressing.js';
import { TOWN, forestAt, groundY, inTown, noise, project, rng, slopeAt } from './relief.js';
import * as D from './city-data.js';

const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const TALL = 1.6; // houses are drawn a little taller than true, to keep step with the exaggerated hills
const FLOOR = (3 * TALL) / 1000;

function readBuildings() {
  const b = bytes(D.buildings), v = new DataView(b.buffer), out = [];
  for (let i = 0; i < b.length; i += 8) {
    out.push({ x: v.getInt16(i, true) / 1e4, z: v.getInt16(i + 2, true) / 1e4, l: b[i + 4] / 2000, w: b[i + 5] / 2000, a: (b[i + 6] / 255) * Math.PI, floors: b[i + 7] & 31, flat: !!(b[i + 7] & 32), zone: b[i + 7] >> 6 });
  }
  return out;
}
function readLines(b64) {
  const b = bytes(b64), v = new DataView(b.buffer), out = [];
  for (let i = 0; i < b.length;) {
    const kind = b[i], n = b[i + 1], pts = []; i += 2;
    for (let k = 0; k < n; k++, i += 4) pts.push([v.getInt16(i, true) / 5000, v.getInt16(i + 2, true) / 5000]);
    out.push({ kind, pts });
  }
  return out;
}

/** Points every `step` km along a polyline. */
function walk(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  return out;
}
/** Flat bands draped on the ground. items: [{ pts, width, tone }] */
function bands(items, step, lift) {
  const pos = [], tone = [], side = [], idx = [];
  for (const { pts, width, tone: t } of items) {
    const p = walk(pts, step);
    p.forEach(([x, z], i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / l) * width / 2, nz = ((b[0] - a[0]) / l) * width / 2, q = pos.length / 3;
      const y = groundY(x, z);
      pos.push(x + nx, Math.max(groundY(x + nx, z + nz), y - 0.001) + lift, z + nz, x - nx, Math.max(groundY(x - nx, z - nz), y - 0.001) + lift, z - nz); tone.push(t, t); side.push(1, -1);
      if (i) idx.push(q - 2, q - 1, q, q, q - 1, q + 1);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTone', new THREE.Float32BufferAttribute(tone, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(idx);
  return g;
}
const LAY = /* glsl */ `attribute float aTone, aSide; varying float vTone, vSide, vFog; uniform float uFogD;
  void main(){ vTone = aTone; vSide = aSide; vec4 v = modelViewMatrix * vec4(position, 1.); vFog = 1. - exp(-uFogD * uFogD * v.z * v.z);
    v.xyz *= .9985; gl_Position = projectionMatrix * v; }`;

/** The plan under the houses, as a picture: r built up, g paved squares, b close to a wall. */
function townMap(houses, extras, size) {
  const W = TOWN.e - TOWN.w, H = TOWN.s - TOWN.n;
  const draw = (px, fat, colour, list) => {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round((px * H) / W);
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    const k = px / W; g.fillStyle = colour;
    for (const h of list) { g.setTransform(k, 0, 0, k, (h.x - TOWN.w) * k, (h.z - TOWN.n) * k); g.rotate(h.a); g.fillRect(-h.l / 2 - fat, -h.w / 2 - fat, h.l + 2 * fat, h.w + 2 * fat); }
    return c;
  };
  const soft = draw(256, 0.016, '#f00', houses), close = draw(size / 2, 0.0025, '#00f', houses);
  const c = document.createElement('canvas'); c.width = size; c.height = Math.round((size * H) / W);
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high';
  g.drawImage(soft, 0, 0, c.width, c.height); g.drawImage(close, 0, 0, c.width, c.height);
  g.setTransform(size / W, 0, 0, size / W, (-TOWN.w * size) / W, (-TOWN.n * size) / W);
  for (const e of extras) {
    if (e.kind !== 3 && e.kind !== 4) continue;
    g.fillStyle = e.kind === 3 ? '#0f0' : '#500';
    g.beginPath(); e.pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4;
  return t;
}

// --- unit solids for the houses
function solid(tris, sides) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3));
  if (sides) { g.setAttribute('aWin', new THREE.Float32BufferAttribute(sides.flatMap((s) => [s[0], s[1]]), 2)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(sides.map((s) => s[2]), 1)); }
  g.computeVertexNormals();
  return g;
}
function wallsGeo() {
  const h = 0.5, t = [], s = [];
  const face = (a, b, c, d, k) => { t.push([a, b, c], [a, c, d]); const u = k == null ? Array(4).fill([-1, -1, 0]) : [[0, 0, k], [1, 0, k], [1, 1, k], [0, 1, k]]; s.push(u[0], u[1], u[2], u[0], u[2], u[3]); };
  face([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], 0); face([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], 0);
  face([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], 1); face([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], 1);
  face([-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h]);
  return solid(t, s);
}
const roofGeo = (inset) => { // a ridge along x, drawn in at the ends for hipped roofs
  const e = 0.54, r = e - inset, A = [-e, 0, e], B = [e, 0, e], C = [e, 0, -e], E = [-e, 0, -e], P = [-r, 1, 0], Q = [r, 1, 0];
  return solid([[A, B, Q], [A, Q, P], [C, E, P], [C, P, Q], [B, C, Q], [E, A, P]]);
};

// --- landmarks, in metres; x runs along the long side
const white = [0.8, 0.76, 0.67], pale = [0.72, 0.66, 0.54], dark = [0.27, 0.255, 0.235], tile = [0.52, 0.2, 0.12], slate = [0.2, 0.22, 0.24], glow = [0.95, 0.9, 0.78];
const pyramid = (w, h, x, y, z, c) => cone(w * 0.7071, h, x, y, z, c, 4);
const LANDMARKS = [
  { id: 'black-church', at: [45.64101, 25.58821], dir: -18, r: 0.05, top: 65, parts: () => [
    box(64, 20, 24, 4, 0, 0, dark), gable(64, 21, 26, 4, 20, 0, tile), box(16, 20, 15, 40, 0, 0, dark), cone(9, 16, 43, 20, 0, tile, 8), gable(12, 16, 16, 37, 20, 0, tile),
    ...[-24, -14, -4, 6, 16, 26, 34].flatMap((x) => [box(2, 18, 3.4, x, 0, 13, dark), box(2, 18, 3.4, x, 0, -13, dark)]),
    box(13, 48, 13, -34, 0, 0, dark), box(14, 1.6, 14, -34, 40, 0, [0.4, 0.38, 0.35]), pyramid(14, 16, -34, 48, 0, tile)] },
  { id: 'council-square', at: [45.64237, 25.58894], dir: -24, r: 0.03, top: 58, parts: () => [
    box(29, 11, 26, 0, 0, 0, pale), pyramid(32, 10, 0, 11, 0, tile), box(10, 1, 28, 6, 5, 2, white),
    box(8.5, 38, 8.5, -9, 0, 9, white), box(10.5, 3, 10.5, -9, 33, 9, pale), pyramid(10, 6, -9, 38, 9, tile), box(4.6, 5, 4.6, -9, 42, 9, white), pyramid(6, 11, -9, 47, 9, tile),
    ...[[0, 4.6], [0, -4.6], [4.6, 0], [-4.6, 0]].map(([x, z]) => paint(new THREE.CylinderGeometry(2.6, 2.6, 0.7, 16).rotateX(z ? Math.PI / 2 : 0).rotateZ(x ? Math.PI / 2 : 0).translate(-9 + x, 28, 9 + z), glow))] },
  { id: 'white-tower', at: [45.64287, 25.58648], dir: -52, r: 0.02, top: 20, parts: () => [drum(8, 19, 0, -3, 0, white), drum(8.7, 2, 0, 14, 0, white), cone(9, 4, 0, 16, 0, tile, 12)] },
  { id: 'black-tower', at: [45.64128, 25.58564], dir: -37, r: 0.02, top: 16, parts: () => [box(7.5, 14, 7.5, 0, -3, 0, [0.62, 0.59, 0.53]), pyramid(8.6, 5, 0, 11, 0, slate)] },
  { id: 'weavers-bastion', at: [45.63691, 25.58895], dir: -45, r: 0.035, top: 18, parts: () => [
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const a = (i * Math.PI) / 3 + Math.PI / 6, turn = (g) => g.translate(0, 0, 16).rotateY(a); return [turn(box(20, 12, 5, 0, -2, 0, white)), turn(gable(20.6, 4, 7, 0, 10, 0, tile))]; }),
    box(7, 17, 7, -17, -2, 10, white), pyramid(8.4, 6, -17, 15, 10, tile), box(7, 17, 7, 17, -2, 10, white), pyramid(8.4, 6, 17, 15, 10, tile)] },
  { id: 'ecaterina-gate', at: [45.63952, 25.5861], dir: 66, r: 0.02, top: 28, parts: () => [
    box(9, 16, 9, 0, 0, 0, white), pyramid(10, 12, 0, 16, 0, tile), box(3.4, 5, 9.6, 0, 0, 0, dark), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [box(2.2, 5, 2.2, a * 4.2, 13, b * 4.2, white), pyramid(2.8, 5, a * 4.2, 18, b * 4.2, tile)])] },
  { id: 'schei-gate', at: [45.63915, 25.58636], dir: 58, r: 0.02, top: 12, parts: () => [
    ...[-6.2, -2.9, 2.9, 6.2].map((x) => box(1.7, 7, 8, x, 0, 0, pale)), box(15, 3, 8.6, 0, 6.6, 0, pale), box(7.4, 2, 8.8, 0, 9.4, 0, white), gable(7.4, 1.8, 9, 0, 11.4, 0, tile), box(3, 2, 7.6, -4.6, 5, 0, pale), box(3, 2, 7.6, 4.6, 5, 0, pale)] },
  { id: 'st-nicholas', at: [45.63567, 25.58157], dir: -13, r: 0.035, top: 54, parts: () => [
    box(34, 13, 13, 6, 0, 0, white), gable(34, 9, 14.6, 6, 13, 0, slate), cone(7.2, 9, 23, 12, 0, slate, 8), drum(6.5, 12, 23, 0, 0, white),
    box(16, 9, 6, 6, 0, 9, white), gable(16, 4, 7, 6, 9, 9, slate), box(16, 9, 6, 6, 0, -9, white), gable(16, 4, 7, 6, 9, -9, slate),
    box(9, 30, 9, -14, 0, 0, white), pyramid(9.6, 24, -14, 30, 0, slate), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => pyramid(2.6, 8, -14 + a * 4, 30, b * 4, slate)),
    box(6.5, 19, 6.5, -22.5, 0, 0, white), pyramid(7, 15, -22.5, 19, 0, slate), pyramid(2.6, 8, -22.5, 14, 5, slate), pyramid(2.6, 8, -22.5, 14, -5, slate), box(3, 14, 3, -22.5, 0, 5, white), box(3, 14, 3, -22.5, 0, -5, white)] },
  { id: 'first-school', at: [45.63587, 25.58121], dir: -27, r: 0.02, top: 11, parts: () => [box(15, 7, 10.5, 0, 0, 0, white), gable(16.5, 5.5, 12.5, 0, 7, 0, [0.33, 0.23, 0.16])] },
  { id: 'cable-car', at: [45.63895, 25.59319], dir: 48, r: 0.02, top: 12, parts: () => [box(15, 8, 10, 0, 0, 0, [0.62, 0.62, 0.6]), box(17, 1.2, 12, 0, 8, 0, slate)] },
  { id: null, at: [45.6356, 25.59693], dir: 51, r: 0.02, top: 12, parts: () => [box(12, 9, 11, 0, 0, 0, [0.62, 0.62, 0.6]), box(14, 1.2, 13, 0, 9, 0, slate)] },
];

/** Cuts lines at the edge of the quarter that has its own street-level model. */
function parted(items, inQ) {
  const out = [[], []];
  for (const it of items) {
    let run = [], side = null;
    for (const p of walk(it.pts, 0.02)) {
      const s = inQ(p[0], p[1]) ? 1 : 0;
      if (side !== null && s !== side) { run.push(p); if (run.length > 1) out[side].push({ ...it, pts: run }); run = []; }
      side = s; run.push(p);
    }
    if (run.length > 1) out[side].push({ ...it, pts: run });
  }
  return out;
}

/** @param quarter { w, e, n, s }: inside it everything stands in `inner`, which js/brasov/racadau.js replaces. */
export function buildCity({ low, uniforms, quarter, home: at = [45.63656, 25.61008] }) {
  const group = new THREE.Group(), inner = new THREE.Group(), R = rng(29);
  group.add(inner);
  const inQ = (x, z) => !!quarter && x > quarter.w && x < quarter.e && z > quarter.n && z < quarter.s, two = (list, make) => { group.add(make(list.filter((p) => !inQ(p.x, p.z)))); const q = list.filter((p) => inQ(p.x, p.z)); if (q.length) inner.add(make(q)); };
  const houses = readBuildings(), streets = readLines(D.streets), extras = readLines(D.extras);
  const shown = low ? houses.filter((h) => h.l * h.w > 0.00009 || (h.zone < 3 && h.l * h.w > 0.00006)) : houses;
  uniforms.uTown.value = townMap(houses, extras, low ? 1024 : 2048);
  uniforms.uTownBox.value.set(TOWN.w, TOWN.n, TOWN.e - TOWN.w, TOWN.s - TOWN.n);

  // where nothing may grow: houses and streets, on a 10 m raster
  const CELL = 0.01, CX = Math.ceil((TOWN.e - TOWN.w) / CELL), CZ = Math.ceil((TOWN.s - TOWN.n) / CELL), busy = new Uint8Array(CX * CZ);
  const mark = (x, z, v) => { const i = Math.floor((x - TOWN.w) / CELL), j = Math.floor((z - TOWN.n) / CELL); if (i >= 0 && j >= 0 && i < CX && j < CZ) busy[j * CX + i] |= v; };
  const isBusy = (x, z) => busy[Math.floor((z - TOWN.n) / CELL) * CX + Math.floor((x - TOWN.w) / CELL)] || 0;

  // --- houses
  const HOME = project(...at);
  let home = null;
  for (const h of shown) { const d = Math.hypot(h.x - HOME[0], h.z - HOME[1]) - (h.flat ? 0.02 : 0); if (!home || d < home.d) home = { d, h }; }
  const walls = [], ridge = [], hip = [];
  const plaster = [[.80, .69, .50], [.80, .75, .64], [.72, .60, .46], [.76, .63, .55], [.64, .67, .60], [.82, .78, .70]];
  for (const h of shown) {
    const ca = Math.cos(h.a), sa = Math.sin(h.a), mid = groundY(h.x, h.z);
    let lo = mid;
    for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = h.x + (u * h.l * ca - v * h.w * sa) / 2, z = h.z + (u * h.l * sa + v * h.w * ca) / 2;
      lo = Math.min(lo, groundY(x, z));
    }
    for (let u = -0.5; u <= 0.5; u += Math.min(0.5, 0.008 / h.l)) for (const v of [-0.5, 0, 0.5]) mark(h.x + u * h.l * ca - v * h.w * sa, h.z + u * h.l * sa + v * h.w * ca, 1);
    const tall = h.floors * FLOOR + 0.0015 * TALL, t = 0.86 + R() * 0.24, k = 0.7 + R() * 0.18;
    const c = h === home.h ? [1.0, 0.76, 0.36] : h.flat ? (R() < 0.25 ? [k * 1.02, k * 0.92, k * 0.78] : [k, k * 0.985, k * 0.94]) : plaster[(R() * plaster.length) | 0].map((v) => v * t);
    walls.push({ x: h.x, y: lo - 0.001, z: h.z, r: -h.a, w: h.l, h: mid - lo + 0.001 + tall, d: h.w, c });
    if (h.flat) continue;
    const up = Math.min(0.012, h.w * (h.zone < 2 ? 0.52 : 0.42)) * TALL, s = 0.8 + R() * 0.45, brown = R() < 0.16;
    (h.l / h.w < 1.3 || R() < 0.22 ? hip : ridge).push({ x: h.x, y: mid + tall - 0.0004, z: h.z, r: -h.a, w: h.l, h: up, d: h.w, c: brown ? [.30 * s, .19 * s, .14 * s] : [.54 * s, .135 * s, .058 * s] });
  }
  const wallMat = dress(new THREE.MeshStandardMaterial({ roughness: 0.9 }), uniforms, { windows: true, real: true, snow: 0.8, fade: 1 });
  const roofMat = dress(new THREE.MeshStandardMaterial({ roughness: 0.85 }), uniforms, { snow: 0.24, fade: 1 });
  two(walls, (l) => instanced(wallsGeo(), wallMat, l)); two(ridge, (l) => instanced(roofGeo(0), roofMat, l)); two(hip, (l) => instanced(roofGeo(0.36), roofMat, l));

  // --- landmarks
  const markMat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x1d1206 }), uniforms, { snow: 0.26, fade: 1 });
  const GROW = 1.18, obstacles = [], lamps = [];
  for (const m of LANDMARKS) {
    const geo = mergeGeometries(m.parts().map((p) => { p.computeVertexNormals(); return p; }));
    const mesh = new THREE.Mesh(geo, markMat), [x, z] = project(...m.at);
    mesh.position.set(x, groundY(x, z), z); mesh.rotation.y = (-m.dir * Math.PI) / 180;
    mesh.scale.set(0.001 * GROW, 0.001 * TALL, 0.001 * GROW); mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    obstacles.push({ id: m.id, x, z, r: m.r + 0.03, top: groundY(x, z) + (m.top * TALL) / 1000 });
    for (let u = -m.r - 0.015; u <= m.r + 0.015; u += 0.008) for (let v = -m.r - 0.015; v <= m.r + 0.015; v += 0.008) mark(x + u, z + v, 4); // no trees against the walls
    for (let i = 0; i < 4; i++) lamps.push([x + Math.cos(i * 1.57 + 0.8) * m.r * 0.8, z + Math.sin(i * 1.57 + 0.8) * m.r * 0.8, 1.3]);
  }

  // --- streets
  const WIDE = [10, 8, 6, 8, 4.2, 2.2, 2.4], TONE = [1, 1, 0.86, 1.12, 0.62, 0.42, 1.12];
  const roads = streets.filter((s) => !low || s.kind !== 4).map((s) => ({ pts: s.pts, width: WIDE[s.kind] / 1000, tone: TONE[s.kind] }));
  for (const s of streets) for (const [x, z] of walk(s.pts, 0.006)) { mark(x, z, 2); if (s.kind < 4) { mark(x + 0.005, z, 2); mark(x, z + 0.005, 2); } }
  const [outRoads, inRoads] = parted(roads, inQ), streetMat = new THREE.ShaderMaterial({
    uniforms, vertexShader: LAY, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8,
    fragmentShader: `uniform float uSnow, uEve, uDetail; uniform vec3 uFogC; varying float vTone, vSide, vFog; void main(){
      vec3 day = mix(vec3(.80,.74,.62), vec3(.88,.86,.82), uSnow); vec3 eve = mix(vec3(.62,.36,.14), vec3(.80,.47,.20), uSnow) * (.35 + .75 * vTone);
      vec3 c = mix(day * (.62 + .32 * vTone), eve, uEve);
      gl_FragColor = vec4(c * (1. - vFog) + uFogC * vFog * .5, uDetail * min(1., .35 + .6 * vTone) * smoothstep(1., .72, abs(vSide)));
      #include <colorspace_fragment>
    }`,
  });
  for (const [list, into] of [[outRoads, group], [inRoads, inner]]) { const street = new THREE.Mesh(bands(list, 0.009, 0.0026), streetMat); street.renderOrder = 1; into.add(street); }

  // --- streams and ponds
  const streamMat = new THREE.ShaderMaterial({
    uniforms, vertexShader: LAY, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    fragmentShader: `uniform float uSnow, uEve, uDetail; varying float vTone, vSide, vFog; void main(){
      gl_FragColor = vec4(mix(vec3(.16,.30,.36), vec3(.10,.17,.24), uEve), uDetail * .8 * (1. - vFog) * smoothstep(1., .5, abs(vSide)));
      #include <colorspace_fragment>
    }`,
  });
  parted(extras.filter((e) => e.kind === 1).map((e) => ({ pts: e.pts, width: 0.0045, tone: 1 })), inQ).forEach((list, i) => { if (list.length) (i ? inner : group).add(new THREE.Mesh(bands(list, 0.02, 0.0014), streamMat)); });
  const pondMat = dress(new THREE.MeshStandardMaterial({ color: 0x24444f, roughness: 0.12, metalness: 0.35 }), uniforms, { snow: 0.45, fade: 1 });
  for (const e of extras.filter((q) => q.kind === 2)) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(e.pts.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2), pondMat);
    m.position.y = Math.max(...e.pts.map(([x, z]) => groundY(x, z))) + 0.0015; (inQ(...e.pts[0]) ? inner : group).add(m);
  }

  // --- the town wall
  {
    const pos = [], idx = [], H = 0.009 * TALL;
    for (const e of extras.filter((q) => q.kind === 0)) walk(e.pts, 0.012).forEach(([x, z], i) => {
      const y = groundY(x, z), q = pos.length / 3; pos.push(x, y - 0.004, z, x, y + H, z);
      if (i) idx.push(q - 2, q, q - 1, q - 1, q, q + 1);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const wall = new THREE.Mesh(g, dress(new THREE.MeshStandardMaterial({ color: 0xb9ac92, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2a2012 }), uniforms, { snow: 0, fade: 1 }));
    wall.castShadow = true; group.add(wall);
  }

  // --- trees of true size: a dense wood on Tampa and the hills, crowns between the houses
  {
    const firs = [], crowns = [], want = low ? 6500 : 40000, leaf = low ? 900 : 3600;
    for (let i = 0; i < want * 5 && firs.length < want; i++) {
      // six in ten stand on Tampa and the slopes that face the houses
      const near = R() < 0.6, a = R() * 6.283, q = 1.25 * Math.sqrt(R());
      const x = near ? -0.25 + Math.cos(a) * q * 1.15 : TOWN.w + R() * (TOWN.e - TOWN.w), z = near ? 0.45 + Math.sin(a) * q : TOWN.n + R() * (TOWN.s - TOWN.n);
      if (!inTown(x, z) || isBusy(x, z) || forestAt(x, z) < 0.3 + R() * 0.35) continue;
      const k = (0.75 + R() * 0.55) * (low ? 1.7 : 1), t = 0.7 + R() * 0.5;
      if (R() < 0.05) crowns.push({ x, y: groundY(x, z) + 0.009 * k, z, r: R() * 6, w: 0.0068 * k, d: 0.0068 * k, h: 0.0105 * k, wood: true, t });
      else firs.push({ x, y: groundY(x, z) - 0.002, z, r: R() * 6, w: 0.0072 * k, d: 0.0072 * k, h: 0.031 * k, c: [0.034 * t, 0.095 * t, 0.072 * t] });
    }
    for (let i = 0, n = 0; i < leaf * 12 && n < leaf; i++) {
      const x = TOWN.w + R() * (TOWN.e - TOWN.w), z = TOWN.n + R() * (TOWN.s - TOWN.n);
      if (isBusy(x, z) || forestAt(x, z) > 0.4 || slopeAt(x, z) > 0.3 || noise(x * 6, z * 6) < 0.42) continue;
      const k = 0.7 + R() * 0.6; n++;
      crowns.push({ x, y: groundY(x, z) + 0.006 * k, z, r: R() * 6, w: 0.0046 * k, d: 0.0046 * k, h: 0.0062 * k, t: 0.75 + R() * 0.5 });
    }
    for (const c of crowns) c.c = c.wood ? [0.17 * c.t, 0.155 * c.t, 0.13 * c.t] : [0.23 * c.t, 0.205 * c.t, 0.165 * c.t];
    const mat = dress(new THREE.MeshLambertMaterial(), uniforms, { snow: 0.5, fade: 1 }), leafy = dress(new THREE.MeshLambertMaterial(), uniforms, { snow: 0.22, fade: 1, leaf: true });
    // an uneven crown: three rounded lumps
    const lump = (x, y, z, r) => new THREE.IcosahedronGeometry(r, low ? 0 : 1).translate(x, y, z);
    const crownGeo = mergeGeometries([lump(0, 0.15, 0, 0.78), lump(0.42, -0.2, 0.2, 0.58), lump(-0.36, -0.25, -0.24, 0.56)]);
    two(firs, (l) => { const m = instanced(new THREE.ConeGeometry(1, 1, 5, 1, true).translate(0, 0.5, 0), mat, l); m.receiveShadow = false; return m; });
    two(crowns, (l) => instanced(crownGeo, leafy, l));
  }

  // --- street lamps
  for (const s of streets) if (s.kind < 4 || s.kind === 6) {
    walk(s.pts, 0.045).forEach(([x, z], i) => { if ((i % (low ? 2 : 1)) === 0) lamps.push([x + 0.003, z, s.kind === 3 ? 0.9 : 0.55]); });
  }
  {
    const all = lamps;
    const lampMat = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aSize; uniform float uPx, uFogD; varying float a; void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
        float s = aSize * uPx * .022 / -mv.z; a = min(1., .25 + s * .06) * exp(-uFogD * uFogD * mv.z * mv.z); gl_PointSize = clamp(s, 1.6, 34.); }`,
      fragmentShader: `uniform float uEve, uDetail; varying float a; void main(){
        float k = pow(max(0., 1. - length(gl_PointCoord - .5) * 2.), 2.4);
        gl_FragColor = vec4(vec3(1., .60, .24) * k * uEve * uDetail * a * .75, 1.); }`,
    });
    for (const [lamps, into] of [[all.filter(([x, z]) => !inQ(x, z)), group], [all.filter(([x, z]) => inQ(x, z)), inner]]) {
    const pos = new Float32Array(lamps.length * 3), size = new Float32Array(lamps.length);
    lamps.forEach(([x, z, s], i) => { pos.set([x, groundY(x, z) + 0.009, z], i * 3); size[i] = s; });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    into.add(new THREE.Points(g, lampMat));
    }
  }

  return {
    group, inner, obstacles, inTown,
    /** 0 far away, 1 close: the city rises out of the relief while it fades in. */
    setDetail(v) { group.visible = v > 0.004; group.position.y = -(1 - v) * (1 - v) * 0.02; },
    counts: { houses: shown.length, streets: roads.length },
  };
}
export { FADE };
