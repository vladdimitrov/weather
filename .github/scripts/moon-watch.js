// Before every full moon (15 Dec 2026, owner): the searches "пълнолуние <month> <year>" grow in the days before it and
// news sites publish their articles then, while Google may still hold a copy of our pages from days ago. When the next
// full moon is at most WINDOW days ahead, this script (run by forecast-daily.yml after build-sitemap.js):
//   - sets today's <lastmod> on /luna/pylnolunie/ and the month page of that full moon (Bulgarian and German), once per
//     full moon (only when their <lastmod> is older than the start of the window). Their content has changed by then:
//     the cloud block "Ще се вижда ли пълнолунието?" appears 10 days before;
//   - writes moon-watch-issue.md, which the workflow turns into a GitHub issue (an e-mail to the owner) with the
//     addresses to submit in Search Console ("Request indexing"); the same title is never opened twice.
// The change of month (15 Dec 2026, owner): in the last 5 days of a month it also writes month-switch-issue.md with the
// pages of the next month (storms bg/en/de, Moon calendar bg/de), whose searches start with the month.
// Writes issue=true|false and switch=true|false to $GITHUB_OUTPUT.
// Run from the repository root: node .github/scripts/moon-watch.js
const fs = require('fs');
const path = require('path');
const Moon = require('../../js/moon.js');

const ROOT = process.cwd();
const SITEMAP = path.join(ROOT, 'sitemap.xml');
const ISSUE = path.join(ROOT, 'moon-watch-issue.md');
const SWITCH_ISSUE = path.join(ROOT, 'month-switch-issue.md');
const STORM_SLUGS = ['yanuari', 'fevruari', 'mart', 'april', 'may', 'yuni', 'yuli', 'avgust', 'septemvri', 'oktomvri', 'noemvri', 'dekemvri'];
const SITE = 'https://weatherpulse.eu';
const WINDOW = 5; // days before the full moon
const SLUGS = ['yanuari', 'fevruari', 'mart', 'april', 'may', 'yuni', 'yuli', 'avgust', 'septemvri', 'oktomvri', 'noemvri', 'dekemvri'];
const MONTHS_BG = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];

const sofiaDay = date => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia' }).format(date);
const sofiaClock = date => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sofia', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
const addDays = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
const output = (key, value) => process.env.GITHUB_OUTPUT && fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);

const now = new Date(process.env.MOON_WATCH_NOW || Date.now());
const today = sofiaDay(now);
// The next month's pages, in the last 5 days of the month (the same title is never opened twice)
const nextDay = addDays(today.slice(0, 7) + '-28', 5);
if (addDays(today, 5).slice(0, 7) !== today.slice(0, 7)) {
  const y = nextDay.slice(0, 4), m = Number(nextDay.slice(5, 7)) - 1;
  const storm = `/magnitni-buri/${STORM_SLUGS[m]}-${y}/`, moon = `/luna/${y}/${SLUGS[m]}/`;
  const title = `Нов месец: ${MONTHS_BG[m]} ${y} – заяви индексиране`;
  fs.writeFileSync(SWITCH_ISSUE, `${title}\n` + [
    `От 1 ${MONTHS_BG[m]} хората търсят „магнитни бури ${MONTHS_BG[m]} ${y}“ и „пълнолуние ${MONTHS_BG[m]} ${y}“. Страниците вече съществуват и страниците на този месец водят към тях.`,
    '',
    'За да ги покаже Google по-рано: Search Console → „Проверка на URL“ → поставяш адреса → „Заявяване на индексиране“. По един адрес, в този ред:',
    '',
    // (Polish storm pages since 16 Dec 2026: /pl/burze-magnetyczne/styczen-2027/)
    ...[storm, moon, `/en${storm}`, `/de${storm}`, `/de${moon}`, require('./i18n.js').localUrl('pl', storm)].map(url => `1. ${SITE}${url}`),
    '',
    'Ако Search Console каже, че квотата за деня е изчерпана, стигат първите два.',
    '',
    '_Написано от moon-watch.js (ежедневната прогноза)._'
  ].join('\n') + '\n');
  console.log(`moon-watch: issue "${title}"`);
  output('switch', 'true');
} else {
  output('switch', 'false');
}

const full = Moon.phaseEvents(new Date(now.getTime() - 86400000), new Date(now.getTime() + 40 * 86400000))
  .find(event => event.type === 2 && sofiaDay(new Date(event.time)) >= today);
const fullDay = full && sofiaDay(new Date(full.time));
const ahead = full ? daysBetween(today, fullDay) : Infinity;
if (!full || ahead > WINDOW) {
  console.log(`moon-watch: next full moon ${fullDay || '?'}, ${ahead} days ahead: nothing to do.`);
  output('issue', 'false');
  process.exit(0);
}

const month = `/luna/${fullDay.slice(0, 4)}/${SLUGS[Number(fullDay.slice(5, 7)) - 1]}/`;
// the indexed calendars in other languages (German since 14 Dec, French, Spanish, Italian, Dutch since 17 Dec 2026)
// get the same <lastmod>; the issue below still lists only the first addresses (the daily quota of Search Console)
const I18N = require('./i18n.js');
const urls = ['/luna/pylnolunie/', month, ...['en', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'ro', 'cs', 'el'].flatMap(lang => [I18N.localUrl(lang, '/luna/pylnolunie/'), I18N.localUrl(lang, month)]),
  // the page of this full moon (indexed since 25 Dec 2026; where the date differs, English, it is not in the sitemap)
  ...['en', 'de', 'fr', 'es', 'it', 'nl'].map(lang => I18N.localUrl(lang, `/luna/pylnolunie/${fullDay}/`))];
const start = addDays(fullDay, -WINDOW);
let sitemap = fs.readFileSync(SITEMAP, 'utf8');
let touched = 0;
sitemap = sitemap.replace(/<loc>([^<]+)<\/loc>(\s*)<lastmod>([^<]*)<\/lastmod>/g, (all, loc, space, lastmod) => {
  if (!urls.includes(loc.replace(SITE, '')) || lastmod >= start) return all;
  touched++;
  return `<loc>${loc}</loc>${space}<lastmod>${today}</lastmod>`;
});
fs.writeFileSync(SITEMAP, sitemap);
console.log(`moon-watch: full moon on ${fullDay} (${ahead} days ahead), <lastmod> ${today} on ${touched} pages.`);

const when = `${Number(fullDay.slice(8, 10))} ${MONTHS_BG[Number(fullDay.slice(5, 7)) - 1]}`;
const title = `Пълнолуние на ${when} ${fullDay.slice(0, 4)} – заяви индексиране`;
fs.writeFileSync(ISSUE, `${title}\n` + [
  `Пълнолунието е на ${when} в ${sofiaClock(new Date(full.time))} ч. (след ${ahead} ${ahead === 1 ? 'ден' : 'дни'}). Търсенията „пълнолуние ${MONTHS_BG[Number(fullDay.slice(5, 7)) - 1]} ${fullDay.slice(0, 4)}“ растат в дните преди него.`,
  '',
  'За да види Google по-бързо днешните страници: Search Console → „Проверка на URL“ → поставяш адреса → „Заявяване на индексиране“. По един адрес, в този ред:',
  '',
  // the Dutch page of this full moon third: 77 clicks for 24 Dec 2026, the most of all translated pages
  ...[month, '/luna/pylnolunie/', I18N.localUrl('nl', `/luna/pylnolunie/${fullDay}/`), I18N.localUrl('it', `/luna/pylnolunie/${fullDay}/`), `/de${month}`].map(url => `1. ${SITE}${url}`),
  '',
  'Ако Search Console каже, че квотата за деня е изчерпана, стигат първите два.',
  '',
  '_Написано от moon-watch.js (ежедневната прогноза)._'
].join('\n') + '\n');
console.log(`moon-watch: issue "${title}"`);
output('issue', 'true');
