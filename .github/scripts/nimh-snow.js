// Measured snow depth of NIMH (НИМХ) for the ski resort pages (12 Dec 2026, owner; CLAUDE.md).
//
// The snow depth of the models (Open-Meteo) is an average over a square of ~10 km and was far from the
// real snow (Bansko 6 cm by the model, 30 cm measured). NIMH publishes the daily measurements of its
// stations as open data: https://info.meteo.bg/openData/snow – a CSV per month, one line per station,
// one cell per day "precipitation|weather|snow cm" (the morning observation). Operational, unverified
// data: the pages name NIMH as the source and say so. Only stations in or next to a resort are used.
//
// load() reads the CSV of this month (and of the last month in the first days of a month), keeps the
// latest measurement of each station and saves it in nimh-snow.json, so that a day without an answer
// keeps the values of the day before, with their date.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'nimh-snow.json');
const URL = month => `https://info.meteo.bg/openData/static/csvs/mosv_snow_${month}.csv`;
const SOURCE = 'https://info.meteo.bg/openData/snow';
const MAX_AGE = 3;  // days: an older measurement is not shown

// station id -> its name in every language
const STATIONS = {
  61040: { bg: 'Банско (метеостанцията в града)', en: 'Bansko (weather station in the town)', de: 'Bansko (Wetterstation im Ort)', it: 'Bansko (stazione meteo in paese)', es: 'Bansko (estación meteorológica del pueblo)', fr: 'Bansko (station météo de la ville)', nl: 'Bansko (weerstation in het dorp)', ro: 'Bansko (stația meteo din oraș)' },
  64205: { bg: 'Черни връх (2290 м)', en: 'Cherni Vrah summit (2290 m)', de: 'Gipfel Tscherni Wrach (2290 m)', it: 'Cima Cherni Vrah (2290 m)', es: 'Cumbre Cherni Vrah (2290 m)', fr: 'Sommet Tcherni Vrah (2290 m)', nl: 'Top Tsjerni Vrah (2290 m)', ro: 'Vârful Cerni Vrăh (2290 m)' },
  64235: { bg: 'Самоков (на 9 км от Боровец)', en: 'Samokov (9 km from Borovets)', de: 'Samokow (9 km von Borowez)', it: 'Samokov (a 9 km da Borovets)', es: 'Samokov (a 9 km de Borovets)', fr: 'Samokov (à 9 km de Borovets)', nl: 'Samokov (9 km van Borovets)', ro: 'Samokov (la 9 km de Borovets)' },
  45120: { bg: 'Рожен (до Пампорово)', en: 'Rozhen (next to Pamporovo)', de: 'Roschen (bei Pamporowo)', it: 'Rozhen (vicino a Pamporovo)', es: 'Rozhen (junto a Pamporovo)', fr: 'Rojen (près de Pamporovo)', nl: 'Rozhen (bij Pamporovo)', ro: 'Rojen (lângă Pamporovo)' },
  45030: { bg: 'Чепеларе (метеостанцията в града)', en: 'Chepelare (weather station in the town)', de: 'Tschepelare (Wetterstation im Ort)', it: 'Chepelare (stazione meteo in paese)', es: 'Chepelare (estación meteorológica del pueblo)', fr: 'Tchepelare (station météo de la ville)', nl: 'Chepelare (weerstation in het dorp)', ro: 'Cepelare (stația meteo din oraș)' }
};
// resort (slug of the page) -> its station
const RESORTS = { bansko: 61040, dobrinishte: 61040, aleko: 64205, borovets: 64235, pamporovo: 45120, chepelare: 45030 };

const TEXT = {
  bg: { measured: 'Измерено от НИМХ', on: 'на', model: 'Колоната „Покривка по модела“ е изчислена за квадрат от около 10 км и често е по-малка от измерения сняг; не е измерване на пистата.', source: 'Източник на измерването: НИМХ, отворени данни, оперативни непроверени данни', desc: 'Измерен сняг (НИМХ,', cm: 'см' },
  en: { measured: 'Measured by NIMH', on: 'on', model: 'The column “Snow depth (model)” is computed for a square of about 10 km and is often less than the measured snow; it is not measured on the piste.', source: 'Source of the measurement: NIMH (Bulgaria), open data, operational unverified data', desc: 'Measured snow (NIMH,', cm: 'cm' },
  de: { measured: 'Gemessen vom NIMH', on: 'am', model: 'Die Spalte „Schneehöhe (Modell)“ wird für ein Quadrat von etwa 10 km berechnet und ist oft geringer als der gemessene Schnee; sie ist keine Messung auf der Piste.', source: 'Quelle der Messung: NIMH (Bulgarien), offene Daten, operative ungeprüfte Daten', desc: 'Gemessener Schnee (NIMH,', cm: 'cm' },
  it: { measured: 'Misurato dal NIMH', on: 'il', model: 'La colonna “Altezza neve (modello)” è calcolata per un quadrato di circa 10 km ed è spesso inferiore alla neve misurata; non è una misura sulla pista.', source: 'Fonte della misura: NIMH (Bulgaria), dati aperti, dati operativi non verificati', desc: 'Neve misurata (NIMH,', cm: 'cm' },
  es: { measured: 'Medido por el NIMH', on: 'el', model: 'La columna «Espesor de nieve (modelo)» se calcula para un cuadrado de unos 10 km y suele ser menor que la nieve medida; no es una medida en la pista.', source: 'Fuente de la medición: NIMH (Bulgaria), datos abiertos, datos operativos no verificados', desc: 'Nieve medida (NIMH,', cm: 'cm' },
  fr: { measured: 'Mesuré par le NIMH', on: 'le', model: 'La colonne « Hauteur de neige (modèle) » est calculée pour un carré d’environ 10 km et est souvent inférieure à la neige mesurée ; ce n’est pas une mesure sur la piste.', source: 'Source de la mesure : NIMH (Bulgarie), données ouvertes, données opérationnelles non vérifiées', desc: 'Neige mesurée (NIMH,', cm: 'cm' },
  nl: { measured: 'Gemeten door het NIMH', on: 'op', model: 'De kolom ‘Sneeuwhoogte (model)’ is berekend voor een vierkant van ongeveer 10 km en is vaak lager dan de gemeten sneeuw; het is geen meting op de piste.', source: 'Bron van de meting: NIMH (Bulgarije), open data, operationele ongecontroleerde gegevens', desc: 'Gemeten sneeuw (NIMH,', cm: 'cm' },
  ro: { measured: 'Măsurat de NIMH', on: 'pe', model: 'Coloana „Strat de zăpadă (model)” este calculată pentru un pătrat de circa 10 km și este adesea mai mică decât zăpada măsurată; nu este o măsurătoare pe pârtie.', source: 'Sursa măsurătorii: NIMH (Bulgaria), date deschise, date operative neverificate', desc: 'Zăpadă măsurată (NIMH,', cm: 'cm' }
};
const LOCALE = { bg: 'bg-BG', en: 'en-GB', de: 'de-DE', it: 'it-IT', es: 'es-ES', fr: 'fr-FR', nl: 'nl-NL', ro: 'ro-RO' };

// "Number, Name, 1..31" and cells "precip| weather| snow": the latest day of each station with a snow number
function parse(csv, month) {
  const found = {};
  csv.split(/\r?\n/).slice(1).forEach(line => {
    const cells = line.split(',');
    const id = Number(cells[0]);
    if (!STATIONS[id]) return;
    cells.slice(2).forEach((cell, i) => {
      const snow = (cell.split('|')[2] || '').trim();
      if (/^\d+$/.test(snow)) found[id] = { date: `${month.slice(0, 4)}-${month.slice(4)}-${String(i + 1).padStart(2, '0')}`, cm: Number(snow) };
    });
  });
  return found;
}
function saved() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return { stations: {} }; }
}
const monthOf = date => date.toISOString().slice(0, 7).replace('-', '');

// The latest measurements: new ones from NIMH, else the saved ones; the file is written only when something changed
async function load(fetchFn = fetch, now = new Date()) {
  const data = saved();
  const months = [monthOf(new Date(now.getTime() - MAX_AGE * 86400000)), monthOf(now)].filter((m, i, all) => all.indexOf(m) === i);
  const stations = { ...data.stations };
  try {
    for (const month of months) {
      const response = await fetchFn(URL(month));
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${month}`);
      Object.entries(parse(await response.text(), month)).forEach(([id, value]) => {
        if (!stations[id] || stations[id].date <= value.date) stations[id] = value;
      });
    }
  } catch (error) {
    console.log(`NIMH snow: ${error.message} (the saved values stay)`);
  }
  const next = { source: SOURCE, stations: Object.fromEntries(Object.keys(stations).sort().map(id => [id, stations[id]])) };
  if (JSON.stringify(next) !== JSON.stringify(data)) fs.writeFileSync(FILE, JSON.stringify(next, null, 2) + '\n');
  return next;
}

// The measurement for the page of a resort, if it is at most MAX_AGE days old: {id, date, cm}
function forResort(data, slug, today) {
  const id = RESORTS[slug];
  const value = id && data && data.stations[id];
  if (!value) return null;
  const age = (Date.parse(today) - Date.parse(value.date)) / 86400000;
  return age >= 0 && age <= MAX_AGE ? { id, ...value } : null;
}
const label = (id, lang) => STATIONS[id][lang] || STATIONS[id].en;
const dateText = (date, lang) => new Date(date + 'T12:00:00Z').toLocaleDateString(LOCALE[lang] || 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

// The rows under the snow table: the measurement (if any) and the note about the model column
function tfoot(value, lang) {
  const T = TEXT[lang] || TEXT.en;
  const measured = value ? `<tr><td colspan="4"><strong>${T.measured} ${T.on} ${dateText(value.date, lang)}:</strong> ${label(value.id, lang)} – ${value.cm} ${T.cm}. ` +
    `<span class="storm-updated">${T.source} (<a href="${SOURCE}" rel="noopener" target="_blank">info.meteo.bg</a>).</span></td></tr>` : '';
  return `<tfoot>${measured}<tr><td colspan="4" class="storm-updated">${T.model}</td></tr></tfoot>`;
}
// The words for the description: "Измерен сняг (НИМХ, 12 декември): Черни връх 23 см. "
function words(value, lang) {
  if (!value) return '';
  const T = TEXT[lang] || TEXT.en;
  const colon = lang === 'fr' ? ' :' : ':';
  return `${T.desc} ${dateText(value.date, lang)})${colon} ${label(value.id, lang).split(' (')[0]} ${value.cm} ${T.cm}. `;
}

module.exports = { load, parse, forResort, tfoot, words, RESORTS };
