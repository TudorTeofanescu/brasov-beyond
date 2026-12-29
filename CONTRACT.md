# Carpenului 11 website: build contract

Several agents build this site at the same time. This file is the shared
agreement. Stay inside the files you own. Do not edit another owner's files;
if you need a change there, say so in your final report.

## What the site is

A showcase website for one apartment at Strada Carpenului 11, Brașov, Romania,
rented short-term. It sells a complete stay to wealthy visitors from outside
Romania: the apartment (with a view of the hills beside / opposite Mount Tâmpa)
plus a concierge programme: skiing with instructor friends who collect guests
and teach them, short and long mountain walks, a safe quiet neighbourhood, the
old city centre with its Christmas market, the communist-era pedestrian street
("pietonala"), city tours, and dining recommendations from traditional Romanian
to professional Italian. The 3D apartment is the centrepiece and the wow.

There is NO booking, calendar, payment or price anywhere. The only call to
action is "Request your stay" (an enquiry).

## Honesty rules (hard)

- No invented reviews, guest quotes, ratings, awards, press, prices, star
  counts or statistics. No invented names of people or businesses.
- Facts about Brașov (distances, altitudes, dates, names) must be verified by
  web search or left out. Approximate figures are worded as approximate.
- The 3D interior is a design preview with placeholder furniture and the view
  through the windows is illustrative. The UI says so once, quietly
  ("Design preview. Furniture and view are illustrative.").
- Places where real photos or real footage will go are built as designed
  slots with a caption such as "Film coming after the renovation", never as
  fake photos. No remote images at all (they are blocked, see below).
- Working name of the place: "Carpenului 11". Language: English.

## Hosting constraints (hard)

The site is published as static files inside a sandboxed frame.

- No build step. Plain ES modules, plain CSS, not minified.
- Only relative URLs to our own files. Remote images, map tiles, fetch/XHR
  to other hosts and iframes of other sites are all blocked. Google Fonts
  stylesheets are allowed. three.js is vendored (below); load nothing else
  from a CDN.
- Routing only by plain hashes such as `#apartment` (letters, digits,
  hyphens). No query strings, no pushState. Reserved, do not use: settings,
  sidebar, customize, upgrade, downloads, comment-*.
- No alert/confirm/prompt, no downloads, no window.open, no service worker.
  Fullscreen, pointer lock and audio only from a click handler, wrapped in
  try/catch. Forms never submit anywhere: preventDefault and show an
  in-page confirmation that tells the truth (see Enquiry).
- localStorage may throw: try/catch, and work without it.
- At most ~200 files in total, each under 30 MB.
- Must work on phones (touch, 380 px wide) and with
  prefers-reduced-motion. Keyboard focus visible. Canvas is progressive
  enhancement: all text content is real HTML.

## three.js

Import map (already in index.html):

    "three": "./vendor/three.module.js"
    "three/addons/": "./vendor/addons/"

three r170. Present addons: controls/OrbitControls, loaders/GLTFLoader,
utils/BufferGeometryUtils, environments/RoomEnvironment, objects/Sky,
libs/meshopt_decoder.module. Need another addon? Copy it from
/home/user/tools/node_modules/three/examples/jsm/ into the same relative
path under vendor/addons/ and list it in your report.

Each 3D feature creates its own renderer lazily (when its section nears the
viewport), caps pixel ratio at 2 (1.5 on touch devices), pauses its render
loop when off screen or when the tab is hidden, and has a `dispose()`.
If WebGL is unavailable the mount function shows a designed static fallback.

## Design system (owner: shell). Everyone uses these tokens.

One committed visual world, single theme: a winter evening in the
Carpathians. Dark spruce ground, snow-white type, warm brass light from
windows, a little Saxon roof-tile red.

    --ink:        #0d1513;   /* page ground, spruce black */
    --ink-2:      #15211e;   /* raised panels */
    --line:       #2a3a35;   /* hairlines */
    --snow:       #f2efe8;   /* primary text */
    --mist:       #a9b6b0;   /* secondary text */
    --brass:      #d8a548;   /* the accent: lit windows, CTAs */
    --tile:       #b5553a;   /* rare second accent: roof tiles */
    --font-display: "Fraunces", "Iowan Old Style", Georgia, serif;
    --font-body:    "Instrument Sans", "Helvetica Neue", Arial, sans-serif;

Type scale (clamp-based) and spacing tokens are defined in css/base.css as
`--step--1 … --step-6` and `--space-1 … --space-9`. Display type is large,
light weight, tight tracking, with italics for emphasis. Labels are small
caps-like: uppercase, 0.14em tracking, body face. Corners are square or 2px;
no pill cards, no drop-shadow cards, no emoji, no gradient text. Buttons:
`.btn` (brass outline) and `.btn--solid` (brass fill, ink text). Motion is
slow and few: 600–900 ms ease-out, never bouncing.

Feature CSS files must only style inside their own root class
(`.viewer`, `.world`, `.hero3d`, …) and take colours and fonts from the
tokens above.

## File ownership

| Owner | Files |
| --- | --- |
| shell | index.html, css/base.css, css/sections.css, js/main.js, js/ui/*, data/content.js |
| model | js/apartment/model.js, js/apartment/standin/*, js/apartment/lighting.js, js/apartment/hotspots.js (plan.js is given, read-only) |
| viewer | js/apartment/viewer.js, js/apartment/viewer/*, css/viewer.css |
| world | js/brasov/*, css/world.css, data/brasov.js |
| hero | js/hero/*, css/hero.css |
| films | /home/user/tools/capture/*, media/* |

## Mount points (shell provides the elements, features fill them)

main.js lazy-imports each feature when its element is within 600 px of the
viewport and calls its mount function once. Every mount function returns
`{ dispose() }` and must not throw (catch and show the fallback).

| Element | Module | Export |
| --- | --- | --- |
| `<div data-mount="hero">` | js/hero/flight.js | `mountHero(el, { scroller })` |
| `<div data-mount="viewer">` | js/apartment/viewer.js | `mountViewer(el, { startRoom })` |
| `<div data-mount="world">` | js/brasov/world.js | `mountWorld(el)` |

Cross-feature events are DOM CustomEvents on `window`:

- `c11:enter-room` detail `{ roomId }` — shell's room chapters ask the
  viewer to go to a room (viewer listens; shell scrolls to `#apartment`).
- `c11:request-stay` detail `{ interest }` — any feature asks the shell to
  open the enquiry with an interest pre-selected (e.g. "Skiing").
- `c11:time-of-day` detail `{ value }` 0 = day, 1 = evening — whoever
  changes it dispatches; all 3D features follow.

## ApartmentModel (owner: model; consumers: viewer, hero, films)

    import { loadApartment } from './apartment/model.js';
    const apt = await loadApartment({ quality: 'high' | 'low', onProgress });

Returns:

    {
      source: 'glb' | 'standin',
      root: THREE.Group,        // add to your scene. Metres, Y up.
      bounds: { min:[x,y,z], max:[x,y,z] },
      rooms: [ { id, name, area, polygon:[[x,z],…], center:[x,z],
                 camera:{ position:[x,y,z], target:[x,y,z] } } ],
      doors: [ { from, to, position:[x,z], width } ],
      tour:  [ { room, position:[x,y,z], target:[x,y,z], seconds } ],
      hotspots: [ { id, room, position:[x,y,z], title, body } ],
      setCeilingVisible(bool),  // false for dollhouse views
      setRoomFocus(roomId|null),// optional dim of other rooms; may be a no-op
      createLighting(scene, renderer) -> { setTimeOfDay(v 0..1), update(dt), dispose() },
      dispose()
    }

Room ids: living, kitchen, niche, wc, bed1, bed2, bath, hall, entry, balcony.
Node names in `root` start with Shell_, Ceiling_, Glass_, Door_, Furn_ or
Fix_, and `userData.room` holds the room id. The west facade (windows,
balcony) is at minimum x; the plan is about 6.1 m (x) by 13.2 m (z).

`loadApartment` first tries `models/apartment.glb` + `models/rooms.json`
(delivered later by another team, same shape as rooms/doors/tour above); if
either is missing it builds the procedural stand-in from plan.js. Consumers
never hardcode coordinates: read rooms, doors, tour, bounds.

Walking rule for consumers: a position is walkable if it lies inside any room
polygon shrunk by 0.25 m, or within `width/2` of a door position.

## Content (owner: shell, in data/content.js)

Shell exports copy and the list of rooms/experiences for the page. World
owns data/brasov.js (verified places and facts) and shell may import it
read-only once it exists; shell must not block on it (write its own safe
copy first).

## Working rules for agents

- Work only in /home/user/site (and /home/user/tools for tooling).
- Test in headless Chrome before reporting: /usr/bin/google-chrome with
  puppeteer-core (installed in /home/user/tools/node_modules), serve with
  `python3 -m http.server 8123 -d /home/user/site`. Use
  `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` for WebGL. Take a
  screenshot, look at it, and check the console for errors.
- Kill only processes you started, by pid.
- Final report: files written, what works (as tested), what is stubbed or
  untested, and anything another owner must change. Be exact; do not claim
  untested things work.
