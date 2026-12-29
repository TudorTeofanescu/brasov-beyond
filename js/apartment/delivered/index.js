// Loads the model made in Blender (models/) and prepares its materials.
//
// models/manifest.json says which files exist, so nothing is probed. When the
// evening bake arrives, put it in models/lightmaps-evening/ (same file names)
// with models/view-360-evening.jpg and set
//   "evening": { "lightmaps": "lightmaps-evening/", "view": "view-360-evening.jpg" }
import * as THREE from 'three';
import { mirrorMaterial } from '../standin/mirrors.js';
import { createFocus } from '../standin/materials.js';
import { createNav } from '../viewer/nav.js';
import { createShared, lampUniforms, shade, ROOM_LAMPS, SHELL_LAMPS } from './shading.js';
import { placeHotspots } from './hotspots.js';

const MODELS = new URL('../../../models/', import.meta.url);
const GLB_BYTES = 9.2e6; // used when the server does not say

// These objects are groups with room to walk between their parts, so one box
// round the whole would close the balcony. [x0, z0, x1, z1] of each part.
const PARTS = {
  Furn_balcony_lounge: { bench: [-1.4, -0.46, -0.32, 0.14], chair_a: [-1.24, -1.72, -0.82, -1.2], table: [-1.32, -2.25, -0.72, -1.65], chair_b: [-1.24, -2.7, -0.82, -2.2] },
  Furn_balcony_plants: { tall: [-1.4, -5.4, -0.9, -4.3], pot: [-1.36, -3.56, -1.04, -3.24] },
};

// Worded as on the rest of the page.
const NAMES = { bed1: 'Bedroom one', bed2: 'Bedroom two', entry: 'Entrance' };

// Open passages: these pairs share their lamps.
const TOGETHER = { niche: 'kitchen', entry: 'hall' };

export async function fetchDelivered() {
  try {
    const get = async (f) => { const r = await fetch(new URL(f, MODELS)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };
    const manifest = await get('manifest.json');
    const data = await get(manifest.rooms || 'rooms.json');
    return Array.isArray(data?.rooms) && data.rooms.length ? { manifest, data } : null;
  } catch {
    return null;
  }
}

async function loadPicture(path, { size = 0, lightmap = false } = {}) {
  let t;
  const url = new URL(path, MODELS).href;
  if (size) {
    const blob = await (await fetch(url)).blob();
    t = new THREE.Texture(await createImageBitmap(blob, { resizeWidth: size, resizeHeight: lightmap ? size : size / 2, resizeQuality: 'high', imageOrientation: lightmap ? 'none' : 'flipY' }));
    t.needsUpdate = true;
  } else t = await new THREE.TextureLoader().loadAsync(url);
  t.flipY = !lightmap && !size;
  t.channel = lightmap ? 1 : 0;
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false; // light of one island must not bleed into the next
  t.minFilter = THREE.LinearFilter;
  if (!lightmap) t.wrapS = THREE.RepeatWrapping;
  return t;
}

export async function loadDelivered({ manifest, data }, quality, progress) {
  const low = quality === 'low';
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gltf = await new GLTFLoader().loadAsync(new URL(manifest.model || 'apartment.glb', MODELS).href, (e) => {
    progress(0.04 + 0.7 * Math.min(1, e.loaded / (e.lengthComputable && e.total ? e.total : GLB_BYTES)));
  });
  progress(0.78);
  const root = gltf.scene;
  root.name = 'Apartment';
  root.updateMatrixWorld(true);

  // ---- Pictures --------------------------------------------------------------
  const about = (o, key) => o.userData[key] ?? o.parent?.userData[key];
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const files = new Set(meshes.map((o) => about(o, 'lightmap')).filter((f) => typeof f === 'string'));
  const evening = manifest.evening || null;
  const day = new Map();
  const night = new Map();
  let got = 0;
  const count = files.size * (evening ? 2 : 1) + 1;
  const tick = (v) => { progress(0.78 + 0.18 * (++got / count)); return v; };
  const side = (f) => (low ? (f.includes('shell') ? 1536 : 768) : 0);
  const jobs = [...files].map(async (f) => { day.set(f, tick(await loadPicture(f, { size: side(f), lightmap: true }))); });
  if (evening) jobs.push(...[...files].map(async (f) => { night.set(f, tick(await loadPicture(evening.lightmaps + f.split('/').pop(), { size: side(f), lightmap: true }).catch(() => null))); }));
  const [viewDay, viewEvening] = await Promise.all([
    loadPicture(manifest.view, { size: low ? 2048 : 0 }).then(tick),
    evening?.view ? loadPicture(evening.view, { size: low ? 2048 : 0 }).catch(() => null) : null,
    ...jobs,
  ]);

  // ---- Rooms -----------------------------------------------------------------
  const rooms = data.rooms.map(({ obstacles: _o, ...r }) => ({ ...r, name: NAMES[r.id] || r.name, polygon: r.polygon.map((p) => [...p]) }));
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const boxOf = (id) => {
    const p = byId.get(id).polygon;
    const xs = p.map((q) => q[0]);
    const zs = p.map((q) => q[1]);
    return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
  };
  const groupOf = (id) => TOGETHER[id] || id;
  const groupBox = (id) => {
    const all = rooms.filter((r) => groupOf(r.id) === groupOf(id)).map((r) => boxOf(r.id));
    return [Math.min(...all.map((b) => b[0])) - 0.02, Math.min(...all.map((b) => b[1])) - 0.02, Math.max(...all.map((b) => b[2])) + 0.02, Math.max(...all.map((b) => b[3])) + 0.02];
  };
  const nodeBox = (name) => { const o = root.getObjectByName(name); return o ? new THREE.Box3().setFromObject(o) : null; };
  const obstacles = data.rooms.flatMap((r) => (r.obstacles || []).flatMap((o) => {
    const b = nodeBox(o.node);
    if (b && PARTS[o.node]) return Object.entries(PARTS[o.node]).map(([k, q]) => ({ id: `${o.node}_${k}`, room: r.id, min: [q[0], 0, q[1]], max: [q[2], b.max.y, q[3]] }));
    return { id: o.node, room: r.id, min: [o.min[0], b ? b.min.y : 0, o.min[1]], max: [o.max[0], b ? b.max.y : 1, o.max[1]] };
  }));

  // ---- Lamps: wherever the model has something that glows -------------------
  const lamps = [];
  for (const o of meshes) {
    const kind = o.material.name;
    const room = about(o, 'room');
    if (!/^glow/.test(kind) || !byId.has(room)) continue;
    const spot = /_spots/.test(o.name) || /_spots/.test(o.parent.name);
    const strip = kind === 'glowsoft';
    for (const position of clusters(o, strip ? 0.9 : 0.3)) {
      const small = ['wc', 'bath'].includes(room) ? 0.8 : 1;
      lamps.push({ room, group: groupOf(room), spot, position, box: groupBox(room), power: (spot ? 3.9 : strip ? 0.4 : 1.55) * small });
    }
  }

  // ---- Materials -------------------------------------------------------------
  const focus = createFocus();
  const shared = createShared(focus);
  const uniforms = new Map();
  const lampsFor = (id) => {
    if (!uniforms.has(id)) {
      uniforms.set(id, byId.has(id)
        ? lampUniforms(lamps.filter((l) => l.group === groupOf(id)), ROOM_LAMPS)
        : lampUniforms(lamps, SHELL_LAMPS));
    }
    return uniforms.get(id);
  };
  const made = new Map();
  const materials = [];
  const mirrors = [];
  for (const o of meshes) {
    const src = o.material;
    const room = about(o, 'room');
    o.userData.room ??= room;
    if (src.name === 'mirror' && byId.has(room)) {
      // Mirrors show the room itself, corrected for the size of the room.
      o.geometry.applyMatrix4(o.matrixWorld);
      o.geometry.computeVertexNormals();
      o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1);
      if (o.parent !== root) root.attach(o);
      o.matrix.identity();
      const b = boxOf(room);
      const spot = { eye: byId.get(room).pano?.position || [byId.get(room).center[0], 1.5, byId.get(room).center[1]], min: [b[0], 0, b[1]], max: [b[2], 2.5, b[3]] };
      o.material = mirrorMaterial(spot);
      o.material.side = THREE.FrontSide;
      mirrors.push({ mesh: o, material: o.material, spot });
      continue;
    }
    const map = about(o, 'lightmap');
    const shadeLamp = src.name === 'linenw' && /nightstands|floor_lamp|console|vanity/.test(o.name + o.parent.name);
    const between = o.name.startsWith('Door_') || o.parent.name.startsWith('Door_') || !byId.has(room); // seen from two rooms
    const key = [src.uuid, map, room, shadeLamp, between].join();
    if (!made.has(key)) {
      const m = src.clone();
      const metal = m.metalness > 0.5;
      const glassy = m.transparent;
      const entry = { material: m, room, reflect: metal ? 1 : glassy ? 0.9 : src.name === 'ceramic' ? 0.12 : m.roughness < 0.3 ? 0.3 : m.roughness < 0.55 ? 0.22 : 0.12 };
      if (day.get(map) && o.geometry.attributes.uv1) {
        m.lightMap = day.get(map);
        m.lightMapIntensity = 4 * Math.PI; // stored divided by 4; three divides by pi
        shade(m, shared, { lamps: lampsFor(between ? 'shell' : room), size: between ? SHELL_LAMPS : ROOM_LAMPS, walls: between, evening: night.get(map) || null });
      }
      if (src.name === 'glow') entry.glow = [1.6, 7];
      else if (src.name === 'glowsoft') entry.glow = [0.9, 3];
      else if (shadeLamp) { m.emissive = new THREE.Color(1, 0.6, 0.3); m.emissiveMap = m.map; entry.glow = [0.05, 0.95]; }
      for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = low ? 2 : 8;
      if (low && m.normalMap && !metal) { m.normalMap = null; }
      if (glassy) m.depthWrite = false;
      made.set(key, m);
      materials.push(entry);
    }
    o.material = made.get(key);
  }

  // ---- Tour ------------------------------------------------------------------
  // `via` holds the corners between two stops, for anyone without path-finding.
  const doors = data.doors || [];
  const nav = createNav(rooms, doors, obstacles);
  for (const r of rooms) r.center = nav.nearest(...r.center) || r.center;
  const stops = (data.tour || []).map((s) => {
    const p = nav.nearest(s.position[0], s.position[2], 0.8); // not inside a chair
    return p ? { ...s, position: [p[0], s.position[1], p[1]] } : s;
  });
  const tour = stops.map((s, i, all) => {
    const from = all[i - 1]?.position;
    const way = from && nav.path([from[0], from[2]], [s.position[0], s.position[2]]);
    return { ...s, seconds: Math.max(6, s.seconds || 0), via: way ? way.slice(1, -1).map((p) => p.map((v) => +v.toFixed(3))) : [] };
  });
  progress(0.98);

  const box = new THREE.Box3().setFromObject(root);
  return {
    root, rooms, doors, tour, obstacles, focus, shared, materials, mirrors, lamps,
    view: { day: viewDay, evening: viewEvening },
    hotspots: placeHotspots(rooms, nodeBox),
    bounds: data.bounds || { min: box.min.toArray(), max: box.max.toArray() },
    dispose() {
      const textures = new Set([viewDay, viewEvening, ...day.values(), ...night.values()]);
      const mats = new Set([...meshes.map((o) => o.material), ...made.values()]);
      gltf.parser.getDependencies('texture').then((l) => l.forEach((t) => t?.dispose())).catch(() => {});
      meshes.forEach((o) => o.geometry.dispose());
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t?.dispose());
    },
  };
}

// Middles of the separate glowing parts of one mesh.
function clusters(mesh, reach) {
  const p = mesh.geometry.attributes.position;
  const v = new THREE.Vector3();
  const found = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
    let c = found.find((f) => f.box.distanceToPoint(v) < reach);
    if (!c) { c = { box: new THREE.Box3(v.clone(), v.clone()) }; found.push(c); }
    c.box.expandByPoint(v);
  }
  return found.map((f) => f.box.getCenter(new THREE.Vector3()).toArray());
}
