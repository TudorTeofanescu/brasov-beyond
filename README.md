# Brașov & Beyond

A guide to Brașov, Romania. It opens on a 3D relief map; behind it are three
sections: Stays, The City and What's On. It has an events programme, a 3D
walkthrough of the first home (Carpenului 11) and a request form.

This is a personal pilot project. The apartment is not yet renovated,
registered or bookable. The site makes no offers and shows no prices.

Never publish an apartment number, floor or staircase, and never write a
private email address in this repository. The block and the room layout are the
most the site shows.

## Run locally

No build step. Serve the folder with any static server:

    python3 -m http.server 8000

Then open http://localhost:8000. Opening index.html from disk does not work,
because the page uses ES modules.

## Deploy

Vercel: import the repository, framework preset "Other", no build command,
output directory = repository root. `vercel.json` holds the only settings.

Web Analytics: open the project in Vercel, choose Analytics and enable it, then
deploy again. Until then the analytics script answers 404, which is harmless.
js/analytics.js leaves the script out on localhost and in previews.

## Request form

The form sends requests by email through Web3Forms. To switch it on:

1. Open https://web3forms.com and enter the email address that should receive
   the requests. An access key arrives at that address.
2. Paste the key into `FORM_ACCESS_KEY` in data/content.js and deploy.
3. Send yourself a test request.
4. In the Web3Forms dashboard, consider a shorter storage time than the default
   of three years. If you change it, update privacy.html.

The key is public by design and does not reveal the address. While it is empty,
or when sending fails, visitors get their text to copy and are told that
nothing was sent.

## Pages

index.html is the source for eight addresses: `/`, `/stays`, `/city`,
`/whats-on`, and the same four in Romanian under `/ro/`. After any change to
index.html, tools/ro-text.mjs, or to `pages` or `views` in data/content.js or
data/ro/content.js, run

    node tools/build-pages.mjs

and commit the result. It writes each page's title, description, canonical
address, language alternates and sharing tags, and regenerates stays.html,
city.html, whats-on.html and ro/index, ro/stays, ro/city and ro/whats-on.html.
Do not edit those seven by hand. Old addresses with a hash
(`/#stays`, `/#rooms`) still work. A plain local server needs the ending:
http://localhost:8000/stays.html.

| View | Sections, in order |
| --- | --- |
| Home | `top` (pilot notice, name), `brasov` (the 3D map), `doors`, `host` |
| Stays | `stays` (the scroll-driven flight into Carpenului 11), `apartment`, `rooms`, `film`, `homes` |
| The City | `city`, `brasov` (the same map), `experiences`, `seasons` |
| What's On | `whats-on`, `regular` |

`request` closes every view. The map is one element shown in two views, so it
keeps its state between them. Keep the sections in index.html in an order that
suits every list, and nothing has to be moved when a view opens. The build script
sets the `hidden` attributes. The apartment model is not fetched on Home.

privacy.html, cookies.html, imprint.html, credits.html and 404.html are written
by hand, and so are ro/privacy, ro/cookies, ro/imprint and ro/credits.html. They
repeat the same header and footer. A change to one needs the same change in its
twin. 404.html holds both languages and shows the one the address asks for.

## Two languages

No code is forked. The Romanian pages load the same modules, and the import map
in their head swaps the text modules for Romanian twins:

| English | Romanian |
| --- | --- |
| text in index.html | tools/ro-text.mjs (pairs of English and Romanian) |
| data/content.js, brasov.js, events.js | data/ro/ (same names) |
| strings.js in js/ui, js/brasov, js/apartment, js/hero | strings.ro.js beside it |

- Change a text: change it in both columns. The build script stops when text in
  index.html has no Romanian, or when a `pages`, room or experience entry is
  missing from data/ro/content.js. Nothing checks the strings files: keep the
  keys identical.
- A twin may re-export from its English original (`export … from
  '../content.js'`). The map's `scopes` make that possible; without them the
  import would lead back to the twin itself.
- A new text module needs a line in `TWINS` in tools/build-pages.mjs.
- Dates follow `<html lang>` (js/ui/site.js). Build addresses of our own files
  with `asset()` from there, or with `import.meta.url`, never relative to the page.
- The Romanian pages use addresses from the root (`/css/…`), so the site must be
  served from the root of its domain.
- Romanian voice: friendly plural ("voi"), short sentences, ș and ț with comma.

## At launch

The site asks search engines to stay away. To open it:

- delete the robots `<meta>` line in tools/build-pages.mjs and run the script;
- delete the same line in privacy, cookies, imprint and credits.html, and in
  their twins in ro/ (keep it in 404.html);
- in robots.txt, change `Disallow: /` to `Disallow:`;
- if the domain changes, update `SITE_URL` in data/content.js and the canonical
  and alternate links in the eight text pages;
- rewrite the pilot notice (index.html, tools/ro-text.mjs), the footer note on every page,
  imprint.html and privacy.html.

## Layout

| Path | What |
| --- | --- |
| index.html | The main page and the source of the section pages |
| stays.html, city.html, whats-on.html | Generated from index.html, one per section |
| privacy, cookies, imprint, credits, 404 (.html) | Text pages |
| ro/ | The Romanian pages: four generated, four text pages |
| tools/build-pages.mjs, tools/ro-text.mjs | Generates the section pages and the Romanian ones |
| css/ | base.css (tokens, bar), sections.css, hero.css, viewer.css, world.css |
| js/main.js, js/ui/ | Page shell: views, navigation, media, events list, request form |
| js/hero/ | Scroll-driven flight that opens Stays |
| js/apartment/ | 3D apartment: model loader, viewer, procedural stand-in fallback |
| js/brasov/ | 3D relief map, cabins, hiking and bike routes |
| data/ | content.js (copy and view structure), brasov.js (places, routes), events.js; ro/ holds their Romanian twins |
| models/ | apartment.glb (meshopt + WebP, made with a compress script), rooms.json, lightmaps as .webp (day and evening; type set by lightmapType in manifest.json), window views, manifest.json |
| media/ | Film, room clips, stills, 360 panoramas; manifest.json lists what exists |
| vendor/ | three.js r170 and the addons used |
| CONTRACT.md | Design tokens, module contracts and honesty rules the site was built to |

## Updating content

- Move a section between views, or show it in two: edit `views` in data/content.js, then run the build script.
- Add media: put the file in media/ and add its name to media/manifest.json.
- New 3D model: replace files in models/ (see models/manifest.json). Lightmaps
  need their edges padded first, or dark seams show.
- Events: data/events.js, with the date they were last checked in `asOf`.

## Known limits

- The request form sends nothing until `FORM_ACCESS_KEY` is set.
- Furniture and the view outside the windows are design placeholders.
- Map routes are drawn approximately and are not for navigation.
- Elevation data: AWS Terrain Tiles (credit shown in the map caption).
