// Writes the air quality of the day into /vremeto/kachestvo-na-vazduha/ (air-page.js): the European
// index now, PM2.5, PM10 and the worst index of the next 48 hours for the Bulgarian cities, the most
// polluted first, and the title and description of the day. Data: Open-Meteo (CAMS Europe), one request
// for all places through om-cache.js, so only the first run of the day and the two scheduled runs ask
// Open-Meteo (OM_CACHE_FRESH). The values are kept in air-data.json; if Open-Meteo does not answer, the
// page keeps the data of the day before with their date (never an empty table, never invented numbers).
//   node .github/scripts/build-air.js            (run morning and evening by forecast-daily.yml)
const fs = require('fs');
const path = require('path');
const OmCache = require('./om-cache.js');
const Air = require('../../js/air-core.js');
const CITIES = require('./bg-cities.js');
const AirPage = require('./air-page.js');

async function fetchOpenMeteo(url) {
  const WAITS = [20000, 65000, 65000];
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url);
    if (response.ok) return response.json();
    if (response.status !== 429 || attempt >= WAITS.length) throw new Error(`HTTP ${response.status}`);
    await new Promise(resolve => setTimeout(resolve, WAITS[attempt]));
  }
}

(async () => {
  let data = AirPage.read();
  try {
    const url = Air.url(CITIES);
    const rows = Air.rows(CITIES, await OmCache.json(url, () => fetchOpenMeteo(url)));
    // a partial answer is not a day's data: keep the earlier one
    if (rows.length < CITIES.length / 2) throw new Error(`only ${rows.length} of ${CITIES.length} places`);
    data = { time: rows.map(r => r.time).sort().pop(), rows };
    fs.writeFileSync(AirPage.FILE, JSON.stringify(data, null, 1) + '\n');
    OmCache.report('build-air.js');
  } catch (error) {
    console.warn(`Air quality: no new data (${error.message}); the page keeps ${data ? `the data of ${data.time}` : 'its empty table'}.`);
    process.exitCode = 1;
  }
  const file = path.join(process.cwd(), 'vremeto', AirPage.SLUG, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, AirPage.render(data));
  console.log(`Wrote ${path.relative(process.cwd(), file)} (${data ? data.rows.length : 0} places).`);
})();
