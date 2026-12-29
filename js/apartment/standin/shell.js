// Walls, floors, ceilings, windows, doors, skirting and balcony from plan.js.
import * as THREE from 'three';
import { CEILING, WALLS, OPENINGS, BALCONY, ROOMS } from '../plan.js';
import { box, cyl } from './builder.js';

const W = 6.1;
const D = 13.16;

const FLOOR = {
  living: 'floorWood', bed1: 'floorWood', bed2: 'floorWood', hall: 'floorWood',
  kitchen: 'floorTile', niche: 'floorTile', bath: 'floorTile', wc: 'floorTile', entry: 'floorTile',
  balcony: 'decking',
};

export const bbox = (polygon) => {
  const xs = polygon.map((p) => p[0]);
  const zs = polygon.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
};

/** Flat polygon at height y, facing up or down, UVs in metres. */
function slabFace(polygon, y, up) {
  const shape = new THREE.Shape(polygon.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  if (!up) {
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    g.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; });
  }
  g.translate(0, y, 0);
  return g;
}

/**
 * The parts of a room edge that have a wall behind them, as [from, to] along
 * the edge axis. 'low' also counts the low walls below windows, 'high' the
 * lintels above every opening, 'full' only full-height wall.
 */
export function wallRuns(a, b, part = 'low') {
  const alongX = Math.abs(a[1] - b[1]) < 1e-6;
  const fixed = alongX ? a[1] : a[0];
  const lo = Math.min(alongX ? a[0] : a[1], alongX ? b[0] : b[1]);
  const hi = Math.max(alongX ? a[0] : a[1], alongX ? b[0] : b[1]);
  const extra = part === 'high' ? OPENINGS : part === 'low' ? OPENINGS.filter((o) => o.sill > 0) : [];
  const boxes = WALLS.concat(extra.map((o) => o.box));
  const spans = [];
  for (const [x, z, w, d] of boxes) {
    const f0 = alongX ? z : x;
    const f1 = alongX ? z + d : x + w;
    if (fixed < f0 - 0.02 || fixed > f1 + 0.02) continue;
    const s0 = Math.max(lo, alongX ? x : z);
    const s1 = Math.min(hi, alongX ? x + w : z + d);
    if (s1 - s0 > 0.02) spans.push([s0, s1]);
  }
  spans.sort((p, q) => p[0] - q[0]);
  const out = [];
  for (const s of spans) {
    const last = out[out.length - 1];
    if (last && s[0] <= last[1] + 0.01) last[1] = Math.max(last[1], s[1]);
    else out.push([...s]);
  }
  return { alongX, fixed, runs: out };
}

// Which way is "into the room" from an edge of an axis-aligned polygon.
function inward(polygon, a, b) {
  const mx = (a[0] + b[0]) / 2;
  const mz = (a[1] + b[1]) / 2;
  const alongX = Math.abs(a[1] - b[1]) < 1e-6;
  const inside = (x, z) => {
    let hit = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, zi] = polygon[i];
      const [xj, zj] = polygon[j];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
    }
    return hit;
  };
  return (alongX ? inside(mx, mz + 0.02) : inside(mx + 0.02, mz)) ? 1 : -1;
}

export function buildShell(b) {
  b.prefix = 'Shell';
  const roomOf = (x, z) => ROOMS.find((r) => {
    const [x0, z0, x1, z1] = bbox(r.polygon);
    return x > x0 && x < x1 && z > z0 && z < z1;
  })?.id;

  // Walls are shared between rooms: one node, filed under the nearest room.
  b.scope({ room: 'hall', node: 'walls' }, () => {
    for (const w of WALLS) {
      b.plan('plaster', w, 0, CEILING);
      b.plan('cap', w, CEILING, CEILING + 0.006);
    }
    for (const o of OPENINGS) {
      if (o.sill > 0) b.plan('plaster', o.box, 0, o.sill);
      b.plan('plaster', o.box, o.head, CEILING);
      b.plan('cap', o.box, CEILING, CEILING + 0.006);
    }
    b.plan('slab', [0, 0, W, D], -0.24, -0.012);
  });

  // Floors, skirting, corner darkening and ceilings, per room.
  for (const r of ROOMS) {
    b.room = r.id;
    b.node = `floor_${r.id}`;
    if (r.id === 'balcony') {
      b.node = 'balcony';
      const [x, z, w, d] = BALCONY.slab;
      b.plan('slab', [x, z, w, d], -0.24, -0.03);
      for (let i = 0; i < 40; i++) {
        const zz = z + 0.1 + (i * (d - 0.2)) / 40;
        b.box('decking', 1.2, 0.024, (d - 0.2) / 40 - 0.006, -0.6, -0.026, zz + 0.07, 'x');
      }
      continue;
    }
    b.put(slabFace(r.polygon, 0, true), FLOOR[r.id]);
    b.scope({ prefix: 'Ceiling', node: r.id }, () => b.put(slabFace(r.polygon, CEILING - 0.001, false), 'ceiling'));

    const wood = FLOOR[r.id] === 'floorWood' || r.id === 'entry';
    const n = r.polygon.length;
    for (let i = 0; i < n; i++) {
      const p = r.polygon[i];
      const q = r.polygon[(i + 1) % n];
      const s = inward(r.polygon, p, q);
      const { alongX, fixed, runs } = wallRuns(p, q);
      const full = wallRuns(p, q, 'full');
      const high = wallRuns(p, q, 'high');
      const at = (u, off) => (alongX ? [u, fixed + s * off] : [fixed + s * off, u]);
      for (const [u0, u1] of runs) {
        if (wood) {
          const [cx, cz] = at((u0 + u1) / 2, 0.007);
          b.scope({ node: `skirting_${r.id}` }, () =>
            b.box('trim', alongX ? u1 - u0 : 0.014, 0.09, alongX ? 0.014 : u1 - u0, cx, 0, cz));
        }
        const line = (off, y, a) => [u0, u1].map((u) => { const [x, z] = at(u, off); return [x, y, z, a]; });
        const strip = (prefix, A, B) => b.quad(prefix, A[0], A[1], B[1], B[0]);
        strip('Shell', line(0, 0.003, 0.34), line(0.12, 0.003, 0.13));
        strip('Shell', line(0.12, 0.003, 0.13), line(0.5, 0.003, 0));
        strip('Shell', line(0.004, 0, 0.2), line(0.004, 0.35, 0));
      }
      for (const [u0, u1] of high.runs) {
        const line = (off, y, a) => [u0, u1].map((u) => { const [x, z] = at(u, off); return [x, y, z, a]; });
        const strip = (prefix, A, B) => b.quad(prefix, A[0], A[1], B[1], B[0]);
        strip('Ceiling', line(0.004, CEILING, 0.17), line(0.004, CEILING - 0.45, 0));
        strip('Ceiling', line(0, CEILING - 0.004, 0.2), line(0.5, CEILING - 0.004, 0));
      }
      // vertical corners
      for (const [u0, u1] of full.runs) {
        for (const [c, dir] of [[p, 1], [q, 1]]) {
          const uc = alongX ? c[0] : c[1];
          const end = Math.abs(uc - u0) < 0.02 ? [u0, 1] : Math.abs(uc - u1) < 0.02 ? [u1, -1] : null;
          if (!end || !dir) continue;
          const e = end[0];
          const f = e + end[1] * Math.min(0.32, u1 - u0);
          const P = (u, y, a) => { const [x, z] = at(u, 0.004); return [x, y, z, a]; };
          b.quad('Shell', P(e, 0, 0.17), P(f, 0, 0), P(f, CEILING, 0), P(e, CEILING, 0.17));
        }
      }
    }
  }

  // Outer roof slab: only there to keep the sun out and close the top.
  b.scope({ room: 'hall', prefix: 'Ceiling', node: 'roof' }, () => b.plan('slab', [0, 0, W, D], CEILING + 0.008, CEILING + 0.14));

  // Door thresholds.
  b.scope({ room: 'hall', node: 'thresholds' }, () => {
    for (const o of OPENINGS) {
      if (o.sill > 0) continue;
      const mat = o.kind === 'glassdoor' || o.kind === 'entrance' ? 'stone' : 'smoked';
      b.plan(o.id === 'arch-hall-north' ? 'floorWood' : mat, o.box, -0.02, o.id === 'arch-hall-north' ? -0.001 : 0.004);
    }
  });

  for (const o of OPENINGS) {
    if (o.kind === 'window') window_(b, o);
    else if (o.kind !== 'arch') door(b, o);
  }
  arches(b);
  balcony(b);
  tiles(b);
  return { roomOf };
}

/* ---------- windows ---------- */

function sash(b, mat, w, h, t, f = 0.055) {
  // Local frame in the x-y plane, origin bottom centre.
  b.box(mat, w, f, t, 0, 0, 0);
  b.box(mat, w, f, t, 0, h - f, 0);
  b.box(mat, f, h - 2 * f, t, -w / 2 + f / 2, f, 0);
  b.box(mat, f, h - 2 * f, t, w / 2 - f / 2, f, 0);
}

function local(b, x, y, z, ry, fn) {
  const keep = b.matrix;
  b.matrix = keep.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  fn();
  b.matrix = keep;
}

function window_(b, o) {
  const [x, z, w, d] = o.box;
  const h = o.head - o.sill;
  const leaves = d > 1.2 ? 2 : 1;
  b.scope({ room: o.room, prefix: 'Fix', node: o.id }, () => {
    local(b, x + 0.11, o.sill, z + d / 2, Math.PI / 2, () => {
      sash(b, 'oak', d, h, 0.09, 0.045);
      const lw = (d - 0.09) / leaves;
      for (let i = 0; i < leaves; i++) {
        local(b, -d / 2 + 0.045 + lw * (i + 0.5), 0.045, 0.012, 0, () => sash(b, 'oak', lw, h - 0.09, 0.066, 0.06));
      }
      // handle on the inside
      b.box('brass', 0.022, 0.09, 0.012, leaves === 2 ? 0.03 : d / 2 - 0.075, h / 2 - 0.045, 0.051);
      b.box('brass', 0.016, 0.11, 0.016, leaves === 2 ? 0.03 : d / 2 - 0.075, h / 2 - 0.12, 0.072);
    });
    // stone sill inside, metal drip outside
    b.box('stone', 0.17, 0.03, d + 0.08, x + w - 0.045, o.sill - 0.012, z + d / 2);
    b.box('black', 0.1, 0.015, d, x + 0.02, o.sill + 0.001, z + d / 2);
  });
  b.scope({ room: o.room, prefix: 'Glass', node: o.id }, () => {
    b.box('glass', 0.012, h - 0.1, d - 0.1, x + 0.122, o.sill + 0.05, z + d / 2);
  });
}

/* ---------- doors ---------- */

// Hinge corner and the direction the open leaf points, chosen so that open
// leaves rest near a wall and leave the walking routes free.
const LEAVES = {
  'door-kitchen-balcony': { hinge: [0.23, 9.63], dir: [1, 0.02] },
  'door-living-balcony': { hinge: [0.23, 12.32], dir: [1, 0.06] },
  'door-bath': { hinge: [4.99, 2.49], dir: [1, -0.13] },
  'door-bed2': { hinge: [4.09, 3.7], dir: [-1, 0.16] },
  'door-bed1': { hinge: [4.09, 4.64], dir: [-1, -0.62] },
  'door-wc': { hinge: [4.09, 7.48], dir: [-1, 0.04] },
  'door-kitchen': { hinge: [4.17, 9.0], dir: [0.34, 1] },
  'door-living': { hinge: [4.51, 9.94], dir: [-1, 0.12] },
};

function lever(b, w, side) {
  // Local: leaf runs along +x from the hinge; handle near the free edge.
  b.put(cyl(0.024, 0.024, 0.008, 18), 'brass', w - 0.06, 1.0, side * 0.026, Math.PI / 2);
  b.put(cyl(0.008, 0.008, 0.05, 10), 'brass', w - 0.06, 1.0, side * 0.045, Math.PI / 2);
  b.box('brass', 0.12, 0.016, 0.014, w - 0.11, 0.992, side * 0.066);
}

function door(b, o) {
  const [x, z, w, d] = o.box;
  const alongX = o.id === 'door-bath' || o.id === 'door-living';
  const span = alongX ? w : d;
  const depth = alongX ? d : w;
  const timber = 'smoked';
  const glazed = o.kind === 'glassdoor';
  const frame = glazed ? 'oak' : timber;

  b.scope({ room: o.room, prefix: 'Door', node: o.id }, () => {
    local(b, x + w / 2, 0, z + d / 2, alongX ? 0 : Math.PI / 2, () => {
      // Lining and architraves, proud of the wall on both sides.
      const D2 = glazed || o.kind === 'entrance' ? 0.1 : depth + 0.03;
      const t = 0.025;
      for (const s of [-1, 1]) b.box(frame, t, o.head, D2, s * (span / 2 - t / 2), 0, 0, 'y');
      b.box(frame, span, t, D2, 0, o.head - t, 0, 'x');
      if (!glazed) {
        for (const f of o.kind === 'entrance' ? [-1] : [-1, 1]) {
          const zz = f * (depth / 2 + 0.008);
          for (const s of [-1, 1]) b.box(frame, 0.06, o.head + 0.06, 0.016, s * (span / 2 + 0.03), 0, zz, 'y');
          b.box(frame, span, 0.06, 0.016, 0, o.head, zz, 'x');
        }
      }
    });

    if (o.kind === 'entrance') {
      // Closed: a panelled leaf seen from inside.
      local(b, x + 0.06, 0, z + d - 0.025, Math.PI / 2, () => {
        const lw = span - 0.05;
        b.box(timber, lw, o.head - 0.035, 0.055, lw / 2, 0.006, 0, 'y');
        for (let i = 1; i < 6; i++) b.box('brass', 0.004, o.head - 0.3, 0.003, (lw * i) / 6, 0.14, -0.029);
        lever(b, lw, -1);
        b.put(cyl(0.02, 0.02, 0.01, 16), 'brass', lw - 0.06, 1.12, -0.03, Math.PI / 2);
        b.put(cyl(0.014, 0.014, 0.012, 16), 'brass', lw / 2 + 0.07, 1.52, -0.034, Math.PI / 2);
      });
      return;
    }

    const leaf = LEAVES[o.id];
    const lw = span - 0.055;
    const lh = o.head - 0.035;
    const angle = Math.atan2(-leaf.dir[1], leaf.dir[0]);
    // Shift by half a leaf so the leaf turns on its hinge face.
    local(b, leaf.hinge[0], 0.006, leaf.hinge[1], angle, () => {
      if (glazed) {
        local(b, lw / 2, 0, 0, 0, () => {
          sash(b, frame, lw, lh, 0.06, 0.08);
          b.box(frame, lw - 0.16, 0.14, 0.05, 0, 0.08, 0, 'x');
        });
        b.box('brass', 0.016, 0.12, 0.016, lw - 0.04, 0.95, 0.05);
        b.box('brass', 0.016, 0.12, 0.016, lw - 0.04, 0.95, -0.05);
        b.scope({ prefix: 'Glass' }, () => b.box('glass', lw - 0.15, lh - 0.3, 0.012, lw / 2, 0.22, 0));
      } else {
        b.box(timber, lw, lh, 0.04, lw / 2, 0, 0, 'y');
        lever(b, lw, 1);
        lever(b, lw, -1);
      }
    });
    const len = Math.hypot(...leaf.dir);
    const tip = [leaf.hinge[0] + (leaf.dir[0] / len) * lw, leaf.hinge[1] + (leaf.dir[1] / len) * lw];
    b.obstacles.push({
      id: `leaf:${o.id}`, room: o.room,
      min: [Math.min(leaf.hinge[0], tip[0]), Math.min(leaf.hinge[1], tip[1])],
      max: [Math.max(leaf.hinge[0], tip[0]), Math.max(leaf.hinge[1], tip[1])],
    });
  });
}

function arches(b) {
  // A slim timber lining makes the two hall openings read as designed portals.
  for (const o of OPENINGS.filter((q) => q.kind === 'arch')) {
    const [x, z, w, d] = o.box;
    b.scope({ room: 'hall', prefix: 'Door', node: o.id }, () => {
      const dd = d + 0.03;
      b.box('smoked', w, 0.03, dd, x + w / 2, o.head - 0.03, z + d / 2, 'x');
      b.box('smoked', 0.03, o.head - 0.03, dd, x + 0.015, 0, z + d / 2, 'y');
      if (o.id === 'arch-hall-entry') b.box('smoked', 0.03, o.head - 0.03, dd, x + w - 0.015, 0, z + d / 2, 'y');
    });
  }
}

/* ---------- balcony ---------- */

function balcony(b) {
  b.scope({ room: 'balcony', prefix: 'Shell', node: 'balcony' }, () => {
    for (const p of BALCONY.parapet) b.plan('plaster', p, -0.25, BALCONY.parapetHeight);
    for (const [x, z, w, d] of BALCONY.parapet) {
      b.plan('stone', [x - 0.015, z - 0.015, w + 0.03, d + 0.03], BALCONY.parapetHeight, BALCONY.parapetHeight + 0.03);
    }
  });
  b.scope({ room: 'balcony', prefix: 'Fix', node: 'railing' }, () => {
    const y = BALCONY.parapetHeight + 0.03;
    const top = 1.08;
    const z0 = 7.52, z1 = 13.21, x0 = -1.25;
    b.box('smoked', 0.05, 0.028, z1 - z0 + 0.05, x0, top, (z0 + z1) / 2, 'z');
    for (const z of [z0, z1]) b.box('smoked', 1.22, 0.028, 0.05, x0 + 0.62, top, z, 'x');
    for (let i = 0; i <= 7; i++) b.put(cyl(0.008, 0.008, top - y, 8), 'brass', x0, (y + top) / 2, z0 + ((z1 - z0) * i) / 7);
    for (const z of [z0, z1]) b.put(cyl(0.008, 0.008, top - y, 8), 'brass', -0.6, (y + top) / 2, z);
  });
}

/* ---------- tiled walls in the wet rooms ---------- */

function tiles(b) {
  const clad = (room, height, thick = 0.008) => {
    const { polygon } = ROOMS.find((r) => r.id === room);
    b.scope({ room, prefix: 'Shell', node: `tiles_${room}` }, () => {
      polygon.forEach((p, i) => {
        const q = polygon[(i + 1) % polygon.length];
        const s = inward(polygon, p, q);
        const { alongX, fixed, runs } = wallRuns(p, q);
        for (const [u0, u1] of runs) {
          // Leave room for the door architraves.
          const near = (u) => OPENINGS.some((o) => o.kind === 'door' && (alongX
            ? Math.abs(o.box[1] + o.box[3] / 2 - fixed) < 0.1 && (Math.abs(o.box[0] - u) < 0.02 || Math.abs(o.box[0] + o.box[2] - u) < 0.02)
            : Math.abs(o.box[0] + o.box[2] / 2 - fixed) < 0.1 && (Math.abs(o.box[1] - u) < 0.02 || Math.abs(o.box[1] + o.box[3] - u) < 0.02)));
          const a = u0 + (near(u0) ? 0.06 : 0);
          const c = u1 - (near(u1) ? 0.06 : 0);
          if (c - a < 0.02) continue;
          const off = fixed + (s * thick) / 2;
          const g = alongX ? box(c - a, height, thick, 'x') : box(thick, height, c - a, 'z');
          b.put(g, 'wallTile', alongX ? (a + c) / 2 : off, height / 2, alongX ? off : (a + c) / 2);
          b.box('brass', alongX ? c - a : thick + 0.004, 0.008, alongX ? thick + 0.004 : c - a,
            alongX ? (a + c) / 2 : off, height, alongX ? off : (a + c) / 2);
        }
      });
    });
  };
  clad('bath', 2.12);
  clad('wc', 1.15);
}
