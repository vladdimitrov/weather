// Generates the Moon calendar pages in the seven languages (Bulgarian at /luna/, the others
// at /en/luna/, /de/luna/, /it/luna/, /es/luna/):
//   /luna/                   the Moon today + links to the years and months
//   /luna/<year>/            all phases of the year, month by month
//   /luna/<year>/<month>/    every day of the month with phase and illuminated part
// Phase times come from /js/moon.js (Meeus, no API; checked against the USNO by
// test-moon.js). Times are Sofia time. The dates and phases are written into the
// HTML; only the "today" block is refreshed in the browser (/js/luna-today.js).
// Texts: text-luna.js. Run from the repository root:
//   node .github/scripts/build-luna.js [first year] [--sitemap]
// Builds the first year and the one after it (default: this year and next year).
const fs = require('fs');
const path = require('path');
const Moon = require('../../js/moon.js');
const Photos = require('./photos.js');
const SKY_EVENTS = require('./sky-events.json');
const MoonView = require('../../js/moon-view.js');
const I18N = require('./i18n.js');
const { LUNA, elGen } = require('./text-luna.js');
const { PROMO } = require('./text-luna-promo.js');
const { FULLMOON } = require('./text-fullmoon.js');
const { sunTimes } = require('./sun.js');
const { page: basePage, write, redirect, VERSION } = require('./build-pages.js');
// the premium look on every page of this family (owner, 2 Dec 2026; css/premium.css)
// the picture of the home tile behind the title of the hub and the full moon page (12 Dec 2026, owner, after a Lighthouse check)
const page = options => basePage({ premium: true, hero: ['/luna/', '/luna/pylnolunie/'].includes(options.url) ? 'tile-moon' : '', ...options });

const ROOT = process.cwd();
// The time zone of the pages of a language: Sofia, and Central European time for the German pages
// (14 Dec 2026, owner: the German calendar is indexed for "Vollmond Dezember 2026"; a German reader
// needs German time, one hour behind Sofia). Set in the loop over the languages below.
// 17 Dec 2026 (owner, after Google Trends: "pleine lune", "Vollmond", "luna llena", "luna piena", "volle maan"
// are searched 1–5 times as much as "магнитни бури" in Bulgaria): French, Spanish, Italian and Dutch the same
// way, each in the time of its capital (all Central European time). The capital is also the place of the
// moonrise/sunset sentences.
const HOMES = {
  // English since 24 Dec 2026 (prepared): the time of the United Kingdom and Ireland
  en: { zone: 'Europe/London', at: [51.5074, -0.1278], city: 'London' },
  de: { zone: 'Europe/Berlin', at: [52.52, 13.405], city: 'Berlin' },
  fr: { zone: 'Europe/Paris', at: [48.8566, 2.3522], city: 'Paris' },
  es: { zone: 'Europe/Madrid', at: [40.4168, -3.7038], city: 'Madrid' },
  it: { zone: 'Europe/Rome', at: [41.9028, 12.4964], city: 'Roma' },
  nl: { zone: 'Europe/Amsterdam', at: [52.3676, 4.9041], city: 'Amsterdam' },
  // Polish and Romanian since 17 Dec 2026 (owner); Bucharest has the time of Sofia
  pl: { zone: 'Europe/Warsaw', at: [52.2297, 21.0122], city: 'Warszawa' },
  ro: { zone: 'Europe/Bucharest', at: [44.4268, 26.1025], city: 'București' },
  // Czech and Greek since 17 Dec 2026 (owner): new languages, the Moon calendar only
  cs: { zone: 'Europe/Prague', at: [50.0755, 14.4378], city: 'Praha' },
  el: { zone: 'Europe/Athens', at: [37.9838, 23.7275], city: 'Αθήνα' }
};
const ZONES = Object.fromEntries(Object.entries(HOMES).map(([lang, h]) => [lang, h.zone]));
// the place of the moonrise/sunset sentences: Sofia, else the capital above
const HOME_AT = Object.fromEntries(Object.entries(HOMES).map(([lang, h]) => [lang, h.at]));
const HOME_SKY = Object.fromEntries(Object.entries(HOMES).map(([lang, h]) => [lang, { latitude: h.at[0], longitude: h.at[1], name: h.city, zone: h.zone }]));
const homeAt = lang => HOME_AT[lang] || [42.6977, 23.3219];
let ZONE = 'Europe/Sofia';
const SLUGS = ['yanuari', 'fevruari', 'mart', 'april', 'may', 'yuni', 'yuli', 'avgust', 'septemvri', 'oktomvri', 'noemvri', 'dekemvri'];
const ICONS = Moon.ICONS;
const HEAD = '  <link rel="stylesheet" href="/css/luna.css?v=6">\n';
const SCRIPTS = `<script src="/js/moon.js?v=${VERSION.moon}" defer></script>
<script src="/js/moon-view.js?v=8" defer></script>
<script src="/js/place-context.js?v=${VERSION.placeContext}" defer></script>
<script src="/js/luna-today.js?v=${VERSION.lunaToday}" defer></script>
<script src="/js/luna-local.js?v=${VERSION.lunaLocal}" defer></script>\n`;
const TodayPanel = require('./text-panel.js');
const Channels = require('./channels.js');
const PANEL = lang => TodayPanel.panel({ lang, topic: 'moon' });
const PANEL_SCRIPTS = TodayPanel.scripts({}, false);
const L = (lang, url) => I18N.localUrl(lang, url);

// --- Sofia time -------------------------------------------------------------
const partsOf = (date, options) => Object.fromEntries(
  new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hourCycle: 'h23', ...options }).formatToParts(date).map(p => [p.type, p.value]));
const sofia = date => {
  const p = partsOf(date, { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  return { year: +p.year, month: +p.month - 1, day: +p.day, hour: +p.hour, minute: +p.minute };
};
const dayKey = date => { const s = sofia(date); return `${s.year}-${s.month}-${s.day}`; };
const hhmm = date => { const s = sofia(date); return `${String(s.hour).padStart(2, '0')}:${String(s.minute).padStart(2, '0')}`; };
const weekdayIndex = (year, month, day) => new Date(Date.UTC(year, month, day, 12)).getUTCDay();

// Instant of 12:00 local time (ZONE) on a date (the offset is 1 to 3 hours)
function noon(year, month, day) {
  for (const offset of [2, 3, 1]) {
    const date = new Date(Date.UTC(year, month, day, 12 - offset));
    if (sofia(date).hour === 12) return date;
  }
  return new Date(Date.UTC(year, month, day, 10));
}

const daysIn = (year, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

// All phases of a year as Sofia dates
function yearEvents(year) {
  const from = new Date(Date.UTC(year - 1, 11, 25));
  const to = new Date(Date.UTC(year + 1, 0, 5));
  return Moon.phaseEvents(from, to).filter(event => sofia(event.time).year === year);
}

// The icon / name of a day: an exact phase that day wins, otherwise by the Moon at noon
function dayPhase(year, month, day, events) {
  const exact = events.find(event => dayKey(event.time) === `${year}-${month}-${day}`);
  const state = Moon.state(noon(year, month, day));
  if (exact) return { index: exact.type * 2, state, exact };
  let index = state.index;
  // before or after that exact phase, also across 0°/360° (344° is before the new Moon: still waning)
  if (index % 2 === 0) index = (index + ((state.angle - index * 45 + 360) % 360 < 180 ? 1 : 7)) % 8;
  return { index, state, exact: null };
}

// --- Formatting in a language -------------------------------------------------
const dateFormat = (lang, options) => new Intl.DateTimeFormat(I18N.LOCALE[lang], { timeZone: 'UTC', ...options });
const atNoon = (year, month, day) => new Date(Date.UTC(year, month, day, 12));
const dayMonth = (lang, year, month, day) => dateFormat(lang, { day: 'numeric', month: 'long' }).format(atNoon(year, month, day));
const weekdayOf = (lang, year, month, day) => dateFormat(lang, { weekday: 'long' }).format(atNoon(year, month, day));
const fullDate = (lang, date, withYear) => {
  const s = sofia(date);
  return dateFormat(lang, withYear ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' }).format(atNoon(s.year, s.month, s.day));
};
const monthShort = (lang, year, month) => dateFormat(lang, { month: 'short' }).format(atNoon(year, month, 15));
const monthName = (lang, month) => I18N.monthName(lang, month);
const esc = I18N.esc;

function breadcrumbsJson(lang, items) {
  return `  <script type="application/ld+json">
  ${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `https://weatherpulse.eu${L(lang, url)}` }))
  }, null, 2).replace(/\n/g, '\n  ')}
  </script>
`;
}

const monthUrl = (year, month) => `/luna/${year}/${SLUGS[month]}/`;
// The Moon calendar is indexed in Bulgarian only (Nov 2026: the six translations had 2 clicks in 28 days and were
// mostly not indexed): the translations are noindex, out of the sitemap and without hreflang.
const INDEXED = ['bg'];
// The calendar itself (hub, years, months) also in German since 14 Dec 2026 (owner: "пълнолуние декември 2026"
// and the month pages bring many clicks; the German equivalents, in German time). The lists and the pages of
// single full moons stayed Bulgarian only (single pages: see SINGLE_DAYS), except the yearly lists of new moons (14 Dec 2026, owner: /luna/2026/ and
// /2027/novolunie/ brought 35 clicks in 3 months).
// French, Spanish, Italian and Dutch since 17 Dec 2026 (owner, see HOMES)
// English prepared on 24 Dec 2026: the only language of the calendar that was not indexed
const INDEXED_CAL = ['bg', 'en', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'ro', 'cs', 'el'];
// In Bulgarian all full moons are on one page with an address without the year (/luna/pylnolunie/, a row per
// full moon with an anchor); the yearly lists and the pages of single full moons redirect to it. The
// translations keep their lists and single pages.
const FULL_URL = '/luna/pylnolunie/';
const fullAnchor = event => { const s = sofia(event.time); return `p-${s.year}-${String(s.month + 1).padStart(2, '0')}-${String(s.day).padStart(2, '0')}`; };
// German has the same page since 14 Dec 2026 (owner), in Central European time; French, Spanish, Italian and
// Dutch since 17 Dec 2026 (fullMoonsPageIntl, texts in text-fullmoon-intl.js)
const FULL_LANGS = ['bg', 'en', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'ro', 'cs', 'el'];
// the languages of the calendar: the seven of the site, Polish and Romanian (only the calendar: hub, years, months,
// lists of new moons, /luna/pylnolunie/; MOON_PAGE in i18n.js)
const MOON_LANGS = [...I18N.LANGS, 'pl', 'ro', ...I18N.MOON_ONLY];
const FEW = ['pl', 'ro', ...I18N.MOON_ONLY];
const fullListLink = (lang, year) => (FULL_LANGS.includes(lang) ? `${L(lang, FULL_URL)}#g-${year}` : L(lang, `/luna/${year}/pylnolunie/`));
const monthLinks = (lang, year, current) => Array.from({ length: 12 }, (_, month) =>
  `<a href="${L(lang, monthUrl(year, month))}" class="recent-place"${month === current ? ' aria-current="page"' : ''}>${monthName(lang, month)}</a>`).join('\n        ');

// Second full moon in a calendar month ("blue moon")
function blueMoons(events) {
  const seen = {};
  const result = [];
  events.filter(event => event.type === 2).forEach(event => {
    const key = sofia(event.time).month;
    if (seen[key]) result.push(event);
    seen[key] = true;
  });
  return result;
}

// --- The block "the Moon today" (same markup as /js/luna-today.js writes) -------
// The "Moon today" block: the HTML /js/luna-today.js draws in the browser, for the day of the build
function todayBlock(lang, now) {
  return `<section class="info-card moon-today" id="moonToday">
      ${MoonView.today(lang, now, ZONE, HOME_SKY[lang] || null)}
    </section>`;
}

const moreLinks = (lang, items) => `
    <section class="info-card">
      <h2>${LUNA[lang].more}</h2>
      <div class="city-links">
        ${items.join('\n        ')}
      </div>
    </section>`;

// The sky section of the hub: the next meteor shower, eclipse and supermoon (sky-events.json, the
// source of /nebeto/), each linking to its place on that page
function skyCards(lang, now) {
  const S = LUNA[lang].sky;
  const date = iso => new Intl.DateTimeFormat(I18N.LOCALE[lang], { timeZone: ZONE, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  const next = (list, field) => list.filter(item => new Date(item[field]) >= now).sort((a, b) => new Date(a[field]) - new Date(b[field]))[0];
  const cards = [];
  const meteor = next(SKY_EVENTS.meteors, 'max');
  if (meteor) cards.push({ icon: '☄️', title: meteor.name[lang] || meteor.name.en, sub: `${S.meteor} · ${S.peak} ${date(meteor.max)}`, href: '/nebeto/#meteorni-potoci' });
  const eclipse = next(SKY_EVENTS.eclipses, 'max');
  if (eclipse) cards.push({ icon: '🌘', title: eclipse.name[lang] || eclipse.name.en, sub: date(eclipse.max), href: '/nebeto/#zatmeniya' });
  const supermoon = next(SKY_EVENTS.supermoons, 'full');
  if (supermoon) cards.push({ icon: '🌕', title: S.supermoon, sub: `${date(supermoon.full)}${supermoon.distanceKm ? ` · ${supermoon.distanceKm.toLocaleString(I18N.LOCALE[lang])} ${S.km}` : ''}`, href: '/nebeto/#superluni' });
  if (!cards.length) return '';
  return `
    <section class="info-card moon-sky">
      <h2>${S.h}</h2>
      <p>${S.intro}</p>
      <div class="sky-cards">
${cards.map(card => `        <a class="sky-card" href="${L(lang, card.href.split('#')[0])}#${card.href.split('#')[1]}"><span class="sky-card-icon" aria-hidden="true">${card.icon}</span><strong>${esc(card.title)}</strong><span>${esc(card.sub)}</span></a>`).join('\n')}
      </div>
      <p class="city-actions"><a class="btn" href="${L(lang, '/nebeto/')}">${S.btn}</a></p>
    </section>`;
}

// The page of the solar eclipse of 2 August 2027, until it is over (1 Jan 2027, owner: new pages need links from ours). Bulgarian only.
const eclipseLink = (lang, cls, now = new Date()) => (lang === 'bg' && now < new Date('2027-08-03T00:00:00+03:00')
  ? `<a href="/nebeto/zatamnenie/" class="${cls}">Слънчево затъмнение на 2 август 2027</a>` : '');

// The hub page's share image, one per language (images/og-luna-<lang>.png)
const ogImage = lang => `/images/og-luna-${lang}.png?v=3`;
const ICS_URL = lang => L(lang, '/luna/moon-phases.ics');

// A supermoon: a full moon closer than 363,400 km. There is no single definition; this one gives the
// same dates as the list of /nebeto/ (sky-events.json, with its sources: 24 Nov 2026 to 20 Feb 2027)
// and also finds 3 Jan 2026. Computed, so every year is judged the same way.
const SUPERMOON_KM = 363400;
const isSuperMoon = event => event.type === 2 && MoonView.distance(event.time) <= SUPERMOON_KM;

// --- The next full moon in the Bulgarian cities (/luna/pylnolunie/) ------------------------------------
// The moon is watched on the two nights around the full moon: the night before its Sofia date (D-1 → D)
// and the night of that date (D → D+1), whatever the hour of the full moon.
const PLACES = require('./places.js').PLACES;
const OmCache = require('./om-cache.js');
const cityOf = url => {
  const place = PLACES.find(p => p.url === url);
  if (!place) throw new Error(`build-luna.js: no place ${url}`);
  return { url, name: place.name.bg, lat: place.lat, lon: place.lon };
};
// moonrise in 10 cities (computed, as for Sofia); cloud cover in 5 of them
const RISE_CITIES = ['sofia', 'plovdiv', 'varna', 'burgas', 'ruse', 'stara-zagora', 'pleven', 'veliko-tarnovo', 'pernik', 'blagoevgrad'].map(slug => cityOf(`/vremeto/${slug}/`));
const SKY_CITIES = RISE_CITIES.slice(0, 5);
const VISIBILITY_DAYS = 10;  // the cloud block appears when the full moon is at most this many days ahead
const addDays = (s, n) => { const d = new Date(Date.UTC(s.year, s.month, s.day + n, 12)); return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() }; };
const ymd = s => `${s.year}-${String(s.month + 1).padStart(2, '0')}-${String(s.day).padStart(2, '0')}`;
const dmBg = s => dayMonth('bg', s.year, s.month, s.day);

function moonriseTable(next) {
  const s = sofia(next.time);
  const days = [addDays(s, -1), addDays(s, 0)];
  const rows = RISE_CITIES.map(city => `          <tr><td><a href="${city.url}">${city.name}</a></td>${days.map(d => {
    const sky = Moon.riseSet(noon(d.year, d.month, d.day), city.lat, city.lon);
    return `<td>${sky.rise ? hhmm(sky.rise) : '–'}</td>`;
  }).join('')}</tr>`).join('\n');
  return `
    <section class="info-card" id="izgrev">
      <h2>Изгрев на Луната по градове</h2>
      <p>Пълната Луна изгрява около залеза и е на небето цялата нощ. Часовете са по българско време.</p>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Град</th>${days.map(d => `<th>${dmBg(d)}</th>`).join('')}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
    </section>`;
}

// Cloud cover from 19:00 to 05:00 of the two nights (Open-Meteo, through the day's cache of the forecast
// workflow). Returns '' when the full moon is too far ahead, null when Open-Meteo did not answer (the page
// keeps the block of the day before).
const VIS_START = '<!-- moon-visibility -->';
const VIS_END = '<!-- /moon-visibility -->';
async function visibilityBlock(next, now) {
  const s = sofia(next.time);
  const today = sofia(now);
  const ahead = Math.round((Date.UTC(s.year, s.month, s.day) - Date.UTC(today.year, today.month, today.day)) / 86400000);
  if (ahead < 0 || ahead > VISIBILITY_DAYS) return '';
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + SKY_CITIES.map(c => c.lat).join(',') + '&longitude=' + SKY_CITIES.map(c => c.lon).join(',') +
    `&hourly=cloud_cover&timezone=Europe%2FSofia&past_days=1&forecast_days=${Math.min(16, ahead + 3)}`;
  let json;
  try {
    json = await OmCache.json(url, async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
      return response.json();
    });
  } catch (error) {
    console.log(`Full moon visibility: ${error.message}; the page keeps the block it has.`);
    return null;
  }
  const answers = Array.isArray(json) ? json : [json];
  if (answers.length !== SKY_CITIES.length) return null;
  const nights = [addDays(s, -1), addDays(s, 0)];
  const hoursOf = night => {
    const after = addDays(night, 1);
    return [19, 20, 21, 22, 23].map(h => `${ymd(night)}T${String(h).padStart(2, '0')}:00`)
      .concat([0, 1, 2, 3, 4, 5].map(h => `${ymd(after)}T0${h}:00`));
  };
  const verdict = mean => (mean < 30 ? ['ясно', 'вижда се отлично'] : mean < 70 ? ['разкъсана облачност', 'вижда се на моменти'] : ['облачно', 'трудно ще се види']);
  const cell = (answer, night) => {
    const index = new Map(answer.hourly.time.map((t, i) => [t, i]));
    const hours = hoursOf(night).filter(t => index.has(t) && typeof answer.hourly.cloud_cover[index.get(t)] === 'number');
    if (hours.length < 8) return '<td>–</td>';
    const values = hours.map(t => answer.hourly.cloud_cover[index.get(t)]);
    const mean = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
    const best = hours[values.indexOf(Math.min(...values))].slice(11, 16);
    const [word, sentence] = verdict(mean);
    return `<td><strong>${word}</strong> · ${mean}%<br><span class="storm-updated">${sentence}${mean >= 30 ? `; най-ясно около ${best} ч.` : ''}</span></td>`;
  };
  const rows = SKY_CITIES.map((city, i) => `          <tr><td><a href="${city.url}">${city.name}</a></td>${nights.map(n => cell(answers[i], n)).join('')}</tr>`).join('\n');
  return `${VIS_START}
    <section class="info-card" id="shte-se-vizhda-li">
      <h2>Ще се вижда ли пълнолунието?</h2>
      <p>Средна облачност от 19:00 до 05:00 ч. в двете нощи около пълнолунието.</p>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Град</th>${nights.map(n => `<th>Нощта ${dmBg(n)} → ${dmBg(addDays(n, 1))}</th>`).join('')}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">По прогнозата на Open-Meteo, обновява се всяка сутрин.${ahead > 5 ? ' Пълнолунието е след повече от 5 дни, затова прогнозата е ориентировъчна и ще се уточнява.' : ''} Почасовата облачност е в прогнозата на всеки град.</p>
    </section>
${VIS_END}`;
}

// "Ще се вижда ли?" in the descriptions (19 Dec 2026, owner): for "пълнолуние декември 2026" we were at position ~3.4
// with a CTR of 1.5 %: Google's AI overview gave the date, the hour and the distance (from our page) above the
// results, so nobody needed to click. What it does not say is whether the Moon will be seen tonight. So in the last
// CLOUD_DAYS days before a full moon the descriptions of /luna/pylnolunie/ and of its month page carry one sentence
// from the cloud block above: the night to watch (the one before a morning full moon, else the night of the day),
// the verdict per city. Read from the block's HTML, so the block of the day before serves when Open-Meteo is silent.
// Volatile, like the block. No block or no numbers: no sentence.
const CLOUD_DAYS = 5;
const inBg = name => (/^[ВвФф]/.test(name) ? 'във ' : 'в ') + name;
function cloudLine(visibility, next, now) {
  if (!visibility) return '';
  const s = sofia(next.time), today = sofia(now);
  const ahead = Math.round((Date.UTC(s.year, s.month, s.day) - Date.UTC(today.year, today.month, today.day)) / 86400000);
  if (ahead < 0 || ahead > CLOUD_DAYS) return '';
  // the night to watch: before a full moon of the small hours or the morning, else the night of its day
  const column = Number(hhmm(next.time).slice(0, 2)) < 12 ? 0 : 1;
  const night = addDays(s, column - 1);
  const byWord = new Map();
  for (const row of visibility.match(/<tr><td><a [^>]*>[^<]+<\/a><\/td>(?:<td>[\s\S]*?<\/td>){2}<\/tr>/g) || []) {
    const city = row.match(/<a [^>]*>([^<]+)<\/a>/)[1];
    const cell = row.match(/<td>(?:<strong>([^<]+)<\/strong>|–)[\s\S]*?<\/td>/g).slice(1)[column] || '';
    const word = (cell.match(/<strong>([^<]+)<\/strong>/) || [])[1];
    if (!word) continue;
    if (!byWord.has(word)) byWord.set(word, []);
    byWord.get(word).push(city);
  }
  if (!byWord.size) return '';
  // "в София, Пловдив и Бургас": the preposition once, before the first city
  const list = names => inBg(names[0]) + (names.length > 2 ? `, ${names.slice(1, -1).join(', ')}` : '') + (names.length > 1 ? ` и ${names[names.length - 1]}` : '');
  const parts = [...byWord.entries()].sort((a, b) => b[1].length - a[1].length).map(([word, cities]) => `${word} ${list(cities)}`);
  const morning = addDays(night, 1);
  const from = night.month === morning.month ? String(night.day) : dmBg(night);
  return `Ще се вижда ли? По прогнозата за нощта ${from} → ${dmBg(morning)}: ${parts.join('; ')}.`;
}
let CLOUD = { month: '', line: '' };

// The calendar file to subscribe to, on the hub and (Dutch, since 26 Dec 2026) on the pages of single full moons
function subscribeCard(lang, years) {
  const P = PROMO[lang];
  return `
    <section class="info-card moon-subscribe">
      <h2>${P.subscribe.h}</h2>
      <p>${P.subscribe.text(years.join('–'))}</p>
      <p class="city-actions"><a class="btn" href="webcal://weatherpulse.eu${ICS_URL(lang)}">${P.subscribe.btn}</a> <a class="btn" href="${ICS_URL(lang)}" download>${P.subscribe.download}</a></p>
      <p class="storm-updated">${P.subscribe.how} <code>https://weatherpulse.eu${ICS_URL(lang)}</code></p>
${lang === 'bg' ? '      <p class="storm-updated"><a href="/uidzhet/#nebe">Уиджет „Луната днес“ за вашия сайт или блог – безплатно →</a></p>\n' : ''}    </section>`;
}

// The calendar file to subscribe to: every phase of the years as an event at its exact UTC time,
// so each calendar shows it in the time zone of its owner
function icsFile(lang, years) {
  const P = PROMO[lang];
  const names = Moon.NAMES[lang];
  const stamp = `${years[0]}0101T000000Z`;
  // to the minute, cut like hhmm() on the pages, so a page and the calendar show the same minute
  const utc = date => new Date(Math.floor(date.getTime() / 60000) * 60000).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const events = years.flatMap(year => yearEvents(year));
  const blue = new Set(years.flatMap(year => blueMoons(yearEvents(year))).map(event => event.time.getTime()));
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Weather Pulse//Moon phases//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${P.ics.name} – Weather Pulse`, `X-WR-CALDESC:${L(lang, '/luna/')}`.replace(/^X-WR-CALDESC:/, 'X-WR-CALDESC:https://weatherpulse.eu'),
    'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D'
  ];
  events.forEach(event => {
    const extra = [event.type === 2 && isSuperMoon(event) ? P.ics.super : '', event.type === 2 && blue.has(event.time.getTime()) ? P.ics.blue : ''].filter(Boolean);
    lines.push('BEGIN:VEVENT', `UID:moon-${utc(event.time)}-${event.type}@weatherpulse.eu`, `DTSTAMP:${stamp}`,
      `DTSTART:${utc(event.time)}`, `DTEND:${utc(new Date(event.time.getTime() + 15 * 60000))}`,
      `SUMMARY:${ICONS[event.type * 2]} ${names[event.type * 2]}${extra.length ? ' · ' + extra.join(' · ') : ''}`,
      `URL:https://weatherpulse.eu${L(lang, '/luna/')}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

// The questions and answers of the hub, also as FAQPage data. Written at the build; the daily
// workflow rebuilds the hub, so "the next full moon" is never more than a day old.
function faqBlock(lang, now, years) {
  const P = PROMO[lang];
  const fullMoon = Moon.nextPhase(now, 2);
  const newMoon = Moon.nextPhase(now, 0);
  const when = date => `${fullDate(lang, date, true)}, ${hhmm(date)}`;
  const nextBlue = years.flatMap(year => blueMoons(yearEvents(year))).filter(event => event.time > now)[0];
  const items = P.faq({ full: when(fullMoon), fresh: when(newMoon), blue: nextBlue ? fullDate(lang, nextBlue.time, true) : '' });
  const data = { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang,
    mainEntity: items.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) };
  return {
    json: `  <script type="application/ld+json">\n  ${JSON.stringify(data, null, 2).replace(/\n/g, '\n  ').replace(/<\//g, '<\\/')}\n  </script>\n`,
    html: `
    <section class="info-card moon-faq">
      <h2>${P.faqH}</h2>
${items.map(([q, a]) => `      <details class="moon-q"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
    </section>`
  };
}

// "Full moons <year>" and "New moons <year>": every date with the day, the exact time, the
// distance to the Moon and a note for supermoons and blue moons
function listPage(lang, year, kind, years) {
  const T = LUNA[lang];
  const P = PROMO[lang];
  const L2 = kind === 'full' ? P.listFull : P.listNew;
  const type = kind === 'full' ? 2 : 0;
  const events = yearEvents(year).filter(event => event.type === type);
  const blue = kind === 'full' ? blueMoons(yearEvents(year)) : [];
  const supers = kind === 'full' ? events.filter(isSuperMoon) : [];
  const url = `/luna/${year}/${kind === 'full' ? 'pylnolunie' : 'novolunie'}/`;
  const otherKind = kind === 'full' ? 'new' : 'full';
  const otherUrl = `/luna/${year}/${otherKind === 'full' ? 'pylnolunie' : 'novolunie'}/`;
  const rows = events.map((event, i) => {
    const s = sofia(event.time);
    const notes = [supers.includes(event) ? P.superMoon : '', blue.includes(event) ? P.blueMoon : ''].filter(Boolean).join(', ');
    const km = Math.round(MoonView.distance(event.time) / 100) * 100;
    return `          <tr><td>${i + 1}</td><td><a href="${kind === 'full' ? fullMoonLink(lang, event) : L(lang, monthUrl(year, s.month))}">${dayMonth(lang, s.year, s.month, s.day)}</a></td><td>${weekdayOf(lang, s.year, s.month, s.day)}</td><td>${hhmm(event.time)}</td><td>${km.toLocaleString(I18N.LOCALE[lang])} ${P.km}</td><td>${notes || '–'}</td></tr>`;
  }).join('\n');
  const first = fullDate(lang, events[0].time, true);
  const last = fullDate(lang, events[events.length - 1].time, true);
  const prev = years.includes(year - 1) ? year - 1 : null;
  const next = years.includes(year + 1) ? year + 1 : null;
  const listUrl = y => `/luna/${y}/${kind === 'full' ? 'pylnolunie' : 'novolunie'}/`;
  const listName = kind === 'full' ? P.otherKind.new : P.otherKind.full;
  const indexed = kind === 'new' ? INDEXED_CAL : INDEXED;
  const photo = indexed.includes(lang) && year >= sofia(new Date()).year;
  // the next new moon of the year in the title and the first sentence ("neumond januar 2027")
  const dayKey = d => d.year * 10000 + d.month * 100 + d.day;
  const nextNew = kind === 'new' && ANSWERS[lang] ? events.find(event => dayKey(sofia(event.time)) >= dayKey(sofia(new Date()))) : null;
  const nn = nextNew && answerFacts(lang, nextNew);
  // next year's list names its first new moon in the title too, but "the next one" only when this year has none left
  const isNext = nn && !(year > sofia(new Date()).year && yearEvents(year - 1).some(event => event.type === 0 && dayKey(sofia(event.time)) >= dayKey(sofia(new Date()))));
  const html = page({
    head: HEAD,
    url,
    lang,
    multi: true,
    indexed,
    scripts: SCRIPTS,
    image: ogImage(lang),
    title: esc(nn ? ANSWERS[lang].newTitle(nn) : L2.title(year)),
    description: esc(L2.description(year, events.length, first, hhmm(events[0].time)).replace(/г\.\./g, 'г.')),
    jsonLd: breadcrumbsJson(lang, [['Weather Pulse', '/'], [T.cal, '/luna/'], [`${T.cal} ${year}`, `/luna/${year}/`], [listName + ' ' + year, url]]) + (photo ? Photos.webPageJson('moonCal', L(lang, url), L2.h1(year), lang) : ''),
    body: `    <p class="breadcrumbs"><a href="${L(lang, '/luna/')}">${T.cal}</a> › <a href="${L(lang, `/luna/${year}/`)}">${year}</a> › ${listName}</p>
    <h1>${L2.h1(year)}</h1>
    <p class="storm-intro">${isNext ? `<!-- volatile -->${ANSWERS[lang].newLead(nn)}<!-- /volatile --> ` : ''}${L2.intro({ year, n: events.length, first, firstTime: hhmm(events[0].time), last, blue: blue.length ? fullDate(lang, blue[0].time, true) : '', super: supers.map(event => fullDate(lang, event.time, true)).join(', ') }).replace(/г\.\./g, 'г.')}</p>

    <section class="info-card">
      <h2>${L2.sub} ${year}</h2>
      <div class="table-scroll">
      <table class="kp-table holiday-table">
        <thead><tr>${['n', 'date', 'day', 'time', 'distance', 'note'].map(key => `<th>${P.cols[key]}</th>`).join('')}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">${P.listNote}</p>
    </section>
${photo ? '    ' + Photos.figure('moonCal', lang) + '\n' : ''}
    <p class="city-actions">
      ${prev ? `<a class="btn" href="${L(lang, listUrl(prev))}">← ${listName} ${prev}</a>` : ''}
      ${next ? `<a class="btn" href="${L(lang, listUrl(next))}">${listName} ${next} →</a>` : ''}
      <a class="btn" href="${otherKind === 'full' ? fullListLink(lang, year) : L(lang, otherUrl)}">${P.otherKind[kind]} ${year}</a>
      <a class="btn" href="${L(lang, `/luna/${year}/`)}">${T.cal} ${year}</a>
    </p>`
  });
  return nn ? volatileHead(html) : html;
}

// --- The answer first: German, Dutch, French and Polish (24 Dec 2026, owner; text-moon-answers.js) -------------
const { ANSWERS, MONTH_BG, moonName } = require('./text-moon-answers.js');
const { TEXT: SUPER_TODAY, supermoonState } = require('./supermoon-today.js');
const { FULLMOON_INTL } = require('./text-fullmoon-intl.js');
const HEAD_TAGS = /<title>[^<]*<\/title>|<meta (?:name="description"|property="og:(?:title|description)") content="[^"]*">/g;
// the title and the descriptions that change with the date: between volatile marks (build-sitemap.js)
const volatileHead = html => { const i = html.indexOf('</head>'); return html.slice(0, i).replace(HEAD_TAGS, m => `<!-- volatile -->${m}<!-- /volatile -->`) + html.slice(i); };
// German names the time: MEZ in winter, MESZ in summer
const tzName = date => { const s = sofia(date); return Math.round((Date.UTC(s.year, s.month, s.day, s.hour, s.minute) - date.getTime()) / 3600000) === 2 ? 'MESZ' : 'MEZ'; };
const riseAt = (d, lat, lon) => { const sky = Moon.riseSet(noon(d.year, d.month, d.day), lat, lon); return sky.rise ? hhmm(sky.rise) : '–'; };
function answerFacts(lang, event) {
  const s = sofia(event.time);
  const [lat, lon] = homeAt(lang);
  const eve = addDays(s, -1);
  const same = event.type === 2 ? yearEvents(s.year).filter(e => e.type === 2 && sofia(e.time).month === s.month) : [];
  const second = same.length > 1 && Math.abs(same[1].time - event.time) < 3600000;
  const today = sofia(new Date());
  return {
    s, m: s.month, y: s.year, month: monthName(lang, s.month), date: dayMonth(lang, s.year, s.month, s.day), dateY: fullDate(lang, event.time, true),
    weekday: weekdayOf(lang, s.year, s.month, s.day), time: hhmm(event.time), tz: tzName(event.time), isSuper: event.type === 2 && isSuperMoon(event),
    // the second full moon of a month is a blue moon and has no name of its own
    name: event.type === 2 && !second ? (lang === 'bg' ? MOON_NAMES[s.month] : moonName(lang, s.month, s.day)) : '',
    blue: same.length > 1 && !second ? dayMonth(lang, s.year, s.month, sofia(same[1].time).day) : '',
    // before noon the full moon belongs to the night after the evening before
    early: s.hour < 12, eveDay: eve, eve: dayMonth(lang, eve.year, eve.month, eve.day), day: dayMonth(lang, s.year, s.month, s.day),
    riseEve: riseAt(eve, lat, lon), riseDay: riseAt(s, lat, lon),
    km: (Math.round(MoonView.distance(event.time) / 100) * 100).toLocaleString(I18N.LOCALE[lang]), limit: SUPERMOON_KM.toLocaleString(I18N.LOCALE[lang]),
    days: Math.round((Date.UTC(s.year, s.month, s.day) - Date.UTC(today.year, today.month, today.day)) / 86400000)
  };
}
// "Wann ist der Vollmond am besten zu sehen?" on a month page: the evening, the name, the distance, the moonrise by city
// Bulgarian (28 Dec 2026, owner): the month pages only (MONTH_BG), the first 8 of RISE_CITIES
function watchSection(lang, c) {
  const A = lang === 'bg' ? MONTH_BG : ANSWERS[lang];
  const cities = lang === 'bg' ? RISE_CITIES.slice(0, 8).map(city => [`<a href="${city.url}">${city.name}</a>`, city.lat, city.lon]) : FULLMOON_INTL[lang].cities;
  const days = c.early ? [c.eveDay, addDays(c.s, 0)] : [addDays(c.s, 0), addDays(c.s, 1)];
  return `
    <section class="info-card" id="${lang === 'bg' ? 'palnolunie' : 'vollmond'}">
      <h2>${A.watchH}</h2>
      <p>${A.watch(c)}</p>
      <ul>${c.name ? `
        <li>${A.nameLi(c)}</li>` : ''}
        <li>${A.kmLi(c)}</li>
      </ul>
      <h3>${A.tableH}</h3>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>${A.city}</th>${days.map(d => `<th>${dayMonth(lang, d.year, d.month, d.day)}</th>`).join('')}</tr></thead>
        <tbody>
${cities.map(([name, la, lo]) => `          <tr><td>${name}</td>${days.map(d => `<td>${riseAt(d, la, lo)}</td>`).join('')}</tr>`).join('\n')}
        </tbody>
      </table>
      </div>
    </section>`;
}

// --- Pages --------------------------------------------------------------------
// the first full moon of the month is the next one or has passed
function calendarFirst(events) {
  const first = events.find(event => event.type === 2);
  return Boolean(first && nextFull && first.time <= nextFull.time);
}

function monthPage(lang, year, month, years) {
  const T = LUNA[lang];
  const names = Moon.NAMES[lang];
  const events = yearEvents(year).filter(event => sofia(event.time).month === month);
  const allEvents = yearEvents(year);
  const name = monthName(lang, month);
  const byType = type => events.filter(event => event.type === type);
  const phrase = type => T.on(byType(type).map(event => T.when(fullDate(lang, event.time), hhmm(event.time))).join(T.joiner));
  const dates = type => T.on(byType(type).map(event => fullDate(lang, event.time)).join(T.joiner));
  const full = byType(2).length ? phrase(2) : '';
  // the first full moon of the month as "24 декември, 03:28 ч." (title)
  const firstFullEvent = byType(2)[0];
  const firstFull = firstFullEvent ? (s => `${dayMonth(lang, s.year, s.month, s.day)}, ${T.clock(hhmm(firstFullEvent.time))}`)(sofia(firstFullEvent.time)) : '';
  // the day of the new Moon for the Bulgarian title ("новолуние 9 декември": ~140 impressions in 28 days, Dec 2026)
  const firstNewEvent = byType(0)[0];
  const firstNew = firstNewEvent ? (s => dayMonth(lang, s.year, s.month, s.day))(sofia(firstNewEvent.time)) : '';
  const fresh = byType(0).length ? phrase(0) : '';
  // 14 Dec 2026 (owner): Google showed this page, not /luna/pylnolunie/, for "пълнолуние декември 2026"
  // (1 722 of 2 193 impressions, position 4.5), so a supermoon month says so here too (Bulgarian only)
  const superFull = (lang === 'bg' || T.superTitle) && firstFullEvent && isSuperMoon(firstFullEvent) ? firstFullEvent : null;
  // the cloud sentence of the full moon ahead (cloudLine), on its month page, Bulgarian only
  const cloudHere = lang === 'bg' && CLOUD.line && CLOUD.month === `${year}-${month}`;
  const superDay = superFull ? (s => dayMonth(lang, s.year, s.month, s.day))(sofia(superFull.time)) : '';
  const url = monthUrl(year, month);
  const prev = month === 0 ? (years.includes(year - 1) ? [year - 1, 11] : null) : [year, month - 1];
  const next = month === 11 ? (years.includes(year + 1) ? [year + 1, 0] : null) : [year, month + 1];
  const blue = blueMoons(allEvents).filter(event => sofia(event.time).month === month);
  // A month that is over is no longer something people search for: the page stays for visitors
  // and links (noindex, follow) but leaves the index and the sitemap. The daily workflow rebuilds
  // these pages, so a month turns noindex on the 1st of the next month.
  const today = sofia(new Date());
  const past = year < today.year || (year === today.year && month < today.month);
  // The change of month (15 Dec 2026, owner), Bulgarian and German (the indexed calendars): in the last 5 days of
  // the month a line to the next month, and on a month that is over a line to the current one (Google may still
  // show its old copy); between volatile marks, they come and go with the date
  const MONTH_SWITCH = { bg: ['фазите на новия месец', 'Това е архив. Сега'], de: ['die Phasen des neuen Monats', 'Dies ist ein Archiv. Aktuell'],
    fr: ['les phases du nouveau mois', 'Ceci est une archive. Maintenant'], es: ['las fases del nuevo mes', 'Esto es un archivo. Ahora'],
    it: ['le fasi del nuovo mese', 'Questo è un archivio. Ora'], nl: ['de fasen van de nieuwe maand', 'Dit is een archief. Nu'],
    pl: ['fazy nowego miesiąca', 'To jest archiwum. Teraz'], ro: ['fazele lunii următoare', 'Aceasta este o arhivă. Acum'],
    cs: ['fáze nového měsíce', 'Toto je archiv. Nyní'], el: ['οι φάσεις του νέου μήνα', 'Αυτό είναι αρχείο. Τώρα'] };
  const lastDays = year === today.year && month === today.month && today.day > daysIn(year, month) - 5;
  const switchNote = !MONTH_SWITCH[lang] ? '' : past
    ? `\n    <!-- volatile --><p class="storm-intro"><strong>${MONTH_SWITCH[lang][1]}: <a href="${L(lang, monthUrl(today.year, today.month))}">${T.cal} ${monthName(lang, today.month)} ${today.year} →</a></strong></p><!-- /volatile -->`
    : lastDays && next ? `\n    <!-- volatile --><p class="storm-intro"><strong><a href="${L(lang, monthUrl(...next))}">${T.cal} ${monthName(lang, next[1])} ${next[0]} – ${MONTH_SWITCH[lang][0]} →</a></strong></p><!-- /volatile -->` : '';

  const phaseRows = events.map(event => {
    const s = sofia(event.time);
    return `          <tr><td>${ICONS[event.type * 2]} ${names[event.type * 2]}</td><td>${dayMonth(lang, s.year, s.month, s.day)}</td><td>${weekdayOf(lang, s.year, s.month, s.day)}</td><td>${T.clock(hhmm(event.time))}</td></tr>`;
  }).join('\n');

  const dayRows = Array.from({ length: daysIn(year, month) }, (_, i) => {
    const day = i + 1;
    const { index, state, exact } = dayPhase(year, month, day, allEvents);
    const weekday = weekdayIndex(year, month, day);
    const weekend = weekday === 0 || weekday === 6 ? ' class="weekend"' : '';
    const note = exact ? ` <span class="holiday-note">${T.when('', hhmm(exact.time)).trim()}</span>` : '';
    return `          <tr${weekend}><td>${dayMonth(lang, year, month, day)}</td><td>${weekdayOf(lang, year, month, day)}</td><td>${ICONS[index]} ${names[index]}${note}</td><td>${Math.round(state.fraction * 100)}%</td></tr>`;
  }).join('\n');

  // the first sentence of the note names the time zone (replaced by /js/luna-local.js)
  const noteParts = T.daysNote.match(/^(.*?)\s+((?:Изчислено|Calculated|Berechnet|Calcolata|Calculado|Calculé|Berekend|Obliczono|Calculat|Vypočteno|Υπολογίστηκε) .*)$/);
  const noteHtml = noteParts ? `<span id="dayNoteTz">${noteParts[1]}</span> ${noteParts[2]}` : T.daysNote;
  const calUrl = L(lang, '/luna/');
  // the full moon first (24 Dec 2026), on the months that are not over
  const A = !past && firstFullEvent && (lang === 'bg' ? MONTH_BG : ANSWERS[lang]);
  const af = A && { ...answerFacts(lang, firstFullEvent), newDate: firstNew, newTime: firstNewEvent ? hhmm(firstNewEvent.time) : '' };
  const html = page({
    head: HEAD,
    url,
    lang,
    multi: true,
    indexed: INDEXED_CAL,
    ...(past ? { indexed: [] } : {}),
    scripts: SCRIPTS + `<script src="/js/moon-grid.js?v=6" defer></script>
` + PANEL_SCRIPTS,
    // (Bulgarian) /luna/pylnolunie/ has the title "Пълнолуние <month> <year>" of the next full moon, so the page of that
    // month leads with the calendar: two pages of ours competed for one search. Once passed, the month keeps it
    title: esc(lang === 'bg' && calendarFirst(events) ? `Лунен календар ${name} ${year} – пълнолуние ${firstFull}${firstNew ? `, новолуние ${firstNew}` : ''}`
      : superFull
      ? (T.superTitle ? T.superTitle(name, year, firstFull, firstNew)
        : `Пълнолуние ${name} ${year} – суперлуна на ${firstFull}${firstNew ? `, новолуние ${firstNew}` : ''}`)
      : T.monthTitle(name, year, Boolean(full), firstFull, firstNew)),
    description: esc((superFull ? (T.superDescription ? T.superDescription(superDay, hhmm(superFull.time)) : `Суперлуна на ${superDay} в ${hhmm(superFull.time)} ч. `) : '') + (cloudHere ? `${CLOUD.line} ` : '') + T.monthDescription({ name, year, full, fresh, fullDates: full || dates(2), freshDates: fresh || dates(0) }).replace(/(г|ч|h)\.\./g, '$1.')),
    jsonLd: breadcrumbsJson(lang, [['Weather Pulse', '/'], [T.cal, '/luna/'], [`${T.cal} ${year}`, `/luna/${year}/`], [`${name} ${year}`, url]]) + (INDEXED_CAL.includes(lang) && !past ? Photos.webPageJson('moon', L(lang, url), `${T.cal} ${name} ${year}`, lang) : ''),
    body: `    <p class="breadcrumbs"><a href="${calUrl}">${T.cal}</a> › <a href="${L(lang, `/luna/${year}/`)}">${year}</a> › ${name}</p>
    <h1>${A ? A.h1(af) : T.monthH1(name, year)}</h1>${past ? switchNote : ''}
    <p class="storm-intro" id="lunaIntro">${A ? `${A.lead(af)} ${A.zone}` : T.monthIntro({ name, year, full, fresh, blue: blue.length > 0 })}</p>
    <p class="storm-intro" id="lunaIntroGeneric" hidden></p>${past ? '' : switchNote}${superFull && lang === 'bg' && !past ? `
    <p class="storm-intro"><a href="/luna/pylnolunie/#superluna">Суперлуна на ${superDay} – кога да я гледаме от България →</a></p>` : ''}
    <p id="lunaPlace" class="storm-updated" style="margin:6px auto 14px;max-width:900px;padding:0 16px;text-align:center"></p>

    ${PANEL(lang)}
${A ? watchSection(lang, af) + '\n' : ''}
    <section class="info-card">
      <h2>${T.phasesH(name, year)}</h2>
      <div class="table-scroll">
      <table class="kp-table holiday-table">
        <thead><tr>${T.phasesHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody id="phaseBody" data-year="${year}" data-month="${month}">
${phaseRows}
        </tbody>
      </table>
      </div>
    </section>

    <section class="info-card">
      <h2>${T.daysH(name, year)}</h2>
      <div class="table-scroll">
      <table class="kp-table holiday-table">
        <thead><tr>${T.daysHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody id="dayBody">
${dayRows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">${noteHtml}</p>
    </section>

    <p class="city-actions">
      ${prev ? `<a class="btn" href="${L(lang, monthUrl(...prev))}">← ${monthName(lang, prev[1])} ${prev[0]}</a>` : ''}
      ${next ? `<a class="btn" href="${L(lang, monthUrl(...next))}">${monthName(lang, next[1])} ${next[0]} →</a>` : ''}
      <a class="btn" href="${L(lang, `/luna/${year}/`)}">${T.wholeYear(year)}</a>${!past && singleLink(lang, firstFullEvent) ? `
      ${singleLink(lang, firstFullEvent)}` : ''}${A ? `
      <a class="btn" href="${L(lang, FULL_URL)}">${A.next(year)}</a>
      <a class="btn" href="${L(lang, `/luna/${year}/novolunie/`)}">${A.newMoons(year)}</a>` : ''}
    </p>

    <section class="info-card">
      <h2>${T.otherMonths(year)}</h2>
      <div class="city-links">
        ${monthLinks(lang, year, month)}
      </div>
    </section>
${INDEXED_CAL.includes(lang) && !past ? '    ' + Photos.figure('moon', lang) + '\n' : ''}${moreLinks(lang, [
    `<a href="${calUrl}" class="recent-place">${T.today}</a>`,
    `<a href="${L(lang, '/vremeto/')}" class="recent-place">${T.weather}</a>`,
    `<a href="${lang === 'bg' ? '/magnitni-buri/dnes/' : '/magnitni-buri/'}" class="recent-place">${T.storms}</a>`,
    `<a href="${L(lang, '/nebeto/')}" class="recent-place">${T.skyLink}</a>`
  ])}`
  });
  // the cloud sentence changes every day: then the description sits between volatile marks (like /luna/pylnolunie/)
  return cloudHere ? html.replace(/<meta (?:name="description"|property="og:description") content="[^"]*">/g, m => `<!-- volatile -->${m}<!-- /volatile -->`) : html;
}

function yearPage(lang, year, years) {
  // the picture for Google's thumbnail (photos.js): indexed languages, not a year that is over
  const photo = INDEXED_CAL.includes(lang) && year >= sofia(new Date()).year;
  const T = LUNA[lang];
  const names = Moon.NAMES[lang];
  const events = yearEvents(year);
  const url = `/luna/${year}/`;
  const fullMoons = events.filter(event => event.type === 2);
  const blue = blueMoons(events);
  const rows = Array.from({ length: 12 }, (_, month) => {
    const cell = type => {
      const list = events.filter(event => event.type === type && sofia(event.time).month === month);
      return list.map(event => `${sofia(event.time).day} ${monthShort(lang, year, month)}, ${hhmm(event.time)}`).join('<br>') || '–';
    };
    return `          <tr><td><a href="${L(lang, monthUrl(year, month))}">${monthName(lang, month)}</a></td><td>${cell(0)}</td><td>${cell(1)}</td><td>${cell(2)}</td><td>${cell(3)}</td></tr>`;
  }).join('\n');
  return page({
    head: HEAD,
    url,
    lang,
    multi: true,
    indexed: INDEXED_CAL,
    scripts: SCRIPTS,
    title: esc(T.yearTitle(year)),
    description: esc(T.yearDescription(year, fullMoons.length)),
    jsonLd: breadcrumbsJson(lang, [['Weather Pulse', '/'], [T.cal, '/luna/'], [`${T.cal} ${year}`, url]]) + (photo ? Photos.webPageJson('moonCal', L(lang, url), T.yearH1(year), lang) : ''),
    body: `    <p class="breadcrumbs"><a href="${L(lang, '/luna/')}">${T.cal}</a> › ${year}</p>
    <h1>${T.yearH1(year)}</h1>
    <p class="storm-intro" id="lunaIntro">${T.yearIntro({ year, n: fullMoons.length, blue: blue.length ? fullDate(lang, blue[0].time) : '', first: fullDate(lang, fullMoons[0].time), last: fullDate(lang, fullMoons[fullMoons.length - 1].time) })}</p>
    <p class="storm-intro" id="lunaIntroGeneric" hidden></p>
    <p id="lunaPlace" class="storm-updated" style="margin:6px auto 14px;max-width:900px;padding:0 16px;text-align:center"></p>

    <section class="info-card">
      <h2>${T.yearH2(year)}</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>${T.month}</th><th>${names[0]}</th><th>${names[2]}</th><th>${names[4]}</th><th>${names[6]}</th></tr></thead>
        <tbody id="yearBody" data-year="${year}">
${rows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">${T.yearNote}</p>
    </section>
${photo ? '    ' + Photos.figure('moonCal', lang) + '\n' : ''}
    <p class="city-actions">
      <a class="btn" href="${fullListLink(lang, year)}">${PROMO[lang].otherKind.new} ${year}</a>
      <a class="btn" href="${L(lang, `/luna/${year}/novolunie/`)}">${PROMO[lang].otherKind.full} ${year}</a>
      ${years.filter(y => y !== year).map(y => `<a class="btn" href="${L(lang, `/luna/${y}/`)}">${T.cal} ${y}</a>`).join('\n      ')}${year === 2027 && eclipseLink(lang, 'btn') ? `
      ${eclipseLink(lang, 'btn')}` : ''}
      <a class="btn" href="${L(lang, '/luna/')}">${T.today} →</a>
    </p>`
  });
}

// Bulgarian /luna/: the first sentence answers "фазата на Луната днес" with the date written out, so a copy
// Google keeps for days is still true (9 Dec 2026, owner: Google's AI answer for "пълнолуние" quoted the
// first sentence of /luna/pylnolunie/). Changes every day, so it sits between the volatile marks.
function hubAnswer(now) {
  const s = sofia(now);
  const today = s.year * 10000 + (s.month + 1) * 100 + s.day;
  const dayOf = date => { const d = sofia(date); return d.year * 10000 + (d.month + 1) * 100 + d.day; };
  const events = Moon.phaseEvents(new Date(now.getTime() - 2 * 86400000), new Date(now.getTime() + 45 * 86400000));
  const phase = dayPhase(s.year, s.month, s.day, events);
  const name = Moon.NAMES.bg[phase.index].toLowerCase();
  const lit = Math.round(phase.state.fraction * 100);
  const date = `${weekdayOf('bg', s.year, s.month, s.day)}, ${fullDate('bg', noon(s.year, s.month, s.day), true)}`;
  const first = phase.exact
    ? `Днес, ${date}, е ${name} (в ${hhmm(phase.exact.time)} ч.), осветени са ${lit} % от диска на Луната.`
    : `Днес, ${date}, фазата на Луната е ${name}, осветени са ${lit} % от диска ѝ.`;
  const full = events.find(event => event.type === 2 && dayOf(event.time) > today);
  const nw = events.find(event => event.type === 0 && dayOf(event.time) > today);
  const nextFull = full ? `Следващото пълнолуние е на ${fullDate('bg', full.time, true)} в ${hhmm(full.time)} ч.${isSuperMoon(full) ? ' (суперлуна)' : ''}` : '';
  const nextNew = nw ? `следващото новолуние – на ${fullDate('bg', nw.time, true)} в ${hhmm(nw.time)} ч.` : '';
  const second = [nextFull, nextNew].filter(Boolean).join(', а ');
  return `<!-- volatile --><p class="storm-intro" id="lunaAnswer">${first}${second ? ` ${second.charAt(0).toUpperCase()}${second.slice(1)}${/\.$/.test(second) ? '' : '.'}` : ''} Часовете са по българско време.</p><!-- /volatile -->`;
}

// "Is it a supermoon today?" (supermoon-today.js; Dutch and Italian): changes every day, so between the volatile marks
function supermoonToday(lang, now) {
  const T = SUPER_TODAY[lang];
  if (!T) return '';
  const dayNo = s => Math.round(Date.UTC(s.year, s.month, s.day) / 86400000);
  const s = sofia(now);
  const fulls = Moon.phaseEvents(new Date(now.getTime() - 3 * 86400000), new Date(now.getTime() + 500 * 86400000))
    .filter(event => event.type === 2).map(event => ({ event, day: dayNo(sofia(event.time)), hour: sofia(event.time).hour, isSuper: isSuperMoon(event) }));
  const state = supermoonState(dayNo(s), fulls);
  const long = time => { const d = sofia(time); return `${weekdayOf(lang, d.year, d.month, d.day)} ${fullDate(lang, time, true)}`; };
  const rise = Moon.riseSet(noon(s.year, s.month, s.day), ...homeAt(lang)).rise;
  const c = {
    today: `${weekdayOf(lang, s.year, s.month, s.day)} ${dayMonth(lang, s.year, s.month, s.day)}`, rise: rise ? hhmm(rise) : '', days: state.days,
    date: state.next ? long(state.next.event.time) : '', time: state.next ? hhmm(state.next.event.time) : '',
    lastDate: state.last ? long(state.last.event.time) : '', lastTime: state.last ? hhmm(state.last.event.time) : ''
  };
  return `<!-- volatile --><p class="storm-intro" id="supermoonToday"><strong>${T.ask}</strong> ${T[state.kind](c)}</p><!-- /volatile -->
    `;
}

function hubPage(lang, years, now) {
  const T = LUNA[lang];
  const P = PROMO[lang];
  const faq = faqBlock(lang, now, years);
  const listYear = years.includes(sofia(now).year) ? sofia(now).year : years[0];
  const month = sofia(now).month;
  const thisYear = sofia(now).year;
  const current = years.includes(thisYear) ? monthUrl(thisYear, month) : monthUrl(years[0], 0);
  return page({
    head: HEAD,
    url: '/luna/',
    lang,
    multi: true,
    indexed: INDEXED_CAL,
    title: typeof T.hubTitle === 'function' ? T.hubTitle(years) : T.hubTitle,
    description: esc(T.hubDescription(years.join(T.joiner))),
    image: ogImage(lang),
    jsonLd: breadcrumbsJson(lang, [['Weather Pulse', '/'], [T.cal, '/luna/']]) + faq.json + (INDEXED_CAL.includes(lang) ? Photos.webPageJson('moon', L(lang, '/luna/'), T.hubH1, lang) : ''),
    body: `    <h1>${T.hubH1}</h1>
    ${lang === 'bg' ? hubAnswer(now) + '\n    ' : ''}${supermoonToday(lang, now)}<p class="storm-intro">${T.hubIntro}</p>
    <p id="lunaPlace" class="storm-updated" style="margin:6px auto 14px;max-width:900px;padding:0 16px;text-align:center"></p>

    ${todayBlock(lang, now)}

    ${PANEL(lang)}

    <p class="city-actions"><a class="btn" href="${L(lang, current)}">${T.thisMonth}</a>${years.map(year => ` <a class="btn" href="${L(lang, `/luna/${year}/`)}">${T.cal} ${year}</a>`).join('')} <a class="btn" href="${fullListLink(lang, listYear)}">${P.otherKind.new} ${listYear}</a> <a class="btn" href="${L(lang, `/luna/${listYear}/novolunie/`)}">${P.otherKind.full} ${listYear}</a> <button type="button" class="btn" id="moonShare" data-copied="${P.share.copied}">${P.share.btn}</button></p>
${years.map(year => `
    <section class="info-card">
      <h2>${T.hubYearH(year)}</h2>
      <div class="city-links">
        ${monthLinks(lang, year, -1)}
      </div>${T.hubYearPhases ? `
      <p><a href="${L(lang, `/luna/${year}/`)}">${T.hubYearPhases(year)}</a></p>` : ''}
    </section>`).join('\n')}
${subscribeCard(lang, years)}
    ${lang === 'bg' ? Channels.block('info-card') : ''}
${skyCards(lang, now)}
    <section class="info-card moon-about">
      <h2>${T.aboutH}</h2>
${T.about.map(paragraph => `      <p>${paragraph}</p>`).join('\n')}
    </section>
${faq.html}
${INDEXED_CAL.includes(lang) ? '    ' + Photos.figure('moon', lang) + '\n' : ''}${moreLinks(lang, [
    `<a href="${L(lang, '/vremeto/')}" class="recent-place">${T.weather}</a>`,
    `<a href="${lang === 'bg' ? '/magnitni-buri/dnes/' : '/magnitni-buri/'}" class="recent-place">${T.storms}</a>`,
    `<a href="${L(lang, '/nebeto/')}" class="recent-place">${T.skyLink}</a>`,
    ...[eclipseLink(lang, 'recent-place')].filter(Boolean),
    `<a href="${L(lang, '/praznici/')}" class="recent-place">${T.holidays}</a>`
  ])}`,
    scripts: SCRIPTS + PANEL_SCRIPTS
  });
}

// --- One page per full moon: /luna/pylnolunie/<yyyy-mm-dd>/ ---------------------------
const fullMoonUrl = event => { const s = sofia(event.time); return `/luna/pylnolunie/${s.year}-${String(s.month + 1).padStart(2, '0')}-${String(s.day).padStart(2, '0')}/`; };
// Indexed since 25 Dec 2026 (owner): "maanopkomst 24 december 2026" brought 49 clicks in 24 hours to the Dutch page of
// that full moon, which was noindex. From now on every coming full moon, and the last one for a week; then noindex,
// like the months that are over.
const SINGLE_DAYS = 7;
const SINGLE_LANGS = MOON_LANGS.filter(lang => lang !== 'bg' && !FEW.includes(lang));
const singleOpen = event => Boolean(event) && event.time.getTime() > Date.now() - SINGLE_DAYS * 86400000;
// the languages in which this full moon has the same address (the day depends on the time zone: 20 Feb 2027 in the
// United Kingdom is 21 Feb on the continent)
const singleLangs = event => {
  const zone = ZONE, url = fullMoonUrl(event);
  const list = SINGLE_LANGS.filter(lang => { ZONE = ZONES[lang] || 'Europe/Sofia'; return fullMoonUrl(event) === url; });
  ZONE = zone;
  return list;
};
const singleLink = (lang, event, cls = 'btn') => (SINGLE_LANGS.includes(lang) && singleOpen(event)
  ? `<a class="${cls}" href="${L(lang, fullMoonUrl(event))}">${FULLMOON[lang].h1({ date: fullDate(lang, event.time, true) })}</a>` : '');
const fullMoonLink = (lang, event) => (lang === 'bg' ? `${FULL_URL}#${fullAnchor(event)}` : L(lang, fullMoonUrl(event)));

function fullMoonPage(lang, event, previous, next, afterLast) {
  const F = FULLMOON[lang];
  const T = LUNA[lang];
  const s = sofia(event.time);
  const url = fullMoonUrl(event);
  const km = Math.round(MoonView.distance(event.time) / 100) * 100;
  const number = value => value.toLocaleString(I18N.LOCALE[lang]);
  const sun = sunTimes(s.year, s.month, s.day, ...homeAt(lang));
  const sky = Moon.riseSet(noon(s.year, s.month, s.day), ...homeAt(lang));
  const blue = blueMoons(yearEvents(s.year)).some(item => item.time.getTime() === event.time.getTime());
  const utc = `${String(event.time.getUTCHours()).padStart(2, '0')}:${String(event.time.getUTCMinutes()).padStart(2, '0')}`;
  const c = {
    date: fullDate(lang, event.time, true),
    weekday: weekdayOf(lang, s.year, s.month, s.day),
    time: hhmm(event.time),
    utc,
    km: number(km),
    rise: sky.rise ? hhmm(sky.rise) : '–',
    set: sky.set ? hhmm(sky.set) : '–',
    sunset: sun.sunset ? hhmm(sun.sunset) : '–',
    super: isSuperMoon(event),
    next: next || afterLast ? fullDate(lang, (next || afterLast).time, true) : '',
    nextTime: next || afterLast ? hhmm((next || afterLast).time) : ''
  };
  const open = singleOpen(event);
  const same = singleLangs(event);
  const X = FULLMOON_INTL[lang];
  const riseRows = X.cities.map(([name, la, lo]) => {
    const at = Moon.riseSet(noon(s.year, s.month, s.day), la, lo);
    const set = sunTimes(s.year, s.month, s.day, la, lo).sunset;
    return `          <tr><td>${name}</td><td>${at.rise ? hhmm(at.rise) : '–'}</td><td>${set ? hhmm(set) : '–'}</td></tr>`;
  }).join('\n');
  // from the day after the full moon the visitor is sent to the next one (26 Dec 2026, owner; Dutch, where F.past exists)
  const dayNumber = d => d.year * 10000 + d.month * 100 + d.day;
  const pastLine = F.past && next && dayNumber(sofia(now)) > dayNumber(s)
    ? `<!-- volatile -->\n    <p class="storm-intro"><a href="${L(lang, fullMoonUrl(next))}"><strong>${F.past(c)} →</strong></a></p>\n<!-- /volatile -->\n` : '';
  const faq = F.faq(c);
  const faqData = { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang,
    mainEntity: faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) };
  const L2 = LUNA[lang];
  const rows = [
    [F.labels.time, `${c.weekday}, ${c.date}, ${c.time}`],
    [F.labels.distance, `${c.km} ${F.km}`],
    [F.labels.lit, '≈ 100%'],
    [F.labels.rise, c.rise],
    [F.labels.sunset, c.sunset],
    [F.labels.set, c.set]
  ].map(([k, v]) => `          <tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('\n');
  const notes = [c.super ? F.superText : '', blue ? F.blueText : ''].filter(Boolean).map(text => `<p>${text}</p>`).join('\n      ');
  return page({
    head: HEAD,
    url,
    lang,
    multi: true,
    langs: ['bg', ...same],
    indexed: open ? same : [],
    scripts: SCRIPTS,
    image: ogImage(lang),
    title: esc(F.title(c)),
    description: esc(F.description(c)),
    jsonLd: breadcrumbsJson(lang, [['Weather Pulse', '/'], [L2.cal, '/luna/'], [X.crumb, FULL_URL], [F.h1(c), url]]) + (open ? Photos.webPageJson('moon', L(lang, url), F.h1(c), lang) : '') +
      `  <script type="application/ld+json">\n  ${JSON.stringify(faqData, null, 2).replace(/\n/g, '\n  ').replace(/<\//g, '<\\/')}\n  </script>\n`,
    body: `    <p class="breadcrumbs"><a href="${L(lang, '/luna/')}">${L2.cal}</a> › <a href="${L(lang, FULL_URL)}">${X.crumb}</a> › ${c.date}</p>
    <h1>${F.h1(c)}</h1>
${pastLine}    <p class="storm-intro">${F.intro(c)}</p>
    <section class="info-card moon-full-hero">
      <div class="moon-hero"><div class="moon-hero-disc">${MoonView.svg(180, 200, Moon.NAMES[lang][4])}</div>
      <div class="moon-hero-text">
      <h2>${F.timesH}</h2>
      <table class="kp-table"><tbody>
${rows}
      </tbody></table></div></div>
      ${notes}
    </section>
    <section class="info-card">
      <h2>${F.watchH}</h2>
      <p>${F.watchOn({ ...c, on: dayMonth(lang, s.year, s.month, s.day) })}</p>
    </section>
    <section class="info-card" id="izgrev">
      <h2>${X.riseH} – ${dayMonth(lang, s.year, s.month, s.day)}</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>${X.city}</th><th>${F.labels.rise}</th><th>${F.labels.sunset}</th></tr></thead>
        <tbody>
${riseRows}
        </tbody>
      </table>
      </div>
    </section>
${open ? '    ' + Photos.figure('moon', lang) + '\n' : ''}${lang === 'nl' && open ? subscribeCard(lang, years).slice(1) + '\n' : ''}    <section class="info-card moon-faq">
      <h2>${F.faqH}</h2>
${faq.map(([q, a]) => `      <details class="moon-q"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
    </section>
    <p class="city-actions">
      ${previous && (!open || singleOpen(previous)) ? `<a class="btn" href="${L(lang, fullMoonUrl(previous))}">← ${F.prev}</a>` : ''}
      ${next ? `<a class="btn" href="${L(lang, fullMoonUrl(next))}">${F.next} →</a>` : ''}
      <a class="btn" href="${fullListLink(lang, s.year)}">${F.all(s.year)}</a>
      <a class="btn" href="${L(lang, '/luna/')}">${L2.cal}</a>
    </p>`
  });
}

// --- Bulgarian: all full moons of the two years on one page, /luna/pylnolunie/ -------------
// The address has no year: the title and the tables follow the years of the run (the yearly workflow on
// 1 December moves them on), so the page keeps what it has gathered in search from year to year.
// "Суперлуна на 24 декември 2026 – кога да я гледаме от България" (/luna/pylnolunie/#superluna): only while
// the next full moon is a supermoon, the answer in its first lines (Dec 2026, owner: no impressions for
// "суперлуна", the section on the existing page instead of a new one; the title of the page unchanged)
function superMoonBlock(next, all, afterLast) {
  if (!isSuperMoon(next)) return '';
  const lang = 'bg';
  const s = sofia(next.time);
  const eve = addDays(s, -1);
  const riseOf = d => { const sky = Moon.riseSet(noon(d.year, d.month, d.day), 42.6977, 23.3219); return sky.rise ? hhmm(sky.rise) : ''; };
  const riseEve = riseOf(eve), riseDay = riseOf(s);
  const km = MoonView.distance(next.time);
  const round = n => Math.round(n / 100) * 100;
  // compared with the farthest full moon of the two years (the "micromoon"): the size goes with 1/distance,
  // the light with its square
  const list = [...all, afterLast].filter(Boolean);
  const far = Math.max(...all.map(event => MoonView.distance(event.time)));
  const spanYears = [...new Set(all.map(event => sofia(event.time).year))].join(' и ');
  const bigger = Math.round((far / km - 1) * 100), brighter = Math.round(((far / km) ** 2 - 1) * 100);
  const later = list.find(event => event.time > next.time && isSuperMoon(event));
  const when = `${dayMonth(lang, s.year, s.month, s.day)} ${s.year}`;
  // the night that holds the moment: before dawn it is the night after the evening before
  const night = s.hour;
  const evening = night < 12 ? eve : s;
  return `
    <section class="info-card" id="superluna">
      <h2>Суперлуна на ${when} г. – кога да я гледаме от България</h2>
      <p><strong>Най-добре вечерта на ${dayMonth(lang, evening.year, evening.month, evening.day)}${riseEve && evening === eve ? `, когато Луната изгрее в ${riseEve} ч.` : ''}, и през цялата нощ.</strong> Точният момент на пълнолунието е ${fullDate(lang, next.time, true)} в ${hhmm(next.time)} ч. българско време${night < 12 && riseDay ? `; и вечерта на ${dayMonth(lang, s.year, s.month, s.day)} (изгрев в ${riseDay} ч.) Луната ще изглежда пълна` : ''}.</p>
      <p>Луната ще е на около ${round(km).toLocaleString(I18N.LOCALE[lang])} км от Земята – по-близо от обикновено, затова изглежда около ${bigger} % по-голяма и ${brighter} % по-ярка от най-далечното пълнолуние през ${spanYears} г. С просто око разликата се забелязва трудно; най-впечатляваща е ниско над хоризонта, малко след изгрева. Часовете са за София, в другите градове се различават с минути.</p>
      <p class="storm-updated">Суперлуна наричаме пълнолуние на по-малко от ${SUPERMOON_KM.toLocaleString(I18N.LOCALE[lang])} км от Земята (единна дефиниция няма).${later ? ` Следващата суперлуна е на ${fullDate(lang, later.time, true).replace(/\.$/, '')}.` : ''} <a href="/nebeto/#superluni">Всички суперлуни →</a></p>
    </section>`;
}

// "Възможна магнитна буря на 25 декември" on /luna/pylnolunie/ while a storm day (Kp 5+, rounded) of the NOAA
// forecast is at most 10 days ahead (13 Dec 2026, owner: the supermoon of 24 Dec and the possible storm of
// 25 Dec; see fullMoonLine in build-storm-pages.js for the other way). A day of the 3-day forecast is a storm "по
// прогнозата", one of the 27-day outlook only "възможна"; and the Moon is not the cause.
function stormNote(now) {
  let data;
  try { data = JSON.parse(fs.readFileSync(path.join(__dirname, 'storms-data.json'), 'utf8')); } catch (e) { return ''; }
  const s = sofia(now);
  const iso = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
  const today = iso(s.year, s.month, s.day), last = iso(s.year, s.month, s.day + 10);
  const inRange = d => d.day >= today && d.day <= last && Math.round(d.kp) >= 5;
  const sure = (data.days || []).filter(inRange);
  const covered = new Set((data.days || []).map(d => d.day));
  const maybe = (data.outlook || []).filter(d => inRange(d) && !covered.has(d.day));
  const first = [...sure, ...maybe].sort((a, b) => a.day.localeCompare(b.day))[0];
  if (!first) return '';
  const { monthUrl } = require('./build-storm-pages.js');
  const [y, m, d] = first.day.split('-').map(Number);
  const isSure = sure.includes(first);
  return `
    <p class="storm-updated">${isSure ? 'Магнитна буря' : 'Възможна магнитна буря'} на ${dayMonth('bg', y, m - 1, d)} ${isSure ? 'по 3-дневната прогноза на NOAA' : 'по 27-дневната прогноза на NOAA'} – <a href="${monthUrl(first.day)}">Kp индексът по дни →</a> Бурите идват от Слънцето, не от Луната.</p>`;
}

// 23 Dec 2026 (owner, after "пълнолуние декември 2026" fell from 1.9 to 3.5 behind fresh articles): the H1 and the first
// sentence of /luna/pylnolunie/ are the answer, and a short section gives what the articles have and we did not: the
// popular name and the perigee. Facts only; no signs of the zodiac (owner, the same day)
// (names of the full moons in the North American almanacs, by month)
const MOON_NAMES = ['Вълчата луна', 'Снежната луна', 'Червеевата луна', 'Розовата луна', 'Цветната луна', 'Ягодовата луна', 'Еленовата луна', 'Есетровата луна', 'Царевичната луна', 'Ловната луна', 'Бобровата луна', 'Студената луна'];
// The second full moon of a month is a blue moon and has no name of its own
function fullOfMonth(event) {
  const s = sofia(event.time);
  const list = yearEvents(s.year).filter(e => e.type === 2 && sofia(e.time).month === s.month);
  const i = list.findIndex(e => Math.abs(e.time - event.time) < 3600000);
  return { s, word: list.length < 2 ? 'Пълнолунието' : i ? 'Второто пълнолуние' : 'Първото пълнолуние', name: i > 0 ? '' : MOON_NAMES[s.month] };
}
function answerBg(event) {
  const { s, word, name } = fullOfMonth(event);
  const rise = d => { const sky = Moon.riseSet(noon(d.year, d.month, d.day), 42.6977, 23.3219); return sky.rise ? hhmm(sky.rise) : '–'; };
  const eve = addDays(s, -1);
  const isSuper = isSuperMoon(event);
  const what = [isSuper ? 'Това е суперлуна' : '', name ? `${isSuper ? 'наричана още' : 'Наричат го още'} ${name}` : ''].filter(Boolean).join(', ');
  const watch = s.hour < 12
    ? `Гледайте Луната вечерта на ${dmBg(eve)} (изгрев в София в ${rise(eve)} ч.) или вечерта на ${dmBg(s)} (в ${rise(s)} ч.).`
    : `Гледайте Луната вечерта на ${dmBg(s)}: в София изгрява в ${rise(s)} ч.`;
  return `<strong>${word} през ${I18N.monthName('bg', s.month)} ${s.year} г. е на ${dmBg(s)} (${weekdayOf('bg', s.year, s.month, s.day)}) в ${hhmm(event.time)} ч. българско време.</strong>${what ? ` ${what}.` : ''} ${watch}`;
}
function factsBlock(event) {
  const { s, name } = fullOfMonth(event);
  // the perigee within a day and a half of the full moon. The short series is right within about 45 minutes, so
  // the text gives the part of the day, not the hour
  let near = null;
  for (let t = event.time.getTime() - 36 * 3600000; t <= event.time.getTime() + 36 * 3600000; t += 600000) {
    const km = MoonView.distance(new Date(t));
    if (!near || km < near.km) near = { t, km };
  }
  const inside = Math.abs(near.t - event.time.getTime()) < 36 * 3600000 - 600000;
  const p = sofia(new Date(near.t));
  // within an hour of midnight even the date is not sure: "около полунощ срещу 22 януари"
  const midnight = p.hour === 23 || p.hour === 0;
  const part = p.hour < 5 ? 'през нощта' : p.hour < 12 ? 'сутринта' : p.hour < 18 ? 'следобед' : 'вечерта';
  return `
    <section class="info-card" id="ime">
      <h2>${name ? `${name}: име и разстояние` : 'Разстояние до Земята'}</h2>
      <ul>${name ? `
        <li><strong>Името.</strong> „${name}“ идва от северноамериканските алманаси, в които пълнолунието на всеки месец има име. Цветът на Луната не се променя.</li>` : ''}
        <li><strong>Разстоянието.</strong> ${inside
    ? `Луната е най-близо до Земята (в перигей) ${midnight ? `около полунощ срещу ${dmBg(p.hour === 23 ? addDays(p, 1) : p)}` : `${part} на ${dmBg(p)}`}: на около ${(Math.round(near.km / 100) * 100).toLocaleString('bg-BG')} км.`
    : `При пълнолунието Луната е на около ${(Math.round(MoonView.distance(event.time) / 100) * 100).toLocaleString('bg-BG')} км от Земята.`}</li>
      </ul>
    </section>`;
}

function fullMoonsPage(years, now, afterLast, visibility) {
  const lang = 'bg';
  const T = LUNA[lang];
  const P = PROMO[lang];
  const F = FULLMOON[lang];
  const [y1, y2] = years;
  const all = years.flatMap(year => yearEvents(year).filter(event => event.type === 2));
  const facts = event => {
    const s = sofia(event.time);
    const sun = sunTimes(s.year, s.month, s.day, 42.6977, 23.3219);
    const sky = Moon.riseSet(noon(s.year, s.month, s.day), 42.6977, 23.3219);
    return { s, rise: sky.rise ? hhmm(sky.rise) : '–', set: sky.set ? hhmm(sky.set) : '–', sunset: sun.sunset ? hhmm(sun.sunset) : '–' };
  };
  // the next full moon from today (Sofia): the one of today until the day is over, then the next one (the
  // daily run is in the morning, so "12 hours after" kept yesterday's full moon all day); changes with the
  // day, so it sits between the volatile marks
  const sofiaDay = date => { const s = sofia(date); return s.year * 10000 + (s.month + 1) * 100 + s.day; };
  const next = all.find(event => sofiaDay(event.time) >= sofiaDay(now)) || afterLast;
  const nf = facts(next);
  // the evening to watch, as in the supermoon section: before noon the full moon belongs to the night after
  // the evening before ("тази вечер в 17:15" on 23 Dec gave the moonrise of the 24th; it rose at 16:00 that day)
  const ofDay = d => { const sun = sunTimes(d.year, d.month, d.day, 42.6977, 23.3219); const sky = Moon.riseSet(noon(d.year, d.month, d.day), 42.6977, 23.3219); return { s: d, rise: sky.rise ? hhmm(sky.rise) : '–', set: sky.set ? hhmm(sky.set) : '–', sunset: sun.sunset ? hhmm(sun.sunset) : '–' }; };
  const ne = nf.s.hour < 12 ? ofDay(addDays(nf.s, -1)) : nf;
  const nextBlock = `<!-- volatile -->
    <section class="info-card moon-full-hero">
      <div class="moon-hero"><div class="moon-hero-disc">${MoonView.svg(180, 200, Moon.NAMES[lang][4])}</div>
      <div class="moon-hero-text">
      <h2>Кога да гледаме</h2>
      <p><strong>${weekdayOf(lang, nf.s.year, nf.s.month, nf.s.day)}, ${fullDate(lang, next.time, true)}, ${hhmm(next.time)} ч.</strong>${isSuperMoon(next) ? ' Суперлуна.' : ''}</p>
      <p>${F.watchOn({ on: dayMonth(lang, ne.s.year, ne.s.month, ne.s.day), rise: ne.rise, sunset: ne.sunset, set: ne.set })}</p>
      <p><a href="${monthUrl(nf.s.year, nf.s.month)}">Лунен календар за ${I18N.monthName(lang, nf.s.month)} ${nf.s.year} →</a></p>
      </div></div>
    </section>
${superMoonBlock(next, all, afterLast)}${stormNote(now)}
${visibility}
${moonriseTable(next)}
${factsBlock(next)}
<!-- /volatile -->`;
  const yearSection = year => {
    const events = yearEvents(year).filter(event => event.type === 2);
    const blue = blueMoons(yearEvents(year));
    const supers = events.filter(isSuperMoon);
    const rows = events.map((event, i) => {
      const f = facts(event);
      const notes = [supers.includes(event) ? P.superMoon : '', blue.includes(event) ? P.blueMoon : ''].filter(Boolean).join(', ');
      const km = Math.round(MoonView.distance(event.time) / 100) * 100;
      return `          <tr id="${fullAnchor(event)}"><td>${i + 1}</td><td><a href="${monthUrl(year, f.s.month)}">${dayMonth(lang, f.s.year, f.s.month, f.s.day)}</a></td><td>${weekdayOf(lang, f.s.year, f.s.month, f.s.day)}</td><td>${hhmm(event.time)}</td><td>${f.rise}</td><td>${km.toLocaleString(I18N.LOCALE[lang])} ${P.km}</td><td>${notes || '–'}</td></tr>`;
    }).join('\n');
    return `
    <section class="info-card" id="g-${year}">
      <h2>${P.listFull.h1(year)}</h2>
      <p>${P.listFull.intro({ year, n: events.length, first: fullDate(lang, events[0].time, true), last: fullDate(lang, events[events.length - 1].time, true), blue: blue.length ? fullDate(lang, blue[0].time, true) : '', super: supers.map(event => fullDate(lang, event.time, true)).join(', ') }).replace(/г\.\./g, 'г.')}</p>
      <div class="table-scroll">
      <table class="kp-table holiday-table">
        <thead><tr>${[P.cols.n, P.cols.date, P.cols.day, P.cols.time, 'Изгрев на Луната', P.cols.distance, P.cols.note].map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
    </section>`;
  };
  // The title and the description start with the next full moon (Nov 2026: "пълнолуние" at position 8 with a
  // title that only listed the years); they change with it, so they sit between volatile marks too
  const nextDate = `${dayMonth(lang, nf.s.year, nf.s.month, nf.s.day)}${nf.s.year !== sofia(now).year ? ` ${nf.s.year} г.` : ''}`;
  const html = page({
    head: HEAD,
    url: FULL_URL,
    lang,
    multi: true,
    langs: FULL_LANGS,
    indexed: FULL_LANGS,
    scripts: SCRIPTS + PANEL_SCRIPTS,
    image: ogImage(lang),
    // Nov 2026: the searches are "пълнолуние <month> <year>" ("пълнолуние ноември 2026": position 4, 1 077 impressions a day)
    // 13 Dec 2026 (owner): while the next full moon is a supermoon the word goes into the title after
    // "пълнолуние <month> <year>" (we did not show for "суперлуна" at all), the usual title otherwise
    title: esc(isSuperMoon(next)
      ? `Пълнолуние ${I18N.monthName(lang, nf.s.month)} ${nf.s.year} – суперлуна на ${nextDate}, ${hhmm(next.time)} ч.`
      : `Пълнолуние ${I18N.monthName(lang, nf.s.month)} ${nf.s.year} – ${nextDate}, ${hhmm(next.time)} ч. | кога е следващото`),
    // a supermoon goes first in the description too
    // (19 Dec 2026) in the last days the cloud sentence comes second: the reason to click that Google's AI overview lacks
    description: esc(`${isSuperMoon(next) ? 'Суперлуна: следващото' : 'Следващото'} пълнолуние е ${weekdayOf(lang, nf.s.year, nf.s.month, nf.s.day)}, ${fullDate(lang, next.time, true)}, в ${hhmm(next.time)} ч. българско време${isSuperMoon(next) && !cloudLine(visibility, next, now) ? ', най-добре се гледа вечерта преди това' : ''}. ${cloudLine(visibility, next, now) ? `${cloudLine(visibility, next, now)} Изгрев на Луната по градове и всички ${all.length} пълнолуния през ${y1} и ${y2} г.` : `Ще се вижда ли, изгрев на Луната по градове и всички ${all.length} пълнолуния през ${y1} и ${y2} г.`}`),
    jsonLd: breadcrumbsJson(lang, [['Weather Pulse', '/'], [T.cal, '/luna/'], ['Пълнолуние', FULL_URL]]) + Photos.webPageJson('moon', FULL_URL, `Пълнолуние – дати и часове през ${y1} и ${y2} г.`),
    body: `    <p class="breadcrumbs"><a href="/luna/">${T.cal}</a> › Пълнолуние</p>
    <!-- volatile --><h1>Пълнолуние ${I18N.monthName(lang, nf.s.month)} ${nf.s.year} – ${dayMonth(lang, nf.s.year, nf.s.month, nf.s.day)}, ${hhmm(next.time)} ч.</h1>
    <p class="storm-intro">${answerBg(next)}</p><!-- /volatile -->
    ${PANEL('bg')}
    ${nextBlock}
    ${Photos.figure('moon')}
    <p>Следват всички пълнолуния през ${y1} и ${y2} г. с точния момент по българско време, изгрева на Луната в София и разстоянието до Земята. Отбелязани са суперлуните и синята луна.</p>
${years.map(yearSection).join('\n')}
    <p class="storm-updated">${P.listNote} Изгревът на Луната е за София в деня на пълнолунието; в другите градове се различава с минути.</p>

    <p class="city-actions">
${years.map(year => `      <a class="btn" href="/luna/${year}/novolunie/">${P.otherKind.full} ${year}</a>`).join('\n')}
${years.map(year => `      <a class="btn" href="/luna/${year}/">${T.cal} ${year}</a>`).join('\n')}
    </p>
    <p class="storm-updated"><a href="/uidzhet/#nebe">Уиджет „Луната днес“ за вашия сайт или блог – безплатно →</a></p>`
  });
  // (only the head: the picture of the Moon has a <title> of its own)
  const head = html.indexOf('</head>');
  return html.slice(0, head).replace(/<title>[^<]*<\/title>|<meta (?:name="description"|property="og:(?:title|description)") content="[^"]*">/g, m => `<!-- volatile -->${m}<!-- /volatile -->`) + html.slice(head);
}

// --- The same page in the other indexed calendars, /<lang>/luna/pylnolunie/ (German since 14 Dec 2026, owner: the
// German equivalents of the Bulgarian pages that bring clicks; French, Spanish, Italian and Dutch since 17 Dec 2026).
// The time of the capital (HOMES), moonrise in the big cities of the language (computed, no request); no cloud
// block (one more Open-Meteo call). Texts: text-fullmoon-intl.js
function fullMoonsPageIntl(lang, years, now, afterLast) {
  const X = FULLMOON_INTL[lang];
  const T = LUNA[lang];
  const P = PROMO[lang];
  const F = FULLMOON[lang];
  const [y1, y2] = years;
  const all = years.flatMap(year => yearEvents(year).filter(event => event.type === 2));
  const [lat, lon] = homeAt(lang);
  const facts = event => {
    const s = sofia(event.time);
    const sun = sunTimes(s.year, s.month, s.day, lat, lon);
    const sky = Moon.riseSet(noon(s.year, s.month, s.day), lat, lon);
    return { s, rise: sky.rise ? hhmm(sky.rise) : '–', set: sky.set ? hhmm(sky.set) : '–', sunset: sun.sunset ? hhmm(sun.sunset) : '–' };
  };
  const localDay = date => { const s = sofia(date); return s.year * 10000 + (s.month + 1) * 100 + s.day; };
  const next = all.find(event => localDay(event.time) >= localDay(now)) || afterLast;
  const nf = facts(next);
  // the evening to watch, as on the Bulgarian page: before noon the full moon belongs to the night after the evening before
  const watchDay = nf.s.hour < 12 ? addDays(nf.s, -1) : nf.s;
  const watchSun = sunTimes(watchDay.year, watchDay.month, watchDay.day, lat, lon);
  const watchSky = Moon.riseSet(noon(watchDay.year, watchDay.month, watchDay.day), lat, lon);
  const clock = time => (time ? hhmm(time) : '–');
  const isSuper = isSuperMoon(next);
  const nextDate = `${dayMonth(lang, nf.s.year, nf.s.month, nf.s.day)}${nf.s.year !== sofia(now).year ? `${X.yearSep}${nf.s.year}` : ''}`;
  const weekday = weekdayOf(lang, nf.s.year, nf.s.month, nf.s.day);
  const later = [...all, afterLast].filter(Boolean).find(event => event.time > next.time && isSuperMoon(event));
  const eve = addDays(nf.s, -1);
  const days = [eve, addDays(nf.s, 0)];
  const riseRows = X.cities.map(([name, la, lo]) => `          <tr><td>${name}</td>${days.map(d => {
    const sky = Moon.riseSet(noon(d.year, d.month, d.day), la, lo);
    return `<td>${sky.rise ? hhmm(sky.rise) : '–'}</td>`;
  }).join('')}</tr>`).join('\n');
  const n = new Date(now);
  const c = {
    weekday, date: fullDate(lang, next.time, true), time: hhmm(next.time), tz: tzName(next.time), today: fullDate(lang, n, true), isSuper, nextDate,
    eve: dayMonth(lang, eve.year, eve.month, eve.day), day: dayMonth(lang, nf.s.year, nf.s.month, nf.s.day),
    km: (Math.round(MoonView.distance(next.time) / 100) * 100).toLocaleString(I18N.LOCALE[lang]), limit: SUPERMOON_KM.toLocaleString(I18N.LOCALE[lang]),
    laterDate: later ? fullDate(lang, later.time, true) : '', monthWord: `${lang === 'el' ? elGen(I18N.monthName(lang, nf.s.month)) : I18N.monthName(lang, nf.s.month)} ${nf.s.year}`, n: all.length, y1, y2
  };
  const nextBlock = `<!-- volatile -->
    <section class="info-card moon-full-hero">
      <div class="moon-hero"><div class="moon-hero-disc">${MoonView.svg(180, 200, Moon.NAMES[lang][4])}</div>
      <div class="moon-hero-text">
      <h2>${X.nextH}</h2>
      <p>${X.nextLine(c)}</p>
      <p>${F.watchOn({ on: dayMonth(lang, watchDay.year, watchDay.month, watchDay.day), rise: clock(watchSky.rise), sunset: clock(watchSun.sunset), set: clock(watchSky.set) })}</p>
      <p><a href="${L(lang, monthUrl(nf.s.year, nf.s.month))}">${X.monthLink(c)}</a></p>
      </div></div>
    </section>${isSuper ? `
    <section class="info-card" id="superluna">
      <h2>${X.superH(c)}</h2>
      <p>${X.superP(c)}</p>
      <p class="storm-updated">${X.superNote(c)}</p>
    </section>` : ''}
    <section class="info-card" id="izgrev">
      <h2>${X.riseH}</h2>
      <p>${X.riseP}</p>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>${X.city}</th>${days.map(d => `<th>${dayMonth(lang, d.year, d.month, d.day)}</th>`).join('')}</tr></thead>
        <tbody>
${riseRows}
        </tbody>
      </table>
      </div>${singleLink(lang, next) ? `
      <p class="city-actions">${singleLink(lang, next)}</p>` : ''}
    </section>
<!-- /volatile -->`;
  const yearSection = year => {
    const events = yearEvents(year).filter(event => event.type === 2);
    const blue = blueMoons(yearEvents(year));
    const supers = events.filter(isSuperMoon);
    const rows = events.map((event, i) => {
      const f = facts(event);
      const notes = [supers.includes(event) ? P.superMoon : '', blue.includes(event) ? P.blueMoon : ''].filter(Boolean).join(', ');
      const km = Math.round(MoonView.distance(event.time) / 100) * 100;
      return `          <tr id="${fullAnchor(event)}"><td>${i + 1}</td><td><a href="${SINGLE_LANGS.includes(lang) && singleOpen(event) ? L(lang, fullMoonUrl(event)) : L(lang, monthUrl(year, f.s.month))}">${dayMonth(lang, f.s.year, f.s.month, f.s.day)}</a></td><td>${weekdayOf(lang, f.s.year, f.s.month, f.s.day)}</td><td>${hhmm(event.time)}</td><td>${f.rise}</td><td>${km.toLocaleString(I18N.LOCALE[lang])} ${P.km}</td><td>${notes || '–'}</td></tr>`;
    }).join('\n');
    return `
    <section class="info-card" id="g-${year}">
      <h2>${P.listFull.h1(year)}</h2>
      <p>${P.listFull.intro({ year, n: events.length, first: fullDate(lang, events[0].time, true), last: fullDate(lang, events[events.length - 1].time, true), blue: blue.length ? fullDate(lang, blue[0].time, true) : '', super: supers.map(event => fullDate(lang, event.time, true)).join(', ') })}</p>
      <div class="table-scroll">
      <table class="kp-table holiday-table">
        <thead><tr>${[P.cols.n, P.cols.date, P.cols.day, P.cols.time, X.riseCol, P.cols.distance, P.cols.note].map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
    </section>`;
  };
  const url = L(lang, FULL_URL);
  const A = ANSWERS[lang];
  const af = A && answerFacts(lang, next);
  const html = page({
    head: HEAD,
    url: FULL_URL,
    lang,
    multi: true,
    langs: FULL_LANGS,
    indexed: FULL_LANGS,
    scripts: SCRIPTS + PANEL_SCRIPTS,
    image: ogImage(lang),
    // the searches are "<full moon> <month> <year>", as in Bulgarian
    // (not in the languages of text-moon-answers.js: there the month page has it and this one is all full moons of the year)
    title: esc(A ? A.pageTitle(af) : isSuper ? X.titleSuper(c) : X.title(c)),
    description: esc(X.description(c)),
    jsonLd: breadcrumbsJson(lang, [['Weather Pulse', '/'], [T.cal, '/luna/'], [X.crumb, FULL_URL]]) + Photos.webPageJson('moon', url, X.h1(c), lang),
    body: `    <p class="breadcrumbs"><a href="${L(lang, '/luna/')}">${T.cal}</a> › ${X.crumb}</p>
    <h1>${A ? `<!-- volatile -->${A.pageH1(af)}<!-- /volatile -->` : X.h1(c)}</h1>
    <p class="storm-intro"><!-- volatile -->${A ? `<strong>${A.ask}</strong> ` : ''}${X.answer(c)}${A ? ` ${A.left(af)}${af.name ? A.called(af) : ''}` : ''}<!-- /volatile --> ${X.intro(c)}</p>
    ${supermoonToday(lang, now)}${PANEL(lang)}
    ${nextBlock}
    ${Photos.figure('moon', lang)}
${years.map(yearSection).join('\n')}
    <p class="storm-updated">${P.listNote} ${X.note}</p>

    <p class="city-actions">
${years.map(year => `      <a class="btn" href="${L(lang, `/luna/${year}/novolunie/`)}">${P.otherKind.full} ${year}</a>`).join('\n')}
${years.map(year => `      <a class="btn" href="${L(lang, `/luna/${year}/`)}">${T.cal} ${year}</a>`).join('\n')}
    </p>`
  });
  const head = html.indexOf('</head>');
  return html.slice(0, head).replace(/<title>[^<]*<\/title>|<meta (?:name="description"|property="og:(?:title|description)") content="[^"]*">/g, m => `<!-- volatile -->${m}<!-- /volatile -->`) + html.slice(head);
}

// --- Run ----------------------------------------------------------------------
const firstYear = Number(process.argv.find(arg => /^\d{4}$/.test(arg))) || sofia(new Date()).year;
const years = [firstYear, firstYear + 1];
const now = new Date();
const dir = (lang, url) => L(lang, url).slice(1);
const allFull = years.flatMap(year => yearEvents(year).filter(event => event.type === 2));
const after = Moon.phaseEvents(new Date(allFull[allFull.length - 1].time.getTime() + 86400000), new Date(allFull[allFull.length - 1].time.getTime() + 40 * 86400000)).find(event => event.type === 2);
const chain = allFull;
const lastFull = yearEvents(firstYear - 1).filter(event => event.type === 2);

const nextFull = allFull.find(event => { const a = sofia(event.time), b = sofia(now); return Date.UTC(a.year, a.month, a.day) >= Date.UTC(b.year, b.month, b.day); }) || after;

(async function run() {
// the cloud block of the next full moon (kept from the page when Open-Meteo does not answer)
let visibility = await visibilityBlock(nextFull, now);
if (visibility === null) {
  const old = fs.existsSync(path.join(ROOT, 'luna/pylnolunie/index.html')) ? fs.readFileSync(path.join(ROOT, 'luna/pylnolunie/index.html'), 'utf8') : '';
  const i = old.indexOf(VIS_START), j = old.indexOf(VIS_END);
  visibility = i >= 0 && j > i ? old.slice(i, j + VIS_END.length) : '';
}
// the cloud sentence of the descriptions in the last days before the full moon (cloudLine)
ZONE = 'Europe/Sofia';
{ const s = sofia(nextFull.time); CLOUD = { month: `${s.year}-${s.month}`, line: cloudLine(visibility, nextFull, now) }; }
MOON_LANGS.forEach(lang => {
  ZONE = ZONES[lang] || 'Europe/Sofia';
  write(dir(lang, '/luna/'), hubPage(lang, years, now));
  if (lang === 'bg') write(FULL_URL.slice(1), fullMoonsPage(years, now, after, visibility));
  if (FULLMOON_INTL[lang] && FULL_LANGS.includes(lang)) write(dir(lang, FULL_URL), fullMoonsPageIntl(lang, years, now, after));
  years.forEach(year => {
    write(dir(lang, `/luna/${year}/`), yearPage(lang, year, years));
    for (let month = 0; month < 12; month++) write(dir(lang, monthUrl(year, month)), monthPage(lang, year, month, years));
    if (lang === 'bg') redirect(`luna/${year}/pylnolunie`, FULL_URL);
    else if (!FEW.includes(lang)) write(dir(lang, `/luna/${year}/pylnolunie/`), listPage(lang, year, 'full', years));
    write(dir(lang, `/luna/${year}/novolunie/`), listPage(lang, year, 'new', years));
  });
  // the months of last year, where they exist: they are over, so they get the archive line to the current month and
  // noindex (23 Dec 2026: only this year and the next were rebuilt, so December never became an archive)
  const lastYear = firstYear - 1;
  for (let month = 0; month < 12; month++) {
    const target = dir(lang, monthUrl(lastYear, month));
    if (fs.existsSync(path.join(ROOT, target, 'index.html'))) write(target, monthPage(lang, lastYear, month, [lastYear, ...years]));
  }
  // last year's too, where they exist, so that December's leaves the index in January
  if (SINGLE_LANGS.includes(lang)) lastFull.filter(event => fs.existsSync(path.join(ROOT, dir(lang, fullMoonUrl(event)), 'index.html'))).forEach(event => {
    const list = [...lastFull, ...allFull], i = list.indexOf(event);
    write(dir(lang, fullMoonUrl(event)), fullMoonPage(lang, event, list[i - 1], list[i + 1], after));
  });
  // English has some full moons a day earlier (UK time): the continental and the Bulgarian date (old pages) lead to it
  if (lang === 'en') allFull.forEach(event => {
    const url = fullMoonUrl(event);
    const others = [ZONES.de, 'Europe/Sofia'].map(zone => { ZONE = zone; return fullMoonUrl(event); });
    ZONE = ZONES.en;
    new Set(others.filter(other => other !== url)).forEach(other => redirect(dir('en', other).replace(/\/$/, ''), L('en', singleOpen(event) ? url : FULL_URL), 'en'));
  });
  allFull.forEach(event => {
    const i = chain.indexOf(event);
    if (lang === 'bg') redirect(fullMoonUrl(event).slice(1, -1), FULL_URL);
    else if (!FEW.includes(lang)) write(dir(lang, fullMoonUrl(event)), fullMoonPage(lang, event, chain[i - 1], chain[i + 1], after));
  });
  fs.writeFileSync(path.join(ROOT, dir(lang, '/luna/moon-phases.ics')), icsFile(lang, years));
  // calendars subscribed before the French and Dutch addresses got their own words keep working
  const oldIcs = `${I18N.prefix(lang).slice(1)}/luna/moon-phases.ics`.replace(/^\//, '');
  if (['fr', 'nl'].includes(lang) && oldIcs !== dir(lang, '/luna/moon-phases.ics')) {
    fs.mkdirSync(path.dirname(path.join(ROOT, oldIcs)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, oldIcs), icsFile(lang, years));
  }
});
console.log(`Wrote /luna/, ${years.length} year pages and ${years.length * 12} month pages (${years.join(', ')}) in ${MOON_LANGS.length} languages, the lists of full and new moons and the calendar file (moon-phases.ics).`);

if (process.argv.includes('--sitemap')) {
  const today = now.toISOString().slice(0, 10);
  const urls = INDEXED_CAL.flatMap(lang => ['/luna/', ...years.flatMap(year => [`/luna/${year}/`, ...Array.from({ length: 12 }, (_, month) => monthUrl(year, month))])].map(url => L(lang, url)));
  const file = path.join(ROOT, 'sitemap.xml');
  let sitemap = fs.readFileSync(file, 'utf8');
  const nl = sitemap.includes('\r\n') ? '\r\n' : '\n';
  const missing = urls.filter(url => !sitemap.includes(`https://weatherpulse.eu${url}<`));
  const entries = missing.map(url => ['  <url>', `    <loc>https://weatherpulse.eu${url}</loc>`, `    <lastmod>${today}</lastmod>`, `    <priority>${/^(\/(en|de|it|es|fr|nl))?\/luna\/$/.test(url) ? '0.7' : '0.6'}</priority>`, '  </url>', ''].join(nl)).join(nl);
  sitemap = sitemap.replace('</urlset>', entries + '</urlset>');
  fs.writeFileSync(file, sitemap);
  console.log(`Added ${missing.length} URLs to sitemap.xml.`);
}
})().catch(error => {
  console.error('build-luna.js: ' + error.message);
  process.exit(1);
});
