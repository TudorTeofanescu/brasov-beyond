import { S } from '../strings.js';

// Guest-facing notes for the delivered model. Each one names the object it
// belongs to; if the object is not in the file, the note is left out. They
// describe the design preview and promise no equipment. Their words are in strings.js, by id.
//
// `at` places the marker inside the object's box: 0..1 along x, y and z,
// with y measured in metres above the floor when it is given as { y }.
const NOTES = [
  { id: 'entry-bench', room: 'entry', node: 'Furn_entry_bench', at: [0.2, { y: 0.75 }, 0.5] },
  { id: 'wardrobe-wall', room: 'hall', node: 'Furn_hall_cupboard', at: [0.5, { y: 1.35 }, 0.5] },
  { id: 'hall-mirror', room: 'hall', node: 'Furn_hall_console', at: [0.5, { y: 1.3 }, 0.5] },
  { id: 'sofa', room: 'living', node: 'Furn_living_sofa', at: [0.62, { y: 0.8 }, 0.35] },
  { id: 'media-wall', room: 'living', node: 'Furn_living_media_wall', at: [0.3, { y: 1.75 }, 0.85] },
  { id: 'dining-table', room: 'living', node: 'Furn_living_dining', at: [0.5, { y: 0.95 }, 0.5] },
  { id: 'reading-corner', room: 'living', node: 'Furn_living_armchair', at: [0.5, { y: 0.95 }, 0.5] },
  { id: 'olive-tree', room: 'living', node: 'Furn_living_olive_tree', at: [0.5, { y: 1.45 }, 0.5] },
  { id: 'balcony-view', room: 'balcony', node: 'Glass_balcony_front', at: [0.5, { y: 1.55 }, 0.45] },
  { id: 'balcony-lounge', room: 'balcony', node: 'Furn_balcony_lounge', at: [0.35, { y: 0.9 }, 0.27] },
  { id: 'breakfast-bar', room: 'kitchen', node: 'Furn_kitchen_breakfast_bar', at: [0.4, { y: 1.15 }, 0.6] },
  { id: 'kitchen-run', room: 'kitchen', node: 'Furn_kitchen_counter', at: [0.35, { y: 1.1 }, 0.7] },
  { id: 'tall-units', room: 'kitchen', node: 'Furn_kitchen_tall_units', at: [0.4, { y: 1.45 }, 0] },
  { id: 'cooking-niche', room: 'niche', node: 'Furn_niche_cooking', at: [0.5, { y: 1.1 }, 0.7] },
  { id: 'guest-wc', room: 'wc', node: 'Furn_wc_basin', at: [0.5, { y: 1.0 }, 0.4] },
  { id: 'bed-one', room: 'bed1', node: 'Furn_bed1_bed', at: [0.5, { y: 0.85 }, 0.4] },
  { id: 'wardrobe-one', room: 'bed1', node: 'Furn_bed1_wardrobe', at: [0, { y: 1.4 }, 0.5] },
  { id: 'bed-two', room: 'bed2', node: 'Furn_bed2_bed', at: [0.5, { y: 0.85 }, 0.4] },
  { id: 'bed-bench', room: 'bed2', node: 'Furn_bed2_bench', at: [0.3, { y: 0.65 }, 0.5] },
  { id: 'shower', room: 'bath', node: 'Furn_bath_shower', at: [0.5, { y: 1.35 }, 0.45] },
  { id: 'vanity', room: 'bath', node: 'Furn_bath_vanity', at: [0.52, { y: 1.05 }, 0.75] },
];

const along = (lo, hi, k) => (typeof k === 'number' ? lo + (hi - lo) * k : k.y);

/** @param boxOf node name -> THREE.Box3 | null */
export function placeHotspots(rooms, boxOf) {
  const known = new Set(rooms.map((r) => r.id));
  return NOTES.flatMap(({ node, at, ...note }) => {
    const b = known.has(note.room) && boxOf(node);
    if (!b) return [];
    const position = ['x', 'y', 'z'].map((a, i) => +along(b.min[a], b.max[a], at[i]).toFixed(3));
    return [{ ...note, ...S.spots[note.id], position }];
  });
}
