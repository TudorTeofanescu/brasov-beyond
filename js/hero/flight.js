// The opening flight. mountHero(el, { scroller }) -> { dispose() }.
// Scroll through `scroller` drives one camera move on the apartment model:
//   0    night, the lit flat floating in the snow, lid on
//   .5   lid off, all rooms seen from above
//   1    standing in the living room, facing the balcony and the hills
// Until the first frame is ready (or if anything fails) the mount stays empty
// and the shell's drawing stays visible.

const DRIFT_FPS = 24; // at rest: snow and a slow sway
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}

// After the headline has been painted and the page is quiet.
function whenIdle(fn) {
  let frame = 0, timer = 0, idle = 0;
  frame = requestAnimationFrame(() => {
    timer = setTimeout(() => {
      if ('requestIdleCallback' in window) idle = requestIdleCallback(fn, { timeout: 1500 });
      else fn();
    }, 120);
  });
  return () => { cancelAnimationFrame(frame); clearTimeout(timer); if (idle) cancelIdleCallback(idle); };
}

// Resolves once the element has a box: its view may have been closed again
// while we waited, and then nothing is loaded.
const whenShown = (el) => new Promise((done) => {
  if (el.clientHeight) { done(); return; }
  const ro = new ResizeObserver(() => { if (el.clientHeight) { ro.disconnect(); done(); } });
  ro.observe(el);
});

export function mountHero(el, { scroller } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const track = scroller || el.closest('[data-scroller]') || el;
  let time = document.documentElement.dataset.time === 'day' ? 0 : 1;
  let scene = null; // the running flight
  let disposed = false;
  let rebuilds = 0;
  let cancelWait = () => {};

  const progress = () => {
    if (still) return 0;
    const r = track.getBoundingClientRect();
    const room = r.height - (el.clientHeight || innerHeight);
    return room > 1 ? clamp(-r.top / room) : 0;
  };
  const onTime = (e) => {
    const v = Number(e.detail?.value);
    if (Number.isFinite(v)) { time = clamp(v); scene?.wake(); }
  };
  addEventListener('c11:time-of-day', onTime);

  async function begin() {
    try {
      await whenShown(el);
      if (disposed) return;
      const made = await createFlight({ el, still, touch, progress, time: () => time, gone: () => disposed, onLost });
      if (disposed) made?.dispose(); else scene = made;
    } catch (err) {
      console.info('[hero] no 3D opening, the drawing stays', err?.message || err);
    }
  }
  // The graphics context can be taken away (phones, driver resets). Try again once.
  function onLost() {
    scene?.dispose();
    scene = null;
    if (disposed || rebuilds++ > 0) return;
    const t = setTimeout(begin, 1500);
    cancelWait = () => clearTimeout(t);
  }

  if (hasWebGL()) cancelWait = whenIdle(begin);
  return {
    dispose() {
      disposed = true;
      cancelWait();
      removeEventListener('c11:time-of-day', onTime);
      scene?.dispose();
      scene = null;
    },
  };
}

async function createFlight({ el, still, touch, progress, time, gone, onLost }) {
  const [THREE, { loadApartment }, { buildPath }, { createVeil, createSnow }, { createRoof }] = await Promise.all([
    import('three'), import('../apartment/model.js'), import('./path.js'), import('./atmosphere.js'), import('./roof.js'),
  ]);
  const undo = [];
  const dispose = () => { while (undo.length) { try { undo.pop()(); } catch { /* keep undoing */ } } };
  try {
    const quality = touch ? 'low' : 'high';
    const model = await loadApartment({ quality });
    undo.push(() => model.dispose());
    if (gone()) { dispose(); return null; }

    const canvas = document.createElement('canvas');
    canvas.className = 'hero3d';
    canvas.setAttribute('aria-hidden', 'true');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    undo.push(() => { renderer.dispose(); renderer.forceContextLoss(); });
    renderer.setClearColor(0x0d1513);
    let ratio = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 600);
    scene.add(model.root);
    const lighting = model.createLighting(scene, renderer);
    undo.push(() => lighting.dispose());
    const veil = createVeil();
    const snow = createSnow(model.bounds, touch ? 1100 : 2400);
    scene.add(veil.mesh, snow.points);
    undo.push(() => veil.dispose(), () => snow.dispose());
    const roof = createRoof(model);
    undo.push(() => roof.dispose());

    const box = new THREE.Box3(new THREE.Vector3(...model.bounds.min), new THREE.Vector3(...model.bounds.max));
    const centre = box.getCenter(new THREE.Vector3());
    const reach = box.getSize(new THREE.Vector3()).length() / 2;
    const shot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 30, lift: 0 };
    const v = new THREE.Vector3();
    let path, width = 0, height = 0;
    let p = progress(); // eased progress, what the camera shows
    let light = time();
    let clock = 0;

    function resize() {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return false;
      if (w === width && h === height) return true;
      width = w; height = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      path = buildPath(model, w / h);
      return true;
    }

    function pose() {
      path(p, shot);
      const outside = 1 - smooth(0.6, 0.9, p);
      camera.position.copy(shot.position);
      const far = shot.position.distanceTo(shot.target);
      const sway = far * (0.006 + 0.016 * outside);
      camera.position.x += Math.sin(clock * 0.17) * sway * outside;
      camera.position.z += Math.cos(clock * 0.13) * sway * outside;
      camera.position.y += Math.sin(clock * 0.21) * sway * 0.35;
      const distance = camera.position.distanceTo(centre);
      const indoors = camera.position.y < box.max.y - 0.3 && p > 0.6;
      camera.near = distance > reach + 3 ? 1 : 0.06;
      camera.fov = shot.fov;
      camera.aspect = width / height;
      camera.setViewOffset(width, height, 0, shot.lift * height, width, height);
      camera.lookAt(shot.target);
      camera.updateMatrixWorld();

      roof.set(p, indoors, light);
      // The fog stands just behind the building and opens as we go in.
      const u = veil.uniforms;
      const n = camera.near, f = camera.far, d = distance + reach + 1.5;
      u.uDepth.value = (f + n) / (f - n) - (2 * f * n) / ((f - n) * d);
      u.uOpacity.value = 1 - smooth(0.76, 0.9, p);
      if (lighting.backdrop) lighting.backdrop.visible = u.uOpacity.value < 0.999;
      veil.mesh.visible = u.uOpacity.value > 0.004;
      v.copy(centre).project(camera);
      u.uGlow.value.set(v.x, v.y);
      const s = reach / (distance * Math.tan((camera.fov * Math.PI) / 360));
      u.uSpread.value.set((s * 1.35 * height) / width, s * 1.05);
      snow.uniforms.uTime.value = clock + 40;
      snow.uniforms.uRatio.value = ratio;
      snow.uniforms.uScale.value = (height * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    }

    function setLight(value) {
      light = value;
      lighting.setTimeOfDay(value);
      veil.uniforms.uEve.value = snow.uniforms.uEve.value = value;
    }
    function draw(dt) {
      pose();
      lighting.update(dt);
      renderer.render(scene, camera);
    }

    if (!resize()) await new Promise((r) => { const ro = new ResizeObserver(() => { if (resize()) { ro.disconnect(); r(); } }); ro.observe(el); });
    setLight(light);
    pose();
    if (lighting.backdrop && !still) lighting.backdrop.visible = true; // compiled now, shown later
    if (!still) { roof.rehearse(true); await renderer.compileAsync(scene, camera); roof.rehearse(false); }
    await renderer.compileAsync(scene, camera);
    if (gone()) { dispose(); return null; }
    p = progress();
    draw(0.016);

    // ---- on stage ----
    const vignette = document.createElement('div');
    vignette.className = 'hero3d hero3d--vignette';
    vignette.setAttribute('aria-hidden', 'true');
    el.append(canvas, vignette);
    undo.push(() => { canvas.remove(); vignette.remove(); });
    canvas.getBoundingClientRect(); // so that the fade has a start
    canvas.classList.add('is-in');
    vignette.classList.add('is-in');

    let frame = 0, last = 0, lastDraw = 0, onScreen = true, slow = 0, moving = false;
    const active = () => onScreen && !document.hidden;
    const wake = () => { if (!frame && active()) { last = 0; frame = requestAnimationFrame(tick); } };
    function tick(now) {
      frame = 0;
      if (!active()) return;
      const goal = progress(), day = time();
      const wasMoving = moving;
      moving = Math.abs(goal - p) > 0.0002 || Math.abs(day - light) > 0.002;
      if (!still) frame = requestAnimationFrame(tick);
      if (!moving && now - lastDraw < 1000 / DRIFT_FPS - 4) return;
      const dt = last ? Math.min(1, (now - last) / 1000) : 0.016;
      last = lastDraw = now;
      if (still) setLight(day);
      else {
        clock += Math.min(dt, 0.1);
        p = Math.abs(goal - p) > 0.0002 ? p + (goal - p) * (1 - Math.exp(-dt * 4.2)) : goal;
        if (light !== day) setLight(Math.abs(day - light) > 0.002 ? light + (day - light) * (1 - Math.exp(-dt * 3.5)) : day);
        // A struggling machine gets fewer pixels rather than fewer frames.
        if (moving && wasMoving) {
          slow = dt > 0.036 ? slow + 1 : Math.max(0, slow - 1);
          if (slow > 24 && ratio > 0.8) { slow = 0; ratio = Math.max(0.8, ratio * 0.75); width = 0; resize(); }
        }
      }
      draw(dt);
    }

    const io = new IntersectionObserver(([e]) => {
      const now = e.isIntersecting;
      if (now && !onScreen) p = progress(); // no catching up on a return
      onScreen = now;
      wake();
    });
    io.observe(el);
    const ro = new ResizeObserver(() => {
      const was = `${width}x${height}`;
      if (resize() && was !== `${width}x${height}` && active()) draw(0.016); // same task, so no blank flash
    });
    ro.observe(el);
    const onVisible = () => wake();
    const lost = (e) => { e.preventDefault(); onLost(); };
    document.addEventListener('visibilitychange', onVisible);
    canvas.addEventListener('webglcontextlost', lost);
    undo.push(() => {
      cancelAnimationFrame(frame);
      frame = 0;
      onScreen = false;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
      canvas.removeEventListener('webglcontextlost', lost);
    });
    lighting.onChange = wake; // phones: the other time of day arrived
    wake();
    return { wake, dispose };
  } catch (err) {
    dispose();
    throw err;
  }
}
