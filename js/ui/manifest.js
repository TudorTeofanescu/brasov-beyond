// media/manifest.json lists what is in media/: { "files": ["film.mp4", "panos/living.jpg", …] }.
// Read once. Without it every frame and control keeps its designed placeholder.
import { asset } from './site.js';

let listed;
export const manifest = () => (listed ??= fetch(asset('media/manifest.json'))
  .then((r) => (r.ok ? r.json() : {}))
  .then((m) => new Set((m.files || []).map((f) => String(f).replace(/^(\.?\/)?(media\/)?/, ''))))
  .catch(() => new Set()));
