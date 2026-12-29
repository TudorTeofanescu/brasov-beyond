// The glider: a small flight model with no drawing in it, so it can be tested
// on its own. Units are the relief's: 1 = 1 km, y exaggerated, seconds.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };

export const LIMITS = {
  slow: 0.045, fast: 0.65,   // km per second over the map
  clear: 0.05,               // least height above the ground
  ceiling: 5.6,              // about 3,270 m
  wall: 2.4, margin: 0.7,    // the edge starts to turn you at `wall`, and is never passed at `margin`
};

/** @param ground (x, z) => y  @param obstacles [{ x, z, r, top }] tall buildings  @param tour [[x, z, height above ground, speed]] a closed loop */
export function createFlight({ ground, bounds, obstacles = [], tour = [] }) {
  const s = { x: 0, y: 1, z: 0, head: 0, pitch: 0, bank: 0, speed: 0.2, turn: 0, throttle: 0.3, auto: false };
  const mid = [(bounds.w + bounds.e) / 2, (bounds.n + bounds.s) / 2];
  const L = LIMITS;
  /** The lowest height allowed here: the ground a few metres around, or a spire, plus the clearance. */
  function floorAt(x, z) {
    const r = 0.03;
    let y = Math.max(ground(x, z), ground(x + r, z), ground(x - r, z), ground(x, z + r), ground(x, z - r)) + L.clear;
    for (const o of obstacles) { const d = Math.hypot(x - o.x, z - o.z); if (d < o.r + 0.08) y = Math.max(y, o.top + 0.02 - Math.max(0, d - o.r) * 0.9); }
    return y;
  }
  const speedFor = (t) => L.slow * Math.pow(L.fast / L.slow, t);

  // --- the tour: a closed smooth line, followed by aiming at a point ahead
  const line = [];
  if (tour.length) {
    const n = tour.length, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) {
      const q = [-1, 0, 1, 2].map((j) => tour[(i + j + n) % n]), t = k / 40;
      line.push([0, 1, 2, 3].map((c) => cr(q[0][c], q[1][c], q[2][c], q[3][c], t)));
    }
  }
  let at = 0;
  function nearestOnLine() { let b = 0, d = 1e9; line.forEach((p, i) => { const k = Math.hypot(p[0] - s.x, p[1] - s.z); if (k < d) { d = k; b = i; } }); return b; }

  /**
   * One step. input: turn and climb -1..1, gas -1..1, dHead and dPitch in radians (a drag),
   * level: true when nobody holds the nose, flat: true for no banking.
   */
  function step(dt, input = {}) {
    dt = Math.min(dt, 0.1);
    let turn = clamp(input.turn || 0, -1, 1), climb = clamp(input.climb || 0, -1, 1);
    if (s.auto && line.length) {
      for (let i = 0; i < 60; i++) { const p = line[at]; if (Math.hypot(p[0] - s.x, p[1] - s.z) > 0.3 + s.speed * 1.1) break; at = (at + 1) % line.length; }
      const p = line[at], off = wrap(Math.atan2(p[0] - s.x, -(p[1] - s.z)) - s.head);
      turn = clamp(off * 2.2, -1, 1);
      const want = ground(p[0], p[1]) + p[2], d = Math.hypot(p[0] - s.x, p[1] - s.z);
      s.pitch += (clamp(Math.atan2(want - s.y, Math.max(0.3, d)), -0.5, 0.6) - s.pitch) * (1 - Math.exp(-dt * 1.6));
      s.throttle = clamp(Math.log(Math.max(L.slow, p[3]) / L.slow) / Math.log(L.fast / L.slow), 0, 1);
    } else {
      s.throttle = clamp(s.throttle + (input.gas || 0) * dt * 0.45, 0, 1);
      s.pitch = clamp(s.pitch + (input.dPitch || 0), -0.75, 0.65);
      if (input.level) s.pitch *= Math.exp(-dt * 0.35); // the nose settles slowly by itself
    }
    s.speed += (speedFor(s.throttle) - s.speed) * (1 - Math.exp(-dt * 1.8));

    // Soft walls: the nearer the edge while heading out, the more firmly the glider is turned home.
    const gap = Math.min(s.x - bounds.w, bounds.e - s.x, s.z - bounds.n, bounds.s - s.z), wall = L.wall + s.speed * 2;
    if (gap < wall) {
      const off = wrap(Math.atan2(mid[0] - s.x, -(mid[1] - s.z)) - s.head), k = clamp((wall - gap) / (wall - L.margin), 0, 1);
      const push = Math.abs(off) > 0.35 ? k : 0;
      turn = turn * (1 - push) + (off > 0 ? 1.5 : -1.5) * push;
      s.speed *= 1 - 0.5 * push * dt;
    }
    s.turn += (turn - s.turn) * (1 - Math.exp(-dt * 3));
    s.head = wrap(s.head + s.turn * 0.62 * dt + (input.dHead || 0));
    const lean = input.flat ? 0 : clamp(s.turn * 0.42 + (input.dHead || 0) * 6, -0.55, 0.55);
    s.bank += (lean - s.bank) * (1 - Math.exp(-dt * 2.6));

    const c = Math.cos(s.pitch), nx = clamp(s.x + Math.sin(s.head) * c * s.speed * dt, bounds.w + L.margin, bounds.e - L.margin);
    const nz = clamp(s.z - Math.cos(s.head) * c * s.speed * dt, bounds.n + L.margin, bounds.s - L.margin);
    let y = s.y + (Math.sin(s.pitch) * s.speed + climb * (0.12 + s.speed * 0.45)) * dt;
    // Rising ground ahead lifts the glider early, so that it glides over ridges instead of bumping along.
    let lift = 0;
    for (const t of [0.4, 0.9, 1.6, 2.4]) {
      const f = floorAt(clamp(nx + Math.sin(s.head) * s.speed * t, bounds.w, bounds.e), clamp(nz - Math.cos(s.head) * s.speed * t, bounds.n, bounds.s));
      lift = Math.max(lift, (f + 0.02 - y) / t);
    }
    if (lift > 0) { y += lift * dt; s.pitch += (Math.max(s.pitch, -0.05) - s.pitch) * (1 - Math.exp(-dt * 2)); }
    s.x = nx; s.z = nz;
    s.y = clamp(y, floorAt(nx, nz), L.ceiling); // the hard rule: never through the ground, never above the ceiling
    return s;
  }
  return {
    state: s, step, floorAt, line,
    place(x, y, z, head, pitch = 0) {
      Object.assign(s, { x: clamp(x, bounds.w + L.margin, bounds.e - L.margin), z: clamp(z, bounds.n + L.margin, bounds.s - L.margin), head: wrap(head), pitch, bank: 0, turn: 0, auto: false });
      s.y = clamp(y, floorAt(s.x, s.z), L.ceiling); s.speed = speedFor(s.throttle);
    },
    auto(on) { s.auto = !!on && line.length > 0; if (s.auto) at = (nearestOnLine() + 6) % line.length; return s.auto; },
  };
}
