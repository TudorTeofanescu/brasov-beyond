// Page copy and lists. Edit text here; the sections are rendered by
// js/ui/render.js. Areas come from the apartment's floor plan.
// Facts about Brașov were checked against data/brasov.js (sources are there).

export const BRAND = 'Carpenului 11';

// The structure of the site. Each view shows its sections in this order; the
// first one is the view's own address (#stays opens Stays). To move a section
// to another view, move its id to another list: links, menu, footer and old
// addresses follow. Ids are the <section id> values in index.html.
export const views = [
  { id: 'home', sections: ['top', 'place', 'doors', 'host'] },
  { id: 'stays', title: 'Stays', sections: ['stays', 'apartment', 'rooms', 'film'] },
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
  brasov: '3D map',
  experiences: 'Experiences',
  seasons: 'Seasons',
};

// The Stays index. Add a home here when it has pages of its own.
export const homes = [
  {
    title: 'Carpenului 11',
    where: 'Răcădău, at the foot of Mount Tâmpa',
    copy: 'Two bedrooms, about 68 m², and a winter balcony facing the hills.',
    links: [['Walk through it', 'apartment'], ['See the rooms', 'rooms']],
  },
];

// Shown under any film or picture found in media/. While those files are
// renders of the 3D model this must say so. Change it when real footage lands.
export const MEDIA_NOTE = 'Rendered from the 3D design preview';
// Replaces the line under "Room by room" once any of those files is found.
export const ROOMS_NOTE = 'Pictures rendered from the 3D design, until the renovation is finished and we can film the rooms themselves.';

// Under a room's Evening side while media/evening/<room>.jpg is not there yet.
export const EVENING_NOTE = 'Evening picture to come';
// Shown in the 360° viewer. Change it when real panoramas replace the renders.
export const PANO_NOTE = 'Rendered from the 3D design preview. Furniture and view are illustrative.';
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
    area: 'about 9.5 m²',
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
    area: 'about 12 m²',
    copy: 'The larger bedroom, at the far end of the apartment. Its window is the widest in the house, close to two metres across.',
    slot: 'Photograph: the bed made, the lamp on, dusk in the window',
  },
  {
    id: 'bath',
    title: 'Bathroom',
    area: 'about 5.5 m²',
    copy: 'It sits at the quiet end of the hall, beside the second bedroom. A separate guest WC near the entrance keeps this room yours.',
    slot: 'Photograph: stone, steam and warm light, after the renovation',
  },
  {
    id: 'balcony',
    title: 'Winter balcony',
    area: 'about 6.7 m²',
    copy: 'It runs along the living room and the kitchen, with a door from each. It is glazed, so you can sit with the hills in front of you while it snows.',
    slot: 'Film: the hills through the glass, one take, from dusk to dark',
  },
];

// `interest` is the label in the enquiry form and the value features send in
// `c11:request-stay`. `match` lists other words that select the same interest.
export const experiences = [
  {
    id: 'skiing',
    interest: 'Skiing',
    match: ['ski', 'snowboard', 'poiana'],
    title: 'Skiing, with a teacher',
    season: 'Early December to early April',
    copy: 'Our friends are ski instructors. They collect you at the door, take you up to Poiana Brașov, about 12 km from the city, and teach you at your pace. It can be your first morning on snow or your thirtieth winter.',
  },
  {
    id: 'short-walk',
    interest: 'Short mountain walk',
    match: ['short'],
    title: 'A short walk, from the door',
    season: 'All year',
    copy: 'Two walks you can do on your own. La Iepure is a park at the edge of the forest, about 20 minutes up the valley. The promenade under Tâmpa follows the old town wall for about a kilometre, and you can reach it on foot over the saddle from Răcădău.',
  },
  {
    id: 'long-walk',
    interest: 'Long mountain day',
    match: ['long', 'hike', 'hiking', 'mountain day'],
    title: 'A long day in the mountains',
    season: 'Early summer to autumn',
    copy: 'Piatra Mare, Postăvaru or the white limestone of Piatra Craiului, on a route chosen for your legs and the weather. We plan the transport, the food and the hour you turn back.',
  },
  {
    id: 'mountain-biking',
    interest: 'Mountain biking',
    match: ['bike', 'biking', 'cycling'],
    title: 'Mountain biking',
    season: 'When the trails are dry',
    copy: 'Tell us how you ride, from an easy forest road to a steep descent. We suggest a trail to match and look for the right bike and someone to ride with.',
  },
  {
    id: 'mountain-cabins',
    interest: 'Mountain cabins',
    match: ['cabin', 'cabana', 'hut', 'refuge'],
    title: 'A night in a mountain cabin',
    season: 'On request, depending on snow and opening times',
    copy: 'Walk up, eat something hot, and come down the same day or the next morning. We check which cabins are open and ask for the beds.',
  },
  {
    id: 'old-town',
    interest: 'Old town and Christmas market',
    match: ['old town', 'christmas', 'market', 'centre', 'center'],
    title: 'The old town and its Christmas market',
    season: 'All year. Market from late November to early January',
    copy: 'Council Square has held markets since 1364. In December it fills with lights and wooden stalls, with the Black Church beside it and Saxon houses all around.',
  },
  {
    id: 'pietonala',
    interest: 'Communist-era pedestrian street',
    match: ['pietonal', 'communist', 'pedestrian'],
    title: 'The communist‑era pedestrian street',
    season: 'All year',
    copy: 'The pietonala is the pedestrian spine of our own neighbourhood, planned in the late 1980s, a few minutes from the door. The old town leaves this part of the story out. Some of it may be closed while the city rebuilds it as a greener park.',
  },
  {
    id: 'city-tour',
    interest: 'City tour',
    match: ['tour', 'city'],
    title: 'The city, with someone who knows it',
    season: 'All year',
    copy: 'A private tour at your speed: the towers above the walls, the Black Church, and Rope Street, little more than a metre wide. Tell us what interests you and we plan the route around it.',
  },
  {
    id: 'dining',
    interest: 'Dining',
    match: ['dining', 'restaurant', 'food', 'italian', 'romanian', 'dinner'],
    title: 'Dinner, from Romanian to Italian',
    season: 'All year',
    copy: 'One night it is traditional Romanian cooking, the next it is serious Italian. We recommend the restaurant, reserve the table and tell you what to order.',
  },
  {
    id: 'transfers',
    interest: 'Airport transfer',
    match: ['airport', 'transfer', 'driver', 'car'],
    title: 'The road from the airport',
    season: 'All year',
    copy: 'Brașov has its own airport, about 10 km from the city. Bucharest is about two and a half hours by road. Send us your flight and we arrange the driver, both ways.',
  },
  {
    id: 'other',
    interest: 'Something else',
    match: ['else', 'other', 'request'],
    title: 'Anything else',
    season: 'Any season',
    copy: 'A birthday, a babysitter, a piano for one evening. Ask, and we will tell you plainly whether we can do it.',
  },
];

// The ticks in the request form: every experience, and an event. Ids are stable.
export const interests = [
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
    copy: 'Ski in the morning with your instructor. Walk the Christmas market in December. Come home cold and find the lamps on.',
  },
  {
    id: 'spring',
    title: 'Spring',
    months: 'March to May',
    days: 'Afternoons of about 8 to 19 °C',
    copy: 'Snow stays on the heights while the town moves its tables outside. These are good weeks for city tours and short forest walks.',
  },
  {
    id: 'summer',
    title: 'Summer',
    months: 'June to August',
    days: 'Afternoons of about 22 to 25 °C',
    copy: 'Long days for the high trails, started early. Dinner in the old town, then the balcony until it is properly dark.',
  },
  {
    id: 'autumn',
    title: 'Autumn',
    months: 'September to November',
    days: 'Afternoons of about 20 down to 8 °C',
    copy: 'The forests around the city turn copper and the paths empty. Walk all day and eat something slow-cooked at night.',
  },
];
