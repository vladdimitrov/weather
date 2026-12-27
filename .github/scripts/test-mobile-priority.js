'use strict';
// Regression checks for server-rendered mobile-first pilot. Run: node .github/scripts/test-mobile-priority.js
const assert = require('node:assert/strict');
const { monthPage } = require('./build-storm-pages');
const { cityPage, CITIES } = require('./build-pages');
const fixture = require('./storms-data.json');
const html = monthPage(fixture, fixture.issued.slice(0,7));
assert.match(html, /mobile-storm-month/);
assert.match(html, /mobile-priority\.css\?v=\d+/);
function before(s, a, b) {
  assert.ok(s.includes(a) && s.includes(b) && s.indexOf(a) < s.indexOf(b), a + ' must precede ' + b);
}
before(html, '<h1>', 'month-forecast-lead');
before(html, 'month-forecast-lead', 'month-kp-calendar');
// (without the link to the next month, which stands above the calendar in the last 5 days of a month)
before(html.replace(/<!-- volatile --><p class="storm-intro"><strong>[\s\S]*?<!-- \/volatile -->/g, ''), 'month-kp-calendar', 'class="storm-intro"');
const testData = { ...fixture, issued: '2026-12-22', history: { '2026-12-21': 6 }, days: [{ day: '2026-12-22', kp: 2, slots: [] }, { day: '2026-12-24', kp: 5, slots: [] }], outlook: [{ day: '2027-01-03', kp: 5, ap: 48 }] };
const current = monthPage(testData, '2026-12');
assert.match(current, /Следваща очаквана магнитна буря/);
assert.match(current, /<time datetime="2026-12-24">/);
assert.match(current, /href="#([^"]+)">Подробности/);
const anchor = current.match(/href="#([^"]+)">Подробности/)[1];
assert.ok(current.includes('id="' + anchor + '"'));
const future = monthPage(testData, '2027-01');
assert.match(future, /Следваща възможна магнитна буря/);
assert.match(future, /Ориентировъчна 27-дневна прогноза/);
const quiet = monthPage({ ...testData, days: [{ day:'2026-12-22', kp:2, slots:[] }], outlook: [] }, '2026-12');
assert.match(quiet, /Няма прогнозирана магнитна буря/);
assert.match(quiet, /По наличната прогноза на NOAA до/);
assert.doesNotMatch(monthPage(testData, '2026-11'), /mobile-storm-month/);
for (const slug of ['sofia', 'plovdiv', 'pernik']) {
  const city = CITIES.find(c => c.slug === slug);
  const bg = cityPage(city, 'bg');
  assert.match(bg, /mobile-city-pilot/);
  before(bg, 'id="cityForecast"', 'class="storm-intro"');
  before(bg, 'id="cityDays"', 'id="cityNowDetails"');
  before(bg, 'id="cityDays"', 'data-share');
  assert.doesNotMatch(cityPage(city, 'en'), /mobile-city-pilot/);
}
assert.doesNotMatch(cityPage(CITIES.find(c => c.slug === 'varna'), 'bg'), /mobile-city-pilot/);
console.log('Mobile priority generator checks passed.');
