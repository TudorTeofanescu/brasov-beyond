// Floor plan of the apartment, derived from the Blender mesh drawing
// (/mnt/project-files/blueprint/walls-from-mesh.svg). Metres. three.js axes:
// x = east (0 at the outside of the west facade), z = south (0 at the outside
// of the north wall), y = up. The west facade (x = 0) carries the windows and
// the balcony and faces the hills. Ceiling height 2.5 m.
//
// This is the STAND-IN source. When models/apartment.glb + models/rooms.json
// exist they replace it, so nothing outside js/apartment/ may import this file:
// use the ApartmentModel returned by loadApartment() (see CONTRACT.md).

export const CEILING = 2.5;

// Full-height solid wall boxes: [x, z, width(x), depth(z)]
export const WALLS = [
  // north wall
  [0.25, 0.0, 5.6, 0.25],
  // west facade, solid parts
  [0.0, 0.0, 0.25, 1.08],
  [0.0, 2.88, 0.25, 2.0],
  [0.0, 6.38, 0.25, 2.47],
  [0.0, 9.65, 0.25, 0.95],
  [0.0, 12.34, 0.25, 0.82],
  // east wall (entrance door gap at z 8.79..9.69)
  [5.85, 0.0, 0.25, 8.79],
  [5.85, 9.69, 0.25, 3.47],
  // south wall
  [0.25, 13.01, 5.6, 0.15],
  // bathroom
  [3.3, 0.25, 0.1, 2.36],
  [3.3, 2.51, 1.0, 0.1],
  [5.0, 2.51, 0.85, 0.1],
  // bedroom 2 / bedroom 1 divider
  [0.25, 3.92, 3.83, 0.14],
  // corridor wall x = 4.08 (solid parts between doors)
  [4.08, 2.61, 0.1, 0.3],
  [4.08, 3.71, 0.1, 0.92],
  [4.08, 5.43, 0.1, 1.36],
  [4.08, 7.49, 0.1, 0.72],
  [4.08, 9.01, 0.1, 0.74],
  // hall nibs
  [4.18, 3.87, 0.15, 0.1],
  [5.2, 6.51, 0.65, 0.05],
  // bedroom 1 / niche + wc divider
  [0.25, 6.64, 3.83, 0.1],
  // niche / wc divider and wc south wall, with pier
  [1.91, 6.74, 0.07, 0.83],
  [1.91, 7.57, 2.16, 0.07],
  [1.91, 7.64, 0.35, 0.2],
  // kitchen / living divider (door gap at x 4.5..5.3)
  [0.25, 9.75, 4.25, 0.2],
  [5.3, 9.75, 0.55, 0.2],
  [0.25, 9.95, 0.25, 0.2],
];

// Openings cut through walls. Box [x, z, w, d] is the gap in plan.
// kind: 'door' (interior, leaf optional), 'entrance', 'arch' (no leaf),
// 'window' (sill..head, glass), 'glassdoor' (balcony door, glass leaf).
// Above `head` up to the ceiling there is a lintel; below `sill` a low wall.
export const OPENINGS = [
  { id: 'win-bed2', kind: 'window', box: [0.0, 1.08, 0.25, 1.8], sill: 0.9, head: 2.1, room: 'bed2' },
  { id: 'win-bed1', kind: 'window', box: [0.0, 4.88, 0.25, 1.5], sill: 0.9, head: 2.1, room: 'bed1' },
  { id: 'door-kitchen-balcony', kind: 'glassdoor', box: [0.0, 8.85, 0.25, 0.8], sill: 0, head: 2.0, room: 'kitchen', to: 'balcony' },
  { id: 'win-living', kind: 'window', box: [0.0, 10.6, 0.25, 0.89], sill: 0.8, head: 1.9, room: 'living' },
  { id: 'door-living-balcony', kind: 'glassdoor', box: [0.0, 11.49, 0.25, 0.85], sill: 0, head: 2.0, room: 'living', to: 'balcony' },
  { id: 'entrance', kind: 'entrance', box: [5.85, 8.79, 0.25, 0.9], sill: 0, head: 2.1, room: 'entry' },
  { id: 'door-bath', kind: 'door', box: [4.3, 2.51, 0.7, 0.1], sill: 0, head: 2.0, room: 'bath', to: 'hall' },
  { id: 'door-bed2', kind: 'door', box: [4.08, 2.91, 0.1, 0.8], sill: 0, head: 2.0, room: 'bed2', to: 'hall' },
  { id: 'door-bed1', kind: 'door', box: [4.08, 4.63, 0.1, 0.8], sill: 0, head: 2.0, room: 'bed1', to: 'hall' },
  { id: 'door-wc', kind: 'door', box: [4.08, 6.79, 0.1, 0.7], sill: 0, head: 2.0, room: 'wc', to: 'entry' },
  { id: 'door-kitchen', kind: 'door', box: [4.08, 8.21, 0.1, 0.8], sill: 0, head: 2.0, room: 'kitchen', to: 'entry' },
  { id: 'door-living', kind: 'door', box: [4.5, 9.75, 0.8, 0.2], sill: 0, head: 2.0, room: 'living', to: 'entry' },
  { id: 'arch-hall-north', kind: 'arch', box: [4.33, 3.87, 1.52, 0.1], sill: 0, head: 2.0, room: 'hall', to: 'hall' },
  { id: 'arch-hall-entry', kind: 'arch', box: [4.18, 6.51, 1.02, 0.05], sill: 0, head: 2.0, room: 'hall', to: 'entry' },
];

// Balcony on the west side: slab plus 0.9 m parapet on its outer edges.
export const BALCONY = {
  slab: [-1.3, 7.47, 1.3, 5.79],
  parapet: [
    [-1.3, 7.47, 1.3, 0.1],
    [-1.3, 7.57, 0.1, 5.59],
    [-1.3, 13.16, 1.3, 0.1],
  ],
  parapetHeight: 0.9,
};

// Walkable interior outlines, [x, z] corners, clockwise seen from above.
export const ROOMS = [
  { id: 'living', name: 'Living room', area: 17.1, polygon: [[0.25, 9.95], [5.85, 9.95], [5.85, 13.01], [0.25, 13.01]] },
  { id: 'kitchen', name: 'Kitchen', area: 8.1, polygon: [[0.25, 7.64], [4.08, 7.64], [4.08, 9.75], [0.25, 9.75]] },
  { id: 'niche', name: 'Dining niche', area: 1.4, polygon: [[0.25, 6.74], [1.91, 6.74], [1.91, 7.64], [0.25, 7.64]] },
  { id: 'wc', name: 'Guest WC', area: 1.7, polygon: [[1.98, 6.74], [4.08, 6.74], [4.08, 7.57], [1.98, 7.57]] },
  { id: 'bed1', name: 'Bedroom one', area: 9.9, polygon: [[0.25, 4.06], [4.08, 4.06], [4.08, 6.64], [0.25, 6.64]] },
  { id: 'bed2', name: 'Bedroom two', area: 12.2, polygon: [[0.25, 0.25], [3.3, 0.25], [3.3, 2.61], [4.08, 2.61], [4.08, 3.92], [0.25, 3.92]] },
  { id: 'bath', name: 'Bathroom', area: 5.5, polygon: [[3.4, 0.25], [5.85, 0.25], [5.85, 2.51], [3.4, 2.51]] },
  { id: 'hall', name: 'Hall', area: 6.5, polygon: [[4.18, 2.61], [5.85, 2.61], [5.85, 6.51], [4.18, 6.51]] },
  { id: 'entry', name: 'Entrance', area: 5.4, polygon: [[4.18, 6.51], [5.85, 6.51], [5.85, 9.75], [4.18, 9.75]] },
  { id: 'balcony', name: 'Balcony', area: 6.7, polygon: [[-1.2, 7.57], [0.0, 7.57], [0.0, 13.16], [-1.2, 13.16]] },
];

// Door links for walking between rooms: position is the middle of the gap.
export const DOORS = [
  { from: 'entry', to: 'living', position: [4.9, 9.85], width: 0.8 },
  { from: 'entry', to: 'kitchen', position: [4.13, 8.61], width: 0.8 },
  { from: 'entry', to: 'wc', position: [4.13, 7.14], width: 0.7 },
  { from: 'entry', to: 'hall', position: [4.9, 6.51], width: 1.4 },
  { from: 'hall', to: 'bed1', position: [4.13, 5.03], width: 0.8 },
  { from: 'hall', to: 'bed2', position: [4.13, 3.31], width: 0.8 },
  { from: 'hall', to: 'bath', position: [4.65, 2.56], width: 0.7 },
  { from: 'kitchen', to: 'niche', position: [1.08, 7.64], width: 1.6 },
  { from: 'kitchen', to: 'balcony', position: [0.12, 9.25], width: 0.8 },
  { from: 'living', to: 'balcony', position: [0.12, 11.91], width: 0.85 },
];
