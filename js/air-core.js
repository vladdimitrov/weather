// Air quality in the Bulgarian cities (/vremeto/kachestvo-na-vazduha/): the pure parts shared by the
// daily build (.github/scripts/build-air.js through air-page.js) and the browser (/js/air.js, live refresh).
// Data: the air quality API of Open-Meteo (forecast of CAMS Europe, Copernicus): a model, not a measurement.
//   Air.url(cities)            one request for all places
//   Air.rows(cities, answer)   [{ slug, name, aqi, pm25, pm10, worst, dayAqi, dayPm10, time }]
//   Air.body(rows)             the rows of the table (worst air now first)
//   Air.summary(rows)          the line "Днес: най-замърсено в …, препоръка: …" (HTML)
//   Air.head(rows, dateWords)  the title and description of the day, or null on clean days
// The colours are a scale (the levels of the index), never the colours of the NIMH codes.
(function (root) {
  'use strict';

  const API = 'https://air-quality-api.open-meteo.com/v1/air-quality';
  // European Air Quality Index of Open-Meteo: 0-20 good ... over 100 extremely poor
  const LEVELS = [
    { max: 20, name: 'добро', color: '#50f0e6', ink: '#10202a' },
    { max: 40, name: 'задоволително', color: '#50ccaa', ink: '#10202a' },
    { max: 60, name: 'умерено', color: '#f0e641', ink: '#10202a' },
    { max: 80, name: 'лошо', color: '#ff5050', ink: '#10202a' },
    { max: 100, name: 'много лошо', color: '#960032', ink: '#ffffff' },
    { max: Infinity, name: 'изключително лошо', color: '#7d2181', ink: '#ffffff' }
  ];
  const RANGES = ['0–20', '20–40', '40–60', '60–80', '80–100', 'над 100'];
  // The health messages of the European Environment Agency (EEA) for the European Air Quality Index,
  // translated: [general population, sensitive populations]. Nothing beyond them.
  const ADVICE = [
    ['Качеството на въздуха е добро. Продължете обичайните си дейности навън.', 'Качеството на въздуха е добро. Продължете обичайните си дейности навън.'],
    ['Продължете обичайните си дейности навън.', 'Продължете обичайните си дейности навън.'],
    ['Продължете обичайните си дейности навън.', 'Помислете дали да не намалите интензивните дейности навън, ако имате оплаквания.'],
    ['Помислете дали да не намалите интензивните дейности навън, ако имате оплаквания като парене в очите, кашлица или болки в гърлото.', 'Помислете дали да не намалите физическата активност, особено навън, особено ако имате оплаквания.'],
    ['Помислете дали да не намалите интензивните дейности навън, ако имате оплаквания като парене в очите, кашлица или болки в гърлото.', 'Намалете физическата активност, особено навън, особено ако имате оплаквания.'],
    ['Намалете физическата активност навън.', 'Избягвайте физическа активност навън.']
  ];
  const SENSITIVE = 'деца и възрастни с дихателни проблеми и възрастни със сърдечни заболявания';
  const SOURCE = 'Европейската агенция по околна среда (ЕАОС)';

  const level = aqi => (typeof aqi !== 'number' ? -1 : LEVELS.findIndex(step => aqi < step.max));
  const round = v => (typeof v === 'number' ? Math.round(v) : null);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const url = cities => `${API}?latitude=${cities.map(c => c.lat).join(',')}&longitude=${cities.map(c => c.lon).join(',')}` +
    '&current=european_aqi,pm2_5,pm10&hourly=european_aqi,pm10&timezone=Europe%2FSofia&forecast_days=3';

  function rows(cities, answer) {
    const places = Array.isArray(answer) ? answer : [answer];
    return cities.map((city, i) => {
      const data = places[i] || {};
      const now = data.current || {};
      const hourly = data.hourly || {};
      const times = hourly.time || [];
      if (typeof now.european_aqi !== 'number' || !now.time) return null;
      const start = Math.max(0, times.indexOf(now.time.slice(0, 13) + ':00'));
      const numbers = list => list.filter(v => typeof v === 'number');
      const max = list => (list.length ? Math.max(...list) : null);
      const ahead = numbers((hourly.european_aqi || []).slice(start, start + 48));
      // today: the hours of the calendar day in Sofia (the answer starts at midnight)
      const day = now.time.slice(0, 10);
      const today = times.map((t, n) => (t.slice(0, 10) === day ? n : -1)).filter(n => n >= 0);
      const pick = key => numbers(today.map(n => (hourly[key] || [])[n]));
      return {
        slug: city.slug, name: city.name,
        aqi: round(now.european_aqi), pm25: round(now.pm2_5), pm10: round(now.pm10),
        worst: round(max(ahead)), dayAqi: round(max(pick('european_aqi'))), dayPm10: round(max(pick('pm10'))),
        time: now.time
      };
    }).filter(Boolean);
  }

  const chip = value => {
    const n = level(value);
    if (n < 0) return '—';
    const L = LEVELS[n];
    return `<span class="air-chip" style="background:${L.color};color:${L.ink}">${L.name} · ${value}</span>`;
  };
  const sorted = list => list.slice().sort((a, b) => b.aqi - a.aqi || (b.pm10 || 0) - (a.pm10 || 0));
  const micro = v => (v === null ? '—' : `${v} µg/m³`);
  const body = list => sorted(list).map(r => `          <tr><td><a href="/vremeto/${r.slug}/">${esc(r.name)}</a></td><td>${chip(r.aqi)}</td><td>${micro(r.pm25)}</td><td>${micro(r.pm10)}</td><td>${chip(r.worst)}</td></tr>`).join('\n');

  // The most polluted places of the day (the highest index today, then PM10)
  const ranked = list => list.filter(r => typeof r.dayAqi === 'number').sort((a, b) => b.dayAqi - a.dayAqi || (b.dayPm10 || 0) - (a.dayPm10 || 0));
  const inCity = name => (/^[вВфФ]/.test(name) ? 'във ' : 'в ') + name;
  const and = names => (names.length > 1 ? `${names.slice(0, -1).join(', ')} и ${names[names.length - 1]}` : names[0] || '');
  const POLLUTED = 40; // from "умерено": the day gets its own title

  function summary(list) {
    const top = ranked(list);
    if (!top.length) return '';
    const first = top[0];
    const worst = level(first.dayAqi);
    const advice = ADVICE[worst];
    const others = top.slice(1, 3).filter(r => r.dayAqi >= POLLUTED);
    const pm = typeof first.dayPm10 === 'number' ? `, PM10 до ${first.dayPm10} µg/m³` : '';
    const where = first.dayAqi >= POLLUTED
      ? `Днес: най-замърсено ${inCity(esc(first.name))} (индекс до ${first.dayAqi} – ${LEVELS[worst].name}${pm})${others.length ? `, след това ${and(others.map(r => `${esc(r.name)} (${r.dayAqi})`))}` : ''}.`
      : `Днес въздухът е добър или задоволителен навсякъде; най-високо ${inCity(esc(first.name))} – индекс до ${first.dayAqi}.`;
    const tip = advice[0] === advice[1]
      ? `Препоръка на ЕАОС: ${advice[0]}`
      : `Препоръка на ЕАОС при „${LEVELS[worst].name}“ – за всички: ${advice[0]} За чувствителните групи: ${advice[1]}`;
    return `${where} ${tip}`;
  }

  // { title, description } of the day, or null when the air is good or fair everywhere today
  function head(list, dateWords) {
    const top = ranked(list).filter(r => r.dayAqi >= POLLUTED);
    if (!top.length) return null;
    const named = top.slice(0, 2);
    const pm = Math.max(...named.map(r => r.dayPm10 || 0));
    const title = `Качество на въздуха днес (${dateWords}) – най-замърсено ${inCity(and(named.map(r => r.name)))}${pm ? `, ФПЧ до ${pm} µg/m³` : ''}`;
    const three = top.slice(0, 3);
    const description = `Днес (${dateWords}): индекс до ${three[0].dayAqi} (${LEVELS[level(three[0].dayAqi)].name}) ${inCity(three[0].name)}` +
      three.slice(1).map(r => `, ${r.dayAqi} ${inCity(r.name)}`).join('') + (pm ? `; ФПЧ PM10 до ${pm} µg/m³` : '') +
      `. Прогноза за 48 часа по градове – ${list.length} места, PM2.5, PM10 и препоръки на ЕАОС.`;
    return { title, description };
  }

  // the time of the data, "3 декември, 04:00 ч."
  function timeWords(time) {
    const [day, clock] = time.split('T');
    const [y, m, d] = day.split('-').map(Number);
    const month = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('bg-BG', { timeZone: 'UTC', day: 'numeric', month: 'long' });
    return `${month}, ${clock.slice(0, 5)} ч.`;
  }

  const Air = { API, LEVELS, RANGES, ADVICE, SENSITIVE, SOURCE, level, url, rows, body, chip, summary, head, timeWords };
  if (typeof module === 'object' && module.exports) module.exports = Air;
  else root.Air = Air;
})(typeof self !== 'undefined' ? self : this);
