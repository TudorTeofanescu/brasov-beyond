// Renderer, camera, light, pins and pointer handling for the Brasov relief.

import * as THREE from 'three';
import { BOUNDS, EX, buildPlinth, buildTerrain, groundY, project } from './relief.js';
import { buildDressing, buildSnowfall } from './dressing.js';
import { buildHut, buildRoutes } from './routes.js';
import { buildCity } from './city.js';
import { buildSky } from './sky.js';
import { createFlight } from './flight.js';
import { createNearby } from './nearby.js';
import { BOX as QUARTER } from './quarter-box.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const near = (from, to) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return from + d; };

export function createEngine(o) {
  const { canvas, stage, labels, places, views, touch, still, phone, homeBlock } = o;
  const low = touch || (navigator.hardwareConcurrency || 8) <= 2;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const fog = (scene.fog = new THREE.FogExp2(0x0d1513, 0.02));
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 220);
  const U = { uSnow: { value: o.season === 'winter' ? 1 : 0 }, uEve: { value: o.evening }, uT: { value: 0 }, uPx: { value: 800 },
    uDetail: { value: 0 }, uAir: { value: 0 }, uTown: { value: null }, uTownBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uFogD: { value: 0 }, uFogC: { value: fog.color },
    uQuarter: { value: 0 }, uPlan: { value: null }, uNear: { value: null }, uGlow: { value: null }, uPlanBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uNearBox: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; U.uPlan.value = U.uNear.value = U.uGlow.value = blank;
  const HOME = [homeBlock.lat, homeBlock.lon];

  const plinth = buildPlinth();
  scene.add(buildTerrain({ low, uniforms: U }), plinth);
  const dressing = buildDressing({ low, uniforms: U, home: HOME });
  dressing.tick(1.6); // a settled pose for people who prefer no motion
  scene.add(dressing.group);
  const city = buildCity({ low, uniforms: U, quarter: QUARTER, home: HOME });
  const heaven = buildSky(U);
  scene.add(city.group, heaven.mesh);
  const snowfall = buildSnowfall(U, low ? 260 : 700);
  scene.add(snowfall);
  const routes = buildRoutes(places.filter((p) => p.path)), hut = buildHut();
  scene.add(routes.group);
  // The roads in and out come over the wire once the map stands.
  let roads = null, roadsAsked = null;
  const fetchRoads = () => (roadsAsked ||= import('./roads.js').then(({ buildRoads }) => {
    if (gone) return;
    roads = buildRoads(o.access, stage.querySelector('.world__pins')); roads.size(W, H); scene.add(roads.group); dirty = true; wake();
  }).catch((err) => console.warn('World map: the roads could not be loaded.', err)));

  // --- light: raking sun from the west, cool sky above
  const sun = new THREE.DirectionalLight(0xffffff, 1), sky = new THREE.HemisphereLight(0xffffff, 0x000000, 1), fill = new THREE.DirectionalLight(0x9fb8d8, 0.3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 1024 : 4096);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  sun.target.position.set(-0.8, 0, 3);
  fill.position.set(6, 9, -10);
  scene.add(sun, sun.target, sky, fill);
  const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
  const trail = new THREE.MeshStandardMaterial({ roughness: 0.5 }); // heads of the bike pins, grey in winter
  // Shadows follow the eye: broad over the whole relief, fine over the houses.
  const haze = { near: new THREE.Color(), far: new THREE.Color() }; // seen from outside, and from the air
  const shade = { x: -0.8, z: 3, half: 11 };
  function focusShadow(x, z, half) {
    if (half > 9) { x = -0.8; z = 3; half = 11; }
    if (Math.hypot(x - shade.x, z - shade.z) < shade.half * 0.22 && Math.abs(Math.log(half / shade.half)) < 0.35) return;
    Object.assign(shade, { x, z, half });
    sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld();
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half }); sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.0018 * half; sun.shadow.bias = -0.0006 * Math.min(1, half / 6);
    relight();
  }
  function relight() {
    const e = U.uEve.value, w = U.uSnow.value;
    const az = (285 + 10 * e) * RAD, elv = (40 - 21 * e) * RAD;
    sun.position.set(Math.sin(az) * Math.cos(elv), Math.sin(elv), -Math.cos(az) * Math.cos(elv)).multiplyScalar(30).add(sun.target.position);
    sun.color.copy(mix(0xfff1dc, 0xffc48e, e)); sun.intensity = 3.3 - 1.25 * e - 0.6 * w * (1 - e);
    sky.color.copy(mix(0xd9e6f2, 0x8fb0dc, e)); sky.groundColor.copy(mix(0x5b5a4c, 0x1a2230, e)); sky.intensity = (1.05 - 0.25 * w * (1 - e) + 0.02 * e) * (1 + 0.45 * quarterOn * (1 - e));
    fill.intensity = 0.35 + 0.1 * e;
    haze.near.copy(mix(0x3a4a4c, 0x111b1f, e)); haze.far.copy(mix(0x8fa3ad, 0x2b2a35, e)); fog.color.copy(haze.near).lerp(haze.far, U.uAir.value);
    renderer.toneMappingExposure = 0.95 + (0.3 + 0.5 * (1 - w)) * e;
    hut.mood(e); trail.color.copy(mix(0xf2efe8, 0xa9b6b0, w)); trail.emissive.copy(mix(0x8f8d86, 0x55605b, w));
    heaven.mood(e, w, sun.position, sun.target.position);
    renderer.shadowMap.needsUpdate = true;
  }
  let quarterOn = 0; // how far the street-level model has faded in
  relight();
  // Season and hour glide to their goals.
  const goalMood = { snow: U.uSnow.value, eve: U.uEve.value };

  // --- pins
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8a548, emissive: 0xc98a2c, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.4 });
  const headGeo = new THREE.SphereGeometry(1, 16, 12), stemGeo = new THREE.CylinderGeometry(1, 0.6, 1, 8).translate(0, 0.5, 0);
  // A short walk has its named pin where it leads, and a second, nameless one a few steps from the door.
  // Pointed at from the list or the keyboard: only then may a hidden pin come up. Nothing moves under the hand.
  const isCalled = (q) => !!hover?.far && q.p === hover.p && !q.start;
  const pins = [...places.map((p) => [p, false]), ...places.filter((p) => p.short && p.pin).map((p) => [p, true])].map(([p, start]) => {
    const at = start ? doorstep(p.path) : p.pin || (p.kind === 'home' ? HOME : o.pinAt[p.id]);
    const [x, z] = project(...(at || [p.lat, p.lon]));
    const foot = new THREE.Vector3(x, groundY(x, z), z);
    const mat = p.kind === 'bike' ? trail : brass, cabin = p.kind === 'cabin';
    const head = cabin ? hut.make() : new THREE.Mesh(headGeo, mat), stem = new THREE.Mesh(stemGeo, mat);
    scene.add(head, stem);
    const rank = o.priority.indexOf(p.id);
    return { p, start, foot, head, stem, cabin, trek: !!p.path, crest: city.obstacles.find((b) => b.id === p.id)?.top, top: new THREE.Vector3(), label: start ? null : labels.get(p.id), rank: rank < 0 ? (cabin ? 60 : 99) : rank, sx: 0, sy: 0, w: 0, grow: 0, side: 'up', side0: 'up', team: '', ox: 0, ox1: 0, lead: null, hid: false, blocked: false };
  }).sort((a, b) => a.rank - b.rank);
  const pinOf = (p) => pins.find((q) => q.p === p && !q.start);
  /** The point about 45 m along a path, clear of the pin of the house. */
  function doorstep(path) {
    let left = 0.045;
    for (let i = 1; i < path.length; i++) { const a = project(...path[i - 1]), b = project(...path[i]), d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d >= left) return [0, 1].map((k) => path[i - 1][k] + (path[i][k] - path[i - 1][k]) * left / d); left -= d; }
    return path[0];
  }
  let hits = []; // boxes of the markers that can be tapped now
  const nearby = createNearby({ host: stage.querySelector('.world__pins'), items: o.nearby, uniforms: U, onPickable: (l) => { hits = l; } });
  scene.add(nearby.group);

  // --- a dotted arc from the apartment to the chosen place
  const arcMat = new THREE.ShaderMaterial({
    uniforms: { uT: U.uT, uN: { value: 40 }, uA: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uT, uN, uA; varying float u; void main(){ if (u > uA) discard; float d = fract(u * uN - uT * .6);
      gl_FragColor = vec4(1., .76, .38, smoothstep(.0,.12,d) * smoothstep(.62,.5,d) * .95); #include <colorspace_fragment>
    }`.replace('#include', '\n#include'),
  });
  let arc = null;
  function drawArc(pin, dist) {
    if (arc) { scene.remove(arc); arc.geometry.dispose(); arc = null; }
    if (!pin || pin.p.kind === 'home' || pin.trek) return; // a route shows its own line
    const a = pinOf(places.find((p) => p.kind === 'home')).foot, b = pin.foot, d = a.distanceTo(b);
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, v = new THREE.Vector3().lerpVectors(a, b, t);
      const flat = v.y + Math.sin(Math.PI * t) * d * 0.16;
      v.y = Math.max(flat, groundY(clamp(v.x, BOUNDS.w, BOUNDS.e), clamp(v.z, BOUNDS.n, BOUNDS.s)) + 0.03 * Math.min(1, d) * Math.min(1, 8 * t, 8 * (1 - t)));
      pts.push(v);
    }
    arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, dist * 0.0013, 5), arcMat);
    arcMat.uniforms.uN.value = clamp(d / dist * 34, 14, 260); arcMat.uniforms.uA.value = still.matches ? 1 : 0;
    scene.add(arc);
  }

  // --- camera: a point looked at, a bearing, a height angle and a distance
  const cam = { x: 0, y: 0, z: 0, az: 0, el: 0.5, dist: 12 };
  const goal = { ...cam };
  let flight = null, idle = 99, idleT = 0, held = false;
  const viewFor = (key, foot) => {
    const v = views[key], at = foot ? [foot.x, foot.z] : project(...v.at);
    const narrow = phone() ? 1.25 : 1;
    return { x: at[0], z: at[1], y: groundY(...at) + (foot ? Math.max(0.004, v.dist * 0.02) : 0), az: v.az * RAD, el: v.el * RAD, dist: v.dist * narrow };
  };
  // The whole route in view, looked at from below its start or from the open side.
  function viewForRoute(l) {
    const a = l.pts[0], b = l.pts[l.pts.length - 1], c = l.box.getCenter(new THREE.Vector3()), s = l.box.getSize(new THREE.Vector3());
    let hi = a; for (const p of l.pts) if (p.y > hi.y) hi = p;
    const lo = hi === a ? b : a, reach = Math.hypot(s.x, s.z);
    const az = views[l.r.id] ? views[l.r.id].az * RAD : Math.atan2(lo.x - hi.x, -(lo.z - hi.z)) + 0.45;
    return { x: c.x, z: c.z, y: c.y, az, el: (views[l.r.id]?.el ?? 40) * RAD, dist: phone() ? Math.max(5, reach * 5.6) : Math.max(2.6, reach * 2.35) };
  }
  function fly(to) {
    to.az = near(cam.az, to.az);
    if (still.matches) { Object.assign(cam, to); Object.assign(goal, to); flight = null; for (const q of pins) q.side = q.side0; dirty = true; return; }
    const move = Math.hypot(to.x - cam.x, to.z - cam.z), rise = clamp(move / (0.5 * (cam.dist + to.dist)), 0, 1.6) * 0.42;
    flight = { from: { ...cam }, to, t: 0, len: clamp(1.5 + Math.log2(1 + move / 6) * 0.35, 1.5, 2.8), rise };
    idle = 0; idleT = 0;
  }
  Object.assign(cam, viewFor(phone() ? 'startPhone' : 'start'));
  if (!still.matches) { cam.dist *= 1.35; cam.az += 0.22; cam.el += 0.12; }
  Object.assign(goal, cam);
  function stopFlight() { if (flight) { flight = null; Object.assign(goal, cam); } idle = 0; idleT = 0; }

  // --- free flight. `glide` is the glider's state while someone flies, null otherwise
  const glider = createFlight({ ground: groundY, bounds: BOUNDS, obstacles: city.obstacles, tour: o.tour.map(([la, lo, up, sp]) => [...project(la, lo), up, sp]) });
  let glide = null, stick = null, drag = [0, 0], told = 0;
  const keys = new Set(), eyeNow = { pos: new THREE.Vector3(), look: new THREE.Quaternion(), on: 0 };
  const handOn = () => { if (glide?.auto) { glide.auto = false; o.onFlight({ auto: false }); } };
  const KEY = { KeyW: 'gas+', ArrowUp: 'gas+', KeyS: 'gas-', ArrowDown: 'gas-', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyQ: 'up', Space: 'up', KeyE: 'down', ShiftLeft: 'down', ShiftRight: 'down' };
  function steer(dt) {
    const k = (n) => (keys.has(n) ? 1 : 0), calm = still.matches;
    const input = { turn: k('right') - k('left'), climb: k('up') - k('down'), gas: k('gas+') - k('gas-'), dHead: drag[0], dPitch: drag[1], level: !stick && !held, flat: calm };
    if (stick) { input.turn = clamp(input.turn + stick.dx / 90, -1, 1); input.dPitch += clamp(-stick.dy / 110, -1, 1) * 0.6 * dt; }
    drag = [0, 0];
    glider.step(dt, input);
  }
  let nod = 0.8; // on the tour the gaze stays calmer than the climb
  const roll = new THREE.Euler(0, 0, 0, 'YXZ'), want = new THREE.Quaternion();
  function placeGlider(dt) {
    const g = glide, k = still.matches ? 1 : 1 - Math.exp(-dt * 2.2);
    want.setFromEuler(roll.set(g.pitch * (nod += ((g.auto ? 0.35 : 0.8) - nod) * k) - (W < H ? 0.17 : 0.22), -g.head, -g.bank));
    eyeNow.on = Math.min(1, eyeNow.on + dt / 1.6);
    // The first moments glide over from the orbit camera, still never below the ground.
    if (eyeNow.on < 1 && !still.matches) { camera.position.lerp(tmp.set(g.x, g.y, g.z), Math.max(k, eyeNow.on ** 2)); camera.quaternion.slerp(want, Math.max(k, eyeNow.on ** 2)); camera.position.y = Math.max(camera.position.y, glider.floorAt(clamp(camera.position.x, BOUNDS.w, BOUNDS.e), clamp(camera.position.z, BOUNDS.n, BOUNDS.s))); }
    else { camera.position.set(g.x, g.y, g.z); camera.quaternion.copy(want); }
    camera.near = 0.012; camera.far = 120; camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // The orbit camera keeps pace, so that leaving the flight continues from the same place.
    const c = Math.cos(g.head), d = 1.7;
    Object.assign(cam, { x: clamp(g.x + Math.sin(g.head) * d * 0.8, BOUNDS.w + 1, BOUNDS.e - 1), z: clamp(g.z - c * d * 0.8, BOUNDS.n + 1, BOUNDS.s - 1), az: near(cam.az, g.head + Math.PI), el: 0.5, dist: d });
    cam.y = groundY(cam.x, cam.z); Object.assign(goal, cam);
    eye.copy(camera.position);
    if ((told += dt) > 0.12) { told = 0; o.onFlight({ speed: g.speed * 3600, metres: (g.y / EX) * 1000 + 470, above: ((g.y - groundY(g.x, g.z)) / EX) * 1000, throttle: g.throttle, head: g.head }); }
  }

  // --- pointers. The map is `engaged` once the visitor has clicked or tapped it; until then the page keeps its gestures.
  const active = new Map();
  let pressed = null, engaged = false, moved = 0, pinch = 0, twist = 0, hover = null, mid = null, hand = '', gesture = '', slide = null, lastMove = 0, lift = 0;
  const rect = () => canvas.getBoundingClientRect();
  const TILT = [[0.06, 20], [0.15, 27], [0.4, 34], [1, 38], [3, 40], [10, 35], [40, 38], [82, 48]];
  /** The height angle that suits a distance: low over the street, higher over the region. */
  const tiltFor = (d) => { let i = 1; while (i < TILT.length - 1 && TILT[i][0] < d) i++; const [a, x] = TILT[i - 1], [b, y] = TILT[i]; return (x + (y - x) * clamp(Math.log(d / a) / Math.log(b / a), 0, 1)) * RAD; };
  const within = (b, x, z, m = 0) => x > b.w - m && x < b.e + m && z > b.n - m && z < b.s + m;
  /** How close one may come: about 64 m of ground across the picture where the streets are drawn in full. */
  const closest = (x, z) => { const street = clamp(0.032 / (Math.tan((camera.fov * RAD) / 2) * camera.aspect), 0.05, 0.2); return quarter && within(QUARTER, x, z) ? street : within({ w: -2.7, e: 2, n: -1.6, s: 2.2 }, x, z) ? Math.max(0.26, street) : 0.9; };
  const turn = (dx, dy) => { if (glide) return; stopFlight(); slide = null; goal.az -= dx * 0.0052; goal.el = clamp(goal.el + dy * 0.0042, 0.12, 1.48); dirty = true; };
  /** The point of the ground plane under a place on the screen, as the goal camera will see it. */
  function under(sx, sy, s = goal) {
    const t = Math.tan((camera.fov * RAD) / 2), nx = (((sx + shiftX) / W) * 2 - 1) * t * camera.aspect, ny = (1 - ((sy + shiftY) / H) * 2) * t;
    const e = Math.min(1.5, s.el + lift), ce = Math.cos(e), se = Math.sin(e), ca = Math.cos(s.az), sa = Math.sin(s.az);
    const y = Math.min(-0.09, -se + ny * ce), x = -sa * ce - nx * ca - ny * sa * se, z = ca * ce - nx * sa + ny * ca * se;
    const k = (se * s.dist) / -y;
    return [s.x + sa * ce * s.dist + x * k, s.z - ca * ce * s.dist + z * k];
  }
  const settle = (s) => { s.x = clamp(s.x, BOUNDS.w + 0.5, BOUNDS.e - 0.5); s.z = clamp(s.z, BOUNDS.n + 0.5, BOUNDS.s - 0.5); s.y = groundY(s.x, s.z) + Math.min(0.006, s.dist * 0.02); };
  function shiftBy(dx, dz) { goal.x += dx; goal.z += dz; settle(goal); goal.dist = Math.max(goal.dist, closest(goal.x, goal.z)); dirty = true; }
  function pan(from, to) {
    stopFlight(); const a = under(...from), b = under(...to), far = goal.dist * 0.6; const dx = clamp(a[0] - b[0], -far, far), dz = clamp(a[1] - b[1], -far, far);
    shiftBy(dx, dz); cam.x = goal.x; cam.z = goal.z;
    const now = performance.now(), dt = Math.max(8, now - lastMove) / 1000; lastMove = now;
    slide = slide ? { x: slide.x * 0.6 + (dx / dt) * 0.4, z: slide.z * 0.6 + (dz / dt) * 0.4 } : { x: 0, z: 0 };
    const v = Math.hypot(slide.x, slide.z), most = goal.dist * 0.6; if (v > most) { slide.x *= most / v; slide.z *= most / v; }
  }
  /** Zoom by a factor, towards a place on the screen or the middle. The camera leans down as it comes near. */
  function zoom(f, sx, sy) {
    if (glide) { glide.throttle = clamp(glide.throttle - Math.log(f) * 0.5, 0, 1); return; }
    stopFlight(); slide = null;
    const p = sx == null ? null : under(sx, sy), d0 = goal.dist, d1 = clamp(d0 * f, p ? Math.min(d0, closest(p[0], p[1])) : closest(goal.x, goal.z), 82), k = d1 / d0;
    if (p) { goal.x = p[0] + (goal.x - p[0]) * k; goal.z = p[1] + (goal.z - p[1]) * k; }
    goal.dist = d1; settle(goal); goal.dist = Math.max(goal.dist, Math.min(d0, closest(goal.x, goal.z)));
    goal.el = clamp(goal.el + tiltFor(goal.dist) - tiltFor(d0), 0.12, 1.48);
    if (p) { const q = under(sx, sy), far = d0 * 0.5; goal.x += clamp(p[0] - q[0], -far, far); goal.z += clamp(p[1] - q[1], -far, far); settle(goal); goal.dist = Math.max(goal.dist, Math.min(d0, closest(goal.x, goal.z))); } // leaning down must not carry the place away
    dirty = true;
  }
  const REACH = { touch: 24, mouse: 13 }, HEAD = 11;
  const toBox = (b, x, y) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]));
  const toLine = (ax, ay, bx, by, x, y) => { const ux = bx - ax, uy = by - ay, t = ux || uy ? clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy), 0, 1) : 0; return Math.hypot(ax + ux * t - x, ay + uy * t - y); };
  /** How far a place on the screen is from a marker. A pin, its name and the thin line between them count as one. */
  function farFrom(q, x, y) {
    if (q.box) return hits.includes(q) ? toBox(q.box, x, y) : 1e9;
    if (!q.on || q.gone || q.grow < 0.3) return 1e9;
    let d = Math.max(0, Math.hypot(q.sx - x, q.sy - y) - HEAD);
    if (q.boxNow) { // the name, and the gap between the name and the pin
      const b = q.boxNow, cx = clamp(q.sx, b[0], b[2]), cy = clamp(q.sy, b[1], b[3]);
      d = Math.min(d, toBox(b, x, y), toLine(q.sx, q.sy, cx, clamp((b[1] + b[3]) / 2, Math.min(q.sy, cy), Math.max(q.sy, cy)), x, y) - 5);
      d = Math.max(0, d);
    }
    return d;
  }
  /** The marker under the hand. `held` is the one already pointed at: it stays until another is clearly closer or the hand is well away. */
  function markerAt(x, y, touchy, held) {
    const reach = touchy ? REACH.touch : REACH.mouse;
    let best = null, d = reach;
    for (const list of [pins, hits]) for (const q of list) { const k = farFrom(q, x, y); if (k < d) { d = k; best = q; } }
    if (held && held !== best) { const k = farFrom(held, x, y); if (k <= reach + 7 && !(best && d < k - 6)) return held; }
    return best;
  }
  function lineAt(x, y, touchy, held) {
    let best = null, d = touchy ? 20 : 8;
    for (const b of roads?.boxes || []) if (toBox(b.box, x, y) === 0) return { p: b.r, line: [x, y], name: b.text };
    for (const l of [...routes.list, ...(roads && !glide ? roads.list : [])]) {
      if (!l.front.visible) continue;
      const jump = l.kms ? 1 : Math.max(1, Math.floor(l.pts.length / 90)), edge = held && held.p === l.r ? 4 : 0;
      let ax = NaN, ay = 0;
      for (let i = 0; i < l.pts.length; i += jump) { // the distance to each piece of the line, not only to its corners
        tmp.copy(l.pts[i]).project(camera);
        if (tmp.z > 1) { ax = NaN; continue; }
        const bx = (tmp.x * 0.5 + 0.5) * W, by = (-tmp.y * 0.5 + 0.5) * H, ux = bx - ax, uy = by - ay;
        const t = ux || uy ? clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy), 0, 1) : 0;
        const k = (Number.isNaN(ax) ? Math.hypot(bx - x, by - y) : Math.hypot(ax + ux * t - x, ay + uy * t - y)) - edge;
        ax = bx; ay = by;
        if (k < d && !blockedAt(l.pts[i])) { d = k; best = { p: l.r, line: [x, y], name: l.nameAt?.(i) || '' }; }
      }
    }
    return best;
  }
  const hit = (e, held = null) => {
    const r = rect(), x = e.clientX - r.left, y = e.clientY - r.top, touchy = e.pointerType === 'touch';
    return markerAt(x, y, touchy, held?.line ? null : held?.key) || lineAt(x, y, touchy, held?.line ? held : null);
  };
  /** What the mouse or the keyboard points at: { p, key } for a marker, { p, line: [x, y] } on a line, { p, far } from the list. */
  let aim = null, aiming = 0, leaving = 0;
  const stay = () => { clearTimeout(leaving); leaving = 0; };
  function look() {
    aiming = 0; if (!aim || active.size || gone) return;
    const q = hit(aim, hover);
    if (q || !hover) { stay(); point(q); } else leaving ||= setTimeout(() => { leaving = 0; if (aim && !active.size && !gone) point(hit(aim, hover)); }, 140); // a short grace before letting go
  }
  function point(q) {
    if (!q) stay();
    const line = q?.line ?? null;
    if (q?.p === hover?.p && !line === !hover?.line && !!q?.far === !!hover?.far && !!q?.start === !!hover?.start && !(line && hover?.line && (line[0] !== hover.line[0] || line[1] !== hover.line[1]))) return;
    hover = q ? { p: q.p, line, start: !!q.start, far: !!q.far, key: q.far || line ? null : q.boxNow !== undefined || q.box ? q : null, name: q.name } : null;
    canvas.style.cursor = q ? 'pointer' : glide ? 'move' : ''; dirty = true;
  }
  const tipEl = document.createElement('p'), tipName = document.createElement('b'), tipKind = document.createElement('span');
  tipEl.className = 'world__tip is-off'; tipEl.setAttribute('role', 'tooltip'); tipEl.append(tipName, tipKind); stage.querySelector('.world__pins').append(tipEl);
  const ringEl = document.createElement('i'); ringEl.className = 'world__ring is-off'; tipEl.before(ringEl);
  let tipFor = '', tipW = 0, tipH = 0, tipSide = '', names = [];
  /** A ring round the pin pointed at, and the name of a marker that does not show its own. Neither catches the pointer. */
  function placeTip() {
    let at = null, gap = 14, ring = null;
    if (hover && !glide) {
      const m = nearby.of(hover.p);
      if (hover.line) at = hover.line;
      else if (m) { if (m.state === 'glyph') { at = [m.tx, m.ty + 23]; gap = 22; } }
      else { const q = pins.find((k) => k.p === hover.p && k.start === hover.start); if (q?.on && !q.gone) { ring = q; if (!q.boxNow) at = [q.sx, q.sy]; } }
    }
    ringEl.classList.toggle('is-off', !ring);
    if (ring) ringEl.style.transform = `translate(${(ring.sx - 15).toFixed(1)}px, ${(ring.sy - 15).toFixed(1)}px)`;
    tipEl.classList.toggle('is-off', !at);
    if (!at) { tipFor = ''; return; }
    const [a, b] = o.tip(hover.p, hover.name), id = `${hover.p.id}|${hover.start}|${a}`;
    if (tipFor !== id) { tipFor = id; tipName.textContent = a; tipKind.textContent = hover.start ? `${b}, starts here` : b; tipW = tipEl.offsetWidth; tipH = tipEl.offsetHeight; tipSide = ''; }
    const spot = (s) => { const x = s === 'left' ? at[0] - gap - tipW : s === 'right' ? at[0] + gap : clamp(at[0] - tipW / 2, 6, Math.max(6, W - tipW - 6)), y = s === 'up' ? at[1] - gap - tipH : s === 'down' ? at[1] + gap + 8 : clamp(at[1] - tipH / 2, 6, H - tipH - 6); return [x, y, x + tipW, y + tipH]; };
    // The side that covers the least of the other names, chosen once and kept.
    if (!tipSide || spot(tipSide).some((v, i) => (i % 2 ? v < 2 || v > H - 2 : v < 2 || v > W - 2))) {
      let least = 1e9;
      for (const s of ['up', 'right', 'left', 'down']) { const q = spot(s); let c = q[0] < 4 || q[2] > W - 4 || q[1] < 4 || q[3] > H - 4 ? 1e6 : 0; for (const n of names) c += Math.max(0, Math.min(q[2], n[2]) - Math.max(q[0], n[0])) * Math.max(0, Math.min(q[3], n[3]) - Math.max(q[1], n[1])); if (c < least) { least = c; tipSide = s; } }
    }
    const [x, y] = spot(tipSide);
    tipEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  const on = (t, ev, f, opt) => { t.addEventListener(ev, f, opt); offs.push(() => t.removeEventListener(ev, f, opt)); };
  const offs = [];
  const centre = () => { const a = [...active.values()]; return a.reduce((s, p) => ({ x: s.x + p.x / a.length, y: s.y + p.y / a.length }), { x: 0, y: 0 }); };
  const angle = () => { const a = [...active.values()]; return a.length < 2 ? 0 : Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x); };
  const local = (p) => { const r = rect(); return [p.x - r.left, p.y - r.top]; };
  const spread = () => { const a = [...active.values()]; return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  on(canvas, 'pointerdown', (e) => {
    pressed = hover; aim = null; stay(); // the marker stays pointed at until the hand really drags
    active.set(e.pointerId, { x: e.clientX, y: e.clientY });
    for (const p of active.values()) { p.x0 = p.x; p.y0 = p.y; }
    if (active.size === 1) moved = 0;
    pinch = spread(); twist = angle(); mid = centre(); gesture = ''; slide = null; lastMove = performance.now();
    if (glide) { handOn(); if (e.pointerType === 'touch') stick = active.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 } : null; }
    if (e.pointerType !== 'touch') {
      if (!glide && !engaged) o.onEngage(true);
      hand = e.button === 2 || e.button === 1 || e.ctrlKey || e.shiftKey || e.metaKey ? 'turn' : 'pan';
      try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without it */ } held = true; canvas.classList.add('is-held');
    } else hand = 'pan';
    if (engaged) held = true;
  });
  on(canvas, 'contextmenu', (e) => { if (engaged || glide) e.preventDefault(); });
  on(canvas, 'pointermove', (e) => {
    const a = active.get(e.pointerId);
    if (!a) {
      if (e.pointerType === 'mouse' && !glide) { aim = { clientX: e.clientX, clientY: e.clientY, pointerType: 'mouse' }; aiming ||= requestAnimationFrame(look); } // once a frame at most
      return;
    }
    const before = [a.x, a.y], dx = e.clientX - a.x, dy = e.clientY - a.y;
    moved += Math.abs(dx) + Math.abs(dy);
    a.x = e.clientX; a.y = e.clientY;
    if (glide) {
      if (e.pointerType !== 'touch') { drag[0] += dx * 0.0032; drag[1] -= dy * 0.0026; } // the nose follows the hand
      else if (active.size >= 2) { const q = spread(); if (pinch > 0 && q > 0) zoom(pinch / q); pinch = q; } else if (stick) { stick.dx = e.clientX - stick.x; stick.dy = e.clientY - stick.y; }
      return;
    }
    if (active.size >= 2) { // two fingers: up and down together tilts, everything else moves, zooms and turns
      if (!engaged) { o.onEngage(true); held = true; }
      const c = centre(), s = spread(), w = angle(); let dw = w - twist; if (dw > Math.PI) dw -= 2 * Math.PI; if (dw < -Math.PI) dw += 2 * Math.PI;
      if (!gesture) {
        const [p, q] = [...active.values()].map((v) => [v.x - v.x0, v.y - v.y0]), mp = Math.hypot(...p), mq = Math.hypot(...q);
        if (Math.max(mp, mq) < 7 || (Math.min(mp, mq) < 4 && Math.max(mp, mq) < 26)) return; // wait until both fingers have said something
        gesture = p[1] * q[1] > 0 && Math.min(mp, mq) >= 4 && Math.abs(p[1]) > 1.4 * Math.abs(p[0]) && Math.abs(q[1]) > 1.4 * Math.abs(q[0]) ? 'tilt' : 'map';
      }
      if (gesture === 'tilt') turn(0, (c.y - mid.y) * 1.3);
      else { pan(local(mid), local(c)); slide = null; goal.az -= dw; cam.az = goal.az; if (pinch > 0 && s > 0) zoom(pinch / s, ...local(c)); }
      mid = c; pinch = s; twist = w; return;
    }
    if (e.pointerType === 'touch' && !engaged) { if (moved > 14) o.showHint('Tap the map to explore it'); return; }
    if (moved < 4) return;
    if (hover) { pressed = null; point(null); }
    if (hand === 'turn') turn(dx, dy); else pan(local({ x: before[0], y: before[1] }), local(a));
  });
  const up = (e) => {
    if (!active.delete(e.pointerId)) return;
    stick = null;
    if (e.type === 'pointerup' && active.size === 0 && moved < 8 && e.button !== 2) {
      const q = hit(e, pressed); if (e.pointerType === 'touch' && !engaged && !glide) o.onEngage(true); if (q) o.onPick(q.p);
    }
    if (active.size === 0) { held = false; canvas.classList.remove('is-held'); if (performance.now() - lastMove > 70 || still.matches) slide = null; }
    pinch = spread(); twist = angle(); mid = centre(); if (active.size) { moved = 99; slide = null; }
  };
  on(canvas, 'pointerup', up); on(canvas, 'pointercancel', up);
  // One finger belongs to the page until the map is engaged. With two fingers the map keeps the gesture.
  on(canvas, 'touchmove', (e) => { if ((glide || engaged || e.touches.length > 1) && e.cancelable) e.preventDefault(); }, { passive: false });
  on(canvas, 'pointerleave', (e) => { if (e.pointerType === 'mouse' && !active.size) { aim = null; point(null); } });
  on(stage, 'wheel', (e) => {
    if (e.target.closest?.('.world__card')) return;
    if (!glide && !engaged && !e.ctrlKey) { if (Math.abs(e.deltaY) > 3) o.showHint('Click the map first, then scroll to zoom'); return; }
    e.preventDefault();
    zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -120, 120) * (e.ctrlKey ? 0.008 : 0.0021)), ...local({ x: e.clientX, y: e.clientY }));
  }, { passive: false });
  on(canvas, 'dblclick', (e) => { if (!glide && !hit(e)) zoom(0.5, ...local({ x: e.clientX, y: e.clientY })); });
  on(stage, 'keydown', (e) => {
    if (!glide || !KEY[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('button, input') && (e.code === 'Space' || e.target.matches('input'))) return; // they keep their own keys
    keys.add(KEY[e.code]); handOn(); e.preventDefault(); e.stopPropagation();
  });
  on(window, 'keyup', (e) => { if (KEY[e.code]) keys.delete(KEY[e.code]); });
  on(window, 'blur', () => keys.clear());
  const MOVE = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyQ: 'ccw', KeyE: 'cw' }, walking = new Set();
  on(canvas, 'keydown', (e) => {
    if (glide || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = MOVE[e.code];
    if (k) { if (!engaged) o.onEngage(true); stopFlight(); slide = null; walking.add(k); dirty = true; if (still.matches) { stride(0.12); walking.clear(); } } else if (e.key === '+' || e.key === '=') zoom(0.72); else if (e.key === '-') zoom(1.38); else return;
    e.preventDefault();
  });
  on(window, 'keyup', (e) => walking.delete(MOVE[e.code]));
  on(window, 'blur', () => walking.clear()); on(canvas, 'blur', () => walking.clear());
  function stride(dt) {
    const f = (walking.has('up') ? 1 : 0) - (walking.has('down') ? 1 : 0), r2 = (walking.has('right') ? 1 : 0) - (walking.has('left') ? 1 : 0), t = (walking.has('cw') ? 1 : 0) - (walking.has('ccw') ? 1 : 0), v = goal.dist * 0.75 * dt, c = Math.cos(goal.az), s = Math.sin(goal.az);
    if (f || r2) shiftBy((-s * f - c * r2) * v, (c * f - s * r2) * v);
    if (t) goal.az += t * dt * 1.1;
    idle = 0; dirty = true;
  }
  on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); if (!gone) o.onLost(); });

  // --- size; the picture's centre moves aside for the card
  let W = 0, H = 0, shiftX = 0, shiftY = 0, wantX = 0, wantY = 0, dirty = true;
  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = W < H ? 38 : 30;
    U.uPx.value = H * renderer.getPixelRatio();
    routes.size(W, H); roads?.size(W, H);
    dirty = true;
    for (const q of pins) q.w = 0;
  }
  const ro = new ResizeObserver(resize); ro.observe(stage); resize();
  document.fonts?.ready.then(() => { for (const q of pins) q.w = 0; dirty = true; });

  // --- frame
  let current = null, seen = false, raf = 0, last = 0, gone = false, labelClock = 0;
  const tmp = new THREE.Vector3(), eye = new THREE.Vector3();
  const blockedAt = (top) => {
    for (let i = 1; i < 26; i++) {
      const t = i / 26, x = eye.x + (top.x - eye.x) * t, z = eye.z + (top.z - eye.z) * t;
      if (x < BOUNDS.w || x > BOUNDS.e || z < BOUNDS.n || z > BOUNDS.s) continue;
      if (groundY(x, z) > eye.y + (top.y - eye.y) * t + 0.01) return true;
    }
    return false;
  };
  const roofAt = (x, z) => (quarter && quarterOn > 0.5 ? quarter.topAt(x, z) : 0);
  /** Least height at a spot: over the ground, and over any roof within a few metres. */
  const floorAt = (x, z, d) => {
    if (!within(BOUNDS, x, z)) return -1e9;
    let y = groundY(x, z) + clamp(d * 0.1, 0.0035, 0.25);
    if (quarter) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const t = roofAt(x + a * 0.0035, z + b * 0.0035); if (t) y = Math.max(y, t + 0.0035); }
    return y;
  };
  function placeCamera(dt = 1) {
    // Blocks between the eye and the point looked at: the camera climbs until it sees over most of them.
    let need = 0; const reach = Math.cos(cam.el) * cam.dist, sa = Math.sin(cam.az), ca = Math.cos(cam.az);
    if (quarterOn > 0.5 && cam.dist < 0.7) for (let i = 5; i <= 16; i++) { const h2 = (i / 16) * reach, t = roofAt(cam.x + sa * h2, cam.z - ca * h2); if (t) need = Math.max(need, Math.atan2(t + 0.002 - cam.y, h2) + 0.11); }
    const to = clamp(Math.min(need, 1.02) - cam.el, 0, 1); lift += (to - lift) * (still.matches ? 1 : 1 - Math.exp(-dt * 4)); if (Math.abs(to - lift) < 0.002) lift = to; else if (mode === '') mode = 'lift';
    const e = Math.min(1.5, cam.el + lift), c = Math.cos(e), gx = cam.x + sa * c * cam.dist, gz = cam.z - ca * c * cam.dist;
    const y = Math.max(cam.y + Math.sin(e) * cam.dist, floorAt(gx, gz, cam.dist));
    camera.position.set(gx, y, gz);
    camera.lookAt(cam.x, cam.y, cam.z);
    camera.near = clamp(cam.dist * 0.04, 0.0015, 3); camera.far = cam.dist * 2 + 80;
    if (Math.abs(shiftX) + Math.abs(shiftY) > 0.5) camera.setViewOffset(W, H, shiftX, shiftY, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    eye.copy(camera.position);
  }
  // --- Racadau at street level comes over the wire only when someone goes there
  let quarter = null, asked = false;
  async function fetchQuarter() {
    asked = true; o.onLoading?.(true);
    try {
      const [{ buildRacadau }, data] = await Promise.all([import('./racadau.js'), import('./racadau-data.js')]);
      if (gone) return;
      const q = await buildRacadau({ low, uniforms: U, home: homeBlock, shops: o.fascias.map((s) => { const [x, z] = project(s.lat, s.lon); return { x, z, colour: s.colour }; }) });
      if (gone) { q.dispose(); return; }
      q.set(0, 9); scene.add(q.group); quarter = q; nearby.setPlan(data.names, data.blocks); const h = pins.find((p) => p.p.kind === 'home'); h.crest = q.homeTop;
      renderer.shadowMap.needsUpdate = true; dirty = true; wake();
    } catch (err) { console.warn('World map: the street-level model could not be loaded.', err); }
    o.onLoading?.(false);
  }
  function tendQuarter(dt, calm) {
    const p = glide ? eye : cam, close = within(QUARTER, p.x, p.z, glide ? 0.9 : 0.35) && (glide || cam.dist < 3.2);
    if (close && !asked && !(flight && flight.to.dist > 3.2)) fetchQuarter();
    const to = quarter && close ? 1 : 0;
    if (quarterOn !== to) { quarterOn = calm ? to : clamp(quarterOn + Math.sign(to - quarterOn) * dt * 1.6, 0, 1); relight(); if (mode === '') mode = 'quarter'; }
    U.uQuarter.value = quarterOn; city.inner.visible = quarterOn < 0.97; dressing.beacon.visible = quarterOn < 0.6;
    if (quarter) { quarter.set(quarterOn, glide ? 0.8 : cam.dist); if (quarterOn > 0) { if (!calm) quarter.tick(U.uT.value); const f = glide ? 0.25 : 0; quarter.plan.follow(p.x + Math.sin(glide?.head || 0) * f, p.z - Math.cos(glide?.head || 0) * f, glide ? 0.3 : cam.dist); } }
  }
  // How near the eye is to the three neighbourhoods decides whether the real streets show.
  const HEARTS = [[-0.7, -0.35], [-1.45, 0.45], [0.75, 0.35], [0.2, 0.9]].map(([x, z]) => new THREE.Vector3(x, groundY(x, z), z));
  let detail = 0, air = 0;
  function atmosphere(dt, calm) {
    let d = 1e9; for (const v of HEARTS) d = Math.min(d, v.distanceTo(eye));
    const to = 1 - smooth(5, 7, d), k = calm ? 1 : 1 - Math.exp(-dt * 3.5);
    detail += (to - detail) * k; if (Math.abs(to - detail) < 0.004) detail = to; else if (mode === '') mode = 'detail';
    U.uDetail.value = detail; city.setDetail(detail); dressing.sketch.visible = detail < 0.996;
    air += ((glide ? 1 : 0) - air) * k; if (Math.abs((glide ? 1 : 0) - air) < 0.004) air = glide ? 1 : 0; else if (mode === '') mode = 'air';
    U.uAir.value = air; fog.color.copy(haze.near).lerp(haze.far, air);
    fog.density = (0.42 / (cam.dist + 6)) * (1 - air) + 0.082 * air; U.uFogD.value = fog.density;
    heaven.set(Math.max(air, 0.55 * detail * (1 - smooth(0.35, 0.8, cam.el)), quarterOn * (1 - smooth(0.3, 0.9, cam.dist))), eye); plinth.visible = air < 0.5;
    if (glide) focusShadow(glide.x + Math.sin(glide.head) * 0.9, glide.z - Math.cos(glide.head) * 0.9, clamp((glide.y - groundY(glide.x, glide.z)) * 2.4 + 1.6, 1.8, 8)); else focusShadow(cam.x - Math.sin(cam.az) * cam.dist * 0.35, cam.z + Math.cos(cam.az) * cam.dist * 0.35, Math.max(0.16, cam.dist * (cam.dist < 0.6 ? 1.5 : 0.85)));
  }
  // --- pins that stand close together form a team: their names go to different sides, by a fixed rule
  const AROUND = ['', '-up', '-down', '-low', '-high'], L = AROUND.map((s) => `left${s}`), RR = AROUND.map((s) => `right${s}`), SIDES = ['up', 'left', 'right', 'down', ...L.slice(1), ...RR.slice(1)], STEP = { up: -36, down: 36, low: 76, high: -76 }, UP = new THREE.Vector3(0, 1, 0), ahead = new THREE.Vector3();
  /** Places to try for a name: where it is, then its own side, so that the lines of two neighbours do not cross. */
  const tries = (q) => [q.side, ...(!q.team || !q.side0 ? SIDES : q.side0[0] === 'l' ? [...L, 'up', 'down', ...RR] : q.side0[0] === 'r' ? [...RR, 'up', 'down', ...L] : [q.side0, ...SIDES])];
  const FAN = [[], ['up'], ['left', 'right'], ['left', 'up', 'right'], ['left', 'up', 'down', 'right']], ROUND_HOME = [[], ['left'], ['left', 'right'], ['left', 'down', 'right']];
  const bonds = new Set(), ranks = new Map(); let teams = [];
  function teamUp() {
    const list = pins.filter((q) => q.shows && !q.start && !q.out && !q.blocked && q.bx > -60 && q.bx < W + 60).sort((a, b) => (a.p.id < b.p.id ? -1 : 1));
    const root = new Map(list.map((q) => [q, q])), top = (q) => { while (root.get(q) !== q) q = root.get(q); return q; };
    list.forEach((a, i) => { for (let j = i + 1; j < list.length; j++) { // they join at 44 px and part at 62, so that a slow zoom does not waver
      const b = list[j], id = `${a.p.id}|${b.p.id}`, d = Math.hypot(a.bx - b.bx, a.sy - b.sy);
      if (d < (bonds.has(id) ? 62 : 44)) { bonds.add(id); root.set(top(b), top(a)); } else bonds.delete(id);
    } });
    const all = new Map(); for (const q of list) { const t = top(q); all.has(t) ? all.get(t).push(q) : all.set(t, [q]); }
    teams = [...all.values()].filter((t) => t.length > 1);
    const inTeam = new Set(teams.flat());
    for (const q of pins) if (!inTeam.has(q)) { if (q.team) q.side = q.side0 = 'up'; q.team = ''; q.ox1 = 0; }
    for (const t of teams) {
      const key = t.map((q) => q.p.id).join('|');
      // From left to right as they stand; those on one spot by their id. The order holds until two have clearly changed places.
      let order = ranks.get(key);
      if (!order || order.some((q, i) => i && order[i - 1].bx - q.bx > 16)) { order = [...t].sort((a, b) => (Math.abs(a.bx - b.bx) > 12 ? a.bx - b.bx : a.p.id < b.p.id ? -1 : 1)); ranks.set(key, order); for (const q of t) q.team = ''; }
      const home = order.find((q) => q.p.kind === 'home'), rest = order.filter((q) => q !== home), sides = (home ? ROUND_HOME : FAN)[Math.min(rest.length, home ? 3 : 4)];
      if (home) { home.team = key; home.side = home.side0 = 'up'; home.ox1 = 0; }
      rest.forEach((q, i) => { if (q.team !== key) { q.team = key; q.side = q.side0 = home && rest.length === 1 ? (q.bx > home.bx ? 'right' : 'left') : sides[i] || 'up'; } });
      // Heads that would cover each other keep 24 px apart.
      let x = -1e9; const goal = order.map((q) => (x = Math.max(q.bx, order.some((r) => r !== q && Math.hypot(r.bx - q.bx, r.sy - q.sy) < 24) ? x + 24 : q.bx)));
      const drift = home ? home.bx - goal[order.indexOf(home)] : goal.reduce((s, g, i) => s + order[i].bx - g, 0) / order.length;
      order.forEach((q, i) => { q.ox1 = q.cabin ? 0 : clamp(goal[i] + (goal.some((g, k) => Math.abs(g - order[k].bx) > 0.5) ? drift : 0) - q.bx, -40, 40); });
    }
  }
  function nameBox(q, side, big) {
    const half = q.w / 2 + 6;
    if (/left|right/.test(side)) { // straight to one side, or a step up or down from there
      const y = q.sy + (STEP[side.split('-')[1]] || 0), a = q.sx + 24, b = q.sx - 24;
      return side[0] === 'l' ? [b - 2 * half, y - 18, b, y + 18] : [a, y - 18, a + 2 * half, y + 18];
    }
    const x = clamp(q.sx, half + 2, W - half - 2);
    if (side === 'down') return [x - half, q.sy + 34, x + half, q.sy + 70];
    const y = q.sy - (big ? 18 : 14) - (q.team ? 8 : 0); return [x - half, y - 33, x + half, y + (q.team ? 3 : 7)];
  }
  /** The thin line from a pin to its name, where the name stands to one side. */
  function drawLead(q, box) {
    if (!box || (!q.team && q.side === 'up')) { if (q.lead && !q.lead.hidden) q.lead.hidden = true; return; }
    if (!q.lead) { q.lead = document.createElement('i'); q.lead.className = 'world__lead'; q.label.before(q.lead); }
    const side = q.side, bx = side[0] === 'l' ? box[2] - 6 : side[0] === 'r' ? box[0] + 6 : q.sx, by = side === 'up' ? box[3] - 3 : side === 'down' ? box[1] + 3 : (box[1] + box[3]) / 2, l = Math.hypot(bx - q.sx, by - q.sy);
    q.lead.hidden = false; q.lead.style.width = `${Math.max(0, l - 7).toFixed(1)}px`;
    const a = Math.atan2(by - q.sy, bx - q.sx); q.lead.style.transform = `translate(${(q.sx + Math.cos(a) * 7).toFixed(1)}px, ${(q.sy + Math.sin(a) * 7).toFixed(1)}px) rotate(${a.toFixed(3)}rad)`;
  }
  function placePins(slow) {
    const taken = [];
    const card = current && !phone() ? W - 400 : Infinity;
    const side0 = phone() ? null : o.listBox(); // the list of places lies over the model
    if (side0) taken.push(side0);
    for (const b of o.panels()) taken.push(b); // buttons that lie over the model
    // Where every pin stands. Nothing here depends on what is pointed at, so nothing moves under the hand.
    const calm = still.matches;
    for (const q of pins) {
      const d = (q.d = eye.distanceTo(q.foot)), isHome = q.p.kind === 'home', big = q.p === current || isHome;
      q.shows = q.p === current || (glide ? !q.trek && d < (q.p.near ? 2.4 : 11) : o.isPinned(q.p) && (!q.p.near || (detail > 0.5 && d < (o.wide() ? 6 : 3.4))) && (!q.p.short || o.grouped() || d < 5) && (!q.start || d < 5));
      q.on = q.shows || isCalled(q);
      q.grow += ((q.on ? 1 : 0) - q.grow) * (calm ? 1 : 0.14); if (Math.abs((q.on ? 1 : 0) - q.grow) < 0.004) q.grow = q.on ? 1 : 0;
      const k = (q.k = Math.max(d, 0.25) * (W < H ? 0.95 : 0.75) * q.grow), tall = Math.max(k * (big ? 0.062 : 0.042), detail > 0.5 && q.crest ? (q.crest - q.foot.y + 0.012) * q.grow : 0);
      q.top.copy(q.foot); q.top.y += tall;
      if (q.cabin) q.top.y = q.foot.y + k * (big ? 0.040 : 0.030) * 1.35;
      tmp.copy(q.top).project(camera);
      q.bx = (tmp.x * 0.5 + 0.5) * W; q.sy = (-tmp.y * 0.5 + 0.5) * H; q.out = tmp.z > 1;
      if (slow) q.blocked = !isHome && q.p !== current && blockedAt(q.top);
    }
    teamUp();
    for (const q of pins) { // pins that stand on one spot part a little, each with its own head
      const big = q.p === current || q.p.kind === 'home';
      q.ox += (q.ox1 - q.ox) * (calm ? 1 : 0.2); if (Math.abs(q.ox1 - q.ox) < 0.3) q.ox = q.ox1;
      if (q.ox) { // the head slides sideways on the screen; its foot stays where the place is
        const reach = tmp.copy(q.top).sub(eye).dot(ahead.set(0, 0, -1).transformDirection(camera.matrixWorld)), px = (2 * reach * Math.tan((camera.fov * RAD) / 2)) / H;
        q.top.addScaledVector(ahead.set(1, 0, 0).transformDirection(camera.matrixWorld), q.ox * px);
      }
      q.sx = q.bx + q.ox;
      q.head.visible = q.stem.visible = q.grow > 0.02;
      if (q.cabin) { // the hut stands on the ground and turns its lit gable to the viewer
        const w = q.k * (big ? 0.040 : 0.030);
        q.stem.visible = false;
        q.head.position.copy(q.top); q.head.position.y -= w * 1.35; q.head.scale.setScalar(w); q.head.rotation.y = Math.PI - cam.az + 0.35;
      } else { q.head.position.copy(q.top); q.head.scale.setScalar(q.k * (big ? 0.0105 : 0.0076) * (q.start ? 0.7 : q.p.short ? 1.1 : q.trek ? 0.85 : 1)); }
      const long = ahead.copy(q.top).sub(q.foot).length();
      q.stem.position.copy(q.foot); q.stem.scale.set(q.k * 0.0014, long, q.k * 0.0014); q.stem.quaternion.setFromUnitVectors(UP, ahead.normalize());
      const out = q.out || q.sx < 4 || q.sx > W - 4 || q.sy < (q.p === current ? 34 : 48) || q.sy > H - 4;
      q.gone = out || q.blocked; q.outside = out;
    }
    // The chosen place first, then home, then far away the well-known names and close by the main places and the nearest; a label that shows keeps its place.
    const score = (q) => (q.p === current ? -1e3 : 0) + (q.p.kind === 'home' && !glide ? -500 : 0) + (detail > 0.5 || glide ? q.d * 10 * (q.p.near ? 1 : 1.25) - (q.p.near || glide || q.d > 6 ? 0 : 100) : q.rank) - (q.hid ? 0 : 1.2);
    for (const q of pins) q.score = score(q);
    for (const t of teams) { const best = Math.min(...t.map((q) => q.score)); t.forEach((q, i) => { if (q.score > -400) q.score = Math.max(best, -300) + i * 0.001; }); } // neighbours are named together
    const heads = pins.filter((q) => q.on && !q.gone && !q.start), order = [...pins].sort((a, b) => a.score - b.score);
    for (const q of order) {
      if (q.start) { q.boxNow = null; continue; }
      const isHome = q.p.kind === 'home', big = q.p === current || isHome, sure = q.p === current || (isHome && !current?.path && !glide);
      if (!q.w) q.w = q.label.offsetWidth || 90;
      let box = null;
      // A main place that finds no free spot may cover the head of a lesser pin outside its team.
      if (q.shows && !q.gone) for (const strict of q.team && !q.p.near ? [true, false] : [true]) if (!box) for (const side of sure && !q.team ? ['up'] : tries(q)) {
        const b = nameBox(q, side, big), hidden = (side !== 'up' && (b[0] < 4 || b[2] > W - 4 || b[1] < 4 || b[3] > H - 4)) || (side0 && b[0] < side0[2] && b[3] > side0[1]) || q.sx > card || b[2] > card + 40;
        if (hidden || (!(sure && side === q.side) && (taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]) || (heads.some((t) => t !== q && (strict || !t.p.near || t.team === q.team) && t.sx > b[0] - 6 && t.sx < b[2] + 6 && t.sy > b[1] - 6 && t.sy < b[3] + 6))))) continue;
        box = b; q.side = side; break;
      }
      const hide = !box;
      if (!hide) taken.push(box); q.boxNow = box;
      if (q.hid !== hide) { q.hid = hide; q.label.classList.toggle('is-off', hide); }
      q.label.classList.toggle('is-current', q.p === current); q.label.classList.toggle('is-hover', hover?.p === q.p && !hover.line && !hover.start);
      if (!hide) q.label.style.transform = `translate(${Math.round(box[0] + 6)}px, ${Math.round(box[1] + 3)}px)`;
      drawLead(q, box);
      if (!hide) { const f = glide ? clamp(1.25 - q.d / (q.p.near ? 2.4 : 11), 0.35, 1) : 1; if (f !== q.fade) q.label.style.opacity = f === 1 ? '' : f.toFixed(2); q.fade = f; } else if (q.fade !== 1) { q.label.style.opacity = ''; q.fade = 1; }
    }
    names = taken.slice();
    if (current && !phone()) taken.push([W - 384, 0, W, H]);
    nearby.place({ camera, eye, W, H, dist: glide ? 0.9 : cam.dist, quarter: quarterOn, topAt: roofAt, slow, current, hovered: hover && !hover.line ? hover.p : null, called: hover?.far ? hover.p : null, walk: current?.kind === 'home', active: glide ? () => false : o.isNear, wide: o.nearWide(),
      blocked: (v, houses) => blockedAt(v) || (houses && hiddenByHouse(v)) }, taken);
    roads?.place({ camera, W, H, dist: cam.dist, slow, state: roadState, blocked: blockedAt, hush: !!glide }, taken);
    names = taken.slice(side0 ? 1 : 0); placeTip();
    if (slow && !stage.querySelector('.world__pins [tabindex="0"]:not(.is-off)')) { // one marker takes the Tab key
      const b = stage.querySelector('.world__pin:not(.is-off), .world__mark:not(.is-off)');
      if (b) { stage.querySelectorAll('.world__pins [tabindex="0"]').forEach((n) => { n.tabIndex = -1; }); b.tabIndex = 0; }
    }
  }
  const roadState = (r) => (r === current ? 3 : glide ? 0 : o.roadState(r));
  const hiddenByHouse = (v) => { if (quarterOn < 0.5) return false; const d = Math.hypot(v.x - eye.x, v.z - eye.z), n = Math.min(60, Math.ceil(d / 0.006)); for (let i = 1; i < n - 1; i++) { const t = i / n, h2 = roofAt(eye.x + (v.x - eye.x) * t, eye.z + (v.z - eye.z) * t); if (h2 > eye.y + (v.y - eye.y) * t) return true; } return false; };
  let mode = '', slow = 16, frames = 0, ratio = renderer.getPixelRatio();
  const test = { on: false, dry: false }; // stepping by hand, for tests on machines too slow to play
  function frame(now) {
    raf = 0;
    if (!seen || document.hidden || gone) return;
    if (!test.on) raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    if (low && now - last < 24) return;
    // Slow machine: trade sharpness for smoothness, in two steps.
    slow = slow * 0.95 + Math.min(400, now - last) * 0.05;
    if (++frames > 45 && slow > 55 && ratio > 0.75) { ratio = ratio > 1 ? 1 : 0.75; frames = 0; slow = 16; renderer.setPixelRatio(ratio); resize(); }
    last = now;
    const calm = still.matches;
    if (calm && !dirty && !flight && !glide && mode === '') return;
    dirty = false; mode = '';

    if (!calm) { U.uT.value += dt; dressing.tick(U.uT.value); }
    const ds = goalMood.snow - U.uSnow.value, de = goalMood.eve - U.uEve.value;
    if (Math.abs(ds) + Math.abs(de) > 0.002) {
      const k = calm ? 1 : 1 - Math.exp(-dt * 3.2);
      U.uSnow.value += ds * k; U.uEve.value += de * k; relight(); mode = 'mood';
    } else if (ds || de) { U.uSnow.value = goalMood.snow; U.uEve.value = goalMood.eve; relight(); }

    if (glide) steer(dt);
    else if (flight) {
      flight.t = Math.min(1, flight.t + dt / flight.len);
      const k = ease(flight.t), { from, to } = flight;
      for (const a of ['x', 'y', 'z', 'az', 'el']) cam[a] = from[a] + (to[a] - from[a]) * k;
      cam.dist = Math.exp(Math.log(from.dist) * (1 - k) + Math.log(to.dist) * k + Math.sin(Math.PI * k) * flight.rise);
      if (flight.t === 1) { flight = null; idle = 2; for (const q of pins) q.side = q.side0; } // once there, each name takes its best place
      Object.assign(goal, cam);
    } else {
      idle += dt;
      if (walking.size) stride(dt);
      if (slide && !held) { shiftBy(slide.x * dt, slide.z * dt); cam.x = goal.x; cam.z = goal.z; const f = Math.exp(-dt * 5); slide.x *= f; slide.z *= f; if (Math.hypot(slide.x, slide.z) < goal.dist * 0.01) slide = null; }
      if (!held && !engaged && !hover && idle > 3.5 && !calm && cam.dist > 0.6) { idleT += dt; goal.az += dt * 0.024 * Math.cos(idleT * 0.075) * Math.min(1, idleT / 2); }
      const k = calm ? 1 : 1 - Math.exp(-dt * 9);
      for (const a of ['x', 'y', 'z', 'az', 'el', 'dist']) cam[a] += (goal[a] - cam[a]) * k;
    }
    const sk = calm ? 1 : 1 - Math.exp(-dt * 4);
    shiftX += (wantX - shiftX) * sk; shiftY += (wantY - shiftY) * sk;
    if (arc && arcMat.uniforms.uA.value < 1) arcMat.uniforms.uA.value = Math.min(1, arcMat.uniforms.uA.value + dt / 2);

    if (routes.update(dt, { dist: cam.dist, winter: U.uSnow.value, calm, state: (r) => (r === current ? 3 : o.routeState(r)), hot: hover?.p }) && mode === '') mode = 'routes';

    if (roads?.update(dt, { dist: cam.dist, calm, state: roadState, hot: hover?.p }) && mode === '') mode = 'roads';

    if (glide) placeGlider(dt); else placeCamera(dt);
    tendQuarter(dt, calm);
    atmosphere(dt, calm);
    snowfall.visible = !calm && U.uSnow.value > 0.02;
    snowfall.material.uniforms.uBox.value = glide ? 1.2 : Math.max(0.12, cam.dist); if (glide) snowfall.material.uniforms.uMid.value.set(eye.x + Math.sin(glide.head) * 0.7, eye.y - 0.35, eye.z - Math.cos(glide.head) * 0.7); else snowfall.material.uniforms.uMid.value.set(cam.x, cam.y, cam.z);
    labelClock = (labelClock + 1) % 8;
    placePins(calm || labelClock === 0);
    o.needle.style.transform = `rotate(${(glide ? -glide.head : (-cam.az - Math.PI) * -1 + Math.PI) / RAD}deg)`;
    if (!test.dry) renderer.render(scene, camera);
  }
  const wake = () => { if (!raf && seen && !document.hidden && !gone) { last = performance.now(); dirty = true; raf = requestAnimationFrame(frame); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen && engaged) o.onEngage(false); if (seen) { wake(); if (!opened) { opened = true; api.show('start'); } } });
  let opened = false;
  io.observe(stage);
  const roadTimer = setTimeout(fetchRoads, 900);
  on(document, 'visibilitychange', wake);

  const stopFlightSoft = () => { idle = 0; idleT = 0; };
  const api = {
    go(p) {
      aim = null; point(null); api.land(); current = p; opened = true; slide = null;
      if (o.access.includes(p)) { // a road: the whole of it in view
        drawArc(null); wantX = phone() ? 0 : W > 1000 ? 25 : 190; wantY = phone() ? stage.querySelector('.world__card').offsetHeight / 2 : 0; dirty = true;
        fetchRoads().then(() => {
          const parts = roads?.of(p); if (current !== p || !parts?.length) return;
          const box = parts.reduce((b, l) => b.union(l.box), new THREE.Box3()), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), v = views[p.id];
          const az = (v?.az ?? 20) * RAD, wide = Math.abs(Math.cos(az)) * size.x + Math.abs(Math.sin(az)) * size.z, deep = Math.abs(Math.sin(az)) * size.x + Math.abs(Math.cos(az)) * size.z;
          fly({ x: c.x, z: c.z, y: c.y, az, el: (v?.el ?? 46) * RAD, dist: clamp(Math.max(wide * (phone() ? 3.6 : 2.15), deep * (phone() ? 3.5 : 2.25)), 2.4, 80) }); wake();
        });
        return;
      }
      const m = nearby.of(p);
      if (m) { // an everyday place: come down to it, from the side the visitor already looks from
        const v = views[p.id], dist = Math.max(closest(m.x, m.z), v?.dist ?? { church: 0.24, cross: 0.26, park: 0.42, shop: 0.24, fair: 0.24 }[p.kind] ?? 0.2) * (phone() ? 1.3 : 1);
        fly({ x: m.x, z: m.z, y: m.y + 0.006, az: v ? v.az * RAD : cam.az, el: (v?.el ?? 32) * RAD, dist }); drawArc(null);
        if (phone()) { wantX = 0; wantY = stage.querySelector('.world__card').offsetHeight / 2; } else { wantX = 190; wantY = 0; }
        dirty = true; return;
      }
      const q = pinOf(p);
      const v = q.trek ? viewForRoute(routes.of(p)) : viewFor(views[p.id] ? p.id : p.near ? 'near' : p.kind === 'market' || p.kind === 'oldtown' ? 'oldtown' : 'fallback', q.foot);
      fly(v); drawArc(q, v.dist);
      if (phone()) { wantX = 0; wantY = stage.querySelector('.world__card').offsetHeight / 2 - (p.short ? 34 : 0); } else { wantX = W > 1000 ? 25 : 190; wantY = 0; }
      dirty = true;
    },
    release() { current = null; drawArc(null); wantX = W > 1000 ? -110 : 0; wantY = 0; dirty = true; },
    show(key) {
      aim = null; point(null); api.land();
      wantX = W > 1000 ? -110 : 0; wantY = 0; opened = true;
      fly(viewFor(phone() && views[`${key}Phone`] ? `${key}Phone` : key));
    },
    /** Enter free flight from where the orbit camera looks, or from a given spot. */
    fly(auto = false) {
      if (!glide) {
        stopFlight(); drawArc(null); current = null; keys.clear(); drag = [0, 0]; stick = null;
        const c = camera.position, over = cam.dist > 7; // from far away, begin above the home valley
        const head = cam.az + Math.PI;
        if (over) { const [x, z] = project(45.6335, 25.6235); glider.state.throttle = 0.42; glider.place(x, groundY(x, z) + 1.05, z, -1.2, -0.02); } else { glider.state.throttle = 0.3; glider.place(c.x, Math.max(Math.min(c.y, 2.4), groundY(c.x, c.z) + 0.5), c.z, head, -0.05); /* from the street, begin well clear of roofs and trees */ }
        point(null); glide = glider.state; eyeNow.on = 0; wantX = wantY = shiftX = shiftY = 0; opened = true;
        canvas.style.touchAction = 'none'; canvas.style.cursor = 'move'; held = false; active.clear();
      }
      const on = glider.auto(auto && !still.matches);
      dirty = true; wake(); return on;
    },
    land() {
      if (!glide) return;
      glide.auto = false; glide = null; keys.clear(); stick = null; active.clear(); held = false; idle = 0; idleT = 0;
      canvas.style.touchAction = engaged ? 'none' : ''; canvas.style.cursor = ''; goal.dist = cam.dist = 1.4; dirty = true;
    },
    /** The visitor takes hold of the map, or gives the page its gestures back. */
    engage(v) { engaged = v; if (!glide) canvas.style.touchAction = v ? 'none' : ''; if (v) { stopFlightSoft(); } else { walking.clear(); slide = null; held = false; } dirty = true; },
    /** Points at a place from outside the picture (the list, the keyboard). */
    point(p) { if (!glide) { aim = null; point(p ? { p, far: true } : null); wake(); } },
    zoom(f) { zoom(f); },
    north() { if (glide) return; stopFlight(); goal.az = near(cam.az, Math.PI); goal.el = tiltFor(goal.dist); if (still.matches) Object.assign(cam, goal); dirty = true; wake(); },
    throttle(v) { if (glide) { handOn(); glide.throttle = clamp(v, 0, 1); } },
    /** For tests: the parts, and `tick`, which plays n steps without drawing and then draws one picture. */
    debug: {
      get glide() { return glide; }, get detail() { return detail; }, get quarter() { return quarter; }, get quarterOn() { return quarterOn; }, get engaged() { return engaged; }, get lift() { return lift; }, get hover() { return hover?.p.id ?? null; }, get onLine() { return !!hover?.line; }, get roads() { return roads; }, pins: () => pins.map((q) => [q.p.id, q.on, Math.round(q.sx * 2) / 2, Math.round(q.sy * 2) / 2, q.side, q.start]), get hovered() { return hover?.line ? hover.p.id : null; }, glider, cam, goal, camera, renderer, city, nearby, zoom, pan, turn, floorAt, closest, under, groundY, BOUNDS, U,
      tick(dt = 0.05, n = 1) {
        test.on = true; cancelAnimationFrame(raf);
        for (let i = 0; i < n; i++) { test.dry = i < n - 1; last = performance.now() - dt * 1000; dirty = true; frame(performance.now()); }
      },
    },
    setSeason(s) { goalMood.snow = s === 'winter' ? 1 : 0; dirty = true; },
    setEvening(v) { goalMood.eve = v; dirty = true; },
    dispose() {
      gone = true; clearTimeout(roadTimer); stay(); cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); offs.forEach((f) => f());
      scene.traverse((n) => {
        n.geometry?.dispose();
        for (const m of [].concat(n.material || [])) { m.map?.dispose(); m.dispose(); }
        if (n.isInstancedMesh) n.dispose();
      });
      U.uTown.value?.dispose(); quarter?.dispose(); blank.dispose(); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
  return api;
}
