// Home page: a card with the current weather and Kp index for the saved
// place (or Sofia), linking to the full forecast. Needs /js/city-search.js
// (CitySearch.startPlace) and /js/language-selector.js.
(function () {
  const card = document.getElementById('nowCard');
  if (!card || !window.CitySearch) return;

  // WMO weather codes, grouped
  const conditions = [
    { codes: [0], key: 'sun', icon: '☀️', text: { en: 'Clear', bg: 'Ясно', de: 'Klar', it: 'Sereno', es: 'Despejado', fr: 'Dégagé', ro: 'Senin', nl: 'Helder' } },
    { codes: [1, 2], key: 'cloudSun', icon: '⛅', text: { en: 'Partly cloudy', bg: 'Променлива облачност', de: 'Teilweise bewölkt', it: 'Parzialmente nuvoloso', es: 'Parcialmente nublado', fr: 'Partiellement nuageux', ro: 'Parțial noros', nl: 'Half bewolkt' } },
    { codes: [3], key: 'cloud', icon: '☁️', text: { en: 'Cloudy', bg: 'Облачно', de: 'Bewölkt', it: 'Nuvoloso', es: 'Nublado', fr: 'Nuageux', ro: 'Noros', nl: 'Bewolkt' } },
    { codes: [45, 48], key: 'fog', icon: '🌫️', text: { en: 'Fog', bg: 'Мъгла', de: 'Nebel', it: 'Nebbia', es: 'Niebla', fr: 'Brouillard', ro: 'Ceață', nl: 'Mist' } },
    { codes: [51, 53, 55, 56, 57], key: 'drizzle', icon: '🌦️', text: { en: 'Drizzle', bg: 'Ръмеж', de: 'Nieselregen', it: 'Pioviggine', es: 'Llovizna', fr: 'Bruine', ro: 'Burniță', nl: 'Motregen' } },
    { codes: [61, 63, 65, 66, 67, 80, 81, 82], key: 'rain', icon: '🌧️', text: { en: 'Rain', bg: 'Дъжд', de: 'Regen', it: 'Pioggia', es: 'Lluvia', fr: 'Pluie', ro: 'Ploaie', nl: 'Regen' } },
    { codes: [71, 73, 75, 77, 85, 86], key: 'snow', icon: '❄️', text: { en: 'Snow', bg: 'Сняг', de: 'Schnee', it: 'Neve', es: 'Nieve', fr: 'Neige', ro: 'Ninsoare', nl: 'Sneeuw' } },
    { codes: [95, 96, 99], key: 'thunder', icon: '⛈️', text: { en: 'Thunderstorm', bg: 'Гръмотевична буря', de: 'Gewitter', it: 'Temporale', es: 'Tormenta', fr: 'Orage', ro: 'Furtună', nl: 'Onweer' } }
  ];

  const kpStatus = {
    calm: { en: 'calm', bg: 'спокойно', de: 'ruhig', it: 'calmo', es: 'tranquilo', fr: 'calme', ro: 'calm', nl: 'rustig' },
    active: { en: 'active', bg: 'активно', de: 'aktiv', it: 'attivo', es: 'activo', fr: 'actif', ro: 'activ', nl: 'actief' },
    storm: { en: 'storm', bg: 'буря', de: 'Sturm', it: 'tempesta', es: 'tormenta', fr: 'tempête', ro: 'furtună', nl: 'storm' }
  };

  const moreText = { en: 'Forecast →', bg: 'Прогноза →', de: 'Vorhersage →', it: 'Previsioni →', es: 'Pronóstico →', fr: 'Prévisions →', ro: 'Prognoză →', nl: 'Verwachting →' };
  const errorText = { en: 'The forecast did not load.', bg: 'Прогнозата не се зареди.', de: 'Die Vorhersage wurde nicht geladen.', it: 'Le previsioni non si sono caricate.', es: 'El pronóstico no se ha cargado.', fr: 'Les prévisions ne se sont pas chargées.', ro: 'Prognoza nu s-a încărcat.', nl: 'De verwachting is niet geladen.' };
  const retryText = { en: 'Try again', bg: 'Опитай отново', de: 'Erneut versuchen', it: 'Riprova', es: 'Reintentar', fr: 'Réessayer', ro: 'Încearcă din nou', nl: 'Opnieuw proberen' };
  const feelsText = { en: 'feels like', bg: 'усеща се като', de: 'gefühlt', it: 'percepita', es: 'sensación', fr: 'ressenti', ro: 'se simte ca', nl: 'voelt als' };
  const dayNames = [
    { en: 'Today', bg: 'Днес', de: 'Heute', it: 'Oggi', es: 'Hoy', fr: 'Aujourd’hui', ro: 'Azi', nl: 'Vandaag' },
    { en: 'Tomorrow', bg: 'Утре', de: 'Morgen', it: 'Domani', es: 'Mañana', fr: 'Demain', ro: 'Mâine', nl: 'Morgen' }
  ];
  const todayRangeText = { en: 'Today', bg: 'Днес', de: 'Heute', it: 'Oggi', es: 'Hoy', fr: 'Aujourd’hui', ro: 'Azi', nl: 'Vandaag' };
  const rainChanceText = { en: 'precipitation', bg: 'валежи', de: 'Niederschlag', it: 'precipitazioni', es: 'precipitación', fr: 'précipitations', ro: 'precipitații', nl: 'neerslag' };
  const tomorrowText = { en: 'Weather tomorrow', bg: 'Времето утре', de: 'Wetter morgen', it: 'Meteo domani', es: 'El tiempo mañana', fr: 'Météo demain', ro: 'Vremea mâine', nl: 'Weer morgen' };
  const nowText = { en: 'Now', bg: 'Сега', de: 'Jetzt', it: 'Ora', es: 'Ahora', fr: 'Maint.', ro: 'Acum', nl: 'Nu' };
  const hoursText = { en: 'The next 12 hours', bg: 'Следващите 12 часа', de: 'Die nächsten 12 Stunden', it: 'Le prossime 12 ore', es: 'Las próximas 12 horas', fr: 'Les 12 prochaines heures', ro: 'Următoarele 12 ore', nl: 'De komende 12 uur' };
  const locales = { en: 'en-GB', bg: 'bg-BG', de: 'de-DE', it: 'it-IT', es: 'es-ES', fr: 'fr-FR', ro: 'ro-RO', nl: 'nl-NL' };
  // on a translated home page (/en/, /de/ ...) the links open the forecast page in that language
  const pageLanguage = document.documentElement.dataset.pageLang;
  const forecastPage = (pageLanguage && pageLanguage !== 'bg' ? '/' + pageLanguage : '') + '/weather/';
  const placeQuery = place => {
    const params = new URLSearchParams({ city: place.name || '', lat: Number(place.latitude).toFixed(4), lon: Number(place.longitude).toFixed(4) });
    if (place.countryCode) params.set('cc', place.countryCode);
    return params;
  };

  let weather = null;
  let daily = null;
  let hourly = null;
  let kp = null;
  let kpTime = null; // the minute of the NOAA value (UTC in the file), shown as local time

  function element(className, text) {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  }

  function render() {
    if (!weather) return;
    // The place name follows the site language when it is the default (Sofia)
    const place = CitySearch.startPlace();
    const condition = conditions.find(c => c.codes.includes(weather.weather_code)) || conditions[2];
    // at night a clear or partly cloudy sky gets the Moon, like the hours below
    let nowKey = condition.key;
    if (nightNow() && (nowKey === 'sun' || nowKey === 'cloudSun')) nowKey = nowKey === 'sun' ? 'night' : 'cloudNight';

    card.replaceChildren(
      element('now-place', place.country ? `${place.name}, ${place.country}` : place.name),
      WeatherIcons.node('now-icon', nowKey, pickText(condition.text)),
      element('now-temp', `${Math.round(weather.temperature_2m)}°`),
      element('now-desc', `${pickText(condition.text)} · ${pickText(feelsText)} ${Math.round(weather.apparent_temperature)}°`)
    );
    // the unit beside the degree sign, and the condition on its own line above the "feels like" line
    const tempNode = card.querySelector('.now-temp');
    if (tempNode) tempNode.appendChild(element('now-unit', 'C'));
    const descNode = card.querySelector('.now-desc');
    if (descNode) {
      descNode.replaceChildren(element('nd-cond', pickText(condition.text)), element('nd-feels', `${pickText(feelsText)} ${Math.round(weather.apparent_temperature)}°`));
      // today's highest and lowest and the chance of precipitation (only the values that came)
      const today = dayFacts(0);
      if (today) descNode.appendChild(element('nd-today', today));
    }
    const stats = statsRow();
    if (stats) card.appendChild(stats);

    if (kp !== null) {
      const language = locales[document.documentElement.lang] ? document.documentElement.lang : 'en';
      const kpElement = element('now-kp', `Kp ${language === 'en' ? kp : String(kp).replace('.', ',')}`);
      const scale = document.createElement('span');
      scale.className = 'kp-scale';
      scale.setAttribute('role', 'img');
      scale.setAttribute('aria-label', `Kp ${kp} / 9`);
      for (let i = 0; i < 10; i++) {
        const segment = document.createElement('span');
        if (i <= Math.round(kp)) segment.className = 'on';
        scale.appendChild(segment);
      }
      kpElement.appendChild(scale);
      // the levels of the storm page (NOAA): below 4 calm, 4 active, from 5 a storm (G1)
      // the level of the rounded Kp, as on the storm pages (3.7 is "active")
      const status = Math.round(kp) >= 5 ? kpStatus.storm : Math.round(kp) >= 4 ? kpStatus.active : kpStatus.calm;
      const time = kpTime && !isNaN(kpTime) ? ` · ${kpTime.toLocaleTimeString(locales[language], { hour: '2-digit', minute: '2-digit' })}` : '';
      kpElement.appendChild(document.createTextNode(pickText(status) + time));
      card.appendChild(kpElement);
    }

    card.appendChild(element('now-more', pickText(moreText)));
    card.hidden = false;
    renderHours(place);
    renderDays(place);
    renderTomorrow(place);
    heroSky(condition.key, place);
  }

  // The picture behind the first screen follows the weather of the place now (CLAUDE.md, new home page):
  // never sunny peaks under "облачно". The winter pictures only November–March, else the Earth stays.
  // The picture fades in over the Earth once it has loaded (the Earth stays the first paint and the LCP).
  const SKY_RESORTS = [['bansko', 41.84, 23.49], ['pamporovo', 41.65, 24.69], ['aleko', 42.58, 23.29], ['pistes', 42.27, 23.6]];
  // is_day of the hour of "now" (hourly data of the same answer)
  function nightNow() {
    if (!hourly || !hourly.is_day || !weather) return false;
    const hourOf = text => (text || '').slice(0, 13);
    const at = hourly.time.findIndex(t => hourOf(t) === hourOf(weather.time));
    return at >= 0 && hourly.is_day[at] === 0;
  }

  function heroSky(key, place) {
    const hero = document.querySelector('.hero-section');
    if (!hero || !weather) return;
    const month = Number((weather.time || '').slice(5, 7)) || (new Date().getMonth() + 1);
    const winter = month >= 11 || month <= 3;
    const night = nightNow();
    const near = SKY_RESORTS.find(([, lat, lon]) => Math.abs(lat - place.latitude) < 0.08 && Math.abs(lon - place.longitude) < 0.1);
    let sky = '';
    if (key === 'snow') sky = 'snow';
    else if (key === 'rain' || key === 'drizzle' || key === 'thunder') sky = month >= 9 || month <= 5 ? 'rain' : '';
    else if (!winter) sky = '';
    else if (key === 'cloud' || key === 'fog') sky = 'cloud';
    else if (night) sky = 'night';
    else sky = near ? near[0] : 'sun';
    let layer = hero.querySelector('.hero-sky');
    if (!sky) { if (layer) layer.classList.remove('in'); return; }
    if (layer && layer.dataset.sky === sky) return;
    const file = `/images/home/sky-${sky}${window.matchMedia('(min-width: 900px)').matches ? '' : '-m'}.webp`;
    const img = new Image();
    img.onload = () => {
      if (!layer) { layer = document.createElement('div'); layer.className = 'hero-sky'; layer.setAttribute('aria-hidden', 'true'); hero.prepend(layer); }
      layer.dataset.sky = sky;
      // a darker top and bottom keep the white and gold text readable on the light pictures (snow, rain)
      layer.style.backgroundImage = `linear-gradient(180deg, rgba(3, 9, 24, 0.5), rgba(3, 9, 24, 0.12) 45%, rgba(3, 9, 24, 0.12) 65%, rgba(3, 9, 24, 0.45)), url(${file})`;
      requestAnimationFrame(() => layer.classList.add('in'));
    };
    img.src = file;
  }

  // whole degrees with a true minus sign (as the city pages: −5°)
  const deg = value => `${Math.round(value)}°`.replace('-', '−');

  // "15° / 3° · валежи 20 %" for day i of the daily forecast; null without the numbers
  function dayFacts(i) {
    if (!daily || !daily.time || !daily.time[i]) return null;
    const max = (daily.temperature_2m_max || [])[i], min = (daily.temperature_2m_min || [])[i];
    if (typeof max !== 'number' || typeof min !== 'number') return null;
    const rain = (daily.precipitation_probability_max || [])[i];
    const chance = typeof rain === 'number' ? ` · ${pickText(rainChanceText)} ${Math.round(rain)}%` : '';
    return `${pickText(todayRangeText)} ${deg(max)} / ${deg(min)}${chance}`;
  }

  // a clear link to tomorrow's hours at the same place (outside the card: no link inside a link)
  function renderTomorrow(place) {
    let link = document.getElementById('nowTomorrow');
    const day = daily && daily.time ? daily.time[1] : null;
    if (!day) { if (link) link.hidden = true; return; }
    if (!link) {
      link = document.createElement('a');
      link.id = 'nowTomorrow';
      link.className = 'now-tomorrow';
      (hoursBox || card).insertAdjacentElement('afterend', link);
    }
    const params = placeQuery(place);
    params.set('date', day);
    link.href = `${forecastPage}?${params}`;
    const max = (daily.temperature_2m_max || [])[1], min = (daily.temperature_2m_min || [])[1];
    const numbers = typeof max === 'number' && typeof min === 'number' ? `: ${deg(max)} / ${deg(min)}` : '';
    link.replaceChildren(document.createTextNode(`${pickText(tomorrowText)}${numbers}`), element('nt-go', '›'));
    link.hidden = false;
  }

  // wind, humidity, pressure, sunrise and sunset under the temperature (thin line icons)
  const STAT_ICONS = {
    wind: '<path d="M3 8h10a2.5 2.5 0 1 0-2.5-2.5M3 12h14a2.5 2.5 0 1 1-2.5 2.5M3 16h7"/>',
    humidity: '<path d="M12 3c3 4.2 5.5 7 5.5 10.2A5.5 5.5 0 0 1 6.5 13.2C6.5 10 9 7.200 12 3z" fill="currentColor" fill-opacity=".28"/>',
    pressure: '<path d="M4.500 17a8.500 8.500 0 1 1 15 0M12 13l3.500-4"/><circle cx="12" cy="13" r="1"/>',
    sunrise: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M5.500 9.500l1.500 1.500M18.500 9.500L17 11"/><path d="M7 18a5 5 0 0 1 10 0z" fill="currentColor" fill-opacity=".35" stroke="none"/>',
    sunset: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 11V8M9.500 9.500L12 12l2.500-2.500"/><path d="M7 18a5 5 0 0 1 10 0z" fill="currentColor" fill-opacity=".35" stroke="none"/>'
  };
  function stat(kind, text) {
    const node = document.createElement('span');
    node.className = 'ns ns-' + kind;
    node.innerHTML = `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STAT_ICONS[kind]}</svg>`;
    node.appendChild(document.createTextNode(text));
    return node;
  }
  function statsRow() {
    const items = [];
    const num = value => (typeof value === 'number' && isFinite(value) ? value : null);
    // the numbers of the moment; when "current" has none, the ones of this hour
    const at = hourly && hourly.time ? hourly.time.findIndex(t => (t || '').slice(0, 13) === (weather.time || '').slice(0, 13)) : -1;
    const of = name => num(weather[name]) !== null ? num(weather[name]) : (at >= 0 && hourly[name] ? num(hourly[name][at]) : null);
    const wind = of('wind_speed_10m'), humidity = of('relative_humidity_2m'), pressure = of('pressure_msl');
    const unit = { bg: 'м/с', en: 'm/s', de: 'm/s', it: 'm/s', es: 'm/s', fr: 'm/s', ro: 'm/s', nl: 'm/s' };
    if (wind !== null) items.push(stat('wind', `${Math.round(wind)} ${pickText(unit)}`));
    if (humidity !== null) items.push(stat('humidity', `${Math.round(humidity)}%`));
    if (pressure !== null) items.push(stat('pressure', `${Math.round(pressure)} hPa`));
    const clock = text => (typeof text === 'string' && text.length >= 16 ? text.slice(11, 16) : null);
    const rise = daily && daily.sunrise ? clock(daily.sunrise[0]) : null;
    const set = daily && daily.sunset ? clock(daily.sunset[0]) : null;
    if (rise) items.push(stat('sunrise', rise));
    if (set) items.push(stat('sunset', set));
    if (!items.length) return null;
    const row = document.createElement('div');
    row.className = 'now-stats';
    row.append(...items);
    return row;
  }

  // The next 12 hours as a row that scrolls sideways; each hour opens the forecast of its day.
  // At night a clear or partly cloudy sky gets the Moon, not the Sun.
  const hoursBox = document.getElementById('nowHours');
  const HOURS = 12;
  function renderHours(place) {
    if (!hoursBox || !hourly || !hourly.time) return;
    const hourOf = text => (text || '').slice(0, 13);
    const start = hourly.time.findIndex(t => hourOf(t) === hourOf(weather.time));
    if (start < 0) return;
    const rainOf = i => (hourly.precipitation_probability ? hourly.precipitation_probability[i] : null);
    // the chance of rain or snow only when it matters; then every hour gets the line, so the row stays even
    const showRain = hourly.time.slice(start, start + HOURS).some((t, k) => rainOf(start + k) >= 30);
    const items = hourly.time.slice(start, start + HOURS).map((time, k) => {
      const i = start + k;
      // "now" is the same as the big card above (the weather of the moment, not the hour's forecast)
      const code = k === 0 ? weather.weather_code : hourly.weather_code[i];
      const condition = conditions.find(c => c.codes.includes(code)) || conditions[2];
      let key = condition.key;
      if (hourly.is_day && hourly.is_day[i] === 0 && (key === 'sun' || key === 'cloudSun')) key = key === 'sun' ? 'night' : 'cloudNight';
      const link = document.createElement('a');
      link.className = 'now-hour';
      link.href = `${forecastPage}?${placeQuery(place)}&date=${time.slice(0, 10)}`;
      const rain = rainOf(i);
      link.append(
        element('nh-time', k === 0 ? pickText(nowText) : `${Number(time.slice(11, 13))}:00`),
        WeatherIcons.node('', key, pickText(condition.text), 'sm'),
        element('nh-temp', `${Math.round(k === 0 ? weather.temperature_2m : hourly.temperature_2m[i])}°`)
      );
      if (showRain) link.append(element('nh-rain', typeof rain === 'number' && rain >= 30 ? `${Math.round(rain)}%` : ''));
      return link;
    });
    if (items.length < 2) return;
    hoursBox.setAttribute('aria-label', pickText(hoursText));
    hoursBox.replaceChildren(...items);
    hoursBox.hidden = false;
  }

  // The next three days under the card; each opens the hourly forecast of that day
  const daysBox = document.getElementById('nowDays');
  function renderDays(place) {
    if (!daysBox || !daily || !daily.time) return;
    const language = locales[document.documentElement.lang] ? document.documentElement.lang : 'en';
    const whole = value => `${Math.round(value)}°`;
    daysBox.replaceChildren(...daily.time.slice(0, 3).map((date, i) => {
      const condition = conditions.find(c => c.codes.includes(daily.weather_code[i])) || conditions[2];
      const link = document.createElement('a');
      link.className = 'now-day';
      link.href = `${forecastPage}?${placeQuery(place)}&date=${date}`;
      const name = dayNames[i] ? pickText(dayNames[i])
        : new Date(date + 'T12:00:00').toLocaleDateString(locales[language], { weekday: 'short', day: 'numeric' });
      link.append(
        element('nd-name', name),
        WeatherIcons.node('', condition.key, pickText(condition.text), 'md'),
        element('nd-temp', `${whole(daily.temperature_2m_min[i])} / ${whole(daily.temperature_2m_max[i])}`)
      );
      return link;
    }));
    daysBox.hidden = false;
  }

  // A city search right on the home page: picking a place opens its forecast. The owner's design
  // (11 Dec 2026): a dark field with a gold edge, a magnifier, a "my location" button, and on focus
  // (empty field) the popular places and the recently searched ones; typing shows the suggestions
  const searchBox = document.getElementById('homeSearch');
  if (searchBox && CitySearch.attach) {
    const T = {
      search: { en: 'Search a city or resort…', bg: 'Търси град или курорт…', de: 'Stadt oder Skigebiet suchen…', it: 'Cerca città o località…', es: 'Busca ciudad o estación…', fr: 'Chercher une ville, une station…', ro: 'Caută un oraș sau o stațiune…', nl: 'Zoek een stad of resort…' },
      popular: { en: 'Popular places', bg: 'Популярни места', de: 'Beliebte Orte', it: 'Luoghi popolari', es: 'Lugares populares', fr: 'Lieux populaires', ro: 'Locuri populare', nl: 'Populaire plaatsen' },
      recent: { en: 'Recently searched', bg: 'Последно търсени', de: 'Zuletzt gesucht', it: 'Cercati di recente', es: 'Buscados recientemente', fr: 'Recherches récentes', ro: 'Căutate recent', nl: 'Recent gezocht' },
      locate: { en: 'My location', bg: 'Моето местоположение', de: 'Mein Standort', it: 'La mia posizione', es: 'Mi ubicación', fr: 'Ma position', ro: 'Locația mea', nl: 'Mijn locatie' },
      noLocate: { en: 'Location is not available', bg: 'Местоположението не е достъпно', de: 'Standort nicht verfügbar', it: 'Posizione non disponibile', es: 'Ubicación no disponible', fr: 'Position indisponible', ro: 'Locația nu este disponibilă', nl: 'Locatie niet beschikbaar' }
    };
    const POPULAR = [
      { name: { bg: 'София', en: 'Sofia' }, latitude: 42.6977, longitude: 23.3219 },
      { name: { bg: 'Пловдив', en: 'Plovdiv' }, latitude: 42.1354, longitude: 24.7453 },
      { name: { bg: 'Варна', en: 'Varna' }, latitude: 43.2141, longitude: 27.9147 },
      { name: { bg: 'Банско', en: 'Bansko' }, latitude: 41.8383, longitude: 23.4885 }
    ];
    const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    const field = document.createElement('div');
    field.className = 'hs-field';
    field.innerHTML = svg('hs-icon', '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>');
    const input = document.createElement('input');
    input.type = 'search';
    input.id = 'homeCity';
    input.enterKeyHint = 'search';
    const locate = document.createElement('button');
    locate.type = 'button';
    locate.className = 'hs-locate';
    locate.innerHTML = svg('', '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>');
    field.append(input, locate);
    const list = document.createElement('div');
    list.id = 'homeCitySuggestions';
    const panel = document.createElement('div');
    panel.className = 'hs-panel';
    panel.hidden = true;
    const label = () => {
      input.placeholder = pickText(T.search);
      input.setAttribute('aria-label', pickText(T.search));
      list.setAttribute('aria-label', pickText(T.search));
      locate.title = pickText(T.locate);
      locate.setAttribute('aria-label', pickText(T.locate));
    };
    label();
    searchBox.append(field, list, panel);
    const open = place => {
      CitySearch.saveLastPlace(place);
      location.href = `${forecastPage}?${placeQuery(place)}`;
    };
    CitySearch.attach(input, list, { destinations: false, onSelect: open });

    function recent() {
      try {
        const saved = JSON.parse(localStorage.getItem('recentPlaces'));
        return Array.isArray(saved) ? saved.filter(p => p && p.name && isFinite(p.latitude) && isFinite(p.longitude)).slice(0, 3) : [];
      } catch (e) { return []; }
    }
    function renderPanel() {
      const lang = document.documentElement.lang;
      const nodes = [element('hs-title', pickText(T.popular))];
      const chips = document.createElement('div');
      chips.className = 'hs-chips';
      POPULAR.forEach(p => {
        const name = lang === 'bg' ? p.name.bg : p.name.en;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'hs-chip';
        chip.textContent = name;
        chip.addEventListener('click', () => open({ name, country: lang === 'bg' ? 'България' : 'Bulgaria', countryCode: 'BG', latitude: p.latitude, longitude: p.longitude }));
        chips.appendChild(chip);
      });
      nodes.push(chips);
      const last = recent();
      if (last.length) {
        nodes.push(element('hs-title', pickText(T.recent)));
        last.forEach(p => {
          const row = document.createElement('button');
          row.type = 'button';
          row.className = 'hs-recent';
          row.innerHTML = svg('hs-ricon', '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 4.5V9H8M12 8v4.5l3 2"/>');
          row.appendChild(element('hs-rname', p.country ? `${p.name}, ${p.country}` : p.name));
          row.insertAdjacentHTML('beforeend', svg('hs-rgo', '<path d="M17 17L7 7M7 13V7h6"/>'));
          row.addEventListener('click', () => open(p));
          nodes.push(row);
        });
      }
      panel.replaceChildren(...nodes);
    }
    const showPanel = () => {
      if (input.value.trim()) { panel.hidden = true; return; }
      renderPanel();
      panel.hidden = false;
      searchBox.classList.add('hs-open');
    };
    const hidePanel = () => { panel.hidden = true; searchBox.classList.remove('hs-open'); };
    input.addEventListener('focus', showPanel);
    input.addEventListener('input', showPanel);
    input.addEventListener('keydown', event => { if (event.key === 'Escape') hidePanel(); });
    document.addEventListener('pointerdown', event => { if (!searchBox.contains(event.target)) hidePanel(); });
    // my location: the forecast page names the place from the coordinates
    locate.addEventListener('click', () => {
      if (!navigator.geolocation) { locate.title = pickText(T.noLocate); return; }
      locate.classList.add('busy');
      navigator.geolocation.getCurrentPosition(position => {
        const params = new URLSearchParams({ lat: position.coords.latitude.toFixed(4), lon: position.coords.longitude.toFixed(4) });
        location.href = `${forecastPage}?${params}`;
      }, () => {
        locate.classList.remove('busy');
        locate.classList.add('error');
        locate.title = pickText(T.noLocate);
        locate.setAttribute('aria-label', pickText(T.noLocate));
      }, { timeout: 10000, maximumAge: 600000 });
    });
    document.addEventListener('change', event => { if (event.target && event.target.id === 'language') { label(); if (!panel.hidden) renderPanel(); } });
  }

  // NOAA's Kp of the last minutes, asked once per page: js/home-today.js reads the same promise
  function kpNow() {
    // at most 8 s: a slow NOAA must not keep the Kp tile waiting for ever
    const signal = window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;
    window.kpNowList = window.kpNowList || fetch('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json', { signal })
      .then(r => (r.ok ? r.json() : null)).catch(() => null);
    return window.kpNowList;
  }

  async function load() {
    const place = CitySearch.startPlace();
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      '&current=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,pressure_msl,wind_speed_10m&wind_speed_unit=ms' +
      '&hourly=temperature_2m,weather_code,precipitation_probability,is_day,relative_humidity_2m,pressure_msl,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&forecast_days=3&timezone=auto';
    // the Kp of NOAA comes on its own: the weather is shown as soon as it is here, the Kp line joins it later
    kpNow().then(kpResponse => {
      if (!Array.isArray(kpResponse)) return;
      try {
        const last = kpResponse[kpResponse.length - 1];
        if (!last) return;
        kp = Math.round(parseFloat(last.estimated_kp ?? last.kp_index) * 10) / 10;
        if (isNaN(kp)) { kp = null; return; }
        kpTime = last.time_tag ? new Date(last.time_tag.replace(/Z?$/, 'Z')) : null;
      } catch (e) { kp = null; return; }
      render();
    });
    try {
      // the same forecast as the other pages: the median of three models (/js/forecast-core.js)
      const data = await (window.ForecastCore ? ForecastCore.load(url) : fetch(url).then(response => response.json()));
      if (!data || !data.current) throw new Error('no current weather in the answer');
      weather = data.current;
      daily = data.daily || null;
      hourly = data.hourly || null;
      render();
    } catch (err) {
      // no forecast: a short line with "try again" instead of an empty card that waits for ever
      console.error('Error loading current weather:', err);
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'now-retry';
      retry.textContent = pickText(retryText);
      const hoursRoom = document.getElementById('nowHours');
      if (hoursRoom) hoursRoom.classList.add('wx-off');
      retry.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); card.hidden = true; card.replaceChildren(); if (hoursRoom) hoursRoom.classList.remove('wx-off'); load(); });
      card.replaceChildren(element('now-error', pickText(errorText)), retry);
      card.hidden = false;
    }
  }

  // Favorite places (shared with the other pages) as links to their forecast
  const favoritesBox = document.createElement('div');
  favoritesBox.className = 'home-favorites';
  favoritesBox.hidden = true;
  card.insertAdjacentElement('afterend', favoritesBox);

  function renderFavorites() {
    const favorites = CitySearch.favoritePlaces();
    favoritesBox.hidden = favorites.length === 0;
    if (!favorites.length) return;
    const title = document.createElement('div');
    title.className = 'home-favorites-title';
    title.textContent = `★ ${CitySearch.favoriteTitle()}`;
    const links = favorites.map(place => {
      const params = new URLSearchParams({ city: place.name, lat: Number(place.latitude).toFixed(4), lon: Number(place.longitude).toFixed(4) });
      if (place.countryCode) params.set('cc', place.countryCode);
      const link = document.createElement('a');
      link.className = 'recent-place favorite-place';
      link.href = `/weather/?${params}`;
      link.textContent = place.name;
      if (place.country) link.title = `${place.name}, ${place.country}`;
      return link;
    });
    const list = document.createElement('div');
    list.className = 'home-favorites-list';
    list.append(...links);
    favoritesBox.replaceChildren(title, list);
    loadFavoriteTemperatures(favorites, links);
  }

  // the temperature now next to each favorite place, one request for all
  async function loadFavoriteTemperatures(favorites, links) {
    const shown = favorites.slice(0, links.length);
    if (!shown.length) return;
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + shown.map(p => Number(p.latitude).toFixed(3)).join(',') +
      '&longitude=' + shown.map(p => Number(p.longitude).toFixed(3)).join(',') + '&current=temperature_2m&timezone=auto';
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      const data = await response.json();
      const results = Array.isArray(data) ? data : [data];
      links.forEach((link, i) => {
        const current = results[i] && results[i].current;
        if (current && !link.querySelector('.fav-temp')) {
          const badge = document.createElement('span');
          badge.className = 'fav-temp';
          badge.textContent = ` ${Math.round(current.temperature_2m)}°`;
          link.appendChild(badge);
        }
      });
    } catch (err) { /* the links work without temperatures */ }
  }

  // The temperature now beside the ski resorts (links with data-lat/data-lon in a [data-temp-now] list):
  // one request for all, the median of the same three models as the card and the resort pages
  async function loadPlaceTemperatures() {
    const links = [...document.querySelectorAll('[data-temp-now] a[data-lat][data-lon]')];
    if (!links.length) return;
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + links.map(a => a.dataset.lat).join(',') +
      '&longitude=' + links.map(a => a.dataset.lon).join(',') + '&current=temperature_2m&timezone=auto';
    const core = window.ForecastCore;
    try {
      const response = await fetch(core ? url + '&models=' + core.MODELS.join(',') : url);
      if (!response.ok) return;
      const data = await response.json();
      const results = Array.isArray(data) ? data : [data];
      links.forEach((link, i) => {
        const result = results[i] && (core ? core.collapse(results[i]) : results[i]);
        const value = result && result.current && result.current.temperature_2m;
        if (typeof value !== 'number' || link.querySelector('.fav-temp')) return;
        link.appendChild(element('fav-temp', ` ${Math.round(value)}°`));
      });
    } catch (err) { /* the links work without temperatures */ }
  }

  const languageSelect = document.getElementById('language');
  if (languageSelect) {
    languageSelect.addEventListener('change', render);
    languageSelect.addEventListener('change', renderFavorites);
  }
  window.addEventListener('storage', event => {
    if (event.key === 'weatherMapsFavorites') renderFavorites();
  });

  // "Weather in Bulgarian cities": for a place in another country, its main
  // places and holidays instead (the Bulgarian links stay in the HTML for
  // search engines and for Bulgaria)
  const citiesSection = document.querySelector('.home-cities');
  const countryTexts = {
    title: { en: 'Weather in {country}', bg: 'Времето {in} {country}', de: 'Wetter in {country}', it: 'Meteo in {country}', es: 'El tiempo en {country}', fr: 'Météo : {country}', ro: 'Vremea în {country}', nl: 'Weer in {country}' },
    holidays: { en: 'Public holidays in {country}', bg: 'Официални празници {in} {country}', de: 'Feiertage in {country}', it: 'Festività in {country}', es: 'Festivos en {country}', fr: 'Jours fériés : {country}', ro: 'Sărbători legale în {country}', nl: 'Feestdagen in {country}' }
  };

  function countryText(texts, country) {
    // Bulgarian "във" before В/Ф: "във Франция"
    const preposition = /^[ВФвф]/.test(country) ? 'във' : 'в';
    return pickText(texts).replace('{in}', preposition).replace('{country}', country);
  }

  async function renderCountryCities() {
    if (!citiesSection) return;
    const countryCode = (CitySearch.startPlace().countryCode || 'BG').toUpperCase();
    if (countryCode === 'BG') return;
    const country = CitySearch.countryName(countryCode);
    const places = await CitySearch.popularPlaces(countryCode);

    const title = citiesSection.querySelector('h2');
    title.removeAttribute('data-nav');
    title.textContent = countryText(countryTexts.title, country);

    const list = citiesSection.querySelector('.city-links');
    list.hidden = places.length === 0;
    list.replaceChildren(...places.map(place => {
      const params = new URLSearchParams({ city: place.name, lat: place.latitude.toFixed(4), lon: place.longitude.toFixed(4), cc: countryCode });
      const link = document.createElement('a');
      link.className = 'recent-place';
      link.href = `/weather/?${params}`;
      link.textContent = place.name;
      return link;
    }));

    const holidays = citiesSection.querySelector('[data-nav="holidaysBg"], .home-holidays-link');
    if (holidays) {
      holidays.removeAttribute('data-nav');
      holidays.classList.add('home-holidays-link');
      holidays.href = document.documentElement.lang === 'bg' ? '/praznici/darzhavi/' : '/holliday_calendar/';
      holidays.textContent = countryText(countryTexts.holidays, country);
    }
  }

  if (languageSelect) languageSelect.addEventListener('change', renderCountryCities);

  load();
  loadPlaceTemperatures();
  renderFavorites();
  renderCountryCities();
})();
