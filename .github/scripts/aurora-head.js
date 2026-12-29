// "Polarlichter heute Abend?" / "Noorderlicht vanavond?" (25 Dec 2026, owner). Google Trends, 12 months: in Germany and the
// Netherlands the aurora is hardly searched, except in the week of a strong storm (18-24 Jan 2026: 100 and 74, against 19 for
// "магнитни бури" in Bulgaria). So while NOAA's 3-day forecast has Kp 6 or more (rounded) in the dark hours of tonight or
// tomorrow night, the German and Dutch storm hubs and the German pages of today and tomorrow ask that question in the title,
// answer it in the description and in one line on the page; all of it goes by itself when the forecast falls. No new pages.
// Only the forecast and where the aurora can be seen from about which Kp (the same limits as a5 in js/storm-page.js): no promise.
// English since 29 Dec 2026 (owner): the hub only, for the UK and Ireland, in UK time (ukDays() in build-storm-pages.js).
// Everything is between volatile marks and comes from storms-data.json, so build-main.js and build-storms.js write the same.
const LIMIT = 6;
const LANGS = ['de', 'nl', 'en'];
const LOCALE = { de: 'de-DE', nl: 'nl-NL', en: 'en-GB' };
const esc = text => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// the dark hours (local time) by the start of a 3-hour slot: 16:00-07:00 (UK: from the slot of 15:00), in May-August only 22:00-04:00
function darkSlots(days, index) {
  const day = days[index], next = days[index + 1];
  if (!day) return [];
  const month = Number(day.day.slice(5, 7)), summer = month >= 5 && month <= 8;
  const hour = slot => Number(slot[0].slice(0, 2));
  return [...(day.slots || []).filter(s => hour(s) >= (summer ? 22 : 15)), ...((next && next.slots) || []).filter(s => hour(s) <= (summer ? 2 : 4))];
}
// days: the days in Central European time (en: UK time); index 0 tonight, 1 tomorrow night. null: no strong storm in the dark hours
function night(days, index) {
  const top = darkSlots(days, index).reduce((best, slot) => (!best || slot[2] > best[2] ? slot : best), null);
  return top && Math.round(top[2]) >= LIMIT ? { index, day: days[index].day, kp: Math.round(top[2]), from: top[0], to: top[1] } : null;
}

const TEXT = {
  de: {
    when: ['heute Abend', 'morgen Abend'],
    where: kp => (kp >= 8 ? 'Polarlichter sind in ganz Deutschland, Österreich und der Schweiz möglich' : kp >= 7 ? 'Polarlichter sind in Nord- und Mitteldeutschland möglich, tief am Horizont auch weiter südlich' : 'Polarlichter sind vor allem in Norddeutschland möglich, tief am Nordhorizont'),
    short: kp => (kp >= 8 ? 'Möglich in ganz Deutschland, Österreich und der Schweiz' : kp >= 7 ? 'Möglich in Nord- und Mitteldeutschland, tief auch weiter südlich' : 'Möglich vor allem in Norddeutschland'),
    title: c => `Polarlichter ${c.when}? Sonnensturm Kp ${c.kp} am ${c.date}`,
    description: c => `Polarlichter ${c.when} (${c.date})? Die NOAA erwartet Kp ${c.kp}, am stärksten ${c.from}–${c.to} Uhr. ${c.short}.`,
    line: c => `<strong>Polarlichter ${c.when} (${c.date})?</strong> Die NOAA erwartet in der Nacht einen Kp-Index bis ${c.kp}, am stärksten zwischen ${c.from} und ${c.to} Uhr. ${c.where}: bei klarem Himmel, fern vom Stadtlicht, mit Blick nach Norden. Das ist eine Vorhersage; Stärke und Uhrzeit können sich ändern.`
  },
  nl: {
    when: ['vanavond', 'morgenavond'],
    where: kp => (kp >= 8 ? 'Noorderlicht is in heel Nederland en België mogelijk' : kp >= 7 ? 'Noorderlicht is in Nederland en België mogelijk, laag boven de noordelijke horizon' : 'De kans is klein: hooguit in het noorden van Nederland, laag boven de horizon'),
    short: kp => (kp >= 8 ? 'Mogelijk in heel Nederland en België' : kp >= 7 ? 'Mogelijk in Nederland en België, laag in het noorden' : 'Kleine kans, hooguit in het noorden van Nederland'),
    title: c => `Noorderlicht ${c.when}? Magnetische storm Kp ${c.kp} op ${c.date}`,
    description: c => `Noorderlicht ${c.when} (${c.date})? De NOAA verwacht Kp ${c.kp}, het sterkst tussen ${c.from} en ${c.to} uur. ${c.short}.`,
    line: c => `<strong>Noorderlicht ${c.when} (${c.date})?</strong> De NOAA verwacht in de nacht een Kp-index tot ${c.kp}, het sterkst tussen ${c.from} en ${c.to} uur. ${c.where}. Kies een donkere plek met een heldere hemel en vrij zicht op het noorden. Dit is een verwachting; sterkte en tijdstip kunnen veranderen.`
  },
  // BGS: Scotland, Northern Ireland and northern England have the best chance, further south only in the strongest storms
  en: {
    when: ['tonight', 'tomorrow night'],
    where: kp => (kp >= 8 ? 'The aurora may be visible across the UK and Ireland' : kp >= 7 ? 'The aurora may be visible in Scotland, Northern Ireland, northern England and the north of Ireland, and low on the northern horizon further south' : 'The best chance is in Scotland; in Northern Ireland and northern England it is small and low on the northern horizon'),
    short: kp => (kp >= 8 ? 'Possible across the UK and Ireland' : kp >= 7 ? 'Possible in Scotland, Northern Ireland and northern England' : 'Best chance in Scotland'),
    title: c => `Northern lights ${c.when}? Kp ${c.kp} storm forecast, UK and Ireland`,
    description: c => `Northern lights ${c.when} (${c.date})? NOAA forecasts Kp ${c.kp}, strongest ${c.from}–${c.to} UK time. ${c.short}.`,
    line: c => `<strong>Northern lights ${c.when} (${c.date})?</strong> NOAA forecasts a Kp index up to ${c.kp} during the night, strongest between ${c.from} and ${c.to} UK time. ${c.where}: with a clear sky, away from city lights, looking north. This is a forecast; the strength and the time can change.`
  }
};
// { title, description, line } of tonight or tomorrow night, or null. only: one night (the pages of today and tomorrow)
function aurora(lang, days, only) {
  if (!LANGS.includes(lang)) return null;
  const found = only === undefined ? night(days, 0) || night(days, 1) : night(days, only);
  if (!found) return null;
  const T = TEXT[lang];
  const c = { ...found, when: T.when[found.index], where: T.where(found.kp), short: T.short(found.kp), from: lang === 'en' ? found.from : String(Number(found.from.slice(0, 2))), to: lang === 'en' ? found.to : String(Number(found.to.slice(0, 2))), date: new Date(found.day + 'T12:00:00Z').toLocaleDateString(LOCALE[lang], { timeZone: 'UTC', day: 'numeric', month: 'long' }) };
  return { title: T.title(c), description: T.description(c), line: T.line(c) };
}

// The storm hub of a language: base = { title, ogTitle, description } of an ordinary day
const LINE = /[ \t]*<!-- volatile --><p class="storm-intro" id="auroraNow">[\s\S]*?<\/p><!-- \/volatile -->\n/;
function hub(html, lang, days, base) {
  if (!LANGS.includes(lang)) return html;
  const now = aurora(lang, days);
  const set = (pattern, tag) => {
    const marked = new RegExp(`(?:<!-- volatile -->)?${pattern.source}(?:<!-- /volatile -->)?`);
    if (!marked.test(html)) throw new Error(`aurora-head.js: ${pattern} not found (${lang})`);
    html = html.replace(marked, () => `<!-- volatile -->${tag}<!-- /volatile -->`);
  };
  set(/<title>[^<]*<\/title>/, `<title>${esc(now ? now.title : base.title)}</title>`);
  set(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(now ? now.description : base.description)}">`);
  set(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(now ? now.title : base.ogTitle)}">`);
  set(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(now ? now.description : base.description)}">`);
  html = html.replace(LINE, '');
  if (now) {
    const before = html;
    html = html.replace(/(<p class="storm-intro" data-i18n="intro">[\s\S]*?<\/p>\n)/, (m, p) => `${p}    <!-- volatile --><p class="storm-intro" id="auroraNow">${now.line}</p><!-- /volatile -->\n`);
    if (html === before) throw new Error(`aurora-head.js: the intro was not found (${lang})`);
  }
  return html;
}
module.exports = { aurora, hub, night, LANGS };
