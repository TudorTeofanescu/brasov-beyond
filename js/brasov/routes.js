// Hiking and bike routes draped on the relief, and the small huts of the
// mountain cabins. The lines are approximate: see the header of data/brasov.js.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundY, project } from './relief.js';

const STEP = 0.03; // km between samples along a line

const VERT = /* glsl */ `
  attribute vec3 aPrev, aNext; attribute vec2 aLine; // aLine: side, km from the start
  uniform vec2 uRes; uniform float uWide;
  varying float vSide, vKm;
  vec4 clip(vec3 p){ vec4 v = modelViewMatrix * vec4(p, 1.); v.xyz *= .985; return projectionMatrix * v; } // drawn slightly nearer, so the ground does not swallow it
  void main(){
    vec4 a = clip(aPrev), b = clip(aNext), c = clip(position);
    vec2 d = b.xy / max(b.w, .01) * uRes - a.xy / max(a.w, .01) * uRes;
    d = length(d) > 1e-4 ? normalize(d) : vec2(1., 0.);
    c.xy += vec2(-d.y, d.x) * aLine.x * uWide / uRes * c.w;
    vSide = aLine.x; vKm = aLine.y; gl_Position = c;
  }`;
// A light core on a dark casing: it has to read on snow as well as on forest.
const FRAG = /* glsl */ `
  uniform vec3 uColor, uCase; uniform float uAlpha, uDash, uDots, uShown, uLen;
  varying float vSide, vKm;
  void main(){
    if (vKm > uShown * uLen) discard;
    float across = abs(vSide), t = fract(vKm / uDash), ft = fwidth(vKm / uDash), fs = fwidth(vSide);
    float duty = mix(.66, .5, uDots);
    float on = smoothstep(0., ft * 1.2, t) * (1. - smoothstep(duty, duty + ft * 1.2, t));
    float core = on * (1. - smoothstep(.56, .56 + fs * 1.3, across));
    float rim = (1. - smoothstep(1. - fs * 1.3, 1., across)) * .62;
    gl_FragColor = vec4(mix(uCase, uColor, core), uAlpha * max(core, rim));
    #include <colorspace_fragment>
  }`;

export function buildRoutes(routes) {
  const group = new THREE.Group(), res = new THREE.Vector2(1, 1);
  const brass = new THREE.Color(0xd8a548), snow = new THREE.Color(0xf2efe8), mist = new THREE.Color(0xa9b6b0), ink = new THREE.Color(0x0d1513);
  const list = routes.map((r) => {
    // even samples along the line, rounded a little at the corners
    const curve = new THREE.CatmullRomCurve3(r.path.map((p) => { const [x, z] = project(...p); return new THREE.Vector3(x, 0, z); }), false, 'centripetal');
    const n = Math.max(12, Math.ceil(curve.getLength() / (r.short ? 0.008 : STEP))), pts = curve.getSpacedPoints(n);
    pts.forEach((p) => { p.y = groundY(p.x, p.z) + (r.short ? 0.006 : 0.012); });
    const pos = [], prev = [], next = [], line = [], idx = [];
    let km = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)];
      if (i) km += p.distanceTo(a);
      for (const side of [-1, 1]) { pos.push(p.x, p.y, p.z); prev.push(a.x, a.y, a.z); next.push(b.x, b.y, b.z); line.push(side, km); }
      if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); }
    });
    const geo = new THREE.BufferGeometry();
    for (const [name, data, size] of [['position', pos, 3], ['aPrev', prev, 3], ['aNext', next, 3], ['aLine', line, 2]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    geo.setIndex(idx);
    const bike = r.kind === 'bike';
    const make = (depthTest) => new THREE.ShaderMaterial({
      uniforms: { uRes: { value: res }, uWide: { value: 3 }, uColor: { value: bike ? snow.clone() : brass.clone() }, uCase: { value: ink }, uAlpha: { value: 0 }, uDash: { value: 0.1 }, uDots: { value: bike ? 1 : 0 }, uShown: { value: 1 }, uLen: { value: km } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide,
    });
    // Behind a ridge the chosen route stays visible as a faint trace.
    const front = new THREE.Mesh(geo, make(true)), back = new THREE.Mesh(geo, make(false));
    back.renderOrder = 3; front.renderOrder = 4;
    group.add(back, front);
    const box = new THREE.Box3().setFromPoints(pts);
    return { r, bike, pts, box, front, back, alpha: 0, shown: 1, goal: 0, lead: false };
  });

  return {
    group, list,
    of: (r) => list.find((l) => l.r === r),
    size(w, h) { res.set(w, h); },
    /** Eases every line to its state. Returns true while something still moves. */
    update(dt, { dist, winter, calm, state, hot }) {
      let moving = false;
      const dash = Math.pow(2, Math.round(Math.log2(dist * 0.011)));
      for (const l of list) {
        const s = state(l.r); // 0 hidden, 1 quiet, 2 plain, 3 chosen
        if (s === 3 && !l.lead) l.shown = calm ? 1 : 0;
        l.lead = s === 3;
        const resting = l.bike ? 1 - 0.12 * winter : 1; // bike trails rest in winter
        l.goal = [0, 0.5, 0.95, 1][s] * (s === 3 ? 1 : resting);
        const k = calm ? 1 : 1 - Math.exp(-dt * 5);
        l.alpha += (l.goal - l.alpha) * k;
        if (Math.abs(l.goal - l.alpha) > 0.01) moving = true; else l.alpha = l.goal;
        if (l.shown < 1) { l.shown = Math.min(1, l.shown + dt / 2.4); moving = true; }
        l.front.visible = l.alpha > 0.01; l.back.visible = l.front.visible && l.lead;
        const px = [2, 2.2, 3.2, 4.6][s] * (l.r === hot ? 1.45 : l.r.short ? 1.2 : 1) * Math.min(1.5, res.y / 850 + 0.15);
        for (const m of [l.front, l.back]) {
          const u = m.material.uniforms;
          u.uWide.value = px * 2; u.uDash.value = l.bike ? dash * 0.55 : dash; u.uShown.value = l.shown;
          if (l.bike) u.uColor.value.copy(snow).lerp(mist, winter);
          u.uAlpha.value = m === l.front ? l.alpha : l.alpha * 0.28;
        }
      }
      return moving;
    },
  };
}

/** One hut, built around a footprint 1 wide. Clone the group; the materials are shared. */
export function buildHut() {
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z).toNonIndexed();
  const wood = mergeGeometries([box(1, 0.62, 0.72, 0, 0, 0), new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 0.6)]), { depth: 0.72, bevelEnabled: false }).translate(0, 0.62, -0.36)]);
  const slab = (s) => new THREE.BoxGeometry(0.88, 0.09, 0.92).rotateZ(-s * Math.atan2(0.6, 0.5)).translate(s * 0.29, 0.95, 0);
  const roof = mergeGeometries([slab(1), slab(-1)]);
  const glass = mergeGeometries([[-0.24, 0.2], [0.24, 0.2], [0, 0.72]].map(([x, y]) => new THREE.PlaneGeometry(0.22, 0.24).translate(x, y + 0.12, 0.372)));
  const mats = {
    wood: new THREE.MeshStandardMaterial({ color: 0x6b4730, emissive: 0x3a2414, emissiveIntensity: 0.6, roughness: 0.9 }),
    roof: new THREE.MeshStandardMaterial({ color: 0xb5553a, emissive: 0x5c2415, emissiveIntensity: 0.6, roughness: 0.8 }),
    glass: new THREE.MeshBasicMaterial({ color: 0xffc56b, toneMapped: false }),
  };
  const day = new THREE.Color(0x35424a), lit = new THREE.Color(0xffc56b);
  return {
    make() { const g = new THREE.Group(); g.add(new THREE.Mesh(wood, mats.wood), new THREE.Mesh(roof, mats.roof), new THREE.Mesh(glass, mats.glass)); return g; },
    mood(evening) { mats.glass.color.copy(day).lerp(lit, evening); },
  };
}
