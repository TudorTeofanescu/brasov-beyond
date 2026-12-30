// Writes the page heads, the section pages and the Romanian pages.
//
//     node tools/build-pages.mjs
//
// index.html is the source (its `hidden` attributes on sections are written here too). This puts each page's own title, description,
// addresses and sharing tags (from `pages` in data/content.js) between the
// page-head comments, and writes stays.html, city.html and whats-on.html as
// copies of index.html that open in their own view. Then it writes the same
// four pages in Romanian under ro/, with the text from tools/ro-text.mjs, heads
// from data/ro/content.js, absolute addresses, and an import map that swaps the
// text modules for their Romanian twins. Run it after every change to
// index.html, tools/ro-text.mjs, or `pages` or `views` in data/content.js.
// Do not edit the seven generated pages by hand.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import * as en from '../data/content.js';
import * as ro from '../data/ro/content.js';
import { IMAGE_ALT, attributes, keep, text } from './ro-text.mjs';

const { BRAND, SITE_URL } = en;
const file = (name) => new URL(`../${name}`, import.meta.url);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const HEAD = /<!--page-head-->[\s\S]*?<!--\/page-head-->/;
const IMPORT_MAP = /<script type="importmap">[\s\S]*?<\/script>/;

// The Romanian pages swap these modules. `scopes` gives the twins themselves the
// English originals, so they can re-export what has no text.
const TWINS = {
  '/data/content.js': '/data/ro/content.js',
  '/data/brasov.js': '/data/ro/brasov.js',
  '/data/events.js': '/data/ro/events.js',
  '/js/ui/strings.js': '/js/ui/strings.ro.js',
  '/js/brasov/strings.js': '/js/brasov/strings.ro.js',
  '/js/apartment/strings.js': '/js/apartment/strings.ro.js',
  '/js/hero/strings.js': '/js/hero/strings.ro.js',
};

function head(lang, { path, title, description }) {
  const url = { en: `${SITE_URL}/${path}`, ro: `${SITE_URL}/ro/${path}` };
  // The home is shared with its living room; every other page with the 3D map.
  const stay = path === 'stays';
  const image = stay ? 'film.jpg' : 'share-map.jpg';
  const alt = stay ? (lang === 'ro' ? IMAGE_ALT : 'Design preview: the living room, rendered from the 3D model')
    : (lang === 'ro' ? 'Harta 3D ilustrativă a Brașovului și a munților din jur' : 'The illustrative 3D map of Brașov and the mountains around it');
  const [locale, other] = lang === 'ro' ? ['ro_RO', 'en_GB'] : ['en_GB', 'ro_RO'];
  return `<!--page-head-->
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="claude:search" content="${esc(description)}">
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="${url[lang]}">
<link rel="alternate" hreflang="en" href="${url.en}">
<link rel="alternate" hreflang="ro" href="${url.ro}">
<link rel="alternate" hreflang="x-default" href="${url.en}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND)}">
<meta property="og:locale" content="${locale}">
<meta property="og:locale:alternate" content="${other}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url[lang]}">
<meta property="og:image" content="${SITE_URL}/media/${image}">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<!--/page-head-->`;
}

/** What a visitor can read or hear, in the order it stands in the page. */
function visible(html) {
  const body = html.slice(html.indexOf('<body')).replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, '');
  const words = [...body.matchAll(/>([^<]+)</g)].map((m) => m[1].trim());
  const spoken = [...body.matchAll(/ (?:aria-label|placeholder|alt|title|data-failed)="([^"]+)"/g)].map((m) => m[1]);
  return [...words, ...spoken].filter((s) => /\p{L}{2}/u.test(s) && !keep.includes(s));
}

function toRomanian(html) {
  const lost = [];
  const swap = (from, to) => {
    if (!html.includes(from)) lost.push(from);
    html = html.replaceAll(from, () => to);
  };
  // Longest first: a short text may also stand inside a longer one.
  for (const [a, b] of [...text].sort((x, y) => y[0].length - x[0].length)) swap(`>${a}<`, `>${b}<`);
  for (const [name, a, b] of attributes) swap(` ${name}="${a}"`, ` ${name}="${b}"`);
  if (lost.length) throw new Error(`tools/ro-text.mjs: not found in index.html any more:\n  ${lost.join('\n  ')}`);

  // Pages move under /ro/, everything else is addressed from the root.
  html = html.replace(/ (href|src)="(?!https?:|data:|\/|#)([^"]*)"/g, (all, attr, to) => ` ${attr}="${/\.html$/.test(to) ? '/ro/' : '/'}${to}"`);
  html = html.replace('<html lang="en"', '<html lang="ro"');
  html = html.replace(/<span aria-current="true">EN<\/span><a [^>]*>RO<\/a>/g, () => '<a href="/" data-lang="en" lang="en" hreflang="en" aria-label="EN, English">EN</a><span aria-current="true">RO</span>');
  const map = {
    imports: { three: '/vendor/three.module.js', 'three/addons/': '/vendor/addons/', ...TWINS },
    scopes: Object.fromEntries(Object.entries(TWINS).map(([original, twin]) => [twin, { [original]: original }])),
  };
  return html.replace(IMPORT_MAP, () => `<script type="importmap">\n${JSON.stringify(map, null, 2)}\n</script>`);
}

// `hidden` on a section is written below, for each page anew.
const source = (await readFile(file('index.html'), 'utf8')).replaceAll('<section hidden ', '<section ');
if (!HEAD.test(source) || !IMPORT_MAP.test(source) || !source.includes('data-view="home"')) throw new Error('index.html has lost its page-head comments, its import map or data-view="home"');

const romanian = toRomanian(source);
const before = new Set(visible(source));
const left = [...new Set(visible(romanian))].filter((s) => before.has(s));
if (left.length) throw new Error(`tools/ro-text.mjs: no Romanian for:\n  ${left.join('\n  ')}`);

await mkdir(file('ro/'), { recursive: true });
const listed = new Set(en.views.flatMap((v) => v.sections));
for (const [lang, { pages }] of Object.entries({ en, ro })) {
  for (const view of en.views) {
    let html = (lang === 'ro' ? romanian : source).replace(HEAD, () => head(lang, pages[view.id]));
    const { path } = pages[view.id];
    // Only this view's sections are visible, also before the script has run.
    html = html.replace(/<section ([^>]*?)id="([\w-]+)"/g, (all, attrs, id) => (listed.has(id) && !view.sections.includes(id) ? `<section hidden ${attrs}id="${id}"` : all));
    if (view.id !== 'home') {
      html = html.replace('data-view="home"', `data-view="${view.id}"`);
      // The language links open the same view.
      html = html.replace(/href="(ro\/|\/)" data-lang/g, `href="$1${path}.html" data-lang`);
    }
    const name = `${lang === 'ro' ? 'ro/' : ''}${path || 'index'}.html`;
    await writeFile(file(name), html);
    console.log(`${name}  ${pages[view.id].title}`);
  }
}
