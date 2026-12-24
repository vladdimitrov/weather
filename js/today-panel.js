// "Днес в WeatherPulse" (#todayPanel, .github/scripts/text-panel.js): the numbers of the tiles, written when the page opens.
//   weather   the temperature now at the place the visitor chose (localStorage "lastLocation", Sofia otherwise): Open-Meteo,
//             the median of the three models as everywhere (js/forecast-core.js)
//   kp        the Kp now (NOAA, the 1-minute estimate, the levels of the storm page)
//   moon      the phase today (js/moon.js, no network)
//   warnings  the official codes of NIMH (data/warnings-bg.json), Bulgarian only; the colour is the colour of the code
//   air       the European index now at the place (Open-Meteo, CAMS), Bulgarian only
// A tile whose data do not come stays a plain link: no empty or made-up number. While it waits it shows the pulse line.
// A click on a tile is sent to Google Analytics as "today_panel_click" (parameter tile) – only when the visitor has accepted
// the cookies (cookie-consent.js defines gtag only then).
(function () {
  const panel = document.getElementById('todayPanel');
  if (!panel) return;
  const lang = document.documentElement.lang || 'bg';
  const pick = table => table[lang] || table.en;
  const locale = { bg: 'bg-BG', en: 'en-GB', de: 'de-DE', it: 'it-IT', es: 'es-ES', fr: 'fr-FR', ro: 'ro-RO', nl: 'nl-NL', pl: 'pl-PL', cs: 'cs-CZ', el: 'el-GR', hu: 'hu-HU', pt: 'pt-PT' }[lang] || 'en-GB';
  const comma = value => String(value).replace('.', lang === 'en' ? '.' : ',');
  const deg = value => { const n = Math.round(value) || 0; return `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}°`; }; // rounded first: 0.3 is "0°", not "+0°"

  // ---- the tiles ----
  const tile = name => panel.querySelector(`[data-tile="${name}"]`);
  const box = name => panel.querySelector(`[data-value="${name}"]`);
  const wait = name => { const node = box(name); if (node) { node.hidden = false; node.classList.add('is-loading'); node.textContent = ''; } };
  const done = (name, text, code) => {
    const node = box(name);
    if (!node) return;
    node.classList.remove('is-loading');
    if (!text) { node.hidden = true; node.textContent = ''; return; }   // no data: only the link stays
    node.hidden = false;
    node.textContent = text;
    if (code) node.dataset.code = code;
  };
  // a request that does not answer in 10 seconds is no answer
  const json = (url, load) => Promise.race([load ? load(url) : fetch(url).then(r => (r.ok ? r.json() : Promise.reject())),
    new Promise((resolve, reject) => setTimeout(reject, 10000))]);
  const names = [...panel.querySelectorAll('[data-value]')].map(node => node.dataset.value);
  names.forEach(wait);

  // ---- clicks ----
  panel.addEventListener('click', event => {
    const link = event.target.closest('[data-tile]');
    if (link && typeof window.gtag === 'function') window.gtag('event', 'today_panel_click', { tile: link.dataset.tile, page_path: location.pathname, transport_type: 'beacon' });
  });

  // ---- the place of the visitor ----
  const SOFIA = { bg: 'София', en: 'Sofia', de: 'Sofia', it: 'Sofia', es: 'Sofía', fr: 'Sofia', ro: 'Sofia', nl: 'Sofia', pl: 'Sofia', cs: 'Sofie', el: 'Σόφια', hu: 'Szófia', pt: 'Sófia' };
  let place = { name: pick(SOFIA), latitude: 42.6977, longitude: 23.3219, countryCode: 'BG', saved: false };
  // German pages: Berlin, not Sofia, until the visitor picks a place (15 Dec 2026, an outside check of the German storm page)
  if (lang === 'de') place = { name: 'Berlin', latitude: 52.52, longitude: 13.405, countryCode: 'DE', saved: false, link: true };
  // Polish pages (16 Dec 2026): Warsaw
  if (lang === 'pl') place = { name: 'Warszawa', latitude: 52.2297, longitude: 21.0122, countryCode: 'PL', saved: false, link: true };
  // the indexed Moon calendars of these languages (17 Dec 2026): their capital
  if (lang === 'fr') place = { name: 'Paris', latitude: 48.8566, longitude: 2.3522, countryCode: 'FR', saved: false, link: true };
  if (lang === 'es') place = { name: 'Madrid', latitude: 40.4168, longitude: -3.7038, countryCode: 'ES', saved: false, link: true };
  if (lang === 'it') place = { name: 'Roma', latitude: 41.9028, longitude: 12.4964, countryCode: 'IT', saved: false, link: true };
  if (lang === 'nl') place = { name: 'Amsterdam', latitude: 52.3676, longitude: 4.9041, countryCode: 'NL', saved: false, link: true };
  if (lang === 'ro') place = { name: 'București', latitude: 44.4268, longitude: 26.1025, countryCode: 'RO', saved: false, link: true };
  if (lang === 'cs') place = { name: 'Praha', latitude: 50.0755, longitude: 14.4378, countryCode: 'CZ', saved: false, link: true };
  if (lang === 'el') place = { name: 'Αθήνα', latitude: 37.9838, longitude: 23.7275, countryCode: 'GR', saved: false, link: true };
  if (lang === 'hu') place = { name: 'Budapest', latitude: 47.4979, longitude: 19.0402, countryCode: 'HU', saved: false, link: true };
  if (lang === 'pt') place = { name: 'Lisboa', latitude: 38.7223, longitude: -9.1393, countryCode: 'PT', saved: false, link: true };
  try {
    const saved = JSON.parse(localStorage.getItem('lastLocation'));
    if (saved && saved.latitude && saved.longitude && saved.city) {
      place = { name: saved.city, latitude: parseFloat(saved.latitude), longitude: parseFloat(saved.longitude), countryCode: saved.countryCode || '', saved: true };
    }
  } catch (e) { /* storage blocked or invalid data: Sofia */ }
  // Sofia saved while the site was in another language is shown in the language of the page
  if (Math.abs(place.latitude - 42.6977) < 0.05 && Math.abs(place.longitude - 23.3219) < 0.05) place.name = pick(SOFIA);

  // ---- the Moon calendar: in the language of the page (the static link is the Bulgarian, indexed address) ----
  const moonLink = tile('moon');
  const LUNA = { en: '/en/luna/', de: '/de/luna/', it: '/it/luna/', es: '/es/luna/', fr: '/fr/lune/', nl: '/nl/maan/', ro: '/ro/luna/', pl: '/pl/ksiezyc/', cs: '/cs/mesic/', el: '/el/selini/', hu: '/hu/hold/', pt: '/pt/lua/' };
  if (moonLink && lang !== 'bg' && LUNA[lang]) moonLink.setAttribute('href', LUNA[lang]);
  if (typeof Moon !== 'undefined' && box('moon')) {
    const state = Moon.state(new Date());
    const list = Moon.NAMES[lang] || Moon.NAMES.en;
    done('moon', `${list[state.index]} · ${Math.round(state.fraction * 100)}%`);
  } else done('moon', '');

  // ---- the weather now ----
  const CONDITIONS = [
    [[0], { en: 'Clear', bg: 'Ясно', de: 'Klar', it: 'Sereno', es: 'Despejado', fr: 'Dégagé', ro: 'Senin', nl: 'Helder', pl: 'Bezchmurnie', cs: 'Jasno', el: 'Αίθριος', hu: 'Derült', pt: 'Céu limpo' }],
    [[1, 2], { en: 'Partly cloudy', bg: 'Променлива облачност', de: 'Teilweise bewölkt', it: 'Parzialmente nuvoloso', es: 'Parcialmente nublado', fr: 'Partiellement nuageux', ro: 'Parțial noros', nl: 'Half bewolkt', pl: 'Częściowe zachmurzenie', cs: 'Polojasno', el: 'Λίγα σύννεφα', hu: 'Részben felhős', pt: 'Parcialmente nublado' }],
    [[3], { en: 'Cloudy', bg: 'Облачно', de: 'Bewölkt', it: 'Nuvoloso', es: 'Nublado', fr: 'Nuageux', ro: 'Noros', nl: 'Bewolkt', pl: 'Pochmurno', cs: 'Zataženo', el: 'Συννεφιά', hu: 'Felhős', pt: 'Nublado' }],
    [[45, 48], { en: 'Fog', bg: 'Мъгла', de: 'Nebel', it: 'Nebbia', es: 'Niebla', fr: 'Brouillard', ro: 'Ceață', nl: 'Mist', pl: 'Mgła', cs: 'Mlha', el: 'Ομίχλη', hu: 'Köd', pt: 'Nevoeiro' }],
    [[51, 53, 55, 56, 57], { en: 'Drizzle', bg: 'Ръмеж', de: 'Nieselregen', it: 'Pioviggine', es: 'Llovizna', fr: 'Bruine', ro: 'Burniță', nl: 'Motregen', pl: 'Mżawka', cs: 'Mrholení', el: 'Ψιχάλα', hu: 'Szitálás', pt: 'Chuvisco' }],
    [[61, 63, 65, 66, 67, 80, 81, 82], { en: 'Rain', bg: 'Дъжд', de: 'Regen', it: 'Pioggia', es: 'Lluvia', fr: 'Pluie', ro: 'Ploaie', nl: 'Regen', pl: 'Deszcz', cs: 'Déšť', el: 'Βροχή', hu: 'Eső', pt: 'Chuva' }],
    [[71, 73, 75, 77, 85, 86], { en: 'Snow', bg: 'Сняг', de: 'Schnee', it: 'Neve', es: 'Nieve', fr: 'Neige', ro: 'Ninsoare', nl: 'Sneeuw', pl: 'Śnieg', cs: 'Sníh', el: 'Χιόνι', hu: 'Hó', pt: 'Neve' }],
    [[95, 96, 99], { en: 'Thunderstorm', bg: 'Гръмотевична буря', de: 'Gewitter', it: 'Temporale', es: 'Tormenta', fr: 'Orage', ro: 'Furtună', nl: 'Onweer', pl: 'Burza', cs: 'Bouřka', el: 'Καταιγίδα', hu: 'Zivatar', pt: 'Trovoada' }]
  ];
  if (box('weather')) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude.toFixed(4)}&longitude=${place.longitude.toFixed(4)}&current=temperature_2m,weather_code,is_day&daily=weather_code&forecast_days=2&timezone=auto`;   // (daily: ForecastCore wants a model in it)
    json(url, window.ForecastCore ? window.ForecastCore.load : null).then(data => {
      const now = data.current;
      if (!now || typeof now.temperature_2m !== 'number') return done('weather', '');
      const group = CONDITIONS.find(item => item[0].includes(now.weather_code));
      done('weather', `${place.name}: ${deg(now.temperature_2m)}${group ? ` · ${pick(group[1]).toLowerCase()}` : ''}`);
      // the picture of the tile (css/today-panel.css) follows the sky of now; the pictures are winter ones (November–March),
      // and never sunny peaks under clouds
      const month = new Date().getMonth() + 1, code = now.weather_code;
      if (tile('weather') && (month >= 11 || month <= 3)) {
        tile('weather').dataset.sky = [71, 73, 75, 77, 85, 86].includes(code) ? 'snow'
          : code >= 51 ? 'rain' : code >= 3 ? 'cloud' : now.is_day === 0 ? 'night' : 'sun';
      }
      // the forecast of the same place
      const link = tile('weather');
      if ((place.saved || place.link) && link) {
        const params = new URLSearchParams({ city: place.name, lat: place.latitude.toFixed(4), lon: place.longitude.toFixed(4) });
        if (place.countryCode) params.set('cc', place.countryCode);
        link.setAttribute('href', `${link.getAttribute('href')}?${params}`);
      }
    }).catch(() => done('weather', ''));
  }

  // ---- Kp now (NOAA): below 4 calm, 4 active, from 5 a storm – the levels of the storm page ----
  const KP_LEVEL = {
    calm: { en: 'calm', bg: 'спокойно', de: 'ruhig', it: 'calmo', es: 'calma', fr: 'calme', ro: 'calm', nl: 'rustig', pl: 'spokojnie', cs: 'klid', el: 'ήρεμα', hu: 'nyugodt', pt: 'calmo' },
    active: { en: 'active', bg: 'активно', de: 'aktiv', it: 'attivo', es: 'activo', fr: 'actif', ro: 'activ', nl: 'actief', pl: 'aktywnie', cs: 'aktivní', el: 'ενεργό', hu: 'élénk', pt: 'ativo' },
    storm: { en: 'storm', bg: 'буря', de: 'Sturm', it: 'tempesta', es: 'tormenta', fr: 'tempête', ro: 'furtună', nl: 'storm', pl: 'burza', cs: 'bouře', el: 'καταιγίδα', hu: 'vihar', pt: 'tempestade' }
  };
  if (box('kp')) {
    json('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json').then(list => {
      const last = list[list.length - 1];
      const kp = last ? parseFloat(last.estimated_kp ?? last.kp_index) : NaN;
      if (isNaN(kp)) return done('kp', '');
      const at = last.time_tag ? new Date(last.time_tag.replace(/Z?$/, 'Z')) : null;
      const time = at && !isNaN(at) ? ` · ${at.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}` : '';
      done('kp', `Kp ${comma(kp.toFixed(1))} · ${pick(Math.round(kp) >= 5 ? KP_LEVEL.storm : Math.round(kp) >= 4 ? KP_LEVEL.active : KP_LEVEL.calm)}${time}`);
    }).catch(() => done('kp', ''));
  }

  // ---- the official warnings of NIMH (Bulgarian pages): only the official codes get the colours of the codes ----
  if (box('warnings')) {
    json('/data/warnings-bg.json').then(data => {
      // old data (no good run for 24 hours, as on the city pages): say so, never "no code"
      if (data.checked && Date.now() - Date.parse(data.checked) > 24 * 3600e3) return done('warnings', '');
      const now = Date.now();
      const lists = Object.values(data.provinces || {}).map(list => list.filter(item => Date.parse(item.expires) > now)).filter(list => list.length);
      if (!lists.length) return done('warnings', 'няма код на НИМХ');
      const rank = { yellow: 1, orange: 2, red: 3 };
      const top = Math.max(...lists.flat().map(item => rank[item.level] || 1));
      done('warnings', `${['', 'жълт', 'оранжев', 'червен'][top]} код в ${lists.length} ${lists.length === 1 ? 'област' : 'области'}`, ['', 'yellow', 'orange', 'red'][top]);
    }).catch(() => done('warnings', ''));
  }

  // ---- the air at the place (Bulgarian pages): the European index of the EEA, the words of its scale ----
  if (box('air')) {
    const AIR = [[20, 'добро', '#50f0e6'], [40, 'задоволително', '#50ccaa'], [60, 'умерено', '#f0e641'], [80, 'лошо', '#ff5050'], [100, 'много лошо', '#c2185b'], [Infinity, 'изключително лошо', '#9b59d0']];
    json(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.latitude.toFixed(4)}&longitude=${place.longitude.toFixed(4)}&current=european_aqi`).then(data => {
      const aqi = data.current && data.current.european_aqi;
      if (typeof aqi !== 'number') return done('air', '');
      const step = AIR.find(item => aqi <= item[0]);
      done('air', `${place.name}: ${step[1]} (${Math.round(aqi)})`);
      // the icon becomes a ring with the index, in the colour of the EEA scale (never the colours of the NIMH codes)
      const icon = tile('air') && tile('air').querySelector('.tp-icon');
      if (icon) {
        const share = Math.min(1, aqi / 100), length = 2 * Math.PI * 13;
        icon.classList.add('tp-ring');
        icon.innerHTML = `<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="13" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2.5"/>` +
          `<circle cx="16" cy="16" r="13" fill="none" stroke="${step[2]}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="${(share * length).toFixed(1)} ${length.toFixed(1)}" transform="rotate(-90 16 16)"/>` +
          `<text x="16" y="20" text-anchor="middle">${Math.round(aqi)}</text></svg>`;
      }
    }).catch(() => done('air', ''));
  }
  // ---- the pictures of the tiles (owner, 13 Dec 2026): only after everything else has loaded, so they never slow the
  // page; not on a data-saving connection ----
  const pictures = () => panel.classList.add('tp-pics');
  const later = () => ('requestIdleCallback' in window ? window.requestIdleCallback(pictures, { timeout: 3000 }) : setTimeout(pictures, 800));
  if (!(navigator.connection && navigator.connection.saveData)) {
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
  }
})();
