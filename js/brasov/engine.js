// Renderer, camera, light, pins and pointer handling for the Brasov relief.

import * as THREE from 'three';
import { BOUNDS, EX, buildPlinth, buildTerrain, groundY, project } from './relief.js';
import { buildDressing, buildSnowfall } from './dressing.js';
import { buildHut, buildRoutes } from './routes.js';
import { buildCity } from './city.js';
import { buildSky } from './sky.js';
import { createFlight } from './flight.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const near = (from, to) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return from + d; };

export function createEngine(o) {
  const { canvas, stage, labels, places, views, touch, still, phone } = o;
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
    uDetail: { value: 0 }, uAir: { value: 0 }, uTown: { value: null }, uTownBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uFogD: { value: 0 }, uFogC: { value: fog.color } };

  const plinth = buildPlinth();
  scene.add(buildTerrain({ low, uniforms: U }), plinth);
  const dressing = buildDressing({ low, uniforms: U });
  dressing.tick(1.6); // a settled pose for people who prefer no motion
  scene.add(dressing.group);
  const city = buildCity({ low, uniforms: U });
  const heaven = buildSky(U);
  scene.add(city.group, heaven.mesh);
  const snowfall = buildSnowfall(U, low ? 260 : 700);
  scene.add(snowfall);
  const routes = buildRoutes(places.filter((p) => p.path)), hut = buildHut();
  scene.add(routes.group);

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
    sky.color.copy(mix(0xd9e6f2, 0x8fb0dc, e)); sky.groundColor.copy(mix(0x5b5a4c, 0x1a2230, e)); sky.intensity = 1.05 - 0.25 * w * (1 - e) + 0.02 * e;
    fill.intensity = 0.35 + 0.1 * e;
    haze.near.copy(mix(0x3a4a4c, 0x111b1f, e)); haze.far.copy(mix(0x8fa3ad, 0x2b2a35, e)); fog.color.copy(haze.near).lerp(haze.far, U.uAir.value);
    renderer.toneMappingExposure = 0.95 + (0.3 + 0.5 * (1 - w)) * e;
    hut.mood(e); trail.color.copy(mix(0xf2efe8, 0xa9b6b0, w)); trail.emissive.copy(mix(0x8f8d86, 0x55605b, w));
    heaven.mood(e, w, sun.position, sun.target.position);
    renderer.shadowMap.needsUpdate = true;
  }
  relight();
  // Season and hour glide to their goals.
  const goalMood = { snow: U.uSnow.value, eve: U.uEve.value };

  // --- pins
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8a548, emissive: 0xc98a2c, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.4 });
  const headGeo = new THREE.SphereGeometry(1, 16, 12), stemGeo = new THREE.CylinderGeometry(1, 0.6, 1, 8).translate(0, 0.5, 0);
  const pins = places.map((p) => {
    const at = o.pinAt[p.id];
    const [x, z] = project(...(at || [p.lat, p.lon]));
    const foot = new THREE.Vector3(x, groundY(x, z), z);
    const mat = p.kind === 'bike' ? trail : brass, cabin = p.kind === 'cabin';
    const head = cabin ? hut.make() : new THREE.Mesh(headGeo, mat), stem = new THREE.Mesh(stemGeo, mat);
    scene.add(head, stem);
    const rank = o.priority.indexOf(p.id);
    return { p, foot, head, stem, cabin, trek: !!p.path, crest: city.obstacles.find((b) => b.id === p.id)?.top, top: new THREE.Vector3(), label: labels.get(p.id), rank: rank < 0 ? (cabin ? 60 : 99) : rank, sx: 0, sy: 0, w: 0, grow: 0, hid: false, blocked: false };
  }).sort((a, b) => a.rank - b.rank);
  const pinOf = (p) => pins.find((q) => q.p === p);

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
    return { x: at[0], z: at[1], y: groundY(...at) + (foot ? v.dist * 0.02 : 0), az: v.az * RAD, el: v.el * RAD, dist: v.dist * narrow };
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
    if (still.matches) { Object.assign(cam, to); Object.assign(goal, to); flight = null; dirty = true; return; }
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

  // --- pointers
  const active = new Map();
  let zoomOn = false, moved = 0, pinch = 0, hover = null, mid = null;
  const rect = () => canvas.getBoundingClientRect();
  const turn = (dx, dy) => { if (glide) return; stopFlight(); goal.az -= dx * 0.0052; goal.el = clamp(goal.el + dy * 0.0042, 0.16, 1.35); dirty = true; };
  const zoom = (f) => { if (glide) { glide.throttle = clamp(glide.throttle - Math.log(f) * 0.5, 0, 1); return; } stopFlight(); goal.dist = clamp(goal.dist * f, 0.42, 82); dirty = true; };
  const hit = (e) => {
    const r = rect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, d = e.pointerType === 'touch' ? 30 : 18;
    for (const q of pins) if (q.on && !q.blocked) { const k = Math.hypot(q.sx - x, q.sy - y); if (k < d) { d = k; best = q; } }
    if (best) return best;
    // no pin there: perhaps a route
    d = e.pointerType === 'touch' ? 20 : 9;
    for (const l of routes.list) {
      if (!l.front.visible) continue;
      const jump = Math.max(1, Math.floor(l.pts.length / 90));
      for (let i = 0; i < l.pts.length; i += jump) {
        tmp.copy(l.pts[i]).project(camera);
        if (tmp.z > 1) continue;
        const k = Math.hypot((tmp.x * 0.5 + 0.5) * W - x, (-tmp.y * 0.5 + 0.5) * H - y);
        if (k < d && !blockedAt(l.pts[i])) { d = k; best = pinOf(l.r); }
      }
    }
    return best;
  };
  const on = (t, ev, f, opt) => { t.addEventListener(ev, f, opt); offs.push(() => t.removeEventListener(ev, f, opt)); };
  const offs = [];
  const centre = () => { const a = [...active.values()]; return a.reduce((s, p) => ({ x: s.x + p.x / a.length, y: s.y + p.y / a.length }), { x: 0, y: 0 }); };
  const spread = () => { const a = [...active.values()]; return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  on(canvas, 'pointerdown', (e) => {
    active.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (active.size === 1) moved = 0;
    pinch = spread(); mid = centre();
    if (glide) { handOn(); if (e.pointerType === 'touch') stick = active.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 } : null; }
    if (e.pointerType !== 'touch') { try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without it */ } held = true; zoomOn = true; canvas.classList.add('is-held'); }
  });
  on(canvas, 'pointermove', (e) => {
    const a = active.get(e.pointerId);
    if (!a) {
      if (e.pointerType === 'mouse') { const q = hit(e); if (q !== hover) { hover = q; canvas.style.cursor = q ? 'pointer' : ''; dirty = true; } }
      return;
    }
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    moved += Math.abs(dx) + Math.abs(dy);
    a.x = e.clientX; a.y = e.clientY;
    if (glide) {
      if (e.pointerType !== 'touch') { drag[0] += dx * 0.0032; drag[1] -= dy * 0.0026; } // the nose follows the hand
      else if (active.size >= 2) { const q = spread(); if (pinch > 0 && q > 0) zoom(pinch / q); pinch = q; } else if (stick) { stick.dx = e.clientX - stick.x; stick.dy = e.clientY - stick.y; }
      return;
    }
    if (e.pointerType !== 'touch') { if (moved > 4) turn(dx, dy); return; }
    if (active.size >= 2) {
      held = true;
      const c = centre(), s = spread();
      turn((c.x - mid.x) * 1.3, (c.y - mid.y) * 1.3);
      if (pinch > 0 && s > 0) zoom(pinch / s);
      mid = c; pinch = s;
    } else if (moved > 14) o.showHint('Use two fingers to move the map');
  });
  const up = (e) => {
    if (!active.delete(e.pointerId)) return;
    stick = null;
    if (e.type === 'pointerup' && active.size === 0 && moved < 8) { const q = hit(e); if (q) o.onPick(q.p); }
    if (active.size === 0) { held = false; canvas.classList.remove('is-held'); }
    pinch = spread(); mid = centre();
  };
  on(canvas, 'pointerup', up); on(canvas, 'pointercancel', up);
  // One finger belongs to the page. With two fingers the map keeps the gesture.
  on(canvas, 'touchmove', (e) => { if ((glide || e.touches.length > 1) && e.cancelable) e.preventDefault(); }, { passive: false });
  on(stage, 'pointerleave', (e) => { if (e.pointerType === 'mouse') { zoomOn = false; if (hover) { hover = null; dirty = true; } } });
  on(stage, 'wheel', (e) => {
    if (e.target.closest?.('.world__card')) return;
    if (!glide && !zoomOn && !e.ctrlKey) { if (Math.abs(e.deltaY) > 3) o.showHint('Click the map first, then scroll to zoom'); return; }
    e.preventDefault();
    zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -120, 120) * (e.ctrlKey ? 0.008 : 0.0016)));
  }, { passive: false });
  on(stage, 'keydown', (e) => {
    if (!glide || !KEY[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('button, input') && (e.code === 'Space' || e.target.matches('input'))) return; // they keep their own keys
    keys.add(KEY[e.code]); handOn(); e.preventDefault(); e.stopPropagation();
  });
  on(window, 'keyup', (e) => { if (KEY[e.code]) keys.delete(KEY[e.code]); });
  on(window, 'blur', () => keys.clear());
  on(canvas, 'keydown', (e) => {
    if (glide) return;
    const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 28], ArrowDown: [0, -28] }[e.key];
    if (k) turn(...k); else if (e.key === '+' || e.key === '=') zoom(0.82); else if (e.key === '-') zoom(1.22); else return;
    e.preventDefault();
  });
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
    routes.size(W, H);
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
  function placeCamera() {
    const c = Math.cos(cam.el), gx = cam.x + Math.sin(cam.az) * c * cam.dist, gz = cam.z - Math.cos(cam.az) * c * cam.dist;
    let y = cam.y + Math.sin(cam.el) * cam.dist;
    if (gx > BOUNDS.w && gx < BOUNDS.e && gz > BOUNDS.n && gz < BOUNDS.s) y = Math.max(y, groundY(gx, gz) + clamp(cam.dist * 0.12, 0.05, 0.25));
    camera.position.set(gx, y, gz);
    camera.lookAt(cam.x, cam.y, cam.z);
    camera.near = Math.max(0.015, cam.dist * 0.05); camera.far = cam.dist * 2 + 80;
    if (Math.abs(shiftX) + Math.abs(shiftY) > 0.5) camera.setViewOffset(W, H, shiftX, shiftY, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    eye.copy(camera.position);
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
    heaven.set(Math.max(air, 0.55 * detail * (1 - smooth(0.35, 0.8, cam.el))), eye); plinth.visible = air < 0.5;
    if (glide) focusShadow(glide.x + Math.sin(glide.head) * 0.9, glide.z - Math.cos(glide.head) * 0.9, clamp((glide.y - groundY(glide.x, glide.z)) * 2.4 + 1.6, 1.8, 8)); else focusShadow(cam.x, cam.z, cam.dist * 0.85);
  }
  function placePins(slow) {
    const taken = [];
    const card = current && !phone() ? W - 400 : Infinity;
    const under = phone() ? null : o.listBox(); // the list of places lies over the model
    if (under) taken.push(under);
    for (const b of o.panels()) taken.push(b); // buttons that lie over the model
    // The chosen place first, then home, then far away the well-known names and close by the nearest; a label that shows keeps its place.
    const score = (q) => (q.p === current || q === hover ? -1e3 : 0) + (q.p.kind === 'home' && !glide ? -500 : 0) + (detail > 0.5 || glide ? eye.distanceTo(q.foot) * 10 * (q.p.near ? 1 : 1.25) : q.rank) - (q.hid ? 0 : 1.2);
    for (const q of pins) q.score = score(q);
    const order = [...pins].sort((a, b) => a.score - b.score);
    for (const q of order) {
      const d = eye.distanceTo(q.foot);
      q.on = q.p === current || q === hover || (glide ? !q.trek && d < (q.p.near ? 2.4 : 11) : o.isPinned(q.p) && (!q.p.near || (detail > 0.5 && d < (o.wide() ? 6 : 3.4))));
      const isHome = q.p.kind === 'home', big = q.p === current || q === hover || isHome;
      q.grow += ((q.on ? 1 : 0) - q.grow) * (still.matches ? 1 : 0.14);
      const k = Math.max(d, 0.25) * (W < H ? 0.95 : 0.75) * q.grow, tall = Math.max(k * (big ? 0.062 : 0.042), detail > 0.5 && q.crest ? (q.crest - q.foot.y + 0.012) * q.grow : 0);
      q.top.copy(q.foot); q.top.y += tall;
      q.head.visible = q.stem.visible = q.grow > 0.02;
      if (q.cabin) { // the hut stands on the ground and turns its lit gable to the viewer
        const w = k * (big ? 0.030 : 0.022);
        q.top.y = q.foot.y + w * 1.35; q.stem.visible = false;
        q.head.position.copy(q.foot); q.head.scale.setScalar(w); q.head.rotation.y = Math.PI - cam.az + 0.35;
      } else { q.head.position.copy(q.top); q.head.scale.setScalar(k * (big ? 0.0078 : 0.0056) * (q.trek ? 0.85 : 1)); }
      q.stem.position.copy(q.foot); q.stem.scale.set(k * 0.0011, tall, k * 0.0011);
      tmp.copy(q.top).project(camera);
      q.sx = (tmp.x * 0.5 + 0.5) * W; q.sy = (-tmp.y * 0.5 + 0.5) * H;
      const out = tmp.z > 1 || q.sx < 4 || q.sx > W - 4 || q.sy < (q.p === current ? 34 : 48) || q.sy > H - 4;
      if (slow) q.blocked = !isHome && q.p !== current && blockedAt(q.top);
      if (!q.w) q.w = q.label.offsetWidth || 90;
      const half = q.w / 2 + 6, x = clamp(q.sx, half + 2, W - half - 2), y = q.sy - (big ? 15 : 12);
      const box = [x - half, y - 29, x + half, y + 7];
      const clash = !(isHome && !current?.path && !glide) && q.p !== current && taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
      const hide = !q.on || out || clash || (under && box[0] < under[2] && box[3] > under[1]) || q.blocked || x > card;
      if (!hide) taken.push(box);
      if (q.hid !== hide) { q.hid = hide; q.label.classList.toggle('is-off', hide); }
      q.label.classList.toggle('is-current', q.p === current);
      if (!hide) q.label.style.transform = `translate(${Math.round(x - q.w / 2)}px, ${Math.round(y - 26)}px)`;
      if (!hide) { const f = glide ? clamp(1.25 - d / (q.p.near ? 2.4 : 11), 0.35, 1) : 1; if (f !== q.fade) q.label.style.opacity = f === 1 ? '' : f.toFixed(2); q.fade = f; } else if (q.fade !== 1) { q.label.style.opacity = ''; q.fade = 1; }
    }
  }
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
      if (flight.t === 1) { flight = null; idle = 2; }
      Object.assign(goal, cam);
    } else {
      idle += dt;
      if (!held && idle > 3.5 && !calm) { idleT += dt; goal.az += dt * 0.024 * Math.cos(idleT * 0.075) * Math.min(1, idleT / 2); }
      const k = calm ? 1 : 1 - Math.exp(-dt * 9);
      for (const a of ['az', 'el', 'dist']) cam[a] += (goal[a] - cam[a]) * k;
    }
    const sk = calm ? 1 : 1 - Math.exp(-dt * 4);
    shiftX += (wantX - shiftX) * sk; shiftY += (wantY - shiftY) * sk;
    if (arc && arcMat.uniforms.uA.value < 1) arcMat.uniforms.uA.value = Math.min(1, arcMat.uniforms.uA.value + dt / 2);

    if (routes.update(dt, { dist: cam.dist, winter: U.uSnow.value, calm, state: (r) => (r === current ? 3 : o.routeState(r)) }) && mode === '') mode = 'routes';

    if (glide) placeGlider(dt); else placeCamera();
    atmosphere(dt, calm);
    snowfall.visible = !calm && U.uSnow.value > 0.02;
    snowfall.material.uniforms.uBox.value = glide ? 1.2 : cam.dist; if (glide) snowfall.material.uniforms.uMid.value.set(eye.x + Math.sin(glide.head) * 0.7, eye.y - 0.35, eye.z - Math.cos(glide.head) * 0.7); else snowfall.material.uniforms.uMid.value.set(cam.x, cam.y, cam.z);
    labelClock = (labelClock + 1) % 8;
    placePins(calm || labelClock === 0);
    o.needle.style.transform = `rotate(${(glide ? -glide.head : (-cam.az - Math.PI) * -1 + Math.PI) / RAD}deg)`;
    if (!test.dry) renderer.render(scene, camera);
  }
  const wake = () => { if (!raf && seen && !document.hidden && !gone) { last = performance.now(); dirty = true; raf = requestAnimationFrame(frame); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { wake(); if (!opened) { opened = true; api.show('start'); } } });
  let opened = false;
  io.observe(stage);
  on(document, 'visibilitychange', wake);

  const api = {
    go(p) {
      api.land();
      const q = pinOf(p); current = p; opened = true;
      const v = q.trek ? viewForRoute(routes.of(p)) : viewFor(views[p.id] ? p.id : p.near ? 'near' : p.kind === 'market' || p.kind === 'oldtown' ? 'oldtown' : 'fallback', q.foot);
      fly(v); drawArc(q, v.dist);
      if (phone()) { wantX = 0; wantY = stage.querySelector('.world__card').offsetHeight / 2; } else { wantX = W > 1000 ? 25 : 190; wantY = 0; }
      dirty = true;
    },
    release() { current = null; drawArc(null); wantX = W > 1000 ? -110 : 0; wantY = 0; dirty = true; },
    show(key) {
      api.land();
      wantX = W > 1000 ? -110 : 0; wantY = 0; opened = true;
      fly(viewFor(phone() && views[`${key}Phone`] ? `${key}Phone` : key));
    },
    /** Enter free flight from where the orbit camera looks, or from a given spot. */
    fly(auto = false) {
      if (!glide) {
        stopFlight(); drawArc(null); current = null; keys.clear(); drag = [0, 0]; stick = null;
        const c = camera.position, over = cam.dist > 7; // from far away, begin above the home valley
        const head = cam.az + Math.PI;
        if (over) { const [x, z] = project(45.6335, 25.6235); glider.state.throttle = 0.42; glider.place(x, groundY(x, z) + 1.05, z, -1.2, -0.02); } else { glider.state.throttle = 0.3; glider.place(c.x, Math.min(c.y, 2.4), c.z, head, -0.05); }
        glide = glider.state; eyeNow.on = 0; wantX = wantY = shiftX = shiftY = 0; opened = true;
        canvas.style.touchAction = 'none'; canvas.style.cursor = 'move'; held = false; active.clear();
      }
      const on = glider.auto(auto && !still.matches);
      dirty = true; wake(); return on;
    },
    land() {
      if (!glide) return;
      glide.auto = false; glide = null; keys.clear(); stick = null; active.clear(); held = false; idle = 0; idleT = 0;
      canvas.style.touchAction = ''; canvas.style.cursor = ''; goal.dist = cam.dist = 2.2; dirty = true;
    },
    throttle(v) { if (glide) { handOn(); glide.throttle = clamp(v, 0, 1); } },
    /** For tests: the parts, and `tick`, which plays n steps without drawing and then draws one picture. */
    debug: {
      get glide() { return glide; }, get detail() { return detail; }, glider, cam, camera, renderer, city,
      tick(dt = 0.05, n = 1) {
        test.on = true; cancelAnimationFrame(raf);
        for (let i = 0; i < n; i++) { test.dry = i < n - 1; last = performance.now() - dt * 1000; dirty = true; frame(performance.now()); }
      },
    },
    setSeason(s) { goalMood.snow = s === 'winter' ? 1 : 0; dirty = true; },
    setEvening(v) { goalMood.eve = v; dirty = true; },
    dispose() {
      gone = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); offs.forEach((f) => f());
      scene.traverse((n) => {
        n.geometry?.dispose();
        for (const m of [].concat(n.material || [])) { m.map?.dispose(); m.dispose(); }
        if (n.isInstancedMesh) n.dispose();
      });
      U.uTown.value?.dispose(); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
  return api;
}
