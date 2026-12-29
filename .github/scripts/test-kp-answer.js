// node --test .github/scripts/test-kp-answer.js
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('fs');
const { MARKS, block } = require('./kp-answer.js');
const days = [{ day: '2026-12-27', kp: 3.67 }, { day: '2026-12-28', kp: 5 }];

test('the last measurement with its hour in Sofia, never an answer: the HTML is read hours later', () => {
  for (const kp of [2, 6]) {
    const html = block(days, { kp, time: '2026-12-27T09:26:00.000Z' });
    assert.match(html, /<h2>Има ли магнитна буря в момента\?<\/h2>/);
    assert.match(html, /Последно измерване</);
    assert.match(html, /27 декември, 11:26 ч\./);
    assert.match(html, new RegExp(`data-kp="${kp}\\.0" data-time="2026-12-27T09:26:00\\.000Z"`));
    assert.doesNotMatch(html, />(Да|Не)[ ,<]/);
  }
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
