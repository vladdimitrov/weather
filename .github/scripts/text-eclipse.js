// Texts of the page of the solar eclipse of 2 August 2027 (build-eclipse.js). Only what is computed or generally known; the safety
// part says the same in every language: eclipse glasses (ISO 12312-2) the whole time where the eclipse is partial.
// c: { city, start, max, end, pct } (times in the local time of the city)
module.exports = {
  bg: {
    title: 'Слънчево затъмнение на 2 август 2027 – часове и закритие по градове',
    description: c => `Слънчевото затъмнение на 2 август 2027 г. (понеделник) в ${c.city}: начало ${c.start}, максимум ${c.max}, край ${c.end} ч., закрити са ${c.pct}% от Слънцето. Часовете за градовете в България и Европа и къде е пълно.`,
    h1: 'Слънчево затъмнение на 2 август 2027',
    lead: c => `<strong>В София затъмнението започва в ${c.start} ч., най-силно е в ${c.max} ч. (закрити са ${c.pct}% от Слънцето) и свършва в ${c.end} ч.</strong> Денят е понеделник, 2 август 2027 г. В цяла България то е частично; пълно е само в тясна ивица през най-южна Испания и Северна Африка.`,
    pickH: 'Избери своя град', pick: 'Град', start: 'Начало', max: 'Максимум', end: 'Край', pct: 'Закрито Слънце', local: 'Местно време.',
    homeH: 'Часове за градовете в България', totalH: 'Къде затъмнението е пълно', total: 'Пълно', about: m => `около ${m} мин`, none: 'Не се вижда',
    totalP: 'Ивицата на пълното затъмнение минава през Гибралтарския проток, Мароко, Алжир, Тунис, Либия и Египет, където край Луксор то трае малко над 6 минути. В континентална Европа го виждат само най-южна Испания и Гибралтар. Дори при 99% закрито Слънце небето остава светло – короната се вижда само в ивицата.',
    safeH: 'Как да го гледаш безопасно', safe: ['През цялото време носи специални очила за затъмнение (стандарт ISO 12312-2). Обикновените слънчеви очила не пазят.', 'Не гледай през бинокъл, телескоп или фотоапарат без слънчев филтър отпред.', 'Без очила: пробий малка дупка в картон и гледай образа на Слънцето върху лист хартия, с гръб към него.'],
    noteH: 'Как са сметнати часовете', note: 'Положението на Слънцето и Луната е изчислено за всеки град; сравнено е с публикувани данни и се различава с около минута. Закритието е частта от диска на Слънцето.',
    sky: 'Метеорни потоци и други събития →', moon: 'Лунен календар →', crumb: 'Затъмнение 2027', schema: 'Слънчево затъмнение на 2 август 2027', home: 'sofia'
  },
  en: {
    title: 'Solar eclipse 2 August 2027 – times and coverage by city',
    description: c => `The solar eclipse of Monday, 2 August 2027 in ${c.city}: starts ${c.start}, maximum ${c.max}, ends ${c.end}, ${c.pct}% of the Sun covered. Times for cities in the UK, Ireland and Europe and where it is total.`,
    h1: 'Solar eclipse on 2 August 2027',
    lead: c => `<strong>In ${c.city} the eclipse starts at ${c.start}, is deepest at ${c.max} (${c.pct}% of the Sun covered) and ends at ${c.end}.</strong> The day is Monday, 2 August 2027. In the United Kingdom and Ireland it is partial; it is total only in a narrow band across the far south of Spain and North Africa.`,
    pickH: 'Choose your city', pick: 'City', start: 'Start', max: 'Maximum', end: 'End', pct: 'Sun covered', local: 'Local time.',
    homeH: 'Times for cities in the United Kingdom and Ireland', totalH: 'Where the eclipse is total', total: 'Total', about: m => `about ${m} min`, none: 'Not visible',
    totalP: 'The band of totality crosses the Strait of Gibraltar, Morocco, Algeria, Tunisia, Libya and Egypt, where it lasts a little over 6 minutes near Luxor. In mainland Europe only the far south of Spain and Gibraltar see it. Even with 99% of the Sun covered the sky stays light: the corona is visible only inside the band.',
    safeH: 'How to watch it safely', safe: ['Wear special eclipse glasses (ISO 12312-2) the whole time. Ordinary sunglasses do not protect your eyes.', 'Do not look through binoculars, a telescope or a camera without a solar filter in front.', 'Without glasses: make a small hole in a piece of card and watch the image of the Sun on a sheet of paper, with your back to it.'],
    noteH: 'How the times are computed', note: 'The positions of the Sun and the Moon are computed for every city; compared with published data they differ by about a minute at most. The coverage is the part of the disc of the Sun.',
    sky: 'Meteor showers and other events →', moon: 'Moon calendar →', crumb: 'Eclipse 2027', schema: 'Solar eclipse of 2 August 2027', home: 'london'
  },
  de: {
    title: 'Sonnenfinsternis 2. August 2027 – Uhrzeiten und Bedeckung nach Stadt',
    description: c => `Die Sonnenfinsternis am Montag, 2. August 2027, in ${c.city}: Beginn ${c.start}, Maximum ${c.max}, Ende ${c.end} Uhr, ${c.pct} % der Sonne bedeckt. Uhrzeiten für Städte in Deutschland, Österreich und der Schweiz und wo sie total ist.`,
    h1: 'Sonnenfinsternis am 2. August 2027',
    lead: c => `<strong>In ${c.city} beginnt die Finsternis um ${c.start} Uhr, am stärksten ist sie um ${c.max} Uhr (${c.pct} % der Sonne sind bedeckt), sie endet um ${c.end} Uhr.</strong> Es ist Montag, der 2. August 2027. In Deutschland, Österreich und der Schweiz ist sie partiell; total ist sie nur in einem schmalen Streifen über dem äußersten Süden Spaniens und Nordafrika.`,
    pickH: 'Stadt wählen', pick: 'Stadt', start: 'Beginn', max: 'Maximum', end: 'Ende', pct: 'Sonne bedeckt', local: 'Ortszeit.',
    homeH: 'Uhrzeiten für Deutschland, Österreich und die Schweiz', totalH: 'Wo die Finsternis total ist', total: 'Total', about: m => `etwa ${m} Min.`, none: 'Nicht sichtbar',
    totalP: 'Der Streifen der totalen Finsternis verläuft über die Straße von Gibraltar, Marokko, Algerien, Tunesien, Libyen und Ägypten, wo sie bei Luxor etwas mehr als 6 Minuten dauert. Auf dem europäischen Festland ist sie nur im äußersten Süden Spaniens und in Gibraltar total. Selbst bei 99 % Bedeckung bleibt der Himmel hell: Die Korona ist nur im Streifen zu sehen.',
    safeH: 'So beobachten Sie sie sicher', safe: ['Tragen Sie die ganze Zeit eine spezielle Finsternisbrille (ISO 12312-2). Eine normale Sonnenbrille schützt die Augen nicht.', 'Schauen Sie nicht durch Fernglas, Teleskop oder Kamera ohne Sonnenfilter vor dem Objektiv.', 'Ohne Brille: ein kleines Loch in einen Karton stechen und das Bild der Sonne auf einem Blatt Papier betrachten, mit dem Rücken zur Sonne.'],
    noteH: 'So sind die Zeiten berechnet', note: 'Die Positionen von Sonne und Mond sind für jede Stadt berechnet; gegenüber veröffentlichten Daten weichen sie höchstens um etwa eine Minute ab. Die Bedeckung ist der Anteil der Sonnenscheibe.',
    sky: 'Sternschnuppen und andere Ereignisse →', moon: 'Mondkalender →', crumb: 'Sonnenfinsternis 2027', schema: 'Sonnenfinsternis am 2. August 2027', home: 'berlin'
  },
  fr: {
    title: 'Éclipse solaire du 2 août 2027 – heures et pourcentage par ville',
    description: c => `L’éclipse solaire du lundi 2 août 2027 à ${c.city} : début ${c.start}, maximum ${c.max}, fin ${c.end}, ${c.pct} % du Soleil caché. Heures pour les villes de France, de Belgique et de Suisse et où elle est totale.`,
    h1: 'Éclipse solaire du 2 août 2027',
    lead: c => `<strong>À ${c.city}, l’éclipse commence à ${c.start}, atteint son maximum à ${c.max} (${c.pct} % du Soleil caché) et se termine à ${c.end}.</strong> C’est le lundi 2 août 2027. En France, en Belgique et en Suisse, elle est partielle ; elle n’est totale que dans une bande étroite passant par l’extrême sud de l’Espagne et l’Afrique du Nord.`,
    pickH: 'Choisissez votre ville', pick: 'Ville', start: 'Début', max: 'Maximum', end: 'Fin', pct: 'Soleil caché', local: 'Heure locale.',
    homeH: 'Heures pour la France, la Belgique et la Suisse', totalH: 'Où l’éclipse est totale', total: 'Totale', about: m => `environ ${m} min`, none: 'Non visible',
    totalP: 'La bande de totalité traverse le détroit de Gibraltar, le Maroc, l’Algérie, la Tunisie, la Libye et l’Égypte, où elle dure un peu plus de 6 minutes près de Louxor. En Europe continentale, seuls l’extrême sud de l’Espagne et Gibraltar la voient totale. Même avec 99 % du Soleil caché, le ciel reste clair : la couronne n’est visible que dans la bande.',
    safeH: 'Comment l’observer sans danger', safe: ['Portez des lunettes spéciales pour éclipse (ISO 12312-2) pendant toute l’observation. Des lunettes de soleil ordinaires ne protègent pas.', 'Ne regardez pas dans des jumelles, un télescope ou un appareil photo sans filtre solaire à l’avant.', 'Sans lunettes : percez un petit trou dans un carton et regardez l’image du Soleil sur une feuille de papier, dos au Soleil.'],
    noteH: 'Comment les heures sont calculées', note: 'Les positions du Soleil et de la Lune sont calculées pour chaque ville ; l’écart avec les données publiées est d’environ une minute au plus. Le pourcentage est la part du disque solaire cachée.',
    sky: 'Étoiles filantes et autres événements →', moon: 'Calendrier lunaire →', crumb: 'Éclipse 2027', schema: 'Éclipse solaire du 2 août 2027', home: 'paris'
  },
  es: {
    title: 'Eclipse solar 2 de agosto de 2027 – horas y porcentaje por ciudad',
    description: c => `El eclipse solar del lunes 2 de agosto de 2027 en ${c.city}: inicio ${c.start}, máximo ${c.max}, fin ${c.end}, ${c.pct} % del Sol cubierto. Horas por ciudad y dónde será total en España: Cádiz, Málaga, Tarifa, Ceuta.`,
    h1: 'Eclipse solar del 2 de agosto de 2027',
    lead: c => `<strong>En ${c.city} el eclipse empieza a las ${c.start}, llega al máximo a las ${c.max} (${c.pct} % del Sol cubierto) y termina a las ${c.end}.</strong> Es el lunes 2 de agosto de 2027. Será total solo en el extremo sur de España, en Ceuta y Melilla y en el norte de África; en el resto del país es parcial.`,
    pickH: 'Elige tu ciudad', pick: 'Ciudad', start: 'Inicio', max: 'Máximo', end: 'Fin', pct: 'Sol cubierto', local: 'Hora local.',
    homeH: 'Horas por ciudad en España', totalH: 'Dónde será total', total: 'Total', about: m => `unos ${m} min`, none: 'No visible',
    totalP: 'La franja de totalidad cruza el estrecho de Gibraltar, Marruecos, Argelia, Túnez, Libia y Egipto, donde dura algo más de 6 minutos cerca de Luxor. En la Europa continental solo la ven el extremo sur de España y Gibraltar. Incluso con el 99 % del Sol cubierto el cielo sigue claro: la corona solo se ve dentro de la franja.',
    safeH: 'Cómo verlo con seguridad', safe: ['Usa gafas especiales para eclipses (ISO 12312-2). Las gafas de sol normales no protegen. Solo dentro de la franja, y solo durante la fase total, se puede mirar sin ellas.', 'No mires con prismáticos, telescopio o cámara sin un filtro solar delante.', 'Sin gafas: haz un agujero pequeño en un cartón y mira la imagen del Sol sobre una hoja de papel, de espaldas al Sol.'],
    noteH: 'Cómo se calculan las horas', note: 'Las posiciones del Sol y la Luna están calculadas para cada ciudad; se diferencian como mucho en un minuto aproximadamente de los datos publicados. El porcentaje es la parte del disco solar cubierta. Cerca del borde de la franja la duración cambia mucho en pocos kilómetros.',
    sky: 'Lluvias de estrellas y otros eventos →', moon: 'Calendario lunar →', crumb: 'Eclipse 2027', schema: 'Eclipse solar del 2 de agosto de 2027', home: 'madrid'
  },
  it: {
    title: 'Eclissi solare 2 agosto 2027 – orari e percentuale per città',
    description: c => `L’eclissi solare di lunedì 2 agosto 2027 a ${c.city}: inizio ${c.start}, massimo ${c.max}, fine ${c.end}, ${c.pct}% del Sole coperto. Orari per le città italiane e dove è totale.`,
    h1: 'Eclissi solare del 2 agosto 2027',
    lead: c => `<strong>A ${c.city} l’eclissi inizia alle ${c.start}, raggiunge il massimo alle ${c.max} (${c.pct}% del Sole coperto) e termina alle ${c.end}.</strong> È lunedì 2 agosto 2027. Nelle città italiane in tabella è parziale; è totale in una fascia che passa per l’estremo sud della Spagna e il Nord Africa.`,
    pickH: 'Scegli la tua città', pick: 'Città', start: 'Inizio', max: 'Massimo', end: 'Fine', pct: 'Sole coperto', local: 'Ora locale.',
    homeH: 'Orari per le città italiane', totalH: 'Dove l’eclissi è totale', total: 'Totale', about: m => `circa ${m} min`, none: 'Non visibile',
    totalP: 'La fascia di totalità attraversa lo stretto di Gibilterra, il Marocco, l’Algeria, la Tunisia, la Libia e l’Egitto, dove vicino a Luxor dura poco più di 6 minuti. Nell’Europa continentale la vedono totale solo l’estremo sud della Spagna e Gibilterra. Anche con il 99% del Sole coperto il cielo resta chiaro: la corona si vede solo nella fascia.',
    safeH: 'Come osservarla in sicurezza', safe: ['Indossa occhiali speciali per eclissi (ISO 12312-2) per tutto il tempo. I normali occhiali da sole non proteggono.', 'Non guardare con binocolo, telescopio o fotocamera senza un filtro solare davanti.', 'Senza occhiali: fai un piccolo foro in un cartoncino e guarda l’immagine del Sole su un foglio, con le spalle al Sole.'],
    noteH: 'Come sono calcolati gli orari', note: 'Le posizioni del Sole e della Luna sono calcolate per ogni città; rispetto ai dati pubblicati la differenza è al massimo di circa un minuto. La percentuale è la parte coperta del disco solare.',
    sky: 'Stelle cadenti e altri eventi →', moon: 'Calendario lunare →', crumb: 'Eclissi 2027', schema: 'Eclissi solare del 2 agosto 2027', home: 'rome'
  },
  nl: {
    title: 'Zonsverduistering 2 augustus 2027 – tijden en percentage per stad',
    description: c => `De zonsverduistering van maandag 2 augustus 2027 in ${c.city}: begin ${c.start}, maximum ${c.max}, einde ${c.end}, ${c.pct}% van de zon bedekt. Tijden voor steden in Nederland en België en waar ze totaal is.`,
    h1: 'Zonsverduistering op 2 augustus 2027',
    lead: c => `<strong>In ${c.city} begint de verduistering om ${c.start}, het maximum is om ${c.max} (${c.pct}% van de zon bedekt) en ze eindigt om ${c.end}.</strong> Het is maandag 2 augustus 2027. In Nederland en België is ze gedeeltelijk; totaal is ze alleen in een smalle strook over het uiterste zuiden van Spanje en Noord-Afrika.`,
    pickH: 'Kies je stad', pick: 'Stad', start: 'Begin', max: 'Maximum', end: 'Einde', pct: 'Zon bedekt', local: 'Plaatselijke tijd.',
    homeH: 'Tijden voor steden in Nederland en België', totalH: 'Waar de verduistering totaal is', total: 'Totaal', about: m => `ongeveer ${m} min`, none: 'Niet zichtbaar',
    totalP: 'De strook van totaliteit loopt over de Straat van Gibraltar, Marokko, Algerije, Tunesië, Libië en Egypte, waar ze bij Luxor iets meer dan 6 minuten duurt. Op het Europese vasteland zien alleen het uiterste zuiden van Spanje en Gibraltar haar totaal. Zelfs met 99% van de zon bedekt blijft de hemel licht: de corona is alleen in de strook te zien.',
    safeH: 'Zo kijk je veilig', safe: ['Draag de hele tijd een speciale eclipsbril (ISO 12312-2). Een gewone zonnebril beschermt je ogen niet.', 'Kijk niet door een verrekijker, telescoop of camera zonder zonnefilter ervoor.', 'Zonder bril: prik een klein gaatje in een stuk karton en bekijk het beeld van de zon op een vel papier, met je rug naar de zon.'],
    noteH: 'Hoe de tijden zijn berekend', note: 'De posities van de zon en de maan zijn voor elke stad berekend; ze wijken hooguit ongeveer een minuut af van gepubliceerde gegevens. Het percentage is het bedekte deel van de zonneschijf.',
    sky: 'Vallende sterren en andere gebeurtenissen →', moon: 'Maankalender →', crumb: 'Zonsverduistering 2027', schema: 'Zonsverduistering van 2 augustus 2027', home: 'amsterdam'
  }
};
