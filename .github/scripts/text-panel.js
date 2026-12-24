// "Днес в WeatherPulse": a row of four tiles (the weather now, Kp now, the Moon today, the official warnings) on the pages that
// bring many visitors who stay a short time: /magnitni-buri/ and its month pages, /luna/ and its month pages and
// /luna/pylnolunie/ (Dec 2026, owner). The page of a topic has no tile for its own topic; the air quality takes its place.
// The HTML is static (links and words, useful without a script); /js/today-panel.js writes the numbers into it from the
// sources the site already uses (Open-Meteo, NOAA, data/warnings-bg.json, js/moon.js). No number, no tile value.
// The warnings and the air are Bulgarian pages only, so the translations have fewer tiles.
// Used by build-main.js (the translated storm pages, and the same block of the Bulgarian one), build-storm-pages.js
// and build-luna.js:  panel({ lang, topic: 'storms' | 'moon' | 'storm-month' })
// 'storm-month' (the storm month pages, owner 10 Dec 2026): those pages show days and the 3-day forecast, not the Kp of
// this minute, and 7 of 10 visitors come there for a storm; so the Kp now comes first and links to the live
// /magnitni-buri/, and the air quality is left out (four tiles).
const I18N = require('./i18n.js');

const TEXT = {
  bg: { title: 'Днес в WeatherPulse', weather: ['Времето сега', 'Прогноза по часове →'], kp: ['Kp индекс сега', 'Магнитни бури →'], moon: ['Луната днес', 'Лунен календар →'], warnings: ['Предупреждения', 'Кодове на НИМХ →'], air: ['Качество на въздуха', 'По градове →'] },
  en: { title: 'Today on WeatherPulse', weather: ['Weather now', 'Hourly forecast →'], kp: ['Kp index now', 'Magnetic storms →'], moon: ['The Moon today', 'Moon calendar →'] },
  de: { title: 'Heute bei WeatherPulse', weather: ['Wetter jetzt', 'Stundenvorhersage →'], kp: ['Kp-Index jetzt', 'Magnetstürme →'], moon: ['Mond heute', 'Mondkalender →'] },
  it: { title: 'Oggi su WeatherPulse', weather: ['Meteo ora', 'Previsioni orarie →'], kp: ['Indice Kp ora', 'Tempeste magnetiche →'], moon: ['La Luna oggi', 'Calendario lunare →'] },
  es: { title: 'Hoy en WeatherPulse', weather: ['El tiempo ahora', 'Pronóstico por horas →'], kp: ['Índice Kp ahora', 'Tormentas magnéticas →'], moon: ['La Luna hoy', 'Calendario lunar →'] },
  fr: { title: 'Aujourd’hui sur WeatherPulse', weather: ['Météo maintenant', 'Prévisions heure par heure →'], kp: ['Indice Kp actuel', 'Tempêtes magnétiques →'], moon: ['La Lune aujourd’hui', 'Calendrier lunaire →'] },
  nl: { title: 'Vandaag op WeatherPulse', weather: ['Weer nu', 'Verwachting per uur →'], kp: ['Kp-index nu', 'Magnetische stormen →'], moon: ['De maan vandaag', 'Maankalender →'] },
  ro: { title: 'Azi pe WeatherPulse', weather: ['Vremea acum', 'Prognoză pe ore →'], kp: ['Indicele Kp acum', 'Furtuni magnetice →'], moon: ['Luna azi', 'Calendar lunar →'] },
  pl: { title: 'Dziś w WeatherPulse', weather: ['Pogoda teraz', 'Prognoza godzinowa →'], kp: ['Indeks Kp teraz', 'Burze magnetyczne →'], moon: ['Księżyc dziś', 'Kalendarz księżycowy →'] },
  cs: { title: 'Dnes na WeatherPulse', weather: ['Počasí teď', 'Předpověď po hodinách →'], kp: ['Index Kp teď', 'Magnetické bouře →'], moon: ['Měsíc dnes', 'Lunární kalendář →'] },
  el: { title: 'Σήμερα στο WeatherPulse', weather: ['Ο καιρός τώρα', 'Πρόγνωση ανά ώρα →'], kp: ['Δείκτης Kp τώρα', 'Μαγνητικές καταιγίδες →'], moon: ['Η Σελήνη σήμερα', 'Σεληνιακό ημερολόγιο →'] },
  hu: { title: 'Ma a WeatherPulse oldalán', weather: ['Az időjárás most', 'Óránkénti előrejelzés →'], kp: ['Kp-index most', 'Mágneses viharok →'], moon: ['A Hold ma', 'Holdnaptár →'] },
  pt: { title: 'Hoje no WeatherPulse', weather: ['O tempo agora', 'Previsão hora a hora →'], kp: ['Índice Kp agora', 'Tempestades magnéticas →'], moon: ['A Lua hoje', 'Calendário lunar →'] }
};

// the link of the translated page (Romanian and Polish have no forecast or Moon pages: the English ones)
const link = (lang, url) => I18N.localUrl(lang === 'ro' || lang === 'pl' ? 'en' : lang, url);
const URLS = {
  weather: lang => link(lang, '/weather/'),
  kp: lang => I18N.localUrl(lang, '/magnitni-buri/'),
  // the Moon calendar is indexed in Bulgarian only: an indexed page does not link to its noindex translations (CLAUDE.md),
  // so the address is the Bulgarian one and js/today-panel.js points it to the language of the page
  moon: () => '/luna/',
  warnings: () => '/vremeto/preduprezhdeniya/',
  air: () => '/vremeto/kachestvo-na-vazduha/'
};

// thin line icons (the premium look: no emoji), in the colour of the text (the tile pictures come later, from the CSS); the air tile gets a ring with the
// index from js/today-panel.js instead of its icon once the number comes
const svg = body => `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICONS = {
  weather: svg('<circle cx="12" cy="11" r="4.5"/><path d="M12 2.5v2M4.5 11h-2M6.6 5.6 5.2 4.2M17.4 5.6l1.4-1.4"/><path d="M10 26h13a5 5 0 0 0 .6-10 7 7 0 0 0-13.3 1.6A4.2 4.2 0 0 0 10 26Z"/>'),
  kp: svg('<path d="M4.5 22a11.5 11.5 0 0 1 23 0"/><path d="M16 22l5.5-6.5"/><circle cx="16" cy="22" r="1.6"/>'),
  moon: svg('<path d="M21 4.5a11 11 0 1 0 6.5 15A9 9 0 0 1 21 4.5Z"/>'),
  warnings: svg('<path d="M16 4 29 27H3Z"/><path d="M16 12.5v7"/><circle cx="16" cy="23.2" r="0.6" fill="currentColor"/>'),
  air: svg('<path d="M4 12h15a3.5 3.5 0 1 0-3.5-3.5"/><path d="M4 17h21a3.5 3.5 0 1 1-3.5 3.5"/><path d="M4 22h10"/>')
};

// topic: the page's own topic ('storms' or 'moon'): its tile is left out and the air quality comes instead
function panel({ lang, topic }) {
  const T = TEXT[lang];
  if (!T) throw new Error(`text-panel.js: no texts for ${lang}`);
  // T has the warnings and the air in Bulgarian only
  const ORDER = {
    storms: ['weather', 'moon', 'warnings', 'air'],
    moon: ['weather', 'kp', 'warnings', 'air'],
    'storm-month': ['kp', 'weather', 'moon', 'warnings']
  }[topic];
  if (!ORDER) throw new Error(`text-panel.js: unknown topic ${topic}`);
  const tiles = ORDER.filter(name => T[name]);
  if (!tiles.length) return '';
  const html = tiles.map(name => `
      <a class="today-tile" href="${URLS[name](lang)}" data-tile="${name}">
        <span class="tp-icon" aria-hidden="true">${ICONS[name]}</span>
        <span class="tp-label">${T[name][0]}</span>
        <span class="tp-value" data-value="${name}" hidden></span>
        <span class="tp-hint">${T[name][1]}</span>
      </a>`).join('');
  return `<!-- today-panel:start -->
    <link rel="stylesheet" href="/css/today-panel.css?v=3">
    <section class="today-panel" id="todayPanel" aria-labelledby="todayPanelTitle" data-tiles="${tiles.length}">
      <h2 id="todayPanelTitle">${T.title}</h2>
      <div class="today-tiles">${html}
      </div>
    </section>
    <!-- today-panel:end -->`;
}

// the scripts the numbers need (moon.js for the Moon, forecast-core.js for the median of the three models; the Moon
// pages have moon.js already: withMoon false)
const scripts = (version = {}, withMoon = true) => `<script src="/js/forecast-core.js?v=9" defer></script>
${withMoon ? `<script src="/js/moon.js?v=${version.moon || 8}" defer></script>\n` : ''}<script src="/js/today-panel.js?v=11" defer></script>\n`;

const MARKS = /<!-- today-panel:start -->[\s\S]*?<!-- today-panel:end -->/;
module.exports = { panel, scripts, MARKS, TEXT };
