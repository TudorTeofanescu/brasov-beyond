// Every text the page shell writes itself. strings.ro.js is the Romanian twin:
// same keys. Longer copy is in data/content.js, page text in index.html.
const KINDS = { concert: 'Concert', festival: 'Festival', sport: 'Sport', tradition: 'Tradition', market: 'Market', culture: 'Culture', event: 'Event' };

export const S = {
  menu: 'Menu',
  close: 'Close',

  // Rooms
  day: 'Day',
  evening: 'Evening',
  dayOrEvening: (room) => `${room}: day or evening picture`,
  enterRoom: 'Enter this room in 3D',
  enterRoomNamed: (room) => `Enter this room in 3D: ${room}`,
  pictureAlt: (room, note) => `${room}. ${note}`,
  eveningAlt: (room, note) => `${room}, evening. ${note}`,

  // Film
  filmLabel: (note) => `Carpenului 11, the film. ${note}`,
  filmPlay: 'Play the film',
  filmNote: (note) => `The film. ${note}.`,

  // 360° views
  panoReady: 'Look around in 360°',
  panoReadyNamed: (room) => `Look around in 360°: ${room}`,
  panoToCome: '360° view to come',
  panoToComeNamed: (room) => `360° view to come: ${room}`,
  panoShort: (room) => `${room} in 360°`,
  panoWaiting: (rooms) => `360° views to come: ${rooms}`,
  panoStage: (room) => `${room}, 360° view. Arrow keys look around, plus and minus zoom.`,
  panoOpening: 'Opening the room',
  panoClose: 'Close the 360° view',
  panoHintTouch: 'Drag to look, pinch to zoom',
  panoHintMouse: 'Drag to look, scroll to zoom',
  panoFlat: 'This browser cannot turn the view, so here is the whole picture laid flat',
  panoFailed: 'This view could not be loaded. Please close it and try again.',

  // Experiences and the request
  add: 'Add to my request',
  addNamed: (title) => `Add to my request: ${title}`,
  added: 'In your request',
  askLead: 'Ask us to arrange it. ',
  count: (n) => `${n} added`,
  subject: (brand) => `${brand}: a request`,
  subjectHome: (brand) => `${brand}: a request about Carpenului 11`,
  lineName: (v) => `Name: ${v}`,
  lineEmail: (v) => `Email: ${v}`,
  lineDates: (v) => `Dates: ${v}`,
  lineWishes: (v) => `Would like: ${v}`,
  lineLanguage: 'Language of the page: English',
  noteWish: (wish) => `I am interested in: ${wish}`,
  noteEvent: (title, when) => `I am interested in ${title} (${when}).`,
  sending: 'Sending',
  edit: 'Change something',
  another: 'Write another',
  copied: 'Copied',
  selected: 'Selected. Copy it with your keyboard or the text menu.',
  sent: 'Your request has been sent.',
  sentMore: 'It went to us by email. A person reads it and answers when they can. This is not a booking, and nothing has been reserved.',
  off: 'Nothing was sent.',
  offMore: 'The form is not connected yet, because this is a pilot. You can copy your text below and keep it.',
  refused: 'Nothing was sent.',
  refusedMore: 'The form service did not accept the request. Go back and try again in a few minutes, or copy your text below and keep it.',
  silent: 'We could not send this.',
  silentMore: 'The form service did not answer, so please assume that nothing arrived. Go back and try again, or copy your text below and keep it.',

  // Form checks. Empty: the browser's own wording, in the visitor's own language.
  needName: '',
  needEmail: '',
  badEmail: '',
  needConsent: '',

  // What's On
  kind: (k) => KINDS[k] || String(k).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()),
  show: 'Show',
  everything: 'Everything',
  later: 'Later',
  now: 'Now',
  dateOpen: 'Date to be announced',
  dateOpenInline: 'date to be announced',
  range: (from, to) => `${from} to ${to}`,
  weekdays: (from, to) => `${from} to ${to}`,
  until: (date) => `until ${date}`,
  monthUntil: (month, date) => `${month}, until ${date}`,
  official: 'Official page',
  officialNamed: (title) => `Official page: ${title} (opens a new tab)`,
  checked: (date) => `Checked on ${date}. `,
  canChange: 'Dates can change; confirm on the official page.',
  next: (title, when) => `Next: ${title}, ${when}`,
};
