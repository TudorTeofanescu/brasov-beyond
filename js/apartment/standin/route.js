// Room cameras and the guided tour for the stand-in, in plan coordinates.
// Every leg between two consecutive tour entries is a straight walk that stays
// inside the flat and clear of furniture (checked by the clearance test).
const EYE = 1.6;

export const CAMERAS = {
  living: { position: [5.1, EYE, 10.4], target: [1.3, 1.0, 11.9] },
  kitchen: { position: [0.55, EYE, 8.5], target: [3.1, 1.1, 8.95] },
  niche: { position: [1.85, EYE, 8.82], target: [0.98, 0.92, 7.0] },
  wc: { position: [3.8, EYE, 7.15], target: [2.0, 0.95, 7.1] },
  bed1: { position: [3.75, EYE, 4.95], target: [1.1, 0.95, 5.7] },
  bed2: { position: [0.62, EYE, 0.6], target: [3.1, 0.75, 2.0] },
  bath: { position: [5.1, EYE, 2.12], target: [3.75, 1.0, 0.75] },
  hall: { position: [4.65, EYE, 6.2], target: [4.85, 1.3, 2.9] },
  entry: { position: [5.05, EYE, 9.4], target: [4.95, 1.25, 6.2] },
  balcony: { position: [-0.55, EYE, 12.3], target: [-1.6, 1.32, 8.6] },
};

// `via` lists the corners between the previous stop and this one, so that a
// consumer without path-finding can walk straight lines and stay clear.
export const TOUR = [
  { room: 'entry', position: [5.3, EYE, 9.3], target: [4.7, 1.3, 6.0], seconds: 5, via: [] },
  { room: 'living', position: [4.95, EYE, 10.4], target: [1.2, 1.0, 11.9], seconds: 8, via: [[4.9, 9.6]] },
  { room: 'balcony', position: [-0.62, EYE, 11.95], target: [-12, 2.2, 9.6], seconds: 8, via: [[4.5, 10.72], [1.0, 10.72], [0.72, 11.9]] },
  { room: 'kitchen', position: [0.7, EYE, 8.65], target: [3.1, 1.1, 8.95], seconds: 7, via: [[-0.93, 11.5], [-0.93, 9.5], [-0.6, 9.22], [0.52, 9.2]] },
  { room: 'niche', position: [1.85, EYE, 8.82], target: [0.98, 0.92, 7.0], seconds: 6, via: [] },
  { room: 'hall', position: [4.7, EYE, 6.25], target: [4.9, 1.3, 2.9], seconds: 5, via: [[3.8, 8.6], [4.75, 8.45]] },
  { room: 'bed1', position: [3.65, EYE, 5.03], target: [1.1, 0.95, 5.7], seconds: 7, via: [[4.68, 5.03]] },
  { room: 'bed2', position: [3.08, EYE, 3.05], target: [1.5, 0.78, 0.75], seconds: 7, via: [[4.68, 5.03], [4.68, 3.31], [3.6, 3.28]] },
  { room: 'bath', position: [5.0, EYE, 2.1], target: [3.75, 1.0, 0.75], seconds: 7, via: [[3.6, 3.28], [4.65, 3.31], [4.65, 2.2]] },
];
