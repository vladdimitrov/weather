// Every city that has a page of its own (Bulgaria: /vremeto/<city>/, Europe: /europe/<country>/<city>/),
// with its name in the seven languages and the languages in which its page is indexed.
// Used for the "Nearby cities" links of the city pages and for /gradove/ (all cities).
const I18N = require('./i18n.js');
const CITIES = require('./bg-cities.js');
const COUNTRIES = require('./europe-data.js');
const NAMES = require('./europe-names.js');

// Translations of the city pages that are worth indexing. Bulgarian and English: every city.
// German, Italian, Spanish, French and Dutch: the cities of countries that speak the language and the big
// tourist places; nobody searches for "El tiempo en Vratsa" in Spanish.
const SPEAKERS = { DE: ['de'], AT: ['de'], CH: ['de', 'it', 'fr'], LU: ['de', 'fr'], IT: ['it'], ES: ['es'], FR: ['fr'], BE: ['fr', 'nl'], NL: ['nl'] };
const TOURIST_BG = ['sofia', 'plovdiv', 'varna', 'burgas', 'veliko-tarnovo', 'bansko', 'borovets', 'pamporovo', 'nesebar', 'sozopol',
  'slanchev-bryag', 'zlatni-pyasatsi', 'albena', 'primorsko', 'kiten', 'obzor', 'pomorie', 'balchik', 'chepelare', 'dobrinishte'];
const TOURIST_EUROPE = [
  'vienna', 'salzburg', 'innsbruck', 'brussels', 'bruges', 'dubrovnik', 'split', 'paphos', 'limassol', 'prague', 'copenhagen',
  'helsinki', 'rovaniemi', 'paris', 'nice', 'marseille', 'berlin', 'munich', 'athens', 'thessaloniki', 'heraklion', 'rhodes',
  'budapest', 'reykjavik', 'dublin', 'rome', 'milan', 'naples', 'florence', 'venice', 'valletta', 'budva', 'kotor', 'amsterdam',
  'ohrid', 'oslo', 'tromso', 'krakow', 'lisbon', 'porto', 'faro', 'funchal', 'bucharest', 'brasov', 'ljubljana', 'bled',
  'madrid', 'barcelona', 'seville', 'malaga', 'valencia', 'palma', 'stockholm', 'zurich', 'geneva', 'lucerne', 'london', 'edinburgh',
  'santorini', 'mykonos', 'istanbul'
];
// Places with a weekend page of their own (/vremeto/<city>/uikend/), where people search for the weekend. The
// other tourist places (TOURIST_BG) have the weekend as a block of their 10-day page (#uikend); their old weekend
// addresses redirect there (Nov 2026: the separate pages were thin and mostly not indexed)
const WEEKEND_PAGES = ['bansko', 'borovets', 'pamporovo', 'varna', 'slanchev-bryag'];
const weekendUrl = slug => (WEEKEND_PAGES.includes(slug) ? `/vremeto/${slug}/uikend/` : TOURIST_BG.includes(slug) ? `/vremeto/${slug}/10-dni/#uikend` : null);
// Resorts that Bulgarians and Germans look for, Italians and Spaniards hardly: Bulgarian, English, German
const GERMAN_TOURIST = [
  'kavala', 'thassos', 'keramoti', 'alexandroupoli', 'asprovalta', 'stavros', 'olympiada', 'ouranoupoli', 'nikiti', 'neos-marmaras',
  'hanioti', 'kallithea', 'paralia-katerinis', 'kalambaka', 'parga', 'corfu', 'lefkada', 'kefalonia', 'zakynthos', 'nafplio', 'chania', 'kos',
  'edirne', 'canakkale', 'izmir', 'kusadasi', 'didim', 'bodrum', 'marmaris', 'fethiye', 'kemer', 'antalya', 'belek', 'side', 'alanya', 'goreme'
];
const ALL = I18N.LANGS;
const BASIC = ['bg', 'en'];
const bgIndexed = slug => { const base = TOURIST_BG.includes(slug) ? ALL : BASIC; return I18N.RO_URLS.includes(`/vremeto/${slug}/`) ? [...base, 'ro'] : base; };
// Abroad, the translations are indexed for Greece only (Nov 2026): the English, German, Italian, Spanish, French and
// Dutch pages of the other countries had 7 clicks in 28 days at positions 27–58 and most of them were never indexed
// ("crawled/discovered – not indexed"), so they are noindex, out of the sitemap and without hreflang; they still exist
// for visitors and the language switcher. Bulgarian stays everywhere (Bulgarians abroad). Exception: the Spanish
// page of Dublin, which has the impressions of "clima" (Search Console, Nov 2026).
const FOREIGN_COUNTRIES = ['GR'];
// Dutch Rome and Madrid, 24 Dec 2026 (owner): Google keeps showing their noindex pages, and Google Trends has a steady
// search for them in the Netherlands ("weer malaga" 49, "weer madrid" 23, "weer rome" 22; Faro 6, Oslo 5, Rovaniemi 1: not made)
// 25 Dec 2026 (owner: "Да не ги крием от гоогле повече", every hidden page with potential): the noindex pages that Google
// shows for the name of the place and people click (Search Console, 3 months). Not the English Dnipro, Graz, Banja Luka
// and Podgorica or the Spanish Larnaca: thousands of impressions, but for "weather", "tiempo", 0 clicks
const KEEP_FOREIGN = {
  'IE/dublin': ['es'], 'ES/malaga': ['nl'], 'ES/madrid': ['nl'], 'IT/rome': ['nl'],
  'FI/rovaniemi': ['nl'], 'NO/tromso': ['nl'], 'NO/oslo': ['nl'], 'PT/faro': ['nl'], 'HU/budapest': ['nl'],
  'ES/valencia': ['es', 'nl'], 'PT/porto': ['es', 'nl'], 'IS/reykjavik': ['es'], 'FR/marseille': ['fr'],
  // a trial after Google Trends (25 Dec 2026, owner), measured about 25 Jan 2027
  'ES/barcelona': ['nl'], 'ES/seville': ['nl'], 'PT/lisbon': ['nl'], 'AT/vienna': ['de'],
  // the holiday islands the Germans search most (Google Trends, 26 Dec 2026, owner)
  'ES/palma': ['de'], 'ES/tenerife': ['de'], 'ES/gran-canaria': ['de'], 'ES/fuerteventura': ['de']
};
// country pages: the French Switzerland ("meteo suisse", position 11)
const KEEP_COUNTRY = { CH: ['fr'] };
const europeIndexed = (code, slug) => (!FOREIGN_COUNTRIES.includes(code) ? ['bg', ...(KEEP_FOREIGN[`${code}/${slug}`] || [])]
  : TOURIST_EUROPE.includes(slug) ? ALL
  : [...new Set([...BASIC, ...(SPEAKERS[code] || []), ...(GERMAN_TOURIST.includes(slug) ? ['de'] : [])])].sort((a, b) => ALL.indexOf(a) - ALL.indexOf(b)));
// /europe/<country>/ and /europe/: indexed in all languages for Greece, in Bulgarian only for the rest
const europeCountryIndexed = code => (FOREIGN_COUNTRIES.includes(code) ? ALL : ['bg', ...(KEEP_COUNTRY[code] || [])]);
const EUROPE_HUB_INDEXED = ['bg'];

const bgName = (city, lang) => (lang === 'bg' ? city.name : I18N.latinName(lang, city.slug));
function europeName(city, lang) {
  const names = NAMES[city[0]];
  if (!names) throw new Error(`europe-names.js: no names for "${city[0]}"`);
  return lang === 'en' ? city[1] : names[['bg', 'de', 'it', 'es', 'fr', 'nl'].indexOf(lang)];
}

const PLACES = [
  ...CITIES.map(city => ({
    country: 'BG', url: `/vremeto/${city.slug}/`, lat: city.lat, lon: city.lon,
    name: Object.fromEntries(ALL.map(lang => [lang, bgName(city, lang)])), indexed: bgIndexed(city.slug)
  })),
  ...COUNTRIES.flatMap(country => country.cities.map(city => ({
    country: country.code, countrySlug: country.slug, url: `/europe/${country.slug}/${city[0]}/`, lat: city[3], lon: city[4],
    name: Object.fromEntries(ALL.map(lang => [lang, europeName(city, lang)])), indexed: europeIndexed(country.code, city[0])
  })))
];

const distanceKm = (lat1, lon1, lat2, lon2) => {
  const rad = Math.PI / 180;
  const a = Math.sin((lat2 - lat1) * rad / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
};

// The closest city pages to a place: the nearest in the same country and the nearest across
// the border, each list nearest first
// (onlyIndexed: a language, to keep only the pages indexed in it)
const NEAR_KM = 800;
function nearby(lat, lon, url, country, onlyIndexed, keep) {
  const sorted = PLACES.filter(place => place.url !== url && (!onlyIndexed || place.indexed.includes(onlyIndexed)) && (!keep || keep(place)))
    .map(place => ({ place, km: Math.round(distanceKm(lat, lon, place.lat, place.lon)) }))
    .sort((a, b) => a.km - b.km);
  return {
    // not Mallorca and the Canary Islands (2 000 km) as "near" each other
    home: sorted.filter(item => item.place.country === country && item.km <= 1900).slice(0, 4),
    // across the border only within 800 km: an indexed exception page (the Dutch Málaga, the Spanish Dublin) has no
    // indexed neighbours in its language but Bulgaria and Greece, 2 400 km away (outside audit, 15 Dec 2026)
    abroad: sorted.filter(item => item.place.country !== country && item.km <= NEAR_KM).slice(0, 4)
  };
}

// Is the page of this address indexed in this language? For the links of indexed pages, which should
// point to indexed pages only (a link to a noindex page sends the crawler to a page it will not keep)
const byUrl = new Map(PLACES.map(place => [place.url, place]));
function isIndexed(url, lang) {
  const place = byUrl.get(url);
  if (place) return place.indexed.includes(lang);
  if (url === '/europe/') return EUROPE_HUB_INDEXED.includes(lang);
  const country = url.match(/^\/europe\/([^/]+)\/$/);
  if (country) { const found = COUNTRIES.find(item => item.slug === country[1]); if (found) return europeCountryIndexed(found.code).includes(lang); }
  return true;
}

module.exports = { PLACES, nearby, distanceKm, bgIndexed, europeIndexed, europeCountryIndexed, EUROPE_HUB_INDEXED, isIndexed, europeName, bgName, TOURIST_BG, WEEKEND_PAGES, weekendUrl };
