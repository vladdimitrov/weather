// Weather page extras: a "now" block with the current weather, the form that folds into
// one line once a forecast is shown, a loading skeleton, the details switch of the day
// cards, the weather condition text under the icons, and a page title in the site language.
// weather-fixed.js calls UiExtras.skeleton() / UiExtras.condition() and fires the
// "forecast:loaded" event ({ lat, lon }) when the daily forecast has been drawn.
(function () {
  const pick = texts => (window.pickText ? window.pickText(texts) : texts[document.documentElement.lang] || texts.en);

  // WMO weather codes, grouped (same groups as the home page card)
  const conditions = [
    { codes: [0], key: 'sun', text: { en: 'Clear', bg: 'Ясно', de: 'Klar', it: 'Sereno', es: 'Despejado', fr: 'Dégagé', nl: 'Helder' } },
    { codes: [1, 2], key: 'cloudSun', text: { en: 'Partly cloudy', bg: 'Променлива облачност', de: 'Teilweise bewölkt', it: 'Parzialmente nuvoloso', es: 'Parcialmente nublado', fr: 'Partiellement nuageux', nl: 'Half bewolkt' } },
    { codes: [3], key: 'cloud', text: { en: 'Cloudy', bg: 'Облачно', de: 'Bewölkt', it: 'Nuvoloso', es: 'Nublado', fr: 'Nuageux', nl: 'Bewolkt' } },
    { codes: [45, 48], key: 'fog', text: { en: 'Fog', bg: 'Мъгла', de: 'Nebel', it: 'Nebbia', es: 'Niebla', fr: 'Brouillard', nl: 'Mist' } },
    { codes: [51, 53, 55, 56, 57], key: 'drizzle', text: { en: 'Drizzle', bg: 'Ръмеж', de: 'Nieselregen', it: 'Pioviggine', es: 'Llovizna', fr: 'Bruine', nl: 'Motregen' } },
    { codes: [61, 63, 65, 66, 67, 80, 81, 82], key: 'rain', text: { en: 'Rain', bg: 'Дъжд', de: 'Regen', it: 'Pioggia', es: 'Lluvia', fr: 'Pluie', nl: 'Regen' } },
    { codes: [71, 73, 75, 77, 85, 86], key: 'snow', text: { en: 'Snow', bg: 'Сняг', de: 'Schnee', it: 'Neve', es: 'Nieve', fr: 'Neige', nl: 'Sneeuw' } },
    { codes: [95, 96, 99], key: 'thunder', text: { en: 'Thunderstorm', bg: 'Гръмотевична буря', de: 'Gewitter', it: 'Temporale', es: 'Tormenta', fr: 'Orage', nl: 'Onweer' } }
  ];
  const conditionOf = code => conditions.find(c => c.codes.includes(code)) || null;

  const T = {
    now: { en: 'Now in {place}', bg: 'Сега {in} {place}', de: 'Jetzt in {place}', it: 'Adesso a {place}', es: 'Ahora en {place}', fr: 'Maintenant à {place}', nl: 'Nu in {place}' },
    model: { en: 'From forecast models, not measured on site', bg: 'По прогнозни модели, не е измерено на място', de: 'Aus Vorhersagemodellen, nicht vor Ort gemessen', it: 'Da modelli di previsione, non misurato sul posto', es: 'Según modelos de predicción, no medido en el lugar', fr: 'D’après des modèles de prévision, non mesuré sur place', nl: 'Uit weermodellen, niet ter plaatse gemeten' },
    // {w}: the official warnings, {r}: the mountain rescue service
    mountain: {
      en: 'This is a forecast from models. In the mountains the weather changes fast, and the wind and visibility can be much worse. Before you set out, check the {w} and the {r}.',
      bg: 'Това е прогноза от модели. В планината времето се сменя бързо, а вятърът и видимостта може да са много по-лоши. Преди тръгване проверете {w} и информацията на {r}.',
      de: 'Das ist eine Vorhersage aus Modellen. In den Bergen ändert sich das Wetter schnell, Wind und Sicht können viel schlechter sein. Vor dem Aufbruch prüfen: {w} und {r}.',
      it: 'Questa è una previsione da modelli. In montagna il tempo cambia in fretta e vento e visibilità possono essere molto peggiori. Prima di partire controlla: {w} e {r}.',
      es: 'Es una predicción de modelos. En la montaña el tiempo cambia rápido y el viento y la visibilidad pueden ser mucho peores. Antes de salir, consulta: {w} y {r}.',
      fr: 'Il s’agit d’une prévision de modèles. En montagne, le temps change vite ; le vent et la visibilité peuvent être bien pires. Avant de partir, consultez : {w} et {r}.',
      nl: 'Dit is een verwachting uit modellen. In de bergen verandert het weer snel; wind en zicht kunnen veel slechter zijn. Controleer voor vertrek: {w} en {r}.'
    },
    nimh: { en: 'warnings of NIMH', bg: 'предупрежденията на НИМХ', de: 'Warnungen des NIMH', it: 'avvisi del NIMH', es: 'avisos del NIMH', fr: 'alertes du NIMH', nl: 'waarschuwingen van NIMH' },
    rescue: { en: 'Mountain Rescue Service', bg: 'Планинската спасителна служба', de: 'Bergrettungsdienst', it: 'Soccorso alpino bulgaro', es: 'Servicio de Rescate de Montaña', fr: 'Secours en montagne bulgare', nl: 'Bulgaarse bergreddingsdienst' },
    feels: { en: 'feels like', bg: 'усеща се като', de: 'gefühlt', it: 'percepita', es: 'sensación', fr: 'ressenti', nl: 'voelt als' },
    wind: { en: 'Wind', bg: 'Вятър', de: 'Wind', it: 'Vento', es: 'Viento', fr: 'Vent', nl: 'Wind' },
    humidity: { en: 'Humidity', bg: 'Влажност', de: 'Luftfeuchte', it: 'Umidità', es: 'Humedad', fr: 'Humidité', nl: 'Luchtvochtigheid' },
    search: { en: 'Search a city, village or resort', bg: 'Търси град, село или курорт', de: 'Ort oder Skigebiet suchen', it: 'Cerca città, paese o località', es: 'Busca ciudad, pueblo o estación', fr: 'Chercher une ville, un village, une station', nl: 'Zoek een stad, dorp of resort' },
    more: { en: 'More details', bg: 'Повече подробности', de: 'Mehr Details', it: 'Più dettagli', es: 'Más detalles', fr: 'Plus de détails', nl: 'Meer details' },
    pressure: { en: 'Pressure', bg: 'Налягане', de: 'Luftdruck', it: 'Pressione', es: 'Presión', fr: 'Pression', nl: 'Luchtdruk' },
    sunrise: { en: 'Sunrise', bg: 'Изгрев', de: 'Sonnenaufgang', it: 'Alba', es: 'Amanecer', fr: 'Lever du soleil', nl: 'Zonsopkomst' },
    sunset: { en: 'Sunset', bg: 'Залез', de: 'Sonnenuntergang', it: 'Tramonto', es: 'Atardecer', fr: 'Coucher du soleil', nl: 'Zonsondergang' },
    share: { en: 'Share', bg: 'Сподели', de: 'Teilen', it: 'Condividi', es: 'Compartir', fr: 'Partager', nl: 'Delen' },
    copied: { en: 'Link copied', bg: 'Линкът е копиран', de: 'Link kopiert', it: 'Link copiato', es: 'Enlace copiado', fr: 'Lien copié', nl: 'Link gekopieerd' },
    radar: { en: 'Rain now on the radar', bg: 'Валежи сега на радара', de: 'Niederschlag jetzt auf dem Radar', it: 'Pioggia ora sul radar', es: 'Lluvia ahora en el radar', fr: 'Pluie en direct sur le radar', nl: 'Neerslag nu op de radar' },
    less: { en: 'Fewer details', bg: 'По-малко подробности', de: 'Weniger Details', it: 'Meno dettagli', es: 'Menos detalles', fr: 'Moins de détails', nl: 'Minder details' }
  };
  const dayWord = n => (n === 1
    ? { en: 'day', bg: 'ден', de: 'Tag', it: 'giorno', es: 'día', fr: 'jour', nl: 'dag' }
    : { en: 'days', bg: 'дни', de: 'Tage', it: 'giorni', es: 'días', fr: 'jours', nl: 'dagen' });
  const TITLE = {
    en: 'Weather forecast by day and hour', bg: 'Прогноза за времето по дни и часове', de: 'Wettervorhersage nach Tagen und Stunden',
    it: 'Previsioni del tempo per giorno e ora', es: 'Pronóstico del tiempo por días y horas',
    fr: 'Prévisions météo par jour et par heure', nl: 'Weerbericht per dag en per uur'
  };

  // Thin line icons for the small labels (10 Dec 2026, owner: no emoji next to the line weather icons);
  // stroke in the colour of the text
  const UI_ICONS = {
    wind: 'M3 8h10a3 3 0 1 0-3-3M3 12.5h15a3 3 0 1 1-3 3M3 17h8',
    drop: 'M12 3.5c3 4 6 7.2 6 10.5a6 6 0 0 1-12 0c0-3.3 3-6.5 6-10.5z',
    pressure: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 12l4-4M12 6v1.5M6 12h1.5M16.5 12H18',
    sunrise: 'M3 19h18M7 19a5 5 0 0 1 10 0M12 4v7M9 7l3-3 3 3',
    sunset: 'M3 19h18M7 19a5 5 0 0 1 10 0M12 4v7M9 8l3 3 3-3',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    chart: 'M5 20V11M10.5 20V5M16 20v-6M3 20h18',
    print: 'M7 9V3h10v6M7 17H4v-8h16v8h-3M7 13h10v8H7z'
  };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'ui-icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', UI_ICONS[name] || '');
    svg.appendChild(path);
    return svg;
  }
  // an icon and a text in one span
  function labelled(className, name, text, title) {
    const node = document.createElement('span');
    node.className = className;
    if (title) node.title = title;
    node.append(icon(name), document.createTextNode(text));
    return node;
  }

  const el = id => document.getElementById(id);
  const span = (className, text) => {
    const node = document.createElement('span');
    node.className = className;
    node.textContent = text;
    return node;
  };

  let current = null; // last current-weather data

  function placeName() {
    const selected = el('selected-city');
    const text = selected ? selected.textContent.trim() : '';
    const fromSelected = text.includes(':') ? text.split(':').slice(1).join(':').trim() : '';
    const city = el('city');
    return fromSelected || (city && city.value.trim()) || '';
  }

  // ---- the "now" block ----
  function nowBlock() {
    let block = el('nowBlock');
    if (!block) {
      block = document.createElement('div');
      block.id = 'nowBlock';
      block.className = 'now-card now-block';
      block.hidden = true;
      const anchor = document.querySelector('.info-display');
      (anchor || el('dayCards')).insertAdjacentElement(anchor ? 'afterend' : 'beforebegin', block);
    }
    return block;
  }

  function renderNow() {
    const block = nowBlock();
    const info = document.querySelector('.info-display');
    if (info) info.classList.toggle('has-now', !!current);
    if (!current) { block.hidden = true; return; }
    const condition = conditionOf(current.weather_code) || conditions[2];
    const place = placeName();
    const gust = typeof current.wind_gusts_10m === 'number' ? `, ${window.ForecastExtras ? ForecastExtras.gustLabel() : 'gusts'} ${Math.round(current.wind_gusts_10m)} km/h` : '';
    const meta = document.createElement('span');
    meta.className = 'now-meta';
    meta.append(
      labelled('nm', 'wind', `${pick(T.wind)} ${Math.round(current.wind_speed_10m)} km/h${gust}`),
      labelled('nm', 'drop', `${pick(T.humidity)} ${Math.round(current.relative_humidity_2m)}%`)
    );
    // pressure, sunrise and sunset (10 Dec 2026, owner): only the values that came, never a made-up one
    const sun = document.createElement('span');
    sun.className = 'now-meta now-sun';
    if (typeof current.pressure_msl === 'number') sun.append(labelled('nm', 'pressure', `${Math.round(current.pressure_msl)} hPa`, pick(T.pressure)));
    const clock = value => (typeof value === 'string' && /T\d\d:\d\d/.test(value) ? value.slice(11, 16) : '');
    if (clock(current.sunrise)) sun.append(labelled('nm', 'sunrise', clock(current.sunrise), pick(T.sunrise)));
    if (clock(current.sunset)) sun.append(labelled('nm', 'sunset', clock(current.sunset), pick(T.sunset)));
    const nodes = [];
    if (place) nodes.push(span('now-place', pick(T.now)
      // the same prepositions as .github/scripts/bg-in.js: "във Варна", "на Рилските езера"
      .replace('{in}', /^(Алеко(,|$)|Рилските езера|връх |хижа |заслон |Шилигарника|Платото|Чалин валог|Църна могила|Ситняково|Маркуджик|Мартинови бараки|Лалето|Конярника|Ястребец|Картала)|връх$|поляна$/i.test(place) ? 'на' : /^[ВФвф]/.test(place) ? 'във' : 'в').replace('{place}', place.replace(/^(Връх|Хижа|Заслон) /, word => word.toLowerCase()))));
    // the button under the name marks the shown place as a favorite (24 Dec 2026: the old link is in the folded form)
    if (place && window.CitySearch && CitySearch.favoriteStar) {
      const at = { lat: shown.lat, lon: shown.lon };
      const box = span('now-fav', '');
      box.appendChild(CitySearch.favoriteStar(() => {
        const start = CitySearch.startPlace();
        const same = start && Math.abs(start.latitude - at.lat) < 0.01 && Math.abs(start.longitude - at.lon) < 0.01;
        return same ? start : { name: place, latitude: at.lat, longitude: at.lon };
      }, true));
      nodes.push(box);
    }
    // The "now" values come from the forecast model, not from a measurement: a shower the models
    // missed is only on the radar (Windy, /maps/?layer=radar). The weather icon itself is the link
    // to it (owner's choice, 30 Nov 2026: one block less to read); no 📡 mark on it since 9 Dec 2026 (owner)
    const MAPS = { bg: '/maps/', en: '/en/maps/', de: '/de/maps/', it: '/it/maps/', es: '/es/maps/', fr: '/fr/cartes/', nl: '/nl/weerkaarten/' };
    const radar = document.createElement('a');
    radar.className = 'now-radar-icon';
    radar.href = `${MAPS[document.documentElement.lang] || '/maps/'}?layer=radar`;
    radar.title = pick(T.radar);
    radar.setAttribute('aria-label', `${pick(condition.text)}. ${pick(T.radar)}`);
    radar.appendChild(window.WeatherIcons ? WeatherIcons.node('now-icon', condition.key, pick(condition.text)) : span('now-icon', ''));
    nodes.push(
      radar,
      span('now-temp', `${Math.round(current.temperature_2m)}°`),
      span('now-desc', `${pick(condition.text)} · ${pick(T.feels)} ${Math.round(current.apparent_temperature)}°`),
      meta
    );
    if (sun.children.length) nodes.push(sun);
    nodes.push(span('now-model', pick(T.model)));
    block.replaceChildren(...nodes);
    block.hidden = false;
  }

  // Peaks, huts and the Rila Lakes (kind or mountain in js/site-places.json): a clear note under "now", because
  // people decide by this number whether to go up (owner, 23 Dec 2026)
  let mountainPlaces = null;
  async function renderMountain(lat, lon) {
    let note = el('mountainNote');
    if (note) note.hidden = true;
    if (!mountainPlaces) {
      mountainPlaces = fetch('/js/site-places.json').then(r => (r.ok ? r.json() : [])).catch(() => { mountainPlaces = null; return []; });
    }
    const places = await mountainPlaces;
    if (shown.lat !== lat || shown.lon !== lon) return;   // another place was chosen meanwhile
    const near = place => Math.abs(place.latitude - lat) < 0.002 && Math.abs(place.longitude - lon) < 0.002;
    if (!places.some(place => (place.kind || place.mountain) && near(place))) return;
    note = note || document.createElement('p');
    note.id = 'mountainNote';
    note.className = 'mountain-note';
    note.setAttribute('role', 'note');
    const link = (text, href) => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = text;
      if (/^https/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    };
    const links = {
      '{w}': link(pick(T.nimh), document.documentElement.lang === 'bg' ? '/vremeto/preduprezhdeniya/' : 'https://weather.bg/'),
      '{r}': link(pick(T.rescue), 'https://www.pss-bg.bg/')
    };
    note.replaceChildren(...pick(T.mountain).split(/(\{[wr]\})/).map(part => links[part] || document.createTextNode(part)));
    nowBlock().insertAdjacentElement('afterend', note);
    note.hidden = false;
  }

  // Opened for one day (?date=..., from the day card of a city page): "now" and today's chart arrive after the page has
  // scrolled to the hours of that day and push them down, so it goes back to them, once, unless the visitor has moved
  let moved = false;
  ['wheel', 'touchmove', 'keydown'].forEach(type => addEventListener(type, () => { moved = true; }, { once: true, passive: true }));
  function backToOpenDay() {
    const block = el('hourlyTableBlock');
    if (moved || !window.dayFromUrlShown || !block || !block.offsetHeight) return;
    moved = true;
    block.scrollIntoView({ block: 'start' });
  }

  // The European air quality index of the next days, for the choice "Въздух" of the chart
  async function loadAir(lat, lon) {
    if (!window.HourChart) return;
    HourChart.setAir(null);
    let hourly = false;
    try {
      const response = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=european_aqi,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,ragweed_pollen,olive_pollen&forecast_days=5&timezone=auto`);
      if (response.ok) hourly = (await response.json()).hourly || false;
    } catch (err) { /* the chart says that there is no forecast of the air */ }
    if (shown.lat === lat && shown.lon === lon) HourChart.setAir(hourly, { lat, lon });
  }

  const shown = {};
  async function loadNow(lat, lon) {
    Object.assign(shown, { lat: Number(lat), lon: Number(lon) });
    renderMountain(shown.lat, shown.lon);
    loadAir(shown.lat, shown.lon);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,relative_humidity_2m,pressure_msl' +
      // the hours are for today's chart under this block; most of them are asked for the median of "now" anyway
      '&hourly=temperature_2m,precipitation,precipitation_probability,cloudcover,cloud_cover_low,sunshine_duration,wind_speed_10m,wind_gusts_10m' +
      '&daily=sunrise,sunset&forecast_days=2&timezone=auto';
    let hours = null;
    try {
      // the same median of three models as the day cards and the home page
      const data = window.ForecastCore ? await ForecastCore.load(url) : await (await fetch(url)).json();
      current = data.current || null;
      hours = data.hourly || null;
      // today's sunrise and sunset of the place (local time of the place, timezone=auto)
      if (current && data.daily) {
        current.sunrise = (data.daily.sunrise || [])[0];
        current.sunset = (data.daily.sunset || [])[0];
      }
    } catch (err) {
      // the block stays hidden; the day cards still work
      console.error('Error loading current weather:', err);
      current = null;
    }
    if (shown.lat !== Number(lat) || shown.lon !== Number(lon)) return; // another place was chosen meanwhile
    renderNow();
    if (window.HourChart) HourChart.today(current && hours ? HourChart.hours(hours, current.time) : null, el('mountainNote') || nowBlock());
    backToOpenDay();
  }

  // ---- the form that folds into one line ----
  function form() { return document.querySelector('.weather-form'); }

  function renderSummary() {
    const f = form();
    if (!f) return;
    // the line is in the HTML of the page already (the form starts folded)
    let bar = f.querySelector('.form-summary');
    if (!bar) {
      bar = document.createElement('button');
      bar.type = 'button';
      bar.className = 'form-summary';
      f.insertBefore(bar, f.firstChild);
    }
    if (!bar.dataset.ready) {
      bar.dataset.ready = '1';
      // a click opens only the search field (with the suggestions, the recent places and
      // "use my location"), not the whole old form; picking a place loads it and folds again
      bar.addEventListener('click', () => {
        const city = el('city');
        f.dataset.before = city ? city.value : '';
        if (city) { city.value = ''; city.placeholder = pick(T.search); }
        f.classList.remove('collapsed');
        f.classList.add('searching');
        if (city) city.focus();
      });
      const city = el('city');
      if (city) {
        // Enter with a typed name and no list open: load it, as the old button did
        city.addEventListener('keydown', event => {
          if (!f.classList.contains('searching')) return;
          const list = el('citySuggestions');
          const listOpen = list && list.style.display === 'block' && list.children.length;
          if (event.key === 'Enter' && !listOpen && city.value.trim()) {
            event.preventDefault();
            ['latitude', 'longitude'].forEach(id => { if (el(id)) el(id).value = ''; });
            const load = el('loadData');
            if (load) load.click();
          } else if (event.key === 'Escape' && !listOpen) {
            cancelSearch();
          }
        });
      }
      // a tap outside the open search, with nothing chosen, folds it back
      document.addEventListener('pointerdown', event => {
        if (f.classList.contains('searching') && !f.contains(event.target)) cancelSearch();
      });
    }
    // looks like a search box (owner, 10 Dec 2026: people did not find "Смени локацията"):
    // a magnifier and the hint in the place of the text; the place itself is in the "now" block
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', 'fs-icon');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>';
    const place = placeName();
    bar.setAttribute('aria-label', place ? `${pick(T.search)} (${place})` : pick(T.search));
    bar.replaceChildren(icon, span('fs-text', pick(T.search)));
  }

  function cancelSearch() {
    const f = form();
    if (!f || !f.classList.contains('searching')) return;
    const city = el('city');
    if (city && !city.value.trim()) city.value = f.dataset.before || '';
    const list = el('citySuggestions');
    if (list) list.style.display = 'none';
    f.classList.remove('searching');
    f.classList.add('collapsed');
  }

  function collapseForm() {
    const f = form();
    if (!f) return;
    renderSummary();
    f.classList.remove('searching');
    f.classList.add('collapsed');
  }

  // ---- loading skeleton ----
  function skeleton(count) {
    const box = el('dayCards');
    if (!box) return;
    const n = Math.max(1, Math.min(isNaN(count) ? 3 : count, 6));
    box.innerHTML = Array.from({ length: n }, () => '<div class="day-skel" aria-hidden="true"><i></i><i></i><i class="big"></i><i></i><i></i></div>').join('');
    box.setAttribute('aria-busy', 'true');
    const block = el('nowBlock');
    if (block) block.hidden = true;
  }

  // ---- details switch for the day cards ----
  const DETAILS_KEY = 'dayCardsDetails';
  function detailsOpen() {
    try {
      const saved = localStorage.getItem(DETAILS_KEY);
      if (saved === 'open') return true;
      if (saved === 'closed') return false;
    } catch (e) { /* storage blocked */ }
    return window.innerWidth >= 700;
  }

  function applyDetails() {
    const box = el('dayCards');
    const button = el('dayDetailsToggle');
    if (!box || !button) return;
    const open = detailsOpen();
    box.classList.toggle('compact', !open);
    button.textContent = open ? `▴ ${pick(T.less)}` : `▾ ${pick(T.more)}`;
    button.setAttribute('aria-expanded', String(open));
  }

  function ensureToggle() {
    const box = el('dayCards');
    if (!box || el('dayDetailsToggle')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'dayDetailsToggle';
    button.className = 'day-details-toggle';
    button.addEventListener('click', () => {
      try { localStorage.setItem(DETAILS_KEY, detailsOpen() ? 'closed' : 'open'); } catch (e) { /* storage blocked */ }
      applyDetails();
    });
    box.insertAdjacentElement('beforebegin', button);
    applyDetails();
  }


  // ---- share: the place, the temperature now and the address with the place ----
  async function sharePage(button, onCopied) {
    const url = location.href;
    const place = document.querySelector('#nowBlock .now-place');
    const temp = document.querySelector('#nowBlock .now-temp');
    const now = place && temp ? `${place.textContent}: ${temp.textContent}` : '';
    // on a computer: the menu with the social networks (js/share-menu.js); phones have their own share sheet
    if (!navigator.share || matchMedia('(hover: hover) and (pointer: fine)').matches) {
      try {
        if (!window.ShareMenu) await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = '/js/share-menu.js?v=1';
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
        ShareMenu.open(button, { title: document.title, text: now ? `${document.title}\n${now}` : '', url });
        return;
      } catch (e) { /* the menu did not load: copy the address as before */ }
    } else {
      // the address inside the text, as in js/share.js: an app that keeps only one field still gets both
      try { await navigator.share({ title: document.title, text: `${now || document.title}\n${url}` }); } catch (e) { /* cancelled */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      onCopied();
    } catch (e) {
      window.prompt('', url);
    }
  }

  // The round button in the top bar, beside the menu, as on the home page (29 Dec 2026, owner: "no sharing on this
  // page?"): the one in the row of the periods is far down on a phone
  function headerShare() {
    const header = document.querySelector('.nav-header');
    if (!header) return;
    let button = header.querySelector('.nav-share .share-btn');
    if (!button) {
      const box = document.createElement('div');
      box.className = 'nav-share';
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'share-btn';
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.7l6.8-4M8.6 13.3l6.8 4"/></svg>';
      button.addEventListener('click', () => sharePage(button, () => {
        button.classList.add('copied');
        button.title = pick(T.copied);
        setTimeout(() => { button.classList.remove('copied'); headerShare(); }, 2000);
      }));
      box.appendChild(button);
      header.insertBefore(box, header.querySelector('.nav-menu-toggle'));
    }
    button.title = pick(T.share);
    button.setAttribute('aria-label', pick(T.share));
  }

  // ---- quick choice of 3 / 7 / 14 days and a share button ----
  const QUICK_DAYS = [3, 7, 14];
  function currentDays() { return parseInt((el('days') || {}).value, 10) || 3; }

  function renderQuick() {
    const row = el('quickDays');
    if (!row) return;
    const now = currentDays();
    row.querySelectorAll('button[data-days]').forEach(button => {
      const n = +button.dataset.days;
      button.textContent = `${n} ${pick(dayWord(n))}`;
      button.setAttribute('aria-pressed', String(n === now));
    });
    const share = row.querySelector('.qd-share');
    if (share && !share.dataset.busy) share.replaceChildren(icon('link'), document.createTextNode(pick(T.share)));
  }

  function ensureQuick() {
    const box = el('dayCards');
    if (!box || el('quickDays')) { renderQuick(); return; }
    const row = document.createElement('div');
    row.id = 'quickDays';
    row.className = 'quick-days';
    QUICK_DAYS.forEach(n => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.days = n;
      button.addEventListener('click', () => {
        const input = el('days');
        const load = el('loadData');
        if (!input || !load || currentDays() === n) return;
        input.value = n;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        load.click();
      });
      row.appendChild(button);
    });
    const share = document.createElement('button');
    share.type = 'button';
    share.className = 'qd-share';
    share.addEventListener('click', () => sharePage(share, () => {
      share.dataset.busy = '1';
      share.textContent = `✓ ${pick(T.copied)}`;
      setTimeout(() => { delete share.dataset.busy; renderQuick(); }, 2000);
    }));
    row.appendChild(share);
    const toggle = el('dayDetailsToggle');
    (toggle || box).insertAdjacentElement('beforebegin', row);
    renderQuick();
  }

  // ---- how the forecast is made: the line under the day cards ----
  function renderNote() {
    const box = el('dayCards');
    if (!box || !window.ForecastCore) return;
    let line = el('forecastNote');
    if (!line) {
      line = document.createElement('p');
      line.id = 'forecastNote';
      line.className = 'forecast-note';
      box.insertAdjacentElement('afterend', line);
    }
    line.textContent = ForecastCore.note();
    line.hidden = !line.textContent;
  }

  // ---- page title in the site language ----
  function setTitle() {
    const lang = document.documentElement.lang;
    document.title = `${TITLE[lang] || TITLE.bg} | Weather Pulse`;
  }

  document.addEventListener('forecast:loaded', event => {
    const detail = event.detail || {};
    const box = el('dayCards');
    if (box) { box.removeAttribute('aria-busy'); box.style.setProperty('--n', box.children.length); }
    ensureToggle();
    ensureQuick();
    renderNote();
    collapseForm();
    loadNow(detail.lat, detail.lon);
  });

  document.addEventListener('change', event => {
    if (!event.target || event.target.id !== 'language') return;
    setTimeout(() => {
      setTitle();
      renderNow();
      if (form() && form().classList.contains('collapsed')) renderSummary();
      applyDetails();
      renderQuick();
      headerShare();
      renderNote();
    }, 0);
  });

  document.addEventListener('DOMContentLoaded', () => {
    setTitle();
    headerShare();
    // the form starts folded (weather/index.html): its line works before the forecast arrives
    renderSummary();
  });

  // Bar under the temperature: where this day sits between the coldest and the warmest of the period
  function rangeBar(daily, i) {
    const lows = daily.temperature_2m_min, highs = daily.temperature_2m_max;
    const lo = Math.min(...lows), hi = Math.max(...highs);
    if (!(hi > lo)) return "";
    const left = ((lows[i] - lo) / (hi - lo)) * 100;
    const width = Math.max(((highs[i] - lows[i]) / (hi - lo)) * 100, 6);
    return `<span class="dc-range" aria-hidden="true"><i style="left:${left.toFixed(1)}%;width:${Math.min(width, 100 - left).toFixed(1)}%"></i></span>`;
  }

  window.UiExtras = {
    skeleton,
    icon,
    rangeBar,
    // visible condition text for a day card, from the WMO weather code; for clear/cloudy codes (0-3) from
    // the sky key of the icon (WeatherIcons.skyKey), so the text and the icon always agree
    condition(code, sky) {
      const bySky = sky && code <= 3 ? conditions.find(c => c.key === sky) : null;
      const condition = bySky || conditionOf(code);
      // fog already has its own badge on the card
      return condition && condition.key !== 'fog' ? `<span class="dc-cond">${pick(condition.text)}</span>` : '';
    }
  };
})();
