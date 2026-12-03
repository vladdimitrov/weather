// /vremeto/kachestvo-na-vazduha/ (Bulgarian only, premium look): the air quality of the Bulgarian
// cities with the numbers of the day in the HTML, so Google reads them (before Dec 2026 the table was
// filled only in the browser and the page had 1 impression in 3 months).
//   AirPage.read()            the saved data (.github/scripts/air-data.json, written by build-air.js)
//   AirPage.render(data, now) the whole page
// Written by build-extra.js (with the saved data) and by build-air.js every morning (with new data);
// both give the same page for the same data, so running them again changes nothing. The places that
// change every day (title, description, the line of the day, the table, the time of the data) are
// between <!-- volatile --> marks: the sitemap lastmod does not move for them. When Open-Meteo did
// not answer, the data of the day before stay, with their date visible; the title of the day only
// for today's data. The browser refreshes the table with js/air.js.
const fs = require('fs');
const path = require('path');
const Air = require('../../js/air-core.js');
const CITIES = require('./bg-cities.js');
const PASSES = require('./bg-passes.js');
const I18N = require('./i18n.js');
const { page, VERSION: PAGE_VERSION } = require('./build-pages.js');
const { BG } = require('./text-extra.js');

const SLUG = 'kachestvo-na-vazduha';
const URL = `/vremeto/${SLUG}/`;
const FILE = path.join(__dirname, 'air-data.json');
const VERSION = { core: 1, page: 1 };
const V = text => `<!-- volatile -->${text}<!-- /volatile -->`;
const esc = I18N.esc;

function read() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return null; }
}
const sofiaDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Sofia' });
const dateWords = ms => new Date(ms).toLocaleDateString('bg-BG', { timeZone: 'Europe/Sofia', day: 'numeric', month: 'long' });

const STYLE = `<style>
.air-table th,.air-table td{white-space:nowrap}
.air-chip{display:inline-block;padding:2px 9px;border-radius:999px;font-weight:500;font-size:.92em;line-height:1.5}
.air-scale{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px;padding:0;list-style:none}
.air-today{font-size:1.02em;text-align:left}
.air-advice td:first-child{white-space:nowrap}
.air-advice td{vertical-align:top}
</style>`;

function render(data, now = Date.now()) {
  const R = BG.regions[SLUG];
  const rows = (data && data.rows) || [];
  const has = rows.length > 0;
  const fresh = has && data.time && data.time.slice(0, 10) === sofiaDay(now);
  const day = fresh ? Air.head(rows, dateWords(now)) : null;
  const title = day ? day.title : R.title;
  const description = day ? day.description : R.description;
  const timeNote = has
    ? `${fresh ? 'Прогноза' : 'Последните налични данни (Open-Meteo не отговори след това)'}: CAMS (Copernicus) чрез Open-Meteo за ${Air.timeWords(data.time)}`
    : 'Данните се зареждат от Open-Meteo.';
  const others = Object.entries(BG.regionLinks).filter(([other]) => other !== SLUG)
    .map(([other, text]) => `<a href="/vremeto/${other}/" class="recent-place">${text}</a>`).join('\n        ');
  const crumbs = `  <script type="application/ld+json">
  ${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Weather Pulse', '/'], ['Времето в България', '/vremeto/'], [R.h1, URL]].map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `https://weatherpulse.eu${url}` })) })}
  </script>
`;
  let html = page({
    lang: 'bg', multi: true, langs: ['bg'], premium: true,
    url: URL, title: R.title, description: R.description,
    image: '/images/cards/air.png',
    jsonLd: crumbs,
    body: `    ${STYLE}
    <p class="breadcrumbs"><a href="/vremeto/">Времето</a> › ${R.h1}</p>
    <h1>${R.h1}</h1>
    <div data-share></div>
    <p class="storm-intro">${R.intro(CITIES.length)}</p>

    <section class="info-card">
      <p class="storm-intro air-today" id="airSummary" role="status">${has ? V(Air.summary(rows)) : '<span class="storm-loading" aria-hidden="true"></span>'}</p>
    </section>

    <section class="info-card">
      <h2>${R.tableH}</h2>
      <ul class="air-scale" aria-label="Скала на индекса">${Air.LEVELS.map((L, i) => `<li class="air-chip" style="background:${L.color};color:${L.ink}">${L.name} ${Air.RANGES[i]}</li>`).join('')}</ul>
      <div class="table-scroll">
      <table class="kp-table air-table" id="airTable" data-cities='${JSON.stringify(CITIES.map(({ slug, name, lat, lon }) => ({ slug, name, lat, lon })))}'>
        <thead><tr>${['Място', ...BG.tableHead.air].map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${has ? V('\n' + Air.body(rows) + '\n') : ''}
        </tbody>
      </table>
      </div>
      <p class="storm-updated" id="airTime">${V(timeNote)}</p>
      <p class="storm-updated">${R.tableNote}</p>
    </section>

    <section class="info-card">
      <h2>Какво да правим при всяко ниво</h2>
      <div class="table-scroll">
      <table class="kp-table air-advice">
        <thead><tr><th>Ниво (индекс)</th><th>За всички</th><th>За чувствителните групи</th></tr></thead>
        <tbody>
${Air.LEVELS.map((L, i) => `          <tr><td><span class="air-chip" style="background:${L.color};color:${L.ink}">${L.name}</span> ${Air.RANGES[i]}</td><td>${Air.ADVICE[i][0]}</td><td>${Air.ADVICE[i][1]}</td></tr>`).join('\n')}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Източник: препоръките на ${Air.SOURCE} към Европейския индекс за качество на въздуха (airindex.eea.europa.eu), в наш превод. Чувствителни групи според ЕАОС: ${Air.SENSITIVE}. Това не са медицински съвети; при оплаквания се обърнете към лекар.</p>
    </section>
${R.sections.map(([h, p]) => `
    <section class="info-card">
      <h2>${h}</h2>
      <p>${p}</p>
    </section>`).join('')}

    <section class="info-card">
      <h2>${BG.regionLinksH}</h2>
      <div class="city-links">
        ${others}
        ${Object.entries(BG.abroadLinks).map(([key, text]) => `<a href="/europe/${key}/" class="recent-place">${text}</a>`).join('\n        ')}
        ${PASSES.length ? `<a href="/prohodi/" class="recent-place">${BG.passes.hubCrumb}</a>` : ''}
        <a href="/vremeto/uv-indeks/" class="recent-place">UV индекс</a>
        <a href="/vremeto/polen/" class="recent-place">Полени</a>
        <a href="/gradove/" class="recent-place">${I18N.NAV.bg.cities}</a>
      </div>
    </section>`,
    scripts: `<script src="/js/air-core.js?v=${VERSION.core}" defer></script>
<script src="/js/air.js?v=${VERSION.page}" defer></script>
<script src="/js/share.js?v=${PAGE_VERSION.share}" defer></script>\n`
  });
  // the title and description of the day (or the usual ones) between volatile marks
  const set = (pattern, tag) => {
    if (!pattern.test(html)) throw new Error(`${URL}: ${pattern} not found`);
    html = html.replace(pattern, () => V(tag));
  };
  set(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  set(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`);
  set(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`);
  set(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`);
  return html;
}

module.exports = { SLUG, FILE, read, render };
