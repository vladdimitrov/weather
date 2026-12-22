// The title and description of /vremeto/preduprezhdeniya/ on the days with an official code of
// NIMH: "Оранжев код днес (2 декември) – сняг в Смолян и Кърджали" (the searches are "жълт код
// днес", "оранжев код" ...); the usual title on the other days, and when the warnings are not
// fresh (STALE_HOURS: the feed has not answered, so we do not know). Between <!-- volatile -->
// marks, so the sitemap lastmod does not move. Used by build-warnings.js (when the warnings change
// and once a day) and by build-extra.js (which writes the page).
const fs = require('fs');
const path = require('path');
const { PROVINCES } = require('./bg-provinces.js');
const CITIES = require('./bg-cities.js');

const FILE = path.resolve(__dirname, '..', '..', 'data', 'warnings-bg.json');
// "checked" is written on every good run (CHECK_HOURS: a run more than an hour after the last one).
// The workflow asks for every 30 minutes, but GitHub runs it only about 3 times a day (gaps of up
// to ~12 hours seen in Nov 2026), so STALE_HOURS is 24: older means the feed or the workflow has
// really failed (the pages say "няма актуални данни").
const CHECK_HOURS = 1;
const STALE_HOURS = 24;
const isStale = (data, now = Date.now()) => !data || !data.checked || now - Date.parse(data.checked) > STALE_HOURS * 3600e3;

const LEVEL = { yellow: 'жълт', orange: 'оранжев', red: 'червен' };
const RANK = { yellow: 1, orange: 2, red: 3 };
// The kinds of MeteoAlarm (awareness_type), in Bulgarian
const KIND = {
  wind: 'вятър', rain: 'валежи', 'snow-ice': 'сняг и поледица', snow: 'сняг', thunderstorm: 'гръмотевични бури', fog: 'мъгла',
  'high-temperature': 'жега', 'low-temperature': 'студ', 'coastalevent': 'вълнение по брега', 'forest-fire': 'опасност от пожари',
  avalanches: 'лавини', 'rain-flood': 'наводнения', flooding: 'наводнения'
};
const kindOf = type => KIND[type] || null;

// "2026-12-02" in Sofia, and the end of that day
const sofiaDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Sofia' });
function dayEnd(ms) {
  // the first minute of the next day in Sofia (DST-safe: forward by hours, back by minutes)
  const day = sofiaDay(ms);
  // from a whole minute: from 15:20:12 the end was 00:00:12, after the onset 00:00:01 of tomorrow's codes
  // ("Оранжев код днес (21 декември)" for the codes of 22 December, seen 21 Dec 2026)
  let t = Math.floor(ms / 60e3) * 60e3;
  while (sofiaDay(t) === day) t += 3600e3;
  while (sofiaDay(t - 60e3) !== day) t -= 60e3;
  return t;
}
const dateWords = ms => new Date(ms).toLocaleDateString('bg-BG', { timeZone: 'Europe/Sofia', day: 'numeric', month: 'long' });
const names = ids => ids.map(id => (PROVINCES[id] || [id])[0]);
const join = list => (list.length > 1 ? `${list.slice(0, -1).join(', ')} и ${list[list.length - 1]}` : list[0] || '');

// The warnings of one day (from..to) by level: [{ level, provinces: [...], kinds: [...] }], the highest first
function byLevel(data, from, to) {
  const levels = {};
  for (const [id, list] of Object.entries((data && data.provinces) || {})) {
    for (const w of list) {
      if (!(Date.parse(w.expires) > from && Date.parse(w.onset) < to) || !RANK[w.level]) continue;
      const group = levels[w.level] || (levels[w.level] = { level: w.level, provinces: new Set(), kinds: new Set() });
      group.provinces.add(id);
      (w.types || [w.type]).map(kindOf).filter(Boolean).forEach(k => group.kinds.add(k));
    }
  }
  return Object.values(levels).sort((a, b) => RANK[b.level] - RANK[a.level])
    .map(g => ({ level: g.level, provinces: [...g.provinces], kinds: [...g.kinds] }));
}
const where = ids => (ids.length <= 3 ? join(names(ids)) : `${ids.length} области`);
const upper = text => text.charAt(0).toLocaleUpperCase('bg-BG') + text.slice(1);

// { title, description } for the page, or null for the usual ones
function head(data, now = Date.now()) {
  if (isStale(data, now)) return null;
  const todayEnd = dayEnd(now);
  const today = byLevel(data, now, todayEnd);
  if (!today.length) return null;
  const top = today[0];
  const title = `${upper(LEVEL[top.level])} код днес (${dateWords(now)})${top.kinds.length ? ` – ${join(top.kinds.slice(0, 2))}` : ''} в ${where(top.provinces)}`;
  const part = g => `${LEVEL[g.level]} код${g.kinds.length ? ` за ${join(g.kinds.slice(0, 2))}` : ''} в ${g.provinces.length <= 3 ? join(names(g.provinces)) : `${g.provinces.length} области (${names(g.provinces).slice(0, 3).join(', ')} и др.)`}`;
  const tomorrow = byLevel(data, todayEnd, dayEnd(todayEnd + 3600e3)).filter(g => !today.some(t => t.level === g.level && g.provinces.every(p => t.provinces.includes(p))));
  const description = `НИМХ, днес (${dateWords(now)}): ${today.map(part).join('; ')}.` +
    (tomorrow.length ? ` Утре: ${tomorrow.map(g => `${LEVEL[g.level]} код в ${where(g.provinces)}`).join(', ')}.` : '') +
    ` Официалните кодове по области и прогнозата за ${CITIES.length} града за днес и утре.`;
  return { title, description };
}

// The start of the description of a Bulgarian city page in a province with an official code of NIMH
// today or tomorrow (build-forecast.js, 21 Dec 2026, owner): "Оранжев код на НИМХ утре (22 декември) –
// валежи и вятър. " The page showed the code only when it opened (js/city-forecast.js), so the search
// result of Kardzhali said "Утре: 9° / 14°, дъжд" on a day of an orange code. '' without a code, for an
// unknown province and when the warnings are not fresh (never a code we do not know).
function cityLead(data, province, now = Date.now()) {
  if (!province || isStale(data, now)) return '';
  const only = { provinces: { [province]: ((data.provinces || {})[province]) || [] } };
  const todayEnd = dayEnd(now);
  const today = byLevel(only, now, todayEnd)[0];
  const tomorrow = byLevel(only, todayEnd, dayEnd(todayEnd + 3600e3))[0];
  const kinds = g => (g.kinds.length ? ` – ${join(g.kinds.slice(0, 2))}` : '');
  // tomorrow only when it is a code of its own: none today, or a higher one
  const next = tomorrow && (!today || RANK[tomorrow.level] > RANK[today.level]) ? tomorrow : null;
  const tomorrowDate = dateWords(todayEnd + 3600e3);
  if (today && next) return `${upper(LEVEL[today.level])} код на НИМХ днес${kinds(today)}, ${LEVEL[next.level]} утре (${tomorrowDate})${kinds(next)}. `;
  if (today) return `${upper(LEVEL[today.level])} код на НИМХ днес${kinds(today)}. `;
  if (next) return `${upper(LEVEL[next.level])} код на НИМХ утре (${tomorrowDate})${kinds(next)}. `;
  return '';
}

// The official warnings of a province as the city page shows them when it opens (showAlerts in
// js/city-forecast.js: same merge of the warnings that follow each other, same words), for the
// static box above the forecast (build-forecast.js). Written into the page so the box does not
// appear above the forecast a second after it opens (a layout shift of ~0.12, Lighthouse
// 22 Dec 2026). [] when the warnings are not fresh or the province has none still running.
function cityWarnings(data, province, now = Date.now()) {
  if (!province || isStale(data, now)) return [];
  const list = (((data && data.provinces) || {})[province] || []).filter(w => Date.parse(w.expires) > now && RANK[w.level]);
  const kinds = w => (w.types || [w.type]).slice().sort().join(',');
  const out = [];
  list.slice().sort((a, b) => Date.parse(a.onset) - Date.parse(b.onset)).forEach(w => {
    const last = out.find(g => g.level === w.level && g.kinds === kinds(w) && Date.parse(g.expires) >= Date.parse(w.onset));
    if (!last) { out.push({ ...w, kinds: kinds(w), events: [w.event] }); return; }
    if (Date.parse(w.expires) > Date.parse(last.expires)) last.expires = w.expires;
    if (!last.events.some(e => JSON.stringify(e) === JSON.stringify(w.event))) last.events.push(w.event);
  });
  // "днес", "утре", "днес и утре" (whole days in Sofia), else "вт, 06:00 – ср, 00:00"
  const todayKey = sofiaDay(now), tomorrowKey = sofiaDay(dayEnd(now) + 3600e3);
  const clock = ms => new Date(ms).toLocaleString('bg-BG', { timeZone: 'Europe/Sofia', weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const atMidnight = ms => /^00:00/.test(new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Europe/Sofia', hour12: false }));
  const period = (onset, expires) => {
    const from = Date.parse(onset), to = Date.parse(expires);
    if (!atMidnight(from) || !atMidnight(to) || to - from > 7 * 86400e3) return `${clock(from)} – ${clock(to)}`;
    const days = [];
    for (let t = from; t < to - 60e3; t = dayEnd(t) + 60e3) {
      const key = sofiaDay(t);
      days.push(key === todayKey ? 'днес' : key === tomorrowKey ? 'утре'
        : new Date(t).toLocaleDateString('bg-BG', { timeZone: 'Europe/Sofia', weekday: 'short', day: 'numeric', month: 'numeric' }));
    }
    return days.length === 2 ? `${days[0]} и ${days[1]}` : days.length > 2 ? `${days[0]} – ${days[days.length - 1]}` : days[0];
  };
  return out.map(g => ({ level: g.level, types: g.kinds.split(','),
    text: `Предупреждение на НИМХ (${LEVEL[g.level]} код): ${g.events.map(e => e.bg || e.en).filter(Boolean).join(' ')} – ${period(g.onset, g.expires)}` }));
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Puts the title and description of the day (or the usual ones, base) into the HTML of the page
function apply(html, base, data, now = Date.now()) {
  const day = head(data, now) || base;
  const set = (pattern, tag, what) => {
    const marked = new RegExp(`(?:<!-- volatile -->)?${pattern.source}(?:<!-- /volatile -->)?`);
    if (!marked.test(html)) throw new Error(`vremeto/preduprezhdeniya/index.html: ${what} not found`);
    html = html.replace(marked, () => `<!-- volatile -->${tag}<!-- /volatile -->`);
  };
  set(/<title>[^<]*<\/title>/, `<title>${esc(day.title)}</title>`, 'title');
  set(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(day.description)}">`, 'description');
  set(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(day.title)}">`, 'og:title');
  set(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(day.description)}">`, 'og:description');
  return html;
}
const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return null; } };

module.exports = { head, apply, read, cityLead, cityWarnings, isStale, CHECK_HOURS, STALE_HOURS };
