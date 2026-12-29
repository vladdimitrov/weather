// "Is het vandaag supermaan?" / "C’è la superluna oggi?" (29 Dec 2026, owner): one sentence on top of the Dutch and the
// Italian Moon calendar and full moon pages. "supermaan vandaag", "luna grande oggi" and the like had ~1 190 impressions
// in 28 days and 4 clicks, and no page answered them. The day is written out, so an old copy is still true.
// Pure: the caller gives the local days and the formatted dates; test-supermoon-today.js.
const TEXT = {
  nl: {
    ask: 'Is het vandaag supermaan?',
    today: c => `Ja, vandaag, ${c.today}, is het supermaan: de volle maan is om ${c.time}.${c.rise ? ` In Amsterdam komt de maan om ${c.rise} op.` : ''}`,
    tonight: c => `Ja, vanavond, ${c.today}, en vannacht: de volle maan is morgen om ${c.time}.${c.rise ? ` In Amsterdam komt de maan vandaag om ${c.rise} op.` : ''}`,
    tomorrow: c => `Nee, morgen: de supermaan is op ${c.date} om ${c.time}.`,
    yesterday: c => `Nee, die was gisteren, ${c.lastDate}, om ${c.lastTime}; vanavond is de maan nog bijna vol.${c.date ? ` De volgende supermaan is op ${c.date}.` : ''}`,
    full: c => `Nee. Vandaag, ${c.today}, is het wel volle maan, maar geen supermaan.${c.date ? ` De volgende supermaan is op ${c.date}.` : ''}`,
    no: c => `Nee, vandaag, ${c.today}, niet.${c.date ? ` De volgende supermaan is op ${c.date} om ${c.time}, over ${c.days} dagen.` : ''}`
  },
  it: {
    ask: 'C’è la superluna oggi?',
    today: c => `Sì, oggi, ${c.today}, c’è la superluna, la «luna grande»: la luna piena è alle ore ${c.time}.${c.rise ? ` A Roma la Luna sorge alle ore ${c.rise}.` : ''}`,
    tonight: c => `Sì, stasera, ${c.today}, e questa notte: la luna piena è domani alle ore ${c.time}.${c.rise ? ` Oggi a Roma la Luna sorge alle ore ${c.rise}.` : ''}`,
    tomorrow: c => `No, è domani: la superluna è ${c.date} alle ore ${c.time}.`,
    yesterday: c => `No, è stata ieri, ${c.lastDate}, alle ore ${c.lastTime}; stasera la Luna è ancora quasi piena.${c.date ? ` La prossima superluna è ${c.date}.` : ''}`,
    full: c => `No. Oggi, ${c.today}, c’è la luna piena, ma non è una superluna.${c.date ? ` La prossima superluna è ${c.date}.` : ''}`,
    no: c => `No, oggi, ${c.today}, non c’è la superluna, la «luna grande».${c.date ? ` La prossima è ${c.date} alle ore ${c.time}, tra ${c.days} giorni.` : ''}`
  }
};

// today: day number (local); fulls: [{ day, hour, isSuper }] in order, days as local day numbers.
// Before noon the full moon belongs to the night after the evening before, as on the full moon pages.
function supermoonState(today, fulls) {
  const supers = fulls.filter(f => f.isSuper);
  const next = supers.find(f => f.day >= today) || null;
  const last = supers.find(f => f.day === today - 1) || null;
  const days = next ? next.day - today : null;
  const kind = days === 0 ? 'today' : days === 1 ? (next.hour < 12 ? 'tonight' : 'tomorrow')
    : last ? 'yesterday' : fulls.some(f => f.day === today) ? 'full' : 'no';
  return { kind, next, last, days };
}

module.exports = { TEXT, supermoonState };
