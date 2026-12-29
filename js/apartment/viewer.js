// The interactive apartment: dollhouse, walk-through and guided tour.
// mountViewer(el, { startRoom }) -> { dispose() }. See CONTRACT.md.

import { createPoster, createFallback, createUI, h } from './viewer/ui.js';

const defaultLoader = async (options) => (await import('./model.js')).loadApartment(options);

function ensureStyles() {
  const have = [...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => /css\/viewer\.css$/.test(l.href));
  if (have) return;
  document.head.append(h('link', { rel: 'stylesheet', href: new URL('../../css/viewer.css', import.meta.url).href }));
}

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}

const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

export function mountViewer(el, { startRoom, loader = defaultLoader } = {}) {
  ensureStyles();
  const touch = matchMedia('(pointer: coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const off = []; // undo list for listeners
  const listen = (target, type, fn, options) => { target.addEventListener(type, fn, options); off.push(() => target.removeEventListener(type, fn, options)); };

  const canvas = h('canvas', { class: 'v-canvas', tabindex: '0', role: 'img', 'aria-label': 'Three-dimensional model of the apartment. Use the arrow keys to look around, or pick a room from the list.' });
  const stage = h('div', { class: 'v-stage' }, canvas);
  const root = h('div', { class: 'viewer', role: 'region', 'aria-label': 'The apartment in 3D' }, stage);
  const poster = createPoster({ onEnter: () => begin('walk'), onAbove: () => begin('dollhouse') });
  root.append(poster.el);
  el.replaceChildren(root);

  let engine = null;
  let ui = null;
  let fallback = null;
  let model = null;
  let disposed = false;
  let began = false;
  let intent = null; // what to do once the model is there
  let time = document.documentElement.dataset.time === 'day' ? 0 : 1; // the site rests in the evening
  let onScreen = false;
  let fallbackRoom = null;
  const first = () => (model.rooms.some((r) => r.id === startRoom) ? startRoom : model.rooms[0].id);
  const focusCanvas = () => canvas.focus({ preventScroll: true });
  // No interest is pre-selected: the guest is asking for the apartment itself.
  async function stay() {
    try { if (fsElement()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch { /* the form still opens behind */ }
    emit('c11:request-stay', { interest: '' });
  }

  function begin(what, room) {
    if (fallback) { if (room) fallback.select(room); return; }
    if (!engine) { intent = [what, room]; fallbackRoom = room || null; poster.waiting(); return; }
    if (!began) {
      began = true;
      poster.hide();
      root.classList.add('is-live');
      ui.chrome.inert = false;
      ui.marks.inert = false;
    }
    if (what === 'walk') enter(room || first());
    else if (what === 'dollhouse') {
      ui.showHint(touch ? 'Swipe to turn. Tap a room to go inside.' : 'Drag to turn. Click a room to go inside.');
    }
    focusCanvas();
  }
  function enter(id) {
    const fromAbove = engine.state().mode === 'dollhouse';
    engine.goToRoom(id);
    if (fromAbove) ui.showHint(touch ? 'Drag to look around. Tap the floor to walk.' : 'Drag to look around. Click the floor to walk.', 7000);
  }

  function changeTime(v, tell = true) {
    time = v;
    engine?.setTime(v);
    ui?.setTime(v);
    if (tell) emit('c11:time-of-day', { value: v });
  }
  let measuring = false;
  function setMeasuring(v = !measuring) {
    if (v === measuring) return;
    measuring = v;
    engine.setMeasuring(v);
    engine.clearMeasure();
    ui.setMeasuring(v);
  }

  // ---- Fullscreen ------------------------------------------------------------
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  async function toggleFullscreen() {
    try {
      if (fsElement()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    } catch { ui.hideFullscreen(); }
  }

  const actions = {
    room: (id) => { setMeasuring(false); enter(id); focusCanvas(); },
    hoverRoom: (id) => engine.highlight(id),
    mode(m) {
      setMeasuring(false);
      const now = engine.state();
      if (m === 'dollhouse') engine.goToDollhouse();
      else if (m === 'tour') { if (now.mode !== 'tour') engine.startTour(); }
      else if (now.mode === 'tour') engine.leaveTour();
      else if (now.mode !== 'walk') enter(first());
      focusCanvas();
    },
    time: (v) => changeTime(v),
    measure: (v) => { setMeasuring(v); focusCanvas(); },
    measureClear: () => engine.clearMeasure(),
    zoom: (f) => engine.zoom(f),
    fullscreen: toggleFullscreen,
    stay,
    tourToggle: () => engine.toggleTour(),
    tourStep: (d) => engine.tourGo(engine.state().tour.index + d),
    tourLeave: () => { engine.leaveTour(); focusCanvas(); },
    focusCanvas,
  };

  // ---- Things pinned to the picture ------------------------------------------
  let turnOf = 0;
  let v3 = null;
  function place(node, p, state, lift = 0) {
    v3.set(p[0], p[1], p[2]).project(state.camera);
    if (v3.z > 1 || v3.z < -1 || Math.abs(v3.x) > 1.02 || Math.abs(v3.y) > 1.02) return false;
    node.style.transform = `translate(${((v3.x + 1) / 2 * state.size.w).toFixed(1)}px, ${((1 - v3.y) / 2 * state.size.h - lift).toFixed(1)}px)`;
    return true;
  }
  const show = (node, v) => { if (node.hidden === v) node.hidden = !v; };
  function pin(state) {
    const { mode, room, moving, camera } = state;
    const p = camera.position;
    const above = mode === 'dollhouse';
    const quiet = !began || (moving && (above || p.y > 2.2)) || mode === 'tour' || measuring;
    if (!above && !quiet && ui.spots.length) {
      // one sight line per frame is plenty
      const s = ui.spots[turnOf++ % ui.spots.length];
      if (s.data.room === room) s.clear = engine.visibleFromHere(v3.set(...s.data.position));
    }
    for (const s of ui.spots) {
      const d = Math.hypot(s.data.position[0] - p.x, s.data.position[1] - p.y, s.data.position[2] - p.z);
      const v = !quiet && (above || (s.data.room === room && s.clear && d < 9)) && place(s.el, s.data.position, state);
      show(s.el, v);
      if (!v && s.el.classList.contains('is-open') && !above && !moving) ui.closeCard(false);
    }
    for (const l of ui.labels) {
      const v = above && !quiet && !touch && place(l.el, [l.data.center[0], l.data.id === 'balcony' ? 0.05 : 2.4, l.data.center[1]], state);
      show(l.el, v);
    }
    const ends = engine.measureEnds();
    const both = ends.length === 2;
    show(ui.measureLabel, both && place(ui.measureLabel, [(ends[0].x + ends[1].x) / 2, (ends[0].y + ends[1].y) / 2, (ends[0].z + ends[1].z) / 2], state, 16));
    if (!above) ui.plan.setView(p.x, p.z, state.dir.x, state.dir.z, 2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect));
  }

  // Free space around the dollhouse, in pixels, so the panels never cover it.
  const narrow = () => root.clientWidth < 760;
  function insets() {
    const w = root.clientWidth;
    const hgt = root.clientHeight;
    if (!began) return narrow() ? { left: 0, right: 0, top: hgt * 0.02, bottom: hgt * 0.5 } : { left: w * 0.36, right: 0, top: 20, bottom: 20 };
    return narrow() ? { left: 0, right: 26, top: 64, bottom: 150 } : { left: 250, right: 30, top: 50, bottom: 84 };
  }

  // ---- Keyboard --------------------------------------------------------------
  const MOVES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
  const mine = () => began && (root.contains(document.activeElement) || (fsElement() === root && document.activeElement === document.body));
  listen(window, 'keydown', (e) => {
    if (!engine || !mine() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (ui.setHelp(false) || ui.closeCard(true)) return;
      if (ui.railOpen()) { ui.setRail(false); return; }
      if (measuring) { setMeasuring(false); return; }
      if (engine.state().mode !== 'dollhouse') { engine.goToDollhouse(); focusCanvas(); }
      return;
    }
    if (!MOVES.has(e.code) || !root.querySelector('.v-help').hidden) return;
    if (!e.code.startsWith('Shift')) e.preventDefault();
    engine.key(e.code, true);
  });
  listen(window, 'keyup', (e) => engine?.key(e.code, false));
  listen(window, 'blur', () => MOVES.forEach((c) => engine?.key(c, false)));

  // A plain scroll belongs to the page; Ctrl/⌘ + scroll (also a trackpad
  // pinch) or fullscreen zooms the model.
  listen(root, 'wheel', (e) => { if (!(e.ctrlKey || e.metaKey || fsElement() === root)) e.stopPropagation(); }, { capture: true, passive: true });

  // ---- Site events -----------------------------------------------------------
  listen(window, 'c11:enter-room', (e) => {
    const id = e.detail?.roomId;
    if (!id) return;
    if (model && !model.rooms.some((r) => r.id === id)) return;
    if (began) { setMeasuring(false); enter(id); } else begin('walk', id);
  });
  listen(window, 'c11:time-of-day', (e) => {
    const v = Number(e.detail?.value);
    if (Number.isFinite(v) && v !== time) changeTime(v, false);
  });

  // ---- Load ------------------------------------------------------------------
  async function load() {
    let mod;
    try {
      if (!hasWebGL()) throw Object.assign(new Error('WebGL is not available'), { webgl: true });
      poster.progress(0.05);
      const [engineModule, three, apartment] = await Promise.all([
        import('./viewer/engine.js'),
        import('three'),
        loader({ quality: touch ? 'low' : 'high', onProgress: (p) => poster.progress(typeof p === 'number' ? p : p?.total ? p.loaded / p.total : 0.5) }),
      ]);
      mod = apartment;
      if (disposed) { mod.dispose(); return; }
      model = mod;
      v3 = new three.Vector3();
      ui = createUI({ model, touch, actions });
      engine = engineModule.createEngine({
        canvas, model, touch, reduced, time, getInsets: insets,
        on: {
          mode: (m) => ui.setMode(m),
          room: (id) => ui.setRoom(id),
          tour: (s, stop) => ui.setTour(s, stop),
          tourTick: (s) => ui.tickTour(s),
          measure: (m) => ui.setMeasure(m),
          interact: () => ui.hideHint(),
          tap: () => { const open = ui.railOpen(); ui.setRail(false); return ui.closeCard(false) || open; },
          veil: () => { ui.veil.classList.remove('is-on'); void ui.veil.offsetWidth; ui.veil.classList.add('is-on'); },
          frame: pin,
        },
      });
      stage.append(ui.veil, ui.marks);
      root.append(ui.chrome, ui.live);
      ui.chrome.inert = true;
      ui.marks.inert = true;
      ui.setMode('dollhouse');
      ui.setTime(time);
      if (narrow()) ui.setMap(false);
      if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) ui.hideFullscreen();
      poster.progress(1);
      poster.ready();
      root.classList.add('is-loaded');
      updateRunning();
      exposeHook();
      if (intent) begin(...intent);
    } catch (error) {
      if (disposed) return;
      if (!error.webgl) console.warn('Apartment viewer:', error);
      engine?.dispose();
      engine = null;
      ui = null;
      await showFallback(error.webgl
        ? 'This browser cannot show the 3D model, so here is the plan of the apartment.'
        : 'The 3D model did not open, so here is the plan of the apartment.', !error.webgl);
    }
  }

  /**
   * window.__c11viewer: a hook for the film capture script and for testing.
   * The first setPose() stops the live loop and hides the interface; from then
   * on the canvas only changes when renderOnce() or grab() is called.
   *   setSize(w, h, pixelRatio)      size of the picture (drawn at that size)
   *   setPose([x,y,z], [x,y,z], { fov, roll })   camera and what it looks at
   *   setTime(0..1)                  0 day, 1 evening
   *   setCeiling(bool)               false for views from above
   *   renderOnce({ sky })            sky: true keeps the panorama from above
   *   grab(type, quality)            renders and returns a data URL
   */
  function exposeHook() {
    const clean = () => { began = true; root.classList.add('is-live'); ui.chrome.style.display = 'none'; ui.marks.style.display = 'none'; ui.veil.style.display = 'none'; poster.el.style.display = 'none'; };
    window.__c11viewer = {
      engine, model, canvas,
      setSize: (w, h, ratio) => { clean(); engine.filmPose([1, 1.5, -1], [0, 1.5, -1]); engine.filmSize(w, h, ratio); },
      setPose: (position, target, options) => { clean(); engine.filmPose(position, target, options); },
      setTime: (v) => engine.filmTime(v),
      setCeiling: (v) => engine.setCeiling(v),
      renderOnce: (options) => engine.filmFrame(options),
      grab: (type = 'image/jpeg', quality = 0.95) => { engine.filmFrame(); return canvas.toDataURL(type, quality); },
      info: () => ({ calls: engine.renderer.info.render.calls, triangles: engine.renderer.info.render.triangles, programs: engine.renderer.info.programs.length }),
    };
  }

  async function showFallback(message, canRetry) {
    let rooms = model?.rooms;
    let doors = model?.doors;
    if (!rooms) {
      const plan = await import('./plan.js').catch(() => null);
      rooms = (plan?.ROOMS || []).map((r) => ({ ...r, center: middle(r.polygon) }));
      doors = plan?.DOORS || [];
    }
    if (disposed) return;
    fallback = createFallback({
      rooms, doors, message, onStay: stay,
      onRetry: canRetry ? () => { handle.dispose(); Object.assign(handle, mountViewer(el, { startRoom, loader })); } : null,
    });
    if (rooms.length) { root.replaceChildren(fallback.el); if (fallbackRoom) fallback.select(fallbackRoom); }
    else root.replaceChildren(h('p', { class: 'v-fallback-line' }, message));
  }

  // ---- Run only while it can be seen -----------------------------------------
  const updateRunning = () => engine?.setRunning(onScreen && !document.hidden);
  const io = new IntersectionObserver((entries) => { onScreen = entries[entries.length - 1].isIntersecting; updateRunning(); });
  io.observe(root);
  const ro = new ResizeObserver(() => engine?.resize());
  ro.observe(stage);
  off.push(() => io.disconnect(), () => ro.disconnect());
  listen(document, 'visibilitychange', updateRunning);
  const onFs = () => { const on = fsElement() === root; root.classList.toggle('is-full', on); ui?.setFullscreen(on); };
  listen(document, 'fullscreenchange', onFs);
  listen(document, 'webkitfullscreenchange', onFs);
  listen(canvas, 'webglcontextlost', (e) => { e.preventDefault(); engine?.setRunning(false); });
  listen(canvas, 'webglcontextrestored', updateRunning);

  const handle = {
    state: () => (engine ? { ...engine.state(), began } : null),
    engine: () => engine,
    dispose() {
      if (disposed) return;
      disposed = true;
      off.forEach((f) => f());
      ui?.dispose();
      if (window.__c11viewer?.engine === engine) delete window.__c11viewer;
      engine?.dispose();
      root.remove();
    },
  };
  load();
  return handle;
}

function middle(poly) {
  const xs = poly.map((p) => p[0]);
  const zs = poly.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
}
