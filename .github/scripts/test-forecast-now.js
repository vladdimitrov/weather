'use strict';
// The weather of the moment is the median of the three models (js/forecast-core.js), not the first model
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// The answer for the Rila Lakes, 22 Dec 2026 21:45
const ANSWER = {
  elevation: 2245,
  current: { time: '2026-12-22T21:45', temperature_2m: -5.9, weather_code: 45 },
  hourly: {
    time: ['2026-12-22T21:00', '2026-12-22T22:00'],
    temperature_2m_ecmwf_ifs: [-6.0, -5.8], temperature_2m_icon_seamless: [-2.2, -2.2], temperature_2m_gfs_seamless: [-3.9, -4.1],
    weather_code_ecmwf_ifs: [45, 85], weather_code_icon_seamless: [85, 85], weather_code_gfs_seamless: [3, 3]
  }
};

function core(asked, answer) {
  const window = {};
  const fetch = async url => { asked.push(url); return { ok: true, json: async () => JSON.parse(JSON.stringify(answer)) }; };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'forecast-core.js'), 'utf8'),
    { window, fetch, console, setTimeout, document: { documentElement: { lang: 'bg' } } });
  return window.ForecastCore;
}

test('load: median of the hours around now; the added hours are not given to the page', async () => {
  const asked = [];
  const data = await core(asked, ANSWER).load('https://x/v1/forecast?latitude=1&longitude=2&current=temperature_2m,weather_code&daily=sunrise');
  assert.match(asked[0], /hourly=temperature_2m,weather_code&models=/);
  assert.strictEqual(data.current.temperature_2m, -4.05);
  assert.strictEqual(data.current.weather_code, 85);
  assert.strictEqual(data.hourly.temperature_2m, undefined);
});

test('load: hours the page asks for stay', async () => {
  const asked = [];
  const data = await core(asked, ANSWER).load('https://x/v1/forecast?current=temperature_2m,weather_code&hourly=temperature_2m');
  assert.match(asked[0], /hourly=weather_code,temperature_2m&/);
  assert.strictEqual(data.hourly.temperature_2m.length, 2);
  assert.strictEqual(data.hourly.weather_code, undefined);
});

test('now: one value per place; the last hour alone and one model missing still give a number', async () => {
  const last = JSON.parse(JSON.stringify(ANSWER));
  Object.values(last.hourly).forEach(list => list.pop());
  delete last.hourly.temperature_2m_ecmwf_ifs;
  const list = await core([], [ANSWER, last]).now([{ latitude: 1, longitude: 2 }, { latitude: 3, longitude: 4 }], 'temperature_2m,weather_code');
  assert.deepStrictEqual(Array.from(list, item => item.temperature_2m), [-4.05, -3.05]);
});

test('load: the wind of the moment also asks for the hours, on every page', async () => {
  const asked = [];
  const windy = JSON.parse(JSON.stringify(ANSWER));
  Object.assign(windy.current, { wind_speed_10m: 4, wind_gusts_10m: 26 });
  Object.assign(windy.hourly, { wind_speed_10m_ecmwf_ifs: [4, 4], wind_speed_10m_icon_seamless: [11, 11], wind_speed_10m_gfs_seamless: [10, 10],
    wind_gusts_10m_ecmwf_ifs: [26, 26], wind_gusts_10m_icon_seamless: [45, 44] });
  const data = await core(asked, windy).load('https://x/v1/forecast?current=wind_speed_10m,wind_gusts_10m&daily=sunrise');
  assert.match(asked[0], /hourly=wind_speed_10m,wind_gusts_10m&/);
  assert.strictEqual(data.current.wind_speed_10m, 10);
  assert.strictEqual(data.current.wind_gusts_10m, 45);
});

test('load: the humidity of the moment is a whole percent', async () => {
  const damp = JSON.parse(JSON.stringify(ANSWER));
  damp.current.relative_humidity_2m = 95;
  Object.assign(damp.hourly, { relative_humidity_2m_ecmwf_ifs: [95, 96], relative_humidity_2m_icon_seamless: [92, 93], relative_humidity_2m_gfs_seamless: [80, 81] });
  const data = await core([], damp).load('https://x/v1/forecast?current=relative_humidity_2m&daily=sunrise');
  assert.strictEqual(data.current.relative_humidity_2m, 93);
});
