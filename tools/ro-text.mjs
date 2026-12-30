// The Romanian text of index.html, used by tools/build-pages.mjs.
//
// Each pair is [English, Romanian]. The English side must stand in index.html
// exactly as written here, between a > and a < (so inline tags are part of it)
// or, for `attributes`, inside quotes. The build stops when a pair no longer
// matches, and when index.html holds English text that no pair covers: change
// the English and it tells you which line to change here.
// Voice: friendly plural ("voi"), short sentences, no word-for-word copies.

export const text = [
  // Bar, menu, footer
  ['Skip to content', 'Mergeți la conținut'],
  ['Day', 'Zi'],
  ['Evening', 'Seară'],
  ['Send a request', 'Trimiteți o cerere'],
  ['Request', 'Cerere'],
  ['Menu', 'Meniu'],
  ['How it works', 'Cum funcționează'],
  ['About this project', 'Despre proiect'],
  ['Privacy', 'Confidențialitate'],
  ['Cookies', 'Cookie-uri'],
  ['Credits', 'Surse și licențe'],
  ['A personal pilot project. The apartment is not yet renovated, registered or bookable. Nothing here is a real offer, and there are no prices. Pictures and 3D are design previews; furniture and view are illustrative.',
    'Proiect-pilot personal. Apartamentul nu este încă renovat, înregistrat sau disponibil pentru rezervări. Nimic de aici nu este o ofertă reală și nu există prețuri. Imaginile și modelele 3D sunt previzualizări ale proiectului; mobilierul și priveliștea sunt ilustrative.'],

  // Start
  ['A pilot project', 'Un proiect-pilot'],
  ['This is a personal project in the making. The apartment is not yet renovated, registered or bookable. Nothing on this site is a real offer, and there are no prices. Pictures and 3D are design previews. <a href="imprint.html">About this project</a>',
    'Acesta este un proiect personal, în lucru. Apartamentul nu este încă renovat, înregistrat sau disponibil pentru rezervări. Nimic de pe acest site nu este o ofertă reală și nu există prețuri. Imaginile și modelele 3D sunt previzualizări ale proiectului. <a href="imprint.html">Despre proiect</a>'],
  ['The old town, the mountains and what is on, in one guide. And a first home, in the making.',
    'Centrul vechi, munții și evenimentele, într-un singur ghid. Și o primă locuință, în lucru.'],
  ['Explore the city', 'Descoperiți orașul'],
  ['Step inside the first home', 'Intrați în prima locuință'],
  ['The lamps are on.<br><em>Come in.</em>', 'Lămpile sunt aprinse.<br><em>Poftiți înăuntru.</em>'],
  ['A guide to Brașov and the mountains around it, made so you can do everything on <em>your own</em>.',
    'Un ghid al Brașovului și al munților din jur, făcut ca să puteți descoperi totul pe <em>cont propriu</em>.'],
  ['When you would rather have help, ask. A person reads every request and tells you plainly whether it can be done.',
    'Când preferați o mână de ajutor, întrebați. Fiecare cerere e citită de un om, care vă spune deschis dacă se poate.'],
  ['Three doors, all <em>open</em>', 'Trei uși, toate <em>deschise</em>'],
  ['Stays', 'Cazare'],
  ['A home in the making. Walk through its design in 3D, room by room.', 'O locuință în lucru. Plimbați-vă prin proiectul ei în 3D, cameră cu cameră.'],
  ['First home: Carpenului 11', 'Prima locuință: Carpenului 11'],
  ['The City', 'Orașul'],
  ['The mountains and the old town on a 3D map, and how to enjoy both.', 'Munții și centrul vechi pe o hartă 3D și cum să vă bucurați de amândouă.'],
  ['Here all year', 'Aici, tot anul'],
  ['What’s On', 'Evenimente'],
  ['A few dates worth planning a journey around, each with its official page.', 'Câteva date care merită un drum, fiecare cu pagina ei oficială.'],
  ['Concerts, festivals, races', 'Concerte, festivaluri, competiții'],

  // Stays
  ['One home to begin with, still on the drawing board. You can walk through the design, but you cannot book it yet.',
    'O singură locuință pentru început, aflată încă pe planșetă. Vă puteți plimba prin proiect, dar nu o puteți rezerva deocamdată.'],
  ['More homes will <em>join</em>', 'Vor urma și <em>altele</em>'],
  ['The next address appears here when it is ready to visit.', 'Următoarea adresă apare aici când va fi gata de vizitat.'],
  ['Walk through it <em>now</em>', 'Plimbați-vă prin ea <em>acum</em>'],
  ['Open the doors, cross the hall, stand on the balcony.', 'Deschideți ușile, traversați holul, ieșiți pe balcon.'],
  ['Living room', 'Living'],
  ['Kitchen', 'Bucătărie'],
  ['Bedroom one', 'Primul dormitor'],
  ['Bedroom two', 'Al doilea dormitor'],
  ['Bathroom', 'Baie'],
  ['Hall', 'Hol'],
  ['Entrance', 'Intrare'],
  ['Balcony', 'Balcon'],
  ['The plan of the apartment. The 3D walkthrough opens here.', 'Planul apartamentului. Turul 3D se deschide aici.'],
  ['Interior', 'Suprafață interioară'],
  ['approximate, from the plan', 'aproximativ, după plan'],
  ['Rooms facing the hills', 'Camere spre dealuri'],
  ['both bedrooms, the living room and the kitchen', 'ambele dormitoare, livingul și bucătăria'],
  ['Bedrooms', 'Dormitoare'],
  ['about 10 and 12 m²', 'aproximativ 10 și 12 m²'],
  ['Winter balcony', 'Balcon închis'],
  ['6.7 m²', '6,7 m²'],
  ['glazed, with a door from two rooms', 'cu geam, cu uși din două camere'],
  ['plus a separate guest WC', 'plus o toaletă de serviciu separată'],
  ['Room by room', 'Cameră cu cameră'],
  ['Each frame is held for the film or photograph that will fill it after the renovation.', 'Fiecare cadru așteaptă filmul sau fotografia care îl va umple după renovare.'],
  ['Film in production', 'Film în lucru'],
  ['One evening at Carpenului 11, from the first lamp to the last. It will be shot here when the renovation is finished.',
    'O seară la Carpenului 11, de la prima lampă aprinsă până la ultima. Îl vom filma aici când se termină renovarea.'],

  // The City
  ['What is here on any day you come: a walled town, the forest above it and the ways into both.',
    'Ce găsiți aici în orice zi ați veni: un oraș între ziduri, pădurea de deasupra lui și drumurile către amândouă.'],
  ['The city stops where the <em>forest</em> starts', 'Orașul se oprește unde începe <em>pădurea</em>'],
  ['Tâmpa, a wooded mountain, rises straight out of Brașov. The medieval town lies on one side of it. Carpenului&nbsp;11 is on the other, in a green residential valley.',
    'Tâmpa, un munte împădurit, se ridică chiar din mijlocul Brașovului. De o parte se află orașul medieval. De cealaltă, într-o vale verde și locuită, e Carpenului&nbsp;11.'],
  ['The 3D map of Brașov opens here.', 'Harta 3D a Brașovului se deschide aici.'],
  ['What would you like to <em>do</em>?', 'Ce ați vrea să <em>faceți</em>?'],
  ['Each of these you can do yourself, and here is how. If you would rather ask us to arrange something, add it to a request. We look at each one case by case.',
    'Pe toate le puteți face pe cont propriu, iar aici scrie cum. Dacă preferați să ne ocupăm noi de ceva, adăugați-l într-o cerere. O analizăm pe fiecare în parte.'],
  ['Four seasons, four different towns', 'Patru anotimpuri, patru orașe diferite'],

  // What's On
  ['Not everything, only the dates worth planning a journey around. Tickets come from the organisers.',
    'Nu tot ce se întâmplă, ci doar ce merită un drum până aici. Biletele se iau de la organizatori.'],
  ['Programme being <em>confirmed</em>', 'Program în curs de <em>confirmare</em>'],
  ['We list an event once its date and organiser are checked. Until then, you can ask us about your dates.',
    'Trecem un eveniment pe listă după ce i-am verificat data și organizatorul. Până atunci, ne puteți întreba despre perioada voastră.'],
  ['Ask about your dates', 'Întrebați despre perioada voastră'],
  ['In any week', 'În orice săptămână'],
  ['Houses and series with a programme of their own. Look here once you know your dates.',
    'Instituții și serii de concerte cu program propriu. Reveniți aici când știți în ce perioadă veniți.'],

  // How it works
  ['Do it yourself, or <em>ask</em>', 'Pe cont propriu sau <em>cu ajutor</em>'],
  ['Use the guide', 'Folosiți ghidul'],
  ['The map, the routes and the dates are here for you to use freely. Tickets, tables and beds you reserve yourself, with the people who offer them.',
    'Harta, traseele și datele sunt aici, le puteți folosi liber. Biletele, mesele și cazarea le rezervați voi, direct la cei care le oferă.'],
  ['Ask us to arrange it', 'Cereți-ne ajutorul'],
  ['If something is hard to do from abroad, add it to a request with a few words about your plans. This is optional.',
    'Dacă ceva e greu de rezolvat de la distanță, adăugați-l într-o cerere, cu câteva cuvinte despre planurile voastre. Este opțional.'],
  ['We look at each request', 'Citim fiecare cerere'],
  ['A person reads it and answers when they can. The answer may be yes, no, or a simpler way. A request is not a booking and commits nobody.',
    'O citește un om, care răspunde când poate. Răspunsul poate fi da, nu sau o cale mai simplă. O cerere nu este o rezervare și nu obligă pe nimeni.'],
  ['The person behind this: portrait and story to come', 'Omul din spatele proiectului: portretul și povestea urmează'],
  ['A safe, quiet street', 'O stradă sigură și liniștită'],
  ['The first home is on Strada Carpenului in Răcădău, a residential valley below Mount Tâmpa. The old town is on the far side of the mountain, about ten minutes by car.',
    'Prima locuință e pe Strada Carpenului din Răcădău, un cartier într-o vale de sub Tâmpa. Centrul vechi e de cealaltă parte a muntelui, la aproximativ zece minute cu mașina.'],

  // Request
  ['Tell us what you have in mind. We look at each request case by case, and it is not a booking.',
    'Spuneți-ne la ce vă gândiți. Analizăm fiecare cerere în parte. Nu este o rezervare.'],
  ['Name', 'Nume'],
  ['Email', 'E-mail'],
  ['Dates, if you know them', 'Perioada, dacă o știți'],
  ['What you would like', 'Ce v-ar plăcea'],
  ['Message', 'Mesaj'],
  ['Leave this empty ', 'Lăsați necompletat '],
  ['I agree that these details are used to answer my request, as the <a href="privacy.html" target="_blank" rel="noopener">privacy page<span class="sr"> (opens a new tab)</span></a> explains.',
    'Sunt de acord ca aceste date să fie folosite pentru a răspunde la cererea mea, așa cum explică pagina de <a href="privacy.html" target="_blank" rel="noopener">confidențialitate<span class="sr"> (se deschide într-o filă nouă)</span></a>.'],
  ['Send my request', 'Trimiteți cererea'],
  ['Copy', 'Copiați'],
  ['Change something', 'Modificați ceva'],
];

export const attributes = [
  ['aria-label', 'Language', 'Limba'],
  ['aria-label', 'Sections', 'Secțiuni'],
  ['aria-label', 'Light on the page', 'Lumina paginii'],
  ['aria-label', 'All sections', 'Toate secțiunile'],
  ['aria-label', 'In this section', 'În această secțiune'],
  ['aria-label', 'Footer', 'Subsol'],
  ['aria-label', 'Your request', 'Cererea voastră'],
  ['aria-label', 'Your composed request', 'Textul cererii voastre'],
  ['placeholder', 'A week in late January', 'O săptămână la sfârșitul lui ianuarie'],
  ['data-failed', 'The 3D walkthrough is not available here. This is the plan of the apartment.', 'Turul 3D nu este disponibil aici. Acesta este planul apartamentului.'],
  ['data-failed', 'The 3D map is not available here.', 'Harta 3D nu este disponibilă aici.'],
];

// The same in both languages.
export const keep = ['Brașov', 'Beyond', '&amp;', 'EN', 'RO', 'WC', '68 m²', 'Brașov &amp; Beyond', 'RO, Română'];

export const IMAGE_ALT = 'Previzualizare a proiectului: livingul, randată din modelul 3D';
