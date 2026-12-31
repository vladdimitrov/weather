// Writes the translations of the hand-written pages as pages of their own, so search
// engines see them in every language:
//   /  ->  /en/, /de/, /it/, /es/
//   /magnitni-buri/  ->  /en/magnitni-buri/, /de/magnitni-buri/ ...
//   /weather/, /maps/, /holliday_calendar/  ->  /en/weather/, /de/maps/ ...
// The Bulgarian pages stay written by hand and are the templates. The texts are the ones the
// pages already use in the browser:
//   home:    homepageTranslations in /index.html
//   storms:  PAGE and T in /js/storm-page.js
//   menu:    navTexts in /js/mobile-nav.js
// Home and storms are translated completely in the HTML. The forecast, maps and holiday pages
// get their own address, title, description, heading and menu (text-main.js and the
// dictionaries of their scripts); the rest of the page is translated by its scripts when it
// opens, as before.
// Run after changing any of these pages or texts:
//   node .github/scripts/build-main.js, then build-sitemap.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const I18N = require('./i18n.js');
const APP_TEXT = require('./text-main.js');
const TodayPanel = require('./text-panel.js');
const Photos = require('./photos.js');
const Channels = require('./channels.js');
const KpAnswer = require('./kp-answer.js');
// the Kp box of the translations, in the place it had before the Bulgarian page got its answer block (kp-answer.js)
const KP_NOW = `    <div class="kp-forecast storm-now" id="stormNow">
      <h2 data-i18n="kpNow">Kp индекс сега</h2>
      <p class="storm-loading" data-i18n="loading">Зареждане…</p>
    </div>

`;
const Aurora = require('./aurora-head.js');
const StormPages = require('./build-storm-pages.js');
const STORMS = require('./storms-data.json');
// The block with the channels (channels.js) of a Bulgarian page, written again from the addresses in channels.js
function refreshChannels(file, cls) {
  const html = read(file);
  const next = html.replace(Channels.MARKS, () => `    ${Channels.block(cls)}`);
  if (next !== html) fs.writeFileSync(path.join(ROOT, file), next);
}

const ROOT = process.cwd();
const SITE = 'https://weatherpulse.eu';
const TARGETS = I18N.LANGS.filter(lang => lang !== 'bg');
// The home page also exists in Romanian (text-ro.js: the ski resorts first); the other pages here do not
const HOME_TARGETS = [...TARGETS, 'ro'];
// Pages this script writes; links to them (and to every page that already has a translation) follow the language
const OWN = ['/', '/magnitni-buri/', '/weather/', '/maps/', '/holliday_calendar/'];

const RO_RESORTS = require('./text-ro.js').RESORTS;
// The Bulgarian menu, home page and tool page lead to /praznici/ (holidays of Bulgaria) and /praznici/darzhavi/
// (the calendar of other countries). The translations keep /<lang>/holliday_calendar/ as before: their
// templates get the old link back, and the tool template is the Bulgarian page at its new address.
const TEMPLATE_FILE = { '/holliday_calendar/': 'praznici/darzhavi/index.html' };
const holidaysLinkBack = html => html
  .replace('href="/praznici/" class="nav-link" data-nav="holidays"', 'href="/holliday_calendar/" class="nav-link" data-nav="holidays"')
  .replace('href="/praznici/" class="orbit-button" id="holliday-calendar-btn"', 'href="/holliday_calendar/" class="orbit-button" id="holliday-calendar-btn"')
  .replace('class="hx-sm hx-holidays" href="/praznici/"', 'class="hx-sm hx-holidays" href="/holliday_calendar/"');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const esc = I18N.esc;

// The source of "const <name> = { ... };" in a script (closed at the same indentation)
function declaration(source, name, file) {
  const match = source.match(new RegExp(`^([ \\t]*)const ${name} = \\{[\\s\\S]*?^\\1\\};`, 'm'));
  if (!match) throw new Error(`${file}: "const ${name} = {" not found`);
  return match[0];
}
const evaluate = (code, names) => vm.runInNewContext(`${code}\n({ ${names.join(', ')} })`);

// Replace exactly once, or stop: a template that changed must not give a half-translated page
function once(html, pattern, replacement, what) {
  let count = 0;
  const result = html.replace(pattern, (...args) => { count++; return typeof replacement === 'function' ? replacement(...args) : replacement; });
  if (count !== 1) throw new Error(`${what}: expected 1 match, found ${count}`);
  return result;
}

// Text of the element with this attribute value (elements with plain text inside)
const setText = (html, attribute, value, text, what) =>
  once(html, new RegExp(`(<(\\w+)\\b[^>]*\\b${attribute}="${value}"[^>]*>)[\\s\\S]*?(</\\2>)`), (m, open, tag, close) => open + esc(text) + close, what);

// ---- What every translated page needs ----
// pending: the body is still Bulgarian in the HTML and is translated by the page's scripts
// (hidden until then: html.i18n-pending, removed by /js/mobile-nav.js)
function common(html, lang, url, { title, ogTitle, description, source, pending = false }) {
  const pageUrl = I18N.localUrl(lang, url);
  // the template's class (html.premium: css/premium.css) stays
  html = once(html, /<html lang="bg"( class="[^"]*")?((?: data-[a-z]+="[^"]*")*)>/, (m, cls, data) => `<html lang="${lang}"${cls || ''}${data || ''} data-page-lang="${lang}">`, 'html tag');
  html = once(html, '<head>\n', `<head>\n  <!-- Generated by .github/scripts/build-main.js from ${source}; edit that page or its texts, not this file -->\n`, 'head');
  html = once(html, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`, 'title');
  html = once(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${SITE}${pageUrl}" />`, 'canonical');
  html = once(html, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`, 'description');
  html = once(html, /<meta property="og:locale" content="[^"]*">/, `<meta property="og:locale" content="${I18N.OG_LOCALE[lang]}">`, 'og:locale');
  html = once(html, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(ogTitle)}">`, 'og:title');
  html = once(html, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`, 'og:description');
  html = once(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE}${pageUrl}">`, 'og:url');
  // The share cards with today's values (images/cards/) are drawn in Bulgarian only
  html = html.replace(/\/images\/cards\/[\w-]+\.png/g, '/images/og-image.png?v=3');
  // The Bulgarian page sends visitors to their language; a translation remembers its own
  html = once(html, /  <script>\n    \(function\(\) \{\n      \/\/ Bulgarian original\.[\s\S]*?<\/script>/, `  <script>
    (function() {
      // Translated page: the language of the page is the language of the site from now on
      try { localStorage.setItem('selectedLanguage', '${lang}'); } catch (e) { /* storage blocked */ }${pending ? `
      // Hidden until the scripts have translated the Bulgarian HTML (no flash of Bulgarian text)
      document.documentElement.classList.add('i18n-pending');` : ''}
    })();
  </script>`, 'language script');

  // Menu and other links marked with data-nav
  html = html.replace(/(<(\w+)\b[^>]*\bdata-nav="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, key, close) => {
    if (!NAV[key] || !NAV[key][lang]) throw new Error(`mobile-nav.js: no "${key}" text in ${lang}`);
    return open + esc(NAV[key][lang]) + close;
  });
  // Links to pages that exist in this language (Romanian: its own pages, else the English page)
  html = html.replace(/href="(\/[^"?#]*\/|\/)([?#][^"]*)?"/g, (m, page, rest = '') => {
    if (lang === 'ro') {
      if (I18N.hasRo(page)) return `href="${I18N.localUrl('ro', page)}${rest}"`;
      return OWN.includes(page) || fs.existsSync(path.join(ROOT, 'en', page, 'index.html')) ? `href="/en${page}${rest}"` : m;
    }
    // Polish: the storm pages (i18n.js, hasPl), else the English page
    if (lang === 'pl') {
      if (I18N.hasPl(page)) return `href="${I18N.localUrl('pl', page)}${rest}"`;
      return OWN.includes(page) || fs.existsSync(path.join(ROOT, 'en', page, 'index.html')) ? `href="/en${page}${rest}"` : m;
    }
    const translated = OWN.includes(page) || fs.existsSync(path.join(ROOT, I18N.localUrl(lang, page), 'index.html'));
    return translated ? `href="${I18N.localUrl(lang, page)}${rest}"` : m;
  });
  html = html.replace(/alt="Лого"/g, `alt="${I18N.LOGO_ALT[lang]}"`);
  // Plain links to the other language versions (the Bulgarian page lists the six translations)
  const block = new RegExp(`  ${I18N.LANG_LINKS_START}[\\s\\S]*?${I18N.LANG_LINKS_END}\\n`);
  html = once(html, block, I18N.langLinks(lang, Object.fromEntries(I18N.langsFor(url).map(code => [code, I18N.localUrl(code, url)]))), 'language links');
  return html;
}

// Cyrillic left in the visible page (outside scripts and comments) means a text was missed
function leftovers(html, file) {
  // (the language links name each language in its own language: "Български")
  const visible = html.replace(new RegExp(`${I18N.LANG_LINKS_START}[\\s\\S]*?${I18N.LANG_LINKS_END}`), '')
    .replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const lines = visible.split('\n').filter(line => /[Ѐ-ӿ]/.test(line));
  if (lines.length) throw new Error(`${file}: Bulgarian text left in the page:\n  ${lines.map(line => line.trim().slice(0, 120)).join('\n  ')}`);
}

function write(url, lang, html, complete = true) {
  const file = path.join(I18N.localUrl(lang, url).slice(1), 'index.html');
  if (complete) leftovers(html, file);
  fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, file), html);
}

const NAV = evaluate(declaration(read('js/mobile-nav.js'), 'navTexts', 'js/mobile-nav.js'), ['navTexts']).navTexts;
// The menu writes the French, Dutch and Romanian addresses in the browser: its words must be those of i18n.js
const LOCAL_WORDS = evaluate(declaration(read('js/mobile-nav.js'), 'localWords', 'js/mobile-nav.js'), ['localWords']).localWords;
Object.entries(LOCAL_WORDS).forEach(([lang, words]) => Object.entries(words).forEach(([bg, word]) => {
  if (I18N.SLUGS[lang][bg] !== word) throw new Error(`js/mobile-nav.js: localWords.${lang}['${bg}'] is "${word}", i18n.js has "${I18N.SLUGS[lang][bg]}"`);
}));

// ---- Home ----
function home() {
  refreshChannels('index.html', 'home-cities');
  const template = holidaysLinkBack(read('index.html')).replace(/^.*class="nav-link"[^\n]*data-bg-page[^\n]*\n/gm, '');
  const texts = evaluate(
    ['homepageTranslations', 'elements', 'titles'].map(name => declaration(template, name, 'index.html')).join('\n'),
    ['homepageTranslations', 'elements', 'titles']);

  HOME_TARGETS.forEach(lang => {
    const T = texts.homepageTranslations[lang];
    if (!T || !T.metaDescription) throw new Error(`index.html: homepageTranslations.${lang}.metaDescription is missing`);
    const title = `Weather Pulse – ${T.heroTitle}`;
    let source = template;
    if (lang === 'ro') {
      // the ski resorts block of the Bulgarian page, written for Romanian (the other languages leave it out)
      source = once(template, /    <!-- bg-only:start \(build-main\.js leaves this block out of the translations\) -->\n    <section class="home-cities">\n      <h2>Ски курорти[\s\S]*?<!-- bg-only:end -->\n/, `    <section class="home-cities">
      <h2>Stațiuni de schi – zăpadă pe pârtii</h2>
      <div class="city-links">
${RO_RESORTS.map(slug => `        <a href="/vremeto/${slug}/" class="recent-place">${I18N.latinName('ro', slug)}</a>`).join('\n')}
        <a href="/kurorti/" class="recent-place">Toate stațiunile →</a>
      </div>
    </section>
`, 'Romanian ski block');
    }
    let html = common(source, lang, '/', { title, ogTitle: title, description: T.metaDescription, source: '/index.html' });

    // the same elements updateHomepageContent() fills in the browser
    Object.entries(texts.elements).forEach(([id, key]) => {
      if (T[key] && html.includes(`id="${id}"`)) html = setText(html, 'id', id, T[key], `#${id}`);
    });
    Object.entries(texts.titles).forEach(([selector, key]) => {
      const attribute = selector[0] === '#' ? `id="${selector.slice(1)}"` : `class="${selector.slice(1)}"`;
      html = once(html, new RegExp(`(<\\w+\\b[^>]*\\b${attribute}[^>]*\\btitle=")[^"]*"|(<\\w+\\b[^>]*\\btitle=")[^"]*("[^>]*\\b${attribute})`),
        (m, before, before2, after) => (before ? `${before}${esc(T[key])}"` : `${before2}${esc(T[key])}${after}`), selector);
    });
    // tiles that lead to Bulgarian-only pages (tomorrow, UV, pollen, passes, widget) exist only in the Bulgarian home page
    html = html.replace(/[ \t]*<a [^>]*\bdata-bg-only\b[^>]*>[\s\S]*?<\/a>\n/g, '');
    // data-bg-page: a link to a Bulgarian-only page that stays visible for Bulgarians abroad (data-bg-only is hidden outside Bulgaria)
    html = html.replace(/ ?<a [^>]*\bdata-bg-page\b[^>]*>[\s\S]*?<\/a>/g, '');
    // data-intl-only: links the Bulgarian page has elsewhere (hidden there by css/home2.css), shown in the translations
    html = html.replace(/[ \t]*<!-- data-intl-only:[^\n]*-->\n/g, '').replace(/ data-intl-only\b/g, '');
    // and the ski resorts and Greece block (links to Bulgarian-only texts)
    html = html.replace(/[ \t]*<!-- bg-only:start[\s\S]*?<!-- bg-only:end -->\n/g, '');
    // Bulgarian cities: Latin names and the translated city pages
    html = html.replace(/href="vremeto\/([a-z-]+)\/"([^>]*)>[^<]*</g, (m, slug, attributes) => `href="${I18N.localUrl(lang, `/vremeto/${slug}/`)}"${attributes}>${esc(I18N.latinName(lang, slug))}<`);
    html = once(html, /<script type="application\/ld\+json">[^<]*<\/script>/,
      `<script type="application/ld+json">${JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'Weather Pulse', alternateName: ['WeatherPulse', 'weatherpulse.eu'], url: `${SITE}/${lang}/`, inLanguage: lang, publisher: { '@id': `${SITE}/#organization` } },
          { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'Weather Pulse', url: `${SITE}/`, logo: `${SITE}/images/icons/icon-512.png` }
        ]
      })}</script>`, 'JSON-LD');
    write('/', lang, html);
  });
}

// ---- Magnetic storms ----
// The forecast table written every morning by build-storms.js (between two comment marks in
// #stormForecast) is in the language of each page: the Bulgarian one is taken out of the
// template and every translation keeps its own
const KP_BLOCK = /<div class="kp-forecast" id="stormForecast">(<!-- kp-forecast:start -->[\s\S]*?<!-- kp-forecast:end -->)<\/div>/;
const KP_EMPTY = '<div class="kp-forecast" id="stormForecast" hidden></div>';

function storms() {
  // The panel "Днес в WeatherPulse" (text-panel.js) of the Bulgarian page is written here too, and each translation
  // gets its own (a placeholder keeps the links of the template from being rewritten by common())
  const bgFile = 'magnitni-buri/index.html';
  refreshChannels(bgFile, 'kp-forecast');
  const bgPage = read(bgFile).replace(TodayPanel.MARKS, () => TodayPanel.panel({ lang: 'bg', topic: 'storms' }));
  if (bgPage !== read(bgFile)) fs.writeFileSync(path.join(ROOT, bgFile), bgPage);
  // (the Bulgarian title and description with the Kp of the day sit between volatile marks: build-storms.js)
  const template = holidaysLinkBack(read(bgFile)).replace(/[ \t]*<!-- storm-date:start -->[\s\S]*?<!-- storm-date:end -->\n/, '').replace(/\n *<!-- full-moon:start -->[\s\S]*?<!-- full-moon:end -->/, '').replace(TodayPanel.MARKS, '<!--TODAY-PANEL-->').replace(Channels.MARKS, '').replace(KP_BLOCK, KP_EMPTY)
    .replace(KpAnswer.MARKS, '').replace(KpAnswer.GAUGE, '').replace(/(<p class="storm-intro" data-i18n="intro">[\s\S]*?<\/p>\n\n)/, (m, intro) => intro + KP_NOW)
    .replace(/<!-- volatile -->(<title>[^<]*<\/title>|<meta (?:name="description"|property="og:(?:title|description)") content="[^"]*">)<!-- \/volatile -->/g, '$1');
  if (!KpAnswer.MARKS.test(read(bgFile))) throw new Error('magnitni-buri/index.html: the kp-now block was not found');
  const script = read('js/storm-page.js');
  const { PAGE, T } = evaluate(`${declaration(script, 'PAGE', 'js/storm-page.js')}\n${declaration(script, 'T', 'js/storm-page.js')}`, ['PAGE', 'T']);
  const text = (group, key, lang) => {
    if (!group[key] || !group[key][lang]) throw new Error(`js/storm-page.js: no "${key}" text in ${lang}`);
    return group[key][lang];
  };

  // Polish since 16 Dec 2026 (owner): the storm pages only
  [...TARGETS, 'ro', 'pl'].forEach(lang => {
    const ogTitle = text(PAGE, 'title', lang).replace(/ \| Weather Pulse$/, '');
    const title = I18N.withBrand(ogTitle);
    let html = common(template, lang, '/magnitni-buri/', {
      title, ogTitle, description: text(PAGE, 'description', lang), source: '/magnitni-buri/index.html'
    });
    html = html.replace(/(<(\w+)\b[^>]*\bdata-i18n="(\w+)"[^>]*>)[\s\S]*?(<\/\2>)/g, (m, open, tag, key, close) => open + esc(text(PAGE, key, lang)) + close);
    // links to Bulgarian-only pages (the research on health)
    html = html.replace(/[ \t]*<!-- bg-only:start[\s\S]*?<!-- bg-only:end -->\n/g, '');
    // the picture for Google's thumbnail in the language of the page (photos.js, 15 Dec 2026)
    html = once(html, /(<!-- photo:start[^>]*-->\n)[\s\S]*?(\n[ \t]*<!-- photo:end -->)/, (m, open, close) => `${open}      ${Photos.figure('aurora', lang)}${close}`, 'storm photo');
    html = once(html, '</head>', () => Photos.webPageJson('aurora', I18N.localUrl(lang, '/magnitni-buri/'), ogTitle, lang) + '</head>', 'storm photo JSON-LD');
    html = once(html, '<!--TODAY-PANEL-->', () => TodayPanel.panel({ lang, topic: 'storms' }), 'today panel');
    // texts the script writes when it runs
    html = setText(html, 'id', 'stormAlertsButton', text(T, 'alertsOn', lang), 'alerts button');
    html = setText(html, 'id', 'copyWidgetCode', text(T, 'copy', lang), 'copy button');
    const widgetName = esc(text(T, 'widgetName', lang));
    html = once(html, /(<textarea id="widgetCode"[^>]*>)[^<]*(<\/textarea>)/, (m, open, close) =>
      // the iframe and under it a plain link with the brand as its text (a link inside an iframe is not a link of the page)
      `${open}&lt;div style="max-width:320px"&gt;&lt;iframe src="${SITE}/widget/kp.html?lang=${lang}" width="320" height="190" style="border:0;max-width:100%" title="${widgetName}" loading="lazy"&gt;&lt;/iframe&gt;&lt;p style="margin:4px 0 0;font:12px/1.4 sans-serif"&gt;${{ en: 'Data', de: 'Daten', it: 'Dati', es: 'Datos', fr: 'Données', nl: 'Gegevens', ro: 'Date', pl: 'Dane' }[lang] || 'Data'}: &lt;a href="${SITE}${I18N.localUrl(lang, '/magnitni-buri/')}"&gt;WeatherPulse&lt;/a&gt;&lt;/p&gt;&lt;/div&gt;${close}`, 'widget code');
    html = once(html, /(<iframe id="widgetPreview" src=")[^"]*("[^>]* title=")[^"]*"/, (m, a, b) => `${a}/widget/kp.html?lang=${lang}${b}${widgetName}"`, 'widget preview');
    // The questions and answers of the page as FAQ data
    const faq = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: lang,
      mainEntity: [1, 2, 3, 4, 5].map(n => ({
        '@type': 'Question',
        name: text(PAGE, `q${n}`, lang),
        acceptedAnswer: { '@type': 'Answer', text: text(PAGE, `a${n}`, lang).replace(/:$/, '.') }
      }))
    };
    html = once(html, /<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">\n${JSON.stringify(faq, null, 2)}\n  </script>`, 'JSON-LD');
    const file = path.join(ROOT, I18N.localUrl(lang, '/magnitni-buri/'), 'index.html');
    const written = fs.existsSync(file) ? read(path.join(I18N.localUrl(lang, '/magnitni-buri/').slice(1), 'index.html')).match(KP_BLOCK) : null;
    if (written) html = once(html, KP_EMPTY, written[0], 'forecast block');
    // de, nl, en: the aurora question while a strong storm is forecast (aurora-head.js; build-storms.js writes the same)
    html = Aurora.hub(html, lang, StormPages.auroraDays(lang, STORMS.days || []), { title, ogTitle, description: text(PAGE, 'description', lang) });
    write('/magnitni-buri/', lang, html);
  });
}

// ---- Forecast, maps, holiday calendar ----
function apps() {
  // the headings the scripts of the pages put there
  const dictionary = (file, key) => {
    const { translations } = evaluate(declaration(read(file), 'translations', file), ['translations']);
    return lang => {
      if (!translations[lang] || !translations[lang][key]) throw new Error(`${file}: no "${key}" text in ${lang}`);
      return translations[lang][key];
    };
  };
  const HEADING = {
    '/weather/': dictionary('weather/language-switcher.js', 'title'),
    '/maps/': dictionary('maps/js/language-switcher.js', 'mapsTitle'),
    '/holliday_calendar/': dictionary('language-switcher.js', 'holidayCalendarTitle')
  };
  Object.keys(HEADING).forEach(url => {
    const template = holidaysLinkBack(read(TEMPLATE_FILE[url] || `${url.slice(1)}index.html`))
      .replace(/[ \t]*<!-- bg-only:start[\s\S]*?<!-- bg-only:end -->\n\n?/g, '');
    TARGETS.forEach(lang => {
      const T = APP_TEXT[url][lang];
      if (!T || !T.title || !T.description) throw new Error(`text-main.js: no texts for ${url} in ${lang}`);
      const title = I18N.withBrand(T.title);
      let html = common(template, lang, url, { title, ogTitle: title, description: T.description, source: `${url}index.html`, pending: true });
      html = once(html, /(<h1\b[^>]*>)[^<]*(<\/h1>)/, (m, open, close) => open + esc(HEADING[url](lang)) + close, 'h1');
      // The page and its place in the site as structured data, in the language of the page
      html = once(html, /<script type="application\/ld\+json">[^<]*<\/script>/, () => {
        const data = JSON.parse(template.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)[1]);
        const [web, crumbs] = data['@graph'];
        Object.assign(web, { name: T.title, url: `${SITE}${I18N.localUrl(lang, url)}`, inLanguage: lang });
        crumbs.itemListElement[0].item = `${SITE}/${lang}/`;
        Object.assign(crumbs.itemListElement[1], { name: T.title, item: `${SITE}${I18N.localUrl(lang, url)}` });
        return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
      }, 'JSON-LD');
      // the city links of /weather/: names in the Latin alphabet, as on the translated city pages
      if (url === '/weather/') {
        html = html.replace(/(<a href="\/[a-z]{2}\/(?:vremeto|meteo|weer|vremea)\/([a-z-]+)\/" class="recent-place">)[^<]*(<\/a>)/g, (m, open, slug, close) => open + esc(I18N.latinName(lang, slug)) + close);
      }
      write(url, lang, html, false);
    });
  });
}

home();
storms();
apps();
console.log(`Wrote /, /magnitni-buri/, /weather/, /maps/ and /holliday_calendar/ in ${TARGETS.join(', ')}.`);

// The sitemap: node .github/scripts/build-sitemap.js
