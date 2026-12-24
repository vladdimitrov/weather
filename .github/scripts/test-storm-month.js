// node --test .github/scripts/test-storm-month.js
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { monthPage } = require('./build-storm-pages.js');

const slots = (kp, at) => Array.from({ length: 8 }, (_, i) => { const h = n => String((2 + n * 3) % 24).padStart(2, '0') + ':00'; return [h(i), h(i + 1), i === at ? kp : 1]; });
const day = (d, kp, at = 1) => ({ day: d, kp, slots: slots(kp, at) });
const make = (days, history = {}, updated = '2026-12-23T16:31:20Z') => ({ issued: '2026-12-23', updated, days, outlook: [], history });
const description = html => html.match(/<meta name="description" content="([^"]*)"/)[1];

test('one storm ahead: peak and the day after', () => {
  const html = monthPage(make([day('2026-12-23', 2), day('2026-12-24', 5), day('2026-12-25', 3.67)]), '2026-12');
  assert.equal(description(html), 'Опасни дни (магнитни бури) през декември 2026: 24 декември (Kp до 5.0), пик 5–8 ч.; 25 декември – повишена активност, без буря. Kp индекс по дни от NOAA.');
  assert.match(html, /<!-- volatile --><meta name="description"/);
  assert.match(html, /<title>Магнитни бури декември 2026 година – буря на 24 декември</);
});
test('an earlier storm too: the peak says which day; no day after: no double full stop', () => {
  const text = description(monthPage(make([day('2026-12-23', 2), day('2026-12-24', 2), day('2026-12-25', 6, 7)], { '2026-12-05': 5 }), '2026-12'));
  assert.match(text, /5 и 25 декември \(Kp до 6\.0\), пик на 25 декември 23–2 ч\. Kp/);
});
test('two storm days in a row: the first day without a storm after them', () => {
  assert.match(description(monthPage(make([day('2026-12-23', 5), day('2026-12-24', 5), day('2026-12-25', 2)]), '2026-12')), /пик на 23 декември 5–8 ч\.; 25 декември – без буря\./);
});
test('a measured storm only: the old text, no forecast peak', () => {
  const text = description(monthPage(make([day('2026-12-23', 2), day('2026-12-24', 2)], { '2026-12-05': 5 }), '2026-12'));
  assert.equal(text, 'Опасни дни (магнитни бури) през декември 2026: 5 декември (Kp до 5.0). Kp индекс за всеки ден по данни и прогноза на NOAA.');
});
test('the time of the data in Sofia, winter and summer; nothing made up without it; not in the archive', () => {
  const days = [day('2026-12-23', 2), day('2026-12-24', 2)];
  const html = monthPage(make(days), '2026-12');
  assert.match(html, /Обновено: <time datetime="2026-12-23T18:31:00\+02:00">23 декември, 18:31 ч\.<\/time>/);
  assert.match(html, /"dateModified":"2026-12-23T18:31:00\+02:00"/);
  assert.match(monthPage(make(days, {}, '2026-07-01T16:31:00Z'), '2026-12'), /T19:31:00\+03:00/);
  const without = monthPage(make(days, {}, ''), '2026-12');
  assert.doesNotMatch(without, /Обновено: <time/);
  assert.match(without, /"dateModified":"2026-12-23"/);
  assert.doesNotMatch(monthPage(make(days, { '2026-11-07': 5 }), '2026-11'), /Обновено: <time/);
});
test('a quiet month: the Kp 4 days ahead in the card and with their own headings, and the days the forecast does not reach', () => {
  const data = make([day('2026-12-23', 2), day('2026-12-24', 2), day('2026-12-25', 2)]);
  data.outlook = [['2027-01-01', 3], ['2027-01-10', 4], ['2027-01-11', 4], ['2027-01-16', 2]].map(([d, kp]) => ({ day: d, kp, ap: 5 }));
  const html = monthPage(data, '2027-01');
  assert.match(html, /Най-активни дни: <strong>10 и 11 януари<\/strong> \(Kp 4, без буря\)/);
  assert.match(html, /<h3 id="aktiven-10-yanuari">10 януари 2027 г\. – Kp 4, повишена активност, без буря<\/h3>/);
  assert.match(html, /За 17–31 януари прогнозата още не стига/);
  assert.match(html, /<title>Магнитни бури януари 2027 година – календар по дни</);
});
test('a storm in the month: its own section only, no list of the active days', () => {
  const data = make([day('2027-01-01', 4), day('2027-01-02', 6), day('2027-01-03', 4)]);
  data.issued = '2027-01-01';
  const html = monthPage(data, '2027-01');
  assert.match(html, /<title>Магнитни бури януари 2027 година – буря на 2 януари</);
  assert.match(html, /id="buria-2-yanuari"/);
  assert.doesNotMatch(html, /Най-активни дни/);
});
test('the archive has neither the active days nor the days not reached', () => {
  const html = monthPage(make([day('2026-12-23', 2)], { '2026-11-07': 4 }), '2026-11');
  assert.doesNotMatch(html, /Най-активни дни|прогнозата още не стига/);
});
