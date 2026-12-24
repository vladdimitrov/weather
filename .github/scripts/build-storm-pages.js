// The Bulgarian pages about magnetic storms next to /magnitni-buri/ (Bulgarian only: the niche of
// the site with little competition in Bulgarian, see places.js for why not in every language):
//   /magnitni-buri/dnes/            magnetic storms today: highest Kp, Kp every 3 hours (NOAA)
//   /magnitni-buri/utre/            the same for tomorrow
// Today and tomorrow also in English (/en/magnitni-buri/dnes/, /utre/; Nov 2026: the English storm page
// had a 26 % CTR, and the storms are the same over all of Europe) and Romanian (/ro/furtuni-magnetice/azi/,
// /maine/: strong interest in storms in Romania); the other pages are Bulgarian only.
// Dutch and Italian (today, tomorrow, months) and the Romanian month pages: prepared 24 Dec 2026.
// Polish since 16 Dec 2026 (owner): today, tomorrow and the month pages, like the German ones (/pl/burze-magnetyczne/dzis/,
// /grudzien-2026/), in Central European time.
//   /magnitni-buri/<month>-<year>/  the days of a month: Kp observed so far and NOAA's 27-day outlook
//   /magnitni-buri/kp-indeks/       what the Kp index means (no data)
//   /magnitni-buri/zdrave/          magnetic storms and health: what is known (no data)
// The data come from storms-data.json, which build-storms.js refreshes every morning and then runs
// this script; it also works on its own: node .github/scripts/build-storm-pages.js
const fs = require('fs');
const path = require('path');
const I18N = require('./i18n.js');
const { page: basePage, write, VERSION } = require('./build-pages.js');
// the premium look on every page of this family (owner, 2 Dec 2026; css/premium.css)
// the picture of the home tile behind the title of the month pages (12 Dec 2026, owner, after a Lighthouse check)
const page = options => basePage({ premium: true, hero: /\/magnitni-buri\/[a-z]+-\d{4}\/$/.test(options.url) ? 'tile-aurora' : '', ...options });

const DATA_FILE = path.join(__dirname, 'storms-data.json');
const TodayPanel = require('./text-panel.js');
const Photos = require('./photos.js');
const ONLY_BG = { lang: 'bg', multi: true, langs: ['bg'] };
const esc = I18N.esc;
// Same folder names as the Moon calendar (/luna/2026/noemvri/)
const addDays = (iso, n) => new Date(new Date(iso + 'T12:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10);
const MONTH_SLUG = ['yanuari', 'fevruari', 'mart', 'april', 'may', 'yuni', 'yuli', 'avgust', 'septemvri', 'oktomvri', 'noemvri', 'dekemvri'];
const LEVELS = [
  [9, 'Изключителна магнитна буря', 'G5'], [8, 'Много силна магнитна буря', 'G4'], [7, 'Силна магнитна буря', 'G3'],
  [6, 'Умерена магнитна буря', 'G2'], [5, 'Слаба магнитна буря', 'G1'], [4, 'Повишена активност', ''], [0, 'Спокойно', '']
];
// Kp is given in thirds (4.67 = 5−): a storm starts at 5− as NOAA rounds it
const level = kp => LEVELS.find(([min]) => Math.round(kp) >= min) || LEVELS[LEVELS.length - 1];
// The languages of the pages of today and tomorrow (both indexed, with hreflang)
// German since 14 Dec 2026 (owner: the German equivalents of the Bulgarian pages that bring clicks); its hours are
// in Central European time (one hour behind Sofia)
// Polish since 16 Dec 2026 (owner: does the model of the Bulgarian month pages work in Eastern Europe?), Central European time
// Dutch and Italian prepared on 24 Dec 2026 (owner: "add what is needed"), Central European time: the Dutch storm page had
// a CTR of 27 % (52 clicks in 28 days) and the Italian one was at position ~8 for "tempeste magnetiche oggi"
const DAY_LANGS = ['bg', 'en', 'ro', 'de', 'pl', 'nl', 'it'];
// The languages of the month pages (English since 7 Dec 2026, German since 14 Dec 2026, owner)
// (Dutch, Italian and Romanian prepared on 24 Dec 2026)
const MONTH_LANGS = ['bg', 'en', 'de', 'pl', 'nl', 'it', 'ro'];
const LEVEL_EN = { 9: 'Extreme geomagnetic storm', 8: 'Severe geomagnetic storm', 7: 'Strong geomagnetic storm', 6: 'Moderate geomagnetic storm', 5: 'Minor geomagnetic storm', 4: 'Active', 0: 'Quiet' };
// the name of the level in a language (the Bulgarian one is the second item of LEVELS)
const LEVEL_RO = { 9: 'Furtună geomagnetică extremă', 8: 'Furtună geomagnetică foarte puternică', 7: 'Furtună geomagnetică puternică', 6: 'Furtună geomagnetică moderată', 5: 'Furtună geomagnetică slabă', 4: 'Activitate crescută', 0: 'Calm' };
const LEVEL_DE = { 9: 'Extremer Magnetsturm', 8: 'Sehr starker Magnetsturm', 7: 'Starker Magnetsturm', 6: 'Mäßiger Magnetsturm', 5: 'Schwacher Magnetsturm', 4: 'Erhöhte Aktivität', 0: 'Ruhig' };
const LEVEL_PL = { 9: 'Ekstremalna burza magnetyczna', 8: 'Bardzo silna burza magnetyczna', 7: 'Silna burza magnetyczna', 6: 'Umiarkowana burza magnetyczna', 5: 'Słaba burza magnetyczna', 4: 'Podwyższona aktywność', 0: 'Spokojnie' };
const LEVEL_NL = { 9: 'Extreme magnetische storm', 8: 'Zware magnetische storm', 7: 'Sterke magnetische storm', 6: 'Matige magnetische storm', 5: 'Lichte magnetische storm', 4: 'Verhoogde activiteit', 0: 'Rustig' };
const LEVEL_IT = { 9: 'Tempesta magnetica estrema', 8: 'Tempesta magnetica molto forte', 7: 'Tempesta magnetica forte', 6: 'Tempesta magnetica moderata', 5: 'Tempesta magnetica debole', 4: 'Attività elevata', 0: 'Calmo' };
const LEVEL_IN = { en: LEVEL_EN, ro: LEVEL_RO, de: LEVEL_DE, pl: LEVEL_PL, nl: LEVEL_NL, it: LEVEL_IT };
const levelName = (kp, lang) => (LEVEL_IN[lang] ? LEVEL_IN[lang][level(kp)[0]] : level(kp)[1]);
const kpText = kp => (Math.round(kp * 10) / 10).toFixed(1);
const date = (iso, options) => new Date(iso + 'T12:00:00Z').toLocaleDateString('bg-BG', { timeZone: 'UTC', ...options });
const longDate = iso => date(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monthUrl = iso => `/magnitni-buri/${MONTH_SLUG[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}/`;
const monthTitle = iso => `${I18N.monthName('bg', Number(iso.slice(5, 7)) - 1)} ${iso.slice(0, 4)}`;
// "December 2026" (the English month pages, 7 Dec 2026: the Bulgarian month page brings over a third of the
// storm clicks and the English storm page has the best CTR of the site)
const monthTitleEn = iso => new Date(iso.slice(0, 7) + '-15T12:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' });

const KP_WIDGET_EN = `
    <section class="info-card">
      <h2>Kp index now</h2>
      <iframe src="/widget/kp.html?lang=en" width="320" height="190" style="border:0;max-width:100%;display:block;margin:0 auto" title="Kp index now" loading="lazy"></iframe>
      <p class="city-actions" style="text-align:center"><a class="btn" href="/en/magnitni-buri/">Kp in real time, chart and solar wind →</a></p>
      <p class="storm-updated" style="text-align:center">Updated every few minutes from NOAA data.</p>
    </section>`;
const KP_WIDGET_RO = `
    <section class="info-card">
      <h2>Indicele Kp acum</h2>
      <iframe src="/widget/kp.html?lang=ro" width="320" height="190" style="border:0;max-width:100%;display:block;margin:0 auto" title="Indicele Kp acum" loading="lazy"></iframe>
      <p class="city-actions" style="text-align:center"><a class="btn" href="/ro/furtuni-magnetice/">Kp în timp real, grafic și vântul solar →</a></p>
      <p class="storm-updated" style="text-align:center">Se actualizează la câteva minute după datele NOAA.</p>
    </section>`;
const KP_WIDGET_PL = `
    <section class="info-card">
      <h2>Indeks Kp teraz</h2>
      <iframe src="/widget/kp.html?lang=pl" width="320" height="190" style="border:0;max-width:100%;display:block;margin:0 auto" title="Indeks Kp teraz" loading="lazy"></iframe>
      <p class="city-actions" style="text-align:center"><a class="btn" href="/pl/burze-magnetyczne/">Kp na żywo, wykres i wiatr słoneczny →</a></p>
      <p class="storm-updated" style="text-align:center">Aktualizacja co kilka minut według danych NOAA.</p>
    </section>`;
const KP_WIDGET_NL = `
    <section class="info-card">
      <h2>Kp-index nu</h2>
      <iframe src="/widget/kp.html?lang=nl" width="320" height="190" style="border:0;max-width:100%;display:block;margin:0 auto" title="Kp-index nu" loading="lazy"></iframe>
      <p class="city-actions" style="text-align:center"><a class="btn" href="/nl/magnetische-stormen/">Kp in realtime, grafiek en zonnewind →</a></p>
      <p class="storm-updated" style="text-align:center">Elke paar minuten bijgewerkt met gegevens van NOAA.</p>
    </section>`;
const KP_WIDGET_IT = `
    <section class="info-card">
      <h2>Indice Kp ora</h2>
      <iframe src="/widget/kp.html?lang=it" width="320" height="190" style="border:0;max-width:100%;display:block;margin:0 auto" title="Indice Kp ora" loading="lazy"></iframe>
      <p class="city-actions" style="text-align:center"><a class="btn" href="/it/magnitni-buri/">Kp in tempo reale, grafico e vento solare →</a></p>
      <p class="storm-updated" style="text-align:center">Aggiornato ogni pochi minuti con i dati NOAA.</p>
    </section>`;
// the Kp widget of a page in its language
const kpWidget = lang => ({ en: KP_WIDGET_EN, ro: KP_WIDGET_RO, de: KP_WIDGET_DE, pl: KP_WIDGET_PL, nl: KP_WIDGET_NL, it: KP_WIDGET_IT }[lang] || KP_WIDGET);
const KP_WIDGET = `
    <section class="info-card">
      <h2>Kp индекс сега</h2>
      <iframe src="/widget/kp.html?lang=bg" width="320" height="190" style="border:0;max-width:100%;display:block;margin:0 auto" title="Kp индекс сега" loading="lazy"></iframe>
      <p class="city-actions" style="text-align:center"><a class="btn" href="/magnitni-buri/">Kp в реално време, графика и слънчев вятър →</a></p>
      <p class="storm-updated" style="text-align:center">Обновява се на всеки няколко минути по данни на NOAA. <a href="/uidzhet/#nebe">Сложете го на вашия сайт – безплатно →</a></p>
    </section>`;

function breadcrumbs(items) {
  return `  <script type="application/ld+json">
  ${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `https://weatherpulse.eu${url}` }))
  })}
  </script>
`;
}
const faqJson = items => `  <script type="application/ld+json">
  ${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'bg',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } }))
  }).replace(/<\//g, '<\\/')}
  </script>
`;

// The next month gets its page as soon as it is 27 days ahead (the reach of NOAA's outlook), even before the
// outlook covers it: the page for the turn of the year must be indexed before the peak of searches (Dec 2026)
// (and the month before stays, with a banner to the current one: it still gets the Google visitors)
// no archive pages for the months before a language got its month pages
const FIRST_MONTH = { nl: '2026-12', it: '2026-12', ro: '2026-12' };
const inMonth = (lang, month) => month >= (FIRST_MONTH[lang] || '');
const monthsOf = (data, lang) => [...new Set([addDays(data.issued.slice(0, 7) + '-01', -1), data.issued, addDays(data.issued.slice(0, 10), 27), ...(data.outlook || []).map(d => d.day), ...data.days.map(d => d.day)].map(d => d.slice(0, 7)))].sort().filter(month => inMonth(lang, month));

function links(current, data, lang = 'bg') {
  if (lang !== 'bg') {
    const list = (lang === 'en'
      ? [['/magnitni-buri/', 'Kp index now'], ['/magnitni-buri/dnes/', 'Magnetic storms today'], ['/magnitni-buri/utre/', 'Magnetic storms tomorrow'],
        ...monthsOf(data).map(month => [monthUrl(month + '-01'), `Magnetic storms in ${monthTitleEn(month + '-01')}`]), ['/nebeto/', 'Northern lights and the sky']]
      : lang === 'pl'
      ? [['/magnitni-buri/', 'Indeks Kp teraz'], ['/magnitni-buri/dnes/', 'Burza magnetyczna dziś'], ['/magnitni-buri/utre/', 'Burza magnetyczna jutro'], ...monthsOf(data).map(month => [monthUrl(month + '-01'), `Burze magnetyczne ${monthTitleIn('pl', month + '-01')}`])]
      : lang === 'de'
      ? [['/magnitni-buri/', 'Kp-Index jetzt'], ['/magnitni-buri/dnes/', 'Magnetsturm heute'], ['/magnitni-buri/utre/', 'Magnetsturm morgen'], ...monthsOf(data).map(month => [monthUrl(month + '-01'), `Magnetstürme im ${monthTitleIn('de', month + '-01')}`])]
      : lang === 'nl'
      ? [['/magnitni-buri/', 'Kp-index nu'], ['/magnitni-buri/dnes/', 'Geomagnetische storm vandaag'], ['/magnitni-buri/utre/', 'Geomagnetische storm morgen'], ...monthsOf(data, lang).map(month => [monthUrl(month + '-01'), `Geomagnetische stormen in ${monthTitleIn('nl', month + '-01')}`])]
      : lang === 'it'
      ? [['/magnitni-buri/', 'Indice Kp ora'], ['/magnitni-buri/dnes/', 'Tempeste magnetiche oggi'], ['/magnitni-buri/utre/', 'Tempeste magnetiche domani'], ...monthsOf(data, lang).map(month => [monthUrl(month + '-01'), `Tempeste magnetiche ${monthTitleIn('it', month + '-01')}`])]
      : [['/magnitni-buri/', 'Indicele Kp acum'], ['/magnitni-buri/dnes/', 'Furtuni magnetice azi'], ['/magnitni-buri/utre/', 'Furtuni magnetice mâine'], ...monthsOf(data, lang).map(month => [monthUrl(month + '-01'), `Furtuni magnetice în ${monthTitleIn('ro', month + '-01')}`])])
      .filter(([url]) => L(lang, url) !== current);
    return `
    <section class="info-card">
      <h2>${{ en: 'More about magnetic storms', de: 'Mehr zu Magnetstürmen', pl: 'Więcej o burzach magnetycznych', nl: 'Meer over geomagnetische stormen', it: 'Altro sulle tempeste magnetiche' }[lang] || 'Mai multe despre furtunile magnetice'}</h2>
      <div class="city-links">
        ${list.map(([url, text]) => `<a href="${L(lang, url)}" class="recent-place">${text}</a>`).join('\n        ')}
      </div>
    </section>`;
  }
  const list = [
    ['/magnitni-buri/', 'Kp индекс сега'], ['/magnitni-buri/dnes/', 'Магнитни бури днес'], ['/magnitni-buri/utre/', 'Магнитни бури утре'],
    ['/magnitni-buri/vchera/', 'Магнитни бури вчера'], ['/magnitni-buri/tazi-sedmitsa/', 'Магнитни бури тази седмица'],
    // every month that has a page (this one and the next, when the 27-day outlook reaches it)
    ...monthsOf(data).map(month => [monthUrl(month + '-01'), `Магнитни бури през ${monthTitle(month + '-01')}`]),
    ['/magnitni-buri/kp-indeks/', 'Kp индекс – какво означава'], ['/magnitni-buri/zdrave/', 'Магнитни бури и здраве'], ['/nebeto/', 'Северно сияние и небето']
  ].filter(([url]) => url !== current);
  return `
    <section class="info-card">
      <h2>Още за магнитните бури</h2>
      <div class="city-links">
        ${list.map(([url, text]) => `<a href="${url}" class="recent-place">${text}</a>`).join('\n        ')}
      </div>
    </section>`;
}

// ---- Today and tomorrow ----
// Colour of a level (as the Kp bars of /js/storm-page.js): calm, active (Kp 4), storm (Kp 5 and more)
// by the NOAA G scale (kp-colors.js): quiet green, active yellow, G1 orange, G2 red, G3 dark red, G4–G5 purple
const { kpColor: levelColor, kpCell } = require('./kp-colors.js');
// What a level means, in one sentence (the table of /magnitni-buri/kp-indeks/)
const MEANING = [
  [9, 'Изключителна буря: възможни са аварии в енергийните мрежи, прекъсване на GPS и радиовръзките и северно сияние, което може да се види и в България.'],
  [8, 'Много силна буря: възможни са проблеми в енергийните мрежи и спътниците, а северното сияние понякога се вижда и в Южна Европа.'],
  [7, 'Силна буря: възможни са неточности в GPS и прекъсвания на късовълновите радиовръзки, а сиянието стига до Германия и Полша.'],
  [6, 'Умерена буря: възможни са смущения в радиовръзките на големи ширини, а сиянието стига до Шотландия и Южна Скандинавия.'],
  [5, 'Слаба буря: възможни са слаби колебания в енергийните мрежи и сияние над Северна Европа, а в България обикновено няма видими последици.'],
  [4, 'Повишена активност: полето е неспокойно, но това още не е буря и няма последици за хората.'],
  [0, 'Спокойно: няма смущения в геомагнитното поле, не се очакват проблеми с радиовръзките и навигацията.']
];
const MEANING_EN = {
  9: 'Extreme storm: power grid failures, GPS and radio blackouts are possible, and the aurora may be seen even in Bulgaria.',
  8: 'Severe storm: problems with power grids and satellites are possible, and the aurora is sometimes seen in Southern Europe.',
  7: 'Strong storm: GPS errors and short-wave radio blackouts are possible, and the aurora reaches Germany and Poland.',
  6: 'Moderate storm: radio disturbances at high latitudes are possible, and the aurora reaches Scotland and southern Scandinavia.',
  5: 'Minor storm: weak power grid fluctuations and aurora over Northern Europe are possible; in Bulgaria there are usually no visible effects.',
  4: 'Active: the field is unsettled, but this is not a storm yet and it has no effect on people.',
  0: 'Quiet: no disturbance of the geomagnetic field, no problems with radio or navigation are expected.'
};
const MEANING_RO = {
  9: 'Furtună extremă: sunt posibile avarii ale rețelelor electrice, întreruperi GPS și radio, iar aurora poate fi văzută chiar și în România.',
  8: 'Furtună foarte puternică: sunt posibile probleme ale rețelelor electrice și ale sateliților, iar aurora se vede uneori și în sudul Europei.',
  7: 'Furtună puternică: sunt posibile erori GPS și întreruperi ale radioului pe unde scurte, iar aurora ajunge până în Germania și Polonia.',
  6: 'Furtună moderată: sunt posibile perturbări radio la latitudini mari, iar aurora ajunge până în Scoția și sudul Scandinaviei.',
  5: 'Furtună slabă: sunt posibile fluctuații slabe ale rețelelor electrice și auroră în nordul Europei; în România de obicei nu există efecte vizibile.',
  4: 'Activitate crescută: câmpul este agitat, dar încă nu este furtună și nu are efecte asupra oamenilor.',
  0: 'Calm: nicio perturbare a câmpului geomagnetic, nu sunt așteptate probleme cu radioul sau navigația.'
};
const MEANING_DE = {
  9: 'Extremer Sturm: Ausfälle von Stromnetzen, GPS und Funk sind möglich, Polarlichter sind bis nach Südeuropa zu sehen.',
  8: 'Sehr starker Sturm: Probleme mit Stromnetzen und Satelliten sind möglich, Polarlichter sind in ganz Deutschland, Österreich und der Schweiz möglich.',
  7: 'Starker Sturm: GPS-Ungenauigkeiten und Störungen des Kurzwellenfunks sind möglich, Polarlichter sind in Deutschland gut möglich, im Süden und in den Alpen am Nordhorizont.',
  6: 'Mäßiger Sturm: Funkstörungen in hohen Breiten sind möglich, Polarlichter am Nordhorizont in Norddeutschland.',
  5: 'Schwacher Sturm: schwache Schwankungen in Stromnetzen und Polarlichter über Nordeuropa sind möglich; in Mitteleuropa meist keine sichtbaren Folgen.',
  4: 'Erhöhte Aktivität: Das Magnetfeld ist unruhig, aber das ist noch kein Sturm und hat keine Folgen für Menschen.',
  0: 'Ruhig: keine Störung des Erdmagnetfelds, keine Probleme mit Funk und Navigation zu erwarten.'
};
const MEANING_PL = {
  9: 'Ekstremalna burza: możliwe awarie sieci energetycznych, zaniki GPS i łączności radiowej, a zorzę widać nawet w południowej Europie.',
  8: 'Bardzo silna burza: możliwe problemy z sieciami energetycznymi i satelitami, zorza możliwa w całej Polsce.',
  7: 'Silna burza: możliwe błędy GPS i zakłócenia łączności krótkofalowej, zorza dobrze widoczna na północy Polski, czasem także w centrum kraju.',
  6: 'Umiarkowana burza: możliwe zakłócenia radiowe na dużych szerokościach geograficznych, zorza nisko nad północnym horyzontem nad Bałtykiem.',
  5: 'Słaba burza: możliwe słabe wahania w sieciach energetycznych i zorza nad północną Europą; w Polsce zwykle bez widocznych skutków.',
  4: 'Podwyższona aktywność: pole jest niespokojne, ale to jeszcze nie burza i nie ma skutków dla ludzi.',
  0: 'Spokojnie: brak zaburzeń pola geomagnetycznego, nie należy się spodziewać problemów z łącznością i nawigacją.'
};
const MEANING_NL = {
  9: 'Extreme storm: uitval van stroomnetten, gps en radio is mogelijk en het noorderlicht kan tot in Zuid-Europa te zien zijn.',
  8: 'Zware storm: problemen met stroomnetten en satellieten zijn mogelijk en het noorderlicht kan in heel Nederland en België te zien zijn.',
  7: 'Sterke storm: onnauwkeurige gps en storingen op de korte golf zijn mogelijk; bij helder weer is er kans op noorderlicht in Nederland en België, laag boven de noordelijke horizon.',
  6: 'Matige storm: radiostoringen op hoge breedtegraden zijn mogelijk; het noorderlicht reikt tot Schotland en Zuid-Scandinavië.',
  5: 'Lichte storm: kleine schommelingen in stroomnetten en noorderlicht boven Noord-Europa zijn mogelijk; in Nederland en België is er meestal niets van te merken.',
  4: 'Verhoogde activiteit: het magnetisch veld is onrustig, maar dit is nog geen storm en heeft geen gevolgen voor mensen.',
  0: 'Rustig: geen verstoring van het aardmagnetisch veld, geen problemen met radio of navigatie te verwachten.'
};
const MEANING_IT = {
  9: 'Tempesta estrema: sono possibili guasti alle reti elettriche e interruzioni di GPS e radio, e l’aurora può essere visibile anche in Italia.',
  8: 'Tempesta molto forte: sono possibili problemi alle reti elettriche e ai satelliti, e l’aurora a volte si vede anche nel nord Italia.',
  7: 'Tempesta forte: sono possibili errori del GPS e interruzioni delle radio a onde corte, e l’aurora arriva fino a Germania e Polonia.',
  6: 'Tempesta moderata: sono possibili disturbi radio alle alte latitudini, e l’aurora arriva fino alla Scozia e alla Scandinavia meridionale.',
  5: 'Tempesta debole: sono possibili lievi oscillazioni nelle reti elettriche e aurore sul nord Europa; in Italia di solito non ci sono effetti visibili.',
  4: 'Attività elevata: il campo è agitato, ma non è ancora una tempesta e non ha effetti sulle persone.',
  0: 'Calmo: nessun disturbo del campo geomagnetico, non sono previsti problemi per radio e navigazione.'
};
const MEANING_IN = { en: MEANING_EN, ro: MEANING_RO, de: MEANING_DE, pl: MEANING_PL, nl: MEANING_NL, it: MEANING_IT };
const meaning = (kp, lang = 'bg') => { const found = MEANING.find(([min]) => Math.round(kp) >= min) || MEANING[MEANING.length - 1]; return MEANING_IN[lang] ? MEANING_IN[lang][found[0]] : found[1]; };
// The words of the pages of today and tomorrow
const DAY = {
  bg: {
    locale: 'bg-BG', which: ['днес', 'утре'], label: ['Днес', 'Утре'], ahead: ['Следващите дни', 'След това'],
    noForecast: which => `Прогнозата на NOAA за ${which} още не е публикувана.`,
    noForecastCard: 'Прогнозата на NOAA още не е публикувана.',
    peak: (from, to) => `Пикът е между <strong>${from}</strong> и <strong>${to} ч.</strong> (българско време).`,
    byHours: label => `${label} по часове →`,
    hoursH: which => `Kp индекс по часове ${which}`,
    thHours: 'Часове (българско време)', thLevel: 'Ниво', thDay: 'Ден', thHighest: 'Най-висок Kp',
    slotsNote: issued => `Kp е за 3-часови интервали. Прогноза на NOAA SWPC от ${issued} г.`,
    stormsTitle: 'Магнитни бури', h1: which => `Магнитни бури ${which}`,
    genericTitle: which => `Магнитни бури ${which} – Kp индекс и прогноза по часове`,
    genericDescription: which => `Има ли магнитна буря ${which}: най-високият Kp индекс, прогноза по 3-часови интервали по българско време и нивото на бурята по скалата на NOAA. Обновява се всяка сутрин.`,
    title: (which, when, kp, short) => `Магнитни бури ${which} (${when}) – Kp ${kp}, ${short}`,
    shortLevel: name => name.toLowerCase().replace(' магнитна буря', ' буря'),
    yes: (name, g) => `Да – ${name.toLowerCase()}${g ? ` (${g})` : ''}`, no: 'Не',
    // "опасни дни" (15 Dec 2026, owner): about half of the searches "магнитни бури днес" add "опасни дни"
    question: (which, when, answer, kp) => `Има ли магнитна буря ${which} (${when}) – опасен ден ли е? ${answer}: най-висок Kp ${kp}`,
    peakShort: (from, to) => `, пик ${from}–${to} ч.`,
    otherShort: (other, kp, short) => ` ${other}: Kp ${kp}, ${short}.`,
    tail: ' Kp по часове по данни на NOAA, обновява се всяка сутрин.',
    summary: ({ label, longDate, storm, name, g, quiet, kp, top }) => `${label}, ${longDate}, NOAA очаква ${storm ? `<strong>магнитна буря</strong> – ${name.toLowerCase()}${g ? ` (${g})` : ''}` : quiet ? '<strong>спокойно</strong> геомагнитно поле' : `<strong>${name.toLowerCase()}</strong>, но не магнитна буря`}. Най-високият Kp индекс за деня е ${kp}${top ? `, а пикът е между ${top[0]} и ${top[1]} ч. българско време` : ''}.`,
    quietDay: which => ` „Опасни дни“ наричат дните с магнитна буря (Kp 5 и повече); ${which} не е такъв ден по прогнозата на NOAA.`,
    health: ' „Опасни дни“ наричат дните с магнитна буря (Kp 5 и повече). Повечето хора не усещат нищо; изследванията за здравето са наблюдателни и показват слаба връзка – вижте <a href="/magnitni-buri/zdrave/">магнитни бури и здраве</a>.',
    about: 'Магнитна буря има при Kp индекс 5 и повече (G1 по скалата на NOAA). При Kp 4 полето е неспокойно, но това още не е буря. Прогнозата идва от Центъра за космическо време на NOAA и се обновява тук всяка сутрин; моментната стойност е в полето по-долу.'
  },
  en: {
    locale: 'en-GB', which: ['today', 'tomorrow'], label: ['Today', 'Tomorrow'], ahead: ['The next days', 'After that'],
    noForecast: which => `NOAA has not published the forecast for ${which} yet.`,
    noForecastCard: 'NOAA has not published the forecast yet.',
    peak: (from, to) => `The peak is between <strong>${from}</strong> and <strong>${to}</strong> (Bulgarian time, EET).`,
    byHours: label => `${label} by the hour →`,
    hoursH: which => `Kp index by the hour ${which}`,
    thHours: 'Hours (Bulgarian time)', thLevel: 'Level', thDay: 'Day', thHighest: 'Highest Kp',
    slotsNote: issued => `Kp is given for 3-hour intervals. NOAA SWPC forecast of ${issued}.`,
    stormsTitle: 'Magnetic storms', h1: which => `Magnetic storms ${which}`,
    genericTitle: which => `Magnetic storms ${which} – Kp index and hourly forecast`,
    genericDescription: which => `Is there a magnetic storm ${which}? The highest Kp index, the forecast in 3-hour intervals and the storm level on the NOAA scale. Updated every morning.`,
    title: (which, when, kp, short) => `Magnetic storms ${which} (${when}) – Kp ${kp}, ${short}`,
    shortLevel: name => name.toLowerCase().replace(' geomagnetic storm', ' storm'),
    yes: (name, g) => `Yes – ${name.toLowerCase()}${g ? ` (${g})` : ''}`, no: 'No',
    question: (which, when, answer, kp) => `Is there a magnetic storm ${which} (${when})? ${answer}: highest Kp ${kp}`,
    peakShort: (from, to) => `, peak ${from}–${to}.`,
    otherShort: (other, kp, short) => ` ${other}: Kp ${kp}, ${short}.`,
    tail: ' Hourly Kp from NOAA, updated every morning.',
    summary: ({ label, longDate, storm, name, g, quiet, kp, top }) => `${label}, ${longDate}, NOAA expects ${storm ? `<strong>a magnetic storm</strong> – ${name.toLowerCase()}${g ? ` (${g})` : ''}` : quiet ? 'a <strong>quiet</strong> geomagnetic field' : `<strong>${name.toLowerCase()}</strong> conditions, but not a magnetic storm`}. The highest Kp index of the day is ${kp}${top ? `, with the peak between ${top[0]} and ${top[1]} Bulgarian time (EET)` : ''}.`,
    health: ' Most people feel nothing.',
    about: 'A magnetic storm means a Kp index of 5 or more (G1 on the NOAA scale). At Kp 4 the field is unsettled, but this is not a storm yet. The forecast comes from the NOAA Space Weather Prediction Center and is updated here every morning; the current value is in the box below. Magnetic storms are global: the Kp index is the same for all of Europe.'
  },
  // Romania has the same time as Bulgaria (EET), so the hours are simply "ora României"
  ro: {
    locale: 'ro-RO', which: ['azi', 'mâine'], label: ['Azi', 'Mâine'], ahead: ['Zilele următoare', 'După aceea'],
    noForecast: which => `NOAA nu a publicat încă prognoza pentru ${which}.`,
    noForecastCard: 'NOAA nu a publicat încă prognoza.',
    peak: (from, to) => `Vârful este între <strong>${from}</strong> și <strong>${to}</strong> (ora României).`,
    byHours: label => `${label} pe ore →`,
    hoursH: which => `Indicele Kp pe ore ${which}`,
    thHours: 'Ore (ora României)', thLevel: 'Nivel', thDay: 'Ziua', thHighest: 'Kp maxim',
    slotsNote: issued => `Kp este dat pe intervale de 3 ore. Prognoza NOAA SWPC din ${issued}.`,
    stormsTitle: 'Furtuni magnetice', h1: which => `Furtuni magnetice ${which}`,
    genericTitle: which => `Furtuni magnetice ${which} – indicele Kp și prognoza pe ore`,
    genericDescription: which => `Este furtună magnetică ${which}? Indicele Kp maxim, prognoza pe intervale de 3 ore, ora României, și nivelul furtunii pe scara NOAA. Actualizat în fiecare dimineață.`,
    title: (which, when, kp, short) => `Furtuni magnetice ${which} (${when}) – Kp ${kp}, ${short}`,
    shortLevel: name => name.toLowerCase().replace(' geomagnetică', ''),
    yes: (name, g) => `Da – ${name.toLowerCase()}${g ? ` (${g})` : ''}`, no: 'Nu',
    question: (which, when, answer, kp) => `Este furtună magnetică ${which} (${when})? ${answer}: Kp maxim ${kp}`,
    peakShort: (from, to) => `, vârf ${from}–${to}.`,
    otherShort: (other, kp, short) => ` ${other}: Kp ${kp}, ${short}.`,
    tail: ' Kp pe ore după NOAA, actualizat în fiecare dimineață.',
    summary: ({ label, longDate, storm, name, g, quiet, kp, top }) => `${label}, ${longDate}, NOAA prognozează ${storm ? `<strong>o furtună magnetică</strong> – ${name.toLowerCase()}${g ? ` (${g})` : ''}` : quiet ? 'un câmp geomagnetic <strong>calm</strong>' : `<strong>${name.toLowerCase()}</strong>, dar nu o furtună magnetică`}. Indicele Kp maxim al zilei este ${kp}${top ? `, cu vârful între ${top[0]} și ${top[1]}, ora României` : ''}.`,
    health: ' Cei mai mulți oameni nu simt nimic.',
    about: 'Furtună magnetică înseamnă un indice Kp de 5 sau mai mult (G1 pe scara NOAA). La Kp 4 câmpul este agitat, dar încă nu este furtună. Prognoza vine de la Centrul de Predicție a Vremii Spațiale NOAA și este actualizată aici în fiecare dimineață; valoarea actuală este în caseta de mai jos. Furtunile magnetice sunt globale: indicele Kp este același pentru toată Europa.'
  },
  // Central European time: the slots of the data (Sofia time) one hour earlier (cetDays)
  de: {
    locale: 'de-DE', which: ['heute', 'morgen'], label: ['Heute', 'Morgen'], ahead: ['Die nächsten Tage', 'Danach'],
    noForecast: which => `Die NOAA hat die Vorhersage für ${which} noch nicht veröffentlicht.`,
    noForecastCard: 'Die NOAA hat die Vorhersage noch nicht veröffentlicht.',
    peak: (from, to) => `Der Höhepunkt liegt zwischen <strong>${from}</strong> und <strong>${to} Uhr</strong> (MEZ).`,
    byHours: label => `${label} nach Stunden →`,
    hoursH: which => `Kp-Index nach Stunden ${which}`,
    thHours: 'Uhrzeit (MEZ)', thLevel: 'Stufe', thDay: 'Tag', thHighest: 'Höchster Kp',
    slotsNote: issued => `Kp wird für 3-Stunden-Intervalle angegeben. Vorhersage des NOAA SWPC vom ${issued}.`,
    stormsTitle: 'Magnetstürme', h1: which => `Sonnensturm und Magnetsturm ${which}`,
    genericTitle: which => `Sonnensturm & Magnetsturm ${which} – Kp-Index nach Stunden`,
    genericDescription: which => `Gibt es ${which} einen Sonnensturm oder Magnetsturm? Der höchste Kp-Index, die Vorhersage in 3-Stunden-Intervallen (MEZ) und die Stufe auf der NOAA-Skala. Jeden Morgen aktualisiert.`,
    title: (which, when, kp, short) => `Sonnensturm & Magnetsturm ${which} (${when}) – Kp ${kp}, ${short}`,
    shortLevel: name => name.replace('Magnetsturm', 'Sturm').replace(/^./, c => c.toLowerCase()),
    yes: (name, g) => `Ja – ${name}${g ? ` (${g})` : ''}`, no: 'Nein',
    question: (which, when, answer, kp) => `Gibt es ${which} (${when}) einen Magnetsturm? ${answer}: höchster Kp ${kp}`,
    peakShort: (from, to) => `, Höhepunkt ${from}–${to} Uhr.`,
    otherShort: (other, kp, short) => ` ${other}: Kp ${kp}, ${short}.`,
    tail: ' Kp nach Stunden laut NOAA, jeden Morgen aktualisiert.',
    summary: ({ label, longDate, storm, name, g, quiet, kp, top }) => `${label}, ${longDate}, erwartet die NOAA ${storm ? `<strong>einen Magnetsturm</strong> – ${name}${g ? ` (${g})` : ''}` : quiet ? 'ein <strong>ruhiges</strong> Erdmagnetfeld' : `<strong>${name.replace(/^./, c => c.toLowerCase())}</strong>, aber keinen Magnetsturm`}. Der höchste Kp-Index des Tages ist ${kp}${top ? `, der Höhepunkt liegt zwischen ${top[0]} und ${top[1]} Uhr MEZ` : ''}.`,
    health: ' Die meisten Menschen spüren nichts.',
    about: 'Ein Magnetsturm beginnt bei einem Kp-Index von 5 (G1 auf der NOAA-Skala). Bei Kp 4 ist das Feld unruhig, aber das ist noch kein Sturm. Die Vorhersage stammt vom Space Weather Prediction Center der NOAA und wird hier jeden Morgen aktualisiert; den aktuellen Wert zeigt das Feld unten. Magnetstürme sind global: Der Kp-Index ist für ganz Europa derselbe.'
  },
  // Polish (16 Dec 2026): Central European time like the German pages (cetDays); the searches are "burza magnetyczna dziś"
  pl: {
    locale: 'pl-PL', which: ['dziś', 'jutro'], label: ['Dziś', 'Jutro'], ahead: ['Kolejne dni', 'Później'],
    noForecast: which => `NOAA nie opublikowała jeszcze prognozy na ${which}.`,
    noForecastCard: 'NOAA nie opublikowała jeszcze prognozy.',
    peak: (from, to) => `Szczyt między <strong>${from}</strong> a <strong>${to}</strong> (czas polski).`,
    byHours: label => `${label} godzina po godzinie →`,
    hoursH: which => `Indeks Kp godzina po godzinie – ${which}`,
    thHours: 'Godziny (czas polski)', thLevel: 'Poziom', thDay: 'Dzień', thHighest: 'Najwyższy Kp',
    slotsNote: issued => `Kp podaje się dla przedziałów 3-godzinnych. Prognoza NOAA SWPC z ${issued}.`,
    stormsTitle: 'Burze magnetyczne', h1: which => `Burza magnetyczna ${which}`,
    genericTitle: which => `Burza magnetyczna ${which} – indeks Kp godzina po godzinie`,
    genericDescription: which => `Czy ${which} jest burza magnetyczna? Najwyższy indeks Kp, prognoza w przedziałach 3-godzinnych (czas polski) i poziom burzy w skali NOAA. Aktualizacja codziennie rano.`,
    title: (which, when, kp, short) => `Burza magnetyczna ${which} (${when}) – Kp ${kp}, ${short}`,
    shortLevel: name => name.replace(' burza magnetyczna', ' burza').replace(/^./, c => c.toLowerCase()),
    yes: (name, g) => `Tak – ${name.toLowerCase()}${g ? ` (${g})` : ''}`, no: 'Nie',
    question: (which, when, answer, kp) => `Czy ${which} (${when}) jest burza magnetyczna? ${answer}: najwyższy Kp ${kp}`,
    peakShort: (from, to) => `, szczyt ${from}–${to}.`,
    otherShort: (other, kp, short) => ` ${other}: Kp ${kp}, ${short}.`,
    tail: ' Kp godzina po godzinie według NOAA, aktualizacja codziennie rano.',
    summary: ({ label, longDate, storm, name, g, quiet, kp, top }) => `${label}, ${longDate}, NOAA prognozuje ${storm ? `<strong>burzę magnetyczną</strong> – ${name.toLowerCase()}${g ? ` (${g})` : ''}` : quiet ? '<strong>spokojne</strong> pole geomagnetyczne' : '<strong>podwyższoną aktywność</strong>, ale nie burzę magnetyczną'}. Najwyższy indeks Kp tego dnia to ${kp}${top ? `, a szczyt przypada między ${top[0]} a ${top[1]} czasu polskiego` : ''}.`,
    health: ' Większość ludzi niczego nie odczuwa.',
    about: 'Burza magnetyczna to indeks Kp 5 lub więcej (G1 w skali NOAA). Przy Kp 4 pole jest niespokojne, ale to jeszcze nie burza. Prognoza pochodzi z Centrum Prognoz Pogody Kosmicznej NOAA i jest tu aktualizowana codziennie rano; bieżąca wartość jest w ramce poniżej. Burze magnetyczne są globalne: indeks Kp jest ten sam dla całej Europy. Zorzę polarną na północy Polski widać zwykle od około Kp 6–7.'
  },
  // Dutch and Italian (24 Dec 2026): Central European time (cetDays)
  nl: {
    locale: 'nl-NL', which: ['vandaag', 'morgen'], label: ['Vandaag', 'Morgen'], ahead: ['De komende dagen', 'Daarna'],
    noForecast: which => `NOAA heeft de verwachting voor ${which} nog niet gepubliceerd.`,
    noForecastCard: 'NOAA heeft de verwachting nog niet gepubliceerd.',
    peak: (from, to) => `De piek ligt tussen <strong>${from}</strong> en <strong>${to} uur</strong> (Nederlandse tijd).`,
    byHours: label => `${label} per uur →`,
    hoursH: which => `Kp-index per 3 uur – ${which}`,
    thHours: 'Tijd (Nederlandse tijd)', thLevel: 'Niveau', thDay: 'Dag', thHighest: 'Hoogste Kp',
    slotsNote: issued => `Kp geldt per blok van 3 uur. Verwachting van NOAA SWPC van ${issued}.`,
    stormsTitle: 'Geomagnetische stormen', h1: which => `Geomagnetische storm ${which}`,
    genericTitle: which => `Geomagnetische storm ${which} – Kp-index per 3 uur`,
    genericDescription: which => `Is er ${which} een geomagnetische storm? De hoogste Kp-index, de verwachting per 3 uur (Nederlandse tijd) en het niveau op de schaal van NOAA. Elke ochtend bijgewerkt.`,
    title: (which, when, kp, short) => `Geomagnetische storm ${which} (${when}) – Kp ${kp}, ${short}`,
    shortLevel: name => name.toLowerCase().replace(' magnetische storm', ' storm'),
    yes: (name, g) => `Ja – ${name.toLowerCase()}${g ? ` (${g})` : ''}`, no: 'Nee',
    question: (which, when, answer, kp) => `Is er ${which} (${when}) een geomagnetische storm? ${answer}: hoogste Kp ${kp}`,
    peakShort: (from, to) => `, piek ${from}–${to} uur.`,
    otherShort: (other, kp, short) => ` ${other}: Kp ${kp}, ${short}.`,
    tail: ' Kp per 3 uur volgens NOAA, elke ochtend bijgewerkt.',
    summary: ({ label, longDate, storm, name, g, quiet, kp, top }) => `${label}, ${longDate}, verwacht NOAA ${storm ? `<strong>een geomagnetische storm</strong> – ${name.toLowerCase()}${g ? ` (${g})` : ''}` : quiet ? 'een <strong>rustig</strong> aardmagnetisch veld' : `<strong>${name.toLowerCase()}</strong>, maar geen geomagnetische storm`}. De hoogste Kp-index van de dag is ${kp}${top ? `, met de piek tussen ${top[0]} en ${top[1]} uur Nederlandse tijd` : ''}.`,
    health: ' De meeste mensen merken er niets van.',
    about: 'Bij een Kp-index van 5 of hoger is er een geomagnetische storm (G1 op de schaal van NOAA), het gevolg van een zonnestorm. Bij Kp 4 is het veld onrustig, maar dat is nog geen storm. De verwachting komt van het Space Weather Prediction Center van NOAA en wordt hier elke ochtend bijgewerkt; de actuele waarde staat in het vak hieronder. De Kp-index is voor heel Europa dezelfde. In Nederland en België is het noorderlicht meestal pas vanaf ongeveer Kp 7 te zien, laag boven de noordelijke horizon.'
  },
  it: {
    locale: 'it-IT', which: ['oggi', 'domani'], label: ['Oggi', 'Domani'], ahead: ['I prossimi giorni', 'Dopo'],
    noForecast: which => `La NOAA non ha ancora pubblicato la previsione per ${which}.`,
    noForecastCard: 'La NOAA non ha ancora pubblicato la previsione.',
    peak: (from, to) => `Il picco è tra le <strong>${from}</strong> e le <strong>${to}</strong> (ora italiana).`,
    byHours: label => `${label} ora per ora →`,
    hoursH: which => `Indice Kp ora per ora – ${which}`,
    thHours: 'Orario (ora italiana)', thLevel: 'Livello', thDay: 'Giorno', thHighest: 'Kp massimo',
    slotsNote: issued => `Il Kp è indicato per intervalli di 3 ore. Previsione NOAA SWPC del ${issued}.`,
    stormsTitle: 'Tempeste magnetiche', h1: which => `Tempeste magnetiche ${which}`,
    genericTitle: which => `Tempeste magnetiche ${which} – indice Kp ora per ora`,
    genericDescription: which => `C’è una tempesta magnetica ${which}? L’indice Kp massimo, la previsione per intervalli di 3 ore (ora italiana) e il livello sulla scala NOAA. Aggiornato ogni mattina.`,
    title: (which, when, kp, short) => `Tempeste magnetiche ${which} (${when}) – Kp ${kp}, ${short}`,
    shortLevel: name => name.toLowerCase().replace('tempesta magnetica', 'tempesta'),
    yes: (name, g) => `Sì – ${name.toLowerCase()}${g ? ` (${g})` : ''}`, no: 'No',
    question: (which, when, answer, kp) => `C’è una tempesta magnetica ${which} (${when})? ${answer}: Kp massimo ${kp}`,
    peakShort: (from, to) => `, picco ${from}–${to}.`,
    otherShort: (other, kp, short) => ` ${other}: Kp ${kp}, ${short}.`,
    tail: ' Kp ora per ora dai dati NOAA, aggiornato ogni mattina.',
    summary: ({ label, longDate, storm, name, g, quiet, kp, top }) => `${label}, ${longDate}, la NOAA prevede ${storm ? `<strong>una tempesta magnetica</strong> – ${name.toLowerCase()}${g ? ` (${g})` : ''}` : quiet ? 'un campo geomagnetico <strong>calmo</strong>' : `<strong>${name.toLowerCase()}</strong>, ma non una tempesta magnetica`}. L’indice Kp massimo della giornata è ${kp}${top ? `, con il picco tra le ${top[0]} e le ${top[1]}, ora italiana` : ''}.`,
    health: ' La maggior parte delle persone non avverte nulla.',
    about: 'Si parla di tempesta magnetica con un indice Kp di 5 o più (G1 sulla scala NOAA). Con Kp 4 il campo è agitato, ma non è ancora una tempesta. La previsione è del centro di meteorologia spaziale della NOAA e viene aggiornata qui ogni mattina; il valore attuale è nel riquadro qui sotto. Le tempeste magnetiche sono globali: l’indice Kp è lo stesso per tutta l’Europa. In Italia l’aurora si vede di rado, di solito con Kp 8–9.'
  }
};
const L = (lang, url) => I18N.localUrl(lang, url);
// The 3-hour interval of the highest Kp of a day (the first one when several are equal), Sofia time
function peak(day) {
  const slots = (day && day.slots) || [];
  if (!slots.length) return null;
  return slots.reduce((best, slot) => (slot[2] > best[2] ? slot : best), slots[0]);
}
const shortLevel = name => name.toLowerCase().replace(' магнитна буря', ' буря');
const STORM_STYLE = `  <style>
    .storm-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; margin: 14px 0; }
    .storm-card { display: block; padding: 14px 16px; border-radius: 12px; border: 1px solid var(--card-border, rgba(255, 255, 255, 0.15)); background: var(--card-bg, rgba(255, 255, 255, 0.06)); color: inherit; text-decoration: none; }
    a.storm-card:hover { border-color: var(--gold, #ffd700); }
    .storm-card.is-current { border-color: var(--gold, #ffd700); }
    .storm-card h2 { margin: 0 0 6px; font-size: 1.05em; }
    .storm-card .storm-kp { font-size: 2.2em; font-weight: 700; line-height: 1.1; }
    .storm-card .storm-badge { display: inline-block; margin-left: 8px; padding: 2px 10px; border-radius: 999px; font-size: 0.9em; font-weight: 600; color: #162447; vertical-align: middle; }
    .storm-card p { margin: 6px 0 0; font-size: 0.95em; }
  </style>
`;

// The German pages give the hours in Central European time, one hour behind the Sofia time of the data
const hourBack = hhmm => `${String((Number(hhmm.slice(0, 2)) + 23) % 24).padStart(2, '0')}${hhmm.slice(2)}`;
// The days of the German and Polish pages in Central European time (19 Dec 2026, after an outside audit): the slots of
// the data are Sofia time, one hour later. In winter every NOAA slot (00, 03 … 21 UTC) starts on the same calendar day
// in Sofia and in Berlin, so only the hours move. In summer (EEST, UTC+3) the slot of 21 UTC starts at 00:00 in Sofia
// (the next day) but at 23:00 in Berlin (the day before): it goes back to its Central European day, and that day's
// highest Kp is taken again from its slots.
const CET_LANGS = ['de', 'pl', 'nl', 'it'];
function cetDays(days) {
  const back = ([from, to, kp]) => [hourBack(from), hourBack(to), kp];
  return days.map((day, i) => {
    if (!day || !day.slots || !day.slots.length) return day;
    const own = day.slots.filter(slot => slot[0] !== '00:00').map(back);
    const next = days[i + 1] && days[i + 1].slots ? days[i + 1].slots.filter(slot => slot[0] === '00:00').map(back) : [];
    if (own.length === day.slots.length && !next.length) return { ...day, slots: own };
    const slots = own.concat(next);
    return slots.length ? { ...day, slots, kp: Math.max(...slots.map(slot => slot[2])) } : { ...day, slots: [] };
  });
}
const daysIn = (data, lang) => (CET_LANGS.includes(lang) ? cetDays(data.days || []) : data.days || []);
const dateIn = (lang, iso, options) => new Date(iso + 'T12:00:00Z').toLocaleDateString(DAY[lang].locale, { timeZone: 'UTC', ...options });
const dayUrl = (lang, index) => L(lang, index === 0 ? '/magnitni-buri/dnes/' : '/magnitni-buri/utre/');

function dayCard(data, index, current, lang = 'bg') {
  const W = DAY[lang];
  const day = daysIn(data, lang)[index];
  const label = W.label[index];
  const url = dayUrl(lang, index);
  if (!day) return `      <div class="storm-card"><h2>${label}</h2><p>${W.noForecastCard}</p></div>`;
  const [, , g] = level(day.kp);
  const name = levelName(day.kp, lang);
  const top = peak(day);
  const color = levelColor(day.kp);
  const inner = `<h2>${label}, ${dateIn(lang, day.day, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        <span class="storm-kp" style="color:${color}">Kp ${kpText(day.kp)}</span><span class="storm-badge" style="background:${color}">${name}${g ? ` (${g})` : ''}</span>
        ${top ? `<p>${W.peak(top[0], top[1])}</p>` : ''}${current ? '' : `<p>${W.byHours(label)}</p>`}`;
  return current
    ? `      <div class="storm-card is-current" aria-current="page">${inner}</div>`
    : `      <a class="storm-card" href="${url}">${inner}</a>`;
}

// Title and description with the numbers of the day: the places that change every morning sit between
// <!-- volatile --> marks, which build-sitemap.js leaves out of the hash (the lastmod does not move every day)
const volatile = (html, pattern) => html.replace(pattern, m => `<!-- volatile -->${m}<!-- /volatile -->`);

function dayPage(data, index, lang = 'bg') {
  const W = DAY[lang];
  const which = W.which[index];
  const other = W.label[1 - index];
  const url = index === 0 ? '/magnitni-buri/dnes/' : '/magnitni-buri/utre/';
  const here = L(lang, url);
  const day = daysIn(data, lang)[index];
  const otherDay = daysIn(data, lang)[1 - index];
  const [, , g] = day ? level(day.kp) : [];
  const name = day ? levelName(day.kp, lang) : '';
  const top = peak(day);
  const when = day ? dateIn(lang, day.day, { day: 'numeric', month: 'long' }) : '';
  const storm = day && Math.round(day.kp) >= 5;
  const summary = day
    ? W.summary({ label: W.label[index], longDate: dateIn(lang, day.day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), storm, name, g, quiet: level(day.kp)[0] === 0, kp: kpText(day.kp), top })
    : W.noForecast(which);
  const issued = dateIn(lang, data.issued, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '');
  const slots = day && day.slots && day.slots.length ? `
    <section class="info-card">
      <h2>${W.hoursH(which)}</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>${W.thHours}</th><th>Kp</th><th>${W.thLevel}</th></tr></thead>
        <tbody>
${day.slots.map(([from, to, kp]) => `          <tr><td>${from}–${to}</td><td style="white-space:nowrap">${kpCell(kp, kpText(kp))}</td><td><span style="color:${levelColor(kp)}">●</span> ${levelName(kp, lang)}</td></tr>`).join('\n')}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">${W.slotsNote(issued)}</p>
    </section>` : '';
  const next = data.days.slice(index + 1, index + 3);
  const ahead = next.length ? `
    <section class="info-card">
      <h2>${W.ahead[index]}</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>${W.thDay}</th><th>${W.thHighest}</th><th>${W.thLevel}</th></tr></thead>
        <tbody>
${next.map(d => `          <tr><td>${dateIn(lang, d.day, { weekday: 'long', day: 'numeric', month: 'long' })}</td><td style="white-space:nowrap">${kpCell(d.kp, kpText(d.kp))}</td><td><span style="color:${levelColor(d.kp)}">●</span> ${levelName(d.kp, lang)}</td></tr>`).join('\n')}
        </tbody>
      </table>
      </div>
    </section>` : '';

  // Title and description of the day (the generic ones when NOAA has no forecast)
  let title = W.genericTitle(which);
  let description = W.genericDescription(which);
  if (day) {
    title = W.title(which, when, kpText(day.kp), W.shortLevel(name));
    const answer = storm ? W.yes(name, g) : W.no;
    const parts = [
      W.question(which, when, answer, kpText(day.kp)),
      top ? W.peakShort(top[0], top[1]) : '.',
      otherDay ? W.otherShort(other, kpText(otherDay.kp), W.shortLevel(levelName(otherDay.kp, lang))) : '',
      W.tail
    ];
    // as much as fits in 155 characters, from the end
    description = parts.join('');
    for (let i = parts.length - 1; description.length > 155 && i >= 2; i--) description = parts.slice(0, i).join('');
    if (description.length > 155) description = parts.slice(0, 2).join('');
  }

  const cards = day ? `
    <!-- volatile -->
    <div class="storm-cards">
${dayCard(data, index, true, lang)}
${dayCard(data, 1 - index, false, lang)}
    </div>
    <!-- /volatile -->` : '';
  const hub = L(lang, '/magnitni-buri/');
  let html = page({
    lang,
    multi: true,
    langs: DAY_LANGS,
    url,
    title,
    image: '/images/cards/storm.png',
    description,
    head: STORM_STYLE,
    jsonLd: breadcrumbs([['Weather Pulse', L(lang, '/')], [W.stormsTitle, hub], [W.h1(which), here]]) + Photos.webPageJson('aurora', here, W.h1(which), lang),
    body: `    <p class="breadcrumbs"><a href="${hub}">${W.stormsTitle}</a> › ${which}</p>
    <h1>${W.h1(which)}</h1>
    <div data-share></div>${cards}
    <section class="info-card">
      <!-- volatile -->
      <p class="storm-intro">${summary}</p>${day ? `
      <p>${meaning(day.kp, lang)}${storm ? W.health : W.quietDay ? W.quietDay(which) : ''}</p>` : ''}
      <!-- /volatile -->
      <p>${W.about}</p>
    </section>
<!-- volatile -->${slots}${ahead}
<!-- /volatile -->
    ${Photos.figure('aurora', lang)}
${kpWidget(lang)}
${links(here, data, lang)}`,
    scripts: `<script src="/js/share.js?v=${VERSION.share}" defer></script>\n`
  });
  // the numbers in the head change every morning too
  html = volatile(html, /<title>[^<]*<\/title>/);
  html = volatile(html, /<meta name="description" content="[^"]*">/);
  html = volatile(html, /<meta property="og:title" content="[^"]*">/);
  html = volatile(html, /<meta property="og:description" content="[^"]*">/);
  return html;
}

// ---- The storm days of a month, one heading each (19 Dec 2026, owner: "always ahead") ----
// On 18 Dec iskra.bg's "Магнитни бури на 19 декември 2026 г." passed our month page for a day: people search a single
// day too, and news sites write one article per day. So the current and future month pages have one heading per storm
// day (with an id Google can link to): measured storms, the 3-day forecast (with the peak and the link to today or
// tomorrow by the hour) and, apart, the possible storms of the 27-day outlook. The heading carries the rounded Kp and
// the level (they change only with the storm days, like the title); the peak hours (they move with every NOAA update) and the
// link to today/tomorrow sit between volatile marks. No new pages.
const MONTH_SLUG_BG = ['yanuari', 'fevruari', 'mart', 'april', 'may', 'yuni', 'yuli', 'avgust', 'septemvri', 'oktomvri', 'noemvri', 'dekemvri'];
const stormAnchor = iso => `buria-${Number(iso.slice(8, 10))}-${MONTH_SLUG_BG[Number(iso.slice(5, 7)) - 1]}`;
function stormDaysSection(data, days, name) {
  const storms = days.filter(d => Math.round(d.kp) >= 5);
  if (!storms.length) return '';
  const today = data.issued.slice(0, 10), tomorrow = addDays(today, 1);
  const long = iso => date(iso, { day: 'numeric', month: 'long', year: 'numeric' });
  const item = d => {
    const kp = Math.round(d.kp);
    const [, levelName, g] = level(d.kp);
    const when = `${long(d.day)} (${date(d.day, { weekday: 'long' })})`;
    if ('ap' in d) return `      <h3 id="${stormAnchor(d.day)}">Възможна магнитна буря на ${long(d.day)} – Kp ${kp}</h3>
      <p>По 27-дневната прогноза на NOAA за ${when} се очаква Kp ${kp}${g ? ` (${g})` : ''}. Тази прогноза е ориентировъчна: бурята обикновено се потвърждава или отпада 1–3 дни преди деня, когато влезе в 3-дневната прогноза.</p>`;
    if (d.observed) return `      <h3 id="${stormAnchor(d.day)}">Магнитна буря на ${long(d.day)} – Kp ${kp}, ${shortLevel(levelName)}${g ? ` (${g})` : ''}</h3>
      <p>Измерено: най-високият 3-часов Kp индекс на ${when} е ${kpText(d.kp)} по данни на NOAA.</p>`;
    const forecast = data.days.find(f => f.day === d.day);
    const top = peak(forecast);
    // today/tomorrow moves every day: between volatile marks, like the peak
    const link = d.day === today ? '<!-- volatile --> <a href="/magnitni-buri/dnes/">Kp по часове днес →</a><!-- /volatile -->'
      : d.day === tomorrow ? '<!-- volatile --> <a href="/magnitni-buri/utre/">Kp по часове утре →</a><!-- /volatile -->' : '';
    return `      <h3 id="${stormAnchor(d.day)}">Магнитна буря на ${long(d.day)} – Kp ${kp}, ${shortLevel(levelName)}${g ? ` (${g})` : ''}</h3>
      <p>По 3-дневната прогноза на NOAA за ${when}.${top ? `<!-- volatile --> Най-силна между ${top[0]} и ${top[1]} ч. (Kp ${kpText(top[2])}).<!-- /volatile -->` : ''}${link}</p>`;
  };
  return `
    <section class="info-card storm-days">
      <h2>Дни с магнитна буря през ${name}</h2>
${storms.map(item).join('\n')}
    </section>`;
}

// A quiet month (24 Dec 2026, owner: "prepare the January page"): without a storm the page said only "Няма прогнозирана
// магнитна буря" and the most active days were lost in the table. The days with Kp 4 (rounded) from today on, 3-day
// forecast or 27-day outlook, always "без буря". Current and next month only; volatile: they come and go with the forecast.
const activeAhead = (data, days) => days.filter(d => !d.observed && d.day >= data.issued.slice(0, 10) && Math.round(d.kp) === 4);
function activeDaysSection(data, days, name) {
  const active = activeAhead(data, days);
  if (!active.length || days.some(d => Math.round(d.kp) >= 5)) return '';
  const long = iso => date(iso, { day: 'numeric', month: 'long', year: 'numeric' });
  const item = d => `      <h3 id="aktiven-${Number(d.day.slice(8))}-${MONTH_SLUG_BG[Number(d.day.slice(5, 7)) - 1]}">${long(d.day)} – Kp 4, повишена активност, без буря</h3>
      <p>${'ap' in d ? 'По ориентировъчната 27-дневна прогноза' : 'По 3-дневната прогноза'} на NOAA за ${long(d.day)} (${date(d.day, { weekday: 'long' })}) се очаква Kp ${kpText(d.kp)}. Магнитна буря има от Kp 5.${'ap' in d ? ' Дали ще се усили, става ясно 1–3 дни преди деня.' : ''}</p>`;
  return `
    <!-- volatile --><section class="info-card storm-days">
      <h2>Най-активни дни през ${name}</h2>
${active.map(item).join('\n')}
    </section><!-- /volatile -->`;
}

// The end of the month the forecast does not reach yet: said plainly instead of a table that just stops
function notYet(data, month, days) {
  const last = days.length ? days[days.length - 1].day : '';
  const end = addDays(addDays(month + '-28', 5).slice(0, 7) + '-01', -1);
  if (!last || last >= end || month < data.issued.slice(0, 7)) return '';
  const from = addDays(last, 1);
  const span = from === end ? date(end, { day: 'numeric', month: 'long' }) : `${Number(from.slice(8))}–${date(end, { day: 'numeric', month: 'long' })}`;
  return `<!-- volatile --> За ${span} прогнозата още не стига; дните се добавят тук, щом NOAA я обнови (всяка седмица).<!-- /volatile -->`;
}

// Lead with the next forecast event, never a historical storm or an assumed forecast for missing days.
function monthForecastLead(data, days) {
  const today = data.issued.slice(0, 10);
  const ahead = days.filter(d => !d.observed && d.day >= today);
  if (!ahead.length) return '';
  const next = ahead.find(d => Math.round(d.kp) >= 5);
  if (!next) return `
    <section class="info-card month-forecast-lead">
      <h2>Прогноза за магнитни бури</h2>
      <p class="month-lead-date">Няма прогнозирана магнитна буря</p>${((active) => active.length && active.length <= 3 ? `
      <!-- volatile --><p class="month-lead-reading">Най-активни дни: <strong>${active.map(d => Number(d.day.slice(8))).join(', ').replace(/, (\d+)$/, ' и $1')} ${date(active[0].day, { month: 'long' })}</strong> (Kp 4, без буря)</p><!-- /volatile -->` : '')(activeAhead(data, days))}
      <p class="month-lead-source">По наличната прогноза на NOAA до ${date(ahead[ahead.length - 1].day, { day: 'numeric', month: 'long' })}.</p>
    </section>`;
  const [, name, g] = level(next.kp);
  const longRange = 'ap' in next;
  const forecast = longRange ? null : data.days.find(d => d.day === next.day);
  const top = peak(forecast);
  return `
    <section class="info-card month-forecast-lead">
      <h2>${longRange ? 'Следваща възможна магнитна буря' : 'Следваща очаквана магнитна буря'}</h2>
      <p class="month-lead-date"><time datetime="${next.day}">${date(next.day, { day: 'numeric', month: 'long' })}</time></p>
      <p class="month-lead-reading"><strong>Kp ${kpText(next.kp)}</strong><span style="color:${levelColor(next.kp)}">●</span> <span>${name}${g ? ` (${g})` : ''}</span></p>
      <p class="month-lead-source">${longRange ? 'Ориентировъчна 27-дневна прогноза на NOAA.' : '3-дневна прогноза на NOAA.'}${top ? ` Пик: ${top[0]}–${top[1]} ч. (българско време).` : ''} <a href="#${stormAnchor(next.day)}">Подробности →</a></p>
    </section>`;
}

// When NOAA's numbers last changed (`updated` in storms-data.json, written by build-storms.js), in Sofia time: the
// visible line and the dateModified of the Bulgarian month page (23 Dec 2026, owner: news sites above us carried
// "9 hours ago", our result had no age). null until build-storms.js has written it: then only the date, never a made-up hour.
function updatedAt(data) {
  const time = new Date(data.updated || NaN);
  if (isNaN(time)) return null;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset' }).formatToParts(time).map(x => [x.type, x.value]));
  const day = `${p.year}-${p.month}-${p.day}`;
  return { iso: `${day}T${p.hour}:${p.minute}:00${p.timeZoneName.replace('GMT', '') || '+00:00'}`, text: `${date(day, { day: 'numeric', month: 'long' })}, ${p.hour}:${p.minute} ч.` };
}

// The next storm of the 3-day forecast in the description of the month page: its peak hours and the day after it.
// `single`: it is the only storm day named before it, so its date is not repeated.
function stormDetail(data, single) {
  const today = data.issued.slice(0, 10);
  const next = data.days.findIndex(d => d.day >= today && Math.round(d.kp) >= 5);
  if (next < 0) return '';
  const long = iso => date(iso, { day: 'numeric', month: 'long' });
  const top = peak(data.days[next]);
  const hour = text => Number(text.slice(0, 2));
  const after = data.days.slice(next + 1).find(d => Math.round(d.kp) < 5);
  return `${top ? `, пик ${single ? '' : `на ${long(data.days[next].day)} `}${hour(top[0])}–${hour(top[1])} ч.` : ''}${after ? `; ${long(after.day)} – ${Math.round(after.kp) === 4 ? 'повишена активност, ' : ''}без буря` : ''}`;
}

// ---- A month ----
function monthPage(data, month) {
  const url = monthUrl(month + '-01');
  const name = monthTitle(month + '-01');
  const days = Object.entries(data.history).filter(([d]) => d.startsWith(month)).map(([day, kp]) => ({ day, kp, observed: true }));
  const known = new Set(days.map(d => d.day));
  // the 3-day forecast (every 3 hours) is better than the 27-day outlook for the days it covers
  data.days.filter(d => d.day.startsWith(month) && !known.has(d.day)).forEach(d => { days.push({ day: d.day, kp: d.kp }); known.add(d.day); });
  (data.outlook || []).filter(d => d.day.startsWith(month) && !known.has(d.day)).forEach(d => days.push({ day: d.day, kp: d.kp, ap: d.ap }));
  days.sort((a, b) => a.day.localeCompare(b.day));
  const storms = days.filter(d => Math.round(d.kp) >= 5);
  // The title names only measured storms and the 3-day forecast; the 27-day outlook (days with `ap`) is only
  // indicative, so it gets its own sentence in the description
  const sure = storms.filter(d => !('ap' in d)), maybe = storms.filter(d => 'ap' in d);
  const maxKp = sure.reduce((max, d) => Math.max(max, d.kp), 0);
  // "12, 13 и 20 ноември"
  const dayList = list => {
    const numbers = list.map(d => Number(d.day.slice(8)));
    return list.length ? (numbers.length > 1 ? `${numbers.slice(0, -1).join(', ')} и ${numbers[numbers.length - 1]}` : `${numbers[0]}`) + ' ' + date(list[0].day, { month: 'long' }) : '';
  };
  const stormDays = dayList(sure);
  const maybeText = maybe.length ? ` Възможна буря по 27-дневната прогноза: ${dayList(maybe)}.` : '';
  // the active days (Kp 4, rounded) of the 3-day forecast, from the day of the data on
  const active = days.filter(d => !d.observed && !('ap' in d) && Math.round(d.kp) === 4 && d.day >= data.issued.slice(0, 10));
  // A quiet month without active days or a possible storm (21 Dec 2026, owner): the snippet said only "засега без
  // измерена буря", and in the first days of December the page stood at position 5 with a CTR of 7–13 %; so it names
  // the most active days of the 27-day outlook (Kp 4 rounded, at most 3 days, from the day of the data on), "без буря"
  const outlookTop = (() => {
    const ahead = days.filter(d => 'ap' in d && d.day >= data.issued.slice(0, 10) && Math.round(d.kp) === 4);
    return ahead.length && ahead.length <= 3 ? ahead : [];
  })();
  const outlookText = !active.length && !maybe.length && outlookTop.length ? `най-активни дни по 27-дневната прогноза на NOAA – ${dayList(outlookTop)} (Kp 4, без буря)` : '';
  const quietDescription = () => {
    const lead = [active.length && `Повишена активност (Kp 4) на ${dayList(active)}`, maybe.length && `възможна буря на ${dayList(maybe)} по 27-дневната прогноза`, outlookText].filter(Boolean).join(', ');
    return `Опасни дни (магнитни бури) през ${name}: ${lead ? `${lead.charAt(0).toLowerCase()}${lead.slice(1)}; ` : ''}засега без измерена буря. Kp индекс за всеки ден по данни и прогноза на NOAA.`;
  };
  const past = days.filter(d => d.observed);
  const future = days.filter(d => !d.observed);
  const nothing = !days.length;
  const thisMonth = data.issued.slice(0, 7);
  const prev = addDays(month + '-01', -1), next = addDays(month + '-28', 5).slice(0, 7);
  const updated = month >= thisMonth ? updatedAt(data) : null;
  const detail = month >= thisMonth && sure.some(d => !d.observed) ? stormDetail(data, sure.length === 1) : '';
  const parts = [past.length && 'за изминалите дни – измереният най-висок Kp индекс по данни на NOAA', future.length && 'за предстоящите – прогнозата на NOAA'].filter(Boolean);
  // The first sentence answers the search (Google showed it as the snippet, Dec 2026): sure storms and the
  // 27-day outlook kept apart, as in the title and description, and the date of the data
  const issuedText = date(data.issued, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '');
  const intro = nothing ? `Магнитни бури през ${name} г.: прогнозата на NOAA за този месец още не стига дотук. Тя се обновява всяка седмица и дните с буря (Kp 5 и повече) се отбелязват тук автоматично; Kp индексът за днес и утре е на <a href="/magnitni-buri/dnes/">страницата за днес</a>.` : `Магнитни бури през ${name} г. по дни: ${sure.length ? `магнитна буря (Kp 5 и повече) на ${stormDays}, Kp до ${kpText(maxKp)}.` : 'засега няма измерена буря и няма буря в 3-дневната прогноза.'}${maybe.length ? ` Възможна буря по 27-дневната прогноза на NOAA: ${dayList(maybe)}.` : ''}${!sure.length && outlookText ? ` ${outlookText.charAt(0).toUpperCase()}${outlookText.slice(1)}.` : ''} За изминалите дни – измереният Kp индекс, за предстоящите – прогнозата на NOAA (обновено на ${issuedText} г.).${month < thisMonth ? '' : ' Kp по часове: <a href="/magnitni-buri/dnes/">магнитни бури днес</a> и <a href="/magnitni-buri/utre/">утре</a>.'} „Опасни дни“ наричат дните с магнитна буря (Kp 5 и повече); изследванията за здравето показват слаба връзка – <a href="/magnitni-buri/zdrave/">какво е известно</a>.`;
  const html = page({
    lang: 'bg',
    multi: true,
    langs: MONTH_LANGS.filter(code => inMonth(code, month)),
    url,
    mobilePriority: month >= thisMonth ? 'mobile-storm-month' : '',
    // the storm days in the title and first in the description (Nov 2026: "магнитни бури ноември 2026" had 614
    // impressions at position 8 and a CTR of 2 %); they change only when the data does, not every day
    // "година": Dec 2026, "магнитни бури декември 2026 година" was searched too and Google wrote "Missing: година"
    title: nothing ? `Магнитни бури ${name} година – прогноза по дни` : sure.length && sure.length <= 4 ? `Магнитни бури ${name} година – буря на ${stormDays}`
      : sure.length ? `Магнитни бури ${name} година – ${sure.length} дни с буря (Kp до ${kpText(maxKp)})`
      : `Магнитни бури ${name} година – календар по дни`,
    // What comes first (13 Dec 2026, owner): on quiet weeks the snippet said "Засега няма дни с магнитна буря",
    // while news sites above us led with the next active day and the possible storm; so without a storm the
    // description starts with the active days (Kp 4) of the 3-day forecast and the possible storm of the outlook
    description: nothing ? `Магнитни бури през ${name}: Kp индекс за всеки ден и дните с буря по прогнозата на NOAA за 27 дни. Страницата се обновява всяка седмица.`
      : sure.length ? `Опасни дни (магнитни бури) през ${name}: ${stormDays} (Kp до ${kpText(maxKp)})${detail ? `${detail}${detail.endsWith('.') ? '' : '.'}${maybeText} Kp индекс по дни от NOAA.` : `.${maybeText} Kp индекс за всеки ден по данни и прогноза на NOAA.`}`
      : quietDescription(),
    // the date of the data, so search results can show how fresh the page is (between volatile marks below)
    jsonLd: breadcrumbs([['Weather Pulse', '/'], ['Магнитни бури', '/magnitni-buri/'], [`Магнитни бури ${name}`, url]]) +
      `  <!-- volatile --><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: `Магнитни бури през ${name}`, url: `https://weatherpulse.eu${url}`, inLanguage: 'bg', dateModified: updated ? updated.iso : data.issued.slice(0, 10), ...(month < thisMonth ? {} : { primaryImageOfPage: Photos.imageObject('aurora') }) })}</script><!-- /volatile -->\n`,
    body: `    <p class="breadcrumbs"><a href="/magnitni-buri/">Магнитни бури</a> › ${name}</p>
    <h1>Магнитни бури през ${name}</h1>${month < thisMonth ? `
    <section class="info-card">
      <p><strong>Това е архив за ${name}.</strong> Какво е сега: <a href="${monthUrl(thisMonth + '-01')}">магнитни бури през ${monthTitle(thisMonth + '-01')}</a> · <a href="/magnitni-buri/dnes/">магнитни бури днес</a> · <a href="/magnitni-buri/">Kp индекс в момента</a>.</p>
    </section>` : ''}
${month >= thisMonth ? monthForecastLead(data, days) + (updated ? `
    <!-- volatile --><p class="storm-updated" style="text-align:center;margin:0 12px 14px">Обновено: <time datetime="${updated.iso}">${updated.text}</time> по данни на NOAA</p><!-- /volatile -->` : '') : `
    <p class="storm-intro">${intro}</p>
    ${TodayPanel.panel({ lang: 'bg', topic: 'storm-month' })}`}${nextMonthNote(data, month, 'bg')}
${nothing ? '' : `
    <section class="info-card${month >= thisMonth ? ' month-kp-calendar' : ''}">
      <h2>Kp индекс по дни – ${name}</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Дата</th><th>Ден</th><th>Kp</th><th>Ниво</th><th>${month >= thisMonth ? 'Данни' : ''}</th></tr></thead>
        <tbody>
${days.map(d => `          <tr${Math.round(d.kp) >= 5 ? ' class="weekend"' : ''}><td>${date(d.day, { day: 'numeric', month: 'long' })}</td><td>${date(d.day, { weekday: 'long' })}</td><td style="white-space:nowrap">${kpCell(d.kp, kpText(d.kp))}</td><td><span style="color:${levelColor(d.kp)}">●</span> ${level(d.kp)[1]}</td><td>${d.observed ? 'измерено' : 'прогноза'}</td></tr>`).join('\n')}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Измерено: най-високият 3-часов Kp за деня (оценка на NOAA). Прогноза: 3-дневната и 27-дневната прогноза на NOAA SWPC от ${date(data.issued, { day: 'numeric', month: 'long', year: 'numeric' })} Прогнозата за повече от 3 дни напред се основава на въртенето на Слънцето (27 дни) и е ориентировъчна.${notYet(data, month, days)}</p>
    </section>`}${month >= thisMonth ? `
    <p class="storm-intro">${intro}</p>${stormDaysSection(data, days, name)}${activeDaysSection(data, days, name)}
    ${TodayPanel.panel({ lang: 'bg', topic: 'storm-month' })}${moonNote(data, month)}` : ''}
    <p class="city-actions">${monthsOf(data).includes(prev.slice(0, 7)) ? `<a class="btn" href="${monthUrl(prev)}">← ${monthTitle(prev)}</a> ` : ''}${monthsOf(data).includes(next) ? `<a class="btn" href="${monthUrl(next + '-01')}">${monthTitle(next + '-01')} →</a>` : ''}</p>
${month < thisMonth ? '' : '    ' + Photos.figure('aurora') + '\n'}${KP_WIDGET}
${links(url, data)}`,
    scripts: TodayPanel.scripts(VERSION)
  });
  // the peak and the day after move with NOAA's updates: not new content for the sitemap (the title carries the storm days)
  return detail ? volatile(volatile(html, /<meta name="description" content="[^"]*">/), /<meta property="og:description" content="[^"]*">/) : html;
}


// The days of a month: measured, then the 3-day forecast, then the 27-day outlook (days with `ap`)
function monthDays(data, month) {
  const days = Object.entries(data.history).filter(([d]) => d.startsWith(month)).map(([day, kp]) => ({ day, kp, observed: true }));
  const known = new Set(days.map(d => d.day));
  data.days.filter(d => d.day.startsWith(month) && !known.has(d.day)).forEach(d => { days.push({ day: d.day, kp: d.kp }); known.add(d.day); });
  (data.outlook || []).filter(d => d.day.startsWith(month) && !known.has(d.day)).forEach(d => days.push({ day: d.day, kp: d.kp, ap: d.ap }));
  return days.sort((a, b) => a.day.localeCompare(b.day));
}

// ---- A month, in English and German (same data and rules as the Bulgarian page) ----
// German since 14 Dec 2026 (owner: "магнитни бури декември 2026" brings most of the site's clicks, so the
// German storm page gets the same month pages)
const MONTH_TEXT = {
  en: {
    locale: 'en-GB', storms: 'Magnetic storms', and: 'and',
    title: { none: n => `Magnetic storms ${n} – forecast by day`, few: (n, d) => `Magnetic storms ${n} – storm on ${d}`, many: (n, c, kp) => `Magnetic storms ${n} – ${c} storm days (Kp up to ${kp})`, quiet: n => `Magnetic storms ${n} – Kp calendar by day` },
    descNone: n => `Magnetic storms in ${n}: the Kp index for every day and the storm days in NOAA's 27-day forecast. Updated every week.`,
    descSure: (n, d, kp) => `Geomagnetic storm days in ${n}: ${d} (Kp up to ${kp}).`, descQuiet: n => `No geomagnetic storm days in ${n} so far.`,
    descTail: ' The Kp index for every day from NOAA data and forecasts.',
    maybe: d => ` Possible storm in the 27-day outlook: ${d}.`,
    h1: n => `Magnetic storms in ${n}`,
    introNone: (n, today) => `Magnetic storms in ${n}: NOAA's forecast does not reach this month yet. It is updated every week and the storm days (Kp 5 and more) appear here automatically; the Kp index for today and tomorrow is on the <a href="${today}">page for today</a>.`,
    introNoneHub: (n, hub) => `Magnetic storms in ${n}: NOAA's forecast does not reach this month yet. It is updated every week and the storm days (Kp 5 and more) appear here automatically; the Kp index now is on the <a href="${hub}">storm page</a>.`,
    intro: (n, sure, d, kp, maybe, issued) => `Magnetic storms in ${n} by day: ${sure ? `geomagnetic storm (Kp 5 or more) on ${d}, Kp up to ${kp}.` : 'no storm measured so far and none in the 3-day forecast.'}${maybe} Past days show the measured Kp index, the coming days NOAA's forecast (updated ${issued}).`,
    archive: (n, nowLink, todayLink, hub) => `<strong>This is the archive for ${n}.</strong> Now: ${nowLink}${todayLink ? ` · <a href="${todayLink}">magnetic storms today</a>` : ''} · <a href="${hub}">Kp index now</a>.`,
    nowLink: (url, n) => `<a href="${url}">magnetic storms in ${n}</a>`,
    tableH: n => `Kp index by day – ${n}`, th: ['Date', 'Day', 'Kp', 'Level', ''], measured: 'measured', forecast: 'forecast',
    note: issued => `Measured: the highest 3-hour Kp of the day (NOAA estimate). Forecast: NOAA SWPC's 3-day and 27-day forecasts of ${issued}. Beyond 3 days the forecast is based on the 27-day rotation of the Sun and is only indicative. A storm starts at Kp 5 (G1 on the NOAA scale).`
  },
  de: {
    locale: 'de-DE', storms: 'Magnetstürme', and: 'und',
    // "Sonnensturm" first (15 Dec 2026, owner): German speakers search it more than "Magnetsturm"; the storm on Earth is its effect
    title: { none: n => `Sonnensturm & Magnetsturm ${n} – Vorhersage nach Tagen`, few: (n, d) => `Sonnensturm & Magnetsturm ${n} – Sturm am ${d}`, many: (n, c, kp) => `Sonnensturm & Magnetsturm ${n} – ${c} Sturmtage (Kp bis ${kp})`, quiet: n => `Sonnensturm & Magnetsturm ${n} – Kp-Kalender nach Tagen` },
    descNone: n => `Magnetstürme im ${n}: Kp-Index für jeden Tag und die Sturmtage der 27-Tage-Vorhersage der NOAA. Wöchentlich aktualisiert.`,
    descSure: (n, d, kp) => `Tage mit Magnetsturm im ${n}: ${d} (Kp bis ${kp}).`, descQuiet: n => `Bisher kein Magnetsturm im ${n}.`,
    descTail: ' Kp-Index für jeden Tag nach Daten und Vorhersage der NOAA; Polarlichter in Deutschland ab etwa Kp 6–7.',
    descMaybeFirst: (n, d) => `Möglicher Magnetsturm am ${d} laut 27-Tage-Vorhersage der NOAA. Kp-Index für jeden Tag im ${n}, bisher ohne gemessenen Sturm; Polarlichter in Deutschland ab etwa Kp 6–7.`,
    maybe: d => ` Möglicher Sturm laut 27-Tage-Vorhersage: ${d}.`,
    h1: n => `Sonnenstürme und Magnetstürme im ${n}`,
    introNoneHub: (n, hub) => `Magnetstürme im ${n}: Die Vorhersage der NOAA reicht noch nicht bis in diesen Monat. Sie wird jede Woche aktualisiert, die Sturmtage (Kp 5 und mehr) erscheinen hier automatisch; den Kp-Index jetzt finden Sie auf der <a href="${hub}">Seite zu Magnetstürmen</a>.`,
    intro: (n, sure, d, kp, maybe, issued) => `Magnetstürme (die Folge von Sonnenstürmen) im ${n} nach Tagen: ${sure ? `Magnetsturm (Kp 5 und mehr) am ${d}, Kp bis ${kp}.` : 'bisher kein gemessener Sturm und keiner in der 3-Tage-Vorhersage.'}${maybe} Für vergangene Tage der gemessene Kp-Index, für die kommenden die Vorhersage der NOAA (Stand: ${issued}).`,
    archive: (n, nowLink, todayLink, hub) => `<strong>Dies ist das Archiv für ${n}.</strong> Aktuell: ${nowLink}${todayLink ? ` · <a href="${todayLink}">Magnetsturm heute</a>` : ''} · <a href="${hub}">Kp-Index jetzt</a>.`,
    nowLink: (url, n) => `<a href="${url}">Magnetstürme im ${n}</a>`,
    tableH: n => `Kp-Index nach Tagen – ${n}`, th: ['Datum', 'Tag', 'Kp', 'Stufe', ''], measured: 'gemessen', forecast: 'Vorhersage',
    note: issued => `Gemessen: der höchste 3-Stunden-Kp des Tages (Schätzung der NOAA). Vorhersage: 3-Tage- und 27-Tage-Vorhersage des NOAA SWPC vom ${issued}. Über 3 Tage hinaus beruht die Vorhersage auf der 27-tägigen Rotation der Sonne und ist nur ein Anhaltspunkt. Ein Sturm beginnt bei Kp 5 (G1 auf der NOAA-Skala).`
  },
  // Polish (16 Dec 2026): the month in the nominative as people search it ("burze magnetyczne grudzień 2026"),
  // the days in the genitive ("25 grudnia", genitiveMonth)
  pl: {
    locale: 'pl-PL', storms: 'Burze magnetyczne', and: 'i', genitive: true,
    title: { none: n => `Burze magnetyczne ${n} – prognoza na każdy dzień`, few: (n, d) => `Burze magnetyczne ${n} – ${/,| i /.test(d) ? 'burze' : 'burza'} ${d}`, many: (n, c, kp) => `Burze magnetyczne ${n} – ${c} dni z burzą (Kp do ${kp})`, quiet: n => `Burze magnetyczne ${n} – kalendarz Kp na każdy dzień` },
    descNone: n => `Burze magnetyczne ${n}: indeks Kp na każdy dzień i dni burz z 27-dniowej prognozy NOAA. Aktualizacja co tydzień.`,
    descSure: (n, d, kp) => `Dni z burzą magnetyczną – ${n}: ${d} (Kp do ${kp}).`, descQuiet: n => `Na razie bez burzy magnetycznej – ${n}.`,
    descTail: ' Indeks Kp na każdy dzień według danych i prognoz NOAA; zorza w Polsce od około Kp 6–7.',
    descMaybeFirst: (n, d) => `Możliwa burza magnetyczna ${d} według 27-dniowej prognozy NOAA. Indeks Kp na każdy dzień – ${n}, na razie bez zmierzonej burzy; zorza w Polsce od około Kp 6–7.`,
    maybe: d => ` Możliwa burza według 27-dniowej prognozy: ${d}.`,
    h1: n => `Burze magnetyczne ${n}`,
    introNone: (n, today) => `Burze magnetyczne ${n}: prognoza NOAA nie sięga jeszcze tego miesiąca. Jest aktualizowana co tydzień, a dni burz (Kp 5 i więcej) pojawią się tu automatycznie; indeks Kp na dziś i jutro jest na <a href="${today}">stronie na dziś</a>.`,
    introNoneHub: (n, hub) => `Burze magnetyczne ${n}: prognoza NOAA nie sięga jeszcze tego miesiąca. Jest aktualizowana co tydzień, a dni burz (Kp 5 i więcej) pojawią się tu automatycznie; bieżący indeks Kp jest na <a href="${hub}">stronie o burzach magnetycznych</a>.`,
    intro: (n, sure, d, kp, maybe, issued) => `Burze magnetyczne ${n} dzień po dniu: ${sure ? `burza geomagnetyczna (Kp 5 lub więcej) ${d}, Kp do ${kp}.` : 'na razie bez zmierzonej burzy i bez burzy w prognozie na 3 dni.'}${maybe} Dla minionych dni podajemy zmierzony indeks Kp, dla kolejnych prognozę NOAA (stan na ${issued}).`,
    archive: (n, nowLink, todayLink, hub) => `<strong>To archiwum: ${n}.</strong> Teraz: ${nowLink}${todayLink ? ` · <a href="${todayLink}">burza magnetyczna dziś</a>` : ''} · <a href="${hub}">indeks Kp teraz</a>.`,
    nowLink: (url, n) => `<a href="${url}">burze magnetyczne ${n}</a>`,
    tableH: n => `Indeks Kp dzień po dniu – ${n}`, th: ['Data', 'Dzień', 'Kp', 'Poziom', ''], measured: 'zmierzony', forecast: 'prognoza',
    note: issued => `Zmierzony: najwyższy 3-godzinny Kp dnia (szacunek NOAA). Prognoza: 3-dniowa i 27-dniowa prognoza NOAA SWPC z ${issued}. Powyżej 3 dni prognoza opiera się na 27-dniowym obrocie Słońca i jest tylko orientacyjna. Burza zaczyna się od Kp 5 (G1 w skali NOAA).`
  },
  // Dutch, Italian and Romanian (24 Dec 2026)
  nl: {
    locale: 'nl-NL', storms: 'Geomagnetische stormen', and: 'en',
    title: { none: n => `Geomagnetische stormen ${n} – verwachting per dag`, few: (n, d) => `Geomagnetische stormen ${n} – storm op ${d}`, many: (n, c, kp) => `Geomagnetische stormen ${n} – ${c} stormdagen (Kp tot ${kp})`, quiet: n => `Geomagnetische stormen ${n} – Kp-kalender per dag` },
    descNone: n => `Geomagnetische stormen in ${n}: de Kp-index voor elke dag en de stormdagen in de 27-daagse verwachting van NOAA. Wekelijks bijgewerkt.`,
    descSure: (n, d, kp) => `Dagen met een geomagnetische storm in ${n}: ${d} (Kp tot ${kp}).`, descQuiet: n => `Tot nu toe geen geomagnetische storm in ${n}.`,
    descTail: ' De Kp-index per dag volgens NOAA; noorderlicht in Nederland en België vanaf ongeveer Kp 7.',
    descMaybeFirst: (n, d) => `Mogelijke geomagnetische storm op ${d} volgens de 27-daagse verwachting van NOAA. De Kp-index voor elke dag in ${n}, tot nu toe zonder gemeten storm.`,
    maybe: d => ` Mogelijke storm volgens de 27-daagse verwachting: ${d}.`,
    h1: n => `Geomagnetische stormen in ${n}`,
    introNone: (n, today) => `Geomagnetische stormen in ${n}: de verwachting van NOAA reikt nog niet tot deze maand. Ze wordt elke week bijgewerkt en de stormdagen (Kp 5 en hoger) verschijnen hier vanzelf; de Kp-index voor vandaag en morgen staat op de <a href="${today}">pagina voor vandaag</a>.`,
    intro: (n, sure, d, kp, maybe, issued) => `Geomagnetische stormen (het gevolg van zonnestormen) in ${n} per dag: ${sure ? `storm (Kp 5 of hoger) op ${d}, Kp tot ${kp}.` : 'tot nu toe geen gemeten storm en geen storm in de 3-daagse verwachting.'}${maybe} Voor de voorbije dagen staat hier de gemeten Kp-index, voor de komende de verwachting van NOAA (bijgewerkt op ${issued}).`,
    archive: (n, nowLink, todayLink, hub) => `<strong>Dit is het archief van ${n}.</strong> Nu: ${nowLink}${todayLink ? ` · <a href="${todayLink}">geomagnetische storm vandaag</a>` : ''} · <a href="${hub}">Kp-index nu</a>.`,
    nowLink: (url, n) => `<a href="${url}">geomagnetische stormen in ${n}</a>`,
    tableH: n => `Kp-index per dag – ${n}`, th: ['Datum', 'Dag', 'Kp', 'Niveau', ''], measured: 'gemeten', forecast: 'verwachting',
    note: issued => `Gemeten: de hoogste Kp per 3 uur van die dag (schatting van NOAA). Verwachting: de 3-daagse en 27-daagse verwachting van NOAA SWPC van ${issued}. Verder dan 3 dagen vooruit is de verwachting gebaseerd op de 27-daagse draaiing van de zon en alleen een indicatie. Een storm begint bij Kp 5 (G1 op de schaal van NOAA).`
  },
  it: {
    locale: 'it-IT', storms: 'Tempeste magnetiche', and: 'e',
    title: { none: n => `Tempeste magnetiche ${n} – previsione giorno per giorno`, few: (n, d) => `Tempeste magnetiche ${n} – ${/,| e /.test(d) ? 'tempeste' : 'tempesta'} il ${d}`, many: (n, c, kp) => `Tempeste magnetiche ${n} – ${c} giorni di tempesta (Kp fino a ${kp})`, quiet: n => `Tempeste magnetiche ${n} – calendario Kp giorno per giorno` },
    descNone: n => `Tempeste magnetiche ${n}: l’indice Kp per ogni giorno e i giorni di tempesta nella previsione NOAA a 27 giorni. Aggiornato ogni settimana.`,
    descSure: (n, d, kp) => `Giorni di tempesta magnetica, ${n}: ${d} (Kp fino a ${kp}).`, descQuiet: n => `Finora nessuna tempesta magnetica, ${n}.`,
    descTail: ' L’indice Kp per ogni giorno dai dati e dalle previsioni NOAA.',
    descMaybeFirst: (n, d) => `Possibile tempesta magnetica il ${d} secondo la previsione NOAA a 27 giorni. L’indice Kp per ogni giorno, ${n}; finora nessuna tempesta misurata.`,
    maybe: d => ` Possibile tempesta secondo la previsione a 27 giorni: ${d}.`,
    h1: n => `Tempeste magnetiche ${n}`,
    introNone: (n, today) => `Tempeste magnetiche ${n}: la previsione NOAA non arriva ancora a questo mese. Viene aggiornata ogni settimana e i giorni di tempesta (Kp 5 o più) compaiono qui automaticamente; l’indice Kp di oggi e domani è nella <a href="${today}">pagina di oggi</a>.`,
    intro: (n, sure, d, kp, maybe, issued) => `Tempeste magnetiche ${n} giorno per giorno: ${sure ? `tempesta geomagnetica (Kp 5 o più) il ${d}, Kp fino a ${kp}.` : 'finora nessuna tempesta misurata e nessuna nella previsione a 3 giorni.'}${maybe} Per i giorni passati è riportato l’indice Kp misurato, per i prossimi la previsione NOAA (aggiornata il ${issued}).`,
    archive: (n, nowLink, todayLink, hub) => `<strong>Questo è l’archivio di ${n}.</strong> Ora: ${nowLink}${todayLink ? ` · <a href="${todayLink}">tempeste magnetiche oggi</a>` : ''} · <a href="${hub}">indice Kp ora</a>.`,
    nowLink: (url, n) => `<a href="${url}">tempeste magnetiche ${n}</a>`,
    tableH: n => `Indice Kp giorno per giorno – ${n}`, th: ['Data', 'Giorno', 'Kp', 'Livello', ''], measured: 'misurato', forecast: 'previsione',
    note: issued => `Misurato: il Kp massimo su 3 ore della giornata (stima NOAA). Previsione: le previsioni NOAA SWPC a 3 e a 27 giorni del ${issued}. Oltre i 3 giorni la previsione si basa sulla rotazione del Sole di 27 giorni ed è solo indicativa. Una tempesta inizia da Kp 5 (G1 sulla scala NOAA).`
  },
  ro: {
    locale: 'ro-RO', storms: 'Furtuni magnetice', and: 'și',
    title: { none: n => `Furtuni magnetice ${n} – prognoza pe zile`, few: (n, d) => `Furtuni magnetice ${n} – furtună pe ${d}`, many: (n, c, kp) => `Furtuni magnetice ${n} – ${c} zile cu furtună (Kp până la ${kp})`, quiet: n => `Furtuni magnetice ${n} – calendar Kp pe zile` },
    descNone: n => `Furtuni magnetice în ${n}: indicele Kp pentru fiecare zi și zilele cu furtună din prognoza NOAA pe 27 de zile. Actualizat în fiecare săptămână.`,
    descSure: (n, d, kp) => `Zile cu furtună magnetică în ${n}: ${d} (Kp până la ${kp}).`, descQuiet: n => `Până acum nicio furtună magnetică în ${n}.`,
    descTail: ' Indicele Kp pentru fiecare zi, după datele și prognozele NOAA.',
    descMaybeFirst: (n, d) => `Posibilă furtună magnetică pe ${d}, după prognoza NOAA pe 27 de zile. Indicele Kp pentru fiecare zi din ${n}, până acum fără furtună măsurată.`,
    maybe: d => ` Posibilă furtună după prognoza pe 27 de zile: ${d}.`,
    h1: n => `Furtuni magnetice în ${n}`,
    introNone: (n, today) => `Furtuni magnetice în ${n}: prognoza NOAA nu ajunge încă la această lună. Este actualizată în fiecare săptămână, iar zilele cu furtună (Kp 5 sau mai mult) apar aici automat; indicele Kp pentru azi și mâine este pe <a href="${today}">pagina pentru azi</a>.`,
    intro: (n, sure, d, kp, maybe, issued) => `Furtuni magnetice în ${n} pe zile: ${sure ? `furtună geomagnetică (Kp 5 sau mai mult) pe ${d}, Kp până la ${kp}.` : 'până acum nicio furtună măsurată și niciuna în prognoza pe 3 zile.'}${maybe} Pentru zilele trecute este dat indicele Kp măsurat, pentru cele următoare prognoza NOAA (actualizată pe ${issued}).`,
    archive: (n, nowLink, todayLink, hub) => `<strong>Aceasta este arhiva pentru ${n}.</strong> Acum: ${nowLink}${todayLink ? ` · <a href="${todayLink}">furtuni magnetice azi</a>` : ''} · <a href="${hub}">indicele Kp acum</a>.`,
    nowLink: (url, n) => `<a href="${url}">furtuni magnetice în ${n}</a>`,
    tableH: n => `Indicele Kp pe zile – ${n}`, th: ['Data', 'Ziua', 'Kp', 'Nivel', ''], measured: 'măsurat', forecast: 'prognoză',
    note: issued => `Măsurat: cel mai mare Kp pe 3 ore al zilei (estimare NOAA). Prognoză: prognozele NOAA SWPC pe 3 și pe 27 de zile din ${issued}. Peste 3 zile, prognoza se bazează pe rotația de 27 de zile a Soarelui și este doar orientativă. O furtună începe de la Kp 5 (G1 pe scara NOAA).`
  }
};
const monthTitleIn = (lang, iso) => new Date(iso.slice(0, 7) + '-15T12:00:00Z').toLocaleDateString(MONTH_TEXT[lang].locale, { timeZone: 'UTC', month: 'long', year: 'numeric' });
const KP_WIDGET_DE = `
    <section class="info-card">
      <h2>Kp-Index jetzt</h2>
      <iframe src="/widget/kp.html?lang=de" width="320" height="190" style="border:0;max-width:100%;display:block;margin:0 auto" title="Kp-Index jetzt" loading="lazy"></iframe>
      <p class="city-actions" style="text-align:center"><a class="btn" href="/de/magnitni-buri/">Kp in Echtzeit, Diagramm und Sonnenwind →</a></p>
      <p class="storm-updated" style="text-align:center">Alle paar Minuten aus Daten der NOAA aktualisiert.</p>
    </section>`;

function monthPageIntl(data, month, lang) {
  const T = MONTH_TEXT[lang];
  const url = monthUrl(month + '-01');
  const here = L(lang, url);
  const hub = L(lang, '/magnitni-buri/');
  const todayUrl = DAY_LANGS.includes(lang) ? L(lang, '/magnitni-buri/dnes/') : '';
  const name = monthTitleIn(lang, month + '-01');
  const fmt = (iso, options) => new Date(iso + 'T12:00:00Z').toLocaleDateString(T.locale, { timeZone: 'UTC', ...options });
  const days = monthDays(data, month);
  const storms = days.filter(d => Math.round(d.kp) >= 5);
  const sure = storms.filter(d => !('ap' in d)), maybe = storms.filter(d => 'ap' in d);
  const maxKp = sure.reduce((max, d) => Math.max(max, d.kp), 0);
  // "12, 13 and 20 December", "12., 13. und 20. Dezember"
  const dayList = list => {
    if (!list.length) return '';
    const numbers = list.map(d => Number(d.day.slice(8)) + (lang === 'de' ? '.' : ''));
    // (Polish: the month in the genitive, "25 grudnia", as the date gives it)
    const monthWord = T.genitive ? fmt(list[0].day, { day: 'numeric', month: 'long' }).replace(/^\d+\.?\s*/, '') : fmt(list[0].day, { month: 'long' });
    return (numbers.length > 1 ? `${numbers.slice(0, -1).join(', ')} ${T.and} ${numbers[numbers.length - 1]}` : `${numbers[0]}`) + ' ' + monthWord;
  };
  const stormDays = dayList(sure);
  const maybeText = maybe.length ? T.maybe(dayList(maybe)) : '';
  const nothing = !days.length;
  const thisMonth = data.issued.slice(0, 7);
  const prev = addDays(month + '-01', -1), next = addDays(month + '-28', 5).slice(0, 7);
  const issuedText = fmt(data.issued, { day: 'numeric', month: 'long', year: 'numeric' });
  const intro = nothing ? (todayUrl && T.introNone ? T.introNone(name, todayUrl) : T.introNoneHub(name, hub))
    : T.intro(name, sure.length, stormDays, kpText(maxKp), maybeText, issuedText);
  const levelOf = kp => levelName(kp, lang);
  return page({
    lang,
    multi: true,
    langs: MONTH_LANGS.filter(code => inMonth(code, month)),
    url,
    title: nothing ? T.title.none(name) : sure.length && sure.length <= 4 ? T.title.few(name, stormDays)
      : sure.length ? T.title.many(name, sure.length, kpText(maxKp)) : T.title.quiet(name),
    // German leads with what comes on quiet weeks, like the Bulgarian page (13 Dec 2026, owner)
    description: nothing ? T.descNone(name) : !sure.length && maybe.length && T.descMaybeFirst ? T.descMaybeFirst(name, dayList(maybe))
      : `${sure.length ? T.descSure(name, stormDays, kpText(maxKp)) : T.descQuiet(name)}${maybeText}${T.descTail}`,
    jsonLd: breadcrumbs([['Weather Pulse', L(lang, '/')], [T.storms, hub], [`${T.storms} ${name}`, here]]) +
      `  <!-- volatile --><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: T.h1(name), url: `https://weatherpulse.eu${here}`, inLanguage: lang, dateModified: data.issued.slice(0, 10), ...(month < thisMonth ? {} : { primaryImageOfPage: Photos.imageObject('aurora') }) })}</script><!-- /volatile -->\n`,
    body: `    <p class="breadcrumbs"><a href="${hub}">${T.storms}</a> › ${name}</p>
    <h1>${T.h1(name)}</h1>${month < thisMonth ? `
    <section class="info-card">
      <p>${T.archive(name, T.nowLink(L(lang, monthUrl(thisMonth + '-01')), monthTitleIn(lang, thisMonth + '-01')), todayUrl, hub)}</p>
    </section>` : ''}
    <p class="storm-intro">${intro}</p>${nextMonthNote(data, month, lang)}
    ${TodayPanel.panel({ lang, topic: 'storm-month' })}
${nothing ? '' : `
    <section class="info-card">
      <h2>${T.tableH(name)}</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr>${T.th.map(th => `<th>${th}</th>`).join('')}</tr></thead>
        <tbody>
${days.map(d => `          <tr${Math.round(d.kp) >= 5 ? ' class="weekend"' : ''}><td>${fmt(d.day, { day: 'numeric', month: 'long' })}</td><td>${fmt(d.day, { weekday: 'long' })}</td><td style="white-space:nowrap">${kpCell(d.kp, kpText(d.kp))}</td><td><span style="color:${levelColor(d.kp)}">●</span> ${levelOf(d.kp)}</td><td>${d.observed ? T.measured : T.forecast}</td></tr>`).join('\n')}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">${T.note(issuedText)}</p>
    </section>`}
    <p class="city-actions">${monthsOf(data, lang).includes(prev.slice(0, 7)) ? `<a class="btn" href="${L(lang, monthUrl(prev))}">← ${monthTitleIn(lang, prev)}</a> ` : ''}${monthsOf(data, lang).includes(next) ? `<a class="btn" href="${L(lang, monthUrl(next + '-01'))}">${monthTitleIn(lang, next + '-01')} →</a>` : ''}</p>
${month < thisMonth ? '' : '    ' + Photos.figure('aurora', lang) + '\n'}${kpWidget(lang)}
${links(here, data, lang)}`,
    scripts: TodayPanel.scripts(VERSION)
  });
}

// ---- What the Kp index means ----
const KP_FAQ = [
  ['Какво е Kp индекс?', 'Kp индексът показва колко е смутено магнитното поле на Земята за 3-часов интервал, по скала от 0 до 9. Изчислява се от измервания на магнитометрични обсерватории по цялото земно кълбо; официалният индекс се публикува от изследователския център GFZ в Потсдам, а NOAA дава оценка в реално време и прогноза.'],
  ['При какъв Kp има магнитна буря?', 'Магнитна буря има при Kp 5 и повече. По скалата на NOAA Kp 5 е слаба буря (G1), Kp 6 – умерена (G2), Kp 7 – силна (G3), Kp 8 – много силна (G4), а Kp 9 – изключителна (G5).'],
  ['Колко често има магнитни бури?', 'По данни на NOAA за един 11-годишен слънчев цикъл има около 900 дни със слаба буря (G1), около 360 дни с умерена (G2), около 130 със силна (G3), около 60 с много силна (G4) и само около 4 дни с изключителна буря (G5). Най-много са близо до максимума на цикъла и в годините след него.'],
  ['При какъв Kp се вижда северно сияние в България?', 'България е на около 42–44° северна ширина и сиянието се вижда тук рядко – обикновено при Kp 8–9, ниско над северния хоризонт, далеч от светлините на градовете. Така беше например при изключителната буря на 10–11 май 2024 г.'],
  ['Каква е разликата между Kp и Ap?', 'Kp е логаритмичен индекс от 0 до 9 за всеки 3 часа. Ap е средното за денонощието в линейни единици (нанотесла): Ap под 8 е спокойно, около 30 е слаба буря, над 100 – силна. 27-дневната прогноза на NOAA дава и двата.']
];
function kpPage(data) {
  const url = '/magnitni-buri/kp-indeks/';
  const rows = [
    ['0–2', 'Спокойно', '–', 'Няма смущения.'],
    ['3', 'Слабо неспокойно', '–', 'Малки колебания, без последици.'],
    ['4', 'Повишена активност', '–', 'Сияние в Северна Скандинавия и Исландия.'],
    ['5', 'Слаба буря', 'G1', 'Слаби колебания в енергийните мрежи; сияние над Северна Европа.'],
    ['6', 'Умерена буря', 'G2', 'Възможни смущения в радиовръзките на големи ширини; сияние до Шотландия и Южна Скандинавия.'],
    ['7', 'Силна буря', 'G3', 'Неточности в GPS и прекъсвания на късовълновите радиовръзки; сияние до Германия и Полша.'],
    ['8', 'Много силна буря', 'G4', 'Проблеми в енергийните мрежи и спътниците; сияние понякога и в Южна Европа.'],
    ['9', 'Изключителна буря', 'G5', 'Възможни аварии в енергийни мрежи, прекъсване на GPS и радиовръзки; сияние може да се види и в България.']
  ];
  return page({
    ...ONLY_BG,
    url,
    title: 'Kp индекс – какво означава и при какъв Kp има магнитна буря',
    description: 'Какво е Kp индексът, скалата от 0 до 9 и нивата G1–G5 на NOAA, колко често има магнитни бури, разликата между Kp и Ap и при какъв Kp се вижда северно сияние в България.',
    jsonLd: breadcrumbs([['Weather Pulse', '/'], ['Магнитни бури', '/magnitni-buri/'], ['Kp индекс', url]]) + faqJson(KP_FAQ),
    body: `    <p class="breadcrumbs"><a href="/magnitni-buri/">Магнитни бури</a> › Kp индекс</p>
    <h1>Kp индекс – какво означава</h1>
    <p class="storm-intro">Kp индексът е мярката, по която се съди дали има магнитна буря. Тук е обяснено какво показва, как се чете скалата от 0 до 9 и какво се случва при всяко ниво. Текущата стойност и прогнозата за 3 дни са на страница <a href="/magnitni-buri/">Магнитни бури</a>.</p>

    <section class="info-card">
      <h2>Скалата на Kp индекса</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Kp</th><th>Ниво</th><th>NOAA</th><th>Какво означава</th></tr></thead>
        <tbody>
${rows.map(r => `          <tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('\n')}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Нивата G1–G5 и последиците са по скалата за геомагнитни бури на NOAA SWPC. Kp се дава и в трети: 5− (4,67), 5 и 5+ (5,33).</p>
    </section>
${KP_FAQ.map(([q, a]) => `
    <section class="info-card">
      <h2>${q}</h2>
      <p>${a}</p>
    </section>`).join('')}
${links(url, data)}`
  });
}

// ---- Health ----
const HEALTH_FAQ = [
  ['Влияят ли магнитните бури на здравето?', 'Много хора казват, че по време на магнитни бури имат главоболие, по-лош сън, умора или промени в кръвното налягане. Някои изследвания намират слаба връзка между геомагнитната активност и например сърдечния ритъм, кръвното налягане или броя на сърдечните инциденти, но резултатите са противоречиви и механизмът не е доказан. За здрави хора не е установено, че магнитните бури вредят.'],
  ['Кои хора са по-чувствителни?', 'В изследванията, които намират връзка, тя е по-ясна при хора със сърдечносъдови заболявания, високо кръвно налягане или мигрена. Това не означава, че бурята е причината: по същото време често се сменя и времето – атмосферното налягане и температурата, а тяхното влияние върху главоболието и ставите е по-добре известно.'],
  ['Какво да правя при магнитна буря?', 'Не са нужни специални мерки. Спете достатъчно, пийте вода, избягвайте прекомерно натоварване и алкохол, ако се чувствате зле. Ако имате хронично заболяване, следвайте лечението, което ви е назначил лекарят – не променяйте лекарствата заради прогноза за буря. При болка в гърдите, задух, силно главоболие или внезапна слабост търсете спешна помощ, независимо дали има буря.'],
  ['Магнитната буря опасна ли е по друг начин?', 'Силните бури (G3 и повече) могат да предизвикат смущения в GPS, радиовръзките и енергийните мрежи и да увеличат радиацията на голяма надморска височина – това засяга най-вече спътниците, авиацията на полярни маршрути и астронавтите. На земната повърхност атмосферата и магнитното поле ни пазят.']
];
// What the studies show (checked Dec 2026): plain words, the size of the study, its limits and the source
const HEALTH_STUDIES = [
  ['Кръвно налягане – българско изследване', 'Учени от БАН мерят кръвното налягане и пулса на 86 доброволци в работни дни през есента на 2001 и пролетта на 2002 г. (2 799 измервания). Систолното и диастолното налягане се повишават от деня преди магнитната буря до втория ден след нея, при мъжете и при жените, с и без лекарства.', 'Dimitrova, Stoilova, Cholakov, Bioelectromagnetics, 2004', 'https://pubmed.ncbi.nlm.nih.gov/15300726/'],
  ['Сърдечен ритъм', 'При 809 по-възрастни мъже от района на Бостън (средна възраст 74 години, 2 540 прегледа за 2000–2017 г.) вариабилността на сърдечния ритъм е по-ниска до 24 часа след геомагнитно смущение – най-ясно при хората с исхемична болест на сърцето. Ниската вариабилност е известен рисков фактор за сърцето. Връзката остава и след като се отчете замърсяването на въздуха.', 'Zilli Vieira и др., Science of the Total Environment, 2022', 'https://pubmed.ncbi.nlm.nih.gov/35644403/'],
  ['Смъртност от сърдечносъдови заболявания', 'Най-голямото изследване: 44 милиона смъртни случая в 263 града в САЩ за около 30 години. Дните след геомагнитни смущения са свързани с повече смъртни случаи общо, от сърдечносъдови заболявания и от инфаркт (за сърцето най-ясно през пролетта и есента). Връзка с инсулта не е намерена.', 'Zilli Vieira и др., Environmental Health, 2019', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6739933/'],
  ['Инфаркт при жените', 'В бразилския град Сао Жозе дос Кампос (1998–2005 г., 871 мъже и 469 жени с инфаркт) относителната честота на инфарктите в дни със смущения е почти три пъти по-висока, най-ясно при жените между 31 и 60 години. Самите автори пишат, че това е един град и малка извадка и че резултатът не е окончателен.', 'Rezende и др., Communications Medicine, 2025', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12216950/'],
  ['Сън и мелатонин', 'При 132 работници от енергетиката в САЩ нощното отделяне на продукта от разграждането на мелатонина (хормона на съня) е по-ниско в дни с висока геомагнитна активност; повторно изследване на 153 мъже намира същото. Това може да обясни защо някои хора спят по-лошо, но не е доказано.', 'Burch, Reif, Yost, Neuroscience Letters, 1999 и 2008', 'https://pubmed.ncbi.nlm.nih.gov/18472329/'],
  ['Как би могло да става?', 'Механизмът не е известен. Обзорите разглеждат хипотези: организмът може да използва ежедневното колебание на магнитното поле като допълнителен „часовник“ за денонощния ритъм и бурята да го обърква; споменават се и белтъкът криптохром и мелатонинът. Това са хипотези, не доказани факти.', 'Krylov, Bioelectromagnetics, 2017', 'https://doi.org/10.1002/bem.22062']
];
const healthStudies = () => `
    <section class="info-card" id="izsledvania">
      <h2>Какво показват изследванията</h2>
      <p>Почти всички изследвания са наблюдения: сравняват дните с магнитни бури със спокойните дни. Те показват връзка, а не че бурята е причината. Ефектите са малки и се виждат при хиляди хора, не при всеки човек; в същите дни се сменя и времето, а резултатите не винаги се повтарят. Ето по-важните, с източника:</p>
${HEALTH_STUDIES.map(([h, text, source, href]) => `      <h3>${h}</h3>
      <p>${text} <span class="storm-updated">Източник: <a href="${href}" rel="noopener">${source}</a>.</span></p>`).join('\n')}
      <p><strong>Какво следва от това.</strong> Има данни за слаба връзка между магнитните бури и сърцето, най-вече при хора със сърдечни заболявания, но за отделния човек не може да се каже, че главоболието или лошият сън днес са от бурята. Не променяйте лечението заради прогноза за буря. При оплаквания – към лекар.</p>
      <p class="storm-updated">Прегледано през декември 2026 г.</p>
    </section>`;
function healthPage(data) {
  const url = '/magnitni-buri/zdrave/';
  return page({
    ...ONLY_BG,
    url,
    title: 'Магнитни бури и здраве – какво е известно и какво да правим',
    description: 'Влияят ли магнитните бури на здравето: какво показват изследванията за кръвното налягане, сърдечния ритъм, инфаркта и съня (с източниците), кои хора са по-чувствителни и какво да правим, без митове.',
    jsonLd: breadcrumbs([['Weather Pulse', '/'], ['Магнитни бури', '/magnitni-buri/'], ['Магнитни бури и здраве', url]]) + faqJson(HEALTH_FAQ),
    body: `    <p class="breadcrumbs"><a href="/magnitni-buri/">Магнитни бури</a> › Здраве</p>
    <h1>Магнитни бури и здраве</h1>
    <p class="storm-intro">Какво се знае за влиянието на магнитните бури върху хората, без да го преувеличаваме. Тази страница не е медицински съвет: ако нещо ви притеснява, говорете с лекар.</p>
${HEALTH_FAQ.map(([q, a], i) => `
    <section class="info-card">
      <h2>${q}</h2>
      <p>${a}${i === 0 ? ' <a href="#izsledvania">Какво показват изследванията ↓</a>' : ''}</p>
    </section>${i === 0 ? healthStudies() : ''}`).join('')}
    <p class="city-actions"><a class="btn" href="/magnitni-buri/dnes/">Има ли магнитна буря днес →</a> <a class="btn" href="/magnitni-buri/kp-indeks/">Какво означава Kp индексът →</a></p>
${links(url, data)}`
  });
}

// ---- Yesterday and this week ----
// Every day we know about, observed or forecast, by date (an observed value wins over a forecast)
function dayMap(data) {
  const map = {};
  (data.outlook || []).forEach(d => { map[d.day] = { day: d.day, kp: d.kp, observed: false }; });
  data.days.forEach(d => { map[d.day] = { day: d.day, kp: d.kp, observed: false }; });
  Object.entries(data.history).forEach(([day, kp]) => { map[day] = { day, kp, observed: true }; });
  return map;
}

const dayRows = list => list.map(d => `          <tr${Math.round(d.kp) >= 5 ? ' class="weekend"' : ''}><td>${date(d.day, { weekday: 'long', day: 'numeric', month: 'long' })}</td><td>${kpText(d.kp)}</td><td>${level(d.kp)[1]}</td><td>${d.observed ? 'измерено' : 'прогноза'}</td></tr>`).join('\n');
const dayTable = list => `
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Ден</th><th>Най-висок Kp</th><th>Ниво</th><th></th></tr></thead>
        <tbody>
${dayRows(list)}
        </tbody>
      </table>
      </div>`;

function yesterdayPage(data) {
  const url = '/magnitni-buri/vchera/';
  const map = dayMap(data);
  const today = data.days[0] ? data.days[0].day : data.issued;
  const yesterday = map[addDays(today, -1)];
  const week = Array.from({ length: 7 }, (_, i) => map[addDays(today, -7 + i)]).filter(Boolean);
  const [, name, g] = yesterday ? level(yesterday.kp) : [];
  const summary = yesterday
    ? `Вчера, ${longDate(yesterday.day)}, най-високият измерен Kp индекс беше ${kpText(yesterday.kp)}: ${yesterday.kp >= 4.67 ? `<strong>имаше магнитна буря</strong> – ${name.toLowerCase()}${g ? ` (${g})` : ''}` : name === 'Спокойно' ? 'спокойно магнитно поле, без магнитна буря' : 'повишена геомагнитна активност, но без магнитна буря'}.`
    : 'Данните за вчера още не са публикувани.';
  const storms = week.filter(d => Math.round(d.kp) >= 5);
  return page({
    ...ONLY_BG,
    url,
    title: 'Магнитни бури вчера – какъв беше Kp индексът',
    description: 'Имаше ли магнитна буря вчера: измереният най-висок Kp индекс, нивото по скалата на NOAA и дните на последната седмица. Обновява се всяка сутрин.',
    jsonLd: breadcrumbs([['Weather Pulse', '/'], ['Магнитни бури', '/magnitni-buri/'], ['Магнитни бури вчера', url]]),
    body: `    <p class="breadcrumbs"><a href="/magnitni-buri/">Магнитни бури</a> › вчера</p>
    <h1>Магнитни бури вчера</h1>
    <section class="info-card">
      <p class="storm-intro">${summary}</p>
      <p>Магнитна буря има при Kp индекс 5 и повече (G1 по скалата на NOAA). Показаната стойност е най-високият 3-часов Kp за деня по оценка на NOAA и може да се уточни по-късно. ${storms.length ? `През последните 7 дни дните с буря са ${storms.length}: ${storms.map(d => date(d.day, { day: 'numeric', month: 'long' })).join(', ')}.` : 'През последните 7 дни не е имало ден с магнитна буря.'}</p>
    </section>
    <section class="info-card">
      <h2>Последните 7 дни</h2>${dayTable(week)}
      <p class="storm-updated">Данни на NOAA SWPC. Какво ще бъде днес: <a href="/magnitni-buri/dnes/">магнитни бури днес</a>.</p>
    </section>
${KP_WIDGET}
${links(url, data)}`
  });
}

function weekPage(data) {
  const url = '/magnitni-buri/tazi-sedmitsa/';
  const map = dayMap(data);
  const today = data.days[0] ? data.days[0].day : data.issued;
  // Monday to Sunday of the week of today
  const weekday = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const start = addDays(today, -weekday);
  const week = Array.from({ length: 7 }, (_, i) => map[addDays(start, i)]).filter(Boolean);
  const storms = week.filter(d => Math.round(d.kp) >= 5);
  const peak = week.reduce((best, d) => (!best || d.kp > best.kp ? d : best), null);
  const intro = week.length
    ? `Тази седмица (${date(week[0].day, { day: 'numeric', month: 'long' })} – ${date(week[week.length - 1].day, { day: 'numeric', month: 'long' })}) ${storms.length ? `има ${storms.length} ${storms.length === 1 ? 'ден' : 'дни'} с магнитна буря (Kp 5 и повече): ${storms.map(d => date(d.day, { weekday: 'long', day: 'numeric', month: 'long' })).join(', ')}.` : 'няма дни с магнитна буря (Kp 5 и повече) по измерванията и прогнозата на NOAA.'} Най-високият Kp е ${kpText(peak.kp)} (${date(peak.day, { weekday: 'long' })}).`
    : 'Данните за седмицата още не са публикувани.';
  return page({
    ...ONLY_BG,
    url,
    title: 'Магнитни бури тази седмица – Kp индекс по дни',
    description: 'Магнитни бури тази седмица: измерен и прогнозен Kp индекс за всеки ден от понеделник до неделя по данни на NOAA и кои дни се очаква буря.',
    jsonLd: breadcrumbs([['Weather Pulse', '/'], ['Магнитни бури', '/magnitni-buri/'], ['Магнитни бури тази седмица', url]]),
    body: `    <p class="breadcrumbs"><a href="/magnitni-buri/">Магнитни бури</a> › тази седмица</p>
    <h1>Магнитни бури тази седмица</h1>
    <section class="info-card">
      <p class="storm-intro">${intro}</p>
      <p>Измерено е най-високото 3-часово Kp за вече минали дни, а за предстоящите – прогнозата на NOAA (3 дни по часове, по-нататък по 27-дневната прогноза, която е ориентировъчна).</p>
    </section>
    <section class="info-card">
      <h2>Kp индекс по дни</h2>${dayTable(week)}
      <p class="storm-updated">Прогноза на NOAA SWPC от ${date(data.issued, { day: 'numeric', month: 'long', year: 'numeric' })} Подробности по часове: <a href="/magnitni-buri/dnes/">днес</a> и <a href="/magnitni-buri/utre/">утре</a>.</p>
    </section>
${KP_WIDGET}
${links(url, data)}`
  });
}

// The home page block "Актуално" (index.html, Bulgarian only): the storm page of this month and of the next
// one when it exists (the forecast reaches it), between the storm-months marks; nothing else is touched
function homeLinks(data, months) {
  const file = path.join(__dirname, '..', '..', 'index.html');
  if (!fs.existsSync(file)) return;
  const html = fs.readFileSync(file, 'utf8');
  const marks = /(<!-- storm-months:start[^>]*-->)[\s\S]*?(<!-- storm-months:end -->)/;
  if (!marks.test(html)) return;
  const now = data.issued.slice(0, 7);
  const next = addDays(now + '-28', 7).slice(0, 7);
  const links = [now, next].filter(month => months.includes(month))
    .map(month => `<a href="${monthUrl(month + '-01')}" class="recent-place">Магнитни бури ${monthTitle(month + '-01')}</a>`).join('');
  const updated = html.replace(marks, `$1${links}$2`);
  if (updated !== html) fs.writeFileSync(file, updated);
}

function build() {
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  data.history = data.history || {};
  DAY_LANGS.forEach(lang => [0, 1].forEach(index => write(dayUrl(lang, index).slice(1, -1), dayPage(data, index, lang))));
  write('magnitni-buri/vchera', yesterdayPage(data));
  write('magnitni-buri/tazi-sedmitsa', weekPage(data));
  // the month of today, and the next one when the forecast reaches it
  const months = monthsOf(data);
  months.forEach(month => write(monthUrl(month + '-01').slice(1, -1), monthPage(data, month)));
  MONTH_LANGS.filter(lang => lang !== 'bg').forEach(lang => monthsOf(data, lang).forEach(month => write(L(lang, monthUrl(month + '-01')).slice(1, -1), monthPageIntl(data, month, lang))));
  write('magnitni-buri/kp-indeks', kpPage(data));
  write('magnitni-buri/zdrave', healthPage(data));
  homeLinks(data, months);
  return { months, data };
}

// The change of month (15 Dec 2026, owner): the month page brings half of the storm clicks and its searches stop
// with the month, so in its last 5 days it points to the page of the next month, high on the page (between
// volatile marks: it comes and goes with the date). The month after links back through its archive card.
const NEXT_MONTH = { bg: 'прогнозата за новия месец', en: 'the forecast for the new month', de: 'die Vorhersage für den neuen Monat', pl: 'prognoza na nowy miesiąc', nl: 'de verwachting voor de nieuwe maand', it: 'la previsione per il nuovo mese', ro: 'prognoza pentru luna nouă' };
function nextMonthNote(data, month, lang) {
  const today = data.issued.slice(0, 10);
  const next = addDays(month + '-28', 5).slice(0, 7);
  if (today.slice(0, 7) !== month || addDays(today, 5).slice(0, 7) === month || !monthsOf(data).includes(next)) return '';
  const href = lang === 'bg' ? monthUrl(next + '-01') : L(lang, monthUrl(next + '-01'));
  const text = lang === 'bg' ? `Магнитни бури през ${monthTitle(next + '-01')}` : MONTH_TEXT[lang].h1(monthTitleIn(lang, next + '-01'));
  return `\n    <!-- volatile --><p class="storm-intro"><strong><a href="${href}">${text} – ${NEXT_MONTH[lang]} →</a></strong></p><!-- /volatile -->`;
}

// "Пълнолуние (суперлуна) на 24 декември" on the storm page of this month while the full moon is at most 10
// days ahead (13 Dec 2026, owner: the full moon/supermoon of 24 Dec and the possible storm of 25 Dec bring
// searches on the same days; both pages are one-visit pages, so each points to the other). Says plainly that
// the Moon does not cause storms. Changes with the day: between volatile marks.
const Moon = require('../../js/moon.js');
const MoonView = require('../../js/moon-view.js');
const SUPERMOON_KM = 363400; // same definition as build-luna.js
function moonNote(data, month) {
  const today = data.issued.slice(0, 10);
  if (today.slice(0, 7) !== month) return '';
  const from = new Date(`${today}T00:00:00Z`);
  const full = Moon.phaseEvents(from, new Date(from.getTime() + 11 * 86400000)).find(event => event.type === 2);
  if (!full) return '';
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(full.time).map(p => [p.type, p.value]));
  const day = `${parts.year}-${parts.month}-${parts.day}`;
  if (day > addDays(today, 10)) return '';
  const superMoon = MoonView.distance(full.time) <= SUPERMOON_KM;
  return `\n    <!-- volatile --><p class="storm-updated">${superMoon ? 'Суперлуна' : 'Пълнолуние'} на ${date(day, { day: 'numeric', month: 'long' })} в ${parts.hour}:${parts.minute} ч. – <a href="/luna/pylnolunie/${superMoon ? '#superluna' : ''}">кога да я гледаме от България →</a> Луната не предизвиква магнитни бури: те идват от Слънцето.</p><!-- /volatile -->`;
}

module.exports = { build, monthPage, monthUrl, monthTitle, monthTitleEn, monthTitleIn, daysIn };
if (require.main === module) {
  const { months } = build();
  console.log(`Wrote /magnitni-buri/dnes/, /utre/, /vchera/, /tazi-sedmitsa/, /kp-indeks/, /zdrave/ and ${months.length} month page(s).`);
}
