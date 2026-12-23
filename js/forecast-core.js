// One forecast from three weather models instead of one blended guess.
// ForecastCore.load(url) asks Open-Meteo for the same data from ECMWF (IFS, 9 km), ICON
// (DWD: 2 km over Central Europe, 6.5 km over Europe) and GFS (NOAA), and gives back the
// usual Open-Meteo answer where every number is the MEDIAN of the models (gusts: the MAXIMUM). The median is
// not pulled by one model that is off, and the day's weather symbol is the one most models
// agree on. The height correction of the temperature (about 0.65 degrees per 100 m) is made
// by Open-Meteo for the height of the place, which comes back as "elevation".
// Also in the answer:
//   data.models    the models that had data
//   data.spread    per number of daily/hourly: { min: [...], max: [...] } over the models
//   data.current   the weather of the moment, also the median: from the hours before and after it
// ForecastCore.now(places) gives only the weather of the moment, for one or many places.
// 15 minute data and anything the models cannot answer is loaded as before.
(function () {
  const MODELS = ['ecmwf_ifs', 'icon_seamless', 'gfs_seamless'];
  // Gusts (and the wind of the moment) are also asked from ARPEGE/AROME (Météo-France): of the models it sees the
  // downslope winds and fronts of the Balkans best (18.11.2026: gusts of 70-78 km/h at Simeonovo, Sofia, where
  // ECMWF said 25, ICON 49 and GFS 51). The median of everything else stays the median of the three models above.
  const GUST_MODELS = [...MODELS, 'meteofrance_seamless'];
  // when the models are split on the weather symbol, the one with the finer grid wins
  const PRIORITY = ['icon_seamless', 'ecmwf_ifs', 'gfs_seamless'];

  const SNOW = new Set([71, 73, 75, 77, 85, 86]);

  const group = code => {
    if (code === null || code === undefined) return null;
    if (code <= 0) return 0;
    if (code <= 2) return 1;
    if (code === 3) return 3;
    if (code === 45 || code === 48) return 45;
    if (code >= 51 && code <= 57) return 51;
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 61;
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 71;
    if (code >= 95) return 95;
    return code;
  };

  function median(values) {
    const sorted = values.filter(v => typeof v === 'number' && !isNaN(v)).sort((a, b) => a - b);
    if (!sorted.length) return null;
    const middle = sorted.length >> 1;
    const value = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
    return Math.round(value * 100) / 100;
  }

  // values: one entry per model, in MODELS order (null when the model has nothing)
  function consensusCode(values) {
    const votes = new Map();
    values.forEach((code, index) => {
      const g = group(code);
      if (g === null) return;
      const entry = votes.get(g) || { count: 0, best: 99 };
      entry.count++;
      entry.best = Math.min(entry.best, PRIORITY.indexOf(MODELS[index]));
      votes.set(g, entry);
    });
    if (!votes.size) return null;
    const winner = [...votes.entries()].sort((a, b) => b[1].count - a[1].count || a[1].best - b[1].best)[0][0];
    // the code itself: from the highest-priority model inside the winning group
    const order = PRIORITY.map(name => MODELS.indexOf(name));
    for (const index of order) if (group(values[index]) === winner) return values[index];
    return null;
  }

  function pick(base, values) {
    if (/^(weather_?code)/.test(base)) return consensusCode(values);
    if (/^(sunrise|sunset)/.test(base)) return values.find(v => v) || null;
    // gusts: the strongest model. A median hides the one model that sees a local storm
    // (downslope wind under Vitosha, a front): for a warning, missing it is worse than a false alarm
    if (/^wind_gusts/.test(base)) {
      const list = values.filter(v => typeof v === 'number' && !isNaN(v));
      return list.length ? Math.max(...list) : null;
    }
    return median(values);
  }

  // { temperature_2m_ecmwf_ifs: [...], ... } -> { temperature_2m: [...], ... }
  function collapseSeries(source, spread, spreadKey) {
    const bases = new Set();
    Object.keys(source).forEach(key => MODELS.forEach(model => {
      if (key.endsWith('_' + model)) bases.add(key.slice(0, -(model.length + 1)));
    }));
    const out = {};
    if (source.time) out.time = source.time;
    bases.forEach(base => {
      const series = (/^wind_gusts/.test(base) ? GUST_MODELS : MODELS).map(model => source[base + '_' + model] || null);
      const length = (source.time || series.find(Boolean) || []).length;
      out[base] = Array.from({ length }, (_, i) => pick(base, series.map(s => (s ? s[i] : null))));
      // Light snow that only some models see (a median of 0 mm hides it): how many models say snow
      // (weather symbol 71-77, 85, 86) and the highest chance of precipitation of any model
      if (base === 'weather_code' && source.time) {
        const codes = MODELS.map(model => source['weather_code_' + model] || null);
        out.snow_models = Array.from({ length }, (_, i) => codes.filter(s => s && SNOW.has(s[i])).length);
      }
      if (base === 'precipitation_probability') {
        out.precipitation_probability_max = Array.from({ length }, (_, i) => {
          const list = series.map(s => (s ? s[i] : null)).filter(v => typeof v === 'number');
          return list.length ? Math.max(...list) : null;
        });
      }
      if (spread && /^(temperature|precipitation_sum|wind)/.test(base)) {
        spread[base] = { min: [], max: [] };
        for (let i = 0; i < length; i++) {
          const values = series.map(s => (s ? s[i] : null)).filter(v => typeof v === 'number');
          spread[base].min.push(values.length ? Math.min(...values) : null);
          spread[base].max.push(values.length ? Math.max(...values) : null);
        }
      }
    });
    return out;
  }

  function collapseCurrent(source) {
    const bases = new Set();
    Object.keys(source).forEach(key => MODELS.forEach(model => {
      if (key.endsWith('_' + model)) bases.add(key.slice(0, -(model.length + 1)));
    }));
    const out = {};
    if (source.time) out.time = source.time;
    if (source.interval) out.interval = source.interval;
    bases.forEach(base => {
      out[base] = pick(base, MODELS.map(model => (source[base + '_' + model] !== undefined ? source[base + '_' + model] : null)));
    });
    return out;
  }

  // The numbers of the moment that are made from the hours of the three models. Open-Meteo answers "current"
  // once, from the first model only: at the Rila Lakes the home page said -6 (ECMWF) and /weather/ -2 (ICON),
  // 22 Dec 2026. Now it is the median of the hour before and the hour after, in proportion to the minutes.
  const NOW_BASES = ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'pressure_msl', 'weather_code'];

  function medianNow(json) {
    const time = json.current && json.current.time, hours = json.hourly && json.hourly.time;
    if (!time || !hours) return {};
    const i = hours.findIndex(t => t.slice(0, 13) === time.slice(0, 13));
    if (i < 0) return {};
    const part = (Number(time.slice(14, 16)) || 0) / 60;
    const out = {};
    NOW_BASES.forEach(base => {
      if (!(base in json.current)) return;
      const at = k => pick(base, MODELS.map(model => (json.hourly[base + '_' + model] || [])[k] ?? null));
      const before = at(i), after = at(i + 1);
      const value = base === 'weather_code' ? (part >= 0.5 && after !== null ? after : before)
        : before === null || after === null ? before : Math.round((before + (after - before) * part) * 100) / 100;
      // whole percents, as Open-Meteo gives them (the pages print the number as it is)
      if (value !== null) out[base] = base === 'relative_humidity_2m' ? Math.round(value) : value;
    });
    return out;
  }

  function collapseUnits(units) {
    const out = {};
    Object.keys(units).forEach(key => {
      const model = MODELS.find(name => key.endsWith('_' + name));
      const base = model ? key.slice(0, -(model.length + 1)) : key;
      if (!(base in out)) out[base] = units[key];
    });
    return out;
  }

  function collapse(json) {
    const data = Object.assign({}, json);
    const spread = {};
    ['daily', 'hourly'].forEach(section => {
      if (json[section]) {
        spread[section] = {};
        data[section] = collapseSeries(json[section], spread[section]);
        if (json[section + '_units']) data[section + '_units'] = collapseUnits(json[section + '_units']);
      }
    });
    // "current" is answered once by Open-Meteo (it is not split by model): see medianNow
    if (json.current && Object.keys(json.current).some(key => MODELS.some(model => key.endsWith('_' + model)))) {
      data.current = collapseCurrent(json.current);
      if (json.current_units) data.current_units = collapseUnits(json.current_units);
    }
    if (json.current) data.current = Object.assign({}, data.current, medianNow(json));
    // "current" of the models: the wind of the moment is the stronger of it and the hour's wind of the models
    // (current is answered by one model only; a local storm of another one would never show)
    if (json.current && json.hourly && json.current.time) {
      const i = (json.hourly.time || []).findIndex(t => t.slice(0, 13) === json.current.time.slice(0, 13));
      if (i >= 0) {
        const at = base => GUST_MODELS.map(model => (json.hourly[base + '_' + model] || [])[i]).filter(v => typeof v === 'number');
        const gusts = at('wind_gusts_10m'), speeds = at('wind_speed_10m');
        data.current = Object.assign({}, data.current);
        if (gusts.length) data.current.wind_gusts_10m = Math.max(data.current.wind_gusts_10m || 0, ...gusts);
        if (speeds.length) data.current.wind_speed_10m = Math.max(data.current.wind_speed_10m || 0, median(speeds));
      }
    }
    data.spread = spread;
    data.models = MODELS.filter(model => ['daily', 'hourly'].some(section => json[section] &&
      Object.keys(json[section]).some(key => key.endsWith('_' + model) && json[section][key].some(v => v !== null))));
    return data;
  }

  // One retry after a short pause: Open-Meteo sometimes answers 503 with an empty body for a moment
  async function plain(url) {
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return await response.json();
      } catch (error) {
        if (attempt >= 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 1200));
      }
    }
  }

  // The hours needed for the median of the moment, added to an address that asks for "current"
  function withHours(url) {
    const list = name => ((url.match(new RegExp('[?&]' + name + '=([^&]*)')) || [])[1] || '').split(',').filter(Boolean);
    const hourly = list('hourly');
    const added = list('current').filter(base => (NOW_BASES.includes(base) || /^wind_(speed|gusts)_10m$/.test(base)) && !hourly.includes(base));
    if (!added.length) return { url, added };
    return { added, url: hourly.length ? url.replace(/([?&]hourly=)/, '$1' + added.join(',') + ',') : url + '&hourly=' + added.join(',') };
  }

  // The weather of the moment for places [{ latitude, longitude }]: a list of "current", null where there is none
  async function now(places, fields = 'temperature_2m') {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + places.map(p => p.latitude).join(',') +
      '&longitude=' + places.map(p => p.longitude).join(',') + '&current=' + fields + '&timezone=auto';
    let data;
    try {
      data = await plain(url + '&hourly=' + fields + '&forecast_hours=2&models=' + MODELS.join(','));
    } catch (error) {
      data = await plain(url);
    }
    return (Array.isArray(data) ? data : [data]).map(item => (item && item.current ? collapse(item).current : null));
  }

  async function load(url) {
    if (/minutely_15|[?&]models=/.test(url)) return plain(url);
    try {
      const asked = withHours(url);
      const response = await fetch(asked.url + '&models=' + GUST_MODELS.join(','));
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const json = await response.json();
      if (json.error) throw new Error(json.reason || 'API error');
      const data = collapse(json);
      if (data.models.length < 1) throw new Error('no model had data');
      asked.added.forEach(base => { if (data.hourly) delete data.hourly[base]; });   // the page did not ask for them
      window.ForecastCore.last = { models: data.models, elevation: data.elevation };
      return data;
    } catch (error) {
      console.warn('ForecastCore: using the default forecast instead:', error.message);
      return plain(url);
    }
  }

  const noteTexts = {
    en: 'Median of ECMWF, ICON and GFS models · elevation {m} m',
    bg: 'Медиана на моделите ECMWF, ICON и GFS · надм. височина {m} м',
    de: 'Median der Modelle ECMWF, ICON und GFS · Höhe {m} m',
    it: 'Mediana dei modelli ECMWF, ICON e GFS · altitudine {m} m',
    es: 'Mediana de los modelos ECMWF, ICON y GFS · altitud {m} m',
    fr: 'Médiane des modèles ECMWF, ICON et GFS · altitude {m} m',
    nl: 'Mediaan van de modellen ECMWF, ICON en GFS · hoogte {m} m',
    ro: 'Mediana modelelor ECMWF, ICON și GFS · altitudine {m} m'
  };

  // the line under the forecast: how it is made and for what height
  function note(given) {
    const info = given || window.ForecastCore.last;
    if (!info || !info.models || !info.models.length) return '';
    const text = (window.pickText ? window.pickText(noteTexts) : noteTexts[document.documentElement.lang] || noteTexts.en);
    const full = info.models.length >= 3;
    const line = text.replace('{m}', Math.round(info.elevation || 0));
    return full ? line : line.replace(/^[^·]*·\s*/, '');
  }

  window.ForecastCore = { MODELS, GUST_MODELS, load, now, note, median, consensusCode, collapse, last: null };
})();
