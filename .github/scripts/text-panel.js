// "Днес в WeatherPulse": a row of four tiles (the weather now, Kp now, the Moon today, the official warnings) on the pages that
// bring many visitors who stay a short time: /magnitni-buri/ and its month pages, /luna/ and its month pages and
// /luna/pylnolunie/ (Dec 2026, owner). The page of a topic has no tile for its own topic; the air quality takes its place.
// The HTML is static (links and words, useful without a script); /js/today-panel.js writes the numbers into it from the
// sources the site already uses (Open-Meteo, NOAA, data/warnings-bg.json, js/moon.js). No number, no tile value.
// The warnings and the air are Bulgarian pages only, so the translations have fewer tiles.
// Used by build-main.js (the translated storm pages, and the same block of the Bulgarian one), build-storm-pages.js
// and build-luna.js:  panel({ lang, topic: 'storms' | 'moon' })
const I18N = require('./i18n.js');

const TEXT = {
  bg: { title: 'Днес в WeatherPulse', weather: ['Времето сега', 'Прогноза по часове →'], kp: ['Kp индекс сега', 'Магнитни бури →'], moon: ['Луната днес', 'Лунен календар →'], warnings: ['Предупреждения', 'Кодове на НИМХ →'], air: ['Качество на въздуха', 'По градове →'] },
  en: { title: 'Today on WeatherPulse', weather: ['Weather now', 'Hourly forecast →'], kp: ['Kp index now', 'Magnetic storms →'], moon: ['The Moon today', 'Moon calendar →'] },
  de: { title: 'Heute bei WeatherPulse', weather: ['Wetter jetzt', 'Stundenvorhersage →'], kp: ['Kp-Index jetzt', 'Magnetstürme →'], moon: ['Mond heute', 'Mondkalender →'] },
  it: { title: 'Oggi su WeatherPulse', weather: ['Meteo ora', 'Previsioni orarie →'], kp: ['Indice Kp ora', 'Tempeste magnetiche →'], moon: ['La Luna oggi', 'Calendario lunare →'] },
  es: { title: 'Hoy en WeatherPulse', weather: ['El tiempo ahora', 'Pronóstico por horas →'], kp: ['Índice Kp ahora', 'Tormentas magnéticas →'], moon: ['La Luna hoy', 'Calendario lunar →'] },
  fr: { title: 'Aujourd’hui sur WeatherPulse', weather: ['Météo maintenant', 'Prévisions heure par heure →'], kp: ['Indice Kp actuel', 'Tempêtes magnétiques →'], moon: ['La Lune aujourd’hui', 'Calendrier lunaire →'] },
  nl: { title: 'Vandaag op WeatherPulse', weather: ['Weer nu', 'Verwachting per uur →'], kp: ['Kp-index nu', 'Magnetische stormen →'], moon: ['De maan vandaag', 'Maankalender →'] },
  ro: { title: 'Azi pe WeatherPulse', weather: ['Vremea acum', 'Prognoză pe ore →'], kp: ['Indicele Kp acum', 'Furtuni magnetice →'], moon: ['Luna azi', 'Calendar lunar →'] }
};

// the link of the translated page (Romanian has no forecast or Moon pages: the English ones)
const link = (lang, url) => I18N.localUrl(lang === 'ro' ? 'en' : lang, url);
const URLS = {
  weather: lang => link(lang, '/weather/'),
  kp: lang => I18N.localUrl(lang, '/magnitni-buri/'),
  // the Moon calendar is indexed in Bulgarian only: an indexed page does not link to its noindex translations (CLAUDE.md),
  // so the address is the Bulgarian one and js/today-panel.js points it to the language of the page
  moon: () => '/luna/',
  warnings: () => '/vremeto/preduprezhdeniya/',
  air: () => '/vremeto/kachestvo-na-vazduha/'
};

// topic: the page's own topic ('storms' or 'moon'): its tile is left out and the air quality comes instead
function panel({ lang, topic }) {
  const T = TEXT[lang];
  if (!T) throw new Error(`text-panel.js: no texts for ${lang}`);
  // T has the warnings and the air in Bulgarian only
  const own = { storms: 'kp', moon: 'moon' }[topic];
  if (!own) throw new Error(`text-panel.js: unknown topic ${topic}`);
  const tiles = ['weather', 'kp', 'moon', 'warnings', 'air'].filter(name => T[name] && name !== own);
  if (!tiles.length) return '';
  const html = tiles.map(name => `
      <a class="today-tile" href="${URLS[name](lang)}" data-tile="${name}">
        <span class="tp-label">${T[name][0]}</span>
        <span class="tp-value" data-value="${name}" hidden></span>
        <span class="tp-hint">${T[name][1]}</span>
      </a>`).join('');
  return `<!-- today-panel:start -->
    <link rel="stylesheet" href="/css/today-panel.css?v=1">
    <section class="today-panel" id="todayPanel" aria-labelledby="todayPanelTitle" data-tiles="${tiles.length}">
      <h2 id="todayPanelTitle">${T.title}</h2>
      <div class="today-tiles">${html}
      </div>
    </section>
    <!-- today-panel:end -->`;
}

// the scripts the numbers need (moon.js for the Moon, forecast-core.js for the median of the three models; the Moon
// pages have moon.js already: withMoon false)
const scripts = (version = {}, withMoon = true) => `<script src="/js/forecast-core.js?v=6" defer></script>
${withMoon ? `<script src="/js/moon.js?v=${version.moon || 5}" defer></script>\n` : ''}<script src="/js/today-panel.js?v=1" defer></script>\n`;

const MARKS = /<!-- today-panel:start -->[\s\S]*?<!-- today-panel:end -->/;
module.exports = { panel, scripts, MARKS, TEXT };
