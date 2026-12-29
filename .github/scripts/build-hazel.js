// Hazel pollen: the CAMS answers of Open-Meteo do not have it, so it is taken once per model run from
//   - CAMS itself (Atmosphere Data Store, licence CC BY 4.0): the secret ADS_API_KEY; cams-hazel.py downloads it, or
//   - SILAM of the Finnish Meteorological Institute: HAZEL_SOURCE=silam, only with their permission (their site says "scientific use").
// Without either nothing is asked or written, and the site shows no hazel at all.
//   node .github/scripts/build-hazel.js        writes data/hazel.json, read by js/hour-chart.js and /vremeto/polen/:
//   { source, run, days: ["2027-01-20", ...], places: [[lat, lon, [max, hour], ...one per day, null = no data], ...] }
// Days and hours are the local ones of the place. On an error the earlier file stays: its days run out by themselves.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { zoneOf } = require('./europe-zones.js');

const FILE = path.join(process.cwd(), 'data/hazel.json');
const HOUR = 36e5;
const iso = ms => new Date(ms).toISOString();

const places = () => [
  ...require('./bg-cities.js').map(c => ({ lat: c.lat, lon: c.lon, zone: 'Europe/Sofia' })),
  ...require('./europe-data.js').flatMap(country => country.cities.map(c => ({ lat: c[3], lon: c[4], zone: zoneOf(country.code, c[0]) || 'UTC' })))
];

// values: [[UTC milliseconds, grains/m³], ...] of a place -> { "2027-01-20": [62, 14], ... }. Days with fewer than
// 20 hours are left out: the maximum of a part of the day would look like that of the day.
function byDay(values, zone) {
  const format = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
  const days = {};
  values.forEach(([time, value]) => {
    if (typeof value !== 'number' || !isFinite(value)) return;
    const [day, hour] = format.format(new Date(time)).split(' ');
    const d = days[day] = days[day] || { n: 0, max: -1, hour: 0 };
    d.n++;
    if (value > d.max) { d.max = value; d.hour = parseInt(hour, 10); }
  });
  return Object.fromEntries(Object.entries(days).filter(([, d]) => d.n >= 20).map(([day, d]) => [day, [Math.round(d.max), d.hour]]));
}

function pack(source, run, list, series) {
  const perPlace = list.map((place, i) => byDay(series[i] || [], place.zone));
  const days = [...new Set(perPlace.flatMap(Object.keys))].sort().slice(0, 5);
  return { source, run, days, places: list.map((p, i) => [p.lat, p.lon, ...days.map(day => perPlace[i][day] || null)]).filter(row => row.slice(2).some(Boolean)) };
}

// ---- SILAM: one small request per place, three at a time ----
function silamSeries(csv) {
  const [head, ...rows] = csv.trim().split('\n').map(line => line.split(','));
  const column = head.findIndex(name => name.startsWith('cnc_POLLEN_HAZEL'));
  if (column < 0) throw new Error('SILAM: no hazel in the answer');
  return rows.map(row => [Date.parse(row[0]), row[column] === '' ? NaN : Number(row[column])]);
}
async function silam(list, today) {
  const from = `${iso(Date.parse(today) - 3 * HOUR).slice(0, 19)}Z`, to = `${iso(Date.parse(today) + 96 * HOUR).slice(0, 19)}Z`;
  const url = p => 'https://thredds.silam.fmi.fi/thredds/ncss/grid/silam_europe_pollen_v6_1_1/silam_europe_pollen_v6_1_1_best.ncd' +
    `?var=cnc_POLLEN_HAZEL_m23&latitude=${p.lat}&longitude=${p.lon}&time_start=${from}&time_end=${to}&vertCoord=12.5&accept=csv`;
  const series = [];
  let next = 0, failed = 0;
  await Promise.all([1, 2, 3].map(async () => {
    while (next < list.length) {
      const i = next++;
      try {
        const response = await fetch(url(list[i]), { signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        series[i] = silamSeries(await response.text());
      } catch (error) {
        if (++failed > 20) throw new Error(`SILAM: too many errors (${error.message})`);
      }
    }
  }));
  return series;
}

// ---- CAMS: one file for Europe, read by cams-hazel.py. The run of the day (00 UTC) comes out in the morning ----
function cams(list, run) {
  const out = execFileSync('python3', [path.join(__dirname, 'cams-hazel.py'), run],
    { input: JSON.stringify(list.map(p => [p.lat, p.lon])), maxBuffer: 64 << 20, stdio: ['pipe', 'pipe', 'inherit'], timeout: 9 * 60000 });
  return JSON.parse(out).map(values => values.map((value, hour) => [Date.parse(run) + hour * HOUR, value === null ? NaN : value]));
}

async function main() {
  const source = process.env.ADS_API_KEY ? 'cams' : process.env.HAZEL_SOURCE === 'silam' ? 'silam' : null;
  if (!source) { console.log('Hazel: no source set (ADS_API_KEY or HAZEL_SOURCE), nothing to do.'); return; }
  const today = iso(Date.now()).slice(0, 10), yesterday = iso(Date.now() - 24 * HOUR).slice(0, 10);
  let old = {};
  try { old = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (error) { /* the first time */ }
  if (old.source === source && old.run === today) { console.log(`Hazel: already from the run of ${today}.`); return; }
  const list = places();
  let result = null;
  for (const run of source === 'cams' ? [today, yesterday] : [today]) {
    if (old.source === source && old.run === run) { console.log(`Hazel: no newer run than ${run} yet.`); return; }
    try {
      result = pack(source, run, list, source === 'cams' ? cams(list, run) : await silam(list, run));
      break;
    } catch (error) { console.warn(`Hazel: ${source} ${run}: ${error.message.split('\n')[0]}`); }
  }
  if (!result || result.places.length < list.length * 0.8) throw new Error('Hazel: no data, the earlier file stays');
  fs.writeFileSync(FILE, JSON.stringify(result).replace(/\[\[/, '[\n[').replace(/\],\[(?=-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?,(?:\[|null))/g, '],\n[') + '\n');
  console.log(`Wrote data/hazel.json (${source}, run ${result.run}, ${result.places.length} places, ${result.days.join(' ')}).`);
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exit(1); });
module.exports = { byDay, pack, silamSeries, places };
