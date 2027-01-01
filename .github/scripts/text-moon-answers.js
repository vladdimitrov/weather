// The Moon pages that answer first, in German, Dutch, French, Polish, Italian and Romanian (24 Dec 2026, owner; Dutch and French also for
// Belgium), after a look at google.de: the pages above ours name the full moon (Wolfsmond), the evening to watch and the days
// left, and our month page and /luna/pylnolunie/ had the same title and competed. Now: the month page is about "Vollmond
// Januar 2027", /luna/pylnolunie/ about "Vollmond 2027" with the
// next one (Google Trends, 24 Dec 2026: "vollmond 2026" 100, "wann vollmond" 52, "nächster vollmond" 9), the list of new moons starts with the next one.
// Facts only, no zodiac, gardening or haircuts. Names: the North American almanacs, by month (harvest moon: the full moon
// closest to the September equinox).
// c: { month, y, date, dateY, weekday, time, tz, isSuper, name, eve, day, early, riseEve, riseDay, km, limit, days, newDate, newTime, blue }
const NAMES = {
  de: ['Wolfsmond', 'Schneemond', 'Wurmmond', 'Rosa Mond', 'Blumenmond', 'Erdbeermond', 'Hirschmond', 'Störmond', 'Maismond', 'Jägermond', 'Bibermond', 'Kalter Mond', 'Erntemond'],
  nl: ['Wolfmaan', 'Sneeuwmaan', 'Wormmaan', 'Roze Maan', 'Bloemenmaan', 'Aardbeienmaan', 'Hertenmaan', 'Steurmaan', 'Maïsmaan', 'Jagersmaan', 'Bevermaan', 'Koude Maan', 'Oogstmaan'],
  fr: ['Lune du loup', 'Lune des neiges', 'Lune des vers', 'Lune rose', 'Lune des fleurs', 'Lune des fraises', 'Lune du cerf', 'Lune de l’esturgeon', 'Lune du maïs', 'Lune du chasseur', 'Lune du castor', 'Lune froide', 'Lune des moissons'],
  pl: ['Wilczy Księżyc', 'Śnieżny Księżyc', 'Robaczy Księżyc', 'Różowy Księżyc', 'Kwiatowy Księżyc', 'Truskawkowy Księżyc', 'Jeleni Księżyc', 'Księżyc Jesiotrów', 'Kukurydziany Księżyc', 'Księżyc Myśliwych', 'Bobrzy Księżyc', 'Zimny Księżyc', 'Żniwny Księżyc'],
  it: ['Luna del Lupo', 'Luna della Neve', 'Luna del Verme', 'Luna Rosa', 'Luna dei Fiori', 'Luna delle Fragole', 'Luna del Cervo', 'Luna dello Storione', 'Luna del Mais', 'Luna del Cacciatore', 'Luna del Castoro', 'Luna Fredda', 'Luna del Raccolto'],
  ro: ['Luna Lupului', 'Luna Zăpezii', 'Luna Viermelui', 'Luna Roz', 'Luna Florilor', 'Luna Căpșunilor', 'Luna Cerbului', 'Luna Sturionului', 'Luna Porumbului', 'Luna Vânătorului', 'Luna Castorului', 'Luna Rece', 'Luna Recoltei'],
  en: ['Wolf Moon', 'Snow Moon', 'Worm Moon', 'Pink Moon', 'Flower Moon', 'Strawberry Moon', 'Buck Moon', 'Sturgeon Moon', 'Corn Moon', 'Hunter’s Moon', 'Beaver Moon', 'Cold Moon', 'Harvest Moon'],
  es: ['Luna del Lobo', 'Luna de Nieve', 'Luna de Gusano', 'Luna Rosa', 'Luna de las Flores', 'Luna de Fresa', 'Luna del Ciervo', 'Luna del Esturión', 'Luna del Maíz', 'Luna del Cazador', 'Luna del Castor', 'Luna Fría', 'Luna de la Cosecha']
};
// month 0–11, day of the full moon
const moonName = (lang, month, day) => NAMES[lang][(month === 8 && day >= 8) || (month === 9 && day <= 7) ? 12 : month];
const PL_IN = ['w styczniu', 'w lutym', 'w marcu', 'w kwietniu', 'w maju', 'w czerwcu', 'w lipcu', 'w sierpniu', 'we wrześniu', 'w październiku', 'w listopadzie', 'w grudniu'];

// Italian: "il 22 gennaio", but "l’8", "l’11"; Romanian: "17 zile", but "29 de zile"
const itIl = d => (/^(8|11) /.test(d) ? `l’${d}` : `il ${d}`);
const itDel = d => (/^(8|11) /.test(d) ? `dell’${d}` : `del ${d}`);
const roDays = n => (n % 100 === 0 || n % 100 > 19 ? `${n} de zile` : `${n} zile`);

// Bulgarian, the month pages only (28 Dec 2026, owner): "пълнолуние януари 2027" went from position 1.9 to 5–6 behind pages
// whose H1 is the query, while ours was "Лунен календар за януари 2027". Not in ANSWERS: /luna/pylnolunie/ and the lists of new
// moons keep their own Bulgarian texts. What changes once the full moon is over is volatile (build-sitemap.js).
const MONTH_BG = {
  h1: c => `Пълнолуние ${c.month} ${c.y} – ${c.isSuper ? 'суперлуна на ' : ''}${c.date}, ${c.time} ч.`,
  lead: c => `<strong><!-- volatile -->${c.days < 0 ? `Пълнолунието през ${c.month} ${c.y} г. беше` : `Пълнолунието през ${c.month} ${c.y} г. е`}<!-- /volatile --> на ${c.date}, ${c.weekday}, в ${c.time} ч.</strong>${c.isSuper || c.name ? ` ${c.isSuper ? 'Това е суперлуна' : 'Наричат го още'}${c.name ? `${c.isSuper ? ', наричана още' : ''} ${c.name}` : ''}.` : ''}${c.blue ? ` Второто пълнолуние в месеца е на ${c.blue} („синя луна“).` : ''}${c.newDate ? ` Новолунието е на ${c.newDate} в ${c.newTime} ч.` : ''} По-долу е лунният календар за ${c.month} ${c.y} ден по ден.`,
  zone: 'Часовете са по българско време.',
  watchH: 'Кога се вижда най-добре пълнолунието?',
  watch: c => `<!-- volatile -->${c.days < 0 ? 'Пълнолунието мина; таблицата остава за справка.'
    : (c.early ? `Вечерта на ${c.eve} (изгрев на Луната в София в ${c.riseEve} ч.) и вечерта на ${c.day} (в ${c.riseDay} ч.).` : `Вечерта на ${c.day}: в София Луната изгрява в ${c.riseDay} ч.`) + ' Малко след изгрева тя е ниско на изток и изглежда особено голяма.'}<!-- /volatile -->`,
  nameLi: c => `<strong>Името.</strong> „${c.name}“ идва от северноамериканските алманаси, в които пълнолунието на всеки месец има име. Цветът на Луната не се променя.`,
  kmLi: c => `<strong>Разстоянието.</strong> При пълнолунието Луната е на около ${c.km} км от Земята.${c.isSuper ? ` Под ${c.limit} км говорим за суперлуна; с просто око разликата почти не се забелязва.` : ''}`,
  tableH: 'Изгрев на Луната по градове', city: 'Град',
  next: y => `Пълнолуние ${y} – всички дати`, newMoons: y => `Новолуние ${y}`
};

const ANSWERS = {
  de: {
    h1: c => `Vollmond ${c.month} ${c.y} – ${c.isSuper ? 'Supermond am ' : ''}${c.date}, ${c.time} Uhr`,
    lead: c => `<strong>Der Vollmond im ${c.month} ${c.y} ist am ${c.weekday}, ${c.date}, um ${c.time} Uhr (${c.tz}).</strong>${c.isSuper || c.name ? ` ${c.isSuper ? 'Es ist ein Supermond' : 'Er'}${c.name ? `${c.isSuper ? ', auch' : ' wird auch'} ${c.name} genannt` : ''}.` : ''}${c.blue ? ` Der zweite Vollmond des Monats ist am ${c.blue} („Blauer Mond“).` : ''}${c.newDate ? ` Neumond ist am ${c.newDate} um ${c.newTime} Uhr.` : ''}`,
    zone: 'Alle Zeiten gelten für Deutschland, Österreich und die Schweiz.',
    watchH: 'Wann ist der Vollmond am besten zu sehen?',
    watch: c => (c.early ? `Am Abend des ${c.eve} (Mondaufgang in Berlin um ${c.riseEve} Uhr) und am Abend des ${c.day} (um ${c.riseDay} Uhr).` : `Am Abend des ${c.day}: In Berlin geht der Mond um ${c.riseDay} Uhr auf.`) + ' Kurz nach dem Aufgang steht er tief im Osten und wirkt besonders groß.',
    nameLi: c => `<strong>Der Name.</strong> „${c.name}“ stammt aus nordamerikanischen Almanachen, die dem Vollmond jedes Monats einen Namen geben. Die Farbe des Mondes ändert sich nicht.`,
    kmLi: c => `<strong>Die Entfernung.</strong> Bei Vollmond ist der Mond rund ${c.km} km von der Erde entfernt.${c.isSuper ? ` Unter ${c.limit} km sprechen wir von einem Supermond; mit bloßem Auge ist der Unterschied kaum zu sehen.` : ''}`,
    tableH: 'Mondaufgang nach Städten', city: 'Stadt',
    next: y => `Vollmond ${y} – alle Termine`, newMoons: y => `Neumond ${y}`,
    pageTitle: c => `Vollmond ${c.y}: alle Termine – nächster am ${c.date}, ${c.time} Uhr`,
    pageH1: c => `Vollmond ${c.y} – der nächste am ${c.weekday}, ${c.date}`,
    ask: 'Wann ist Vollmond?',
    left: c => (c.days === 0 ? 'Das ist heute.' : c.days === 1 ? 'Das ist morgen.' : `Das ist in ${c.days} Tagen.`),
    called: c => ` Er wird auch ${c.name} genannt.`,
    newTitle: c => `Neumond ${c.month} ${c.y} – ${c.date}, ${c.time} Uhr | alle Termine ${c.y}`,
    newLead: c => `<strong>Der nächste Neumond ist am ${c.weekday}, ${c.dateY}, um ${c.time} Uhr (${c.tz}).</strong>`
  },
  nl: {
    h1: c => `Volle maan ${c.month} ${c.y} – ${c.isSuper ? 'supermaan op ' : ''}${c.date}, ${c.time}`,
    lead: c => `<strong>De volle maan in ${c.month} ${c.y} is op ${c.weekday} ${c.date} om ${c.time} (Nederlandse en Belgische tijd).</strong>${c.isSuper || c.name ? ` ${c.isSuper ? 'Het is een supermaan' : 'Deze volle maan'}${c.name ? `${c.isSuper ? ', ook wel' : ' heet ook wel'} ${c.name}${c.isSuper ? ' genoemd' : ''}` : ''}.` : ''}${c.blue ? ` De tweede volle maan van de maand is op ${c.blue} (een "blauwe maan").` : ''}${c.newDate ? ` Nieuwe maan is op ${c.newDate} om ${c.newTime}.` : ''}`,
    zone: 'Alle tijden gelden voor Nederland en België.',
    watchH: 'Wanneer is de volle maan het best te zien?',
    watch: c => (c.early ? `Op de avond van ${c.eve} (maanopkomst in Amsterdam om ${c.riseEve}) en op de avond van ${c.day} (om ${c.riseDay}).` : `Op de avond van ${c.day}: in Amsterdam komt de maan om ${c.riseDay} op.`) + ' Kort na maanopkomst staat hij laag in het oosten en lijkt hij extra groot.',
    nameLi: c => `<strong>De naam.</strong> ‘${c.name}’ komt uit Noord-Amerikaanse almanakken, die de volle maan van elke maand een naam geven. De kleur van de maan verandert niet.`,
    kmLi: c => `<strong>De afstand.</strong> Bij volle maan staat de maan op ongeveer ${c.km} km van de aarde.${c.isSuper ? ` Onder ${c.limit} km noemen we het een supermaan; met het blote oog is het verschil nauwelijks te zien.` : ''}`,
    tableH: 'Maanopkomst per stad', city: 'Stad',
    next: y => `Volle maan ${y} – alle data`, newMoons: y => `Nieuwe maan ${y}`,
    pageTitle: c => `Volle maan ${c.y}: alle data – de volgende op ${c.date}, ${c.time}`,
    pageH1: c => `Volle maan ${c.y} – de volgende op ${c.weekday} ${c.date}`,
    ask: 'Wanneer is het volle maan?',
    left: c => (c.days === 0 ? 'Dat is vandaag.' : c.days === 1 ? 'Dat is morgen.' : `Dat is over ${c.days} dagen.`),
    called: c => ` Deze volle maan heet ook wel ${c.name}.`,
    newTitle: c => `Nieuwe maan ${c.month} ${c.y} – ${c.date}, ${c.time} | alle data ${c.y}`,
    newLead: c => `<strong>De volgende nieuwe maan is op ${c.weekday} ${c.dateY} om ${c.time}.</strong>`
  },
  fr: {
    h1: c => `Pleine lune ${c.month} ${c.y} – ${c.isSuper ? 'super-lune le ' : ''}${c.date}, ${c.time}`,
    lead: c => `<strong>La pleine lune ${/^[ao]/.test(c.month) ? 'd’' : 'de '}${c.month} ${c.y} a lieu le ${c.weekday} ${c.date} à ${c.time} (heure de Paris et de Bruxelles).</strong>${c.isSuper || c.name ? ` ${c.isSuper ? 'C’est une super-lune' : 'On l’appelle aussi'}${c.name ? `${c.isSuper ? ', appelée aussi' : ''} « ${c.name} »` : ''}.` : ''}${c.blue ? ` La deuxième pleine lune du mois a lieu le ${c.blue} (une « lune bleue »).` : ''}${c.newDate ? ` La nouvelle lune est le ${c.newDate} à ${c.newTime}.` : ''}`,
    zone: 'Toutes les heures sont valables pour la France, la Belgique et la Suisse.',
    watchH: 'Quand voir la pleine lune ?',
    watch: c => (c.early ? `Le soir du ${c.eve} (lever de la Lune à Paris à ${c.riseEve}) et le soir du ${c.day} (à ${c.riseDay}).` : `Le soir du ${c.day} : à Paris, la Lune se lève à ${c.riseDay}.`) + ' Peu après son lever, elle est basse à l’est et paraît particulièrement grande.',
    nameLi: c => `<strong>Le nom.</strong> « ${c.name} » vient des almanachs nord-américains, qui donnent un nom à la pleine lune de chaque mois. La couleur de la Lune ne change pas.`,
    kmLi: c => `<strong>La distance.</strong> Au moment de la pleine lune, la Lune est à environ ${c.km} km de la Terre.${c.isSuper ? ` En dessous de ${c.limit} km, nous parlons de super-lune ; à l’œil nu, la différence est à peine visible.` : ''}`,
    tableH: 'Lever de la Lune par ville', city: 'Ville',
    next: y => `Pleine lune ${y} – toutes les dates`, newMoons: y => `Nouvelle lune ${y}`,
    pageTitle: c => `Pleine lune ${c.y} : toutes les dates – la prochaine le ${c.date}, ${c.time}`,
    pageH1: c => `Pleine lune ${c.y} – la prochaine le ${c.weekday} ${c.date}`,
    ask: 'Quand est la pleine lune ?',
    left: c => (c.days === 0 ? 'C’est aujourd’hui.' : c.days === 1 ? 'C’est demain.' : `C’est dans ${c.days} jours.`),
    called: c => ` On l’appelle aussi « ${c.name} ».`,
    newTitle: c => `Nouvelle lune ${c.month} ${c.y} – ${c.date}, ${c.time} | dates ${c.y}`,
    newLead: c => `<strong>La prochaine nouvelle lune a lieu le ${c.weekday} ${c.dateY} à ${c.time}.</strong>`
  },
  pl: {
    h1: c => `Pełnia księżyca ${c.month} ${c.y} – ${c.isSuper ? 'superksiężyc ' : ''}${c.date}, ${c.time}`,
    lead: c => `<strong>Pełnia Księżyca ${PL_IN[c.m]} ${c.y} przypada ${c.date} (${c.weekday}) o ${c.time} czasu polskiego.</strong>${c.isSuper || c.name ? ` ${c.isSuper ? 'To superksiężyc' : 'Znana jest też jako'}${c.name ? `${c.isSuper ? ', znany też jako' : ''} „${c.name}”` : ''}.` : ''}${c.blue ? ` Druga pełnia w tym miesiącu wypada ${c.blue} („niebieski księżyc”).` : ''}${c.newDate ? ` Nów jest ${c.newDate} o ${c.newTime}.` : ''}`,
    zone: 'Wszystkie godziny podano w czasie polskim.',
    watchH: 'Kiedy najlepiej oglądać pełnię?',
    watch: c => (c.early ? `Wieczorem ${c.eve} (wschód Księżyca w Warszawie o ${c.riseEve}) i wieczorem ${c.day} (o ${c.riseDay}).` : `Wieczorem ${c.day}: w Warszawie Księżyc wschodzi o ${c.riseDay}.`) + ' Tuż po wschodzie jest nisko na wschodzie i wydaje się szczególnie duży.',
    nameLi: c => `<strong>Nazwa.</strong> „${c.name}” pochodzi z północnoamerykańskich almanachów, w których pełnia każdego miesiąca ma swoją nazwę. Kolor Księżyca się nie zmienia.`,
    kmLi: c => `<strong>Odległość.</strong> W czasie pełni Księżyc jest około ${c.km} km od Ziemi.${c.isSuper ? ` Poniżej ${c.limit} km mówimy o superksiężycu; gołym okiem różnicę trudno zauważyć.` : ''}`,
    tableH: 'Wschód Księżyca w miastach', city: 'Miasto',
    next: y => `Pełnia księżyca ${y} – wszystkie daty`, newMoons: y => `Nów ${y}`,
    pageTitle: c => `Pełnia księżyca ${c.y}: wszystkie daty – najbliższa ${c.date}, ${c.time}`,
    pageH1: c => `Pełnia księżyca ${c.y} – najbliższa ${c.date} (${c.weekday})`,
    ask: 'Kiedy jest pełnia?',
    left: c => (c.days === 0 ? 'To dziś.' : c.days === 1 ? 'To jutro.' : `Zostało dni: ${c.days}.`),
    called: c => ` Znana jest też jako „${c.name}”.`,
    newTitle: c => `Nów ${c.month} ${c.y} – ${c.date}, ${c.time} | wszystkie daty ${c.y}`,
    newLead: c => `<strong>Najbliższy nów przypada ${c.dateY} (${c.weekday}) o ${c.time} czasu polskiego.</strong>`
  },
  it: {
    h1: c => `Luna piena ${c.month} ${c.y} – ${c.isSuper ? `superluna ${itIl(c.date)}` : c.date}, ${c.time}`,
    lead: c => `<strong>La luna piena di ${c.month} ${c.y} è ${c.weekday} ${c.date} alle ore ${c.time} (ora italiana).</strong>${c.isSuper || c.name ? ` ${c.isSuper ? 'È una superluna' : 'È chiamata anche'}${c.name ? `${c.isSuper ? ', chiamata anche' : ''} «${c.name}»` : ''}.` : ''}${c.blue ? ` La seconda luna piena del mese è ${itIl(c.blue)} (una «luna blu»).` : ''}${c.newDate ? ` La luna nuova è ${itIl(c.newDate)} alle ore ${c.newTime}.` : ''}`,
    zone: 'Tutti gli orari sono in ora italiana.',
    watchH: 'Quando vedere la luna piena?',
    watch: c => (c.early ? `La sera ${itDel(c.eve)} (a Roma la Luna sorge alle ore ${c.riseEve}) e la sera ${itDel(c.day)} (alle ore ${c.riseDay}).` : `La sera ${itDel(c.day)}: a Roma la Luna sorge alle ore ${c.riseDay}.`) + ' Poco dopo il sorgere è bassa a est e sembra particolarmente grande.',
    nameLi: c => `<strong>Il nome.</strong> «${c.name}» viene dagli almanacchi nordamericani, che danno un nome alla luna piena di ogni mese. Il colore della Luna non cambia.`,
    kmLi: c => `<strong>La distanza.</strong> Al momento della luna piena la Luna è a circa ${c.km} km dalla Terra.${c.isSuper ? ` Sotto i ${c.limit} km parliamo di superluna; a occhio nudo la differenza si nota appena.` : ''}`,
    tableH: 'Sorgere della Luna nelle città', city: 'Città',
    next: y => `Luna piena ${y} – tutte le date`, newMoons: y => `Luna nuova ${y}`,
    pageTitle: c => `Luna piena ${c.y}: tutte le date – la prossima ${itIl(c.date)}, ${c.time}`,
    pageH1: c => `Luna piena ${c.y} – la prossima ${c.weekday} ${c.date}`,
    ask: 'Quando è la luna piena?',
    left: c => (c.days === 0 ? 'È oggi.' : c.days === 1 ? 'È domani.' : `Mancano ${c.days} giorni.`),
    called: c => ` È chiamata anche «${c.name}».`,
    newTitle: c => `Luna nuova ${c.month} ${c.y} – ${c.date}, ${c.time} | tutte le date ${c.y}`,
    newLead: c => `<strong>La prossima luna nuova è ${c.weekday} ${c.dateY} alle ore ${c.time}.</strong>`
  },
  ro: {
    h1: c => `Lună plină ${c.month} ${c.y} – ${c.isSuper ? 'superlună pe ' : ''}${c.date}, ${c.time}`,
    lead: c => `<strong>Luna plină din ${c.month} ${c.y} este ${c.weekday}, ${c.date}, la ora ${c.time} (ora României).</strong>${c.isSuper || c.name ? ` ${c.isSuper ? 'Este o superlună' : 'Mai este numită'}${c.name ? `${c.isSuper ? ', numită și' : ''} „${c.name}”` : ''}.` : ''}${c.blue ? ` A doua lună plină a lunii este pe ${c.blue} (o „lună albastră”).` : ''}${c.newDate ? ` Luna nouă este pe ${c.newDate}, la ora ${c.newTime}.` : ''}`,
    zone: 'Toate orele sunt valabile pentru România și Republica Moldova.',
    watchH: 'Când se vede cel mai bine luna plină?',
    watch: c => (c.early ? `În seara de ${c.eve} (la București Luna răsare la ora ${c.riseEve}) și în seara de ${c.day} (la ora ${c.riseDay}).` : `În seara de ${c.day}: la București Luna răsare la ora ${c.riseDay}.`) + ' La scurt timp după răsărit este jos, spre est, și pare deosebit de mare.',
    nameLi: c => `<strong>Numele.</strong> „${c.name}” vine din almanahurile nord-americane, care dau un nume lunii pline din fiecare lună. Culoarea Lunii nu se schimbă.`,
    kmLi: c => `<strong>Distanța.</strong> În momentul lunii pline, Luna este la circa ${c.km} km de Pământ.${c.isSuper ? ` Sub ${c.limit} km vorbim de superlună; cu ochiul liber, diferența abia se observă.` : ''}`,
    tableH: 'Răsăritul Lunii pe orașe', city: 'Oraș',
    next: y => `Lună plină ${y} – toate datele`, newMoons: y => `Lună nouă ${y}`,
    pageTitle: c => `Lună plină ${c.y}: toate datele – următoarea pe ${c.date}, ${c.time}`,
    pageH1: c => `Lună plină ${c.y} – următoarea este ${c.weekday}, ${c.date}`,
    ask: 'Când este lună plină?',
    left: c => (c.days === 0 ? 'Este astăzi.' : c.days === 1 ? 'Este mâine.' : `Mai sunt ${roDays(c.days)}.`),
    called: c => ` Mai este numită „${c.name}”.`,
    newTitle: c => `Lună nouă ${c.month} ${c.y} – ${c.date}, ${c.time} | toate datele ${c.y}`,
    newLead: c => `<strong>Următoarea lună nouă este ${c.weekday}, ${c.dateY}, la ora ${c.time}.</strong>`
  },
  // English and Spanish the same way (25 Dec 2026, owner)
  en: {
    h1: c => `Full moon ${c.month} ${c.y} – ${c.isSuper ? 'supermoon on ' : ''}${c.date}, ${c.time}`,
    lead: c => `<strong>The full moon in ${c.month} ${c.y} is on ${c.weekday}, ${c.date}, at ${c.time} UK time.</strong>${c.isSuper || c.name ? ` ${c.isSuper ? 'It is a supermoon' : 'It is also called'}${c.name ? `${c.isSuper ? ', also called' : ''} the ${c.name}` : ''}.` : ''}${c.blue ? ` The second full moon of the month is on ${c.blue} (a “blue moon”).` : ''}${c.newDate ? ` The new moon is on ${c.newDate} at ${c.newTime}.` : ''}`,
    zone: 'All times are UK time, the same as in Ireland.',
    watchH: 'When is the best time to see the full moon?',
    watch: c => (c.early ? `On the evening of ${c.eve} (moonrise in London at ${c.riseEve}) and on the evening of ${c.day} (at ${c.riseDay}).` : `On the evening of ${c.day}: in London the Moon rises at ${c.riseDay}.`) + ' Shortly after moonrise it is low in the east and looks especially big.',
    nameLi: c => `<strong>The name.</strong> “${c.name}” comes from North American almanacs, which give the full moon of every month a name. The colour of the Moon does not change.`,
    kmLi: c => `<strong>The distance.</strong> At full moon the Moon is about ${c.km} km from the Earth.${c.isSuper ? ` Below ${c.limit} km we call it a supermoon; with the naked eye the difference is hard to see.` : ''}`,
    tableH: 'Moonrise by city', city: 'City',
    next: y => `Full moon ${y} – all dates`, newMoons: y => `New moon ${y}`,
    pageTitle: c => `Full moon ${c.y}: all dates – the next on ${c.date}, ${c.time}`,
    pageH1: c => `Full moon ${c.y} – the next on ${c.weekday}, ${c.date}`,
    ask: 'When is the full moon?',
    left: c => (c.days === 0 ? 'That is today.' : c.days === 1 ? 'That is tomorrow.' : `That is in ${c.days} days.`),
    called: c => ` It is also called the ${c.name}.`,
    newTitle: c => `New moon ${c.month} ${c.y} – ${c.date}, ${c.time} | all dates ${c.y}`,
    newLead: c => `<strong>The next new moon is on ${c.weekday}, ${c.dateY}, at ${c.time} UK time.</strong>`
  },
  es: {
    h1: c => `Luna llena ${c.month} ${c.y} – ${c.isSuper ? 'superluna el ' : ''}${c.date}, ${c.time}`,
    lead: c => `<strong>La luna llena de ${c.month} de ${c.y} es el ${c.weekday} ${c.date} a las ${c.time} (hora peninsular española).</strong>${c.isSuper || c.name ? ` ${c.isSuper ? 'Es una superluna' : 'También se llama'}${c.name ? `${c.isSuper ? ', llamada también' : ''} «${c.name}»` : ''}.` : ''}${c.blue ? ` La segunda luna llena del mes es el ${c.blue} (una «luna azul»).` : ''}${c.newDate ? ` La luna nueva es el ${c.newDate} a las ${c.newTime}.` : ''}`,
    zone: 'Todas las horas son peninsulares; en Canarias, una hora menos.',
    watchH: '¿Cuándo se ve mejor la luna llena?',
    watch: c => (c.early ? `La noche del ${c.eve} (en Madrid la Luna sale a las ${c.riseEve}) y la noche del ${c.day} (a las ${c.riseDay}).` : `La noche del ${c.day}: en Madrid la Luna sale a las ${c.riseDay}.`) + ' Poco después de salir está baja en el este y parece especialmente grande.',
    nameLi: c => `<strong>El nombre.</strong> «${c.name}» viene de los almanaques norteamericanos, que dan un nombre a la luna llena de cada mes. El color de la Luna no cambia.`,
    kmLi: c => `<strong>La distancia.</strong> En el momento de la luna llena, la Luna está a unos ${c.km} km de la Tierra.${c.isSuper ? ` Por debajo de ${c.limit} km hablamos de superluna; a simple vista la diferencia apenas se nota.` : ''}`,
    tableH: 'Salida de la Luna por ciudades', city: 'Ciudad',
    next: y => `Luna llena ${y} – todas las fechas`, newMoons: y => `Luna nueva ${y}`,
    pageTitle: c => `Luna llena ${c.y}: todas las fechas – la próxima el ${c.date}, ${c.time}`,
    pageH1: c => `Luna llena ${c.y} – la próxima, el ${c.weekday} ${c.date}`,
    ask: '¿Cuándo es la luna llena?',
    left: c => (c.days === 0 ? 'Es hoy.' : c.days === 1 ? 'Es mañana.' : `Faltan ${c.days} días.`),
    called: c => ` También se llama «${c.name}».`,
    newTitle: c => `Luna nueva ${c.month} ${c.y} – ${c.date}, ${c.time} | todas las fechas ${c.y}`,
    newLead: c => `<strong>La próxima luna nueva es el ${c.weekday} ${c.dateY} a las ${c.time}.</strong>`
  }
};
module.exports = { ANSWERS, MONTH_BG, moonName };
