// Romanian twin of strings.js. Same keys, always; what each one is for is noted there.

const NAMES = {
  living: 'Living', kitchen: 'Bucătărie', niche: 'Nișa de gătit', wc: 'Toaletă de serviciu', bed1: 'Primul dormitor', bed2: 'Al doilea dormitor',
  bath: 'Baie', hall: 'Hol', entry: 'Intrare', balcony: 'Balcon închis',
};

export const S = {
  note: 'Previzualizare de design. Mobilierul și priveliștea sunt ilustrative.',

  roomName: (id, name) => NAMES[id] || name,
  // Shorter names for the bedrooms: they are written inside the rooms of the drawn plan.
  planRooms: {
    living: 'Living', kitchen: 'Bucătărie', niche: 'Nișa de luat masa', wc: 'Toaletă de serviciu', bed1: 'Dormitor 1', bed2: 'Dormitor 2',
    bath: 'Baie', hall: 'Hol', entry: 'Intrare', balcony: 'Balcon',
  },
  roomLines: {
    living: 'Cea mai mare cameră, cu ușă proprie spre balcon și spre dealurile de dincolo.',
    kitchen: 'Aici se gătește, cu balconul la un pas.',
    niche: 'O nișă mică, deschisă direct spre bucătărie.',
    wc: 'O toaletă separată pentru oaspeți, aproape de ușa de la intrare.',
    bed1: 'Un dormitor orientat spre vest, unde intră ultima lumină a zilei.',
    bed2: 'Dormitorul mai mare, la capătul holului, lângă baie.',
    bath: 'Baia principală, lângă al doilea dormitor.',
    hall: 'Holul leagă cele două dormitoare și baia.',
    entry: 'Aici ajungeți, cu toate camerele la câțiva pași.',
    balcony: 'Comun pentru living și bucătărie, întors spre dealuri.',
  },

  area: (n) => `${n} m²`,
  metric: (n) => `${n} m`,
  imperial: (feet, inches) => `${feet} ft ${inches} in`,

  canvasLabel: 'Model tridimensional al apartamentului. Folosiți săgețile ca să priviți în jur sau alegeți o cameră din listă.',
  regionLabel: 'Apartamentul în 3D',
  loading: 'Pregătim camerele', opening: 'Deschidem ușa',
  posterRooms: ['Living', 'Bucătărie', 'Primul dormitor', 'Al doilea dormitor', 'Balcon'],
  stepInside: 'Pășiți înăuntru', seeFromAbove: 'Vedeți de sus',
  noWebGL: 'Browserul acesta nu poate afișa modelul 3D, așa că iată planul apartamentului.',
  loadFailed: 'Modelul 3D nu s-a deschis, așa că iată planul apartamentului.',
  tryAgain: 'Încercați din nou',
  sendRequest: 'Trimiteți o cerere',

  rooms: 'Camere', day: 'Zi', evening: 'Seară', timeOfDay: 'Momentul zilei', measure: 'Măsurați', help: 'Ajutor',
  fullscreen: 'Ecran complet', leaveFullscreen: 'Ieșiți din ecranul complet', zoom: 'Zoom', zoomIn: 'Apropiați', zoomOut: 'Depărtați',
  fromAbove: 'De sus', walk: 'Plimbare', guidedTour: 'Tur ghidat', waysToLook: 'Moduri de a privi în jur', plan: 'Plan',
  pause: 'Pauză', play: 'Porniți', pauseOrPlay: 'Pauză sau pornire', previousStop: 'Oprirea anterioară', previous: 'Înapoi', nextStop: 'Oprirea următoare', next: 'Înainte', leaveTour: 'Ieșiți din tur',
  clear: 'Ștergeți', done: 'Gata', detail: 'Detaliu', close: 'Închideți', closeHelp: 'Închideți ajutorul',
  spotLabel: (title, room) => `${title}, ${room}`,

  aboveTouch: 'Glisați ca să rotiți. Atingeți o cameră ca să intrați.', aboveMouse: 'Trageți ca să rotiți. Dați clic pe o cameră ca să intrați.',
  insideTouch: 'Trageți ca să priviți în jur. Atingeți podeaua ca să mergeți.', insideMouse: 'Trageți ca să priviți în jur. Dați clic pe podea ca să mergeți.',
  measureTouch: 'Atingeți două puncte ca să măsurați distanța dintre ele.', measureMouse: 'Dați clic pe două puncte ca să măsurați distanța dintre ele.',
  measureSecond: 'Acum al doilea punct.', measureMissed: 'Acolo nu e nimic de măsurat. Alegeți un perete, podeaua sau o piesă de mobilier.',

  helpTitle: 'Cum priviți în jur',
  helpTouch: [['Glisați lateral', 'Rotiți modelul sau priviți în jurul camerei'], ['Apropiați degetele', 'Zoom, în vederea de sus'], ['Atingeți o cameră', 'Intrați în ea'], ['Atingeți podeaua', 'Mergeți acolo'], ['Puncte de alamă', 'Citiți despre un detaliu']],
  helpMouse: [['Trageți', 'Rotiți modelul sau priviți în jurul camerei'], ['Clic pe o cameră', 'Intrați în ea'], ['Clic pe podea', 'Mergeți acolo'], ['W A S D', 'Mergeți; țineți apăsat Shift ca să grăbiți pasul'], ['Săgeți', 'Mergeți și vă întoarceți'], ['Ctrl sau ⌘ + derulare', 'Zoom, în vederea de sus'], ['Esc', 'Înapoi la vederea de sus'], ['Puncte de alamă', 'Citiți despre un detaliu']],

  spots: {
    'entry-bench': { title: 'Un loc unde să vă așezați și să vă descălțați', body: 'O banchetă de piele lângă un perete de nuc, cu cuiere de alamă la înălțimea umerilor. Aici rămân paltoanele după o zi în zăpadă.' },
    'wardrobe-wall': { title: 'Perete de dulapuri', body: 'Uși de stejar pe toată înălțimea holului, ca gecile de schi și valizele să nu ajungă în dormitoare.' },
    'hall-mirror': { title: 'O ultimă privire înainte de cină', body: 'O oglindă, o consolă îngustă din piatră verde și o lampă mică, la capătul liniștit al holului.' },
    'sofa': { title: 'O canapea lungă și adâncă', body: 'Joasă, moale și lată, cu perne în verde-mușchi și ruginiu. E așezată spre peretele media, cu ușa balconului chiar alături.' },
    'media-wall': { title: 'Perete media cu lamele de nuc', body: 'Un ecran pe fundal de lamele de nuc, deasupra unei console lungi din piatră verde.' },
    'dining-table': { title: 'Masă rotundă pentru patru', body: 'Blat de piatră deschisă la culoare pe picior de alamă, patru scaune tapițate și o lustră de alamă deasupra.' },
    'reading-corner': { title: 'Fotoliul de la fereastră', body: 'Un fotoliu ruginiu pe bază rotundă, așezat lângă geam și întors spre cameră.' },
    'olive-tree': { title: 'Puțin verde în plină iarnă', body: 'Un copăcel într-un ghiveci de piatră, între masă și peretele media.' },
    'balcony-view': { title: 'Un balcon închis, cu fața spre dealuri', body: 'E vitrat pe toată lungimea, așa că puteți sta aici și iarna. Dealurile de aici sunt o ilustrație; cele adevărate arată mai bine.' },
    'balcony-lounge': { title: 'Cafea, cu zăpada de partea cealaltă', body: 'O banchetă cu perne, două scaune și o măsuță de piatră, înșirate de-a lungul geamului.' },
    'breakfast-bar': { title: 'Bar pentru micul dejun', body: 'Două scaune înalte de piele la un blat de piatră deschisă la culoare, la un pas de ușa balconului.' },
    'kitchen-run': { title: 'Blat de piatră', body: 'Chiuveta și o porțiune lungă de piatră deschisă la culoare, cu sertare de nuc dedesubt și dulapuri de stejar deasupra.' },
    'tall-units': { title: 'Totul în spatele ușilor înalte', body: 'Corpuri pe toată înălțimea, din stejar și negru, vizavi de chiuvetă, ca blatul să rămână liber.' },
    'cooking-niche': { title: 'Plita are nișa ei', body: 'Piatră cu vine de la blat în sus și o hotă de alamă deasupra, retrase la un pas de bucătărie.' },
    'guest-wc': { title: 'Toaletă de serviciu în piatră verde', body: 'O încăpere separată lângă ușa de la intrare, cu lavoar propriu și o oglindă înaltă.' },
    'bed-one': { title: 'Pat pe fundal verde închis', body: 'Tăblie tapițată, câte o lampă de fiecare parte și o fereastră pe latura dinspre dealuri a clădirii.' },
    'wardrobe-one': { title: 'Loc de despachetat', body: 'Un dulap de stejar lângă ușă.' },
    'bed-two': { title: 'Pat pe fundal de lut cald', body: 'O tăblie verde pe un perete de culoarea lutului, cu lămpi de ambele părți și fereastra în stânga când stați întinși.' },
    'bed-bench': { title: 'O banchetă la capătul patului', body: 'Pentru bagajul pe care încă îl faceți și cartea pe care voiați s-o citiți.' },
    'shower': { title: 'Duș walk-in', body: 'Pereți de piatră cu vine, baterii de alamă și un singur panou de sticlă, fără ușă de ocolit.' },
    'vanity': { title: 'Două lavoare, unul lângă altul', body: 'Pe piatră verde, deasupra unor sertare de nuc, cu o oglindă rotundă luminată și una mai mare alături.' },
  },

  spotsStandin: {
    'entry-bench': { title: 'Un loc unde să vă așezați și să vă descălțați', body: 'O banchetă de stejar cu cuiere de alamă deasupra și loc pentru ghete dedesubt. Aici rămân paltoanele după o zi în zăpadă.' },
    'wardrobe-wall': { title: 'Perete de dulapuri', body: 'Uși de stejar pe toată înălțimea holului, ca gecile de schi și valizele să nu ajungă în dormitoare.' },
    'hall-mirror': { title: 'O ultimă privire înainte de cină', body: 'O oglindă rotundă, o consolă îngustă și o lampă caldă, la capătul liniștit al holului.' },
    'sofa': { title: 'Canapea adâncă din lână', body: 'Joasă, moale și lată, cu perne în verde-mușchi și ruginiu. E așezată spre peretele media, cu ușa balconului chiar alături.' },
    'media-wall': { title: 'Perete media cu lamele de stejar', body: 'Un ecran încastrat în lamele de stejar, deasupra unei console suspendate, luminată discret de dedesubt seara.' },
    'reading-corner': { title: 'Colț de citit', body: 'Un fotoliu, o lampă și rafturi la îndemână, departe de ecran.' },
    'balcony-door': { title: 'Direct pe balcon', body: 'Livingul se deschide direct spre balcon, pe care îl împarte cu bucătăria.' },
    'balcony-view': { title: 'Balcon cu fața spre dealuri', body: 'Se întinde de-a lungul livingului și al bucătăriei, pe latura de vest. Dealurile de aici sunt o ilustrație; cele adevărate arată mai bine.' },
    'balcony-chairs': { title: 'Două scaune și câte o pătură', body: 'O măsuță între ele, cât pentru cafeaua de dimineață sau un pahar la asfințit.' },
    'kitchen-run': { title: 'Blat de piatră închisă la culoare', body: 'Plită, chiuvetă și lumină pe o singură linie curată, cu dulapuri verzi dedesubt și stejar deasupra.' },
    'ovens': { title: 'Cuptoare încorporate', body: 'Două cuptoare la nivelul ochilor, lângă un frigider pe toată înălțimea, toate în spatele stejarului.' },
    'coffee-corner': { title: 'Colțul de cafea', body: 'Aparat, cești și rafturi pe blatul lor, ca micul dejun să nu încurce niciodată gătitul.' },
    'dining-niche': { title: 'Nișa de luat masa', body: 'O banchetă tapițată retrasă în propria nișă, o masă de stejar pentru patru și o lustră de alamă deasupra.' },
    'queen-bed': { title: 'Pat queen-size', body: 'Tăblie de in, câte o lampă de fiecare parte și o fereastră pe latura cu balconul a clădirii.' },
    'king-bed': { title: 'Pat king-size, cu fața la fereastră', body: 'Patul e întors spre lumină, așa că primul lucru pe care îl vedeți este afară.' },
    'desk': { title: 'Un birou la fereastră', body: 'Un colț liniștit pentru singurul mesaj care nu poate aștepta.' },
    'shower': { title: 'Duș walk-in', body: 'Duș tip ploaie, piatră sub tălpi și un singur panou de sticlă, fără ușă de ocolit.' },
    'vanity': { title: 'Lavoar cu blat de piatră', body: 'Sertare de stejar, blat de piatră și o oglindă cu lumină caldă de ambele părți.' },
  },
};
