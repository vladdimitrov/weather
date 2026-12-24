// The numbers of "За земеделците" written into the Bulgarian city pages every morning (frost, spraying windows, soil,
// rain), so that Google reads them. The same view as the browser (/js/agro.js), which then replaces them with the
// current ones. One request for all cities, through OmCache; no answer: the page keeps what it had.
//   node .github/scripts/build-agro.js        (after build-forecast.js in forecast-daily.yml)
const fs = require('fs');
const vm = require('vm');
const { CITIES, ENABLED } = require('./agro.js');
const OmCache = require('./om-cache.js');
const Agro = require('../../js/agro.js');

const browser = { window: {}, console, fetch };
vm.runInNewContext(fs.readFileSync('js/forecast-core.js', 'utf8'), browser);
const Core = browser.window.ForecastCore;

(async function () {
  if (!ENABLED) return;
  const pages = CITIES.map(slug => ({ file: `vremeto/${slug}/index.html` })).filter(page => fs.existsSync(page.file)).map(page => {
    const html = fs.readFileSync(page.file, 'utf8');
    const at = html.match(/id="agro" data-lat="([\d.]+)" data-lon="([\d.]+)"/);
    return at && { ...page, html, lat: at[1], lon: at[2] };
  }).filter(Boolean);
  if (!pages.length) return;
  const url = Agro.urlOf(pages.map(p => p.lat).join(','), pages.map(p => p.lon).join(',')) + `&models=${Core.MODELS.join(',')}`;
  let list;
  try {
    list = await OmCache.json(url, async () => {
      for (let attempt = 1; ; attempt++) {
        try {
          const response = await fetch(url);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return await response.json();
        } catch (error) {
          if (attempt === 3) throw error;
          await new Promise(resolve => setTimeout(resolve, attempt * 5000));
        }
      }
    });
  } catch (error) {
    console.log(`build-agro.js: no answer from Open-Meteo (${error.message}); the pages keep their numbers.`);
    return;
  }
  const now = new Date();
  const stamp = now.toLocaleString('bg-BG', { timeZone: 'Europe/Sofia', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  let written = 0;
  [].concat(list).forEach((json, i) => {
    let inner;
    try { inner = Agro.view(Core.collapse(json), Agro.hourKey(now)); } catch (error) { console.log(`${pages[i].file}: ${error.message}`); return; }
    if (!inner) return;
    const block = `<div id="agroData"><!-- volatile -->${inner}\n      <p class="storm-updated">Числата са от ${stamp} ч.; при отворена страница се обновяват.</p><!-- /volatile --></div>\n      <p class="storm-updated">Ориентировъчна`;
    const html = pages[i].html.replace(/<div id="agroData">[\s\S]*?<\/div>\s*<p class="storm-updated">Ориентировъчна/, () => block);
    if (html !== pages[i].html) { fs.writeFileSync(pages[i].file, html); written++; }
  });
  OmCache.report('build-agro.js');
  console.log(`build-agro.js: ${written} city pages.`);
})();
