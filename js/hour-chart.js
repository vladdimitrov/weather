// The chart of the hours of a day: temperature with precipitation, wind, sun against clouds or air quality with pollen, chosen with the buttons above
// it. Used by /weather/ (forecast-extras.js) and the city pages (city-forecast.js loads it). Styles: css/hour-chart.css.
//   HourChart.today(points, anchor)  today's chart (#todayChart), under anchor or in the box the page has for it
//   HourChart.day(points)            the chart of the chosen day of /weather/ (#hourlyChart)
//   HourChart.hours(hourly, now)     the points of today; setAir(hourly), setZone(timeZone), redraw()
window.HourChart = (function () {
  const pickText = texts => texts[document.documentElement.lang] || texts.en;
  const escapeText = text => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const GUSTS = { en: 'gusts', bg: 'пориви', de: 'Böen', it: 'raffiche', es: 'rachas', fr: 'rafales', nl: 'windstoten', ro: 'rafale' };
  let clockZone = null; // the time zone of the place, for the line "now"
  let chartPoints = null;
  let todayPoints = null; // the hours of today, for the chart under "now"

  const NOW_TEXT = { en: 'now', bg: 'сега', de: 'jetzt', it: 'ora', es: 'ahora', fr: 'maintenant', nl: 'nu', ro: 'acum' };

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
    { key: 'temperature', text: { en: 'Temperature', bg: 'Температура', de: 'Temperatur', it: 'Temperatura', es: 'Temperatura', fr: 'Température', nl: 'Temperatuur', ro: 'Temperatură' } },
    { key: 'wind', text: { en: 'Wind', bg: 'Вятър', de: 'Wind', it: 'Vento', es: 'Viento', fr: 'Vent', nl: 'Wind', ro: 'Vânt' } },
    { key: 'clouds', text: { en: 'Sun', bg: 'Слънце', de: 'Sonne', it: 'Sole', es: 'Sol', fr: 'Soleil', nl: 'Zon', ro: 'Soare' } },
    { key: 'air', text: { en: 'Air', bg: 'Въздух', de: 'Luft', it: 'Aria', es: 'Aire', fr: 'Air', nl: 'Lucht', ro: 'Aer' } }
  ];
  const CHART_T = {
    sunClouds: { en: 'Sun against clouds', bg: 'Слънце срещу облаци', de: 'Sonne gegen Wolken', it: 'Sole contro nuvole', es: 'Sol contra nubes', fr: 'Soleil contre nuages', ro: 'Soare contra nori', nl: 'Zon tegen wolken' },
    sun: { en: 'Sun (minutes per hour)', bg: 'Слънце (минути в часа)', de: 'Sonne (Minuten pro Stunde)', it: 'Sole (minuti all’ora)', es: 'Sol (minutos por hora)', fr: 'Soleil (minutes par heure)', ro: 'Soare (minute pe oră)', nl: 'Zon (minuten per uur)' },
    temperature: { en: 'Temperature (°C)', bg: 'Температура (°C)', de: 'Temperatur (°C)', it: 'Temperatura (°C)', es: 'Temperatura (°C)', fr: 'Température (°C)', nl: 'Temperatuur (°C)', ro: 'Temperatură (°C)' },
    chance: { en: 'Chance of rain', bg: 'Вероятност за валеж', de: 'Regenwahrscheinlichkeit', it: 'Probabilità di pioggia', es: 'Probabilidad de lluvia', fr: 'Probabilité de pluie', nl: 'Kans op regen', ro: 'Probabilitate de ploaie' },
    today: { en: 'Today by the hour', bg: 'Днес по часове', de: 'Heute stündlich', it: 'Oggi ora per ora', es: 'Hoy por horas', fr: 'Aujourd’hui heure par heure', nl: 'Vandaag per uur', ro: 'Astăzi pe ore' },
    choose: { en: 'What the chart shows', bg: 'Какво показва графиката', de: 'Was das Diagramm zeigt', it: 'Cosa mostra il grafico', es: 'Qué muestra el gráfico', fr: 'Ce que montre le graphique', nl: 'Wat de grafiek toont', ro: 'Ce arată graficul' },
    dry: { en: 'No precipitation expected', bg: 'Не се очакват валежи', de: 'Kein Niederschlag erwartet', it: 'Nessuna precipitazione prevista', es: 'No se esperan precipitaciones', fr: 'Pas de précipitations prévues', nl: 'Geen neerslag verwacht', ro: 'Nu se așteaptă precipitații' },
    wind: { en: 'Wind (km/h)', bg: 'Вятър (км/ч)', de: 'Wind (km/h)', it: 'Vento (km/h)', es: 'Viento (km/h)', fr: 'Vent (km/h)', nl: 'Wind (km/h)', ro: 'Vânt (km/h)' },
    gusts: { en: 'Gusts (km/h)', bg: 'Пориви (км/ч)', de: 'Böen (km/h)', it: 'Raffiche (km/h)', es: 'Rachas (km/h)', fr: 'Rafales (km/h)', nl: 'Windstoten (km/h)', ro: 'Rafale (km/h)' },
    clouds: { en: 'Cloud cover (%)', bg: 'Облачност (%)', de: 'Bewölkung (%)', it: 'Nuvolosità (%)', es: 'Nubosidad (%)', fr: 'Couverture nuageuse (%)', nl: 'Bewolking (%)', ro: 'Nebulozitate (%)' },
    air: { en: 'Air quality (European index)', bg: 'Качество на въздуха (европейски индекс)', de: 'Luftqualität (europäischer Index)', it: 'Qualità dell’aria (indice europeo)', es: 'Calidad del aire (índice europeo)', fr: 'Qualité de l’air (indice européen)', ro: 'Calitatea aerului (indicele european)', nl: 'Luchtkwaliteit (Europese index)' },
    airNote: { en: 'European index: lower is better. A forecast of the CAMS model, not measured.', bg: 'Европейски индекс: по-ниско е по-добре. Прогноза на модела CAMS, не е измерено.', de: 'Europäischer Index: niedriger ist besser. Vorhersage des Modells CAMS, nicht gemessen.', it: 'Indice europeo: più basso è meglio. Previsione del modello CAMS, non misurata.', es: 'Índice europeo: cuanto más bajo, mejor. Previsión del modelo CAMS, no medida.', fr: 'Indice européen : plus il est bas, mieux c’est. Prévision du modèle CAMS, non mesurée.', ro: 'Indicele european: mai mic este mai bine. Prognoza modelului CAMS, nu o măsurătoare.', nl: 'Europese index: lager is beter. Verwachting van het CAMS-model, niet gemeten.' },
    noAir: { en: 'No air quality forecast', bg: 'Няма прогноза за въздуха', de: 'Keine Luftqualitätsprognose', it: 'Nessuna previsione per l’aria', es: 'Sin previsión del aire', fr: 'Pas de prévision pour l’air', ro: 'Fără prognoză pentru aer', nl: 'Geen luchtverwachting' },
    loading: { en: 'Loading…', bg: 'Зареждане…', de: 'Wird geladen…', it: 'Caricamento…', es: 'Cargando…', fr: 'Chargement…', ro: 'Se încarcă…', nl: 'Laden…' }
  };
  // The European Air Quality Index (Open-Meteo, CAMS) and the colours of the EEA, as in js/air-core.js
  const AIR_COLORS = ['#50f0e6', '#50ccaa', '#f0e641', '#ff5050', '#960032', '#7d2181'];
  const AIR_LEVELS = {
    en: ['good', 'fair', 'moderate', 'poor', 'very poor', 'extremely poor'],
    bg: ['добро', 'задоволително', 'умерено', 'лошо', 'много лошо', 'изключително лошо'],
    de: ['gut', 'mäßig gut', 'mäßig', 'schlecht', 'sehr schlecht', 'extrem schlecht'],
    it: ['buona', 'discreta', 'moderata', 'scadente', 'molto scadente', 'pessima'],
    es: ['buena', 'aceptable', 'moderada', 'mala', 'muy mala', 'extremadamente mala'],
    fr: ['bonne', 'correcte', 'moyenne', 'médiocre', 'très médiocre', 'extrêmement mauvaise'],
    ro: ['bună', 'acceptabilă', 'moderată', 'slabă', 'foarte slabă', 'extrem de slabă'],
    nl: ['goed', 'redelijk', 'matig', 'slecht', 'zeer slecht', 'extreem slecht']
  };
  const airLevel = aqi => (aqi < 20 ? 0 : aqi < 40 ? 1 : aqi < 60 ? 2 : aqi < 80 ? 3 : aqi < 100 ? 4 : 5);
  // Pollen of the same model (CAMS, Europe, in the season), under the chart of the air: grains/m³ and the levels of
  // /vremeto/polen/ (js/health-core.js): from 10 moderate, 50 high, 200 very high
  const POLLEN = {
    alder_pollen: { en: 'Alder', bg: 'Елша', de: 'Erle', it: 'Ontano', es: 'Aliso', fr: 'Aulne', ro: 'Arin', nl: 'Els' },
    birch_pollen: { en: 'Birch', bg: 'Бреза', de: 'Birke', it: 'Betulla', es: 'Abedul', fr: 'Bouleau', ro: 'Mesteacăn', nl: 'Berk' },
    grass_pollen: { en: 'Grasses', bg: 'Треви', de: 'Gräser', it: 'Graminacee', es: 'Gramíneas', fr: 'Graminées', ro: 'Graminee', nl: 'Gras' },
    mugwort_pollen: { en: 'Mugwort', bg: 'Пелин', de: 'Beifuß', it: 'Artemisia', es: 'Artemisa', fr: 'Armoise', ro: 'Pelin', nl: 'Bijvoet' },
    ragweed_pollen: { en: 'Ragweed', bg: 'Амброзия', de: 'Ambrosia', it: 'Ambrosia', es: 'Ambrosía', fr: 'Ambroisie', ro: 'Ambrozie', nl: 'Ambrosia' },
    olive_pollen: { en: 'Olive', bg: 'Маслина', de: 'Olive', it: 'Olivo', es: 'Olivo', fr: 'Olivier', ro: 'Măslin', nl: 'Olijf' }
  };
  const POLLEN_LEVELS = {
    en: ['low', 'moderate', 'high', 'very high'], bg: ['нисък', 'умерен', 'висок', 'много висок'], de: ['niedrig', 'mäßig', 'hoch', 'sehr hoch'],
    it: ['basso', 'moderato', 'alto', 'molto alto'], es: ['bajo', 'moderado', 'alto', 'muy alto'], fr: ['faible', 'modéré', 'élevé', 'très élevé'],
    ro: ['scăzut', 'moderat', 'ridicat', 'foarte ridicat'], nl: ['laag', 'matig', 'hoog', 'zeer hoog']
  };
  const POLLEN_COLORS = [1, 2, 3, 5].map(n => AIR_COLORS[n]);
  const POLLEN_T = {
    title: { en: 'Pollen, highest of the day (grains/m³)', bg: 'Полени, най-много за деня (зърна/м³)', de: 'Pollen, Tageshöchstwert (Körner/m³)', it: 'Pollini, massimo del giorno (granuli/m³)', es: 'Polen, máximo del día (granos/m³)', fr: 'Pollens, maximum du jour (grains/m³)', ro: 'Polen, maximul zilei (granule/m³)', nl: 'Pollen, hoogste van de dag (korrels/m³)' },
    none: { en: 'none expected', bg: 'не се очакват', de: 'keine erwartet', it: 'non previsti', es: 'no se espera', fr: 'aucun prévu', ro: 'nu se așteaptă', nl: 'niet verwacht' },
    missing: { en: 'The model does not include cypress or hazel.', bg: 'Моделът не следи кипарис и леска.', de: 'Zypresse und Hasel sind im Modell nicht enthalten.', it: 'Il modello non comprende cipresso e nocciolo.', es: 'El modelo no incluye ciprés ni avellano.', fr: 'Le modèle ne comprend pas le cyprès ni le noisetier.', ro: 'Modelul nu include chiparosul și alunul.', nl: 'Cipres en hazelaar zitten niet in het model.' }
  };
  // Hazel is not in the answers of Open-Meteo: data/hazel.json (build-hazel.js), the highest value and hour of each day at
  // our places, asked only when the air is shown. No file or no source: no hazel, and the note says so.
  const HAZEL = { en: 'Hazel', bg: 'Леска', de: 'Hasel', it: 'Nocciolo', es: 'Avellano', fr: 'Noisetier', ro: 'Alun', nl: 'Hazelaar' };
  const HAZEL_SOURCES = { cams: 'CAMS, Copernicus', silam: 'SILAM, FMI' };
  const NO_CYPRESS = { en: 'The model does not include cypress.', bg: 'Моделът не следи кипарис.', de: 'Zypresse ist im Modell nicht enthalten.', it: 'Il modello non comprende il cipresso.', es: 'El modelo no incluye el ciprés.', fr: 'Le modèle ne comprend pas le cyprès.', ro: 'Modelul nu include chiparosul.', nl: 'Cipres zit niet in het model.' };
  let hazel = null, hazelAsked = false, place = null;
  function loadHazel() {
    if (hazelAsked) return;
    hazelAsked = true;
    fetch('/data/hazel.json').then(r => (r.ok ? r.json() : null)).then(data => {
      if (!data || !HAZEL_SOURCES[data.source] || !(data.places || []).length) return;
      hazel = data;
      if (chartView === 'air') redrawCharts();
    }).catch(() => { /* no hazel */ });
  }
  // [max, hour] on this date at the nearest of our places, up to 25 km away; null: not known
  function hazelOf(date) {
    const day = hazel && place ? hazel.days.indexOf(date) : -1;
    if (day < 0) return null;
    const km = p => Math.hypot((p[0] - place.lat) * 111, (p[1] - place.lon) * 111 * Math.cos(place.lat * Math.PI / 180));
    const near = hazel.places.reduce((a, b) => (km(b) < km(a) ? b : a));
    return km(near) <= 25 ? near[2 + day] : null;
  }
  const pollenLevel = v => (v >= 200 ? 3 : v >= 50 ? 2 : v >= 10 ? 1 : 0);
  let pollen = {}; // { birch_pollen: { "2026-04-10T14:00": 62, ... }, ... }
  // [{ key, max, time }] of the day, the most first; null: the model has no pollen for this place or day
  function pollenOf(points) {
    const nut = hazelOf(points[0].date);
    let known = !!nut;
    const list = Object.keys(POLLEN).map(key => {
      let max = 0, time = '';
      points.forEach(p => {
        const v = (pollen[key] || {})[`${p.date}T${p.time.slice(0, 2)}:00`];
        if (!isNumber(v)) return;
        known = true;
        if (v > max) { max = v; time = p.time; }
      });
      return { key, max: Math.round(max), time };
    }).concat(nut ? [{ key: 'hazel', max: nut[0], time: `${String(nut[1]).padStart(2, '0')}:00` }] : []).filter(item => item.max >= 1).sort((a, b) => b.max - a.max);
    return known ? list : null;
  }
  function pollenHtml(points) {
    const list = pollenOf(points);
    if (!list) return '';
    const bg = document.documentElement.lang === 'bg', nut = hazelOf(points[0].date);
    const note = `<span class="chart-pollen-title">${nut ? `${pickText(NO_CYPRESS)} ${pickText(HAZEL)}: ${HAZEL_SOURCES[hazel.source]}.` : pickText(POLLEN_T.missing)}${bg ? ' <a href="/vremeto/polen/">Полени в България по градове и месеци →</a>' : ''}</span></div>`;
    // which kinds: "none" for these is not "no pollen" (the cypress of the Mediterranean winter is not in the model)
    const names = [...(nut ? [HAZEL] : []), ...Object.values(POLLEN)].map(pickText).map(name => (document.documentElement.lang === 'de' ? name : name.toLowerCase())).join(', ');
    if (!list.length) return `<div class="chart-pollen"><span class="chart-pollen-none">${pickText(POLLEN_T.title).split(',')[0]} – ${names}: ${pickText(POLLEN_T.none)}</span>${note}`;
    return `<div class="chart-pollen"><span class="chart-pollen-title">${pickText(POLLEN_T.title)}</span>` + list.map(({ key, max, time }) => {
      const n = pollenLevel(max);
      return `<span class="chart-pollen-item"><span class="legend-air" style="background:${POLLEN_COLORS[n]}"></span><b>${pickText(key === 'hazel' ? HAZEL : POLLEN[key])}</b> ${max} · ${pickText(POLLEN_LEVELS)[n]} · ${time}</span>`;
    }).join('') + note;
  }
  let air = null; // { "2026-12-28T14:00": 35, ... }; null: not answered yet
  const airOf = p => { const v = air && air[`${p.date}T${p.time.slice(0, 2)}:00`]; return isNumber(v) ? v : null; };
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
    if (chartView === 'wind') return `${p.time} · ${Math.round(p.wind)} ${bg ? 'км/ч' : 'km/h'}${isNumber(p.gust) ? ` (${pickText(GUSTS)} ${Math.round(p.gust)} ${bg ? 'км/ч' : 'km/h'})` : ''}`;
    if (chartView === 'air') { const a = airOf(p); return a === null ? `${p.time} · –` : `${p.time} · ${Math.round(a)} · ${pickText(AIR_LEVELS)[airLevel(a)]}`; }
    if (chartView === 'clouds') return `${p.time} · ${isNumber(p.sun) ? `☀ ${Math.round(p.sun)} ${bg ? 'мин' : 'min'} · ` : ''}☁ ${Math.round(p.clouds)}%`;
    return `${p.time} · ${Math.round(p.temperature * 10) / 10}°${p.rainChance > 0 ? ` · ☔ ${p.rainChance}%` : ''}${p.rain >= 0.05 ? ` · ${Math.round(p.rain * 10) / 10} ${bg ? 'мм' : 'mm'}` : ''}`;
  }

  // Which bars get a number when there is no room for all: the highest first, at least gap points apart; the
  // zeros fill the rest, so a dry day does not look like a chart without data (28 Dec 2026, owner)
  function peaks(values, gap) {
    const chosen = [];
    values.map((v, i) => i).filter(i => isNumber(values[i])).sort((a, b) => values[b] - values[a] || a - b)
      .forEach(i => { if (chosen.every(k => Math.abs(k - i) >= gap)) chosen.push(i); });
    return chosen.sort((a, b) => a - b);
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
        if (chartView === 'air') loadHazel();
        redrawCharts();
      });
      row.appendChild(button);
    });
    chart.appendChild(row);
  }

  // Today's chart stands under the weather of now (#todayChart: /weather/ and the city pages), the one of a chosen day
  // above its hours (#hourlyChart, only /weather/). Today is drawn only once: the second one is hidden for it.
  function drawDay(points) {
    if (points) chartPoints = points;
    const block = document.getElementById('hourlyTableBlock');
    if (!block) return;
    const heading = block.querySelector('h2');
    drawChart('hourlyChart', chartPoints, chart => (heading || block.firstChild).insertAdjacentElement(heading ? 'afterend' : 'beforebegin', chart));
    hideRepeated();
  }

  // points: the hours of today (null: none, the chart goes away); anchor: the element it stands under
  function drawToday(points, anchor) {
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
    drawDay();
  }

  // Minutes of sun in an hour from the seconds of sunshine in a period, never more than the clouds leave: the sunshine of the
  // models counts a grey sky as full sun (28 Dec 2026, owner: 60 minutes of sun under 100 % cloud and "Облачно" above it)
  function sunMinutes(seconds, period, cloud, lowCloud) {
    if (!isNumber(seconds)) return null;
    const covered = Math.min(100, Math.max(isNumber(cloud) ? cloud : 0, isNumber(lowCloud) ? lowCloud : 0));
    return Math.min(seconds / period * 60, 60 * (100 - covered) / 100);
  }

  // Today's hours (local time of the place) from the "hourly" of Open-Meteo; now: its current.time
  function hoursOf(hours, now) {
    const today = (now || '').slice(0, 10);
    const at = (key, i) => (hours[key] || [])[i];
    const cloud = hours.cloud_cover ? 'cloud_cover' : 'cloudcover';
    return (hours.time || []).map((time, i) => ({ date: time.slice(0, 10), time: time.slice(11, 16), temperature: at('temperature_2m', i),
      rainChance: at(cloud, i) === 0 ? 0 : (at('precipitation_probability', i) || 0), rain: at('precipitation', i),
      wind: at('wind_speed_10m', i), gust: at('wind_gusts_10m', i), clouds: at(cloud, i),
      sun: sunMinutes(at('sunshine_duration', i), 3600, at(cloud, i), at('cloud_cover_low', i)) }))
      .filter(point => point.date === today && typeof point.temperature === 'number');
  }

  // hourly: { time, european_aqi, alder_pollen, ... } of the air quality API; false: no answer; null: another place, not asked yet
  // at: { lat, lon } of the place, for the hazel
  function setAir(hourly, at) {
    place = at || null;
    air = hourly === null ? null : {};
    if (hourly) (hourly.time || []).forEach((time, i) => { air[time] = (hourly.european_aqi || [])[i]; });
    pollen = {};
    if (hourly) Object.keys(POLLEN).forEach(key => {
      pollen[key] = {};
      (hourly[key] || []).forEach((value, i) => { pollen[key][hourly.time[i]] = value; });
    });
    if (chartView === 'air') { loadHazel(); redrawCharts(); }
  }

  function drawChart(id, chartPoints, place) {
    if (!chartPoints || chartPoints.length < 2) return;

    let chart = document.getElementById(id);
    if (!chart && !place) return;
    // the city pages come with an empty #todayChart that keeps the place of the chart
    if (!chart || !chart.querySelector('.chart-views')) {
      const ready = !!chart;
      chart = chart || document.createElement('div');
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
      if (!ready) place(chart);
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
    const width = Math.max(280, plot.clientWidth || 720), height = 240;
    // the amounts of rain get a row of their own over the hours
    const amounts = chartView === 'temperature' && data.some(p => isNumber(p.rain));
    const pad = { left: 46, right: 16, top: 18, bottom: amounts ? 44 : 28 };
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

    let body, keys, name, legendHtml;
    if (chartView === 'wind') {
      name = CHART_T.wind;
      const top = Math.max(20, Math.ceil(Math.max(...data.map(p => Math.max(p.wind || 0, p.gust || 0))) * 1.12 / 10) * 10);
      const y = scale(0, top);
      body = grid(y, [0, top / 2, top], speedText) + line(p => p.gust, y, 'chart-line-gust') + line(p => p.wind, y, 'chart-line-wind') + dots(p => p.gust, y, 'chart-dot-gust') + dots(p => p.wind, y, 'chart-dot-wind') +
        peaks(data.map(p => p.gust), every(20)).map(i => label(i, Math.max(11, y(data[i].gust) - 7), speedText(data[i].gust), 'is-gust')).join('') +
        // the wind's number goes under its dot; at the bottom of the chart, where it does not fit, it is left to the axis
        peaks(data.map(p => p.wind), every(20)).filter(i => y(data[i].wind) + 16 < base).map(i => label(i, y(data[i].wind) + 16, speedText(data[i].wind), 'is-wind')).join('');
      keys = [['legend-line-wind', CHART_T.wind], ['legend-line-gust', CHART_T.gusts]];
    } else if (chartView === 'clouds' && data.some(p => isNumber(p.sun))) {
      // the sun grows up from the middle, the clouds down: the longer side wins the hour (28 Dec 2026, owner)
      name = CHART_T.sunClouds;
      const middle = pad.top + plotHeight / 2, half = plotHeight / 2 - 12;
      const up = v => half * (v || 0) / 60, down = v => half * (v || 0) / 100;
      const bar = (i, from, size, cls) => (size > 0.5 ? `<rect x="${(x(i) - barWidth / 2).toFixed(1)}" y="${from.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${size.toFixed(1)}" class="${cls}"/>` : '');
      body = grid(t => middle - half * t, [1, 0, -1], t => (t > 0 ? '☀' : t < 0 ? '☁' : '0')) +
        data.map((p, i) => bar(i, middle - 1 - up(p.sun), up(p.sun), 'chart-bar-sun') + bar(i, middle + 1, down(p.clouds), 'chart-bar-cloud')).join('') +
        peaks(data.map(p => (p.sun >= 1 ? p.sun : null)), every(20)).map(i => label(i, middle - up(data[i].sun) - 5, Math.round(data[i].sun), 'is-sun')).join('') +
        peaks(data.map(p => (p.clouds >= 1 ? p.clouds : null)), every(20)).map(i => label(i, middle + down(data[i].clouds) + 12, Math.round(data[i].clouds), 'is-cloud')).join('');
      legendHtml = `<div class="chart-legend"><span class="chart-item"><span class="legend-bar-sun"></span>${pickText(CHART_T.sun)}</span><span class="chart-item"><span class="legend-bar-cloud"></span>${pickText(CHART_T.clouds)}</span></div>`;
    } else if (chartView === 'clouds') {
      name = CHART_T.clouds;
      const y = scale(0, 100);
      body = grid(y, [0, 50, 100], t => `${t}%`) + bars(p => p.clouds, y, 'chart-bar-cloud') +
        peaks(data.map(p => p.clouds), every(20)).map(i => label(i, Math.max(11, y(data[i].clouds) - 5), Math.round(data[i].clouds), 'is-cloud')).join('');
      keys = [['legend-bar-cloud', CHART_T.clouds]];
    } else if (chartView === 'air') {
      name = CHART_T.air;
      const values = data.map(airOf), known = values.filter(isNumber);
      const top = Math.max(60, Math.ceil(Math.max(0, ...known) * 1.1 / 20) * 20);
      const y = scale(0, top), words = pickText(AIR_LEVELS);
      const ticks = [0, 20, 40, 60, 80, 100].filter(t => t <= top);
      body = grid(y, top > 200 ? [0, 100, top] : ticks, String) +
        values.map((v, i) => (isNumber(v) ? `<rect x="${(x(i) - barWidth / 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${(base - y(v)).toFixed(1)}" fill="${AIR_COLORS[airLevel(v)]}" class="chart-bar-air"/>` : '')).join('') +
        peaks(values, every(20)).map(i => label(i, Math.max(11, y(values[i]) - 5), Math.round(values[i]), 'is-air')).join('') +
        (known.length ? '' : `<text x="${(pad.left + plotWidth / 2).toFixed(1)}" y="${(pad.top + plotHeight / 2 - 12).toFixed(1)}" text-anchor="middle" class="chart-dry">${pickText(air ? CHART_T.noAir : CHART_T.loading)}</text>`);
      const levels = [...new Set(known.map(airLevel))].sort();
      legendHtml = `<div class="chart-legend">${levels.map(n => `<span class="chart-item"><span class="legend-air" style="background:${AIR_COLORS[n]}"></span>${words[n]}</span>`).join('')}<span class="chart-air-note">${pickText(CHART_T.airNote)}</span></div>${pollenHtml(data)}`;
    } else {
      name = CHART_T.temperature;
      const temps = data.map(p => p.temperature);
      let min = Math.floor(Math.min(...temps)) - 1, max = Math.ceil(Math.max(...temps)) + 1;
      if (max - min < 4) { min -= 2; max += 2; }
      // with a chance of rain its bars get the bottom of the chart and the temperature the rest, so the numbers never meet
      const chance = data.some(p => isNumber(p.rainChance)), room = chance ? 74 : 0, step = every(22);
      const y = v => pad.top + (max - v) * (plotHeight - room) / (max - min);
      const percent = v => base - v * 46 / 100;
      let labelled = 0;
      // the numbers alternately above and below the line, so neighbours do not touch
      body = grid(y, [min, Math.round((min + max) / 2), max], t => `${t}°`) + `<line x1="${pad.left}" x2="${width - pad.right}" y1="${base}" y2="${base}" class="chart-grid"/>` +
        bars(p => p.rainChance, percent, 'chart-rain') + line(p => p.temperature, y, 'chart-line') + dots(p => p.temperature, y, 'chart-dot') +
        data.map((p, i) => {
          if (i % step) return '';
          const py = y(p.temperature);
          return label(i, labelled++ % 2 === 0 ? Math.max(11, py - 8) : Math.min(base - room + 12, py + 17), `${Math.round(p.temperature)}°`, 'is-temp');
        }).join('') +
        peaks(data.map(p => p.rainChance), every(32)).map(i => label(i, percent(data[i].rainChance) - 4, `${Math.round(data[i].rainChance)}%`, 'is-rain')).join('') +
        (amounts ? `<text x="${pad.left - 14}" y="${height - 24}" text-anchor="end">${imperial() ? 'in' : document.documentElement.lang === 'bg' ? 'мм' : 'mm'}</text>` +
          peaks(data.map(p => (p.rain >= 0.05 ? p.rain : isNumber(p.rain) ? 0 : null)), every(22)).map(i => label(i, height - 24, data[i].rain >= 0.05 ? rainText(data[i].rain) : '0', 'is-rain')).join('') : '');
      keys = [['legend-line', CHART_T.temperature], ['legend-rain', CHART_T.chance]];
      if (data.every(p => !(p.rainChance >= 30) && !(p.rain >= 0.05))) keys.push(['legend-none', CHART_T.dry]);
    }
    const hourStep = Math.max(every(46), Math.ceil(count / 8));
    const hours = data.map((p, i) => (i % hourStep === 0 ? `<text x="${x(i).toFixed(1)}" y="${height - 8}" text-anchor="middle">${p.time}</text>` : '')).join('');

    plot.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeText(pickText(name))}">${body}${hours}</svg>${legendHtml || legend(keys)}`;
    decorateChart(plot, width, pad, chartPoints);
  }

  return { today: drawToday, day: drawDay, hours: hoursOf, sunMinutes, peaks, setAir, setZone: zone => { clockZone = zone; }, redraw: redrawCharts };
})();
