// The camera move, built from the model: an orbit from the lit west facade
// round the south end, a look into the open plan from the south-east, then
// west over the wall and down into the living room, facing the balcony.
import * as THREE from 'three';

const rad = THREE.MathUtils.degToRad;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Smooth interpolation through keys that never overshoots (Fritsch–Carlson).
function monotone(xs, ys) {
  const n = xs.length;
  const d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 0; i < n; i++) {
    if (i === 0 || i === n - 1) m.push(0); // rest at both ends
    else m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t, t3 = t2 * t;
    return ys[i] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t)
      + ys[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
}

// Distance along `dir` at which the box fills the given share of the frame.
function fit(box, centre, dir, fov, aspect, shareW, shareH) {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1000);
  const v = new THREE.Vector3();
  let lo = 4, hi = 160;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    cam.position.copy(centre).addScaledVector(dir, mid);
    cam.lookAt(centre);
    cam.updateMatrixWorld();
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9, behind = false;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      if (v.clone().applyMatrix4(cam.matrixWorldInverse).z > -0.2) behind = true;
      v.project(cam);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    if (behind || (x1 - x0) / 2 > shareW || (y1 - y0) / 2 > shareH) lo = mid; else hi = mid;
  }
  return hi;
}

// Where the flight ends: the far side of the living room from its balcony door.
function arrival(model, box, inset) {
  const living = model.rooms.find((r) => r.id === 'living') || model.rooms[0];
  const stop = model.tour?.find((t) => t.room === living.id);
  const eye = clamp(living.camera?.position?.[1] ?? stop?.position?.[1] ?? 1.6, 1.4, 1.75);
  const xs = living.polygon.map((p) => p[0]), zs = living.polygon.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const door = model.doors.find((d) => [d.from, d.to].includes(living.id) && [d.from, d.to].includes('balcony'));
  const wz = door ? door.position[1] : (z0 + z1) / 2;
  return {
    x0, x1, z0, z1, eye,
    top: box.max.y,
    position: new THREE.Vector3(x1 - (x1 - x0) * inset, eye, THREE.MathUtils.lerp(wz, (z0 + z1) / 2, 0.8)),
    window: new THREE.Vector3(x0, eye - 0.12, THREE.MathUtils.lerp(wz, (z0 + z1) / 2, 0.35)),
  };
}

/** @returns {(p:number, out:object) => void} fills position, target, fov, lift */
export function buildPath(model, aspect) {
  const box = new THREE.Box3(new THREE.Vector3(...model.bounds.min), new THREE.Vector3(...model.bounds.max));
  const centre = box.getCenter(new THREE.Vector3());
  const tall = clamp((1.15 - aspect) / 0.6); // 0 landscape, 1 phone upright
  const mix = (a, b) => a + (b - a) * tall;
  const end = arrival(model, box, mix(0.26, 0.17));

  // Bearing 0 = due west of the flat, 90 = south, 180 = east.
  const orbit = (t, bearing, elevation, fov, shareW, shareH, lift) => {
    const a = rad(bearing), e = rad(elevation);
    const dir = new THREE.Vector3(-Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    const position = centre.clone().addScaledVector(dir, fit(box, centre, dir, fov, aspect, shareW, shareH));
    return { t, position, target: centre.clone(), fov, lift };
  };
  const inside = (t, fx, y, tx, ty, fov) => ({
    t, fov, lift: 0,
    position: new THREE.Vector3(end.x0 + (end.x1 - end.x0) * fx, y, end.position.z),
    target: new THREE.Vector3(end.x0 + (end.x1 - end.x0) * tx, ty, (end.position.z + end.window.z) / 2),
  });

  const keys = [
    orbit(0, mix(34, 48), mix(20, 24), 30, mix(0.5, 0.8), 0.36, mix(0.17, 0.16)),
    orbit(0.17, mix(62, 66), mix(27, 32), 30, mix(0.54, 0.84), 0.42, mix(0.13, 0.13)),
    orbit(0.34, mix(96, 82), mix(38, 48), 31, mix(0.62, 0.88), 0.6, 0.05),
    orbit(0.48, mix(128, 98), mix(52, 62), 33, mix(0.78, 0.86), 0.8, 0),
    orbit(0.6, mix(142, 108), mix(56, 62), 36, mix(0.86, 0.88), 0.86, 0),
    inside(0.73, 1.3, end.top + 3, 0.42, 0.3, mix(42, 54)),
    inside(0.85, 0.94, end.top - 0.1, 0.36, 0.35, mix(46, 56)),
    { t: 1, position: end.position, target: end.window, fov: mix(50, 62), lift: 0 },
  ];

  const ts = keys.map((k) => k.t);
  const along = monotone(ts, keys.map((_, i) => i / (keys.length - 1)));
  const fov = monotone(ts, keys.map((k) => k.fov));
  const lift = monotone(ts, keys.map((k) => k.lift));
  const positions = new THREE.CatmullRomCurve3(keys.map((k) => k.position), false, 'centripetal');
  const targets = new THREE.CatmullRomCurve3(keys.map((k) => k.target), false, 'catmullrom', 0.5);
  return (p, out) => {
    const u = clamp(along(p));
    positions.getPoint(u, out.position);
    targets.getPoint(u, out.target);
    out.fov = fov(p);
    out.lift = lift(p);
  };
}
