// Generates /nebeto/ in the seven languages (/nebeto/, /en/nebeto/, /de/nebeto/ ...): meteor
// showers, eclipses visible from Bulgaria, supermoons and when the northern lights can be seen
// from Bulgaria. Events are in sky-events.json (kept by hand, every event with its source, texts
// in the seven languages); page texts are in text-nebeto.js. The Moon at each meteor peak is
// computed by js/moon.js. A small script greys out events that have already happened.
// Bulgarian page only: when a big meteor shower (ZHR 80 or more) peaks within 10 days, a block
// "Ще се виждат ли <поток>?" with the cloud cover of the two nights around the peak in 5 cities
// (Open-Meteo through the day's cache, like the full moon block of build-luna.js). It runs every day in
// the forecast workflow; when Open-Meteo does not answer the page keeps the block of the day before.
// Run from the repository root: node .github/scripts/build-nebeto.js [--sitemap]
const fs = require('fs');
const path = require('path');
const Moon = require('../../js/moon.js');
const I18N = require('./i18n.js');
const { NEBETO } = require('./text-nebeto.js');
const ECLIPSE = require('./text-eclipse.js');
const { page, write, VERSION } = require('./build-pages.js');
// Medallion icons from the forecast (js/weather-icons.js), drawn into the static HTML
global.window = global.window || {};
// weather-icons.js asks the page whether it has the premium look (2 Dec 2026); /nebeto/ has the old look
global.document = global.document || { documentElement: { classList: { contains: () => false } } };
require('../../js/weather-icons.js');
const Icons = global.window.WeatherIcons;
const EVENTS = require('./sky-events.json');
const OmCache = require('./om-cache.js');
const { PLACES } = require('./places.js');
const { sunTimes, solstice } = require('./sun.js');

const ROOT = process.cwd();
const ZONE = 'Europe/Sofia';
const esc = I18N.esc;
const L = (lang, url) => I18N.localUrl(lang, url);
const head = (key, title, id) => `<div class="sky-head">${Icons.medal(key, '', 'xl')}<h2${id ? ` id="${id}"` : ''}>${title}</h2></div>`;

const parts = date => Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'
}).formatToParts(new Date(date)).map(p => [p.type, p.value]));
// Date (Sofia) written in the language, e.g. "17 November 2026"
const dateText = (lang, date) => {
  const p = parts(date);
  return new Intl.DateTimeFormat(I18N.LOCALE[lang], { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(p.year, p.month - 1, p.day, 12)));
};
const clock = date => { const p = parts(date); return `${p.hour}:${p.minute}`; };
const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${esc(text)}</a>`;

// "6–30 November": the period when a shower is active (MM-DD to MM-DD, may cross the new year)
const activeText = (lang, [from, to]) => {
  const at = (text, year) => { const [m, d] = text.split('-').map(Number); return new Date(Date.UTC(year, m - 1, d, 12)); };
  const start = at(from, 2026);
  let end = at(to, 2026);
  if (end < start) end = at(to, 2027);
  return new Intl.DateTimeFormat(I18N.LOCALE[lang], { timeZone: 'UTC', day: 'numeric', month: 'long' }).formatRange(start, end);
};

const zhrText = (T, zhr) => [T[zhr.prefix], zhr.value].filter(Boolean).join(' ') + (zhr.range ? ` (${zhr.range})` : '');

// "Лунен календар 2027" (29 Dec 2026, owner): the year in 30 days, so in December the link is already to the next one
function moonYearLink() {
  const year = new Date(Date.now() + 30 * 86400000).getUTCFullYear();
  return fs.existsSync(path.join(__dirname, '..', '..', 'luna', String(year), 'index.html'))
    ? `
        <a href="/luna/${year}/" class="recent-place">Лунен календар ${year}</a>` : '';
}

function moonCondition(T, date) {
  const lit = Math.round(Moon.state(new Date(date)).fraction * 100);
  const verdict = T.moonVerdicts[lit < 25 ? 0 : lit < 60 ? 1 : 2];
  return `${lit}% (${verdict})`;
}

// ---------- the first sentence of the Bulgarian page: the next events with their dates ----------
// 9 Dec 2026 (owner): Google's AI answer for "пълнолуние" quoted the first sentence of /luna/pylnolunie/; this
// one answers "кога е следващата суперлуна" etc. "Към <date>" keeps a copy Google stores for days true.
// Changes when an event passes, so it sits between the volatile marks.
// The solstice (14 Dec 2026, owner): while it is at most SOLSTICE_DAYS ahead (or today), the first sentence names its day
// and the day length in Sofia. Only the day: sun.js finds the moment to about 10 minutes (no hour is written).
const SOLSTICE_DAYS = 10;
function solsticeSentence(now) {
  const p = parts(now);
  const today = Date.UTC(p.year, p.month - 1, p.day);
  for (const year of [Number(p.year), Number(p.year) + 1]) {
    for (const which of ['june', 'december']) {
      const q = parts(solstice(year, which));
      const day = Date.UTC(q.year, q.month - 1, q.day);
      if (day < today || day - today > SOLSTICE_DAYS * 86400000) continue;
      const sofia = PLACES.find(place => place.url === '/vremeto/sofia/');
      const sun = sunTimes(q.year, q.month - 1, q.day, sofia.lat, sofia.lon);
      const minutes = Math.round((sun.sunset - sun.sunrise) / 60000);
      const length = `${Math.floor(minutes / 60)} ч ${String(minutes % 60).padStart(2, '0')} мин`;
      const when = day === today ? 'днес' : `на ${dateText('bg', new Date(day + 12 * 3600000))}`;
      return which === 'december'
        ? `Зимното слънцестоене е ${when} – най-краткият ден в годината (в София ${length}); след него денят започва да нараства.`
        : `Лятното слънцестоене е ${when} – най-дългият ден в годината (в София ${length}); след него денят започва да намалява.`;
    }
  }
  return '';
}

// The home page block "Актуално" (index.html, Bulgarian only): the next meteor shower, between the next-meteor marks, so
// the name changes by itself the day after a peak (29 Dec 2026: "Геминиди" stayed two weeks after 14 December)
function meteorLink(html, now) {
  const sofiaDay = date => { const p = parts(date); return Date.UTC(p.year, p.month - 1, p.day); };
  const next = EVENTS.meteors.filter(m => sofiaDay(m.max) >= sofiaDay(now)).sort((a, b) => new Date(a.max) - new Date(b.max))[0];
  const text = next ? `Метеорни потоци – ${esc(next.name.bg)} на ${dateText('bg', next.max).replace(/ \d{4}.*$/, '')}` : 'Метеорни потоци';
  return html.replace(/(<!-- next-meteor:start[^>]*-->)[\s\S]*?(<!-- next-meteor:end -->)/,
    `$1<a href="/nebeto/#meteorni-potoci" class="recent-place">${text}</a>$2`);
}

function skyAnswer(now) {
  const sofiaDay = date => { const p = parts(date); return Date.UTC(p.year, p.month - 1, p.day); };
  const today = sofiaDay(now);
  const upcoming = list => list.filter(e => sofiaDay(e.max || e.full) >= today).sort((a, b) => new Date(a.max || a.full) - new Date(b.max || b.full))[0];
  const sm = upcoming(EVENTS.supermoons);
  const meteor = upcoming(EVENTS.meteors);
  const eclipse = upcoming(EVENTS.eclipses);
  const kmFormat = new Intl.NumberFormat('bg');
  const sentences = [
    solsticeSentence(now),
    sm && `Следващата суперлуна е на ${dateText('bg', sm.full)} в ${clock(sm.full)} ч.${sm.distanceKm ? ` (${kmFormat.format(sm.distanceKm)} км от Земята)` : ''}.`,
    meteor && `Следващият метеорен поток е ${meteor.name.bg} с максимум на ${dateText('bg', meteor.max)}${meteor.dateOnly ? '.' : ` около ${clock(meteor.max)} ч.`}`,
    eclipse && `Следващото затъмнение, което се вижда ${eclipse.visible.bg}, е ${eclipse.name.bg.charAt(0).toLowerCase()}${eclipse.name.bg.slice(1)} на ${dateText('bg', eclipse.max)}`
  ].filter(Boolean);
  if (!sentences.length) return '';
  return `<!-- volatile --><p class="storm-intro" id="skyAnswer">Към ${dateText('bg', now)}: ${sentences.join(' ')} Часовете са по българско време.</p><!-- /volatile -->`;
}

// ---------- the English page: the next meteor shower in the title, the description and the first sentence ----------
// 15 Dec 2026 (owner): /en/nebeto/ was at position 3–7 for "when is the next meteor shower" and "meteor shower
// schedule" (~160 impressions in 28 days, 0 clicks) with the generic title. The title changes only when the next
// shower changes, so the sitemap <lastmod> moves a few times a year; the first sentence is volatile (its date).
// No shower left in the list: the usual title and description.
function nextMeteorsEn(now) {
  const today = day(now);
  const ahead = EVENTS.meteors.filter(m => day(m.max) >= today).sort((a, b) => new Date(a.max) - new Date(b.max));
  const next = ahead[0];
  if (!next) return null;
  const big = ahead.find(m => Number(m.zhr.value) >= SHOWER_MIN_ZHR);
  return { next, big: big && big !== next ? big : null };
}
function headEn(now) {
  const m = nextMeteorsEn(now);
  if (!m) return null;
  const { next, big } = m;
  const years = [...new Set(EVENTS.meteors.map(e => e.max.slice(0, 4)))];
  const span = years.length > 1 ? `${years[0]}–${years[years.length - 1]}` : years[0];
  const rate = s => `up to ${s.zhr.value} meteors an hour`;
  return {
    title: `Next meteor shower: ${next.name.en}, ${dateText('en', next.max)} – meteor shower calendar ${span}`,
    description: `When is the next meteor shower? The ${next.name.en}, peaking on ${dateText('en', next.max)} (${rate(next)})` +
      `${big ? `; the next big one is the ${big.name.en} on ${dateText('en', big.max)} (${rate(big)})` : ''}. ` +
      'Dates of all meteor showers, eclipses and supermoons, with the Moon at each peak.'
  };
}
function skyAnswerEn(now) {
  const m = nextMeteorsEn(now);
  if (!m) return '';
  const peak = s => `${dateText('en', s.max)}${s.dateOnly ? '' : `, around ${clock(s.max)} Bulgarian time`}`;
  return `<!-- volatile --><p class="storm-intro" id="skyAnswer">As of ${dateText('en', now)}: the next meteor shower is the ${m.next.name.en}, peaking on ${peak(m.next)} (up to ${m.next.zhr.value} meteors an hour).` +
    `${m.big ? ` The next big one is the ${m.big.name.en}, on ${peak(m.big)} (up to ${m.big.zhr.value} an hour).` : ''}</p><!-- /volatile -->`;
}

// ---------- will the meteor shower be visible? (Bulgarian page) ----------
const CLOUD_CITIES = ['sofia', 'plovdiv', 'varna', 'burgas', 'ruse'].map(slug => {
  const place = PLACES.find(p => p.url === `/vremeto/${slug}/`);
  if (!place) throw new Error(`build-nebeto.js: no place ${slug}`);
  return { url: place.url, name: place.name.bg, lat: place.lat, lon: place.lon };
});
const SHOWER_DAYS = 10;   // the block appears when the peak is at most this many days ahead
const SHOWER_MIN_ZHR = 80; // only the big showers (Geminids, Quadrantids, Perseids)
const CLOUD_START = '<!-- meteor-visibility --><!-- volatile -->';
const CLOUD_END = '<!-- /volatile --><!-- /meteor-visibility -->';
const day = date => { const p = parts(date); return Date.UTC(p.year, p.month - 1, p.day); };
const isoDay = ms => new Date(ms).toISOString().slice(0, 10);
const dayMonth = ms => new Intl.DateTimeFormat('bg-BG', { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(new Date(ms + 12 * 3600000));

function nextShower(now) {
  return EVENTS.meteors.find(m => Number(m.zhr.value) >= SHOWER_MIN_ZHR && day(m.max) >= day(now) - 86400000 &&
    day(m.max) - day(now) <= SHOWER_DAYS * 86400000) || null;
}

// '' when no big shower is near, null when Open-Meteo did not answer (the page keeps its block)
async function showerBlock(now) {
  const m = nextShower(now);
  if (!m) return '';
  const peak = day(m.max);
  const ahead = Math.round((peak - day(now)) / 86400000);
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + CLOUD_CITIES.map(c => c.lat).join(',') + '&longitude=' + CLOUD_CITIES.map(c => c.lon).join(',') +
    `&hourly=cloud_cover&timezone=Europe%2FSofia&past_days=1&forecast_days=${Math.min(16, Math.max(1, ahead) + 3)}`;
  let json;
  try {
    json = await OmCache.json(url, async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
      return response.json();
    });
  } catch (error) {
    console.log(`Meteor shower visibility: ${error.message}; the page keeps the block it has.`);
    return null;
  }
  const answers = Array.isArray(json) ? json : [json];
  if (answers.length !== CLOUD_CITIES.length) return null;
  // the night before the day of the peak and the night of that day (Sofia dates), 21:00-05:00
  const nights = [peak - 86400000, peak];
  const hoursOf = night => [21, 22, 23].map(h => `${isoDay(night)}T${h}:00`)
    .concat([0, 1, 2, 3, 4, 5].map(h => `${isoDay(night + 86400000)}T0${h}:00`));
  const verdict = mean => (mean < 30 ? ['ясно', 'добри условия'] : mean < 70 ? ['разкъсана облачност', 'на моменти'] : ['облачно', 'малък шанс']);
  const cell = (answer, night) => {
    const index = new Map(answer.hourly.time.map((t, i) => [t, i]));
    const hours = hoursOf(night).filter(t => index.has(t) && typeof answer.hourly.cloud_cover[index.get(t)] === 'number');
    if (hours.length < 7) return '<td>–</td>';
    const values = hours.map(t => answer.hourly.cloud_cover[index.get(t)]);
    const mean = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
    const best = hours[values.indexOf(Math.min(...values))].slice(11, 16);
    const [word, sentence] = verdict(mean);
    return `<td><strong>${word}</strong> · ${mean}%<br><span class="storm-updated">${sentence}${mean >= 30 ? `; най-ясно около ${best} ч.` : ''}</span></td>`;
  };
  const rows = CLOUD_CITIES.map((city, i) => `          <tr><td><a href="${city.url}">${city.name}</a></td>${nights.map(n => cell(answers[i], n)).join('')}</tr>`).join('\n');
  const name = m.name.bg.endsWith('и') ? m.name.bg + 'те' : m.name.bg;  // Геминиди -> Геминидите
  return `${CLOUD_START}
    <section class="info-card" id="shte-se-vidyat-li">
      <h2>Ще се виждат ли ${esc(name)}?</h2>
      <p>Максимумът на ${esc(name)} е на ${dateText('bg', m.max)}${m.dateOnly ? '' : ` около ${clock(m.max)} ч`}. Осветеност на Луната: ${moonCondition(NEBETO.bg, m.max)}. Най-много метеори се виждат след полунощ, когато радиантът е високо, далеч от градските светлини и с поглед нагоре, без телескоп. Средна облачност от 21:00 до 05:00 ч. в двете нощи около максимума:</p>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Град</th>${nights.map(n => `<th>Нощта ${dayMonth(n)} → ${dayMonth(n + 86400000)}</th>`).join('')}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">По прогнозата на Open-Meteo, обновява се всяка сутрин.${ahead > 5 ? ' Максимумът е след повече от 5 дни, затова прогнозата е ориентировъчна и ще се уточнява.' : ''} Почасовата облачност е в прогнозата на всеки град.</p>
    </section>
${CLOUD_END}`;
}

function nebetoPage(lang, shower = '') {
  const T = NEBETO[lang];
  const url = '/nebeto/';
  const kmFormat = new Intl.NumberFormat(I18N.LOCALE[lang]);

  const meteorRows = EVENTS.meteors.map(m => `          <tr data-end="${m.max}"><td><div class="sky-name">${Icons.medal('meteor', '', 'md')}<div><strong>${esc(m.name[lang])}</strong><br><span class="holiday-note">${T.active} ${activeText(lang, m.active)}</span></div></div></td><td data-utc="${m.max}" data-fmt="${m.dateOnly ? 'date' : 'datetime'}">${dateText(lang, m.max)}${m.dateOnly ? '' : `<br>${T.time(clock(m.max))}`}</td><td>${esc(zhrText(T, m.zhr))}</td><td>${moonCondition(T, m.max)}</td><td>${esc(m.note[lang])} ${link(m.url, m.source)}</td></tr>`).join('\n');

  const eclipseBlocks = EVENTS.eclipses.map(e => `
      <div class="sky-eclipse" data-end="${e.max}">${Icons.medal('eclipse', '', 'md')}<h3>${esc(e.name[lang])} – ${dateText(lang, e.max)}</h3></div>
      <p data-bg-only>${T.visible} ${esc(e.visible[lang])}. ${esc(e.text[lang])} ${T.sourceWord}: ${link(e.url, e.source[lang])}.</p>
      <p id="skyEclipseGeneric" data-other-only hidden></p>`).join('\n') + (Date.now() < Date.UTC(2027, 7, 3) ? `
      <p><a href="${L(lang, '/nebeto/zatamnenie/')}">${ECLIPSE[lang].h1} – ${ECLIPSE[lang].pickH.toLowerCase()} →</a></p>` : '');

  const supermoonRows = EVENTS.supermoons.map(s => `          <tr data-end="${s.full}"><td><div class="sky-name">${Icons.medal('moonSuper', '', 'md')}<strong data-utc="${s.full}" data-fmt="date">${dateText(lang, s.full)}</strong></div></td><td data-utc="${s.full}" data-fmt="time">${T.time(clock(s.full))}</td><td>${s.distanceKm ? T.distance(kmFormat.format(s.distanceKm)) : '–'}</td><td>${link(s.url, s.source)}</td></tr>`).join('\n');

  const events = [
    ...EVENTS.meteors.map(m => ({ name: T.ldMeteor(m.name[lang]), date: m.max, description: T.ldMeteorText(m.name[lang], dateText(lang, m.max), zhrText(T, m.zhr), m.source), url: m.url })),
    ...EVENTS.eclipses.map(e => ({ name: e.name[lang], date: e.max, description: T.ldEclipseText(e.name[lang], dateText(lang, e.max), e.visible[lang]), url: e.url }))
  // only events still ahead (an outside audit, 9 Dec 2026: the Leonids of 17 Nov were still marked up)
  ].filter(e => Date.parse(e.date) > Date.now()).map(e => ({
    '@type': 'Event',
    name: e.name,
    startDate: e.date.replace('Z', '+00:00'),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: { '@type': 'Place', name: T.place, address: { '@type': 'PostalAddress', addressCountry: 'BG' } },
    description: e.description,
    isAccessibleForFree: true,
    url: e.url
  }));

  const structured = `  <script type="application/ld+json">
  ${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [['Weather Pulse', '/'], [T.sky, url]].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `https://weatherpulse.eu${L(lang, u)}` })) },
      ...events
    ]
  }, null, 2).replace(/\n/g, '\n  ')}
  </script>
`;

  return page({
    url,
    lang,
    multi: true,
    premium: true,
    title: (lang === 'en' && headEn(new Date()) || T).title,
    description: (lang === 'en' && headEn(new Date()) || T).description,
    jsonLd: structured,
    body: `    <h1>${T.h1}<span id="skyH1Place"> – ${new Intl.DisplayNames([I18N.LOCALE[lang]], { type: 'region' }).of('BG')}</span></h1>
    ${lang === 'bg' ? skyAnswer(new Date()) + '\n    ' : lang === 'en' && skyAnswerEn(new Date()) ? skyAnswerEn(new Date()) + '\n    ' : ''}<p class="storm-intro">${T.intro}</p>
    <p id="skyPlace" class="storm-updated" style="margin:6px auto 14px;max-width:900px;padding:0 16px;text-align:center"></p>
    <p class="city-actions"><a class="btn" href="${L(lang, '/luna/')}">${T.calBtn}</a> <a class="btn" href="${lang === 'bg' ? '/magnitni-buri/dnes/' : '/magnitni-buri/'}">${T.stormsBtn}</a></p>
${lang === 'bg' && shower ? shower + '\n' : ''}
    <section class="info-card" id="meteorni-potoci">
      ${head('meteor', T.meteorH)}
      <p>${T.meteorText}</p>
      <div class="table-scroll">
      <table class="kp-table sky-table">
        <thead><tr>${T.meteorHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${meteorRows}
        </tbody>
      </table>
      </div>
    </section>

    <section class="info-card" id="zatmeniya">
      ${head('eclipse', T.eclipseH, 'skyEclipseH')}${eclipseBlocks}
      <p class="storm-updated" data-bg-only>${T.eclipsePast}</p>
    </section>

    <section class="info-card" id="superluni">
      ${head('moonSuper', T.superH)}
      <p>${T.superText}</p>${lang === 'bg' ? `
      <p><a href="/luna/pylnolunie/">Кога да гледаме следващото пълнолуние и суперлуна – часове по градове →</a></p>` : ''}
      <div class="table-scroll">
      <table class="kp-table sky-table">
        <thead><tr>${T.superHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${supermoonRows}
        </tbody>
      </table>
      </div>
    </section>

    <section class="info-card" id="severno-siyanie">
      ${head('aurora', T.auroraH, 'skyAuroraH')}
      <p id="auroraKp" class="storm-now-status">${T.loadingKp}</p>
      <p data-bg-only>${T.aurora1}</p>
      <p id="skyAuroraGeneric" data-other-only hidden></p>
      <p data-bg-only>${T.aurora2(link('https://www.bta.bg/en/news/bulgaria/759233-strong-solar-flare-makes-northern-lights-visible-from-bulgaria', T.btaText))}</p>
      <p>${T.aurora3(`<a href="${lang === 'bg' ? '/magnitni-buri/dnes/' : '/magnitni-buri/'}">${T.stormsLink}</a>`, link('https://www.swpc.noaa.gov/', 'NOAA SWPC'))}</p>
    </section>

    <section class="info-card">
      <h2>${T.more}</h2>
      <div class="city-links">
        <a href="${L(lang, '/luna/')}" class="recent-place">${T.cal}</a>${lang === 'bg' ? moonYearLink() : ''}
        <a href="/magnitni-buri/" class="recent-place">${T.storms}</a>
        <a href="${L(lang, '/vremeto/')}" class="recent-place" id="skyWeatherLink">${T.weather}</a>
        <a href="${L(lang, '/vremeto/sofia/')}" class="recent-place" id="skySunLink">${T.sunSofia}</a>
      </div>
    </section>`,
    scripts: `<script src="/js/place-context.js?v=${VERSION.placeContext}" defer></script>
<script src="/js/kp-current.js?v=2" defer></script>
<script src="/js/aurora-kp.js?v=${VERSION.auroraKp}" defer></script>
<script src="/js/sky-local.js?v=${VERSION.skyLocal}" defer></script>
<script>
  // Events that already happened are shown faded
  document.querySelectorAll('[data-end]').forEach(function (node) {
    if (new Date(node.dataset.end).getTime() + 86400000 < Date.now()) node.style.opacity = '0.5';
  });
</script>\n`
  });
}

(async function run() {
  let shower = await showerBlock(new Date());
  if (shower === null) {
    const file = path.join(ROOT, 'nebeto', 'index.html');
    const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const i = old.indexOf(CLOUD_START), j = old.indexOf(CLOUD_END);
    shower = i >= 0 && j > i ? old.slice(i, j + CLOUD_END.length) : '';
  }
  I18N.LANGS.forEach(lang => write(L(lang, '/nebeto/').slice(1), nebetoPage(lang, shower)));
  const home = path.join(ROOT, 'index.html');
  const html = fs.readFileSync(home, 'utf8');
  const updated = meteorLink(html, new Date());
  if (updated !== html) fs.writeFileSync(home, updated);
  console.log(`Wrote /nebeto/ in ${I18N.LANGS.length} languages (${EVENTS.meteors.length} meteor showers, ${EVENTS.eclipses.length} eclipse, ${EVENTS.supermoons.length} supermoons)${shower ? ', with the cloud block of the next meteor shower' : ''}.`);
  OmCache.report && OmCache.report('build-nebeto.js');
})();

if (process.argv.includes('--sitemap')) {
  const today = new Date().toISOString().slice(0, 10);
  const file = path.join(ROOT, 'sitemap.xml');
  let sitemap = fs.readFileSync(file, 'utf8');
  const nl = sitemap.includes('\r\n') ? '\r\n' : '\n';
  const missing = I18N.LANGS.map(lang => L(lang, '/nebeto/')).filter(url => !sitemap.includes(`https://weatherpulse.eu${url}<`));
  const entries = missing.map(url => ['  <url>', `    <loc>https://weatherpulse.eu${url}</loc>`, `    <lastmod>${today}</lastmod>`, '    <priority>0.7</priority>', '  </url>', ''].join(nl)).join(nl);
  fs.writeFileSync(file, sitemap.replace('</urlset>', entries + '</urlset>'));
  console.log(`Added ${missing.length} URLs to sitemap.xml.`);
}
