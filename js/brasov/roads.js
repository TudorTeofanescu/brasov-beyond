// The roads that lead into the neighbourhood and out to the region: ribbons on the relief with their names beside
// them. What they are: `access` in data/brasov.js. Their lines: access-data.js. Both come after the map has started.

import * as THREE from 'three';
import { groundY, project } from './relief.js';
import { roads as LINES } from './access-data.js';

const VERT = /* glsl */ `
  attribute vec3 aPrev, aNext; attribute vec2 aLine; // aLine: side, km from the start
  uniform vec2 uRes; uniform float uWide, uOff;
  varying float vSide, vKm;
  vec4 clip(vec3 p){ vec4 v = modelViewMatrix * vec4(p, 1.); v.xyz *= .985; return projectionMatrix * v; }
  void main(){
    vec4 a = clip(aPrev), b = clip(aNext), c = clip(position);
    vec2 d = b.xy / max(b.w, .01) * uRes - a.xy / max(a.w, .01) * uRes;
    d = length(d) > 1e-4 ? normalize(d) : vec2(1., 0.);
    c.xy += vec2(-d.y, d.x) * (aLine.x * uWide + uOff * 2.) / uRes * c.w;
    vSide = aLine.x; vKm = aLine.y; gl_Position = c;
  }`;
const FRAG = /* glsl */ `
  uniform vec3 uColor, uCase; uniform float uAlpha, uShown;
  varying float vSide, vKm;
  void main(){
    if (vKm > uShown) discard;
    float across = abs(vSide), f = fwidth(vSide);
    float core = 1. - smoothstep(.6, .6 + f * 1.3, across), rim = (1. - smoothstep(1. - f * 1.3, 1., across)) * .7;
    gl_FragColor = vec4(mix(uCase, uColor, core), uAlpha * max(core, rim));
    #include <colorspace_fragment>
  }`;
export const COLOURS = { arrival: 0xf08a5d, bus: 0x8fbfe6, regional: 0xf4ead2 };
// Lines that share a street run side by side: how far each keeps from the middle, in pixels.
const LANE = { 'arr-airport': -4.5, 'bus-31': 4.5, 'bus-32': 8.5 };
// Where along the line its destination is written.
const DEST = { arrival: 0.05, bus: 0.3, regional: 0.62, 'arr-airport': 0.3, 'arr-bucharest': 0.3, 'arr-station': 0.12, 'bus-32': 0.12, 'reg-bran': 0.55, 'reg-poiana': 0.55, 'reg-gura-diham': 0.9 };

export function buildRoads(entries, host) {
  const group = new THREE.Group(), res = new THREE.Vector2(1, 1), ink = new THREE.Color(0x0d1513);
  const list = [], names = [];
  for (const r of entries) for (const [part, [, steps, runs]] of (LINES[r.id] || []).entries()) {
    const raw = []; let x = 0, z = 0;
    for (let i = 0; i < steps.length; i += 2) raw.push([(x += steps[i]) / 1000, (z += steps[i + 1]) / 1000]);
    // short pieces, so that the ribbon follows the ground
    const pts = [], kms = []; let km = 0;
    raw.forEach(([ax, az], i) => {
      if (i) { const [bx, bz] = raw[i - 1], l = Math.hypot(ax - bx, az - bz), n = Math.max(1, Math.ceil(l / 0.04)); for (let k = 1; k <= n; k++) { const px = bx + (ax - bx) * k / n, pz = bz + (az - bz) * k / n; pts.push(new THREE.Vector3(px, groundY(px, pz) + 0.008, pz)); kms.push(km + l * k / n); } km += l; } else { pts.push(new THREE.Vector3(ax, groundY(ax, az) + 0.008, az)); kms.push(0); }
    });
    const pos = [], prev = [], next = [], line = [], idx = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      for (const side of [-1, 1]) { pos.push(p.x, p.y, p.z); prev.push(a.x, a.y, a.z); next.push(b.x, b.y, b.z); line.push(side, kms[i]); }
      if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); }
    });
    const geo = new THREE.BufferGeometry();
    for (const [name, data, size] of [['position', pos, 3], ['aPrev', prev, 3], ['aNext', next, 3], ['aLine', line, 2]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    geo.setIndex(idx);
    const make = (depthTest) => new THREE.ShaderMaterial({
      uniforms: { uRes: { value: res }, uWide: { value: 6 }, uOff: { value: LANE[r.id] || 0 }, uColor: { value: new THREE.Color(COLOURS[r.kind]) }, uCase: { value: ink }, uAlpha: { value: 0 }, uShown: { value: 1e9 } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide,
    });
    const front = new THREE.Mesh(geo, make(true)), back = new THREE.Mesh(geo, make(false));
    const rank = { regional: 0, arrival: 1, bus: 2 }[r.kind]; back.renderOrder = 1; front.renderOrder = 2 + rank * 0.1;
    front.visible = back.visible = false; group.add(back, front);
    const at = (d) => { let i = 1; while (i < kms.length - 1 && kms[i] < d) i++; return pts[i]; };
    // the name of a stretch comes from the map; a number stands in where a road has no name
    const nameAt = (i) => { const d = kms[i], q = runs.find((s) => d >= s[0] - 0.03 && d <= s[1] + 0.03); return q ? [q[2], q[3]].filter(Boolean).join(', ') : ''; };
    for (const [a, b, name, ref] of runs) if (b - a > (r.id === 'arr-way-in' ? 0.2 : r.kind === 'regional' ? 1.2 : 0.4)) names.push({ r, text: r.kind === 'regional' ? ref || name : name || ref, spots: [0.5, 0.3, 0.7].map((t) => at(a + (b - a) * t)), len: b - a });
    if (r.dest && !part) { const t = DEST[r.id] ?? DEST[r.kind]; names.push({ r, text: r.dest, dest: true, spots: [t, t + 0.12, Math.max(0.02, t - 0.15)].map((s) => at(km * s)), len: 99 }); }
    list.push({ r, part, pts, kms, km, front, back, nameAt, alpha: 0, shown: 1e9, lead: false, box: new THREE.Box3().setFromPoints(pts) });
  }
  const pen = document.createElement('canvas').getContext('2d');
  for (const n of names) {
    pen.font = n.dest ? '600 14px "Instrument Sans", Arial, sans-serif' : '500 13px "Instrument Sans", Arial, sans-serif';
    n.w = Math.ceil(pen.measureText(n.text).width) + 18; n.spot = 0; n.on = false;
    n.el = document.createElement('span'); n.el.className = `world__road world__road--${n.r.kind}${n.dest ? ' world__road--dest' : ''} is-off`; n.el.textContent = n.text; host.append(n.el);
  }
  const v = new THREE.Vector3(), meets = (q, l) => l.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]);
  let boxes = [];

  return {
    group, list, get boxes() { return boxes; },
    of: (r) => list.filter((l) => l.r === r),
    size(w, h) { res.set(w, h); },
    /** Eases every ribbon to its state: 0 hidden, 1 quiet, 2 plain, 3 chosen. True while something still moves. */
    update(dt, { dist, calm, state, hot }) {
      let moving = false;
      const street = Math.min(1, Math.max(0, (dist - 0.3) / 0.5)); // at street level the real streets are enough
      for (const l of list) {
        const s = state(l.r), lead = s === 3;
        if (lead && !l.lead) l.shown = calm ? 1e9 : 0;
        l.lead = lead;
        const goal = [0, 0.42 * street, 0.9, 1][s], k = calm ? 1 : 1 - Math.exp(-dt * 5);
        l.alpha += (goal - l.alpha) * k;
        if (Math.abs(goal - l.alpha) > 0.01) moving = true; else l.alpha = goal;
        if (l.shown < l.km) { l.shown += dt * l.km / 2.2; moving = true; if (l.shown >= l.km) l.shown = 1e9; }
        l.front.visible = l.alpha > 0.01; l.back.visible = l.front.visible && lead;
        const px = ([2.6, 2.8, 3.5, 5.4][s] + (l.r.id === 'arr-way-in' && s > 1 ? 1.8 : 0) + (l.r === hot ? 1.4 : 0)) * Math.min(1.4, res.y / 850 + 0.15);
        for (const m of [l.front, l.back]) { const u = m.material.uniforms; u.uWide.value = px * 2; u.uShown.value = l.shown; u.uAlpha.value = m === l.front ? l.alpha : l.alpha * 0.3; }
      }
      return moving;
    },
    /** Names beside the roads. A name that shows keeps its spot as long as it fits. */
    place({ camera, W, H, dist, slow, state, blocked, hush }, taken) {
      boxes = []; const said = new Set();
      const order = names.map((n) => { const s = hush ? 0 : state(n.r); n.s = s; n.score = -s * 10 - (n.dest ? 5 : 0) - (n.r.id === 'arr-way-in' ? 6 : 0) - (n.on ? 2 : 0) - Math.min(1, n.len / 10); return n; }).sort((a, b) => a.score - b.score);
      let count = 0;
      for (const n of order) {
        const want = n.s && count < 16 && !said.has(n.text) && (n.dest ? (n.s > 1 || (n.r.kind === 'regional' && dist > 7)) : n.s === 3 ? dist < n.len * 9 : n.s === 2 && n.r.id === 'arr-way-in' ? dist < 30 : dist < n.len * (n.r.kind === 'regional' ? 7 : n.s === 2 ? 5 : 3.2));
        let box = null;
        if (want) for (let t = 0; t < 3 && !box; t++) {
          const i = (n.spot + t) % 3; v.copy(n.spots[i]).project(camera);
          if (v.z > 1) continue;
          const x = Math.round((v.x * 0.5 + 0.5) * W), y = Math.round((-v.y * 0.5 + 0.5) * H), q = [x - n.w / 2, y - 37, x + n.w / 2, y - 12];
          if (q[0] < 6 || q[2] > W - 6 || q[1] < 6 || q[3] > H - 6 || meets(q, taken)) continue;
          if (slow || i !== n.spot) n.hidden = blocked(n.spots[i]);
          if (n.hidden) continue;
          n.spot = i; box = q;
        }
        if (box) { count++; said.add(n.text); taken.push(box); boxes.push({ box, r: n.r, text: n.text }); n.el.style.transform = `translate(${box[0]}px, ${box[1]}px)`; }
        if (n.on !== !!box) { n.on = !!box; n.el.classList.toggle('is-off', !box); }
      }
    },
  };
}
