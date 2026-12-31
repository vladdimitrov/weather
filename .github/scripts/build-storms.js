// Writes NOAA's 3-day forecast of magnetic storms into the HTML of /magnitni-buri/ and its
// translations, so the page says what is expected today, tomorrow and the day after before
// (and without) JavaScript, and search engines see fresh numbers every day. In the browser
// /js/storm-page.js replaces it with the live forecast as before.
// Run every morning by .github/workflows/forecast-daily.yml:
//   node .github/scripts/build-storms.js
//
// The table goes between two comment marks inside #stormForecast. build-main.js keeps it
// when it rewrites the translations. If NOAA does not answer, nothing is written and the
// pages keep the forecast of the day before (its date is in the table).
// The forecast, Kp every 3 hours, the highest Kp of the past days and NOAA's 27-day outlook are
// kept in storms-data.json, from which build-storm-pages.js writes /magnitni-buri/dnes/, /utre/
// and the month pages (/magnitni-buri/noemvri-2026/); this script runs it at the end.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Photos = require('./photos.js');
const Aurora = require('./aurora-head.js');
const I18N = require('./i18n.js');

const ROOT = process.cwd();
const URL = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json';
const OUTLOOK = 'https://services.swpc.noaa.gov/text/27-day-outlook.txt';
const DATA_FILE = path.join(__dirname, 'storms-data.json');
const StormPages = require('./build-storm-pages.js');
const { kpDays } = require('./kp-days.js');
const KpAnswer = require('./kp-answer.js');
const KpCurrent = require('../../js/kp-current.js');
const START = '<!-- kp-forecast:start -->';
const END = '<!-- kp-forecast:end -->';
const EMPTY = '<div class="kp-forecast" id="stormForecast" hidden></div>';

// Words that are not on the page yet
const TEXT = {
  day: { bg: 'Ден', en: 'Day', de: 'Tag', it: 'Giorno', es: 'Día', fr: 'Jour', nl: 'Dag', ro: 'Ziua', pl: 'Dzień' },
  highest: { bg: 'Най-висок Kp', en: 'Highest Kp', de: 'Höchster Kp', it: 'Kp massimo', es: 'Kp máximo', fr: 'Kp maximal', nl: 'Hoogste Kp', ro: 'Kp maxim', pl: 'Najwyższy Kp' },
  peak: { bg: 'Пик (българско време)', en: 'Peak (Sofia time)', de: 'Spitze (MEZ)', it: 'Picco (ora di Sofia)', es: 'Pico (hora de Sofía)', fr: 'Pic (heure de Sofia)', nl: 'Piek (tijd Sofia)', ro: 'Vârf (ora Sofiei, ca în România)', pl: 'Szczyt (czas polski)' },
  issued: {
    bg: 'Прогноза на NOAA от', en: 'NOAA forecast of', de: 'NOAA-Vorhersage vom', it: 'Previsione NOAA del', es: 'Pronóstico de la NOAA del',
    fr: 'Prévision de la NOAA du', nl: 'NOAA-verwachting van', ro: 'Prognoza NOAA din', pl: 'Prognoza NOAA z'
  }
};

const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const esc = I18N.esc;

// The texts of the page script: level names, "3-day forecast", "Level"
function declaration(source, name) {
  const match = source.match(new RegExp(`^([ \\t]*)const ${name} = \\{[\\s\\S]*?^\\1\\};`, 'm'));
  if (!match) throw new Error(`js/storm-page.js: "const ${name} = {" not found`);
  return match[0];
}
const script = read(path.join(ROOT, 'js/storm-page.js'));
const { PAGE, T } = vm.runInNewContext(`${declaration(script, 'PAGE')}\n${declaration(script, 'T')}\n({ PAGE, T })`);
const word = (group, key, lang) => {
  const text = group[key] && (group[key][lang] || (lang === 'bg' ? null : group[key].en));
  if (!text) throw new Error(`no "${key}" text in ${lang}`);
  return text;
};
// as statusText() in js/storm-page.js
// Kp comes in thirds (4.67 = "5-"): the level of the rounded value, as NOAA and build-storm-pages.js
const levelKey = kp => (kp = Math.round(kp), kp >= 9 ? 'extreme' : kp >= 8 ? 'severe' : kp >= 7 ? 'strong' : kp >= 6 ? 'moderate' : kp >= 5 ? 'minor' : kp >= 4 ? 'active' : 'calm');

async function forecast() {
  const response = await fetch(URL);
  if (!response.ok) throw new Error(`NOAA answered ${response.status}`);
  return kpDays(await response.json());
}

// The last measured Kp (NOAA's 1-minute list) for the first block of the Bulgarian page
async function lastKp() {
  const response = await fetch(KpCurrent.URL);
  if (!response.ok) throw new Error(`NOAA 1-minute Kp answered ${response.status}`);
  const { kp, time } = KpCurrent.parseLatest(await response.json());
  return { kp, time: time.toISOString() };
}

// NOAA's 27-day outlook: one line a day, "2026 Nov 12     145          12          4"
// (10.7 cm radio flux, planetary A index, largest Kp). Optional: the pages do without it.
async function outlook() {
  const response = await fetch(OUTLOOK);
  if (!response.ok) throw new Error(`NOAA 27-day outlook answered ${response.status}`);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const days = [];
  for (const line of (await response.text()).split('\n')) {
    const match = line.match(/^(\d{4})\s+([A-Z][a-z]{2})\s+(\d{1,2})\s+(\d+)\s+(\d+)\s+(\d+)\s*$/);
    if (!match || !MONTHS.includes(match[2])) continue;
    days.push({ day: `${match[1]}-${String(MONTHS.indexOf(match[2]) + 1).padStart(2, '0')}-${match[3].padStart(2, '0')}`, ap: Number(match[5]), kp: Number(match[6]) });
  }
  if (days.length < 20) throw new Error(`NOAA 27-day outlook: ${days.length} days found`);
  return days;
}

function table(lang, days, today, longRange) {
  const locale = I18N.LOCALE[lang];
  const date = (iso, options) => new Date(iso + 'T12:00:00Z').toLocaleDateString(locale, { timeZone: 'UTC', ...options });
  // the 3-hour interval of the highest Kp of the day (Sofia time), the first one when several are equal
  const peakOf = slots => (slots && slots.length ? slots.reduce((best, slot) => (slot[2] > best[2] ? slot : best), slots[0]) : null);
  const { kpColor: color, kpCell } = require('./kp-colors.js');
  // the German and Polish pages give the days and hours in Central European time (like /de/magnitni-buri/dnes/)
  const rows = StormPages.daysIn({ days }, lang).map(({ day, kp, slots }) => {
    const top = peakOf(slots);
    return `            <tr><td>${esc(date(day, { weekday: 'long', day: 'numeric', month: 'long' }))}</td><td style="white-space:nowrap">${kpCell(kp, (Math.round(kp * 10) / 10).toFixed(1))}</td><td><span style="color:${color(kp)}">●</span> ${esc(word(T, levelKey(kp), lang))}</td><td>${top ? `${top[0]}–${top[1]}` : '–'}</td></tr>`;
  }).join('\n');
  const level = lang === 'bg' ? 'Ниво' : word(PAGE, 'thLevel', lang);
  // Deeper than the page's own lines, between the marks build-main.js looks for
  return `${START}
      <h3>${esc(word(T, 'forecastTitle', lang))}</h3>
      <div style="overflow-x:auto"><table class="kp-table">
        <thead><tr><th>${TEXT.day[lang]}</th><th>${TEXT.highest[lang]}</th><th>${esc(level)}</th><th>${esc(TEXT.peak[lang])}</th></tr></thead>
        <tbody>
${rows}
        </tbody>
      </table></div>
      <p class="storm-updated">${TEXT.issued[lang]} ${esc(date(today, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>${lang === 'bg' ? `${nextDays(days, longRange)}
      <p class="city-actions"><a class="btn" href="/magnitni-buri/dnes/">Магнитни бури днес по часове →</a> <a class="btn" href="/magnitni-buri/utre/">Утре →</a> <a class="btn" href="/magnitni-buri/tazi-sedmitsa/">Тази седмица →</a> <a class="btn" href="${StormPages.monthUrl(today)}">През ${StormPages.monthTitle(today)} →</a> <a class="btn" href="/magnitni-buri/kp-indeks/">Какво е Kp индекс →</a></p>
      <p class="storm-updated">${days.some(d => Math.round(d.kp) >= 5) ? 'Буря и възможни сияния: ' : ''}Облачно ли ще е тази нощ? <a href="/weather/">Почасова прогноза за вашия град →</a></p>` : lang === 'en' ? `
      <p class="city-actions"><a class="btn" href="/en/magnitni-buri/dnes/">Today by the hour →</a> <a class="btn" href="/en/magnitni-buri/utre/">Tomorrow →</a> <a class="btn" href="/en${StormPages.monthUrl(today)}">In ${StormPages.monthTitleEn(today)} →</a></p>` : lang === 'de' ? `
      <p class="city-actions"><a class="btn" href="/de/magnitni-buri/dnes/">Heute nach Stunden →</a> <a class="btn" href="/de/magnitni-buri/utre/">Morgen →</a> <a class="btn" href="/de${StormPages.monthUrl(today)}">Im ${StormPages.monthTitleIn('de', today)} →</a></p>` : lang === 'ro' ? `
      <p class="city-actions"><a class="btn" href="/ro/furtuni-magnetice/azi/">Azi pe ore →</a> <a class="btn" href="/ro/furtuni-magnetice/maine/">Mâine →</a></p>` : lang === 'pl' ? `
      <p class="city-actions"><a class="btn" href="/pl/burze-magnetyczne/dzis/">Dziś godzina po godzinie →</a> <a class="btn" href="/pl/burze-magnetyczne/jutro/">Jutro →</a> <a class="btn" href="${I18N.localUrl('pl', StormPages.monthUrl(today))}">${StormPages.monthTitleIn('pl', today).replace(/^./, c => c.toUpperCase())} →</a></p>` : ''}
    ${END}`;
}

// "Магнитни бури през следващите дни" (18 Dec 2026, owner): the general query "магнитни бури" (~400 impressions a week)
// showed the month page at ~19, not this page, and the sites above us lead with the days ("опасни дни", "по дни"),
// while our 27-day outlook (#stormOutlook) came only in the browser. So the Bulgarian hub has, under the 3-day table,
// the days after it from NOAA's 27-day outlook (storms-data.json, at most NEXT_DAYS rows), a sentence with the possible
// storms (Kp 5+) and the active days (Kp 4), and that the outlook is only a rough guide. Inside the kp-forecast marks,
// which build-sitemap.js leaves out (a new outlook is not new content). No outlook: no block.
const NEXT_DAYS = 14;
const lowerBg = text => text.charAt(0).toLocaleLowerCase('bg-BG') + text.slice(1);
function nextDays(days, longRange) {
  const last = days[days.length - 1].day;
  const rows = (longRange || []).filter(d => d.day > last).slice(0, NEXT_DAYS);
  if (!rows.length) return '';
  const { kpColor: color, kpCell } = require('./kp-colors.js');
  const date = (iso, options) => new Date(iso + 'T12:00:00Z').toLocaleDateString('bg-BG', { timeZone: 'UTC', ...options });
  const list = items => {
    const names = items.map(d => date(d.day, { day: 'numeric', month: 'long' }));
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} и ${names[names.length - 1]}` : names[0];
  };
  const storms = rows.filter(d => Math.round(d.kp) >= 5);
  const active = rows.filter(d => Math.round(d.kp) === 4);
  const span = `до ${date(rows[rows.length - 1].day, { day: 'numeric', month: 'long' })}`;
  const sentence = storms.length || active.length
    ? 'се очаква ' + [storms.length && `възможна магнитна буря (Kp 5 или повече) на ${list(storms)}`, active.length && `повишена активност (Kp 4) на ${list(active)}`].filter(Boolean).join('; ') + `. Останалите дни ${span} – спокойно.`
    : `не се очакват дни с магнитна буря ${span} – всички са спокойни (Kp под 4).`;
  const tableRows = rows.map(d => `            <tr${Math.round(d.kp) >= 5 ? ' class="weekend"' : ''}><td>${esc(date(d.day, { weekday: 'short', day: 'numeric', month: 'long' }))}</td><td style="white-space:nowrap">${kpCell(d.kp, String(d.kp))}</td><td><span style="color:${color(d.kp)}">●</span> ${esc(Math.round(d.kp) >= 5 ? `Възможна ${lowerBg(word(T, levelKey(d.kp), 'bg'))}` : word(T, levelKey(d.kp), 'bg'))}</td></tr>`).join('\n');
  // .storm-next: js/storm-page.js keeps this block when it replaces the 3-day table with the live chart
  return `
      <div class="storm-next">
      <h3 id="sledvashti-dni">Магнитни бури през следващите дни</h3>
      <p>По 27-дневната прогноза на NOAA ${esc(sentence)}</p>
      <div style="overflow-x:auto"><table class="kp-table">
        <thead><tr><th>Ден</th><th>Kp (до)</th><th>Ниво</th></tr></thead>
        <tbody>
${tableRows}
        </tbody>
      </table></div>
      <p class="storm-updated">Дългосрочната прогноза е ориентировъчна: NOAA я обновява веднъж седмично, а бурите обикновено се потвърждават или отпадат 1–3 дни преди деня – тогава ги показва прогнозата за 3 дни по-горе.</p>
      </div>`;
}

// The title and description of the Bulgarian /magnitni-buri/ carry the Kp of today (Nov 2026: 1 278 impressions
// a week at position 9, the queries "магнитни бури сега" and "... в реално време"), like /dnes/ and /utre/.
// Dec 2026: "магнитни бури в момента" in the title, and the first sentence answers "има ли магнитни бури в момента"
// (the page was at position 9–14 for the general queries, the month page at 3–4).
// Between <!-- volatile --> marks (the lastmod does not move every day); build-main.js takes the marks
// out when it makes the translations from this page.
function hubHead(html, days, now, month) {
  // No number of the day in the title and the description (9 Dec 2026, owner): Google crawls this page about every
  // 1-2 weeks and showed "днес Kp до 2.0" of 30 Nov on 9 Dec. The numbers stay in the page, the day pages
  // (/dnes/, /utre/: their date in the title says which day) and the month pages.
  // 27 Dec 2026 (owner, Search Console): the new title; the block "Има ли магнитна буря в момента?" is first on the page
  const title = 'Магнитни бури в момента – Kp индекс и прогноза за днес';
  const description = 'Има ли магнитни бури в момента? Kp индекс на живо, прогноза на NOAA за днес, утре и 3 дни, слънчев вятър и слънчеви изригвания. Известие при буря.';
  const set = (pattern, tag, what) => {
    const marked = new RegExp(`(?:<!-- volatile -->)?${pattern.source}(?:<!-- /volatile -->)?`);
    if (!marked.test(html)) throw new Error(`magnitni-buri/index.html: ${what} not found`);
    html = html.replace(marked, () => `<!-- volatile -->${tag}<!-- /volatile -->`);
  };
  set(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`, 'title');
  set(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`, 'description');
  set(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`, 'og:title');
  set(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`, 'og:description');
  // the numbers of the day are in the block above (kp-answer.js), inside data-nosnippet: Google keeps its copy for days
  if (!KpAnswer.MARKS.test(html)) throw new Error('magnitni-buri/index.html: the kp-now block was not found');
  html = html.replace(KpAnswer.MARKS, () => KpAnswer.block(days, now, month));
  const intro = esc('Буря има при Kp 5 и повече. Текущият Kp индекс се обновява всяка минута, а прогнозата за 3 дни е по-долу.');
  const introTag = /(<p class="storm-intro" data-i18n="intro">)(?:<!-- volatile -->)?[\s\S]*?(?:<!-- \/volatile -->)?(<\/p>)/;
  if (!introTag.test(html)) throw new Error('magnitni-buri/index.html: the intro was not found');
  html = html.replace(introTag, (m, open, close) => `${open}<!-- volatile -->${intro}<!-- /volatile -->${close}`);
  // the next full moon, under the panel of today (build-main.js leaves the block out of the translations)
  const moonTag = /\n *<!-- full-moon:start -->[\s\S]*?<!-- full-moon:end -->/;
  const panelEnd = '<!-- today-panel:end -->';
  if (!html.includes(panelEnd)) throw new Error('magnitni-buri/index.html: the end of the panel of today was not found');
  html = html.replace(moonTag, '').replace(panelEnd, () => `${panelEnd}\n    <!-- full-moon:start -->${StormPages.fullMoonLine(days[0].day)}\n    <!-- full-moon:end -->`);
  // the date of the data, as on the month pages (between volatile marks: the sitemap does not count it)
  const page = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, url: 'https://weatherpulse.eu/magnitni-buri/', inLanguage: 'bg', dateModified: now && now.time > days[0].day ? now.time : days[0].day, primaryImageOfPage: Photos.imageObject('aurora') };
  const dated = `<!-- storm-date:start --><!-- volatile --><script type="application/ld+json">${JSON.stringify(page)}</script><!-- /volatile --><!-- storm-date:end -->`;
  const datedTag = /<!-- storm-date:start -->[\s\S]*?<!-- storm-date:end -->/;
  html = datedTag.test(html) ? html.replace(datedTag, () => dated) : html.replace('</head>', () => `  ${dated}\n</head>`);
  return html;
}

(async function main() {
  const { days, past } = await forecast();
  const today = days[0].day;
  // NOAA's 27-day outlook (optional): the one of the day before when NOAA does not answer
  const saved = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) : {};
  let longRange = saved.outlook || null;
  try { longRange = await outlook(); } catch (error) { console.warn(error.message); }
  let now = saved.now || null;
  try { now = await lastKp(); } catch (error) { console.warn(error.message); }
  // the month page to show on the hub: this month, in its last 5 days the next one
  const monthDay = `${StormPages.comingMonth({ issued: today, days, outlook: longRange }) || today.slice(0, 7)}-01`;
  const monthLink = { url: StormPages.monthUrl(monthDay), title: StormPages.monthTitle(monthDay) };
  const urls = [];
  I18N.langsFor('/magnitni-buri/').forEach(lang => {
    const url = I18N.localUrl(lang, '/magnitni-buri/');
    const file = path.join(ROOT, url, 'index.html');
    let html = read(file);
    const block = `<div class="kp-forecast" id="stormForecast">${table(lang, days, today, longRange)}</div>`;
    const marked = new RegExp(`<div class="kp-forecast" id="stormForecast">${START}[\\s\\S]*?${END}</div>`);
    if (marked.test(html)) html = html.replace(marked, () => block);
    else if (html.includes(EMPTY)) html = html.replace(EMPTY, () => block);
    else throw new Error(`${url}index.html: the #stormForecast block was not found`);
    if (lang === 'bg') html = hubHead(html, days, now, monthLink);
    // de, nl, en: the aurora question while a strong storm is forecast (aurora-head.js)
    const ogTitle = word(PAGE, 'title', lang === 'bg' ? 'en' : lang).replace(/ \| Weather Pulse$/, '');
    html = Aurora.hub(html, lang, StormPages.auroraDays(lang, days), { title: I18N.withBrand(ogTitle), ogTitle, description: word(PAGE, 'description', lang === 'bg' ? 'en' : lang) });
    fs.writeFileSync(file, html);
    urls.push(url);
  });

  console.log(`Storm forecast of ${today} (${days.map(d => d.kp).join(', ')}) written to ${urls.length} pages.`);

  // The data of the Bulgarian storm pages: keep the past days (about 13 months)
  const history = { ...(saved.history || {}), ...Object.fromEntries([...past].map(([day, kp]) => [day, Math.round(kp * 100) / 100])) };
  const oldest = new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10);
  Object.keys(history).forEach(day => { if (day < oldest) delete history[day]; });
  const data = { issued: today, now, days, outlook: longRange && longRange.filter(d => d.day >= today), history };
  // when these numbers last changed ("Обновено" on the month page): a run that finds the same numbers keeps the time
  const same = ['days', 'outlook', 'history'].every(key => JSON.stringify(data[key]) === JSON.stringify(saved[key]));
  data.updated = same && saved.updated ? saved.updated : new Date().toISOString();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 1) + '\n');
  const { months } = StormPages.build();
  console.log(`Wrote /magnitni-buri/dnes/, /utre/ and ${months.length} month page(s).`);
  // The sitemap: build-sitemap.js (the workflow runs it next)
})().catch(error => {
  console.error('build-storms.js: ' + error.message);
  process.exit(1);
});
