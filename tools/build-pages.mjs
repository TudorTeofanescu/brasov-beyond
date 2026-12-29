// Writes the page heads and the section pages.
//
//     node tools/build-pages.mjs
//
// index.html is the source. This puts each page's own title, description,
// canonical address and sharing tags (from `pages` in data/content.js) between
// the page-head comments, and writes stays.html, city.html and whats-on.html as
// copies of index.html that open in their own view. Run it after every change
// to index.html, or to `pages` or `views` in data/content.js. Do not edit the
// three copies by hand.
import { readFile, writeFile } from 'node:fs/promises';
import { BRAND, SITE_URL, pages, views } from '../data/content.js';

const file = (name) => new URL(`../${name}`, import.meta.url);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const HEAD = /<!--page-head-->[\s\S]*?<!--\/page-head-->/;

function head({ path, title, description }) {
  const url = `${SITE_URL}/${path}`;
  return `<!--page-head-->
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="claude:search" content="${esc(description)}">
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE_URL}/media/film.jpg">
<meta property="og:image:alt" content="Design preview: the living room, rendered from the 3D model">
<meta name="twitter:card" content="summary_large_image">
<!--/page-head-->`;
}

const source = await readFile(file('index.html'), 'utf8');
if (!HEAD.test(source) || !source.includes('data-view="home"')) throw new Error('index.html has lost its page-head comments or data-view="home"');

const listed = new Set(views.flatMap((v) => v.sections));
for (const view of views) {
  let html = source.replace(HEAD, () => head(pages[view.id]));
  if (view.id !== 'home') {
    html = html.replace('data-view="home"', `data-view="${view.id}"`);
    // Only this view's sections are visible, also before the script has run.
    html = html.replace(/<section ([^>]*?)id="([\w-]+)"/g, (all, attrs, id) => (listed.has(id) && !view.sections.includes(id) ? `<section hidden ${attrs}id="${id}"` : all));
  }
  const name = view.id === 'home' ? 'index.html' : `${pages[view.id].path}.html`;
  await writeFile(file(name), html);
  console.log(`${name}  ${pages[view.id].title}`);
}
