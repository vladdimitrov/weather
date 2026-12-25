// The Moon of today in Sofia as JSON, for the daily social card "Небето днес" (tools/social/wp_social/sky.py), so that
// the card has the same phase, times and names as the site.   node .github/scripts/sky-today.js [2026-12-28]
const Moon = require('../../js/moon.js');

const [LAT, LON] = [42.6977, 23.3219];
const TZ = 'Europe/Sofia';
const dayOf = date => date.toLocaleDateString('sv-SE', { timeZone: TZ });
const hhmm = date => (date ? date.toLocaleTimeString('bg-BG', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(/[^\d:]/g, '') : null);

const day = process.argv[2] || dayOf(new Date());
// midnight in Sofia: UTC+2 or UTC+3
const midnight = [3, 2].map(h => new Date(Date.parse(day + 'T00:00:00Z') - h * 3600e3)).find(d => dayOf(d) === day && hhmm(d) === '00:00');
const state = Moon.state(new Date(midnight.getTime() + 12 * 3600e3));
const sky = Moon.riseSet(midnight, LAT, LON);
const events = Moon.phaseEvents(midnight, new Date(midnight.getTime() + 40 * 86400e3)).filter(e => e.time >= midnight);
const own = events.find(e => dayOf(e.time) === day);
// the next full moon after today
const full = events.find(e => e.type === 2 && dayOf(e.time) > day);
const MAIN = ['Новолуние', 'Първа четвърт', 'Пълнолуние', 'Последна четвърт'];
// "Новолуние" and the other main phases only on their own day; the days around them are a crescent or a gibbous Moon
const between = state.angle < 90 ? 1 : state.angle < 180 ? 3 : state.angle < 270 ? 5 : 7;
console.log(JSON.stringify({
  day,
  phase: own ? MAIN[own.type] : Moon.NAMES.bg[between],
  phaseTime: own ? hhmm(own.time) : null,
  percent: Math.round(state.fraction * 100),
  angle: Math.round(state.angle * 10) / 10,
  rise: hhmm(sky.rise),
  set: hhmm(sky.set),
  fullDay: dayOf(full.time),
  fullDays: Math.round((Date.parse(dayOf(full.time)) - Date.parse(day)) / 86400e3)
}));
