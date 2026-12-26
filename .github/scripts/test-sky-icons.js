// The sky icon from sunshine, cloud cover and low cloud (js/weather-icons.js)
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../js/weather-icons.js'), 'utf8'), { window, document: {} });
const { skyFromSun, skyKey } = window.WeatherIcons;
const icon = (cloud, minutes, low, rain = 0) => skyKey(cloud, rain, skyFromSun(minutes * 60, 3600, low));

test('low cloud: cloud, whatever the sunshine of the models (Dragovishtitsa, 26 Dec 2026, 13-15 h)', () => {
  assert.equal(icon(90, 36, 77), 'cloud');
  assert.equal(icon(90, 59, 82), 'cloud');
  assert.equal(icon(92, 40, 94), 'cloud');
});
test('thin high cloud: the sun stays (Sofia, 21 Nov 2026, 92 % cloud cover)', () => {
  assert.equal(icon(92, 55, 5), 'sun');
  assert.equal(icon(92, 25, 10), 'cloudSun');
  assert.equal(icon(75, 40, 70), 'sun');
});
test('without low cloud data the sunshine decides as before; no sunshine: the cloud cover', () => {
  assert.equal(icon(92, 55), 'sun');
  assert.equal(icon(92, 55, null), 'sun');
  assert.equal(icon(92, 0, 5), 'cloud');
  assert.equal(icon(50, 0, 5), 'cloudSun');
  assert.equal(skyFromSun(800, 900, 90), null);
});
