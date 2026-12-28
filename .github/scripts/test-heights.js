// The choice of a height over the forecast of the ski resorts (heightChoice in build-pages.js, js/city-forecast.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { heightChoice, elevationAttr } = require('./build-pages.js');

const read = file => fs.readFileSync(path.join(__dirname, '..', '..', file), 'utf8');

test('the published pages have the choice of the generator, before the forecast', () => {
  [['vremeto/bansko/index.html', 'bansko', 'bg'], ['en/vremeto/borovets/index.html', 'borovets', 'en'], ['ro/vremea/bansko/index.html', 'bansko', 'ro'], ['vremeto/rilski-ezera/index.html', 'rilski-ezera', 'bg']].forEach(([file, slug, lang]) => {
    const block = heightChoice(slug, lang);
    assert.ok(block, slug);
    assert.ok(read(file).includes(`${block}    <div class="city-forecast" id="cityForecast"`), file);
  });
});

test('one height is chosen: that of the page, without coordinates of its own', () => {
  const buttons = heightChoice('bansko', 'bg').match(/<button[^>]*>/g);
  assert.strictEqual(buttons.length, 3);
  assert.deepStrictEqual(buttons.map(b => b.includes('aria-pressed="true"')), [true, false, false]);
  assert.deepStrictEqual(buttons.map(b => b.includes('data-elevation')), [false, true, true]);
});

test('no choice where there is only one height, nor in a town', () => {
  assert.strictEqual(heightChoice('semkovo', 'bg'), '');
  assert.strictEqual(heightChoice('sofia', 'bg'), '');
  assert.doesNotMatch(read('vremeto/sofia/index.html'), /id="cityHeights"/);
});

test('Panichishte: the forecast is for the resort, on all its pages', () => {
  assert.strictEqual(elevationAttr('panichishte'), ' data-elevation="1350"');
  assert.strictEqual(elevationAttr('bansko'), '');
  ['', '10-dni/', '14-dni/'].forEach(sub => assert.match(read(`vremeto/panichishte/${sub}index.html`), /id="cityForecast"[^>]* data-elevation="1350"/));
});
