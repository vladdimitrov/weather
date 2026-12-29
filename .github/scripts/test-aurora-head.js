// The aurora question in the titles of the German, Dutch and English storm pages (aurora-head.js): node --test .github/scripts/test-aurora-head.js
const test = require('node:test');
const assert = require('node:assert');
const { aurora, hub } = require('./aurora-head.js');
const { auroraDays } = require('./build-storm-pages.js');
const FROM = ['01', '04', '07', '10', '13', '16', '19', '22'];
const day = (iso, kps) => ({ day: iso, kp: Math.max(...kps), slots: kps.map((kp, i) => [`${FROM[i]}:00`, `${String((Number(FROM[i]) + 3) % 24).padStart(2, '0')}:00`, kp]) });
const quiet = [2, 2, 2, 2, 2, 2, 2, 2];
const evening = [2, 2, 2, 3, 4, 5, 6.67, 6];

test('a quiet forecast and a Kp 5 storm give no question', () => {
  assert.equal(aurora('de', [day('2027-01-20', quiet), day('2027-01-21', quiet)]), null);
  assert.equal(aurora('nl', [day('2027-01-20', [2, 2, 2, 2, 2, 2, 5.33, 2]), day('2027-01-21', quiet)]), null);
});
test('a storm at noon is not an aurora tonight', () => assert.equal(aurora('de', [day('2027-01-20', [2, 2, 2, 7, 7, 2, 2, 2]), day('2027-01-21', quiet)]), null));
test('a strong storm in the evening', () => {
  const now = aurora('de', [day('2027-01-20', evening), day('2027-01-21', quiet)]);
  assert.equal(now.title, 'Polarlichter heute Abend? Sonnensturm Kp 7 am 20. Januar');
  assert.match(now.description, /19–22 Uhr/);
  assert.equal(aurora('nl', [day('2027-01-20', evening), day('2027-01-21', quiet)]).title, 'Noorderlicht vanavond? Magnetische storm Kp 7 op 20 januari');
});
test('after midnight counts for the night before', () => assert.match(aurora('de', [day('2027-01-20', quiet), day('2027-01-21', [8, 7, 2, 2, 2, 2, 2, 2])]).title, /heute Abend.*Kp 8 am 20\. Januar/));
test('tomorrow night', () => assert.match(aurora('nl', [day('2027-01-20', quiet), day('2027-01-21', evening), day('2027-01-22', quiet)]).title, /^Noorderlicht morgenavond/));
test('short summer nights: 19-22 h is daylight', () => assert.equal(aurora('de', [day('2027-06-20', [2, 2, 2, 2, 2, 2, 8, 2]), day('2027-06-21', quiet)]), null));
test('titles and descriptions fit', () => ['de', 'nl', 'en'].forEach(lang => [6, 7, 8, 9].forEach(kp => [0, 1].forEach(i => {
  const days = [day('2027-09-20', quiet), day('2027-09-21', quiet), day('2027-09-22', quiet)]; days[i] = day(days[i].day, [2, 2, 2, 2, 2, 2, kp, 2]);
  const now = aurora(lang, days); assert.ok(now.title.length <= 70, now.title); assert.ok(now.description.length <= 165, now.description);
}))));
// the slots of the data are Sofia time: 02:00 in winter and 03:00 in summer are 00 UTC
const sofia = (iso, first, kps) => ({ day: iso, kp: Math.max(...kps), slots: kps.map((kp, i) => [first + i * 3, kp]).map(([h, kp]) => [`${String(h % 24).padStart(2, '0')}:00`, `${String((h + 3) % 24).padStart(2, '0')}:00`, kp]) });
test('English: UK time in winter', () => {
  const now = aurora('en', auroraDays('en', [sofia('2027-01-20', 2, [2, 2, 2, 2, 2, 2, 7, 2]), sofia('2027-01-21', 2, quiet)]));
  assert.equal(now.title, 'Northern lights tonight? Kp 7 storm forecast, UK and Ireland');
  assert.match(now.description, /tonight \(20 January\).*18:00–21:00 UK time/);
  assert.equal(aurora('en', auroraDays('en', [sofia('2027-01-20', 2, [2, 2, 2, 8, 2, 2, 5.33, 2]), sofia('2027-01-21', 2, quiet)])), null);
});
test('English: in summer time the slot of midnight in Sofia is 22:00 of the day before in the UK', () => {
  const now = aurora('en', auroraDays('en', [sofia('2027-09-20', 0, quiet), sofia('2027-09-21', 0, [8, 2, 2, 2, 2, 2, 2, 2]), sofia('2027-09-22', 0, quiet)]));
  assert.match(now.description, /tonight \(20 September\)\? NOAA forecasts Kp 8, strongest 22:00–01:00 UK time/);
});
test('the hub goes back to the ordinary page by itself', () => {
  const html = '<title>A</title>\n<meta name="description" content="D">\n<meta property="og:title" content="A">\n<meta property="og:description" content="D">\n    <p class="storm-intro" data-i18n="intro">I</p>\n<p>x</p>\n';
  const base = { title: 'A', ogTitle: 'A', description: 'D' };
  const calm = [day('2027-01-20', quiet)], storm = [day('2027-01-20', evening), day('2027-01-21', quiet)];
  const first = hub(html, 'de', calm, base), then = hub(first, 'de', storm, base);
  assert.match(then, /id="auroraNow"/);
  assert.equal(hub(then, 'de', storm, base), then);
  assert.equal(hub(then, 'de', calm, base), first);
  assert.equal(hub(html, 'fr', storm, base), html);
});
