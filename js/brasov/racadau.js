// Racadau at street level: the true outlines of blocks, houses, schools, shops and churches, with
// streets, car parks, parks and the forest edge painted on the ground. It is loaded when the visitor
// comes near and takes over from the simpler boxes of city.js inside BOX.
// Data: js/brasov/racadau-data.js, (c) OpenStreetMap contributors (ODbL).
// From the map: outlines, streets, areas, stops, crossings and floors where tagged. Illustrative: facades,
// roofs, colours, street trees, parked and moving cars, lamps, bays, and the shapes of the churches.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cone, drum, instanced, paint } from './dressing.js';
import { groundY, project, rng } from './relief.js';
import { createPlan } from './racadau-plan.js';
import * as D from './racadau-data.js';

export const BOX = D.BOX;
const UPWARD = 1.2;               // heights, a little more than true
const M = UPWARD / 1000;          // one metre of height in model units
const FLOOR = 2.85;
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const pause = () => new Promise((r) => setTimeout(r, 0));

function read(b64, head) {
  const b = bytes(b64), v = new DataView(b.buffer), out = [];
  for (let i = 0; i < b.length;) {
    const o = head(b, v, i); i += o.skip;
    o.pts = []; for (let k = 0; k < o.n; k++, i += 4) o.pts.push([v.getInt16(i, true) / 1e4 + 1, v.getInt16(i + 2, true) / 1e4 + 0.47]);
    out.push(o);
  }
  return out;
}
export function readData() {
  return {
    buildings: read(D.buildings, (b, v, i) => ({ kind: b[i], floors: b[i + 1] & 31, tagged: !!(b[i + 1] & 32), n: b[i + 2], skip: 3 })),
    lines: read(D.lines, (b, v, i) => ({ kind: b[i], width: b[i + 1] / 1e4, n: b[i + 2], skip: 3 })),
    areas: read(D.areas, (b, v, i) => ({ kind: b[i], n: v.getUint16(i + 1, true), skip: 3 })),
    points: read(D.points, (b, v, i) => ({ kind: b[i], n: 1, skip: 1 })),
  };
}
const bbox = (pts) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of pts) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
const area = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
const inPoly = (p, x, z) => { let h = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) h = !h; return h; };
/** The smallest rectangle around an outline: centre, length, width and direction of the long side. */
function rectangle(p) {
  let best = null;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length], a = Math.atan2(q[1] - p[i][1], q[0] - p[i][0]), c = Math.cos(a), s = Math.sin(a);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of p) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const k = (u1 - u0) * (v1 - v0);
    if (!best || k < best.k) { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; best = { k, a, l: u1 - u0, w: v1 - v0, x: u * c - v * s, z: u * s + v * c }; }
  }
  if (best.w > best.l) { [best.l, best.w] = [best.w, best.l]; best.a += Math.PI / 2; }
  return best;
}
/** Points every `step` along a line, with the direction there. */
function along(pts, step, from = 0) {
  const out = []; let left = from;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az); if (!l) continue;
    const dx = (bx - ax) / l, dz = (bz - az) / l;
    for (; left < l; left += step) out.push([ax + dx * left, az + dz * left, dx, dz]);
    left -= l;
  }
  return out;
}

const FACADE = /* glsl */ `
  float fh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float bar(float v, float a, float b, float w){ return smoothstep(a - w, a + w, v) * smoothstep(b + w, b - w, v); }
  // out: rgb tint of the wall, a = how much of this point is a lit pane
  vec4 facade(vec2 p, vec4 f, vec3 wall, out float glass){
    float kind = f.z, seed = f.w; glass = 0.;
    float bay = 3.3, fl = ${FLOOR.toFixed(2)};
    if (kind == 4.) { bay = 3.; fl = 4.5; } else if (kind == 6.) { bay = 5.; fl = 5.; } else if (kind == 2.) { bay = 2.6; fl = 3.4; } else if (kind == 3.) { bay = 4.2; fl = 9.; } else if (kind == 1.) bay = 3.6; else if (kind == 7.) { bay = 3.; fl = 3.; }
    float n = max(1., floor(f.x / bay + .35)), m = max(1., floor(f.y / fl + .3));
    vec2 q = vec2(p.x / f.x * n, p.y / f.y * m), id = floor(q), c = fract(q), w = fwidth(q) * .75 + .001;
    float aa = smoothstep(.22, .6, max(w.x, w.y));
    vec3 col = wall; float r = fh(id + floor(seed * 997.)), column = fract(id.x * .7548777 + floor(seed * 97.) * .5698403);
    float pane = 0.;
    if (f.x < 1.6 && kind != 3.) return vec4(col, 0.);
    if (kind == 0.) { // panel blocks: joints, windows, glazed and open balconies in columns, narrow stair windows
      float seam = max(bar(c.x, -.012, .012, w.x) + bar(c.x, .988, 1.012, w.x), bar(c.y, -.012, .012, w.y) + bar(c.y, .985, 1.012, w.y));
      col *= 1. - .16 * seam * (1. - aa);
      bool ground = id.y < .5, balcony = column < .42 && n > 2., stair = column > .87 && n > 3.;
      if (balcony && !ground) {
        float inn = bar(c.x, .05, .95, w.x); float par = bar(c.y, .02, .40, w.y) * inn, open = bar(c.y, .40, .93, w.y) * inn;
        vec3 front = mix(col * .84, mix(vec3(.50,.36,.26), vec3(.36,.44,.46), step(.5, seed)), .45);
        col = mix(col, front, par); float closed = step(.45, r);
        float bars = bar(fract(c.x * 4.), -.08, .08, w.x * 4.);
        col = mix(col, mix(vec3(.055,.06,.065), vec3(.13,.16,.18) + .3 * bars, closed), open); pane = open * mix(.55, .9, closed); glass = open * closed;
      } else {
        vec4 b = stair ? vec4(.36, .64, .2, .8) : ground ? vec4(.24, .76, .34, .78) : vec4(.22, .78, .30, .80);
        float frame = bar(c.x, b.x - .035, b.y + .035, w.x) * bar(c.y, b.z - .04, b.w + .04, w.y);
        pane = bar(c.x, b.x, b.y, w.x) * bar(c.y, b.z, b.w, w.y) * (1. - .8 * bar(c.x, .485, .515, w.x));
        col = mix(col, vec3(.72,.71,.68), frame * .7); col = mix(col, vec3(.075,.095,.11), pane); glass = pane;
      }
      if (ground) col = mix(col, col * vec3(.80,.79,.78), 1. - aa * .5);
    } else if (kind == 4.) { // shops: a glass front under a coloured fascia
      float top = p.y / f.y; pane = bar(c.x, .05, .95, w.x) * bar(p.y, .35, f.y * .62, .06) * step(seed, 2.);
      col = mix(col, vec3(.10,.13,.15), pane); glass = pane;
    } else if (kind == 2.) { // schools: wide bands of windows
      float frame = bar(c.x, .06, .94, w.x) * bar(c.y, .30, .84, w.y); pane = bar(c.x, .10, .90, w.x) * bar(c.y, .34, .80, w.y) * (1. - bar(c.x, .48, .52, w.x));
      col = mix(col, vec3(.78,.77,.73), frame); col = mix(col, vec3(.09,.115,.13), pane); glass = pane;
    } else if (kind == 6. || kind == 5.) { // halls: ribs and high windows
      float rib = bar(fract(p.x / 1.1), -.1, .1, fwidth(p.x) / 1.1); col *= 1. - .12 * rib * (1. - aa);
      pane = bar(c.x, .08, .92, w.x) * bar(p.y / f.y, .62, .84, fwidth(p.y / f.y)); if (kind == 5.) pane = max(pane, bar(c.x, .1, .9, w.x) * bar(p.y, .4, 3., .06));
      col = mix(col, vec3(.10,.13,.14), pane); glass = pane;
    } else if (kind == 3.) { // churches: tall narrow windows
      float d = abs(c.x - .5); float h = p.y / f.y; pane = smoothstep(.13 + w.x, .13 - w.x, d) * bar(h, .25, .72 - d * d * 6., .02);
      col = mix(col, vec3(.12,.10,.08), pane); glass = pane;
    } else if (kind == 7.) { // garages: metal doors
      float door = bar(c.x, .08, .92, w.x) * bar(p.y, .05, 2.2, .06) * step(2.2, f.x); col = mix(col, mix(vec3(.30,.34,.33), vec3(.34,.24,.19), step(.5, column)), door); r = 0.;
    } else if (kind == 9.) { r = 0.; } else { // houses and offices
      float frame = bar(c.x, .27, .73, w.x) * bar(c.y, .28, .80, w.y); pane = bar(c.x, .31, .69, w.x) * bar(c.y, .33, .76, w.y) * (1. - bar(c.x, .485, .515, w.x)) * step(.18, column);
      col = mix(col, vec3(.76,.74,.69), frame * step(.18, column)); col = mix(col, vec3(.085,.10,.115), pane); glass = pane;
    }
    float lit = kind == 4. ? .95 : kind == 3. ? .8 : kind == 2. ? step(.86, r) : kind == 6. ? step(.8, r) : step(.60, r);
    float mean = kind == 4. ? .4 : .14;
    col = mix(col, wall * .74, aa * .7);
    return vec4(col, mix(pane * lit * (.55 + .6 * fh(id.yx + seed)), mean * (kind == 7. || kind == 9. ? 0. : 1.), aa));
  }`;
const GATE = `{ float dth = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (dth >= uQuarter) discard; }`;

/** Standard material that fades in with the quarter, takes snow on its upper side and, with `walls`, wears a facade. */
function coat(mat, uniforms, { snow = 0.6, walls = false, leaf = false } = {}) {
  mat.customProgramCacheKey = () => `rac-${snow}-${walls}-${leaf}`;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    if (leaf) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTwig;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTwig = position * vec3(17., 9., 17.) + instanceMatrix[3].xyz * 400.;');
    if (walls) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aWall; attribute vec4 aFace; varying vec2 vWall; flat varying vec4 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = aWall; vFace = aFace;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uSnow, uEve, uQuarter;${leaf ? 'varying vec3 vTwig;' : ''}${walls ? `varying vec2 vWall; flat varying vec4 vFace; float gLit = 0., gGlass = 0.;${FACADE}` : ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${GATE}
        ${leaf ? `{ vec3 tw = floor(vTwig); float gap = fract(sin(dot(tw, vec3(12.99, 78.23, 37.72))) * 43758.5), fine = max(max(fwidth(vTwig.x), fwidth(vTwig.y)), fwidth(vTwig.z)); // bare crowns let the light through
          if (gap < .56 * uSnow * (1. - smoothstep(.45, 1.2, fine))) discard;
          float near = 1. - smoothstep(.05, .14, fine); // close by, only fine twigs are left of the crown
          if (near > 0.) { vec3 t2 = floor(vTwig * vec3(4.3, 1.6, 4.3) + vTwig.yzx * .9); if (fract(sin(dot(t2, vec3(39.35, 11.13, 83.16))) * 24634.63) < near * mix(.45, .72, uSnow)) discard; } }` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${walls ? 'if (vFace.x > 0.) { vec4 fc = facade(vWall, vFace, diffuseColor.rgb, gGlass); diffuseColor.rgb = fc.rgb; gLit = fc.a; }' : ''}
        ${leaf ? 'diffuseColor.rgb *= mix(vec3(.42,.66,.22), vec3(.92,.84,.76), uSnow);' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${walls ? 'roughnessFactor = mix(roughnessFactor, .28, gGlass);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float upness = inverseTransformDirection(normal, viewMatrix).y;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78,.83,.88), uSnow * ${snow.toFixed(2)} * smoothstep(.15, .75, upness));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${walls ? 'totalEmissiveRadiance += vec3(1., .60, .25) * uEve * gLit * 1.15;' : ''}`);
  };
  return mat;
}

/** Gathers triangles for one tile of the quarter. */
class Heap {
  constructor() { this.p = []; this.n = []; this.c = []; this.w = []; this.f = []; }
  tri(a, b, c, col, wall, face, n) {
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map((k) => k / l);
    }
    this.p.push(...a, ...b, ...c); this.n.push(...n, ...n, ...n); this.c.push(...col, ...col, ...col);
    if (wall) this.w.push(...wall[0], ...wall[1], ...wall[2]); else this.w.push(0, 0, 0, 0, 0, 0);
    const f = face || [0, 0, 0, 0]; this.f.push(...f, ...f, ...f);
  }
  /** a and b on the ground line as [x, z], seen from outside with a on the right. */
  wall(a, b, y0, y1, base, col, face) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1000; if (l < 0.05) return;
    const h = (y1 - base) / M, lo = (y0 - base) / M, n = [(b[1] - a[1]) / l * 1000, 0, -(b[0] - a[0]) / l * 1000];
    const A = [a[0], y0, a[1]], B = [b[0], y0, b[1]], C = [b[0], y1, b[1]], E = [a[0], y1, a[1]], f = face && [l, h, face[0], face[1]];
    this.tri(B, A, E, col, f && [[0, lo], [l, lo], [l, h]], f, n); this.tri(B, E, C, col, f && [[0, lo], [l, h], [0, h]], f, n);
  }
  flat(ring, y, col) {
    const v = ring.map(([x, z]) => new THREE.Vector2(x, -z));
    for (const t of THREE.ShapeUtils.triangulateShape(v, [])) {
      let [a, b, c] = t.map((i) => [ring[i][0], y, ring[i][1]]);
      if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) [b, c] = [c, b];
      this.tri(a, b, c, col, null, null, [0, 1, 0]);
    }
  }
  up(a, b, c, col) { // a roof plane, always turned to the sky
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (ny < 0) this.tri(a, c, b, col); else this.tri(a, b, c, col);
  }
  block(x, z, y, l, w, h, a, col) {
    const c = Math.cos(a), s = Math.sin(a), r = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([u, v]) => [x + (u * l * c - v * w * s) / 2, z + (u * l * s + v * w * c) / 2]);
    if (area(r) < 0) r.reverse();
    r.forEach((p, i) => this.wall(p, r[(i + 1) % 4], y, y + h, y, col)); this.flat(r, y + h, col);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), set = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    set('position', this.p, 3); set('normal', this.n, 3); set('color', this.c, 3); set('aWall', this.w, 2); set('aFace', this.f, 4);
    return g;
  }
}

export async function buildRacadau({ low, uniforms, home, shops = [] }) {
  const R = rng(83), group = new THREE.Group(), data = readData();
  const { buildings, lines, areas, points } = data;
  const HOME = project(home.lat, home.lon);
  for (const list of [buildings, lines, areas]) for (const o of list) o.box = bbox(o.pts);

  // --- how high the roofs are, on a raster of 2.5 m: the camera asks it, and nothing grows inside a house
  const CELL = 0.0025, NX = Math.ceil((BOX.e - BOX.w) / CELL), NZ = Math.ceil((BOX.s - BOX.n) / CELL), roof = new Float32Array(NX * NZ), busy = new Uint8Array(NX * NZ);
  const cell = (x, z) => { const i = Math.floor((x - BOX.w) / CELL), j = Math.floor((z - BOX.n) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
  const mark = (x, z, r, v) => { for (let a = -r; a <= r; a += CELL) for (let b = -r; b <= r; b += CELL) { const k = cell(x + a, z + b); if (k >= 0) busy[k] |= v; } };

  // --- buildings, gathered in tiles of about 540 m
  const TILE = 0.54, tiles = new Map(), tile = (x, z) => { const k = `${Math.floor((x - BOX.w) / TILE)},${Math.floor((z - BOX.n) / TILE)}`; if (!tiles.has(k)) tiles.set(k, new Heap()); return tiles.get(k); };
  const panel = [[.60, .57, .50], [.66, .63, .57], [.58, .575, .55], [.63, .55, .45], [.55, .585, .58], [.68, .60, .47], [.62, .50, .43]];
  const plaster = [[.74, .62, .43], [.74, .69, .58], [.66, .54, .41], [.70, .56, .49], [.57, .62, .53], [.76, .72, .64], [.70, .45, .34]];
  const domes = [], balconies = [];
  let homeRing = null, homeTop = 0;
  buildings.forEach((b, index) => {
    const ring = b.pts; if (area(ring) < 0) ring.reverse();
    const rect = rectangle(ring), size = Math.abs(area(ring)) * 1e6, fill = size / (rect.l * rect.w * 1e6), seed = R(), heap = tile(rect.x, rect.z);
    let lo = 1e9, sum = 0; for (const [x, z] of ring) { const y = groundY(x, z); lo = Math.min(lo, y); sum += y; }
    const base = sum / ring.length, k = b.kind;
    const isHome = inPoly(ring, ...HOME);
    let h = b.floors * FLOOR + (k === 0 ? 0.9 : 0.4); if (k === 4) h = b.floors > 1 ? 11 : 6.2; if (k === 5) h = 8.5; if (k === 6) h = b.floors * 3.6 + 0.6; if (k === 7) h = 2.7; if (k === 2) h = b.floors * 3.4 + 0.6; if (k === 3) h = size > 650 ? 11 : 7.5; if (k === 9) h = 5.2;
    const top = base + h * M, shade = 0.9 + R() * 0.2;
    let col = k === 0 ? panel[(R() * panel.length) | 0] : k === 1 ? plaster[(R() * plaster.length) | 0] : k === 2 ? [.72, .62, .42] : k === 3 ? [.80, .77, .69] : k === 4 ? [.62, .63, .63] : k === 5 ? [.52, .57, .60] : k === 6 ? [.50, .51, .50] : k === 7 ? [.47, .46, .44] : k === 9 ? [.70, .70, .68] : [.60, .60, .57];
    col = isHome ? [1.1, .76, .38] : col.map((v) => v * shade);
    if (k === 9) { // a canopy on posts
      for (const u of [-0.34, 0.34]) heap.block(rect.x + Math.cos(rect.a) * rect.l * u, rect.z + Math.sin(rect.a) * rect.l * u, lo, 0.0006, 0.0006, top - lo - 0.8 * M, 0, col);
      ring.forEach((p, i) => heap.wall(p, ring[(i + 1) % ring.length], top - 0.9 * M, top, base, [.62, .10, .09])); heap.flat(ring, top, col); heap.flat(ring, top - 0.88 * M, col);
    } else ring.forEach((p, i) => heap.wall(p, ring[(i + 1) % ring.length], lo - 0.001, top, base, col, [k, seed]));
    // roofs
    const cx = rect.x, cz = rect.z; let peak = top;
    if (k === 1 || k === 3 || (k === 2 && size < 420)) {
      const pitch = k === 3 ? 0.42 : 0.36, up = Math.min(0.0062, rect.w * pitch) * UPWARD, tint = R(), s = 0.8 + R() * 0.4;
      const rc = k === 3 ? [.21, .235, .25] : tint < 0.68 ? [.50 * s, .15 * s, .075 * s] : tint < 0.85 ? [.30 * s, .20 * s, .15 * s] : [.27 * s, .28 * s, .29 * s];
      peak = top + up;
      if (fill > 0.8) {
        const ca = Math.cos(rect.a), sa = Math.sin(rect.a), eave = 0.0005, L = rect.l / 2 + eave, Wd = rect.w / 2 + eave, hip = R() < 0.55 ? Math.min(L, Wd) * 0.9 : 0.0001;
        const P = (u, v, y) => [cx + u * ca - v * sa, y, cz + u * sa + v * ca], y0 = top - 0.15 * M;
        const a = P(-L, Wd, y0), c = P(L, Wd, y0), d = P(L, -Wd, y0), e = P(-L, -Wd, y0), r1 = P(-L + hip, 0, peak), r2 = P(L - hip, 0, peak);
        heap.up(a, c, r2, rc); heap.up(a, r2, r1, rc); heap.up(d, e, r1, rc); heap.up(d, r1, r2, rc);
        if (hip > 0.001) { heap.up(c, d, r2, rc); heap.up(e, a, r1, rc); } else { heap.tri(c, d, r2, col); heap.tri(d, c, r2, col); heap.tri(e, a, r1, col); heap.tri(a, e, r1, col); }
      } else { // an odd outline: slopes drawn in towards the middle
        const mx = ring.reduce((s2, p) => s2 + p[0], 0) / ring.length, mz = ring.reduce((s2, p) => s2 + p[1], 0) / ring.length, inner = ring.map(([x, z]) => [x + (mx - x) * 0.42, z + (mz - z) * 0.42]);
        peak = top + up * 0.75;
        ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = inner[i], c = inner[(i + 1) % ring.length]; heap.up([p[0], top, p[1]], [q[0], top, q[1]], [c[0], peak, c[1]], rc); heap.up([p[0], top, p[1]], [c[0], peak, c[1]], [a[0], peak, a[1]], rc); });
        heap.flat(inner, peak, rc);
      }
      if (k === 1 && size > 80) { const u = (R() - 0.5) * rect.l * 0.5; heap.block(cx + Math.cos(rect.a) * u, cz + Math.sin(rect.a) * u, top + up * 0.4, 0.0009, 0.0007, up * 0.85 + 0.0008, rect.a, [.40, .26, .2]); }
    } else if (k !== 9) {
      const deck = k === 0 ? [.34, .34, .33] : k === 6 || k === 5 ? [.42, .44, .45] : [.40, .40, .39], rim = 0.55 * M;
      heap.flat(ring, top - rim, deck);
      if (k !== 7) for (let i = 0; i < ring.length; i++) { // the inner side of the parapet
        const p = ring[i], q = ring[(i + 1) % ring.length]; heap.wall(q, p, top - rim, top, top - rim, isHome ? [1, .72, .3] : col.map((v) => v * 0.8));
      }
      if (k === 4) ring.forEach((p, i) => { // fascia
        const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(q[1] - p[1]) / l * 0.0003, -(q[0] - p[0]) / l * 0.0003], c = shops.find((s) => inPoly(ring, s.x, s.z))?.colour || [.45, .47, .5];
        heap.wall([p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], top - 1.5 * M, top + 0.35 * M, base, c);
      });
      if (k === 0 && b.floors > 3) for (let i = 0; i < Math.max(1, Math.round(size / 420)); i++) { // stair heads
        const [x, z] = ring[(i * 5 + 1) % ring.length], u = [x + (cx - x) * 0.5, z + (cz - z) * 0.5];
        if (inPoly(ring, u[0], u[1]) && inPoly(ring, u[0] + 0.003, u[1]) && inPoly(ring, u[0] - 0.003, u[1])) heap.block(u[0], u[1], top - rim, 0.005, 0.0035, 2.6 * M, rect.a, col.map((v) => v * 0.92));
      }
      // real depth for some balconies, close to the eye only
      if (k === 0 && !low && b.floors > 2) ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) * 1000; if (l < 7) return;
        const n = Math.max(1, Math.floor(l / 3.3 + 0.35)), nx = (q[1] - p[1]) / l * 1000, nz = -(q[0] - p[0]) / l * 1000, m = Math.max(1, Math.floor(h / FLOOR + 0.3)), sd = Math.floor(seed * 97);
        for (let u = 0; u < n && n > 2; u++) {
          const hash = (u * 0.7548777 + sd * 0.5698403) % 1; // the same columns as in the shader, counted from the far end
          if (hash >= 0.42) continue;
          const t = 1 - (u + 0.5) / n, x = p[0] + (q[0] - p[0]) * t + nx * 0.0006, z = p[1] + (q[1] - p[1]) * t + nz * 0.0006;
          for (let f = 1; f < m; f++) balconies.push({ x, y: base + (h / m) * f * M, z, r: -Math.atan2(q[1] - p[1], q[0] - p[0]), w: 0.003, h: 1.12 * M, d: 0.0012, c: col.map((v) => v * 0.86) });
        }
      });
    }
    if (k === 3) { domes.push({ rect, top: peak, size, ring }); peak += 16 * M; }
    if (isHome) { homeRing = ring; homeTop = top; }
    // the raster
    for (let x = b.box[0] - CELL; x <= b.box[2] + CELL; x += CELL) for (let z = b.box[1] - CELL; z <= b.box[3] + CELL; z += CELL) if (inPoly(ring, x, z)) { const c = cell(x, z); if (c >= 0) { roof[c] = Math.max(roof[c], peak); busy[c] |= 1; } }
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; for (const [x, z] of along([p, q], CELL)) { const c = cell(x, z); if (c >= 0) { roof[c] = Math.max(roof[c], peak); busy[c] |= 1; } } });
  });
  await pause();
  const wallMat = coat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), uniforms, { snow: 0.62, walls: true });
  for (const heap of tiles.values()) { const m = new THREE.Mesh(heap.geometry(), wallMat); m.castShadow = m.receiveShadow = true; group.add(m); }
  const solidMat = coat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), uniforms, { snow: 0.3 });
  const plainMat = coat(new THREE.MeshStandardMaterial({ roughness: 0.8 }), uniforms, { snow: 0.35 });

  // --- churches: a drum and a dome with a cross, towers on the larger one
  const goldy = [.80, .56, .20], cross = (x, y, z, s = 1) => [box(0.22 * s, 2.6 * s, 0.22 * s, x, y, z, goldy), box(1.5 * s, 0.22 * s, 0.22 * s, x, y + 1.6 * s, z, goldy)];
  const dome = (r, x, y, z, c) => paint(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1).translate(x, y, z), c);
  for (const d of domes) {
    if (d.size < 120) continue;
    const big = d.size > 650, roofC = [.20, .24, .25], w = [.80, .77, .69], parts = [];
    if (big) {
      parts.push(drum(5, 7, 2, -3, 0, w), dome(5.6, 2, 4, 0, roofC), ...cross(2, 10.2, 0, 1.3));
      for (const z of [-7, 7]) parts.push(box(5, 12, 5, -14, -6, z, w), drum(1.9, 3.4, -14, 6, z, w), dome(2.5, -14, 9.4, z, roofC), ...cross(-14, 12, z));
    } else parts.push(drum(2.6, 5, 1, -2, 0, w), dome(3, 1, 3, 0, roofC), ...cross(1, 6.2, 0), drum(1.5, 5, -9, -2, 0, w), cone(2, 3, -9, 3, 0, roofC, 8), ...cross(-9, 6, 0, 0.8));
    const g = mergeGeometries(parts.map((p) => { p.computeVertexNormals(); p.deleteAttribute('uv'); return p; })), m = new THREE.Mesh(g, solidMat);
    m.position.set(d.rect.x, d.top - 0.5 * M, d.rect.z); m.scale.set(0.001, M, 0.001); m.rotation.y = -d.rect.a; m.castShadow = m.receiveShadow = true; group.add(m);
  }

  // --- streets on the raster, lamps and light pools
  const lamps = [], posts = [], road = lines.filter((l) => l.kind < 10);
  for (const l of road) for (const [x, z] of along(l.pts, CELL)) mark(x, z, l.width / 2 + (l.kind < 3 ? 0.0012 : 0), 2);
  for (const a of areas) if ([5, 6, 7, 8, 9].includes(a.kind)) for (let x = a.box[0]; x < a.box[2]; x += CELL) for (let z = a.box[1]; z < a.box[3]; z += CELL) if (inPoly(a.pts, x, z)) { const c = cell(x, z); if (c >= 0) busy[c] |= a.kind === 8 ? 8 : 4; }
  const free = (x, z, v = 255) => { const c = cell(x, z); return c >= 0 && !(busy[c] & v); };
  for (const l of road) {
    if (l.kind > 3 && l.kind !== 6) continue;
    const foot = l.kind === 6; if (foot && (l.pts.length < 2 || R() < 0.45)) continue;
    along(l.pts, foot ? 0.03 : 0.028, 0.01).forEach(([x, z, dx, dz], i) => {
      const side = foot ? 1 : i % 2 ? 1 : -1, o = l.width / 2 + 0.0011, px = x - dz * o * side, pz = z + dx * o * side;
      if (free(px, pz, 1) && !(low && i % 2)) lamps.push([px, pz, foot ? 0.7 : 1, dz * side, -dx * side, foot]);
    });
  }
  for (const [x, z, , nx, nz, foot] of lamps) {
    const y = groundY(x, z), h = foot ? 4.2 : 7.4;
    posts.push({ x, y, z, w: 0.00016, d: 0.00016, h: h * M, c: [.16, .17, .17] }, { x: x + nx * (foot ? 0 : 0.0006), y: y + h * M, z: z + nz * (foot ? 0 : 0.0006), r: -Math.atan2(nz, nx), w: foot ? 0.0005 : 0.0015, d: 0.0004, h: 0.22 * M, c: [.25, .24, .22] });
  }
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), near = new THREE.Group(); // `near`: small things, drawn only close by
  group.add(near);
  const small = (geo, mat, items, shadow = true) => {
    const cells = new Map(); for (const it of items) { const k = `${Math.floor(it.x / 0.4)},${Math.floor(it.z / 0.4)}`; (cells.get(k) || cells.set(k, []).get(k)).push(it); }
    return [...cells.values()].map((list) => { const m = instanced(geo, mat, list); m.castShadow = shadow; return m; });
  };
  near.add(...small(unit, plainMat, posts, false));
  if (balconies.length) near.add(...small(unit, plainMat, balconies));
  await pause();

  // --- cars: in the bays of the car parks and along the kerbs; a few drive, and a trolleybus on the boulevard
  const paintwork = [[.62, .63, .64], [.10, .11, .12], [.30, .31, .33], [.55, .10, .08], [.10, .19, .34], [.68, .67, .62], [.20, .27, .24]], cars = [], bays = [];
  const carGeo = mergeGeometries([box(4.3, 0.75, 1.75, 0, 0.35, 0, [1, 1, 1]), box(2.3, 0.62, 1.55, -0.15, 1.1, 0, [.16, .18, .2]), box(4.1, 0.35, 1.6, 0, 0.05, 0, [.08, .08, .08])].map((g) => { g.computeVertexNormals(); return g; }));
  const put = (x, z, a, c) => cars.push({ x, y: groundY(x, z) + 0.0001, z, r: -a, w: 0.001, h: M, d: 0.001, c: c || paintwork[(R() * paintwork.length) | 0] });
  for (const a of areas) if (a.kind === 7) {
    const r = rectangle(a.pts), ca = Math.cos(r.a), sa = Math.sin(r.a), rows = r.w > 0.0145 ? [-1, 1] : r.w > 0.009 ? [1] : [0], deep = r.w < 0.004;
    for (const row of rows) {
      const step = deep ? 0.0058 : 0.0026, v = row * (r.w / 2 - 0.0026);
      for (let u = -r.l / 2 + step / 2; u < r.l / 2; u += step) {
        const x = r.x + u * ca - v * sa, z = r.z + u * sa + v * ca; if (!inPoly(a.pts, x, z)) continue;
        bays.push([x, z, r.a, deep]); if (R() < (low ? 0.35 : 0.58) && free(x, z, 1)) put(x, z, deep ? r.a : r.a + Math.PI / 2);
      }
    }
  }
  for (const l of road) if (l.kind === 2) along(l.pts, 0.0062, 0.012).forEach(([x, z, dx, dz], i, all) => {
    if (i < 1 || i > all.length - 3 || R() > (low ? 0.16 : 0.34)) return;
    const o = l.width / 2 - 0.0009; put(x - dz * o, z + dx * o, Math.atan2(dz, dx));
  });
  const carMat = coat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15 }), uniforms, { snow: 0.7 });
  near.add(...small(carGeo, carMat, cars));
  const main = lines.filter((l) => l.kind === 0).sort((a, b) => b.pts.length - a.pts.length), routes = [...main, ...lines.filter((l) => l.kind === 1)].map((l) => along(l.pts, 0.004)).filter((p) => p.length > 40).slice(0, 4);
  const busGeo = mergeGeometries([box(12, 2.5, 2.5, 0, 0.4, 0, [.86, .86, .84]), box(12.05, 0.8, 2.56, 0, 0.6, 0, [.12, .28, .52]), box(11.4, 0.9, 2.58, 0, 1.7, 0, [.10, .13, .15]), box(2.4, 0.4, 1.6, 1, 2.9, 0, [.5, .5, .5])].map((g) => { g.computeVertexNormals(); return g; }));
  const moving = [];
  routes.forEach((path, i) => { for (let n = 0; n < (i ? 1 : 3); n++) for (const way of [1, -1]) { const bus = !i && !n && way > 0, m = new THREE.Mesh(bus ? busGeo : carGeo.clone(), carMat); if (!bus) { const c = m.geometry.attributes.color, p = paintwork[(i * 3 + n * 2 + (way > 0 ? 1 : 0)) % paintwork.length]; for (let q = 0; q < c.count; q++) if (c.getX(q) > 0.9) c.setXYZ(q, ...p); } m.scale.set(0.001, M, 0.001); m.castShadow = true; near.add(m); moving.push({ m, path, way, at: (n / 3 + (way > 0 ? 0 : 0.17)) % 1, v: (bus ? 0.008 : 0.011) * (0.9 + 0.2 * R()) }); } });
  const tick = (t) => { for (const c of moving) { const n = c.path.length - 1, f = ((c.at + (t * c.v) / (n * 0.004)) % 1) * n, u = c.way > 0 ? f : n - f, i = Math.min(n - 1, Math.floor(u)), k = u - i, a = c.path[i], b = c.path[i + 1], s = c.way * 0.0017, x = a[0] + (b[0] - a[0]) * k - a[3] * s, z = a[1] + (b[1] - a[1]) * k + a[2] * s; c.m.position.set(x, groundY(x, z) + 0.0001, z); c.m.rotation.y = -Math.atan2(a[3] * c.way, a[2] * c.way); } };
  tick(0);

  // --- bus shelters and playgrounds
  const roadNear = (x, z) => { let d = 1e9, best = [1, 0, x, z]; for (const l of road) if (l.kind < 3) for (const [a, b, dx, dz] of l.steps || (l.steps = along(l.pts, 0.006))) { const q = Math.hypot(a - x, b - z); if (q < d) { d = q; best = [dx, dz, a, b]; } } return best; };
  const bits = [], bit = (x, z, a, u, v, y, w, h, d, c) => bits.push({ x: x + (u * Math.cos(a) - v * Math.sin(a)) / 1000, y: groundY(x, z) + y * M, z: z + (u * Math.sin(a) + v * Math.cos(a)) / 1000, r: -a, w: w / 1000, h: h * M, d: d / 1000, c });
  for (const p of points) if (p.kind === 0) { const [x, z] = p.pts[0], [dx, dz, rx, rz] = roadNear(x, z), away = Math.sign((x - rx) * -dz + (z - rz) * dx) || 1, a = Math.atan2(dz, dx); bit(x, z, a, 0, 0.9 * away, 0, 4, 2.3, 0.08, [.30, .40, .42]); bit(x, z, a, 0, 0.2 * away, 2.3, 4.3, 0.14, 1.8, [.16, .30, .50]); bit(x, z, a, 3, -0.2, 0, 0.1, 3, 0.1, [.2, .2, .2]); bit(x, z, a, 3, -0.2, 2.4, 0.7, 0.7, 0.12, [.80, .55, .15]); }
  for (const p of points) if (p.kind === 2) { const [x, z] = p.pts[0]; bit(x, z, R() * 3, 0, 0, 0, 1.6, 0.5, 0.5, [.40, .27, .16]); }
  for (const a of areas) if (a.kind === 5) { const r = rectangle(a.pts), bright = [[.62, .16, .10], [.72, .50, .12], [.14, .30, .48], [.18, .38, .24]]; for (let i = 0; i < Math.min(9, 2 + r.l * r.w * 9000); i++) { const x = r.x + (R() - 0.5) * r.l * 0.75, z = r.z + (R() - 0.5) * r.w * 0.75, t = R() * 3, c = bright[i % 4]; if (!inPoly(a.pts, x, z)) continue; if (i % 3 === 0) { bit(x, z, t, 0, 0, 0, 1.6, 2, 1.6, c); bit(x, z, t, 0, 0, 2, 2, 0.5, 2, bright[(i + 1) % 4]); bit(x, z, t, 2, 0, 0, 2.6, 0.9, 0.6, bright[(i + 2) % 4]); } else if (i % 3 === 1) { bit(x, z, t, -1.6, 0, 0, 0.15, 2.3, 1.4, c); bit(x, z, t, 1.6, 0, 0, 0.15, 2.3, 1.4, c); bit(x, z, t, 0, 0, 2.2, 3.4, 0.15, 0.15, c); } else bit(x, z, t, 0, 0, 0.3, 2.6, 0.2, 0.4, c); } }
  near.add(...small(unit, plainMat, bits));
  await pause();

  // --- trees: a wood that ends where the map says, rows along the streets, groups in the parks
  const wood = areas.filter((a) => a.kind === 0), S = 512, mask = document.createElement('canvas'); mask.width = mask.height = S;
  const kx = S / (BOX.e - BOX.w), kz = S / (BOX.s - BOX.n), mc = mask.getContext('2d', { willReadFrequently: true });
  mc.fillStyle = '#fff'; for (const a of wood) { mc.beginPath(); a.pts.forEach(([x, z], i) => mc[i ? 'lineTo' : 'moveTo']((x - BOX.w) * kx, (z - BOX.n) * kz)); mc.fill(); }
  const sharp = mc.getImageData(0, 0, S, S).data, tiny = document.createElement('canvas'); tiny.width = tiny.height = 32; const tc = tiny.getContext('2d'); tc.imageSmoothingQuality = 'high'; tc.drawImage(mask, 0, 0, 32, 32);
  const wide = document.createElement('canvas'); wide.width = wide.height = S; const wc = wide.getContext('2d'); wc.imageSmoothingQuality = 'high'; wc.drawImage(tiny, 0, 0, S, S); const soft = wc.getImageData(0, 0, S, S).data;
  const pick = (d, x, z) => { const i = Math.floor((x - BOX.w) * kx), j = Math.floor((z - BOX.n) * kz); return i < 0 || j < 0 || i >= S || j >= S ? 0 : d[(j * S + i) * 4 + 3] / 255; };
  const inWood = (x, z) => pick(sharp, x, z) > 0.5;
  const firs = [], crowns = [], trunks = [];
  const leafy = (x, z, k, t, woodland) => { const y = groundY(x, z), h = 0.0085 * k * UPWARD; trunks.push({ x, y: y - 0.0003, z, w: 0.0004 * k, d: 0.0004 * k, h: h * 0.85, c: [.12, .095, .075] }); crowns.push({ x, y: y + h * 0.72, z, r: R() * 6, wood: woodland, w: 0.0036 * k, d: 0.0036 * k, h: 0.0040 * k * UPWARD, c: (woodland ? [.18, .16, .125] : [.24, .205, .16]).map((v) => v * t) }); };
  const fir = (x, z, k, t) => firs.push({ x, y: groundY(x, z) - 0.0006, z, r: R() * 6, w: 0.0039 * k, d: 0.0039 * k, h: 0.019 * k * UPWARD, c: [.040 * t, .105 * t, .078 * t] });
  const want = low ? 4200 : 19000;
  for (let i = 0, n = 0; i < want * 12 && n < want; i++) {
    const x = BOX.w + R() * (BOX.e - BOX.w), z = BOX.n + R() * (BOX.s - BOX.n);
    if (!inWood(x, z) || !free(x, z)) continue;
    if (R() < (pick(soft, x, z) - 0.62) * 2.1) continue; // thinner out of sight, dense at the edge
    const k = (0.75 + R() * 0.6) * (low ? 1.5 : 1.08), t = 0.7 + R() * 0.5; n++;
    if (R() < 0.36) leafy(x, z, k * 1.45, t, true); else fir(x, z, k, t);
  }
  const lone = (x, z, r = 0.0025) => free(x, z) && free(x + r, z) && free(x - r, z) && free(x, z + r) && free(x, z - r) && !inWood(x, z);
  for (const p of points) if (p.kind === 3) leafy(...p.pts[0], 1, 1);
  for (const l of road) if (l.kind < 3 || l.kind === 6) for (const side of [-1, 1]) along(l.pts, l.kind === 6 ? 0.013 : 0.0095, 0.004).forEach(([x, z, dx, dz]) => {
    if (R() > (l.kind === 6 ? 0.42 : 0.62) * (low ? 0.5 : 1)) return;
    const o = l.width / 2 + (l.kind === 6 ? 0.0028 : 0.0042) + R() * 0.0012, px = x - dz * o * side, pz = z + dx * o * side;
    if (lone(px, pz)) { leafy(px, pz, 0.72 + R() * 0.4, 0.8 + R() * 0.4); mark(px, pz, 0.003, 16); }
  });
  for (const a of areas) if ([1, 2, 3, 4, 10, 12].includes(a.kind)) {
    const w = a.box[2] - a.box[0], d = a.box[3] - a.box[1], n = Math.min(500, w * d * (a.kind === 2 ? 5200 : 2600)) * (low ? 0.5 : 1);
    for (let i = 0; i < n; i++) { const x = a.box[0] + R() * w, z = a.box[1] + R() * d; if (!inPoly(a.pts, x, z) || !lone(x, z)) continue; if (R() < 0.24) fir(x, z, 0.5 + R() * 0.35, 1); else leafy(x, z, 0.75 + R() * 0.5, 0.8 + R() * 0.4); mark(x, z, 0.0035, 16); }
  }
  for (let i = 0; i < (low ? 1800 : 6000); i++) { // gardens and the greens between the blocks
    const x = BOX.w + R() * (BOX.e - BOX.w), z = BOX.n + R() * (BOX.s - BOX.n); if (!lone(x, z, 0.0035)) continue;
    leafy(x, z, 0.55 + R() * 0.5, 0.75 + R() * 0.45); mark(x, z, 0.004, 16);
  }
  await pause();
  const lump = (x, y, z, r) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z);
  const leafMat = coat(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), uniforms, { snow: 0.34, leaf: true }), firMat = coat(new THREE.MeshLambertMaterial(), uniforms, { snow: 0.46 });
  const tier = (y, r, h) => new THREE.ConeGeometry(r, h, 6, 1, true).translate(0, y + h / 2, 0), firGeo = mergeGeometries(low ? [tier(0.08, 1, 0.92)] : [tier(0.08, 1, 0.5), tier(0.34, 0.76, 0.42), tier(0.6, 0.48, 0.4)]);
  const rough = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.17 * Math.sin(x * 9.1 + y * 5.3) * Math.cos(z * 8.7 - y * 6.1); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
  const crownGeo = rough(low ? lump(0, 0, 0, 1) : mergeGeometries([lump(0, 0.25, 0, 0.74), lump(0.5, -0.12, 0.22, 0.56), lump(-0.42, -0.1, -0.34, 0.58)])), woodGeo = rough(new THREE.IcosahedronGeometry(1, low ? 0 : 1));
  for (const m of [...small(firGeo, firMat, firs), ...small(crownGeo, leafMat, crowns.filter((c) => !c.wood)), ...small(woodGeo, leafMat, crowns.filter((c) => c.wood))]) { m.receiveShadow = false; group.add(m); }
  near.add(...small(new THREE.CylinderGeometry(0.6, 1, 1, 5, 1, true).translate(0, 0.5, 0), plainMat, trunks, false));

  // --- lamp light: points in the air, pools on the ground
  {
    const pos = new Float32Array(lamps.length * 3), size = new Float32Array(lamps.length);
    lamps.forEach(([x, z, s, nx, nz, foot], i) => { pos.set([x + nx * 0.0012, groundY(x, z) + (foot ? 4.3 : 7.2) * M, z + nz * 0.0012], i * 3); size[i] = s; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    group.add(new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aSize; uniform float uPx, uFogD; varying float a; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
        float s = aSize * uPx * .0085 / -mv.z; a = min(1., .2 + s * .08) * exp(-uFogD * uFogD * mv.z * mv.z); gl_PointSize = clamp(s, 1.5, 46.); }`,
      fragmentShader: `uniform float uEve, uQuarter; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2., k = pow(max(0., 1. - d), 3.) + .8 * smoothstep(.22, .1, d);
        gl_FragColor = vec4(vec3(1., .66, .32) * k * uEve * uQuarter * a * .8, 1.); }`,
    })));
  }
  await pause();
  const plan = createPlan({ data, bays, lamps, uniforms, low, box: BOX, home: homeRing });
  await pause();

  const topAt = (x, z) => { const c = cell(x, z); return c < 0 ? 0 : roof[c]; };
  return {
    group, plan, topAt, tick, homeTop, homeRing,
    set(v, dist) { group.visible = v > 0.004; near.visible = dist < 0.85; },
    counts: { buildings: buildings.length, floorsTagged: buildings.filter((b) => b.tagged).length, streets: road.length, trees: firs.length + crowns.length, cars: cars.length, lamps: lamps.length },
    dispose() { plan.dispose(); },
  };
}
