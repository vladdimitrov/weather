// /vremeto/polen/: the title of the day only on days with pollen, the usual page otherwise, the links of the city pages.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const Health = require('../../js/health-core.js');
const { pollenPage } = require('./build-health.js');

const rows = birch => [
  { slug: 'sofia', name: 'София', values: [0, 20, 12, 0, 0, null] },
  { slug: 'varna', name: 'Варна', values: [0, birch, 3, 0, 0, null] }
];

test('a day with pollen has its own title and description', () => {
  const head = Health.pollenHead(rows(240), '12 април');
  assert.strictEqual(head.title, 'Полени днес (12 април) – бреза: много високо ниво, най-много във Варна');
  assert.match(head.description, /бреза до 240 зърна\/м³ \(много високо ниво\), треви до 12 зърна\/м³ \(умерено ниво\)\./);
  const html = pollenPage(rows(240));
  assert.match(html, /<title data-title="Полени днес в България – прогноза за алергици[^"]*">Полени днес \(/);
  assert.match(html, /<meta name="description" content="Полени във въздуха днес, [^"]*" data-description="Полени във въздуха днес в България/);
});

test('low levels, zeros and missing values keep the usual title', () => {
  const zero = [{ slug: 'sofia', name: 'София', values: [0, 9, 0, 0, 0, null] }];
  assert.strictEqual(Health.pollenHead(zero, '12 април'), null);
  assert.strictEqual(Health.pollenHead([], '12 април'), null);
  const html = pollenPage(zero);
  assert.match(html, /<title>Полени днес в България/);
  assert.match(html, /Календар на полените в България по месеци/);
  assert.match(html, /кипарис/);
});

test('the Bulgarian city pages link to the pollen, Pernik stays as it is', () => {
  const read = slug => fs.readFileSync(path.join(__dirname, '..', '..', 'vremeto', slug, 'index.html'), 'utf8');
  ['sofia', 'varna', 'borovets'].forEach(slug => assert.match(read(slug), /href="\/vremeto\/polen\/"/));
  assert.doesNotMatch(read('pernik'), /href="\/vremeto\/polen\/"/);
});
