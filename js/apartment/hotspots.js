import { S } from './strings.js';

// Guest-facing notes tied to things that are actually in the model. They
// describe the design preview; nothing here is a promise about equipment.
// Their words: strings.js (spotsStandin), by id.
export const HOTSPOTS = [
  { id: 'entry-bench', room: 'entry', position: [5.5, 0.85, 7.45] },
  { id: 'wardrobe-wall', room: 'hall', position: [5.2, 1.35, 5.24] },
  { id: 'hall-mirror', room: 'hall', position: [5.78, 1.5, 3.22] },
  { id: 'sofa', room: 'living', position: [2.75, 0.85, 12.3] },
  { id: 'media-wall', room: 'living', position: [2.1, 1.75, 10.05] },
  { id: 'reading-corner', room: 'living', position: [4.85, 0.95, 12.2] },
  { id: 'balcony-door', room: 'living', position: [0.3, 1.45, 11.9] },
  { id: 'balcony-view', room: 'balcony', position: [-1.05, 1.3, 11.9] },
  { id: 'balcony-chairs', room: 'balcony', position: [-0.45, 0.85, 10.6] },
  { id: 'kitchen-run', room: 'kitchen', position: [1.95, 1.1, 9.2] },
  { id: 'ovens', room: 'kitchen', position: [3.2, 1.3, 9.1] },
  { id: 'coffee-corner', room: 'kitchen', position: [2.9, 1.2, 7.95] },
  { id: 'dining-niche', room: 'niche', position: [1.08, 0.95, 7.3] },
  { id: 'queen-bed', room: 'bed1', position: [1.72, 0.85, 5.6] },
  { id: 'king-bed', room: 'bed2', position: [2.1, 0.85, 1.52] },
  { id: 'desk', room: 'bed2', position: [0.9, 0.95, 3.6] },
  { id: 'shower', room: 'bath', position: [4.2, 1.35, 0.95] },
  { id: 'vanity', room: 'bath', position: [3.75, 1.1, 1.86] },
].map((s) => ({ ...s, ...S.spotsStandin[s.id] }));
