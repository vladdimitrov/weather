// Writes today's forecast (7 days; data-days="10" or data-weekend on #cityForecast for the 10-day
// and weekend pages) and a sentence about it into the HTML of the city pages, so the page has a forecast
// before (and without) JavaScript and search engines see fresh numbers every day. In the
// browser /js/city-forecast.js replaces it with the live forecast as before.
// Run every morning by .github/workflows/forecast-daily.yml.
//
//   node .github/scripts/build-forecast.js               all city pages: /vremeto/<city>/ (and /10-dni/, /uikend/) and /europe/<country>/<city>/, all languages
//   node .github/scripts/build-forecast.js vremeto ...    only the city pages in these folders
//
// The forecast is the same one the site shows: the median of three models (js/forecast-core.js),
// with the texts of js/city-forecast.js. If Open-Meteo does not answer, nothing is written and
// the pages keep the forecast of the day before (its date is on the page).
// build-pages.js and build-europe.js write the pages with a "Loading…" line; run this script
// after them (the workflow also runs when those pages change on main).
const fs = require('fs');
const OmCache = require('./om-cache.js');
const NimhSnow = require('./nimh-snow.js');
const { sunTodayHtml, SUN_TODAY } = require('./sun.js');
const path = require('path');
const vm = require('vm');
const I18N = require('./i18n.js');
const WarningsHead = require('./warnings-head.js');

const ROOT = process.cwd();
const API = 'https://api.open-meteo.com/v1/forecast';
const DAILY = 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max';
const CHUNK = 20; // places in one request

const ISSUED = { bg: 'Прогноза от', en: 'Forecast issued on', de: 'Vorhersage vom', it: 'Previsione del', es: 'Previsión del', fr: 'Prévision du', nl: 'Verwachting van', ro: 'Prognoză emisă la' };

// One sentence about the days of the page: the warmest and the coldest, the days with
// precipitation and how the highs compare with the climate of the month (climate.json)
const SUMMARY = {
  bg: {
    span: n => (n ? `През следващите ${n} дни` : 'През уикенда'),
    text: s => `${s.span} най-топло ще е ${/^в/.test(s.warmDay) ? 'във' : 'в'} ${s.warmDay} (до ${s.warmT}), а най-студено – ${/^в/.test(s.coldDay) ? 'във' : 'в'} ${s.coldDay} (до ${s.coldT}). ${s.wet ? `Валежи се очакват в ${s.wet} от дните.` : 'Не се очакват значителни валежи.'}`,
    normal: (cmp, month, normal) => ` Дневните температури са ${['по-ниски от обичайните', 'близо до обичайните', 'по-високи от обичайните'][cmp]} за ${month} (средно ${normal}).`
  },
  en: {
    span: n => (n ? `Over the next ${n} days` : 'Over the weekend'),
    text: s => `${s.span} the warmest day is ${s.warmDay} (up to ${s.warmT}) and the coldest ${s.coldDay} (down to ${s.coldT}). ${s.wet ? `Rain or snow is expected on ${s.wet} of the days.` : 'No significant precipitation is expected.'}`,
    normal: (cmp, month, normal) => ` Daytime temperatures are ${['below', 'close to', 'above'][cmp]} normal for ${month} (average high ${normal}).`
  },
  de: {
    span: n => (n ? `In den nächsten ${n} Tagen` : 'Am Wochenende'),
    text: s => `${s.span} ist ${s.warmDay} am wärmsten (bis ${s.warmT}) und ${s.coldDay} am kältesten (bis ${s.coldT}). ${s.wet ? `An ${s.wet} der Tage wird Niederschlag erwartet.` : 'Nennenswerter Niederschlag ist nicht zu erwarten.'}`,
    normal: (cmp, month, normal) => ` Tagsüber ist es ${['kälter als', 'etwa so warm wie', 'wärmer als'][cmp]} üblich im ${month} (im Mittel ${normal}).`
  },
  it: {
    span: n => (n ? `Nei prossimi ${n} giorni` : 'Nel fine settimana'),
    text: s => `${s.span} il giorno più caldo sarà ${s.warmDay} (fino a ${s.warmT}) e il più freddo ${s.coldDay} (fino a ${s.coldT}). ${s.wet ? `Sono previste precipitazioni in ${s.wet} dei giorni.` : 'Non sono previste precipitazioni significative.'}`,
    normal: (cmp, month, normal) => ` Le massime sono ${['sotto la media', 'nella media', 'sopra la media'][cmp]} di ${month} (in media ${normal}).`
  },
  es: {
    span: n => (n ? `En los próximos ${n} días` : 'Durante el fin de semana'),
    text: s => `${s.span} el día más cálido será el ${s.warmDay} (hasta ${s.warmT}) y el más frío el ${s.coldDay} (hasta ${s.coldT}). ${s.wet ? `Se esperan precipitaciones en ${s.wet} de los días.` : 'No se esperan precipitaciones importantes.'}`,
    normal: (cmp, month, normal) => ` Las máximas están ${['por debajo de', 'cerca de', 'por encima de'][cmp]} lo normal para ${month} (media de ${normal}).`
  },
  fr: {
    span: n => (n ? `Dans les ${n} prochains jours,` : 'Ce week-end,'),
    text: s => `${s.span} le jour le plus chaud sera ${s.warmDay} (jusqu’à ${s.warmT}) et le plus froid ${s.coldDay} (jusqu’à ${s.coldT}). ${s.wet ? `Des précipitations sont attendues sur ${s.wet} des jours.` : 'Pas de précipitations importantes attendues.'}`,
    normal: (cmp, month, normal) => ` Les maximales sont ${['inférieures aux', 'proches des', 'supérieures aux'][cmp]} normales de ${month} (moyenne ${normal}).`
  },
  nl: {
    span: n => (n ? `In de komende ${n} dagen` : 'In het weekend'),
    text: s => `${s.span} is ${s.warmDay} de warmste dag (tot ${s.warmT}) en ${s.coldDay} de koudste (tot ${s.coldT}). ${s.wet ? `Op ${s.wet} van de dagen wordt neerslag verwacht.` : 'Er wordt geen noemenswaardige neerslag verwacht.'}`,
    normal: (cmp, month, normal) => ` Overdag is het ${['kouder dan', 'ongeveer zo warm als', 'warmer dan'][cmp]} normaal voor ${month} (gemiddeld ${normal}).`
  },
  ro: {
    span: n => (n ? `În următoarele ${n} zile` : 'În weekend'),
    text: s => `${s.span} cea mai caldă zi va fi ${s.warmDay} (până la ${s.warmT}), iar cea mai rece ${s.coldDay} (până la ${s.coldT}). ${s.wet ? `Se așteaptă precipitații în ${s.wet} dintre zile.` : 'Nu se așteaptă precipitații importante.'}`,
    normal: (cmp, month, normal) => ` Temperaturile maxime sunt ${['sub cele normale', 'apropiate de cele normale', 'peste cele normale'][cmp]} pentru luna ${month} (medie ${normal}).`
  }
};
const CLIMATE = {};
for (const name of ['climate.json', 'climate-europe.json']) {
  const file = path.join(__dirname, name);
  if (fs.existsSync(file)) Object.assign(CLIMATE, JSON.parse(fs.readFileSync(file, 'utf8')).cities);
}
// "/de/europe/italy/naples/" -> "italy/naples", "/vremeto/sofia/10-dni/" -> "sofia"
const climateOf = url => {
  const bare = url.replace(/^\/(en|de|it|es|fr|nl|ro)(?=\/)/, '');
  const bg = bare.match(/^\/vremeto\/([a-z-]+)\//);
  const europe = bare.match(/^\/europe\/([a-z-]+)\/([a-z-]+)\//);
  return CLIMATE[europe ? `${europe[1]}/${europe[2]}` : bg ? bg[1] : ''] || null;
};
// Friday to Sunday of the coming weekend (as weekendDays() in js/city-forecast.js)
function weekendDays(dates) {
  const weekday = iso => new Date(iso + 'T12:00:00Z').getUTCDay();
  const start = dates.findIndex(iso => [5, 6, 0].includes(weekday(iso)));
  if (start < 0) return dates.map((d, i) => i);
  const list = [];
  for (let i = start; i < dates.length && [5, 6, 0].includes(weekday(dates[i])); i++) list.push(i);
  return list;
}

const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const esc = I18N.esc;

// "const <name> = { ... };" or "[ ... ];" from a browser script
function declaration(source, name, file) {
  const match = source.match(new RegExp(`^([ \\t]*)const ${name} = ([\\[{])[\\s\\S]*?^\\1[\\]}];`, 'm'));
  if (!match) throw new Error(`${file}: "const ${name}" not found`);
  return match[0];
}

// The texts and weather groups of the live forecast, and the median of the models
const cityScript = read(path.join(ROOT, 'js/city-forecast.js'));
const { conditions, T, PERIOD, WIND, HAZARDS, CONFIDENCE } = vm.runInNewContext(
  `${['conditions', 'T', 'PERIOD', 'WIND', 'HAZARDS', 'CONFIDENCE'].map(name => declaration(cityScript, name, 'js/city-forecast.js')).join('\n')}\n({ conditions, T, PERIOD, WIND, HAZARDS, CONFIDENCE })`);
const STRONG = Number((cityScript.match(/const STRONG = (\d+);/) || [])[1]);
if (!STRONG) throw new Error('js/city-forecast.js: "const STRONG" not found');
const condition = code => conditions.find(c => c.codes.includes(code)) || conditions[2];
const browser = { window: {}, console, document: { documentElement: { lang: 'en' } } };
vm.runInNewContext(read(path.join(ROOT, 'js/forecast-core.js')), browser);
const Core = browser.window.ForecastCore;

function cityPages(folders) {
  const found = [];
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.html') found.push(full);
    }
  };
  folders.filter(folder => fs.existsSync(path.join(ROOT, folder))).forEach(folder => walk(path.join(ROOT, folder)));
  return found.map(file => {
    const html = read(file);
    const box = html.match(/<div class="city-forecast" id="cityForecast" data-name="([^"]*)" data-lat="([^"]*)" data-lon="([^"]*)" data-query="([^"]*)"((?: data-[a-z-]+="[^"]*")*)>/);
    if (!box) return null;
    const days = Number((box[5].match(/data-days="(\d+)"/) || [])[1]) || 7;
    return {
      file, html, lang: (html.match(/<html lang="(\w+)"/) || [])[1], name: box[1], lat: box[2], lon: box[3], query: box[4],
      days: Math.min(Math.max(days, 7), 16), weekend: box[5].includes('data-weekend'),
      elevation: (box[5].match(/ data-elevation="(\d+)"/) || [])[1],
      warn: (box[5].match(/ data-warn="([a-z-]+)"/) || [])[1]
    };
  }).filter(Boolean);
}

// Open-Meteo limits the requests per minute for all runs from the same address (the runner of this
// workflow shares it with others) and answers 429, or does not answer at all. Wait and ask again; any
// other answer stops the run.
async function fetchWithRetry(url) {
  const WAITS = [20000, 65000, 65000, 65000];
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      response = await fetch(url);
    } catch (error) {
      // no answer at all (timeout, reset connection): also worth another try
      if (attempt >= WAITS.length) throw error;
      console.log(`Open-Meteo did not answer (${error.cause ? error.cause.code || error.cause.message : error.message}); trying again in ${WAITS[attempt] / 1000} s`);
      await new Promise(resolve => setTimeout(resolve, WAITS[attempt]));
      continue;
    }
    if (response.ok) return response;
    const body = (await response.text()).slice(0, 200);
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt >= WAITS.length) throw new Error(`Open-Meteo answered ${response.status} ${body}`);
    console.log(`Open-Meteo answered ${response.status}; trying again in ${WAITS[attempt] / 1000} s`);
    await new Promise(resolve => setTimeout(resolve, WAITS[attempt]));
  }
}

async function forecasts(places) {
  const result = new Map();
  const chunks = [];
  [...new Set(places.map(p => p.days))].forEach(days => {
    const group = places.filter(p => p.days === days);
    for (let i = 0; i < group.length; i += CHUNK) chunks.push(group.slice(i, i + CHUNK));
  });
  for (const chunk of chunks) {
    const url = `${API}?latitude=${chunk.map(p => p.lat).join(',')}&longitude=${chunk.map(p => p.lon).join(',')}` +
      // nan: the height of the terrain at the coordinates
      (chunk.some(p => p.elevation) ? `&elevation=${chunk.map(p => p.elevation || 'nan').join(',')}` : '') +
      `&daily=${DAILY}&forecast_days=${chunk[0].days}&timezone=auto&models=${Core.GUST_MODELS.join(',')}`;
    const json = await OmCache.json(url, async () => (await fetchWithRetry(url)).json());
    const answers = Array.isArray(json) ? json : [json];
    if (answers.length !== chunk.length) throw new Error(`Open-Meteo: ${answers.length} answers for ${chunk.length} places`);
    answers.forEach((answer, index) => {
      const data = Core.collapse(answer);
      const daily = data.daily;
      const complete = daily && daily.time && daily.time.length === chunk[index].days &&
        ['temperature_2m_max', 'temperature_2m_min', 'weather_code'].every(key => daily[key] && daily[key].every(value => typeof value === 'number'));
      if (!complete) throw new Error(`Open-Meteo: incomplete forecast for ${chunk[index].lat},${chunk[index].lon}`);
      result.set(chunk[index].key, data);
    });
  }
  return result;
}

const whole = value => { const r = Math.round(value); return (r < 0 ? '−' : '') + Math.abs(r) + '°'; };

function snapshot(page, data, today, official = []) {
  const lang = T[page.lang] ? page.lang : 'en';
  const text = T[lang];
  const daily = data.daily;
  const date = (iso, options) => new Date(iso + 'T12:00:00Z').toLocaleDateString(text.locale, { timeZone: 'UTC', ...options });
  const describe = i => condition(daily.weather_code[i]).text[lang];
  const chance = i => (daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : null);
  const range = i => `${whole(daily.temperature_2m_min[i])} / ${whole(daily.temperature_2m_max[i])}`;

  const shown = page.weekend ? weekendDays(daily.time) : daily.time.map((d, i) => i);
  // how sure each day is (CONFIDENCE in js/city-forecast.js): a line on the uncertain days
  const C = CONFIDENCE.text[lang] || CONFIDENCE.text.en;
  const sureLine = i => {
    const sure = CONFIDENCE.day(data.spread, i);
    return sure && sure.level ? `
            <span class="city-day-conf" title="${esc(C.tip)}" style="font-size:0.8rem;color:${sure.level === 2 ? '#ff8a65' : '#ffd54f'}">● ${esc(C.levels[sure.level])}</span>${CONFIDENCE.range(data.spread, i) ? `
            <span class="city-day-range" title="${esc(C.tip)}" style="font-size:0.8rem;opacity:0.85">${esc(`${C.models}: ${CONFIDENCE.range(data.spread, i)}`)}</span>` : ''}` : '';
  };
  const days = shown.map(i => {
    const iso = daily.time[i];
    const pilot = page.html.includes('class="container info-page mobile-city-pilot"');
    const label = pilot && i < 2 ? [text.today, text.tomorrow][i] : date(iso, { weekday: 'short', day: 'numeric' });
    const rain = chance(i);
    const amount = daily.precipitation_sum ? daily.precipitation_sum[i] : null;
    const wind = daily.wind_speed_10m_max ? daily.wind_speed_10m_max[i] : null;
    const gust = daily.wind_gusts_10m_max ? daily.wind_gusts_10m_max[i] : null;
    return `          <a class="kp-day city-day" href="${lang === 'ro' ? '/en' : ''}/weather/?${page.query}&date=${iso}" title="${esc(text.hourly)}">
            <span class="kp-day-name">${esc(label)}</span>
            <span class="city-day-icon" aria-hidden="true">${condition(daily.weather_code[i]).icon}</span>
            <span class="city-day-date">${iso.slice(5).split('-').reverse().join('.')}</span>
            <span class="city-day-temp">${range(i)}</span>
            <span class="kp-day-status">${esc(describe(i))}</span>${typeof rain === 'number' ? `
            <span class="city-day-rain" title="${esc(text.rain)}">${Math.round(rain)}%${typeof amount === 'number' && amount >= 0.1 ? ` · ${amount.toFixed(1)} mm` : ''}</span>` : ''}${typeof wind === 'number' ? `
            <span class="city-day-wind${gust >= STRONG ? ' city-day-gusts' : ''}">${esc(text.wind)} ${Math.round(wind)} km/h${typeof gust === 'number' ? ` · ${esc(WIND[lang].gusts)} ${Math.round(gust)}` : ''}</span>` : ''}${sureLine(i)}
          </a>`;
  }).join('\n');

  const rainToday = chance(0);
  const heading = page.weekend ? PERIOD[lang].weekend : page.days !== 7 ? PERIOD[lang].days(page.days) : text.days;
  // The warmest and the coldest of the days shown, the days with precipitation, the climate of the month
  const S = SUMMARY[lang];
  const warm = shown.reduce((a, b) => (daily.temperature_2m_max[b] > daily.temperature_2m_max[a] ? b : a));
  const cold = shown.reduce((a, b) => (daily.temperature_2m_min[b] < daily.temperature_2m_min[a] ? b : a));
  const wet = shown.filter(i => (chance(i) || 0) >= 50 || (daily.precipitation_sum && daily.precipitation_sum[i] >= 1)).length;
  const longDay = iso => date(iso, { weekday: 'long', day: 'numeric', month: 'long' });
  let summary = S.text({
    span: S.span(page.weekend ? 0 : shown.length), warmDay: longDay(daily.time[warm]), warmT: whole(daily.temperature_2m_max[warm]),
    coldDay: longDay(daily.time[cold]), coldT: whole(daily.temperature_2m_min[cold]), wet
  });
  const climate = climateOf(page.url);
  if (climate) {
    const month = Number(daily.time[shown[0]].slice(5, 7)) - 1;
    const normal = climate.months[month].high;
    const mean = shown.reduce((sum, i) => sum + daily.temperature_2m_max[i], 0) / shown.length;
    summary += S.normal(mean - normal >= 2 ? 2 : normal - mean >= 2 ? 0 : 1, I18N.monthName(lang, month), whole(normal));
  }
  // the line at the top of the 10- and 14-day pages (Bulgarian, #cityLead): the summary and the snow of those days
  const snowDays = shown.filter(i => ((daily.snowfall_sum || [])[i] || 0) >= 0.5);
  const snowTotal = Math.round(shown.reduce((sum, i) => sum + ((daily.snowfall_sum || [])[i] || 0), 0));
  page.lead = lang === 'bg' ? summary + (snowDays.length ? ` Сняг се очаква в ${snowDays.length} от дните${snowTotal >= 1 ? ` (общо около ${snowTotal} см)` : ''}.` : '') : '';
  // and whether the models agree on the days shown
  const sureText = CONFIDENCE.summary(data.spread, shown, lang,
    i => (i < 2 ? [text.today, text.tomorrow][i].toLowerCase() : longDay(daily.time[i])));
  if (sureText) summary += ` ${sureText}`;
  browser.document.documentElement.lang = lang;
  const note = Core.note({ models: data.models, elevation: data.elevation });
  // Our warnings for today and tomorrow: gusts, heavy rain or snow, frost, heat (HAZARDS in
  // js/city-forecast.js; the page adds the official warnings of NIMH when it opens)
  // and the official ones of NIMH first (Bulgarian pages, WarningsHead.cityWarnings), as the page shows them
  // when it opens, so the box is not inserted above the forecast a second later (layout shift)
  const officialItems = official.map(w => `        <p class="city-alert city-alert-${w.level}">${esc(w.text)}</p>\n`).join('');
  const ours = HAZARDS.list(daily, lang, official)
    .map(h => `        <p class="city-alert city-alert-ours" style="background:#eceff1;font-weight:500;border-left:4px solid #90a4ae">${esc(`${HAZARDS.ours[lang] || HAZARDS.ours.en}: ${h.text}`)}</p>\n`).join('');
  const all = (officialItems || ours) && page.warn && lang === 'bg'
    ? '        <a class="city-alerts-all" href="/vremeto/preduprezhdeniya/" style="align-self:flex-end;font-size:0.9rem;color:var(--gold, #ffd700)">Всички предупреждения в България →</a>\n' : '';
  const alerts = officialItems + ours + all;
  // Deeper than the closing </div> of #cityForecast (4 spaces), which marks the end of the block
  return `${alerts ? `      <div class="city-alerts" id="cityAlerts" role="status">\n${alerts}      </div>\n` : ''}      <div class="kp-forecast city-now" id="cityNow">
        <h2>${esc(date(daily.time[0], { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>
        <span class="storm-now-value" style="font-size: 1.5rem; white-space: nowrap;">${range(0)}</span>
        <p class="storm-now-status">${esc(describe(0))}${typeof rainToday === 'number' ? ` · ${esc(text.rain)} ${Math.round(rainToday)}%` : ''}</p>
        <p class="storm-updated">${ISSUED[lang]} ${esc(date(today, lang === 'ro' ? { day: '2-digit', month: '2-digit', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
      </div>
${page.days === 7 && !page.weekend ? TODAY_CHART : ''}      <div class="kp-forecast" id="cityDays">
        <h3>${esc(heading)}</h3>
        <p class="city-summary">${isDays(page) ? noSnippet(summary) : esc(summary)}</p>
        <div class="city-days">
${days}
        </div>${note ? `
        <p class="forecast-note">${esc(note)}</p>` : ''}
      </div>`;
}

// The place of today's chart (js/hour-chart.js draws it); not on the 10-/14-day and weekend pages, where the days come first
const TODAY_CHART = '      <div class="hourly-chart" id="todayChart" style="min-height:364px"></div>\n';

// The description of a city page starts with the numbers of today and tomorrow (search results show
// them under the title); the description written by the generator follows. build-pages.js keeps this
// description when it writes the page again, build-sitemap.js leaves it out of the content.
const SHORT = {
  bg: { rain: 'валеж', snow: 'Сняг на пистите: до', fresh: 'нов сняг за 7 дни', only: 'Нов сняг на пистите за 7 дни: до' },
  en: { rain: 'rain', snow: 'Snow on the slopes: up to', fresh: 'new snow in 7 days', only: 'New snow on the slopes in 7 days: up to' },
  de: { rain: 'Regen', snow: 'Schnee auf den Pisten: bis', fresh: 'Neuschnee in 7 Tagen', only: 'Neuschnee auf den Pisten in 7 Tagen: bis' },
  it: { rain: 'pioggia', snow: 'Neve sulle piste: fino a', fresh: 'neve fresca in 7 giorni', only: 'Neve fresca sulle piste in 7 giorni: fino a' },
  es: { rain: 'lluvia', snow: 'Nieve en las pistas: hasta', fresh: 'nieve nueva en 7 días', only: 'Nieve nueva en las pistas en 7 días: hasta' },
  fr: { rain: 'pluie', snow: 'Neige sur les pistes : jusqu’à', fresh: 'neige fraîche sur 7 jours', only: 'Neige fraîche sur les pistes en 7 jours : jusqu’à' },
  nl: { rain: 'regen', snow: 'Sneeuw op de pistes: tot', fresh: 'verse sneeuw in 7 dagen', only: 'Verse sneeuw op de pistes in 7 dagen: tot' },
  ro: { rain: 'ploaie', snow: 'Zăpadă pe pârtii: până la', fresh: 'zăpadă nouă în 7 zile', only: 'Zăpadă nouă pe pârtii în 7 zile: până la' }
};
const UNIT = { bg: 'см' };
function forecastWords(page, data, snow) {
  const lang = T[page.lang] ? page.lang : 'en';
  const text = T[lang];
  const daily = data.daily;
  const lower = word => (lang === 'de' ? word : word.charAt(0).toLocaleLowerCase(text.locale) + word.slice(1));
  const colon = lang === 'fr' ? ' :' : ':';
  const day = (label, i) => {
    const rain = daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : null;
    // rain or snow in the words of the day (codes from 51 on): only the chance; otherwise the word too
    const wet = daily.weather_code[i] >= 51;
    const chance = typeof rain === 'number' && rain >= (wet ? 20 : 40) ? (wet ? ` (${Math.round(rain)}%)` : `, ${SHORT[lang].rain} ${Math.round(rain)}%`) : '';
    return `${label}${colon} ${whole(daily.temperature_2m_min[i])} / ${whole(daily.temperature_2m_max[i])}, ${lower(condition(daily.weather_code[i]).text[lang])}${chance}`;
  };
  const cm = UNIT[lang] || 'cm';
  // the snow on the ground only as NIMH measured it (nimh-snow.js; the model depth was far from the real snow), then the new snow of the forecast
  // a hiking place (hikeSection in build-pages.js) has no slopes
  const only = page.html.includes('id="hikeSnow"') ? { bg: 'Нов сняг за 7 дни: до', en: 'New snow in 7 days: up to' }[lang] || SHORT[lang].only : SHORT[lang].only;
  const snowText = (snow ? NimhSnow.words(snow.measured, lang) : '') + (snow && snow.fresh >= 1 ? `${only} ${snow.fresh} ${cm}. ` : '');
  if (isDays(page)) return snowText;
  return `${snowText}${day(text.today, 0)}. ${daily.time.length > 1 ? day(text.tomorrow, 1) + '. ' : ''}`;
}
// The Bulgarian 10- and 14-day pages (26 Dec 2026, owner; not Pernik): Google keeps its copy for a week or more, and on 26 Dec it
// still quoted "най-топло ще е в понеделник, 21 декември" for Yambol. So the sentence with the dates is not for the snippet
// (data-nosnippet) and the description carries no numbers of the day, only what stays true; the visitor sees both fresh.
// The pages with 14 days of cities abroad too (LONG_FORECAST in build-europe.js).
const isDays = page => page.days >= 10 && !page.weekend && !page.url.startsWith('/vremeto/pernik/');
const noSnippet = text => `<span data-nosnippet>${esc(text)}</span>`;
const DESCRIPTION = /(<meta name="description" content=")([^"]*)(">)/;
function describePage(html, words) {
  // the description of the generator is the end of the current one (data-description keeps it)
  const base = (html.match(/<meta name="description" content="[^"]*" data-description="([^"]*)">/) || [])[1] ||
    (html.match(DESCRIPTION) || [])[2];
  if (base === undefined) return html;
  return html.replace(/<meta name="description" content="[^"]*"(?: data-description="[^"]*")?>/,
    () => `<meta name="description" content="${esc(words)}${base}" data-description="${base}">`);
}

// CTR test of the descriptions (7 Dec 2026, owner; CLAUDE.md): "времето утре" gives ~40 % of the impressions at 0.1-0.2 % CTR,
// because Google's weather box answers with the same numbers. On the Bulgarian pages of the TEST group the description
// starts with what the box lacks: tomorrow, when rain or snow starts (only when the hourly data say so) and that the
// forecast is made from three models. The CONTROL group, the ski resorts, the sea and Pernik keep the usual description.
// The groups: the 30 Bulgarian city pages (no resorts, no sea resorts, no Pernik) in the alphabetical order of the slug,
// every second one, the first in the test group. Fixed lists: a new city is in neither until the test is decided.
// 14 Dec 2026 (owner, after one week: test 0.49 → 0.62 %, control 0.72 → 0.64 %): no more waiting, the new description on
// all 30 pages (the former control group added); the test is over.
const TEST_GROUP = ['asenovgrad', 'burgas', 'dobrich', 'haskovo', 'kazanlak', 'lovech', 'pazardzhik', 'plovdiv', 'ruse', 'shumen',
  'sliven', 'sofia', 'targovishte', 'veliko-tarnovo', 'vratsa',
  'blagoevgrad', 'dimitrovgrad', 'gabrovo', 'kardzhali', 'kyustendil', 'montana', 'pleven', 'razgrad', 'samokov', 'silistra',
  'smolyan', 'stara-zagora', 'varna', 'vidin', 'yambol'];
const inTest = page => page.lang === 'bg' && TEST_GROUP.some(slug => page.url === `/vremeto/${slug}/`);

// Tomorrow's hours (median of the three models, local time): one request for all the test pages
async function hourlyData(list) {
  const url = `${API}?latitude=${list.map(p => p.lat).join(',')}&longitude=${list.map(p => p.lon).join(',')}` +
    `&hourly=precipitation,snowfall&forecast_days=2&timezone=auto&models=${Core.MODELS.join(',')}`;
  const json = await OmCache.json(url, async () => (await fetchWithRetry(url)).json());
  const answers = Array.isArray(json) ? json : [json];
  if (answers.length !== list.length) throw new Error(`Open-Meteo: ${answers.length} hourly answers for ${list.length} places`);
  return new Map(answers.map((answer, i) => [list[i].key, Core.collapse(answer).hourly]));
}

// "сняг след 15 ч." / "дъжд след 15 ч.": written only when tomorrow's words are rain or snow (code 51 or more), the day is dry
// until then, the precipitation from then on is at least 1 mm and it starts between 03:00 and 22:00. An hour's value is
// the precipitation of the hour before its time, so the first wet value at 16:00 means rain from 15:00.
function startOfWet(hourly, daily) {
  if (!hourly || !hourly.time || !daily || daily.weather_code[1] < 51) return '';
  const day = daily.time[1];
  const hours = hourly.time.map((t, i) => ({ hour: Number(t.slice(11, 13)), date: t.slice(0, 10), rain: hourly.precipitation[i], snow: hourly.snowfall ? hourly.snowfall[i] : 0 }))
    .filter(h => h.date === day);
  if (hours.length !== 24 || hours.some(h => typeof h.rain !== 'number')) return '';
  const first = hours.findIndex(h => h.rain >= 0.2);
  if (first < 1) return '';
  const start = first - 1; // the wet hour ends at `first`
  const total = hours.slice(first).reduce((sum, h) => sum + h.rain, 0);
  if (start < 3 || start > 22 || total < 1) return '';
  return `${hours[first].snow > 0 ? 'сняг' : 'дъжд'} след ${start} ч.`;
}
function testWords(data, hourly) {
  const d = data.daily;
  const words = condition(d.weather_code[1]).text.bg;
  // with the start of the rain or snow it replaces the word of the day ("дъжд", "сняг"): not "дъжд, сняг след 14 ч."
  const wet = startOfWet(hourly, d);
  const what = wet || words.charAt(0).toLocaleLowerCase('bg-BG') + words.slice(1);
  return `Утре: ${whole(d.temperature_2m_min[1])} / ${whole(d.temperature_2m_max[1])}, ${what}${wet ? '' : '.'} ` +
    'Прогноза по 3 модела – колко е сигурна, по часове и 16 дни. ';
}

// The Bulgarian pages of cities abroad (14 Dec 2026, owner, after the Search Console export for Germany: 80 % of the
// impressions are "времето" / "времето утре" at position ~8.7 under Google's weather box, CTR 0.12 %): the same idea
// as the Bulgarian cities, with what the box lacks for a Bulgarian abroad – Bulgarian, Sofia beside it, three models.
// No "after X h" part (it would be one more Open-Meteo request for ~200 places). Not the seaside places (their own title).
const isAbroad = page => page.lang === 'bg' && /^\/europe\/[a-z-]+\/[a-z-]+\/$/.test(page.url) && ABROAD_TABLE.test(page.html) &&
  !SEA_TITLE.test((titleOf(page.html) || '').replace(/&amp;/g, '&'));
function abroadWords(data, days) {
  const d = data.daily;
  if (!d || d.time.length < 2) return '';
  const words = condition(d.weather_code[1]).text.bg;
  return `Утре: ${whole(d.temperature_2m_min[1])} / ${whole(d.temperature_2m_max[1])}, ${words.charAt(0).toLocaleLowerCase('bg-BG') + words.slice(1)}. ` +
    `На български, с времето в София за сравнение и прогноза по 3 модела – по часове и ${days} дни. `;
}

// The title of some Bulgarian pages also carries the numbers of the day (Nov 2026: search results show the title first):
//   ski resorts:  "Времето в Банско – до 13 см нов сняг за 7 дни, днес 2°/12°" (no snow: the title of the generator)
//   seaside places in Bulgaria and Greece, November to April: "Времето в Аспровалта, Гърция – днес, утре и 7 дни"
//                 (nobody looks for the sea temperature in winter; from May the title of the generator again)
// The title of the generator stays in data-title: build-pages.js keeps the title while it is the same,
// build-sitemap.js leaves the new one out of the content (a new day is not a new lastmod).
const TITLE = /<title(?: data-title="([^"]*)")?>([^<]*)<\/title>/;
const titleOf = html => { const m = html.match(TITLE); return m ? (m[1] !== undefined ? m[1] : m[2]) : null; };
function titlePage(html, words) {
  const base = titleOf(html);
  if (base === null) return html;
  return html.replace(TITLE, () => (words ? `<title data-title="${base}">${esc(words)}</title>` : `<title>${base}</title>`));
}
const SEA_TITLE = /^(Времето в .+?),? днес и температура на морето(?: \| Weather Pulse)?$/;
const SKI_TITLE = /^Времето ((?:във|в|на) .+?) днес – сняг на пистите и прогноза(?: \| Weather Pulse)?$/;
//   Romanian ski resorts: "Vremea în Bansko – până la 37 cm zăpadă nouă în 7 zile, azi 0°/10°" (no new snow: the generator's title)
const RO_SKI_TITLE = /^(Vremea în .+?) – prognoza meteo pe 7 zile(?: \| Weather Pulse)?$/;
// Test (15 Dec 2026, owner): the 10- and 14-day pages of 6 cities carry the numbers of their days in the title,
// "Времето в Пловдив за 10 дни – дъжд на 18 и 19 декември, от −2° до 12°"; the other cities are the control
// (Search Console, CTR of the 10-/14-day pages, about 5 Jan 2027). Pernik and the ski resorts are not in it.
const DAYS_TITLE_TEST = ['plovdiv', 'burgas', 'ruse', 'pleven', 'veliko-tarnovo', 'blagoevgrad'];
const DAYS_TITLE = /^(Времето (?:във|в) .+? за (?:10|14) дни) – температура, валежи и вятър(?: \| Weather Pulse)?$/;
const MONTHS_OF = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
function daysTitle(base, d) {
  const head = base.match(DAYS_TITLE);
  if (!head) return '';
  const all = d.time.map((t, i) => i);
  const wet = all.filter(i => ((d.precipitation_probability_max || [])[i] || 0) >= 50 || ((d.precipitation_sum || [])[i] || 0) >= 1);
  const snowy = wet.filter(i => ((d.snowfall_sum || [])[i] || 0) >= 0.5);
  const kind = !wet.length ? '' : snowy.length === wet.length ? 'сняг' : snowy.length ? 'дъжд и сняг' : 'дъжд';
  const dates = list => {
    const parts = list.map(i => ({ day: Number(d.time[i].slice(8, 10)), month: Number(d.time[i].slice(5, 7)) - 1 }));
    const words = parts.map((p, k) => (k < parts.length - 1 && parts[k + 1].month === p.month ? `${p.day}` : `${p.day} ${MONTHS_OF[p.month]}`));
    return words.length === 1 ? words[0] : `${words.slice(0, -1).join(', ')} и ${words[words.length - 1]}`;
  };
  const rain = !wet.length ? 'без валежи' : wet.length <= 3 ? `${kind} на ${dates(wet)}` : wet.length === all.length ? `${kind} всеки ден` : `${kind} в ${wet.length} от ${all.length} дни`;
  const low = Math.min(...d.temperature_2m_min), high = Math.max(...d.temperature_2m_max);
  return `${head[1]} – ${rain}, от ${whole(low)} до ${whole(high)}`;
}

// The 10- and 14-day pages of the ski resorts (21 Dec 2026, owner; not part of the test above): the new snow of
// those days, the same sum as the line at the top of the page, "Времето в Банско за 10 дни – около 40 см нов сняг,
// от −6° до 5°"; less than 1 cm: the title of the generator. Search Console, 28 days to 19 Dec: "времето банско 10 дни"
// 467 impressions at 1.5% CTR, position 9; "времето в банско 10 дни" 185 at 0%.
const SKI_DAYS_TITLE = /^(Времето (?:във|в|на) .+? за (?:10|14) дни) – сняг, температура и вятър(?: \| Weather Pulse)?$/;
function skiDaysTitle(base, d) {
  const head = base.match(SKI_DAYS_TITLE);
  if (!head) return '';
  const fresh = Math.round((d.snowfall_sum || []).reduce((sum, v) => sum + (v || 0), 0));
  if (fresh < 1) return '';
  return `${head[1]} – около ${fresh} см нов сняг, от ${whole(Math.min(...d.temperature_2m_min))} до ${whole(Math.max(...d.temperature_2m_max))}`;
}

function dayTitle(page, data, snow, today) {
  // the 10- and 14-day pages: the ski resorts, and the cities of the title test
  const days = page.lang === 'bg' && page.url.match(/^\/vremeto\/([a-z-]+)\/(?:10|14)-dni\/$/);
  if (days) {
    const base = (titleOf(page.html) || '').replace(/&amp;/g, '&');
    if (SKI_DAYS_TITLE.test(base)) return skiDaysTitle(base, data.daily);
    return DAYS_TITLE_TEST.includes(days[1]) ? daysTitle(base, data.daily) : '';
  }
  const base = (titleOf(page.html) || '').replace(/&amp;/g, '&');
  const d = data.daily;
  const todayRange = `${whole(d.temperature_2m_min[0])}/${whole(d.temperature_2m_max[0])}`;
  // the Romanian ski resorts (21 Dec 2026, owner): the same new snow of 7 days and today as the Bulgarian title
  if (page.lang === 'ro') {
    const roSki = /^\/ro\/vremea\/[a-z-]+\/$/.test(page.url) && base.match(RO_SKI_TITLE);
    return roSki && snow && snow.fresh >= 1 ? `${roSki[1]} – până la ${snow.fresh} cm zăpadă nouă în 7 zile, azi ${todayRange}` : '';
  }
  // only the main page of a place, in Bulgarian
  if (page.lang !== 'bg' || !/^\/(vremeto|europe\/[a-z-]+)\/[a-z-]+\/$/.test(page.url)) return '';
  const ski = base.match(SKI_TITLE);
  if (ski) {
    if (snow && snow.fresh >= 1) return `Времето ${ski[1]} – до ${snow.fresh} см нов сняг за 7 дни, днес ${todayRange}`;
    return '';
  }
  const sea = base.match(SEA_TITLE);
  const month = Number(today.slice(5, 7));
  if (sea && (month >= 11 || month <= 4)) return `${sea[1]} – днес, утре и 7 дни`;
  return '';
}

// The snow table of the ski resorts (data-mode="snow", js/region-weather.js fills it when the page opens):
// the same cells written into the page, so that the page says how much snow there is without a script
const SNOW_TABLE = /(<table class="kp-table region-table" data-mode="snow">[\s\S]*?)(?:<!-- volatile -->)?(<tbody>[\s\S]*?<\/tbody>)(?:<tfoot>[\s\S]*?<\/tfoot>)?(?:<!-- \/volatile -->)?/;
const SNOW_ROW = /<tr data-lat="([^"]+)" data-lon="([^"]+)" data-elevation="([^"]+)"><td>([\s\S]*?)<\/td>(?:<td>[\s\S]*?<\/td>)*<\/tr>/g;
function snowRows(html) {
  const table = html.match(SNOW_TABLE);
  if (!table) return null;
  return [...table[2].matchAll(SNOW_ROW)].map(m => ({ lat: m[1], lon: m[2], elevation: m[3], name: m[4] }));
}
async function snowData(rows) {
  const url = `${API}?latitude=${rows.map(r => r.lat).join(',')}&longitude=${rows.map(r => r.lon).join(',')}` +
    `&elevation=${rows.map(r => r.elevation).join(',')}&hourly=snow_depth&daily=snowfall_sum,temperature_2m_max,temperature_2m_min&forecast_days=7&timezone=auto`;
  const json = await OmCache.json(url, async () => (await fetchWithRetry(url)).json());
  const answers = Array.isArray(json) ? json : [json];
  if (answers.length !== rows.length) throw new Error(`Open-Meteo: ${answers.length} snow answers for ${rows.length} places`);
  return answers.map(answer => {
    // the hour now in the time of the place (timezone=auto)
    const local = new Date(Date.now() + (answer.utc_offset_seconds || 0) * 1000).toISOString().slice(0, 13);
    const at = answer.hourly.time.findIndex(time => time.slice(0, 13) === local);
    const depth = at >= 0 ? answer.hourly.snow_depth[at] : null;
    const d = answer.daily;
    return {
      depth: typeof depth === 'number' ? Math.round(depth * 100) : null,
      fresh: Math.round(d.snowfall_sum.reduce((sum, v) => sum + (v || 0), 0)),
      min: Math.min(...d.temperature_2m_min.filter(v => typeof v === 'number')),
      max: Math.max(...d.temperature_2m_max.filter(v => typeof v === 'number'))
    };
  });
}
// values: the model numbers of the rows (none: the rows stay as they are); measured: NIMH (nimh-snow.js), in <tfoot>
function fillSnow(html, values, measured, lang) {
  const cm = UNIT[lang] || 'cm';
  let n = 0;
  return html.replace(SNOW_TABLE, (m, start, body) => start + '<!-- volatile -->' + (!values ? body : body.replace(SNOW_ROW, (row, lat, lon, elevation, name) => {
    const v = values[n++];
    return `<tr data-lat="${lat}" data-lon="${lon}" data-elevation="${elevation}"><td>${name}</td>` +
      `<td>${v.depth === null ? '—' : `${v.depth} ${cm}`}</td><td>${v.fresh} ${cm}</td><td>${whole(v.min)} / ${whole(v.max)}</td></tr>`;
  })) + (html.includes('id="hikeSnow"') ? NimhSnow.tfoot(measured, lang).replace('измерване на пистата', 'измерване на място').replace('measured on the piste', 'measured on the spot') : NimhSnow.tfoot(measured, lang)) + '<!-- /volatile -->');
}

// "Today here and in Sofia" (Bulgarian pages of cities abroad, build-europe.js): today and tomorrow in the city and
// in Sofia, between <!-- volatile --> so that a new day is not a new lastmod
const LEAD = /<!-- volatile --><p class="storm-intro city-lead" id="cityLead"[^>]*>(?:<span data-nosnippet>)?[^<]*(?:<\/span>)?<\/p><!-- \/volatile -->/;
const ABROAD_TABLE = /(<table class="kp-table" id="abroadTable">[\s\S]*?<tbody>)<!-- volatile -->[\s\S]*?<!-- \/volatile -->/;
function fillAbroad(html, name, here, home) {
  const cell = (data, i) => {
    const d = data.daily;
    const words = condition(d.weather_code[i]).text.bg;
    return `${whole(d.temperature_2m_min[i])} / ${whole(d.temperature_2m_max[i])}, ${words.charAt(0).toLocaleLowerCase('bg-BG') + words.slice(1)}`;
  };
  const row = (label, data) => `<tr><td>${esc(label)}</td><td>${cell(data, 0)}</td><td>${cell(data, 1)}</td></tr>`;
  return html.replace(ABROAD_TABLE, (m, start) => `${start}<!-- volatile -->${row(name, here)}${row('София', home)}<!-- /volatile -->`);
}

// The Bulgarian pages under /vremeto/ that carry the codes of NIMH in their HTML (not Pernik)
const bgCode = page => page.lang === 'bg' && page.url.startsWith('/vremeto/') && !page.url.startsWith('/vremeto/pernik/');

(async function main() {
  const folders = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
  // Bulgarian at the root, the other languages under /en/, /de/ ...
  const all = I18N.LANGS.flatMap(lang => ['/vremeto/', '/europe/'].map(folder => I18N.localUrl(lang, folder).slice(1, -1)))
    .concat(I18N.localUrl('ro', '/vremeto/bansko/').split('/').slice(1, 3).join('/'));  // Romanian: the ski resorts (text-ro.js)
  const pages = cityPages(folders.length ? folders : all);
  if (!pages.length) throw new Error('No city pages found');
  pages.forEach(page => {
    page.key = `${page.lat},${page.lon},${page.days}`;
    page.url = '/' + path.relative(ROOT, path.dirname(page.file)).split(path.sep).join('/') + '/';
  });
  // one request per chunk of places with the same number of days
  // Sofia for the "Today here and in Sofia" block of the Bulgarian pages of cities abroad (build-europe.js)
  const sofia = pages.find(page => page.url === '/vremeto/sofia/') || cityPages(['vremeto/sofia']).map(page => ({ ...page, key: `${page.lat},${page.lon},${page.days}` }))[0];
  const withBlock = pages.some(page => ABROAD_TABLE.test(page.html));
  if (withBlock && !sofia) throw new Error('/vremeto/sofia/ not found (needed for the block "today here and in Sofia")');
  const places = [...new Map(pages.concat(withBlock ? [sofia] : []).map(page => [page.key, page])).values()].sort((a, b) => a.days - b.days);
  const data = await forecasts(places);
  const today = new Date().toISOString().slice(0, 10);
  // the official codes of NIMH (data/warnings-bg.json, build-warnings.js) for the start of the Bulgarian descriptions
  const warnings = WarningsHead.read();

  // the hours of tomorrow for the description test (TEST_GROUP); without them the description just has no "after X h" part
  let hourly = new Map();
  const testPages = [...new Map(pages.filter(inTest).map(page => [page.key, page])).values()];
  if (testPages.length) hourly = await hourlyData(testPages).catch(error => (console.log(`Hourly data for the description test: ${error.message}`), new Map()));

  // the snow of the ski resorts: one request per resort, shared by its pages in all languages
  const nimh = pages.some(page => SNOW_TABLE.test(page.html)) ? await NimhSnow.load() : null;
  const snow = new Map();
  for (const page of pages) {
    const rows = snowRows(page.html);
    if (!rows || !rows.length) continue;
    const key = rows.map(r => `${r.lat},${r.lon},${r.elevation}`).join(';');
    // without the snow the page still gets its forecast (the table is filled when the page opens)
    if (!snow.has(key)) snow.set(key, await snowData(rows).catch(error => (console.log(`Snow of ${rows[0].lat},${rows[0].lon}: ${error.message}`), null)));
    page.snow = snow.get(key) || undefined;
  }

  pages.forEach(page => {
    let count = 0;
    let html = page.html.replace(/(<div class="city-forecast" id="cityForecast"[^>]*>\n)[\s\S]*?(\n    <\/div>\n)/, (m, open, close) => {
      count++;
      return open + snapshot(page, data.get(page.key), today, bgCode(page) ? WarningsHead.cityWarnings(warnings, page.warn) : []) + close;
    });
    if (count !== 1) throw new Error(`${path.relative(ROOT, page.file)}: the forecast block was not found`);
    if (page.lead && page.days >= 10 && !page.weekend) html = html.replace(LEAD, () => `<!-- volatile --><p class="storm-intro city-lead" id="cityLead" style="font-weight:600">${noSnippet(page.lead)}</p><!-- /volatile -->`);
    // today's and tomorrow's sunrise of the Bulgarian city pages (sun.js; computed, no request)
    html = html.replace(SUN_TODAY, (m, lat, lon, where) => sunTodayHtml(where, Number(lat), Number(lon)) || m);
    if (ABROAD_TABLE.test(html)) html = fillAbroad(html, page.name, data.get(page.key), data.get(sofia.key));
    // the snow NIMH measured next to the resort (if any) and the most new snow of its places
    const measured = SNOW_TABLE.test(html) ? NimhSnow.forResort(nimh, page.url.split('/').find(part => NimhSnow.RESORTS[part]), today) : null;
    if (SNOW_TABLE.test(html)) html = fillSnow(html, page.snow, measured, page.lang);
    const snowNow = (page.snow || measured) && { measured, fresh: page.snow ? Math.max(...page.snow.map(v => v.fresh)) : 0 };
    // a code of NIMH in the province of the page first (Bulgarian pages under /vremeto/, not Pernik; CLAUDE.md "Official warnings")
    const code = bgCode(page) && !isDays(page) ? WarningsHead.cityLead(warnings, page.warn) : '';
    html = describePage(html, code + (inTest(page) ? testWords(data.get(page.key), hourly.get(page.key))
      : isAbroad(page) && !isDays(page) ? (abroadWords(data.get(page.key), page.days) || forecastWords(page, data.get(page.key), snowNow))
      : forecastWords(page, data.get(page.key), snowNow)));
    html = titlePage(html, dayTitle(page, data.get(page.key), snowNow, today));
    fs.writeFileSync(page.file, html);
  });
  // The sitemap is not touched: a new forecast is not new content (build-sitemap.js leaves it out)
  console.log(`Forecast of ${today} written to ${pages.length} pages (${places.length} places).`);
  OmCache.report('build-forecast.js');
})().catch(error => {
  console.error('build-forecast.js: ' + error.message);
  process.exit(1);
});
