// The ground of Racadau as a painted plan: grass, paths, asphalt, bays, crossings, pitches. One picture covers
// the whole quarter; a second, sharp one is repainted around the point the camera looks at. The relief's own
// material shows them (js/brasov/relief.js), so nothing floats and nothing flickers.

import * as THREE from 'three';

// [summer, winter]. In winter streets are cleared and damp, the rest lies under snow.
const C = {
  yard: ['#6d7a48', '#ccd5dd'], forest: ['#3c4a2b', '#8b989a'], grass: ['#728449', '#d3dbe2'], park: ['#6b8444', '#d0dae0'], garden: ['#7c8a4c', '#d2d9de'],
  school: ['#8d8c7e', '#c3c9cd'], play: ['#a8714c', '#c0a897'], pitch: ['#5c7f58', '#a9bdb4'], lot: ['#6b6d6d', '#858b90'], paved: ['#b3a791', '#c0bdb6'], water: ['#3f6670', '#8fa7b1'], church: ['#a59c86', '#c9cbca'],
  bare: ['#8f8874', '#c3c6c6'], heath: ['#737b4c', '#c6ced2'], works: ['#7f7f78', '#a9afb2'], walk: ['#aaa595', '#aeb2b2'], kerb: ['#c9c5b8', '#d9dde0'], road: ['#55585a', '#62686d'], minor: ['#626563', '#757b7f'],
  foot: ['#b5a98f', '#a79f92'], path: ['#927a56', '#a3988a'], steps: ['#bdb4a0', '#b9b5ad'], line: ['#e9e6da', '#eef0ef'], shade: ['rgba(20,24,16,.30)', 'rgba(52,64,80,.30)'],
};
const AREA = { 0: 'forest', 1: 'grass', 2: 'park', 3: 'garden', 4: 'school', 5: 'play', 6: 'pitch', 7: 'lot', 8: 'paved', 9: 'water', 10: 'church', 11: 'bare', 12: 'heath', 13: 'works' };

export function createPlan({ data, bays, lamps, uniforms, low, box, home }) {
  const { buildings, lines, areas, points } = data;
  let winter = uniforms.uSnow.value > 0.5;
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, t, g: c.getContext('2d') }; };
  const FW = box.e - box.w, FH = box.s - box.n, far = make(low ? 2048 : 4096, Math.round(((low ? 2048 : 4096) * FH) / FW)), near = make(low ? 1024 : 2048, low ? 1024 : 2048);
  const byKind = (...k) => lines.filter((l) => k.includes(l.kind));
  const order = [byKind(9, 7), byKind(8), byKind(6), byKind(5, 4), byKind(3), byKind(2), byKind(1), byKind(0)];
  const crossings = points.filter((p) => p.kind === 1).map((p) => {
    const [x, z] = p.pts[0]; let d = 1e9, a = 0, w = 0.006, hit = null;
    for (const l of lines) if (l.kind < 3) for (let i = 1; i < l.pts.length; i++) {
      const [ax, az] = l.pts[i - 1], [bx, bz] = l.pts[i], n = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / n)), q = Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z);
      if (q < d) { d = q; a = Math.atan2(bz - az, bx - ax); w = l.width; hit = l; }
    }
    return d < 0.006 && hit ? { x, z, a, w } : null;
  }).filter(Boolean);

  function draw({ g, c }, x0, z0, w, h, fine) {
    const s = winter ? 1 : 0, k = c.width / w, col = (n) => C[n][s], x1 = x0 + w, z1 = z0 + h;
    const seen = (b, m = 0.012) => b[0] - m < x1 && b[2] + m > x0 && b[1] - m < z1 && b[3] + m > z0;
    const trace = (p, close) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); if (close) g.closePath(); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.setLineDash([]); g.fillStyle = col('yard'); g.fillRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, (c.height / h), -x0 * k, (-z0 * c.height) / h); g.lineJoin = g.lineCap = 'round';
    const lay = (a) => {
      trace(a.pts, true); g.fillStyle = col(AREA[a.kind]); g.fill();
      if ([5, 8, 10].includes(a.kind)) { g.lineWidth = 0.0004; g.strokeStyle = col('kerb'); g.stroke(); }
    };
    for (const a of areas) if (a.kind < 5 && a.kind !== 3 || a.kind > 9) if (seen(a.box)) lay(a);
    // pavements beside the streets, then everything you can walk or drive on
    g.lineCap = 'butt';
    for (const l of byKind(0, 1, 2)) if (seen(l.box)) { trace(l.pts); g.lineWidth = l.width + 0.0042; g.strokeStyle = col('walk'); g.stroke(); }
    for (const a of areas) if ([3, 5, 6, 7, 8, 9].includes(a.kind) && seen(a.box)) lay(a);
    if (fine) for (const a of areas) if (a.kind === 8 && seen(a.box)) { // the slabs of the pietonala
      g.save(); trace(a.pts, true); g.clip(); g.strokeStyle = s ? 'rgba(90,86,78,.25)' : 'rgba(80,70,52,.28)'; g.lineWidth = 0.00012;
      const an = Math.atan2(-0.36, 0.165), ca = Math.cos(an), sa = Math.sin(an), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, R = w;
      const st = 0.0036, bu = Math.round((cx * ca + cz * sa) / st) * st, bv = Math.round((-cx * sa + cz * ca) / st) * st;
      g.beginPath(); for (let q = -R; q < R; q += st) { const u = bu + q, v = bv + q; g.moveTo(u * ca - (bv - R) * sa, u * sa + (bv - R) * ca); g.lineTo(u * ca - (bv + R) * sa, u * sa + (bv + R) * ca); g.moveTo((bu - R) * ca - v * sa, (bu - R) * sa + v * ca); g.lineTo((bu + R) * ca - v * sa, (bu + R) * sa + v * ca); } g.stroke(); g.restore();
    }
    for (const l of order.flat()) {
      if (!seen(l.box)) continue; trace(l.pts);
      const n = l.kind, name = n < 2 ? 'road' : n === 2 ? 'road' : n < 6 && n !== 3 ? 'minor' : n === 3 ? 'paved' : n === 6 ? 'foot' : n === 8 ? 'steps' : 'path';
      g.lineCap = n < 3 ? 'butt' : 'round';
      if (fine && n < 6 && n !== 3) { g.lineWidth = l.width + 0.0005; g.strokeStyle = col('kerb'); g.stroke(); }
      if (n === 7 && !fine) g.globalAlpha = 0.75;
      g.lineWidth = l.width; g.strokeStyle = col(name); g.stroke(); g.globalAlpha = 1;
      if (n === 8) { g.lineCap = 'butt'; g.setLineDash([0.00018, 0.0004]); g.strokeStyle = 'rgba(70,62,50,.75)'; g.stroke(); g.setLineDash([]); }
    }
    // junctions: repaint the asphalt so that no kerb crosses a street
    g.lineCap = 'round'; for (const l of [...byKind(4, 5), ...byKind(2, 1, 0)]) if (seen(l.box)) { trace(l.pts); g.lineWidth = l.width - 0.0002; g.strokeStyle = col(l.kind > 3 ? 'minor' : 'road'); g.stroke(); }
    g.lineCap = 'butt';
    for (const l of byKind(0, 1)) if (seen(l.box)) { trace(l.pts); g.lineWidth = 0.00022; g.strokeStyle = col('line'); g.setLineDash([0.003, 0.0045]); g.stroke(); g.setLineDash([]); }
    for (const l of byKind(20)) if (seen(l.box)) { trace(l.pts); g.lineWidth = 0.0035; g.strokeStyle = col('bare'); g.stroke(); g.lineWidth = 0.002; g.strokeStyle = col('water'); g.stroke(); }
    if (fine) {
      g.strokeStyle = col('line'); g.lineWidth = 0.00013; g.beginPath();
      for (const [x, z, a, deep] of bays) if (x > x0 && x < x1 && z > z0 && z < z1) { const ca = Math.cos(a), sa = Math.sin(a), u = deep ? 0.0029 : 0.0013, v = deep ? 0.0011 : 0.0024; g.moveTo(x - u * ca + v * sa, z - u * sa - v * ca); g.lineTo(x - u * ca - v * sa, z - u * sa + v * ca); }
      g.stroke();
    }
    g.fillStyle = col('line');
    for (const q of crossings) if (seen([q.x, q.z, q.x, q.z])) { g.save(); g.translate(q.x, q.z); g.rotate(q.a); for (let v = -q.w / 2 + 0.0004; v < q.w / 2 - 0.0003; v += 0.001) g.fillRect(-0.0015, v, 0.003, 0.0005); g.restore(); }
    for (const a of areas) if (a.kind === 6 && seen(a.box)) { g.save(); trace(a.pts, true); g.clip(); g.lineWidth = 0.0008; g.strokeStyle = col('line'); g.stroke(); const cx = (a.box[0] + a.box[2]) / 2, cz = (a.box[1] + a.box[3]) / 2; g.lineWidth = 0.0002; g.beginPath(); g.arc(cx, cz, 0.003, 0, 7); g.stroke(); g.restore(); }
    // a soft darkness where walls meet the ground
    g.strokeStyle = col('shade'); g.fillStyle = col('shade');
    for (const b of buildings) if (seen(b.box)) for (const e of fine ? [0.0036, 0.0016] : [0.003]) { trace(b.pts, true); g.lineWidth = e; g.stroke(); }
    if (home && seen([836e-3, 352e-3, 836e-3, 352e-3], 0.1)) { trace(home, true); g.lineWidth = 0.0024; g.strokeStyle = '#d8a548'; g.stroke(); }
  }

  // pools of lamp light
  const glow = make(1024, Math.round((1024 * FH) / FW));
  { const g = glow.g, k = 1024 / FW; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, glow.c.height); g.globalCompositeOperation = 'lighter';
    const dot = document.createElement('canvas'); dot.width = dot.height = 32; const d = dot.getContext('2d'), gr = d.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(0.4, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); d.fillStyle = gr; d.fillRect(0, 0, 32, 32);
    for (const [x, z, s] of lamps) { const r = 0.0135 * s * k; g.drawImage(dot, (x - box.w) * k - r, (z - box.n) * k - r, 2 * r, 2 * r); } glow.t.colorSpace = THREE.NoColorSpace; }

  const paintFar = () => { draw(far, box.w, box.n, FW, FH, false); far.t.needsUpdate = true; };
  paintFar();
  uniforms.uPlan.value = far.t; uniforms.uPlanBox.value.set(box.w, box.n, FW, FH); uniforms.uGlow.value = glow.t; uniforms.uNear.value = near.t;
  let at = { x: 1e9, z: 1e9, size: 0 }, when = -1e9;
  return {
    /** Keep the sharp picture under the eye. x, z: where to look. dist: how far the camera is. */
    follow(x, z, dist, force) {
      const w = uniforms.uSnow.value > 0.5; if (w !== winter) { winter = w; paintFar(); at.size = 0; }
      if (dist > 0.75) { uniforms.uNearBox.value.set(0, 0, 0, 0); at.size = 0; return; }
      const size = Math.min(low ? 0.6 : 0.9, Math.max(low ? 0.2 : 0.26, dist * 2.8)), now = performance.now();
      const late = Math.hypot(x - at.x, z - at.z) > at.size * 0.16 || Math.abs(Math.log(size / (at.size || 1e-3))) > 0.42;
      if (!late || (!force && at.size && now - when < 220)) return;
      when = now; at = { x, z, size };
      draw(near, x - size / 2, z - size / 2, size, size, true); near.t.needsUpdate = true;
      uniforms.uNearBox.value.set(x - size / 2, z - size / 2, size, size);
    },
    dispose() { far.t.dispose(); near.t.dispose(); glow.t.dispose(); },
  };
}
