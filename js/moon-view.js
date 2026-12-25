// The Moon drawn and described, on top of /js/moon.js (load that first). Used by the Moon
// calendar pages in the browser and by .github/scripts/build-luna.js in Node, so the page
// written into the HTML and the live one are the same.
//
//   MoonView.svg(angle, size)      → SVG of the Moon at that elongation (0 new … 180 full … 360),
//                                    as seen from the northern hemisphere (waxing: lit on the right)
//   MoonView.age(date)             → days since the last new moon
//   MoonView.distance(date)        → distance Earth–Moon in km (centre to centre), within about 50 km
//   MoonView.today(lang, now, zone) → HTML of the "Moon today" block (hero, next phases, 14 days)
(function (root) {
  'use strict';

  const Moon = typeof module !== 'undefined' && module.exports ? require('./moon.js') : root.Moon;
  const RAD = Math.PI / 180;
  const norm = degrees => ((degrees % 360) + 360) % 360;
  const DAY = 86400000;

  // ---- drawing ----
  // Dark seas (maria) of the near side, roughly where they are: [x, y, rx, ry] in units of the disc radius
  // (Imbrium, Serenitatis, Tranquillitatis, Crisium, Procellarum, Nubium, Fecunditatis, Nectaris, Frigoris)
  const MARIA = [[-0.3, -0.36, 0.26, 0.2], [0.14, -0.34, 0.15, 0.14], [0.24, -0.06, 0.2, 0.16], [0.62, -0.18, 0.11, 0.1],
    [-0.56, 0.02, 0.24, 0.36], [-0.18, 0.4, 0.16, 0.12], [0.5, 0.18, 0.11, 0.15], [0.32, 0.3, 0.08, 0.08], [-0.05, -0.66, 0.32, 0.09]];
  // Bright young craters: Tycho (with its rays), Copernicus, Kepler, Aristarchus
  const CRATERS = [[-0.1, 0.72, 0.045], [-0.26, -0.12, 0.04], [-0.5, -0.06, 0.028], [-0.64, -0.34, 0.025]];

  // A realistic Moon: a soft terminator, limb darkening, blurred seas and bright craters on the lit part only,
  // a faint earthshine on the dark part. The ids depend only on the phase and size, so the same Moon drawn
  // twice on a page shares its definitions and the HTML stays the same from run to run.
  // Every drawing gets its own ids: the same id on two moons of one page is invalid HTML, and when the
  // first moon is hidden (display: none) browsers can lose its gradients for all the others. Deterministic
  // (a generator run twice writes the same ids); "mw" in the browser so drawn moons never meet the built ones.
  const ID_PREFIX = typeof document === 'undefined' ? 'mv' : 'mw';
  const idCount = new Map();
  function uniqueId(key) {
    const n = (idCount.get(key) || 0) + 1;
    idCount.set(key, n);
    return `${ID_PREFIX}${key}${n > 1 ? '-' + n : ''}`;
  }

  function svg(angle, size, label) {
    const a = norm(angle);
    const r = 48, c = 50;
    const k = Math.cos(a * RAD); // 1 new, 0 quarter, −1 full
    const waxing = a < 180;
    // lit part: half the limb plus the terminator, an ellipse of half-width r·|k|
    const limb = waxing ? 1 : 0;
    const back = waxing ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
    const rx = Math.max(0.01, Math.abs(k) * r).toFixed(2);
    const lit = `M${c} ${c - r}A${r} ${r} 0 0 ${limb} ${c} ${c + r}A${rx} ${r} 0 0 ${back} ${c} ${c - r}Z`;
    const id = uniqueId(`${Math.round(a * 10)}s${size}`);
    const seas = MARIA.map(([x, y, sx, sy]) => `<ellipse cx="${(c + x * r).toFixed(1)}" cy="${(c + y * r).toFixed(1)}" rx="${(sx * r).toFixed(1)}" ry="${(sy * r).toFixed(1)}"/>`).join('');
    const craters = CRATERS.map(([x, y, s]) => `<circle cx="${(c + x * r).toFixed(1)}" cy="${(c + y * r).toFixed(1)}" r="${(s * r).toFixed(1)}"/>`).join('');
    const tx = (c - 0.1 * r).toFixed(1), ty = (c + 0.72 * r).toFixed(1);
    const rays = [200, 235, 265, 300, 330, 20, 60, 110, 150].map(d => `<path d="M${tx} ${ty}l${(Math.cos(d * RAD) * r * 0.55).toFixed(1)} ${(Math.sin(d * RAD) * r * 0.55).toFixed(1)}"/>`).join('');
    const title = label ? `<title>${label}</title>` : '';
    return `<svg class="moon-svg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img"${label ? ` aria-label="${label}"` : ' aria-hidden="true"'}>${title}` +
      '<defs>' +
      `<radialGradient id="${id}L" cx="46%" cy="42%" r="62%"><stop offset="0%" stop-color="#fbf7ea"/><stop offset="62%" stop-color="#ebe4cf"/><stop offset="100%" stop-color="#b9b09a"/></radialGradient>` +
      `<radialGradient id="${id}D" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#1c2440"/><stop offset="100%" stop-color="#0c1122"/></radialGradient>` +
      `<filter id="${id}S" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1"/></filter>` +
      `<filter id="${id}E" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.8"/></filter>` +
      `<clipPath id="${id}C"><circle cx="${c}" cy="${c}" r="${r}"/></clipPath>` +
      `<clipPath id="${id}P"><path d="${lit}"/></clipPath>` +
      '</defs>' +
      `<circle cx="${c}" cy="${c}" r="${r}" fill="url(#${id}D)"/>` +
      `<g clip-path="url(#${id}C)"><path d="${lit}" fill="url(#${id}L)" filter="url(#${id}S)"/></g>` +
      `<g clip-path="url(#${id}P)"><g fill="#8d8878" fill-opacity="0.34" filter="url(#${id}E)">${seas}</g>` +
      `<g stroke="#fffaf0" stroke-opacity="0.16" stroke-width="0.8" stroke-linecap="round">${rays}</g>` +
      `<g fill="#fffdf6" fill-opacity="0.45" filter="url(#${id}S)">${craters}</g></g>` +
      `<circle cx="${c}" cy="${c}" r="${r - 0.4}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="0.8"/></svg>`;
  }

  // ---- numbers ----
  function age(date) {
    const news = Moon.phaseEvents(new Date(date.getTime() - 31 * DAY), date).filter(event => event.type === 0);
    return (date - news[news.length - 1].time) / DAY;
  }

  // Meeus ch. 47, the largest periodic terms of the distance (table 47.A, Σr in 0.001 km):
  // [D, M, M', F, coefficient]
  const R = [
    [0, 0, 1, 0, -20905355], [2, 0, -1, 0, -3699111], [2, 0, 0, 0, -2955968], [0, 0, 2, 0, -569925], [0, 1, 0, 0, 48888],
    [0, 0, 0, 2, -3149], [2, 0, -2, 0, 246158], [2, -1, -1, 0, -152138], [2, 0, 1, 0, -170733], [2, -1, 0, 0, -204586],
    [0, 1, -1, 0, -129620], [1, 0, 0, 0, 108743], [0, 1, 1, 0, 104755], [2, 0, 0, -2, 10321], [0, 0, 1, -2, 79661],
    [4, 0, -1, 0, -34782], [0, 0, 3, 0, -23210], [4, 0, -2, 0, -21636], [2, 1, -1, 0, 24208], [2, 1, 0, 0, 30824],
    [1, 0, -1, 0, -8379], [1, 1, 0, 0, -16675], [2, -1, 1, 0, -12831]
  ];
  function distance(date) {
    const T = (Moon.jdFromDate(date) - 2451545) / 36525;
    const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
    const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
    const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
    const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T;
    const E = 1 - 0.002516 * T - 0.0000074 * T * T;
    let sum = 0;
    R.forEach(([d, m, mp, f, coefficient]) => {
      const e = Math.abs(m) === 1 ? E : 1;
      sum += coefficient * e * Math.cos((d * D + m * M + mp * Mp + f * F) * RAD);
    });
    return 385000.56 + sum / 1000;
  }

  // ---- the "Moon today" block ----
  const LOCALES = { en: 'en-GB', bg: 'bg-BG', de: 'de-DE', it: 'it-IT', es: 'es-ES', fr: 'fr-FR', nl: 'nl-NL', pl: 'pl-PL', ro: 'ro-RO', cs: 'cs-CZ', el: 'el-GR', hu: 'hu-HU', pt: 'pt-PT' };
  const T = {
    bg: {
      rise: 'Изгрев на Луната', set: 'Залез на Луната', untilFull: 'До пълнолунието', untilNew: 'До новолунието', d: 'д.', h: 'ч.', min: 'мин.', none: 'няма', placeFor: 'Времената са за',
      lit: 'Осветеност', age: 'Възраст', days: 'дни', distance: 'Разстояние', km: 'км', waxing: 'Луната расте', waning: 'Луната намалява',
      cycle: 'Лунен цикъл', next: 'Следващи фази', today: 'днес', tomorrow: 'утре', inDays: n => `след ${n} дни`, at: 'в', clock: t => `${t} ч.`,
      strip: 'Луната през следващите 14 дни'
    },
    en: {
      rise: 'Moonrise', set: 'Moonset', untilFull: 'Until full moon', untilNew: 'Until new moon', d: 'd', h: 'h', min: 'min', none: 'none', placeFor: 'Times are for',
      lit: 'Illumination', age: 'Age', days: 'days', distance: 'Distance', km: 'km', waxing: 'The Moon is waxing', waning: 'The Moon is waning',
      cycle: 'Lunar cycle', next: 'Next phases', today: 'today', tomorrow: 'tomorrow', inDays: n => `in ${n} days`, at: 'at', clock: t => t,
      strip: 'The Moon in the next 14 days'
    },
    de: {
      rise: 'Mondaufgang', set: 'Monduntergang', untilFull: 'Bis zum Vollmond', untilNew: 'Bis zum Neumond', d: 'T', h: 'Std.', min: 'Min.', none: 'keiner', placeFor: 'Zeiten für',
      lit: 'Beleuchtung', age: 'Alter', days: 'Tage', distance: 'Entfernung', km: 'km', waxing: 'Der Mond nimmt zu', waning: 'Der Mond nimmt ab',
      cycle: 'Mondzyklus', next: 'Nächste Phasen', today: 'heute', tomorrow: 'morgen', inDays: n => `in ${n} Tagen`, at: 'um', clock: t => `${t} Uhr`,
      strip: 'Der Mond in den nächsten 14 Tagen'
    },
    it: {
      rise: 'Sorgere della Luna', set: 'Tramonto della Luna', untilFull: 'Alla Luna piena', untilNew: 'Alla Luna nuova', d: 'g', h: 'h', min: 'min', none: 'nessuno', placeFor: 'Orari per',
      lit: 'Illuminazione', age: 'Età', days: 'giorni', distance: 'Distanza', km: 'km', waxing: 'La Luna è crescente', waning: 'La Luna è calante',
      cycle: 'Ciclo lunare', next: 'Prossime fasi', today: 'oggi', tomorrow: 'domani', inDays: n => `tra ${n} giorni`, at: 'alle', clock: t => t,
      strip: 'La Luna nei prossimi 14 giorni'
    },
    es: {
      rise: 'Salida de la Luna', set: 'Puesta de la Luna', untilFull: 'Hasta la Luna llena', untilNew: 'Hasta la Luna nueva', d: 'd', h: 'h', min: 'min', none: 'ninguna', placeFor: 'Horas para',
      lit: 'Iluminación', age: 'Edad', days: 'días', distance: 'Distancia', km: 'km', waxing: 'La Luna está creciente', waning: 'La Luna está menguante',
      cycle: 'Ciclo lunar', next: 'Próximas fases', today: 'hoy', tomorrow: 'mañana', inDays: n => `en ${n} días`, at: 'a las', clock: t => t,
      strip: 'La Luna en los próximos 14 días'
    },
    fr: {
      rise: 'Lever de la Lune', set: 'Coucher de la Lune', untilFull: 'Avant la pleine lune', untilNew: 'Avant la nouvelle lune', d: 'j', h: 'h', min: 'min', none: 'aucun', placeFor: 'Heures pour',
      lit: 'Illumination', age: 'Âge', days: 'jours', distance: 'Distance', km: 'km', waxing: 'La Lune est croissante', waning: 'La Lune est décroissante',
      cycle: 'Cycle lunaire', next: 'Prochaines phases', today: 'aujourd’hui', tomorrow: 'demain', inDays: n => `dans ${n} jours`, at: 'à', clock: t => t,
      strip: 'La Lune dans les 14 prochains jours'
    },
    nl: {
      rise: 'Maanopkomst', set: 'Maanondergang', untilFull: 'Tot volle maan', untilNew: 'Tot nieuwe maan', d: 'd', h: 'u', min: 'min', none: 'geen', placeFor: 'Tijden voor',
      lit: 'Verlichting', age: 'Leeftijd', days: 'dagen', distance: 'Afstand', km: 'km', waxing: 'De maan is wassend', waning: 'De maan is afnemend',
      cycle: 'Maancyclus', next: 'Volgende fasen', today: 'vandaag', tomorrow: 'morgen', inDays: n => `over ${n} dagen`, at: 'om', clock: t => t,
      strip: 'De maan in de komende 14 dagen'
    },
    pl: {
      rise: 'Wschód Księżyca', set: 'Zachód Księżyca', untilFull: 'Do pełni', untilNew: 'Do nowiu', d: 'd.', h: 'godz.', min: 'min', none: 'brak', placeFor: 'Godziny dla',
      lit: 'Oświetlenie', age: 'Wiek', days: 'dni', distance: 'Odległość', km: 'km', waxing: 'Księżyc przybywa', waning: 'Księżyc ubywa',
      cycle: 'Cykl księżycowy', next: 'Następne fazy', today: 'dziś', tomorrow: 'jutro', inDays: n => `za ${n} dni`, at: 'o', clock: t => t,
      strip: 'Księżyc w najbliższych 14 dniach'
    },
    ro: {
      rise: 'Răsăritul Lunii', set: 'Apusul Lunii', untilFull: 'Până la luna plină', untilNew: 'Până la luna nouă', d: 'z', h: 'h', min: 'min', none: 'niciunul', placeFor: 'Orele sunt pentru',
      lit: 'Iluminare', age: 'Vârsta', days: 'zile', distance: 'Distanța', km: 'km', waxing: 'Luna este în creștere', waning: 'Luna este în descreștere',
      cycle: 'Ciclul lunar', next: 'Fazele următoare', today: 'azi', tomorrow: 'mâine', inDays: n => `peste ${n} zile`, at: 'la', clock: t => t,
      strip: 'Luna în următoarele 14 zile'
    },
    cs: {
      rise: 'Východ Měsíce', set: 'Západ Měsíce', untilFull: 'Do úplňku', untilNew: 'Do novu', d: 'd', h: 'h', min: 'min', none: 'není', placeFor: 'Časy pro',
      lit: 'Osvětlení', age: 'Stáří', days: 'dní', distance: 'Vzdálenost', km: 'km', waxing: 'Měsíc dorůstá', waning: 'Měsíc couvá',
      cycle: 'Lunární cyklus', next: 'Příští fáze', today: 'dnes', tomorrow: 'zítra', inDays: n => `za ${n} dní`, at: 'v', clock: t => t,
      strip: 'Měsíc v příštích 14 dnech'
    },
    el: {
      rise: 'Ανατολή Σελήνης', set: 'Δύση Σελήνης', untilFull: 'Ως την πανσέληνο', untilNew: 'Ως τη νέα σελήνη', d: 'ημ.', h: 'ώ.', min: 'λ.', none: 'καμία', placeFor: 'Οι ώρες αφορούν',
      lit: 'Φωτισμός', age: 'Ηλικία', days: 'ημέρες', distance: 'Απόσταση', km: 'χλμ.', waxing: 'Η Σελήνη αυξάνεται', waning: 'Η Σελήνη μειώνεται',
      cycle: 'Σεληνιακός κύκλος', next: 'Επόμενες φάσεις', today: 'σήμερα', tomorrow: 'αύριο', inDays: n => `σε ${n} ημέρες`, at: 'στις', clock: t => t,
      strip: 'Η Σελήνη τις επόμενες 14 ημέρες'
    },
    hu: {
      rise: 'Holdkelte', set: 'Holdnyugta', untilFull: 'Teliholdig', untilNew: 'Újholdig', d: 'nap', h: 'óra', min: 'perc', none: 'nincs', placeFor: 'Időpontok:',
      lit: 'Megvilágítás', age: 'Kor', days: 'nap', distance: 'Távolság', km: 'km', waxing: 'A Hold növekszik', waning: 'A Hold fogy',
      cycle: 'Holdciklus', next: 'Következő fázisok', today: 'ma', tomorrow: 'holnap', inDays: n => `${n} nap múlva`, at: '', clock: t => t,
      strip: 'A Hold a következő 14 napban'
    },
    pt: {
      rise: 'Nascer da Lua', set: 'Pôr da Lua', untilFull: 'Até à lua cheia', untilNew: 'Até à lua nova', d: 'd', h: 'h', min: 'min', none: 'não há', placeFor: 'Horas para',
      lit: 'Iluminação', age: 'Idade', days: 'dias', distance: 'Distância', km: 'km', waxing: 'A Lua está a crescer', waning: 'A Lua está a minguar',
      cycle: 'Ciclo lunar', next: 'Próximas fases', today: 'hoje', tomorrow: 'amanhã', inDays: n => `daqui a ${n} dias`, at: 'às', clock: t => t,
      strip: 'A Lua nos próximos 14 dias'
    }
  };
  const SOFIA = { bg: 'София', en: 'Sofia', de: 'Sofia', it: 'Sofia', es: 'Sofía', fr: 'Sofia', nl: 'Sofia', pl: 'Sofia', ro: 'Sofia', cs: 'Sofie', el: 'Σόφια', hu: 'Szófia', pt: 'Sófia' };
  const PHASE_ANGLE = [0, 90, 180, 270];
  const PHASE_NAME = [0, 2, 4, 6]; // index of Moon.NAMES for new, first quarter, full, last quarter

  function today(lang, now, zone, place) {
    const language = T[lang] ? lang : 'en';
    const text = T[language];
    const names = Moon.NAMES[language];
    const locale = LOCALES[language];
    const state = Moon.state(now);
    const format = (date, options) => date.toLocaleDateString(locale, { timeZone: zone, ...options });
    const clock = date => text.clock(date.toLocaleTimeString(locale, { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
    // calendar day number in the zone, to count "in N days" by dates, not by 24 hours
    const dayNumber = date => {
      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date).split('-');
      return Date.UTC(+parts[0], +parts[1] - 1, +parts[2]) / DAY;
    };
    const number = value => Math.round(value).toLocaleString(locale);
    const moonAge = age(now);
    const percent = Math.round(state.fraction * 100);
    const cycle = Math.min(100, (moonAge / 29.530588) * 100);

    const upcoming = Moon.phaseEvents(now, new Date(now.getTime() + 31 * DAY)).filter(event => event.time > now).slice(0, 4);
    const cards = upcoming.map(event => {
      const ahead = dayNumber(event.time) - dayNumber(now);
      const when = ahead === 0 ? text.today : ahead === 1 ? text.tomorrow : text.inDays(ahead);
      return `<div class="moon-next-card">${svg(PHASE_ANGLE[event.type], 44)}` +
        `<strong>${names[PHASE_NAME[event.type]]}</strong>` +
        `<span>${format(event.time, { weekday: 'short', day: 'numeric', month: 'long' })}</span>` +
        `<span>${clock(event.time)}</span><em>${when}</em></div>`;
    }).join('\n        ');

    const strip = Array.from({ length: 14 }, (_, i) => {
      const date = new Date(now.getTime() + i * DAY);
      const day = Moon.state(date);
      return `<div class="moon-strip-day${i === 0 ? ' is-today' : ''}"><span>${format(date, { weekday: 'short' }).slice(0, lang === 'pt' ? 3 : undefined)}</span>` +
        `${svg(day.angle, 34, names[day.index])}<strong>${format(date, { day: 'numeric' })}</strong><em>${Math.round(day.fraction * 100)}%</em></div>`;
    }).join('\n        ');


    // Moonrise and moonset of the calendar day in the zone, for the place (default Sofia)
    const here = place && isFinite(place.latitude) && isFinite(place.longitude) ? place : { latitude: 42.6977, longitude: 23.3219, name: '', zone: 'Europe/Sofia' };
    const skyZone = here.zone || zone;
    const skyClock = date => text.clock(date.toLocaleTimeString(locale, { timeZone: skyZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
    const dayParts = new Intl.DateTimeFormat('en-CA', { timeZone: skyZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number);
    const zoneOffset = instant => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: skyZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(instant).map(x => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - instant.getTime(); };
    const midnightGuess = new Date(Date.UTC(dayParts[0], dayParts[1] - 1, dayParts[2]));
    const midnight = new Date(midnightGuess.getTime() - zoneOffset(new Date(midnightGuess.getTime() - zoneOffset(midnightGuess))));
    const sky = Moon.riseSet(midnight, here.latitude, here.longitude);
    const riseText = sky.rise ? skyClock(sky.rise) : text.none;
    const setText = sky.set ? skyClock(sky.set) : text.none;
    // Countdown to the next full moon (or the new moon when that comes first and the Moon is waning)
    const targetType = state.waxing ? 2 : 0;
    const target = Moon.nextPhase(now, targetType);
    const left = target - now;
    const leftDays = Math.floor(left / DAY);
    const leftHours = Math.floor((left % DAY) / 3600000);
    const countdown = `${leftDays} ${text.d} ${leftHours} ${text.h}`;

    return `<div class="moon-hero">
        <div class="moon-hero-disc">${svg(state.angle, 240, names[state.index])}</div>
        <div class="moon-hero-text">
          <h2>${names[state.index]}</h2>
          <p class="moon-hero-sub">${format(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${state.waxing ? text.waxing : text.waning}</p>
          <dl class="moon-stats">
            <div><dt>${text.lit}</dt><dd>${percent}%</dd></div>
            <div><dt>${text.age}</dt><dd>${moonAge.toFixed(1).replace('.', language === 'en' ? '.' : ',')} <small>${text.days}</small></dd></div>
            <div><dt>${text.distance}</dt><dd>${number(Math.round(distance(now) / 100) * 100)} <small>${text.km}</small></dd></div>
            <div><dt>${text.rise}</dt><dd>${riseText}</dd></div>
            <div><dt>${text.set}</dt><dd>${setText}</dd></div>
            <div><dt>${state.waxing ? text.untilFull : text.untilNew}</dt><dd>${countdown}</dd></div>
          </dl>
          <p class="moon-place-note">${text.placeFor} ${here.name || SOFIA[language]}</p>
          <div class="moon-cycle" role="img" aria-label="${text.cycle}: ${Math.round(cycle)}%">
            <div class="moon-cycle-bar"><i style="width:${cycle.toFixed(1)}%"></i></div>
            <div class="moon-cycle-ends"><span>${names[0]}</span><span>${names[4]}</span><span>${names[0]}</span></div>
          </div>
        </div>
      </div>
      <h3 class="moon-sub">${text.next}</h3>
      <div class="moon-next">
        ${cards}
      </div>
      <h3 class="moon-sub">${text.strip}</h3>
      <div class="moon-strip" role="group" tabindex="0" aria-label="${text.strip}">
        ${strip}
      </div>`;
  }

  const MoonView = { svg, age, distance, today };
  if (typeof module !== 'undefined' && module.exports) module.exports = MoonView;
  else root.MoonView = MoonView;
})(typeof window !== 'undefined' ? window : this);
