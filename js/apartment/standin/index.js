// Builds the procedural stand-in apartment from plan.js.
import * as THREE from 'three';
import { ROOMS, DOORS, BALCONY, CEILING } from '../plan.js';
import { createFocus, createMaterials } from './materials.js';
import { Builder } from './builder.js';
import { buildShell, bbox } from './shell.js';
import { buildFurniture, FIXTURES } from './furniture.js';
import { CAMERAS, TOUR } from './route.js';

export const centre = (polygon) => {
  // Area centroid, so L-shaped rooms get a sensible middle.
  let a = 0, cx = 0, cz = 0;
  polygon.forEach(([x0, z0], i) => {
    const [x1, z1] = polygon[(i + 1) % polygon.length];
    const k = x0 * z1 - x1 * z0;
    a += k; cx += (x0 + x1) * k; cz += (z0 + z1) * k;
  });
  return [cx / (3 * a), cz / (3 * a)].map((v) => Math.round(v * 1000) / 1000);
};

const breathe = () => new Promise((r) => setTimeout(r, 0));

export async function buildStandin({ quality, onProgress }) {
  const root = new THREE.Group();
  root.name = 'Apartment';
  const focus = createFocus();
  const { mats, family, mirrors, dispose } = createMaterials(quality, focus);
  onProgress(0.35);
  await breathe();
  const b = new Builder(mats, family);
  buildShell(b);
  onProgress(0.55);
  await breathe();
  buildFurniture(b);
  onProgress(0.8);
  await breathe();
  const geometries = b.build(root);
  onProgress(0.95);

  return {
    root,
    mats,
    mirrors,
    focus,
    fixtures: FIXTURES,
    obstacles: b.obstacles.map(({ id, room, min, max }) => ({ id, room, min, max })),
    bounds: { min: [BALCONY.slab[0], -0.24, 0], max: [6.1, CEILING + 0.14, BALCONY.slab[1] + BALCONY.slab[3]] },
    rooms: ROOMS.map((r) => ({
      id: r.id, name: r.name, area: r.area, polygon: r.polygon, center: centre(r.polygon), camera: CAMERAS[r.id],
    })),
    doors: DOORS.map((d) => ({ ...d })),
    tour: TOUR.map((t) => ({ ...t })),
    boxOf: (id) => bbox(ROOMS.find((r) => r.id === id).polygon),
    dispose() {
      geometries.forEach((g) => g.dispose());
      dispose();
    },
  };
}
