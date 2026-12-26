// Writes sitemap.xml from the pages that exist, with a <lastmod> that changes only when the
// content of a page really changes (search engines stop trusting a date that changes every day).
//
//   node .github/scripts/build-sitemap.js           update sitemap.xml
//   node .github/scripts/build-sitemap.js --seed    only remember the content of every page as it is now
//
// A page is listed when it has a canonical address that is its own address, is not a redirect
// (meta refresh) and is not marked noindex. Its content is remembered as a hash in
// sitemap-hashes.json; when the hash changes, <lastmod> becomes today, otherwise it stays.
// Parts that change every day without being new content are left out of the hash (and the ?v=N of
// scripts, stylesheets and images such as the favicon, which changes when they do):
//   - the forecast written by build-forecast.js inside #cityForecast
//   - anything between <!-- volatile --> and <!-- /volatile -->
//   - the numbers of today and tomorrow in the description of a city page (data-description)
//   - the numbers of the day in the title of a ski resort or a seaside place (data-title)
//   - the year in the footer
// Exception: a page whose main content is the forecast (#cityForecast, or the storm forecast of the day) gets a new <lastmod> at
// least every FORECAST_DAYS days even when nothing else changed, because its forecast is then really for
// other days. Google had kept the copy of 20 Nov of /vremeto/bansko/10-dni/ until December, when its
// 10 days were over, and the resort pages fell from position ~10 to ~25 (Search Console, 29 Nov - 5 Dec 2026).
// The Bulgarian 10- and 14-day pages every DAYS_PAGE_DAYS days (26 Dec 2026).
// Not every day: a date that moves every day is not trusted.
// Run it after the generators (the daily workflow runs it after build-forecast.js and build-storms.js).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const SITE = 'https://weatherpulse.eu';
const SITEMAP = path.join(ROOT, 'sitemap.xml');
const HASHES = path.join(__dirname, 'sitemap-hashes.json');
const SEED = process.argv.includes('--seed');
const today = new Date().toISOString().slice(0, 10);
const FORECAST_DAYS = 7;
// the 10- and 14-day pages change most with the days (26 Dec 2026: Google still showed forecasts for days that were over)
const DAYS_PAGE_DAYS = 3;
// the pages with 14 days of cities abroad (LONG_FORECAST in build-europe.js)
const LONG_PAGES = ['/nl/europa/spain/malaga/', '/europe/turkey/istanbul/', '/europe/greece/thessaloniki/', '/de/europe/spain/palma/',
  '/de/europe/spain/tenerife/', '/de/europe/spain/gran-canaria/', '/de/europe/spain/fuerteventura/'];
const refreshAfter = url => (/^\/vremeto\/[a-z-]+\/1[04]-dni\/$/.test(url) || LONG_PAGES.includes(url) ? DAYS_PAGE_DAYS : FORECAST_DAYS);
const daysSince = date => Math.round((Date.parse(today) - Date.parse(date)) / 86400000);

function walk(dir, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, found);
    else if (entry.name === 'index.html') found.push(full);
  }
  return found;
}

// What a page says, without the parts that change every day
function content(html) {
  return html
    .replace(/\r\n/g, '\n')
    .replace(/(<div class="city-forecast" id="cityForecast"[^>]*>\n)[\s\S]*?(\n    <\/div>\n)/, '$1$2')
    .replace(/<!-- volatile -->[\s\S]*?<!-- \/volatile -->/g, '')
    // the 3-day storm forecast of /magnitni-buri/ and its translations (build-storms.js)
    .replace(/<!-- kp-forecast:start -->[\s\S]*?<!-- kp-forecast:end -->/g, '')
    // the numbers of today and tomorrow at the start of the description of a city page (build-forecast.js)
    .replace(/<meta name="description" content="[^"]*" data-description="([^"]*)">/, '<meta name="description" content="$1">')
    // and in the title of the ski resorts and the seaside places (build-forecast.js)
    .replace(/<title data-title="([^"]*)">[^<]*<\/title>/, '<title>$1</title>')
    .replace(/<span class="current-year">\d+<\/span>/g, '')
    // a hint for Google's image previews (14 Dec 2026) is not new content
    .replace(/[ \t]*<meta name="robots" content="max-image-preview:large">\n?/, '')
    // how the fonts are loaded is not content (24 Dec 2026: Google Fonts -> /css/fonts.css)
    .replace(/[ \t]*<link rel="preconnect" href="https:\/\/fonts\.(?:googleapis|gstatic)\.com"(?: crossorigin)?>\n?/g, '')
    .replace(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet" media="print" onload="this\.media='all'"><noscript><link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet"><\/noscript>|<link rel="stylesheet" href="\/css\/fonts\.css(?:\?v=\d+)?">/, '<!-- fonts -->')
    // a new version of a script or a stylesheet (?v=N) is not new content
    // the links to the other language versions: a new translation of a page is not new content of the page (24 Dec 2026)
    .replace(/[ \t]*<link rel="alternate" hreflang="[^"]*" href="[^"]*" ?\/?>\n?/g, '')
    .replace(/[ \t]*<!-- lang-links:start -->[\s\S]*?<!-- lang-links:end -->\n?/g, '')
    .replace(/(\.(?:js|css|json|ico|png|webp|svg|jpg))\?v=\d+/g, '$1');
}

// Pages that belong in the sitemap
function indexable(file) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  const url = rel === 'index.html' ? '/' : '/' + rel.slice(0, -'index.html'.length);
  const html = fs.readFileSync(file, 'utf8');
  const head = html.slice(0, html.indexOf('</head>') + 1 || undefined).replace(/<!--[\s\S]*?-->/g, '');
  const canonical = (head.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (canonical !== SITE + url) return null;
  if (/<meta http-equiv="refresh"/i.test(head) || /<meta name="robots" content="[^"]*noindex/i.test(head)) return null;
  // the storm pages with the forecast of the day too (9 Dec 2026: Google showed /magnitni-buri/ of 30 Nov)
  return { url, forecast: /id="cityForecast"|id="stormForecast"|class="storm-cards"|id="daysTable"/.test(html), hash: crypto.createHash('sha1').update(content(html)).digest('hex').slice(0, 16) };
}

// Priority of a new page; pages already in the sitemap keep theirs
function priority(url) {
  // (the Romanian and Polish addresses have their own words: back to the Bulgarian ones, 16 Dec 2026)
  const lang = (url.match(/^\/(en|de|it|es|fr|nl|ro|pl)(?=\/)/) || [])[1];
  const bare = lang ? require('./i18n.js').bgPath(lang, url.slice(lang.length + 1)) : url;
  if (bare === '/') return url === '/' ? '1.0' : '0.8';
  if (['/magnitni-buri/', '/weather/', '/maps/', '/holliday_calendar/', '/praznici/'].includes(bare) || url === '/praznici/2027/') return '0.8';
  const depth = bare.split('/').length - 2;
  return depth <= 1 ? '0.7' : depth === 2 ? '0.6' : '0.5';
}

const old = new Map();
if (fs.existsSync(SITEMAP)) {
  for (const match of fs.readFileSync(SITEMAP, 'utf8').matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]*)<\/lastmod>\s*)?(?:<priority>([^<]*)<\/priority>\s*)?<\/url>/g)) {
    old.set(match[1].slice(SITE.length), { lastmod: match[2] || today, priority: match[3] });
  }
}
const hashes = fs.existsSync(HASHES) ? JSON.parse(fs.readFileSync(HASHES, 'utf8')) : {};
const pages = walk(ROOT).map(indexable).filter(Boolean);
const newHashes = {};
let changed = 0;
let refreshed = 0;
const entries = pages.map(({ url, hash, forecast }) => {
  newHashes[url] = hash;
  const before = old.get(url);
  let lastmod = before ? before.lastmod : today;
  if (!SEED && hashes[url] !== hash) {
    if (hashes[url] || !before) changed++;
    // a page seen for the first time keeps the date it had in the sitemap
    if (hashes[url] || !before) lastmod = today;
  }
  if (!SEED && forecast && lastmod !== today && daysSince(lastmod) >= refreshAfter(url)) {
    lastmod = today;
    refreshed++;
  }
  return { url, lastmod, priority: (before && before.priority) || priority(url) };
});
// Order: the order of the old sitemap, new pages after it in alphabetical order
const order = [...old.keys()];
entries.sort((a, b) => {
  const ia = order.indexOf(a.url), ib = order.indexOf(b.url);
  if (ia >= 0 && ib >= 0) return ia - ib;
  if (ia >= 0) return -1;
  if (ib >= 0) return 1;
  return a.url.localeCompare(b.url);
});

fs.writeFileSync(HASHES, JSON.stringify(Object.fromEntries(Object.keys(newHashes).sort().map(url => [url, newHashes[url]])), null, 0).replace(/,"/g, ',\n"') + '\n');
if (SEED) {
  console.log(`Remembered the content of ${pages.length} pages; sitemap.xml not changed.`);
} else {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(e => `
  <url>
    <loc>${SITE}${e.url}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <priority>${e.priority}</priority>
  </url>`).join('\n')}

</urlset>
`;
  fs.writeFileSync(SITEMAP, xml);
  const removed = [...old.keys()].filter(url => !newHashes[url]).length;
  console.log(`sitemap.xml: ${entries.length} pages, ${changed} with new content and ${refreshed} forecast pages refreshed (every ${FORECAST_DAYS} days, the 10-/14-day pages every ${DAYS_PAGE_DAYS}; lastmod ${today}), ${removed} removed.`);
}
