// Hazel pollen (build-hazel.js, data/hazel.json): the highest value of each local day, the page with and without the data,
// the chart. Without a source the site must look as if the hazel did not exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { byDay, pack, silamSeries, places } = require('./build-hazel.js');
const Health = require('../../js/health-core.js');
const { pollenPage } = require('./build-health.js');
const CITIES = require('./bg-cities.js').slice(0, 20);

const HOUR = 36e5;
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sofia' });
const six = value => CITIES.map(c => ({ slug: c.slug, name: c.name, values: [value, 0, 0, 0, 0, 0] }));
const hazel = value => ({ source: 'cams', run: today, days: [today], places: CITIES.map(c => [c.lat, c.lon, [value, 13]]) });

test('the maximum of the local day, only of whole days', () => {
  const start = Date.parse('2027-01-20T00:00Z');
  const values = Array.from({ length: 49 }, (_, h) => [start + h * HOUR, h === 11 ? 62.4 : h === 23 ? 99.6 : 1]);
  // 23:00 UTC is 01:00 of the next day in Sofia
  assert.deepStrictEqual(byDay(values, 'Europe/Sofia'), { '2027-01-20': [62, 13], '2027-01-21': [100, 1] });
  assert.deepStrictEqual(byDay(values.map(([t]) => [t, NaN]), 'Europe/Sofia'), {});
});

test('places without data are left out, a missing day is null', () => {
  const start = Date.parse('2027-01-20T00:00Z');
  const hours = (n, v) => Array.from({ length: n }, (_, h) => [start + h * HOUR, v]);
  const list = [{ lat: 1, lon: 2, zone: 'UTC' }, { lat: 3, lon: 4, zone: 'UTC' }, { lat: 5, lon: 6, zone: 'UTC' }];
  const result = pack('cams', '2027-01-20', list, [hours(48, 5), hours(24, 7), undefined]);
  assert.deepStrictEqual(result.days, ['2027-01-20', '2027-01-21']);
  assert.deepStrictEqual(result.places, [[1, 2, [5, 0], [5, 0]], [3, 4, [7, 0], null]]);
});

test('the answer of SILAM', () => {
  const csv = 'time,station,latitude[unit="degrees_north"],longitude[unit="degrees_east"],cnc_POLLEN_HAZEL_m23[unit="number/m3"]\n2026-12-28T00:00:00Z,GridPoint,42.691,23.366,3.5\n';
  assert.deepStrictEqual(silamSeries(csv), [[Date.parse('2026-12-28T00:00Z'), 3.5]]);
  assert.throws(() => silamSeries('time,x\n1,2'));
});

test('every place has a time zone', () => {
  places().forEach(p => assert.ok(p.zone !== 'UTC' && isFinite(p.lat) && isFinite(p.lon), JSON.stringify(p)));
});

test('without hazel the pollen page is the one with six kinds', () => {
  const usual = pollenPage(six(0));
  [null, { source: null, places: [] }, { ...hazel(5), days: ['2020-01-01'] }].forEach(data => assert.strictEqual(pollenPage(six(0), data), usual));
  assert.match(usual, /Шест вида: елша/);
  assert.match(usual, /<td>Леска \*<\/td>/);
});

test('with hazel: a column, the summary, the title and the source', () => {
  const html = pollenPage(six(0), hazel(80));
  assert.match(html, /data-hazel="1"/);
  assert.match(html, /<th>Град<\/th><th>Леска<\/th><th>Елша<\/th>/);
  assert.match(html, /<title data-title="[^"]*">Полени днес \([^)]*\) – леска: високо ниво/);
  assert.match(html, /Седем вида: леска, елша, .* и маслина\. Кипарис, коноп/);
  assert.match(html, /Copernicus Atmosphere Monitoring Service information/);
  assert.match(html, /<td>Леска<\/td>/);
  assert.match(html, /<td>80 \(висок\)<\/td><td>0<\/td>/);
  assert.match(Health.pollenSummary(Health.withHazel(six(0), CITIES, hazel(0), today)), /леска, елша, .* и маслина/);
});

test('the texts of the chart are in the 8 languages', () => {
  const chart = fs.readFileSync(path.join(__dirname, '..', '..', 'js/hour-chart.js'), 'utf8');
  ['HAZEL', 'NO_CYPRESS'].forEach(name => {
    const text = vm.runInNewContext(`(${chart.match(new RegExp(`const ${name} = (\\{.*\\});`))[1]})`);
    assert.deepStrictEqual(Object.keys(text).sort(), ['bg', 'de', 'en', 'es', 'fr', 'it', 'nl', 'ro']);
  });
});
