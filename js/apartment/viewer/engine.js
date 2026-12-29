// Renderer, cameras and movement. Knows nothing about buttons: the interface
// (ui.js) calls the methods returned here and listens through `on`.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createNav, pathLength, pointAlong } from './nav.js';

const EYE = 1.6;
const WALK_SPEED = 1.7; // m/s
const RUN_SPEED = 2.9;
const TIME_BLEND = 1.5; // s
const ORBIT_FOV = 34;
const INK = 0x0d1513;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function partName(o) {
  for (; o; o = o.parent) if (/^(Shell|Ceiling|Glass|Door|Furn|Fix)_/.test(o.name)) return o.name;
  return '';
}

export function createEngine({ canvas, model, touch, reduced, time: startTime = 1, getInsets, on }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const ink = new THREE.Color(INK);
  // The page ground lightens a little by day; the dollhouse stands on it.
  let inkUntil = 0;
  function readInk() {
    const v = getComputedStyle(canvas).getPropertyValue('--ink').trim();
    if (v) ink.setStyle(v);
  }
  readInk();
  scene.add(model.root);
  const lighting = model.createLighting(scene, renderer);
  const camera = new THREE.PerspectiveCamera(ORBIT_FOV, 1, 0.05, 400);
  camera.rotation.order = 'YXZ';

  const { rooms, doors, bounds } = model;
  const nav = createNav(rooms, doors, model.obstacles);
  const roomById = new Map(rooms.map((r) => [r.id, r]));
  const ceilingY = Math.min(bounds.max[1], 2.6);

  // The orbit frames the rooms, not whatever scenery the bounds may include.
  const pts = rooms.flatMap((r) => r.polygon);
  const fit = {
    x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])),
    z0: Math.min(...pts.map((p) => p[1])), z1: Math.max(...pts.map((p) => p[1])),
  };
  const centre = new THREE.Vector3((fit.x0 + fit.x1) / 2, 0.6, (fit.z0 + fit.z1) / 2);
  const corners = [];
  for (const x of [fit.x0 - 0.2, fit.x1 + 0.2]) for (const z of [fit.z0 - 0.2, fit.z1 + 0.2]) for (const y of [0, ceilingY]) corners.push(new THREE.Vector3(x, y, z).sub(centre));

  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.06;
  orbit.enablePan = false;
  orbit.rotateSpeed = 0.7;
  orbit.zoomSpeed = 0.8;
  orbit.minPolarAngle = 0.12;
  orbit.maxPolarAngle = 1.2;
  orbit.target.copy(centre);
  orbit.enabled = false;

  // ---- State ---------------------------------------------------------------
  let mode = 'dollhouse'; // 'dollhouse' | 'walk' | 'tour'
  let motion = null; // the running camera move: { update(dt) -> done, end() }
  let resting = true; // the visitor has not turned the dollhouse yet
  let measuring = false;
  let room = null;
  let yaw = 0;
  let pitch = 0;
  let wantYaw = 0;
  let wantPitch = 0;
  const vel = new THREE.Vector2();
  const keys = new Set();
  const size = { w: 1, h: 1 };
  const shift = { x: 0, y: 0 };
  let time = { from: startTime, to: startTime, value: startTime, t: 1 };
  let ins = { ...getInsets() }; // free space round the dollhouse, eased
  let ceilingShown = null;
  let disposed = false;
  let quietFrames = 0;
  const wake = () => { quietFrames = 0; };

  function showCeiling(v) {
    if (v === ceilingShown) return;
    ceilingShown = v;
    model.setCeilingVisible(v);
  }
  showCeiling(false);

  // ---- Framing -------------------------------------------------------------
  const walkFov = () => {
    const a = size.w / size.h;
    // keep at least 58 degrees across, never more than 82 up and down
    const across = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(29)) / a));
    return clamp(across, 60, 80);
  };

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  function orbitOffset(theta, phi, r, out) {
    return out.set(Math.sin(phi) * Math.sin(theta) * r, Math.cos(phi) * r, Math.sin(phi) * Math.cos(theta) * r);
  }
  function fitRadius(theta, phi) {
    const i = ins;
    const tv = Math.tan(THREE.MathUtils.degToRad(ORBIT_FOV / 2));
    const th = tv * (size.w / size.h) * Math.max(0.3, (size.w - i.left - i.right) / size.w);
    const tvv = tv * Math.max(0.3, (size.h - i.top - i.bottom) / size.h);
    const back = orbitOffset(theta, phi, 1, vA);
    const right = vB.set(Math.cos(theta), 0, -Math.sin(theta));
    const up = vC.crossVectors(back, right);
    let r = 0;
    for (const c of corners) {
      const near = c.dot(back);
      r = Math.max(r, Math.abs(c.dot(right)) / th + near, Math.abs(c.dot(up)) / tvv + near);
    }
    return r;
  }
  function restPose() {
    const wide = (size.w / size.h) > 1;
    const theta = wide ? -1.15 : -0.35;
    const phi = wide ? 0.72 : 0.6;
    return { theta, phi, r: fitRadius(theta, phi) };
  }
  function applyShift(amount) {
    const i = ins;
    const tx = ((i.left - i.right) / 2) * amount;
    const ty = ((i.top - i.bottom) / 2) * amount;
    if (Math.abs(tx - shift.x) < 0.01 && Math.abs(ty - shift.y) < 0.01 && camera.view) return;
    shift.x = tx;
    shift.y = ty;
    camera.setViewOffset(size.w, size.h, -tx, -ty, size.w, size.h);
  }
  let shiftAmount = 1;

  function resize() {
    if (film) return;
    const w = Math.max(1, canvas.parentElement.clientWidth);
    const h = Math.max(1, canvas.parentElement.clientHeight);
    if (w === size.w && h === size.h) return;
    size.w = w;
    size.h = h;
    ins = { ...getInsets() };
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.clearViewOffset();
    if (!motion) camera.fov = mode === 'dollhouse' ? ORBIT_FOV : walkFov();
    applyShift(shiftAmount);
    camera.updateProjectionMatrix();
    if (mode === 'dollhouse' && !motion) {
      if (resting) placeOrbit();
      else {
        const s = new THREE.Spherical().setFromVector3(vA.copy(camera.position).sub(centre));
        camera.position.copy(orbitOffset(s.theta, s.phi, fitRadius(s.theta, s.phi), vA)).add(centre);
      }
    }
    if (mode === 'dollhouse') limitZoom();
    wake();
  }
  function limitZoom() {
    const r = restPose().r;
    orbit.minDistance = r * 0.35;
    orbit.maxDistance = r * 1.5;
  }
  function placeOrbit(pose = restPose()) {
    camera.position.copy(orbitOffset(pose.theta, pose.phi, pose.r, vA)).add(centre);
    orbit.target.copy(centre);
    camera.lookAt(centre);
  }

  function setLook(y, p) {
    yaw = wantYaw = y;
    pitch = wantPitch = p;
    camera.rotation.set(p, y, 0, 'YXZ');
  }
  const lookAngles = (pos, target) => {
    const dx = target[0] - pos[0];
    const dy = target[1] - pos[1];
    const dz = target[2] - pos[2];
    return [Math.atan2(-dx, -dz), clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.7, 0.7)];
  };

  // ---- Camera moves --------------------------------------------------------
  function stopMotion() {
    const m = motion;
    motion = null;
    m?.end?.(false);
  }
  function startMotion(m) {
    stopMotion();
    motion = m;
    wake();
  }
  function cut(apply, done) {
    // Reduced motion: a short veil instead of a flight.
    stopMotion();
    on.veil?.();
    apply();
    done?.();
    wake();
  }

  // Through the air: used between the dollhouse and the rooms.
  function fly({ position, quaternion, fov, amount, dive, onDone }) {
    const p0 = camera.position.clone();
    const q0 = camera.quaternion.clone();
    const f0 = camera.fov;
    const s0 = shiftAmount;
    const seconds = clamp(1.6 + p0.distanceTo(position) * 0.05, 1.8, 3);
    let t = 0;
    orbit.enabled = false;
    startMotion({
      air: true,
      update(dt) {
        t = Math.min(1, t + dt / seconds);
        // Slide over the room first, then come down into it (or the reverse).
        const e = ease(t);
        const flat = dive ? ease(Math.min(1, t * 1.18)) : ease(Math.max(0, t * 1.18 - 0.18));
        camera.position.set(
          p0.x + (position.x - p0.x) * flat,
          p0.y + (position.y - p0.y) * e,
          p0.z + (position.z - p0.z) * flat,
        );
        camera.quaternion.slerpQuaternions(q0, quaternion, e);
        camera.fov = f0 + (fov - f0) * e;
        shiftAmount = s0 + (amount - s0) * e;
        applyShift(shiftAmount);
        camera.updateProjectionMatrix();
        showCeiling(camera.position.y < ceilingY - 0.2);
        return t >= 1;
      },
      end(finished) { if (finished) onDone?.(); },
    });
  }

  // On foot: along a path through the doors, looking where one is going and
  // settling on the final view.
  function walkTo({ position, look, seconds, easeY = true, onDone, keepLook = false }) {
    const from = [camera.position.x, camera.position.z];
    const to = [position[0], position[2]];
    let route = nav.path(from, to);
    if (!route) route = [from, to];
    else {
      // The ends may stand closer to a wall than the walking rule allows
      // (a composed camera position): join them on.
      if (Math.hypot(route[0][0] - from[0], route[0][1] - from[1]) > 0.02) route.unshift(from);
      const l = route[route.length - 1];
      if (Math.hypot(l[0] - to[0], l[1] - to[1]) > 0.02) route.push(to);
    }
    const len = pathLength(route);
    const y0 = camera.position.y;
    const y1 = easeY ? position[1] : y0;
    const startYaw = yaw;
    const startPitch = pitch;
    const dur = seconds || clamp(len / 2.4, 0.5, 5.2);
    const roundCorners = !keepLook;
    let heading = yaw;
    let t = 0;
    if (dur < 0.05) t = 1;
    startMotion({
      route,
      update(dt) {
        t = Math.min(1, t + dt / dur);
        const s = ease(t) * len;
        let p = pointAlong(route, s);
        if (roundCorners && route.length > 2) {
          const r = Math.min(0.4, s, len - s);
          const a = pointAlong(route, s - r);
          const b = pointAlong(route, s + r);
          p = [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
        }
        camera.position.set(p[0], y0 + (y1 - y0) * smooth(t), p[1]);
        if (!keepLook && look) {
          if (len > 2.2) {
            const ahead = pointAlong(route, Math.min(len, s + 1.1));
            if (Math.hypot(ahead[0] - p[0], ahead[1] - p[1]) > 0.3) {
              const h = Math.atan2(-(ahead[0] - p[0]), -(ahead[1] - p[1]));
              heading += turn(heading, h) * (1 - Math.exp(-dt * 3.6));
            }
            const w = smooth((t - 0.5) / 0.5);
            yaw = heading + turn(heading, look[0]) * w;
            pitch = startPitch * (1 - smooth(t * 3)) + look[1] * w;
          } else {
            yaw = startYaw + turn(startYaw, look[0]) * ease(t);
            pitch = startPitch + (look[1] - startPitch) * ease(t);
          }
          wantYaw = yaw;
          wantPitch = pitch;
        }
        return t >= 1;
      },
      end(finished) { if (finished) onDone?.(); },
    });
  }

  function setMode(next) {
    if (mode === next) return;
    mode = next;
    canvas.style.touchAction = next === 'dollhouse' ? 'pan-y' : 'none';
    vel.set(0, 0);
    if (next === 'dollhouse') setRoom(null);
    highlight(null);
    on.mode?.(next);
  }
  // The named room stays named while one stands at its viewpoint, even where
  // that viewpoint lies next door (the niche is seen from the kitchen).
  let held = null;
  function hold(id) { held = { id, x: camera.position.x, z: camera.position.z }; setRoom(id); }
  function roomHere() {
    if (held && Math.hypot(camera.position.x - held.x, camera.position.z - held.z) < 0.25) return held.id;
    held = null;
    return nav.roomAt(camera.position.x, camera.position.z);
  }
  function setRoom(id) {
    if (id === room) return;
    room = id;
    on.room?.(id);
  }

  function roomView(id) {
    const r = roomById.get(id);
    const { position, target } = r.camera;
    const p = nav.nearest(position[0], position[2]) || [position[0], position[2]];
    const pos = [p[0], EYE, p[1]];
    return { pos, look: lookAngles(pos, target) };
  }

  function goToRoom(id) {
    if (!roomById.has(id)) return;
    stopTour();
    resting = false;
    const { pos, look } = roomView(id);
    const inside = mode !== 'dollhouse';
    const airborne = camera.position.y > ceilingY;
    setMode('walk');
    if (reduced) {
      cut(() => arrive(pos, look), () => hold(id));
      return;
    }
    if (inside && !airborne) {
      walkTo({ position: pos, look, onDone: () => hold(id) });
      return;
    }
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(look[1], look[0], 0, 'YXZ'));
    fly({
      position: new THREE.Vector3(...pos), quaternion: q, fov: walkFov(), amount: 0, dive: true,
      onDone() { arrive(pos, look); hold(id); },
    });
    setRoom(id);
  }
  function arrive(pos, look) {
    camera.position.set(...pos);
    shiftAmount = 0;
    camera.fov = walkFov();
    applyShift(0);
    camera.updateProjectionMatrix();
    setLook(...look);
    showCeiling(true);
    orbit.enabled = false;
  }

  function goToDollhouse() {
    stopTour();
    resting = false;
    ins = { ...getInsets() };
    setMode('dollhouse');
    const pose = restPose();
    limitZoom();
    const settle = () => {
      camera.fov = ORBIT_FOV;
      shiftAmount = 1;
      applyShift(1);
      camera.updateProjectionMatrix();
      placeOrbit(pose);
      showCeiling(false);
      orbit.enabled = true;
      orbit.update();
    };
    if (reduced) { cut(settle); return; }
    const position = orbitOffset(pose.theta, pose.phi, pose.r, new THREE.Vector3()).add(centre);
    const m = new THREE.Matrix4().lookAt(position, centre, new THREE.Vector3(0, 1, 0));
    fly({
      position, quaternion: new THREE.Quaternion().setFromRotationMatrix(m), fov: ORBIT_FOV, amount: 1, dive: false,
      onDone: settle,
    });
  }

  // ---- Guided tour ---------------------------------------------------------
  const stops = model.tour || [];
  const tour = { index: 0, playing: false, left: 0, total: 1, travelling: false };

  function tourState() {
    const done = tour.travelling ? 0 : 1 - clamp(tour.left / tour.total, 0, 1);
    return { index: tour.index, count: stops.length, playing: tour.playing, progress: done, travelling: tour.travelling };
  }
  function startTour(index = 0) {
    if (!stops.length) return;
    stopTour();
    resting = false;
    tour.playing = true;
    setMode('tour');
    tourGo(index);
  }
  function tourGo(index) {
    tour.index = clamp(index, 0, stops.length - 1);
    const s = stops[tour.index];
    tour.total = Math.max(2.5, s.seconds || 6);
    tour.left = tour.total;
    tour.travelling = true;
    const look = lookAngles(s.position, s.target);
    on.tour?.(tourState(), s);
    const landed = () => { tour.travelling = false; hold(s.room); on.tour?.(tourState(), s); };
    if (reduced) { cut(() => arrive(s.position, look), landed); return; }
    if (camera.position.y > ceilingY) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(look[1], look[0], 0, 'YXZ'));
      fly({
        position: new THREE.Vector3(...s.position), quaternion: q, fov: walkFov(), amount: 0, dive: true,
        onDone() { arrive(s.position, look); landed(); },
      });
    } else {
      walkTo({ position: s.position, look, onDone: landed });
    }
  }
  function tourUpdate(dt) {
    if (tour.travelling || !tour.playing) return;
    tour.left -= dt;
    if (!reduced) {
      // a slow drift of the head, so a stop never looks like a still
      const k = 1 - tour.left / tour.total;
      wantYaw += Math.cos(k * Math.PI) * 0.05 * dt * (tour.index % 2 ? 1 : -1);
    }
    if (tour.left > 0) return;
    if (tour.index < stops.length - 1) tourGo(tour.index + 1);
    else { tour.playing = false; tour.left = 0; on.tour?.(tourState(), stops[tour.index]); }
  }
  function stopTour() { tour.playing = false; tour.travelling = false; }
  function leaveTour() {
    if (mode !== 'tour') return;
    stopTour();
    if (camera.position.y > ceilingY) { goToRoom(stops[tour.index].room); return; }
    stopMotion();
    setMode('walk');
    // Finish on the floor, at eye height, somewhere one can stand.
    const p = nav.nearest(camera.position.x, camera.position.z);
    if (p) walkTo({ position: [p[0], EYE, p[1]], keepLook: true, seconds: reduced ? 0.01 : 0.6 });
  }
  function toggleTour(play = !tour.playing) {
    if (mode !== 'tour') return;
    if (play && tour.left <= 0) { tour.playing = true; tourGo(0); return; }
    tour.playing = play;
    on.tour?.(tourState(), stops[tour.index]);
  }

  // ---- Picking -------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const solids = [];
  model.root.traverse((o) => {
    if (!o.isMesh) return;
    const name = partName(o);
    if (name.startsWith('Glass_')) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.transparent && m.opacity < 0.5) return;
    solids.push({ mesh: o, ceiling: name.startsWith('Ceiling_'), room: null });
  });
  const targets = () => solids.filter((s) => (ceilingShown || !s.ceiling) && s.mesh.visible).map((s) => s.mesh);
  const nrm = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  function pick(px, py) {
    ndc.set((px / size.w) * 2 - 1, -(py / size.h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    ray.far = 60;
    const hit = ray.intersectObjects(targets(), false)[0];
    if (!hit) return null;
    if (hit.face) {
      nrm.copy(hit.face.normal).applyNormalMatrix(nMat.getNormalMatrix(hit.object.matrixWorld));
      if (nrm.dot(ray.ray.direction) > 0) nrm.negate();
    } else nrm.set(0, 1, 0);
    return { point: hit.point.clone(), normal: nrm.clone(), floor: nrm.y > 0.8 && hit.point.y < 0.12 && hit.point.y > -0.4 };
  }
  function pickFloorSpot(px, py) {
    const hit = pick(px, py);
    if (!hit || !hit.floor) return null;
    return nav.nearest(hit.point.x, hit.point.z, 0.7);
  }
  // From above, the room is the opening one looks into, not whichever wall or
  // piece of furniture the line of sight ends on.
  function pickRoom(px, py) {
    ndc.set((px / size.w) * 2 - 1, -(py / size.h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const { origin: o, direction: d } = ray.ray;
    if (d.y < -0.01) {
      const t = (ceilingY - o.y) / d.y;
      const id = nav.roomAt(o.x + d.x * t, o.z + d.z * t);
      if (id && id !== 'balcony') return id;
    }
    const hit = pick(px, py);
    if (!hit) return null;
    const id = nav.roomAt(hit.point.x, hit.point.z);
    if (id) return id;
    // The top of a wall: take the room just inside.
    let best = null;
    let bestD = 0.5;
    for (let a = 0; a < 8; a++) {
      const x = hit.point.x + Math.cos((a * Math.PI) / 4) * 0.3;
      const z = hit.point.z + Math.sin((a * Math.PI) / 4) * 0.3;
      const r = nav.roomAt(x, z);
      const d = r ? Math.hypot(roomById.get(r).center[0] - x, roomById.get(r).center[1] - z) / 20 : 9;
      if (r && d < bestD) { bestD = d; best = r; }
    }
    return best;
  }

  // Reticle: where a click or tap would take you.
  const brass = new THREE.Color(0xd8a548);
  const overlayMat = (opts) => new THREE.MeshBasicMaterial({ color: brass, transparent: true, depthWrite: false, toneMapped: false, fog: false, ...opts });
  const reticle = new THREE.Group();
  const ringGeo = new THREE.RingGeometry(0.17, 0.19, 48).rotateX(-Math.PI / 2);
  const discGeo = new THREE.CircleGeometry(0.17, 48).rotateX(-Math.PI / 2);
  reticle.add(new THREE.Mesh(ringGeo, overlayMat({ opacity: 0.95 })), new THREE.Mesh(discGeo, overlayMat({ opacity: 0.16 })));
  reticle.visible = false;
  reticle.renderOrder = 5;
  scene.add(reticle);
  function showReticle(p) {
    reticle.visible = !!p;
    if (p) reticle.position.set(p[0], 0.03, p[1]);
  }

  // Room highlight in the dollhouse.
  const glowMat = overlayMat({ opacity: 0.12, side: THREE.DoubleSide });
  const lineMat = new THREE.LineBasicMaterial({ color: brass, transparent: true, depthTest: false, toneMapped: false, fog: false });
  const glows = new Map();
  let lit = null;
  function highlight(id) {
    if (id === lit) return;
    if (lit) glows.get(lit).visible = false;
    lit = id;
    model.setRoomFocus?.(id);
    if (!id) return;
    if (!glows.has(id)) {
      const poly = roomById.get(id).polygon;
      const shape = new THREE.Shape(poly.map((p) => new THREE.Vector2(p[0], -p[1])));
      const g = new THREE.Group();
      const fill = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), glowMat);
      fill.position.y = 0.035;
      const top = new THREE.BufferGeometry().setFromPoints(poly.map((p) => new THREE.Vector3(p[0], 0.05, p[1])));
      g.add(fill, new THREE.LineLoop(top, lineMat));
      g.traverse((o) => { o.renderOrder = 4; });
      scene.add(g);
      glows.set(id, g);
    }
    glows.get(id).visible = true;
  }

  // ---- Measuring -----------------------------------------------------------
  const ends = [];
  const measureGroup = new THREE.Group();
  const dotGeo = new THREE.SphereGeometry(0.03, 16, 12);
  const dotMat = overlayMat({ depthTest: false });
  const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const measureLine = new THREE.Line(lineGeo, lineMat);
  measureLine.frustumCulled = false;
  const dots = [new THREE.Mesh(dotGeo, dotMat), new THREE.Mesh(dotGeo, dotMat)];
  measureGroup.add(measureLine, ...dots);
  measureGroup.traverse((o) => { o.renderOrder = 6; });
  scene.add(measureGroup);
  function drawMeasure() {
    dots.forEach((d, i) => { d.visible = !!ends[i]; if (ends[i]) d.position.copy(ends[i]); });
    measureLine.visible = ends.length === 2;
    if (ends.length === 2) {
      ends.forEach((e, i) => lineGeo.attributes.position.setXYZ(i, e.x, e.y, e.z));
      lineGeo.attributes.position.needsUpdate = true;
    }
    on.measure?.({ points: ends.length, distance: ends.length === 2 ? ends[0].distanceTo(ends[1]) : 0 });
    wake();
  }
  function addMeasure(px, py) {
    const hit = pick(px, py);
    if (!hit) { on.measure?.({ points: ends.length, distance: 0, missed: true }); return; }
    const p = hit.point;
    if (p.y < 0.1) p.y = 0; // rugs and thresholds count as floor
    if (ends.length === 2) ends.length = 0;
    // A nearly plumb or nearly level line was meant to be exactly that.
    if (ends.length === 1) {
      const a = ends[0];
      const flat = Math.hypot(p.x - a.x, p.z - a.z);
      if (flat < 0.06 && Math.abs(p.y - a.y) > 0.4) { p.x = a.x; p.z = a.z; }
    }
    ends.push(p);
    drawMeasure();
  }
  function clearMeasure() { ends.length = 0; drawMeasure(); }
  drawMeasure();

  // ---- Pointer -------------------------------------------------------------
  const pointers = new Map();
  let press = null;
  let hover = null;
  let hoverDirty = false;
  const local = (e) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  function onDown(e) {
    if (e.button > 0) return;
    const [x, y] = local(e);
    pointers.set(e.pointerId, [x, y]);
    press = pointers.size === 1 ? { x, y, at: e.timeStamp, moved: false } : null;
    if (mode !== 'dollhouse') { try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } }
    canvas.classList.add('is-dragging');
    wake();
  }
  function onMove(e) {
    const [x, y] = local(e);
    const last = pointers.get(e.pointerId);
    if (!last) {
      if (e.pointerType !== 'touch') { hover = [x, y]; hoverDirty = true; wake(); }
      return;
    }
    if (press && !press.moved && Math.hypot(x - press.x, y - press.y) > (e.pointerType === 'touch' ? 10 : 5)) {
      press.moved = true;
      hover = null;
      showReticle(null);
      highlight(null);
      resting = false;
      if (mode === 'tour') leaveTour();
      on.interact?.('look');
    }
    if (mode === 'walk' && pointers.size === 1 && (!press || press.moved)) {
      // The room follows the finger, as if you were pulling it round.
      const k = THREE.MathUtils.degToRad(camera.fov) / size.h * (e.pointerType === 'touch' ? 1.5 : 1.15);
      wantYaw += (x - last[0]) * k;
      wantPitch = clamp(wantPitch + (y - last[1]) * k, -1.1, 1.1);
    }
    pointers.set(e.pointerId, [x, y]);
    wake();
  }
  function onUp(e) {
    const had = pointers.delete(e.pointerId);
    if (!pointers.size) canvas.classList.remove('is-dragging');
    if (!had || !press || press.moved || e.type !== 'pointerup' || e.timeStamp - press.at > 700) { press = null; return; }
    const { x, y } = press;
    press = null;
    tap(x, y);
  }
  function onLeave() { hover = null; showReticle(null); highlight(null); canvas.style.cursor = ''; wake(); }

  function tap(x, y) {
    wake();
    if (on.tap?.() === true) return; // the interface used the tap to close something
    if (measuring && mode !== 'tour') { resting = false; addMeasure(x, y); return; }
    if (mode === 'dollhouse') {
      if (motion) return;
      const id = pickRoom(x, y);
      resting = false;
      if (id) goToRoom(id);
      return;
    }
    if (mode === 'tour') { toggleTour(); return; }
    const spot = pickFloorSpot(x, y);
    if (!spot) return;
    showReticle(spot);
    glide(spot);
    on.interact?.('move');
  }
  function glide(spot) {
    const position = [spot[0], EYE, spot[1]];
    const done = () => { if (!hover) showReticle(null); };
    if (reduced) { cut(() => camera.position.set(...position), done); return; }
    walkTo({ position, keepLook: true, onDone: done });
  }

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  // A finger's tap would also "click" whichever button lies near it.
  const onTouchEnd = (e) => { if (e.cancelable) e.preventDefault(); };
  canvas.addEventListener('touchend', onTouchEnd, { passive: false });

  // ---- Keys ----------------------------------------------------------------
  function key(code, down) {
    if (!down) { keys.delete(code); return; }
    keys.add(code);
    resting = false;
    if (mode === 'tour') leaveTour();
    on.interact?.('move');
    wake();
  }
  function keyMove(dt) {
    const k = (...c) => c.some((q) => keys.has(q));
    if (mode === 'dollhouse') {
      if (motion || !keys.size) return;
      const off = vA.copy(camera.position).sub(orbit.target);
      const s = new THREE.Spherical().setFromVector3(off);
      s.theta += (Number(k('ArrowRight', 'KeyD')) - Number(k('ArrowLeft', 'KeyA'))) * dt * 1.1;
      s.phi = clamp(s.phi + (Number(k('ArrowDown', 'KeyS')) - Number(k('ArrowUp', 'KeyW'))) * dt * 0.8, orbit.minPolarAngle, orbit.maxPolarAngle);
      camera.position.copy(off.setFromSpherical(s)).add(orbit.target);
      return;
    }
    if (mode !== 'walk') return;
    const turnBy = Number(k('ArrowLeft', 'KeyQ')) - Number(k('ArrowRight', 'KeyE'));
    wantYaw += turnBy * dt * 1.7;
    const f = Number(k('ArrowUp', 'KeyW')) - Number(k('ArrowDown', 'KeyS'));
    const r = Number(k('KeyD')) - Number(k('KeyA'));
    if ((f || r) && motion) stopMotion();
    if (motion) return;
    const speed = k('ShiftLeft', 'ShiftRight') ? RUN_SPEED : WALK_SPEED;
    const n = Math.hypot(f, r) || 1;
    // forward is (-sin yaw, -cos yaw), right is (cos yaw, -sin yaw)
    const tx = ((-Math.sin(yaw) * f + Math.cos(yaw) * r) / n) * speed;
    const tz = ((-Math.cos(yaw) * f - Math.sin(yaw) * r) / n) * speed;
    const a = 1 - Math.exp(-dt * 9);
    vel.x += (tx - vel.x) * a;
    vel.y += (tz - vel.y) * a;
    if (vel.length() < 0.01) { vel.set(0, 0); return; }
    let { x, z } = camera.position;
    if (!nav.walkable(x, z)) [x, z] = nav.nearest(x, z) || [x, z];
    // small steps, so a slow frame cannot jump past a wall
    const steps = Math.max(1, Math.ceil((vel.length() * dt) / 0.04));
    for (let i = 0; i < steps; i++) [x, z] = nav.step(x, z, (vel.x * dt) / steps, (vel.y * dt) / steps);
    camera.position.x = x;
    camera.position.z = z;
    camera.position.y += (EYE - camera.position.y) * a;
  }

  // ---- Time of day ---------------------------------------------------------
  function setTime(value, instant = false) {
    value = clamp(Number(value) || 0, 0, 1);
    if (value === time.to) return;
    time = { from: time.value, to: value, value: time.value, t: instant ? 1 : 0 };
    inkUntil = performance.now() + 2000;
    if (instant) { time.value = value; lighting.setTimeOfDay(value); }
    wake();
  }
  lighting.setTimeOfDay(time.value);

  // ---- Loop ----------------------------------------------------------------
  // Slow devices get fewer pixels, in three steps. (Shadows are the lighting's
  // own business: the flat is static, so it draws them only when they change.)
  const perf = { frames: 0, spent: 0, level: 0 };
  function measurePace(ms) {
    if (perf.level >= 3 || ms > 1000) return;
    perf.frames++;
    if (perf.frames < 8) return; // first frames compile shaders
    perf.spent += ms;
    if (perf.frames < 38) return;
    const avg = perf.spent / 30;
    perf.frames = 7;
    perf.spent = 0;
    if (avg < 30) return;
    perf.level++;
    if (perf.level === 1) pixelRatio = Math.min(pixelRatio, 1.25);
    if (perf.level === 2) pixelRatio = Math.min(pixelRatio, 1);
    if (perf.level === 3) pixelRatio = 0.75;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(size.w, size.h, false);
  }

  let running = false;
  let raf = 0;
  let prev = 0;
  let odd = false;
  const dir = new THREE.Vector3();
  const drawn = { background: null };

  function draw() {
    // Indoors the lighting's own surroundings are the view; from above, plain ink.
    const above = camera.position.y > ceilingY && !film?.outside;
    if (scene.background && scene.background !== ink) drawn.background = scene.background;
    if (lighting.backdrop) lighting.backdrop.visible = !above;
    if (above) scene.background = ink; else if (drawn.background) scene.background = drawn.background;
    renderer.render(scene, camera);
    if (above && drawn.background) scene.background = drawn.background;
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (film) return; // a capture script draws its own frames
    // Nothing moving: half rate is enough for lamps and snow.
    odd = !odd;
    if (quietFrames > 40 && odd) return;
    const ms = now - prev;
    prev = now;
    const dt = Math.min(ms / 1000, 0.12);
    if (quietFrames <= 40) measurePace(ms);
    quietFrames++;

    if (time.t < 1) {
      time.t = Math.min(1, time.t + dt / TIME_BLEND);
      time.value = time.from + (time.to - time.from) * smooth(time.t);
      lighting.setTimeOfDay(time.value);
      wake();
    }
    if (now < inkUntil) { readInk(); wake(); }
    keyMove(dt);
    if (motion) {
      const m = motion;
      if (m.update(dt) && motion === m) { motion = null; m.end?.(true); }
      wake();
    }
    if (mode === 'tour') { tourUpdate(dt); on.tourTick?.(tourState()); }

    if (mode === 'dollhouse') {
      if (!motion) {
        easeInsets(dt);
        if (resting) {
          const s = new THREE.Spherical().setFromVector3(vA.copy(camera.position).sub(centre));
          if (!reduced) s.theta += dt * 0.045;
          s.radius = fitRadius(s.theta, s.phi);
          camera.position.copy(orbitOffset(s.theta, s.phi, s.radius, vA)).add(centre);
          if (!reduced) wake();
        }
        orbit.enabled = true;
        orbit.update();
      }
    } else if (!motion?.air) {
      const a = 1 - Math.exp(-dt * 16);
      const dy = wantYaw - yaw;
      const dp = wantPitch - pitch;
      if (Math.abs(dy) + Math.abs(dp) > 1e-4) wake();
      yaw += dy * a;
      pitch += dp * a;
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      const here = roomHere();
      if (here) setRoom(here);
    }

    if (hoverDirty && !motion && !pointers.size) {
      hoverDirty = false;
      hoverAt();
    }
    camera.updateMatrixWorld();
    lighting.update(dt);

    draw();

    camera.getWorldDirection(dir);
    on.frame?.({ camera, size, mode, room, moving: !!motion, dir });
  }
  function hoverAt() {
    if (!hover) return;
    const [x, y] = hover;
    if (measuring) { showReticle(null); highlight(null); canvas.style.cursor = 'crosshair'; return; }
    if (mode === 'dollhouse') {
      const id = pickRoom(x, y);
      highlight(id);
      canvas.style.cursor = id ? 'pointer' : '';
    } else if (mode === 'walk') {
      const spot = pickFloorSpot(x, y);
      showReticle(spot);
      canvas.style.cursor = spot ? 'pointer' : '';
    }
  }

  function easeInsets(dt) {
    const want = getInsets();
    let change = 0;
    for (const k in want) {
      const d = want[k] - ins[k];
      ins[k] = Math.abs(d) < 0.5 || reduced ? want[k] : ins[k] + d * (1 - Math.exp(-dt * 3));
      change += Math.abs(d);
    }
    if (change < 0.01) return;
    applyShift(1);
    camera.updateProjectionMatrix();
    limitZoom();
    wake();
  }

  // ---- Film capture --------------------------------------------------------
  // While filming, the loop stands still and every frame is asked for by hand.
  let film = null;
  function filmPose(position, target, { fov, roll = 0 } = {}) {
    if (!film) {
      stopTour(); stopMotion(); film = { outside: false };
      orbit.enabled = false; highlight(null); showReticle(null); reticle.visible = false;
      measureGroup.visible = false;
    }
    shiftAmount = 0;
    applyShift(0);
    camera.clearViewOffset();
    camera.fov = fov || walkFov();
    camera.position.set(...position);
    camera.up.set(0, 1, 0);
    camera.lookAt(...target);
    if (roll) camera.rotateZ(roll);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function filmTime(v) {
    time = { from: v, to: v, value: v, t: 1 };
    lighting.setTimeOfDay(v);
    readInk();
  }
  function filmFrame({ sky } = {}) {
    if (sky !== undefined && film) film.outside = Boolean(sky);
    lighting.settle?.();
    lighting.update(0.016);
    camera.updateMatrixWorld();
    draw();
  }
  function filmSize(w, h, ratio = 1) {
    size.w = w; size.h = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function setRunning(v) {
    if (v === running || disposed) return;
    running = v;
    cancelAnimationFrame(raf);
    if (v) { prev = performance.now(); wake(); raf = requestAnimationFrame(frame); } else keys.clear();
  }

  // Line of sight from the eye to a point, for hotspots.
  function visibleFromHere(p) {
    dir.copy(p).sub(camera.position);
    const d = dir.length();
    if (d < 0.3) return true;
    ray.set(camera.position, dir.divideScalar(d));
    ray.far = d - 0.25;
    return ray.far <= 0 || ray.intersectObjects(targets(), false).length === 0;
  }

  resize();
  setLook(0, 0);
  placeOrbit();
  limitZoom();
  canvas.style.touchAction = 'pan-y';

  return {
    filmPose, filmTime, filmFrame, filmSize, setCeiling: showCeiling, lighting,
    nav, camera, renderer, scene, resize, setRunning, key, wake,
    goToRoom, goToDollhouse, startTour, tourGo, toggleTour, leaveTour, setTime,
    highlight: (id) => { if (mode === 'dollhouse') { highlight(id); wake(); } },
    zoom(f) {
      if (mode !== 'dollhouse' || motion) return;
      resting = false;
      const off = vA.copy(camera.position).sub(orbit.target);
      off.setLength(clamp(off.length() * f, orbit.minDistance, orbit.maxDistance));
      camera.position.copy(off).add(orbit.target);
      wake();
    },
    setMeasuring(v) { measuring = v; if (v) { resting = false; showReticle(null); highlight(null); } hoverDirty = true; canvas.style.cursor = v ? 'crosshair' : ''; wake(); },
    clearMeasure,
    measureEnds: () => ends,
    visibleFromHere,
    stops,
    state: () => ({
      mode, room, moving: !!motion, time: time.value, tour: tourState(), resting, measuring,
      position: camera.position.toArray(), yaw, pitch, walkable: nav.walkable(camera.position.x, camera.position.z),
      pixelRatio, perfLevel: perf.level,
    }),
    dispose() {
      disposed = true;
      running = false;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('touchend', onTouchEnd);
      orbit.dispose();
      lighting.dispose();
      glows.forEach((g) => g.children.forEach((c) => c.geometry.dispose()));
      [ringGeo, discGeo, dotGeo, lineGeo, glowMat, lineMat, dotMat].forEach((o) => o.dispose());
      reticle.children.forEach((c) => c.material.dispose());
      model.dispose();
      renderer.dispose();
    },
  };
}
