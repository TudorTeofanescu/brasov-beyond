// Everything that stands on the relief: conifers, houses, landmarks, lights,
// pistes, lifts, the home marker and falling snow. All of it is illustrative.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  project, groundY, metresAt, slopeAt, forestAt, noise, rng, inside, inCity, inTown, smooth, OLD_TOWN, PISTES, EX,
} from './relief.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
const at = (lat, lon) => { const [x, z] = project(lat, lon); return new THREE.Vector3(x, groundY(x, z), z); };

/** Dissolves one version of the city into the other: 1 appears as the camera comes near, -1 leaves. */
export const FADE = (way) => (way ? `{ float dth = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (${way > 0 ? 'dth >= uDetail' : 'dth < uDetail'}) discard; }` : '');

/** Lets snow settle on upward faces, lights windows in the evening, and fades by distance. */
export function dress(mat, uniforms, { snow = 0.75, windows = false, fade = 0, real = false, leaf = false, shrink = false } = {}) {
  mat.customProgramCacheKey = () => `c11-${snow}-${windows}-${fade}-${real}-${leaf}-${shrink}`;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    if (fade) s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${FADE(fade)}`);
    if (shrink) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uAir;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= mix(1., .5, uAir);'); // large trees read well from afar, not from a glider
    if (leaf) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(.40, .62, .22), vec3(1.05, .88, .72), uSnow);'); // green in summer, bare twigs in winter
    if (windows && real) { // houses of true size: as many windows as the wall has room for
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aWin; attribute float aSide; varying vec2 vWin; varying float vSeed;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vSeed = fract(instanceMatrix[3].x * 17.31 + instanceMatrix[3].z * 9.7);
          float wide = length(instanceMatrix[aSide > .5 ? 2 : 0].xyz), tall = length(instanceMatrix[1].xyz);
          vWin = aWin.x < 0. ? vec2(-1.) : aWin * vec2(max(1., floor(wide / .0042)), max(1., floor(tall / .0048 + .3)));`);
    } else if (windows) {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aWin; varying vec2 vWin; varying float vSeed;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vWin = aWin; vSeed = 0.;
          #ifdef USE_INSTANCING
            vSeed = fract(instanceMatrix[3].x * 17.31 + instanceMatrix[3].z * 9.7);
          #endif`);
    }
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uSnow, uEve, uDetail;${windows ? 'varying vec2 vWin; varying float vSeed;' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float upness = inverseTransformDirection(normal, viewMatrix).y;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80,.85,.90), uSnow * ${snow.toFixed(2)} * smoothstep(.12, .75, upness));
        ${real && windows ? `if (vWin.x >= 0.) { vec2 w = fract(vWin); float px = max(fwidth(vWin.x), fwidth(vWin.y));
          float pane = step(.3, w.x) * step(w.x, .7) * step(.3, w.y) * step(w.y, .76);
          diffuseColor.rgb *= 1. - .55 * mix(pane, .18, smoothstep(.2, .7, px)); }` : ''}`)
      .replace('#include <emissivemap_fragment>', windows ? `#include <emissivemap_fragment>
        if (vWin.x >= 0.) {
          vec2 w = fract(vWin), id = floor(vWin);
          float r = fract(sin(dot(id + floor(vSeed * 91.), vec2(12.98, 78.23))) * 43758.5);
          float lit = step(${real ? '.62' : '.52'}, r) * step(.26, w.x) * step(w.x, .74) * step(.3, w.y) * step(w.y, .78);
          float aa = smoothstep(.25, .8, max(fwidth(vWin.x), fwidth(vWin.y)));
          totalEmissiveRadiance += vec3(1., .62, .24) * uEve * mix(lit * 1.5, .16, aa);
        }` : '#include <emissivemap_fragment>');
  };
  return mat;
}

// Unit building: 1 x 1 footprint, wall height 1, optional gable of `roof` height.
function building(cols, floors, deep, roof) {
  const pos = [], win = [], col = [];
  const wall = [1, 1, 1], tile = [0.62, 0.27, 0.19], flat = [0.55, 0.55, 0.53];
  const tri = (pts, c, uv) => pts.forEach((p, i) => { pos.push(...p); col.push(...c); win.push(...(uv ? uv[i] : [-1, -1])); });
  const quad = (a, b, c, d, colr, w) => {
    const uv = w && [[0, 0], [w[0], 0], [w[0], w[1]], [0, w[1]]];
    tri([a, b, c], colr, uv && [uv[0], uv[1], uv[2]]); tri([a, c, d], colr, uv && [uv[0], uv[2], uv[3]]);
  };
  const h = 0.5, y0 = -0.6;
  quad([-h, y0, h], [h, y0, h], [h, 1, h], [-h, 1, h], wall, [cols, floors]);
  quad([h, y0, -h], [-h, y0, -h], [-h, 1, -h], [h, 1, -h], wall, [cols, floors]);
  quad([h, y0, h], [h, y0, -h], [h, 1, -h], [h, 1, h], wall, [deep, floors]);
  quad([-h, y0, -h], [-h, y0, h], [-h, 1, h], [-h, 1, -h], wall, [deep, floors]);
  if (roof) {
    const e = 0.56, t = 1 + roof;
    quad([-e, 0.95, e], [e, 0.95, e], [e, t, 0], [-e, t, 0], tile);
    quad([e, 0.95, -e], [-e, 0.95, -e], [-e, t, 0], [e, t, 0], tile);
    tri([[h, 1, h], [h, 1, -h], [h, t, 0]], wall); tri([[-h, 1, -h], [-h, 1, h], [-h, t, 0]], wall);
  } else quad([-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h], flat);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aWin', new THREE.Float32BufferAttribute(win, 2));
  g.computeVertexNormals();
  return g;
}

// Simple painted solids for the landmarks.
export const stone = [0.46, 0.44, 0.41], dark = [0.24, 0.23, 0.22], white = [0.82, 0.79, 0.72], tile = [0.5, 0.2, 0.13], slate = [0.2, 0.22, 0.24];
export const paint = (geo, c) => {
  const n = geo.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(c, i * 3);
  geo = geo.index ? geo.toNonIndexed() : geo;
  geo.setAttribute('color', new THREE.BufferAttribute(col.length === geo.attributes.position.count * 3 ? col : new Float32Array(geo.attributes.position.count * 3).map((_, i) => c[i % 3]), 3));
  geo.deleteAttribute('uv');
  return geo;
};
export const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c);
export const cone = (r, h, x, y, z, c, seg = 4) => paint(new THREE.ConeGeometry(r, h, seg).rotateY(Math.PI / 4).translate(x, y + h / 2, z), c);
export const drum = (r, h, x, y, z, c) => paint(new THREE.CylinderGeometry(r, r * 1.05, h, 10).translate(x, y + h / 2, z), c);
export const gable = (w, h, d, x, y, z, c) => {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  return paint(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2).translate(x, y, z), c);
};

export function instanced(geo, mat, items) {
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  items.forEach((it, i) => {
    Q.setFromAxisAngle(UP, it.r || 0);
    mesh.setMatrixAt(i, M.compose(V.set(it.x, it.y, it.z), Q, S.set(it.w, it.h, it.d)));
    mesh.setColorAt(i, C.setRGB(...(it.c || [1, 1, 1])));
  });
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

// Small towns and villages, so the wider map reads as inhabited country.
const TOWNS = [
  [45.663, 25.506, 0.7, 26], [45.628, 25.478, 0.6, 22], [45.594, 25.462, 0.9, 44], [45.561, 25.320, 1.1, 48],
  [45.517, 25.364, 0.5, 14], [45.700, 25.446, 1.0, 46], [45.619, 25.700, 1.5, 70], [45.712, 25.634, 0.6, 20],
  [45.713, 25.690, 0.6, 20], [45.505, 25.577, 0.8, 24], [45.446, 25.556, 0.6, 18], [45.414, 25.540, 0.7, 26],
  [45.352, 25.552, 0.9, 36], [45.489, 25.330, 0.8, 16], [45.634, 25.408, 0.6, 18], [45.546, 25.350, 0.6, 16],
];

export function buildDressing({ low, uniforms, home = [45.63656, 25.61008] }) {
  const g = new THREE.Group(), R = rng(11);
  const sketch = new THREE.Group(); // the city as seen from far away; js/brasov/city.js replaces it up close
  g.add(sketch);
  const animated = [];
  const lights = [];

  // --- conifers: small and dense by the city, larger and sparser far away
  {
    const want = low ? 5200 : 21000, trees = [];
    for (let tries = 0; trees.length < want && tries < want * 14; tries++) {
      const close = R() < 0.3;
      const r = close ? 3.2 * Math.sqrt(R()) : 0.25 + 9.8 * Math.pow(R(), 0.68), a = R() * Math.PI * 2;
      const x = Math.cos(a) * r - 0.6, z = Math.sin(a) * r + (close ? 0.6 : 1.8);
      if (inCity(x, z) && slopeAt(x, z) < 0.2) continue;
      if (forestAt(x, z) < 0.35 + R() * 0.4) continue;
      const k = (0.7 + R() * 0.6) * (1 + 0.09 * r) * (low ? 1.35 : 1), t = 0.75 + R() * 0.5;
      const warm = R() < 0.12;
      trees.push({ x, y: groundY(x, z) - 0.006, z, r: R() * 6, w: 0.021 * k, d: 0.021 * k, h: 0.07 * k,
        c: warm ? [0.06 * t, 0.12 * t, 0.07 * t] : [0.032 * t, 0.095 * t, 0.075 * t] });
    }
    // groves around the places a guest flies to outside the city
    for (const [la, lo, clear] of [[45.515, 25.36722, 0.16], [45.59056, 25.46889, 0.24], [45.35984, 25.54265, 0.2], [45.583, 25.352, 0.05], [45.5675, 25.64333, 0]]) {
      const [cx, cz] = project(la, lo);
      for (let i = 0; i < (low ? 220 : 620); i++) {
        const a = R() * 7, r = clear + (R() + R()) * 0.75, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, k = 0.95 + R() * 0.6;
        if (forestAt(x, z) < 0.3 && (r > 0.75 || noise(x * 5, z * 5) < 0.45)) continue;
        trees.push({ x, y: groundY(x, z) - 0.006, z, r: R() * 6, w: 0.024 * k, d: 0.024 * k, h: 0.08 * k, c: [0.032, 0.095, 0.075] });
      }
    }
    const cone = new THREE.ConeGeometry(1, 1, 6, 1, true); cone.translate(0, 0.5, 0);
    for (const near of [false, true]) { // those over the city give way to trees of true size
      const mesh = instanced(cone, dress(new THREE.MeshLambertMaterial(), uniforms, { snow: 0.62, fade: near ? -1 : 0, shrink: !near }), trees.filter((t) => inTown(t.x, t.z) === near));
      mesh.receiveShadow = false;
      (near ? sketch : g).add(mesh);
    }
  }

  // --- the city
  const houses = [], slabs = [];
  const HOME = project(...home);
  const plaster = () => { const p = [[.80, .70, .54], [.78, .74, .66], [.70, .60, .48], [.76, .66, .60], [.66, .68, .62]][(R() * 5) | 0]; const t = 0.8 + R() * 0.25; return p.map((v) => v * t); };
  const SQUARE = project(45.6421, 25.5890), CHURCH = project(45.64101, 25.58821);
  const grid = (ang, stepA, stepB, r, cb, cx = 0, cz = 0) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let a = -r; a <= r; a += stepA) for (let b = -r; b <= r; b += stepB) cb(cx + a * ca - b * sa, cz + a * sa + b * ca);
  };
  // old town: tight rows of gabled houses along the medieval streets (about 30 degrees east of north)
  const OT = -Math.PI / 3;
  let row = 0;
  grid(OT, 0.032, 0.041, 0.9, (x, z) => {
    row++;
    x += (R() - 0.5) * 0.006; z += (R() - 0.5) * 0.006;
    if (!inside(OLD_TOWN, x, z) || slopeAt(x, z) > 0.2) return;
    if (Math.hypot(x - SQUARE[0], z - SQUARE[1]) < 0.062 || Math.hypot(x - CHURCH[0], z - CHURCH[1]) < 0.062) return;
    houses.push({ x, z, y: groundY(x, z), r: -OT + (R() < 0.18 ? Math.PI / 2 : 0), w: 0.031 + R() * 0.006, d: 0.024 + R() * 0.006, h: 0.026 + R() * 0.014, c: plaster() });
    if (R() < 0.5) lights.push([x + 0.014, 0.012, z + 0.018, 0.7 + R() * 0.6]);
  }, ...project(45.6425, 25.5895));
  // the rest: houses on the edges and in Schei, slabs of flats on the flat ground
  grid(0.35, 0.082, 0.082, 6.5, (x, z) => {
    x += (R() - 0.5) * 0.05; z += (R() - 0.5) * 0.05;
    if (!inCity(x, z) || inside(OLD_TOWN, x, z)) return;
    const s = slopeAt(x, z); if (s > 0.17) return;
    if (Math.hypot(x - HOME[0], z - HOME[1]) < 0.075) return;
    const edge = noise(x * 1.1 + 20, z * 1.1), schei = x < -0.8 && z > -0.4;
    const racadau = x > 0.1 && x < 1.6 && z > -0.2;
    if (R() < (racadau || schei ? 0.12 : 0.34) || (low && !racadau && R() < 0.35)) return;
    const turn = 0.35 + Math.round(noise(x * 0.9, z * 0.9) * 4) * 0.4 + (R() < 0.35 ? Math.PI / 2 : 0);
    if (!schei && (racadau || edge > 0.42)) {
      const k = 0.4 + R() * 0.2;
      slabs.push({ x, z, y: groundY(x, z), r: turn, w: 0.066 + R() * 0.03, d: 0.022, h: 0.042 + (R() < 0.18 ? 0.035 : 0) + R() * 0.012, c: [k, k * 0.96, k * 0.88] });
    } else {
      houses.push({ x, z, y: groundY(x, z), r: turn, w: 0.03 + R() * 0.012, d: 0.024, h: 0.02 + R() * 0.008, c: plaster() });
    }
    lights.push([x + 0.03, 0.014, z + 0.03, 0.6 + R() * 0.8]);
  });
  for (const [la, lo, rad, n] of TOWNS) {
    const [cx, cz] = project(la, lo);
    for (let i = 0; i < n; i++) {
      const a = R() * 7, r = rad * Math.sqrt(R()), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (slopeAt(x, z) > 0.2) continue;
      houses.push({ x, z, y: groundY(x, z), r: R() * 3, w: 0.085, d: 0.06, h: 0.05, c: plaster() });
      lights.push([x + 0.06, 0.03, z + 0.05, 1.2 + R()]);
      if (R() < 0.7) lights.push([x - 0.1 * R(), 0.03, z + 0.12 * R(), 0.8 + R()]);
    }
  }
  { // Poiana's chalets
    const [cx, cz] = project(45.5965, 25.5535);
    for (let i = 0; i < 26; i++) {
      const a = R() * 7, r = 0.1 + 0.36 * R(), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      houses.push({ x, z, y: groundY(x, z), r: R() * 3, w: 0.045, d: 0.032, h: 0.026, c: [0.42, 0.29, 0.19] });
      lights.push([x + 0.03, 0.02, z + 0.03, 0.9]);
    }
  }
  const bmat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), uniforms, { windows: true, snow: 0.3 });
  const fmat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), uniforms, { windows: true, snow: 0.3, fade: -1 });
  for (const [geo, all] of [[building(3, 2, 2, 0.95), houses], [building(9, 6, 3, 0), slabs]]) {
    g.add(instanced(geo, bmat, all.filter((b) => !inTown(b.x, b.z))));
    sketch.add(instanced(geo.clone(), fmat, all.filter((b) => inTown(b.x, b.z))));
  }

  // --- landmarks, a little larger than life so that they can be found
  const place = (lat, lon, rot, scale, parts) => {
    const geo = mergeGeometries(parts.map((p) => { p.computeVertexNormals(); return p; }));
    const p = at(lat, lon), town = inTown(p.x, p.z), mesh = new THREE.Mesh(geo, town ? fadeMat : lmat);
    mesh.position.copy(p); mesh.rotation.y = rot; mesh.scale.setScalar(scale);
    mesh.castShadow = mesh.receiveShadow = true;
    (town ? sketch : g).add(mesh);
    lights.push([p.x + 0.03, 0.03, p.z + 0.04, 1.6]);
    return mesh;
  };
  const lmat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x2a1a08 }), uniforms, { snow: 0.5 });
  const fadeMat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x2a1a08 }), uniforms, { snow: 0.5, fade: -1 });
  // Black Church
  place(45.64101, 25.58821, 0.31, 1, [box(.1, .045, .042, 0, -.01, 0, dark), gable(.1, .046, .05, 0, .034, 0, tile), box(.022, .1, .022, -.052, -.01, 0, dark), cone(.017, .03, -.052, .09, 0, tile)]);
  // Council house
  place(45.64237, 25.58893, 0.5, 1, [box(.036, .03, .026, 0, -.01, 0, white), gable(.036, .02, .03, 0, .02, 0, tile), box(.012, .068, .012, .018, -.01, 0, white), cone(.011, .026, .018, .058, 0, tile)]);
  // White Tower, Black Tower, Weavers' Bastion
  place(45.64287, 25.58648, 0, 1, [drum(.016, .06, 0, -.02, 0, white), cone(.019, .014, 0, .04, 0, tile, 10)]);
  place(45.64128, 25.58564, 0.4, 1, [box(.022, .066, .022, 0, -.02, 0, dark), cone(.019, .02, 0, .046, 0, slate)]);
  place(45.63689, 25.58894, 0.5, 1, [drum(.03, .034, 0, -.015, 0, white), cone(.034, .016, 0, .019, 0, tile, 10)]);
  // St Nicholas in Schei
  place(45.63567, 25.58161, 0.23, 1, [box(.045, .034, .022, 0, -.01, 0, white), gable(.045, .018, .026, 0, .024, 0, slate), box(.012, .065, .012, -.026, -.01, 0, white), cone(.01, .034, -.026, .055, 0, slate)]);
  // Bran, Rasnov, Peles: castles, several times life size
  place(45.515, 25.36722, 0.6, 3.4, [cone(.07, .05, 0, -.03, 0, [0.3, 0.3, 0.28], 7), box(.06, .05, .034, 0, 0, 0, white), gable(.06, .022, .038, 0, .05, 0, tile), box(.018, .09, .018, -.03, 0, .012, white), cone(.015, .03, -.03, .09, .012, tile), drum(.01, .076, .028, 0, .016, white), cone(.013, .026, .028, .076, .016, tile, 10)]);
  place(45.59056, 25.46889, 0.2, 3.4, [box(.12, .03, .006, 0, -.01, .03, stone), box(.12, .03, .006, 0, -.01, -.03, stone), box(.006, .03, .06, .06, -.01, 0, stone), box(.02, .056, .02, -.06, -.01, .02, stone), cone(.017, .02, -.06, .046, .02, tile), box(.02, .05, .02, .05, -.01, -.026, stone), cone(.017, .02, .05, .04, -.026, tile), box(.05, .026, .02, 0, -.01, 0, white), gable(.05, .014, .024, 0, .016, 0, tile)]);
  place(45.35984, 25.54265, 0.8, 3.4, [box(.08, .036, .036, 0, -.01, 0, white), gable(.08, .03, .042, 0, .026, 0, slate), box(.014, .09, .014, .02, -.01, .016, white), cone(.012, .05, .02, .08, .016, slate), box(.012, .066, .012, -.036, -.01, .014, white), cone(.011, .036, -.036, .056, .014, slate)]);

  // --- evening lights
  {
    const pos = new Float32Array(lights.length * 3), size = new Float32Array(lights.length);
    lights.forEach(([x, dy, z, s], i) => { pos.set([x, groundY(x, z) + dy, z], i * 3); size[i] = s; });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aTown', new THREE.BufferAttribute(new Float32Array(lights.map(([x, , z]) => (inTown(x, z) ? 1 : 0))), 1));
    const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aSize, aTown; uniform float uPx, uDetail; varying float a; void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
        float s = aSize * uPx * .055 / -mv.z; a = min(1., .35 + s * .12) * (1. - aTown * uDetail); gl_PointSize = clamp(s, 2.6, 26.); }`,
      fragmentShader: `uniform float uEve; varying float a; void main(){
        float d = length(gl_PointCoord - .5) * 2.; float k = pow(max(0., 1. - d), 2.2);
        gl_FragColor = vec4(vec3(1., .62, .26) * k * uEve * a * .85, 1.); }`,
    }));
    pts.frustumCulled = false;
    g.add(pts);
  }

  // --- pistes, draped on the slope of Postavaru
  const pisteMat = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute float aEdge; varying float e; void main(){ e = aEdge; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uSnow, uEve; varying float e; void main(){
      vec3 w = mix(vec3(.93,.96,1.), vec3(.74,.80,.92), uEve); vec3 s = mix(vec3(.30,.36,.15), vec3(.10,.13,.08), uEve);
      gl_FragColor = vec4(mix(s, w, uSnow), smoothstep(1., .72, abs(e)));
      #include <colorspace_fragment>
    }`,
  });
  for (const { points, width } of PISTES) {
    const pts = new THREE.SplineCurve(points).getSpacedPoints(110), pos = [], edge = [], idx = [], K = 6;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y), nx = -(b.y - a.y) / l, nz = (b.x - a.x) / l;
      const w = width * (0.75 + 0.35 * noise(i * 0.13, width * 90)) * (i > 95 ? 1 + (i - 95) * 0.05 : 1);
      for (let k = 0; k <= K; k++) {
        const e = (k / K) * 2 - 1, x = p.x + nx * e * w / 2, z = p.y + nz * e * w / 2;
        pos.push(x, groundY(x, z) + 0.014, z); edge.push(e);
        if (i && k) { const q = i * (K + 1) + k; idx.push(q, q - 1, q - K - 1, q - 1, q - K - 2, q - K - 1); }
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1));
    geo.setIndex(idx);
    g.add(new THREE.Mesh(geo, pisteMat));
  }

  // --- lifts: the Tampa cable car and the gondola above Poiana
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8a548, emissive: 0xd8a548, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.3 });
  const wire = new THREE.LineBasicMaterial({ color: 0xe9c987, transparent: true, opacity: 0.85 });
  const lift = (a, b, cabins, size, speed, sag, poles, ends = true) => {
    a.y += 0.03; b.y += 0.03;
    const pt = (t, out) => { out.lerpVectors(a, b, t); out.y -= sag * 4 * t * (1 - t); out.y = Math.max(out.y, groundY(out.x, out.z) + 0.035); return out; };
    const pts = []; for (let i = 0; i <= 40; i++) pts.push(pt(i / 40, new THREE.Vector3()));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
    if (ends) for (const p of [a, b]) { const s = new THREE.Mesh(new THREE.BoxGeometry(size * 2.6, size * 2.4, size * 2.6), brass); s.position.copy(p); g.add(s); }
    for (let i = 1; i <= poles; i++) {
      const p = pt(i / (poles + 1), new THREE.Vector3()), y = groundY(p.x, p.z), h = p.y - y;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.14, size * 0.2, h, 5), brass); m.position.set(p.x, y + h / 2, p.z); g.add(m);
    }
    const cars = Array.from({ length: cabins }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(size * 1.5, size, size), brass); g.add(m); return m; });
    animated.push((t) => cars.forEach((m, i) => {
      const u = (t * speed + i / cabins) % 1, k = u < 0.5 ? u * 2 : 2 - u * 2;
      pt(k, m.position); m.position.y -= size * 0.9;
    }));
  };
  lift(at(45.63895, 25.59319), at(45.6356, 25.59693), 2, 0.006, 0.03, 0.01, 0, false);
  lift(at(45.5912, 25.5543), at(45.5745, 25.5645), low ? 6 : 12, 0.013, 0.012, 0, 7);

  // --- the letters on Tampa: one white panel per letter, standing on posts on the slope above the old town
  {
    // Just under the summit ridge on the north-west face, looking down at Council Square, as the real letters do.
    const mid = at(45.6366, 25.5950), [sqx, sqz] = project(45.6424, 25.5889);
    const turn = Math.atan2(sqx - mid.x, sqz - mid.z), ax = Math.cos(turn), az = -Math.sin(turn);
    const H = 0.11, W = 0.085, GAP = 0.006, text = 'BRAȘOV';
    const white = new THREE.MeshBasicMaterial({ color: 0xf6f3ec, side: THREE.DoubleSide });
    const post = new THREE.MeshBasicMaterial({ color: 0x8b8f8c });
    const base = Math.max(...[...text].map((_, i) => { const o = (i - (text.length - 1) / 2) * (W + GAP); return groundY(mid.x + ax * o, mid.z + az * o); })) + 0.02;
    [...text].forEach((ch, i) => {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 160;
      const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.font = '900 150px "Instrument Sans", Arial, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(ch, 64, 126, 122);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const m = white.clone(); m.map = tex; m.alphaTest = 0.35; m.transparent = false;
      const off = (i - (text.length - 1) / 2) * (W + GAP), x = mid.x + ax * off, z = mid.z + az * off;
      const y = base; // one level line, as the real letters stand
      const letter = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m);
      letter.position.set(x, y + H / 2, z); letter.rotation.y = turn; g.add(letter);
      for (const k of [-0.3, 0.3]) { // two posts behind each letter
        const px = x + ax * W * k - Math.sin(turn) * 0.004, pz = z + az * W * k - Math.cos(turn) * 0.004, gy = groundY(px, pz), h = y + H * 0.7 - gy;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, h, 4), post); leg.position.set(px, gy + h / 2, pz); g.add(leg);
      }
    });
  }

  // --- the airport at Ghimbav: runway, apron, terminal, tower and one aircraft that keeps taking off
  {
    const [cx, cz] = project(45.70167, 25.52), head = 30 * Math.PI / 180, dx = Math.sin(head), dz = -Math.cos(head), nx = -dz, nz = dx; // runway 03/21
    const LEN = 2.82, WID = 0.07, lay = (x, z, up) => groundY(x, z) + up;
    const strip = (len, wid, side, along, color, up, opacity = 1) => {
      const pos = [], idx = [], N = Math.max(2, Math.round(len / 0.06));
      for (let i = 0; i <= N; i++) for (const e of [-1, 1]) {
        const t = along + (i / N - 0.5) * len, x = cx + dx * t + nx * (side + e * wid / 2), z = cz + dz * t + nz * (side + e * wid / 2);
        pos.push(x, lay(x, z, up), z); if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: opacity < 1, opacity, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      g.add(m); return m;
    };
    strip(LEN, WID, 0, 0, 0x23282b, 0.010);                                   // runway
    for (let i = -10; i <= 10; i++) strip(0.07, 0.008, 0, i * 0.125, 0xe9e6dc, 0.013); // centre line
    for (const e of [-1, 1]) strip(0.05, WID * 0.7, 0, e * (LEN / 2 - 0.06), 0xe9e6dc, 0.013, 0.8); // thresholds
    strip(0.5, 0.2, 0.2, 0, 0x30363a, 0.010);                                 // apron
    strip(0.05, 0.1, 0.085, 0, 0x30363a, 0.010);                              // taxiway
    const face = (w, h, d, color, side, along, emissive = 0) => {
      const x = cx + dx * along + nx * side, z = cz + dz * along + nz * side;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: emissive ? 0xffc778 : 0, emissiveIntensity: emissive }));
      m.position.set(x, groundY(x, z) + h / 2, z); m.rotation.y = Math.atan2(dx, dz); m.castShadow = true; g.add(m); return m;
    };
    face(0.09, 0.035, 0.34, 0xe8e4da, 0.36, 0);              // terminal
    face(0.094, 0.014, 0.33, 0x9fc3d1, 0.357, 0, 0.35).position.y += 0.004; // its glass front
    face(0.016, 0.1, 0.016, 0xd9d5cb, 0.34, 0.3);            // tower
    face(0.03, 0.016, 0.03, 0x9fc3d1, 0.34, 0.3, 0.6).position.y += 0.095;  // tower cab
    const lampGeo = new THREE.SphereGeometry(0.006, 6, 4), lampMat = new THREE.MeshBasicMaterial({ color: 0xffc766 });
    for (let i = -11; i <= 11; i++) for (const e of [-1, 1]) { // edge lights
      const t = i * 0.125, x = cx + dx * t + nx * e * (WID / 2 + 0.008), z = cz + dz * t + nz * e * (WID / 2 + 0.008);
      const l = new THREE.Mesh(lampGeo, lampMat); l.position.set(x, lay(x, z, 0.014), z); g.add(l);
    }
    // the aircraft: body, wings, tail
    const jet = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.12 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.11, 3, 8).rotateX(Math.PI / 2), skin);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.003, 0.026), skin); wing.position.z = 0.005;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.003, 0.016), skin); tail.position.z = -0.058;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.03, 0.02), new THREE.MeshStandardMaterial({ color: 0xd8a548, emissive: 0xd8a548, emissiveIntensity: 0.5 })); fin.position.set(0, 0.018, -0.058);
    jet.add(body, wing, tail, fin); jet.scale.setScalar(1.35); g.add(jet);
    animated.push((t) => {
      const u = (t * 0.05) % 1, run = smooth(0, 0.45, u), climb = smooth(0.38, 1, u);
      const along = -LEN / 2 + 0.15 + (u < 0.45 ? run * run * 1.9 : 1.9 + (u - 0.45) * 4.6), x = cx + dx * along, z = cz + dz * along;
      jet.position.set(x, lay(cx + dx * Math.min(along, LEN / 2), cz + dz * Math.min(along, LEN / 2), 0.03) + climb * 0.75, z);
      jet.rotation.set(0, Math.atan2(dx, dz), 0); jet.rotateX(-climb * (1 - climb) * 1.1 - (u > 0.4 ? 0.12 : 0));
      jet.visible = u > 0.02 && u < 0.97;
    });
  }

  const beacon = new THREE.Group(); g.add(beacon); // js/brasov/engine.js hides it at street level
  // --- home: a lit house, a column of light and a slow ring
  {
    const [x, z] = HOME, y = groundY(x, z);
    const house = new THREE.Mesh(building(5, 4, 3, 0), dress(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xf0d9ae, emissive: 0xd8a548, emissiveIntensity: 0.55 }), uniforms, { snow: 0.3, windows: true, fade: -1 }));
    house.position.set(x, y, z); house.scale.set(0.07, 0.056, 0.03); house.rotation.y = Math.PI / 2; house.castShadow = true;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.03, 1, 20, 1, true), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms,
      vertexShader: 'uniform float uDetail; varying float h; void main(){ h = position.y + .5; vec3 p = position; p.xz *= mix(1., .32, uDetail); gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }',
      fragmentShader: 'uniform float uEve, uAir; varying float h; void main(){ gl_FragColor = vec4(vec3(1.,.72,.32) * pow(1. - h, 1.8) * (1. - .7 * uAir) * mix(.38,.6,uEve), 1.); }',
    }));
    beam.position.set(x, y + 0.42, z); beam.scale.y = 0.84;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2), ringMat);
    ring.position.set(x, y + 0.02, z);
    animated.push((t) => { const k = (t * 0.22) % 1; ring.scale.setScalar(0.05 + k * 0.2); ringMat.opacity = 0.7 * (1 - k); });
    const lamp = new THREE.PointLight(0xffb45a, 0.05, 0.9, 1.6); lamp.position.set(x, y + 0.12, z + 0.05);
    sketch.add(house); beacon.add(beam, ring, lamp);
  }

  return { group: g, sketch, beacon, tick: (t) => animated.forEach((f) => f(t)) };
}

/** Falling snow in a box that travels with the camera target. */
export function buildSnowfall(uniforms, count) {
  const pos = new Float32Array(count * 3), R = rng(5);
  for (let i = 0; i < pos.length; i++) pos[i] = R();
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uBox: { value: 1 }, uMid: { value: new THREE.Vector3() } },
    transparent: true, depthWrite: false,
    vertexShader: `uniform float uT, uBox, uPx; uniform vec3 uMid; varying float a; void main(){
      vec3 p = position; float sp = .5 + fract(p.x * 91.) * .6;
      p.y = fract(p.y - uT * .035 * sp); p.x = fract(p.x + sin(uT * .25 + p.z * 40.) * .012 + uT * .006); 
      a = smoothstep(0., .12, p.y) * smoothstep(1., .8, p.y);
      vec3 w = uMid + (p - vec3(.5, .15, .5)) * uBox * vec3(1.5, .8, 1.5);
      vec4 mv = modelViewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * .0032 * sp * uBox / -mv.z, 1.2, 5.); }`,
    fragmentShader: `uniform float uSnow; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.;
      gl_FragColor = vec4(.92,.95,1., smoothstep(1., .3, d) * a * .55 * uSnow); }`,
  }));
  pts.frustumCulled = false;
  return pts;
}

export { metresAt, smooth, EX };
