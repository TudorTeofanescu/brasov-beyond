// Every word of the apartment viewer. Pages in Romanian load strings.ro.js in its place (import map), so both files
// carry the same keys. Keys are ids used by the code; only the values are text. Numbers arrive already formatted.

const NAMES = { bed1: 'Bedroom one', bed2: 'Bedroom two', entry: 'Entrance' }; // worded as on the rest of the page

export const S = {
  note: 'Design preview. Furniture and view are illustrative.',

  // Names of the delivered model's rooms come from models/rooms.json; here is what to show for each.
  roomName: (id, name) => NAMES[id] || name,
  // Rooms of the stand-in and of the plain plan.
  planRooms: {
    living: 'Living room', kitchen: 'Kitchen', niche: 'Dining niche', wc: 'Guest WC', bed1: 'Bedroom one', bed2: 'Bedroom two',
    bath: 'Bathroom', hall: 'Hall', entry: 'Entrance', balcony: 'Balcony',
  },
  // One line for each room: the captions of the guided tour.
  roomLines: {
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
  },

  area: (n) => `${n} m²`,
  metric: (n) => `${n} m`,
  imperial: (feet, inches) => `${feet} ft ${inches} in`,

  // before, and instead of, the 3D
  canvasLabel: 'Three-dimensional model of the apartment. Use the arrow keys to look around, or pick a room from the list.',
  regionLabel: 'The apartment in 3D',
  loading: 'Preparing the rooms', opening: 'Opening the door',
  posterRooms: ['Living room', 'Kitchen', 'Bedroom one', 'Bedroom two', 'Balcony'],
  stepInside: 'Step inside', seeFromAbove: 'See it from above',
  noWebGL: 'This browser cannot show the 3D model, so here is the plan of the apartment.',
  loadFailed: 'The 3D model did not open, so here is the plan of the apartment.',
  tryAgain: 'Try again',
  sendRequest: 'Send a request',

  // buttons
  rooms: 'Rooms', day: 'Day', evening: 'Evening', timeOfDay: 'Time of day', measure: 'Measure', help: 'Help',
  fullscreen: 'Fullscreen', leaveFullscreen: 'Leave fullscreen', zoom: 'Zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out',
  fromAbove: 'From above', walk: 'Walk', guidedTour: 'Guided tour', waysToLook: 'Ways to look around', plan: 'Plan',
  pause: 'Pause', play: 'Play', pauseOrPlay: 'Pause or play', previousStop: 'Previous stop', previous: 'Previous', nextStop: 'Next stop', next: 'Next', leaveTour: 'Leave the tour',
  clear: 'Clear', done: 'Done', detail: 'Detail', close: 'Close', closeHelp: 'Close help',
  spotLabel: (title, room) => `${title}, ${room}`,

  // hints
  aboveTouch: 'Swipe to turn. Tap a room to go inside.', aboveMouse: 'Drag to turn. Click a room to go inside.',
  insideTouch: 'Drag to look around. Tap the floor to walk.', insideMouse: 'Drag to look around. Click the floor to walk.',
  measureTouch: 'Tap two points to measure between them.', measureMouse: 'Click two points to measure between them.',
  measureSecond: 'Now the second point.', measureMissed: 'Nothing to measure there. Pick a wall, the floor or a piece of furniture.',

  // help: [what to do, what happens]
  helpTitle: 'How to look around',
  helpTouch: [['Swipe sideways', 'Turn the model, or look around a room'], ['Pinch', 'Zoom, from above'], ['Tap a room', 'Go inside'], ['Tap the floor', 'Walk there'], ['Brass dots', 'Read about a detail']],
  helpMouse: [['Drag', 'Turn the model, or look around a room'], ['Click a room', 'Go inside'], ['Click the floor', 'Walk there'], ['W A S D', 'Walk; hold Shift to hurry'], ['Arrow keys', 'Walk and turn'], ['Ctrl or ⌘ + scroll', 'Zoom, from above'], ['Esc', 'Back to the view from above'], ['Brass dots', 'Read about a detail']],

  // Notes on things in the delivered model (delivered/hotspots.js). They describe the design preview and promise no equipment.
  spots: {
    'entry-bench': { title: 'Somewhere to sit and unlace', body: 'A leather bench against walnut, with brass pegs at shoulder height. Coats come off here after a day in the snow.' },
    'wardrobe-wall': { title: 'Built-in cupboard', body: 'A full-height cupboard in the hall, so ski jackets and suitcases stay out of the bedrooms.' },
    'hall-mirror': { title: 'A last look before dinner', body: 'A mirror, a slim green stone console and a small lamp at the quiet end of the hall.' },
    'sofa': { title: 'A long, deep sofa', body: 'Low, soft and wide, with cushions in moss and rust. It faces the media wall, with the balcony door just to one side.' },
    'media-wall': { title: 'Slatted walnut media wall', body: 'A screen set against walnut slats, above a long green stone console.' },
    'dining-table': { title: 'Round table for four', body: 'A pale stone top on a brass foot, four upholstered chairs and a brass pendant above.' },
    'reading-corner': { title: 'The chair by the window', body: 'A rust-coloured armchair on a round base, set beside the glass and facing into the room.' },
    'olive-tree': { title: 'A little green in winter', body: 'A small tree in a stone pot, between the dining table and the media wall.' },
    'balcony-view': { title: 'A glazed balcony facing the hills', body: 'Glass runs the whole length, so it stays a place to sit in winter. The hills shown here are an illustration; the real ones do it better.' },
    'balcony-lounge': { title: 'Coffee with the snow outside', body: 'A cushioned bench, two chairs and a small stone table, set along the glass.' },
    'breakfast-bar': { title: 'Breakfast bar', body: 'Two leather stools at a pale stone counter, one step from the balcony door.' },
    'kitchen-run': { title: 'Stone worktop', body: 'The sink and a long stretch of pale stone, with walnut drawers below and oak cabinets above.' },
    'tall-units': { title: 'Everything behind tall doors', body: 'Full-height units in oak and black opposite the sink, so the worktop stays clear.' },
    'cooking-niche': { title: 'The hob has its own alcove', body: 'Veined stone from the worktop up, and a brass hood above, tucked in just off the kitchen.' },
    'guest-wc': { title: 'Guest WC in green stone', body: 'A separate room near the front door, with its own basin and a tall mirror.' },
    'bed-one': { title: 'Bed against deep green', body: 'A padded headboard, a lamp on each side and a window on the hill side of the building.' },
    'wardrobe-one': { title: 'Room to unpack', body: 'An oak wardrobe beside the door.' },
    'bed-two': { title: 'Bed against warm clay', body: 'A green headboard on a clay wall, with lamps on both sides and the window to the left as you lie down.' },
    'bed-bench': { title: 'A bench at the foot of the bed', body: 'For the bag you are still packing and the book you meant to read.' },
    'shower': { title: 'Walk-in shower', body: 'Veined stone walls, brass fittings and a single pane of glass, with no door to step around.' },
    'vanity': { title: 'Two basins, side by side', body: 'Set on green stone over walnut drawers, with a round lit mirror and a larger one beside it.' },
  },

  // The same for the stand-in (hotspots.js).
  spotsStandin: {
    'entry-bench': { title: 'Somewhere to sit and unlace', body: 'An oak bench with brass pegs above it and room for boots below. Coats come off here after a day in the snow.' },
    'wardrobe-wall': { title: 'Wardrobe wall', body: 'Full-height oak doors along the hall, so ski jackets and suitcases stay out of the bedrooms.' },
    'hall-mirror': { title: 'A last look before dinner', body: 'A round mirror, a slim console and a warm lamp at the quiet end of the hall.' },
    'sofa': { title: 'Deep wool sofa', body: 'Low, soft and wide, with cushions in moss and rust. It faces the media wall, with the balcony door just to one side.' },
    'media-wall': { title: 'Slatted oak media wall', body: 'A screen set into oak slats above a floating console, lit softly from beneath in the evening.' },
    'reading-corner': { title: 'Reading corner', body: 'An armchair, a lamp and shelves within reach, away from the screen.' },
    'balcony-door': { title: 'Straight out to the balcony', body: 'The living room opens directly onto the balcony, which it shares with the kitchen.' },
    'balcony-view': { title: 'Balcony facing the hills', body: 'It runs along the living room and kitchen on the west side. The hills shown here are an illustration; the real ones do it better.' },
    'balcony-chairs': { title: 'Two chairs and a blanket each', body: 'A small table between them, sized for coffee in the morning or a glass at dusk.' },
    'kitchen-run': { title: 'Dark stone worktop', body: 'Hob, sink and light in one clean line, with green cabinets below and oak above.' },
    'ovens': { title: 'Built-in ovens', body: 'Two ovens at eye level beside a full-height fridge column, all behind oak.' },
    'coffee-corner': { title: 'Coffee corner', body: 'Machine, cups and shelves on their own counter, so breakfast never gets in the way of cooking.' },
    'dining-niche': { title: 'Dining niche', body: 'An upholstered bench tucked into its own alcove, an oak table for four and a brass pendant above.' },
    'queen-bed': { title: 'Queen bed', body: 'Linen headboard, a lamp on each side and a window over the balcony side of the building.' },
    'king-bed': { title: 'King bed facing the window', body: 'The bed is turned towards the light, so the first thing you see is outside.' },
    'desk': { title: 'A desk by the window', body: 'A quiet corner for the one message that cannot wait.' },
    'shower': { title: 'Walk-in shower', body: 'A rain head, stone underfoot and a single pane of glass, with no door to step around.' },
    'vanity': { title: 'Stone-topped vanity', body: 'Oak drawers, a stone top and a mirror with a warm light on either side.' },
  },
};
