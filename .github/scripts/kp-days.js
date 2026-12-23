// NOAA's 3-hour Kp list (noaa-planetary-k-index-forecast.json) -> the days of the storm pages, for build-storms.js.
//   days: today and the next days, the highest Kp of every value (measured, estimated or predicted), with the slots;
//   past: the days before today, the highest *measured* Kp only.
// 23 Dec 2026: "estimated" counted as measured too. Shortly after midnight the last slot of yesterday (23:00-02:00 Sofia)
// is still only an estimate and carries the forecast, so on 5, 6, 21 and 22 Dec the pages, the month title and the
// e-mail to the owner named a "measured" storm (Kp 5) that NOAA's measurement took back a few hours later (Kp 2.3-3.3).
const ZONE = 'Europe/Sofia';
const dayOf = date => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
const hourOf = date => new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);

function kpDays(list, now = new Date()) {
  const today = dayOf(now);
  const days = new Map(); // Sofia calendar day -> highest Kp
  const slots = new Map(); // Sofia calendar day -> [from, to, Kp] every 3 hours
  const past = new Map(); // days before today: highest Kp measured by NOAA
  list.forEach(entry => {
    const kp = parseFloat(entry.kp);
    const time = new Date(String(entry.time_tag) + 'Z');
    if (isNaN(kp) || isNaN(time)) return;
    const day = dayOf(time);
    if (day < today) {
      if (entry.observed === 'observed') past.set(day, Math.max(past.get(day) || 0, kp));
      return;
    }
    days.set(day, Math.max(days.get(day) || 0, kp));
    if (!slots.has(day)) slots.set(day, []);
    slots.get(day).push([hourOf(time), hourOf(new Date(time.getTime() + 3 * 3600 * 1000)), Math.round(kp * 100) / 100]);
  });
  const result = [...days.entries()].sort().slice(0, 3).map(([day, kp]) => ({ day, kp, slots: slots.get(day) }));
  if (result.length < 2 || result[0].day !== today) throw new Error('NOAA: the forecast does not start today');
  return { days: result, past };
}

module.exports = { kpDays };
