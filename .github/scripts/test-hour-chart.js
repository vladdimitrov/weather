// The chart of the hours (js/hour-chart.js): all texts in the 8 languages of the city pages, the same air levels and
// colours as the rest of the site, the hours of today taken from the answer of Open-Meteo.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..', '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const LANGS = ['bg', 'de', 'en', 'es', 'fr', 'it', 'nl', 'ro'];
const chart = read('js/hour-chart.js');
const plain = value => JSON.parse(JSON.stringify(value));
const constant = (source, name) => {
  const from = source.indexOf(`const ${name} = `);
  assert.ok(from >= 0, name);
  const end = /^(?:  \S|\S)/m;
  const lines = source.slice(from).split('\n');
  const stop = lines[0].endsWith(';') ? 1 : lines.findIndex((line, i) => i && end.test(line) && /[\]}];$/.test(line)) + 1;
  return plain(vm.runInNewContext(`${lines.slice(0, stop).join('\n')}\n${name}`));
};

test('every text of the chart is in the 8 languages', () => {
  const texts = [constant(chart, 'NOW_TEXT'), constant(chart, 'GUSTS'), constant(chart, 'AIR_LEVELS'),
    constant(chart, 'POLLEN_LEVELS'), ...Object.values(constant(chart, 'POLLEN')), ...Object.values(constant(chart, 'POLLEN_T')),
    ...Object.values(constant(chart, 'CHART_T')), ...constant(chart, 'VIEWS').map(view => view.text)];
  texts.forEach(text => assert.deepStrictEqual(Object.keys(text).sort(), LANGS));
});

test('the air levels and colours are those of the rest of the site', () => {
  const air = plain(vm.runInNewContext(`${read('js/city-forecast.js').match(/const AIR = \{[\s\S]*?\n  \};/)[0]}\nAIR`)).text;
  const levels = constant(chart, 'AIR_LEVELS');
  LANGS.forEach(lang => assert.deepStrictEqual(levels[lang], air[lang].levels));
  const core = [...read('js/air-core.js').matchAll(/max: \S+, name: '[^']+', color: '([^']+)'/g)].map(m => m[1]);
  assert.deepStrictEqual(constant(chart, 'AIR_COLORS'), core);
});

test('the pollen is that of /vremeto/polen/: same kinds, Bulgarian names and levels', () => {
  const Health = vm.runInNewContext(`${read('js/health-core.js')}\n;globalThis.Health || module.exports`, { module: { exports: {} } });
  const kinds = constant(chart, 'POLLEN');
  assert.deepStrictEqual(Object.keys(kinds).map(key => [key, kinds[key].bg]), plain(Health.POLLEN));
  const core = read('js/health-core.js').match(/pollenLevel = value => \(value >= (\d+) \? '([^']+)' : value >= (\d+) \? '([^']+)' : value >= (\d+) \? '([^']+)' : value > 0 \? '([^']+)'/);
  assert.deepStrictEqual(constant(chart, 'POLLEN_LEVELS').bg, [core[7], core[6], core[4], core[2]]);
  assert.match(chart, new RegExp(`v >= ${core[1]} \\? 3 : v >= ${core[3]} \\? 2 : v >= ${core[5]} \\? 1`));
  ['js/city-forecast.js', 'weather/ui-extras.js'].forEach(file => Object.keys(kinds).forEach(key => assert.ok(read(file).includes(key), `${file}: ${key}`)));
});

test('the hours of today: only the day of the place, no chance of rain under a clear sky', () => {
  const context = { window: {}, document: {}, localStorage: { getItem: () => null } };
  vm.runInNewContext(chart, context);
  const hours = { time: ['2026-12-27T23:00', '2026-12-28T00:00', '2026-12-28T01:00', '2026-12-29T00:00'], temperature_2m: [1, 2, 3, 4],
    precipitation: [0, 0, 0.4, 0], precipitation_probability: [0, 30, 60, 0], cloud_cover: [0, 0, 80, 0], wind_speed_10m: [5, 6, 7, 8], wind_gusts_10m: [9, 10, 11, 12] };
  const points = plain(context.window.HourChart.hours(hours, '2026-12-28T14:15'));
  assert.deepStrictEqual(points.map(p => [p.time, p.temperature, p.rainChance, p.clouds]), [['00:00', 2, 0, 0], ['01:00', 3, 60, 80]]);
  delete hours.cloud_cover; hours.cloudcover = [0, 0, 80, 0]; // the request of /weather/
  assert.strictEqual(context.window.HourChart.hours(hours, '2026-12-28T14:15')[1].clouds, 80);
});

test('minutes of sun: per hour, never more than the clouds leave, unknown stays unknown', () => {
  const context = { window: {}, document: {}, localStorage: { getItem: () => null } };
  vm.runInNewContext(chart, context);
  const { sunMinutes, hours } = context.window.HourChart;
  assert.strictEqual(sunMinutes(1800, 3600, 20, 0), 30);
  assert.strictEqual(sunMinutes(900, 900, 0, 0), 60);
  assert.strictEqual(sunMinutes(3600, 3600, 100, 0), 0);
  assert.strictEqual(sunMinutes(3600, 3600, 75), 15);
  assert.strictEqual(sunMinutes(3600, 3600, 10, 50), 30);
  assert.strictEqual(sunMinutes(undefined, 3600, 0), null);
  const day = { time: ['2026-12-28T13:00'], temperature_2m: [4], cloud_cover: [100], cloud_cover_low: [10], sunshine_duration: [3600] };
  assert.strictEqual(hours(day, '2026-12-28T13:01')[0].sun, 0);
});

test('the highest bars get the numbers, apart from each other, zeros fill the rest', () => {
  const context = { window: {}, document: {}, localStorage: { getItem: () => 'rain' } }; // the old choice "Валежи" is no error
  vm.runInNewContext(chart, context);
  const { peaks } = context.window.HourChart;
  assert.deepStrictEqual([...peaks([0, 20, 90, 60, 0, 40, 0, 0, 0], 3)], [2, 5, 8]);
  assert.deepStrictEqual([...peaks([0, 0, 0, 0, undefined], 2)], [0, 2]);
  assert.deepStrictEqual([...peaks([null, undefined], 1)], []);
  assert.doesNotMatch(chart, /key: 'rain'/);
});

test('the city pages have a place for the chart, the 10-day ones do not', () => {
  assert.match(read('vremeto/sofia/index.html'), /id="cityNow"[\s\S]*id="todayChart"[\s\S]*id="cityDays"/);
  assert.doesNotMatch(read('vremeto/sofia/10-dni/index.html'), /id="todayChart"/);
});
