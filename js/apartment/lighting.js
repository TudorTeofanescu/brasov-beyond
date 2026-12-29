// Lighting rig for the stand-in apartment (the delivered model has its own,
// delivered/lighting.js): a cool, low winter sun from the west by day,
// warm lamps under a dusk sky in the evening. The number of lights never
// changes, so blending the time of day does not recompile any shader.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { captureMirrors } from './standin/mirrors.js';
import { createBackdrop } from './standin/backdrop.js';

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/**
 * @param {object} ctx  Internal model context: { quality, fixtures, windows,
 *   mats, focus, bounds, onCeiling(fn) }
 */
export function createRig(scene, renderer, ctx) {
  const { quality, fixtures, windows, mats, mirrors, focus, bounds, root } = ctx;
  const high = quality !== 'low';
  const disposers = [];

  const before = {
    toneMapping: renderer.toneMapping, exposure: renderer.toneMappingExposure,
    space: renderer.outputColorSpace, shadows: renderer.shadowMap.enabled, auto: renderer.shadowMap.autoUpdate,
    environment: scene.environment, intensity: scene.environmentIntensity,
  };
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // the flat is static
  const redrawShadows = () => { renderer.shadowMap.needsUpdate = high; };

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = env.texture;
  disposers.push(() => env.dispose());

  const rig = new THREE.Group();
  rig.name = 'Lighting_';
  scene.add(rig);

  const backdrop = createBackdrop(quality);
  scene.add(backdrop.group);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7358, 1);
  rig.add(hemi);

  const cx = (bounds.min[0] + bounds.max[0]) / 2;
  const cz = (bounds.min[2] + bounds.max[2]) / 2;
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.position.set(cx - 15, 9.2, cz + 7);
  sun.target.position.set(cx, 0.6, cz);
  sun.castShadow = high;
  const c = sun.shadow.camera;
  c.left = -9; c.right = 9; c.top = 6; c.bottom = -6; c.near = 2; c.far = 34;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 3;
  rig.add(sun, sun.target);

  // Each point light has a day job (sky light just inside a window) and an
  // evening job (a lamp). It fades to zero before it changes place.
  // Low quality keeps one light for each of the main rooms.
  const chosen = high ? fixtures.slice(0, 12) : fixtures.filter((f) => f.low !== false).slice(0, 7);
  const lamps = chosen.map((f, i) => {
    const light = new THREE.PointLight(0xffffff, 0, 5, 2);
    light.name = `Lighting_${f.room}_${i}`;
    rig.add(light);
    return { light, night: f, day: windows[i] || null };
  });

  const dayCool = new THREE.Color(0xe9edf0);
  const warm = new THREE.Color(0xffc68f);
  const sunDay = new THREE.Color(0xffe3bd);
  const sunEve = new THREE.Color(0x6f86c4);
  const hemiDay = new THREE.Color(0xf8f2e8);
  const hemiEve = new THREE.Color(0x8a86a0);
  const groundDay = new THREE.Color(0xb79f80);
  const groundEve = new THREE.Color(0x6a4a33);

  let value = 0;
  function setTimeOfDay(v) {
    value = clamp(Number(v) || 0);
    apply(value);
  }
  function apply(value) {
    const e = smooth(0, 1, value);
    const day = 1 - smooth(0, 0.5, value);
    const night = smooth(0.42, 0.95, value);
    renderer.toneMappingExposure = mix(1.0, 1.06, e);
    scene.environmentIntensity = mix(0.3, 0.1, e);
    hemi.color.lerpColors(hemiDay, hemiEve, e);
    hemi.groundColor.lerpColors(groundDay, groundEve, e);
    hemi.intensity = mix(0.82, 0.34, e);
    sun.color.lerpColors(sunDay, sunEve, e);
    sun.intensity = mix(high ? 5.5 : 1.5, high ? 0.35 : 0.2, e);
    const boost = high ? 1 : 1.35;
    for (const { light, day: d, night: k } of lamps) {
      if (day > 0 && d) {
        light.position.set(...d.position);
        light.color.copy(dayCool);
        light.distance = 5.2;
        light.intensity = 3.6 * d.power * day;
      } else {
        light.position.set(...k.position);
        light.color.copy(warm);
        light.distance = 5.2;
        light.intensity = 4.4 * k.power * night * boost;
      }
    }
    if (mats) {
      mats.shade.emissiveIntensity = mix(0.02, 1.5, night);
      mats.bulb.emissiveIntensity = mix(0.12, 3.2, night);
      mats.glow.opacity = 0.42 * night;
      mats.glow.visible = night > 0.001;
      mats.shadow.opacity = mix(1, 0.85, e);
    }
    mirrors?.forEach((m) => { m.uniforms.uEve.value = night; });
    backdrop.setEvening(e);
  }

  // Mirror pictures are taken once, on the first frame after the apartment is
  // in the scene.
  let mirrorsDone = !mirrors?.length;
  function takeMirrors() {
    let top = root;
    while (top.parent) top = top.parent;
    if (top !== scene) return;
    mirrorsDone = true;
    root.updateWorldMatrix(true, true);
    const restore = ctx.showCeiling();
    const amount = focus?.amount.value;
    if (focus) focus.amount.value = 0;
    redrawShadows();
    disposers.push(captureMirrors({ scene, renderer, root, materials: mirrors, state: apply, value, size: high ? 256 : 96 }));
    if (focus) focus.amount.value = amount;
    restore();
    redrawShadows();
  }

  const offCeiling = ctx.onCeiling(redrawShadows);
  setTimeOfDay(0);
  redrawShadows();

  return {
    setTimeOfDay,
    /** Call once per frame with the frame time in seconds. */
    update(dt = 0.016) {
      if (!mirrorsDone) takeMirrors();
      if (focus && focus.amount.value !== focus.target) {
        const k = 1 - Math.exp(-Math.min(dt, 0.1) * 6);
        focus.amount.value += (focus.target - focus.amount.value) * k;
        if (Math.abs(focus.target - focus.amount.value) < 0.003) focus.amount.value = focus.target;
      }
    },
    /** The illustrated surroundings; hide it if you bring your own sky. */
    backdrop: backdrop.group,
    get value() { return value; },
    dispose() {
      offCeiling();
      backdrop.dispose();
      scene.remove(rig);
      sun.dispose();
      hemi.dispose();
      lamps.forEach(({ light }) => light.dispose());
      disposers.forEach((f) => f());
      scene.environment = before.environment;
      scene.environmentIntensity = before.intensity;
      renderer.toneMapping = before.toneMapping;
      renderer.toneMappingExposure = before.exposure;
      renderer.outputColorSpace = before.space;
      renderer.shadowMap.enabled = before.shadows;
      renderer.shadowMap.autoUpdate = before.auto;
    },
  };
}
