// Writes /nebeto/zatamnenie/ in the seven languages: the solar eclipse of 2 August 2027 by city (25 Dec 2026, owner; NEXT_TASK.md,
// section 18.3: in the week of the eclipse of 12 Aug 2026 it was searched about 11 times as much as the full moon at its best).
// The address has no year. Numbers: eclipse-2027.json (tools/astro/eclipse_2027.py, computed once), texts: text-eclipse.js.
//   node .github/scripts/build-eclipse.js        (by hand; nothing on the page changes by itself)
const I18N = require('./i18n.js');
const DATA = require('./eclipse-2027.json');
const TEXT = require('./text-eclipse.js');
const ZONES = require('./europe-zones.js');
const Photos = require('./photos.js');
const { PLACES } = require('./places.js');
const { page, write } = require('./build-pages.js');

const URL_PATH = '/nebeto/zatamnenie/';
const L = I18N.localUrl;
const slugOf = place => place.url.split('/').filter(Boolean).pop();
const HOME = {
  bg: ['sofia', 'plovdiv', 'varna', 'burgas', 'ruse', 'stara-zagora', 'pleven', 'blagoevgrad', 'veliko-tarnovo', 'smolyan', 'kardzhali', 'vidin'],
  en: ['london', 'birmingham', 'manchester', 'edinburgh', 'glasgow', 'cardiff', 'belfast', 'dublin', 'cork', 'galway'],
  de: ['berlin', 'hamburg', 'munich', 'cologne', 'frankfurt', 'stuttgart', 'dresden', 'vienna', 'graz', 'zurich', 'bern'],
  fr: ['paris', 'marseille', 'lyon', 'toulouse', 'nice', 'bordeaux', 'brussels', 'liege', 'geneva'],
  es: ['madrid', 'barcelona', 'valencia', 'seville', 'malaga', 'bilbao', 'palma'],
  it: ['rome', 'milan', 'naples', 'turin', 'florence', 'venice', 'palermo'],
  nl: ['amsterdam', 'rotterdam', 'the-hague', 'utrecht', 'eindhoven', 'brussels', 'antwerp', 'ghent', 'bruges']
};
const TOTAL = [['ceuta', { bg: 'Сеута' }, 'Ceuta'], ['tarifa', { bg: 'Тарифа' }, 'Tarifa'], ['gibraltar', { bg: 'Гибралтар', it: 'Gibilterra' }, 'Gibraltar'],
  ['marbella', { bg: 'Марбеля' }, 'Marbella'], ['cadiz', { bg: 'Кадис', fr: 'Cadix', it: 'Cadice' }, 'Cádiz']];

function pageOf(lang) {
  const T = TEXT[lang];
  const at = (iso, zone) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).format(new Date(Date.parse(iso) + 30000)); // to the nearest minute
  const pctText = pct => (['de', 'fr', 'es'].includes(lang) ? `${pct} %` : `${pct}%`);
  const facts = (d, zone) => ({ start: at(d.start, zone), max: at(d.max, zone), end: at(d.end, zone), pct: Math.min(99, Math.round(d.pct)), total: Math.round(d.total / 60) });
  const zoneOf = place => (place.country === 'BG' ? 'Europe/Sofia' : ZONES[place.country]);
  const cover = f => (f.total ? `${T.total}, ${T.about(f.total)}` : pctText(f.pct));
  const places = PLACES.map(place => ({ place, slug: slugOf(place), name: place.name[lang], f: DATA[place.url] && facts(DATA[place.url], zoneOf(place)) }));
  // bg: the long headings pushed the last column off a phone screen
  const short = lang === 'bg' ? { max: 'Макс.', pct: 'Закрито' } : T;
  const row = (name, f, last = cover(f)) => `          <tr><td>${name}</td><td>${f.start}</td><td>${f.max}</td><td>${f.end}</td><td>${last}</td></tr>`;
  const table = (rows, last = short.pct) => `<div class="table-scroll">
      <table class="kp-table">
        <thead><tr>${[T.pick, T.start, short.max, T.end, last].map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
${rows.join('\n')}
        </tbody>
      </table>
      </div>`;
  const find = slug => { const p = places.find(x => x.slug === slug); if (!p || !p.f) throw new Error(`no eclipse data for ${slug}`); return p; };
  const home = find(T.home), c = { city: home.name, ...home.f };
  const sorted = [...places].sort((a, b) => a.name.localeCompare(b.name, I18N.LOCALE[lang]));
  const options = sorted.map(p => `<option value="${p.f ? [p.f.start, p.f.max, p.f.end, cover(p.f)].join('|') : `–|–|–|${T.none}`}"${p === home ? ' selected' : ''}>${I18N.esc(p.name)}</option>`).join('');
  const url = L(lang, URL_PATH);
  const event = { '@context': 'https://schema.org', '@type': 'Event', name: T.schema, startDate: DATA[home.place.url].start.replace('Z', '+00:00'), endDate: DATA[home.place.url].end.replace('Z', '+00:00'),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled', location: { '@type': 'Place', name: home.name, address: { '@type': 'PostalAddress', addressCountry: home.place.country, addressLocality: home.name } },
    description: T.description(c), isAccessibleForFree: true, image: Photos.imageObject('eclipse').url, url: `https://weatherpulse.eu${url}` };
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Weather Pulse', '/'], [I18N.NAV[lang].sky || T.sky.replace(' →', ''), '/nebeto/'], [T.crumb, URL_PATH]].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `https://weatherpulse.eu${L(lang, u)}` })) };
  return page({
    url: URL_PATH, lang, multi: true, premium: true, langs: I18N.LANGS,
    title: T.title,
    description: I18N.esc(T.description(c)),
    jsonLd: `  <script type="application/ld+json">${JSON.stringify(crumbs)}</script>\n  <script type="application/ld+json">${JSON.stringify(event)}</script>\n` + Photos.webPageJson('eclipse', url, T.h1, lang),
    scripts: '<script src="/js/eclipse.js?v=1" defer></script>\n',
    body: `    <p class="breadcrumbs"><a href="${L(lang, '/nebeto/')}">${T.sky.replace(' →', '')}</a> › ${T.crumb}</p>
    <h1>${T.h1}</h1>
    <p class="storm-intro">${T.lead(c)}</p>
    <section class="info-card" id="eclipsePick">
      <h2>${T.pickH}</h2>
      <p><label for="eclipseCity">${T.pick}:</label> <select id="eclipseCity" style="font:inherit;font-size:16px;padding:10px 12px;border-radius:10px;max-width:100%;border:1px solid var(--card-border,#555);background:var(--card-bg,#16213e);color:inherit">${options}</select></p>
      <table class="kp-table"><tbody id="eclipseFacts" aria-live="polite">
        <tr><th scope="row">${T.start}</th><td>${home.f.start}</td></tr>
        <tr><th scope="row">${T.max}</th><td>${home.f.max}</td></tr>
        <tr><th scope="row">${T.end}</th><td>${home.f.end}</td></tr>
        <tr><th scope="row">${T.pct}</th><td>${cover(home.f)}</td></tr>
      </tbody></table>
      <p class="storm-updated">${T.local}</p>
    </section>
    <section class="info-card">
      <h2>${T.safeH}</h2>
      <ul>
${T.safe.map(x => `        <li>${x}</li>`).join('\n')}
      </ul>
    </section>
    <section class="info-card">
      <h2>${T.homeH}</h2>
      ${table(HOME[lang].map(slug => { const p = find(slug); return row(p.name, p.f); }))}
      <p class="storm-updated">${T.local}</p>
    </section>
    ${Photos.figure('eclipse', lang)}
    <section class="info-card">
      <h2>${T.totalH}</h2>
      <p>${T.totalP}</p>
      ${table([...TOTAL.map(([key, names, name]) => [names[lang] || name, facts(DATA.extra[key], 'Europe/Madrid')]), [find('malaga').name, find('malaga').f]].map(([name, f]) => row(name, f, `~${f.total} ${lang === 'bg' ? 'мин' : 'min'}`)), T.total)}
      <p class="storm-updated">${T.local}</p>
    </section>
    <section class="info-card">
      <h2>${T.noteH}</h2>
      <p>${T.note}</p>
    </section>
    <p class="city-actions">
      <a class="btn" href="${L(lang, '/nebeto/')}">${T.sky}</a>
      <a class="btn" href="${L(lang, '/luna/')}">${T.moon}</a>
    </p>`
  });
}
I18N.LANGS.forEach(lang => write(L(lang, URL_PATH).slice(1), pageOf(lang)));
console.log(`Wrote ${URL_PATH} in ${I18N.LANGS.length} languages (${PLACES.length} places).`);
