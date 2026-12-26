// Texts of the /europe/ pages (build-europe.js) in the seven languages. Country names come from
// Intl.DisplayNames (build-europe.js), city names from europe-names.js.
// c = city, k = country, t = how people search for the weather in the local language, link(text) = link to the forecast page.
const bgIn = require('./bg-in.js');

const EUROPE = {
  bg: {
    and: ' и ',
    // l = the local name in Latin letters, only where it differs from the Bulgarian one (LOCAL_IN_TITLE in build-europe.js)
    // a page with 14 days (LONG_FORECAST in build-europe.js); no numbers of the day in the description: Google keeps old copies
    cityLong: {
      h1: c => `Времето ${bgIn(c)}: прогноза за 14 дни`,
      title: c => `Времето ${bgIn(c)} – днес, утре и прогноза за 14 дни`,
      description: (c, k) => `Времето ${bgIn(c)}, ${k}, на български: 14-дневна прогноза по дни с температура, вероятност за дъжд и вятър. Сравнени са 3 модела. Климатът по месеци и кога е най-приятно. Обновява се всяка сутрин.`,
      intro: (c, k) => `Прогноза за времето ${bgIn(c)}, ${k}, за днес, утре и следващите 14 дни: температура, вероятност за валеж и вятър. Тя е медиана от три метеорологични модела (ECMWF, ICON и GFS чрез Open-Meteo). Първите 3–4 дни са най-сигурни. За втората седмица гледайте тенденцията, а не точния градус.`,
      aboutH: c => `Какво е особеното на времето ${bgIn(c)}`
    },
    cityH1: (c, l) => `Времето ${bgIn(c)}${l ? ` (${l})` : ''}`,
    cityTitle: (c, t, l) => (t ? `${t} – Времето ${bgIn(c)}, прогноза за 7 дни` : `Времето ${bgIn(c)}${l ? ` (${l})` : ''} днес и утре – прогноза на български`),
    cityDescription: (c, k, t) => `Времето ${bgIn(c)}, ${k}, на български: днес, утре и следващите 7 дни – температура, дъжд, вятър и пориви по часове.${t ? ` ${t}.` : ''} Обновява се на всеки час.`,
    cityIntro: (c, k, t, local) => `Прогноза за времето ${bgIn(c)}, ${k}, за днес, утре и следващите 7 дни: температура, валежи, вятър и вероятност за валеж.${t ? ` Местно име: ${local} (${t}).` : ''} Данните са от Open-Meteo и се обновяват на всеки час.`,
    loading: 'Зареждане…', hourly: 'Прогноза по часове →', storms: 'Геомагнитни бури днес →',
    moreIn: k => `Още градове ${bgIn(k)}`, otherCountries: 'Времето в други държави',
    countryH1: k => `Времето ${bgIn(k)} по градове`,
    countryTitle: k => `Времето ${bgIn(k)} по градове – прогноза за 7 дни`,
    countryDescription: (list, k) => `Прогноза за времето за ${list}: текуща температура и прогноза за 7 дни за най-големите градове на ${k}.`,
    countryIntro: link => `Изберете град за прогноза за 7 дни. Температурата се обновява на всеки час. За друго място използвайте търсенето на страница ${link('Прогноза за времето')}.`,
    europeH1: 'Времето в Европа',
    europeTitle: 'Времето в Европа по държави и градове',
    europeDescription: n => `Прогноза за времето за ${n} европейски държави: текуща температура и прогноза за 7 дни за най-големите градове – от Лисабон до Киев и от Рейкявик до Атина.`,
    europeIntro: link => `Изберете държава, после град – за текущото време и прогноза за 7 дни. Данните са от Open-Meteo и се обновяват на всеки час. За друго място използвайте търсенето на страница ${link('Прогноза за времето')}.`,
    bulgaria: 'Времето в България →'
  },
  en: {
    and: ' and ',
    cityH1: c => `Weather in ${c}`,
    cityTitle: (c, t) => (t ? `${t} – Weather in ${c}, 7-day forecast` : `Weather in ${c} today – 7-day forecast`),
    cityDescription: (c, k, t) => `Weather in ${c}, ${k} today: forecast for tomorrow and the next 7 days with temperature, rain and wind.${t ? ` ${t}.` : ''} Updated every hour (data: Open-Meteo).`,
    cityIntro: (c, k, t, local) => `Weather forecast for ${c}, ${k}, for today, tomorrow and the next 7 days: temperature, rain, wind and chance of precipitation.${t ? ` Local name: ${local} (${t}).` : ''} Data from Open-Meteo, updated every hour.`,
    loading: 'Loading…', hourly: 'Hourly forecast →', storms: 'Geomagnetic storms today →',
    moreIn: k => `More cities in ${k}`, otherCountries: 'Weather in other countries',
    countryH1: k => `Weather in ${k} by city`,
    countryTitle: k => `Weather in ${k} by city – 7-day forecast`,
    countryDescription: (list, k) => `Weather forecast for ${list}: current temperature and 7-day forecast for the main cities of ${k}.`,
    countryIntro: link => `Choose a city for the 7-day forecast. The temperature is updated every hour. For any other place use the search on the ${link('weather forecast')} page.`,
    europeH1: 'Weather in Europe',
    europeTitle: 'Weather in Europe by country and city',
    europeDescription: n => `Weather forecast for ${n} European countries: current temperature and 7-day forecast for the main cities, from Lisbon to Kyiv and from Reykjavik to Athens.`,
    europeIntro: link => `Choose a country, then a city, for the current weather and a 7-day forecast. Data from Open-Meteo, updated every hour. For any other place use the search on the ${link('weather forecast')} page.`,
    bulgaria: 'Weather in Bulgaria →'
  },
  de: {
    and: ' und ',
    cityLong: {
      h1: c => `Wetter ${c}: 14-Tage-Vorhersage`,
      title: c => `Wetter ${c} – 14-Tage-Vorhersage, heute und morgen`,
      description: (c, k) => `Das Wetter in ${c}, ${k}: 14-Tage-Vorhersage für jeden Tag mit Temperatur, Regenwahrscheinlichkeit und Wind. Drei Wettermodelle im Vergleich, dazu Wassertemperatur und Klima nach Monaten. Jeden Morgen aktualisiert.`,
      intro: (c, k, spot) => `Wettervorhersage für ${c}, ${k}, für heute, morgen und die nächsten 14 Tage: Temperatur, Regenwahrscheinlichkeit und Wind.${spot ? ` ${spot}` : ''} Die Vorhersage ist der Median aus drei Wettermodellen (ECMWF, ICON und GFS, über Open-Meteo). Die ersten drei bis vier Tage sind am sichersten. In der zweiten Woche zählt der Trend, nicht das genaue Grad.`,
      aboutH: c => `Das Besondere am Wetter in ${c}`
    },
    cityH1: c => `Wetter in ${c}`,
    cityTitle: (c, t) => (t ? `${t} – Wetter in ${c}, 7-Tage-Vorhersage` : `Wetter in ${c} heute – 7-Tage-Vorhersage`),
    cityDescription: (c, k, t) => `Wetter in ${c}, ${k} heute: Vorhersage für morgen und die nächsten 7 Tage mit Temperatur, Regen und Wind.${t ? ` ${t}.` : ''} Stündlich aktualisiert (Daten: Open-Meteo).`,
    cityIntro: (c, k, t, local) => `Wettervorhersage für ${c}, ${k}, für heute, morgen und die nächsten 7 Tage: Temperatur, Regen, Wind und Niederschlagswahrscheinlichkeit.${t ? ` Ortsname: ${local} (${t}).` : ''} Daten von Open-Meteo, stündlich aktualisiert.`,
    loading: 'Wird geladen…', hourly: 'Stundenvorhersage →', storms: 'Geomagnetische Stürme heute →',
    moreIn: k => `Weitere Städte in ${k}`, otherCountries: 'Wetter in anderen Ländern',
    countryH1: k => `Wetter in ${k} nach Städten`,
    countryTitle: k => `Wetter in ${k} nach Städten – 7-Tage-Vorhersage`,
    countryDescription: (list, k) => `Wettervorhersage für ${list}: aktuelle Temperatur und 7-Tage-Vorhersage für die wichtigsten Städte in ${k}.`,
    countryIntro: link => `Wählen Sie eine Stadt für die 7-Tage-Vorhersage. Die Temperatur wird stündlich aktualisiert. Für einen anderen Ort nutzen Sie die Suche auf der Seite ${link('Wettervorhersage')}.`,
    europeH1: 'Wetter in Europa',
    europeTitle: 'Wetter in Europa nach Ländern und Städten',
    europeDescription: n => `Wettervorhersage für ${n} europäische Länder: aktuelle Temperatur und 7-Tage-Vorhersage für die wichtigsten Städte, von Lissabon bis Kiew und von Reykjavik bis Athen.`,
    europeIntro: link => `Wählen Sie ein Land und dann eine Stadt für das aktuelle Wetter und die 7-Tage-Vorhersage. Daten von Open-Meteo, stündlich aktualisiert. Für einen anderen Ort nutzen Sie die Suche auf der Seite ${link('Wettervorhersage')}.`,
    bulgaria: 'Wetter in Bulgarien →'
  },
  it: {
    and: ' e ',
    cityH1: c => `Meteo a ${c}`,
    cityTitle: (c, t) => (t ? `${t} – Meteo a ${c}, previsioni a 7 giorni` : `Meteo a ${c} oggi – previsioni a 7 giorni`),
    cityDescription: (c, k, t) => `Meteo a ${c}, ${k} oggi: previsioni per domani e i prossimi 7 giorni con temperatura, pioggia e vento.${t ? ` ${t}.` : ''} Aggiornato ogni ora (dati: Open-Meteo).`,
    cityIntro: (c, k, t, local) => `Previsioni del tempo a ${c}, ${k}, per oggi, domani e i prossimi 7 giorni: temperatura, pioggia, vento e probabilità di precipitazioni.${t ? ` Nome locale: ${local} (${t}).` : ''} Dati di Open-Meteo, aggiornati ogni ora.`,
    loading: 'Caricamento…', hourly: 'Previsioni orarie →', storms: 'Tempeste geomagnetiche oggi →',
    moreIn: k => `Altre città: ${k}`, otherCountries: 'Meteo in altri paesi',
    countryH1: k => `Meteo: ${k}, per città`,
    countryTitle: k => `Meteo: ${k}, per città – previsioni a 7 giorni`,
    countryDescription: (list, k) => `Previsioni del tempo per ${list}: temperatura attuale e previsioni a 7 giorni per le principali città (${k}).`,
    countryIntro: link => `Scegli una città per le previsioni a 7 giorni. La temperatura si aggiorna ogni ora. Per un altro luogo usa la ricerca nella pagina ${link('Previsioni del tempo')}.`,
    europeH1: 'Meteo in Europa',
    europeTitle: 'Meteo in Europa per paese e città',
    europeDescription: n => `Previsioni del tempo per ${n} paesi europei: temperatura attuale e previsioni a 7 giorni per le principali città, da Lisbona a Kiev e da Reykjavik ad Atene.`,
    europeIntro: link => `Scegli un paese e poi una città per il meteo attuale e le previsioni a 7 giorni. Dati di Open-Meteo, aggiornati ogni ora. Per un altro luogo usa la ricerca nella pagina ${link('Previsioni del tempo')}.`,
    bulgaria: 'Meteo in Bulgaria →'
  },
  es: {
    and: ' y ',
    cityH1: c => `El tiempo en ${c}`,
    cityTitle: (c, t) => (t ? `${t} – El tiempo en ${c}, previsión a 7 días` : `El tiempo en ${c} hoy – previsión a 7 días`),
    cityDescription: (c, k, t) => `El tiempo en ${c}, ${k} hoy: previsión para mañana y los próximos 7 días con temperatura, lluvia y viento.${t ? ` ${t}.` : ''} Actualizado cada hora (datos: Open-Meteo).`,
    cityIntro: (c, k, t, local) => `Previsión del tiempo en ${c}, ${k}, para hoy, mañana y los próximos 7 días: temperatura, lluvia, viento y probabilidad de precipitación.${t ? ` Nombre local: ${local} (${t}).` : ''} Datos de Open-Meteo, actualizados cada hora.`,
    loading: 'Cargando…', hourly: 'Previsión por horas →', storms: 'Tormentas geomagnéticas hoy →',
    moreIn: k => `Más ciudades de ${k}`, otherCountries: 'El tiempo en otros países',
    countryH1: k => `El tiempo en ${k} por ciudades`,
    countryTitle: k => `El tiempo en ${k} por ciudades – previsión a 7 días`,
    countryDescription: (list, k) => `Previsión del tiempo para ${list}: temperatura actual y previsión a 7 días para las principales ciudades de ${k}.`,
    countryIntro: link => `Elige una ciudad para ver la previsión a 7 días. La temperatura se actualiza cada hora. Para otro lugar, usa el buscador de la página ${link('Pronóstico del tiempo')}.`,
    europeH1: 'El tiempo en Europa',
    europeTitle: 'El tiempo en Europa por país y ciudad',
    europeDescription: n => `Previsión del tiempo para ${n} países europeos: temperatura actual y previsión a 7 días para las principales ciudades, de Lisboa a Kiev y de Reikiavik a Atenas.`,
    europeIntro: link => `Elige un país y luego una ciudad para ver el tiempo actual y la previsión a 7 días. Datos de Open-Meteo, actualizados cada hora. Para otro lugar, usa el buscador de la página ${link('Pronóstico del tiempo')}.`,
    bulgaria: 'El tiempo en Bulgaria →'
  },
  fr: {
    and: ' et ',
    cityH1: c => `Météo à ${c}`,
    cityTitle: (c, t) => (t ? `${t} – Météo à ${c}, prévisions à 7 jours` : `Météo à ${c} aujourd’hui – prévisions à 7 jours`),
    cityDescription: (c, k, t) => `Météo à ${c} (${k}) aujourd’hui : prévisions pour demain et les 7 prochains jours avec température, pluie et vent.${t ? ` ${t}.` : ''} Mises à jour toutes les heures (données : Open-Meteo).`,
    cityIntro: (c, k, t, local) => `Prévisions météo à ${c} (${k}) pour aujourd’hui, demain et les 7 prochains jours : température, pluie, vent et probabilité de précipitations.${t ? ` Nom local : ${local} (${t}).` : ''} Données d’Open-Meteo, mises à jour toutes les heures.`,
    loading: 'Chargement…', hourly: 'Prévisions heure par heure →', storms: 'Tempêtes géomagnétiques aujourd’hui →',
    moreIn: k => `Autres villes : ${k}`, otherCountries: 'Météo dans d’autres pays',
    countryH1: k => `Météo : ${k}, par ville`,
    countryTitle: k => `Météo : ${k}, par ville – prévisions à 7 jours`,
    countryDescription: (list, k) => `Prévisions météo pour ${list} : température actuelle et prévisions à 7 jours pour les principales villes (${k}).`,
    countryIntro: link => `Choisissez une ville pour les prévisions à 7 jours. La température est mise à jour toutes les heures. Pour un autre lieu, utilisez la recherche de la page ${link('Prévisions météo')}.`,
    europeH1: 'Météo en Europe',
    europeTitle: 'Météo en Europe par pays et par ville',
    europeDescription: n => `Prévisions météo pour ${n} pays européens : température actuelle et prévisions à 7 jours pour les principales villes, de Lisbonne à Kiev et de Reykjavik à Athènes.`,
    europeIntro: link => `Choisissez un pays, puis une ville, pour la météo actuelle et les prévisions à 7 jours. Données d’Open-Meteo, mises à jour toutes les heures. Pour un autre lieu, utilisez la recherche de la page ${link('Prévisions météo')}.`,
    bulgaria: 'Météo en Bulgarie →'
  },
  nl: {
    and: ' en ',
    cityH1: c => `Weer in ${c}`,
    // a page with 14 days (LONG_FORECAST in build-europe.js); no numbers of the day in the description: Google keeps old copies
    cityLong: {
      h1: c => `Weer in ${c}: 14-daagse verwachting`,
      title: c => `Weer ${c} – 14-daagse weersverwachting, vandaag en morgen`,
      description: (c, k) => `Het weer in ${c}, ${k}: weersverwachting voor 14 dagen, per dag met temperatuur, kans op regen en wind. Drie weermodellen vergeleken, met het klimaat per maand. Elke ochtend bijgewerkt.`,
      intro: (c, k) => `Weersverwachting voor ${c}, ${k}, voor vandaag, morgen en de komende 14 dagen: temperatuur, kans op regen en wind. De verwachting is de mediaan van drie weermodellen (ECMWF, ICON en GFS, via Open-Meteo). De eerste drie tot vier dagen zijn het zekerst. Kijk voor de tweede week naar de trend, niet naar de exacte temperatuur.`
    },
    cityTitle: (c, t) => (t ? `${t} – Weer in ${c}, 7-daagse verwachting` : `Weer in ${c} vandaag – 7-daagse verwachting`),
    cityDescription: (c, k, t) => `Weer in ${c}, ${k} vandaag: verwachting voor morgen en de komende 7 dagen met temperatuur, regen en wind.${t ? ` ${t}.` : ''} Elk uur bijgewerkt (gegevens: Open-Meteo).`,
    cityIntro: (c, k, t, local) => `Weerbericht voor ${c}, ${k}, voor vandaag, morgen en de komende 7 dagen: temperatuur, regen, wind en kans op neerslag.${t ? ` Plaatselijke naam: ${local} (${t}).` : ''} Gegevens van Open-Meteo, elk uur bijgewerkt.`,
    loading: 'Laden…', hourly: 'Verwachting per uur →', storms: 'Geomagnetische stormen vandaag →',
    moreIn: k => `Meer steden in ${k}`, otherCountries: 'Weer in andere landen',
    countryH1: k => `Weer in ${k} per stad`,
    countryTitle: k => `Weer in ${k} per stad – 7-daagse verwachting`,
    countryDescription: (list, k) => `Weerbericht voor ${list}: actuele temperatuur en 7-daagse verwachting voor de belangrijkste steden van ${k}.`,
    countryIntro: link => `Kies een stad voor de 7-daagse verwachting. De temperatuur wordt elk uur bijgewerkt. Voor een andere plaats gebruikt u de zoekfunctie op de pagina ${link('Weerbericht')}.`,
    europeH1: 'Weer in Europa',
    europeTitle: 'Weer in Europa per land en stad',
    europeDescription: n => `Weerbericht voor ${n} Europese landen: actuele temperatuur en 7-daagse verwachting voor de belangrijkste steden, van Lissabon tot Kiev en van Reykjavik tot Athene.`,
    europeIntro: link => `Kies een land en daarna een stad voor het actuele weer en de 7-daagse verwachting. Gegevens van Open-Meteo, elk uur bijgewerkt. Voor een andere plaats gebruikt u de zoekfunctie op de pagina ${link('Weerbericht')}.`,
    bulgaria: 'Weer in Bulgarije →'
  }

};

// Note under the sunrise and sunset table of a city page: local time of the place
const SUN_NOTE = {
  bg: (year, link) => `Часовете са по местно време (през лятото – лятно часово време) за ${year} г. Изчислени са по астрономически формули (Meeus, NOAA) и са проверени спрямо Open-Meteo с точност до около минута. Фазата на Луната: ${link('лунен календар')}.`,
  en: (year, link) => `Times are local time (summer time in summer) for ${year}. Calculated with astronomical formulas (Meeus, NOAA) and checked against Open-Meteo to within about a minute. Moon phase: ${link('Moon calendar')}.`,
  de: (year, link) => `Die Zeiten gelten in Ortszeit (im Sommer Sommerzeit) für ${year}. Berechnet mit astronomischen Formeln (Meeus, NOAA) und auf etwa eine Minute genau mit Open-Meteo abgeglichen. Mondphase: ${link('Mondkalender')}.`,
  it: (year, link) => `Gli orari sono in ora locale (in estate ora legale) per il ${year}. Calcolati con formule astronomiche (Meeus, NOAA) e confrontati con Open-Meteo con una precisione di circa un minuto. Fase lunare: ${link('calendario lunare')}.`,
  es: (year, link) => `Las horas son locales (horario de verano en verano) para ${year}. Calculadas con fórmulas astronómicas (Meeus, NOAA) y contrastadas con Open-Meteo con una precisión de aproximadamente un minuto. Fase lunar: ${link('calendario lunar')}.`,
  fr: (year, link) => `Les heures sont en heure locale (heure d’été en été) pour ${year}. Calculées avec des formules astronomiques (Meeus, NOAA) et vérifiées avec Open-Meteo à environ une minute près. Phase de la Lune : ${link('calendrier lunaire')}.`,
  nl: (year, link) => `De tijden zijn plaatselijke tijd (zomertijd in de zomer) voor ${year}. Berekend met astronomische formules (Meeus, NOAA) en tot op ongeveer een minuut vergeleken met Open-Meteo. Maanfase: ${link('maankalender')}.`
};

// The pages with 14 days: what is special about the weather of the place (26 Dec 2026). sea: points in the sea off the resorts;
// places: other places of the island, opened in /weather/; point, spot: the place of the island for which the forecast and the climate are
const PLACE_TEXT = {
  'istanbul/bg': { text: [
    'Истанбул е между Черно и Мраморно море и времето често е различно в двата края на града. Северните квартали към Черно море са по-хладни, по-облачни и с повече валежи от южните.',
    'През зимата северният вятър от Черно море може за кратко да донесе обилен сняг, а южният вятър, наричан лодос, носи меко време, но и силни вълни, при които фериботите спират. Преди пътуване вижте и вятъра в прогнозата.'
  ] },
  'thessaloniki/bg': { text: [
    'Солун е на брега на Термическия залив. Най-известният му вятър е вардарецът: силен и студен северозападен вятър, който се спуска по долината на Вардар, най-често през зимата. С него се усеща доста по-студено, отколкото показва термометърът.',
    'Лятото е горещо и сухо, а денем бризът от залива леко разхлажда центъра. Мъглите са чести в тихите зимни дни.'
  ] },
  'palma/de': {
    point: 'Palma', spot: 'Sie gilt für Palma im Südwesten der Insel.',
    text: [
      'Die Serra de Tramuntana im Nordwesten teilt die Insel: In den Bergen regnet es deutlich mehr als in Palma und an den Stränden im Süden und Osten.',
      'Im Sommer kühlt am Nachmittag der Seewind, auf Mallorca Embat genannt. Im Herbst ist das Meer noch warm, dann sind kräftige Gewitter am häufigsten.'
    ],
    places: [['Palma', 39.5696, 2.6502], ['Alcúdia', 39.8532, 3.1214], ['Cala Ratjada', 39.7110, 3.4630], ['Cala d’Or', 39.3760, 3.2300], ['Sóller', 39.7660, 2.7150]],
    sea: [['Palma', 39.50, 2.62], ['Alcúdia', 39.83, 3.20], ['Cala Ratjada', 39.72, 3.50], ['Cala d’Or', 39.36, 3.26]]
  },
  'tenerife/de': {
    point: 'Costa Adeje', spot: 'Sie gilt für Costa Adeje im Süden der Insel.',
    text: [
      'Der Teide teilt die Insel in zwei Klimazonen: Der Süden um Costa Adeje und Los Cristianos ist trocken und sonnig, der Norden um Puerto de la Cruz bekommt mit dem Nordostpassat mehr Wolken und Regen und ist etwas kühler.',
      'Bei Calima weht warme, staubige Luft aus der Sahara auf die Inseln: Dann steigen die Temperaturen und die Sicht wird schlecht.'
    ],
    places: [['Costa Adeje', 28.0916, -16.7350], ['Puerto de la Cruz', 28.4140, -16.5480], ['Santa Cruz de Tenerife', 28.4636, -16.2518], ['El Médano', 28.0460, -16.5380]],
    sea: [['Costa Adeje', 28.06, -16.78], ['Puerto de la Cruz', 28.45, -16.56], ['Santa Cruz de Tenerife', 28.44, -16.20]]
  },
  'gran-canaria/de': {
    point: 'Maspalomas', spot: 'Sie gilt für Maspalomas und Playa del Inglés im Süden der Insel.',
    text: [
      'Im Süden um Maspalomas scheint oft die Sonne, während es in Las Palmas im Norden bewölkt ist: Der Nordostpassat staut die Wolken an der Nordseite der Berge.',
      'Bei Calima weht heiße, staubige Luft aus der Sahara. Dann wird es auch im Winter sommerlich warm und die Sicht wird schlecht.'
    ],
    places: [['Maspalomas', 27.7606, -15.5860], ['Las Palmas', 28.1235, -15.4363], ['Puerto Rico', 27.7890, -15.7100], ['Puerto de Mogán', 27.8180, -15.7640]],
    sea: [['Maspalomas', 27.72, -15.58], ['Las Palmas', 28.16, -15.46], ['Puerto Rico', 27.76, -15.73]]
  },
  'fuerteventura/de': {
    point: 'Costa Calma', spot: 'Sie gilt für Costa Calma im Süden der Insel.',
    text: [
      'Fuerteventura ist flach und sehr trocken: Die Wolken ziehen meist über die Insel hinweg, ohne abzuregnen. In Costa Calma gibt es im Mittel nur an etwa 18 Tagen im Jahr mindestens 1 mm Regen (2015–2024).',
      'Der Passat weht fast das ganze Jahr, am stärksten im Sommer. Deshalb fühlt es sich am Strand oft kühler an, als das Thermometer zeigt, und die Sonne wird leicht unterschätzt.'
    ],
    places: [['Costa Calma', 28.1600, -14.2270], ['Corralejo', 28.7300, -13.8670], ['Morro Jable', 28.0510, -14.3510], ['Caleta de Fuste', 28.3980, -13.8590]],
    sea: [['Costa Calma', 28.14, -14.20], ['Corralejo', 28.76, -13.85], ['Morro Jable', 28.02, -14.35]]
  }
};

module.exports = { EUROPE, SUN_NOTE, PLACE_TEXT };
