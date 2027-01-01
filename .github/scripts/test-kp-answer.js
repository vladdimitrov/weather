// node --test .github/scripts/test-kp-answer.js
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('fs');
const { MARKS, GAUGE, block, answerText } = require('./kp-answer.js');
const days = [{ day: '2026-12-27', kp: 3.67 }, { day: '2026-12-28', kp: 5 }];

test('the big line never answers: the HTML is read hours later; the sentence for Google has its date and hour', () => {
  for (const kp of [2, 6]) {
    const html = block(days, { kp, time: '2026-12-27T09:26:00.000Z' });
    assert.match(html, /<h2>Има ли магнитна буря в момента\?<\/h2>/);
    assert.match(html, /Последно измерване</);
    assert.match(html, kp === 6 ? /Към 27 декември 2026 г\., 11:26 ч\.: има умерена магнитна буря \(G2\)\. Kp индексът е/ : /Към 27 декември 2026 г\., 11:26 ч\.: няма магнитна буря, спокойно е\. Kp индексът е/);
    assert.match(html, /<div data-nosnippet><p class="kp-answer-word"/);
    assert.match(html, new RegExp(`data-kp="${kp}\\.0" data-time="2026-12-27T09:26:00\\.000Z"`));
    assert.doesNotMatch(html, />(Да|Не)[ ,<]/);
  }
});
test('the sentence is the same in the browser (js/storm-page.js)', () => {
  const js = fs.readFileSync('js/storm-page.js', 'utf8');
  assert.match(js, /day: 'numeric', month: 'long', year: 'numeric' \}\)\.format\(time\)/);
  for (const kp of [1, 4.4, 5, 6, 7, 8, 9]) for (const part of answerText(kp).replace(/^има /, '').split(', ')) assert.ok(js.includes(part), part);
  assert.match(answerText(4.67), /има слаба/); assert.match(answerText(3.67), /но активността е повишена/);
});
test('the highest Kp of today and tomorrow, a link to the page of today; no made-up value without a measurement', () => {
  const html = block(days, null);
  assert.match(html, /днес \(27 декември\) <strong[^>]*>3\.7<\/strong><\/span> · <span>утре \(28 декември\) <strong[^>]*>5\.0<\/strong>/);
  assert.match(html, /<a href="\/magnitni-buri\/dnes\/">/);
  assert.doesNotMatch(html, /data-kp|data-time/);
  assert.match(html, MARKS);
});
test('the block is the first thing under the H1, on the Bulgarian page only', () => {
  assert.match(fs.readFileSync('magnitni-buri/index.html', 'utf8'), /<\/h1>\n\s*<!-- kp-now:start -->/);
  for (const page of ['en/magnitni-buri', 'de/magnitni-buri', 'pl/burze-magnetyczne']) assert.doesNotMatch(fs.readFileSync(`${page}/index.html`, 'utf8'), /kp-now|kp-answer/);
});
test('the month page: under the page of today, only when it is given', () => {
  const html = block(days, null, { url: '/magnitni-buri/yanuari-2027/', title: 'януари 2027' });
  assert.match(html, /днес по часове →<\/a><\/p>\n\s*<p><a href="\/magnitni-buri\/yanuari-2027\/">Магнитни бури януари 2027 по дни →<\/a><\/p>/);
  assert.doesNotMatch(block(days, null), /по дни →|undefined/);
});
test('the arc stays on the Bulgarian page, in a box of its own; the translations keep one Kp box', () => {
  const bg = fs.readFileSync('magnitni-buri/index.html', 'utf8');
  assert.match(bg, GAUGE);
  assert.equal(bg.match(/id="stormGauge"/g).length, 1);
  assert.match(fs.readFileSync('js/storm-page.js', 'utf8'), /\$\('stormGauge'\)/);
  for (const page of ['en/magnitni-buri', 'de/magnitni-buri', 'pl/burze-magnetyczne']) {
    const html = fs.readFileSync(`${page}/index.html`, 'utf8');
    assert.doesNotMatch(html, /kp-gauge|stormGauge/);
    assert.equal(html.match(/id="stormNow"/g).length, 1);
  }
});
