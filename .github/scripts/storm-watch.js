// Hourly check of NOAA's storm forecast (.github/workflows/storm-watch.yml), 15 Dec 2026 (owner).
// On the days of a storm the news sites publish within the hour and Google crawls them at once, while our storm
// pages were rewritten only by the two forecast runs (04:47 and 18:31): up to 14 hours behind. This script runs
// build-storms.js (NOAA only, no Open-Meteo) and compares the storm days (rounded Kp 5 or more) before and after:
//   - the 3-day forecast, the 27-day outlook and the measured days of the last 3 days.
// Nothing changed: it says so and the workflow throws the rewritten files away (no commit on quiet hours).
// Changed: it refreshes sitemap.xml (build-sitemap.js) and sets today's <lastmod> on the storm hub, the day pages and
// the month pages of the storm days (a new storm in the forecast is new content), and the workflow commits.
// A storm day that is new (in any of the three lists): it writes storm-watch-issue.md, which the workflow turns
// into a GitHub issue (an e-mail to the owner) with the addresses to submit in Search Console ("Request indexing").
// Writes changed=true|false and issue=true|false to $GITHUB_OUTPUT.
// Run from the repository root: node .github/scripts/storm-watch.js
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = process.cwd();
const DATA = path.join(__dirname, 'storms-data.json');
const SITEMAP = path.join(ROOT, 'sitemap.xml');
const ISSUE = path.join(ROOT, 'storm-watch-issue.md');
const SITE = 'https://weatherpulse.eu';
const MONTH_SLUG = ['yanuari', 'fevruari', 'mart', 'april', 'may', 'yuni', 'yuli', 'avgust', 'septemvri', 'oktomvri', 'noemvri', 'dekemvri'];
const MONTHS_BG = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];

const sofiaDay = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia' }).format(date);
const addDays = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const storm = kp => Math.round(Number(kp)) >= 5;
const monthUrl = iso => `/magnitni-buri/${MONTH_SLUG[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}/`;
const dayText = iso => `${Number(iso.slice(8, 10))} ${MONTHS_BG[Number(iso.slice(5, 7)) - 1]}`;

// The storm days the pages are built from
function signature(data, today) {
  return {
    forecast: (data.days || []).filter(d => storm(d.kp)).map(d => d.day).sort(),
    outlook: (data.outlook || []).filter(d => d.day >= today && storm(d.kp)).map(d => d.day).sort(),
    measured: Object.entries(data.history || {}).filter(([day, kp]) => day >= addDays(today, -3) && storm(kp)).map(([day]) => day).sort()
  };
}
const read = () => (fs.existsSync(DATA) ? JSON.parse(fs.readFileSync(DATA, 'utf8')) : {});
const output = (key, value) => process.env.GITHUB_OUTPUT && fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);

const today = sofiaDay();
const before = signature(read(), today);
execFileSync('node', [path.join(__dirname, 'build-storms.js')], { stdio: 'inherit' });
const after = signature(read(), today);

if (JSON.stringify(before) === JSON.stringify(after)) {
  console.log(`storm-watch: no change in the storm days (${JSON.stringify(after)}).`);
  output('changed', 'false');
  output('issue', 'false');
  process.exit(0);
}
console.log(`storm-watch: storm days ${JSON.stringify(before)} -> ${JSON.stringify(after)}`);

// The sitemap, then today's <lastmod> on the storm pages touched by the change
execFileSync('node', [path.join(__dirname, 'build-sitemap.js')], { stdio: 'inherit' });
const changedDays = [...new Set(Object.keys(after).flatMap(key =>
  [...after[key].filter(d => !before[key].includes(d)), ...before[key].filter(d => !after[key].includes(d))]))];
const months = [...new Set(changedDays.map(monthUrl))];
const hubOrDay = /\/(magnitni-buri|furtuni-magnetice|magnetische-stormen|tempetes-magnetiques|burze-magnetyczne)\/((dnes|utre|azi|maine|dzis|jutro)\/)?$/;
// the Polish month pages have their own words (/pl/burze-magnetyczne/grudzien-2026/)
const plMonths = months.map(month => require('./i18n.js').localUrl('pl', month));
let sitemap = fs.readFileSync(SITEMAP, 'utf8');
let touched = 0;
sitemap = sitemap.replace(/<loc>([^<]+)<\/loc>(\s*)<lastmod>[^<]*<\/lastmod>/g, (all, loc, space) => {
  const url = loc.replace(SITE, '');
  if (!hubOrDay.test(url) && !months.some(month => url.endsWith(month)) && !plMonths.includes(url)) return all;
  touched++;
  return `<loc>${loc}</loc>${space}<lastmod>${today}</lastmod>`;
});
fs.writeFileSync(SITEMAP, sitemap);
console.log(`storm-watch: <lastmod> ${today} on ${touched} storm pages.`);
output('changed', 'true');

// New storm days: the issue for the owner
const LABEL = { forecast: '3-дневната прогноза на NOAA', outlook: '27-дневната прогноза на NOAA (възможна буря)', measured: 'измерена' };
const fresh = Object.keys(after).flatMap(key => after[key].filter(d => !before[key].includes(d)).map(day => ({ key, day })));
if (!fresh.length) {
  output('issue', 'false');
  process.exit(0);
}
const first = fresh.find(item => item.key === 'measured') || fresh.find(item => item.key === 'forecast') || fresh[0];
const urls = [...new Set([
  ...fresh.map(item => monthUrl(item.day)),
  ...(fresh.some(item => item.day === today) ? ['/magnitni-buri/dnes/'] : []),
  ...(fresh.some(item => item.day === addDays(today, 1)) ? ['/magnitni-buri/utre/'] : []),
  '/magnitni-buri/',
  // the Polish month page (16 Dec 2026): last, the Bulgarian ones come first if the daily quota is short
  ...fresh.map(item => require('./i18n.js').localUrl('pl', monthUrl(item.day)))
])];
const title = `Магнитна буря на ${dayText(first.day)} (${LABEL[first.key]}) – заяви индексиране`;
fs.writeFileSync(ISSUE, `${title}\n` + [
  'Нови дни с магнитна буря (Kp 5 или повече):',
  '',
  ...fresh.map(item => `- ${dayText(item.day)} ${item.day.slice(0, 4)} – ${LABEL[item.key]}`),
  '',
  'Страниците вече са обновени. За да ги види Google по-бързо: Search Console → „Проверка на URL“ → поставяш адреса → „Заявяване на индексиране“. По един адрес, в този ред:',
  '',
  ...urls.map(url => `1. ${SITE}${url}`),
  '',
  'Ако Search Console каже, че квотата за деня е изчерпана, стига първият адрес.',
  '',
  '_Написано от storm-watch.yml (проверка на NOAA на всеки час)._'
].join('\n') + '\n');
console.log(`storm-watch: issue "${title}"`);
output('issue', 'true');
