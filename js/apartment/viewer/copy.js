// How the viewer writes measures. Its words are in ../strings.js, room names and hotspot texts come with the
// ApartmentModel. Numbers follow the language of the page.
import { S } from '../strings.js';

const fixed = (n, digits) => n.toLocaleString(document.documentElement.lang || 'en', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const formatArea = (a) => (Number.isFinite(a) ? S.area(fixed(a, 1)) : '');

export function formatLength(m) {
  const inches = Math.round(m / 0.0254);
  return { metric: S.metric(fixed(m, 2)), imperial: S.imperial(Math.floor(inches / 12), inches % 12) };
}
