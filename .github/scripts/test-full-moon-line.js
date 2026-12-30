// The next full moon on the Bulgarian storm pages (fullMoonLine in build-storm-pages.js).
// node --test .github/scripts/test-full-moon-line.js
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('fs');
const path = require('path');
const { fullMoonLine, dayPage, monthPage } = require('./build-storm-pages.js');

const data = { issued: '2026-12-30', updated: '2026-12-30T06:00:00Z', days: ['2026-12-30', '2026-12-31', '2027-01-01'].map(day => ({ day, kp: 3, slots: [] })), outlook: [{ day: '2027-01-15', ap: 5, kp: 2 }], history: { '2026-11-07': 5 } };
const count = html => (html.match(/full-moon-line/g) || []).length;

test('more than 10 days ahead: the date, the hour in Sofia and the link', () => {
  assert.match(fullMoonLine('2026-12-30'), /<!-- volatile --><p class="storm-updated full-moon-line" style="[^"]*"><a href="\/luna\/pylnolunie\/">Следващо пълнолуние: 22 януари 2027 г\., 14:17 ч\. \(суперлуна\) →<\/a><\/p><!-- \/volatile -->/);
});
test('from 10 days before until the day itself: when to watch, and the Moon does not cause storms', () => {
  assert.doesNotMatch(fullMoonLine('2027-01-11'), /не предизвиква/);
  for (const day of ['2027-01-12', '2027-01-22']) assert.match(fullMoonLine(day), /Суперлуна на 22 януари в 14:17 ч\. – <a href="\/luna\/pylnolunie\/#superluna">.*Луната не предизвиква магнитни бури/);
});
test('the day after: the next one; every day of two years has a full moon today or later', () => {
  assert.doesNotMatch(fullMoonLine('2027-01-23'), /януари/);
  for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2029, 0, 1); t += 86400000) assert.notEqual(fullMoonLine(new Date(t).toISOString().slice(0, 10)), '');
});
test('on /dnes/ and on this and the next month, once; not on /utre/, the translations and the archive', () => {
  assert.equal(count(dayPage(data, 0)), 1);
  assert.equal(count(monthPage(data, '2026-12')), 1);
  assert.equal(count(monthPage(data, '2027-01')), 1);
  assert.equal(count(dayPage(data, 1)), 0);
  assert.equal(count(dayPage(data, 0, 'en')), 0);
  assert.equal(count(monthPage(data, '2026-11')), 0);
});
test('on the hub, once, and not in its translations', () => {
  const read = file => fs.readFileSync(path.join(__dirname, '../..', file), 'utf8');
  assert.equal(count(read('magnitni-buri/index.html')), 1);
  for (const file of ['en/magnitni-buri/index.html', 'nl/magnetische-stormen/index.html', 'pl/burze-magnetyczne/index.html']) assert.equal(count(read(file)), 0, file);
});
