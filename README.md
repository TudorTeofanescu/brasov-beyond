# Carpenului 11

Showcase site for a rental apartment in Brașov, Romania, with an interactive
3D walkthrough, a 3D relief map of the surroundings, an events programme and a
request form. Three sections: Stays, The City, What's On.

## Run locally

No build step. Serve the folder with any static server:

    python3 -m http.server 8000

Then open http://localhost:8000. Opening index.html from disk does not work,
because the page uses ES modules.

## Deploy

Vercel: import the repository, framework preset "Other", no build command,
output directory = repository root. `vercel.json` holds the only settings.

## Layout

| Path | What |
| --- | --- |
| index.html | The single page; views are switched by hash (#stays, #city, #whats-on) |
| css/ | base.css (tokens, bar), sections.css, hero.css, viewer.css, world.css |
| js/main.js, js/ui/ | Page shell: views, navigation, media, events list, request form |
| js/hero/ | Scroll-driven opening flight |
| js/apartment/ | 3D apartment: model loader, viewer, procedural stand-in fallback |
| js/brasov/ | 3D relief map, cabins, hiking and bike routes |
| data/ | content.js (copy and view structure), brasov.js (places, routes), events.js |
| models/ | apartment.glb, rooms.json, lightmaps (day and evening), window views, manifest.json |
| media/ | Film, room clips, stills, 360 panoramas; manifest.json lists what exists |
| vendor/ | three.js r170 and the addons used |
| CONTRACT.md | Design tokens, module contracts and honesty rules the site was built to |

## Updating content

- Move a section between views: edit `views` in data/content.js.
- Add media: put the file in media/ and add its name to media/manifest.json.
- New 3D model: replace files in models/ (see models/manifest.json). Lightmaps
  need their edges padded first, or dark seams show.
- Events: data/events.js, with the date they were last checked in `asOf`.

## Known limits

- The request form composes text to copy; it is not connected to email yet.
- Furniture and the view outside the windows are design placeholders.
- Map routes are drawn approximately and are not for navigation.
- Elevation data: AWS Terrain Tiles (credit shown in the map caption).
