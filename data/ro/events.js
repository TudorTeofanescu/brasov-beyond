// Romanian text for data/events.js. Only words live here: ids, dates, kinds, links and flags come from the
// English file. Check with: node /home/user/tools/ro-data-check.mjs
//
// The "?en" matters. Romanian pages map /data/events.js to this file; without it this import would
// be mapped too, and the module would import itself.
//
// events are keyed by id. recurring has no ids, so it is keyed by its English title.
// Month names in `when` are the full Romanian ones: a page can read the month of an undated event from them.
import * as en from '../events.js?en';

const lay = (item, words = {}) => ({ ...item, ...Object.fromEntries(Object.entries(words).filter(([key]) => item[key] != null)) });

const OLD_TOWN = 'Centrul vechi';
const PHILHARMONIC = 'Filarmonica Brașov';
const OPERA = 'Opera Brașov';
const REDUTA = 'Centrul Cultural Reduta';
const BRAN = 'Castelul Bran';

export const asOf = en.asOf;

const EVENTS = {
  'christmas-market-2026': {
    title: 'Târgul de Crăciun Brașov', when: 'până duminică, 3 ianuarie 2027', area: OLD_TOWN,
    blurb: 'Ultimele zile ale târgului din Piața Sfatului. Căsuțele trebuie să fie deschise între 14:00 și 22:00 în timpul săptămânii și de la 10:00 în weekend și de sărbătorile legale.',
  },
  'black-church-year-end-2026': {
    title: 'Concert de orgă la cumpăna dintre ani, la Biserica Neagră', when: 'joi, 31 decembrie 2026, 12:00', venue: 'Biserica Neagră', area: OLD_TOWN,
    blurb: 'Organistul Steffen Schlandt interpretează Beethoven, Karg-Elert și Merkel, cu scurte reflecții între piese. O oră liniștită la amiază, înainte de noaptea din piață. Concertul se ține din 1999.',
  },
  'new-years-eve-2026': {
    title: 'Revelion în Piața Sfatului', when: 'joi, 31 decembrie 2026, ora de începere urmează să fie anunțată', area: OLD_TOWN,
    blurb: 'O petrecere Kiss FM în aer liber, cu spectacol de lasere, în piața centrală. Ora de începere și DJ-ii nu erau anunțați când am verificat.',
  },
  'philharmonic-new-year-2027': {
    title: 'Concertul de Anul Nou al Filarmonicii Brașov', when: 'vineri, 8, și sâmbătă, 9 ianuarie 2027, 19:00', venue: PHILHARMONIC,
    blurb: 'Daisuke Soga dirijează valsuri ale familiei Strauss, Mozart și Vivaldi, cu flautista Yukari Yamamura. Biletele online se pun în vânzare pe 1 ianuarie.',
  },
  'maria-tanase-simfonic-2027': {
    when: 'joi, 14 ianuarie 2027, 19:00', venue: PHILHARMONIC,
    blurb: 'Cântecele marii artiste de muzică populară a României, cu orchestră simfonică, solista Irina Sârbu și taraful Fraților Cazanoi. O primă întâlnire foarte bună cu muzica românească.',
  },
  'golden-voices-gospel-2027': {
    when: 'vineri, 15 ianuarie 2027, 19:00',
    blurb: 'O seară de gospel american live. Accesul în sală începe la 18:30.',
  },
  'la-rondine-2027': {
    when: 'sâmbătă, 16 ianuarie 2027, 18:30', venue: OPERA,
    blurb: 'Una dintre operele lui Puccini montate cel mai rar, sub bagheta lui Traian Ichim și în regia lui Matteo Mazzoni.',
  },
  'philharmonic-beethoven-5-2027': {
    title: 'Simfonia a V-a de Beethoven la Filarmonică', when: 'joi, 21 ianuarie 2027, 19:00', venue: PHILHARMONIC,
    blurb: 'Gheorghe Costin dirijează Simfonia nr. 5 de Beethoven, alături de rar ascultatul dublu concert pentru trombon tenor și trombon bas de Frigyes Hidas.',
  },
  'candlelight-january-2027': {
    when: 'sâmbătă, 23 ianuarie 2027, 21:30 (din nou pe 20 martie)', venue: REDUTA, area: OLD_TOWN,
    blurb: 'Piese pop rearanjate pentru o sală de concert luminată de lumânări. În aceeași seară, mai devreme, are loc un tribut Michael Jackson.',
  },
  'marriage-of-figaro-2027': {
    title: 'Mozart: Nunta lui Figaro', when: 'sâmbătă, 30 ianuarie 2027, 18:30', venue: OPERA,
    blurb: 'Marea comedie a lui Mozart, sub bagheta lui Paolo Ponziano Ciardi și în regia lui Carmen Dobrescu.',
  },
  'candlelight-valentines-2027': {
    title: 'Candlelight: concerte de Valentine’s Day', when: 'sâmbătă, 13 februarie 2027, seara', venue: REDUTA, area: OLD_TOWN,
    blurb: 'Un program de Valentine’s Day la lumina lumânărilor, urmat de o seară Queen și ABBA în aceeași sală. Verificați orele exacte pe pagina de bilete.',
  },
  'eyof-winter-2027': {
    title: 'Festivalul Olimpic de Iarnă al Tineretului European', when: '14–21 februarie 2027',
    venue: 'Patinoarul din Brașov, Poiana Brașov, Râșnov, Predeal, Cheile Grădiștei și altele', area: 'Brașov și munții din jur',
    blurb: 'Peste 1.000 de tineri sportivi din 48 de țări la sporturi de iarnă, de la schi alpin în Poiana Brașov la sărituri cu schiurile la Râșnov. Accesul spectatorilor nu era anunțat când am verificat, iar pârtiile și hotelurile pot fi mai aglomerate ca de obicei.',
  },
  'semimaraton-brasov-2027': {
    title: 'Semimaraton Brașov', when: 'sâmbătă, 3 aprilie 2027',
    blurb: 'A 14-a ediție are startul și sosirea în cartierul istoric Șchei, cu trasee de 21 km, 10 km și 4 km.',
  },
  'brasov-21k-2027': {
    when: 'duminică, 18 aprilie 2027', area: OLD_TOWN,
    blurb: 'O cursă pe străzile orașului, din piața centrală, cu distanțe de 21, 10, 5 și 2,5 km și o cursă pentru copii. Ușor de inclus într-un sejur scurt.',
  },
  'orthodox-easter-2027': {
    title: 'Paștele ortodox', when: 'duminică, 2, și luni, 3 mai 2027', venue: 'Bisericile din tot orașul',
    blurb: 'Cea mai importantă sărbătoare a anului în România. Vinerea Mare (30 aprilie) și a doua zi de Paște sunt zile libere legale, așa că rezervați din timp mesele la restaurant și ghizii.',
  },
  'brasov-marathon-2027': {
    title: 'Maratonul Brașov (Brașov Marathon)', when: '21–23 mai 2027', venue: 'Start în Piața Sfatului', area: OLD_TOWN,
    blurb: 'O cursă montană cu startul în inima centrului vechi, cu trasee de 41, 21 și 10 km și curse pentru copii și adolescenți.',
  },
  'transylvania-100-2027': {
    when: 'sâmbătă, 29 mai 2027, până duminică', venue: BRAN,
    blurb: 'Curse montane de 20 până la 100 km, cu startul și sosirea sub Castelul Bran, peste înălțimile Bucegilor. Înscrierile sunt deschise până pe 1 mai.',
  },
  'carpathia-trails-2027': {
    when: 'sâmbătă, 3 iulie 2027, premierea duminică', venue: 'Complexul Cheile Grădiștei',
    blurb: 'Alergare montană pe distanțe de la 6 la 102 km, între munții Bucegi, Piatra Craiului și Leaota, plus o drumeție necompetitivă de 23 km.',
  },
  'sinaia-guitar-festival-2027': {
    when: '5–11 iulie 2027', venue: 'Cazinoul Sinaia, gala de închidere la Castelul Peleș',
    blurb: 'Recitaluri de chitară clasică în fiecare seară la cazinou, încheiate cu o gală în sala de muzică a Castelului Peleș. Programul din 2027 este încă în pregătire.',
  },
  'rockstadt-2027': {
    when: '26–30 iulie 2027', venue: 'Zona festivalului, Strada Hermann Oberth',
    blurb: 'Cinci zile de rock și metal, sub numele Rockstadt Extreme Fest până în 2026. Printre primele nume: Slash featuring Myles Kennedy and The Conspirators, The HU, Jinjer, Venom și Overkill.',
  },
  'teleferic-challenge-2027': {
    when: 'sâmbătă, 31 iulie 2027',
    blurb: 'Ture de mountain bike, e-bike și alergare montană în stațiune. Alergarea de 6,5 km și tura de bicicletă de 16,5 km se potrivesc oaspeților aflați în formă, dar care nu concurează.',
  },
  'brasov-jazz-blues-2027': {
    when: '13–15 august 2027', area: OLD_TOWN,
    blurb: 'A 15-a ediție, într-o piață mică din centrul vechi. Abonamentele sunt deja la vânzare, numele artiștilor urmează.',
  },
  'fis-cup-rasnov-2027': {
    title: 'FIS Cup la sărituri cu schiurile', when: 'Anunțat local pentru 30 și 31 ianuarie 2027, verificați calendarul FIS', venue: 'Trambulinele de la Valea Cărbunării',
    blurb: 'Sărituri cu schiurile la nivel internațional, atât de aproape încât auziți schiurile. Este circuitul de nivelul al treilea, nu Cupa Mondială.',
  },
  'massif-2027': {
    when: 'Datele urmează să fie anunțate (ultima ediție cunoscută a fost între 27 februarie și 8 martie 2026)', venue: 'Mai multe locații din stațiune',
    blurb: 'Muzică electronică și schi într-o singură ieșire, de la echipa din spatele Untold. În 2026 a devenit o săptămână cu locații mai mici, încălzite, răspândite prin stațiune.',
  },
  'junii-brasovului-2027': {
    title: 'Parada Junilor Brașovului', when: 'În duminica de după Paștele ortodox, deci așteptată pe 9 mai 2027', venue: 'Din Piața Unirii la Pietrele lui Solomon', area: 'Șchei și centrul vechi',
    blurb: 'Șapte cete de călăreți în costume istorice traversează orașul. Este tradiția proprie a Brașovului și se poate privi gratuit.',
  },
  'zilele-brasovului-2027': {
    title: 'Zilele Brașovului', when: 'În weekendul de după Paștele ortodox, deci așteptate între 7 și 9 mai 2027', venue: 'Centrul orașului',
    blurb: 'Sărbătoarea orașului, trei zile care se încheie cu parada Junilor. Primăria publică de obicei programul cu puțin timp înainte.',
  },
  'poiana-downhill-2027': {
    title: 'Cursa internațională de downhill', when: 'iulie 2027, data exactă urmează să fie anunțată',
    blurb: 'Downhill cu mountain bike pe versanții Postăvarului, în calendarul pe 2027 al federației naționale. Merită privită chiar dacă nu urcați niciodată pe bicicletă.',
  },
  'rasnov-film-histories-2027': {
    title: 'Festivalul de Film și Istorii Râșnov', when: 'Datele urmează să fie anunțate (7–23 august în 2026)', venue: 'Grădina Cetății Râșnov, Cinema Amza Pellea și alte locații',
    blurb: 'Documentare, dezbateri și concerte despre istorie, cu proiecții sub cetate. Ediția din 2026 a ajuns și la Brașov, Codlea și Feldioara.',
  },
  'enescu-sinaia-2027': {
    title: 'Festivalul „Enescu și muzica lumii”', when: 'Datele urmează să fie anunțate (7–23 august în 2026)', venue: 'Cazinoul Sinaia, Parcul Știrbey și alte locații',
    blurb: 'Concerte de muzică clasică în orașul în care George Enescu și-a avut vila, ținute la cazinou, în parc și chiar la 2.000 de metri.',
  },
  'bran-jazz-2027': {
    when: 'Datele urmează să fie anunțate (28–30 august în 2026)', venue: BRAN,
    blurb: 'Un weekend de jazz la castel, ajuns la a 13-a ediție în 2026.',
  },
  'oktoberfest-brasov-2027': {
    when: 'La sfârșitul verii sau în septembrie, datele urmează să fie anunțate (27 august – 6 septembrie în 2026)', venue: 'Strada Turnului, lângă Parcul Tractorul (locul din 2026)',
    blurb: 'Un festival al berii mare și vesel, într-un oraș cu rădăcini săsești adevărate. Intrarea a fost liberă în 2026. Datele se schimbă de la an la an, așa că așteptați anunțul înainte să faceți rezervări.',
  },
  'rasnov-medieval-run-2027': {
    when: 'Sfârșitul lui august sau septembrie, încă neconfirmat de organizator (11–13 septembrie în 2026)',
    blurb: 'Curse de alergare montană de la 5 la 40 km, cu plecare din centrul vechi al Râșnovului, plus o cursă verticală abruptă în Poiana Brașov.',
  },
  'dramatic-brasov-2027': {
    title: 'Festivalul Internațional DrAMAtic Brașov', when: 'Datele urmează să fie anunțate (11–20 septembrie în 2026)', venue: 'Organizat de Teatrul „Sică Alexandrescu”',
    blurb: 'Festivalul internațional de teatru al orașului, cu peste 30 de ediții în urmă. Verificați care spectacole au subtitrare.',
  },
  'bran-halloween-2027': {
    title: 'Halloween la Castelul Bran', when: 'În jurul datei de 31 octombrie, datele urmează să fie anunțate (24 octombrie – 1 noiembrie în 2026)', venue: BRAN,
    blurb: 'Halloween la castelul pe care lumea îl asociază cu Dracula. Este turistic, și tocmai asta e ideea.',
  },
};
export const events = en.events.map((e) => lay(e, EVENTS[e.id]));

const RECURRING = {
  'Brașov Philharmonic season': {
    title: 'Stagiunea Filarmonicii Brașov', venue: PHILHARMONIC,
    blurb: 'Concerte simfonice, mai ales joi seara, cu recitaluri camerale printre ele. Verificați luna în curs pentru soliști și program.',
  },
  'Brașov Opera': {
    title: OPERA, venue: OPERA,
    blurb: 'Operă, operetă și balet, cu spectacole complete sâmbăta în ianuarie 2027 și recitaluri în foaier.',
  },
  'Organ Nights at the Black Church': {
    title: 'Serile de orgă de la Biserica Neagră', venue: 'Biserica Neagră',
    blurb: 'Aproximativ o oră de muzică de orgă, de obicei sâmbăta la 18:00, de la sfârșitul lui mai până la mijlocul lui octombrie. Verificați calendarul pe 2027 înainte să vă faceți planuri în jurul lor.',
  },
  'Sică Alexandrescu Theatre': {
    title: 'Teatrul „Sică Alexandrescu”', venue: 'Teatrul „Sică Alexandrescu”',
    blurb: 'Principala trupă de teatru a orașului. Așteptați-vă la spectacole în limba română și întrebați despre subtitrare.',
  },
  'Candlelight concerts': {
    title: 'Concertele Candlelight', venue: REDUTA,
    blurb: 'Programe pop și tematice într-o sală luminată de lumânări, în anumite sâmbete.',
  },
  'Events at Bran Castle': {
    title: 'Evenimente la Castelul Bran', venue: BRAN,
    blurb: 'Evenimente de sezon pe tot parcursul anului. În 2026 au inclus concerte de vară pe lac, un festival de jazz și Halloween.',
  },
  'Touring concerts and shows': {
    title: 'Concerte și spectacole în turneu', venue: 'Reduta, Rockstadt și alte locații',
    blurb: 'Trupe românești, comedie și teatru în turneu, toate pe o singură pagină de bilete.',
  },
};
export const recurring = en.recurring.map((r) => lay(r, RECURRING[r.title]));
