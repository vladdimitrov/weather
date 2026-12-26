// What Google may quote from the Bulgarian 10- and 14-day pages must not age (build-forecast.js, isDays): it keeps its copy
// for a week or more. Pernik keeps its old texts.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { CITIES } = require('./build-pages');
const ROOT = path.join(__dirname, '../..');
const read = (slug, days) => fs.readFileSync(path.join(ROOT, 'vremeto', slug, `${days}-dni/index.html`), 'utf8');
const list = CITIES.filter(city => city.slug !== 'pernik').flatMap(city => ['10', '14'].map(days => [city.slug, days]));

test('the sentences with dates are not for the snippet, the description has no numbers of the day', () => {
  list.forEach(([slug, days]) => {
    const html = read(slug, days), name = `${slug}/${days}-dni`;
    const lead = html.match(/<p[^>]*id="cityLead"[^>]*>([\s\S]*?)<\/p>/);
    assert.match(lead[1], /^(<span data-nosnippet>[^<]+<\/span>)?$/, name);
    const summary = html.match(/<p class="city-summary">([\s\S]*?)<\/p>/);
    if (summary) assert.match(summary[1], /^<span data-nosnippet>[^<]+<\/span>$/, name);
    const description = html.match(/<meta name="description" content="([^"]*)"/)[1];
    assert.doesNotMatch(description, /Днес:|Утре:|код на НИМХ/, name);
    assert.ok(description.includes(`${days}-дневна прогноза за времето`), name);
  });
});
test('Pernik is unchanged', () => assert.doesNotMatch(read('pernik', '10'), /data-nosnippet/));
test('the Dutch page of Málaga has 14 days and a description without the numbers of the day', () => {
  const html = fs.readFileSync(path.join(ROOT, 'nl/europa/spain/malaga/index.html'), 'utf8');
  assert.match(html, /id="cityForecast"[^>]* data-days="14"/);
  assert.match(html, /<title>Weer Málaga – 14-daagse/);
  assert.doesNotMatch(html.match(/<meta name="description" content="([^"]*)"/)[1], /Vandaag:|Morgen:/);
});

test('the pages of the top destinations have 14 days; the German islands are "auf", with their own time zone', () => {
  const read = file => fs.readFileSync(path.join(ROOT, file, 'index.html'), 'utf8');
  for (const file of ['europe/turkey/istanbul', 'europe/greece/thessaloniki']) {
    const html = read(file);
    assert.match(html, /id="cityForecast"[^>]*data-days="14"/);
    assert.match(html, /<title>Времето в (Истанбул|Солун) – днес, утре и прогноза за 14 дни/);
  }
  for (const [slug, name] of [['palma', 'Mallorca'], ['tenerife', 'Teneriffa'], ['gran-canaria', 'Gran Canaria'], ['fuerteventura', 'Fuerteventura']]) {
    const html = read(`de/europe/spain/${slug}`);
    assert.match(html, /id="cityForecast"[^>]*data-days="14"/);
    assert.match(html, new RegExp(`<title>Wetter ${name} – 14-Tage`));
    assert.doesNotMatch(html, new RegExp(`\\bin ${name}\\b`));
    assert.doesNotMatch(html, /<meta name="robots" content="noindex/);
  }
  const { zoneOf } = require('./europe-zones.js');
  assert.equal(zoneOf('ES', 'tenerife'), 'Atlantic/Canary');
  assert.equal(zoneOf('ES', 'malaga'), 'Europe/Madrid');
});
