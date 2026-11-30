// The areas of the official warnings of the Greek weather service (ΕΜΥ / HNMS) in MeteoAlarm,
// with the names the feed uses for them (English and Greek), the Bulgarian and English names, and the area of
// each Greek place that has a page (europe-data.js). The warnings are per area, not per town: a
// page shows the warning of its area and says so.
const REGIONS = {
  epirus: { bg: 'Епир', en: 'Epirus', names: ['Epirus', 'Ήπειρο', 'Ήπειρος'] },
  'ionian-islands': { bg: 'Йонийските острови', en: 'the Ionian Islands', names: ['Ionion Islands', 'Ionian Islands', 'Νησιά Ιονίου'] },
  'west-sterea': { bg: 'Западна Стерея Елада', en: 'West Central Greece', names: ['West Sterea', 'Δυτική Στερεά'] },
  'west-makedonia': { bg: 'Западна Македония', en: 'West Macedonia', names: ['West Makedonia', 'West Macedonia', 'Δυτική Μακεδονία'] },
  'west-peloponnisos': { bg: 'Западен Пелопонес', en: 'West Peloponnese', names: ['West Peloponnisos', 'West Peloponnese', 'Δυτική Πελοπόννησο', 'Δυτική Πελοπόννησος'] },
  thessalia: { bg: 'Тесалия', en: 'Thessaly', names: ['Thessalia', 'Thessaly', 'Θεσσαλία'] },
  'central-makedonia': { bg: 'Централна Македония', en: 'Central Macedonia', names: ['Central Makedonia', 'Central Macedonia', 'Κεντρική Μακεδονία'] },
  'east-makedonia': { bg: 'Източна Македония', en: 'East Macedonia', names: ['East Makedonia', 'East Macedonia', 'Ανατολική Μακεδονία'] },
  thraki: { bg: 'Тракия', en: 'Thrace', names: ['Thraki', 'Thrace', 'Θράκη'] },
  attiki: { bg: 'Атика', en: 'Attica', names: ['Attiki', 'Attica', 'Αττική'] },
  'east-peloponnisos': { bg: 'Източен Пелопонес', en: 'East Peloponnese', names: ['East Peloponnisos', 'East Peloponnese', 'Ανατολική Πελοπόννησο', 'Ανατολική Πελοπόννησος'] },
  'east-sterea': { bg: 'Източна Стерея Елада и Евбея', en: 'East Central Greece and Evia', names: ['East Sterea', 'Ανατολική Στερεά'] },
  'ne-aegean': { bg: 'островите в Североизточно Егейско море', en: 'the North Aegean Islands', names: ['North East Aegean Islands', 'Νησιά Βορειοανατολικού Αιγαίου'] },
  kyklades: { bg: 'Цикладите', en: 'the Cyclades', names: ['Kyklades', 'Cyclades', 'Κυκλάδες'] },
  dodekanisa: { bg: 'Додеканезите', en: 'the Dodecanese', names: ['Dodekanisa Islands', 'Dodecanese', 'Δωδεκάνησα'] },
  kriti: { bg: 'Крит', en: 'Crete', names: ['Kriti', 'Crete', 'Κρήτη'] }
};

// The area of each Greek place (slug of europe-data.js). Asprovalta and Stavros are in the
// regional unit of Thessaloniki, Thassos and Keramoti in that of Kavala, Paralia Katerinis in Pieria.
const PLACES = {
  athens: 'attiki', thessaloniki: 'central-makedonia', patras: 'west-peloponnisos', heraklion: 'kriti', chania: 'kriti',
  rhodes: 'dodekanisa', kos: 'dodekanisa', santorini: 'kyklades', mykonos: 'kyklades',
  kavala: 'east-makedonia', thassos: 'east-makedonia', keramoti: 'east-makedonia', alexandroupoli: 'thraki',
  asprovalta: 'central-makedonia', stavros: 'central-makedonia', olympiada: 'central-makedonia', ouranoupoli: 'central-makedonia',
  nikiti: 'central-makedonia', 'neos-marmaras': 'central-makedonia', hanioti: 'central-makedonia', kallithea: 'central-makedonia',
  'paralia-katerinis': 'central-makedonia', kalambaka: 'thessalia', parga: 'epirus',
  corfu: 'ionian-islands', lefkada: 'ionian-islands', kefalonia: 'ionian-islands', zakynthos: 'ionian-islands',
  nafplio: 'east-peloponnisos'
};

// "Central Makedonia", "Κεντρική Μακεδονία", "East Sterea &amp; Evvoia" -> the id of the area
const plain = text => String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ΄]/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
function regionOfArea(name) {
  const text = plain(name);
  for (const [id, region] of Object.entries(REGIONS)) {
    if (region.names.some(n => text.startsWith(plain(n)))) return id;
  }
  return null;
}

module.exports = { REGIONS, PLACES, regionOfArea };
