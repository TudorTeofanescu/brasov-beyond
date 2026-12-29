// loadApartment(): one ApartmentModel, from the delivered GLB when it exists,
// otherwise from the procedural stand-in. See CONTRACT.md for the shape.
import * as THREE from 'three';
import { HOTSPOTS } from './hotspots.js';
import { createRig } from './lighting.js';
import { createDeliveredRig } from './delivered/lighting.js';
import { fetchDelivered, loadDelivered } from './delivered/index.js';

// Sky light just inside each window, for the stand-in's daytime rig.
const WINDOWS = [
  { position: [0.75, 1.7, 11.5], power: 1.25 },
  { position: [0.75, 1.55, 5.63], power: 1 },
  { position: [0.75, 1.55, 1.98], power: 1.1 },
  { position: [0.75, 1.5, 9.1], power: 0.9 },
  { position: [3.6, 1.9, 11.4], power: 0.55 },
  { position: [4.8, 1.8, 7.4], power: 0.26 },
  { position: [4.6, 1.8, 1.5], power: 0.6 },
  { position: [4.7, 1.8, 4.4], power: 0.36 },
  { position: [3.0, 1.9, 7.15], power: 0.25 },
];

export async function loadApartment({ quality = 'high', onProgress } = {}) {
  let last = 0;
  const progress = (v) => {
    last = Math.max(last, Math.min(1, v));
    try { onProgress?.(last); } catch { /* a progress bar must not stop the load */ }
  };
  progress(0.02);
  const data = await fetchDelivered();
  if (data) {
    try {
      const model = assemble('glb', await loadDelivered(data, quality, progress), quality);
      progress(1);
      return model;
    } catch (err) {
      console.info('[apartment] delivered model could not be used, showing the stand-in', err?.message || err);
    }
  }
  progress(0.1);
  const model = assemble('standin', await (await import('./standin/index.js')).buildStandin({ quality, onProgress: progress }), quality);
  progress(1);
  return model;
}

/* ---------- shared assembly ---------- */

function assemble(source, parts, quality) {
  const { root, mats, focus, rooms, doors, tour, bounds, obstacles, fixtures } = parts;
  const ceilings = [];
  root.traverse((o) => { if (o.name.startsWith('Ceiling_')) ceilings.push(o); });
  const listeners = new Set();
  const rigs = new Set();

  return {
    source,
    root,
    bounds,
    rooms,
    doors,
    tour,
    hotspots: parts.hotspots || HOTSPOTS.map((h) => ({ ...h })),
    obstacles,
    setCeilingVisible(visible) {
      ceilings.forEach((o) => { o.visible = Boolean(visible); });
      listeners.forEach((fn) => fn());
    },
    setRoomFocus(roomId) {
      const room = rooms.find((r) => r.id === roomId);
      if (!focus) return;
      focus.target = room ? 1 : 0;
      if (room) {
        const xs = room.polygon.map((p) => p[0]);
        const zs = room.polygon.map((p) => p[1]);
        focus.box.value.set(Math.min(...xs) - 0.05, Math.min(...zs) - 0.05, Math.max(...xs) + 0.05, Math.max(...zs) + 0.05);
      }
      // Without a rig there is nobody to ease the change.
      if (!rigs.size) focus.amount.value = focus.target;
    },
    createLighting(scene, renderer) {
      const rig = (parts.shared ? createDeliveredRig : createRig)(scene, renderer, {
        ...parts,
        quality, root, mats, mirrors: parts.mirrors, focus, bounds, fixtures, windows: WINDOWS,
        showCeiling() {
          const was = ceilings.map((o) => o.visible);
          ceilings.forEach((o) => { o.visible = true; });
          return () => ceilings.forEach((o, i) => { o.visible = was[i]; });
        },
        onCeiling(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      });
      rigs.add(rig);
      const dispose = rig.dispose;
      rig.dispose = () => { if (rigs.delete(rig)) dispose(); };
      return rig;
    },
    dispose() {
      [...rigs].forEach((r) => r.dispose());
      root.removeFromParent();
      parts.dispose();
    },
  };
}
