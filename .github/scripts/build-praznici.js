// The Bulgarian holiday pages (Bulgarian only; the translations of /praznici/ are written by build-pages.js):
//   /praznici/            the holidays and days off of this year, long weekends, working days by month,
//                         a link to next year (featured from December: a small script on the page)
//   /praznici/2027/       the same for 2027 (every year of holidays-BG.json except the current one: /praznici/<year>/)
//   /praznici/prazdnici-<year>.ics   the days off of the year for Google, Apple and Outlook calendars
// and the pages of addresses that have moved (GitHub Pages cannot answer 301: a page with the canonical
// address of the new one, a meta refresh and noindex):
//   /holliday_calendar/           -> /praznici/   (the calendar of other countries is /praznici/darzhavi/)
//   /praznici/pochivni-dni-<year>/ -> /praznici/<year>/ (the current year: /praznici/)
// The dates are the ones of the Labour Code (art. 154), from Nager.Date (holidays-BG.json, refreshed by
// build-pages.js). Days off that the Council of Ministers adds (bridge days worked off on a Saturday) are NOT
// invented: COUNCIL below says, per year, whether the decision is known.
// The weather of the next long weekend (Dec 2026): when it starts within 10 days, /praznici/ gets a table
// "Времето за Коледа (24 – 28 декември)" written here, so Google sees it (before, the numbers came only in the
// browser, js/holiday-weather.js). Median of the models of js/forecast-core.js, Open-Meteo through the day's
// cache (OmCache), between <!-- volatile --> marks; the forecast workflow runs this script every day. When
// Open-Meteo does not answer, the block of the day before stays if it is for the same days.
// Run after build-pages.js: node .github/scripts/build-praznici.js, then build-forecast.js and build-sitemap.js.
const fs = require('fs');
const path = require('path');
const I18N = require('./i18n.js');
const { page, write, VERSION, daysOff, FIXED } = require('./build-pages.js');
const PLACES = require('./places.js');
const { TXT } = require('./text-pages.js');
const vm = require('vm');
const OmCache = require('./om-cache.js');

const ROOT = process.cwd();
const HOLIDAYS = JSON.parse(fs.readFileSync(path.join(__dirname, 'holidays-BG.json'), 'utf8'));
const esc = I18N.esc;
const YEARS = Object.keys(HOLIDAYS).map(Number).sort();
const NOW = new Date();
// /praznici/ is always the year we are in, also when holidays-BG.json has no next year yet (23 Dec 2026: it asked for
// one, so with 2026 and 2027 in the file /praznici/ would have stayed on 2026 after New Year; only the link to the
// next year waits for its data)
const CURRENT = Math.max(YEARS[0], Math.min(NOW.getFullYear(), YEARS[YEARS.length - 1]));

// Days off added by decisions of the Council of Ministers (bridge days, worked off on a Saturday):
//   undefined: not mentioned; null: the decision is still awaited; { off: [...], work: [...] }: published (not supported yet)
const COUNCIL = { 2027: null };
const PENDING = 'Очаква се решение на Министерския съвет';

const WEEKDAY = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'];
const WEEKDAY_SHORT = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const parse = iso => new Date(iso + 'T12:00:00Z');
const dm = iso => `${parse(iso).getUTCDate()} ${I18N.monthName('bg', parse(iso).getUTCMonth())}`;
const dmShort = iso => `${WEEKDAY_SHORT[parse(iso).getUTCDay()]}, ${dm(iso)}`;
const wd = iso => WEEKDAY[parse(iso).getUTCDay()];
const days = n => `${n} ${n === 1 ? 'ден' : 'дни'}`;
const cleanName = name => name.replace(/oсвобождението/g, 'освобождението').replace(/Oсманско/g, 'Османско');

// Orthodox Easter (Meeus, Julian calendar + 13 days for 1900-2099): checked against Nager.Date
function easter(year) {
  const a = year % 4, b = year % 7, c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  const date = new Date(Date.UTC(year, month - 1, day + 13, 12));
  return date.toISOString().slice(0, 10);
}

function yearData(year) {
  const list = daysOff(HOLIDAYS[year], year).map(h => ({ ...h, localName: cleanName(h.localName) }));
  const byDate = new Map();
  list.forEach(h => byDate.set(h.date, byDate.has(h.date) ? `${byDate.get(h.date)}; ${h.localName}` : h.localName));
  const iso = d => d.toISOString().slice(0, 10);
  const all = [];
  for (let d = new Date(Date.UTC(year, 0, 1, 12)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
    const w = d.getUTCDay();
    all.push({ date: iso(d), month: d.getUTCMonth(), off: w === 0 || w === 6 || byDate.has(iso(d)), holiday: byDate.get(iso(d)) });
  }
  // runs of days off (weekends included); the long weekends are the runs of 3+ days that contain a holiday
  const runs = [];
  for (let i = 0; i < all.length;) {
    if (!all[i].off) { i++; continue; }
    let j = i;
    while (j + 1 < all.length && all[j + 1].off) j++;
    runs.push(all.slice(i, j + 1));
    i = j + 1;
  }
  const runLength = new Map();
  runs.forEach(run => run.forEach(day => runLength.set(day.date, run.length)));
  const long = runs.filter(run => run.length >= 3 && run.some(day => day.holiday));
  const total = all.filter(day => day.off).length;
  const months = Array.from({ length: 12 }, (_, m) => {
    const inMonth = all.filter(day => day.month === m);
    return { m, work: inMonth.filter(day => !day.off).length, off: inMonth.filter(day => day.off).length };
  });
  const easterSunday = list.find(h => h.name === 'Easter Sunday');
  if (!easterSunday || easterSunday.date !== easter(year)) throw new Error(`Easter ${year}: Nager.Date says ${easterSunday && easterSunday.date}, computed ${easter(year)}`);
  return { year, list, all, runs, runLength, long, total, work: all.length - total, months, easter: easterSunday.date };
}

// Where to go on a long weekend, by season: [[label, url], ...] of pages that exist
const SEASON = month => (month >= 5 && month <= 8 ? 'summer' : month === 3 || month === 4 || month === 9 ? 'spring' : 'winter');  // 0-based
const GO = {
  winter: {
    text: 'Със сняг по пистите:',
    links: [['Банско', '/vremeto/bansko/'], ['Боровец', '/vremeto/borovets/'], ['Пампорово', '/vremeto/pamporovo/'], ['Чепеларе', '/vremeto/chepelare/'], ['Сняг по всички курорти →', '/vremeto/snyag-kurorti/']],
    weather: ['/vremeto/bansko/', '/vremeto/borovets/', '/vremeto/pamporovo/']
  },
  spring: {
    text: 'На море и в Гърция:',
    links: [['Созопол', '/vremeto/sozopol/'], ['Несебър', '/vremeto/nesebar/'], ['Тасос', '/europe/greece/thassos/'], ['Кавала', '/europe/greece/kavala/'], ['Халкидики', '/europe/greece/halkidiki/'], ['Времето по Черноморието →', '/vremeto/chernomorie/']],
    weather: ['/vremeto/sozopol/', '/europe/greece/thassos/', '/europe/greece/kavala/']
  },
  summer: {
    text: 'На море и в Гърция:',
    links: [['Слънчев бряг', '/vremeto/slanchev-bryag/'], ['Златни пясъци', '/vremeto/zlatni-pyasatsi/'], ['Созопол', '/vremeto/sozopol/'], ['Тасос', '/europe/greece/thassos/'], ['Халкидики', '/europe/greece/halkidiki/'], ['Температура на морската вода →', '/vremeto/morska-voda/']],
    weather: ['/vremeto/slanchev-bryag/', '/vremeto/sozopol/', '/europe/greece/thassos/']
  }
};
const BIG = ['/vremeto/sofia/', '/vremeto/plovdiv/', '/vremeto/varna/', '/vremeto/burgas/'];
const byUrl = Object.fromEntries(PLACES.PLACES.map(place => [place.url, place]));
const place = url => {
  if (!byUrl[url]) throw new Error(`build-praznici.js: no page ${url}`);
  if (!fs.existsSync(path.join(ROOT, url, 'index.html'))) throw new Error(`build-praznici.js: ${url} does not exist`);
  return byUrl[url];
};
// every link and every place of the lists must be a page that exists
Object.values(GO).forEach(g => {
  g.links.forEach(([, url]) => { if (!fs.existsSync(path.join(ROOT, url, 'index.html'))) throw new Error(`build-praznici.js: no page ${url}`); });
  g.weather.forEach(place);
});
BIG.forEach(place);
// The climate of the month of a long weekend (climate.json, climate-europe.json: ERA5 2015–2024), written into the
// page: what weather to expect months ahead, when the forecast does not reach the date yet
const CLIMATE = {};
let CLIMATE_SOURCE = '';
for (const name of ['climate.json', 'climate-europe.json']) {
  const file = path.join(__dirname, name);
  if (!fs.existsSync(file)) continue;
  const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  Object.assign(CLIMATE, json.cities);
  CLIMATE_SOURCE = CLIMATE_SOURCE || `${json.source}`;
}
const climateOf = url => {
  const m = url.match(/^\/vremeto\/([a-z-]+)\/$/) || url.match(/^\/europe\/([a-z-]+\/[a-z-]+)\/$/);
  return m ? CLIMATE[m[1]] || null : null;
};
const tempC = t => `${Math.round(t) < 0 ? '−' : ''}${Math.abs(Math.round(t))}°`;
function climateTable(urls, month) {
  const rows = urls.map(url => ({ url, c: climateOf(url) })).filter(r => r.c);
  if (!rows.length) return '';
  const monthName = I18N.monthName('bg', month);
  return `
      <p><strong>Какво време да очаквате.</strong> Средно през ${monthName} (2015–2024):</p>
      <div class="table-scroll">
      <table class="kp-table holiday-climate">
        <thead><tr><th>Място</th><th>Ден</th><th>Нощ</th><th>Дни с валеж</th></tr></thead>
        <tbody>
${rows.map(({ url, c }) => `          <tr><td><a href="${url}">${esc(byUrl[url].name.bg)}</a></td><td>${tempC(c.months[month].high)}</td><td>${tempC(c.months[month].low)}</td><td>${c.months[month].rainDays}</td></tr>`).join('\n')}
        </tbody>
      </table>
      </div>`;
}
const placeJson = urls => JSON.stringify(urls.map(url => ({ name: byUrl[url].name.bg, lat: byUrl[url].lat, lon: byUrl[url].lon, url })));

function breadcrumbs(items) {
  return `  <script type="application/ld+json">
  ${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `https://weatherpulse.eu${url}` })) })}
  </script>
`;
}

// Questions and answers (the same text is in the page and in the FAQPage data)
function faq(data) {
  const { year, list, long, total, work } = data;
  const dates = [...new Set(list.map(h => h.date))];
  // the dates of the holidays, shortened: "30 април – 3 май"
  const spans = [];
  dates.forEach(date => {
    const last = spans[spans.length - 1];
    if (last && parse(date) - parse(last.to) === 86400000) last.to = date; else spans.push({ from: date, to: date });
  });
  const span = s => (s.from === s.to ? dm(s.from) : `${dm(s.from)} – ${dm(s.to)}`);
  const q = [];
  q.push([`Кои са почивните дни през ${year} г.?`,
    `По Кодекса на труда през ${year} г. официалните почивни дни са: ${spans.map(span).join('; ')}. С всички съботи и недели неработните дни са ${total}, а работните ${work}.`
    + (COUNCIL[year] === null ? ` Допълнителни почивни дни (мостове) ще има само ако ги обяви Министерският съвет: ${PENDING.toLowerCase()}.` : '')]);
  const e = list.find(h => h.name === 'Easter Sunday');
  const good = list.find(h => h.name === 'Good Friday');
  const monday = list.find(h => h.name === 'Easter Monday');
  q.push([`Кога е Великден ${year}?`,
    `Православният Великден през ${year} г. е на ${dm(e.date)} (${wd(e.date)}). Почивните дни са от Разпети петък (${dm(good.date)}) до Велики понеделник (${dm(monday.date)}), а Разпети петък, Велика събота, Великден и Велики понеделник са официални празници по Кодекса на труда.`]);
  q.push([`Колко дълги уикенда има през ${year} г.?`,
    long.length
      ? `През ${year} г. има ${long.length} ${long.length === 1 ? 'дълъг уикенд' : 'дълги уикенда'} (3 или повече почивни дни подред): ${long.map(run => `${span({ from: run[0].date, to: run[run.length - 1].date })} (${days(run.length)})`).join('; ')}.`
      : `През ${year} г. няма периоди от 3 или повече почивни дни подред.`]);
  q.push([`Има ли мостове и отработване през ${year} г.?`,
    COUNCIL[year] === null
      ? `${PENDING}. Мостовете и отработването на почивните дни се определят с негово решение. Датите на тази страница са само по Кодекса на труда и ще бъдат допълнени, когато решението бъде публикувано.`
      : 'Допълнителни почивни дни, които се отработват в събота, се определят с решение на Министерския съвет. Датите на тази страница са по Кодекса на труда, без такива мостове.']);
  return q;
}

function dataFor(year) { return yearData(year); }

const STYLE = `  <style>
    .long-weekend h3 { margin: 0 0 6px; }
    .long-weekend .city-links { margin: 6px 0 10px; }
    .holiday-forecast { margin-top: 10px; }
    .holiday-forecast table { font-size: 0.9em; }
    .holiday-forecast td, .holiday-forecast th { text-align: center; white-space: nowrap; }
    .holiday-forecast td:first-child, .holiday-forecast th:first-child { text-align: left; }
    .holiday-forecast .hf-min { opacity: 0.7; }
    .holiday-forecast .hf-rain { display: block; font-size: 0.8em; opacity: 0.7; }
    .holiday-pending { border-left: 4px solid var(--gold, #ffd700); }
    .next-year-featured { border: 1px solid var(--gold, #ffd700); }
    .holiday-faq h3 { margin: 14px 0 4px; }
  </style>
`;

function yearBody(data, years, main) {
  const { year, list, long, total, work, months, runLength } = data;
  const other = years.filter(y => y !== year);
  const T = TXT.bg;
  const rows = list.map(h => {
    const nominal = FIXED[h.name] && `${year}-${FIXED[h.name]}`;
    const moved = nominal && nominal !== h.date
      ? ` <span class="holiday-note">${T.holidaysMoved(dm(nominal), wd(nominal))}</span>` : '';
    const weekday = parse(h.date).getUTCDay();
    return `          <tr${weekday === 0 || weekday === 6 ? ' class="weekend"' : ''}><td>${dm(h.date)}</td><td>${wd(h.date)}</td><td>${esc(h.localName)}${h.name === 'Second day of Christmas' ? ' (втори ден)' : ''}${moved}</td><td>${days(runLength.get(h.date))}</td></tr>`;
  }).join('\n');

  const longBlocks = long.map(run => {
    const from = run[0].date, to = run[run.length - 1].date;
    const season = SEASON(parse(from).getUTCMonth());
    const go = GO[season];
    const reasons = [...new Set(run.filter(day => day.holiday).flatMap(day => day.holiday.split('; ')))].join('; ');
    const weather = [...BIG, ...go.weather];
    return `
    <article class="info-card long-weekend" id="uikend-${from}" data-holiday-weather data-from="${from}" data-to="${to}" data-places="${esc(placeJson(weather))}">
      <h3>${dm(from)} – ${dm(to)} <span class="storm-updated">· ${days(run.length)} почивка</span></h3>
      <p>${dmShort(from)} – ${dmShort(to)}. Повод: ${esc(reasons)}.</p>
      <p><strong>Къде да отидете.</strong> ${go.text}</p>
      <div class="city-links">
        ${go.links.map(([name, url]) => `<a href="${url}" class="recent-place">${esc(name)}</a>`).join('\n        ')}
      </div>
${climateTable([BIG[0], ...go.weather], parse(from).getUTCMonth())}
      <div class="holiday-forecast" hidden></div>
    </article>`;
  }).join('\n');

  const holidayDates = [...new Set(list.map(h => h.date))].map(date => ({ date, name: list.filter(h => h.date === date).map(h => h.localName)[0] }));
  const questions = faq(data);
  return {
    html: `
${COUNCIL[year] === null ? `    <section class="info-card holiday-pending">
      <p><strong>${PENDING}.</strong> Министерският съвет определя с решение допълнителните почивни дни (мостове), които се отработват в събота. За ${year} г. такова решение още не е публикувано, затова по-долу са само дните по Кодекса на труда (чл. 154), без мостове и без отработване. Страницата ще бъде допълнена след решението.</p>
    </section>
` : ''}
${main && UPCOMING ? UPCOMING : `    <section class="info-card holiday-upcoming" id="upcoming" data-holiday-next data-holidays="${esc(JSON.stringify(holidayDates))}" data-places="${esc(placeJson(BIG))}" hidden>
      <h2>Времето за най-близкия празник</h2>
      <div class="holiday-forecast"></div>
    </section>
`}
    <section class="info-card" id="y${year}">
      <h2>Официални празници и почивни дни през ${year} г.</h2>
      <div class="table-scroll">
      <table class="kp-table holiday-table">
        <thead><tr><th>Дата</th><th>Ден</th><th>Празник</th><th>Почивни дни подред</th></tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">„Почивни дни подред“ са последователните почивни дни, в които влиза празникът, със съботите и неделите около него. Когато официален празник (освен Великден) е в събота или неделя, почивният ден е първият следващ работен ден (чл. 154 от Кодекса на труда).</p>
    </section>

    <section class="info-card" id="dalgi-uikendi">
      <h2>Дълги уикенди ${year}</h2>
${long.length ? `      <p>${long.length === 1 ? 'Един период' : `${long.length} периода`} от 3 или повече почивни дни подред. При всеки – къде да отидете и какво време да очаквате там: средните дневни и нощни температури и дните с валеж за месеца${year === NOW.getFullYear() || year === NOW.getFullYear() + 1 ? ', а когато уикендът наближи – прогнозата за тези дни' : ''}.</p>
      <p class="storm-updated">Средните стойности са за 2015–2024 г. по данни на Open-Meteo (ERA5), модел с мрежа около 10 км. „Дни с валеж“ са дните от месеца с поне 1 мм дъжд или сняг.</p>` : `      <p>През ${year} г. няма периоди от 3 или повече почивни дни подред.</p>`}
    </section>
${longBlocks}

    <section class="info-card" id="rabotni-dni">
      <h2>Колко работни дни има всеки месец през ${year} г.</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Месец</th><th>Работни дни</th><th>Почивни дни</th></tr></thead>
        <tbody>
${months.map(({ m, work: w, off }) => `          <tr><td>${I18N.monthName('bg', m)}</td><td>${w}</td><td>${off}</td></tr>`).join('\n')}
          <tr><td><strong>Общо</strong></td><td><strong>${work}</strong></td><td><strong>${total}</strong></td></tr>
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Почивни дни са съботите, неделите и официалните празници${COUNCIL[year] === null ? ' (без мостове – ' + PENDING.toLowerCase() + ')' : ''}.</p>
    </section>

    <section class="info-card holiday-faq" id="vaprosi">
      <h2>Често задавани въпроси</h2>
${questions.map(([qq, a]) => `      <h3>${esc(qq)}</h3>\n      <p>${esc(a)}</p>`).join('\n')}
    </section>

${NOW < new Date('2027-08-03T00:00:00+03:00') ? `    <p class="city-actions"><a class="btn" href="/nebeto/zatamnenie/">Слънчево затъмнение на 2 август 2027 →</a></p>
` : ''}    <p class="storm-updated">Източник на празниците: <a href="https://date.nager.at/" target="_blank" rel="noopener">Nager.Date</a><!-- volatile -->, проверено на ${NOW.getDate()}.${String(NOW.getMonth() + 1).padStart(2, '0')}.${NOW.getFullYear()}<!-- /volatile -->.</p>`,
    questions,
    other
  };
}

// "Почивни дни през март / април / май / септември" (29 Dec 2026, owner, Google Trends): the days off of each month in one
// line, first on the page. A run that crosses a month is named in the month where it begins.
function monthsBlock(data) {
  const { year, list, runs } = data;
  const rows = [], none = [];
  for (let m = 0; m < 12; m++) {
    const dates = [...new Set(list.map(h => h.date))].filter(date => parse(date).getUTCMonth() === m);
    const name = I18N.monthName('bg', m);
    if (!dates.length) { none.push(name); continue; }
    const long = runs.filter(run => run.length >= 3 && run.some(day => day.holiday) && parse(run[0].date).getUTCMonth() === m);
    const text = dates.map(date => `${dm(date)} (${wd(date)})`).join(', ')
      + (long.length ? `. Подред: ${long.map(run => `${dm(run[0].date)} – ${dm(run[run.length - 1].date)}, ${days(run.length)}`).join('; ')}` : '');
    rows.push(`        <li><strong>${name[0].toUpperCase()}${name.slice(1)}:</strong> ${text}.</li>`);
  }
  return `
    <section class="info-card" id="po-mesetsi">
      <h2>Почивни дни ${year} по месеци</h2>
      <ul>
${rows.join('\n')}
      </ul>
      <p>Великден ${year} е на ${dm(data.easter)}. Без официални празници: ${none.join(', ').replace(/, ([^,]+)$/, ' и $1')}.</p>
    </section>
`;
}

function yearPage(data, years) {
  const { year, long } = data;
  const main = year === CURRENT;
  const url = main ? '/praznici/' : `/praznici/${year}/`;
  const body = yearBody(data, years, main);
  const nextYear = years.find(y => y > year);
  const next = nextYear && yearData(nextYear);
  // Nov 2026: the pages had almost no impressions; the title starts with the most searched words ("почивни дни 2027")
  // and adds what the big sites do not have: the weather in the resorts on the long weekends
  // 29 Dec 2026 (owner, Google Trends): "официални почивни дни" is searched as much as "почивни дни 2027", then by month
  const title = `Официални почивни дни ${year} – по месеци и дълги уикенди`;
  const description = `Официални почивни дни ${year} по месеци: 3 март, Великден, май, септември и Коледа. ${long.length} ${long.length === 1 ? 'дълъг уикенд' : 'дълги уикенда'} и какво време да очаквате тогава.`;
  if (description.length > 155) throw new Error(`description of ${url} has ${description.length} characters`);
  const links = `    <p class="city-actions">${years.map(y => `<a class="btn" href="${y === CURRENT ? '/praznici/' : `/praznici/${y}/`}"${y === year ? ' aria-current="page"' : ''}>Почивни дни ${y}</a>`).join(' ')} <a class="btn" href="/praznici/prazdnici-${year}.ics" download>Добави в календара (.ics)</a>${fs.existsSync(path.join(ROOT, `luna/${year}/index.html`)) ? ` <a class="btn" href="/luna/${year}/">Лунен календар ${year}</a>` : ''} <a class="btn" href="/praznici/darzhavi/">Празници в други държави →</a></p>`;
  const teaser = next ? `
    <section class="info-card" id="nextYear">
      <h2><a href="/praznici/${nextYear}/">Почивни дни ${nextYear} →</a></h2>
      <p>Великден ${nextYear}: ${dm(next.easter)}. ${next.long.length} ${next.long.length === 1 ? 'дълъг уикенд' : 'дълги уикенда'}: ${next.long.map(run => `${dm(run[0].date)} – ${dm(run[run.length - 1].date)} (${days(run.length)})`).join('; ')}. ${next.total} почивни и ${next.work} работни дни.${COUNCIL[nextYear] === null ? ` ${PENDING}.` : ''}</p>
    </section>` : '';
  const featured = next ? `
    <script>
      // From December the next year comes first: its card moves up under the introduction
      (function () {
        var now = new Date();
        if (now.getFullYear() > ${year} || now.getMonth() === 11) {
          var card = document.getElementById('nextYear'), intro = document.querySelector('.storm-intro');
          if (card && intro) { card.classList.add('next-year-featured'); intro.parentNode.insertBefore(card, intro.nextSibling); }
        }
      })();
    </script>` : '';
  const intro = `През ${year} г. в България има ${data.total} неработни дни (съботи, недели и официални празници) и ${data.work} работни дни. Списъкът е по Кодекса на труда${next ? `. Вижте и <a href="/praznici/${nextYear}/">почивните дни ${nextYear}</a>` : ''}.`;
  return page({
    ...(main ? { lang: 'bg', multi: true } : { lang: 'bg', multi: true, langs: ['bg'] }),
    url,
    premium: true,
    hero: 'tile-holidays',
    title,
    description,
    head: STYLE,
    jsonLd: breadcrumbs([['Weather Pulse', '/'], ...(main ? [[`Официални празници ${year}`, '/praznici/']] : [['Официални празници', '/praznici/'], [`Почивни дни ${year}`, url]])])
      + `  <script type="application/ld+json">
  ${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'bg', mainEntity: body.questions.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}
  </script>
`,
    body: `${main ? '' : `    <p class="breadcrumbs"><a href="/praznici/">Официални празници</a> › Почивни дни ${year}</p>\n`}    <h1>Официални празници и почивни дни в България през ${year} г.</h1>
    <p class="storm-intro">${intro}</p>
${links}
${monthsBlock(data)}${body.html}
${teaser}
${featured}`,
    scripts: `<script src="/js/forecast-core.js?v=9" defer></script>
<script src="/js/holiday-weather.js?v=2" defer></script>\n`
  });
}

// the days off of a year as an iCalendar file (all-day events)
function ics(data) {
  const ymd = iso => iso.replace(/-/g, '');
  const next = iso => { const d = parse(iso); d.setUTCDate(d.getUTCDate() + 1); return ymd(d.toISOString().slice(0, 10)); };
  const stamp = `${data.year - 1}1201T000000Z`;  // fixed: the file changes only when the days off change
  const events = data.list.map((h, i) => `BEGIN:VEVENT
UID:${data.year}-${i + 1}-${h.date}@weatherpulse.eu
DTSTAMP:${stamp}
DTSTART;VALUE=DATE:${ymd(h.date)}
DTEND;VALUE=DATE:${next(h.date)}
SUMMARY:${h.localName.replace(/[,;]/g, ' ·')}
TRANSP:TRANSPARENT
END:VEVENT`);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//Weather Pulse//Official holidays ${data.year}//BG`, 'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:Официални празници ${data.year} (България)`, 'X-WR-TIMEZONE:Europe/Sofia', ...events.flatMap(e => e.split('\n')), 'END:VCALENDAR'];
  return lines.join('\r\n') + '\r\n';
}

// A moved address: canonical to the new one, a meta refresh, noindex and a visible link
function moved(dir, to, extra = '') {
  const target = `https://weatherpulse.eu${to}`;
  fs.mkdirSync(path.join(ROOT, dir), { recursive: true });
  fs.writeFileSync(path.join(ROOT, dir, 'index.html'), `<!DOCTYPE html>
<html lang="bg">
<head>
  <!-- Generated by .github/scripts/build-praznici.js: this address has moved -->
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Страницата е преместена | Weather Pulse</title>
  <link rel="canonical" href="${target}">
  <meta http-equiv="refresh" content="0; url=${target}">
  <meta name="robots" content="noindex">
${extra}  <script>location.replace(${JSON.stringify(to)} + location.search + location.hash);</script>
</head>
<body>
  <p><a href="${target}">Страницата е преместена</a></p>
</body>
</html>
`);
}


// ---------- the weather of the next long weekend, written into the page ----------
const UP_DAYS = 10;   // the block appears when the long weekend starts at most this many days ahead
const UP_START = '<!-- holiday-forecast -->';
const UP_END = '<!-- /holiday-forecast -->';
const API = 'https://api.open-meteo.com/v1/forecast';
const browser = { window: {}, console, document: { documentElement: { lang: 'bg' } } };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/forecast-core.js'), 'utf8'), browser);
const Core = browser.window.ForecastCore;
const sofiaToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia' }).format(new Date());
const addDays = (iso, n) => { const d = parse(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const degrees = v => { const r = Math.round(v); return `${r < 0 ? '−' : ''}${Math.abs(r)}°`; };
const occasion = reasons => (/Рождество|Бъдни/.test(reasons) ? 'Коледа' : /Нова година/.test(reasons) ? 'Нова година' : /Великден/.test(reasons) ? 'Великден' : 'дългия уикенд');

function nextLongWeekend(today) {
  const limit = addDays(today, UP_DAYS);
  for (const year of YEARS) {
    const run = yearData(year).long.find(r => r[r.length - 1].date >= today && r[0].date <= limit);
    if (run) return run;
  }
  return null;
}

// '' when no long weekend is near, null when Open-Meteo did not answer
async function upcomingBlock(today) {
  const run = nextLongWeekend(today);
  if (!run) return '';
  const from = run[0].date, to = run[run.length - 1].date;
  const last = addDays(today, 15);
  const dates = run.map(day => day.date).filter(date => date >= today && date <= last);
  const urls = [...BIG, ...GO[SEASON(parse(from).getUTCMonth())].weather];
  const places = urls.map(place);
  const url = `${API}?latitude=${places.map(p => p.lat).join(',')}&longitude=${places.map(p => p.lon).join(',')}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum&forecast_days=16&timezone=Europe%2FSofia&models=${Core.MODELS.join(',')}`;
  let answers;
  try {
    const json = await OmCache.json(url, async () => {
      // tried again like the city pages: on 23 Dec 2026 one failed request at 04:47 left this table to a later run,
      // whose newer forecast differed from the city pages by up to 2°
      const WAITS = [20000, 65000, 65000];
      for (let attempt = 0; ; attempt++) {
        let problem;
        try {
          const response = await fetch(url);
          if (response.ok) return await response.json();
          problem = new Error(`Open-Meteo answered ${response.status}`);
          if (response.status !== 429 && response.status < 500) attempt = WAITS.length;
        } catch (error) { problem = error; }
        if (attempt >= WAITS.length) throw problem;
        await new Promise(resolve => setTimeout(resolve, WAITS[attempt]));
      }
    });
    answers = (Array.isArray(json) ? json : [json]).map(answer => Core.collapse(answer).daily);
    if (answers.length !== places.length) throw new Error(`${answers.length} answers for ${places.length} places`);
  } catch (error) {
    console.log(`Holiday forecast: ${error.message}; the page keeps the block it has.`);
    return null;
  }
  const reasons = [...new Set(run.filter(day => day.holiday).flatMap(day => day.holiday.split('; ')))].join('; ');
  const name = occasion(reasons);
  const value = (daily, key, date) => { const i = daily.time.indexOf(date); return i < 0 ? null : daily[key][i]; };
  const cell = (daily, date) => {
    const max = value(daily, 'temperature_2m_max', date), min = value(daily, 'temperature_2m_min', date);
    if (typeof max !== 'number' || typeof min !== 'number') return '<td>–</td>';
    const rain = value(daily, 'precipitation_sum', date), snow = value(daily, 'snowfall_sum', date);
    const fall = snow >= 1 ? ` <span class="hf-rain">${Math.round(snow)} см сняг</span>` : rain >= 1 ? ` <span class="hf-rain">${Math.round(rain)} мм</span>` : '';
    return `<td>${degrees(max)} <span class="hf-min">/ ${degrees(min)}</span>${fall}</td>`;
  };
  const rows = places.map((p, i) => `          <tr><td><a href="${p.url}">${esc(p.name.bg)}</a></td>${dates.map(date => cell(answers[i], date)).join('')}</tr>`).join('\n');
  // one sentence for people and for the snippet: Sofia and the snow in the resorts
  const sofia = answers[0];
  const highs = dates.map(d => value(sofia, 'temperature_2m_max', d)).filter(v => typeof v === 'number');
  const lows = dates.map(d => value(sofia, 'temperature_2m_min', d)).filter(v => typeof v === 'number');
  const snowAt = places.map((p, i) => ({ p, cm: Math.round(dates.reduce((sum, d) => sum + (value(answers[i], 'snowfall_sum', d) || 0), 0)) }))
    .filter(x => x.cm >= 1 && !BIG.includes(x.p.url));
  const summary = highs.length ? `В София: от ${degrees(Math.min(...lows))} нощем до ${degrees(Math.max(...highs))} денем.${snowAt.length ? ` Нов сняг: ${snowAt.map(x => `${esc(x.p.name.bg)} ${x.cm} см`).join(', ')}.` : ''}` : '';
  const partial = dates.length < run.length ? ' Последните дни още са извън прогнозата (16 дни) и ще се добавят.' : '';
  return `${UP_START}<!-- volatile -->
    <section class="info-card holiday-upcoming" id="upcoming" data-from="${from}" data-to="${to}">
      <h2>Времето за ${name} (${dm(from)} – ${dm(to)})</h2>
      <p>${days(run.length)} почивка: ${dmShort(from)} – ${dmShort(to)}. ${summary}</p>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Град / курорт</th>${dates.map(d => `<th>${dmShort(d)}</th>`).join('')}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Прогноза от ${dm(today)}: медиана на моделите ECMWF, ICON и GFS (Open-Meteo), максимална / минимална температура, валеж от 1 мм и нов сняг. Обновява се всяка сутрин.${partial}</p>
    </section>
<!-- /volatile -->${UP_END}
`;
}

let UPCOMING = '';

(async function main() {
  const today = process.env.WP_TODAY || sofiaToday();  // WP_TODAY=2026-12-20: a test on another day
  UPCOMING = await upcomingBlock(today);
  if (UPCOMING === null) {
    const file = path.join(ROOT, 'praznici', 'index.html');
    const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const i = old.indexOf(UP_START), j = old.indexOf(UP_END);
    const run = nextLongWeekend(today);
    const kept = i >= 0 && j > i ? old.slice(i, j + UP_END.length) + '\n' : '';
    UPCOMING = run && kept.includes(`data-from="${run[0].date}"`) ? kept : '';
  }
const years = YEARS.slice(YEARS.indexOf(CURRENT));
const datas = Object.fromEntries(years.map(y => [y, dataFor(y)]));
years.forEach(year => {
  write(year === CURRENT ? 'praznici' : `praznici/${year}`, yearPage(datas[year], years));
  fs.writeFileSync(path.join(ROOT, 'praznici', `prazdnici-${year}.ics`), ics(datas[year]));
});
// the old addresses
YEARS.forEach(year => moved(`praznici/pochivni-dni-${year}`, year <= CURRENT ? '/praznici/' : `/praznici/${year}/`));
// the page of a year that has become the current one (or is over) moved to /praznici/
YEARS.filter(year => year <= CURRENT && fs.existsSync(path.join(ROOT, 'praznici', String(year)))).forEach(year => moved(`praznici/${year}`, '/praznici/'));
// /holliday_calendar/: a visitor who chose another language goes to the translation of the tool, as before
moved('holliday_calendar', '/praznici/', `  <script>
    try {
      var wanted = localStorage.getItem('selectedLanguage');
      if (['en', 'de', 'it', 'es', 'fr', 'nl'].indexOf(wanted) >= 0) location.replace(({ fr: '/fr/calendrier-jours-feries/', nl: '/nl/feestdagenkalender/' }[wanted] || '/' + wanted + '/holliday_calendar/') + location.search + location.hash);
    } catch (e) { /* storage blocked */ }
  </script>
`);
console.log(`Wrote /praznici/ (${CURRENT}), ${years.slice(1).map(y => `/praznici/${y}/, `).join('')}the calendar files and the pages of the old addresses${UPCOMING ? ', with the forecast of the next long weekend' : ''}.`);
})();
