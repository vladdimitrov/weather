// "За земеделците" on the Bulgarian city pages (.github/scripts/agro.js writes the section, this script the numbers).
// One Open-Meteo request through ForecastCore (the median of ECMWF, ICON and GFS, as the forecast of the page):
//   frost      the lowest temperature of each of the next 7 nights (18:00–08:00): ≤ −2° "мраз", ≤ 0° "слана",
//              up to 2° with a clear sky (clouds < 40 %) and little wind (< 10 km/h) "възможна слана" (the ground
//              cools below the air at 2 m), otherwise "няма"
//   spraying   the next 3 days, 06–20 h in daylight: hours without precipitation in that and the next 2 hours, wind ≤ 15 km/h,
//              5–25 °C; consecutive hours joined, windows of at least 2 hours
//   soil       temperature at 6 cm and moisture 3–9 cm now (and 7 days ago); a model that lacks them is left out
//   rain       the last 7 days (model) and the next 7 days
// The same numbers are written into the HTML every morning by .github/scripts/build-agro.js, which uses AgroView below, so
// Google and a visitor without the request see them too; the browser then replaces them with the current ones.
// No data: the part is left out; nothing at all: one line that the data cannot be loaded. Never a guessed number.
(function () {
  const HOURLY = 'temperature_2m,precipitation,wind_speed_10m,cloud_cover,is_day,soil_temperature_6cm,soil_moisture_3_to_9cm';
  const urlOf = (lat, lon) => `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=${HOURLY}&past_days=7&forecast_days=8&timezone=Europe%2FSofia`;

  const num = v => typeof v === 'number' && !isNaN(v);
  const deg = v => `${Math.round(v) < 0 ? '−' : ''}${Math.abs(Math.round(v))}°`;
  const mm = v => `${(Math.round(v * 10) / 10).toString().replace('.', ',')} мм`;
  // "7–8 дек." for the night from the 7th to the 8th (own month names: some browsers give "12" for the short month)
  const MONTHS = ['яну.', 'фев.', 'мар.', 'апр.', 'май', 'юни', 'юли', 'авг.', 'сеп.', 'окт.', 'ное.', 'дек.'];
  const nightName = iso => {
    const a = new Date(iso + 'T12:00:00Z'), b = new Date(a.getTime() + 864e5);
    return a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()}–${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]}`
      : `${a.getUTCDate()} ${MONTHS[a.getUTCMonth()]} – ${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]}`;
  };
  const dayName = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('bg-BG', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // the inner HTML of the section; nowKey "2026-12-24T09" is the hour in Sofia
  function view(data, nowKey) {
    const h = data.hourly || {};
    const time = h.time || [];
    if (!time.length) throw new Error('no hourly data');
    let now = time.findIndex(t => t.slice(0, 13) === nowKey);
    if (now < 0) now = time.findIndex(t => t.slice(0, 10) === nowKey.slice(0, 10));
    if (now < 0) throw new Error('no current hour');
    const at = (key, i) => (h[key] || [])[i];
    const parts = [];

    // ---- frost: the next 7 nights ----
    const today = time[now].slice(0, 10);
    const nights = [];
    for (let i = 0; i < time.length; i++) {
      if (time[i] < today || time[i].slice(11, 13) !== '18') continue;
      const hours = [];
      for (let k = i; k < Math.min(time.length, i + 15); k++) if (num(at('temperature_2m', k))) hours.push(k);
      if (hours.length < 10) continue;
      const low = hours.reduce((a, b) => (at('temperature_2m', b) < at('temperature_2m', a) ? b : a));
      const t = at('temperature_2m', low), clouds = at('cloud_cover', low), wind = at('wind_speed_10m', low);
      const risk = t <= -2 ? ['мраз', 'agro-hard'] : t <= 0 ? ['слана', 'agro-frost']
        : t <= 2 && num(clouds) && clouds < 40 && num(wind) && wind < 10 ? ['възможна слана', 'agro-maybe'] : ['няма', ''];
      nights.push({ day: time[i].slice(0, 10), t, risk });
      if (nights.length === 7) break;
    }
    if (nights.length) {
      const frost = nights.filter(n => n.risk[0] !== 'няма');
      parts.push(`<h3>Слана през следващите 7 нощи</h3>
      <p class="agro-lead">${frost.length ? `Риск от слана или мраз в ${frost.length} от ${nights.length} нощи, най-ниско ${deg(Math.min(...nights.map(n => n.t)))}.` : 'Не се очаква слана през следващите 7 нощи.'}</p>
      <div class="table-scroll"><table class="kp-table agro-table"><thead><tr><th>Нощта</th><th>Най-ниско</th><th>Риск</th></tr></thead><tbody>
      ${nights.map(n => `<tr><td>${nightName(n.day)}</td><td>${deg(n.t)}</td><td${n.risk[1] ? ` class="${n.risk[1]}"` : ''}>${n.risk[0]}</td></tr>`).join('')}
      </tbody></table></div>`);
    }

    // ---- spraying: the next 3 days, 06–20 h ----
    const days = [];
    for (let d = 0; d < 3; d++) {
      const date = new Date(Date.parse(today + 'T12:00:00Z') + d * 864e5).toISOString().slice(0, 10);
      const good = [];
      for (let i = 0; i < time.length; i++) {
        if (time[i].slice(0, 10) !== date) continue;
        const hour = +time[i].slice(11, 13);
        if (hour < 6 || hour > 19 || i < now) continue;
        // daylight only (is_day of the model; without it 06–20 h)
        if (num(at('is_day', i)) && at('is_day', i) < 0.5) continue;
        const dry = [i, i + 1, i + 2].every(k => num(at('precipitation', k)) && at('precipitation', k) < 0.1);
        const t = at('temperature_2m', i), wind = at('wind_speed_10m', i);
        if (dry && num(t) && t >= 5 && t <= 25 && num(wind) && wind <= 15) good.push(hour);
      }
      const windows = [];
      good.forEach(hour => {
        const last = windows[windows.length - 1];
        if (last && last[1] === hour) last[1] = hour + 1; else windows.push([hour, hour + 1]);
      });
      days.push({ date, windows: windows.filter(([a, b]) => b - a >= 2) });
    }
    parts.push(`<h3>Кога може да се пръска (следващите 3 дни)</h3>
      <ul class="agro-spray">${days.map(d => `<li><b>${dayName(d.date)}:</b> ${d.windows.length ? d.windows.map(([a, b]) => `${a}–${b} ч.`).join(', ') : 'няма подходящ прозорец'}</li>`).join('')}</ul>`);

    // ---- soil ----
    const soilT = at('soil_temperature_6cm', now), soilM = at('soil_moisture_3_to_9cm', now), soilMWeek = at('soil_moisture_3_to_9cm', now - 168);
    const soil = [];
    if (num(soilT)) soil.push(`температура на 6 см: <b>${deg(soilT)}</b>`);
    if (num(soilM)) soil.push(`влажност на 3–9 см: <b>${Math.round(soilM * 100)} %</b> обемни${num(soilMWeek) ? ` (преди 7 дни ${Math.round(soilMWeek * 100)} %)` : ''}`);
    if (soil.length) parts.push(`<h3>Почвата сега</h3><p>${soil.join('; ')}.</p>`);

    // ---- rain: the last and the next 7 days ----
    const sum = (from, to) => {
      let total = 0, count = 0;
      for (let k = Math.max(0, from); k < Math.min(time.length, to); k++) if (num(at('precipitation', k))) { total += at('precipitation', k); count++; }
      return count ? total : null;
    };
    const past = sum(now - 168, now), next = sum(now, now + 168);
    if (past !== null || next !== null) {
      parts.push(`<h3>Валежи</h3><p>${past !== null ? `През последните 7 дни: <b>${mm(past)}</b> (по модела)` : ''}${past !== null && next !== null ? '; ' : ''}${next !== null ? `през следващите 7 дни: <b>${mm(next)}</b>` : ''}.</p>`);
    }
    return parts.join('\n');
  }
  const hourKey = date => date.toLocaleString('sv-SE', { timeZone: 'Europe/Sofia' }).slice(0, 13).replace(' ', 'T');
  if (typeof module === 'object' && module.exports) { module.exports = { urlOf, view, hourKey }; return; }

  const box = document.getElementById('agroData');
  const section = document.getElementById('agro');
  if (!box || !section) return;
  const url = urlOf(section.dataset.lat, section.dataset.lon);

  // ForecastCore is loaded by js/city-forecast.js; on its own: load it
  function core() {
    if (window.ForecastCore) return Promise.resolve();
    return new Promise(resolve => {
      const script = document.createElement('script');
      script.src = '/js/forecast-core.js?v=9';
      script.onload = resolve;
      script.onerror = resolve;
      document.head.appendChild(script);
    });
  }
  const load = () => core().then(() => (window.ForecastCore ? window.ForecastCore.load(url)
    : fetch(url).then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status))))));


  load().then(data => { box.innerHTML = view(data, hourKey(new Date())); }).catch(error => {
    console.warn('Agro forecast:', error && error.message);
    // the numbers of the morning stay, with their date
    if (box.querySelector('table')) return;
    box.innerHTML = `<p>${esc('Данните не могат да се заредят в момента. Опитайте отново по-късно.')}</p>`;
  });
})();
