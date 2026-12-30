// Romanian twin of data/content.js: same exports and shape, only the text differs.
// Structure (views, ids, addresses, the form key, 360° angles) is re-exported from
// the English file or taken from it by id, so the two cannot drift apart. An entry
// without a translation here stops tools/build-pages.mjs.
// Voice: friendly plural ("voi"), written for Romanian readers, not word for word.
import * as en from '../content.js';

export { BRAND, FORM_ACCESS_KEY, SITE_URL, shared, panoLook, HOME_INTEREST } from '../content.js';

/** The English list with the Romanian text laid over it, entry by entry. */
const translate = (list, text) => list.map((x) => {
  if (!text[x.id]) throw new Error(`data/ro/content.js: no translation for "${x.id}"`);
  const { match, ...words } = text[x.id];
  // Both languages select an interest: other modules may send either.
  return { ...x, ...words, ...(x.match ? { match: [...new Set([...x.match, x.interest.toLowerCase(), ...(match || [])])] } : {}) };
});

const pageText = {
  home: {
    title: 'Brașov & Beyond · Ghid de Brașov',
    description: 'Harta 3D a Brașovului și a munților din jur: centrul vechi, trasee, cabane și pârtii. Apoi evenimentele care merită drumul și o primă locuință, în lucru. Proiect-pilot personal, fără oferte și fără rezervări.',
  },
  stays: {
    title: 'Cazare · Brașov & Beyond',
    description: 'Plimbați-vă în 3D prin proiectul apartamentului Carpenului 11, cu două dormitoare, din Brașov. Nu este încă renovat, înregistrat sau disponibil pentru rezervări: un proiect-pilot personal.',
  },
  city: {
    title: 'Orașul · Brașov & Beyond',
    description: 'Brașovul pe o hartă 3D: centrul vechi, trasee de drumeție și de bicicletă, cabane, schi în Poiana Brașov și cum ajungeți la fiecare pe cont propriu.',
  },
  'whats-on': {
    title: 'Evenimente · Brașov & Beyond',
    description: 'Concerte, festivaluri și competiții din Brașov și din împrejurimi care merită un drum, fiecare cu link către pagina oficială.',
  },
};
export const pages = Object.fromEntries(Object.entries(en.pages).map(([id, p]) => {
  if (!pageText[id]) throw new Error(`data/ro/content.js: no translation for page "${id}"`);
  return [id, { ...p, ...pageText[id] }];
}));

const viewTitles = { stays: 'Cazare', city: 'Orașul', 'whats-on': 'Evenimente' };
export const views = en.views.map((v) => (v.title ? { ...v, title: viewTitles[v.id] || v.title } : v));

export const sectionLabels = {
  apartment: 'Tur 3D',
  rooms: 'Camerele',
  film: 'Filmul',
  homes: 'Toate locuințele',
  brasov: 'Harta 3D',
  experiences: 'Experiențe',
  seasons: 'Anotimpuri',
};

export const homes = [
  {
    title: 'Carpenului 11',
    where: 'Răcădău, la poalele Tâmpei',
    copy: 'Două dormitoare, aproximativ 68 m² și un balcon închis, cu vedere spre dealuri. Strada poartă numele carpenului, copacul.',
    status: 'În proiectare. Încă nerenovat, neînregistrat și indisponibil pentru rezervări.',
    links: [['Faceți turul 3D', 'apartment'], ['Vedeți camerele', 'rooms']],
  },
];

export const MEDIA_NOTE = 'Randare dintr-o versiune mai veche a proiectului 3D';
export const ROOMS_NOTE = 'Imaginile și filmul provin dintr-o versiune mai veche a proiectului 3D. Între timp pereții au fost corectați după măsurătorile din apartament, așa că turul 3D de mai sus este cel actual.';
export const EVENING_NOTE = 'Imaginea de seară urmează';
export const PANO_NOTE = 'Randare dintr-o versiune mai veche a proiectului 3D. Compartimentarea, mobilierul și priveliștea sunt ilustrative.';

export const panoRooms = translate(en.panoRooms, {
  hall: { title: 'hol' },
  entry: { title: 'intrare' },
  niche: { title: 'nișa bucătăriei' },
  wc: { title: 'toaleta de serviciu' },
});

export const rooms = translate(en.rooms, {
  living: {
    title: 'Livingul',
    area: 'aproximativ 17 m²',
    copy: 'Cea mai mare cameră, cu canapeaua spre fereastră și o masă de patru persoane în spatele ei. O ușă de sticlă dă spre balconul închis, iar dincolo de el se văd dealurile.',
    slot: 'Film: lumina dimineții în living, după renovare',
  },
  kitchen: {
    title: 'Bucătăria',
    area: 'aproximativ 10 m²',
    copy: 'Plita are nișa ei, lângă încăperea principală a bucătăriei. O a doua ușă de sticlă duce în balconul închis.',
    slot: 'Film: cafeaua pe foc și ușa balconului deschisă',
  },
  bed1: {
    title: 'Primul dormitor',
    area: 'aproximativ 10 m²',
    copy: 'Un dreptunghi simplu, cu o fereastră lată spre dealuri. Se intră din holul interior, departe de ușa de la intrare.',
    slot: 'Film: draperia trasă la o parte și prima ninsoare afară',
  },
  bed2: {
    title: 'Al doilea dormitor',
    area: 'aproximativ 13 m²',
    copy: 'Dormitorul mai mare, la capătul apartamentului. Are cea mai lată fereastră din casă, de aproape doi metri.',
    slot: 'Fotografie: patul făcut, lampa aprinsă, amurgul la fereastră',
  },
  bath: {
    title: 'Baia',
    area: 'aproximativ 4 m²',
    copy: 'E la capătul liniștit al holului, lângă al doilea dormitor. Lângă intrare există și o toaletă de serviciu, așa că baia rămâne doar a voastră.',
    slot: 'Fotografie: piatră, abur și lumină caldă, după renovare',
  },
  balcony: {
    title: 'Balconul închis',
    area: 'aproximativ 6 m²',
    copy: 'Se întinde pe lungimea livingului și a bucătăriei, cu câte o ușă din fiecare. E închis cu geam, așa că puteți sta cu dealurile în față în timp ce ninge.',
    slot: 'Film: dealurile prin geam, dintr-o singură filmare, de la amurg până la întuneric',
  },
});

export const experiences = translate(en.experiences, {
  skiing: {
    interest: 'Schi',
    match: ['schi'],
    title: 'La schi în Poiana Brașov',
    season: 'De la început de decembrie până la început de aprilie',
    copy: 'Pârtiile sunt la aproximativ 12 km de oraș. Autobuzul 20 urcă din Livada Poștei, la capătul de nord al centrului vechi. Verificați zăpada și instalațiile chiar în ziua în care mergeți.',
    ask: 'Avem prieteni instructori de schi. Putem întreba dacă unul dintre ei e liber să vă învețe.',
  },
  'short-walk': {
    interest: 'Plimbare scurtă la munte',
    match: ['scurt', 'plimbare'],
    title: 'O plimbare scurtă sub Tâmpa',
    season: 'Tot anul',
    copy: 'Pentru două plimbări nu aveți nevoie de ghid. La Iepure e un parc la marginea pădurii, în capătul de sus al Răcădăului. Promenada de sub Tâmpa merge pe lângă zidul vechii cetăți cam un kilometru. Ambele sunt pe hartă.',
    ask: 'Spuneți-ne cât vă place să mergeți și vă putem sugera pe care s-o alegeți.',
  },
  'long-walk': {
    interest: 'O zi lungă la munte',
    match: ['lung', 'drumeți', 'traseu'],
    title: 'O zi lungă la munte',
    season: 'De la începutul verii până toamna',
    copy: 'Piatra Mare, Postăvaru sau calcarul alb din Piatra Craiului. Pe hartă găsiți traseele, cu lungime și diferență de nivel. Luați cu voi o hartă de drumeție adevărată, verificați vremea și plecați devreme.',
    ask: 'Vă putem ajuta să alegeți un traseu pe măsura voastră și a anotimpului.',
  },
  'mountain-biking': {
    interest: 'Mountain bike',
    match: ['bicicl', 'mtb'],
    title: 'Cu bicicleta pe munte',
    season: 'Când potecile sunt uscate',
    copy: 'De la drumuri forestiere ușoare la coborâri abrupte. Traseele sunt pe hartă, fiecare cu dificultatea lui și cu o sursă de citit înainte să porniți.',
    ask: 'Spuneți-ne cum pedalați și vă putem sugera un traseu potrivit.',
  },
  'mountain-cabins': {
    interest: 'Cabane la munte',
    match: ['caban', 'refugi'],
    title: 'O cabană la munte',
    season: 'Depinde de zăpadă și de program',
    copy: 'Urcați pe jos, mâncați ceva cald și coborâți în aceeași zi sau a doua zi dimineață. Sunați la cabană înainte să plecați: programul se schimbă, iar locurile se ocupă repede în weekend.',
    ask: 'Dacă nu reușiți să dați de cabană, putem încerca noi să aflăm dacă e deschisă.',
  },
  'old-town': {
    interest: 'Centrul vechi și Târgul de Crăciun',
    match: ['centru', 'crăciun', 'târg'],
    title: 'Centrul vechi și Târgul de Crăciun',
    season: 'Tot anul. Târgul, de la sfârșitul lui noiembrie până la începutul lui ianuarie',
    copy: 'În Piața Sfatului se țin târguri din 1364. În decembrie se umple de lumini și de căsuțe de lemn, cu Biserica Neagră alături și casele săsești de jur împrejur. Nu vă trebuie bilet, doar o haină groasă.',
    ask: 'Vă putem spune ce știm despre datele din acest an.',
  },
  pietonala: {
    interest: 'Pietonala din comunism',
    match: ['comunis'],
    title: 'Pietonala din vremea comunismului',
    season: 'Tot anul',
    copy: 'Pietonala este axa Răcădăului, proiectată la sfârșitul anilor ’80. E o parte a poveștii pe care centrul vechi nu o spune. Străbateți-o de la un capăt la altul. Unele porțiuni pot fi închise cât timp orașul o transformă într-un parc mai verde.',
    ask: 'Vă putem povesti mai multe despre ce vedeți.',
  },
  'city-tour': {
    interest: 'Tur al orașului',
    match: ['tur al', 'tur de', 'oraș'],
    title: 'Orașul la pas',
    season: 'Tot anul',
    copy: 'Turnurile de deasupra zidurilor, Biserica Neagră și Strada Sforii, lată de puțin peste un metru. Toate sunt pe hartă, destul de aproape una de alta pentru o zi fără grabă.',
    ask: 'Spuneți-ne ce vă interesează și vedem dacă v-ar putea însoți cineva.',
  },
  dining: {
    interest: 'Restaurante',
    match: ['mânc', 'cină', 'românesc'],
    title: 'La cină, de la românesc la italian',
    season: 'Tot anul',
    copy: 'Într-o seară bucătărie românească tradițională, în următoarea una italiană, făcută ca la carte. Alegeți un loc care vă place și rezervați masa direct la restaurant.',
    ask: 'Vă putem sugera locuri pe gustul vostru. Nu facem rezervări la restaurante.',
  },
  transfers: {
    interest: 'Drumul de la aeroport',
    match: ['aeroport', 'șofer', 'mașin'],
    title: 'Drumul de la aeroport',
    season: 'Tot anul',
    copy: 'Brașovul are propriul aeroport, la aproximativ 10 km de oraș. Autobuzul A1 îl leagă de gară și de Livada Poștei. Până la București sunt cam două ore și jumătate cu mașina.',
    ask: 'Dacă aterizați târziu sau aveți multe bagaje, întrebați-ne și vedem ce se poate.',
  },
  other: {
    interest: 'Altceva',
    match: ['altceva', 'alt'],
    title: 'Orice altceva',
    season: 'În orice anotimp',
    copy: 'O întrebare la care ghidul nu răspunde sau un plan care are nevoie de ochiul unui localnic.',
    ask: 'Scrieți-ne și vă spunem deschis dacă putem ajuta.',
  },
});

const own = translate(en.interests.filter((x) => !en.experiences.includes(x)), {
  [en.HOME_INTEREST]: { interest: 'Prima locuință, Carpenului 11', match: ['apartament', 'locuinț'] },
  event: { interest: 'Un eveniment', title: 'Un eveniment', match: ['eveniment'] },
});
export const interests = en.interests.map((x) => [...own, ...experiences].find((r) => r.id === x.id));

export const seasons = translate(en.seasons, {
  winter: {
    title: 'Iarna',
    months: 'Decembrie – februarie',
    days: 'După-amiezi cu aproximativ 1–3 °C',
    copy: 'Dimineața la schi, sus în Poiana Brașov. În decembrie, o plimbare prin Târgul de Crăciun. Orașul e cel mai frumos după lăsarea serii, cu zăpadă pe acoperișuri.',
  },
  spring: {
    title: 'Primăvara',
    months: 'Martie – mai',
    days: 'După-amiezi cu aproximativ 8–19 °C',
    copy: 'Pe înălțimi mai e zăpadă, iar orașul își scoate mesele afară. Sunt săptămâni bune pentru centrul vechi și pentru plimbări scurte prin pădure.',
  },
  summer: {
    title: 'Vara',
    months: 'Iunie – august',
    days: 'După-amiezi cu aproximativ 22–25 °C',
    copy: 'Zile lungi pentru traseele de altitudine, cu plecare devreme. Cina în centrul vechi, afară, până se întunecă de-a binelea.',
  },
  autumn: {
    title: 'Toamna',
    months: 'Septembrie – noiembrie',
    days: 'După-amiezi de la aproximativ 20 până la 8 °C',
    copy: 'Pădurile din jurul orașului se fac arămii, iar potecile se golesc. Mergeți toată ziua, iar seara mâncați ceva gătit pe îndelete.',
  },
});
