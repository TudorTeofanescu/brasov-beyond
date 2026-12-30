// Every word the map shows that does not come from data/brasov.js. Pages in Romanian load strings.ro.js in its place
// (import map), so both files carry the same keys. Keys are ids used by the code; only the values are text.
// Numbers arrive here already written the way the page's language writes them.

export const S = {
  north: 'N',
  checked: 'Places checked on 29 December 2026. Businesses change; confirm before you go.',
  notForNav: 'Routes are drawn approximately. Not for navigation.',

  // chips above the map, and headings of the printed list
  groups: {
    all: 'Everything', 'old-town': 'City', neighbourhood: 'Neighbourhood', mountains: 'Mountains', cabins: 'Cabins', hiking: 'Hiking',
    biking: 'Biking', ski: 'Ski', 'day-trips': 'Day trips', arrive: 'Getting here', home: 'Home',
  },
  seasons: { winter: 'Winter', summer: 'Summer' },
  quarters: { 'view-oldtown': 'Old town', 'view-schei': 'Șchei', 'view-racadau': 'Răcădău', 'view-home': 'Home' },
  reach: { arrive: 'Into the city', region: 'Whole region' },
  // one place, by kind
  kind: {
    home: 'The apartment', oldtown: 'Old town', market: 'Old town, winter', mountain: 'Mountain',
    ski: 'Ski', walk: 'Walk', daytrip: 'Day trip', airport: 'Arrive',
    shop: 'Shop', fair: 'Market', pharmacy: 'Pharmacy', sport: 'Sport', church: 'Church', cross: 'Wayside cross (troiță)', park: 'Park', play: 'Playground', school: 'School', stop: 'Bus and trolleybus stop', trail: 'Trail head',
    arrival: 'Getting here, by car', bus: 'Getting here, by bus', regional: 'Road to the region',
    schei: 'Șchei', racadau: 'Răcădău', cabin: 'Mountain cabin', hike: 'Hiking', bike: 'Mountain biking',
  },
  kindInList: { cross: 'Wayside cross', stop: 'Bus stop' }, // shorter than `kind`, for the list
  kindInTip: { stop: 'Bus stop' }, // and for the label at the pointer
  shortWalkAlone: 'Short walk on your own',
  shortWalk: 'Short walk',
  // everyday places, in the plural (legend)
  nearKinds: {
    shop: 'Shops', fair: 'Market', pharmacy: 'Pharmacies', sport: 'Sport', church: 'Churches', cross: 'Wayside crosses', park: 'Parks', play: 'Playgrounds', school: 'Schools', stop: 'Bus stops', trail: 'Trail heads',
  },
  subs: {
    'near-all': 'All', 'near-shops': 'Shops', 'near-sport': 'Sport', 'near-churches': 'Churches', 'near-crosses': 'Crosses', 'near-parks': 'Parks', 'near-schools': 'Schools', 'near-transport': 'Transport',
  },
  legend: {
    hike: 'Hiking', bike: 'Mountain biking', ski: 'Ski slopes', cabin: 'Cabin', city: 'City', arrival: 'Way to the apartment', bus: 'Bus and trolleybus', regional: 'Road to the region',
  },

  // measures
  min: (n) => `${n} min`,
  hours: (n) => `${n} h`,
  metres: (n) => `${n} m`,
  km: (n) => `${n} km`,
  about: (text) => `about ${text}`,
  saysAbout: (text) => /about|some |;/.test(text), // the value already says that it is approximate
  onFoot: (time) => `${time} on foot`,
  byCar: (time) => `${time} by car`,
  minWalk: (n) => `${n} min walk`,
  byLift: 'by lift',

  // facts of cabins and routes
  altitude: 'Altitude', massif: 'Mountains', meals: 'Meals', notConfirmed: 'not confirmed', overnight: 'Overnight', open: 'Open?',
  from: 'From', to: 'To', length: 'Length', climb: 'Climb', descent: 'Descent', time: 'Time', difficulty: 'Difficulty', trailMark: 'Trail mark',
  underfoot: 'Underfoot', there: 'There', lift: 'Lift', liftYes: 'yes, in the bike season', liftNo: 'no', season: 'Season',

  // cards
  doorTitle: 'How to find the block',
  doorSteps: [
    'Start on Bulevardul Valea Cetății, at the stop Liceul Hans Mattis Teutsch, outside the arts high school.',
    'Strada Carpenului leaves the boulevard about 30 m further along. Follow it for about 60 m, to the bend.',
    'At the bend a service lane turns right. The block stands beside it: L-shaped, marked A17 on postal addresses.',
    'The entrance is on the side facing the pedestrian street and Parcul Ursu.',
  ],
  doorNote: 'This is a personal pilot project. Nothing more exact than the block is published.',
  positionApprox: 'The position on the map is approximate.',
  unverified: 'Known from map and directory data only; not confirmed by a current source.',
  checkedOne: 'Checked on 29 December 2026. Confirm before you go.',
  source: (hosts) => `Source: ${hosts}`,
  byCarLabel: 'By car',
  withoutTraffic: (time) => `about ${time}, without traffic`,
  asOf: 'As of',
  beforeYouGo: 'Before you go.',
  cabinsByRoad: 'Cabins by this road',
  roadNote: 'The line is simplified from the street map and the length is measured along it. Follow the road signs, not this map.',
  askTransfer: 'Ask for a transfer',
  arriving: 'Arriving',
  arrivingNote: 'Approximate, by car without traffic. Check bus times with RATBV.',
  summerOnly: 'Summer only.',
  summerOnlyText: 'In winter these trails lie under snow. Plan them for a summer stay.',
  notInSnow: 'Not advised in snow.',
  inWinter: 'In winter.',
  goodToKnow: 'Good to know.',
  gettingThere: 'Getting there',
  straightLine: (km) => `${km} km from the apartment in a straight line.`,
  sendRequest: 'Send a request',
  addToRequest: 'Add to my request',
  listNote: 'Figures are for one way unless stated. Follow the trail marks and a proper map.',

  // the map itself
  canvasLabel: 'Relief model of Brașov and the mountains around it. Arrow keys or W, A, S, D move over it, Q and E turn it, plus and minus zoom. Every place is also in the list.',
  loading: 'Shaping the mountains',
  toNorth: 'Turn the map to north', northUp: 'North up',
  zoom: 'Zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out',
  placeDetails: 'Place details', close: 'Close',
  showOnMap: 'Show on the map', seasonGroup: 'Season', places: 'Places', kindsOfPlaces: 'Kinds of places', howFar: 'How far to look', goToQuarter: 'Go to a neighbourhood', legendLabel: 'Legend',
  itemSummer: ', summer', itemNotInSnow: ', not in snow',
  // The second half of these two is left out where there is little room.
  explore: ['Explore', ' the map'], exploreLabel: 'Explore the map',
  release: ['Release', ' the map'], releaseLabel: 'Release the map',
  fullScreen: 'Full screen', leaveFullScreen: 'Leave full screen', noFullScreen: 'Full screen is not available here',
  hintTouch: 'One finger moves the map. Two fingers zoom, turn and tilt.',
  hintMouse: 'Drag to move, scroll to zoom. Right-drag to turn and tilt. Escape releases the map.',
  hintTapFirst: 'Tap the map to explore it',
  hintClickFirst: 'Click the map first, then scroll to zoom',
  bikesSummer: 'Bike trails are for summer. ',
  startsHere: (kind) => `${kind}, starts here`,

  // in flight
  glide: 'Glide', glideTitle: 'Fly over the city like a glider', stopGliding: 'Stop gliding',
  tour: 'Take me on a tour', stopTour: 'Stop the tour',
  flightControls: 'Flight controls',
  flightHelpTouch: 'Drag to steer. Pinch or use the slider for speed. The page scrolls again after Stop gliding.',
  flightHelpKeys: 'W and S change speed, A and D turn, Q and E climb and sink. Drag to steer, Escape to leave.',
  speed: 'Speed', unitSpeed: ' km/h', height: 'Altitude, approx.', aboveGround: 'Above ground', unitHeight: ' m', throttle: 'Throttle',
  twiceTall: 'Heights are drawn twice as tall as they are.',

  // under the map
  caption: 'Illustrative relief, hills drawn twice as tall. Building heights are estimated where the map gives no floors; facades, roofs, trees, cars and landmark shapes are illustrative. Travel times are approximate.',
  creditStreets: 'Streets and buildings: ', creditOsm: '© OpenStreetMap contributors',
  creditOverture: ', via Overture Maps Foundation. Some places and block numbers: Overture Maps Foundation, with data from Meta, Microsoft and Foursquare. ',
  creditElevation: 'Elevation: EU-DEM, produced using Copernicus data and information funded by the European Union; SRTM courtesy of the U.S. Geological Survey.',
};
