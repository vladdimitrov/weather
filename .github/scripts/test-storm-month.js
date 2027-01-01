// node --test .github/scripts/test-storm-month.js
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { monthPage, comingMonth } = require('./build-storm-pages.js');

const slots = (kp, at) => Array.from({ length: 8 }, (_, i) => { const h = n => String((2 + n * 3) % 24).padStart(2, '0') + ':00'; return [h(i), h(i + 1), i === at ? kp : 1]; });
const day = (d, kp, at = 1) => ({ day: d, kp, slots: slots(kp, at) });
const make = (days, history = {}, updated = '2026-12-23T16:31:20Z') => ({ issued: '2026-12-23', updated, days, outlook: [], history });
const description = html => html.match(/<meta name="description" content="([^"]*)"/)[1];
const title = html => html.match(/<title>([^<]*)</)[1];

test('one storm ahead: peak and the day after', () => {
  const html = monthPage(make([day('2026-12-23', 2), day('2026-12-24', 5), day('2026-12-25', 3.67)]), '2026-12');
  assert.equal(description(html), 'Опасни дни (магнитни бури) през декември 2026: 24 декември (Kp до 5.0), пик 5–8 ч.; 25 декември – повишена активност, без буря. Kp индекс по дни от NOAA.');
  assert.match(html, /<!-- volatile --><meta name="description"/);
  assert.match(html, /<title>Магнитни бури декември 2026 година – буря на 24 декември</);
});
test('an earlier storm too: the peak says which day; no day after: no double full stop', () => {
  const text = description(monthPage(make([day('2026-12-23', 2), day('2026-12-24', 2), day('2026-12-25', 6, 7)], { '2026-12-05': 5 }), '2026-12'));
  assert.match(text, /: 25 декември \(Kp до 6\.0\), пик 23–2 ч\. Измерена буря: 5 декември \(Kp до 5\.0\)\. Kp/);
});
test('two storm days in a row: the first day without a storm after them', () => {
  assert.match(description(monthPage(make([day('2026-12-23', 5), day('2026-12-24', 5), day('2026-12-25', 2)]), '2026-12')), /пик на 23 декември 5–8 ч\.; 25 декември – без буря\./);
});
test('storms on both sides of the turn of the month: each page names the peak of its own storm', () => {
  const data = { ...make([day('2026-12-31', 5, 7), day('2027-01-01', 5, 1), day('2027-01-02', 2)]), issued: '2026-12-31' };
  const january = monthPage(data, '2027-01');
  assert.match(description(january), /: 1 януари \(Kp до 5\.0\), пик 5–8 ч\.; 2 януари – без буря\./);
  assert.match(january, /Пик: 05:00–08:00 ч\./);
  assert.match(description(monthPage(data, '2026-12')), /: 31 декември \(Kp до 5\.0\), пик 23–2 ч\./);
});
test('a month that is not over links to the page of now with the words of the search; the archive has them in its card', () => {
  const data = make([day('2026-12-23', 2), day('2026-12-24', 5), day('2026-12-25', 2)], { '2026-11-05': 5 });
  const link = /<a href="\/magnitni-buri\/">магнитни бури в момента<\/a>/g;
  assert.equal(monthPage(data, '2026-12').match(link).length, 1);
  assert.equal(monthPage(data, '2026-11').match(link).length, 1);
});
test('a measured storm only: named as measured, nothing to come in the title', () => {
  const html = monthPage(make([day('2026-12-23', 2), day('2026-12-24', 2)], { '2026-12-05': 5 }), '2026-12');
  assert.equal(description(html), 'Опасни дни (магнитни бури) през декември 2026: без очаквана буря до 24 декември. Измерена буря: 5 декември (Kp до 5.0). Kp индекс по дни от NOAA.');
  assert.equal(title(html), 'Магнитни бури декември 2026 година – прогноза и календар по дни');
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
  assert.match(html, /<title>Магнитни бури януари 2027 година – прогноза и календар по дни</);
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
// 27 Dec 2026, owner: the title still said "буря на 23 и 24 декември" on 27 Dec
test('title: a storm of the 27-day outlook only is a possible one; the 3-day forecast comes before it', () => {
  const data = make([day('2026-12-23', 2), day('2026-12-24', 2)], { '2026-12-05': 5 });
  data.outlook = [{ day: '2026-12-30', kp: 5, ap: 20 }];
  assert.equal(title(monthPage(data, '2026-12')), 'Магнитни бури декември 2026 година – възможна буря на 30 декември');
  data.days[1] = day('2026-12-24', 5);
  const html = monthPage(data, '2026-12');
  assert.equal(title(html), 'Магнитни бури декември 2026 година – буря на 24 декември');
  assert.match(description(html), /Измерена буря: 5 декември \(Kp до 5\.0\)\. Възможна буря по 27-дневната прогноза: 30 декември\./);
  assert.match(html, /<meta property="og:title" content="Магнитни бури декември 2026 година – буря на 24 декември/);
});
test('title: the day after the storm, also with the data of the day before; no data; the archive keeps its storms', () => {
  const quiet = 'година – прогноза и календар по дни';
  const data = make([day('2026-12-23', 5), day('2026-12-24', 2)], { '2026-11-07': 5, '2026-11-08': 5 });
  assert.equal(title(monthPage(data, '2026-12', '2026-12-23')), 'Магнитни бури декември 2026 година – буря на 23 декември');
  assert.equal(title(monthPage(data, '2026-12', '2026-12-24')), `Магнитни бури декември 2026 ${quiet}`);
  assert.equal(title(monthPage(make([]), '2027-01')), `Магнитни бури януари 2027 ${quiet}`);
  assert.equal(title(monthPage(data, '2026-11')), 'Магнитни бури ноември 2026 година – буря на 7 и 8 ноември');
});
test('the answer right under the H1: measured, expected and possible storms kept apart; none in the archive', () => {
  const answer = html => (html.match(/<\/h1>\s*<p class="storm-intro month-answer">(.*?)<\/p>/) || [])[1];
  const start = 'Магнитни бури през декември 2026 г. по дни: ';
  const quiet = [day('2026-12-23', 2), day('2026-12-24', 2)];
  assert.equal(answer(monthPage(make(quiet, { '2026-12-05': 5, '2026-12-06': 5.67 }), '2026-12')), start + 'измерени на 5 и 6 декември (Kp до 5.7). До 24 декември не се очаква буря.');
  assert.equal(answer(monthPage(make(quiet), '2026-12')), start + 'не се очаква буря до 24 декември (прогноза на NOAA).');
  const data = make([day('2026-12-23', 2), day('2026-12-24', 5)], { '2026-12-05': 5 });
  data.outlook = [{ day: '2026-12-30', kp: 5, ap: 48 }];
  const html = monthPage(data, '2026-12');
  assert.equal(answer(html), start + 'очаква се буря на 24 декември (Kp до 5.0); възможна буря на 30 декември по 27-дневната прогноза на NOAA; измерена на 5 декември (Kp до 5.0).');
  assert.equal(html.split('г. по дни:').length, 2); // said once, not again below the calendar
  assert.match(html, /<p class="storm-intro">За изминалите дни/);
  // the storm day is over, the data are of the day before: not "expected" any more
  assert.doesNotMatch(answer(monthPage(make([day('2026-12-23', 5), day('2026-12-24', 2)]), '2026-12', '2026-12-24')), /очаква се|измерен/);
  assert.match(answer(monthPage(make([]), '2027-01')), /още не стига дотук/);
  const archive = monthPage(make(quiet, { '2026-11-07': 5 }), '2026-11');
  assert.equal(answer(archive), undefined);
  assert.match(archive, /<p class="storm-intro">Магнитни бури през ноември 2026 г\. по дни: магнитна буря \(Kp 5 и повече\) на 7 ноември/);
});
// 29 Dec 2026, owner: the CTR of the month page fell while its impressions stayed
test('only a possible storm: the days to watch and what the page has, no "not measured" for a month not begun', () => {
  const data = make([day('2026-12-29', 2), day('2026-12-30', 2)]);
  data.issued = '2026-12-29';
  data.outlook = [['2027-01-19', 4], ['2027-01-20', 6]].map(([d, kp]) => ({ day: d, kp, ap: 20 }));
  const text = description(monthPage(data, '2027-01'));
  assert.equal(text, 'Опасни дни (магнитни бури) през януари 2027: възможна буря на 20 януари, повишена активност на 19 януари (прогноза на NOAA). Вижте очакваната сила за всеки ден, а за днес и утре – и по часове.');
  data.history = { '2027-01-02': 5 };
  assert.match(description(monthPage(data, '2027-01')), /възможна буря на 20 януари.*Измерена буря: 2 януари/);
});
test('the month for the hub: the next one only in the last 5 days', () => {
  const at = issued => comingMonth({ issued, days: [], outlook: [] });
  assert.equal(at('2026-12-26'), '');
  assert.equal(at('2026-12-27'), '2027-01');
  assert.equal(at('2027-01-01'), '');
  assert.equal(at('2027-02-24'), '2027-03');
});
