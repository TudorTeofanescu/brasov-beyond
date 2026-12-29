/*
 * What's On: events in and around Brașov worth travelling for.
 * As of 29 December 2026. Covers now to about September 2027 (plus Halloween at Bran).
 *
 * events[] (sorted by start date, undated last)
 *   id, title
 *   kind           'concert' | 'festival' | 'sport' | 'tradition' | 'market' | 'culture'
 *   start, end     'YYYY-MM-DD', or null when the 2027 date is not confirmed
 *   when           wording to show visitors
 *   dateConfirmed  true only if the organiser or a current listing states the 2026/27 date
 *   venue, area, blurb
 *   url            organiser or ticket page; where no official page was found, the best news or listing page
 *   source         page where the date (or the usual timing) was checked
 *
 * recurring[]      standing programmes: { title, venue, blurb, url }
 *
 * Recheck undated entries every few weeks. Do not fill in dates from past editions.
 */
export const asOf = '2026-12-29';

export const events = [
  {
    id: 'christmas-market-2026', title: 'Brașov Christmas Market', kind: 'market',
    start: '2026-11-27', end: '2027-01-03', when: 'Until Sunday 3 January 2027', dateConfirmed: true,
    venue: 'Piața Sfatului', area: 'Old town',
    blurb: 'The last days of the market on the old council square. Stalls must open 14:00 to 22:00 on weekdays and from 10:00 at weekends and on public holidays.',
    url: 'https://www.pietepublice.ro/targ-craciun-2026', source: 'https://www.pietepublice.ro/targ-craciun-2026',
  },
  {
    id: 'black-church-year-end-2026', title: 'Year-End Organ Concert at the Black Church', kind: 'concert',
    start: '2026-12-31', end: '2026-12-31', when: 'Thursday 31 December 2026, 12:00', dateConfirmed: true,
    venue: 'Black Church (Biserica Neagră)', area: 'Old town',
    blurb: 'Organist Steffen Schlandt plays Beethoven, Karg-Elert and Merkel, with short reflections between the pieces. A calm noon hour before the night on the square, held since 1999.',
    url: 'https://booktes.com/bilet/concertul-la-cumpana-dintre-ani-la-biserica-neagra', source: 'https://bisericaneagra.ro/en/events/',
  },
  {
    id: 'new-years-eve-2026', title: "New Year's Eve in Piața Sfatului", kind: 'tradition',
    start: '2026-12-31', end: '2027-01-01', when: 'Thursday 31 December 2026, start time to be announced', dateConfirmed: true,
    venue: 'Piața Sfatului', area: 'Old town',
    blurb: 'An open-air Kiss FM party with a laser show on the main square. Start time and DJs had not been published when we checked.',
    url: 'https://evenimente.brasovcity.ro/', source: 'https://wowbrasov.com/en/new-years-eve-in-brasov',
  },
  {
    id: 'philharmonic-new-year-2027', title: "Brașov Philharmonic New Year's Concert", kind: 'concert',
    start: '2027-01-08', end: '2027-01-09', when: 'Friday 8 and Saturday 9 January 2027, 19:00', dateConfirmed: true,
    venue: 'Brașov Philharmonic', area: 'Brașov',
    blurb: 'Daisuke Soga conducts Strauss family waltzes, Mozart and Vivaldi, with flautist Yukari Yamamura. Online tickets go on sale on 1 January.',
    url: 'https://www.bilet.ro/promoter/filarmonica-brasov', source: 'https://transilvania365.ro/filarmonica-brasov-deschide-anul-2027-cu-o-serie-de-concerte-si-recitaluri/',
  },
  {
    id: 'maria-tanase-simfonic-2027', title: 'Maria Tănase Simfonic', kind: 'concert',
    start: '2027-01-14', end: '2027-01-14', when: 'Thursday 14 January 2027, 19:00', dateConfirmed: true,
    venue: 'Brașov Philharmonic', area: 'Brașov',
    blurb: "The songs of Romania's great folk singer with symphony orchestra, singer Irina Sârbu and the Cazanoi brothers' folk band. A very good first encounter with Romanian music.",
    url: 'https://www.bilet.ro/promoter/filarmonica-brasov', source: 'https://transilvania365.ro/filarmonica-brasov-deschide-anul-2027-cu-o-serie-de-concerte-si-recitaluri/',
  },
  {
    id: 'golden-voices-gospel-2027', title: 'Golden Voices of Gospel', kind: 'concert',
    start: '2027-01-15', end: '2027-01-15', when: 'Friday 15 January 2027, 19:00', dateConfirmed: true,
    venue: 'Lux Divina', area: 'Brașov',
    blurb: 'A live American gospel evening. Doors open at 18:30.',
    url: 'https://m.iabilet.ro/bilete-brasov-golden-voices-of-gospel-132585/', source: 'https://m.iabilet.ro/bilete-brasov-golden-voices-of-gospel-132585/',
  },
  {
    id: 'la-rondine-2027', title: 'Puccini: La Rondine', kind: 'concert',
    start: '2027-01-16', end: '2027-01-16', when: 'Saturday 16 January 2027, 18:30', dateConfirmed: true,
    venue: 'Brașov Opera', area: 'Brașov',
    blurb: "One of Puccini's least often staged operas, conducted by Traian Ichim and directed by Matteo Mazzoni.",
    url: 'https://www.opera-brasov.ro/la-rondine/', source: 'https://www.opera-brasov.ro/spectacole/calendar-evenimente/',
  },
  {
    id: 'philharmonic-beethoven-5-2027', title: "Beethoven's Fifth at the Philharmonic", kind: 'concert',
    start: '2027-01-21', end: '2027-01-21', when: 'Thursday 21 January 2027, 19:00', dateConfirmed: true,
    venue: 'Brașov Philharmonic', area: 'Brașov',
    blurb: "Gheorghe Costin conducts Beethoven's Symphony No. 5, paired with Frigyes Hidas's rarely heard double concerto for tenor and bass trombone.",
    url: 'https://www.bilet.ro/promoter/filarmonica-brasov', source: 'https://transilvania365.ro/filarmonica-brasov-deschide-anul-2027-cu-o-serie-de-concerte-si-recitaluri/',
  },
  {
    id: 'candlelight-january-2027', title: 'Candlelight: Coldplay & Imagine Dragons', kind: 'concert',
    start: '2027-01-23', end: '2027-01-23', when: 'Saturday 23 January 2027, 21:30 (again on 20 March)', dateConfirmed: true,
    venue: 'Reduta Cultural Centre', area: 'Old town',
    blurb: 'Pop songs rearranged for a candlelit concert hall. A Michael Jackson tribute plays earlier the same evening.',
    url: 'https://feverup.com/m/346094', source: 'https://www.onevent.ro/brasov/concert/',
  },
  {
    id: 'marriage-of-figaro-2027', title: 'Mozart: The Marriage of Figaro', kind: 'concert',
    start: '2027-01-30', end: '2027-01-30', when: 'Saturday 30 January 2027, 18:30', dateConfirmed: true,
    venue: 'Brașov Opera', area: 'Brașov',
    blurb: 'Mozart\'s great comedy, conducted by Paolo Ponziano Ciardi and directed by Carmen Dobrescu.',
    url: 'https://www.opera-brasov.ro/nunta-lui-figaro-5/', source: 'https://www.opera-brasov.ro/spectacole/calendar-evenimente/',
  },
  {
    id: 'candlelight-valentines-2027', title: "Candlelight: Valentine's Concerts", kind: 'concert',
    start: '2027-02-13', end: '2027-02-13', when: 'Saturday 13 February 2027, evening', dateConfirmed: true,
    venue: 'Reduta Cultural Centre', area: 'Old town',
    blurb: "A Valentine's programme by candlelight, followed by a Queen and ABBA evening in the same hall. Check the ticket page for exact times.",
    url: 'https://feverup.com/m/805047', source: 'https://feverup.com/ro/brasov/concerte',
  },
  {
    id: 'eyof-winter-2027', title: 'European Youth Olympic Winter Festival', kind: 'sport',
    start: '2027-02-14', end: '2027-02-21', when: '14 to 21 February 2027', dateConfirmed: true,
    venue: 'Brașov ice rink, Poiana Brașov, Râșnov, Predeal, Cheile Grădiștei and others', area: 'Brașov and the mountains',
    blurb: "Over 1,000 young athletes from 48 countries in winter sports, from alpine skiing in Poiana Brașov to ski jumping in Râșnov. Spectator access had not been published when we checked, and slopes and hotels may be busier than usual.",
    url: 'https://www.eyofbrasov2027.ro/', source: 'https://www.eyofbrasov2027.ro/',
  },
  {
    id: 'semimaraton-brasov-2027', title: 'Brașov Half Marathon (Semimaraton Brașov)', kind: 'sport',
    start: '2027-04-03', end: '2027-04-03', when: 'Saturday 3 April 2027', dateConfirmed: true,
    venue: 'Piața Unirii', area: 'Șchei',
    blurb: 'The 14th edition starts and finishes in the historic Șchei quarter, with 21 km, 10 km and 4 km courses.',
    url: 'https://semimaraton.ro/', source: 'https://semimaraton.ro/',
  },
  {
    id: 'brasov-21k-2027', title: 'Brașov 21K', kind: 'sport',
    start: '2027-04-18', end: '2027-04-18', when: 'Sunday 18 April 2027', dateConfirmed: true,
    venue: 'Piața Sfatului', area: 'Old town',
    blurb: 'A city road race from the main square, with 21, 10, 5 and 2.5 km distances and a kids race. An easy one to join on a short stay.',
    url: 'https://21k.ro/portfolio/brasov-21k/', source: 'https://21k.ro/portfolio/brasov-21k/',
  },
  {
    id: 'orthodox-easter-2027', title: 'Orthodox Easter', kind: 'tradition',
    start: '2027-05-02', end: '2027-05-03', when: 'Sunday 2 and Monday 3 May 2027', dateConfirmed: true,
    venue: 'Churches across the city', area: 'Brașov',
    blurb: "The most important feast of the Romanian year. Good Friday (30 April) and Easter Monday are public holidays, so book tables and guides early.",
    url: 'https://romaniaatlas.com/guides/easter-in-romania/', source: 'https://wowbrasov.com/en/brasov-in-may',
  },
  {
    id: 'brasov-marathon-2027', title: 'Brașov Marathon', kind: 'sport',
    start: '2027-05-21', end: '2027-05-23', when: '21 to 23 May 2027', dateConfirmed: true,
    venue: 'Start in Piața Sfatului', area: 'Old town',
    blurb: "A mountain race that starts in the heart of the old town, with 41, 21 and 10 km courses plus races for children and teenagers.",
    url: 'https://brasovmarathon.ro/', source: 'https://brasovmarathon.ro/',
  },
  {
    id: 'transylvania-100-2027', title: 'Transylvania 100', kind: 'sport',
    start: '2027-05-29', end: '2027-05-30', when: 'Saturday 29 May 2027, into Sunday', dateConfirmed: true,
    venue: 'Bran Castle', area: 'Bran',
    blurb: 'Mountain ultras of 20 to 100 km that start and finish below Bran Castle and cross the high Bucegi. Registration is open until 1 May.',
    url: 'https://www.transylvania100k.com/', source: 'https://www.transylvania100k.com/',
  },
  {
    id: 'carpathia-trails-2027', title: 'Carpathia Trails', kind: 'sport',
    start: '2027-07-03', end: '2027-07-04', when: 'Saturday 3 July 2027, awards on Sunday', dateConfirmed: true,
    venue: 'Cheile Grădiștei complex', area: 'Fundata',
    blurb: 'Trail races from 6 to 102 km between the Bucegi, Piatra Craiului and Leaota mountains, plus a non-competitive 23 km hike.',
    url: 'https://carpathiatrails.com/', source: 'https://carpathiatrails.com/',
  },
  {
    id: 'sinaia-guitar-festival-2027', title: 'Sinaia Guitar Festival', kind: 'festival',
    start: '2027-07-05', end: '2027-07-11', when: '5 to 11 July 2027', dateConfirmed: true,
    venue: 'Sinaia Casino, closing gala at Peleș Castle', area: 'Sinaia',
    blurb: 'Classical guitar recitals every night at the casino, ending with a gala in the music hall of Peleș Castle. The 2027 programme is still being prepared.',
    url: 'https://sinaiaguitarfestival.ro/fr/', source: 'https://sinaiaguitarfestival.ro/fr/',
  },
  {
    id: 'rockstadt-2027', title: 'Rockstadt Festival', kind: 'festival',
    start: '2027-07-26', end: '2027-07-30', when: '26 to 30 July 2027', dateConfirmed: true,
    venue: 'Festival grounds, Strada Hermann Oberth', area: 'Ghimbav',
    blurb: 'Five days of rock and metal, until 2026 known as Rockstadt Extreme Fest. First names include Slash featuring Myles Kennedy and The Conspirators, The HU, Jinjer, Venom and Overkill.',
    url: 'https://www.iabilet.ro/bilete-rockstadt-fest-2027-129242/', source: 'https://www.iabilet.ro/bilete-rockstadt-fest-2027-129242/',
  },
  {
    id: 'teleferic-challenge-2027', title: 'Teleferic Challenge', kind: 'sport',
    start: '2027-07-31', end: '2027-07-31', when: 'Saturday 31 July 2027', dateConfirmed: true,
    venue: 'Teleferic Grand Hotel', area: 'Poiana Brașov',
    blurb: 'Mountain-bike, e-bike and trail-running loops in the resort. The 6.5 km run and the 16.5 km ride suit guests who are fit but not racers.',
    url: 'https://roadgrandtour.ro/teleferic/', source: 'https://roadgrandtour.ro/teleferic/',
  },
  {
    id: 'brasov-jazz-blues-2027', title: 'Brașov Jazz & Blues Festival', kind: 'festival',
    start: '2027-08-13', end: '2027-08-15', when: '13 to 15 August 2027', dateConfirmed: true,
    venue: 'Piața Sfântul Ioan', area: 'Old town',
    blurb: 'The 15th edition on a small old-town square. Passes are already on sale, the line-up is still to come.',
    url: 'https://biletebrasov.ro/eveniment/brasov-jazz-blues-festival-2027/', source: 'https://biletebrasov.ro/eveniment/brasov-jazz-blues-festival-2027/',
  },

  // 2027 date not confirmed, roughly in calendar order
  {
    id: 'fis-cup-rasnov-2027', title: 'FIS Cup Ski Jumping', kind: 'sport',
    start: null, end: null, when: 'Listed locally for 30 and 31 January 2027, check the FIS calendar', dateConfirmed: false,
    venue: 'Valea Cărbunării ski jumps', area: 'Râșnov',
    blurb: 'International ski jumping close enough to hear the skis. This is the third-tier series, not the World Cup.',
    url: 'https://www.fis-ski.com/DB/ski-jumping/calendar-results.html', source: 'https://casadacica.ro/en/events/ski-jumping-world-cup/',
  },
  {
    id: 'massif-2027', title: 'Massif', kind: 'festival',
    start: null, end: null, when: 'Dates to be announced (the last known edition ran 27 February to 8 March 2026)', dateConfirmed: false,
    venue: 'Several venues in the resort', area: 'Poiana Brașov',
    blurb: "Electronic music and skiing in one trip, from the team behind Untold. In 2026 it became a week of smaller, heated venues across the resort.",
    url: 'https://www.romania-insider.com/massif-week-poiana-brasov-dec-2025', source: 'https://www.festivalabroad.com/festivals/massif-festival',
  },
  {
    id: 'junii-brasovului-2027', title: 'Junii Brașovului Parade', kind: 'tradition',
    start: null, end: null, when: 'The Sunday after Orthodox Easter, so expected on 9 May 2027', dateConfirmed: false,
    venue: 'From Piața Unirii to Pietrele lui Solomon', area: 'Șchei and old town',
    blurb: "Seven groups of riders in historic costume cross the city on horseback. It is Brașov's own tradition, and free to watch.",
    url: 'https://evenimente.brasovcity.ro/noutati-pe-larg/36124/Junii_Brasovului_au_coborat_in_Cetate', source: 'https://wowbrasov.com/en/brasov-in-may',
  },
  {
    id: 'zilele-brasovului-2027', title: 'Brașov Days (Zilele Brașovului)', kind: 'festival',
    start: null, end: null, when: 'The weekend after Orthodox Easter, so expected 7 to 9 May 2027', dateConfirmed: false,
    venue: 'City centre', area: 'Brașov',
    blurb: "The city's own festival, three days that end with the Junii parade. City Hall usually publishes the programme shortly before.",
    url: 'https://evenimente.brasovcity.ro/', source: 'https://wowbrasov.com/en/brasov-days-festival',
  },
  {
    id: 'poiana-downhill-2027', title: 'International Downhill Race', kind: 'sport',
    start: null, end: null, when: 'July 2027, exact date to be announced', dateConfirmed: false,
    venue: 'Poiana Brașov', area: 'Poiana Brașov',
    blurb: 'Downhill mountain biking on the slopes of Postăvaru, on the national federation\'s 2027 calendar. Good to watch even if you never ride.',
    url: 'https://federatiadeciclism.ro/', source: 'https://freerider.ro/calendar-evenimente/calendarul-competitional-pentru-2027-188107',
  },
  {
    id: 'rasnov-film-histories-2027', title: 'Râșnov Film and Histories Festival', kind: 'culture',
    start: null, end: null, when: 'Dates to be announced (7 to 23 August in 2026)', dateConfirmed: false,
    venue: 'Râșnov citadel garden, Cinema Amza Pellea and other venues', area: 'Râșnov',
    blurb: 'Documentaries, debates and concerts about history, with screenings below the citadel. The 2026 edition also visited Brașov, Codlea and Feldioara.',
    url: 'https://filmfreeway.com/FFIR/photos', source: 'https://zilesinopti.ro/evenimente/festivalul-de-film-si-istorii-rasnov-2026/',
  },
  {
    id: 'enescu-sinaia-2027', title: 'Enescu and the Music of the World', kind: 'festival',
    start: null, end: null, when: 'Dates to be announced (7 to 23 August in 2026)', dateConfirmed: false,
    venue: 'Sinaia Casino, Știrbey Park and other venues', area: 'Sinaia',
    blurb: "Classical concerts in the town where George Enescu had his villa, held in the casino, in the park and even at 2,000 metres.",
    url: 'https://zilesinopti.ro/2026/07/23/festivalul-enescu-si-muzica-lumii/', source: 'https://jurnalul.ro/cultura/muzica/festivalul-enescu-si-muzica-lumii-2026-editia-a-27-a-in-perioada-7-23-august-la-sinaia-1039481.html',
  },
  {
    id: 'bran-jazz-2027', title: 'Bran Castle Jazz Festival', kind: 'festival',
    start: null, end: null, when: 'Dates to be announced (28 to 30 August in 2026)', dateConfirmed: false,
    venue: 'Bran Castle', area: 'Bran',
    blurb: 'A jazz weekend at the castle, which had its 13th edition in 2026.',
    url: 'https://bran-castle.com/pages/our-events', source: 'https://bran-castle.com/pages/our-events',
  },
  {
    id: 'oktoberfest-brasov-2027', title: 'Oktoberfest Brașov', kind: 'festival',
    start: null, end: null, when: 'Late summer or September, dates to be announced (27 August to 6 September in 2026)', dateConfirmed: false,
    venue: 'Strada Turnului, beside Tractorul Park (2026 site)', area: 'Brașov',
    blurb: "A big, cheerful beer festival in a city with real Saxon roots. Entry was free in 2026. The dates move from year to year, so wait for the announcement before booking.",
    url: 'https://oktoberfestromania.ro/', source: 'https://oktoberfestromania.ro/',
  },
  {
    id: 'rasnov-medieval-run-2027', title: 'Râșnov Medieval Run', kind: 'sport',
    start: null, end: null, when: 'Late August or September, not yet confirmed by the organiser (11 to 13 September in 2026)', dateConfirmed: false,
    venue: 'Piața Unirii', area: 'Râșnov',
    blurb: 'Trail races from 5 to 40 km out of the old town of Râșnov, plus a steep vertical race in Poiana Brașov.',
    url: 'https://www.runtransylvania.com/competitii/rasnov-medieval-run/', source: 'https://www.runtransylvania.com/competitii/rasnov-medieval-run/',
  },
  {
    id: 'dramatic-brasov-2027', title: 'DrAMAtic Brașov International Festival', kind: 'culture',
    start: null, end: null, when: 'Dates to be announced (11 to 20 September in 2026)', dateConfirmed: false,
    venue: 'Organised by the Sică Alexandrescu Theatre', area: 'Brașov',
    blurb: "The city's international theatre festival, with more than 30 editions behind it. Check which performances have subtitles.",
    url: 'https://teatrulsicaalexandrescu.ro/', source: 'https://zilesinopti.ro/evenimente/dramatic-brasov-international-festival-2026/',
  },
  {
    id: 'bran-halloween-2027', title: 'Halloween at Bran Castle', kind: 'tradition',
    start: null, end: null, when: 'Around 31 October, dates to be announced (24 October to 1 November in 2026)', dateConfirmed: false,
    venue: 'Bran Castle', area: 'Bran',
    blurb: "Halloween at the castle the world associates with Dracula. It is touristy, and that is the point.",
    url: 'https://bran-castle.com/pages/our-events', source: 'https://bran-castle.com/pages/our-events',
  },
];

export const recurring = [
  {
    title: 'Brașov Philharmonic season', venue: 'Brașov Philharmonic',
    blurb: 'Symphonic concerts, mostly on Thursday evenings, with chamber recitals in between. Check the current month for soloists and programme.',
    url: 'https://www.bilet.ro/promoter/filarmonica-brasov',
  },
  {
    title: 'Brașov Opera', venue: 'Brașov Opera',
    blurb: 'Opera, operetta and ballet, with full stagings on Saturdays in January 2027 and recitals in the foyer.',
    url: 'https://www.opera-brasov.ro/spectacole/calendar-evenimente/',
  },
  {
    title: 'Organ Nights at the Black Church', venue: 'Black Church (Biserica Neagră)',
    blurb: 'About an hour of organ music, usually on Saturdays at 18:00 from late May to mid-October. Check the 2027 calendar before you plan around it.',
    url: 'https://bisericaneagra.ro/en/events/',
  },
  {
    title: 'Sică Alexandrescu Theatre', venue: 'Sică Alexandrescu Theatre',
    blurb: "The city's main theatre company. Expect performances in Romanian and ask about subtitles.",
    url: 'https://teatrulsicaalexandrescu.ro/',
  },
  {
    title: 'Candlelight concerts', venue: 'Reduta Cultural Centre',
    blurb: 'Pop and themed programmes in a candlelit hall, on selected Saturdays.',
    url: 'https://feverup.com/ro/brasov/concerte',
  },
  {
    title: 'Events at Bran Castle', venue: 'Bran Castle',
    blurb: 'Seasonal events through the year. In 2026 they included summer concerts on the lake, a jazz festival and Halloween.',
    url: 'https://bran-castle.com/pages/our-events',
  },
  {
    title: 'Touring concerts and shows', venue: 'Reduta, Rockstadt and other venues',
    blurb: 'Romanian bands, comedy and theatre on tour, all on one ticketing page.',
    url: 'https://m.iabilet.ro/bilete-in-brasov/',
  },
];
