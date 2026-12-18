// Forecast against measurement (NEXT_TASK.md, section 10; owner 17 Dec 2026, after the inversion of that day in
// Sofia: ECMWF 7.9°, ICON 2.1°, GFS 2.5°, measured +0.6°).
//
// Every run of the forecast workflow:
// 1. saves once a day (the first run) the forecast of each model for today and tomorrow, lowest and highest
//    temperature, at the NIMH synoptic stations below (one Open-Meteo request through OmCache);
// 2. adds the measured values of the days already over from NIMH's SYNOP reports (imit.meteo.bg, open data):
//    the highest of the day from the 18 UTC report (06–18 UTC), the lowest from the 06 UTC report (the night);
// 3. prints the error by model, station and lead time in the log (mean error = bias, mean absolute error).
// Only for us: no page. Review about 10 Jan 2027 before any change of the model weights.
const fs = require('fs');
const path = require('path');
const OmCache = require('./om-cache.js');

const FILE = path.join(__dirname, 'accuracy-data.json');
const MODELS = ['ecmwf_ifs', 'icon_seamless', 'gfs_seamless'];
// WMO index of the station -> its place (only stations whose index is certain)
const STATIONS = {
  15614: { name: 'София', lat: 42.655, lon: 23.384 },
  15552: { name: 'Варна', lat: 43.2, lon: 27.92 },
  15655: { name: 'Бургас', lat: 42.48, lon: 27.48 }
};
const SYNOP = 'https://imit.meteo.bg/api/synop';
const KEEP_DAYS = 120;

const sofiaDay = (offset = 0) => new Date(Date.now() + offset * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Sofia' });
const med = list => { const v = list.filter(x => typeof x === 'number').sort((a, b) => a - b); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.json();
}
async function getText(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.text();
}

// 1. today's forecast of every model, saved once a day
async function saveForecast(data) {
  const today = sofiaDay(0);
  if (data.issued && data.issued[today]) return;
  const ids = Object.keys(STATIONS);
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + ids.map(id => STATIONS[id].lat).join(',') +
    '&longitude=' + ids.map(id => STATIONS[id].lon).join(',') +
    '&daily=temperature_2m_max,temperature_2m_min&models=' + MODELS.join(',') + '&timezone=Europe%2FSofia&forecast_days=2';
  let answer = await OmCache.json(url, () => getJson(url));
  if (!Array.isArray(answer)) answer = [answer];
  ids.forEach((id, i) => {
    const daily = answer[i] && answer[i].daily;
    if (!daily) return;
    daily.time.forEach((day, lead) => {
      const row = ((data.days[day] = data.days[day] || {})[id] = data.days[day][id] || { fc: {} });
      const fc = {};
      for (const model of MODELS) {
        const min = daily['temperature_2m_min_' + model], max = daily['temperature_2m_max_' + model];
        fc[model] = [min ? min[lead] : null, max ? max[lead] : null];
      }
      fc.median = [med(MODELS.map(m => fc[m][0])), med(MODELS.map(m => fc[m][1]))];
      row.fc['d' + lead] = fc;
    });
  });
  (data.issued = data.issued || {})[today] = new Date().toISOString();
  OmCache.report('accuracy.js');
}

// a temperature group of SYNOP section 333 (1snTTT max, 2snTTT min), tenths of a degree
function group(report, kind) {
  const section = report.split(/\s333\s/)[1];
  if (!section) return null;
  const match = section.split(/\s555\s/)[0].match(new RegExp(`(?:^|\\s)${kind}([01])(\\d{3})(?=\\s|$)`));
  if (!match) return null;
  return (match[1] === '1' ? -1 : 1) * Number(match[2]) / 10;
}

// 2. the measured lowest/highest of the days that are over
async function addMeasurements(data) {
  const today = sofiaDay(0);
  const open = Object.keys(data.days).filter(day => day < today && Object.keys(STATIONS).some(id => data.days[day][id] && !data.days[day][id].obs));
  if (!open.length) return;
  const list = (await getJson(`${SYNOP}/files`)).files || [];
  const reportOf = async (day, hour) => {
    const stamp = day.slice(8, 10) + hour + '00';
    const file = list.find(f => f.relativePath.startsWith(day + '/SMBU') && f.relativePath.includes('_' + stamp));
    if (!file) return null;
    const text = (await getText(`${SYNOP}/file?path=${encodeURIComponent(file.relativePath)}`)).replace(/\s+/g, ' ');
    return text.split('=');
  };
  for (const day of open) {
    const [night, evening] = [await reportOf(day, '06'), await reportOf(day, '18')];
    if (!night || !evening) continue;
    for (const id of Object.keys(STATIONS)) {
      const row = data.days[day][id];
      if (!row || row.obs) continue;
      const find = reports => (reports.find(r => r.trim().startsWith(id + ' ')) || '').trim();
      const min = group(find(night), '2'), max = group(find(evening), '1');
      if (min === null || max === null) continue;
      row.obs = [min, max];
    }
  }
}

// 3. the error table in the log
function report(data) {
  const errors = {};
  for (const day of Object.keys(data.days)) for (const [id, row] of Object.entries(data.days[day])) {
    if (!row.obs) continue;
    for (const [lead, fc] of Object.entries(row.fc)) for (const [model, values] of Object.entries(fc)) {
      [0, 1].forEach(k => {
        if (typeof values[k] !== 'number') return;
        const key = `${STATIONS[id] ? STATIONS[id].name : id} ${lead} ${k ? 'max' : 'min'} ${model}`;
        (errors[key] = errors[key] || []).push(values[k] - row.obs[k]);
      });
    }
  }
  const keys = Object.keys(errors).sort();
  if (!keys.length) { console.log('accuracy.js: no measured days yet.'); return; }
  console.log('accuracy.js: forecast − measured (°C); d0 = the same morning, d1 = the day before');
  console.log('place lead value model'.padEnd(36) + 'days  bias   MAE');
  for (const key of keys) {
    const e = errors[key];
    const bias = e.reduce((s, x) => s + x, 0) / e.length, mae = e.reduce((s, x) => s + Math.abs(x), 0) / e.length;
    console.log(key.padEnd(36) + String(e.length).padStart(4) + bias.toFixed(1).padStart(6) + mae.toFixed(1).padStart(6));
  }
}

(async () => {
  let data = { days: {} };
  try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { /* first run */ }
  try { await saveForecast(data); } catch (e) { console.log('accuracy.js: no forecast today:', e.message); }
  try { await addMeasurements(data); } catch (e) { console.log('accuracy.js: no NIMH reports:', e.message); }
  const oldest = sofiaDay(-KEEP_DAYS);
  for (const day of Object.keys(data.days)) if (day < oldest) delete data.days[day];
  for (const day of Object.keys(data.issued || {})) if (day < oldest) delete data.issued[day];
  const sorted = { issued: data.issued || {}, days: Object.fromEntries(Object.keys(data.days).sort().map(d => [d, data.days[d]])) };
  fs.writeFileSync(FILE, JSON.stringify(sorted, null, 1) + '\n');
  report(sorted);
})();
