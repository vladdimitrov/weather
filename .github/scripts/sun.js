// Sunrise, sunset and day length for a place and a date, computed locally
// (NOAA solar calculator equations, Meeus "Astronomical Algorithms" ch. 25;
// the Sun's centre 0.833° below the horizon: refraction + the Sun's radius).
// Accurate to about a minute between latitudes ±65°. Used by build-pages.js for the
// monthly sunrise tables on the city pages; test-sun.js checks it against Open-Meteo.
//   sunTimes(year, month0, day, lat, lon) → { sunrise: Date, sunset: Date } (UTC instants)
const RAD = Math.PI / 180;
const sin = d => Math.sin(d * RAD);
const cos = d => Math.cos(d * RAD);

function solar(jc) {
  const L0 = (280.46646 + jc * (36000.76983 + jc * 0.0003032)) % 360;
  const M = 357.52911 + jc * (35999.05029 - 0.0001537 * jc);
  const e = 0.016708634 - jc * (0.000042037 + 0.0000001267 * jc);
  const C = sin(M) * (1.914602 - jc * (0.004817 + 0.000014 * jc)) + sin(2 * M) * (0.019993 - 0.000101 * jc) + sin(3 * M) * 0.000289;
  const lambda = L0 + C - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * jc);
  const epsilon = 23 + (26 + (21.448 - jc * (46.815 + jc * (0.00059 - jc * 0.001813))) / 60) / 60 + 0.00256 * cos(125.04 - 1934.136 * jc);
  const declination = Math.asin(sin(epsilon) * sin(lambda)) / RAD;
  const y = Math.tan(epsilon * RAD / 2) ** 2;
  const equation = 4 * (y * sin(2 * L0) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L0) - 0.5 * y * y * sin(4 * L0) - 1.25 * e * e * sin(2 * M)) / RAD;
  return { declination, equation };
}

function sunTimes(year, month, day, lat, lon) {
  const midnight = Date.UTC(year, month, day) / 86400000 + 2440587.5; // JD at 00:00 UT
  let minutes = { sunrise: 360 - 4 * lon, sunset: 1080 - 4 * lon }; // first guess, UT minutes
  const result = {};
  ['sunrise', 'sunset'].forEach(which => {
    let guess = minutes[which];
    for (let i = 0; i < 3; i++) {
      const jc = (midnight + guess / 1440 - 2451545) / 36525;
      const { declination, equation } = solar(jc);
      const cosH = (cos(90.833) / (cos(lat) * cos(declination))) - Math.tan(lat * RAD) * Math.tan(declination * RAD);
      if (cosH > 1 || cosH < -1) return; // polar night or midnight sun
      const hourAngle = Math.acos(cosH) / RAD;
      guess = 720 - 4 * (lon + (which === 'sunrise' ? hourAngle : -hourAngle)) - equation;
    }
    result[which] = new Date(Date.UTC(year, month, day) + guess * 60000);
  });
  return result;
}

// The first sentence of the sunrise block of the Bulgarian city pages (14 Dec 2026, owner): today's and tomorrow's
// sunrise and sunset, the date written out, so a copy Google keeps for a few days stays true (it quoted the static
// June times of the block for "изгревът утре"). Written by build-pages.js and every morning by build-forecast.js,
// between <!-- volatile --> marks. where: "във Варна"; now: the moment of the build (the day is the day in Sofia).
const ZONE = 'Europe/Sofia';
function sofiaDay(now) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(now).map(p => [p.type, p.value]));
  return { y: Number(parts.year), m: Number(parts.month) - 1, d: Number(parts.day) };
}
const MONTHS_BG = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
const WEEKDAYS_BG = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'];
// the same text on every Node version (see sunClock in build-pages.js)
const clockBg = date => new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date) + ' ч.';
function sunTodayBg(where, lat, lon, now = new Date()) {
  const { y, m, d } = sofiaDay(now);
  const today = sunTimes(y, m, d, lat, lon);
  const next = new Date(Date.UTC(y, m, d + 1));
  const tomorrow = sunTimes(next.getUTCFullYear(), next.getUTCMonth(), next.getUTCDate(), lat, lon);
  if (!today.sunrise || !today.sunset || !tomorrow.sunrise || !tomorrow.sunset) return '';
  const minutes = Math.round((today.sunset - today.sunrise) / 60000);
  const weekday = WEEKDAYS_BG[new Date(Date.UTC(y, m, d)).getUTCDay()];
  return `Днес, ${weekday}, ${d} ${MONTHS_BG[m]} ${y} г., слънцето ${where} изгрява в ${clockBg(today.sunrise)} и залязва в ${clockBg(today.sunset)}` +
    ` (денят е ${Math.floor(minutes / 60)} ч ${String(minutes % 60).padStart(2, '0')} мин). ` +
    `Утре, ${next.getUTCDate()} ${MONTHS_BG[next.getUTCMonth()]}, слънцето изгрява в ${clockBg(tomorrow.sunrise)} и залязва в ${clockBg(tomorrow.sunset)}`;
}
// the paragraph with its marks; build-forecast.js finds it with SUN_TODAY
const sunTodayHtml = (where, lat, lon, now) => {
  const text = sunTodayBg(where, lat, lon, now);
  return text ? `<!-- volatile --><p class="sun-today" id="sunToday" data-lat="${lat}" data-lon="${lon}" data-where="${where}">${text}</p><!-- /volatile -->` : '';
};
const SUN_TODAY = /<!-- volatile --><p class="sun-today" id="sunToday" data-lat="([^"]+)" data-lon="([^"]+)" data-where="([^"]+)">[^<]*<\/p><!-- \/volatile -->/;

// The moment of a solstice: the Sun's apparent longitude reaches 90° (June) or 270° (December), found by bisection with
// the low-precision formulas above: about 10 minutes off, so only the DAY is used (build-nebeto.js), never the hour.
// year, which: 'june' | 'december' → Date
function apparentLongitude(ms) {
  const jc = (ms / 86400000 + 2440587.5 - 2451545) / 36525;
  const L0 = (280.46646 + jc * (36000.76983 + jc * 0.0003032)) % 360;
  const M = 357.52911 + jc * (35999.05029 - 0.0001537 * jc);
  const C = sin(M) * (1.914602 - jc * (0.004817 + 0.000014 * jc)) + sin(2 * M) * (0.019993 - 0.000101 * jc) + sin(3 * M) * 0.000289;
  return ((L0 + C - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * jc)) % 360 + 360) % 360;
}
function solstice(year, which) {
  const target = which === 'june' ? 90 : 270;
  let lo = Date.UTC(year, which === 'june' ? 5 : 11, 15), hi = lo + 14 * 86400000;
  const past = ms => ((apparentLongitude(ms) - target + 540) % 360) - 180 >= 0;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (past(mid)) hi = mid; else lo = mid; }
  return new Date(Math.round(hi / 60000) * 60000);
}

module.exports = { sunTimes, sunTodayBg, sunTodayHtml, SUN_TODAY, solstice };
