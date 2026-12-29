// The lighting rig for the delivered model: baked light, no live lights, and
// one reflection picture per room for brass, mirrors and polished stone.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createSky } from './shading.js';

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const EXPOSURE = 1.3;

export function createDeliveredRig(scene, renderer, ctx) {
  const { root, shared, materials, mirrors, rooms, focus, view, quality, times } = ctx;
  const high = quality !== 'low';
  const before = {
    toneMapping: renderer.toneMapping, exposure: renderer.toneMappingExposure,
    space: renderer.outputColorSpace, shadows: renderer.shadowMap.enabled,
    environment: scene.environment, intensity: scene.environmentIntensity,
  };
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.shadowMap.enabled = false; // shadows are in the bake

  const sky = createSky(view.day, view.evening);
  scene.add(sky.mesh);
  times.onSky(sky);

  // A neutral studio stands in for the surroundings until a room has its own
  // picture (on phones it stays). Same size as those, so swapping is free.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const cube = (size, extra) => new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, ...extra });
  const targets = [];
  const studio = new RoomEnvironment();
  const first = cube(128);
  new THREE.CubeCamera(0.1, 100, first).update(renderer, studio);
  const neutral = pmrem.fromCubemap(first.texture);
  studio.dispose();
  first.dispose();
  targets.push(neutral);
  scene.environment = neutral.texture;

  const pictures = new Map(); // room id -> { day, evening }
  const useNeutral = () => materials.forEach((m) => { m.material.envMap = neutral.texture; });
  useNeutral();

  // `value` is what was asked for, `shown` what is on screen. They differ only
  // on weak devices, while the pictures of the other time of day are loading.
  const both = () => times.loaded.size === 2 || !view.evening;
  let shown = both() || times.loaded.has('day') ? 0 : 1;
  let value = shown;
  let easing = false;
  let disposed = false;
  function apply(v) {
    const eve = smooth(0, 1, v);
    const lamps = smooth(0.25, 1, v);
    renderer.toneMappingExposure = mix(EXPOSURE, 1.05, eve);
    shared.uEve.value = eve;
    shared.uLamps.value = lamps;
    sky.set(eve);
    scene.environmentIntensity = mix(0.5, 0.18, eve);
    const side = v < 0.5 ? 'day' : 'evening';
    // Fade reflections through their low point when the picture is swapped.
    const dip = mix(0.55, 1, Math.min(1, Math.abs(v - 0.5) * 4));
    for (const m of materials) {
      const own = pictures.get(m.room)?.[side];
      m.material.envMap = own || neutral.texture;
      m.material.envMapIntensity = m.reflect * dip * (own ? 1 : mix(0.6, 0.22, eve));
      if (m.glow) m.material.emissiveIntensity = mix(m.glow[0], m.glow[1], lamps);
    }
    for (const m of mirrors) m.material.uniforms.uEve.value = eve;
  }

  // ---- Pictures, one per frame so that nothing stalls ----------------------
  const jobs = [];
  for (const side of ['day', 'evening']) {
    for (const m of mirrors) jobs.push({ side, mirror: m });
    if (high) for (const r of rooms) jobs.push({ side, room: r });
  }
  const camera = (rt, p) => { const c = new THREE.CubeCamera(0.05, 60, rt); c.position.set(...p).applyMatrix4(root.matrixWorld); return c; };

  function take(job) {
    const at = job.side === 'day' ? 0 : 1;
    const restore = ctx.showCeiling();
    const dim = focus.amount.value;
    const others = scene.children.filter((o) => o !== root && o !== sky.mesh && o.visible && !o.getObjectById(root.id));
    others.forEach((o) => { o.visible = false; });
    const skyShown = sky.mesh.visible;
    sky.mesh.visible = true;
    mirrors.forEach((m) => { m.mesh.visible = false; });
    focus.amount.value = 0;
    apply(at);
    if (job.mirror) {
      const rt = cube(high ? 512 : 192, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      camera(rt, job.mirror.spot.eye).update(renderer, scene);
      const u = job.mirror.material.uniforms;
      u[at ? 'uEveMap' : 'uDay'].value = rt.texture;
      const other = at ? 'uDay' : 'uEveMap';
      if (!both()) u[other].value ??= rt.texture;
      if (u[other].value) u.uReady.value = 1;
      targets.push(rt);
    } else {
      const rt = cube(128);
      const eye = job.room.pano?.position || [job.room.center[0], 1.5, job.room.center[1]];
      camera(rt, eye).update(renderer, scene);
      const env = pmrem.fromCubemap(rt.texture);
      rt.dispose();
      targets.push(env);
      const set = pictures.get(job.room.id) || {};
      set[job.side] = env.texture;
      pictures.set(job.room.id, set);
    }
    mirrors.forEach((m) => { m.mesh.visible = true; });
    others.forEach((o) => { o.visible = true; });
    sky.mesh.visible = skyShown;
    focus.amount.value = dim;
    restore();
    apply(shown);
  }
  function inScene() {
    let top = root;
    while (top.parent) top = top.parent;
    return top === scene;
  }
  const ready = (j) => both() || times.loaded.has(j.side);
  function next() {
    const now = shown < 0.5 ? 'day' : 'evening';
    let i = jobs.findIndex((j) => j.side === now && ready(j));
    if (i < 0) i = jobs.findIndex(ready);
    const [job] = jobs.splice(i, 1);
    root.updateWorldMatrix(true, true);
    try { take(job); } catch (err) { jobs.length = 0; console.info('[apartment] reflections skipped', err?.message || err); }
  }

  apply(shown);

  const rig = {
    /** Called when the picture changes by itself, for callers that draw on demand. */
    onChange: null,
    setTimeOfDay(v) {
      value = clamp(Number(v) || 0);
      if (easing) return;
      if (both()) { shown = value; apply(shown); return; }
      if (value === shown) return;
      times.bring(times.loaded.has('day') ? 'evening' : 'day').then((ok) => {
        if (!ok || disposed || easing) return;
        easing = true;
        rig.onChange?.();
      });
    },
    /** Call once per frame with the frame time in seconds. */
    update(dt = 0.016) {
      if (easing) {
        const step = Math.min(dt, 0.1) / 0.9;
        shown = Math.abs(value - shown) <= step ? value : shown + Math.sign(value - shown) * step;
        easing = shown !== value;
        apply(shown);
        if (easing) rig.onChange?.();
      }
      if (jobs.some(ready) && inScene()) next();
      if (focus.amount.value !== focus.target) {
        focus.amount.value += (focus.target - focus.amount.value) * (1 - Math.exp(-Math.min(dt, 0.1) * 6));
        if (Math.abs(focus.target - focus.amount.value) < 0.003) focus.amount.value = focus.target;
      }
    },
    /** Takes every outstanding reflection picture now (for film capture). */
    settle() {
      if (easing) { easing = false; shown = value; apply(shown); }
      while (jobs.some(ready) && inScene()) next();
    },
    get pending() { return jobs.length; },
    /** The panorama; hide it if you bring your own sky. */
    backdrop: sky.mesh,
    get value() { return value; },
    dispose() {
      disposed = true;
      times.onSky(null);
      sky.dispose();
      pmrem.dispose();
      for (const m of materials) m.material.envMap = null;
      for (const m of mirrors) { const u = m.material.uniforms; u.uReady.value = 0; u.uDay.value = u.uEveMap.value = null; }
      targets.forEach((t) => t.dispose());
      scene.environment = before.environment;
      scene.environmentIntensity = before.intensity;
      renderer.toneMapping = before.toneMapping;
      renderer.toneMappingExposure = before.exposure;
      renderer.outputColorSpace = before.space;
      renderer.shadowMap.enabled = before.shadows;
    },
  };
  return rig;
}
