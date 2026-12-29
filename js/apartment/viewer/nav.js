// Where a visitor may stand, and how they get from one place to another.
// Walking rule (CONTRACT.md): inside a room polygon shrunk by 0.25 m, or
// within width/2 of a door position. Everything here works on [x, z] metres.

const MARGIN = 0.25;
const CELL = 0.05;
const BODY = 0.1; // clearance kept from furniture

export function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function edgeDistanceSq(x, z, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j];
    const dx = poly[i][0] - ax;
    const dz = poly[i][1] - az;
    const len = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len));
    const ex = ax + dx * t - x;
    const ez = az + dz * t - z;
    best = Math.min(best, ex * ex + ez * ez);
  }
  return best;
}

export function createNav(rooms, doors, obstacles = []) {
  const boxes = rooms.map((r) => {
    const xs = r.polygon.map((p) => p[0]);
    const zs = r.polygon.map((p) => p[1]);
    return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  });

  function roomAt(x, z) {
    for (let i = 0; i < rooms.length; i++) {
      const b = boxes[i];
      if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue;
      if (pointInPolygon(x, z, rooms[i].polygon)) return rooms[i].id;
    }
    return null;
  }

  function walkable(x, z) {
    for (const d of doors) {
      const r = d.width / 2;
      const dx = x - d.position[0];
      const dz = z - d.position[1];
      if (dx * dx + dz * dz <= r * r) return true;
    }
    for (let i = 0; i < rooms.length; i++) {
      const b = boxes[i];
      if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue;
      if (
        pointInPolygon(x, z, rooms[i].polygon) &&
        edgeDistanceSq(x, z, rooms[i].polygon) >= MARGIN * MARGIN - 1e-9
      ) return true;
    }
    return false;
  }

  // Furniture, when the model reports it: walking goes round it. This only
  // ever narrows the rule above. Things one steps over or under do not count.
  const solid = obstacles
    .filter((o) => o?.min && o?.max && o.max[1] > 0.25 && o.min[1] < 1.5)
    .map((o) => [o.min[0] - BODY, o.max[0] + BODY, o.min[2] - BODY, o.max[2] + BODY]);
  const blocked = (x, z) => solid.some((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3]);
  const free = (x, z) => walkable(x, z) && !blocked(x, z);

  // Grid of walkable cells, built once on first use.
  let grid = null;
  function getGrid() {
    if (grid) return grid;
    const x0 = Math.min(...boxes.map((b) => b[0]));
    const z0 = Math.min(...boxes.map((b) => b[2]));
    const nx = Math.ceil((Math.max(...boxes.map((b) => b[1])) - x0) / CELL) + 1;
    const nz = Math.ceil((Math.max(...boxes.map((b) => b[3])) - z0) / CELL) + 1;
    const ok = new Uint8Array(nx * nz);
    for (let k = 0; k < nz; k++) {
      for (let i = 0; i < nx; i++) ok[k * nx + i] = free(x0 + i * CELL, z0 + k * CELL) ? 1 : 0;
    }
    keepLargest(ok, nx, nz); // pockets between furniture are not places to go
    grid = { x0, z0, nx, nz, ok };
    return grid;
  }

  // Closest place to stand. Prefers the room the point itself is in, so a tap
  // beside a wall never lands on the other side of it.
  function nearest(x, z, maxDistance = Infinity) {
    const g = getGrid();
    if (free(x, z) && inReach(g, x, z)) return [x, z];
    const want = roomAt(x, z);
    let best = null;
    let bestD = maxDistance * maxDistance;
    let other = null;
    let otherD = bestD;
    for (let k = 0; k < g.nz; k++) {
      const pz = g.z0 + k * CELL;
      const dz = (pz - z) * (pz - z);
      if (dz >= bestD) continue;
      for (let i = 0; i < g.nx; i++) {
        if (!g.ok[k * g.nx + i]) continue;
        const px = g.x0 + i * CELL;
        const d = dz + (px - x) * (px - x);
        if (d < otherD) { otherD = d; other = [px, pz]; }
        if (d < bestD && (!want || roomAt(px, pz) === want)) { bestD = d; best = [px, pz]; }
      }
    }
    return best || other;
  }

  function inReach(g, x, z) {
    const i = Math.round((x - g.x0) / CELL);
    const k = Math.round((z - g.z0) / CELL);
    for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) if (g.ok[(k + dk) * g.nx + i + di]) return true;
    return false;
  }

  function clear(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.01);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (!free(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false;
    }
    return true;
  }

  // One step of keyboard walking. When the way is blocked the step turns along
  // the edge; near a doorway it also leans towards the gap.
  function step(x, z, dx, dz) {
    // Someone who starts among the furniture may walk out of it.
    const can = blocked(x, z) ? walkable : free;
    if (can(x + dx, z + dz)) return [x + dx, z + dz];
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) return [x, z];
    for (let a = 10; a <= 80; a += 10) {
      const r = (a * Math.PI) / 180;
      const c = Math.cos(r);
      for (const s of [Math.sin(r), -Math.sin(r)]) {
        const nx = x + (dx * c - dz * s) * c;
        const nz = z + (dx * s + dz * c) * c;
        if (can(nx, nz)) return [nx, nz];
      }
    }
    for (const d of doors) {
      const ex = d.position[0] - x;
      const ez = d.position[1] - z;
      const dist = Math.hypot(ex, ez);
      if (dist > d.width / 2 + 0.35 || dist < 1e-3) continue;
      if ((ex * dx + ez * dz) / (dist * len) < 0.2) continue;
      // sideways part of the way to the door, at most half a step
      const along = (ex * dx + ez * dz) / (len * len);
      const sx = ex - dx * along;
      const sz = ez - dz * along;
      const side = Math.hypot(sx, sz);
      if (side < 1e-3) continue;
      const m = Math.min(len * 0.5, side) / side;
      if (can(x + sx * m, z + sz * m)) return [x + sx * m, z + sz * m];
    }
    return [x, z];
  }

  // Shortest walk between two places as a list of points. null when there is
  // no way through.
  function path(from, to) {
    const a = nearest(from[0], from[1]);
    const b = nearest(to[0], to[1]);
    if (!a || !b) return null;
    if (clear(a, b)) return [a, b];
    const g = getGrid();
    const cellOf = (p) => {
      const ci = Math.round((p[0] - g.x0) / CELL);
      const ck = Math.round((p[1] - g.z0) / CELL);
      for (let r = 0; r < 4; r++) {
        for (let k = ck - r; k <= ck + r; k++) {
          for (let i = ci - r; i <= ci + r; i++) {
            if (i >= 0 && k >= 0 && i < g.nx && k < g.nz && g.ok[k * g.nx + i]) return k * g.nx + i;
          }
        }
      }
      return -1;
    };
    const start = cellOf(a);
    const goal = cellOf(b);
    if (start < 0 || goal < 0) return null;
    const cost = new Float32Array(g.ok.length).fill(Infinity);
    const came = new Int32Array(g.ok.length).fill(-1);
    const gi = goal % g.nx;
    const gk = (goal / g.nx) | 0;
    const at = (c) => [g.x0 + (c % g.nx) * CELL, g.z0 + ((c / g.nx) | 0) * CELL];
    const guess = (c) => Math.hypot((c % g.nx) - gi, ((c / g.nx) | 0) - gk);
    const heap = [[guess(start), start]];
    cost[start] = 0;
    while (heap.length) {
      const [f, c] = heapPop(heap);
      if (c === goal) break;
      if (f > cost[c] + guess(c) + 1e-3) continue;
      const ci = c % g.nx;
      const ck = (c / g.nx) | 0;
      for (let k = -1; k <= 1; k++) {
        for (let i = -1; i <= 1; i++) {
          if (!i && !k) continue;
          const ni = ci + i;
          const nk = ck + k;
          if (ni < 0 || nk < 0 || ni >= g.nx || nk >= g.nz) continue;
          const n = nk * g.nx + ni;
          if (!g.ok[n]) continue;
          const v = cost[c] + (i && k ? Math.SQRT2 : 1);
          // the notch where a doorway meets a room is narrower than a cell
          if (v < cost[n] - 1e-4 && clear(at(c), at(n))) {
            cost[n] = v;
            came[n] = c;
            heapPush(heap, [v + guess(n), n]);
          }
        }
      }
    }
    if (goal !== start && came[goal] < 0) return null;
    const cells = [];
    for (let c = goal; c >= 0; c = came[c]) cells.push(at(c));
    cells.reverse();
    const pts = [a, ...cells, b];
    const out = [a];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !clear(pts[i], pts[j])) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }

  return { walkable, free, roomAt, nearest, step, path };
}

export function pathLength(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}

export function pointAlong(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (s <= l || i === pts.length - 1) {
      const t = l ? Math.max(0, Math.min(1, s / l)) : 1;
      return [
        pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t,
        pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t,
      ];
    }
    s -= l;
  }
  return pts[0].slice();
}

function heapPush(h, v) {
  let i = h.push(v) - 1;
  while (i) {
    const p = (i - 1) >> 1;
    if (h[p][0] <= v[0]) break;
    h[i] = h[p];
    i = p;
  }
  h[i] = v;
}

function heapPop(h) {
  const top = h[0];
  const v = h.pop();
  const n = h.length;
  if (n) {
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= n) break;
      if (c + 1 < n && h[c + 1][0] < h[c][0]) c++;
      if (h[c][0] >= v[0]) break;
      h[i] = h[c];
      i = c;
    }
    h[i] = v;
  }
  return top;
}

// Clears every cell that is not connected to the largest open area.
function keepLargest(ok, nx, nz) {
  const mark = new Int32Array(ok.length);
  const queue = new Int32Array(ok.length);
  let best = 0;
  let bestSize = 0;
  let id = 0;
  for (let c = 0; c < ok.length; c++) {
    if (!ok[c] || mark[c]) continue;
    id++;
    let head = 0;
    let tail = 0;
    queue[tail++] = c;
    mark[c] = id;
    while (head < tail) {
      const q = queue[head++];
      const i = q % nx;
      const k = (q / nx) | 0;
      const near = [i > 0 ? q - 1 : -1, i < nx - 1 ? q + 1 : -1, k > 0 ? q - nx : -1, k < nz - 1 ? q + nx : -1];
      for (const n of near) if (n >= 0 && ok[n] && !mark[n]) { mark[n] = id; queue[tail++] = n; }
    }
    if (tail > bestSize) { bestSize = tail; best = id; }
  }
  for (let c = 0; c < ok.length; c++) if (mark[c] !== best) ok[c] = 0;
}
