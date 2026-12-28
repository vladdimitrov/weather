// The day cards of /weather/: the icon says the same as the text (weather/weather-fixed.js)
// node --test .github/scripts/test-day-card-icons.js
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const document = { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] };
const window = {};
const context = vm.createContext({ window, document, URLSearchParams, location: { search: '' }, _t: key => key, console });
const load = file => vm.runInContext(fs.readFileSync(path.join(__dirname, '../..', file), 'utf8'), context);
load('js/weather-icons.js');
context.WeatherIcons = { ...window.WeatherIcons, medal: name => name };
load('weather/weather-fixed.js');
const icons = (code, mm, mean, cloud = 50) => context.getDailyWeatherIcons(cloud, mm, mean, code, null);

test('snow by the weather code, also with a mean temperature above 0° (29 Dec 2026)', () => {
  assert.equal(icons(71, 0.1, 0.4), 'snow cloudSun');
  assert.equal(icons(85, 0.3, 1.5), 'snow cloudSun');
  assert.equal(icons(73, 2, -3), 'snow cloudSun');
});
test('rain by the weather code, also with a mean temperature at or below 0°', () => {
  assert.equal(icons(61, 1, 5), 'rain cloudSun');
  assert.equal(icons(66, 1, -1), 'rain cloudSun');
  assert.equal(icons(95, 4, 20), 'rain cloudSun');
});
test('a dry code: the temperature decides when there is precipitation, else only the sky', () => {
  assert.equal(icons(3, 0.2, -1, 90), 'snow cloud');
  assert.equal(icons(3, 0.2, 4, 90), 'rain cloud');
  assert.equal(icons(0, 0, 4, 10), 'sun');
});
