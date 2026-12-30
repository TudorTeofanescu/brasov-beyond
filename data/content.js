// Page copy and lists. Edit text here; the sections are rendered by
// js/ui/render.js. Areas come from the apartment's floor plan.
// Facts about Brașov were checked against data/brasov.js (sources are there).

export const BRAND = 'Brașov & Beyond';

// The request form sends an email through Web3Forms (https://web3forms.com).
// To switch it on: open web3forms.com, enter the email address that should
// receive the requests, and paste the access key that arrives by email here.
// The key is public by design: it can only send mail to that address, and it
// does not reveal the address. Never write the address itself in this repository.
// While it is empty nothing is sent, and the form says so.
export const FORM_ACCESS_KEY = '';

// Address, title and description of each page. After a change here, run
// `node tools/build-pages.mjs`: it writes them into index.html, stays.html,
// city.html and whats-on.html.
export const SITE_URL = 'https://brasov-beyond.vercel.app';
export const pages = {
  home: {
    path: '',
    title: 'Brașov & Beyond',
    description: 'A 3D map of Brașov, Romania, and the mountains around it: the old town, walks, cabins and ski slopes. Then what is on, and one home in the making. A personal pilot project, with no offers and nothing to book.',
  },
  stays: {
    path: 'stays',
    title: 'Stays · Brașov & Beyond',
    description: 'Walk through a design preview of Carpenului 11, a two-bedroom apartment in Brașov, in 3D. Not yet renovated, registered or bookable: a personal pilot project.',
  },
  city: {
    path: 'city',
    title: 'The City · Brașov & Beyond',
    description: 'Brașov on a 3D map: the old town, hiking and bike routes, mountain cabins, skiing in Poiana Brașov, and how to do each of them yourself.',
  },
  'whats-on': {
    path: 'whats-on',
    title: 'What’s On · Brașov & Beyond',
    description: 'Concerts, festivals and races in and around Brașov that are worth planning a journey around, each with a link to its official page.',
  },
};

// The structure of the site. Each view shows its sections in this order; the
// first one is the view's own address (#stays opens Stays). To move a section
// to another view, move its id to another list: links, menu, footer and old
// addresses follow. A section may stand in several lists, as the map does: it is
// one and the same element, and a link to it stays in the view that is open (from
// a view without it, the first list that has it). After a change run `node tools/build-pages.mjs`. Ids are the <section id> values in index.html.
export const views = [
  { id: 'home', sections: ['top', 'brasov', 'doors', 'host'] },
  { id: 'stays', title: 'Stays', sections: ['stays', 'apartment', 'rooms', 'film', 'homes'] },
  { id: 'city', title: 'The City', sections: ['city', 'brasov', 'experiences', 'seasons'] },
  { id: 'whats-on', title: 'What’s On', sections: ['whats-on', 'regular'] },
];
// Shown at the end of every view.
export const shared = ['request'];
// Sections with a name here appear in the menu, the footer and the index at the top of their view.
export const sectionLabels = {
  apartment: '3D walkthrough',
  rooms: 'Rooms',
  film: 'Film',
  homes: 'All homes',
  brasov: '3D map',
  experiences: 'Experiences',
  seasons: 'Seasons',
};

// The list of homes at the end of Stays. Add a home here when it has pages of its own.
export const homes = [
  {
    title: 'Carpenului 11',
    where: 'Răcădău, at the foot of Mount Tâmpa',
    copy: 'Two bedrooms, about 68 m², and a winter balcony facing the hills. Carpenului means “of the hornbeam”: the street carries the name of the tree.',
    status: 'In design. Not yet renovated, registered or bookable.',
    links: [['Walk through it', 'apartment'], ['See the rooms', 'rooms']],
  },
];

// Shown under any film or picture found in media/. While those files are
// renders of the 3D model this must say so. Change it when real footage lands.
export const MEDIA_NOTE = 'Rendered from an earlier version of the 3D design';
// Replaces the line under "Room by room" once any of those files is found.
export const ROOMS_NOTE = 'Pictures and film come from an earlier version of the 3D design. The walls have since been corrected to the measured apartment, so the 3D walkthrough above is the current one.';

// Under a room's Evening side while media/evening/<room>.jpg is not there yet.
export const EVENING_NOTE = 'Evening picture to come';
// Shown in the 360° viewer. Change it when real panoramas replace the renders.
export const PANO_NOTE = 'Rendered from an earlier version of the 3D design. Layout, furniture and view are illustrative.';
// Where a 360° view starts, in degrees to the right (minus: left) of the centre
// of the picture. A room not listed here starts at the centre.
export const panoLook = { living: -95, balcony: -90, kitchen: 35, bed1: -65 };
// Rooms without a chapter that will also have a 360° view.
export const panoRooms = [
  { id: 'hall', title: 'hall' },
  { id: 'entry', title: 'entrance' },
  { id: 'niche', title: 'kitchen niche' },
  { id: 'wc', title: 'guest WC' },
];

export const rooms = [
  {
    id: 'living',
    title: 'Living room',
    area: 'about 17 m²',
    copy: 'The largest room, with the sofa towards the window and a table for four behind it. A glass door opens onto the winter balcony, with the hills beyond.',
    slot: 'Film: morning light in the living room, after the renovation',
  },
  {
    id: 'kitchen',
    title: 'Kitchen',
    area: 'about 10 m²',
    copy: 'The hob has a niche of its own, beside the main room of the kitchen. A second glass door leads out to the winter balcony.',
    slot: 'Film: coffee on the stove and the balcony door open',
  },
  {
    id: 'bed1',
    title: 'Bedroom one',
    area: 'about 10 m²',
    copy: 'A simple rectangle with one wide window to the hills. It opens off the inner hall, away from the front door.',
    slot: 'Film: the curtain drawn back, first snow outside',
  },
  {
    id: 'bed2',
    title: 'Bedroom two',
    area: 'about 13 m²',
    copy: 'The larger bedroom, at the far end of the apartment. Its window is the widest in the house, close to two metres across.',
    slot: 'Photograph: the bed made, the lamp on, dusk in the window',
  },
  {
    id: 'bath',
    title: 'Bathroom',
    area: 'about 4 m²',
    copy: 'It sits at the quiet end of the hall, beside the second bedroom. A separate guest WC near the entrance keeps this room yours.',
    slot: 'Photograph: stone, steam and warm light, after the renovation',
  },
  {
    id: 'balcony',
    title: 'Winter balcony',
    area: 'about 6 m²',
    copy: 'It runs along the living room and the kitchen, with a door from each. It is glazed, so you can sit with the hills in front of you while it snows.',
    slot: 'Film: the hills through the glass, one take, from dusk to dark',
  },
];

// `copy` tells visitors how to do it themselves: that is the default. `ask` is
// the optional part, considered case by case. Promise nothing here: no
// reservations, no packages, no prices.
// `interest` is the label in the request form and the value features send in
// `c11:request-stay`. `match` lists other words that select the same interest.
export const experiences = [
  {
    id: 'skiing',
    interest: 'Skiing',
    match: ['ski', 'snowboard', 'poiana'],
    title: 'Skiing in Poiana Brașov',
    season: 'Early December to early April',
    copy: 'The slopes are about 12 km from the city. Bus 20 goes up from Livada Poștei, at the northern end of the old town. Check the snow and the lifts on the day you go.',
    ask: 'We have friends who are ski instructors. We can ask whether one of them is free to teach you.',
  },
  {
    id: 'short-walk',
    interest: 'Short mountain walk',
    match: ['short'],
    title: 'A short walk under Tâmpa',
    season: 'All year',
    copy: 'Two walks need no guide. La Iepure is a park at the edge of the forest, at the top of the Răcădău valley. The promenade under Tâmpa follows the old town wall for about a kilometre. Both are on the map.',
    ask: 'Tell us how far you like to walk, and we can suggest which one.',
  },
  {
    id: 'long-walk',
    interest: 'Long mountain day',
    match: ['long', 'hike', 'hiking', 'mountain day'],
    title: 'A long day in the mountains',
    season: 'Early summer to autumn',
    copy: 'Piatra Mare, Postăvaru, or the white limestone of Piatra Craiului. The map shows the routes with their length and climb. Take a proper hiking map, check the weather, and start early.',
    ask: 'We can help you choose a route for your legs and the season.',
  },
  {
    id: 'mountain-biking',
    interest: 'Mountain biking',
    match: ['bike', 'biking', 'cycling'],
    title: 'Mountain biking',
    season: 'When the trails are dry',
    copy: 'From easy forest roads to steep descents. The trails are on the map, each with its difficulty and a source to read before you ride.',
    ask: 'Tell us how you ride, and we can suggest a trail to match.',
  },
  {
    id: 'mountain-cabins',
    interest: 'Mountain cabins',
    match: ['cabin', 'cabana', 'hut', 'refuge'],
    title: 'A mountain cabin',
    season: 'Depends on snow and opening times',
    copy: 'Walk up, eat something hot, and come down the same day or the next morning. Call the cabin before you set out: opening times change, and beds fill up at weekends.',
    ask: 'If the language is a problem, we can try to find out whether a cabin is open.',
  },
  {
    id: 'old-town',
    interest: 'Old town and Christmas market',
    match: ['old town', 'christmas', 'market', 'centre', 'center'],
    title: 'The old town and its Christmas market',
    season: 'All year. Market from late November to early January',
    copy: 'Council Square has held markets since 1364. In December it fills with lights and wooden stalls, with the Black Church beside it and Saxon houses all around. You need no ticket, only a warm coat.',
    ask: 'We can tell you what we know about this year’s dates.',
  },
  {
    id: 'pietonala',
    interest: 'Communist-era pedestrian street',
    match: ['pietonal', 'communist', 'pedestrian'],
    title: 'The communist‑era pedestrian street',
    season: 'All year',
    copy: 'The pietonala is the pedestrian spine of Răcădău, planned in the late 1980s. The old town leaves this part of the story out. Walk it from end to end. Some of it may be closed while the city rebuilds it as a greener park.',
    ask: 'We can tell you more about what you are looking at.',
  },
  {
    id: 'city-tour',
    interest: 'City tour',
    match: ['tour', 'city'],
    title: 'The city on foot',
    season: 'All year',
    copy: 'The towers above the walls, the Black Church, and Rope Street, little more than a metre wide. All of them are on the map, close enough together for one unhurried day.',
    ask: 'Tell us what interests you, and we can see whether someone could show you around.',
  },
  {
    id: 'dining',
    interest: 'Dining',
    match: ['dining', 'restaurant', 'food', 'italian', 'romanian', 'dinner'],
    title: 'Dinner, from Romanian to Italian',
    season: 'All year',
    copy: 'One night traditional Romanian cooking, the next serious Italian. Choose a place you like and reserve your table with the restaurant directly.',
    ask: 'We can suggest places for your taste. We do not reserve tables.',
  },
  {
    id: 'transfers',
    interest: 'Airport transfer',
    match: ['airport', 'transfer', 'driver', 'car'],
    title: 'The road from the airport',
    season: 'All year',
    copy: 'Brașov has its own airport, about 10 km from the city. Bus A1 links it with the railway station and Livada Poștei. Bucharest is about two and a half hours by road.',
    ask: 'With a late flight or a lot of luggage, ask, and we will see what is possible.',
  },
  {
    id: 'other',
    interest: 'Something else',
    match: ['else', 'other', 'request'],
    title: 'Anything else',
    season: 'Any season',
    copy: 'Something the guide does not answer, or a plan that needs a local eye.',
    ask: 'Write to us, and we will tell you plainly whether we can help.',
  },
];

// The ticks in the request form: the first home, every experience, and an event. Ids are stable.
export const HOME_INTEREST = 'home';
export const interests = [
  { id: HOME_INTEREST, interest: 'The first home, Carpenului 11', title: 'Carpenului 11', match: ['carpenului', 'apartment'] },
  ...experiences.slice(0, -1),
  { id: 'event', interest: 'An event', title: 'An event', match: ['event', 'concert', 'festival'] },
  ...experiences.slice(-1),
];

export const seasons = [
  {
    id: 'winter',
    title: 'Winter',
    months: 'December to February',
    days: 'Afternoons of about 1 to 3 °C',
    copy: 'Ski in the morning, up in Poiana Brașov. Walk the Christmas market in December. The town is at its best after dark, with snow on the roofs.',
  },
  {
    id: 'spring',
    title: 'Spring',
    months: 'March to May',
    days: 'Afternoons of about 8 to 19 °C',
    copy: 'Snow stays on the heights while the town moves its tables outside. These are good weeks for the old town and short forest walks.',
  },
  {
    id: 'summer',
    title: 'Summer',
    months: 'June to August',
    days: 'Afternoons of about 22 to 25 °C',
    copy: 'Long days for the high trails, started early. Dinner in the old town, outside, until it is properly dark.',
  },
  {
    id: 'autumn',
    title: 'Autumn',
    months: 'September to November',
    days: 'Afternoons of about 20 down to 8 °C',
    copy: 'The forests around the city turn copper and the paths empty. Walk all day and eat something slow-cooked at night.',
  },
];
