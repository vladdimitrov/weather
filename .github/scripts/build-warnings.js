// The official weather warnings (yellow, orange, red code) from MeteoAlarm:
//   Bulgaria (NIMH)    -> /data/warnings-bg.json by province (bg-provinces.js)
//   Greece (ΕΜΥ/HNMS)  -> /data/warnings-gr.json by warning area (gr-regions.js; the areas are large regions)
//   { "checked": "2026-11-30T10:07Z", "provinces" | "regions": { "sofia-city": [ { "level": "yellow", "type": "wind",
//     "event": { "bg": "...", "en": "..." }, "onset": "2026-11-13T06:00:00+02:00", "expires": "...", "types": ["wind", "rain"] } ] } }
// "type" is the first kind, "types" all the kinds of one warning (same level, text and time). The Greek
// feed has English and Greek texts: "event" is { "en", "el" } and the pages name the kind themselves.
// The city pages read them (js/city-forecast.js: data-warn = the Bulgarian province, data-warn-gr =
// the Greek area) and show the warnings above the forecast.
// "checked" is the time of the last good answer. A file is written when its warnings change, and
// otherwise when "checked" is older than CHECK_HOURS (warnings-head.js): the workflow
// (.github/workflows/warnings.yml) asks for every 30 minutes but GitHub runs it ~3 times a day, so
// "checked" moves on almost every run. When "checked" is older than
// STALE_HOURS the pages say that there are no current data, instead of showing no warnings.
// If a feed does not answer or has an unknown shape, its file is left as it is (the Bulgarian
// feed makes the run fail, the Greek one only warns).
// Also writes the title and description of /vremeto/preduprezhdeniya/ with the code of the day.
// Run from the repository root: node .github/scripts/build-warnings.js
const fs = require('fs');
const path = require('path');
const { provinceOfArea } = require('./bg-provinces.js');
const { regionOfArea } = require('./gr-regions.js');
const WarningsHead = require('./warnings-head.js');

const ROOT = path.resolve(__dirname, '..', '..');
const LEVELS = { 2: 'yellow', 3: 'orange', 4: 'red' };
const COUNTRIES = [
  { name: 'Bulgaria', feed: 'https://feeds.meteoalarm.org/api/v1/warnings/feeds-bulgaria', file: 'data/warnings-bg.json',
    key: 'provinces', lang: 'bg', areaOf: provinceOfArea, required: true },
  { name: 'Greece', feed: 'https://feeds.meteoalarm.org/api/v1/warnings/feeds-greece', file: 'data/warnings-gr.json',
    key: 'regions', lang: 'el', areaOf: regionOfArea, required: false }
];

// "2; yellow; Moderate" -> "yellow"; "1; Wind" -> "wind"
const param = (info, name) => ((info.parameter || []).find(p => (p.valueName || p.valuename) === name) || {}).value || '';
const level = info => {
  const value = param(info, 'awareness_level');
  return LEVELS[parseInt(value, 10)] || (value.match(/yellow|orange|red/i) || [''])[0].toLowerCase() || null;
};
const type = info => (param(info, 'awareness_type').split(';')[1] || '').trim().toLowerCase().replace(/\s+/g, '-') || 'other';

async function areas(country, now) {
  const response = await fetch(country.feed, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`MeteoAlarm (${country.name}) answered ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data.warnings)) throw new Error(`MeteoAlarm (${country.name}): no "warnings" list in the answer`);
  const found = {};
  const unknown = new Set();
  // what came and what was kept, for the log of the workflow
  const seen = { total: data.warnings.length, cancelled: 0, noInfo: 0, noLevel: 0, expired: 0, kept: 0 };
  const levels = new Set();
  for (const warning of data.warnings) {
    const alert = warning.alert || warning;
    if (!alert || /cancel/i.test(alert.msgType || '')) { seen.cancelled++; continue; }
    const infos = Array.isArray(alert.info) ? alert.info : [alert.info].filter(Boolean);
    const local = infos.find(i => new RegExp(`^${country.lang}`, 'i').test(i.language || ''));
    const en = infos.find(i => /^en/i.test(i.language || '')) || null;
    const main = local || en || infos[0];
    if (!main) { seen.noInfo++; continue; }
    levels.add(`${param(main, 'awareness_level') || '?'} / ${param(main, 'awareness_type') || '?'}`);
    const color = level(main);
    const expires = main.expires || (en && en.expires);
    if (!color) { seen.noLevel++; continue; }
    if (!expires || new Date(expires).getTime() <= now) { seen.expired++; continue; }
    seen.kept++;
    const item = {
      level: color,
      type: type(main),
      event: { [country.lang]: (local && local.event) || '', en: (en && en.event) || '' },
      onset: main.onset || main.effective || alert.sent,
      expires
    };
    // one id per area (an info may name an area twice)
    const ids = new Set();
    for (const area of main.area || []) {
      const id = country.areaOf(area.areaDesc || '');
      if (id) ids.add(id); else unknown.add(area.areaDesc);
    }
    for (const id of ids) {
      const list = found[id] || (found[id] = []);
      // NIMH sends one warning per kind with the same text and time ("Значителни валежи и силен
      // вятър!" as "wind" and again as "rain"): one item, with all its kinds in "types"
      const same = list.find(other => other.level === item.level && other.event[country.lang] === item.event[country.lang] &&
        other.onset === item.onset && other.expires === item.expires);
      if (!same) list.push({ ...item, types: [item.type] });
      else if (!same.types.includes(item.type)) same.types.push(item.type);
    }
  }
  Object.values(found).forEach(list => list.sort((a, b) => String(a.onset).localeCompare(String(b.onset))));
  console.log(`${country.name}: ${seen.total} warnings; cancelled ${seen.cancelled}, without text ${seen.noInfo}, green or unknown level ${seen.noLevel}, expired ${seen.expired}, kept ${seen.kept}.`);
  if (levels.size) console.log(`  levels / types: ${[...levels].slice(0, 20).join('; ')}`);
  if (unknown.size) console.warn(`  areas without a place: ${[...unknown].join(', ')}`);
  return Object.fromEntries(Object.keys(found).sort().map(id => [id, found[id]]));
}

// Writes the file when the warnings changed or "checked" is old; gives the data now in the file
function save(country, found, now) {
  const file = path.join(ROOT, country.file);
  let before = null;
  try { before = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* first run */ }
  const same = before && JSON.stringify(before[country.key] || {}) === JSON.stringify(found);
  const fresh = before && before.checked && now - Date.parse(before.checked) < WarningsHead.CHECK_HOURS * 3600e3;
  if (same && fresh) {
    console.log(`  ${country.file}: unchanged.`);
    return before;
  }
  const data = { checked: new Date(now).toISOString().slice(0, 16) + 'Z', [country.key]: found };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
  console.log(`  ${country.file}: ${same ? 'checked again' : `${Object.values(found).reduce((n, list) => n + list.length, 0)} warnings in ${Object.keys(found).length} areas`}.`);
  return data;
}

// The title of the warnings page with the code of the day (warnings-head.js); also when nothing
// changed, so that the date and the codes follow the day
function writeHead(data, now) {
  const file = path.join(ROOT, 'vremeto', 'preduprezhdeniya', 'index.html');
  if (!fs.existsSync(file)) return;
  const { BG } = require('./text-extra.js');
  const html = fs.readFileSync(file, 'utf8');
  const fresh = WarningsHead.apply(html, BG.regions.preduprezhdeniya, data, now);
  if (fresh !== html) fs.writeFileSync(file, fresh);
}

(async function main() {
  const now = Date.now();
  let failed = false;
  for (const country of COUNTRIES) {
    try {
      const data = save(country, await areas(country, now), now);
      if (country.lang === 'bg') writeHead(data, now);
    } catch (error) {
      console.error(error.message);
      if (country.required) failed = true;
      // the old file stays; once it is older than STALE_HOURS the pages say there are no current data
      if (country.lang === 'bg') writeHead(WarningsHead.read(), now);
    }
  }
  if (failed) process.exit(1);
})();
