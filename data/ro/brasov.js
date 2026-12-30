// Romanian text for data/brasov.js. Only words live here: coordinates, paths, ids, numbers, sources and
// logic all come from the English file, so the two cannot drift. Check with: node /home/user/tools/ro-data-check.mjs
//
// The "?en" matters. Romanian pages map /data/brasov.js to this file; without it this import would
// be mapped too, and the module would import itself.
//
// Tables are keyed by id. `facts` are [label, value] pairs and `notes`/`serves` are lists of text, all in the English order.
// `interest` is not translated: it is the value that the request form matches.
import * as en from '../brasov.js?en';

const SAME_LENGTH = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length;

/** One entry with its Romanian words laid over it. What has no translation, or no longer fits, stays English. */
function lay(item, words = {}) {
  const out = { ...item };
  for (const [key, ro] of Object.entries(words)) {
    const was = item[key];
    if (was == null) continue;
    if (key === 'facts') { if (SAME_LENGTH(was, ro)) out.facts = was.map((f, i) => ({ ...f, label: ro[i][0], value: ro[i][1] })); }
    else if (key === 'serves') { if (SAME_LENGTH(was, ro)) out.serves = was.map((s, i) => ({ ...s, text: ro[i] })); }
    else if (Array.isArray(was)) { if (SAME_LENGTH(was, ro)) out[key] = [...ro]; }
    else if (typeof was === 'object') out[key] = { ...was, text: ro };
    else out[key] = ro;
  }
  return out;
}
const tr = (list, table) => list.map((item) => lay(item, table[item.id]));

const ESTIMATE = 'Estimarea noastră, nu dintr-o sursă publicată.';
const TO_START = 'Până la punctul de plecare. ' + ESTIMATE;
const TO_MORII = ESTIMATE + ' Până la începutul traseului, la Dâmbul Morii.';
const OLD_TOWN = 'Centrul vechi';
const SNOW_FREE = 'Din mai până în octombrie, după ce s-a topit zăpada (recomandarea noastră)';
const DRY = 'Vara, când solul este uscat (recomandarea noastră)';

export const places = tr(en.places, {
  home: {
    blurb: 'Apartamentul se află în Răcădău, numit și Valea Cetății: un cartier de locuințe într-o vale de la poalele Tâmpei. Muntele stă între casă și centrul vechi.',
    facts: [['Cartier', 'Răcădău (Valea Cetății)'], ['Construit', 'în anii 1980, blocuri aerisite cu multă verdeață'], ['Altitudinea terenului', 'aprox. 615 m']],
  },
  pietonala: {
    name: 'Pietonala din Răcădău',
    blurb: 'Axa pietonală a unui cartier proiectat în perioada comunistă. În planurile orașului, Strada Carpenului este marginea ei de vest, așa că de la apartament se ajunge foarte repede pe jos.',
    facts: [['Cartier construit', 'la sfârșitul anilor 1980'], ['Suprafață pietonală', '25.011 m²'], ['Începe din', 'Strada Tâmpei']],
    travelNote: ESTIMATE,
    notice: 'Orașul a semnat în aprilie 2026 finanțarea pentru transformarea ei într-un parc mai verde, cu lucrări de aproximativ nouă luni. O parte din ea poate fi șantier.',
  },
  'council-square': {
    name: 'Piața Sfatului', quarter: OLD_TOWN,
    blurb: 'În Piața Sfatului se țin târguri din 1364. Vechea Casă a Sfatului, din 1420, stă în mijlocul pieței și găzduiește astăzi muzeul județean de istorie.',
    facts: [['Târguri din', '1364'], ['Casa Sfatului', '1420']],
    travelNote: ESTIMATE + ' Drumul pe la poalele Tâmpei este mai lung decât linia dreaptă.',
  },
  'christmas-market': {
    name: 'Târgul de Crăciun',
    blurb: 'Căsuțele de lemn umplu Piața Sfatului, iar zona pentru copii este aproape, în Piața Sfântul Ioan. Intrarea este liberă.',
    facts: [['Iarna aceasta', '27 noiembrie 2026 – 3 ianuarie 2027'], ['Căsuțe', 'peste 40'], ['Program', 'în timpul săptămânii 14:00–22:00, în weekend de la 10:00']],
    travelNote: ESTIMATE, season: 'De la sfârșitul lui noiembrie până la începutul lui ianuarie',
  },
  'black-church': {
    name: 'Biserica Neagră', quarter: OLD_TOWN,
    blurb: 'Marea biserică săsească de lângă Piața Sfatului, împodobită cu vechi covoare anatoliene dăruite de negustori. La orga din 1839 se cântă în concerte săptămânale.',
    facts: [['Lungime', '89 m'], ['Turnul-clopotniță', '65 m'], ['Tuburile orgii', 'aprox. 4.000']],
    travelNote: ESTIMATE,
  },
  republicii: {
    quarter: OLD_TOWN,
    blurb: 'Strada principală a orașului medieval, în întregime pietonală, din Piața Eroilor până în Piața Sfatului. Vara, terasele îi ocupă mijlocul.',
    facts: [['Circulație', 'doar pietoni'], ['Numele medieval', 'Strada Porții']],
    travelNote: ESTIMATE,
  },
  'rope-street': {
    name: 'Strada Sforii', quarter: OLD_TOWN,
    blurb: 'Strada Sforii este o trecere atât de îngustă, încât doi oameni care se întâlnesc pe ea trebuie să negocieze.',
    facts: [['Lățime', 'între 111 și 135 cm'], ['Lungime', '80 m']],
    travelNote: ESTIMATE,
  },
  muresenilor: {
    quarter: OLD_TOWN,
    blurb: 'Strada care intră în Piața Sfatului dinspre nord. În Evul Mediu pătrundea în oraș prin Poarta Mănăstirii; astăzi trece pe lângă biserica romano-catolică Sfinții Petru și Pavel.',
    facts: [['Biserica, construită', 'între 1776 și 1782']],
  },
  'white-tower': {
    name: 'Turnul Alb', quarter: OLD_TOWN,
    blurb: 'Turnul Alb stă pe coasta dealului, chiar deasupra Bastionului Graft. Se urcă la el pe trepte abrupte, iar alte trepte, în interior, duc la priveliște.',
    facts: [['Construit', '1494']],
  },
  'black-tower': {
    name: 'Turnul Negru', quarter: OLD_TOWN,
    blurb: 'Turnul Negru este, de fapt, alb. Numele i-a rămas de la incendiul din 1649, care i-a înnegrit zidurile.',
    facts: [['Construit', '1494'], ['Accesul', 'o potecă abruptă, fără trepte']],
  },
  'weavers-bastion': {
    name: 'Bastionul Țesătorilor', quarter: OLD_TOWN,
    blurb: 'Bastionul breslei țesătorilor, în colțul de sud al vechilor ziduri. Este un muzeu al fortificațiilor orașului, cu o machetă a Brașovului așa cum arăta în 1600.',
    facts: [['Terminat', 'între 1570 și 1573'], ['Zidurile la bază', '4,30 m grosime']],
  },
  'ecaterina-gate': {
    name: 'Poarta Ecaterinei', quarter: OLD_TOWN,
    blurb: 'Turnul cu patru turnulețe la colțuri este tot ce a mai rămas din vechea poartă dintre orașul fortificat și Șchei. Poartă stema orașului și anul 1559.',
    facts: [['Anul de pe fațadă', '1559']],
  },
  'schei-gate': {
    name: 'Poarta Șchei', quarter: OLD_TOWN,
    blurb: 'O poartă ca un arc de triumf: o deschidere largă pentru mașini și câte una mică, pe fiecare parte, pentru pietoni. Pe sub ea trece și astăzi drumul dintre centrul vechi și Șchei.',
    facts: [['Construită', 'între 1827 și 1828']],
  },
  'livada-postei': {
    quarter: OLD_TOWN,
    blurb: 'Principala stație de autobuz a orașului, la capătul de nord al centrului vechi. De aici pleacă autobuzul 20 spre Poiana Brașov și autobuzul 50B spre Pietrele lui Solomon.',
    facts: [['Spre Poiana Brașov', 'autobuzul 20']],
  },
  'cable-car': {
    name: 'Telecabina Tâmpa', quarter: OLD_TOWN,
    blurb: 'Stația de jos, pe promenada de la poalele muntelui. Cabina ajunge pe creastă în puțin peste două minute.',
    facts: [['Lungime', '573 m']],
  },
  promenade: {
    name: 'Promenada de sub Tâmpa', quarter: OLD_TOWN,
    blurb: 'Aleea Tiberiu Brediceanu este promenada dintre pădure și zidul de sud al cetății, amenajată în secolul al XIX-lea.',
    facts: [['Zidul de aici, odinioară', '12 m înălțime, 2 m grosime']],
  },
  'piata-unirii': {
    blurb: 'Piața din inima Șcheilor, cu Biserica Sfântul Nicolae și Prima Școală Românească pe latura de est.',
  },
  'st-nicholas': {
    name: 'Biserica Sfântul Nicolae',
    blurb: 'Biserica ortodoxă a Șcheilor. O biserică de lemn este menționată aici în 1399; cea de piatră a fost începută în 1495. Împărăteasa Elisabeta a Rusiei a plătit turnul cu ceas.',
    facts: [['Biserica de piatră', 'între 1495 și 1519'], ['Turnul cu ceas', '1751']],
  },
  'first-school': {
    name: 'Prima Școală Românească',
    blurb: 'Prima școală de pe teritoriul României de azi în care s-a predat în limba română, în curtea Bisericii Sfântul Nicolae. Astăzi este un muzeu al cărților vechi, unde se află și tiparnița pe care au fost tipărite unele dintre ele.',
    facts: [['Clădirea', '1495, reconstruită în 1597'], ['Primele lecții în română', '1583']],
  },
  'valea-cetatii': {
    blurb: 'Drumul principal prin Răcădău, între blocuri și poalele împădurite ale Tâmpei.',
  },
  'racadau-forest': {
    name: 'De unde pornește poteca în pădure',
    blurb: 'Aici intră în pădure poteca marcată cu triunghi albastru, pe partea noastră a Tâmpei. Duce în șaua din spatele vârfului.',
    facts: [['Marcaj', 'triunghi albastru']],
  },
  schei: {
    name: 'Șcheii Brașovului',
    blurb: 'Cartierul istoric românesc din afara zidurilor săsești: case mici, ulițe înguste și grădini. Aici, lângă Biserica Sfântul Nicolae, a funcționat prima școală românească a orașului.',
    facts: [['Se intră prin', 'Poarta Ecaterinei și Poarta Șchei, din 1827']],
    travelNote: ESTIMATE,
  },
  tampa: {
    name: 'Tâmpa',
    blurb: 'Creasta împădurită care se ridică direct din oraș, cu literele BRAȘOV în vârf. Dinspre centrul vechi urcă o telecabină.',
    facts: [['Înălțime', '960 m'], ['Telecabina', '573 m lungime, puțin peste 2 minute'], ['Pe jos', 'aprox. o oră']],
    travelNote: ESTIMATE + ' Până la telecabină, pe partea dinspre centrul vechi.',
    notice: 'Vântul și revizia anuală pot opri telecabina. Verificăm în ziua respectivă.',
  },
  serpentine: {
    name: 'Drumul Serpentinelor spre Tâmpa',
    blurb: 'Cel mai ușor traseu marcat spre vârf, șerpuind prin pădure de la promenada de sub Tâmpa. Urcați pe jos și coborâți cu telecabina.',
    facts: [['Lungime', '3,0 km'], ['Urcare', '380 m'], ['Timp', 'între 1 h 15 și 1 h 30 la urcare; unele ghiduri indică 2 h'], ['Marcaj', 'triunghi roșu']],
    travelNote: ESTIMATE + ' Până la începutul traseului.',
  },
  solomon: {
    name: 'De la Pietrele lui Solomon la Poiana',
    blurb: 'Pietrele lui Solomon sunt un mic defileu calcaros la capătul Șcheilor. De aici, un traseu prin pădure urcă la Poiana Brașov.',
    facts: [['Traseul până în Poiana', '4,2 km'], ['Urcare', '325 m'], ['Timp', 'între 1 h 30 și 1 h 45'], ['Marcaj', 'bandă roșie']],
    travelNote: ESTIMATE,
  },
  poiana: {
    blurb: 'Stațiunea de schi de deasupra orașului, pe versanții Postăvarului. Jos, teren larg pentru începători, apoi pârtii prin pădure și lungul Drum Roșu, din vârf.',
    facts: [['Pe șosea', 'aprox. 12 km'], ['Se schiază între', 'aprox. 940 și 1.780 m'], ['Pârtii', '13,7 km, 10 instalații de transport pe cablu'], ['Cea mai lungă pârtie', 'Drumul Roșu, 4.752 m'], ['Sezonul obișnuit', 'de la începutul lui decembrie până la începutul lui aprilie']],
    travelNote: 'Din oraș, potrivit oficiului de turism. Calculați mai mult de la apartament și în weekendurile de iarnă.',
    season: 'De la începutul lui decembrie până la începutul lui aprilie',
  },
  postavaru: {
    name: 'Vârful Postăvaru',
    blurb: 'Vârful de deasupra Poienii Brașov și punctul cel mai înalt al masivului care se termină cu Tâmpa. Iarna este capătul de sus al domeniului schiabil, vara înseamnă o zi întreagă pe munte.',
    facts: [['Înălțime', '1.799 m']],
    travelNote: 'Până în Poiana Brașov, din oraș, potrivit oficiului de turism.',
  },
  'piatra-mare': {
    blurb: 'Masivul calcaros de peste Valea Timișului, vizavi de Postăvarul. O zi serioasă de munte, cu vedere largă înapoi, peste depresiune.',
    facts: [['Înălțime', '1.844 m'], ['Prin canion până la cabană', '6,0 km și aprox. 940 m urcare']],
    travelNote: TO_MORII,
  },
  'seven-ladders': {
    name: 'Canionul Șapte Scări',
    blurb: 'Un canion calcaros îngust, urcat pe scări metalice, pe lângă șapte cascade. În toiul iernii, acestea îngheață.',
    facts: [['Canionul', '160 m lungime'], ['Cea mai înaltă cascadă', '35 m']],
    travelNote: TO_MORII,
  },
  rasnov: {
    name: 'Cetatea Râșnov',
    blurb: 'O cetate țărănească pe o stâncă deasupra orașului, unde se adăposteau odinioară sate întregi. Deocamdată se vede de jos.',
    facts: [['Pe șosea', '19 km'], ['Redeschidere planificată', 'în etape, din 2028']],
    travelNote: ESTIMATE,
    notice: 'Restaurare: orașul plănuiește să redeschidă cetatea pentru vizitatori în etape, începând din 2028.',
  },
  bran: {
    name: 'Castelul Bran',
    blurb: 'Castelul de piatră pe care sașii brașoveni au primit dreptul să îl construiască în 1377, mai târziu locuința preferată a Reginei Maria. Povestea cu Dracula a apărut după aceea: Stoker nu îl pomenește niciodată.',
    facts: [['Pe șosea', 'aprox. 29 km'], ['Privilegiul regal', '19 noiembrie 1377']],
    travelNote: 'Din Brașov, în trafic normal.',
  },
  libearty: {
    name: 'Sanctuarul de urși Libearty',
    blurb: 'Pădure și bazine cu apă lângă Zărnești, pentru urși bruni salvați. Vizitele sunt ghidate și au loc doar dimineața.',
    facts: [['Teren', '69 de hectare'], ['Urși', 'peste 130'], ['Închis', 'lunea'], ['Copii', 'de la 5 ani']],
    travelNote: ESTIMATE,
  },
  'piatra-craiului': {
    blurb: 'O singură lamă lungă de calcar alb, la vest de Zărnești. Creasta propriu-zisă este pentru drumeți experimentați, însoțiți de ghid.',
    facts: [['Cel mai înalt punct', 'La Om, 2.238 m'], ['Creasta', 'aprox. 25 km']],
    travelNote: ESTIMATE + ' Până la Zărnești, de unde pornesc traseele.',
    season: 'Vara și la începutul toamnei',
  },
  peles: {
    name: 'Castelul Peleș, Sinaia',
    blurb: 'Palatul de vară al primului rege al României, început în 1875 la poalele Bucegilor. Avea lumină electrică în 1884.',
    facts: [['Pe șosea', 'aprox. 48 km'], ['Inaugurat', '7 octombrie 1883'], ['Camere', '160']],
    travelNote: 'Din Brașov, în trafic normal, potrivit oficiului de turism. În weekend, drumul de pe vale se aglomerează.',
  },
  'airport-brasov': {
    name: 'Aeroportul Brașov-Ghimbav',
    blurb: 'Aeroportul orașului, deschis din iunie 2023, cu zboruri directe din mai multe orașe europene.',
    facts: [['Cod', 'GHV'], ['Deschis', '15 iunie 2023'], ['Din oraș', 'aprox. 10 km']],
    travelNote: ESTIMATE + ' Autobuzul de aeroport face între 20 și 25 de minute de la gară.',
  },
  'airport-otopeni': {
    name: 'Aeroportul Otopeni, București',
    blurb: 'Principalul aeroport internațional al României, la sud, dincolo de pasul Predeal. Nu încape pe această hartă, așa că reperul stă la margine, acolo unde iese drumul.',
    facts: [['Cod', 'OTP'], ['Din Brașov', 'aprox. 165 km']],
    travelNote: 'Pe baza a 2 h 34 între București și Brașov, în trafic liber. În weekend durează mai mult.',
  },
});

const SURVEY_2025 = 'Trecută ca funcțională într-un inventar din 2025 al cabanelor din România';

export const cabins = tr(en.cabins, {
  'cabin-postavaru': {
    aka: 'Cabana Julius Römer',
    blurb: 'Cabana de deasupra Poienii Brașov, construită între 1881 și 1883 și descrisă drept cea mai veche din țară încă în funcțiune. Asociația săsească de drumeție i-a dat numele lui Julius Römer.',
    meals: 'da', overnight: 'da, până la aprox. 100 de persoane', status: SURVEY_2025,
  },
  'cabin-piatra-mare': {
    blurb: 'O cabană mică, refăcută, chiar sub platou, la care se ajunge prin canion sau pe Drumul Familiar, mai domol.',
    overnight: '11 locuri, la o numărătoare din 2023',
    status: 'Neconfirmat. Un inventar din 2025 o trece ca „reconstruită / circuit închis”.',
    notice: 'Nu am putut confirma că primește drumeți în acest moment. Luați cu voi mâncare și băutură.',
  },
  'cabin-bunloc': {
    blurb: 'O cabană ținută de o familie, într-o poiană cu vedere spre Brașov, la aprox. 15 minute de fundațiile celei vechi. Cabana la care se ajunge cel mai ușor cu bicicleta dinspre oraș.',
    overnight: '11 locuri, la o numărătoare din 2023',
    status: 'Reconstruită și administrată privat, potrivit unui inventar din 2025. Zilele de funcționare nu sunt confirmate.',
  },
  'cabin-curmatura': {
    blurb: 'O cabană într-o poiană, sub creasta albă de calcar, deschisă în 1937. Drumeții vin pentru ciorbe și plăcinte.',
    meals: 'da: ciorbe, tocănițe, plăcinte', overnight: 'da, aprox. 30 de locuri', status: SURVEY_2025,
    notice: 'În weekend este de obicei plină, așa că un pat trebuie rezervat din timp.',
  },
  'cabin-malaiesti': {
    blurb: 'O cabană mare într-o vale glaciară de pe partea de nord a Bucegilor, între doi pereți de stâncă. Primul adăpost de aici datează din 1882; cabana actuală s-a deschis în 2007.',
    meals: 'da, bucătărie până pe la 19:00', overnight: 'da, aprox. 100 de locuri', status: SURVEY_2025,
  },
  'cabin-diham': {
    blurb: 'O cabană primitoare pe pajiștile din fața peretelui Bucegilor, cu camere, dormitoare comune și loc de joacă pentru copii. Iarna o folosesc schiorii de fond.',
    meals: 'da, tot anul', overnight: 'da, camere de 2 până la 6 locuri și dormitoare comune',
    status: 'Deschisă tot anul, potrivit prezentării sale; un oaspete a scris despre un sejur în noiembrie 2026',
  },
  'cabin-omu': {
    blurb: 'Cabana de pe vârful Bucegilor, mai sus decât orice altceva de pe această hartă. Pentru drumeți antrenați, cu ghid și pe vreme stabilă.',
    overnight: 'da, aprox. 28 de locuri',
    status: 'Trecută ca funcțională într-un inventar din 2025. Perioada de deschidere nu este confirmată.',
    winter: 'Ultima porțiune, de la Hotel Peștera la cabană, este semnalată ca inaccesibilă iarna.',
  },
});

const FROM_HOME = 'Apartamentul, Strada Carpenului';

export const hikes = tr(en.hikes, {
  'walk-iepure': {
    start: FROM_HOME, end: 'Parcul La Iepure, la capătul văii',
    time: 'între 20 și 25 de minute la dus și tot atât la întors (estimarea noastră)',
    difficulty: 'ușor (aprecierea noastră)',
    surface: 'străzi și alei, apoi poteci de pietriș și pământ în parc',
    there: 'locuri de joacă, foișoare, leagăne, un traseu de biciclete pentru copii, piste pumptrack, aparate de fitness în aer liber, o scenă; în planuri erau și bănci și un punct de belvedere',
    season: 'Tot anul (recomandarea noastră)',
    blurb: 'Un parc de 1,6 hectare lângă barajul din Răcădău, acolo unde cartierul întâlnește pădurea. Urcați pe vale chiar din fața casei și vă întoarceți pe același drum. S-a deschis în martie 2024, cu aprox. 400 de copaci ai lui.',
    winter: 'Nu am găsit nicio sursă despre deszăpezire. Așteptați-vă la zăpadă bătătorită sau gheață și purtați bocanci cu talpă aderentă.',
    notice: 'Îl puteți scurta: ultima stație de autobuz și troleibuz, Valea Cetății, este pe drum.',
  },
  'walk-promenade': {
    name: 'Promenada de sub Tâmpa',
    start: FROM_HOME, end: 'Bastionul Țesătorilor, centrul vechi',
    time: '45 min doar dus; promenada singură, aprox. 15 min (estimarea noastră)',
    difficulty: 'ușor pe promenadă, cu o urcare scurtă peste șa (aprecierea noastră)',
    surface: 'trotuar, o potecă de pădure peste șa, apoi aleea largă; neconfirmat de o sursă',
    there: 'bănci sub copaci bătrâni, zidul de sud al cetății cu turnurile și galeriile lui de lemn, telecabina Tâmpa, la câțiva pași în sus',
    season: 'Tot anul pe promenadă (recomandarea noastră)',
    blurb: 'Aleea Tiberiu Brediceanu merge aproximativ un kilometru pe la poalele Tâmpei, între pădure și zidul de sud al cetății. Din Răcădău se ajunge la ea peste șaua joasă de lângă Strada Dobrogeanu Gherea, la aprox. 1,6 km de casă.',
    winter: 'Poteca de pădure peste șa poate fi înghețată. Mergeți mai bine pe trotuarul de lângă Strada Dobrogeanu Gherea: aprox. 1,5 km până la capătul de jos al promenadei.',
    notice: 'Pentru întoarcere, troleibuzul 31 leagă Livada Poștei, lângă centrul vechi, de Răcădău. Verificați orarul la RATBV.',
  },
  'tampa-serpentine': {
    name: 'Tâmpa pe serpentine',
    start: 'Promenada de sub Tâmpa, dinspre centrul vechi', end: 'Vârful Tâmpa',
    time: 'între 1 h 15 și 1 h 30', difficulty: 'ușor', marking: 'triunghi roșu', season: SNOW_FREE,
    blurb: 'Cel mai ușor traseu marcat spre vârf, șerpuind prin pădure. Urcați pe jos și coborâți cu telecabina. Curbele sunt prea mici ca să fie desenate aici.',
    travelNote: TO_START,
  },
  'tampa-gabony': {
    name: 'Peste Tâmpa, în Răcădău',
    start: 'Bastionul Postăvarilor, centrul vechi',
    time: 'între 2 h și 2 h 45', difficulty: 'mediu', marking: 'triunghi galben', season: SNOW_FREE,
    blurb: 'Cel mai frumos drum spre casă din centrul vechi: în sus pe treptele de piatră ale lui Gabony, pe lângă poiană și vârf, apoi în jos pe partea cealaltă, până în cartierul nostru.',
    winter: 'Treptele lui Gabony se trec greu pe zăpadă. Mergeți mai bine pe serpentine.',
    notice: 'Marcajele sunt rare la coborârea spre Răcădău.',
    travelNote: TO_START,
  },
  'tampa-racadau': {
    name: 'Tâmpa dinspre noi',
    start: 'Șaua dintre Tâmpa și Dealul Melcilor, la marginea Răcădăului', end: 'Vârful Tâmpa',
    time: 'aprox. o oră (estimarea noastră)', marking: 'triunghi albastru, apoi poteca din șa', season: SNOW_FREE,
    blurb: 'Urcușul liniștit din Răcădău, fără să traversați orașul: pe la poalele muntelui, sus în Șaua Tâmpei și apoi până la priveliște.',
    travelNote: TO_START,
  },
  'racadau-poiana': {
    name: 'Din Răcădău la Poiana Brașov',
    time: 'între 4 h și 4 h 15', difficulty: 'mediu', marking: 'triunghi albastru', season: SNOW_FREE,
    blurb: 'Din cartier direct în pădure: pe lângă barajul din Răcădău, în sus pe Valea Cetății și Valea cu Apă, până în pajiștile stațiunii. Vă putem lua de acolo.',
    travelNote: TO_START,
  },
  'old-road-walk': {
    name: 'Drumul vechi spre Poiana',
    time: 'între 1 h 30 și 1 h 45', difficulty: 'ușor', marking: 'bandă roșie', season: SNOW_FREE,
    blurb: 'Vechiul drum pavat spre stațiune, închis mașinilor de când a fost construit cel nou, în 1966. Începe la micul defileu calcaros de la Pietrele lui Solomon.',
    travelNote: TO_START,
  },
  'poiana-cabin': {
    name: 'Din Poiana la Cabana Postăvaru',
    start: 'Patinoarul, Poiana Brașov',
    time: 'între 1 h 45 și 2 h', difficulty: 'mediu', marking: 'cruce albastră', season: SNOW_FREE,
    blurb: 'Drumul direct spre cabană, pe sub stâncile de la Prăpastia Lupului și în sus pe un vâlcel împădurit. Sus vă așteaptă o ciorbă.',
    winter: 'Ninsorile abundente pot face probleme pe acest traseu, iar el traversează pârtii de schi.',
    travelNote: TO_START,
  },
  'poiana-peak': {
    name: 'Din Poiana pe Vârful Postăvaru',
    start: 'Centrul Poienii Brașov', end: 'Vârful Postăvaru, 1.799 m',
    time: 'între 2 h 15 și 3 h 15', difficulty: 'mediu', marking: 'cruce roșie', season: SNOW_FREE,
    blurb: 'Pe Drumul Roșu, cel larg, prin poiana Cristianul Mare și pe la cabană, cu o potecă cu balustradă spre vârf, la final.',
    travelNote: TO_START,
  },
  'seven-ladders-cabin': {
    name: 'Prin Șapte Scări la Piatra Mare',
    start: 'Dâmbul Morii, pe DN1',
    time: 'între 2 h 30 și 3 h 30', difficulty: 'mediu, pentru drumeți cu condiție fizică bună', marking: 'bandă galbenă', season: SNOW_FREE,
    blurb: 'Prin canion, pe scările lui metalice, apoi o urcare abruptă prin pădure până la cabană. Canionul are sens unic, doar la urcare, și o mică taxă de intrare.',
    winter: 'Canionul este semnalat ca inaccesibil iarna: scările de oțel sunt acoperite de gheață.',
    travelNote: TO_START,
  },
  'piatra-mare-peak': {
    name: 'Piatra Mare pe Drumul Familiar',
    start: 'Dâmbul Morii, pe DN1', end: 'Vârful Piatra Mare, 1.843 m',
    time: 'între 3 h 30 și 4 h 30', difficulty: 'mediu', marking: 'bandă roșie', season: SNOW_FREE,
    blurb: 'Traseul lung și constant, pe lângă cabană, până pe platoul deschis. Mulți drumeți urcă prin canion și coboară pe aici.',
    winter: 'Doar pentru drumeți bine antrenați, cu echipament de iarnă: zăpadă mare și ceață pe platou.',
    travelNote: TO_START,
  },
  'gorge-curmatura': {
    name: 'Din Prăpăstiile Zărneștilor la Curmătura',
    start: 'Capătul de sus al Prăpăstiilor Zărneștilor',
    time: 'între 1 h și 1 h 15', difficulty: 'ușor', marking: 'punct galben', season: SNOW_FREE,
    blurb: 'Urcarea scurtă de la capătul cheilor până la cabană. Cheile în sine, între pereți înalți de calcar, vin înainte și se adaugă la distanță.',
    travelNote: TO_START,
  },
  'zarnesti-loop': {
    name: 'Circuitul Curmătura',
    end: 'Înapoi la punctul de plecare, prin Prăpăstiile Zărneștilor',
    time: 'între 5 și 6 h', difficulty: 'ușor spre mediu', marking: 'bandă galbenă la urcare, bandă albastră la coborâre',
    season: 'Tot anul, cel mai bine din mai până în octombrie',
    blurb: 'În sus prin pădure și pajiști, prânz la cabană, apoi acasă prin Prăpăstiile Zărneștilor. Dacă alegeți o singură zi întreagă în Piatra Craiului, alegeți-o pe aceasta.',
    winter: 'Un ghid local spune că se poate parcurge tot anul. Verificați mai întâi vremea și zăpada.',
    notice: 'Cei 12 km și cele 5 până la 6 h din sursă sunt pentru toată ieșirea, din Zărnești.',
    travelNote: TO_START,
  },
  'rasnov-malaiesti': {
    name: 'Din Râșnov la Cabana Mălăiești',
    time: 'aprox. 6 h 20', difficulty: 'greu', marking: 'bandă albastră', season: SNOW_FREE,
    blurb: 'Un drum lung de apropiere, în sus pe Valea Glăjăriei, spre Bucegi. Cei mai mulți drumeți fac prima parte cu mașina și pornesc de mai sus.',
    winter: 'Recomandarea noastră: nu pe zăpadă. Iarna se emit avertizări de avalanșă pentru Bucegi.',
    travelNote: TO_START,
  },
});

export const bikeTrails = tr(en.bikeTrails, {
  'bike-park': {
    start: 'Sus pe Postăvarul, cu telegondola sau cu telescaunul Ruia',
    difficulty: 'trasee albastre, roșii și negre',
    season: 'Vara. În 2025 s-a deschis pe 21 iunie, iar în 2026 urma să se deschidă la sfârșitul lui iulie',
    blurb: 'Downhill cu urcare pe cablu, deasupra Poienii Brașov: șase trasee, de la aprox. 1,1 km la aproape 6 km, cu diferențe de nivel între 187 și 578 m. Linia desenată aici reprezintă tot parcul, nu un singur traseu.',
    notice: 'În 2025, instalațiile au transportat biciclete doar în weekend. Zilele de funcționare se schimbă în fiecare vară.',
    travelNote: TO_START,
  },
  'old-road-bike': {
    name: 'Drumul vechi, cu bicicleta',
    difficulty: 'ușor', marking: 'bandă roșie', season: DRY,
    blurb: 'Drumul vechi, fără mașini, este urcarea clasică din oraș în stațiune, pe un pavaj tocit, prin pădure. La întoarcere se coboară tot timpul.',
    notice: 'Drum folosit și de pietoni.',
    travelNote: TO_START,
  },
  'racadau-bike': {
    name: 'Traseul Răcădău',
    start: 'Creasta Crucurul, deasupra Văii cu Apă', end: 'Valea Cetății, deasupra Răcădăului',
    time: 'aprox. 33 min la coborâre', difficulty: 'roșu', season: 'Cel mai folosit din iunie până în septembrie',
    blurb: 'Un singletrack cursiv, în jos pe creastă spre valea noastră, cu două-trei porțiuni foarte abrupte. Veniți de pe munte pe bicicletă, până acasă.',
    notice: 'La start nu există instalație de urcare: trebuie să urcați singuri. Pe potecile de pe Tâmpa bicicletele sunt interzise.',
  },
  'timan-bike': {
    start: 'Creasta dintre Poiana și Șchei', end: 'Marginea Șcheilor',
    difficulty: 'roșu', season: 'Cel mai folosit în martie, iulie și septembrie',
    blurb: 'Un traseu de pădure scurt și abrupt, care coboară de pe creastă până la marginea vechiului cartier românesc.',
  },
  'bunloc-bike': {
    name: 'De la Dâmbul Morii la Bunloc',
    start: 'Dâmbul Morii, pe DN1', end: 'Poiana Bunloc',
    time: 'între 1 h 15 și 1 h 30 pe jos', difficulty: 'mediu', marking: 'triunghi albastru', season: DRY,
    blurb: 'Un drum forestier cu serpentine, prin pădure de fag, până într-o poiană deasupra orașului. Atlasul îl indică drept potrivit pentru mountain bike; cabana este la încă aprox. 15 minute.',
    travelNote: TO_START,
  },
});

const RATBV = 'Verificați orarul actual la RATBV.';
const RATBV_STOP = 'Stație RATBV. ' + RATBV;
const PLAY = 'Loc de joacă pentru copii.';
const ROUGHLY = 'Poziția este aproximativă.';
const ALONG = 'Poziția de-a lungul străzii este aproximativă.';

export const neighbourhood = tr(en.neighbourhood, {
  magnolia: { line: 'Centrul comercial al cartierului, pe Strada Crișului, cu un supermarket Carrefour, un food court și un studio de planificare IKEA.' },
  'carrefour-zorilor': { line: 'Supermarket pe Strada Zorilor 4.' },
  'lidl-carpatilor': { line: 'Supermarket pe Strada Carpaților 44, lângă turnurile Alphaville.' },
  'penny-carpatilor': { line: 'Supermarket pe Strada Carpaților 14.' },
  'profi-zmeurei': { line: 'Supermarket la parterul blocului A27, Strada Zmeurei 2.' },
  'profi-tampei': { line: 'Supermarket pe Strada Tâmpei 1, aproape de capătul de sus al pietonalei.' },
  'mega-image-jepilor': { line: 'Supermarket la parterul blocului B46, Strada Jepilor 46.' },
  'racadau-market': { name: 'Târgul producătorilor (în unele sâmbete)', line: 'Un târg volant de producători s-a ținut în parcarea de pe Strada Someșului, vizavi de Magnolia. Datele sunt anunțate de primărie.' },
  'drmax-murgu': { name: 'Farmacia Dr. Max', line: 'Farmacie pe Strada Eftimie Murgu 1, bloc D5.' },
  'catena-jepilor': { name: 'Farmacia Catena', line: 'Farmacie pe Strada Jepilor 2, bloc A8, la marginea pietonalei.' },
  'farmacom-valea-cetatii': { name: 'Farmacia Farmacom 12', line: 'Farmacie pe Bulevardul Valea Cetății 17.' },
  'ursu-fitness': { line: 'Sală de fitness pe Strada Măcieșului 2A.' },
  kinesis: { line: 'Sală de sport cu teren de fotbal acoperit, Strada Vasile Alecsandri 37A.' },
  'korona-sports': { line: 'Club de arte marțiale pentru adulți și copii, Strada Sitarului 27.' },
  'natural-high': { name: 'Sala de escaladă Natural High', line: 'Sală de escaladă și bouldering lângă poarta Metrom, Strada Panselelor. A găzduit campionatul național de bouldering în martie 2026.' },
  'padel-roman': { line: 'Club de padel pe platforma Roman, Strada Panselelor 2: trei terenuri acoperite și două în aer liber.' },
  'sf-constantin-elena': { name: 'Biserica Sfinții Constantin și Elena', line: 'Biserica Sfinții Împărați Constantin și Elena, ortodoxă română, Strada Alexandru Odobescu 10. Sfințită în 2010.' },
  'sf-toma': { name: 'Schitul Sfântul Apostol Toma', line: 'Schit ortodox de stil vechi, Strada Constantin Dobrogeanu-Gherea 75A. O obște mică, întemeiată în anii 1990.' },
  metanoia: { name: 'Biserica Baptistă Metanoia', line: 'Biserică baptistă, Strada Carpaților 53–55.' },
  'parcul-ursu': { line: 'Parcul cel mai apropiat de apartament, cu locuri de joacă și o grădină rotundă.' },
  'parcul-trandafirilor': { line: 'Parcul cu trandafiri de pe Bulevardul Muncii, cu o fântână arteziană și un loc de joacă.' },
  'la-iepure': { name: 'Parcul La Iepure', line: 'Parc de recreere la capătul văii, amenajat cu pumptrack, un traseu de biciclete pentru copii, un loc de joacă și un belvedere.' },
  'playground-maciesului': { name: 'Loc de joacă, Strada Măcieșului', line: PLAY },
  'playground-ursu': { name: 'Loc de joacă, Parcul Ursu', line: PLAY },
  'playground-tampei': { name: 'Loc de joacă, Strada Tâmpei', line: PLAY },
  'playground-valea-cetatii': { name: 'Loc de joacă, Strada Jepilor', line: PLAY },
  'playground-trandafirilor': { name: 'Loc de joacă, Strada Someșului', line: PLAY },
  'playground-mierlei': { name: 'Loc de joacă, Strada Mierlei', line: PLAY },
  'scoala-25': { line: 'Școală primară și gimnazială, Valea Cetății 24.' },
  'liceul-arte': { name: 'Liceul de arte Hans Mattis-Teutsch', line: 'Liceul Vocațional de Arte Plastice Hans Mattis-Teutsch, Bulevardul Valea Cetății 8. Stația de autobuz din fața lui este cea mai apropiată de apartament.' },
  'scoala-4': { name: 'Clădirea Școlii nr. 4', line: 'Clădire școlară între Strada Jepilor și Strada Vasile Alecsandri; harta o trece ca parte a liceului de arte.' },
  martinica: { line: 'Grădiniță, Strada Jepilor 16.' },
  'stop-teutsch': { line: 'Stația cea mai apropiată de apartament. Troleibuzul 31 merge la Livada Poștei, lângă centrul vechi; aici opresc și liniile 3, 10 și 32. ' + RATBV },
  'stop-teutsch-2': { name: 'Liceul Hans Mattis Teutsch (spre capăt)', line: 'Liniile 3, 10, 31 și 32 sunt trecute la această pereche de stații; nu este confirmat pe care parte a străzii se oprește în fiecare direcție. ' + RATBV },
  'stop-scoala-4': { line: 'Troleibuzul 33, Valea Cetății – Roman. ' + RATBV },
  'stop-muncii': { line: 'Troleibuzul 33 este trecut aici; pe bulevard trec și alte linii. ' + RATBV },
  'stop-scoala-25': { line: RATBV_STOP },
  'stop-fragilor': { line: RATBV_STOP },
  'stop-terminus': { line: 'Capătul de linie. Troleibuzele 3, 10, 31 și 33 și autobuzul 32 sunt trecute cu plecare din Valea Cetății. ' + RATBV },
  'stop-biserica': { line: RATBV_STOP },
  'stop-carpatilor': { line: RATBV_STOP },
  'stop-vulturului': { line: RATBV_STOP },
  'trail-gherea': { name: 'Început de traseu: Tâmpa și Poiana Brașov', line: 'Potecile urcă pe Tâmpa din șaua de la marginea cartierului, de lângă Strada Dobrogeanu Gherea. Urmați marcajele; reperul este pus manual.' },
  'trail-iepure': { name: 'Potecile de pădure de după La Iepure', line: 'Drumul de pe vale se termină aici, în pădure; potecile continuă pe sub versantul de sud al Tâmpei.' },
  'cross-ilie-birt': { name: 'Troița căpitanului Ilie Birt', line: 'Troița căpitanului Ilie Birt, ridicată în 1738 în Piața Prundului, astăzi Piața Unirii.' },
  'cross-tocile': { name: 'Troița lui Ilie Birt din Tocile', line: 'Troița lui Ilie Birt din Tocile, la o răscruce de străzi lângă Pe Tocile. ' + ROUGHLY },
  'cross-musicoiu': { name: 'Crucea Mușicoiului', line: 'Crucea Mușicoiului, din 1671, într-o capelă mică la capătul Străzii Curcanilor. ' + ROUGHLY },
  'cross-curcanilor': { name: 'Crucea de pe Strada Curcanilor', line: 'Crucea de pe Curcanilor, lângă numărul 29. ' + ALONG },
  'cross-grui': { name: 'Crucea din Grui', line: 'Crucea din Grui, numită și Crucea de la Știm, datată 1781, lângă Strada Coastei. ' + ROUGHLY },
  'cross-dupa-gradini': { name: '„La ăle două cruci”', line: '„La ăle două cruci”, deși s-a păstrat una singură, pe Strada După Grădini. ' + ROUGHLY },
  'cross-mosoiu': { name: 'Crucea de pe Strada General Traian Moșoiu', line: 'Crucea de pe Cacova, lângă numărul 22. ' + ALONG },
  'cross-pajistei': { name: 'Crucea de pe Strada Pajiștei', line: 'Crucea de pe Pajiștei, lângă numărul 61. ' + ALONG },
  'cross-rosiori': { name: 'Troița Junilor Roșiori', line: 'Troița Junilor Roșiori, din 1909, într-o poiană de lângă drumul spre Poiana Brașov, numită La Pietriș.' },
  'cross-shrine-map': { name: 'Troiță în Șchei', line: 'O troiță mică, trecută pe hartă ca „Troițe”. Istoria ei nu este confirmată.' },
});

// Block level only, as in the English file.
export const homeBlock = lay(en.homeBlock, {
  entrance: 'spre pietonală',
  text: 'Blocul A17, confirmat de gazdă. Intrarea este spre pietonală și Parcul Ursu.',
});

export const seasons = tr(en.seasons, {
  winter: {
    title: 'Iarna', months: 'decembrie – februarie',
    weather: 'Frig, cu zăpadă în multe zile. În ianuarie, după-amiezile ajung la aprox. 1 °C, iar nopțile coboară pe la −7 °C.',
    high: 'aprox. 1 până la 3 °C', low: 'în jur de −7 °C în ianuarie',
  },
  spring: {
    title: 'Primăvara', months: 'martie – mai',
    weather: 'Se încălzește repede, de la aprox. 8 °C într-o după-amiază de martie la 19 °C în mai. Pe crestele înalte zăpada ține mai mult.',
    high: 'aprox. 8 până la 19 °C',
  },
  summer: {
    title: 'Vara', months: 'iunie – august',
    weather: 'Zile calde, cu aprox. 22 până la 25 °C, și nopți răcoroase: în august coboară pe la 13 °C.',
    high: 'aprox. 22 până la 25 °C', low: 'în jur de 13 °C în august',
  },
  autumn: {
    title: 'Toamna', months: 'septembrie – noiembrie',
    weather: 'Zile blânde de septembrie, cu aproape 20 °C, aprox. 14 °C în octombrie și 8 °C în noiembrie.',
    high: 'aprox. 8 până la 20 °C',
  },
});

const NOTES = {
  carpenului: 'Strada Carpenului (cod poștal 500256) se află în Răcădău, oficial Valea Cetății, un cartier de locuințe din anii 1980, într-o vale de la poalele estice ale Tâmpei. Centrul vechi este de cealaltă parte a muntelui, la mai puțin de 2 km în linie dreaptă. Reperul marchează strada; poziția exactă a numărului 11 nu a fost verificată.',
  pietonala: 'Pietonala este strada pietonală din Răcădău. Un document de urbanism al orașului descrie cartierul drept unul modernist, de la sfârșitul anilor 1980, dă suprafața pietonală de 25.011 m² și numește Strada Carpenului drept limita ei de vest. Locul este verificat; faptul că proprietarul se referă la această stradă, și nu la alta, este interpretarea noastră și are nevoie de confirmarea lui.',
  tampaBikes: 'Agenția care administrează rezervația Tâmpa a interzis bicicletele pe potecile ei, așa că niciun traseu de bicicletă nu este desenat peste Tâmpa. Informația este veche de câțiva ani; întrebați din nou înainte de sezon.',
  tampaCableCar: 'Redeschisă pe 19 octombrie 2025, după modernizare. Închisă uneori din cauza vântului și pentru revizia anuală.',
  rasnov: 'Nu vindeți o vizită în interiorul Cetății Râșnov: restaurarea a fost scoasă la licitație în aprilie 2026, iar o redeschidere în etape este planificată din 2028.',
  market: 'Datele indicate sunt doar pentru iarna 2026/27. Următoarea ediție trebuie verificată.',
  relief: 'Relieful hărții folosește date publice de altitudine (Terrain Tiles pe AWS). Înălțimile sunt exagerate, iar clădirile, copacii, pârtiile și instalațiile pe cablu sunt ilustrative.',
};
export const notes = Object.fromEntries(Object.entries(en.notes).map(([key, note]) => [key, { ...note, text: NOTES[key] ?? note.text }]));

const DRIVE = 'Estimarea noastră, fără trafic: lungimea desenată, la o medie de 30 km/h.';
const HOME = 'Carpenului 11';
const LIVADA = 'Livada Poștei, centrul vechi';
const TIMETABLE = 'Verificați orarul actual la RATBV înainte de a pleca la drum.';

export const access = tr(en.access, {
  'arr-way-in': {
    name: 'Intrarea în Răcădău',
    blurb: 'Din Calea București intrați pe Strada Carpaților, apoi pe Bulevardul Muncii, apoi pe Bulevardul Valea Cetății. Strada Carpenului se desprinde din acest bulevard.',
    notes: [
      'Calea București este drumul principal din partea de est a orașului. Strada Carpaților o întâlnește la ambele capete: direct, lângă centru, și prin Strada Poienelor, pentru cei care vin dinspre București.',
      'Din centrul vechi există un drum mai scurt, pe Strada Nicolae Bălcescu și Strada Dobrogeanu Gherea, pe după capătul Tâmpei.',
    ],
  },
  'arr-station': {
    name: 'De la gara din Brașov', dest: 'de la gară', to: HOME, minutesNote: DRIVE,
    blurb: 'Bulevardul Victoriei, Bulevardul Kogălniceanu și 15 Noiembrie până în Calea București, apoi Strada Carpaților, Bulevardul Muncii și Bulevardul Valea Cetății.',
  },
  'arr-airport': {
    name: 'De la Aeroportul Brașov-Ghimbav', dest: 'de la aeroport',
    from: 'Aeroportul Internațional Brașov-Ghimbav', to: HOME, minutesNote: DRIVE,
    blurb: 'Pe lângă Ghimbav până la marginea de vest a orașului, pe Bulevardul Griviței, apoi pe Calea București și Strada Carpaților, în Răcădău.',
    notes: [
      'Acesta este drumul care ocolește centrul vechi. Cel care trece prin el, pe Strada Lungă și Bulevardul Eroilor, este cu aprox. 1 km mai scurt.',
      'Autobuzul A1 leagă aeroportul de Livada Poștei și de gară (așa era trecut în aprilie 2026). De acolo schimbați pentru Răcădău.',
    ],
  },
  'arr-bucharest': {
    name: 'Dinspre București și Otopeni', dest: 'dinspre București',
    from: 'București, pe DN1', to: HOME,
    blurb: 'DN1 urcă pe Valea Prahovei prin Sinaia, Bușteni și Predeal și intră în oraș sub numele de Calea București. Ieșiți pe Strada Poienelor pentru Strada Carpaților și Răcădău.',
    notes: [
      'Partea desenată începe la Sinaia. De la aeroportul Otopeni, tot drumul are aprox. 165 km.',
      'Calculați aprox. 2 h 30 de la Otopeni în trafic liber și mai mult în weekend, când drumul de pe vale se aglomerează.',
    ],
  },
  'bus-31': {
    name: 'Troleibuzul 31', dest: 'troleibuzul 31', from: LIVADA,
    blurb: 'Linia dintre centrul vechi și Răcădău. Coborâți la Liceul Hans Mattis Teutsch, stația cea mai apropiată de apartament.',
    notes: [
      'Este trecută ca circulând prin Centrul Civic. Străzile desenate sunt cele principale care îi leagă stațiile; traseul exact prin centru este interpretarea noastră, iar la întoarcere poate merge pe alte străzi.',
      'Și liniile 3 (Stadionul Tineretului), 10 (Triaj) și 33 (Roman) au capătul în Valea Cetății. Linia 33 nu are trecută stația de lângă apartament; Muncii este cea mai apropiată stație trecută.',
    ],
    check: TIMETABLE, asOf: 'Liniile, așa cum erau trecute în decembrie 2026',
  },
  'bus-32': {
    name: 'Autobuzul 32', dest: 'autobuzul 32', from: 'Gara',
    blurb: 'Linia trecută ca legând gara de Răcădău, prin stația Hidro A. Coborâți la Liceul Hans Mattis Teutsch.',
    notes: [
      'Sursele nu se potrivesc în privința celuilalt capăt: Coresi într-o listă, 13 Decembrie în alta, din decembrie 2026. Confirmați la gară că oprește acolo.',
      'Străzile desenate sunt cele principale dintre stațiile numite. Traseul exact este interpretarea noastră.',
    ],
    check: TIMETABLE, asOf: 'Traseul pe la gară, dintr-o listă fără dată; linia în sine, așa cum era trecută pe 16 decembrie 2026',
  },
  'reg-poiana': {
    name: 'Drumul spre Poiana Brașov', dest: 'spre Poiana Brașov', from: LIVADA,
    blurb: 'DN1E urcă din centrul vechi, prin pădure, până în stațiunea de schi.',
    serves: ['Cabana Postăvaru: cu mașina până în Poiana Brașov, apoi pe jos sau cu instalația pe cablu.'],
  },
  'reg-bran': {
    name: 'Drumul spre Râșnov și Bran', dest: 'spre Râșnov și Bran', from: LIVADA,
    blurb: 'DN73 iese din oraș prin vest, trece prin Cristian și Râșnov și continuă până la Castelul Bran.',
    serves: ['Cabana Mălăiești: cu mașina până la Râșnov, de unde începe traseul marcat.'],
  },
  'reg-poiana-rasnov': {
    name: 'Din Poiana Brașov la Râșnov', dest: 'din Poiana la Râșnov',
    blurb: 'DN1E continuă din stațiune în jos, spre Râșnov, așa că Poiana, Râșnovul și Branul se pot lega într-un singur tur.',
  },
  'reg-zarnesti': {
    name: 'Drumul spre Zărnești', dest: 'spre Zărnești și Piatra Craiului',
    blurb: 'Din Râșnov, DN73A traversează depresiunea până la Zărnești, orașul de sub Piatra Craiului. Linia se termină lângă izvorul de unde încep drumețiile spre Prăpăstiile Zărneștilor.',
    notes: ['Continuă drumul de la Brașov la Râșnov.'],
    serves: ['Cabana Curmătura: din Zărnești, pe jos, prin Prăpăstiile Zărneștilor.'],
  },
  'reg-sinaia': {
    name: 'Drumul spre Predeal și Sinaia', dest: 'spre Predeal și Sinaia', from: HOME,
    blurb: 'Pe Strada Carpaților până în Calea București, apoi pe DN1 spre sud, pe lângă Dâmbul Morii, peste pas la Predeal și în jos prin Bușteni.',
    notes: ['Este același drum pe care sosesc oaspeții dinspre București.'],
    serves: ['Cabana Piatra Mare: traseul începe la Dâmbul Morii, pe acest drum.', 'Cabana Bunloc: tot de la Dâmbul Morii.'],
  },
  'reg-gura-diham': {
    name: 'Din Bușteni la Gura Diham', dest: 'spre Gura Diham', from: 'Bușteni, pe DN1',
    blurb: 'Un drum lateral din Bușteni, în pădurea de sub peretele Bucegilor. La capătul lui încep trasee marcate.',
    notes: ['Se desprinde din drumul spre Sinaia.'],
    serves: [
      'Cabana Diham: de la capătul acestui drum, pe jos, cu marcaj triunghi albastru într-un ghid din 2011.',
      'Cabana Omu: pe aici trece un traseu cu bandă roșie din Bușteni, 14,6 km și între 7 h 30 și 8 h la urcare. Nu iarna.',
    ],
  },
});

export const arriving = tr(en.arriving, {
  'arr-airport': { label: 'Aeroportul Brașov', text: 'aprox. 13 km, aprox. 25 min cu mașina' },
  'arr-station': { label: 'Gara', text: 'aprox. 4 km, aprox. 10 min cu mașina' },
  'bus-31': { label: 'Cu transportul public', text: 'troleibuzul 31 din centrul vechi' },
  'arr-bucharest': { label: 'Dinspre București', text: 'DN1 prin Predeal, apoi Calea București' },
});
