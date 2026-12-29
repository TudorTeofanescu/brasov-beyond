// Collects parametric pieces and merges them per room and material, so the
// whole flat stays at a low draw-call count while nodes keep contract names.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from './random.js';

const rnd = seeded(77);

/* ---------- geometry helpers: UVs are written in metres ---------- */

// grain: axis the texture's u runs along ('x' | 'y' | 'z'), default the longest.
function metreUVs(geo, w, h, d, grain) {
  const axis = grain ? 'xyz'.indexOf(grain) : (w >= h && w >= d ? 0 : h >= d ? 1 : 2);
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  const ou = rnd() * 3;
  const ov = rnd() * 3;
  const pt = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const face = a[0] >= a[1] && a[0] >= a[2] ? 0 : a[1] >= a[2] ? 1 : 2;
    pt[0] = p.getX(i); pt[1] = p.getY(i); pt[2] = p.getZ(i);
    const others = [0, 1, 2].filter((k) => k !== face);
    const u = others.includes(axis) ? axis : others[0];
    const v = others.find((k) => k !== u);
    uv[i * 2] = pt[u] + ou;
    uv[i * 2 + 1] = pt[v] + ov;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

export function box(w, h, d, grain) {
  return metreUVs(new THREE.BoxGeometry(w, h, d), w, h, d, grain);
}

/** Rounded box; `puff` swells the faces so it reads as a cushion. */
export function soft(w, h, d, r = 0.04, puff = 0, seg = 3) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(1, 1, 1, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const size = [w, h, d];
  const half = size.map((s) => s / 2 - r);
  const N = seg * 2 + 1;
  const border = new Map();
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    const inner = [];
    const dir = [];
    for (let k = 0; k < 3; k++) {
      const s = Math.round((v[k] + 0.5) * N); // 0..N
      const low = s <= seg;
      inner[k] = low ? -half[k] : half[k];
      const t = low ? s / seg - 1 : (s - seg - 1) / seg; // -1..0 / 0..1
      dir[k] = Math.tan((t * Math.PI) / 4);
    }
    const l = Math.hypot(...dir) || 1;
    const nn = dir.map((q) => q / l);
    const out = [0, 1, 2].map((k) => inner[k] + nn[k] * r);
    if (nn.filter((q) => Math.abs(q) > Math.max(...nn.map(Math.abs)) - 1e-4).length > 1) border.set(i, nn);
    if (puff) {
      const m = Math.max(...nn.map(Math.abs));
      const f = nn.findIndex((q) => Math.abs(q) === m);
      const o = [0, 1, 2].filter((k) => k !== f);
      const e = o.reduce((a, k) => a * Math.cos((out[k] / size[k]) * Math.PI), 1);
      if (size[f] === Math.min(...size)) out[f] += Math.sign(nn[f]) * puff * Math.max(0, e);
    }
    p.setXYZ(i, ...out);
    n.setXYZ(i, ...nn);
  }
  if (puff) {
    g.computeVertexNormals();
    // Face borders share a position but not a vertex: keep them seamless.
    for (const [i, nn] of border) n.setXYZ(i, ...nn);
  }
  return metreUVs(g, w, h, d);
}

/** Pillow: thick middle, pinched seams. */
export function pillow(w, h, t) {
  const g = new THREE.SphereGeometry(1, 20, 12);
  const p = g.attributes.position;
  const sq = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, sq(x, 0.42) * w / 2, sq(y, 0.42) * h / 2, sq(z, 1.0) * t / 2);
  }
  g.computeVertexNormals();
  return metreUVs(g, w, h, t);
}

export function cyl(rTop, rBottom, h, seg = 20, open = false) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, open);
  const uv = g.attributes.uv;
  const c = Math.PI * 2 * Math.max(rTop, rBottom);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * h, uv.getX(i) * c);
  return g;
}

export const ball = (r, seg = 16) => new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7));
export const ring = (r, tube, seg = 40) => new THREE.TorusGeometry(r, tube, 8, seg);
export const turned = (points, seg = 24) =>
  new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);
export function tube(points, r, seg = 24) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, 7);
}

/** A flat card with 0..1 UVs facing +z (prints, light pools). */
export const card = (w, h) => new THREE.PlaneGeometry(w, h);

/** Hanging curtain, w wide along x, folds in z, hangs from 0 down to -h. */
export function drape(w, h, folds, depth = 0.05) {
  const nx = folds * 8;
  const g = new THREE.PlaneGeometry(w, h, nx, 3);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const flare = 0.75 + (1 - v) * 0.35;
    p.setZ(i, Math.sin(u * folds * Math.PI * 2) * depth * flare + Math.sin(u * folds * 2.7 + 1) * depth * 0.2);
    p.setY(i, p.getY(i) - h / 2);
    uv.setXY(i, u * w * 2, v * h);
  }
  g.computeVertexNormals();
  return g;
}

/* ---------- builder ---------- */

export class Builder {
  constructor(mats, family) {
    this.mats = mats;
    this.family = family;
    this.buckets = new Map();
    this.matrix = new THREE.Matrix4();
    this.room = 'living';
    this.prefix = 'Furn';
    this.node = '';
    this.obstacles = [];
    this.current = null;
    this.triangles = 0;
  }

  scope({ room = this.room, prefix = this.prefix, node = '' }, fn) {
    const keep = [this.room, this.prefix, this.node];
    [this.room, this.prefix, this.node] = [room, prefix, node];
    fn();
    [this.room, this.prefix, this.node] = keep;
  }

  /** Raw geometry, positioned by its own origin. */
  put(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (!this.mats[mat]) throw new Error(`unknown material ${mat}`);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
      new THREE.Vector3(1, 1, 1));
    geo.applyMatrix4(m.premultiply(this.matrix));
    if (this.current && mat !== 'glow') {
      const p = geo.attributes.position;
      const c = this.current;
      for (let i = 0; i < p.count; i++) {
        const py = p.getY(i);
        if (py > 1.85) continue;
        const px = p.getX(i), pz = p.getZ(i);
        c.minY = Math.min(c.minY, py);
        c.min[0] = Math.min(c.min[0], px); c.max[0] = Math.max(c.max[0], px);
        c.min[1] = Math.min(c.min[1], pz); c.max[1] = Math.max(c.max[1], pz);
      }
    }
    const fam = this.family[mat];
    if (fam) {
      const { r, g, b } = fam.color;
      const c = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < c.length; i += 3) { c[i] = r; c[i + 1] = g; c[i + 2] = b; }
      geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    const key = [this.prefix, this.room, this.node, fam ? fam.name : mat].join('|');
    if (!this.buckets.has(key)) this.buckets.set(key, []);
    this.buckets.get(key).push(geo);
    return geo;
  }

  /** Box given its centre in x/z and its underside y. */
  box(mat, w, h, d, x, y, z, grain, ry = 0) {
    return this.put(box(w, h, d, grain), mat, x, y + h / 2, z, 0, ry, 0);
  }

  soft(mat, w, h, d, x, y, z, r, puff) {
    return this.put(soft(w, h, d, r, puff), mat, x, y + h / 2, z);
  }

  /** Box from a plan rectangle [x, z, w, d] between two heights. */
  plan(mat, [x, z, w, d], y0, y1, grain) {
    return this.box(mat, w, y1 - y0, d, x + w / 2, y0, z + d / 2, grain);
  }

  /**
   * One furniture item in local space: back at z = 0, front towards +z, centred
   * on x. `ry` turns it: 0 faces south, PI faces north, PI/2 faces east,
   * -PI/2 faces west. Its footprint is recorded for the clearance check.
   */
  item(id, x, z, ry, fn, { solid = true, contact = solid, prefix = 'Furn' } = {}) {
    const keep = this.matrix;
    const keepPrefix = this.prefix;
    this.prefix = prefix;
    this.matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    this.current = { id, room: this.room, min: [1e9, 1e9], max: [-1e9, -1e9], minY: 1e9 };
    fn(this);
    const c = this.current;
    this.current = null;
    this.matrix = keep;
    this.prefix = keepPrefix;
    if (solid) this.obstacles.push(c);
    if (contact) this.contact(c.min, c.max, 0.5, 0.16);
    return c;
  }

  /* soft shadow quads: corners are [x,y,z,alpha] */
  quad(prefix, a, b, c, d) {
    const key = `${prefix}|${this.room}`;
    if (!this.softQuads) this.softQuads = new Map();
    if (!this.softQuads.has(key)) this.softQuads.set(key, []);
    this.softQuads.get(key).push([a, b, c, d]);
  }

  /** Contact shadow below a footprint, fading over `spread` metres. */
  contact(min, max, alpha, spread, y = 0.004) {
    const clip = this.clip || [-99, -99, 99, 99];
    const [x0, z0] = min;
    const [x1, z1] = max;
    const X0 = Math.max(x0 - spread, clip[0]), X1 = Math.min(x1 + spread, clip[2]);
    const Z0 = Math.max(z0 - spread, clip[1]), Z1 = Math.min(z1 + spread, clip[3]);
    const f = (outer, inner) => alpha * 0.85 * (1 - Math.min(1, Math.abs(outer - inner) / spread));
    const xs = [[X0, f(X0, x0)], [x0 + spread * 0.3, alpha], [x1 - spread * 0.3, alpha], [X1, f(X1, x1)]];
    const zs = [[Z0, f(Z0, z0)], [z0 + spread * 0.3, alpha], [z1 - spread * 0.3, alpha], [Z1, f(Z1, z1)]];
    const v = (i, j) => [xs[i][0], y, zs[j][0], (xs[i][1] * zs[j][1]) / alpha];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      this.quad('Furn', v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1));
    }
  }

  build(root) {
    const own = [];
    for (const [key, list] of this.buckets) {
      const [prefix, room, node, mat] = key.split('|');
      const plain = list.map((g) => {
        const q = g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]);
        for (const name of Object.keys(q.attributes)) {
          if (!['position', 'normal', 'uv', 'color'].includes(name)) q.deleteAttribute(name);
        }
        return q;
      });
      const geo = plain.length === 1 ? plain[0] : mergeGeometries(plain);
      if (plain.length > 1) plain.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(geo, this.mats[mat]);
      mesh.name = `${prefix}_${node || room}_${mat}`;
      mesh.userData.room = room;
      const glassy = mat === 'glass' || mat === 'showerGlass';
      const flat = mat === 'glow' || mat.startsWith('mirror');
      mesh.castShadow = !glassy && !flat;
      mesh.receiveShadow = !glassy && !flat;
      if (glassy) mesh.renderOrder = 3;
      if (mat === 'glow') mesh.renderOrder = 2;
      mesh.matrixAutoUpdate = false;
      this.triangles += geo.index.count / 3;
      own.push(geo);
      root.add(mesh);
    }
    for (const [key, quads] of this.softQuads || []) {
      const [prefix, room] = key.split('|');
      const pos = [], col = [], idx = [];
      quads.forEach((q, i) => {
        q.forEach(([x, y, z, a]) => { pos.push(x, y, z); col.push(1, 1, 1, a); });
        // Split along the diagonal with the closest alphas, to avoid a crease.
        const k = i * 4;
        if (Math.abs(q[0][3] - q[2][3]) < Math.abs(q[1][3] - q[3][3])) idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
        else idx.push(k + 1, k + 2, k + 3, k + 1, k + 3, k);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, this.mats.shadow);
      mesh.name = `${prefix}_${room}_softshadow`;
      mesh.userData.room = room;
      mesh.renderOrder = 1;
      mesh.raycast = () => {};
      this.triangles += idx.length / 3;
      own.push(geo);
      root.add(mesh);
    }
    return own;
  }
}
