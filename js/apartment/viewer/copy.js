// The viewer's own words. Room names, areas and hotspot texts come from the
// ApartmentModel; these are the one-line captions of the guided tour.

export const NOTE = 'Design preview. Furniture and view are illustrative.';

export const ROOM_LINES = {
  living: 'The largest room, with its own door to the balcony and the hills beyond.',
  kitchen: 'Cooking happens here, with the balcony one step away.',
  niche: 'A small alcove that opens straight off the kitchen.',
  wc: 'A separate guest WC, close to the front door.',
  bed1: 'A west-facing bedroom, so the last light of the day comes in here.',
  bed2: 'The larger bedroom, at the far end of the hall beside the bathroom.',
  bath: 'The main bathroom, next door to bedroom two.',
  hall: 'The hall joins both bedrooms and the bathroom.',
  entry: 'You arrive here, with every room a few steps away.',
  balcony: 'Shared by the living room and the kitchen, and turned towards the hills.',
};

export const formatArea = (a) => (Number.isFinite(a) ? `${a.toFixed(1)} m²` : '');

export function formatLength(m) {
  const inches = Math.round(m / 0.0254);
  return { metric: `${m.toFixed(2)} m`, imperial: `${Math.floor(inches / 12)} ft ${inches % 12} in` };
}
