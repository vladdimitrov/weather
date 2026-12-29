// Generates the static SEO pages:
//   /vremeto/            weather by city (hub) and /vremeto/<city>/ for each city below
//   /praznici/           official holidays in Bulgaria for this year and next (from Nager.Date)
// The live forecast on the city pages comes from /js/city-forecast.js.
// Run from the repository root: node .github/scripts/build-pages.js [first year], then build-sitemap.js
//   /iztochnici/         data sources
const fs = require('fs');
const path = require('path');
const I18N = require('./i18n.js');

const ROOT = process.cwd();
const VERSION = { theme: 72, premium: 8, brand2: 7, brandHeader: 5, mobileNav: 35, languageSelector: 12, cityForecast: 45, moon: 7, lunaToday: 11, lunaLocal: 10, auroraKp: 4, placeContext: 5, skyLocal: 3, homeCities: 7, regionWeather: 9, passes: 4, share: 17, hero: 3, heroFit: 1, mobilePriority: 2 };

const CITIES = require('./bg-cities.js');

const { TXT, HOLIDAYS } = require('./text-pages.js');
const CITY_TEXT = require('./text-cities.js');
// Romanian (ski resorts first): texts in text-ro.js
const RO = require('./text-ro.js');
TXT.ro = RO.TXT;
RO.RESORTS.forEach(slug => { CITY_TEXT[slug].ro = RO.CITY[slug]; });
const BG_ONLY = require('./text-extra.js').BG;
const Agro = require('./agro.js');
const { provinceOf } = require('./bg-provinces.js');
// What the forecast of a city cannot show: a local wind the models with a 7–25 km grid miss
const LOCAL_WIND = {
  sofia: {
    bg: 'Южняк под Витоша: при силен южен вятър въздухът се спуска по склоновете на планината и се ускорява. В кварталите под Витоша – Симеоново, Драгалевци, Бояна, Княжево, Дървеница – поривите често са много по-силни, отколкото в центъра и в прогнозата за София. Затова показваме поривите по модела, който дава най-силните, а при пориви над 60 км/ч и при предупреждение на НИМХ – съобщение над прогнозата.',
    en: 'The south wind under Vitosha: in a strong southerly wind the air comes down the slopes of the mountain and speeds up. In the districts at its foot – Simeonovo, Dragalevtsi, Boyana, Knyazhevo, Darvenitsa – the gusts are often much stronger than in the centre and in the forecast for Sofia. That is why we show the gusts of the model that gives the strongest, and a notice above the forecast for gusts over 60 km/h and for warnings of NIMH.',
    de: 'Südwind am Witoscha: Bei starkem Südwind strömt die Luft die Hänge des Gebirges hinab und wird schneller. In den Vierteln am Fuß des Witoscha – Simeonowo, Dragalewzi, Bojana, Knjaschewo, Darweniza – sind die Böen oft viel stärker als im Zentrum und in der Vorhersage für Sofia. Deshalb zeigen wir die Böen des Modells mit den stärksten Werten und ab 60 km/h sowie bei Warnungen des NIMH einen Hinweis über der Vorhersage.',
    it: 'Il vento da sud sotto il Vitosha: con un forte vento da sud l’aria scende lungo i pendii della montagna e accelera. Nei quartieri ai suoi piedi – Simeonovo, Dragalevtsi, Boyana, Knyazhevo, Darvenitsa – le raffiche sono spesso molto più forti che in centro e nelle previsioni per Sofia. Per questo mostriamo le raffiche del modello che dà le più forti e, oltre i 60 km/h o con un’allerta del NIMH, un avviso sopra le previsioni.',
    es: 'El viento del sur bajo el Vitosha: con viento fuerte del sur, el aire baja por las laderas de la montaña y se acelera. En los barrios a sus pies – Simeonovo, Dragalevtsi, Boyana, Knyazhevo, Darvenitsa – las rachas suelen ser mucho más fuertes que en el centro y que en la previsión para Sofía. Por eso mostramos las rachas del modelo que da las más fuertes y, por encima de 60 km/h o con un aviso del NIMH, un mensaje sobre la previsión.',
    fr: 'Le vent du sud sous le Vitocha : par fort vent du sud, l’air descend les pentes de la montagne et accélère. Dans les quartiers à son pied – Simeonovo, Dragalevtsi, Boyana, Knyazhevo, Darvenitsa –, les rafales sont souvent bien plus fortes que dans le centre et que dans la prévision pour Sofia. C’est pourquoi nous montrons les rafales du modèle qui donne les plus fortes, et un avertissement au-dessus de la prévision pour les rafales de plus de 60 km/h et pour les alertes du NIMH.',
    nl: 'De zuidenwind onder de Vitosja: bij een harde zuidenwind stroomt de lucht langs de hellingen van de berg naar beneden en versnelt. In de wijken aan de voet – Simeonovo, Dragalevtsi, Bojana, Knjazjevo, Darvenitsa – zijn de windstoten vaak veel sterker dan in het centrum en in de verwachting voor Sofia. Daarom tonen we de windstoten van het model dat de sterkste geeft, en een melding boven de verwachting bij windstoten boven 60 km/u en bij waarschuwingen van het NIMH.'
  }
};
// A city under a mountain: a line to the page of the mountain (people of Sofia search "времето на Алеко")
const MOUNTAIN_LINK = {
  sofia: { slug: 'aleko', bg: 'Времето на Алеко и Черни връх (Витоша) – сняг на пистите и прогноза →', en: 'Weather at Aleko and Cherni Vrah (Vitosha) – snow on the slopes and forecast →' }
};
// Bulgarian cities that link to the regional pages (build-extra.js)
// Ski resorts: their pages get a ski title and description and a live snow table (/js/region-weather.js,
// data-mode="snow"): the resort and points up on the slopes, [Bulgarian name, Latin name, latitude, longitude, elevation]
const SKI_POINTS = {
  bansko: [['Банско', 'Bansko', 41.8383, 23.4885, 930], ['Шилигарника', 'Shiligarnika', 41.8050, 23.4330, 1700], ['Тодорка', 'Todorka', 41.7835, 23.4200, 2500]],
  borovets: [['Боровец', 'Borovets', 42.2667, 23.6056, 1350], ['Ситняково', 'Sitnyakovo', 42.2420, 23.5750, 1750], ['Ястребец', 'Yastrebets', 42.2300, 23.5600, 2300]],
  pamporovo: [['Пампорово', 'Pamporovo', 41.6500, 24.6950, 1650], ['Снежанка', 'Snezhanka', 41.6450, 24.6800, 1900]],
  chepelare: [['Чепеларе', 'Chepelare', 41.7247, 24.6853, 1150], ['Мечи чал', 'Mechi Chal', 41.7050, 24.6450, 1700]],
  dobrinishte: [['Добринище', 'Dobrinishte', 41.8222, 23.5631, 850], ['Безбог', 'Bezbog', 41.7350, 23.5250, 2200]],
  aleko: [['Алеко', 'Aleko', 42.5860, 23.2910, 1800], ['Черни връх', 'Cherni Vrah', 42.5625, 23.2788, 2290]],
  malyovitsa: [['Мальовица', 'Malyovitsa', 42.1960, 23.3800, 1750]],
  panichishte: [['Паничище', 'Panichishte', 42.2200, 23.3000, 1350], ['Паничище (горе)', 'Panichishte (top)', 42.2150, 23.2900, 2000]],
  semkovo: [['Семково', 'Semkovo', 42.0439, 23.5339, 1650]],
  'tsigov-chark': [['Цигов чарк', 'Tsigov Chark', 41.9900, 24.2300, 1100]],
  osogovo: [['Осогово', 'Osogovo', 42.1400, 22.5500, 1700]],
  uzana: [['Узана', 'Uzana', 42.7560, 25.2330, 1300]],
  kartala: [['Бодрост', 'Bodrost', 42.0453, 23.3378, 1450], ['Картала (горе)', 'Kartala (top)', 42.0400, 23.3600, 2250]]
};
// Hiking places high in the mountains, not ski resorts: the same live snow table (data-mode="snow") with its own texts
// (`hike` in text-pages.js), out of the lists of the resorts. 22 Dec 2026, owner: "времето рилски езера" is searched as
// much as "времето алеко" over the year and peaks in August and September (Google Trends)
const HIKE_POINTS = {
  'rilski-ezera': [['Хижа Рилски езера', 'Rila Lakes hut', 42.2130, 23.3190, 2100], ['Бъбрека', 'The Kidney lake', 42.2010, 23.3090, 2280], ['Сълзата', 'The Tear lake', 42.1960, 23.3110, 2535]]
};
// The page's own forecast is for the height of the terrain at the coordinates; those of Panichishte are up on the slope
// (2 218 m by the model, the resort is at 1 350 m), so its forecast asks for the height of the resort
const FORECAST_ELEVATION = { panichishte: 1350 };
const elevationAttr = slug => (FORECAST_ELEVATION[slug] ? ` data-elevation="${FORECAST_ELEVATION[slug]}"` : '');
// The choice of a height over the forecast (28 Dec 2026, owner): the resort and the points of its snow table;
// js/city-forecast.js loads the forecast for the chosen one. Not where there is only one height. The Seven Lakes start
// from the lake at the height of the page's own forecast.
const HEIGHT_TEXT = { bg: 'Изберете надморска височина', en: 'Choose an elevation', de: 'Höhe wählen', it: 'Scegli l’altitudine', es: 'Elige la altitud', fr: 'Choisissez l’altitude', ro: 'Alege altitudinea', nl: 'Kies een hoogte' };
const HEIGHT_CSS = '<style>.height-choice{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:720px;margin:12px auto}.height-choice p{flex:1 0 100%;margin:0;text-align:center}.height-choice button{flex:1 1 90px;min-height:52px;padding:6px 8px;border:1px solid rgba(255,255,255,.22);border-radius:12px;background:rgba(10,25,60,.55);color:#fff;font-family:inherit;font-size:.95rem;font-weight:500;line-height:1.25;box-shadow:none;cursor:pointer}.height-choice button span{display:block;font-size:.85rem;opacity:.85}.height-choice button[aria-pressed="true"]{border-color:var(--gold,#ffd700);color:var(--gold,#ffd700)}.height-choice button:focus-visible{outline:2px solid var(--gold,#ffd700);outline-offset:2px}.height-choice[aria-busy="true"]{opacity:.6}@media print{.height-choice{display:none}}</style>';
function heightChoice(slug, lang) {
  const points = SKI_POINTS[slug] || HIKE_POINTS[slug] || [];
  if (points.length < 2) return '';
  const own = HIKE_POINTS[slug] ? 1 : 0;
  return `    ${HEIGHT_CSS}
    <div class="height-choice" id="cityHeights" role="group" aria-labelledby="cityHeightsTitle">
      <p id="cityHeightsTitle">${HEIGHT_TEXT[lang]}</p>
${points.map(([bg, latin, lat, lon, elevation], i) => `      <button type="button" aria-pressed="${i === own}"${i === own ? '' : ` data-lat="${lat}" data-lon="${lon}" data-elevation="${elevation}"`}>${lang === 'bg' ? bg : latin}<span>${elevation} ${TXT[lang].m}</span></button>`).join('\n')}
    </div>
`;
}
// Seaside towns: a ski-like title about the sea and a live sea table (data-mode="sea") for a point in the
// sea off the beach (the same points as /vremeto/morska-voda/, build-extra.js)
const BG_SEA = {
  varna: [43.19, 27.99], burgas: [42.48, 27.55], sozopol: [42.43, 27.74], nesebar: [42.65, 27.77],
  'slanchev-bryag': [42.69, 27.75], 'zlatni-pyasatsi': [43.28, 28.09], albena: [43.36, 28.12], primorsko: [42.27, 27.80],
  kiten: [42.23, 27.81], obzor: [42.81, 27.92], pomorie: [42.55, 27.68], balchik: [43.39, 28.20]
};
const SEA_RESORT = slug => BG_SEA[slug] && !['varna', 'burgas'].includes(slug);  // the cities keep their usual title
// places: [[name, latitude, longitude], ...]
function seaSection(places, lang, where) {
  if (!places || !places.length) return '';
  const T = TXT[lang];
  return `
    <section class="info-card">
      <h2>${T.seaH(where)}</h2>
      <p>${T.seaIntro}</p>
      <div class="table-scroll">
      <table class="kp-table region-table" data-mode="sea">
        <thead><tr>${T.seaHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${places.map(([name, lat, lon]) => `          <tr data-lat="${lat}" data-lon="${lon}"><td>${name}</td></tr>`).join('\n')}
        </tbody>
      </table>
      <p class="storm-updated region-nojs">${T.snowNoJs}</p>
      </div>
      <p class="storm-updated">${T.seaNote}</p>
    </section>
`;
}
function hikeSection(city, lang) {
  const points = HIKE_POINTS[city.slug];
  const T = TXT[lang].hike;  // Bulgarian and English, the indexed languages
  if (!points || !T) return '';
  return `
    <section class="info-card" id="hikeSnow">
      <h2>${T.h}</h2>
      <p role="note"><strong>${T.warn}</strong></p>
      <p>${T.intro}</p>
      <div class="table-scroll">
      <table class="kp-table region-table" data-mode="snow">
        <thead><tr>${T.head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${points.map(([bg, latin, lat, lon, elevation]) => `          <tr data-lat="${lat}" data-lon="${lon}" data-elevation="${elevation}"><td>${lang === 'bg' ? bg : latin} <span class="storm-updated">${elevation} ${TXT[lang].m}</span></td></tr>`).join('\n')}
        </tbody>
      </table>
      <p class="storm-updated region-nojs">${TXT[lang].snowNoJs}</p>
      </div>
      <p class="storm-updated">${T.note}</p>
${T.text.map(([h, p]) => `      <h3>${h}</h3>\n      <p>${p}</p>`).join('\n')}
    </section>
`;
}
function snowSection(city, lang) {
  const points = SKI_POINTS[city.slug];
  if (!points) return '';
  const T = TXT[lang];
  return `
    <section class="info-card">
      <h2>${T.snowH(cityWhere(city, lang))}</h2>
      <p>${T.snowIntro}</p>
      <div class="table-scroll">
      <table class="kp-table region-table" data-mode="snow">
        <thead><tr>${T.snowHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${points.map(([bg, latin, lat, lon, elevation]) => `          <tr data-lat="${lat}" data-lon="${lon}" data-elevation="${elevation}"><td>${lang === 'bg' ? bg : latin} <span class="storm-updated">${elevation} ${T.m}</span></td></tr>`).join('\n')}
        </tbody>
      </table>
      <p class="storm-updated region-nojs">${T.snowNoJs}</p>
      </div>
      <p class="storm-updated">${T.snowNote}</p>${lang === 'bg' ? `
      <p>${BG_ONLY.ski.notes[city.slug]}</p>
      <h3>${BG_ONLY.ski.othersH}</h3>
      <div class="city-links">
        ${skiLinks(city.slug)}
        <a href="/vremeto/snyag-kurorti/" class="recent-place">${BG_ONLY.ski.allLink}</a>
      </div>` : ''}
    </section>
`;
}
// Links to the Bulgarian pages of the ski resorts (all but `except`)
const skiLinks = except => Object.keys(SKI_POINTS).filter(slug => slug !== except)
  .map(slug => `<a href="/vremeto/${slug}/" class="recent-place">${SKI_POINTS[slug][0][0]}</a>`).join('\n        ');
const REGION_OF = { varna: ['chernomorie', 'morska-voda'], burgas: ['chernomorie', 'morska-voda'], sozopol: ['chernomorie', 'morska-voda'], nesebar: ['chernomorie', 'morska-voda'], bansko: ['snyag-kurorti'], borovets: ['snyag-kurorti'], pamporovo: ['snyag-kurorti'],
  'slanchev-bryag': ['chernomorie', 'morska-voda'], 'zlatni-pyasatsi': ['chernomorie', 'morska-voda'], albena: ['chernomorie', 'morska-voda'], primorsko: ['chernomorie', 'morska-voda'],
  kiten: ['chernomorie', 'morska-voda'], obzor: ['chernomorie', 'morska-voda'], pomorie: ['chernomorie', 'morska-voda'], balchik: ['chernomorie', 'morska-voda'],
  chepelare: ['snyag-kurorti'], dobrinishte: ['snyag-kurorti'], aleko: ['snyag-kurorti'], kartala: ['snyag-kurorti'], uzana: ['snyag-kurorti'], malyovitsa: ['snyag-kurorti'], panichishte: ['snyag-kurorti'], semkovo: ['snyag-kurorti'], 'tsigov-chark': ['snyag-kurorti'], osogovo: ['snyag-kurorti'] };
const L = (lang, url) => I18N.localUrl(lang, url);
const linkTo = (url, text) => `<a href="${url}">${text}</a>`;

// Name of the city in the language of the page (Latin spelling outside Bulgarian)
const cityName = (city, lang) => (lang === 'bg' ? city.name : I18N.latinName(lang, city.slug));
const cityWhere = (city, lang) => TXT[lang].where(cityName(city, lang));

// Monthly climate of each city (built by build-climate.js); optional
const CLIMATE_FILE = path.join(__dirname, 'climate.json');
const CLIMATE = fs.existsSync(CLIMATE_FILE) ? JSON.parse(fs.readFileSync(CLIMATE_FILE, 'utf8')) : null;
// Whole degrees with a real minus sign ("−3°"), never "−0°"
const degrees = t => { const r = Math.round(t); return (r < 0 ? '−' : '') + Math.abs(r) + '°'; };
const dayMonth = (lang, month, day) => new Intl.DateTimeFormat(I18N.LOCALE[lang], { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(new Date(Date.UTC(2026, month, day, 12)));

// site: for pages other than the Bulgarian city pages (build-europe.js):
//   { climate, years, name, where }   climate of the place, its years, its name and "in <name>"
function climateSection(city, lang, site = {}) {
  const climate = site.climate || (CLIMATE && CLIMATE.cities[city.slug]);
  if (!climate) return '';
  const name = site.name || cityName(city, lang);
  const where = site.where || cityWhere(city, lang);
  const years = site.years || CLIMATE.years;
  const T = TXT[lang];
  const month = i => I18N.monthName(lang, i);
  const m = climate.months;
  const warmest = m.reduce((best, x, i) => (x.high > m[best].high ? i : best), 0);
  const coldest = m.reduce((best, x, i) => (x.low < m[best].low ? i : best), 0);
  const wettest = m.reduce((best, x, i) => (x.precip > m[best].precip ? i : best), 0);
  const yearly = m.reduce((sum, x) => sum + x.precip, 0);
  const elevation = climate.elevation >= 100 ? Math.round(climate.elevation / 10) * 10 : climate.elevation;
  const rows = m.map((x, i) =>
    `          <tr><td>${month(i)}</td><td>${degrees(x.high)}</td><td>${degrees(x.low)}</td><td>${x.precip} ${T.mm}</td><td>${x.rainDays}</td></tr>`).join('\n');
  const text = T.climateText({
    name, elevation, warm: month(warmest), warmHigh: degrees(m[warmest].high), cold: month(coldest), coldLow: degrees(m[coldest].low),
    yearly: Math.round(yearly / 10) * 10, wet: month(wettest), wetMm: m[wettest].precip
  });
  const recordDate = date => new Date(date + 'T12:00:00Z').toLocaleDateString(I18N.LOCALE[lang], lang === 'ro'
    ? { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }
    : { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
  const records = climate.records ? ` ${T.recordText({
    where, years, max: degrees(climate.records.high.t), maxDate: recordDate(climate.records.high.date),
    min: degrees(climate.records.low.t), minDate: recordDate(climate.records.low.date)
  })}` : '';
  return `
    <section class="info-card city-climate">
      <h2>${T.climateH(where)}</h2>
      <p>${text}${records}</p>${!site.name && CITY_TEXT[city.slug] ? `
      <p>${CITY_TEXT[city.slug][lang]}</p>` : ''}
      <div class="table-scroll">
      <table class="kp-table climate-table">
        <thead><tr>${T.climateHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">${T.climateNote(years)}</p>
    </section>`;
}

const joinList = (lang, items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')}${TXT[lang].and}${items[items.length - 1]}` : items[0] || '');

// When the weather is most pleasant, from the monthly climate: of the months with average highs
// of 18–28°C (the three warmest months where fewer get there), the ones closest to 24°C with the
// fewest days of rain; and the hot and the frosty months
function bestTimeSection(climate, lang, where) {
  if (!climate) return '';
  const T = TXT[lang];
  const m = climate.months.map((x, i) => ({ ...x, i }));
  // closest to a 24°C afternoon with few days of rain; at least two months
  const score = x => Math.abs(x.high - 24) + x.rainDays / 2;
  let pool = m.filter(x => x.high >= 18 && x.high <= 28);
  if (pool.length < 2) pool = [...m].sort((a, b) => b.high - a.high).slice(0, 3);
  pool.sort((a, b) => score(a) - score(b));
  const best = pool.filter((x, n) => n < 2 || score(x) <= score(pool[0]) + 3).sort((a, b) => a.i - b.i);
  const names = list => joinList(lang, list.map(x => I18N.monthName(lang, x.i)));
  const highs = best.map(x => x.high);
  const text = T.bestText({
    where,
    months: names(best),
    from: degrees(Math.min(...highs)),
    to: degrees(Math.max(...highs)),
    rain: Math.max(...best.map(x => x.rainDays)),
    hot: names(m.filter(x => x.high >= 30)),
    cold: names(m.filter(x => x.low <= -3))
  });
  return `
    <section class="info-card city-best">
      <h2>${T.bestH(where)}</h2>
      <p>${text}</p>
    </section>`;
}

// Links to the closest city pages: in the same country and across the border, with the distance
const PLACES = require('./places.js');
// The mountain passes within 45 km of a Bulgarian city (/prohodi/<slug>/), nearest first
const PASSES = require('./bg-passes.js');
const nearPasses = city => PASSES.map(pass => ({ pass, km: PLACES.distanceKm(city.lat, city.lon, pass.lat, pass.lon) }))
  .filter(item => item.km <= 45).sort((a, b) => a.km - b.km).map(item => item.pass);
function nearbySection({ lat, lon, url, country }, lang) {
  const T = TXT[lang];
  // an indexed page links only to pages indexed in its language; a noindex page keeps the nearest ones for its visitors
  // Romanian: only the places that have a Romanian page, the nearest of them
  let { home, abroad } = PLACES.nearby(lat, lon, url, country, lang !== 'ro' && PLACES.isIndexed(url, lang) ? lang : null,
    lang === 'ro' ? place => I18N.RO_URLS.includes(place.url) : null);
  if (lang === 'ro') {
    if (!home.length) return '';
    return `
    <section class="info-card city-near">
      <h2>${T.nearH}</h2>
      <div class="city-links">
        ${home.map(({ place, km }) => `<a href="${I18N.localUrl('ro', place.url)}" class="recent-place">${I18N.esc(I18N.latinName('ro', place.url.split('/')[2]))} · ${km} ${T.km}</a>`).join('\n        ')}
      </div>
    </section>`;
  }
  const links = list => list.map(({ place, km }) =>
    `<a href="${I18N.localUrl(lang, place.url)}" class="recent-place">${I18N.esc(place.name[lang])} · ${km} ${T.km}</a>`).join('\n        ');
  if (!home.length && !abroad.length) return '';
  return `
    <section class="info-card city-near">
      <h2>${T.nearH}</h2>${home.length ? `
      <div class="city-links">
        ${links(home)}
      </div>` : ''}${abroad.length ? `
      <p class="storm-updated">${T.abroad}</p>
      <div class="city-links">
        ${links(abroad)}
      </div>` : ''}
    </section>`;
}

// Sunrise and sunset on the 15th of every month (computed locally, sun.js; Sofia time,
// summer time included) and the longest and shortest day: text for searches like "изгрев София"
const { sunTimes, sunTodayHtml } = require('./sun.js');
// The same text on every Node version: ICU of Node 20 writes Bulgarian times as "07:47 ч.", newer
// versions drop the "ч.", and the pages must not change with the machine that builds them
const sunClock = (lang, zone = 'Europe/Sofia') => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return { format: date => parts.format(date) + (lang === 'bg' ? ' ч.' : '') };
};
const dayLength = (lang, sunrise, sunset) => {
  const minutes = Math.round((sunset - sunrise) / 60000);
  return TXT[lang].dayLength(Math.floor(minutes / 60), String(minutes % 60).padStart(2, '0'));
};

// site: for pages other than the Bulgarian city pages (build-europe.js):
//   { zone, where, note }   time zone of the place, "in <name>" and the note under the table
//                           (a function (year, link) -> text; the default says Bulgarian time)
// Returns '' where the Sun does not rise or set on some of the days (the formulas are good to
// about a minute up to latitude 65° only)
function sunSection(city, lang, site = {}) {
  const T = TXT[lang];
  const where = site.where || cityWhere(city, lang);
  if (Math.abs(city.lat) > 65) return '';
  const clock = sunClock(lang, site.zone);
  const year = new Date().getFullYear();
  const at = (month, day) => sunTimes(year, month, day, city.lat, city.lon);
  const rows = Array.from({ length: 12 }, (_, month) => {
    const sun = at(month, 15);
    return `          <tr><td>${dayMonth(lang, month, 15)}</td><td>${clock.format(sun.sunrise)}</td><td>${clock.format(sun.sunset)}</td><td>${dayLength(lang, sun.sunrise, sun.sunset)}</td></tr>`;
  }).join('\n');
  const longest = at(5, 21);
  const shortest = at(11, 21);
  const text = T.sunText({
    where, a: clock.format(longest.sunrise), b: clock.format(longest.sunset), len: dayLength(lang, longest.sunrise, longest.sunset),
    c: clock.format(shortest.sunrise), d: clock.format(shortest.sunset), len2: dayLength(lang, shortest.sunrise, shortest.sunset)
  });
  return `
    <section class="info-card city-sun-table">
      <h2>${T.sunH(where)}</h2>${lang === 'bg' && !site.zone ? `
      ${sunTodayHtml(where, city.lat, city.lon)}` : ''}
      <p>${text}</p>
      <div class="table-scroll">
      <table class="kp-table climate-table">
        <thead><tr>${T.sunHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">${(site.note || T.sunNote)(year, text => linkTo(L(lang, '/luna/'), text))}</p>
    </section>`;
}

let FOOTER_TEXT = { about: 'За сайта', privacy: 'Поверителност', cities: 'Всички градове', sources: 'Източници', data: 'Данни:' };
let LOGO = 'Лого';
let FOOTER_URLS = { about: '/za-saita/', privacy: '/poveritelnost/', cities: '/gradove/', sources: '/iztochnici/' };
const footer = () => `  <footer style="background: var(--card-bg); border-top: 1px solid var(--card-border); padding: 10px; box-shadow: var(--shadow-glow); position: fixed; bottom: 0; left: 0; width: 100%; margin-top: 0; height: var(--footer-height); z-index: 100; display: flex; align-items: center; justify-content: space-between;">
    <div class="logo" style="flex-shrink: 0;">
        <a href="/"><img src="/images/logo-64.webp?v=3" alt="${LOGO}" class="logo-img" width="30" height="30" style="height: 30px; width: auto;"></a>
    </div>
    <p style="font-size: 0.8em; color: #999; margin: 0; text-align: center; flex-grow: 1;">
      © <span class="current-year">${new Date().getFullYear()}</span> <a href="https://vyzya.com/" class="footer-link" rel="noopener" target="_blank">VYZYA</a>
      · <span data-nav="dataBy">${FOOTER_TEXT.data}</span> <a href="https://open-meteo.com/" class="footer-link" rel="noopener" target="_blank">Open-Meteo.com</a> (<a href="https://creativecommons.org/licenses/by/4.0/" class="footer-link" rel="noopener license" target="_blank">CC BY 4.0</a>)
      · <a href="${FOOTER_URLS.cities}" class="footer-link" data-nav="cityIndex">${FOOTER_TEXT.cities}</a>
      · <a href="${FOOTER_URLS.sources}" class="footer-link" data-nav="sourcesShort">${FOOTER_TEXT.sources}</a>
      · <a href="${FOOTER_URLS.about}" class="footer-link" data-nav="about">${FOOTER_TEXT.about}</a>
      · <a href="${FOOTER_URLS.privacy}" class="footer-link" data-nav="privacy">${FOOTER_TEXT.privacy}</a>
    </p>
  </footer>`;

const NAV_EN = I18N.NAV.en;

// multi: the page exists in the seven languages (/luna/, /en/luna/, /de/luna/ ...); url is the
// Bulgarian path.
// x-default (visitors whose language the site doesn't have) is the English page, when there is one.
// indexed: the languages in which search engines should index the page (default: all). In the
// other languages the page is "noindex, follow" and not in the sitemap, and hreflang lists only
// the indexed ones; the language switcher still finds every translation in data-alt.
// head: extra lines for the <head>, after the site stylesheets (a stylesheet of one page family)
// image: the share image of the page (1200x630), default /images/og-image.png
// langs: the languages in which the page exists (default: all five; ['bg'] for Bulgarian-only pages)
// premium: the premium look (html.premium, css/premium.css, Inter 200): home, /weather/, storms, Moon,
// air quality, the ski resorts, the 10-/14-day pages, /nebeto/ and /praznici/ (CLAUDE.md)
// css/hero.css: the ski resorts with a photo of their own; the others get the pictures of the weather only
const HERO_PHOTOS = ['bansko', 'borovets', 'pamporovo', 'aleko'];
const heroOf = slug => (HERO_PHOTOS.includes(slug) ? slug : 'mountain');
// The pages the big tiles of the home page lead to (12 Dec 2026, owner) show the tile's own picture, fixed
// (not the weather of now): hero = 'tile-ski', 'tile-peak', 'tile-sea' or 'tile-holidays' (images/home/)
const isTile = hero => hero.startsWith('tile-');

function page({ url, title, description, body, scripts = '', jsonLd = '', head = '', image = '/images/og-image.png?v=3', lang = 'bg', multi = false, base = 'bg', langs = I18N.langsFor(url), indexed = langs, premium = false, hero = '', mobilePriority = '' }) {
  const fixed = multi || lang === 'en';
  const NAV = I18N.NAV[lang];
  const nav = key => NAV[key];
  const pageUrl = multi ? I18N.localUrl(lang, url, base) : url;
  const noindex = multi && !indexed.includes(lang);
  const listed = I18N.ALL.filter(code => indexed.includes(code));
  const alternates = multi && !noindex && listed.length > 1
    ? listed.map(code => `  <link rel="alternate" hreflang="${code}" href="https://weatherpulse.eu${I18N.localUrl(code, url, base)}" />`).join('\n') +
      (listed.includes(base) ? `\n  <link rel="alternate" hreflang="x-default" href="https://weatherpulse.eu${I18N.localUrl(listed.includes('en') ? 'en' : base, url, base)}" />` : '') + '\n'
    : '';
  // links to the other indexed versions (also from a translation that is not indexed itself)
  const languageLinks = multi && listed.length > 1 ? I18N.langLinks(lang, Object.fromEntries(listed.map(code => [code, I18N.localUrl(code, url, base)]))) : '';
  const altPaths = multi ? JSON.stringify(Object.fromEntries(I18N.ALL.filter(code => langs.includes(code)).map(code => [code, I18N.localUrl(code, url, base)]))) : '';
  let languageScript;
  if (multi) {
    languageScript = `      // The page has its own language. Bulgarian (default) pages send a visitor who chose
      // another language to the translation; a translated page remembers its language.
      try {
        const saved = localStorage.getItem('selectedLanguage');
        const alt = ${altPaths};
        if ('${lang}' === '${base}') { if (saved && saved !== '${base}' && alt[saved]) location.replace(alt[saved] + location.search + location.hash); }
        else localStorage.setItem('selectedLanguage', '${lang}');
      } catch (e) { /* storage blocked */ }`;
  } else if (lang === 'en') {
    languageScript = '      // English page: the language stays English (see language-selector.js)';
  } else {
    languageScript = `      const savedLanguage = localStorage.getItem('selectedLanguage') || 'bg';
      document.documentElement.lang = savedLanguage;
      // Hidden until translated from the Bulgarian HTML (no flash of Bulgarian text)
      if (savedLanguage !== 'bg') document.documentElement.classList.add('i18n-pending');`;
  }
  const html = `<!DOCTYPE html>
<html lang="${lang}"${premium || hero ? ` class="${[premium && 'premium brand2', hero && 'hero'].filter(Boolean).join(' ')}"` : ''}${hero ? ` data-hero="${hero}"` : ''}${isTile(hero) ? ' data-sky="tile"' : ''}${fixed ? ` data-page-lang="${lang}"` : ''}${multi ? ` data-alt='${altPaths}'` : ''}>
<head>
  <!-- Generated by .github/scripts/build-pages.js; edit the script, not this file -->
  <script src="/cookie-consent.js?v=1" defer></script>
  <link rel="stylesheet" href="/css/fonts.css?v=1">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${I18N.withBrand(title)}</title>
  <link rel="canonical" href="https://weatherpulse.eu${pageUrl}" />
${alternates}${noindex ? '  <meta name="robots" content="noindex, follow">\n' : '  <meta name="robots" content="max-image-preview:large">\n'}  <meta name="description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Weather Pulse">
  <meta property="og:locale" content="${I18N.OG_LOCALE[lang]}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="https://weatherpulse.eu${pageUrl}">
  <meta property="og:image" content="https://weatherpulse.eu${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
${jsonLd}  <script>
    (function() {
${languageScript}
    })();
  </script>
  <link rel="icon" href="/images/favicon.ico?v=4" type="image/x-icon">
  <link rel="stylesheet" href="/css/weather.css?v=1">
  <link rel="stylesheet" href="/css/modern-form.css?v=1">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="theme-color" content="#162447">
  <link rel="apple-touch-icon" href="/images/icons/apple-touch-icon.png?v=4">
  <link rel="stylesheet" href="/css/theme.css?v=${VERSION.theme}">
  <link rel="stylesheet" href="/css/mobile.css?v=11">
${head}${premium ? `  <link rel="stylesheet" href="/css/premium.css?v=${VERSION.premium}">\n  <link rel="stylesheet" href="/css/brand2.css?v=${VERSION.brand2}">\n` : ''}${hero ? `  <link rel="stylesheet" href="/css/hero.css?v=${VERSION.hero}">\n` : ''}${mobilePriority ? `  <link rel="stylesheet" href="/css/mobile-priority.css?v=${VERSION.mobilePriority}">\n` : ''}</head>
<body style="font-family: 'Exo 2', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">

  <div class="nav-header" tabindex="-1" id="header">
    <div class="nav-links">
      <a href="/" class="nav-link" data-nav="home">${nav('home')}</a>
      <a href="/weather/" class="nav-link" data-nav="weather">${nav('weather')}</a>
      <a href="/maps/" class="nav-link" data-nav="maps">${nav('maps')}</a>
      <a href="${lang === 'bg' ? '/praznici/' : '/holliday_calendar/'}" class="nav-link" data-nav="holidays">${nav('holidays')}</a>
      <a href="${multi ? I18N.localUrl(lang, '/kurorti/') : '/kurorti/'}" class="nav-link" data-nav="resorts">${nav('resorts')}</a>
      <a href="/magnitni-buri/" class="nav-link" data-nav="storms">${nav('storms')}</a>
      <a href="${multi ? I18N.localUrl(lang, '/luna/') : '/luna/'}" class="nav-link" data-nav="moon">${nav('moon')}</a>
    </div>
    <div class="header-selectors" id="selectors-container">
      <!-- Background and language selectors will be inserted here by JS -->
    </div>
  </div>

  <div id="main-content" role="main" class="container info-page${mobilePriority ? ` ${mobilePriority}` : ''}" style="margin-top: calc(var(--header-height) + 20px);">
${body}
${languageLinks}  </div>

${(FOOTER_TEXT = { about: NAV.about, privacy: NAV.privacy, cities: NAV.cities, sources: NAV.sourcesShort, data: NAV.dataBy }, LOGO = I18N.LOGO_ALT[lang], FOOTER_URLS = Object.fromEntries(Object.entries({ about: '/za-saita/', privacy: '/poveritelnost/', cities: '/gradove/', sources: '/iztochnici/' }).map(([key, to]) => [key, multi ? I18N.localUrl(lang, to) : to])), footer())}

<script src="/js/mobile-nav.js?v=${VERSION.mobileNav}" defer></script>${premium ? `\n<script src="/js/brand-header.js?v=${VERSION.brandHeader}" defer></script>` : ''}
<script src="/js/language-selector.js?v=${VERSION.languageSelector}" defer></script>
<script src="/js/background-selector.js?v=9" defer></script>
${scripts}${isTile(hero) ? `<script src="/js/hero-fit.js?v=${VERSION.heroFit}" defer></script>\n` : ''}</body>
</html>
`;
  // The home, forecast, maps, holiday calendar and storms pages exist in every language
  // (build-main.js): a page in another language links to its own (/en/, /en/weather/?city=...)
  return lang === 'bg' ? html : html.replace(/href="\/(weather\/|maps\/|holliday_calendar\/|magnitni-buri\/)?(["#?])/g, (m, page = '', end) => `href="${I18N.localUrl(lang, '/' + page)}${end}`);
}

// The forecast build-forecast.js wrote into a city page stays when the page is written again
// (the generators write a "Loading…" line), as long as the place is the same
const FORECAST_BLOCK = /(<div class="city-forecast" id="cityForecast"[^>]*>\n)([\s\S]*?)(\n    <\/div>\n)/;
// The snow table of the ski resorts: build-forecast.js fills its rows with the numbers of the day between
// <!-- volatile --> marks; keep them while the table has the same places
const SNOW_TBODY = /(<table class="kp-table region-table" data-mode="snow">[\s\S]*?)((?:<!-- volatile -->)?<tbody>[\s\S]*?<\/tbody>(?:<tfoot>[\s\S]*?<\/tfoot>)?(?:<!-- \/volatile -->)?)/;
const snowPlaces = tbody => [...tbody.matchAll(/<tr data-lat="[^"]+" data-lon="[^"]+" data-elevation="[^"]+"><td>[\s\S]*?<\/td>/g)].map(m => m[0]).join('|');
function keepSnowTable(old, html) {
  const before = old.match(SNOW_TBODY);
  const after = html.match(SNOW_TBODY);
  if (!before || !after || snowPlaces(before[2]) !== snowPlaces(after[2])) return html;
  return html.replace(SNOW_TBODY, (m, head) => head + before[2]);
}

function keepForecast(file, html) {
  if (!fs.existsSync(file)) return html;
  const old = fs.readFileSync(file, 'utf8');
  html = keepSnowTable(old, html);
  const before = old.match(FORECAST_BLOCK);
  const after = html.match(FORECAST_BLOCK);
  const language = text => (text.match(/<html lang="(\w+)"/) || [])[1];
  // (the area of the Greek warnings, data-warn-gr, does not change the place)
  const place = open => open.replace(/ data-warn-gr(?:-name)?="[^"]*"/g, '');
  if (!before || !after || place(before[1]) !== place(after[1]) || language(old) !== language(html) || before[2].includes('storm-loading')) return html;
  // and the description that starts with the numbers of today and tomorrow (build-forecast.js), while
  // the description of the page is the same
  const description = old.match(/<meta name="description" content="[^"]*" data-description="([^"]*)">/);
  const fresh = (html.match(/<meta name="description" content="([^"]*)">/) || [])[1];
  if (description && description[1] === fresh) html = html.replace(/<meta name="description" content="[^"]*">/, () => description[0]);
  // the same for the title with the numbers of the day (ski resorts, the sea in winter: build-forecast.js)
  const title = old.match(/<title data-title="([^"]*)">[^<]*<\/title>/);
  const freshTitle = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  if (title && title[1] === freshTitle) html = html.replace(/<title>[^<]*<\/title>/, () => title[0]);
  return html.replace(FORECAST_BLOCK, (m, open, inner, close) => open + before[2] + close);
}

function write(relativeDir, html) {
  const dir = path.join(ROOT, relativeDir);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'index.html');
  fs.writeFileSync(file, keepForecast(file, html));
}

// A page that has moved: GitHub Pages cannot answer 301, so the old address gets a page with
// the canonical address of the new one and an immediate meta refresh, which search engines treat
// as a permanent redirect (no noindex: it would contradict the canonical)
function redirect(relativeDir, to, lang = 'bg') {
  const target = `https://weatherpulse.eu${to}`;
  const dir = path.join(ROOT, relativeDir);
  fs.mkdirSync(dir, { recursive: true });
  // The title and description of the new page (without the numbers of the day), not just "Weather Pulse":
  // Nov 2026, Google still showed 65 old /bg/europe/ addresses (2 686 impressions a week) with this title
  const targetFile = path.join(ROOT, to.split('#')[0], 'index.html');
  const targetHtml = fs.existsSync(targetFile) ? fs.readFileSync(targetFile, 'utf8').slice(0, 6000) : '';
  const targetTitle = ((targetHtml.match(/<title data-title="([^"]*)">/) || targetHtml.match(/<title>([^<]*)<\/title>/) || [])[1] || 'Weather Pulse');
  const targetDescription = (targetHtml.match(/<meta name="description" content="[^"]*" data-description="([^"]*)">/) || targetHtml.match(/<meta name="description" content="([^"]*)">/) || [])[1];
  const stable = !/<!-- volatile --><title>/.test(targetHtml);  // a title that changes every day stays out
  fs.writeFileSync(path.join(dir, 'index.html'), `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <!-- Generated by .github/scripts/build-redirects.js: this address has moved -->
  <meta charset="UTF-8">
  <title>${stable ? targetTitle : 'Weather Pulse'}</title>${stable && targetDescription ? `
  <meta name="description" content="${targetDescription}">` : ''}
  <link rel="canonical" href="${target}" />
  <meta http-equiv="refresh" content="0; url=${to}">
  <script>location.replace(${JSON.stringify(to)} + location.search + location.hash);</script>
</head>
<body>
  <p><a href="${to}">${target}</a></p>
</body>
</html>
`);
}

// (without the Seven Rila Lakes on the Bulgarian page of Pernik, which stays as it is: KEEP_OLD_LINKS)
const cityLinks = (current, lang) => CITIES
  .filter(city => city !== current && !(lang === 'bg' && city.slug === 'rilski-ezera' && KEEP_OLD_LINKS.includes(current.slug)) && (lang !== 'ro' || RO.RESORTS.includes(city.slug)))
  .map(city => `<a href="${L(lang, `/vremeto/${city.slug}/`)}" class="recent-place">${cityName(city, lang)}</a>`)
  .join('\n        ');

// The place a city page is about (name, country, coordinates), as schema.org data
function placeJson({ title, name, country, lat, lon, url, lang }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    url: `https://weatherpulse.eu${url}`,
    inLanguage: lang,
    about: {
      '@type': 'City',
      name,
      address: { '@type': 'PostalAddress', addressCountry: country },
      geo: { '@type': 'GeoCoordinates', latitude: lat, longitude: lon }
    }
  };
  return `  <script type="application/ld+json">\n${JSON.stringify(data, null, 2).replace(/^/gm, '  ').replace(/<\//g, '<\\/')}\n  </script>\n`;
}

// Pernik keeps the links of its page as they were (its 10-day page has a 28 % CTR: CLAUDE.md)
const KEEP_OLD_LINKS = ['pernik'];
const MOBILE_CITY_PILOT = new Set(['sofia', 'plovdiv', 'pernik']);
function cityPage(city, lang) {
  const pilot = lang === 'bg' && MOBILE_CITY_PILOT.has(city.slug);
  const T = TXT[lang];
  const name = cityName(city, lang);
  const where = cityWhere(city, lang);
  const hike = HIKE_POINTS[city.slug] && T.hike;
  const h1 = hike ? hike.h1 : T.cityName(where);
  const hub = lang === 'ro' ? L('ro', '/kurorti/') : L(lang, '/vremeto/');
  const params = new URLSearchParams({ city: name, lat: city.lat.toFixed(4), lon: city.lon.toFixed(4), cc: 'BG' });
  const breadcrumbs = `  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Weather Pulse", "item": "https://weatherpulse.eu${L(lang, '/')}" },
      { "@type": "ListItem", "position": 2, "name": "${T.hubName}", "item": "https://weatherpulse.eu${hub}" },
      { "@type": "ListItem", "position": 3, "name": "${h1}", "item": "https://weatherpulse.eu${L(lang, `/vremeto/${city.slug}/`)}" }
    ]
  }
  </script>
`;
  return page({
    url: `/vremeto/${city.slug}/`,
    lang,
    multi: true,
    indexed: PLACES.bgIndexed(city.slug),
    // the ski resorts have the premium look (12 Dec 2026, owner); the other city pages not yet
    premium: pilot || !!SKI_POINTS[city.slug] || !!HIKE_POINTS[city.slug],
    mobilePriority: pilot ? 'mobile-city-pilot' : '',
    // the picture behind the title (css/hero.css): the resort's own photo or the mountain of the weather
    hero: SKI_POINTS[city.slug] || HIKE_POINTS[city.slug] ? heroOf(city.slug) : '',
    // page() adds " | Weather Pulse" (when the title is short enough)
    title: hike ? hike.title : SKI_POINTS[city.slug] ? T.skiTitle(where) : SEA_RESORT(city.slug) ? T.seaTitle(where) : T.title(where),
    description: hike ? hike.description : SKI_POINTS[city.slug] ? ((T.skiDescriptionOf || {})[city.slug] || T.skiDescription(where)) : SEA_RESORT(city.slug) ? T.seaDescription(where) : T.description(where),
    jsonLd: breadcrumbs + placeJson({ title: T.cityName(where), name, country: 'BG', lat: city.lat, lon: city.lon, url: L(lang, `/vremeto/${city.slug}/`), lang }),
    body: `    <p class="breadcrumbs"><a href="${hub}">${T.hubName}</a> › ${name}</p>
    <h1>${h1}</h1>
${pilot ? '' : `    <div data-share></div>
    <p class="storm-intro">${T.intro(where)}</p>

`}${heightChoice(city.slug, lang)}    <div class="city-forecast" id="cityForecast" data-name="${name}" data-lat="${city.lat}" data-lon="${city.lon}" data-query="${params}" data-warn="${provinceOf(city.slug)}"${elevationAttr(city.slug)}>
      <div class="kp-forecast city-now" id="cityNow"><p class="storm-loading">${T.loading}</p></div>
      <div class="hourly-chart" id="todayChart" style="min-height:364px"></div>
      <div class="kp-forecast" id="cityDays" hidden></div>
    </div>${pilot ? `
    <section class="info-card city-now-details" id="cityNowDetails" hidden aria-labelledby="cityNowDetailsTitle">
      <h2 id="cityNowDetailsTitle">Допълнителни условия в момента</h2>
      <div id="cityNowDetailsBody"></div>
    </section>
    <p class="storm-intro">${T.intro(where)}</p>
    <div data-share></div>` : ''}${lang === 'bg' && !KEEP_OLD_LINKS.includes(city.slug) ? `
    <p class="city-actions city-more">
      <a class="btn" href="/vremeto/${city.slug}/10-dni/">Времето ${where} за 10 дни →</a>
      <a class="btn" href="/vremeto/${city.slug}/14-dni/">Времето ${where} за 14 дни →</a>
    </p>` : ''}
${snowSection(city, lang)}${hikeSection(city, lang)}${BG_SEA[city.slug] ? seaSection([[cityName(city, lang), ...BG_SEA[city.slug]]], lang, where) : ''}${LOCAL_WIND[city.slug] ? `
    <section class="info-card city-local-wind">
      <p>${LOCAL_WIND[city.slug][lang]}</p>${MOUNTAIN_LINK[city.slug] && MOUNTAIN_LINK[city.slug][lang] ? `
      <p><a href="${L(lang, `/vremeto/${MOUNTAIN_LINK[city.slug].slug}/`)}">${MOUNTAIN_LINK[city.slug][lang]}</a></p>` : ''}
    </section>
` : ''}
    <p class="city-actions">
      <a class="btn" href="/weather/?${params}">${T.hourly}</a>${lang === 'bg' ? `${KEEP_OLD_LINKS.includes(city.slug) ? `
      <a class="btn" href="/vremeto/${city.slug}/10-dni/">${BG_ONLY.tenDaysLink}</a>
      <a class="btn" href="/vremeto/${city.slug}/14-dni/">${BG_ONLY.fourteenDaysLink}</a>` : ''}${PLACES.weekendUrl(city.slug) ? `
      <a class="btn" href="${PLACES.weekendUrl(city.slug)}">${BG_ONLY.weekendLink}</a>` : ''}${(REGION_OF[city.slug] || []).map(region => `
      <a class="btn" href="/vremeto/${region}/">${BG_ONLY.regionLinks[region]} →</a>`).join('')}${nearPasses(city).map(pass => `
      <a class="btn" href="/prohodi/${pass.slug}/">${I18N.esc(pass.title[0].toUpperCase() + pass.title.slice(1))} →</a>`).join('')}` : ''}
      <a class="btn" href="${lang === 'bg' ? '/magnitni-buri/dnes/' : '/magnitni-buri/'}">${T.storms}</a>
      <a class="btn" href="${L(lang, '/luna/')}">${T.moon}</a>${lang === 'bg' && city.slug !== 'pernik' ? `
      <a class="btn" href="/vremeto/polen/">Полени днес →</a>` : ''}
    </p>
${Agro.on(city.slug, lang) ? Agro.section(city, where) : ''}
${sunSection(city, lang)}
${climateSection(city, lang)}
${bestTimeSection(CLIMATE && CLIMATE.cities[city.slug], lang, where)}
${nearbySection({ lat: city.lat, lon: city.lon, url: `/vremeto/${city.slug}/`, country: 'BG' }, lang)}${lang === 'bg' ? `
    <p class="city-actions"><a href="/uidzhet/?grad=${city.slug}">${BG_ONLY.widgetLink(city.name)}</a></p>` : ''}

    <section class="info-card">
      <h2>${T.others}</h2>
      <div class="city-links">
        ${cityLinks(city, lang)}
      </div>
    </section>`,
    scripts: `<script src="/js/weather-icons.js?v=16" defer></script>
<script src="/js/moon.js?v=${VERSION.moon}" defer></script>
<script src="/js/city-forecast.js?v=${VERSION.cityForecast}" defer></script>\n<script src="/js/share.js?v=${VERSION.share}" defer></script>\n${Agro.on(city.slug, lang) ? Agro.script() : ''}${SKI_POINTS[city.slug] || HIKE_POINTS[city.slug] || BG_SEA[city.slug] ? `<script src="/js/region-weather.js?v=${VERSION.regionWeather}" defer></script>\n` : ''}`
  });
}

function hubPage(lang) {
  const T = TXT[lang];
  return page({
    url: '/vremeto/',
    lang,
    multi: true,
    title: T.hubTitle,
    description: T.hubDescription,
    body: `    <h1>${T.hubTitle}</h1>
    <p class="storm-intro">${T.hubIntro(text => linkTo('/weather/', text))}</p>

    <p class="city-actions">${lang === 'bg' ? '<a class="btn" href="/vremeto/utre/">Времето утре →</a> <a class="btn" href="/vremeto/10-dni/">Времето за 10 дни →</a> <a class="btn" href="/vremeto/yanuari/">Времето през януари →</a> <a class="btn" href="/vremeto/fevruari/">Времето през февруари →</a> <a class="btn" href="/vremeto/uv-indeks/">UV индекс →</a> <a class="btn" href="/vremeto/polen/">Полени →</a> ' : ''}<a class="btn" href="${L(lang, '/europe/')}">${T.europe}</a> <a class="btn" href="${L(lang, '/gradove/')}">${I18N.NAV[lang].cities} →</a></p>
${lang === 'bg' ? `
    <section class="info-card">
      <h2>${BG_ONLY.ski.hubH}</h2>
      <div class="city-links">
        ${skiLinks()}
        <a href="/vremeto/snyag-kurorti/" class="recent-place">${BG_ONLY.ski.allLink}</a>
      </div>
      <h2>${BG_ONLY.ski.greeceH}</h2>
      <div class="city-links">
        ${BG_ONLY.ski.greece.map(([name, url]) => `<a href="${url}" class="recent-place">${name}</a>`).join('\n        ')}
      </div>
    </section>
` : ''}
    <div class="city-grid" id="cityList">
      ${CITIES.map(city => `<a href="${L(lang, `/vremeto/${city.slug}/`)}" class="city-tile" data-lat="${city.lat}" data-lon="${city.lon}"><span class="city-tile-name">${cityName(city, lang)}</span><span class="city-tile-temp"></span></a>`).join('\n      ')}
    </div>${lang === 'bg' ? `

    <section class="info-card" id="10-dni">
      <h2>${BG_ONLY.hubTenDaysH}</h2>
      <div class="city-links">
        ${CITIES.map(city => `<a href="/vremeto/${city.slug}/10-dni/" class="recent-place">${city.name}</a>`).join('\n        ')}
      </div>
    </section>

    <section class="info-card" id="14-dni">
      <h2>${BG_ONLY.hubFourteenDaysH}</h2>
      <div class="city-links">
        ${CITIES.map(city => `<a href="/vremeto/${city.slug}/14-dni/" class="recent-place">${city.name}</a>`).join('\n        ')}
      </div>
    </section>

    <section class="info-card">
      <h2>${BG_ONLY.regionLinksH}</h2>
      <div class="city-links">
        ${Object.entries(BG_ONLY.regionLinks).map(([slug, text]) => `<a href="/vremeto/${slug}/" class="recent-place">${text}</a>`).join('\n        ')}
      </div>
    </section>` : ''}`,
    scripts: `<script src="/js/weather-icons.js?v=16" defer></script>
<script src="/js/city-forecast.js?v=${VERSION.cityForecast}" defer></script>\n`
  });
}


// /iztochnici/: where every number on the site comes from (sources, models, limits), in the five
// languages (/iztochnici/, /en/iztochnici/ ...). Text in sources-text.js. The old address /contacts/
// is a redirect (build-redirects.js).
const SOURCES_TEXT = require('./sources-text.js');

function sourcesPage(lang) {
  const link = (url, text, internal) => `<a href="${internal ? L(lang, url) : url}"${internal ? '' : ' target="_blank" rel="noopener"'}>${text}</a>`;
  const t = SOURCES_TEXT[lang](link);
  return page({
    url: '/iztochnici/',
    lang,
    multi: true,
    title: t.pageTitle,
    description: t.description,
    jsonLd: `  <script type="application/ld+json">
  ${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: t.pageTitle, url: `https://weatherpulse.eu${L(lang, '/iztochnici/')}`, inLanguage: lang, publisher: { '@type': 'Organization', name: 'Weather Pulse', url: 'https://weatherpulse.eu/' } })}
  </script>
`,
    body: `    <h1>${t.title}</h1>
    <p class="storm-intro">${t.intro}</p>

    <section class="info-card">
      <h2>${t.hForecast}</h2>
      <p>${t.forecast1}</p>
      <p>${t.forecast2}</p>
    </section>

    <section class="info-card">
      <h2>${t.hCertainty}</h2>
      <p>${t.certaintyIntro}</p>
      <ul>
        <li>${t.liRange}</li>
        <li>${t.liModels}</li>
      </ul>
    </section>

    <section class="info-card">
      <h2>${t.hAll}</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>${t.thData}</th><th>${t.thSource}</th></tr></thead>
        <tbody>
${t.rows.map(([data, source]) => `          <tr><td>${data}</td><td>${source}</td></tr>`).join('\n')}
        </tbody>
      </table>
      </div>
    </section>

    <section class="info-card">
      <h2>${t.hLimits}</h2>
      <ul>
${t.limits.map(item => `        <li>${item}</li>`).join('\n')}
      </ul>
    </section>

    <section class="info-card">
      <h2>${t.hContact}</h2>
      <p>${t.contact}</p>
    </section>`
  });
}

// Official holidays (Nager.Date). A fixed-date holiday that falls on a
// weekend is moved to the next working day; those rows get a note.
const FIXED = {
  "New Year's Day": '01-01',
  'Liberation Day': '03-03',
  "International Workers' Day": '05-01',
  "Saint George's Day": '05-06',
  'Saints Cyril and Methodius Day': '05-24',
  'Unification Day': '09-06',
  'Independence Day': '09-22',
  'Christmas Eve': '12-24',
  'Christmas Day': '12-25',
  'Second day of Christmas': '12-26'
};

// The days off as the Labour Code has them (art. 154): a fixed-date holiday that falls on a
// Saturday or Sunday gives the first working day after it (Easter days are not moved). Nager.Date
// moves only some of them (in 2027 it keeps 1 May on a Saturday), so the dates are worked out
// here from the nominal ones.
function daysOff(holidays, year) {
  const iso = d => d.toISOString().slice(0, 10);
  const weekend = date => [0, 6].includes(new Date(date + 'T12:00:00Z').getUTCDay());
  const list = holidays.map(h => ({ ...h, date: FIXED[h.name] ? `${year}-${FIXED[h.name]}` : h.date }));
  const taken = new Set(list.filter(h => !weekend(h.date)).map(h => h.date));
  return list.sort((a, b) => a.date.localeCompare(b.date)).map(h => {
    if (!FIXED[h.name] || !weekend(h.date)) return h;
    const d = new Date(h.date + 'T12:00:00Z');
    do d.setUTCDate(d.getUTCDate() + 1); while (weekend(iso(d)) || taken.has(iso(d)));
    taken.add(iso(d));
    return { ...h, date: iso(d) };
  }).sort((a, b) => a.date.localeCompare(b.date));
}

const localDate = (lang, date, options) => new Date(date + 'T12:00:00Z').toLocaleDateString(I18N.LOCALE[lang], { timeZone: 'UTC', ...options });

function holidayRows(holidays, year, lang) {
  const T = TXT[lang];
  return holidays.map(holiday => {
    let name;
    if (lang === 'bg') {
      // Nager.Date writes some Cyrillic words with Latin "o"
      name = holiday.localName.replace(/oсвобождението/g, 'Освобождението').replace(/Oсманско/g, 'Османско')
        + (holiday.name === 'Second day of Christmas' ? T.secondDay : '');
    } else {
      const known = HOLIDAYS[holiday.name];
      if (!known) console.warn(`No translation for the holiday "${holiday.name}"`);
      name = known ? known[lang] : holiday.name;
    }
    const nominal = FIXED[holiday.name] && `${year}-${FIXED[holiday.name]}`;
    const moved = nominal && nominal !== holiday.date
      ? ` <span class="holiday-note">${T.holidaysMoved(localDate(lang, nominal, { day: 'numeric', month: 'long' }), localDate(lang, nominal, { weekday: 'long' }))}</span>`
      : '';
    const weekday = new Date(holiday.date + 'T12:00:00Z').getUTCDay();
    const weekend = weekday === 0 || weekday === 6 ? ' class="weekend"' : '';
    return `          <tr${weekend}><td>${localDate(lang, holiday.date, { day: 'numeric', month: 'long' })}</td><td>${localDate(lang, holiday.date, { weekday: 'long' })}</td><td>${name}${moved}</td></tr>`;
  }).join('\n');
}

// The answers of Nager.Date are kept in holidays-BG.json, so the pages can be built without it
const HOLIDAY_FILE = path.join(__dirname, 'holidays-BG.json');
let holidaysChanged = false;
async function fetchHolidays(years) {
  const saved = fs.existsSync(HOLIDAY_FILE) ? JSON.parse(fs.readFileSync(HOLIDAY_FILE, 'utf8')) : {};
  const result = await Promise.all(years.map(year =>
    fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/BG`).then(response => {
      if (!response.ok) throw new Error(`Nager.Date ${year}: ${response.status}`);
      return response.json();
    }).then(list => list.map(({ date, localName, name }) => ({ date, localName, name }))).catch(error => {
      if (!saved[year]) throw error;
      console.warn(`${error.message}; using holidays-BG.json for ${year}`);
      return saved[year];
    })));
  holidaysChanged = years.some((year, i) => JSON.stringify(saved[year]) !== JSON.stringify(result[i]));
  years.forEach((year, i) => { saved[year] = result[i]; });
  fs.writeFileSync(HOLIDAY_FILE, JSON.stringify(saved, null, 1) + '\n');
  return result;
}

function holidaysPage(years, data, lang) {
  const T = TXT[lang];
  const tables = years.map((year, i) => `
    <section class="info-card" id="y${year}">
      <h2>${T.holidaysYear(year)}</h2>
      <table class="kp-table holiday-table">
        <thead><tr>${T.holidaysHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${holidayRows(daysOff(data[i], year), year, lang)}
        </tbody>
      </table>
    </section>`).join('\n');
  const checked = localDate(lang, new Date().toISOString().slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' });
  // The date of the check moves only with new data: not on a run without Nager.Date or with the same holidays
  const published = path.join(ROOT, L(lang, '/praznici/').slice(1), 'index.html');
  const oldSource = !holidaysChanged && fs.existsSync(published)
    && (fs.readFileSync(published, 'utf8').match(/<p class="storm-updated">[^\n]*Nager\.Date[^\n]*<\/p>/) || [])[0];
  // Dec 2026: foreigners search the date of Easter in Bulgaria ("pasqua 2027 bulgaria", "feestdagen bulgarije");
  // the Orthodox Easter differs from theirs, so its dates lead the title (the next one) and the description (both)
  const easter = data.map(list => (list.find(h => h.name === 'Easter Sunday') || {}).date).filter(Boolean);
  const today = new Date().toISOString().slice(0, 10);
  const easterText = date => localDate(lang, date, { day: 'numeric', month: 'long', year: 'numeric' });
  const nextEaster = easter.find(date => date >= today) || easter[easter.length - 1];
  return page({
    url: '/praznici/',
    lang,
    multi: true,
    premium: true,
    hero: 'tile-holidays',
    title: T.holidaysTitle(years[0], years[1], easterText(nextEaster)),
    description: T.holidaysDescription(years[0], years[1], easter.map(easterText).join(' ' + ({ en: 'and', de: 'und', it: 'e', es: 'y', fr: 'et', nl: 'en' })[lang] + ' ')),
    body: `    <h1>${T.holidaysH1(years[0], years[1])}</h1>
    <p class="storm-intro">${T.holidaysIntro}</p>
    <p class="city-actions">${years.map(year => `<a class="btn" href="#y${year}">${year}</a>`).join(' ')} <a class="btn" href="${lang === 'bg' ? '/praznici/darzhavi/' : '/holliday_calendar/'}">${T.holidaysOther}</a>${lang === 'bg' ? years.map(year => ` <a class="btn" href="/praznici/pochivni-dni-${year}/">Почивни дни ${year}</a>`).join('') : ''}</p>
${tables}
    ${oldSource || `<p class="storm-updated">${T.holidaysSource(text => `<a href="https://date.nager.at/" target="_blank" rel="noopener">${text}</a>`, checked)}</p>`}`
  });
}

// Used by build-climate.js (the city list); the pages are built only when run directly
module.exports = { CITIES, cityPage, FIXED, heroOf, daysOff, page, write, redirect, VERSION, placeJson, climateSection, sunSection, bestTimeSection, nearbySection, joinList, seaSection, heightChoice, elevationAttr };
if (require.main === module) (async function main() {
  const firstYear = Number(process.argv[2]) || new Date().getFullYear();
  const years = [firstYear, firstYear + 1];
  const data = await fetchHolidays(years);
  I18N.LANGS.forEach(lang => {
    const dir = url => L(lang, url).slice(1);
    CITIES.forEach(city => write(dir(`/vremeto/${city.slug}/`), cityPage(city, lang)));
    write(dir('/vremeto/'), hubPage(lang));
    // Bulgarian: build-praznici.js (this year, next year, long weekends)
    if (lang !== 'bg') write(dir('/praznici/'), holidaysPage(years, data, lang));
    write(dir('/iztochnici/'), sourcesPage(lang));
  });
  // Romanian: the ski resorts only
  RO.RESORTS.forEach(slug => write(I18N.localUrl('ro', `/vremeto/${slug}/`).slice(1, -1), cityPage(CITIES.find(city => city.slug === slug), 'ro')));
  console.log(`Wrote ${CITIES.length} city pages, /vremeto/ and /praznici/ (${years.join('–')}) in ${I18N.LANGS.length} languages.`);

  // The sitemap: node .github/scripts/build-sitemap.js
})().catch(error => {
  console.error(error);
  process.exit(1);
});
