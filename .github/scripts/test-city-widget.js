// The city widget of other sites: its data (build-widget-data.js) and what the card shows (widget/city.js).
// node --test .github/scripts/test-city-widget.js
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('fs');
const path = require('path');
const { build, pageDays } = require('./build-widget-data.js');
const { view, TEXTS, ICONS, airLevel, kpLevel, sofiaDay } = require('../../widget/city.js');
const CITIES = require('./bg-cities.js');

const card = (date, status, range, rain) => `<a class="kp-day city-day" href="/weather/?city=X&date=${date}" title="x"><span class="city-day-temp">${range}</span>
  <span class="kp-day-status">${status}</span>${rain == null ? '' : `<span class="city-day-rain" title="x">${rain}% · 0.4 mm</span>`}</a>`;
const PAGE = card('2026-12-30', 'Облачно', '−2° / 9°', 0) + card('2026-12-31', 'Сняг', '−12° / −3°', 90) + card('2027-01-01', 'Ясно', '0° / 11°') + card('2027-01-02', 'Дъжд', '1° / 4°', 80);
const AIR = { time: '2026-12-30T04:00', rows: [{ slug: 'sofia', aqi: 30, dayAqi: 68, time: '2026-12-30T04:00' }] };
const STORMS = { days: [{ day: '2026-12-30', kp: 4.33 }, { day: '2026-12-31', kp: 5.67 }] };
const data = build(() => PAGE, AIR, STORMS);

test('the days are read from the page: minus signs, a day without a chance of rain', () => {
  assert.deepEqual(data.days.sofia, [['2026-12-30', 'cloud', -2, 9, 0], ['2026-12-31', 'snow', -12, -3, 90], ['2027-01-01', 'sun', 0, 11, null], ['2027-01-02', 'rain', 1, 4, 80]]);
});
test('a page without a forecast or with an unknown text stops the build, so the old file stays', () => {
  assert.throws(() => pageDays('<div>Зареждане…</div>'), /no forecast/);
  assert.throws(() => pageDays(PAGE.replace('Облачно', 'Нещо'), 'x'), /cannot be read/);
});
test('the published file: all places, texts and icons for every condition', () => {
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/widget-bg.json'), 'utf8'));
  for (const list of [file.names, file.days]) assert.deepEqual(Object.keys(list), CITIES.map(city => city.slug));
  for (const lang of ['bg', 'en']) assert.deepEqual(Object.keys(TEXTS[lang].sky), Object.keys(ICONS));
  for (const days of Object.values(file.days)) for (const day of days) assert.ok(ICONS[day[1]], day[1]);
});
test('today, tomorrow and the day after, the air and Kp of today', () => {
  const v = view(data, 'sofia', '2026-12-30', 'bg');
  assert.deepEqual(v.days.map(day => [day.name, day.range, day.sky]), [['Днес', '−2° / 9°', 'Облачно'], ['Утре', '−12° / −3°', 'Сняг'], ['петък', '0° / 11°', 'Ясно']]);
  assert.deepEqual(v.air, { level: 3, text: 'лош' });
  assert.deepEqual(v.kp, { level: 'active', text: 'Kp 4,3 · повишено' });
  assert.equal(view(data, 'sofia', '2026-12-30', 'en').kp.text, 'Kp 4.3 · active');
});
test('no air for the place: no row', () => assert.equal(view(data, 'uzana', '2026-12-30', 'bg').air, null));
test('after midnight, before the morning run: the new day first, no air of the day before', () => {
  const v = view(data, 'sofia', '2026-12-31', 'bg');
  assert.deepEqual(v.days.map(day => day.name), ['Днес', 'Утре', 'събота']);
  assert.equal(v.air, null);
  assert.equal(v.kp.level, 'storm');
});
test('a forecast more than two days old is not shown', () => {
  assert.equal(view(data, 'sofia', '2027-01-01', 'bg').days.length, 2);
  for (const day of ['2027-01-02', '2027-02-01', '2026-12-29']) assert.deepEqual(view(data, 'sofia', day, 'bg'), { days: [], air: null, kp: null });
});
test('without air and storm data the weather is still there', () => {
  const v = view(build(() => PAGE, null, null), 'sofia', '2026-12-30', 'bg');
  assert.equal(v.days.length, 3);
  assert.deepEqual([v.air, v.kp], [null, null]);
});
test('the levels are those of the air page and of the Kp widget', () => {
  assert.deepEqual([0, 19, 20, 40, 60, 80, 100, 300].map(airLevel), [0, 0, 1, 2, 3, 4, 5, 5]);
  assert.deepEqual([3.4, 3.7, 4.4, 4.5, 9].map(kpLevel), ['calm', 'active', 'active', 'storm', 'storm']);
});
test('the title takes the right preposition', () => {
  assert.deepEqual(['Банско', 'Варна', 'Алеко, Витоша', 'Рилските езера'].map(TEXTS.bg.title), ['Времето в Банско', 'Времето във Варна', 'Времето на Алеко, Витоша', 'Времето на Рилските езера']);
});
test('the day changes at midnight in Sofia', () => assert.equal(sofiaDay(new Date('2026-12-30T22:30:00Z')), '2026-12-31'));
