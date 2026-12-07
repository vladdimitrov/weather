// The agro forecast as a layer of the Bulgarian city pages (plan, point 3: Jan–Feb 2027, ready for March; no new URLs).
// A section "За земеделците" on /vremeto/<city>/ (Bulgarian only) with the numbers written in the browser by /js/agro.js:
// frost in the next 7 nights, spraying windows in the next 3 days, the soil (temperature at 6 cm, moisture 3–9 cm) and the
// rain of the last and the next 7 days. Same median of ECMWF, ICON and GFS as the forecast of the page (js/forecast-core.js).
//
// ENABLED is false until the owner switches it on: the CTR test of the descriptions of the Bulgarian city pages runs until
// about 28 Dec 2026 – 4 Jan 2027 (CLAUDE.md), and nothing on those pages may change meanwhile. With ENABLED false the
// city pages are exactly as before. To switch on: ENABLED = true, then build-pages.js and the forecast workflow.
const ENABLED = false;

// the ordinary cities (the regional cities, Asenovgrad, Dimitrovgrad, Kazanlak and Samokov): not the ski and sea resorts
const CITIES = ['sofia', 'plovdiv', 'varna', 'burgas', 'ruse', 'stara-zagora', 'pleven', 'sliven', 'dobrich', 'shumen', 'pernik',
  'haskovo', 'yambol', 'pazardzhik', 'blagoevgrad', 'veliko-tarnovo', 'vratsa', 'gabrovo', 'asenovgrad', 'vidin', 'kazanlak',
  'kardzhali', 'kyustendil', 'montana', 'dimitrovgrad', 'lovech', 'silistra', 'targovishte', 'razgrad', 'smolyan', 'samokov'];
const VERSION = 1;

const on = (slug, lang) => ENABLED && lang === 'bg' && CITIES.includes(slug);

// where: "в София" (cityWhere of build-pages.js)
function section(city, where) {
  return `
    <style>.agro h3{margin:14px 0 6px;font-size:1rem}.agro-table td,.agro-table th{white-space:nowrap}.agro-maybe{color:#81d4fa}.agro-frost{color:#4fc3f7;font-weight:600}.agro-hard{color:#b3e5fc;font-weight:700}.agro-spray{margin:0;padding-left:1.2em}</style>
    <section class="info-card agro" id="agro" data-lat="${city.lat}" data-lon="${city.lon}">
      <h2>За земеделците ${where}: слана, пръскане, почва</h2>
      <p>Риск от слана през следващите 7 нощи, подходящи часове за пръскане през следващите 3 дни, температура и влажност на почвата и валежите за седмицата – по медианата на моделите ECMWF, ICON и GFS, като прогнозата по-горе.</p>
      <div id="agroData"><p class="storm-loading">Зареждане…</p></div>
      <p class="storm-updated">Ориентировъчна прогноза по модел, не измерване. Пръскане: светли часове без валеж в този и следващите 2 часа, вятър до 15 км/ч и температура 5–25 °C; винаги спазвайте етикета на препарата.</p>
    </section>
`;
}

const script = () => `<script src="/js/agro.js?v=${VERSION}" defer></script>\n`;

module.exports = { ENABLED, CITIES, on, section, script };
