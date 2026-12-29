// Writes /vremeto/uv-indeks/ (UV index today and tomorrow in the Bulgarian cities) and /vremeto/polen/
// (pollen: alder, birch, grass, mugwort, ragweed, olive), Bulgarian only. The shared part
// is /js/health-core.js (also used by the browser to refresh the tables). Data: Open-Meteo.
//   node .github/scripts/build-health.js            (run every morning by forecast-daily.yml)
// If Open-Meteo does not answer, a page that already has data is left as it is; otherwise the table is
// written empty and the browser fills it.
const fs = require('fs');
const OmCache = require('./om-cache.js');
const path = require('path');
const CITIES_ALL = require('./bg-cities.js');
const Health = require('../../js/health-core.js');
const { page } = require('./build-pages.js');

const ROOT = process.cwd();
const MARK = 'data-built="1"';
const UV_CITIES = CITIES_ALL;                 // sea, mountain and big cities
const POLLEN_CITIES = CITIES_ALL.slice(0, 20); // the big cities
const slim = list => JSON.stringify(list.map(({ slug, name, lat, lon }) => ({ slug, name, lat, lon })));

// the answers are kept for the day (om-cache.js): only the first run of the day asks Open-Meteo
const fetchJson = url => OmCache.json(url, () => fetchOpenMeteo(url));
async function fetchOpenMeteo(url) {
  const WAITS = [20000, 65000, 65000];
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url); // a network error stops the run at once
    if (response.ok) return response.json();
    if (response.status !== 429 || attempt >= WAITS.length) throw new Error(`HTTP ${response.status}`);
    await new Promise(resolve => setTimeout(resolve, WAITS[attempt]));
  }
}

const crumbs = (name, url) => `  <script type="application/ld+json">\n  ${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Weather Pulse', '/'], ['Времето', '/vremeto/'], [name, url]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: `https://weatherpulse.eu${u}` })) })}\n  </script>\n`;
const faqJson = faq => `  <script type="application/ld+json">\n  ${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'bg', mainEntity: faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) }).replace(/<\//g, '<\\/')}\n  </script>\n`;
const faqHtml = faq => `    <section class="info-card moon-faq">
      <h2>Често задавани въпроси</h2>
${faq.map(([q, a]) => `      <details class="moon-q"><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
    </section>`;
const links = items => `    <section class="info-card">
      <h2>Още прогнози</h2>
      <div class="city-links">
        ${items.map(([url, text]) => `<a href="${url}" class="recent-place">${text}</a>`).join('\n        ')}
      </div>
    </section>`;
const SCRIPTS = '<script src="/js/health-core.js?v=3" defer></script>\n<script src="/js/health.js?v=2" defer></script>\n';
const issuedText = () => new Date().toLocaleDateString('bg-BG', { timeZone: 'Europe/Sofia', day: 'numeric', month: 'long', year: 'numeric' });

function uvPage(rows) {
  const url = '/vremeto/uv-indeks/';
  const faq = [
    ['Какъв е UV индексът днес?', rows.length ? Health.uvSummary(rows) : 'Стойностите по градове са в таблицата на тази страница.'],
    ['При какъв UV индекс трябва да се пазим от слънцето?', 'От 3 нагоре Световната здравна организация препоръчва защита: сянка около обяд, дрехи, шапка, очила и слънцезащитен крем. От 8 нагоре защитата е особено важна, а най-добре е да избягвате слънцето в средата на деня.'],
    ['Кога UV индексът е най-висок?', 'Около слънчевото пладне – в България обикновено между 12 и 15 часа лятно часово време – и най-много през юни и юли. Облаците го намаляват, но част от лъчите минават и през тях.']
  ];
  return page({
    url, lang: 'bg', multi: true, langs: ['bg'],
    title: 'UV индекс днес в България – по градове и курорти',
    description: rows.length ? `UV индекс днес и утре в ${rows.length} града и курорта на България. ${Health.uvSummary(rows).split('. ')[0]}. Скала на СЗО и съвети за защита от слънцето.` : 'UV индекс днес и утре в градовете и курортите на България: стойности, скала на СЗО и съвети за защита от слънцето.',
    jsonLd: crumbs('UV индекс', url) + faqJson(faq),
    scripts: SCRIPTS,
    body: `    <p class="breadcrumbs"><a href="/vremeto/">Времето</a> › UV индекс</p>
    <h1>UV индекс днес в България</h1>
    <section class="info-card">
      <p class="storm-intro" id="healthSummary">${rows.length ? Health.uvSummary(rows) : 'Стойностите се зареждат.'}</p>
    </section>
    <section class="info-card">
      <h2>UV индекс по градове</h2>
      <div class="table-scroll">
      <table class="kp-table" data-health="uv" ${rows.length ? MARK + ' ' : ''}data-cities='${slim(UV_CITIES)}'>
        <thead><tr><th>Град</th><th>Днес</th><th>Утре</th></tr></thead>
        <tbody>
${Health.uvBody(rows)}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Най-висока стойност за деня по данни на Open-Meteo${rows.length ? `, прогноза от ${issuedText()}` : ''}. Таблицата се обновява при отваряне.</p>
    </section>
    <section class="info-card">
      <h2>Скала на UV индекса (СЗО)</h2>
      <div class="table-scroll">
      <table class="kp-table">
        <thead><tr><th>Индекс</th><th>Ниво</th><th>Защита</th></tr></thead>
        <tbody>
          <tr><td>0–2</td><td>Нисък</td><td>Не е нужна специална защита.</td></tr>
          <tr><td>3–5</td><td>Умерен</td><td>Сянка около обяд, дрехи, шапка, очила, слънцезащитен крем.</td></tr>
          <tr><td>6–7</td><td>Висок</td><td>Същото, като кремът е задължителен; избягвайте слънцето между 11 и 15 ч.</td></tr>
          <tr><td>8–10</td><td>Много висок</td><td>Допълнителна защита; кожата може да изгори за минути.</td></tr>
          <tr><td>11+</td><td>Екстремален</td><td>Избягвайте слънцето в средата на деня; търсете сянка.</td></tr>
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Скалата е на Световната здравна организация. Това не са медицински съвети; при кожни проблеми се обърнете към лекар.</p>
    </section>
${faqHtml(faq)}
${links([['/vremeto/utre/', 'Времето утре'], ['/vremeto/polen/', 'Полени'], ['/vremeto/', 'Времето в градовете'], ['/kurorti/', 'Курорти']])}`
  });
}

// The months: the forecasts of НЦЗПБ (August and September 2026) for mugwort and ragweed, Bulgarian pollen calendars for the
// rest, studies from Spain, Italy and Greece for the olive and the cypress. Approximate on purpose. (*) not in the model.
const CALENDAR = [
  ['Леска *', 'януари – март', 'февруари'],
  ['Елша', 'февруари – март', 'февруари – март'],
  ['Бреза', 'март – април', 'април'],
  ['Треви', 'май – юли', 'юни'],
  ['Пелин', 'юли – септември', '1–15 август'],
  ['Амброзия', 'август – септември', '15 август – 15 септември'],
  ['Маслина **', 'април – юни', 'май'],
  ['Кипарис * **', 'януари – март', 'февруари – март']
];
// The numbers of the day are no new content for the sitemap (build-sitemap.js)
const V = text => `<!-- volatile -->${text}<!-- /volatile -->`;

const HAZEL_SOURCE = {
  cams: 'Леската е от същия модел, взета направо от Copernicus (Generated using Copernicus Atmosphere Monitoring Service information).',
  silam: 'Леската е от модела SILAM на Финландския метеорологичен институт (FMI).'
};
function hazelData() {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hazel.json'), 'utf8')); } catch (error) { return null; }
}

// hazel: data/hazel.json; without a source or without data for today the page is the one with six kinds
function pollenPage(six, hazel = null) {
  const rows = Health.withHazel(six, POLLEN_CITIES, hazel, new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sofia' }));
  const nut = rows !== six;
  const url = '/vremeto/polen/';
  const faq = [
    ['Кога започва сезонът на полените в България?', 'Обикновено през февруари с леската и елшата, а в топла зима леската цъфти още през януари. Сезонът свършва през септември или началото на октомври с амброзията. Точните дати зависят от годината и времето.'],
    ['Кога цъфти амброзията?', 'Обикновено от средата на август до средата на септември, по-силно в Северна България..'],
    ['Кои полени следи прогнозата?', `${nut ? 'Седем' : 'Шест'} вида: ${Health.kindNames(rows)}. ${nut ? 'Кипарис' : 'Леска, кипарис'}, коноп и щирови не са в модела. Затова е възможно да имате симптоми и когато в таблицата има нули.`],
    ['Има ли полени през зимата в Гърция, Италия и Испания?', 'Да. През зимата там цъфти кипарисът, обикновено от януари до март, а той не е сред видовете в тази прогноза. Маслината цъфти приблизително от април до юни, най-силно през май.'],
    ['Какво да правя при алергия към полени?', 'Следете нивата, проветрявайте при ниска концентрация (след дъжд), измивайте косата и дрехите след излизане и се посъветвайте с лекар или фармацевт за лечение.']
  ];
  const head = Health.pollenHead(rows, new Date().toLocaleDateString('bg-BG', { timeZone: 'Europe/Sofia', day: 'numeric', month: 'long' }));
  const html = page({
    url, lang: 'bg', multi: true, langs: ['bg'],
    title: 'Полени днес в България – прогноза за алергици',
    description: 'Полени във въздуха днес в България: елша, бреза, треви, пелин, амброзия и маслина по градове. Кога цъфтят по месеци и ориентировъчни нива за хора с алергии.',
    jsonLd: crumbs('Полени', url) + faqJson(faq),
    scripts: SCRIPTS,
    body: `    <p class="breadcrumbs"><a href="/vremeto/">Времето</a> › полени</p>
    <h1>Полени днес в България</h1>
    <section class="info-card">
      <p class="storm-intro" id="healthSummary">${V(rows.length ? Health.pollenSummary(rows) : 'Данните се зареждат.')}</p>
    </section>
    <section class="info-card">
      <h2>Полени по градове (зърна на кубичен метър)</h2>
      <div class="table-scroll">
      <table class="kp-table" data-health="pollen" ${nut ? 'data-hazel="1" ' : ''}${rows.length ? MARK + ' ' : ''}data-cities='${slim(POLLEN_CITIES)}'>
        <thead><tr><th>Град</th>${Health.kindsOf(rows).map(p => `<th>${p[1]}</th>`).join('')}</tr></thead>
        <tbody>
${V(Health.pollenBody(rows))}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Най-високата стойност за днес: прогноза на модела CAMS Европа (Open-Meteo), не е измерено.${V(rows.length ? ` Обновено на ${issuedText()}` : '')} „–“ означава, че няма данни за вида. Нивата в скоби са ориентировъчни и важат за всички видове едно и също; реалната чувствителност зависи от човека и от вида. Извън сезона стойностите са нули или липсват.${nut ? ` ${HAZEL_SOURCE[hazel.source]}` : ''}</p>
    </section>
    <section class="info-card">
      <h2>Календар на полените в България по месеци</h2>
      <div class="table-scroll">
      <table class="kp-table" style="min-width:0">
        <thead><tr><th>Растение</th><th>Кога цъфти</th><th>Пик</th></tr></thead>
        <tbody>
${CALENDAR.map(row => `          <tr>${row.map(cell => `<td>${nut && cell === 'Леска *' ? 'Леска' : cell}</td>`).join('')}</tr>`).join('\n')}
        </tbody>
      </table>
      </div>
      <p class="storm-updated">Месеците са ориентировъчни и се местят с времето през годината. * Не е в прогнозата по градове. ** Главно в Гърция, Италия и Испания. Измерванията и месечната прогноза за страната са на <a href="https://www.ncipd.org/" rel="noopener" target="_blank">Националния център по заразни и паразитни болести</a>.</p>
    </section>
${faqHtml(faq)}
${links([['/vremeto/utre/', 'Времето утре'], ['/vremeto/uv-indeks/', 'UV индекс'], ['/vremeto/kachestvo-na-vazduha/', 'Качество на въздуха'], ['/vremeto/', 'Времето в градовете']])}`
  });
  // on a day with pollen: its title and description; those of the generator stay in data-title and data-description
  return head ? html
    .replace(/<title>([^<]*)<\/title>/, (m, usual) => `<title data-title="${usual}">${head.title}</title>`)
    .replace(/<meta name="description" content="([^"]*)">/, (m, usual) => `<meta name="description" content="${head.description}" data-description="${usual}">`) : html;
}

async function build(file, urls, rowsOf, render) {
  let rows = [];
  try {
    const answers = await Promise.all(urls.map(fetchJson));
    rows = rowsOf(answers);
    if (!rows.length) throw new Error('no data');
  } catch (error) {
    console.warn(`${path.basename(path.dirname(file))}: no data (${error.message})`);
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes(MARK)) { console.warn('  the page keeps the earlier values.'); return; }
    rows = [];
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, render(rows));
  console.log(`Wrote ${path.relative(ROOT, file)} (${rows.length} places).`);
  OmCache.report('build-health.js');
}

if (require.main === module) (async () => {
  await build(path.join(ROOT, 'vremeto/uv-indeks/index.html'), Health.uvUrls(UV_CITIES), a => Health.uvRows(UV_CITIES, a), uvPage);
  await build(path.join(ROOT, 'vremeto/polen/index.html'), Health.pollenUrls(POLLEN_CITIES), a => Health.pollenRows(POLLEN_CITIES, a), rows => pollenPage(rows, hazelData()));
})();
module.exports = { pollenPage };
