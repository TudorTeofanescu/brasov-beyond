// Parametric furniture for every room. Items are built in local space with
// their back at z = 0 and front towards +z (see Builder.item).
import * as THREE from 'three';
import { ROOMS } from '../plan.js';
import { bbox } from './shell.js';
import { box, soft, pillow, cyl, ball, ring, turned, tube, card, drape } from './builder.js';
import { seeded } from './random.js';

const S = 0;              // back to the north wall, facing south
const N = Math.PI;        // facing north
const E = Math.PI / 2;    // facing east
const Wst = -Math.PI / 2; // facing west

const rnd = seeded(5);

/* ---------- reusable pieces ---------- */

function plant(b, x, y, z, h, { leaves = 60, spread = 0.36, size = 0.13 } = {}) {
  for (let s = 0; s < 4; s++) {
    const a = s * 1.7 + rnd();
    const r = spread * 0.5;
    b.put(tube([[x, y, z], [x + Math.cos(a) * r * 0.3, y + h * 0.45, z + Math.sin(a) * r * 0.3],
      [x + Math.cos(a) * r, y + h * 0.88, z + Math.sin(a) * r]], 0.008, 8), 'smoked');
  }
  for (let i = 0; i < leaves; i++) {
    const t = 0.35 + 0.65 * Math.sqrt(rnd());
    const a = i * 2.399 + rnd() * 0.5;
    const r = spread * (0.25 + 0.75 * rnd()) * (0.55 + 0.45 * Math.sin(t * Math.PI));
    const g = new THREE.PlaneGeometry(size * 0.5, size, 2, 3);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const v = p.getY(k) / size + 0.5;
      p.setX(k, p.getX(k) * Math.sin(Math.PI * (0.12 + v * 0.86)) * 1.15);
      p.setZ(k, -v * v * size * 0.35 + Math.abs(p.getX(k)) * 0.35);
    }
    g.translate(0, size / 2, 0);
    g.computeVertexNormals();
    b.put(g, 'leaf', x + Math.cos(a) * r * 0.8, y + h * t, z + Math.sin(a) * r * 0.8,
      0.5 + rnd() * 0.9, Math.PI / 2 - a, (rnd() - 0.5) * 0.6);
  }
}

function planter(b, r, h, mat = 'clay') {
  b.put(turned([[0, 0], [r * 0.72, 0], [r * 0.8, 0.02], [r, h * 0.92], [r, h], [r * 0.9, h], [r * 0.88, h * 0.9], [0, h * 0.9]], 28), mat);
  b.put(cyl(r * 0.87, r * 0.87, 0.01, 20), 'soil', 0, h * 0.9, 0);
}

function books(b, x0, x1, y, z, hMax = 0.24) {
  let x = x0;
  const mats = ['pale', 'moss', 'taupe', 'rust', 'linen', 'lacquer', 'sheet'];
  while (x < x1) {
    const w = 0.018 + rnd() * 0.026;
    const h = hMax * (0.72 + rnd() * 0.28);
    if (x + w > x1) break;
    b.box(mats[Math.floor(rnd() * mats.length)], w - 0.002, h, 0.15 + rnd() * 0.03, x + w / 2, y, z);
    x += w;
  }
}

function vase(b, x, y, z, s = 1, mat = 'ceramic') {
  b.put(turned([[0, 0], [0.05, 0], [0.085, 0.06], [0.088, 0.12], [0.05, 0.2], [0.028, 0.24], [0.034, 0.27], [0.024, 0.265]].map((p) => [p[0] * s, p[1] * s])), mat, x, y, z);
}

function branches(b, x, y, z, h) {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + 0.4;
    const r = h * 0.3;
    b.put(tube([[x, y, z], [x + Math.cos(a) * r * 0.25, y + h * 0.5, z + Math.sin(a) * r * 0.25], [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r * 0.7]], 0.0035, 8), 'smoked');
    for (let k = 0; k < 4; k++) {
      const t = 0.5 + k * 0.15;
      b.put(ball(0.011, 6), 'rust', x + Math.cos(a) * r * t * t, y + h * t, z + Math.sin(a) * r * t * t * 0.7 + 0.008);
    }
  }
}

function tableLamp(b, x, y, z, s = 1) {
  b.put(turned([[0, 0], [0.065, 0], [0.065, 0.012], [0.03, 0.03], [0.045, 0.09], [0.045, 0.13], [0.012, 0.18], [0.01, 0.24], [0, 0.24]].map((p) => [p[0] * s, p[1] * s])), 'brass', x, y, z);
  b.put(turned([[0.07, 0], [0.115, -0.17], [0.113, -0.17], [0.068, 0]].map((p) => [p[0] * s, p[1] * s])), 'shade', x, y + 0.4 * s, z);
}

function print(b, mat, x, y, z, w, h) {
  // Framed print facing +z, centre at (x, y).
  const f = 0.02;
  b.box('oak', w + f * 2, f, 0.028, x, y + h / 2, z + 0.014);
  b.box('oak', w + f * 2, f, 0.028, x, y - h / 2 - f, z + 0.014);
  b.box('oak', f, h, 0.028, x - w / 2 - f / 2, y - h / 2, z + 0.014);
  b.box('oak', f, h, 0.028, x + w / 2 + f / 2, y - h / 2, z + 0.014);
  b.box('sheet', w, h, 0.012, x, y - h / 2, z + 0.007);
  b.put(card(w - 0.09, h - 0.09), mat, x, y, z + 0.0145);
}

function mirror(b, mat, w, h, y) {
  const f = 0.014;
  for (const s of [-1, 1]) b.box('brass', f, h, 0.026, s * (w - f) / 2, y, 0.013);
  for (const yy of [y, y + h - f]) b.box('brass', w - 2 * f, f, 0.026, 0, yy, 0.013);
  b.put(card(w - 2 * f, h - 2 * f), mat, 0, y + h / 2, 0.016);
}

function glow(b, x, y, z, w, h, rx = 0) {
  b.put(card(w, h), 'glow', x, y, z, rx, 0, 0);
}

function handles(b, xs, y, z, h) {
  for (const x of xs) b.box('brass', 0.012, h, 0.012, x, y, z);
}

function downlights(b, pts) {
  b.scope({ prefix: 'Ceiling', node: `downlights_${b.room}` }, () => {
    for (const [x, z] of pts) {
      b.put(cyl(0.045, 0.045, 0.012, 20), 'brass', x, 2.494, z);
      b.put(cyl(0.032, 0.032, 0.004, 16), 'bulb', x, 2.487, z);
    }
  });
}

function curtains(b, z0, z1, parts) {
  b.item('curtains', 0.25, 0, 0, () => {
    b.put(cyl(0.011, 0.011, z1 - z0, 10), 'brass', 0.09, 2.36, (z0 + z1) / 2, Math.PI / 2);
    for (const z of [z0, z1]) b.put(ball(0.02, 10), 'brass', 0.09, 2.36, z);
    for (const [a, c] of parts) {
      b.put(drape(c - a, 2.31, Math.max(3, Math.round((c - a) / 0.085)), 0.032), 'curtain', 0.09, 2.345, (a + c) / 2, 0, E, 0);
    }
  }, { solid: false });
}

function radiator(b, z, len, h = 0.58) {
  b.scope({ prefix: 'Fix' }, () => {
    const n = Math.round(len / 0.05);
    for (let i = 0; i < n; i++) b.put(soft(0.075, h, 0.036, 0.016, 0, 1), 'pale', 0.32, 0.12 + h / 2, z - len / 2 + 0.025 + i * 0.05);
  });
}

function wardrobe(b, w, h, d, doors, { front = 'oak', open = false } = {}) {
  b.box('smoked', w, 0.07, d - 0.04, 0, 0, (d - 0.04) / 2);
  b.box(front, w, h - 0.07, d - 0.022, 0, 0.07, (d - 0.022) / 2, 'y');
  const dw = w / doors;
  for (let i = 0; i < doors; i++) {
    const x = -w / 2 + dw * (i + 0.5);
    b.box(front, dw - 0.005, h - 0.08, 0.02, x, 0.075, d - 0.01, 'y');
    b.box('brass', 0.014, 0.62, 0.016, x + (i % 2 ? -1 : 1) * (dw / 2 - 0.035), 0.82, d + 0.008);
  }
}

function bed(b, w, len, { throwMat = 'moss', accent = 'rust', headW = w + 0.1, headH = 1.05 } = {}) {
  // Head at z = 0.
  const cz = 0.1 + len / 2;
  b.soft('linen', headW, headH, 0.09, 0, 0.06, 0.045, 0.035);
  const ch = Math.round(headW / 0.26);
  for (let i = 1; i < ch; i++) b.box('taupe', 0.006, headH - 0.08, 0.004, -headW / 2 + (headW * i) / ch, 0.1, 0.09);
  b.box('oak', w + 0.06, 0.2, len + 0.02, 0, 0.1, cz + 0.01, 'x');
  for (const sx of [-1, 1]) for (const sz of [0.25, len - 0.05]) b.box('smoked', 0.06, 0.1, 0.06, sx * (w / 2 - 0.06), 0, sz);
  b.soft('sheet', w, 0.22, len - 0.02, 0, 0.28, cz, 0.07);
  // duvet: overhangs the sides, folded back below the pillows
  const dl = len - 0.62;
  b.soft('sheet', w + 0.09, 0.16, dl, 0, 0.385, 0.1 + len - dl / 2 + 0.012, 0.075, 0.035);
  b.soft('linen', w + 0.1, 0.075, 0.34, 0, 0.505, 0.1 + len - dl + 0.17, 0.036);
  b.soft(throwMat, w + 0.13, 0.17, 0.52, 0, 0.402, 0.1 + len - 0.42, 0.08, 0.035);
  const n = 2;
  for (let i = 0; i < n; i++) {
    const x = (i - 0.5) * (w / 2);
    const pw = w / 2 - 0.06;
    b.put(pillow(pw, 0.46, 0.17), 'sheet', x, 0.68, 0.2, -0.32);
    b.put(pillow(pw - 0.08, 0.42, 0.16), 'linen', x, 0.655, 0.33, -0.5);
  }
  b.put(pillow(0.56, 0.3, 0.14), accent, 0, 0.635, 0.47, -0.62);
}

function nightstand(b, w = 0.4, d = 0.36, lamp = true) {
  b.box('oak', w, 0.2, d, 0, 0.3, d / 2 + 0.01, 'x');
  b.box('smoked', w - 0.03, 0.165, 0.012, 0, 0.316, d + 0.014, 'x');
  b.put(ball(0.011, 10), 'brass', 0, 0.4, d + 0.028);
  for (const s of [-1, 1]) for (const z of [0.04, d - 0.02]) b.put(cyl(0.009, 0.009, 0.3, 8), 'brass', s * (w / 2 - 0.03), 0.15, z);
  if (lamp) tableLamp(b, 0, 0.5, d / 2, 0.95);
}

function chair(b, seat = 'linen') {
  // Dining chair, back at z = 0, 0.45 wide, 0.48 deep.
  for (const s of [-1, 1]) {
    b.put(cyl(0.013, 0.011, 0.44, 10), 'oak', s * 0.19, 0.22, 0.43);
    b.put(tube([[s * 0.18, 0, 0.03], [s * 0.19, 0.44, 0.06], [s * 0.185, 0.76, 0.015]], 0.013, 10), 'oak');
  }
  b.soft(seat, 0.44, 0.06, 0.42, 0, 0.42, 0.25, 0.028, 0.01);
  const pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 4 - 1; pts.push([t * 0.2, 0.7, 0.015 - (1 - t * t) * 0.045 + 0.02]); }
  for (const y of [0, 0.03, 0.06]) b.put(tube(pts, 0.016, 16), 'oak', 0, y, 0);
}

function toilet(b, w = 0.9) {
  // Wall-hung pan on a boxed-in cistern, with a brass flush plate.
  b.box('wallTile', w, 1.15, 0.16, 0, 0, 0.08);
  b.box('stone', w, 0.025, 0.18, 0, 1.15, 0.09);
  b.box('brass', 0.22, 0.15, 0.008, 0, 0.92, 0.164);
  const pan = new THREE.SphereGeometry(1, 26, 16);
  const p = pan.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i) * 0.185, Math.min(y, 0.12) * 0.24, p.getZ(i) * 0.28);
  }
  pan.computeVertexNormals();
  b.put(pan, 'ceramic', 0, 0.36, 0.43);
  b.box('ceramic', 0.33, 0.16, 0.24, 0, 0.215, 0.28);
  const lid = cyl(1, 1, 0.032, 36);
  lid.scale(0.185, 1, 0.272);
  b.put(lid, 'ceramic', 0, 0.406, 0.435);
}

function tap(b, x, y, z, h = 0.3, reach = 0.18, dir = 0) {
  b.put(cyl(0.022, 0.022, 0.02, 16), 'brass', x, y + 0.01, z);
  const dx = Math.sin(dir) * reach;
  const dz = Math.cos(dir) * reach;
  b.put(tube([[x, y, z], [x, y + h * 0.7, z], [x + dx * 0.3, y + h, z + dz * 0.3], [x + dx * 0.85, y + h * 0.97, z + dz * 0.85], [x + dx, y + h * 0.72, z + dz]], 0.01, 22), 'brass');
  b.box('brass', 0.055, 0.01, 0.012, x + 0.04, y + 0.05, z);
}

function basin(b, x, y, z, rx, rz, h = 0.12) {
  const g = turned([[0, 0.012], [0.6, 0.02], [0.93, 0.5], [0.97, 0.97], [1, 1], [0.99, 0.9], [0.8, 0.2], [0.55, 0], [0, 0]].reverse(), 36);
  g.scale(rx, h, rz);
  b.put(g, 'ceramic', x, y, z);
}

function towel(b, x, y, z, w, h) {
  b.soft('towel', w, h, 0.035, x, y - h, z, 0.016);
  b.soft('towel', w, h * 0.72, 0.03, x, y - h * 0.72, z - 0.05, 0.014);
  b.soft('towel', w, 0.03, 0.08, x, y - 0.012, z - 0.025, 0.014);
}

/* ---------- rooms ---------- */

function living(b) {
  // Rug under the seating group.
  b.item('rug', 2.75, 11.18, S, () => {
    b.box('taupe', 2.94, 0.01, 1.9, 0, 0.001, 0);
    const g = card(2.9, 1.86);
    b.put(g, 'rug', 0, 0.0125, 0, -Math.PI / 2);
  }, { solid: false });

  // Sofa, on the south wall.
  b.item('sofa', 2.75, 12.98, N, () => {
    const w = 2.36, d = 0.94;
    b.box('smoked', w - 0.16, 0.05, d - 0.16, 0, 0.09, d / 2);
    for (const x of [-1, 1]) for (const z of [0.12, d - 0.12]) b.put(cyl(0.02, 0.015, 0.1, 10), 'brass', x * (w / 2 - 0.13), 0.05, z);
    b.soft('boucle', w, 0.17, d, 0, 0.13, d / 2, 0.05);
    b.soft('boucle', w - 0.1, 0.62, 0.2, 0, 0.14, 0.11, 0.08);
    for (const s of [-1, 1]) {
      b.soft('boucle', 0.2, 0.46, d - 0.02, s * (w / 2 - 0.1), 0.14, d / 2, 0.08);
      const cw = (w - 0.42) / 2;
      b.soft('boucle', cw, 0.19, d - 0.24, s * (cw / 2 + 0.004), 0.29, 0.22 + (d - 0.24) / 2, 0.06, 0.025);
      b.put(soft(cw - 0.02, 0.42, 0.2, 0.08, 0.035), 'boucle', s * (cw / 2 + 0.004), 0.66, 0.3, -0.18);
    }
    b.put(pillow(0.48, 0.48, 0.17), 'moss', -0.74, 0.7, 0.45, -0.34, 0.25, 0.05);
    b.put(pillow(0.44, 0.44, 0.16), 'rust', -0.44, 0.67, 0.49, -0.42, 0.05, -0.08);
    b.put(pillow(0.5, 0.5, 0.17), 'linen', 0.76, 0.7, 0.45, -0.34, -0.25, -0.04);
    // throw over the arm
    b.soft('taupe', 0.24, 0.03, 0.46, 1.08, 0.592, 0.52, 0.014);
    b.soft('taupe', 0.022, 0.32, 0.46, 1.192, 0.29, 0.52, 0.01);
  });

  // Coffee table: round stone top and a lower oak companion.
  b.item('coffee-table', 2.62, 11.36, S, () => {
    b.put(cyl(0.4, 0.4, 0.028, 48), 'stone', -0.2, 0.386, 0);
    b.put(ring(0.4, 0.006, 56), 'brass', -0.2, 0.374, 0, Math.PI / 2);
    b.put(cyl(0.05, 0.05, 0.36, 20), 'smoked', -0.2, 0.192, 0);
    b.put(cyl(0.22, 0.23, 0.02, 36), 'smoked', -0.2, 0.022, 0);
    b.put(cyl(0.27, 0.27, 0.03, 40), 'oak', 0.34, 0.3, 0.1);
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; b.put(cyl(0.013, 0.01, 0.28, 8), 'oak', 0.34 + Math.cos(a) * 0.19, 0.15, 0.1 + Math.sin(a) * 0.19); }
    b.box('moss', 0.24, 0.026, 0.17, -0.3, 0.4, 0.08, 'x', 0.3);
    b.box('pale', 0.21, 0.022, 0.15, -0.3, 0.426, 0.08, 'x', 0.15);
    vase(b, -0.06, 0.4, -0.12, 0.8);
    branches(b, -0.06, 0.58, -0.12, 0.42);
    basin(b, 0.35, 0.315, 0.08, 0.11, 0.11, 0.05);
  });

  // Media wall on the divider: smoked timber slats, floating oak console.
  b.item('media-wall', 2.12, 9.95, S, () => {
    const w = 2.9;
    b.box('smoked', w, 2.32, 0.02, 0, 0.09, 0.012, 'y');
    const n = 58;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w * (i + 0.5)) / n;
      b.box('oak', 0.026, 2.32, 0.022, x, 0.09, 0.033, 'y');
    }
    b.box('screen', 1.36, 0.77, 0.028, 0, 0.86, 0.062);
    b.box('black', 1.375, 0.785, 0.018, 0, 0.8525, 0.053);
    b.box('oak', 2.5, 0.27, 0.36, 0, 0.27, 0.22, 'x');
    for (let i = 0; i < 4; i++) b.box('oak', 0.617, 0.245, 0.014, -0.9375 + i * 0.625, 0.2825, 0.405, 'x');
    b.box('stone', 2.54, 0.022, 0.38, 0, 0.54, 0.23);
    b.box('bulb', 2.3, 0.01, 0.02, 0, 0.262, 0.12);
    glow(b, 0, 0.08, 0.046, 3.2, 0.62);
    vase(b, -1.05, 0.562, 0.24, 1.05, 'clay');
    vase(b, -0.88, 0.562, 0.27, 0.62, 'ceramic');
    books(b, 0.86, 1.14, 0.562, 0.22, 0.22);
  });

  // Reading corner by the east wall.
  b.item('armchair', 4.78, 12.15, Wst + 0.42, () => {
    const w = 0.74, d = 0.76;
    b.matrix.multiply(new THREE.Matrix4().makeTranslation(0, 0, -d / 2));
    for (const x of [-1, 1]) for (const z of [0.1, d - 0.08]) b.put(cyl(0.018, 0.012, 0.2, 10), 'oak', x * (w / 2 - 0.08), 0.1, z);
    b.soft('moss', w - 0.06, 0.14, d - 0.06, 0, 0.18, d / 2, 0.06);
    b.soft('moss', w - 0.24, 0.16, d - 0.2, 0, 0.29, d / 2 + 0.06, 0.06, 0.03);
    // curved back shell
    for (let i = 0; i <= 10; i++) {
      const a = -1.75 + (3.5 * i) / 10;
      const h = 0.36 + 0.22 * Math.cos(a / 1.75 * 1.3);
      b.put(soft(0.17, h, 0.13, 0.06, 0, 2), 'moss', Math.sin(a) * (w / 2 - 0.07), 0.24 + h / 2, d / 2 - Math.cos(a) * (d / 2 - 0.07), 0, -a, 0);
    }
    b.put(pillow(0.42, 0.3, 0.14), 'linen', 0, 0.57, 0.27, -0.3);
  });
  b.item('side-table', 5.4, 11.55, S, () => {
    b.put(cyl(0.2, 0.2, 0.022, 36), 'stone', 0, 0.49, 0);
    b.put(cyl(0.012, 0.012, 0.47, 10), 'brass', 0, 0.245, 0);
    b.put(cyl(0.15, 0.15, 0.014, 32), 'brass', 0, 0.01, 0);
    b.box('rust', 0.19, 0.03, 0.14, 0.02, 0.501, 0.02, 'x', 0.4);
  });
  b.item('floor-lamp', 4.12, 12.68, S, () => {
    b.put(cyl(0.14, 0.14, 0.02, 32), 'stone', 0, 0.01, 0);
    b.put(cyl(0.009, 0.009, 1.46, 10), 'brass', 0, 0.74, 0);
    b.put(turned([[0.13, 0.28], [0.2, 0], [0.197, 0], [0.127, 0.28]], 32), 'shade', 0, 1.36, 0);
  });
  // Shelves on the east wall.
  b.item('shelves', 5.85, 10.62, Wst, () => {
    const w = 0.86, d = 0.27;
    for (const s of [-1, 1]) b.box('oak', 0.024, 2.06, d, s * (w / 2 - 0.012), 0, d / 2, 'y');
    b.box('smoked', w - 0.04, 2.0, 0.012, 0, 0.04, 0.008, 'y');
    [0.06, 0.44, 0.82, 1.2, 1.58, 2.036].forEach((y, i) => {
      b.box('oak', w - 0.048, 0.024, d - 0.01, 0, y, d / 2, 'x');
      if (i < 5) b.box('bulb', w - 0.12, 0.005, 0.008, 0, (i < 4 ? y + 0.374 : 2.03), 0.03);
    });
    books(b, -0.38, 0.05, 0.464, 0.13);
    books(b, -0.1, 0.38, 0.844, 0.13);
    books(b, -0.38, -0.05, 1.604, 0.13);
    vase(b, 0.22, 0.464, 0.14, 0.95, 'clay');
    vase(b, -0.25, 0.844, 0.14, 0.85);
    b.put(ball(0.07, 20), 'brass', -0.2, 1.294, 0.14);
    b.box('pale', 0.24, 0.03, 0.17, 0.16, 1.224, 0.14);
    b.box('moss', 0.22, 0.025, 0.16, 0.16, 1.254, 0.14);
    b.put(ring(0.075, 0.016, 28), 'stone', 0.22, 1.69, 0.14);
    b.soft('linen', 0.36, 0.24, 0.2, -0.2, 0.086, 0.14, 0.03);
    b.soft('linen', 0.36, 0.24, 0.2, 0.2, 0.086, 0.14, 0.03);
    for (const y of [0.64, 1.02, 1.4, 1.78]) glow(b, 0, y, 0.016, 1.0, 0.5);
  });
  b.item('fig', 5.52, 12.68, S, () => { planter(b, 0.2, 0.36, 'stone'); plant(b, 0, 0.34, 0, 1.3, { leaves: 90, spread: 0.24, size: 0.17 }); });

  // Prints above the sofa.
  b.item('prints', 2.75, 13.01, N, () => {
    print(b, 'printA', -0.34, 1.52, 0, 0.56, 0.74);
    print(b, 'printB', 0.34, 1.52, 0, 0.56, 0.74);
  }, { solid: false });

  curtains(b, 10.18, 12.98, [[10.22, 10.6], [12.6, 12.96]]);
  radiator(b, 11.04, 0.75, 0.5);
  downlights(b, [[1.2, 10.7], [2.75, 10.7], [4.3, 10.7], [1.2, 12.3], [2.75, 12.3], [5.2, 12.3]]);
}

function kitchen(b) {
  // Run along the south wall, east (left, seen from the room) to west.
  // Local x: +1.49 is the west end by the balcony door, -1.49 the east end.
  b.item('kitchen-run', 2.58, 9.75, N, () => {
    const d = 0.6, W = 2.96;
    const L = -W / 2;
    // tall block: fridge column and oven column
    b.box('smoked', 1.2, 0.09, d - 0.05, L + 0.6, 0, (d - 0.05) / 2);
    b.box('oak', 1.2, 2.31, d - 0.02, L + 0.6, 0.09, (d - 0.02) / 2, 'y');
    b.box('oak', 0.595, 1.42, 0.02, L + 0.3, 0.095, d - 0.01, 'y');
    b.box('oak', 0.595, 0.88, 0.02, L + 0.3, 1.52, d - 0.01, 'y');
    b.box('brass', 0.014, 0.7, 0.016, L + 0.55, 0.78, d + 0.008);
    b.box('brass', 0.014, 0.3, 0.016, L + 0.55, 1.56, d + 0.008);
    b.box('oak', 0.595, 0.6, 0.02, L + 0.9, 0.095, d - 0.01, 'y');
    b.box('oak', 0.595, 0.6, 0.02, L + 0.9, 1.8, d - 0.01, 'y');
    // oven and compact oven
    for (const [y, h] of [[0.7, 0.59], [1.3, 0.49]]) {
      b.box('black', 0.592, h, 0.022, L + 0.9, y, d - 0.01);
      b.box('screen', 0.52, h - 0.17, 0.006, L + 0.9, y + 0.03, d + 0.003);
      b.box('brass', 0.46, 0.014, 0.014, L + 0.9, y + h - 0.11, d + 0.032);
      for (const s of [-1, 1]) b.box('brass', 0.012, 0.012, 0.032, L + 0.9 + s * 0.21, y + h - 0.11, d + 0.018);
      b.put(cyl(0.014, 0.014, 0.012, 14), 'brass', L + 0.72, y + h - 0.05, d + 0.006, Math.PI / 2);
      b.box('screen', 0.14, 0.03, 0.004, L + 0.95, y + h - 0.065, d + 0.003);
    }
    // base cabinets
    const bx = L + 1.2;
    const bw = W - 1.2;
    b.box('smoked', bw, 0.09, d - 0.06, bx + bw / 2, 0, (d - 0.06) / 2);
    b.box('lacquer', bw, 0.77, d - 0.02, bx + bw / 2, 0.09, (d - 0.02) / 2);
    const fr = [0.6, 0.6, bw - 1.2];
    let x = bx;
    fr.forEach((w, i) => {
      const c = x + w / 2;
      const rows = i === 0 ? [[0.095, 0.37], [0.47, 0.245], [0.72, 0.135]] : [[0.095, 0.76]];
      for (const [y, h] of rows) {
        b.box('lacquer', w - 0.005, h, 0.02, c, y, d - 0.01);
        b.box('brass', Math.min(0.3, w - 0.2), 0.012, 0.014, c, y + h - 0.045, d + 0.007);
      }
      x += w;
    });
    b.box('stone', bw + 0.01, 0.03, d + 0.02, bx + bw / 2, 0.86, (d + 0.02) / 2);
    b.box('stone', bw, 0.56, 0.014, bx + bw / 2, 0.89, 0.007);
    // hob
    b.box('screen', 0.56, 0.006, 0.48, bx + 0.32, 0.89, 0.31);
    for (const [px, pz, r] of [[-0.13, 0.12, 0.09], [0.14, 0.12, 0.07], [-0.13, -0.12, 0.07], [0.14, -0.12, 0.09]]) b.put(ring(r, 0.0015, 32), 'steel', bx + 0.32 + px, 0.8965, 0.31 + pz, Math.PI / 2);
    b.put(cyl(0.1, 0.095, 0.11, 28), 'steel', bx + 0.19, 0.953, 0.19);
    b.put(cyl(0.102, 0.102, 0.008, 28), 'steel', bx + 0.19, 1.01, 0.19);
    b.put(ball(0.014, 10), 'brass', bx + 0.19, 1.025, 0.19);
    // sink, set into the stone
    b.box('steel', 0.5, 0.005, 0.38, bx + 1.18, 0.8885, 0.32);
    b.box('black', 0.46, 0.006, 0.34, bx + 1.18, 0.8895, 0.32);
    tap(b, bx + 1.18, 0.89, 0.09, 0.34, 0.2);
    // wall cabinets, light strip, extractor
    b.box('oak', bw, 0.86, 0.33, bx + bw / 2, 1.54, 0.165, 'y');
    fr.forEach((w, i) => b.box('oak', w - 0.005, 0.85, 0.02, bx + [0.3, 0.9, 1.2 + fr[2] / 2][i], 1.545, 0.34, 'y'));
    b.box('black', 0.56, 0.03, 0.3, bx + 0.32, 1.515, 0.17);
    b.box('bulb', bw - 0.68, 0.008, 0.02, bx + 0.66 + (bw - 0.68) / 2, 1.533, 0.06);
    glow(b, bx + bw / 2, 1.42, 0.0155, bw * 1.15, 0.9);
    b.put(card(bw * 1.1, 0.7), 'glow', bx + bw / 2, 0.893, 0.2, -Math.PI / 2);
    // things on the worktop
    b.put(new THREE.BoxGeometry(0.02, 0.32, 0.22), 'oak', bx + 0.72, 1.05, 0.09, 0.14, -Math.PI / 2, 0);
    b.put(cyl(0.055, 0.05, 0.13, 20), 'ceramic', bx + 0.86, 0.955, 0.12);
    for (let i = 0; i < 4; i++) b.put(cyl(0.006, 0.006, 0.26, 6), 'oak', bx + 0.86 + (i - 1.5) * 0.02, 1.06, 0.12, 0.12 * (i - 1.5), 0, 0.12 * (i - 1.5));
    basin(b, bx + 0.76, 0.89, 0.36, 0.13, 0.13, 0.07);
    for (let i = 0; i < 4; i++) b.put(ball(0.036, 12), i % 2 ? 'rust' : 'moss', bx + 0.76 + Math.cos(i * 1.6) * 0.05, 0.94, 0.36 + Math.sin(i * 1.6) * 0.05);
    b.put(turned([[0, 0], [0.05, 0], [0.055, 0.09], [0.05, 0.09], [0, 0.08]], 18), 'clay', bx + 1.62, 0.89, 0.13);
    plant(b, bx + 1.62, 0.96, 0.13, 0.2, { leaves: 40, spread: 0.1, size: 0.05 });
  }, { prefix: 'Fix' });

  // Coffee corner on the north wall.
  b.item('coffee-corner', 3.02, 7.64, S, () => {
    const w = 1.2, d = 0.34;
    b.box('smoked', w, 0.09, d - 0.05, 0, 0, (d - 0.05) / 2);
    b.box('oak', w, 0.77, d - 0.02, 0, 0.09, (d - 0.02) / 2, 'y');
    for (const s of [-1, 1]) { b.box('oak', w / 2 - 0.005, 0.76, 0.02, (s * w) / 4, 0.095, d - 0.01, 'y'); b.box('brass', 0.014, 0.3, 0.014, s * 0.04, 0.5, d + 0.007); }
    b.box('stone', w + 0.02, 0.03, d + 0.02, 0, 0.86, (d + 0.02) / 2);
    // espresso machine
    b.soft('black', 0.24, 0.3, 0.24, -0.34, 0.92, 0.16, 0.02);
    b.box('steel', 0.22, 0.02, 0.26, -0.34, 0.895, 0.18);
    b.put(cyl(0.028, 0.028, 0.04, 16), 'steel', -0.34, 1.06, 0.29);
    b.box('smoked', 0.02, 0.02, 0.1, -0.34, 1.045, 0.34);
    for (let i = 0; i < 3; i++) b.put(turned([[0, 0], [0.025, 0], [0.036, 0.06], [0.033, 0.06], [0.022, 0.006], [0, 0.006]], 18), 'ceramic', -0.08 + i * 0.1, 0.89, 0.2);
    // open shelves
    for (const y of [1.4, 1.74]) b.box('oak', w, 0.03, 0.22, 0, y, 0.11, 'x');
    b.box('bulb', w - 0.1, 0.006, 0.014, 0, 1.394, 0.04);
    glow(b, 0, 1.24, 0.004, w * 1.2, 0.8);
    for (let i = 0; i < 5; i++) b.put(turned([[0, 0], [0.03, 0], [0.036, 0.09], [0.034, 0.09], [0.028, 0.005], [0, 0.005]], 16), i % 2 ? 'ceramic' : 'clay', -0.48 + i * 0.1, 1.43, 0.11);
    for (let i = 0; i < 6; i++) b.put(cyl(0.1, 0.07, 0.012, 24), 'ceramic', 0.28, 1.438 + i * 0.013, 0.115);
    vase(b, -0.36, 1.77, 0.11, 0.8, 'clay');
    books(b, 0.02, 0.4, 1.77, 0.11, 0.23);
  }, { prefix: 'Fix' });
  downlights(b, [[1.0, 8.6], [2.2, 8.6], [3.4, 8.6]]);
}

function niche(b) {
  const cx = 1.08;
  b.item('banquette', cx, 6.74, S, () => {
    const w = 1.62;
    b.box('oak', w, 0.38, 0.42, 0, 0, 0.21, 'x');
    b.box('smoked', w, 0.012, 0.425, 0, 0.19, 0.2125, 'x');
    b.soft('moss', w - 0.02, 0.09, 0.42, 0, 0.38, 0.215, 0.035, 0.012);
    for (let i = 0; i < 4; i++) b.put(soft(w / 4 - 0.01, 0.42, 0.09, 0.035, 0.015), 'moss', -w / 2 + (w / 4) * (i + 0.5), 0.72, 0.055, -0.06);
    b.put(pillow(0.4, 0.4, 0.15), 'rust', -0.6, 0.66, 0.2, -0.35, 0.3);
    b.put(pillow(0.38, 0.38, 0.14), 'linen', 0.62, 0.65, 0.2, -0.35, -0.3);
    print(b, 'printB', 0, 1.62, 0, 0.44, 0.58);
  });
  b.item('dining-table', cx, 7.4, S, () => {
    const top = soft(1.24, 0.034, 0.62, 0.017, 0, 2);
    b.put(top, 'oak', 0, 0.735, 0);
    for (const s of [-1, 1]) { b.box('smoked', 0.05, 0.7, 0.34, s * 0.38, 0.02, 0, 'y'); b.box('smoked', 0.06, 0.02, 0.46, s * 0.38, 0, 0, 'z'); }
    b.box('smoked', 0.76, 0.05, 0.03, 0, 0.3, 0, 'x');
    for (const s of [-1, 1]) {
      b.put(cyl(0.13, 0.1, 0.012, 32), 'ceramic', s * 0.34, 0.758, 0.14);
      b.put(cyl(0.13, 0.1, 0.012, 32), 'ceramic', s * 0.34, 0.758, -0.16);
      for (const z of [0.03, -0.05]) b.put(turned([[0, 0], [0.026, 0], [0.034, 0.08], [0.032, 0.08], [0.024, 0.005], [0, 0.005]], 16), 'showerGlass', s * 0.18, 0.752, z);
    }
    vase(b, 0, 0.752, -0.02, 0.62, 'clay');
    branches(b, 0, 0.9, -0.02, 0.26);
  });
  for (const x of [0.78, 1.38]) b.item('dining-chair', x, 8.14, N, () => chair(b), { });
  // Pendant over the table.
  b.scope({ prefix: 'Fix' }, () => {
    b.put(cyl(0.004, 0.004, 0.8, 6), 'black', cx, 2.1, 7.36);
    b.put(cyl(0.05, 0.05, 0.02, 20), 'brass', cx, 2.49, 7.36);
    b.put(turned([[0.03, 0.17], [0.09, 0.14], [0.17, 0.05], [0.2, 0], [0.196, 0], [0.165, 0.048], [0.085, 0.135], [0, 0.165]], 32), 'brass', cx, 1.6, 7.36);
    b.put(ball(0.045, 14), 'bulb', cx, 1.65, 7.36);
  });
  glow(b, cx, 1.35, 6.745, 1.9, 1.7);
}

function bedroomOne(b) {
  // Queen bed, head on the south wall.
  b.item('queen-bed', 1.72, 6.64, N, () => bed(b, 1.55, 2.0, { throwMat: 'rust', accent: 'moss', headW: 2.62 }));
  for (const x of [0.67, 2.77]) b.item('bedside', x, 6.54, N, () => nightstand(b, 0.38, 0.34));
  b.item('wardrobe-one', 3.56, 6.64, N, () => wardrobe(b, 1.0, 2.3, 0.56, 2));
  b.item('print-one', 1.72, 6.64, N, () => { print(b, 'printA', 0, 1.72, 0, 0.5, 0.62); }, { solid: false });
  b.scope({}, () => { for (const x of [0.67, 2.77]) b.put(card(1.5, 1.5), 'glow', x, 1.05, 6.634, 0, N, 0); });
  // A slim bench on the north wall for a suitcase.
  b.item('luggage-bench', 1.75, 4.06, S, () => {
    b.soft('leather', 0.9, 0.06, 0.32, 0, 0.4, 0.18, 0.025);
    for (const s of [-1, 1]) for (const z of [0.05, 0.31]) b.put(cyl(0.012, 0.012, 0.41, 8), 'brass', s * 0.4, 0.205, z);
    b.soft('taupe', 0.34, 0.09, 0.26, 0.22, 0.46, 0.18, 0.03);
  });
  b.item('rug-one', 1.9, 5.05, S, () => b.put(soft(2.5, 0.024, 1.5, 0.012), 'boucle', 0, 0.012, 0), { solid: false });
  curtains(b, 4.36, 6.6, [[4.42, 4.86], [6.36, 6.58]]);
  radiator(b, 5.63, 1.2, 0.58);
  downlights(b, [[1.2, 4.5], [2.8, 4.5]]);
}

function bedroomTwo(b) {
  // King bed facing the window and the hills.
  b.item('king-bed', 3.3, 1.52, Wst, () => bed(b, 1.8, 2.02, { throwMat: 'moss', accent: 'rust', headW: 2.5, headH: 1.12 }));
  b.item('bedside', 3.2, 0.43, Wst, () => nightstand(b, 0.32, 0.34));
  b.item('bedside', 3.2, 2.61, Wst, () => nightstand(b, 0.32, 0.34));
  for (const z of [0.45, 2.55]) b.put(card(1.4, 1.5), 'glow', 3.294, 1.1, z, 0, Wst, 0);
  b.item('print-two', 3.3, 1.52, Wst, () => { print(b, 'printB', -0.3, 1.72, 0, 0.42, 0.54); print(b, 'printA', 0.3, 1.72, 0, 0.42, 0.54); }, { solid: false });
  b.item('wardrobe-two', 2.24, 3.92, N, () => wardrobe(b, 1.5, 2.3, 0.56, 3));
  // Desk in the corner beside the window.
  b.item('desk', 0.91, 3.92, N, () => {
    b.box('oak', 1.06, 0.032, 0.5, 0, 0.72, 0.25, 'x');
    b.box('oak', 0.4, 0.13, 0.44, -0.3, 0.59, 0.24, 'x');
    b.put(ball(0.012, 10), 'brass', -0.3, 0.655, 0.47);
    for (const s of [-1, 1]) for (const z of [0.05, 0.45]) b.put(cyl(0.013, 0.01, 0.72, 8), 'oak', s * 0.49, 0.36, z);
    tableLamp(b, -0.38, 0.752, 0.17, 0.95);
    b.box('pale', 0.2, 0.02, 0.27, 0.02, 0.752, 0.29, 'z', 0.12);
    b.box('leather', 0.17, 0.014, 0.23, 0.02, 0.772, 0.29, 'z', 0.2);
    print(b, 'printA', 0.05, 1.45, 0, 0.36, 0.46);
  });
  b.item('desk-chair', 0.95, 3.1, S, () => chair(b, 'moss'));
  b.item('rug-two', 1.75, 1.5, S, () => b.put(soft(2.3, 0.024, 2.34, 0.012), 'boucle', 0, 0.012, 0), { solid: false });
  curtains(b, 0.5, 3.36, [[0.56, 1.06], [2.9, 3.3]]);
  radiator(b, 1.98, 1.4, 0.58);
  downlights(b, [[0.9, 0.9], [0.9, 2.5], [2.4, 3.0]]);
}

function bathroom(b) {
  const X0 = 3.408, Z0 = 0.258;
  b.item('shower', 4.16, Z0, S, () => {
    const w = 1.5, d = 0.94;
    b.box('stone', w, 0.022, d, 0, 0.0, d / 2);
    b.box('brass', 0.6, 0.004, 0.05, 0, 0.022, 0.12);
    // rear niche ledge
    b.box('stone', 0.6, 0.02, 0.09, 0.2, 1.05, 0.045);
    for (let i = 0; i < 3; i++) b.put(cyl(0.028, 0.028, 0.15, 16), ['clay', 'ceramic', 'lacquer'][i], 0.05 + i * 0.09, 1.145, 0.05);
    // rain head, riser, mixer, hand shower
    b.put(tube([[-0.42, 1.02, 0.03], [-0.42, 2.05, 0.03], [-0.42, 2.16, 0.1], [-0.42, 2.16, 0.4]], 0.011, 26), 'brass');
    b.put(cyl(0.13, 0.13, 0.012, 32), 'brass', -0.42, 2.13, 0.42);
    b.put(cyl(0.024, 0.024, 0.24, 16), 'brass', -0.42, 1.02, 0.045, 0, 0, Math.PI / 2);
    b.put(tube([[-0.3, 1.02, 0.05], [-0.22, 0.6, 0.1], [-0.2, 0.9, 0.09], [-0.22, 1.5, 0.05]], 0.006, 26), 'brass');
    b.put(cyl(0.035, 0.03, 0.02, 18), 'brass', -0.22, 1.55, 0.06, 1.1);
    // glass screen, open at the east end
    b.scope({ prefix: 'Glass', node: 'shower' }, () => b.box('showerGlass', 1.0, 2.02, 0.01, -0.25, 0.022, d - 0.01));
    b.box('brass', 1.0, 0.018, 0.022, -0.25, 2.04, d - 0.01);
    b.box('brass', 0.018, 2.04, 0.022, -0.744, 0.02, d - 0.01);
    b.box('brass', 0.014, 0.014, d, 0.24, 2.042, d / 2);
  }, { prefix: 'Fix', contact: false });

  b.item('vanity', X0, 1.86, E, () => {
    const w = 1.0, d = 0.46;
    b.box('oak', w, 0.42, d - 0.02, 0, 0.36, (d - 0.02) / 2, 'x');
    for (const y of [0.363, 0.573]) { b.box('oak', w - 0.005, 0.204, 0.02, 0, y, d - 0.01, 'x'); b.box('brass', 0.3, 0.012, 0.014, 0, y + 0.165, d + 0.007); }
    b.box('stone', w + 0.02, 0.03, d + 0.02, 0, 0.78, (d + 0.02) / 2);
    basin(b, 0, 0.81, 0.25, 0.25, 0.17, 0.12);
    tap(b, 0, 0.81, 0.055, 0.27, 0.16);
    mirror(b, 'mirrorBath', 0.72, 1.0, 1.12);
    b.put(cyl(0.028, 0.028, 0.13, 18), 'lacquer', 0.36, 0.875, 0.12);
    b.soft('towel', 0.2, 0.06, 0.3, -0.37, 0.81, 0.24, 0.025);
    b.soft('towel', 0.19, 0.06, 0.29, -0.37, 0.868, 0.24, 0.025);
    for (const s of [-1, 1]) { b.box('brass', 0.05, 0.05, 0.03, s * 0.45, 1.6, 0.015); b.put(cyl(0.026, 0.026, 0.24, 18), 'shade', s * 0.45, 1.63, 0.06); }
    glow(b, 0, 1.62, 0.006, 2.1, 1.7);
  }, { prefix: 'Fix' });

  b.item('toilet', 5.842, 0.86, Wst, () => toilet(b), { prefix: 'Fix' });
  b.item('towel-rail', 5.842, 1.72, Wst, () => {
    for (const s of [-1, 1]) b.put(cyl(0.013, 0.013, 1.1, 12), 'brass', s * 0.23, 1.25, 0.06);
    for (let i = 0; i < 7; i++) b.put(cyl(0.008, 0.008, 0.46, 10), 'brass', 0, 0.78 + i * 0.16, 0.06, 0, 0, Math.PI / 2);
    towel(b, 0.02, 1.6, 0.1, 0.36, 0.5);
  }, { prefix: 'Fix', contact: false });
  b.item('stool', 5.63, 1.98, S, () => {
    b.put(cyl(0.16, 0.16, 0.035, 30), 'oak', 0, 0.44, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.09; b.put(cyl(0.013, 0.01, 0.43, 8), 'oak', Math.cos(a) * 0.11, 0.215, Math.sin(a) * 0.11); }
    b.soft('towel', 0.22, 0.06, 0.18, 0, 0.458, 0, 0.025);
  });
  downlights(b, [[4.1, 0.75], [4.9, 1.4], [4.1, 1.9], [5.4, 0.9]]);
}

function guestWc(b) {
  b.item('wc-toilet', 1.988, 7.155, E, () => {
    toilet(b, 0.81);
  }, { prefix: 'Fix' });
  b.item('wc-basin', 3.1, 6.748, S, () => {
    b.box('stone', 0.5, 0.09, 0.25, 0, 0.76, 0.125);
    basin(b, 0, 0.85, 0.135, 0.15, 0.1, 0.085);
    b.put(tube([[0.18, 0.85, 0.05], [0.18, 1.03, 0.05], [0.14, 1.06, 0.08], [0.08, 1.05, 0.11]], 0.009, 18), 'brass');
    b.put(cyl(0.018, 0.018, 0.2, 14), 'brass', 0, 0.66, 0.12);
    b.put(ring(0.27, 0.011, 56), 'brass', 0, 1.55, 0.014);
    b.put(cyl(0.268, 0.268, 0.008, 56), 'mirrorWc', 0, 1.55, 0.008, Math.PI / 2);
    glow(b, 0, 1.55, -0.002, 1.3, 1.3);
  }, { prefix: 'Fix' });
  b.item('wc-paper', 2.62, 7.562, N, () => {
    b.box('brass', 0.14, 0.012, 0.09, 0, 0.72, 0.045);
    b.put(cyl(0.05, 0.05, 0.1, 20), 'sheet', 0, 0.665, 0.06, 0, 0, Math.PI / 2);
  }, { prefix: 'Fix', solid: false });
  downlights(b, [[2.6, 7.15], [3.5, 7.15]]);
}

function hall(b) {
  // Built-in wardrobe wall in the closet zone.
  b.item('wardrobe-wall', 5.85, 5.24, Wst, () => wardrobe(b, 2.52, 2.46, 0.6, 5));
  // Console and round mirror at the quiet end.
  b.item('console', 5.85, 3.22, Wst, () => {
    b.box('oak', 0.9, 0.035, 0.28, 0, 0.8, 0.14, 'x');
    b.box('oak', 0.86, 0.12, 0.25, 0, 0.68, 0.13, 'x');
    for (const s of [-1, 1]) for (const z of [0.03, 0.25]) b.put(cyl(0.011, 0.009, 0.68, 8), 'brass', s * 0.42, 0.34, z);
    b.put(ring(0.33, 0.012, 64), 'brass', 0, 1.5, 0.018);
    b.put(cyl(0.328, 0.328, 0.01, 64), 'mirrorHall', 0, 1.5, 0.01, Math.PI / 2);
    tableLamp(b, 0.3, 0.835, 0.14, 0.95);
    vase(b, -0.28, 0.835, 0.14, 0.9);
    branches(b, -0.28, 1.05, 0.14, 0.36);
    basin(b, 0.02, 0.835, 0.15, 0.09, 0.09, 0.045);
    glow(b, 0.3, 1.25, 0.002, 1.3, 1.3);
  });
  b.item('hall-print', 4.18, 6.1, E, () => print(b, 'printB', 0, 1.5, 0, 0.48, 0.64), { solid: false });
  downlights(b, [[4.7, 3.2], [4.7, 4.6], [4.7, 5.9]]);
}

function entry(b) {
  b.item('bench', 5.85, 7.52, Wst, () => {
    const w = 1.4;
    b.box('oak', w, 0.05, 0.36, 0, 0.4, 0.18, 'x');
    for (const s of [-1, 1]) b.box('oak', 0.05, 0.4, 0.34, s * (w / 2 - 0.025), 0, 0.18, 'y');
    b.soft('leather', w - 0.03, 0.05, 0.35, 0, 0.45, 0.18, 0.022);
    // back panel with pegs
    b.box('oak', w, 1.42, 0.018, 0, 0.5, 0.01, 'x');
    b.box('oak', w, 0.03, 0.22, 0, 1.92, 0.11, 'x');
    for (let i = 0; i < 6; i++) b.put(cyl(0.011, 0.014, 0.085, 12), 'brass', -w / 2 + 0.14 + i * 0.224, 1.68, 0.06, Math.PI / 2 - 0.2);
    // a scarf, a coat, snow boots below
    b.put(drape(0.36, 0.92, 4, 0.03), 'taupe', 0.42, 1.66, 0.12);
    b.put(drape(0.13, 0.95, 2, 0.02), 'rust', -0.12, 1.68, 0.11);
    for (const x of [-0.38, -0.24]) {
      b.soft('leather', 0.09, 0.24, 0.11, x, 0.02, 0.15, 0.035);
      b.soft('leather', 0.09, 0.1, 0.24, x, 0.02, 0.22, 0.04);
      b.box('black', 0.095, 0.022, 0.25, x, 0, 0.22);
    }
    b.soft('linen', 0.4, 0.22, 0.26, 0.36, 0, 0.19, 0.04);
    b.soft('moss', 0.36, 0.09, 0.2, -0.36, 1.95, 0.11, 0.04);
  });
  b.item('entry-mirror', 4.18, 7.86, E, () => {
    mirror(b, 'mirrorEntry', 0.46, 1.6, 0.36);
  }, { solid: false });
  b.item('mat', 5.3, 9.24, S, () => b.box('taupe', 0.56, 0.012, 0.8, 0, 0, 0), { solid: false });
  downlights(b, [[5.0, 7.3], [5.0, 8.3], [5.0, 9.2]]);
}

function balcony(b) {
  const lounge = () => {
    // back at z = 0 (facade), 0.6 deep
    const w = 0.62;
    for (const s of [-1, 1]) {
      b.box('smoked', 0.045, 0.58, 0.045, s * (w / 2 - 0.022), 0, 0.045, 'y');
      b.box('smoked', 0.045, 0.58, 0.045, s * (w / 2 - 0.022), 0, 0.57, 'y');
      b.box('smoked', 0.065, 0.028, 0.6, s * (w / 2 - 0.022), 0.58, 0.31, 'z');
    }
    b.box('smoked', w, 0.05, 0.55, 0, 0.25, 0.31, 'x');
    b.box('smoked', w - 0.06, 0.36, 0.03, 0, 0.42, 0.03, 'x');
    b.soft('linen', w - 0.1, 0.13, 0.52, 0, 0.3, 0.33, 0.05, 0.015);
    b.put(soft(w - 0.12, 0.42, 0.12, 0.05, 0.02), 'linen', 0, 0.62, 0.11, -0.16);
    b.soft('boucle', 0.3, 0.03, 0.5, 0.05, 0.445, 0.34, 0.014);
    b.soft('boucle', 0.3, 0.3, 0.03, 0.05, 0.16, 0.605, 0.014);
  };
  b.item('balcony-chair', -0.02, 10.12, Wst, lounge);
  b.item('balcony-chair', -0.02, 11.1, Wst, lounge);
  b.item('balcony-table', -0.32, 10.61, S, () => {
    b.put(cyl(0.16, 0.16, 0.022, 30), 'stone', 0, 0.48, 0);
    b.put(cyl(0.014, 0.014, 0.46, 10), 'brass', 0, 0.24, 0);
    b.put(cyl(0.13, 0.13, 0.014, 28), 'brass', 0, 0.008, 0);
    for (const s of [-1, 1]) b.put(turned([[0, 0], [0.028, 0], [0.036, 0.07], [0.033, 0.07], [0.025, 0.006], [0, 0.006]], 16), 'clay', s * 0.06, 0.491, 0.03);
  });
  b.item('balcony-planter', -0.62, 7.86, S, () => {
    b.box('smoked', 1.0, 0.42, 0.34, 0, 0, 0, 'x');
    b.box('soil', 0.94, 0.01, 0.28, 0, 0.415, 0);
    // three small spruces
    for (const [x, h] of [[-0.32, 0.62], [0, 0.85], [0.32, 0.55]]) {
      for (let k = 0; k < 5; k++) b.put(new THREE.ConeGeometry(0.17 * (1 - k * 0.17), h * 0.34, 9), 'leaf', x, 0.5 + h * (0.12 + k * 0.17), 0, 0, k * 0.4, 0);
    }
  });
  b.item('lantern', -0.98, 12.9, S, () => {
    b.box('black', 0.18, 0.02, 0.18, 0, 0, 0);
    b.box('black', 0.18, 0.02, 0.18, 0, 0.34, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box('black', 0.012, 0.32, 0.012, x * 0.08, 0.02, z * 0.08);
    b.put(cyl(0.035, 0.035, 0.14, 16), 'bulb', 0, 0.09, 0);
    b.put(ring(0.05, 0.005, 20), 'black', 0, 0.4, 0);
  });
  // Wall lamp between the doors.
  b.item('balcony-lamp', 0, 10.12, Wst, () => {
    b.box('brass', 0.07, 0.2, 0.02, 0, 1.75, 0.01);
    b.put(cyl(0.045, 0.045, 0.16, 18), 'shade', 0, 1.85, 0.08);
    glow(b, 0, 1.75, 0.004, 1.8, 1.8);
  }, { solid: false });
}

export function buildFurniture(b) {
  const rooms = { living, kitchen, niche, wc: guestWc, bed1: bedroomOne, bed2: bedroomTwo, bath: bathroom, hall, entry, balcony };
  for (const [id, fn] of Object.entries(rooms)) {
    const r = ROOMS.find((q) => q.id === id);
    b.clip = bbox(r.polygon);
    b.scope({ room: id, prefix: 'Furn', node: '' }, () => fn(b));
  }
  b.clip = null;
}

/** Lamp positions for the lighting rig; `low: false` is left out on phones. */
export const FIXTURES = [
  { room: 'living', position: [4.12, 1.5, 12.62], power: 1.0 },
  { room: 'living', position: [2.2, 1.8, 10.95], power: 0.9, low: false },
  { room: 'kitchen', position: [2.3, 1.95, 8.75], power: 0.95 },
  { room: 'niche', position: [1.08, 1.5, 7.36], power: 0.7, low: false },
  { room: 'bed2', position: [2.75, 1.2, 1.9], power: 0.9 },
  { room: 'bed1', position: [1.9, 1.5, 5.6], power: 0.9 },
  { room: 'bath', position: [4.35, 2.05, 1.6], power: 0.85 },
  { room: 'hall', position: [4.65, 1.85, 4.4], power: 0.85 },
  { room: 'entry', position: [4.85, 1.85, 8.2], power: 0.85 },
  { room: 'wc', position: [3.0, 1.95, 7.2], power: 0.4 },
  { room: 'bed2', position: [0.9, 1.35, 3.35], power: 0.5 },
  { room: 'balcony', position: [-0.35, 1.85, 10.2], power: 0.45 },
];
