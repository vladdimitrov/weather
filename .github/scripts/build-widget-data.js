// data/widget-bg.json: the ready data of the city widget (widget/city.html) for the 55 Bulgarian places:
// four days of weather, the air of the day and the highest Kp of the next days (one for the whole country).
//   node .github/scripts/build-widget-data.js
// No request: the weather is read from the city pages build-forecast.js has just written (the same median of three
// models, so the widget and the page it links to cannot differ), the air from air-data.json, Kp from storms-data.json.
// The visitors of other sites read this one file and never Open-Meteo, whose free API is non-commercial and limited.
// Run by forecast-daily.yml (after build-air.js) and by storm-watch.yml when the storm days change.
//   { days: { sofia: [[date, condition, min, max, rain %|null], …] }, names: { sofia: [bg, en] },
//     air: { day, aqi: { sofia: 35 } }, kp: { "2026-12-30": 4.3 } }
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const CITIES = require('./bg-cities.js');
const { PLACES } = require('./places.js');

const ROOT = path.join(__dirname, '../..');
const FILE = path.join(ROOT, 'data/widget-bg.json');
const DAYS = 4; // today, two more, and one in reserve for the hours after midnight before the morning run

// the condition texts of the pages ("Облачно" -> "cloud")
const script = fs.readFileSync(path.join(ROOT, 'js/city-forecast.js'), 'utf8');
const source = script.match(/^ {2}const conditions = (\[[\s\S]*?^ {2}\]);/m);
if (!source) throw new Error('js/city-forecast.js: "const conditions" not found');
const KEYS = Object.fromEntries(vm.runInNewContext(source[1]).map(c => [c.text.bg, c.key]));

const number = text => Number(text.replace('−', '-'));

// The first days of the forecast written into a Bulgarian city page; throws when the page has no forecast
function pageDays(html, name = '') {
  const cards = html.split('<a class="kp-day city-day"').slice(1, DAYS + 1);
  const days = cards.map(card => {
    const date = card.match(/&date=(\d{4}-\d{2}-\d{2})"/);
    const range = card.match(/city-day-temp">([−-]?\d+)° \/ ([−-]?\d+)°</);
    const status = card.match(/kp-day-status">([^<]+)</);
    const rain = card.match(/city-day-rain"[^>]*>(\d+)%/);
    if (!date || !range || !status || !KEYS[status[1]]) throw new Error(`${name}: a day of the forecast cannot be read`);
    return [date[1], KEYS[status[1]], number(range[1]), number(range[2]), rain ? Number(rain[1]) : null];
  });
  if (days.length < DAYS) throw new Error(`${name}: no forecast in the page`);
  return days;
}

function build(pages, air, storms) {
  const rows = ((air && air.rows) || []).filter(row => row.time && row.time.slice(0, 10) === air.time.slice(0, 10));
  const place = slug => PLACES.find(p => p.url === `/vremeto/${slug}/`);
  return {
    names: Object.fromEntries(CITIES.map(city => [city.slug, [place(city.slug).name.bg, place(city.slug).name.en]])),
    days: Object.fromEntries(CITIES.map(city => [city.slug, pageDays(pages(city.slug), city.slug)])),
    // the highest index of the day, as in the forecast of the air page, not of the hour the file was written
    air: rows.length ? { day: air.time.slice(0, 10), aqi: Object.fromEntries(rows.map(row => [row.slug, typeof row.dayAqi === 'number' ? row.dayAqi : row.aqi])) } : null,
    kp: Object.fromEntries(((storms && storms.days) || []).map(day => [day.day, Math.round(day.kp * 10) / 10]))
  };
}

const json = file => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8')); } catch (error) { return null; } };

if (require.main === module) {
  const data = build(slug => fs.readFileSync(path.join(ROOT, 'vremeto', slug, 'index.html'), 'utf8'), json('air-data.json'), json('storms-data.json'));
  // one place per line, so that a change is readable in git
  const block = value => `{\n${Object.entries(value).map(([key, item]) => `${JSON.stringify(key)}:${JSON.stringify(item)}`).join(',\n')}\n}`;
  fs.writeFileSync(FILE, `{\n"names":${block(data.names)},\n"days":${block(data.days)},\n"air":${JSON.stringify(data.air)},\n"kp":${JSON.stringify(data.kp)}\n}\n`);
  console.log(`Wrote data/widget-bg.json (${CITIES.length} places, from ${data.days.sofia[0][0]}).`);
}
module.exports = { build, pageDays, DAYS };
