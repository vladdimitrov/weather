'use strict';
// Builds /js/site-places.json: the Bulgarian places that have a page (bg-cities.js), for the place search
// (js/city-search.js). The Open-Meteo geocoder does not know many of them (Рилските езера, Паничище, Узана,
// Картала, Цигов чарк, Осогово) and gives other villages for "Алеко" (22 Dec 2026, owner).
// Run it after a change of bg-cities.js: node .github/scripts/build-site-places.js   (CI checks that it was run)
const fs = require('fs');
const path = require('path');
const CITIES = require('./bg-cities.js');
const OUTDOOR = require('./bg-outdoor.js');   // peaks and huts: only for the search
const I18N = require('./i18n.js');

// Other names people type
const ALIASES = {
  'rilski-ezera': ['Седемте рилски езера', '7 рилски езера', 'хижа Рилски езера', 'Rila Lakes', '7 Rila Lakes', 'Rilski ezera'],
  uzana: ['хижа Узана'], aleko: ['хижа Алеко', 'Aleko Vitosha'], kartala: ['Бодрост', 'Bodrost'], malyovitsa: ['Malyovitza', 'Maliovitsa'],
  'slanchev-bryag': ['Slanchev bryag'], 'zlatni-pyasatsi': ['Zlatni pyasatsi']
};
// places where /weather/ shows the note for the mountain, as for the peaks and huts
const MOUNTAIN = new Set(['rilski-ezera', 'aleko', 'uzana']);
const places = CITIES.map(({ slug, name, lat, lon }) => {
  const en = I18N.latinName('en', slug);
  const names = { bg: name, en };
  I18N.LANGS.forEach(lang => { if (lang !== 'bg' && I18N.latinName(lang, slug) !== en) names[lang] = I18N.latinName(lang, slug); });
  return { names, ...(ALIASES[slug] ? { also: ALIASES[slug] } : {}), latitude: lat, longitude: lon, ...(MOUNTAIN.has(slug) ? { mountain: true } : {}) };
});
fs.writeFileSync(path.resolve(__dirname, '..', '..', 'js', 'site-places.json'), '[\n' + [...places, ...OUTDOOR].map(p => JSON.stringify(p)).join(',\n') + '\n]\n');
console.log(`Wrote js/site-places.json: ${places.length} places, ${OUTDOOR.length} peaks, huts and points on the slopes.`);
