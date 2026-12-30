// Romanian twin of strings.js: same keys. Voice: friendly plural ("voi"), short sentences.
const KINDS = { concert: 'Concert', festival: 'Festival', sport: 'Sport', tradition: 'Tradiție', market: 'Târg', culture: 'Cultură', event: 'Eveniment' };

export const S = {
  menu: 'Meniu',
  close: 'Închideți',

  // Rooms
  day: 'Zi',
  evening: 'Seară',
  dayOrEvening: (room) => `${room}: imagine de zi sau de seară`,
  enterRoom: 'Intrați în cameră, în 3D',
  enterRoomNamed: (room) => `Intrați în cameră, în 3D: ${room}`,
  pictureAlt: (room, note) => `${room}. ${note}`,
  eveningAlt: (room, note) => `${room}, seara. ${note}`,

  // Film
  filmLabel: (note) => `Carpenului 11, filmul. ${note}`,
  filmPlay: 'Porniți filmul',
  filmNote: (note) => `Filmul. ${note}.`,

  // 360° views
  panoReady: 'Priviți în jur la 360°',
  panoReadyNamed: (room) => `Priviți în jur la 360°: ${room}`,
  panoToCome: 'Vedere la 360°, în curând',
  panoToComeNamed: (room) => `Vedere la 360°, în curând: ${room}`,
  panoShort: (room) => `${room} la 360°`,
  panoWaiting: (rooms) => `Vederi la 360° care urmează: ${rooms}`,
  panoStage: (room) => `${room}, vedere la 360°. Cu săgețile priviți în jur, cu plus și minus apropiați sau depărtați.`,
  panoOpening: 'Se deschide camera',
  panoClose: 'Închideți vederea la 360°',
  panoHintTouch: 'Trageți ca să priviți în jur, apropiați cu două degete',
  panoHintMouse: 'Trageți ca să priviți în jur, derulați ca să apropiați',
  panoFlat: 'Browserul acesta nu poate roti imaginea, așa că iat-o întreagă, desfășurată',
  panoFailed: 'Imaginea nu s-a putut încărca. Închideți-o și încercați din nou.',

  // Experiences and the request
  add: 'Adăugați în cerere',
  addNamed: (title) => `Adăugați în cerere: ${title}`,
  added: 'E în cererea voastră',
  askLead: 'Vreți ajutor? ',
  count: (n) => (n === 1 ? 'un element adăugat' : `${n} elemente adăugate`),
  subject: (brand) => `${brand}: o cerere`,
  subjectHome: (brand) => `${brand}: o cerere despre Carpenului 11`,
  lineName: (v) => `Nume: ${v}`,
  lineEmail: (v) => `E-mail: ${v}`,
  lineDates: (v) => `Perioada: ${v}`,
  lineWishes: (v) => `Ne-ar plăcea: ${v}`,
  lineLanguage: 'Limba paginii: română',
  noteWish: (wish) => `Mă interesează: ${wish}`,
  noteEvent: (title, when) => `Mă interesează evenimentul „${title}” (${when}).`,
  sending: 'Se trimite',
  edit: 'Modificați ceva',
  another: 'Scrieți alta',
  copied: 'Copiat',
  selected: 'Textul e selectat. Copiați-l de la tastatură sau din meniul de text.',
  sent: 'Cererea a fost trimisă.',
  sentMore: 'A ajuns la noi prin e-mail. O citește un om, care răspunde când poate. Nu este o rezervare și nu s-a reținut nimic.',
  off: 'Nu s-a trimis nimic.',
  offMore: 'Formularul nu este încă legat, pentru că acesta e un proiect-pilot. Puteți copia textul de mai jos și îl puteți păstra.',
  refused: 'Nu s-a trimis nimic.',
  refusedMore: 'Serviciul de formulare nu a acceptat cererea. Întoarceți-vă și încercați din nou peste câteva minute sau copiați textul de mai jos și păstrați-l.',
  silent: 'Nu am putut trimite cererea.',
  silentMore: 'Serviciul de formulare nu a răspuns, așa că porniți de la ideea că nu a ajuns nimic. Întoarceți-vă și încercați din nou sau copiați textul de mai jos și păstrați-l.',

  // Form checks
  needName: 'Scrieți-vă numele, ca să știm cui răspundem.',
  needEmail: 'Scrieți o adresă de e-mail, ca să vă putem răspunde.',
  badEmail: 'Adresa de e-mail nu pare completă. Un exemplu: nume@exemplu.ro',
  needConsent: 'Bifați căsuța dacă sunteți de acord, altfel nu putem folosi datele ca să răspundem.',

  // What's On
  kind: (k) => KINDS[k] || String(k).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()),
  show: 'Ce vreți să vedeți',
  everything: 'Toate',
  later: 'Mai târziu',
  now: 'Acum',
  dateOpen: 'Dată neanunțată încă',
  dateOpenInline: 'dată neanunțată încă',
  range: (from, to) => `${from} – ${to}`,
  weekdays: (from, to) => `${from.replace('.', '')} – ${to.replace('.', '')}`,
  until: (date) => `până pe ${date}`,
  monthUntil: (month, date) => `${month.replace('.', '')}, până pe ${date}`,
  official: 'Pagina oficială',
  officialNamed: (title) => `Pagina oficială: ${title} (se deschide într-o filă nouă)`,
  checked: (date) => `Verificat pe ${date}. `,
  canChange: 'Datele se pot schimba; confirmați-le pe pagina oficială.',
  next: (title, when) => `Urmează: ${title}, ${when}`,
};
