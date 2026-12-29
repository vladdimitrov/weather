// City pages (/vremeto/<city>/): current weather and a 7-day forecast for the
// coordinates in #cityForecast. Hub page (/vremeto/): current temperature on
// every .city-tile in #cityList, in one request. Data: Open-Meteo.
(function () {
  const API = 'https://api.open-meteo.com/v1/forecast';

  // WMO weather codes, grouped (as in /js/home-weather.js)
  const conditions = [
    { codes: [0], key: 'sun', icon: '☀️', text: { en: 'Clear', bg: 'Ясно', de: 'Klar', it: 'Sereno', es: 'Despejado', fr: 'Dégagé', ro: 'Senin', nl: 'Helder' } },
    { codes: [1, 2], key: 'cloudSun', icon: '⛅', text: { en: 'Partly cloudy', bg: 'Променлива облачност', de: 'Wechselnd bewölkt', it: 'Poco nuvoloso', es: 'Parcialmente nublado', fr: 'Partiellement nuageux', ro: 'Parțial noros', nl: 'Half bewolkt' } },
    { codes: [3], key: 'cloud', icon: '☁️', text: { en: 'Cloudy', bg: 'Облачно', de: 'Bewölkt', it: 'Nuvoloso', es: 'Nublado', fr: 'Nuageux', ro: 'Noros', nl: 'Bewolkt' } },
    { codes: [45, 48], key: 'fog', icon: '🌫️', text: { en: 'Fog', bg: 'Мъгла', de: 'Nebel', it: 'Nebbia', es: 'Niebla', fr: 'Brouillard', ro: 'Ceață', nl: 'Mist' } },
    { codes: [51, 53, 55, 56, 57], key: 'drizzle', icon: '🌦️', text: { en: 'Drizzle', bg: 'Ръмеж', de: 'Nieselregen', it: 'Pioviggine', es: 'Llovizna', fr: 'Bruine', ro: 'Burniță', nl: 'Motregen' } },
    { codes: [61, 63, 65, 66, 67, 80, 81, 82], key: 'rain', icon: '🌧️', text: { en: 'Rain', bg: 'Дъжд', de: 'Regen', it: 'Pioggia', es: 'Lluvia', fr: 'Pluie', ro: 'Ploaie', nl: 'Regen' } },
    { codes: [71, 73, 75, 77, 85, 86], key: 'snow', icon: '❄️', text: { en: 'Snow', bg: 'Сняг', de: 'Schnee', it: 'Neve', es: 'Nieve', fr: 'Neige', ro: 'Ninsoare', nl: 'Sneeuw' } },
    { codes: [95, 96, 99], key: 'thunder', icon: '⛈️', text: { en: 'Thunderstorm', bg: 'Гръмотевична буря', de: 'Gewitter', it: 'Temporale', es: 'Tormenta', fr: 'Orage', ro: 'Furtună', nl: 'Onweer' } }
  ];
  const condition = code => conditions.find(c => c.codes.includes(code)) || conditions[2];
  // Codes 1-3 come from the total cloud cover, which thin high cloud fills while the sun is out:
  // with enough sunshine (WeatherIcons.skyFromSun) the sky is 'sun' or 'cloudSun' instead
  const sunnyCondition = (code, sunSeconds, periodSeconds, lowCloud) => {
    const sky = [1, 2, 3].includes(code) && WeatherIcons.skyFromSun ? WeatherIcons.skyFromSun(sunSeconds, periodSeconds, lowCloud) : null;
    if (sky === 'sun') return conditions[0];
    if (sky === 'cloudSun' && code === 3) return conditions[1];
    return condition(code);
  };
  // the sunshine of the hour the "now" falls in (hourly values are the sum of the hour before them)
  // and its low cloud, under which that sunshine does not count
  const sunNow = () => {
    const hourly = forecast.hourly, now = forecast.current;
    if (!hourly || !hourly.sunshine_duration || !now || !now.time || now.is_day === 0) return {};
    const index = hourly.time.findIndex(time => time >= now.time);
    return index >= 0 ? { seconds: hourly.sunshine_duration[index], low: (hourly.cloud_cover_low || [])[index] } : {};
  };

  const T = {
    en: { stale: 'Could not refresh: the forecast shown is from the date above.', now: 'Now', feels: 'feels like', wind: 'Wind', humidity: 'Humidity', days: '7-day forecast', hourly: 'Hourly forecast →', today: 'Today', tomorrow: 'Tomorrow', rain: 'chance of rain', error: 'The forecast could not be loaded. Please try again later.', locale: 'en-GB' },
    bg: { stale: 'Не успяхме да обновим прогнозата: показана е тази от датата по-горе.', now: 'Сега', feels: 'усеща се като', wind: 'Вятър', humidity: 'Влажност', days: 'Прогноза за 7 дни', hourly: 'По часове →', today: 'Днес', tomorrow: 'Утре', rain: 'вероятност за валеж', error: 'Прогнозата не може да се зареди. Опитайте отново по-късно.', locale: 'bg-BG' },
    de: { stale: 'Aktualisierung fehlgeschlagen: angezeigt wird die Vorhersage vom obigen Datum.', now: 'Jetzt', feels: 'gefühlt', wind: 'Wind', humidity: 'Luftfeuchte', days: '7-Tage-Vorhersage', hourly: 'Stündlich →', today: 'Heute', tomorrow: 'Morgen', rain: 'Regenwahrscheinlichkeit', error: 'Die Vorhersage konnte nicht geladen werden. Bitte versuchen Sie es später erneut.', locale: 'de-DE' },
    it: { stale: 'Aggiornamento non riuscito: le previsioni sono quelle della data indicata sopra.', now: 'Ora', feels: 'percepita', wind: 'Vento', humidity: 'Umidità', days: 'Previsioni a 7 giorni', hourly: 'Ora per ora →', today: 'Oggi', tomorrow: 'Domani', rain: 'probabilità di pioggia', error: 'Non è stato possibile caricare le previsioni. Riprova più tardi.', locale: 'it-IT' },
    es: { stale: 'No se pudo actualizar: se muestra la previsión de la fecha indicada arriba.', now: 'Ahora', feels: 'sensación', wind: 'Viento', humidity: 'Humedad', days: 'Previsión a 7 días', hourly: 'Por horas →', today: 'Hoy', tomorrow: 'Mañana', rain: 'probabilidad de lluvia', error: 'No se pudo cargar la previsión. Inténtalo de nuevo más tarde.', locale: 'es-ES' },
    fr: { stale: 'Mise à jour impossible : les prévisions affichées sont celles de la date ci-dessus.', now: 'Maintenant', feels: 'ressenti', wind: 'Vent', humidity: 'Humidité', days: 'Prévisions à 7 jours', hourly: 'Heure par heure →', today: 'Aujourd’hui', tomorrow: 'Demain', rain: 'probabilité de pluie', error: 'Impossible de charger les prévisions. Réessayez plus tard.', locale: 'fr-FR' },
    ro: { stale: 'Actualizarea a eșuat: prognoza afișată este cea de la data de mai sus.', now: 'Acum', feels: 'se simte ca', wind: 'Vânt', humidity: 'Umiditate', days: 'Prognoza pe 7 zile', hourly: 'Pe ore →', today: 'Azi', tomorrow: 'Mâine', rain: 'probabilitate de ploaie', error: 'Prognoza nu a putut fi încărcată. Încercați din nou mai târziu.', locale: 'ro-RO' },
    nl: { stale: 'Bijwerken mislukt: de verwachting is die van de datum hierboven.', now: 'Nu', feels: 'voelt als', wind: 'Wind', humidity: 'Luchtvochtigheid', days: '7-daagse verwachting', hourly: 'Per uur →', today: 'Vandaag', tomorrow: 'Morgen', rain: 'kans op regen', error: 'De verwachting kon niet worden geladen. Probeer het later opnieuw.', locale: 'nl-NL' }
  };
  const t = () => T[document.documentElement.lang] || T.en;
  // Romanian pages exist for the resorts only: the forecast page is the English one
  const weatherPage = () => (document.documentElement.lang === 'ro' ? '/en' : '');
  // Gusts and warnings: our own (gusts of the strongest model) and the official ones of NIMH
  // (/data/warnings-bg.json, written by .github/scripts/build-warnings.js, Bulgarian cities only)
  const STRONG = 60; // km/h: gusts that break branches; 90 and more: very strong
  const WIND = {
    en: { gusts: 'gusts', official: 'Warning of NIMH', levels: { yellow: 'yellow', orange: 'orange', red: 'red' }, code: 'code' },
    bg: { gusts: 'пориви', official: 'Предупреждение на НИМХ', levels: { yellow: 'жълт', orange: 'оранжев', red: 'червен' }, code: 'код' },
    de: { gusts: 'Böen', official: 'Warnung des NIMH', levels: { yellow: 'gelb', orange: 'orange', red: 'rot' }, code: 'Stufe' },
    it: { gusts: 'raffiche', official: 'Allerta del NIMH', levels: { yellow: 'gialla', orange: 'arancione', red: 'rossa' }, code: 'allerta' },
    es: { gusts: 'rachas', official: 'Aviso del NIMH', levels: { yellow: 'amarillo', orange: 'naranja', red: 'rojo' }, code: 'aviso' },
    fr: { gusts: 'rafales', official: 'Vigilance du NIMH', levels: { yellow: 'jaune', orange: 'orange', red: 'rouge' }, code: 'vigilance' },
    ro: { gusts: 'rafale', official: 'Avertizare NIMH', levels: { yellow: 'galben', orange: 'portocaliu', red: 'roșu' }, code: 'cod' },
    nl: { gusts: 'windstoten', official: 'Waarschuwing van het NIMH', levels: { yellow: 'geel', orange: 'oranje', red: 'rood' }, code: 'code' }
  };
  const wind = () => WIND[document.documentElement.lang] || WIND.en;
  // The official warnings of Greece (ΕΜΥ / HNMS, /data/warnings-gr.json) for the area of a Greek place
  // (data-warn-gr, its name in data-warn-gr-name): the feed has no Bulgarian text, so the kind is named
  // here; and the line shown when the official warnings have not been refreshed for hours (the file's
  // "checked" older than STALE_HOURS): we do not know, so we do not show "no warnings"
  const STALE_HOURS = 24; // as in .github/scripts/warnings-head.js (the workflow runs only ~3 times a day)
  const OFFICIAL = {
    en: { gr: 'Warning of HNMS (Greece)', for: 'for', stale: (who, when) => `No current data on the official warnings of ${who} (last update ${when}). Check the official source.`, nimh: 'NIMH', hnms: 'HNMS',
      kinds: { wind: 'wind', rain: 'rain', thunderstorm: 'thunderstorms', 'snow-ice': 'snow and ice', 'low-temperature': 'cold', 'high-temperature': 'heat', fog: 'fog', 'forest-fire': 'forest fire danger', coastalevent: 'coastal event', 'rain-flood': 'flooding', flooding: 'flooding' } },
    bg: { gr: 'Предупреждение на ΕΜΥ (Гърция)', for: 'за', stale: (who, when) => `Няма актуални данни за официалните предупреждения на ${who} (последно обновяване ${when}). Проверете в официалния източник.`, nimh: 'НИМХ', hnms: 'ΕΜΥ',
      kinds: { wind: 'вятър', rain: 'валежи', thunderstorm: 'гръмотевични бури', 'snow-ice': 'сняг и поледица', 'low-temperature': 'студ', 'high-temperature': 'жега', fog: 'мъгла', 'forest-fire': 'опасност от пожари', coastalevent: 'вълнение по брега', 'rain-flood': 'наводнения', flooding: 'наводнения' } },
    de: { gr: 'Warnung des HNMS (Griechenland)', for: 'für', stale: (who, when) => `Keine aktuellen Daten zu den amtlichen Warnungen des ${who} (zuletzt ${when}). Bitte die offizielle Quelle prüfen.`, nimh: 'NIMH', hnms: 'HNMS',
      kinds: { wind: 'Wind', rain: 'Regen', thunderstorm: 'Gewitter', 'snow-ice': 'Schnee und Glätte', 'low-temperature': 'Kälte', 'high-temperature': 'Hitze', fog: 'Nebel', 'forest-fire': 'Waldbrandgefahr', coastalevent: 'Küstenereignis', 'rain-flood': 'Hochwasser', flooding: 'Hochwasser' } },
    it: { gr: 'Allerta dell\'HNMS (Grecia)', for: 'per', stale: (who, when) => `Nessun dato aggiornato sulle allerte ufficiali del ${who} (ultimo aggiornamento ${when}). Consultate la fonte ufficiale.`, nimh: 'NIMH', hnms: 'HNMS',
      kinds: { wind: 'vento', rain: 'pioggia', thunderstorm: 'temporali', 'snow-ice': 'neve e ghiaccio', 'low-temperature': 'freddo', 'high-temperature': 'caldo', fog: 'nebbia', 'forest-fire': 'pericolo di incendi', coastalevent: 'mareggiate', 'rain-flood': 'alluvioni', flooding: 'alluvioni' } },
    es: { gr: 'Aviso del HNMS (Grecia)', for: 'para', stale: (who, when) => `No hay datos actuales sobre los avisos oficiales del ${who} (última actualización ${when}). Consulte la fuente oficial.`, nimh: 'NIMH', hnms: 'HNMS',
      kinds: { wind: 'viento', rain: 'lluvia', thunderstorm: 'tormentas', 'snow-ice': 'nieve y hielo', 'low-temperature': 'frío', 'high-temperature': 'calor', fog: 'niebla', 'forest-fire': 'peligro de incendios', coastalevent: 'fenómenos costeros', 'rain-flood': 'inundaciones', flooding: 'inundaciones' } },
    fr: { gr: 'Vigilance du HNMS (Grèce)', for: 'pour', stale: (who, when) => `Pas de données à jour sur les vigilances officielles du ${who} (dernière mise à jour ${when}). Consultez la source officielle.`, nimh: 'NIMH', hnms: 'HNMS',
      kinds: { wind: 'vent', rain: 'pluie', thunderstorm: 'orages', 'snow-ice': 'neige et verglas', 'low-temperature': 'froid', 'high-temperature': 'chaleur', fog: 'brouillard', 'forest-fire': 'risque d’incendie', coastalevent: 'phénomènes côtiers', 'rain-flood': 'inondations', flooding: 'inondations' } },
    ro: { gr: 'Avertizare HNMS (Grecia)', for: 'pentru', stale: (who, when) => `Nu există date actuale despre avertizările oficiale ${who} (ultima actualizare ${when}). Verificați sursa oficială.`, nimh: 'NIMH', hnms: 'HNMS',
      kinds: { wind: 'vânt', rain: 'ploaie', thunderstorm: 'furtuni', 'snow-ice': 'zăpadă și polei', 'low-temperature': 'ger', 'high-temperature': 'caniculă', fog: 'ceață', 'forest-fire': 'pericol de incendii', coastalevent: 'fenomene costiere', 'rain-flood': 'inundații', flooding: 'inundații' } },
    nl: { gr: 'Waarschuwing van het HNMS (Griekenland)', for: 'voor', stale: (who, when) => `Geen actuele gegevens over de officiële waarschuwingen van het ${who} (laatst bijgewerkt ${when}). Raadpleeg de officiële bron.`, nimh: 'NIMH', hnms: 'HNMS',
      kinds: { wind: 'wind', rain: 'regen', thunderstorm: 'onweer', 'snow-ice': 'sneeuw en ijzel', 'low-temperature': 'kou', 'high-temperature': 'hitte', fog: 'mist', 'forest-fire': 'bosbrandgevaar', coastalevent: 'kustverschijnselen', 'rain-flood': 'overstromingen', flooding: 'overstromingen' } }
  };
  const officialText = () => OFFICIAL[document.documentElement.lang] || OFFICIAL.en;
  // "checked" of a warnings file older than STALE_HOURS (a file without it: the old format, taken as fresh)
  const staleWarnings = data => !!(data && data.checked && Date.now() - Date.parse(data.checked) > STALE_HOURS * 3600e3);
  // neutral boxes (inline: theme.css is cached by version): no data, and our own warnings
  const NEUTRAL = { stale: 'background:#cfd8dc;font-weight:500', ours: 'background:#eceff1;font-weight:500;border-left:4px solid #90a4ae' };
  // NIMH issues a warning per day ("Леден ден!" today, "Студено!" tomorrow, same level and kind): the
  // warnings of the same level and kinds that follow each other become one line with both texts and
  // the whole period (owner, 30 Nov 2026: they looked like duplicates)
  function mergeWarnings(list) {
    const kinds = w => (w.types || [w.type]).slice().sort().join(',');
    const out = [];
    list.slice().sort((a, b) => Date.parse(a.onset) - Date.parse(b.onset)).forEach(w => {
      const last = out.find(g => g.level === w.level && g.kinds === kinds(w) && Date.parse(g.expires) >= Date.parse(w.onset));
      if (!last) { out.push({ ...w, kinds: kinds(w), events: [w.event] }); return; }
      if (Date.parse(w.expires) > Date.parse(last.expires)) last.expires = w.expires;
      if (!last.events.some(e => JSON.stringify(e) === JSON.stringify(w.event))) last.events.push(w.event);
    });
    return out;
  }
  // "днес и утре" for warnings of whole days (00:00 – 00:00), else "пн, 06:00 – вт, 00:00"
  const AND = { en: 'and', bg: 'и', de: 'und', it: 'e', es: 'y', fr: 'et', ro: 'și', nl: 'en' };
  function warningPeriod(onset, expires) {
    const lang = document.documentElement.lang;
    const words = T[lang] || T.en;
    const from = new Date(onset), to = new Date(expires);
    const midnight = d => d.getHours() === 0 && d.getMinutes() === 0;
    const time = d => d.toLocaleString(words.locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    if (!midnight(from) || !midnight(to) || to - from > 7 * 86400e3) return `${time(from)} – ${time(to)}`;
    const key = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const days = [];
    for (let d = new Date(from); d < to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      days.push(key(d) === key(today) ? words.today.toLowerCase() : key(d) === key(tomorrow) ? words.tomorrow.toLowerCase()
        : d.toLocaleDateString(words.locale, { weekday: 'short', day: 'numeric', month: 'numeric' }));
    }
    return days.length === 2 ? `${days[0]} ${AND[lang] || AND.en} ${days[1]}` : days.length > 2 ? `${days[0]} – ${days[days.length - 1]}` : days[0];
  }
  window.WeatherWarnings = { staleWarnings, STALE_HOURS, NEUTRAL, mergeWarnings, warningPeriod };
  // Our own warnings from the daily forecast of today and tomorrow (gusts: the strongest model,
  // the rest: the median of the models). Each rule is left out when NIMH has an official warning
  // of one of its kinds for the province. The levels are ours (wind: always, the models see the gusts of
  // the place); they are not official, so they are never shown in the colours of the official codes
  // (owner's decision, 30 Nov 2026): a neutral box with the label "ours" (HAZARDS.ours), class city-alert-ours. Used above the forecast of the city pages, on
  // /vremeto/preduprezhdeniya/ (window.WeatherHazards) and by .github/scripts/build-forecast.js.
  const HAZARDS = {
    rules: [
      { type: 'wind', key: 'wind_gusts_10m_max', limits: [60, 90], official: [] },  // always ours too: the official wind warning (province, one level) does not replace the gusts of the place
      { type: 'rain', key: 'precipitation_sum', limits: [25, 50], official: ['rain', 'rain-flood', 'flooding', 'thunderstorm'] },
      { type: 'snow', key: 'snowfall_sum', limits: [10, 25], official: ['snow-ice', 'snow'] },
      { type: 'cold', key: 'temperature_2m_min', limits: [-12, -18], below: true, official: ['low-temperature'] },
      { type: 'heat', key: 'temperature_2m_max', limits: [35, 38], official: ['high-temperature'] }
    ],
    text: {
      en: { when: ['today', 'tomorrow'], wind: (v, w, o) => `${o ? 'Very strong' : 'Strong'} wind gusts ${w}: up to ${v} km/h`, rain: (v, w, o) => `${o ? 'Very heavy' : 'Heavy'} rain ${w}: about ${v} mm`, snow: (v, w, o) => `${o ? 'Very heavy' : 'Heavy'} snowfall ${w}: about ${v} cm of new snow`, cold: (v, w, o) => `${o ? 'Severe' : 'Strong'} frost ${w}: down to ${v}`, heat: (v, w, o) => `${o ? 'Extreme' : 'Strong'} heat ${w}: up to ${v}` },
      bg: { when: ['днес', 'утре'], wind: (v, w, o) => `${o ? 'Много силни' : 'Силни'} пориви на вятъра ${w}: до ${v} км/ч`, rain: (v, w, o) => `${o ? 'Много обилен' : 'Обилен'} валеж ${w}: около ${v} л/м²`, snow: (v, w, o) => `${o ? 'Много обилен' : 'Обилен'} снеговалеж ${w}: около ${v} см нов сняг`, cold: (v, w, o) => `${o ? 'Много силен' : 'Силен'} студ ${w}: до ${v}`, heat: (v, w, o) => `${o ? 'Силна жега' : 'Жега'} ${w}: до ${v}` },
      de: { when: ['heute', 'morgen'], wind: (v, w, o) => `${o ? 'Sehr starke' : 'Starke'} Windböen ${w}: bis ${v} km/h`, rain: (v, w, o) => `${o ? 'Sehr starker' : 'Starker'} Regen ${w}: etwa ${v} mm`, snow: (v, w, o) => `${o ? 'Sehr starker' : 'Starker'} Schneefall ${w}: etwa ${v} cm Neuschnee`, cold: (v, w, o) => `${o ? 'Sehr strenger' : 'Strenger'} Frost ${w}: bis ${v}`, heat: (v, w, o) => `${o ? 'Extreme' : 'Starke'} Hitze ${w}: bis ${v}` },
      it: { when: ['oggi', 'domani'], wind: (v, w, o) => `Raffiche di vento ${o ? 'molto forti' : 'forti'} ${w}: fino a ${v} km/h`, rain: (v, w, o) => `Pioggia ${o ? 'molto intensa' : 'intensa'} ${w}: circa ${v} mm`, snow: (v, w, o) => `Nevicata ${o ? 'molto abbondante' : 'abbondante'} ${w}: circa ${v} cm di neve fresca`, cold: (v, w, o) => `Gelo ${o ? 'molto intenso' : 'intenso'} ${w}: fino a ${v}`, heat: (v, w, o) => `Caldo ${o ? 'estremo' : 'intenso'} ${w}: fino a ${v}` },
      es: { when: ['hoy', 'mañana'], wind: (v, w, o) => `Rachas de viento ${o ? 'muy fuertes' : 'fuertes'} ${w}: hasta ${v} km/h`, rain: (v, w, o) => `Lluvia ${o ? 'muy intensa' : 'intensa'} ${w}: unos ${v} mm`, snow: (v, w, o) => `Nevada ${o ? 'muy abundante' : 'abundante'} ${w}: unos ${v} cm de nieve nueva`, cold: (v, w, o) => `Helada ${o ? 'muy fuerte' : 'fuerte'} ${w}: hasta ${v}`, heat: (v, w, o) => `Calor ${o ? 'extremo' : 'intenso'} ${w}: hasta ${v}` },
      fr: { when: ['aujourd’hui', 'demain'], wind: (v, w, o) => `Rafales de vent ${o ? 'très fortes' : 'fortes'} ${w} : jusqu’à ${v} km/h`, rain: (v, w, o) => `Pluie ${o ? 'très forte' : 'forte'} ${w} : environ ${v} mm`, snow: (v, w, o) => `Chutes de neige ${o ? 'très abondantes' : 'abondantes'} ${w} : environ ${v} cm de neige fraîche`, cold: (v, w, o) => `Gel ${o ? 'très fort' : 'fort'} ${w} : jusqu’à ${v}`, heat: (v, w, o) => `Chaleur ${o ? 'extrême' : 'forte'} ${w} : jusqu’à ${v}` },
      ro: { when: ['azi', 'mâine'], wind: (v, w, o) => `Rafale de vânt ${o ? 'foarte puternice' : 'puternice'} ${w}: până la ${v} km/h`, rain: (v, w, o) => `Ploaie ${o ? 'foarte abundentă' : 'abundentă'} ${w}: aproximativ ${v} mm`, snow: (v, w, o) => `Ninsoare ${o ? 'foarte abundentă' : 'abundentă'} ${w}: aproximativ ${v} cm de zăpadă proaspătă`, cold: (v, w, o) => `Ger ${o ? 'foarte puternic' : 'puternic'} ${w}: până la ${v}`, heat: (v, w, o) => `Caniculă ${o ? 'extremă' : 'puternică'} ${w}: până la ${v}` },
      nl: { when: ['vandaag', 'morgen'], wind: (v, w, o) => `${o ? 'Zeer zware' : 'Zware'} windstoten ${w}: tot ${v} km/u`, rain: (v, w, o) => `${o ? 'Zeer zware' : 'Zware'} regen ${w}: ongeveer ${v} mm`, snow: (v, w, o) => `${o ? 'Zeer zware' : 'Zware'} sneeuwval ${w}: ongeveer ${v} cm verse sneeuw`, cold: (v, w, o) => `${o ? 'Zeer strenge' : 'Strenge'} vorst ${w}: tot ${v}`, heat: (v, w, o) => `${o ? 'Extreme' : 'Grote'} hitte ${w}: tot ${v}` }
    },
    // the label in front of our warnings on the city pages (not in the table of the warnings page: own column)
    ours: { en: 'From the forecast (not an official warning)', bg: 'По прогнозата (не е официално предупреждение)', de: 'Laut Vorhersage (keine amtliche Warnung)', it: 'Secondo le previsioni (non è un\'allerta ufficiale)', es: 'Según la previsión (no es un aviso oficial)', fr: 'D’après les prévisions (pas une vigilance officielle)', ro: 'Conform prognozei (nu este o avertizare oficială)', nl: 'Volgens de verwachting (geen officiële waarschuwing)' },
    // daily: Open-Meteo "daily"; official: the official warnings of the place ([{ type }]).
    // Gives [{ type, level: 'yellow' | 'orange', day: 0 | 1, text }], the worse day of each rule.
    list(daily, lang, official) {
      const text = this.text[lang] || this.text.en;
      const kinds = new Set((official || []).flatMap(w => w.types || [w.type]));
      const out = [];
      this.rules.forEach(rule => {
        if (rule.official.some(kind => kinds.has(kind))) return;
        const values = (daily && daily[rule.key]) || [];
        const sign = rule.below ? -1 : 1;
        let best = null;
        [0, 1].forEach(day => {
          const value = values[day];
          if (typeof value !== 'number' || sign * value < sign * rule.limits[0]) return;
          if (!best || sign * value > sign * best.value) best = { day, value };
        });
        if (!best) return;
        const orange = sign * best.value >= sign * rule.limits[1];
        const r = Math.round(best.value);
        const shown = rule.type === 'cold' || rule.type === 'heat' ? `${r < 0 ? '−' : ''}${Math.abs(r)}°` : r;
        out.push({ type: rule.type, level: orange ? 'orange' : 'yellow', day: best.day, text: text[rule.type](shown, text.when[best.day], orange) });
      });
      return out;
    }
  };
  window.WeatherHazards = HAZARDS;
  // How sure the forecast of each day is, from how far apart the models are (data.spread of
  // js/forecast-core.js: the lowest and the highest of ECMWF, ICON and GFS for each day):
  //   high    highs and lows within 2.5° of each other, and the models agree on rain or dry
  //   medium  up to 5° apart, or one model gives 2 mm or more where another gives (almost) nothing
  //   low     more than 5° apart, or one model gives 5 mm or more where another gives nothing
  // Shown as a line on the uncertain days and as one sentence under the days; also used by
  // .github/scripts/build-forecast.js for the forecast written into the HTML.
  const CONFIDENCE = {
    day(spread, i) {
      const daily = spread && spread.daily;
      if (!daily || !daily.temperature_2m_max) return null;
      const gap = key => (daily[key] && typeof daily[key].max[i] === 'number' ? daily[key].max[i] - daily[key].min[i] : 0);
      const temp = Math.max(gap('temperature_2m_max'), gap('temperature_2m_min'));
      const rain = daily.precipitation_sum || { min: [], max: [] };
      const wetMax = rain.max[i] || 0, wetMin = rain.min[i] || 0;
      // Thresholds from the usual gap between the three models over Bulgaria: 1–3° for the first days and
      // 3–5° later in the week are normal and say nothing, so only a larger gap is marked
      const split = wetMax >= 5 && wetMin < 0.5;
      const level = temp > 6 || (wetMax >= 10 && wetMin < 0.5) ? 2 : temp > 4 || split ? 1 : 0;
      return { level, temp: Math.round(temp), split };
    },
    text: {
      en: { models: 'models', levels: ['', 'less certain', 'uncertain'], tip: 'How far apart the ECMWF, ICON and GFS models are for this day',
        all: 'The ECMWF, ICON and GFS models agree on all these days, so the forecast is fairly certain.',
        until: (day, why) => `The models agree up to ${day}; after that the forecast is less certain (${why}).`,
        early: (day, why) => `The models already disagree for ${day} (${why}), so check the forecast again later.`,
        temp: d => `up to ${d}° apart in temperature`, rain: 'one model gives rain, another a dry day', and: ' and ' },
      bg: { models: 'моделите', levels: ['', 'по-несигурно', 'несигурно'], tip: 'Колко се различават моделите ECMWF, ICON и GFS за този ден',
        all: 'Моделите ECMWF, ICON и GFS са единодушни за всички тези дни, така че прогнозата е сравнително сигурна.',
        until: (day, why) => `Моделите са единодушни до ${day}, след това прогнозата е по-несигурна (${why}).`,
        early: (day, why) => `Моделите се разминават още за ${day} (${why}), затова проверете прогнозата отново по-късно.`,
        temp: d => `разлика до ${d}° в температурата`, rain: 'един модел дава валеж, друг – сухо време', and: ' и ' },
      de: { models: 'Modelle', levels: ['', 'weniger sicher', 'unsicher'], tip: 'Wie weit die Modelle ECMWF, ICON und GFS für diesen Tag auseinanderliegen',
        all: 'Die Modelle ECMWF, ICON und GFS stimmen an allen diesen Tagen überein, die Vorhersage ist recht sicher.',
        until: (day, why) => `Die Modelle stimmen bis ${day} überein, danach ist die Vorhersage unsicherer (${why}).`,
        early: (day, why) => `Die Modelle gehen schon für ${day} auseinander (${why}), schauen Sie später noch einmal nach.`,
        temp: d => `bis zu ${d}° Unterschied bei der Temperatur`, rain: 'ein Modell zeigt Regen, ein anderes einen trockenen Tag', and: ' und ' },
      it: { models: 'modelli', levels: ['', 'meno certo', 'incerto'], tip: 'Quanto differiscono i modelli ECMWF, ICON e GFS per questo giorno',
        all: 'I modelli ECMWF, ICON e GFS concordano su tutti questi giorni, la previsione è abbastanza affidabile.',
        until: (day, why) => `I modelli concordano fino a ${day}, poi la previsione è meno certa (${why}).`,
        early: (day, why) => `I modelli divergono già per ${day} (${why}): ricontrolla la previsione più tardi.`,
        temp: d => `fino a ${d}° di differenza nella temperatura`, rain: 'un modello prevede pioggia, un altro tempo asciutto', and: ' e ' },
      es: { models: 'modelos', levels: ['', 'menos segura', 'incierta'], tip: 'Cuánto difieren los modelos ECMWF, ICON y GFS para este día',
        all: 'Los modelos ECMWF, ICON y GFS coinciden en todos estos días, así que la previsión es bastante fiable.',
        until: (day, why) => `Los modelos coinciden hasta ${/^(hoy|mañana)$/.test(day) ? day : `el ${day}`}; después la previsión es menos segura (${why}).`,
        early: (day, why) => `Los modelos ya difieren para ${/^(hoy|mañana)$/.test(day) ? day : `el ${day}`} (${why}), conviene volver a consultar más tarde.`,
        temp: d => `hasta ${d}° de diferencia en la temperatura`, rain: 'un modelo da lluvia y otro un día seco', and: ' y ' },
      fr: { models: 'modèles', levels: ['', 'moins sûre', 'incertaine'], tip: 'L’écart entre les modèles ECMWF, ICON et GFS pour ce jour',
        all: 'Les modèles ECMWF, ICON et GFS concordent pour tous ces jours : la prévision est assez sûre.',
        until: (day, why) => `Les modèles concordent jusqu’à ${day} ; ensuite, la prévision est moins sûre (${why}).`,
        early: (day, why) => `Les modèles divergent déjà pour ${day} (${why}) : revenez consulter la prévision plus tard.`,
        temp: d => `jusqu’à ${d}° d’écart de température`, rain: 'un modèle prévoit de la pluie, un autre une journée sèche', and: ' et ' },
      ro: { models: 'modele', levels: ['', 'mai puțin sigură', 'nesigură'], tip: 'Diferența dintre modelele ECMWF, ICON și GFS pentru această zi',
        all: 'Modelele ECMWF, ICON și GFS sunt de acord pentru toate aceste zile, deci prognoza este destul de sigură.',
        until: (day, why) => `Modelele sunt de acord până ${day}; după aceea prognoza este mai puțin sigură (${why}).`,
        early: (day, why) => `Modelele diferă deja pentru ${day} (${why}); mai verificați prognoza mai târziu.`,
        temp: d => `diferențe de până la ${d}° la temperatură`, rain: 'un model prevede ploaie, altul o zi uscată', and: ' și ' },
      nl: { models: 'modellen', levels: ['', 'minder zeker', 'onzeker'], tip: 'Hoe ver de modellen ECMWF, ICON en GFS voor deze dag uiteenlopen',
        all: 'De modellen ECMWF, ICON en GFS zijn het voor al deze dagen eens, dus de verwachting is vrij zeker.',
        until: (day, why) => `De modellen zijn het eens tot en met ${day}; daarna is de verwachting minder zeker (${why}).`,
        early: (day, why) => `De modellen lopen al uiteen voor ${day} (${why}), kijk later nog eens naar de verwachting.`,
        temp: d => `tot ${d}° verschil in temperatuur`, rain: 'het ene model geeft regen, het andere een droge dag', and: ' en ' }
    },
    // What the models give for day i, for the uncertain days: "−16…−9° / −6…−2°" (the lowest and the
    // highest of the three models for the night and for the day), and "0–8 mm" when they disagree on rain
    range(spread, i) {
      const daily = spread && spread.daily;
      if (!daily || !daily.temperature_2m_max) return '';
      const span = key => {
        const s = daily[key];
        if (!s || typeof s.min[i] !== 'number') return '';
        const a = Math.round(s.min[i]), b = Math.round(s.max[i]);
        return a === b ? `${a}°` : `${a}…${b}°`;
      };
      const parts = [[span('temperature_2m_min'), span('temperature_2m_max')].filter(Boolean).join(' / ')];
      const rain = daily.precipitation_sum;
      if (rain && (rain.max[i] || 0) >= 5 && (rain.min[i] || 0) < 0.5) parts.push(`0–${Math.round(rain.max[i])} mm`);
      return parts.filter(Boolean).join(', ');
    },
    // One sentence for the days shown (indexes into daily), or '' without the data of the models.
    // name(i): the name of day i ("четвъртък, 19 ноември")
    summary(spread, shown, lang, name) {
      const text = this.text[lang] || this.text.en;
      const days = shown.map(i => ({ i, c: this.day(spread, i) }));
      if (!days.length || days.some(d => !d.c)) return '';
      const first = days.findIndex(d => d.c.level > 0);
      if (first < 0) return text.all;
      const rest = days.slice(first);
      const temp = Math.max(...rest.map(d => d.c.temp));
      const why = [temp > 4 ? text.temp(temp) : '', rest.some(d => d.c.split) ? text.rain : ''].filter(Boolean).join(text.and) || text.temp(temp);
      return first >= 2 ? text.until(name(days[first - 1].i), why) : text.early(name(days[first].i), why);
    }
  };
  // Air quality: the European Air Quality Index (european_aqi) of the Open-Meteo air quality API
  // (forecast of CAMS, Copernicus; a model, not a measurement), with PM2.5 and PM10 in µg/m³.
  // Levels of the index: 0-20 good, 20-40 fair, 40-60 moderate, 60-80 poor, 80-100 very poor,
  // over 100 extremely poor. A line under "now" on the city pages; the same levels and words on
  // /vremeto/kachestvo-na-vazduha/ (window.WeatherAir, js/region-weather.js).
  const AIR = {
    url: 'https://air-quality-api.open-meteo.com/v1/air-quality',
    colors: ['#81c784', '#c5e1a5', '#ffd54f', '#ff9800', '#e53935', '#8e24aa'],
    level: aqi => (typeof aqi !== 'number' ? null : aqi < 20 ? 0 : aqi < 40 ? 1 : aqi < 60 ? 2 : aqi < 80 ? 3 : aqi < 100 ? 4 : 5),
    text: {
      en: { label: 'Air quality', levels: ['good', 'fair', 'moderate', 'poor', 'very poor', 'extremely poor'], index: 'index', worst: 'worst in the next 48 hours', more: 'Air quality in Bulgaria →' },
      bg: { label: 'Качество на въздуха', levels: ['добро', 'задоволително', 'умерено', 'лошо', 'много лошо', 'изключително лошо'], index: 'индекс', worst: 'най-лошо до 48 часа', more: 'Качеството на въздуха в България →' },
      de: { label: 'Luftqualität', levels: ['gut', 'mäßig gut', 'mäßig', 'schlecht', 'sehr schlecht', 'extrem schlecht'], index: 'Index', worst: 'am schlechtesten in 48 Stunden', more: 'Luftqualität in Bulgarien →' },
      it: { label: 'Qualità dell\'aria', levels: ['buona', 'discreta', 'moderata', 'scadente', 'molto scadente', 'pessima'], index: 'indice', worst: 'peggiore nelle prossime 48 ore', more: 'Qualità dell\'aria in Bulgaria →' },
      es: { label: 'Calidad del aire', levels: ['buena', 'aceptable', 'moderada', 'mala', 'muy mala', 'extremadamente mala'], index: 'índice', worst: 'peor en las próximas 48 horas', more: 'Calidad del aire en Bulgaria →' },
      fr: { label: 'Qualité de l’air', levels: ['bonne', 'correcte', 'moyenne', 'médiocre', 'très médiocre', 'extrêmement mauvaise'], index: 'indice', worst: 'la pire dans les 48 prochaines heures', more: 'Qualité de l’air en Bulgarie →' },
      ro: { label: 'Calitatea aerului', levels: ['bună', 'acceptabilă', 'moderată', 'slabă', 'foarte slabă', 'extrem de slabă'], index: 'indice', worst: 'cea mai slabă în următoarele 48 de ore', more: 'Calitatea aerului în Bulgaria →' },
      nl: { label: 'Luchtkwaliteit', levels: ['goed', 'redelijk', 'matig', 'slecht', 'zeer slecht', 'extreem slecht'], index: 'index', worst: 'slechtst in de komende 48 uur', more: 'Luchtkwaliteit in Bulgarije →' }
    }
  };
  window.WeatherAir = AIR;
  const isBg = () => document.documentElement.lang === 'bg';
  // Pages with more days (data-days="10") or only the coming weekend (data-weekend)
  const PERIOD = {
    en: { days: n => `${n}-day forecast`, weekend: 'The weekend' },
    bg: { days: n => `Прогноза за ${n} дни`, weekend: 'Уикендът' },
    de: { days: n => `${n}-Tage-Vorhersage`, weekend: 'Das Wochenende' },
    it: { days: n => `Previsioni a ${n} giorni`, weekend: 'Il fine settimana' },
    es: { days: n => `Previsión a ${n} días`, weekend: 'El fin de semana' },
    fr: { days: n => `Prévisions à ${n} jours`, weekend: 'Le week-end' },
    ro: { days: n => `Prognoza pe ${n} zile`, weekend: 'Weekendul' },
    nl: { days: n => `${n}-daagse verwachting`, weekend: 'Het weekend' }
  };
  const period = () => PERIOD[document.documentElement.lang] || PERIOD.en;
  // Friday to Sunday of the coming weekend (from today when the weekend has started)
  function weekendDays(dates) {
    const weekday = iso => new Date(iso + 'T12:00:00Z').getUTCDay();
    const start = dates.findIndex(iso => [5, 6, 0].includes(weekday(iso)));
    if (start < 0) return dates.map((d, i) => i);
    const list = [];
    for (let i = start; i < dates.length && [5, 6, 0].includes(weekday(dates[i])); i++) list.push(i);
    return list;
  }

  // Sunrise, sunset, day length and the Moon of today (labels in the 7 site languages)
  const SUN = {
    en: { sunrise: 'Sunrise', sunset: 'Sunset', daylight: 'Day length', moon: 'Moon', h: 'h', m: 'min' },
    bg: { sunrise: 'Изгрев', sunset: 'Залез', daylight: 'Дължина на деня', moon: 'Луна', h: 'ч', m: 'мин' },
    de: { sunrise: 'Sonnenaufgang', sunset: 'Sonnenuntergang', daylight: 'Tageslänge', moon: 'Mond', h: 'Std', m: 'Min' },
    it: { sunrise: 'Alba', sunset: 'Tramonto', daylight: 'Durata del giorno', moon: 'Luna', h: 'h', m: 'min' },
    es: { sunrise: 'Amanecer', sunset: 'Atardecer', daylight: 'Duración del día', moon: 'Luna', h: 'h', m: 'min' },
    fr: { sunrise: 'Lever du soleil', sunset: 'Coucher du soleil', daylight: 'Durée du jour', moon: 'Lune', h: 'h', m: 'min' },
    ro: { sunrise: 'Răsărit', sunset: 'Apus', daylight: 'Durata zilei', moon: 'Luna', h: 'h', m: 'min' },
    nl: { sunrise: 'Zonsopkomst', sunset: 'Zonsondergang', daylight: 'Daglengte', moon: 'Maan', h: 'u', m: 'min' }
  };

  function sunLines() {
    const daily = forecast.daily;
    if (!daily.sunrise || !daily.sunrise[0]) return [];
    const language = SUN[document.documentElement.lang] ? document.documentElement.lang : 'en';
    const s = SUN[language];
    const minutes = Math.round(daily.daylight_duration[0] / 60);
    const lines = [el('p', 'storm-updated city-sun',
      `🌅 ${s.sunrise} ${daily.sunrise[0].slice(11, 16)} · 🌇 ${s.sunset} ${daily.sunset[0].slice(11, 16)} · ${s.daylight}: ${Math.floor(minutes / 60)} ${s.h} ${minutes % 60} ${s.m}`)];
    if (typeof Moon !== 'undefined') {
      const state = Moon.state(new Date(daily.time[0] + 'T12:00:00Z'));
      lines.push(el('p', 'storm-updated city-moon',
        `${Moon.ICONS[state.index]} ${s.moon}: ${Moon.NAMES[language][state.index]}, ${Math.round(state.fraction * 100)}%`));
    }
    return lines;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Forecasts are kept for 10 minutes in this tab, so going back to a page or
  // opening the same city again does not call the API a second time.
  const CACHE_MS = 10 * 60 * 1000;

  // the main forecast of the city is the median of three models (js/forecast-core.js)
  let corePromise = null;
  function loadCore() {
    if (window.ForecastCore) return Promise.resolve();
    if (!corePromise) {
      corePromise = new Promise(resolve => {
        const script = document.createElement('script');
        script.src = '/js/forecast-core.js?v=9';
        script.onload = script.onerror = () => resolve();
        document.head.appendChild(script);
      });
    }
    return corePromise;
  }

  // Today's hours under "now" (js/hour-chart.js, the same chart as on /weather/), on the pages with a place for it
  let chartPromise = null;
  function loadChart() {
    if (!chartPromise) {
      const add = (tag, props) => new Promise((resolve, reject) => {
        document.head.appendChild(Object.assign(document.createElement(tag), props, { onload: resolve, onerror: reject }));
      });
      chartPromise = Promise.all([
        add('link', { rel: 'stylesheet', href: '/css/hour-chart.css?v=5' }),
        add('script', { src: '/js/hour-chart.js?v=8' })
      ]);
    }
    return chartPromise;
  }
  async function showChart() {
    const place = document.getElementById('todayChart');
    if (!place) return;
    try {
      await loadChart();
      HourChart.setZone(forecast.timezone);
      HourChart.today(HourChart.hours(forecast.hourly || {}, forecast.current.time));
    } catch (error) { place.hidden = true; }
  }
  // the air of the hours, when both the chart and the air quality have come (false: no answer)
  function chartAir(hourly) {
    if (document.getElementById('todayChart')) loadChart().then(() => HourChart.setAir(hourly, { lat: +box.dataset.lat, lon: +box.dataset.lon })).catch(() => {});
  }

  async function getJson(url, consensus) {
    const key = 'wp-forecast:' + (consensus ? 'median:' : '') + url;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (saved && Date.now() - saved.time < CACHE_MS) return saved.data;
    } catch (error) { /* storage unavailable: fetch as usual */ }
    let data;
    if (consensus) {
      await loadCore();
    }
    if (consensus && window.ForecastCore) {
      data = await ForecastCore.load(url);
      if (!data || data.error || !data.daily) throw new Error('forecast failed');
    } else {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      data = await response.json();
    }
    try { sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), data })); } catch (error) { /* full or blocked */ }
    return data;
  }

  // The weather of the moment of many places (median of the models, ForecastCore.now), remembered like getJson
  async function nowOf(places) {
    const key = 'wp-now:' + places.map(p => p.latitude + ',' + p.longitude).join(';');
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (saved && Date.now() - saved.time < CACHE_MS) return saved.data;
    } catch (error) { /* storage unavailable */ }
    await loadCore();
    const data = await ForecastCore.now(places, 'temperature_2m,weather_code');
    try { sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), data })); } catch (error) { /* full or blocked */ }
    return data;
  }

  // --- One city ---
  const box = document.getElementById('cityForecast');
  const mobilePilot = document.getElementById('main-content')?.classList.contains('mobile-city-pilot');
  let forecast = null;
  let airLine = null; // the line of the air quality under "now"

  function renderCity() {
    const nowBox = document.getElementById('cityNow');
    const daysBox = document.getElementById('cityDays');
    if (!forecast) return;
    const text = t();
    const now = forecast.current;
    const sun = sunNow();
    const current = sunnyCondition(now.weather_code, sun.seconds, 3600, sun.low);

    const nowDetails = [
      el('p', 'storm-updated', `${text.wind}: ${Math.round(now.wind_speed_10m)} km/h${typeof now.wind_gusts_10m === 'number' ? `, ${wind().gusts} ${Math.round(now.wind_gusts_10m)} km/h` : ''} · ${text.humidity}: ${now.relative_humidity_2m}%`),
      ...sunLines()
    ];
    const details = mobilePilot && document.getElementById('cityNowDetailsBody');
    nowBox.replaceChildren(
      el('h2', '', height ? `${text.now} · ${height.name}, ${height.label}` : text.now),
      WeatherIcons.node('now-icon', current.key, pickText(current.text)),
      el('span', 'storm-now-value', `${Math.round(now.temperature_2m)}°`),
      el('p', 'storm-now-status', `${pickText(current.text)} · ${text.feels} ${Math.round(now.apparent_temperature)}°`),
      ...(details ? [] : nowDetails),
      ...(height ? [el('p', 'storm-updated', (HEIGHT_NOTE[document.documentElement.lang] || HEIGHT_NOTE.en).replace('{m}', height.label))] : []),
      ...(airLine ? [airLine] : [])
    );
    if (details) {
      details.replaceChildren(...nowDetails);
      details.parentElement.hidden = false;
    }
    showAlerts();

    const lows = forecast.daily.temperature_2m_min, highs = forecast.daily.temperature_2m_max;
    const lowest = Math.min(...lows), highest = Math.max(...highs);
    // where the day sits between the coldest and the warmest of the period
    const rangeBar = i => {
      const bar = el('span', 'dc-range');
      bar.setAttribute('aria-hidden', 'true');
      if (highest > lowest) {
        const left = ((lows[i] - lowest) / (highest - lowest)) * 100;
        const width = Math.min(Math.max(((highs[i] - lows[i]) / (highest - lowest)) * 100, 6), 100 - left);
        const fill = document.createElement('i');
        fill.style.left = left.toFixed(1) + '%';
        fill.style.width = width.toFixed(1) + '%';
        bar.appendChild(fill);
      }
      return bar;
    };
    const shown = box.dataset.weekend ? weekendDays(forecast.daily.time) : forecast.daily.time.map((d, i) => i);
    const days = shown.map(i => {
      const date = forecast.daily.time[i];
      const day = el('a', 'kp-day city-day');
      day.href = `${weatherPage()}/weather/?${height ? new URLSearchParams({ city: height.name, lat: height.lat, lon: height.lon, cc: 'BG' }) : box.dataset.query}&date=${date}`;
      day.title = text.hourly;
      const name = i === 0 ? text.today : i === 1 ? text.tomorrow
        : new Date(date + 'T12:00:00').toLocaleDateString(text.locale, { weekday: 'short', day: 'numeric' });
      // the day follows the weather code (cloud cover), not the sunshine total, which can read 'sunny' on a grey day
      const dayCondition = condition(forecast.daily.weather_code[i]);
      const rain = forecast.daily.precipitation_probability_max[i];
      const amount = forecast.daily.precipitation_sum[i];
      day.append(
        el('span', 'kp-day-name', name),
        WeatherIcons.node('city-day-icon', dayCondition.key, pickText(dayCondition.text)),
        el('span', 'city-day-date', date.slice(5).split('-').reverse().join('.')),
        el('span', 'city-day-temp', `${Math.round(forecast.daily.temperature_2m_min[i])}° / ${Math.round(forecast.daily.temperature_2m_max[i])}°`),
        rangeBar(i),
        el('span', 'kp-day-status', pickText(dayCondition.text))
      );
      if (rain !== null && rain !== undefined) {
        const rainText = el('span', 'city-day-rain', `${rain}%${amount >= 0.1 ? ` · ${amount.toFixed(1)} mm` : ''}`);
        rainText.prepend(WeatherIcons.node('', dayCondition.key === 'snow' ? 'snow' : 'rain', text.rain, 'sm')); // a snow day: snow here too (28 Dec 2026, owner)
        rainText.title = text.rain;
        day.appendChild(rainText);
      }
      const gust = forecast.daily.wind_gusts_10m_max ? forecast.daily.wind_gusts_10m_max[i] : null;
      const windText = el('span', 'city-day-wind' + (gust >= STRONG ? ' city-day-gusts' : ''),
        `${Math.round(forecast.daily.wind_speed_10m_max[i])} km/h${typeof gust === 'number' ? ` · ${wind().gusts} ${Math.round(gust)}` : ''}`);
      windText.prepend(WeatherIcons.node('', 'wind', text.wind, 'sm'));
      day.appendChild(windText);
      const sure = CONFIDENCE.day(forecast.spread, i);
      if (sure && sure.level) {
        const C = CONFIDENCE.text[document.documentElement.lang] || CONFIDENCE.text.en;
        const line = el('span', 'city-day-conf', `● ${C.levels[sure.level]}`);
        line.title = C.tip;
        line.style.cssText = `font-size:0.8rem;color:${sure.level === 2 ? '#ff8a65' : '#ffd54f'}`;
        day.appendChild(line);
        const models = CONFIDENCE.range(forecast.spread, i);
        if (models) {
          const detail = el('span', 'city-day-range', `${C.models}: ${models}`);
          detail.title = C.tip;
          detail.style.cssText = 'font-size:0.8rem;opacity:0.85';
          day.appendChild(detail);
        }
      }
      day.appendChild(el('span', 'city-day-hourly', text.hourly));
      return day;
    });
    const grid = el('div', 'city-days');
    grid.append(...days);
    const note = window.ForecastCore ? ForecastCore.note({ models: forecast.models, elevation: forecast.elevation }) : '';
    const heading = box.dataset.weekend ? period().weekend : box.dataset.days ? period().days(+box.dataset.days) : text.days;
    const dayLong = i => (i < 2 ? [text.today, text.tomorrow][i].toLowerCase()
      : new Date(forecast.daily.time[i] + 'T12:00:00').toLocaleDateString(text.locale, { weekday: 'long', day: 'numeric', month: 'long' }));
    const sureText = CONFIDENCE.summary(forecast.spread, shown, document.documentElement.lang, dayLong);
    const summary = sureText ? [el('p', 'city-summary', sureText)] : [];
    daysBox.replaceChildren(el('h3', '', heading), ...(mobilePilot ? [] : summary), grid, ...(mobilePilot ? summary : []), ...(note ? [el('p', 'forecast-note', note)] : []));
    daysBox.hidden = false;
  }

  // The warnings above the forecast: the official ones of NIMH for the province of a Bulgarian
  // city (data-warn on #cityForecast), then ours (HAZARDS) for the kinds NIMH has not warned of
  let official = [];
  function showAlerts() {
    const nowBox = document.getElementById('cityNow');
    if (!forecast || !nowBox) return;
    // the page comes with the official warnings of its province already in the box (build-forecast.js):
    // keep them until the warnings file has answered, so the box does not empty and fill again (layout shift)
    if ((box.dataset.warn || box.dataset.warnGr) && !warningsDone) return;
    let list = document.getElementById('cityAlerts');
    if (!list) {
      list = el('div', 'city-alerts');
      list.id = 'cityAlerts';
      list.setAttribute('role', 'status');
      box.insertBefore(list, nowBox);
    }
    const W = wind();
    const O = officialText();
    const time = iso => new Date(iso).toLocaleString(t().locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    const items = mergeWarnings(official).map(w => {
      const item = el('p', `city-alert city-alert-${w.level}`);
      // Greece: "Предупреждение на ΕΜΥ (Гърция) за Централна Македония (жълт код): гръмотевични бури, …"
      const greek = !!w.event.el;
      const what = greek
        ? (w.types || [w.type]).map(kind => O.kinds[kind]).filter(Boolean).join(', ') || w.event.en || w.event.el
        : w.events.map(e => (isBg() ? e.bg : e.en) || e.bg || e.en).filter(Boolean).join(' ');
      const who = greek ? `${O.gr}${box.dataset.warnGrName ? ` ${O.for} ${box.dataset.warnGrName}` : ''}` : W.official;
      item.textContent = `${who} (${W.levels[w.level] || w.level} ${W.code}): ${what} – ${warningPeriod(w.onset, w.expires)}`;
      return item;
    });
    // the official warnings are old (the feed has not answered for hours): say so, not "no warnings"
    if (staleOfficial) {
      const item = el('p', 'city-alert city-alert-stale', O.stale(staleOfficial.who, time(staleOfficial.checked)));
      item.style.cssText = NEUTRAL.stale;
      items.unshift(item);
    }
    // ours, for the kinds NIMH has not warned of (the official warning says it better)
    HAZARDS.list(forecast.daily, document.documentElement.lang, official)
      .forEach(h => {
        const item = el('p', 'city-alert city-alert-ours', `${HAZARDS.ours[document.documentElement.lang] || HAZARDS.ours.en}: ${h.text}`);
        item.style.cssText = NEUTRAL.ours;
        items.push(item);
      });
    // the Bulgarian pages link to the warnings of the whole country
    if (items.length && box.dataset.warn && isBg()) {
      const all = el('a', 'city-alerts-all', 'Всички предупреждения в България →');
      all.href = '/vremeto/preduprezhdeniya/';
      all.style.cssText = 'align-self:flex-end;font-size:0.9rem;color:var(--gold, #ffd700)';
      items.push(all);
    }
    list.replaceChildren(...items);
    list.hidden = !items.length;
  }
  let staleOfficial = null; // { who, checked } when the official warnings are not fresh
  let warningsDone = false;  // the warnings file has answered (or failed)
  async function loadWarnings() {
    try { await readWarnings(); } finally { warningsDone = true; showAlerts(); }
  }
  async function readWarnings() {
    // Bulgaria: the province (data-warn); Greece: the warning area (data-warn-gr)
    const source = box.dataset.warn ? { file: '/data/warnings-bg.json', key: 'provinces', id: box.dataset.warn, who: officialText().nimh }
      : box.dataset.warnGr ? { file: '/data/warnings-gr.json', key: 'regions', id: box.dataset.warnGr, who: officialText().hnms } : null;
    if (!source) return;
    try {
      const response = await fetch(source.file, { cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      const now = Date.now();
      if (staleWarnings(data)) {
        staleOfficial = { who: source.who, checked: data.checked };
        official = [];
      } else {
        official = ((data[source.key] || {})[source.id] || []).filter(w => new Date(w.expires).getTime() > now);
      }
    } catch (error) { /* no warnings file: only ours */ }
  }

  // The picture behind the title of the resort pages (css/hero.css) follows the sky of now: snow, clouds/fog/rain,
  // a clear night, or a clear day (the resort's own photo). Only pages with html.hero.
  function setSky(now) {
    const root = document.documentElement;
    if (!root.classList.contains('hero') || !now || typeof now.weather_code !== 'number') return;
    const code = now.weather_code;
    const clear = code <= 2;
    root.dataset.sky = (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow'
      : !clear ? 'cloudy'
      : now.is_day === 0 ? 'night' : 'clear';
    // the picture covers the breadcrumbs, the title and "Сподели", and ends above the first text
    const main = document.getElementById('main-content');
    const fit = () => {
      const stop = main && [...main.children].find(n => !n.hidden && n.matches('.storm-intro, #cityForecast'));
      if (stop) root.style.setProperty('--hero-h', `${Math.max(80, stop.offsetTop - 12)}px`);
    };
    fit();
    // "Сподели" and the summary line come and go after the page loads: fit again when the layout changes
    if (window.ResizeObserver && main) new ResizeObserver(fit).observe(main);
    else window.addEventListener('resize', fit, { passive: true });
  }

  // The address of the forecast; point: a height of the resort ({ lat, lon, elevation }), without it the place of the page
  function forecastUrl(point) {
    const { lat, lon, elevation } = point || box.dataset;
    return `${API}?latitude=${lat}&longitude=${lon}${elevation ? `&elevation=${elevation}` : ''}` +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m,is_day' +
      '&hourly=wind_speed_10m,wind_gusts_10m,sunshine_duration,cloud_cover_low' +
      (document.getElementById('todayChart') ? ',temperature_2m,precipitation,precipitation_probability,cloud_cover' : '') +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max,sunrise,sunset,daylight_duration,sunshine_duration' +
      `&forecast_days=${Math.min(Math.max(+box.dataset.days || 7, 7), 16)}&timezone=auto`;
  }

  async function loadCity() {
    loadWarnings();
    try {
      ownForecast = await getJson(forecastUrl(), true);
      if (height) return loadAir(); // a height was chosen meanwhile
      forecast = ownForecast;
      setSky(forecast.current);
      renderCity();
      showChart();
      loadAir();
    } catch (error) {
      console.error('City forecast:', error);
      const chart = document.getElementById('todayChart');
      if (chart) chart.hidden = true;
      // The forecast written into the page this morning stays (build-forecast.js): only a quiet line that
      // it could not be refreshed; the error alone only when the page has no forecast of its own
      const now = document.getElementById('cityNow');
      if (now && now.querySelector('.storm-now-value')) now.append(el('p', 'storm-updated', t().stale));
      else if (now) now.replaceChildren(el('p', 'storm-now-status', t().error));
    }
  }

  // --- The heights of a ski resort (#cityHeights, build-pages.js): the whole forecast for the chosen one ---
  const HEIGHT_NOTE = {
    en: 'The temperature is calculated for {m}. The wind up there is often stronger than shown.',
    bg: 'Температурата е изчислена за {m}. Вятърът горе често е по-силен от показания.',
    de: 'Die Temperatur ist für {m} berechnet. Der Wind ist dort oben oft stärker als angezeigt.',
    it: 'La temperatura è calcolata per {m}. In quota il vento è spesso più forte di quanto indicato.',
    es: 'La temperatura está calculada para {m}. Arriba el viento suele ser más fuerte de lo indicado.',
    fr: 'La température est calculée pour {m}. Le vent y est souvent plus fort qu’indiqué.',
    ro: 'Temperatura este calculată pentru {m}. Sus vântul este adesea mai puternic decât cel afișat.',
    nl: 'De temperatuur is berekend voor {m}. Boven is de wind vaak sterker dan aangegeven.'
  };
  let ownForecast = null; // of the place of the page
  let height = null;      // the chosen { name, label, lat, lon, elevation }; null: the place of the page
  // The weather code is that of the model's grid, not of the height: with a frost all day the rain up there is snow
  const SNOW_CODES = { 51: 71, 53: 71, 55: 73, 61: 71, 63: 73, 65: 75, 80: 85, 81: 85, 82: 86 };
  function atHeight(data) {
    const snow = (code, warmest) => (warmest <= 0 && SNOW_CODES[code]) || code;
    return { ...data,
      current: { ...data.current, weather_code: snow(data.current.weather_code, data.current.temperature_2m) },
      daily: { ...data.daily, weather_code: data.daily.weather_code.map((code, i) => snow(code, data.daily.temperature_2m_max[i])) } };
  }
  const heights = box && document.getElementById('cityHeights');
  let heightAsked = 0;
  if (heights) heights.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const asked = ++heightAsked;
    const { lat, lon, elevation } = button.dataset;
    const chosen = elevation ? { lat, lon, elevation, name: button.firstChild.textContent, label: button.querySelector('span').textContent } : null;
    heights.setAttribute('aria-busy', 'true');
    try {
      const data = chosen ? atHeight(await getJson(forecastUrl(chosen), true)) : ownForecast || (ownForecast = await getJson(forecastUrl(), true));
      if (asked !== heightAsked) return;
      height = chosen;
      forecast = data;
      heights.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      renderCity();
      const chart = document.getElementById('todayChart');
      if (chart) chart.hidden = false;
      showChart();
    } catch (error) {
      if (asked === heightAsked) document.getElementById('cityNow').append(el('p', 'storm-updated', t().error));
    } finally {
      if (asked === heightAsked) heights.removeAttribute('aria-busy');
    }
  });

  // A line under "now": the index now and its level, PM2.5 and PM10, and the worst level of the
  // next 48 hours when it is worse than now. Nothing when the air quality API does not answer.
  async function loadAir() {
    const nowBox = document.getElementById('cityNow');
    if (!nowBox) return;
    let hourly = false;
    try {
      const response = await fetch(`${AIR.url}?latitude=${box.dataset.lat}&longitude=${box.dataset.lon}` +
        '&current=european_aqi,pm2_5,pm10&hourly=european_aqi' +
        // the pollen is only for the chart of today
        `${document.getElementById('todayChart') ? ',alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,ragweed_pollen,olive_pollen' : ''}&forecast_days=3&timezone=auto`);
      if (!response.ok) return;
      const data = await response.json();
      hourly = data.hourly || false;
      const now = data.current || {};
      const level = AIR.level(now.european_aqi);
      if (level === null) return;
      const A = AIR.text[document.documentElement.lang] || AIR.text.en;
      const start = Math.max(0, (data.hourly.time || []).indexOf(now.time && now.time.slice(0, 13) + ':00'));
      const ahead = (data.hourly.european_aqi || []).slice(start, start + 48).filter(v => typeof v === 'number');
      const worst = ahead.length ? AIR.level(Math.max(...ahead)) : null;
      const line = el('p', 'storm-updated city-air');
      const dot = el('span', '', '● ');
      dot.style.color = AIR.colors[level];
      line.append(dot, `${A.label}: ${A.levels[level]} (${A.index} ${Math.round(now.european_aqi)})` +
        `${typeof now.pm2_5 === 'number' ? ` · PM2.5 ${Math.round(now.pm2_5)} µg/m³` : ''}` +
        `${typeof now.pm10 === 'number' ? ` · PM10 ${Math.round(now.pm10)} µg/m³` : ''}` +
        `${worst !== null && worst > level ? ` · ${A.worst}: ${A.levels[worst]}` : ''}`);
      if (box.dataset.warn && isBg()) {
        const link = el('a', '', ` ${A.more}`);
        link.href = '/vremeto/kachestvo-na-vazduha/';
        line.append(link);
      }
      const details = mobilePilot && document.getElementById('cityNowDetailsBody');
      if (!details) airLine = line; // drawn again with "now" (another height or language)
      (details || nowBox).appendChild(line);
      if (details) details.parentElement.hidden = false;
    } catch (e) { /* the forecast is still shown */ } finally { chartAir(hourly); }
  }

  // --- All cities on the hub page ---
  async function loadTiles(list) {
    const tiles = [...list.querySelectorAll('.city-tile')];
    try {
      const results = await nowOf(tiles.map(tile => ({ latitude: tile.dataset.lat, longitude: tile.dataset.lon })));
      tiles.forEach((tile, i) => {
        const current = results[i];
        if (!current) return;
        const tileCondition = condition(current.weather_code);
        tile.querySelector('.city-tile-temp').replaceChildren(
          WeatherIcons.node('', tileCondition.key, pickText(tileCondition.text), 'sm'),
          document.createTextNode(` ${Math.round(current.temperature_2m)}°`)
        );
      });
    } catch (error) {
      console.error('City temperatures:', error);
    }
  }

  // --- Other cities of the country near this one, with their temperature now ---
  const NEARBY = { en: 'Other cities nearby', bg: 'Други градове наблизо', de: 'Weitere Städte in der Nähe', it: 'Altre città vicine', es: 'Otras ciudades cercanas', fr: 'Autres villes proches', ro: 'Alte orașe din apropiere', nl: 'Andere steden in de buurt' };
  let nearby = null; // { section, items: [{ place, current }] }

  function distanceKm(lat1, lon1, lat2, lon2) {
    const rad = Math.PI / 180;
    const a = Math.sin((lat2 - lat1) * rad / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(a));
  }

  function renderNearby() {
    if (!nearby) return;
    const lang = document.documentElement.lang;
    const links = nearby.items.map(({ place, current }) => {
      const name = place.name[lang] || place.name.en;
      const query = new URLSearchParams({ city: name, lat: place.latitude.toFixed(4), lon: place.longitude.toFixed(4), cc: nearby.cc });
      const link = el('a', 'nearby-card');
      link.href = `${weatherPage()}/weather/?${query}`;
      link.append(el('span', 'nearby-name', name));
      if (current) {
        const info = condition(current.weather_code);
        const value = el('span', 'nearby-temp');
        value.append(WeatherIcons.node('', info.key, pickText(info.text), 'sm'), document.createTextNode(` ${Math.round(current.temperature_2m)}°`));
        link.append(value);
      }
      return link;
    });
    nearby.section.replaceChildren(el('h2', '', NEARBY[lang] || NEARBY.en), (() => { const grid = el('div', 'nearby-grid'); grid.append(...links); return grid; })());
  }

  async function loadNearby() {
    const cc = new URLSearchParams(box.dataset.query || '').get('cc');
    if (!cc) return;
    try {
      const data = await getJson('/js/destinations.json');
      const here = [+box.dataset.lat, +box.dataset.lon];
      const places = (data[cc] || [])
        .map(place => ({ place, km: distanceKm(here[0], here[1], place.latitude, place.longitude) }))
        .filter(item => item.km > 5)
        .sort((a, b) => a.km - b.km)
        .slice(0, 6)
        .map(item => item.place);
      if (!places.length) return;
      let results = [];
      try { results = await nowOf(places); } catch (error) { /* names only */ }
      const section = document.createElement('section');
      section.className = 'info-card city-nearby';
      box.insertAdjacentElement('afterend', section);
      nearby = { cc, section, items: places.map((place, i) => ({ place, current: results[i] })) };
      renderNearby();
    } catch (error) {
      console.error('Nearby cities:', error);
    }
  }

  // 14 Dec 2026 (owner): the live list came from the few big cities of destinations.json (Bansko got
  // Burgas and Veliko Tarnovo), so it shows only where the page has no static "Близки градове" block
  if (box) { loadCity(); if (!box.dataset.days && !document.querySelector('.city-near')) loadNearby(); }
  const list = document.getElementById('cityList');
  if (list) loadTiles(list);

  document.addEventListener('change', event => {
    if (event.target && event.target.id === 'language') { renderCity(); renderNearby(); }
  });
})();
