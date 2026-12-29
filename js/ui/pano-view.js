// The 360° viewer: a full-viewport dialog with its own small renderer, built
// on open and thrown away on close. Pictures are equirectangular, with
// three.js -z at the image centre.
import * as THREE from 'three';
import { panoLook, PANO_NOTE } from '../../data/content.js';
import { el } from './dom.js';

const FOV = { min: 35, max: 95 };
const EDGE = 85;        // the view never tilts past this, so the poles stay out of the middle
const DRIFT = 2.4;      // auto-pan, degrees per second
const KEY_SPEED = 55;   // arrow keys, degrees per second
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let open = false;

export function openPano({ id, title, opener }) {
  if (open) return;
  open = true;

  const src = `media/panos/${id}.jpg`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const stop = new AbortController();
  const on = (node, type, fn, opts = {}) => node.addEventListener(type, fn, { signal: stop.signal, ...opts });

  const stage = el('div', { className: 'pano__stage', tabIndex: 0 });
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', `${title}, 360° view. Arrow keys look around, plus and minus zoom.`);
  const status = el('p', { className: 'pano__status', textContent: 'Opening the room' });
  status.setAttribute('role', 'status');
  const close = el('button', { className: 'btn pano__close', type: 'button', textContent: 'Close' });
  close.setAttribute('aria-label', 'Close the 360° view');
  const heading = el('h2', { id: 'pano-title', textContent: title });
  const dialog = el('dialog', { className: 'pano' }, stage, status,
    el('div', { className: 'pano__top' }, heading, close),
    el('div', { className: 'pano__foot' },
      el('p', { textContent: PANO_NOTE }),
      el('p', { className: 'pano__hint', textContent: touch ? 'Drag to look, pinch to zoom' : 'Drag to look, scroll to zoom' })));
  dialog.setAttribute('aria-labelledby', 'pano-title');

  let renderer; let texture; let geometry; let material; let resize;
  let frame = 0;

  const dispose = () => {
    if (!open) return;
    open = false;
    cancelAnimationFrame(frame);
    stop.abort();
    resize?.disconnect();
    geometry?.dispose();
    material?.dispose();
    texture?.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
    document.body.classList.remove('is-locked');
    if (dialog.open) dialog.close();
    dialog.remove();
    opener?.focus({ preventScroll: true });
  };

  document.body.append(dialog);
  document.body.classList.add('is-locked');
  dialog.showModal();
  close.focus();

  on(close, 'click', dispose);
  on(dialog, 'cancel', (e) => { e.preventDefault(); dispose(); });
  on(window, 'hashchange', dispose); // Back leaves the view, not just the page under it

  // ---- Looking ---------------------------------------------------------------
  let yaw = panoLook[id] || 0; // degrees to the right of the image centre
  let pitch = -4;
  let fov = innerWidth < innerHeight ? 85 : 68;
  let vYaw = 0; let vPitch = 0; // degrees per second, after a drag
  let drifting = !reduced;
  let dirty = true;
  const held = new Set();
  const pointers = new Map();

  const zoom = (next) => { fov = clamp(next, FOV.min, FOV.max); dirty = true; };
  const look = (dy, dp) => {
    const limit = EDGE - fov / 2;
    yaw += dy;
    pitch = clamp(pitch + dp, -limit, limit);
    dirty = true;
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  };

  on(stage, 'pointerdown', (e) => {
    if (e.button) return;
    drifting = false;
    vYaw = vPitch = 0;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    try { stage.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    stage.classList.add('is-held');
  });
  on(stage, 'pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const before = pointers.size === 2 ? spread() : 0;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    const dt = Math.max(8, e.timeStamp - p.t) / 1000;
    Object.assign(p, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (before) { zoom(fov * before / spread()); return; }
    if (pointers.size > 1) return;
    const k = fov / stage.clientHeight;
    look(-dx * k, dy * k);
    vYaw = vYaw * 0.6 + (-dx * k / dt) * 0.4;
    vPitch = vPitch * 0.6 + (dy * k / dt) * 0.4;
  });
  const release = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    // Held still before letting go, or lifted out of a pinch: no glide.
    if (reduced || pointers.size > 1 || e.timeStamp - p.t > 80) vYaw = vPitch = 0;
    vYaw = clamp(vYaw, -160, 160);
    vPitch = clamp(vPitch, -90, 90);
    pointers.delete(e.pointerId);
    if (!pointers.size) stage.classList.remove('is-held');
  };
  on(stage, 'pointerup', release);
  on(stage, 'pointercancel', release);

  on(dialog, 'wheel', (e) => {
    e.preventDefault();
    drifting = false;
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    zoom(fov * Math.exp(clamp(px, -120, 120) * (e.ctrlKey ? 0.008 : 0.0015)));
  }, { passive: false });

  on(dialog, 'keydown', (e) => {
    e.stopPropagation(); // the page and the 3D walkthrough listen for keys too
    if (e.key === 'Escape') { e.preventDefault(); dispose(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      (document.activeElement === close ? stage : close).focus();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^Arrow/.test(e.key)) held.add(e.key);
    else if (e.key === '+' || e.key === '=') zoom(fov * 0.9);
    else if (e.key === '-') zoom(fov / 0.9);
    else return;
    e.preventDefault();
    drifting = false;
    vYaw = vPitch = 0;
  });
  on(dialog, 'keyup', (e) => held.delete(e.key));
  on(window, 'blur', () => held.clear());

  // ---- Picture ---------------------------------------------------------------
  const flat = () => { // no WebGL: the picture laid flat, scrolled sideways
    status.remove();
    stage.classList.add('is-flat');
    const img = new Image();
    img.src = src;
    img.alt = '';
    stage.replaceChildren(img);
    dialog.querySelector('.pano__hint').textContent = 'This browser cannot turn the view, so here is the whole picture laid flat';
  };

  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
  } catch {
    flat();
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.5 : 2));
  stage.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 20);
  camera.rotation.order = 'YXZ';
  geometry = new THREE.SphereGeometry(10, 96, 48);
  geometry.scale(-1, 1, 1);          // seen from inside, not mirrored
  geometry.rotateY(-Math.PI / 2);    // image centre to -z
  resize = new ResizeObserver(() => {
    const w = stage.clientWidth; const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    dirty = true;
  });
  resize.observe(stage);

  let last = 0;
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (drifting) look(DRIFT * dt, 0);
    else if (held.size) {
      const s = KEY_SPEED * dt * (fov / 68);
      look((held.has('ArrowRight') - held.has('ArrowLeft')) * s, (held.has('ArrowUp') - held.has('ArrowDown')) * s);
    } else if (!pointers.size && (vYaw || vPitch)) {
      look(vYaw * dt, vPitch * dt);
      const k = Math.exp(-dt * 3.2);
      vYaw *= k; vPitch *= k;
      if (Math.hypot(vYaw, vPitch) < 0.4) vYaw = vPitch = 0;
    }
    if (!dirty) return;
    dirty = false;
    look(0, 0); // keep the tilt inside its limit after a zoom
    dirty = false;
    camera.fov = fov;
    camera.rotation.set(THREE.MathUtils.degToRad(pitch), THREE.MathUtils.degToRad(-yaw), 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };

  new THREE.TextureLoader().load(src, (t) => {
    if (stop.signal.aborted) { t.dispose(); return; }
    texture = t;
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.anisotropy = 4;
    material = new THREE.MeshBasicMaterial({ map: t });
    scene.add(new THREE.Mesh(geometry, material));
    status.remove();
    stage.classList.add('is-ready');
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }, undefined, () => {
    if (!stop.signal.aborted) status.textContent = 'This view could not be loaded. Please close it and try again.';
  });
}
