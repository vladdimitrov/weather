// Two kinds of Bulgarian pages about a period, not a place (25 Dec 2026, owner, after Google Trends: "времето през
// <месец>" is searched about half as much as "магнитни бури", with a peak at the end of the month before, and "времето
// 10 дни" about as much; we had only pages of single cities):
//   /vremeto/10-dni/              the next 10 days in the big cities and the resorts, one table
//   /vremeto/yanuari/, …          a month: the forecast of the days it reaches, the usual weather (ERA5 2015–2024), the length of the day
// The address of a month has no year: a month that is over becomes the page of the next year.
// No request: the forecast is read from the 14-day pages that build-forecast.js has just written (the same median of
// three models, so the numbers cannot differ). Run after it by forecast-daily.yml. A day further than 14 days is never given.
//   node .github/scripts/build-period.js
const fs = require('fs');
const path = require('path');
const CITIES = require('./bg-cities.js');
const IN = require('./bg-in.js');
const Photos = require('./photos.js');
const { sunTimes } = require('./sun.js');
const HOLIDAYS = require('./holidays-BG.json');
const CLIMATE = require('./climate.json').cities;
const { page, write } = require('./build-pages.js');

const ROOT = process.cwd();
// the months that have a page: a trial with the first two, the next ones when the owner says so
const MONTHS_ON = [0, 1];
const MONTHS = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
const SLUGS = ['yanuari', 'fevruari', 'mart', 'april', 'may', 'yuni', 'yuli', 'avgust', 'septemvri', 'oktomvri', 'noemvri', 'dekemvri'];
const WEEKDAYS = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const BIG = ['sofia', 'plovdiv', 'varna', 'burgas', 'ruse', 'stara-zagora', 'pleven', 'veliko-tarnovo', 'blagoevgrad', 'vidin'];
const SKI = ['bansko', 'borovets', 'pamporovo'];
const REACH = 14; // days, today included

const place = slug => CITIES.find(city => city.slug === slug);
const iso = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
const days = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const deg = value => `${String(Math.round(value)).replace('-', '−').replace(/^−0$/, '0')}°`;
const todayParts = () => { const [y, m, d] = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Sofia' }).split('-').map(Number); return { y, m: m - 1, d }; };
const dateBg = day => { const [, m, d] = day.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
const clock = date => date.toLocaleTimeString('bg-BG', { timeZone: 'Europe/Sofia', hour: '2-digit', minute: '2-digit' }).replace(/\s*ч\.?$/, '');
const volatile = html => `<!-- volatile -->${html}<!-- /volatile -->`;
const link = (url, text) => `<a href="${url}" class="recent-place">${text}</a>`;

// The days of a 14-day page: [{ day, min, max, word, wet }]; wet as in build-forecast.js: at least 1 mm
function forecastOf(slug) {
  const file = path.join(ROOT, 'vremeto', slug, '14-dni/index.html');
  if (!fs.existsSync(file)) return [];
  const html = fs.readFileSync(file, 'utf8');
  return [...html.matchAll(/<a class="kp-day city-day" href="[^"]*date=(\d{4}-\d{2}-\d{2})"[\s\S]*?<\/a>/g)].map(([block, day]) => {
    const temps = (block.match(/city-day-temp">([^<]*)</) || [])[1] || '';
    const [min, max] = temps.split('/').map(t => (/\d/.test(t) ? Number(t.replace('−', '-').replace(/[^\d.-]/g, '')) : NaN));
    const mm = Number((block.match(/([\d.]+) mm/) || [])[1] || 0);
    return { day, min, max, word: ((block.match(/kp-day-status">([^<]*)</) || [])[1] || '').trim(), wet: mm >= 1 };
  }).filter(d => Number.isFinite(d.min) && Number.isFinite(d.max));
}
const shortWord = word => (/сняг|снег/i.test(word) ? 'сняг' : /бур|гръм/i.test(word) ? 'буря' : /дъжд|ръмеж|валеж/i.test(word) ? 'дъжд' : /мъгл/i.test(word) ? 'мъгла'
  : /ясно|слънч/i.test(word) ? 'ясно' : /променлив|разкъсан|частичн/i.test(word) ? 'слънце и облаци' : 'облачно');

const range = list => { const a = Math.round(Math.min(...list)), b = Math.round(Math.max(...list)); return a === b ? deg(a) : `<span style="white-space:nowrap">${deg(a)} … ${deg(b)}</span>`; };
const mean = list => list.reduce((sum, v) => sum + v, 0) / list.length;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const crumbs = list => `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `https://weatherpulse.eu${url}` })) })}</script>\n`;
const base = { lang: 'bg', multi: true, langs: ['bg'], premium: true };
const issued = t => `${t.d} ${MONTHS[t.m]} ${t.y} г.`;
const SOURCE = 'Медиана на моделите ECMWF, ICON и GFS (данни: Open-Meteo), същите числа като на страниците на градовете.';

// ---- /vremeto/10-dni/ ----
function tenDays(all, t) {
  const today = iso(t.y, t.m, t.d);
  const rows = all.map(({ slug, list }) => ({ slug, list: list.filter(d => d.day >= today).slice(0, 10) })).filter(r => r.list.length);
  const dates = rows.length ? rows[0].list.map(d => d.day) : [];
  let lead = 'Прогнозата се обновява всяка сутрин и вечер.';
  if (dates.length) {
    const big = rows.filter(r => BIG.includes(r.slug));
    const perDay = dates.map(day => { const list = big.map(r => r.list.find(d => d.day === day)).filter(Boolean); return { day, max: mean(list.map(d => d.max)), wet: list.filter(d => d.wet).length, n: list.length }; });
    const warm = perDay.reduce((a, b) => (b.max > a.max ? b : a)), cold = perDay.reduce((a, b) => (b.max < a.max ? b : a));
    const wet = perDay.filter(d => d.wet >= d.n / 2).map(d => dateBg(d.day));
    lead = `От ${dateBg(dates[0])} до ${dateBg(dates[dates.length - 1])}: най-топло в големите градове ще е на ${dateBg(warm.day)} (средно ${deg(warm.max)} през деня), най-хладно – на ${dateBg(cold.day)} (${deg(cold.max)}). ` +
      (wet.length ? `Валежи в поне половината от градовете се очакват на ${wet.length > 1 ? wet.slice(0, -1).join(', ') + ' и ' + wet[wet.length - 1] : wet[0]}.` : 'Няма ден с валежи в половината от градовете.');
  }
  const table = rows.length ? `<div class="table-scroll">
      <table class="kp-table" id="daysTable">
        <thead><tr><th>Град</th>${dates.map(day => `<th>${WEEKDAYS[new Date(day + 'T12:00:00Z').getUTCDay()]}, ${Number(day.slice(8))}.${day.slice(5, 7)}</th>`).join('')}</tr></thead>
        <tbody>
${rows.map(r => `          <tr><td><a href="/vremeto/${r.slug}/10-dni/">${place(r.slug).name}</a></td>${dates.map(day => { const d = r.list.find(x => x.day === day); return d ? `<td style="white-space:nowrap">${deg(d.min)} / ${deg(d.max)}<br><small>${shortWord(d.word)}</small></td>` : '<td>–</td>'; }).join('')}</tr>`).join('\n')}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Най-ниската и най-високата температура за деня. ${SOURCE} Прогноза от ${issued(t)}</p>` : '<p>Прогнозата се зарежда на страниците на градовете по-долу.</p>';
  const url = '/vremeto/10-dni/';
  write(url.slice(1), page({
    ...base, url,
    title: 'Времето за 10 дни в България – прогноза по градове',
    description: 'Времето за 10 дни в София, Пловдив, Варна, Бургас, Русе и още градове и курорти: температури и валежи ден по ден в една таблица. Прогноза по 3 модела, обновявана сутрин и вечер.',
    jsonLd: crumbs([['Weather Pulse', '/'], ['Времето', '/vremeto/'], ['Времето за 10 дни', url]]) + Photos.webPageJson('earth', url, 'Времето за 10 дни в България'),
    body: `    <p class="breadcrumbs"><a href="/vremeto/">Времето</a> › 10 дни</p>
    <h1>Времето за 10 дни в България</h1>
    <p class="storm-intro">${volatile(lead)}</p>
    <section class="info-card">
      <h2>Прогноза по градове, ден по ден</h2>
      ${volatile(table)}
    </section>
    <section class="info-card">
      <h2>Колко сигурна е прогнозата за 10 дни?</h2>
      <p>Първите 3–4 дни обикновено са надеждни. След петия ден трите модела често се разминават, затова гледайте посоката (по-топло или по-студено, сухо или с валежи), а не точния градус. На страницата на всеки град пише до кой ден моделите са единодушни.</p>
    </section>
    <section class="info-card">
      <h2>10 дни за всеки град</h2>
      <div class="city-links">
        ${CITIES.map(city => link(`/vremeto/${city.slug}/10-dni/`, city.name)).join('\n        ')}
      </div>
    </section>
    ${Photos.figure('earth')}
    <p class="city-actions">
      <a class="btn" href="/vremeto/utre/">Времето утре →</a>
${MONTHS_ON.map(m => `      <a class="btn" href="/vremeto/${SLUGS[m]}/">Времето през ${MONTHS[m]} →</a>`).join('\n')}
      <a class="btn" href="/vremeto/#10-dni">Всички градове за 10 и 14 дни →</a>
    </p>`
  }));
  return rows.length;
}

// ---- /vremeto/<month>/ ----
function monthPage(m, all, t) {
  const year = m < t.m ? t.y + 1 : t.y;
  const name = MONTHS[m], n = days(year, m);
  const first = iso(year, m, 1), last = iso(year, m, n), today = iso(t.y, t.m, t.d);
  const url = `/vremeto/${SLUGS[m]}/`;
  const c = slug => CLIMATE[slug].months[m];
  const winter = [11, 0, 1, 2].includes(m);
  const rows = all.map(({ slug, list }) => ({ slug, list: list.filter(d => d.day >= first && d.day <= last && d.day >= today) })).filter(r => r.list.length);
  let lead, forecast;
  if (rows.length) {
    const from = rows[0].list[0].day, to = rows[0].list[rows[0].list.length - 1].day;
    const span = from === to ? dateBg(from) : `${Number(from.slice(8))}–${dateBg(to)}`;
    const sofia = rows.find(r => r.slug === 'sofia');
    const compare = sofia && (() => { const v = mean(sofia.list.map(d => d.max)), usual = c('sofia').high, diff = v - usual;
      return ` в София дните ще са средно ${deg(v)}, ${Math.abs(diff) < 1.5 ? 'близо до обичайните' : diff > 0 ? 'по-топли от обичайните' : 'по-студени от обичайните'} ${deg(usual)} за ${name}.`; })();
    lead = `<strong>По прогнозата от ${issued(t)} за ${span}:</strong>${compare || ' таблицата е по-долу.'} ${to < last ? `За дните след ${dateBg(to)} още няма надеждна прогноза, по-долу е обичайното време за месеца.` : ''}`;
    forecast = `<h2>Прогноза за ${span} ${year} г.</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Град</th><th>През деня</th><th>През нощта</th><th>Дни с валеж</th></tr></thead>
        <tbody>
${rows.map(r => `          <tr><td><a href="/vremeto/${r.slug}/14-dni/">${place(r.slug).name}</a></td><td>${range(r.list.map(d => d.max))}</td><td>${range(r.list.map(d => d.min))}</td><td>${r.list.filter(d => d.wet).length} от ${r.list.length}</td></tr>`).join('\n')}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">${SOURCE} Ден с валеж е ден с поне 1 mm. Ден по ден – на страницата на града.</p>`;
  } else {
    const open = new Date(Date.parse(first) - (REACH - 1) * 86400000).toISOString().slice(0, 10);
    const soon = today < open;
    lead = `<strong>Прогнозата за първите дни на ${name} ${soon ? `ще се появи тук около ${dateBg(open)}` : 'се обновява'}.</strong> Дотогава: какво е обичайно за месеца.`;
    forecast = `<h2>Прогноза за ${name} ${year} г.</h2>
      <p>Прогнозата стига до ${REACH} дни напред${soon ? `, затова първите дни на ${name} ще са тук около ${dateBg(open)}` : ''}. Времето за следващите дни е на страницата <a href="/vremeto/10-dni/">Времето за 10 дни в България</a>.</p>`;
  }
  const climateRows = [...BIG, ...SKI].filter(slug => CLIMATE[slug]).map(slug => { const v = c(slug); return `          <tr><td><a href="/vremeto/${slug}/">${place(slug).name}</a></td><td>${deg(v.high)}</td><td>${deg(v.low)}</td><td>${v.precip} mm</td><td>${v.rainDays}</td></tr>`; }).join('\n');
  const bigCities = BIG.filter(slug => CLIMATE[slug]);
  const warmest = bigCities.reduce((a, b) => (c(b).high > c(a).high ? b : a)), coldest = bigCities.reduce((a, b) => (c(b).low < c(a).low ? b : a));
  const { lat, lon } = place('sofia');
  const sun = d => { const s = sunTimes(year, m, d, lat, lon); const min = Math.round((s.sunset - s.sunrise) / 60000); return { rise: clock(s.sunrise), set: clock(s.sunset), min, text: `${Math.floor(min / 60)} ч ${String(min % 60).padStart(2, '0')} мин` }; };
  const s1 = sun(1), s2 = sun(n), change = Math.abs(s2.min - s1.min);
  const off = (HOLIDAYS[String(year)] || []).filter(h => h.date >= first && h.date <= last);
  const offText = off.length ? `Официален празник: ${[...new Set(off.map(h => `${dateBg(h.date)} – ${h.localName.replace(/o/g, 'о')}`))].join('; ')}. ` : `През ${name} ${year} г. няма официални празници. `;
  const S = c('sofia');
  const monthsLink = MONTHS_ON.filter(x => x !== m).map(x => `      <a class="btn" href="/vremeto/${SLUGS[x]}/">Времето през ${MONTHS[x]} →</a>`).join('\n');
  // the storm and Moon pages of the month exist for this year and the next
  const other = [[`/magnitni-buri/${SLUGS[m]}-${year}/`, `Магнитни бури през ${name} ${year}`], [`/luna/${year}/${SLUGS[m]}/`, `Пълнолуние и лунен календар – ${name} ${year}`]]
    .filter(([href]) => fs.existsSync(path.join(ROOT, href, 'index.html')));
  write(url.slice(1), page({
    ...base, url,
    title: `Времето през ${name} ${year} – прогноза, температури и валежи`,
    description: `Какво време да очакваме през ${name} ${year} г.: прогноза за най-близките дни и обичайното за месеца. София ${deg(S.high)} през деня и ${deg(S.low)} през нощта, ${S.rainDays} дни с валежи; още ${bigCities.length - 1} града${winter ? ' и ски курортите' : ' и планината'}.`,
    jsonLd: crumbs([['Weather Pulse', '/'], ['Времето', '/vremeto/'], [`Времето през ${name}`, url]]) + (winter ? Photos.webPageJson('winter', url, `Времето през ${name} ${year}`) : ''),
    body: `    <p class="breadcrumbs"><a href="/vremeto/">Времето</a> › ${name}</p>
    <h1>Времето през ${name} ${year} в България</h1>
    <p class="storm-intro">${volatile(lead)}</p>
    <section class="info-card">
      ${volatile(forecast)}
    </section>
    <section class="info-card">
      <h2>Какво е обичайно за ${name}</h2>
      <p>През ${name} в София е средно ${deg(S.high)} през деня и ${deg(S.low)} през нощта, с ${plural(S.rainDays, 'ден', 'дни')} с валежи. От големите градове най-топло през деня е ${IN(place(warmest).name)} (${deg(c(warmest).high)}), а най-студени са нощите ${IN(place(coldest).name)} (${deg(c(coldest).low)}).</p>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Град</th><th>През деня</th><th>През нощта</th><th>Валежи</th><th>Дни с валежи</th></tr></thead>
        <tbody>
${climateRows}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Средно за 2015–2024 г. по данни на Open-Meteo (ERA5). Дни с валежи са дните с поне 1 mm.</p>
    </section>
    <section class="info-card">
      <h2>Дневна светлина и празници</h2>
      <p>В София на 1 ${name} слънцето изгрява в ${s1.rise} ч. и залязва в ${s1.set} ч. (денят е ${s1.text}), а на ${n} ${name} – в ${s2.rise} ч. и ${s2.set} ч. (${s2.text}). За месеца денят ${s2.min >= s1.min ? 'нараства' : 'намалява'} с ${change >= 60 ? `${Math.floor(change / 60)} ч ${String(change % 60).padStart(2, '0')} мин` : `${change} мин`}.</p>
      <p>${offText}<a href="/praznici/">Почивни дни и дълги уикенди →</a></p>
    </section>
    <section class="info-card">
      <h2>Може ли да се предвиди времето за целия ${name}?</h2>
      <p>Не ден по ден. Моделите дават надеждна прогноза за около седмица, а до ${REACH} дни – само посоката. Затова тук показваме прогноза само за дните, до които тя стига, и средните стойности за останалите. Числата се обновяват сутрин и вечер.</p>
    </section>
${winter ? '    ' + Photos.figure('winter') + '\n' : ''}    <section class="info-card">
      <h2>Още за ${name}</h2>
      <div class="city-links">
        ${[...other, ...(winter ? [['/vremeto/snyag-kurorti/', 'Сняг по курортите'], ['/kurorti/', 'Ски курорти']] : [['/kurorti/', 'Курорти']])].map(([href, text]) => link(href, text)).join('\n        ')}
      </div>
    </section>
    <p class="city-actions">
      <a class="btn" href="/vremeto/10-dni/">Времето за 10 дни →</a>
      <a class="btn" href="/vremeto/utre/">Времето утре →</a>
${monthsLink}
    </p>`
  }));
  return rows.length;
}

const t = todayParts();
const all = [...BIG, ...SKI].map(slug => ({ slug, list: forecastOf(slug) }));
const ten = tenDays(all, t);
const months = MONTHS_ON.map(m => `${SLUGS[m]} (${monthPage(m, all, t)} places with a forecast)`);
console.log(`Wrote /vremeto/10-dni/ (${ten} places) and the months ${months.join(', ')}.`);
