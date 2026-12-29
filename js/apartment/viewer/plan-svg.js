// The floor plan as SVG, drawn from the model's room polygons. Used for the
// minimap and for the fallback when 3D is not available. North is up.

const NS = 'http://www.w3.org/2000/svg';

function node(name, attrs, parent) {
  const n = document.createElementNS(NS, name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}

export function createPlan({ rooms, doors, onPick, labels = false }) {
  const xs = rooms.flatMap((r) => r.polygon.map((p) => p[0]));
  const zs = rooms.flatMap((r) => r.polygon.map((p) => p[1]));
  const pad = 0.35;
  const box = [
    Math.min(...xs) - pad,
    Math.min(...zs) - pad,
    Math.max(...xs) - Math.min(...xs) + pad * 2,
    Math.max(...zs) - Math.min(...zs) + pad * 2,
  ];
  const svg = node('svg', { class: 'v-plan', viewBox: box.map((v) => v.toFixed(2)).join(' ') });
  svg.setAttribute('aria-hidden', 'true'); // the room list is the accessible route
  svg.setAttribute('focusable', 'false');

  const shapes = new Map();
  for (const r of rooms) {
    const p = node('polygon', {
      class: `v-plan-room${r.id === 'balcony' ? ' is-outside' : ''}`,
      points: r.polygon.map((q) => q.join(',')).join(' '),
      'data-room': r.id,
    }, svg);
    const t = node('title', {}, p);
    t.textContent = r.name;
    if (onPick) p.addEventListener('click', () => onPick(r.id));
    shapes.set(r.id, p);
  }
  for (const d of doors) {
    // A gap in the outline: a short stroke in the fill colour across the wall.
    const a = shapeOf(d.from);
    const b = shapeOf(d.to);
    if (!a || !b) continue;
    const vertical = isVerticalGap(d, a, b);
    const w = d.width / 2 - 0.05;
    const [x, z] = d.position;
    node('line', {
      class: 'v-plan-door',
      x1: vertical ? x : x - w,
      x2: vertical ? x : x + w,
      y1: vertical ? z - w : z,
      y2: vertical ? z + w : z,
    }, svg);
  }
  if (labels) {
    for (const r of rooms) {
      if (r.area < 5) continue;
      const [cx, cy] = centroid(r.polygon);
      const t = node('text', { class: 'v-plan-label', x: cx, y: cy + 0.12 }, svg);
      if (r.id === 'balcony') t.setAttribute('transform', `rotate(-90 ${cx} ${cy})`);
      t.textContent = r.name;
    }
  }
  const cone = node('path', { class: 'v-plan-cone', d: '' }, svg);
  const dot = node('circle', { class: 'v-plan-dot', r: 0.2, cx: -99, cy: -99 }, svg);

  function shapeOf(id) {
    return rooms.find((r) => r.id === id);
  }
  function isVerticalGap(d, a, b) {
    // The wall runs north-south when the rooms lie east and west of it.
    const [x, z] = d.position;
    const near = (poly, px, pz) => Math.min(...poly.map((_, i) => segDist(px, pz, poly[i], poly[(i + 1) % poly.length], true)));
    const v = near(a.polygon, x, z) + near(b.polygon, x, z);
    const h = near(a.polygon.map(swap), z, x) + near(b.polygon.map(swap), z, x);
    return v <= h;
  }

  let last = '';
  return {
    svg,
    setRoom(id) {
      shapes.forEach((p, k) => p.classList.toggle('is-current', k === id));
    },
    // yaw: heading as [dirX, dirZ]; fov: horizontal angle in radians
    setView(x, z, dirX, dirZ, fov) {
      const key = `${x.toFixed(2)},${z.toFixed(2)},${dirX.toFixed(2)},${dirZ.toFixed(2)}`;
      if (key === last) return;
      last = key;
      const a = Math.atan2(dirZ, dirX);
      const h = Math.min(fov, 2) / 2;
      const R = 2.2;
      const p = (q) => `${(x + Math.cos(q) * R).toFixed(2)} ${(z + Math.sin(q) * R).toFixed(2)}`;
      cone.setAttribute('d', `M${x.toFixed(2)} ${z.toFixed(2)}L${p(a - h)}A${R} ${R} 0 0 1 ${p(a + h)}Z`);
      dot.setAttribute('cx', x.toFixed(2));
      dot.setAttribute('cy', z.toFixed(2));
    },
  };
}

const swap = (p) => [p[1], p[0]];

function centroid(poly) {
  let a = 0;
  let x = 0;
  let y = 0;
  poly.forEach(([x0, y0], i) => {
    const [x1, y1] = poly[(i + 1) % poly.length];
    const c = x0 * y1 - x1 * y0;
    a += c;
    x += (x0 + x1) * c;
    y += (y0 + y1) * c;
  });
  return [x / (3 * a), y / (3 * a)];
}

// Distance from a point to edges that run along z (used to classify a gap).
function segDist(x, z, a, b) {
  if (Math.abs(a[0] - b[0]) > 0.01) return 9;
  const lo = Math.min(a[1], b[1]);
  const hi = Math.max(a[1], b[1]);
  if (z < lo - 0.01 || z > hi + 0.01) return 9;
  return Math.abs(a[0] - x);
}
