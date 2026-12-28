// Extra forecast information for the Weather page:
//   - sunrise, sunset and moon phase for each day
//   - warning badges (storm, strong wind, heavy rain, snow, frost, heat)
//   - chart above the hourly table: temperature, precipitation, wind or clouds, chosen with buttons
// Texts in 7 languages via pickText() (/js/language-selector.js).
window.ForecastExtras = (function () {
  const T = {
    sunrise: { en: 'Sunrise', bg: 'Изгрев', de: 'Sonnenaufgang', it: 'Alba', es: 'Amanecer', fr: 'Lever du soleil', nl: 'Zonsopkomst' },
    sunset: { en: 'Sunset', bg: 'Залез', de: 'Sonnenuntergang', it: 'Tramonto', es: 'Atardecer', fr: 'Coucher du soleil', nl: 'Zonsondergang' },
    chartTemperature: { en: 'Temperature (°C)', bg: 'Температура (°C)', de: 'Temperatur (°C)', it: 'Temperatura (°C)', es: 'Temperatura (°C)', fr: 'Température (°C)', nl: 'Temperatuur (°C)' },
    chartRainChance: { en: 'Chance of rain', bg: 'Вероятност за валеж', de: 'Regenwahrscheinlichkeit', it: 'Probabilità di pioggia', es: 'Probabilidad de lluvia', fr: 'Probabilité de pluie', nl: 'Kans op regen' }
  };

  const moonPhases = [
    { key: 'moonNew', icon: '🌑', name: { en: 'New moon', bg: 'Новолуние', de: 'Neumond', it: 'Luna nuova', es: 'Luna nueva', fr: 'Nouvelle lune', nl: 'Nieuwe maan' } },
    { key: 'moonWaxCrescent', icon: '🌒', name: { en: 'Waxing crescent', bg: 'Растящ полумесец', de: 'Zunehmende Sichel', it: 'Falce crescente', es: 'Luna creciente', fr: 'Premier croissant', nl: 'Wassende sikkel' } },
    { key: 'moonFirstQ', icon: '🌓', name: { en: 'First quarter', bg: 'Първа четвърт', de: 'Erstes Viertel', it: 'Primo quarto', es: 'Cuarto creciente', fr: 'Premier quartier', nl: 'Eerste kwartier' } },
    { key: 'moonWaxGibbous', icon: '🌔', name: { en: 'Waxing gibbous', bg: 'Растяща луна', de: 'Zunehmender Mond', it: 'Gibbosa crescente', es: 'Gibosa creciente', fr: 'Gibbeuse croissante', nl: 'Wassende maan' } },
    { key: 'moonFull', icon: '🌕', name: { en: 'Full moon', bg: 'Пълнолуние', de: 'Vollmond', it: 'Luna piena', es: 'Luna llena', fr: 'Pleine lune', nl: 'Volle maan' } },
    { key: 'moonWaneGibbous', icon: '🌖', name: { en: 'Waning gibbous', bg: 'Намаляваща луна', de: 'Abnehmender Mond', it: 'Gibbosa calante', es: 'Gibosa menguante', fr: 'Gibbeuse décroissante', nl: 'Afnemende maan' } },
    { key: 'moonLastQ', icon: '🌗', name: { en: 'Last quarter', bg: 'Последна четвърт', de: 'Letztes Viertel', it: 'Ultimo quarto', es: 'Cuarto menguante', fr: 'Dernier quartier', nl: 'Laatste kwartier' } },
    { key: 'moonWaneCrescent', icon: '🌘', name: { en: 'Waning crescent', bg: 'Намаляващ полумесец', de: 'Abnehmende Sichel', it: 'Falce calante', es: 'Luna menguante', fr: 'Dernier croissant', nl: 'Afnemende sikkel' } }
  ];

  const warningTexts = {
    thunder: { icon: '⛈️', text: { en: 'Thunderstorms', bg: 'Гръмотевици', de: 'Gewitter', it: 'Temporali', es: 'Tormentas', fr: 'Orages', nl: 'Onweer' } },
    wind: { icon: '💨', text: { en: 'Strong wind', bg: 'Силен вятър', de: 'Starker Wind', it: 'Vento forte', es: 'Viento fuerte', fr: 'Vent fort', nl: 'Harde wind' } },
    rain: { icon: '🌧️', text: { en: 'Heavy rain', bg: 'Обилни валежи', de: 'Starkregen', it: 'Pioggia intensa', es: 'Lluvia intensa', fr: 'Fortes pluies', nl: 'Zware regen' } },
    snow: { icon: '❄️', text: { en: 'Snow', bg: 'Сняг', de: 'Schnee', it: 'Neve', es: 'Nieve', fr: 'Neige', nl: 'Sneeuw' } },
    frost: { icon: '🧊', text: { en: 'Frost', bg: 'Слана', de: 'Frost', it: 'Gelate', es: 'Heladas', fr: 'Gel', nl: 'Vorst' } },
    heat: { icon: '🔥', text: { en: 'Heat', bg: 'Жега', de: 'Hitze', it: 'Caldo intenso', es: 'Calor intenso', fr: 'Chaleur', nl: 'Hitte' } },
    fog: { icon: '🌫️', text: { en: 'Fog', bg: 'Мъгла', de: 'Nebel', it: 'Nebbia', es: 'Niebla', fr: 'Brouillard', nl: 'Mist' } },
    drizzle: { icon: '🌦️', text: { en: 'Drizzle', bg: 'Ръмене', de: 'Nieselregen', it: 'Pioggerella', es: 'Llovizna', fr: 'Bruine', nl: 'Motregen' } }
  };

  // Weather codes (WMO, as used by Open-Meteo)
  const FOG_CODES = [45, 48];
  const DRIZZLE_CODES = [51, 53, 55, 56, 57];
  const SNOW_CODES = [71, 73, 75, 77, 85, 86];
  const THUNDER_CODES = [95, 96, 99];

  const locales = { en: 'en-GB', bg: 'bg-BG', de: 'de-DE', it: 'it-IT', es: 'es-ES', fr: 'fr-FR', nl: 'nl-NL' };

  function locale() {
    return locales[document.documentElement.lang] || 'en-GB';
  }

  function escapeAttribute(text) {
    return String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  // ---- Moon phase (from the date, no request needed) ----
  // Days since a known new moon (2000-01-06 18:14 UTC), modulo the synodic month
  function moonPhase(isoDate) {
    const synodicMonth = 29.530588853;
    const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14);
    const noon = Date.parse(isoDate + 'T12:00:00Z');
    const age = (((noon - knownNewMoon) / 86400000) % synodicMonth + synodicMonth) % synodicMonth;
    return moonPhases[Math.round(age / synodicMonth * 8) % 8];
  }

  // HTML for the "Sun & Moon" cell of a forecast day
  function sunMoonCell(isoDate, sunrise, sunset) {
    const moon = moonPhase(isoDate);
    const time = value => (value || '').substring(11, 16);
    // Medallion icons (weather-icons.js); the emoji is the fallback
    const icon = (key, emoji, title) => window.WeatherIcons ? WeatherIcons.medal(key, escapeAttribute(title), 'md') : emoji;
    return `<span class="sm-time" title="${escapeAttribute(pickText(T.sunrise))}">${icon('sunrise', '🌅', pickText(T.sunrise))} ${time(sunrise)}</span>` +
      ` <span class="sm-time" title="${escapeAttribute(pickText(T.sunset))}">${icon('sunset', '🌇', pickText(T.sunset))} ${time(sunset)}</span>` +
      `<br><span class="moon-phase" title="${escapeAttribute(pickText(moon.name))}">${icon(moon.key, moon.icon, pickText(moon.name))} ${pickText(moon.name)}</span>`;
  }

  // ---- Warning badges for a forecast day ----
  function badgesFor(keys) {
    return keys.map(key => {
      const warning = warningTexts[key];
      const icon = window.WeatherIcons ? WeatherIcons.medal(key, '', 'sm') : warning.icon;
      return `<span class="wx-warning wx-${key}">${icon} ${pickText(warning.text)}</span>`;
    }).join('');
  }

  // Shown in the "Forecast" column of the daily table
  // Wind: a mean wind of 50 km/h, or gusts of 60 km/h (the strongest of the models, js/forecast-core.js)
  function dayWarnings({ weatherCode, windMax, gustMax, precipitation, tempMin, tempMax }) {
    const found = [];
    if (THUNDER_CODES.includes(weatherCode)) found.push('thunder');
    if (FOG_CODES.includes(weatherCode)) found.push('fog');
    if (windMax >= 50 || gustMax >= 60) found.push('wind');
    if (precipitation >= 20) found.push('rain');
    if (SNOW_CODES.includes(weatherCode)) found.push('snow');
    if (tempMin <= 0) found.push('frost');
    if (tempMax >= 35) found.push('heat');
    return badgesFor(found);
  }

  // Phenomena of one hour, shown in the "Forecast" column of the hourly table.
  // Frost is taken as a temperature at or below 0 °C without precipitation.
  function hourWarnings({ weatherCode, windspeed, gust, precipitation, temperature }) {
    const found = [];
    if (THUNDER_CODES.includes(weatherCode)) found.push('thunder');
    if (FOG_CODES.includes(weatherCode)) found.push('fog');
    if (DRIZZLE_CODES.includes(weatherCode)) found.push('drizzle');
    if (SNOW_CODES.includes(weatherCode)) found.push('snow');
    if (temperature <= 0 && !(precipitation > 0)) found.push('frost');
    if (windspeed >= 50 || gust >= 60) found.push('wind');
    if (temperature >= 35) found.push('heat');
    const badges = badgesFor(found);
    return badges ? `<div class="wx-warnings">${badges}</div>` : '';
  }

  // ---- Hourly temperature chart ----
  let chartPoints = null;
  let todayPoints = null; // the hours of today, for the chart under "now"

  const NOW_TEXT = { en: 'now', bg: 'сега', de: 'jetzt', it: 'ora', es: 'ahora', fr: 'maintenant', nl: 'nu' };

  // The hour you point at: a line, and a small box with the time and the values of the chosen chart.
  // If the chart is for today (in the place's time), a dashed line marks the current hour.
  function decorateChart(chart, width, pad, chartPoints) {
    const svg = chart.querySelector('svg');
    if (!svg || !chartPoints) return;
    const count = chartPoints.length;
    const step = (width - pad.left - pad.right) / (count - 1);
    const xAt = i => pad.left + i * step;
    const ns = 'http://www.w3.org/2000/svg';

    if (clockZone) {
      try {
        const [date, time] = new Date().toLocaleString('sv-SE', { timeZone: clockZone }).split(' ');
        if (chartPoints[0].date === date) {
          let index = -1;
          chartPoints.forEach((p, i) => { if (p.time <= time.slice(0, 5)) index = i; });
          if (index >= 0) {
            const line = document.createElementNS(ns, 'line');
            line.setAttribute('x1', xAt(index)); line.setAttribute('x2', xAt(index));
            line.setAttribute('y1', 4); line.setAttribute('y2', 220 - pad.bottom);
            line.setAttribute('class', 'chart-now-line');
            const label = document.createElementNS(ns, 'text');
            // above the plot, where it does not cover the numbers
            const late = xAt(index) > width - 60;
            label.setAttribute('x', xAt(index) + (late ? -4 : 4)); label.setAttribute('y', 9);
            if (late) label.setAttribute('text-anchor', 'end');
            label.setAttribute('class', 'chart-now-label');
            label.textContent = pickText(NOW_TEXT);
            svg.insertBefore(line, svg.querySelector('.chart-value, .chart-dry'));
            svg.append(label);
          }
        }
      } catch (e) { /* unknown time zone: no marker */ }
    }

    const hoverLine = document.createElementNS(ns, 'line');
    hoverLine.setAttribute('y1', pad.top); hoverLine.setAttribute('y2', 220 - pad.bottom);
    hoverLine.setAttribute('class', 'chart-hover-line');
    hoverLine.style.display = 'none';
    svg.appendChild(hoverLine);
    let tip = chart.querySelector('.chart-tip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'chart-tip';
      tip.hidden = true;
      chart.appendChild(tip);
    }
    const hide = () => { hoverLine.style.display = 'none'; tip.hidden = true; };
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('pointermove', event => {
      const box = svg.getBoundingClientRect();
      const vx = (event.clientX - box.left) / box.width * width;
      const i = Math.max(0, Math.min(count - 1, Math.round((vx - pad.left) / step)));
      const p = chartPoints[i];
      hoverLine.setAttribute('x1', xAt(i)); hoverLine.setAttribute('x2', xAt(i));
      hoverLine.style.display = '';
      tip.textContent = tipText(p);
      tip.hidden = false;
      const left = xAt(i) / width * box.width;
      tip.style.left = Math.max(40, Math.min(box.width - 40, left)) + 'px';
    });
  }

  // What the chart shows is chosen with the buttons above it, like the layer of the maps (owner, 26 Dec 2026)
  const VIEWS = [
    { key: 'temperature', text: { en: 'Temperature', bg: 'Температура', de: 'Temperatur', it: 'Temperatura', es: 'Temperatura', fr: 'Température', nl: 'Temperatuur' } },
    { key: 'rain', text: { en: 'Precipitation', bg: 'Валежи', de: 'Niederschlag', it: 'Precipitazioni', es: 'Precipitación', fr: 'Précipitations', nl: 'Neerslag' } },
    { key: 'wind', text: { en: 'Wind', bg: 'Вятър', de: 'Wind', it: 'Vento', es: 'Viento', fr: 'Vent', nl: 'Wind' } },
    { key: 'clouds', text: { en: 'Clouds', bg: 'Облачност', de: 'Bewölkung', it: 'Nuvole', es: 'Nubes', fr: 'Nuages', nl: 'Bewolking' } }
  ];
  const CHART_T = {
    today: { en: 'Today by the hour', bg: 'Днес по часове', de: 'Heute stündlich', it: 'Oggi ora per ora', es: 'Hoy por horas', fr: 'Aujourd’hui heure par heure', nl: 'Vandaag per uur' },
    choose: { en: 'What the chart shows', bg: 'Какво показва графиката', de: 'Was das Diagramm zeigt', it: 'Cosa mostra il grafico', es: 'Qué muestra el gráfico', fr: 'Ce que montre le graphique', nl: 'Wat de grafiek toont' },
    rain: { en: 'Precipitation (mm)', bg: 'Валежи (мм)', de: 'Niederschlag (mm)', it: 'Precipitazioni (mm)', es: 'Precipitación (mm)', fr: 'Précipitations (mm)', nl: 'Neerslag (mm)' },
    dry: { en: 'No precipitation expected', bg: 'Не се очакват валежи', de: 'Kein Niederschlag erwartet', it: 'Nessuna precipitazione prevista', es: 'No se esperan precipitaciones', fr: 'Pas de précipitations prévues', nl: 'Geen neerslag verwacht' },
    wind: { en: 'Wind (km/h)', bg: 'Вятър (км/ч)', de: 'Wind (km/h)', it: 'Vento (km/h)', es: 'Viento (km/h)', fr: 'Vent (km/h)', nl: 'Wind (km/h)' },
    gusts: { en: 'Gusts (km/h)', bg: 'Пориви (км/ч)', de: 'Böen (km/h)', it: 'Raffiche (km/h)', es: 'Rachas (km/h)', fr: 'Rafales (km/h)', nl: 'Windstoten (km/h)' },
    clouds: { en: 'Cloud cover (%)', bg: 'Облачност (%)', de: 'Bewölkung (%)', it: 'Nuvolosità (%)', es: 'Nubosidad (%)', fr: 'Couverture nuageuse (%)', nl: 'Bewolking (%)' }
  };
  const VIEW_KEY = 'hourlyChartView';
  let chartView = 'temperature';
  try { if (VIEWS.some(v => v.key === localStorage.getItem(VIEW_KEY))) chartView = localStorage.getItem(VIEW_KEY); } catch (e) { /* no storage */ }

  const isNumber = v => typeof v === 'number' && isFinite(v);
  // The bare numbers in the chart: js/units.js converts only texts with a unit beside them
  const imperial = () => !!(window.Units && window.Units.imperial);
  const speedText = v => String(Math.round(imperial() ? v * 0.621371 : v));
  const rainText = v => (imperial() ? (v / 25.4).toFixed(2) : String(Math.round(v * 10) / 10));

  function tipText(p) {
    const bg = document.documentElement.lang === 'bg';
    const chance = isNumber(p.rainChance) && p.rainChance > 0 ? ` · ${p.rainChance}%` : '';
    if (chartView === 'rain') return `${p.time} · ${Math.round((p.rain || 0) * 10) / 10} ${bg ? 'мм' : 'mm'}${chance}`;
    if (chartView === 'wind') return `${p.time} · ${Math.round(p.wind)} ${bg ? 'км/ч' : 'km/h'}${isNumber(p.gust) ? ` (${gustLabel()} ${Math.round(p.gust)} ${bg ? 'км/ч' : 'km/h'})` : ''}`;
    if (chartView === 'clouds') return `${p.time} · ${Math.round(p.clouds)}%`;
    return `${p.time} · ${Math.round(p.temperature * 10) / 10}°${chance ? ` · ☔ ${p.rainChance}%` : ''}`;
  }

  function buildSwitch(chart) {
    const row = document.createElement('div');
    row.className = 'chart-views';
    row.setAttribute('role', 'group');
    VIEWS.forEach(view => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.view = view.key;
      button.addEventListener('click', () => {
        chartView = view.key;
        try { localStorage.setItem(VIEW_KEY, chartView); } catch (e) { /* no storage */ }
        redrawCharts();
      });
      row.appendChild(button);
    });
    chart.appendChild(row);
  }

  // Two charts with the same buttons (28 Dec 2026, owner): today's under the "now" panel (#todayChart, the hours come
  // with the request of ui-extras.js) and the chosen day's above its hours (#hourlyChart). Today is drawn only once,
  // under "now": the one above the hours is hidden then.
  function renderHourlyChart(points) {
    if (points) chartPoints = points;
    const block = document.getElementById('hourlyTableBlock');
    if (!block) return;
    const heading = block.querySelector('h2');
    drawChart('hourlyChart', chartPoints, chart => (heading || block.firstChild).insertAdjacentElement(heading ? 'afterend' : 'beforebegin', chart));
    hideRepeated();
  }

  // points: the hours of today (null: none, the chart goes away); anchor: the element it stands under
  function renderTodayChart(points, anchor) {
    todayPoints = points && points.length > 1 ? points : null;
    const old = document.getElementById('todayChart');
    if (old) old.hidden = !todayPoints;
    if (todayPoints) drawChart('todayChart', todayPoints, chart => anchor.insertAdjacentElement('afterend', chart));
    hideRepeated();
  }

  function hideRepeated() {
    const chart = document.getElementById('hourlyChart');
    if (!chart || !chartPoints || !chartPoints.length) return;
    const repeated = !!todayPoints && chartPoints[0].date === todayPoints[0].date;
    const shown = chart.hidden && !repeated;
    chart.hidden = repeated;
    if (shown) drawChart('hourlyChart', chartPoints); // it had no width while it was hidden
  }

  function redrawCharts() {
    if (todayPoints) drawChart('todayChart', todayPoints);
    renderHourlyChart();
  }

  function drawChart(id, chartPoints, place) {
    if (!chartPoints || chartPoints.length < 2) return;

    let chart = document.getElementById(id);
    if (!chart && !place) return;
    if (!chart) {
      chart = document.createElement('div');
      chart.id = id;
      chart.className = 'hourly-chart';
      if (id === 'todayChart') {
        const title = document.createElement('h2');
        title.className = 'chart-title';
        chart.appendChild(title);
      }
      buildSwitch(chart);
      const plot = document.createElement('div');
      plot.className = 'chart-plot';
      chart.appendChild(plot);
      place(chart);
      // drawn for the width it has, so the numbers keep their size on a phone; again when the phone is turned
      if (window.ResizeObserver) new ResizeObserver(() => {
        if (chart.dataset.width && plot.clientWidth && Math.abs(plot.clientWidth - chart.dataset.width) > 8) redrawCharts();
      }).observe(plot);
    }
    const plot = chart.querySelector('.chart-plot');
    const title = chart.querySelector('.chart-title');
    if (title) title.textContent = pickText(CHART_T.today);
    chart.dataset.view = chartView;
    chart.dataset.width = plot.clientWidth || '';
    const group = chart.querySelector('.chart-views');
    group.setAttribute('aria-label', pickText(CHART_T.choose));
    group.querySelectorAll('button').forEach(button => {
      button.textContent = pickText(VIEWS.find(v => v.key === button.dataset.view).text);
      button.setAttribute('aria-pressed', String(button.dataset.view === chartView));
    });

    const data = chartPoints, count = data.length;
    const width = Math.max(280, plot.clientWidth || 720), height = 220;
    const pad = { left: 46, right: 16, top: 18, bottom: chartView === 'rain' ? 44 : 28 };
    const plotWidth = width - pad.left - pad.right, plotHeight = height - pad.top - pad.bottom;
    const base = height - pad.bottom;
    const x = i => pad.left + i * plotWidth / (count - 1);
    const barWidth = Math.max(2, plotWidth / count * 0.6);
    // every how many points a number or an hour fits
    const every = px => Math.max(1, Math.ceil(px * count / plotWidth));

    const scale = (min, max) => v => pad.top + (max - v) * plotHeight / (max - min);
    const grid = (y, ticks, text) => ticks.map(t => `<line x1="${pad.left}" x2="${width - pad.right}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" class="chart-grid"/><text x="${pad.left - 14}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${text(t)}</text>`).join('');
    const bars = (value, y, cls) => data.map((p, i) => {
      const h = base - y(value(p) || 0);
      return h > 0 ? `<rect x="${(x(i) - barWidth / 2).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${h.toFixed(1)}" class="${cls}"/>` : '';
    }).join('');
    const line = (value, y, cls) => {
      let open = false;
      const path = data.map((p, i) => {
        if (!isNumber(value(p))) { open = false; return ''; }
        const part = `${open ? 'L' : 'M'}${x(i).toFixed(1)},${y(value(p)).toFixed(1)}`;
        open = true;
        return part;
      }).join(' ');
      return `<path d="${path}" class="${cls}"/>`;
    };
    const dots = (value, y, cls) => data.map((p, i) => (isNumber(value(p)) ? `<circle cx="${x(i).toFixed(1)}" cy="${y(value(p)).toFixed(1)}" r="${count > 30 ? 1.5 : 3}" class="${cls}"/>` : '')).join('');
    const label = (i, y, text, cls) => `<text x="${x(i).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" class="chart-value ${cls}">${text}</text>`;
    const legend = items => `<div class="chart-legend">${items.map(([cls, text]) => `<span class="chart-item"><span class="${cls}"></span>${pickText(text)}</span>`).join('')}</div>`;

    let body, keys, name;
    if (chartView === 'rain') {
      name = CHART_T.rain;
      const top = Math.max(2, Math.ceil(Math.max(...data.map(p => p.rain || 0)) * 1.15));
      const y = scale(0, top);
      const wet = data.some(p => p.rain > 0);
      const step = every(26), chanceStep = every(34);
      body = grid(y, [0, top / 2, top], rainText) + bars(p => p.rain, y, 'chart-bar-rain') +
        data.map((p, i) => (i % step === 0 && p.rain > 0 ? label(i, Math.max(11, y(p.rain) - 5), rainText(p.rain), 'is-rain') : '')).join('') +
        data.map((p, i) => (i % chanceStep === 0 && isNumber(p.rainChance) ? label(i, height - 24, `${p.rainChance}%`, 'is-chance') : '')).join('') +
        (wet ? '' : `<text x="${(pad.left + plotWidth / 2).toFixed(1)}" y="${(pad.top + plotHeight / 2 - 12).toFixed(1)}" text-anchor="middle" class="chart-dry">${pickText(CHART_T.dry)}</text>`);
      keys = [['legend-bar-rain', CHART_T.rain], ['legend-percent', T.chartRainChance]];
    } else if (chartView === 'wind') {
      name = CHART_T.wind;
      const top = Math.max(20, Math.ceil(Math.max(...data.map(p => Math.max(p.wind || 0, p.gust || 0))) * 1.12 / 10) * 10);
      const y = scale(0, top), step = every(28);
      body = grid(y, [0, top / 2, top], speedText) + line(p => p.gust, y, 'chart-line-gust') + line(p => p.wind, y, 'chart-line-wind') + dots(p => p.gust, y, 'chart-dot-gust') + dots(p => p.wind, y, 'chart-dot-wind') +
        data.map((p, i) => {
          if (i % step) return '';
          const wind = isNumber(p.wind), gust = isNumber(p.gust);
          // the wind's number goes under its dot; at the bottom of the chart, where it does not fit, it is left to the axis
          return (gust ? label(i, Math.max(11, y(p.gust) - 7), speedText(p.gust), 'is-gust') : '') +
            (wind && y(p.wind) + 16 < base ? label(i, y(p.wind) + 16, speedText(p.wind), 'is-wind') : '');
        }).join('');
      keys = [['legend-line-wind', CHART_T.wind], ['legend-line-gust', CHART_T.gusts]];
    } else if (chartView === 'clouds') {
      name = CHART_T.clouds;
      const y = scale(0, 100), step = every(28);
      body = grid(y, [0, 50, 100], t => `${t}%`) + bars(p => p.clouds, y, 'chart-bar-cloud') +
        data.map((p, i) => (i % step === 0 && isNumber(p.clouds) ? label(i, Math.max(11, y(p.clouds) - 5), Math.round(p.clouds), 'is-cloud') : '')).join('');
      keys = [['legend-bar-cloud', CHART_T.clouds]];
    } else {
      name = T.chartTemperature;
      const temps = data.map(p => p.temperature);
      let min = Math.floor(Math.min(...temps)) - 1, max = Math.ceil(Math.max(...temps)) + 1;
      if (max - min < 4) { min -= 2; max += 2; }
      const y = scale(min, max), percent = scale(0, 100), step = every(22);
      let labelled = 0;
      // the numbers alternately above and below the line, so neighbours do not touch
      body = grid(y, [min, Math.round((min + max) / 2), max], t => `${t}°`) + bars(p => p.rainChance, percent, 'chart-rain') + line(p => p.temperature, y, 'chart-line') + dots(p => p.temperature, y, 'chart-dot') +
        data.map((p, i) => {
          if (i % step) return '';
          const py = y(p.temperature);
          return label(i, labelled++ % 2 === 0 ? Math.max(11, py - 8) : Math.min(base - 3, py + 17), `${Math.round(p.temperature)}°`, 'is-temp');
        }).join('');
      keys = [['legend-line', T.chartTemperature], ['legend-rain', T.chartRainChance]];
    }
    const hourStep = Math.max(every(46), Math.ceil(count / 8));
    const hours = data.map((p, i) => (i % hourStep === 0 ? `<text x="${x(i).toFixed(1)}" y="${height - 8}" text-anchor="middle">${p.time}</text>` : '')).join('');

    plot.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeAttribute(pickText(name))}">${body}${hours}</svg>${legend(keys)}`;
    decorateChart(plot, width, pad, chartPoints);
  }

  // ---- Local time of the selected place, kept current ----
  // Only when the place's clock differs from the visitor's (owner, 30 Nov 2026: for Sofia or Plovdiv
  // seen from Bulgaria the line only repeats the phone's clock); shown for Munich seen from Sofia
  const sameClock = zone => {
    const at = z => new Date().toLocaleString('en-GB', { timeZone: z, day: '2-digit', hour: '2-digit', minute: '2-digit' });
    try { return at(zone) === at(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) { return false; }
  };
  window.sameClock = sameClock;
  let clockZone = null;
  let clockTimer = null;

  function renderClock() {
    const element = document.getElementById('local-time');
    if (!element || !clockZone) return;
    if (sameClock(clockZone)) { element.textContent = ''; element.style.display = 'none'; return; }
    element.style.display = '';
    let text;
    try {
      text = new Date().toLocaleString(locale(), { timeZone: clockZone, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return; // unknown time zone
    }
    element.textContent = `${_t('localTime')}: ${text}`;
  }

  function startLocalClock(timeZone) {
    clockZone = timeZone;
    renderClock();
    clearInterval(clockTimer);
    clockTimer = setInterval(renderClock, 30000);
  }

  // Re-render the texts when the language changes
  function onLanguageChange() {
    renderClock();
    redrawCharts();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const languageSelect = document.getElementById('language');
    if (languageSelect) languageSelect.addEventListener('change', onLanguageChange);
  });

  // "gusts" in the language of the page (hourly table, day cards)
  const GUSTS = { en: 'gusts', bg: 'пориви', de: 'Böen', it: 'raffiche', es: 'rachas', fr: 'rafales', nl: 'windstoten' };
  function gustLabel() {
    let lang = document.documentElement.dataset.pageLang;
    if (!lang) { try { lang = localStorage.getItem('selectedLanguage'); } catch (e) { /* no storage */ } }
    return GUSTS[lang] || GUSTS[document.documentElement.lang] || GUSTS.en;
  }

  return { sunMoonCell, dayWarnings, hourWarnings, renderHourlyChart, renderTodayChart, startLocalClock, gustLabel };
})();
