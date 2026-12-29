// Guest-facing notes for the delivered model. Each one names the object it
// belongs to; if the object is not in the file, the note is left out. They
// describe the design preview and promise no equipment.
//
// `at` places the marker inside the object's box: 0..1 along x, y and z,
// with y measured in metres above the floor when it is given as { y }.
const NOTES = [
  { id: 'entry-bench', room: 'entry', node: 'Furn_entry_bench', at: [0.2, { y: 0.75 }, 0.5], title: 'Somewhere to sit and unlace', body: 'A leather bench against walnut, with brass pegs at shoulder height. Coats come off here after a day in the snow.' },
  { id: 'wardrobe-wall', room: 'hall', node: 'Furn_hall_wardrobe', at: [0, { y: 1.35 }, 0.45], title: 'Wardrobe wall', body: 'Full-height oak doors along the hall, so ski jackets and suitcases stay out of the bedrooms.' },
  { id: 'hall-mirror', room: 'hall', node: 'Furn_hall_console', at: [0.5, { y: 1.3 }, 0.5], title: 'A last look before dinner', body: 'A mirror, a slim green stone console and a small lamp at the quiet end of the hall.' },
  { id: 'sofa', room: 'living', node: 'Furn_living_sofa', at: [0.62, { y: 0.8 }, 0.35], title: 'A long, deep sofa', body: 'Low, soft and wide, with cushions in moss and rust. It faces the media wall, with the balcony door just to one side.' },
  { id: 'media-wall', room: 'living', node: 'Furn_living_media_wall', at: [0.3, { y: 1.75 }, 0.85], title: 'Slatted walnut media wall', body: 'A screen set against walnut slats, above a long green stone console.' },
  { id: 'dining-table', room: 'living', node: 'Furn_living_dining', at: [0.5, { y: 0.95 }, 0.5], title: 'Round table for four', body: 'A pale stone top on a brass foot, four upholstered chairs and a brass pendant above.' },
  { id: 'reading-corner', room: 'living', node: 'Furn_living_armchair', at: [0.5, { y: 0.95 }, 0.5], title: 'The chair by the window', body: 'A rust-coloured armchair on a round base, set beside the glass and facing into the room.' },
  { id: 'olive-tree', room: 'living', node: 'Furn_living_olive_tree', at: [0.5, { y: 1.45 }, 0.5], title: 'A little green in winter', body: 'A small tree in a stone pot, between the dining table and the media wall.' },
  { id: 'balcony-view', room: 'balcony', node: 'Glass_balcony_front', at: [0.5, { y: 1.55 }, 0.45], title: 'A glazed balcony facing the hills', body: 'Glass runs the whole length, so it stays a place to sit in winter. The hills shown here are an illustration; the real ones do it better.' },
  { id: 'balcony-lounge', room: 'balcony', node: 'Furn_balcony_lounge', at: [0.35, { y: 0.9 }, 0.27], title: 'Coffee with the snow outside', body: 'A cushioned bench, two chairs and a small stone table, set along the glass.' },
  { id: 'breakfast-bar', room: 'kitchen', node: 'Furn_kitchen_breakfast_bar', at: [0.4, { y: 1.15 }, 0.6], title: 'Breakfast bar', body: 'Two leather stools at a pale stone counter, one step from the balcony door.' },
  { id: 'kitchen-run', room: 'kitchen', node: 'Furn_kitchen_counter', at: [0.35, { y: 1.1 }, 0.7], title: 'Stone worktop', body: 'The sink and a long stretch of pale stone, with walnut drawers below and oak cabinets above.' },
  { id: 'tall-units', room: 'kitchen', node: 'Furn_kitchen_tall_units', at: [0.4, { y: 1.45 }, 0], title: 'Everything behind tall doors', body: 'Full-height units in oak and black opposite the sink, so the worktop stays clear.' },
  { id: 'cooking-niche', room: 'niche', node: 'Furn_niche_cooking', at: [0.5, { y: 1.1 }, 0.7], title: 'The hob has its own alcove', body: 'Veined stone from the worktop up, and a brass hood above, tucked in just off the kitchen.' },
  { id: 'guest-wc', room: 'wc', node: 'Furn_wc_basin', at: [0.5, { y: 1.0 }, 0.4], title: 'Guest WC in green stone', body: 'A separate room near the front door, with its own basin and a tall mirror.' },
  { id: 'bed-one', room: 'bed1', node: 'Furn_bed1_bed', at: [0.5, { y: 0.85 }, 0.4], title: 'Bed against deep green', body: 'A padded headboard, a lamp on each side and a window on the hill side of the building.' },
  { id: 'wardrobe-one', room: 'bed1', node: 'Furn_bed1_wardrobe', at: [0, { y: 1.4 }, 0.5], title: 'Room to unpack', body: 'An oak wardrobe beside the door.' },
  { id: 'bed-two', room: 'bed2', node: 'Furn_bed2_bed', at: [0.5, { y: 0.85 }, 0.4], title: 'Bed against warm clay', body: 'A green headboard on a clay wall, with lamps on both sides and the window to the left as you lie down.' },
  { id: 'bed-bench', room: 'bed2', node: 'Furn_bed2_bench', at: [0.3, { y: 0.65 }, 0.5], title: 'A bench at the foot of the bed', body: 'For the bag you are still packing and the book you meant to read.' },
  { id: 'shower', room: 'bath', node: 'Furn_bath_shower', at: [0.5, { y: 1.35 }, 0.45], title: 'Walk-in shower', body: 'Veined stone walls, brass fittings and a single pane of glass, with no door to step around.' },
  { id: 'vanity', room: 'bath', node: 'Furn_bath_vanity', at: [0.52, { y: 1.05 }, 0.75], title: 'Two basins, side by side', body: 'Set on green stone over walnut drawers, with a round lit mirror and a larger one beside it.' },
];

const along = (lo, hi, k) => (typeof k === 'number' ? lo + (hi - lo) * k : k.y);

/** @param boxOf node name -> THREE.Box3 | null */
export function placeHotspots(rooms, boxOf) {
  const known = new Set(rooms.map((r) => r.id));
  return NOTES.flatMap(({ node, at, ...note }) => {
    const b = known.has(note.room) && boxOf(node);
    if (!b) return [];
    const position = ['x', 'y', 'z'].map((a, i) => +along(b.min[a], b.max[a], at[i]).toFixed(3));
    return [{ ...note, position }];
  });
}
