// The city widget (widget/city.html): weather, air and magnetic storms of one Bulgarian city.
// Data: only /data/widget-bg.json (build-widget-data.js), written twice a day. No geolocation, cookies or analytics.
// The pure part, view(), is tested by .github/scripts/test-city-widget.js.
(function () {
  'use strict';
  const FALLBACK = 'sofia';
  // the forecast starts on the day it was written; older than this it is not shown as today's
  const OLD_DAYS = 2;
  const ICONS = { sun: '☀️', cloudSun: '⛅', cloud: '☁️', fog: '🌫️', drizzle: '🌦️', rain: '🌧️', snow: '❄️', thunder: '⛈️' };
  const TEXTS = {
    bg: {
      title: name => 'Времето ' + (/^(Алеко(,|$)|Рилските езера)/.test(name) ? 'на ' : /^[ВФ]/.test(name) ? 'във ' : 'в ') + name,
      other: 'друг град', choose: 'Изберете град', today: 'Днес', tomorrow: 'Утре', rain: 'валежи', air: 'Въздух', kp: 'Магнитни бури',
      airLevels: ['добър', 'задоволителен', 'умерен', 'лош', 'много лош', 'изключително лош'],
      storm: { calm: 'спокойно', active: 'повишено', storm: 'буря' },
      error: 'Няма данни в момента', more: 'Прогноза: WeatherPulse →', locale: 'bg-BG',
      sky: { sun: 'Ясно', cloudSun: 'Променлива облачност', cloud: 'Облачно', fog: 'Мъгла', drizzle: 'Ръмеж', rain: 'Дъжд', snow: 'Сняг', thunder: 'Гръмотевична буря' }
    },
    en: {
      title: name => 'Weather in ' + name,
      other: 'other city', choose: 'Choose a city', today: 'Today', tomorrow: 'Tomorrow', rain: 'precipitation', air: 'Air', kp: 'Magnetic storms',
      airLevels: ['good', 'fair', 'moderate', 'poor', 'very poor', 'extremely poor'],
      storm: { calm: 'calm', active: 'active', storm: 'storm' },
      error: 'Data unavailable', more: 'Forecast: WeatherPulse →', locale: 'en-GB',
      sky: { sun: 'Clear', cloudSun: 'Partly cloudy', cloud: 'Cloudy', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', thunder: 'Thunderstorm' }
    }
  };
  const degrees = value => (value < 0 ? '−' : '') + Math.abs(value) + '°';
  const airLevel = aqi => [20, 40, 60, 80, 100].filter(limit => aqi >= limit).length;
  const kpLevel = kp => (Math.round(kp) >= 5 ? 'storm' : Math.round(kp) >= 4 ? 'active' : 'calm');
  const sofiaDay = date => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

  // What the card shows for a place on a day; a part without data for that day is null
  function view(data, slug, today, lang) {
    const t = TEXTS[lang] || TEXTS.bg;
    const all = data.days[slug] || [];
    const start = all.findIndex(day => day[0] === today);
    const usable = start >= 0 && start <= OLD_DAYS;
    const days = (usable ? all.slice(start, start + 3) : []).map(([date, key, min, max, rain], i) => ({
      name: i === 0 ? t.today : i === 1 ? t.tomorrow : new Date(date + 'T12:00:00Z').toLocaleDateString(t.locale, { timeZone: 'UTC', weekday: 'long' }),
      icon: ICONS[key], sky: t.sky[key], range: `${degrees(min)} / ${degrees(max)}`, rain
    }));
    const aqi = data.air && data.air.day === today ? data.air.aqi[slug] : null;
    const kp = data.kp ? data.kp[today] : null;
    return {
      days,
      air: typeof aqi === 'number' ? { level: airLevel(aqi), text: t.airLevels[airLevel(aqi)] } : null,
      kp: typeof kp === 'number' ? { level: kpLevel(kp), text: `Kp ${lang === 'en' ? kp : String(kp).replace('.', ',')} · ${t.storm[kpLevel(kp)]}` } : null
    };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { view, TEXTS, ICONS, airLevel, kpLevel, sofiaDay }; return; }

  const query = new URLSearchParams(location.search);
  const lang = query.get('lang') === 'en' ? 'en' : 'bg';
  const t = TEXTS[lang];
  const SITE = 'https://weatherpulse.eu' + (lang === 'en' ? '/en' : '');
  const node = id => document.getElementById(id);
  const own = query.get('city') || FALLBACK;
  const menu = query.get('menu') !== 'off';
  // the choice of the visitor belongs to the city of the owner: Sofia chosen on one site does not replace Bansko on another
  const KEY = 'wp-widget-city:' + own;
  const saved = () => { try { return localStorage.getItem(KEY); } catch (error) { return null; } };
  const save = slug => { try { if (slug === own) localStorage.removeItem(KEY); else localStorage.setItem(KEY, slug); } catch (error) { /* storage is off in this frame */ } };
  let data = null, city = null, pending = false;

  const el = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text != null) e.textContent = text; return e; };

  function link(slug) {
    const has = data && data.names[slug];
    const name = has ? has[lang === 'en' ? 1 : 0] : '';
    node('title').textContent = name ? t.title(name) : 'WeatherPulse';
    document.title = node('title').textContent + ' — Weather Pulse';
    const href = has ? `${SITE}/vremeto/${slug}/` : `${SITE}/`;
    node('title').href = href;
    node('footer').href = href;
  }

  function render() {
    const v = view(data, city, sofiaDay(new Date()), lang);
    link(city);
    const [now, ...next] = v.days;
    if (now) {
      const icon = el('span', 'icon', now.icon);
      icon.setAttribute('aria-hidden', 'true');
      const reading = el('span', 'reading');
      reading.append(el('small', 'day', now.name), el('b', '', now.range), el('small', '', now.sky + (typeof now.rain === 'number' ? ` · ${t.rain} ${now.rain}%` : '')));
      node('now').replaceChildren(icon, reading);
    } else node('now').textContent = t.error;
    node('days').replaceChildren(...next.map(day => {
      const box = el('div');
      const icon = el('span', 'icon', day.icon);
      icon.setAttribute('role', 'img');
      icon.setAttribute('aria-label', day.sky);
      box.append(el('span', 'name', day.name), icon, el('span', '', day.range));
      return box;
    }));
    node('days').hidden = !next.length;
    for (const key of ['air', 'kp']) {
      node(key).hidden = !v[key];
      if (!v[key]) continue;
      node(key + 'Value').textContent = v[key].text;
      node(key + 'Value').className = key === 'kp' ? v.kp.level : ['calm', 'calm', 'active', 'storm', 'storm', 'storm'][v.air.level];
    }
    node('facts').hidden = !v.air && !v.kp;
  }

  function fillMenu() {
    if (!menu) return;
    const select = node('city');
    const index = lang === 'en' ? 1 : 0;
    select.replaceChildren(...Object.entries(data.names).sort((a, b) => a[1][index].localeCompare(b[1][index], lang)).map(([slug, names]) => {
      const option = el('option', '', names[index]);
      option.value = slug;
      return option;
    }));
    select.value = city;
    node('menu').hidden = false;
  }

  async function load() {
    if (pending) return;
    pending = true;
    try {
      const response = await fetch('/data/widget-bg.json', { cache: 'no-cache' });
      if (!response.ok) throw new Error(response.status);
      data = await response.json();
      if (!city) {
        const wanted = menu ? saved() : null;
        city = [wanted, own, FALLBACK].find(slug => slug && Object.hasOwn(data.names, slug));
        fillMenu();
      }
    } catch (error) {
      if (!data) node('now').textContent = t.error;
    } finally { pending = false; }
    // also without a new answer: the day may have changed since the last one
    if (data) render();
  }

  document.documentElement.lang = lang;
  node('footer').textContent = t.more;
  node('menuText').textContent = t.other;
  node('city').setAttribute('aria-label', t.choose);
  node('airName').textContent = t.air;
  node('kpName').textContent = t.kp;
  node('kp').href = SITE + '/magnitni-buri/';
  // the air page is only in Bulgarian
  if (lang === 'bg') node('air').href = SITE + '/vremeto/kachestvo-na-vazduha/';
  link(own);
  node('city').addEventListener('change', event => { city = event.target.value; save(city); render(); });
  load();
  setInterval(load, 60 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
})();
