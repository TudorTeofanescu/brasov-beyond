// The everyday places of the neighbourhood on the map: glyph markers, street names, block numbers, small
// wayside crosses, and the walk from the nearest stop to the block. World.js makes the buttons, engine.js calls place().

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box } from './dressing.js';
import { groundY, project } from './relief.js';

export const KINDS = {
  shop: 'Shops', fair: 'Market', pharmacy: 'Pharmacies', sport: 'Sport', church: 'Churches', cross: 'Wayside crosses', park: 'Parks', play: 'Playgrounds', school: 'Schools', stop: 'Bus stops', trail: 'Trail heads',
};
export const SUBS = [
  { id: 'near-all', label: 'All', kinds: Object.keys(KINDS) }, { id: 'near-shops', label: 'Shops', kinds: ['shop', 'fair', 'pharmacy'] }, { id: 'near-sport', label: 'Sport', kinds: ['sport'] },
  { id: 'near-churches', label: 'Churches', kinds: ['church'] }, { id: 'near-crosses', label: 'Crosses', kinds: ['cross'], view: 'view-crosses' }, { id: 'near-parks', label: 'Parks', kinds: ['park', 'play', 'trail'] },
  { id: 'near-schools', label: 'Schools', kinds: ['school'] }, { id: 'near-transport', label: 'Transport', kinds: ['stop'] },
];
const PATHS = {
  shop: 'M3 6h10l-1 8H4zM5.5 6V4.5a2.5 2.5 0 0 1 5 0V6', fair: 'M2 6l1.5-3h9L14 6zM3 6v8M13 6v8M2 9h12', pharmacy: 'M6 2h4v4h4v4h-4v4H6v-4H2V6h4z', sport: 'M2 6v4M4 4.5v7M4 8h8M12 4.5v7M14 6v4',
  church: 'M8 1v4M6.5 2.5h3M3 14V9l5-4 5 4v5zM7 14v-3h2v3', cross: 'M8 1.5v13M4 5h8M5.5 14.5h5', park: 'M8 14.5V9M8 2a3.6 3.6 0 0 1 2.4 6.3H5.6A3.6 3.6 0 0 1 8 2z', play: 'M2.5 14L5 3h6l2.5 11M6.5 3v7M9.5 3v7M6 10h4',
  school: 'M2 6.5L8 3l6 3.5L8 10zM4.5 8v3.5c2 1.6 5 1.6 7 0V8', stop: 'M3.5 3h9v8.5h-9zM3.5 7.5h9M5.5 11.5v2M10.5 11.5v2', trail: 'M4 14.5V2l7 2.5-7 2.5M8 14.5h4',
};
export function glyph(kind) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATHS[kind]); s.append(p);
  return s;
}

const WALK = [[823, 245], [811, 250], [802, 262], [808, 265], [829, 278], [841, 285], [850, 291], [841, 315]]; // from the stop to the lane beside the block

export function createNearby({ host, items, uniforms, onPickable }) {
  const group = new THREE.Group();
  const pen = document.createElement('canvas').getContext('2d');
  const widthOf = (t, font) => { pen.font = font; return pen.measureText(t).width; };
  const FONT = '500 14px "Instrument Sans", Arial, sans-serif';
  const marks = items.map(({ p, el }) => { const [x, z] = project(p.lat, p.lon); return { p, el, x, z, y: groundY(x, z), up: 0.006, w: 0, state: '' }; });

  // --- small crosses, a little larger than life
  const crosses = marks.filter((m) => m.p.kind === 'cross');
  if (crosses.length) {
    const wood = [.20, .13, .08], geo = mergeGeometries([box(2.2, 0.6, 2.2, 0, 0, 0, [.42, .41, .38]), box(0.42, 5, 0.42, 0, 0.6, 0, wood), box(2.6, 0.4, 0.4, 0, 3.7, 0, wood), box(3.4, 0.22, 1.5, 0, 5.6, 0, [.42, .15, .09])].map((g) => { g.computeVertexNormals(); return g; }));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0x3a2208 });
    for (const m of crosses) { const c = new THREE.Mesh(geo, mat); c.position.set(m.x, m.y, m.z); c.scale.setScalar(0.0027); c.castShadow = true; group.add(c); m.up = 0.018; }
  }
  // --- the walk from the stop
  const steps = [];
  for (let i = 1; i < WALK.length; i++) { const [ax, az] = WALK[i - 1], [bx, bz] = WALK[i], n = Math.round(Math.hypot(bx - ax, bz - az) / 3.2); for (let k = 0; k < n; k++) steps.push([(ax + (bx - ax) * k / n) / 1000, (az + (bz - az) * k / n) / 1000]); }
  const dots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0007, 0.0007, 0.0002, 12), new THREE.MeshBasicMaterial({ color: 0xffbf52 }), steps.length), T = new THREE.Matrix4();
  steps.forEach(([x, z], i) => dots.setMatrixAt(i, T.makeTranslation(x, groundY(x, z) + 0.00035, z)));
  dots.computeBoundingSphere(); dots.visible = false; group.add(dots);

  // --- street names and block numbers, once the quarter is there
  const signs = [], pool = [];
  function setPlan(names, blocks) {
    for (const [name, list] of names) for (const flat of list) {
      const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push([flat[i] / 1000, flat[i + 1] / 1000]);
      let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const n = Math.max(1, Math.round(len / 0.09)); let want = len / n / 2, run = 0;
      for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az); while (want <= run + l && l) { const t = (want - run) / l, x = ax + (bx - ax) * t, z = az + (bz - az) * t; signs.push({ text: name, x, z, y: groundY(x, z), dx: (bx - ax) / l, dz: (bz - az) / l, main: /^Bulevard|Carpaților|Tâmpei|Jepilor/.test(name), own: name === 'Strada Carpenului' }); want += len / n; } run += l; }
    }
    for (const [text, x, z] of blocks) signs.push({ text, block: true, x: x / 1000, z: z / 1000, y: 0 });
    for (const s of signs) s.w = widthOf(s.text, s.block ? '600 11px "Instrument Sans", Arial, sans-serif' : '500 12px "Instrument Sans", Arial, sans-serif') + (s.block ? 8 : 6);
  }
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const meets = (q, list) => list.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]);

  /** view: { camera, eye, W, H, dist, quarter, topAt, blocked, slow, current, walk, active(p), wide } ; taken: boxes already used */
  function place(view, taken) {
    const { camera, eye, W, H, dist, current } = view, hits = [];
    const at = (x, y, z, out) => { out.set(x, y, z).project(camera); out.sx = (out.x * 0.5 + 0.5) * W; out.sy = (-out.y * 0.5 + 0.5) * H; return out.z < 1; };
    dots.visible = view.walk && view.quarter > 0.5 && dist < 0.8;
    for (const m of marks) {
      m.d = Math.hypot(eye.x - m.x, eye.y - m.y, eye.z - m.z);
      m.on = m.p === current || m.p === view.called || (view.active(m.p) && m.d < (view.wide ? 7 : m.p.big ? 2 : m.p.kind === 'cross' ? 1.7 : 1.1));
      m.score = (m.p === current ? -100 : m.p === view.called ? -50 : 0) + m.d - (m.p.big ? 0.25 * dist + 0.05 : 0) - (m.state ? 0.03 : 0);
    }
    for (const m of [...marks].sort((p, q) => p.score - q.score)) {
      let state = '';
      if (m.on) {
        const top = view.topAt(m.x, m.z), y = Math.max(m.y + m.up, top ? top + 0.002 : 0);
        const seen = at(m.x, y, m.z, v) && v.sx > 14 && v.sx < W - 14 && v.sy > 30 && v.sy < H - 8;
        if (view.slow) m.hidden = m.p !== current && m.p !== view.called && view.blocked(v.set(m.x, y, m.z)); 
        if (seen && !m.hidden) {
          at(m.x, y, m.z, v); const x = Math.round(v.sx), yy = Math.round(v.sy);
          if (!m.w) m.w = Math.min(256, widthOf(m.p.name, FONT) + 14);
          const g = [x - 18, yy - 40, x + 18, yy - 2], named = [x - 18, yy - 40, x + 18 + m.w, yy - 2]; m.tx = x; m.ty = yy - 44;
          const wants = m.p === current || dist < 0.42 || (m.p.big && dist < 1.5) || (view.wide && m.p.big && dist < 3);
          if (m.p === current || m.p === view.called || !meets(g, taken)) {
            state = wants && named[2] < W - 6 && (m.p === current || !meets(named, taken)) ? 'named' : 'glyph';
            const q = state === 'named' ? named : g; taken.push(q); m.box = q; hits.push(m);
            m.el.style.transform = `translate(${x - 18}px, ${yy - 38}px)`;
          }
        }
      }
      if (state !== m.state) { m.state = state; m.el.classList.toggle('is-off', !state); m.el.classList.toggle('is-named', state === 'named'); }
      m.el.classList.toggle('is-current', m.p === current); m.el.classList.toggle('is-hover', m.p === view.hovered);
    }
    // names along the streets
    let used = 0; const shown = new Map();
    if (view.quarter > 0.6 && dist < 1.15) for (const s of signs.map((q) => { q.d = Math.hypot(eye.x - q.x, eye.z - q.z) + (q.own ? -0.08 : 0); return q; }).filter((q) => q.d < (q.block ? 0.55 : 1.3) && (q.block ? dist < 0.5 : dist < 0.62 || q.main || q.own)).sort((p, q) => p.d - q.d)) {
      if (used >= 26) break;
      if (s.block && !s.y) s.y = view.topAt(s.x, s.z) || groundY(s.x, s.z);
      if (!at(s.x, s.y + 0.001, s.z, v) || v.sx < 30 || v.sx > W - 30 || v.sy < 40 || v.sy > H - 20) continue;
      let turn = 0;
      if (!s.block) {
        if (!at(s.x - s.dx * 0.012, s.y, s.z - s.dz * 0.012, a) || !at(s.x + s.dx * 0.012, s.y, s.z + s.dz * 0.012, b)) continue;
        turn = Math.atan2(b.sy - a.sy, b.sx - a.sx); if (Math.hypot(b.sx - a.sx, b.sy - a.sy) < 7) continue; if (turn > Math.PI / 2) turn -= Math.PI; if (turn < -Math.PI / 2) turn += Math.PI;
        if ((shown.get(s.text) || []).some(([x, y]) => Math.hypot(x - v.sx, y - v.sy) < 230)) continue;
      }
      const c = Math.abs(Math.cos(turn)), n = Math.abs(Math.sin(turn)), hw = (s.w * c + 16 * n) / 2, hh = (s.w * n + 16 * c) / 2, q = [v.sx - hw, v.sy - hh, v.sx + hw, v.sy + hh];
      if (meets(q, taken)) continue;
      const wx = v.sx, wy = v.sy; if (view.blocked(v.set(s.x, s.y + 0.001, s.z), true)) continue;
      taken.push(q); if (!s.block) (shown.get(s.text) || shown.set(s.text, []).get(s.text)).push([wx, wy]);
      const el = pool[used] || (pool[used] = host.appendChild(document.createElement('span'))); used++;
      const cls = s.block ? 'world__sign world__sign--block' : 'world__sign'; if (el.className !== cls) el.className = cls; if (el.textContent !== s.text) el.textContent = s.text;
      el.style.transform = `translate(${wx.toFixed(1)}px, ${wy.toFixed(1)}px) translate(-50%, -50%) rotate(${turn.toFixed(3)}rad)`;
    }
    for (let i = used; i < pool.length; i++) if (pool[i].className !== 'world__sign is-off') pool[i].className = 'world__sign is-off';
    onPickable(hits);
  }
  return { group, marks, place, setPlan, of: (p) => marks.find((m) => m.p === p), counts: () => ({ signs: signs.length }) };
}
