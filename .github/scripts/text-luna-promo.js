// Texts of the Moon calendar's extra pages and blocks, in the seven languages (bg, en, de, it, es, fr, nl):
//   - the list pages "Full moons <year>" and "New moons <year>" (/luna/<year>/pylnolunie/, /novolunie/)
//   - the questions and answers on /luna/ (also written as FAQPage data)
//   - the subscription to the calendar (the .ics file) and the share button
// Used by build-luna.js. Change the seven languages together.
module.exports = {
  PROMO: {
    bg: {
      listFull: {
        title: y => `Пълнолуния ${y} – дати и часове`,
        h1: y => `Пълнолуния през ${y} г.`,
        description: (y, n, first) => `Всички пълнолуния през ${y} г.: ${n} дати с точен час по българско време, суперлуни и синя луна. Първото е на ${first}.`,
        intro: c => `През ${c.year} г. има ${c.n} пълнолуния. Първото е на ${c.first}, а последното – на ${c.last}.${c.blue ? ` Второто пълнолуние на ${c.blue} е „синя луна“.` : ''}${c.super ? ` Суперлуни: ${c.super}.` : ''} Часовете са по българско време.`,
        sub: 'Пълнолуние'
      },
      listNew: {
        title: y => `Новолуния ${y} – дати и часове`,
        h1: y => `Новолуния през ${y} г.`,
        description: (y, n, first) => `Всички новолуния през ${y} г.: ${n} дати с точен час по българско време. Първото е на ${first}.`,
        intro: c => `През ${c.year} г. има ${c.n} новолуния. Първото е на ${c.first}, а последното – на ${c.last}. Новолунието е най-тъмната нощ на месеца и най-добрата за наблюдение на звезди и мъглявини. Часовете са по българско време.`,
        sub: 'Новолуние'
      },
      cols: { n: '№', date: 'Дата', day: 'Ден', time: 'Час', distance: 'Разстояние', note: 'Бележка' },
      superMoon: 'суперлуна', blueMoon: 'синя луна', km: 'км',
      otherKind: { full: 'Новолуния', new: 'Пълнолуния' },
      listNote: 'Разстоянието е от центъра на Земята до центъра на Луната в момента на фазата. Изчислено е по алгоритъма на Жан Меюс; часовете са проверени спрямо данните на USNO.',
      faqH: 'Често задавани въпроси за Луната',
      faq: c => [
        ['Кога е следващото пълнолуние и новолуние?', `Следващото пълнолуние е на ${c.full}, а следващото новолуние – на ${c.fresh} (българско време).`],
        ['Колко трае лунният цикъл?', 'От едно новолуние до следващото минават средно 29 дни, 12 часа и 44 минути. Това се нарича синодичен месец. Времето между две новолуния може да е с до няколко часа по-кратко или по-дълго, защото орбитата на Луната е елипса.'],
        ['Защо Луната има фази?', 'Луната не свети сама, а отразява слънчева светлина. Докато обикаля около Земята, от нас се вижда различна част от осветената ѝ половина: от тънък сърп през първа четвърт и пълнолуние до последна четвърт и пак новолуние.'],
        ['Какво е суперлуна?', 'Суперлуна е пълнолуние, което съвпада с перигея – най-близката точка от орбитата на Луната (около 356 000 км, срещу 406 000 км в апогея). Тя изглежда до около 14% по-голяма и 30% по-ярка от най-далечното пълнолуние.'],
        ['Какво е синя луна?', `Синя луна е второто пълнолуние в един календарен месец. Не е синя на цвят. ${c.blue ? `Следващата е на ${c.blue}.` : 'В тези две години няма синя луна.'}`]
      ],
      subscribe: {
        h: 'Лунният календар във вашия календар',
        text: years => `Абонирайте се и всички фази на Луната за ${years} ще са във вашия Google, Apple или Outlook календар – с точния час във вашата часова зона. Календарът се допълва всяка година.`,
        btn: '📅 Абонирай се',
        download: 'Изтегли .ics',
        how: 'Google Календар: „Други календари“ → „От URL“ и поставете адреса:'
      },
      share: { btn: '📤 Сподели', copied: '✓ Линкът е копиран' },
      cal: 'Лунен календар',
      ics: { name: 'Фази на Луната', super: 'суперлуна', blue: 'синя луна' }
    },
    en: {
      listFull: {
        title: y => `Full moons ${y} – dates and times`,
        h1: y => `Full moons in ${y}`,
        description: (y, n, first) => `All full moons in ${y}: ${n} dates with the exact time in Bulgarian time, supermoons and the blue moon. The first is on ${first}.`,
        intro: c => `There are ${c.n} full moons in ${c.year}. The first is on ${c.first} and the last on ${c.last}.${c.blue ? ` The second full moon on ${c.blue} is a "blue moon".` : ''}${c.super ? ` Supermoons: ${c.super}.` : ''} Times are Bulgarian time.`,
        sub: 'Full moon'
      },
      listNew: {
        title: y => `New moons ${y} – dates and times`,
        h1: y => `New moons in ${y}`,
        description: (y, n, first) => `All new moons in ${y}: ${n} dates with the exact time in Bulgarian time. The first is on ${first}.`,
        intro: c => `There are ${c.n} new moons in ${c.year}. The first is on ${c.first} and the last on ${c.last}. The new moon is the darkest night of the month and the best for watching stars and nebulae. Times are Bulgarian time.`,
        sub: 'New moon'
      },
      cols: { n: '#', date: 'Date', day: 'Day', time: 'Time', distance: 'Distance', note: 'Note' },
      superMoon: 'supermoon', blueMoon: 'blue moon', km: 'km',
      otherKind: { full: 'New moons', new: 'Full moons' },
      listNote: 'The distance is from the centre of the Earth to the centre of the Moon at the moment of the phase. Calculated with the algorithm of Jean Meeus; the times are checked against USNO data.',
      faqH: 'Frequently asked questions about the Moon',
      faq: c => [
        ['When is the next full moon and new moon?', `The next full moon is on ${c.full} and the next new moon on ${c.fresh} (Bulgarian time).`],
        ['How long is the lunar cycle?', 'From one new moon to the next takes 29 days, 12 hours and 44 minutes on average. This is called the synodic month. The time between two new moons can be a few hours shorter or longer, because the Moon\'s orbit is an ellipse.'],
        ['Why does the Moon have phases?', 'The Moon does not shine by itself, it reflects sunlight. As it goes around the Earth, a different part of its lit half is seen from here: from a thin crescent through the first quarter and the full moon to the last quarter and the new moon again.'],
        ['What is a supermoon?', 'A supermoon is a full moon that coincides with perigee, the closest point of the Moon\'s orbit (about 356,000 km, against 406,000 km at apogee). It looks up to about 14% larger and 30% brighter than the farthest full moon.'],
        ['What is a blue moon?', `A blue moon is the second full moon in one calendar month. It is not blue in colour. ${c.blue ? `The next one is on ${c.blue}.` : 'There is no blue moon in these two years.'}`]
      ],
      subscribe: {
        h: 'The Moon calendar in your calendar',
        text: years => `Subscribe and all phases of the Moon for ${years} will be in your Google, Apple or Outlook calendar, at the exact time in your time zone. The calendar is extended every year.`,
        btn: '📅 Subscribe',
        download: 'Download .ics',
        how: 'Google Calendar: "Other calendars" → "From URL" and paste the address:'
      },
      share: { btn: '📤 Share', copied: '✓ Link copied' },
      cal: 'Moon calendar',
      ics: { name: 'Moon phases', super: 'supermoon', blue: 'blue moon' }
    },
    de: {
      listFull: {
        title: y => `Vollmond ${y} – Termine und Uhrzeiten`,
        h1: y => `Vollmond-Termine ${y}`,
        description: (y, n, first) => `Alle Vollmonde ${y}: ${n} Termine mit genauer Uhrzeit in mitteleuropäischer Zeit, Supermonde und der Blaue Mond. Der erste ist am ${first}.`,
        intro: c => `${c.year} gibt es ${c.n} Vollmonde. Der erste ist am ${c.first}, der letzte am ${c.last}.${c.blue ? ` Der zweite Vollmond am ${c.blue} ist ein „Blauer Mond“.` : ''}${c.super ? ` Supermonde: ${c.super}.` : ''} Die Zeiten gelten in mitteleuropäischer Zeit.`,
        sub: 'Vollmond'
      },
      listNew: {
        title: y => `Neumond ${y} – Termine und Uhrzeiten`,
        h1: y => `Neumond-Termine ${y}`,
        description: (y, n, first) => `Alle Neumonde ${y}: ${n} Termine mit genauer Uhrzeit in mitteleuropäischer Zeit. Der erste ist am ${first}.`,
        intro: c => `${c.year} gibt es ${c.n} Neumonde. Der erste ist am ${c.first}, der letzte am ${c.last}. Der Neumond ist die dunkelste Nacht des Monats und die beste zum Beobachten von Sternen und Nebeln. Die Zeiten gelten in mitteleuropäischer Zeit.`,
        sub: 'Neumond'
      },
      cols: { n: 'Nr.', date: 'Datum', day: 'Tag', time: 'Uhrzeit', distance: 'Entfernung', note: 'Hinweis' },
      superMoon: 'Supermond', blueMoon: 'Blauer Mond', km: 'km',
      otherKind: { full: 'Neumond', new: 'Vollmond' },
      listNote: 'Die Entfernung gilt vom Erdmittelpunkt zum Mondmittelpunkt im Moment der Phase. Berechnet mit dem Algorithmus von Jean Meeus; die Zeiten sind mit Daten des USNO abgeglichen.',
      faqH: 'Häufige Fragen zum Mond',
      faq: c => [
        ['Wann ist der nächste Vollmond und Neumond?', `Der nächste Vollmond ist am ${c.full}, der nächste Neumond am ${c.fresh} (MEZ).`],
        ['Wie lange dauert der Mondzyklus?', 'Von einem Neumond zum nächsten vergehen im Mittel 29 Tage, 12 Stunden und 44 Minuten. Das ist der synodische Monat. Der Abstand zwischen zwei Neumonden kann einige Stunden kürzer oder länger sein, weil die Bahn des Mondes eine Ellipse ist.'],
        ['Warum hat der Mond Phasen?', 'Der Mond leuchtet nicht selbst, er reflektiert Sonnenlicht. Während er die Erde umkreist, ist von hier aus ein anderer Teil seiner beleuchteten Hälfte zu sehen: von einer schmalen Sichel über das erste Viertel und den Vollmond bis zum letzten Viertel und wieder zum Neumond.'],
        ['Was ist ein Supermond?', 'Ein Supermond ist ein Vollmond, der mit dem Perigäum zusammenfällt, dem erdnächsten Punkt der Mondbahn (etwa 356.000 km, gegenüber 406.000 km im Apogäum). Er wirkt bis zu etwa 14 % größer und 30 % heller als der fernste Vollmond.'],
        ['Was ist ein Blauer Mond?', `Ein Blauer Mond ist der zweite Vollmond in einem Kalendermonat. Er ist nicht blau gefärbt. ${c.blue ? `Der nächste ist am ${c.blue}.` : 'In diesen zwei Jahren gibt es keinen Blauen Mond.'}`]
      ],
      subscribe: {
        h: 'Der Mondkalender in Ihrem Kalender',
        text: years => `Abonnieren Sie ihn, und alle Mondphasen für ${years} erscheinen in Ihrem Google-, Apple- oder Outlook-Kalender, zur genauen Uhrzeit in Ihrer Zeitzone. Der Kalender wird jedes Jahr erweitert.`,
        btn: '📅 Abonnieren',
        download: '.ics herunterladen',
        how: 'Google Kalender: „Weitere Kalender“ → „Per URL“ und die Adresse einfügen:'
      },
      share: { btn: '📤 Teilen', copied: '✓ Link kopiert' },
      cal: 'Mondkalender',
      ics: { name: 'Mondphasen', super: 'Supermond', blue: 'Blauer Mond' }
    },
    it: {
      listFull: {
        title: y => `Luna piena ${y} – date e orari`,
        h1: y => `Date della luna piena nel ${y}`,
        description: (y, n, first) => `Tutte le lune piene del ${y}: ${n} date con l'ora esatta in ora italiana, le superlune e la luna blu. La prima è il ${first}.`,
        intro: c => `Nel ${c.year} ci sono ${c.n} lune piene. La prima è il ${c.first} e l'ultima il ${c.last}.${c.blue ? ` La seconda luna piena del ${c.blue} è una «luna blu».` : ''}${c.super ? ` Superlune: ${c.super}.` : ''} Gli orari sono in ora italiana.`,
        sub: 'Luna piena'
      },
      listNew: {
        title: y => `Luna nuova ${y} – date e orari`,
        h1: y => `Date della luna nuova nel ${y}`,
        description: (y, n, first) => `Tutte le lune nuove del ${y}: ${n} date con l'ora esatta in ora italiana. La prima è il ${first}.`,
        intro: c => `Nel ${c.year} ci sono ${c.n} lune nuove. La prima è il ${c.first} e l'ultima il ${c.last}. La luna nuova è la notte più buia del mese e la migliore per osservare stelle e nebulose. Gli orari sono in ora italiana.`,
        sub: 'Luna nuova'
      },
      cols: { n: 'N.', date: 'Data', day: 'Giorno', time: 'Ora', distance: 'Distanza', note: 'Nota' },
      superMoon: 'superluna', blueMoon: 'luna blu', km: 'km',
      otherKind: { full: 'Luna nuova', new: 'Luna piena' },
      listNote: 'La distanza va dal centro della Terra al centro della Luna nel momento della fase. Calcolata con l\'algoritmo di Jean Meeus; gli orari sono confrontati con i dati dell\'USNO.',
      faqH: 'Domande frequenti sulla Luna',
      faq: c => [
        ['Quando sono la prossima luna piena e la prossima luna nuova?', `La prossima luna piena è il ${c.full}, la prossima luna nuova il ${c.fresh} (ora italiana).`],
        ['Quanto dura il ciclo lunare?', 'Da una luna nuova alla successiva passano in media 29 giorni, 12 ore e 44 minuti. È il mese sinodico. L\'intervallo tra due lune nuove può essere più breve o più lungo di qualche ora, perché l\'orbita della Luna è un\'ellisse.'],
        ['Perché la Luna ha le fasi?', 'La Luna non brilla di luce propria, riflette la luce del Sole. Mentre gira intorno alla Terra, da qui si vede una parte diversa della sua metà illuminata: da una falce sottile, passando per il primo quarto e la luna piena, fino all\'ultimo quarto e di nuovo alla luna nuova.'],
        ['Che cos\'è una superluna?', 'Una superluna è una luna piena che coincide con il perigeo, il punto più vicino dell\'orbita lunare (circa 356.000 km, contro 406.000 km all\'apogeo). Appare fino a circa il 14% più grande e il 30% più luminosa della luna piena più lontana.'],
        ['Che cos\'è una luna blu?', `Una luna blu è la seconda luna piena in uno stesso mese del calendario. Non è di colore blu. ${c.blue ? `La prossima è il ${c.blue}.` : 'In questi due anni non c\'è nessuna luna blu.'}`]
      ],
      subscribe: {
        h: 'Il calendario lunare nel tuo calendario',
        text: years => `Iscriviti e tutte le fasi della Luna per ${years} saranno nel tuo calendario Google, Apple o Outlook, all'ora esatta del tuo fuso orario. Il calendario viene esteso ogni anno.`,
        btn: '📅 Iscriviti',
        download: 'Scarica .ics',
        how: 'Google Calendar: «Altri calendari» → «Da URL» e incolla l\'indirizzo:'
      },
      share: { btn: '📤 Condividi', copied: '✓ Link copiato' },
      cal: 'Calendario lunare',
      ics: { name: 'Fasi lunari', super: 'superluna', blue: 'luna blu' }
    },
    es: {
      listFull: {
        title: y => `Luna llena ${y} – fechas y horas`,
        h1: y => `Fechas de la luna llena en ${y}`,
        description: (y, n, first) => `Todas las lunas llenas de ${y}: ${n} fechas con la hora exacta en hora peninsular española, las superlunas y la luna azul. La primera es el ${first}.`,
        intro: c => `En ${c.year} hay ${c.n} lunas llenas. La primera es el ${c.first} y la última el ${c.last}.${c.blue ? ` La segunda luna llena del ${c.blue} es una «luna azul».` : ''}${c.super ? ` Superlunas: ${c.super}.` : ''} Las horas son de la España peninsular.`,
        sub: 'Luna llena'
      },
      listNew: {
        title: y => `Luna nueva ${y} – fechas y horas`,
        h1: y => `Fechas de la luna nueva en ${y}`,
        description: (y, n, first) => `Todas las lunas nuevas de ${y}: ${n} fechas con la hora exacta en hora peninsular española. La primera es el ${first}.`,
        intro: c => `En ${c.year} hay ${c.n} lunas nuevas. La primera es el ${c.first} y la última el ${c.last}. La luna nueva es la noche más oscura del mes y la mejor para observar estrellas y nebulosas. Las horas son de la España peninsular.`,
        sub: 'Luna nueva'
      },
      cols: { n: 'N.º', date: 'Fecha', day: 'Día', time: 'Hora', distance: 'Distancia', note: 'Nota' },
      superMoon: 'superluna', blueMoon: 'luna azul', km: 'km',
      otherKind: { full: 'Luna nueva', new: 'Luna llena' },
      listNote: 'La distancia es del centro de la Tierra al centro de la Luna en el momento de la fase. Calculada con el algoritmo de Jean Meeus; las horas están contrastadas con los datos del USNO.',
      faqH: 'Preguntas frecuentes sobre la Luna',
      faq: c => [
        ['¿Cuándo es la próxima luna llena y luna nueva?', `La próxima luna llena es el ${c.full} y la próxima luna nueva el ${c.fresh} (hora peninsular española).`],
        ['¿Cuánto dura el ciclo lunar?', 'De una luna nueva a la siguiente pasan de media 29 días, 12 horas y 44 minutos. Es el mes sinódico. El tiempo entre dos lunas nuevas puede ser unas horas más corto o más largo, porque la órbita de la Luna es una elipse.'],
        ['¿Por qué la Luna tiene fases?', 'La Luna no brilla por sí misma, refleja la luz del Sol. Mientras gira alrededor de la Tierra, desde aquí se ve una parte distinta de su mitad iluminada: de una fina hoz, pasando por el cuarto creciente y la luna llena, hasta el cuarto menguante y otra vez la luna nueva.'],
        ['¿Qué es una superluna?', 'Una superluna es una luna llena que coincide con el perigeo, el punto más cercano de la órbita lunar (unos 356.000 km, frente a 406.000 km en el apogeo). Se ve hasta un 14 % más grande y un 30 % más brillante que la luna llena más lejana.'],
        ['¿Qué es una luna azul?', `Una luna azul es la segunda luna llena de un mismo mes del calendario. No es de color azul. ${c.blue ? `La próxima es el ${c.blue}.` : 'En estos dos años no hay ninguna luna azul.'}`]
      ],
      subscribe: {
        h: 'El calendario lunar en tu calendario',
        text: years => `Suscríbete y todas las fases de la Luna de ${years} estarán en tu calendario de Google, Apple u Outlook, a la hora exacta de tu zona horaria. El calendario se amplía cada año.`,
        btn: '📅 Suscribirse',
        download: 'Descargar .ics',
        how: 'Google Calendar: «Otros calendarios» → «Desde URL» y pega la dirección:'
      },
      share: { btn: '📤 Compartir', copied: '✓ Enlace copiado' },
      cal: 'Calendario lunar',
      ics: { name: 'Fases lunares', super: 'superluna', blue: 'luna azul' }
    },
    fr: {
      listFull: {
        title: y => `Pleines lunes ${y} – dates et heures`,
        h1: y => `Pleines lunes en ${y}`,
        description: (y, n, first) => `Toutes les pleines lunes de ${y} : ${n} dates avec l’heure exacte à l’heure de Paris, super-lunes et lune bleue. La première est le ${first}.`,
        intro: c => `Il y a ${c.n} pleines lunes en ${c.year}. La première est le ${c.first} et la dernière le ${c.last}.${c.blue ? ` La deuxième pleine lune du ${c.blue} est une « lune bleue ».` : ''}${c.super ? ` Super-lunes : ${c.super}.` : ''} Les heures sont à l’heure de Paris.`,
        sub: 'Pleine lune'
      },
      listNew: {
        title: y => `Nouvelles lunes ${y} – dates et heures`,
        h1: y => `Nouvelles lunes en ${y}`,
        description: (y, n, first) => `Toutes les nouvelles lunes de ${y} : ${n} dates avec l’heure exacte à l’heure de Paris. La première est le ${first}.`,
        intro: c => `Il y a ${c.n} nouvelles lunes en ${c.year}. La première est le ${c.first} et la dernière le ${c.last}. La nouvelle lune est la nuit la plus sombre du mois et la meilleure pour observer les étoiles et les nébuleuses. Les heures sont à l’heure de Paris.`,
        sub: 'Nouvelle lune'
      },
      cols: { n: 'N°', date: 'Date', day: 'Jour', time: 'Heure', distance: 'Distance', note: 'Remarque' },
      superMoon: 'super-lune', blueMoon: 'lune bleue', km: 'km',
      otherKind: { full: 'Nouvelles lunes', new: 'Pleines lunes' },
      listNote: 'La distance est mesurée du centre de la Terre au centre de la Lune au moment de la phase. Calculé avec l’algorithme de Jean Meeus ; les heures sont vérifiées avec les données de l’USNO.',
      faqH: 'Questions fréquentes sur la Lune',
      faq: c => [
        ['Quand a lieu la prochaine pleine lune et la prochaine nouvelle lune ?', `La prochaine pleine lune est le ${c.full} et la prochaine nouvelle lune le ${c.fresh} (heure de Paris).`],
        ['Combien de temps dure le cycle lunaire ?', 'D’une nouvelle lune à la suivante, il faut en moyenne 29 jours, 12 heures et 44 minutes. C’est ce qu’on appelle le mois synodique. L’intervalle entre deux nouvelles lunes peut être de quelques heures plus court ou plus long, car l’orbite de la Lune est une ellipse.'],
        ['Pourquoi la Lune a-t-elle des phases ?', 'La Lune ne brille pas par elle-même, elle réfléchit la lumière du Soleil. En tournant autour de la Terre, elle nous montre une part différente de sa moitié éclairée : d’un mince croissant au premier quartier et à la pleine lune, puis au dernier quartier et de nouveau à la nouvelle lune.'],
        ['Qu’est-ce qu’une super-lune ?', 'Une super-lune est une pleine lune qui coïncide avec le périgée, le point de l’orbite lunaire le plus proche de la Terre (environ 356 000 km, contre 406 000 km à l’apogée). Elle paraît jusqu’à environ 14 % plus grande et 30 % plus brillante que la pleine lune la plus lointaine.'],
        ['Qu’est-ce qu’une lune bleue ?', `Une lune bleue est la deuxième pleine lune d’un même mois civil. Elle n’est pas bleue. ${c.blue ? `La prochaine aura lieu le ${c.blue}.` : 'Il n’y a pas de lune bleue au cours de ces deux années.'}`]
      ],
      subscribe: {
        h: 'Le calendrier lunaire dans votre agenda',
        text: years => `Abonnez-vous et toutes les phases de la Lune pour ${years} apparaîtront dans votre agenda Google, Apple ou Outlook, à l’heure exacte de votre fuseau horaire. Le calendrier est prolongé chaque année.`,
        btn: '📅 S’abonner',
        download: 'Télécharger le .ics',
        how: 'Google Agenda : « Autres agendas » → « À partir de l’URL », puis collez l’adresse :'
      },
      share: { btn: '📤 Partager', copied: '✓ Lien copié' },
      cal: 'Calendrier lunaire',
      ics: { name: 'Phases de la Lune', super: 'super-lune', blue: 'lune bleue' }
    },
    nl: {
      listFull: {
        title: y => `Volle manen ${y} – data en tijden`,
        h1: y => `Volle manen in ${y}`,
        description: (y, n, first) => `Alle volle manen in ${y}: ${n} data met de exacte tijd in Nederlandse tijd, supermanen en de blauwe maan. De eerste is op ${first}.`,
        intro: c => `In ${c.year} zijn er ${c.n} volle manen. De eerste is op ${c.first} en de laatste op ${c.last}.${c.blue ? ` De tweede volle maan op ${c.blue} is een "blauwe maan".` : ''}${c.super ? ` Supermanen: ${c.super}.` : ''} De tijden zijn Nederlandse tijd.`,
        sub: 'Volle maan'
      },
      listNew: {
        title: y => `Nieuwe manen ${y} – data en tijden`,
        h1: y => `Nieuwe manen in ${y}`,
        description: (y, n, first) => `Alle nieuwe manen in ${y}: ${n} data met de exacte tijd in Nederlandse tijd. De eerste is op ${first}.`,
        intro: c => `In ${c.year} zijn er ${c.n} nieuwe manen. De eerste is op ${c.first} en de laatste op ${c.last}. Nieuwe maan is de donkerste nacht van de maand en de beste om sterren en nevels te bekijken. De tijden zijn Nederlandse tijd.`,
        sub: 'Nieuwe maan'
      },
      cols: { n: 'Nr.', date: 'Datum', day: 'Dag', time: 'Tijd', distance: 'Afstand', note: 'Opmerking' },
      superMoon: 'supermaan', blueMoon: 'blauwe maan', km: 'km',
      otherKind: { full: 'Nieuwe manen', new: 'Volle manen' },
      listNote: 'De afstand is gemeten van het middelpunt van de aarde tot het middelpunt van de maan op het moment van de fase. Berekend met het algoritme van Jean Meeus; de tijden zijn vergeleken met gegevens van het USNO.',
      faqH: 'Veelgestelde vragen over de maan',
      faq: c => [
        ['Wanneer is de volgende volle maan en nieuwe maan?', `De volgende volle maan is op ${c.full} en de volgende nieuwe maan op ${c.fresh} (Nederlandse tijd).`],
        ['Hoe lang duurt de maancyclus?', 'Van de ene nieuwe maan tot de volgende duurt gemiddeld 29 dagen, 12 uur en 44 minuten. Dat heet de synodische maand. De tijd tussen twee nieuwe manen kan een paar uur korter of langer zijn, omdat de baan van de maan een ellips is.'],
        ['Waarom heeft de maan fasen?', 'De maan geeft zelf geen licht, ze weerkaatst het zonlicht. Terwijl ze om de aarde draait, zien we telkens een ander deel van haar verlichte helft: van een dunne sikkel via het eerste kwartier en de volle maan naar het laatste kwartier en weer de nieuwe maan.'],
        ['Wat is een supermaan?', 'Een supermaan is een volle maan die samenvalt met het perigeum, het punt van de maanbaan dat het dichtst bij de aarde ligt (ongeveer 356.000 km, tegen 406.000 km in het apogeum). Ze lijkt tot ongeveer 14% groter en 30% helderder dan de verste volle maan.'],
        ['Wat is een blauwe maan?', `Een blauwe maan is de tweede volle maan in één kalendermaand. Ze is niet blauw van kleur. ${c.blue ? `De volgende is op ${c.blue}.` : 'In deze twee jaren is er geen blauwe maan.'}`]
      ],
      subscribe: {
        h: 'De maankalender in uw agenda',
        text: years => `Abonneer u en alle maanfasen voor ${years} staan in uw Google-, Apple- of Outlook-agenda, op de exacte tijd in uw tijdzone. De kalender wordt elk jaar verlengd.`,
        btn: '📅 Abonneren',
        download: '.ics downloaden',
        how: 'Google Agenda: "Andere agenda\'s" → "Via URL" en plak het adres:'
      },
      share: { btn: '📤 Delen', copied: '✓ Link gekopieerd' },
      cal: 'Maankalender',
      ics: { name: 'Maanfasen', super: 'supermaan', blue: 'blauwe maan' }
    },
    // Polish and Romanian (17 Dec 2026): Warsaw and Bucharest time
    pl: {
      listFull: {
        title: y => `Pełnia ${y} – daty i godziny`,
        h1: y => `Pełnie w ${y} roku`,
        description: (y, n, first) => `Wszystkie pełnie w ${y} roku: ${n} dat z dokładną godziną w czasie polskim, superksiężyce i niebieski księżyc. Pierwsza jest ${first}.`,
        intro: c => `W ${c.year} roku jest ${c.n} pełni. Pierwsza jest ${c.first}, ostatnia ${c.last}.${c.blue ? ` Pełnia ${c.blue} to „niebieski księżyc”.` : ''}${c.super ? ` Superksiężyce: ${c.super}.` : ''} Godziny podano w czasie polskim.`,
        sub: 'Pełnia'
      },
      listNew: {
        title: y => `Nów ${y} – daty i godziny`,
        h1: y => `Nowie w ${y} roku`,
        description: (y, n, first) => `Wszystkie nowie w ${y} roku: ${n} dat z dokładną godziną w czasie polskim. Pierwszy jest ${first}.`,
        intro: c => `W ${c.year} roku jest ${c.n} nowiów. Pierwszy jest ${c.first}, ostatni ${c.last}. Nów to najciemniejsza noc miesiąca, najlepsza do obserwacji gwiazd i mgławic. Godziny podano w czasie polskim.`,
        sub: 'Nów'
      },
      cols: { n: 'Nr', date: 'Data', day: 'Dzień', time: 'Godzina', distance: 'Odległość', note: 'Uwagi' },
      superMoon: 'superksiężyc', blueMoon: 'niebieski księżyc', km: 'km',
      otherKind: { full: 'Nowie', new: 'Pełnie' },
      listNote: 'Odległość liczona jest od środka Ziemi do środka Księżyca w chwili fazy. Obliczono algorytmem Jeana Meeusa; godziny sprawdzono z danymi USNO.',
      faqH: 'Najczęstsze pytania o Księżyc',
      faq: c => [
        ['Kiedy jest następna pełnia i nów?', `Następna pełnia jest ${c.full}, a następny nów ${c.fresh} (czas polski).`],
        ['Ile trwa cykl księżycowy?', 'Od nowiu do nowiu mija średnio 29 dni, 12 godzin i 44 minuty. To tak zwany miesiąc synodyczny. Odstęp między dwoma nowiami może być o kilka godzin krótszy lub dłuższy, bo orbita Księżyca jest elipsą.'],
        ['Dlaczego Księżyc ma fazy?', 'Księżyc nie świeci sam, tylko odbija światło Słońca. Gdy okrąża Ziemię, widzimy z niej inną część jego oświetlonej połowy: od wąskiego sierpa przez pierwszą kwadrę i pełnię do ostatniej kwadry i znów do nowiu.'],
        ['Co to jest superksiężyc?', 'Superksiężyc to pełnia, która wypada blisko perygeum, czyli najbliższego Ziemi punktu orbity Księżyca (około 356 000 km wobec 406 000 km w apogeum). Wydaje się do około 14% większy i 30% jaśniejszy niż najdalsza pełnia.'],
        ['Co to jest niebieski księżyc?', `Niebieski księżyc to druga pełnia w jednym miesiącu kalendarzowym. Nie ma niebieskiego koloru. ${c.blue ? `Następny jest ${c.blue}.` : 'W tych dwóch latach nie ma niebieskiego księżyca.'}`]
      ],
      subscribe: {
        h: 'Kalendarz księżycowy w Twoim kalendarzu',
        text: years => `Zasubskrybuj, a wszystkie fazy Księżyca na ${years} pojawią się w Twoim kalendarzu Google, Apple lub Outlook, o dokładnej godzinie w Twojej strefie czasowej. Kalendarz jest co roku przedłużany.`,
        btn: '📅 Subskrybuj',
        download: 'Pobierz .ics',
        how: 'Kalendarz Google: „Inne kalendarze” → „Z adresu URL” i wklej adres:'
      },
      share: { btn: '📤 Udostępnij', copied: '✓ Link skopiowany' },
      cal: 'Kalendarz księżycowy',
      ics: { name: 'Fazy Księżyca', super: 'superksiężyc', blue: 'niebieski księżyc' }
    },
    ro: {
      listFull: {
        title: y => `Lună plină ${y} – date și ore`,
        h1: y => `Lunile pline din ${y}`,
        description: (y, n, first) => `Toate lunile pline din ${y}: ${n} date cu ora exactă, în ora României, superlunile și luna albastră. Prima este pe ${first}.`,
        intro: c => `În ${c.year} sunt ${c.n} luni pline. Prima este pe ${c.first}, ultima pe ${c.last}.${c.blue ? ` Luna plină din ${c.blue} este o „lună albastră”.` : ''}${c.super ? ` Superluni: ${c.super}.` : ''} Orele sunt în ora României.`,
        sub: 'Lună plină'
      },
      listNew: {
        title: y => `Lună nouă ${y} – date și ore`,
        h1: y => `Lunile noi din ${y}`,
        description: (y, n, first) => `Toate lunile noi din ${y}: ${n} date cu ora exactă, în ora României. Prima este pe ${first}.`,
        intro: c => `În ${c.year} sunt ${c.n} luni noi. Prima este pe ${c.first}, ultima pe ${c.last}. Luna nouă este cea mai întunecată noapte a lunii și cea mai bună pentru observarea stelelor și a nebuloaselor. Orele sunt în ora României.`,
        sub: 'Lună nouă'
      },
      cols: { n: 'Nr.', date: 'Data', day: 'Ziua', time: 'Ora', distance: 'Distanța', note: 'Observații' },
      superMoon: 'superlună', blueMoon: 'lună albastră', km: 'km',
      otherKind: { full: 'Luni noi', new: 'Luni pline' },
      listNote: 'Distanța este de la centrul Pământului la centrul Lunii în momentul fazei. Calculat cu algoritmul lui Jean Meeus; orele sunt verificate cu datele USNO.',
      faqH: 'Întrebări frecvente despre Lună',
      faq: c => [
        ['Când este următoarea lună plină și lună nouă?', `Următoarea lună plină este pe ${c.full}, iar următoarea lună nouă pe ${c.fresh} (ora României).`],
        ['Cât durează ciclul lunar?', 'De la o lună nouă la următoarea trec în medie 29 de zile, 12 ore și 44 de minute. Aceasta este luna sinodică. Intervalul dintre două luni noi poate fi cu câteva ore mai scurt sau mai lung, pentru că orbita Lunii este o elipsă.'],
        ['De ce are Luna faze?', 'Luna nu strălucește singură, ci reflectă lumina Soarelui. Pe măsură ce se rotește în jurul Pământului, de aici se vede o altă parte din jumătatea ei luminată: de la o seceră subțire, prin primul pătrar și luna plină, până la ultimul pătrar și din nou la luna nouă.'],
        ['Ce este o superlună?', 'O superlună este o lună plină care cade aproape de perigeu, punctul orbitei Lunii cel mai apropiat de Pământ (circa 356.000 km, față de 406.000 km la apogeu). Pare cu până la circa 14% mai mare și cu 30% mai strălucitoare decât cea mai îndepărtată lună plină.'],
        ['Ce este o lună albastră?', `O lună albastră este a doua lună plină dintr-o lună calendaristică. Nu are culoarea albastră. ${c.blue ? `Următoarea este pe ${c.blue}.` : 'În acești doi ani nu există lună albastră.'}`]
      ],
      subscribe: {
        h: 'Calendarul lunar în calendarul dumneavoastră',
        text: years => `Abonați-vă și toate fazele Lunii pentru ${years} vor apărea în calendarul Google, Apple sau Outlook, la ora exactă din fusul dumneavoastră orar. Calendarul este prelungit în fiecare an.`,
        btn: '📅 Abonare',
        download: 'Descarcă .ics',
        how: 'Google Calendar: „Alte calendare” → „Din adresa URL” și lipiți adresa:'
      },
      share: { btn: '📤 Distribuie', copied: '✓ Link copiat' },
      cal: 'Calendar lunar',
      ics: { name: 'Fazele Lunii', super: 'superlună', blue: 'lună albastră' }
    },
    // Czech and Greek (17 Dec 2026): Prague and Athens time
    cs: {
      listFull: {
        title: y => `Úplněk ${y} – data a časy`,
        h1: y => `Úplňky v roce ${y}`,
        description: (y, n, first) => `Všechny úplňky v roce ${y}: ${n} dat s přesným časem v českém čase, superúplňky a modrý měsíc. První je ${first}.`,
        intro: c => `V roce ${c.year} je ${c.n} úplňků. První je ${c.first}, poslední ${c.last}.${c.blue ? ` Úplněk ${c.blue} je „modrý měsíc“.` : ''}${c.super ? ` Superúplňky: ${c.super}.` : ''} Časy jsou v českém čase.`,
        sub: 'Úplněk'
      },
      listNew: {
        title: y => `Nov ${y} – data a časy`,
        h1: y => `Novy v roce ${y}`,
        description: (y, n, first) => `Všechny novy v roce ${y}: ${n} dat s přesným časem v českém čase. První je ${first}.`,
        intro: c => `V roce ${c.year} je ${c.n} novů. První je ${c.first}, poslední ${c.last}. Nov je nejtmavší noc měsíce a nejlepší pro pozorování hvězd a mlhovin. Časy jsou v českém čase.`,
        sub: 'Nov'
      },
      cols: { n: 'Č.', date: 'Datum', day: 'Den', time: 'Čas', distance: 'Vzdálenost', note: 'Poznámka' },
      superMoon: 'superúplněk', blueMoon: 'modrý měsíc', km: 'km',
      otherKind: { full: 'Novy', new: 'Úplňky' },
      listNote: 'Vzdálenost je od středu Země ke středu Měsíce v okamžiku fáze. Vypočteno algoritmem Jeana Meeuse; časy jsou ověřeny s daty USNO.',
      faqH: 'Časté otázky o Měsíci',
      faq: c => [
        ['Kdy je příští úplněk a nov?', `Příští úplněk je ${c.full}, příští nov ${c.fresh} (český čas).`],
        ['Jak dlouho trvá lunární cyklus?', 'Od novu k novu uplyne v průměru 29 dní, 12 hodin a 44 minut. To je synodický měsíc. Doba mezi dvěma novy může být o několik hodin kratší nebo delší, protože dráha Měsíce je elipsa.'],
        ['Proč má Měsíc fáze?', 'Měsíc sám nesvítí, odráží sluneční světlo. Jak obíhá Zemi, vidíme z ní jinou část jeho osvětlené poloviny: od úzkého srpku přes první čtvrť a úplněk k poslední čtvrti a znovu k novu.'],
        ['Co je superúplněk?', 'Superúplněk je úplněk blízko perigea, bodu dráhy Měsíce nejblíže Zemi (asi 356 000 km oproti 406 000 km v apogeu). Vypadá až o 14 % větší a o 30 % jasnější než nejvzdálenější úplněk.'],
        ['Co je modrý měsíc?', `Modrý měsíc je druhý úplněk v jednom kalendářním měsíci. Modrou barvu nemá. ${c.blue ? `Příští je ${c.blue}.` : 'V těchto dvou letech modrý měsíc není.'}`]
      ],
      subscribe: {
        h: 'Lunární kalendář ve vašem kalendáři',
        text: years => `Přihlaste se k odběru a všechny fáze Měsíce na ${years} se objeví ve vašem kalendáři Google, Apple nebo Outlook, v přesném čase vašeho časového pásma. Kalendář se každý rok prodlužuje.`,
        btn: '📅 Odebírat',
        download: 'Stáhnout .ics',
        how: 'Kalendář Google: „Další kalendáře“ → „Z adresy URL“ a vložte adresu:'
      },
      share: { btn: '📤 Sdílet', copied: '✓ Odkaz zkopírován' },
      cal: 'Lunární kalendář',
      ics: { name: 'Fáze Měsíce', super: 'superúplněk', blue: 'modrý měsíc' }
    },
    el: {
      listFull: {
        title: y => `Πανσέληνος ${y} – ημερομηνίες και ώρες`,
        h1: y => `Οι πανσέληνοι του ${y}`,
        description: (y, n, first) => `Όλες οι πανσέληνοι του ${y}: ${n} ημερομηνίες με την ακριβή ώρα Ελλάδας, οι υπερπανσέληνοι και το μπλε φεγγάρι. Η πρώτη είναι στις ${first}.`,
        intro: c => `Το ${c.year} υπάρχουν ${c.n} πανσέληνοι. Η πρώτη είναι στις ${c.first} και η τελευταία στις ${c.last}.${c.blue ? ` Η πανσέληνος της ${c.blue} είναι «μπλε φεγγάρι».` : ''}${c.super ? ` Υπερπανσέληνοι: ${c.super}.` : ''} Οι ώρες είναι ώρα Ελλάδας.`,
        sub: 'Πανσέληνος'
      },
      listNew: {
        title: y => `Νέα σελήνη ${y} – ημερομηνίες και ώρες`,
        h1: y => `Οι νέες σελήνες του ${y}`,
        description: (y, n, first) => `Όλες οι νέες σελήνες του ${y}: ${n} ημερομηνίες με την ακριβή ώρα Ελλάδας. Η πρώτη είναι στις ${first}.`,
        intro: c => `Το ${c.year} υπάρχουν ${c.n} νέες σελήνες. Η πρώτη είναι στις ${c.first} και η τελευταία στις ${c.last}. Η νέα σελήνη είναι η πιο σκοτεινή νύχτα του μήνα και η καλύτερη για παρατήρηση αστεριών και νεφελωμάτων. Οι ώρες είναι ώρα Ελλάδας.`,
        sub: 'Νέα σελήνη'
      },
      cols: { n: 'Α/Α', date: 'Ημερομηνία', day: 'Ημέρα', time: 'Ώρα', distance: 'Απόσταση', note: 'Σημείωση' },
      superMoon: 'υπερπανσέληνος', blueMoon: 'μπλε φεγγάρι', km: 'χλμ.',
      otherKind: { full: 'Νέες σελήνες', new: 'Πανσέληνοι' },
      listNote: 'Η απόσταση μετριέται από το κέντρο της Γης ως το κέντρο της Σελήνης τη στιγμή της φάσης. Υπολογίστηκε με τον αλγόριθμο του Jean Meeus· οι ώρες ελέγχθηκαν με δεδομένα του USNO.',
      faqH: 'Συχνές ερωτήσεις για τη Σελήνη',
      faq: c => [
        ['Πότε είναι η επόμενη πανσέληνος και η επόμενη νέα σελήνη;', `Η επόμενη πανσέληνος είναι στις ${c.full} και η επόμενη νέα σελήνη στις ${c.fresh} (ώρα Ελλάδας).`],
        ['Πόσο διαρκεί ο σεληνιακός κύκλος;', 'Από νέα σελήνη σε νέα σελήνη περνούν κατά μέσο όρο 29 ημέρες, 12 ώρες και 44 λεπτά. Αυτός είναι ο συνοδικός μήνας. Το διάστημα ανάμεσα σε δύο νέες σελήνες μπορεί να είναι λίγες ώρες μικρότερο ή μεγαλύτερο, γιατί η τροχιά της Σελήνης είναι έλλειψη.'],
        ['Γιατί η Σελήνη έχει φάσεις;', 'Η Σελήνη δεν λάμπει μόνη της, ανακλά το φως του Ήλιου. Καθώς περιφέρεται γύρω από τη Γη, βλέπουμε διαφορετικό κομμάτι του φωτισμένου της μισού: από ένα λεπτό δρεπάνι, στο πρώτο τέταρτο και την πανσέληνο, ως το τελευταίο τέταρτο και ξανά στη νέα σελήνη.'],
        ['Τι είναι η υπερπανσέληνος;', 'Υπερπανσέληνος είναι μια πανσέληνος κοντά στο περίγειο, το σημείο της τροχιάς της Σελήνης που είναι πιο κοντά στη Γη (περίπου 356.000 χλμ., έναντι 406.000 χλμ. στο απόγειο). Φαίνεται έως περίπου 14% μεγαλύτερη και 30% φωτεινότερη από την πιο μακρινή πανσέληνο.'],
        ['Τι είναι το μπλε φεγγάρι;', `Μπλε φεγγάρι λέγεται η δεύτερη πανσέληνος μέσα σε έναν ημερολογιακό μήνα. Δεν έχει μπλε χρώμα. ${c.blue ? `Το επόμενο είναι στις ${c.blue}.` : 'Σε αυτά τα δύο χρόνια δεν υπάρχει μπλε φεγγάρι.'}`]
      ],
      subscribe: {
        h: 'Το σεληνιακό ημερολόγιο στο ημερολόγιό σας',
        text: years => `Εγγραφείτε και όλες οι φάσεις της Σελήνης για ${years} θα εμφανιστούν στο ημερολόγιο Google, Apple ή Outlook, στην ακριβή ώρα της ζώνης ώρας σας. Το ημερολόγιο επεκτείνεται κάθε χρόνο.`,
        btn: '📅 Εγγραφή',
        download: 'Λήψη .ics',
        how: 'Google Calendar: «Άλλα ημερολόγια» → «Από URL» και επικολλήστε τη διεύθυνση:'
      },
      share: { btn: '📤 Κοινοποίηση', copied: '✓ Ο σύνδεσμος αντιγράφηκε' },
      cal: 'Σεληνιακό ημερολόγιο',
      ics: { name: 'Φάσεις της Σελήνης', super: 'υπερπανσέληνος', blue: 'μπλε φεγγάρι' }
    },
    hu: {
      listFull: {
        title: y => `Telihold ${y} – dátumok és időpontok`,
        h1: y => `Teliholdak – ${y}`,
        description: (y, n, first) => `Az összes telihold (${y}): ${n} dátum pontos magyar idővel, szuperholdak és kék hold. Az első: ${first}.`,
        intro: c => `A teliholdak száma a ${c.year}. évben: ${c.n}. Az első: ${c.first}, az utolsó: ${c.last}.${c.blue ? ` Kék hold: ${c.blue}.` : ''}${c.super ? ` Szuperholdak: ${c.super}.` : ''} Az időpontok magyar idő szerintiek.`,
        sub: 'Telihold'
      },
      listNew: {
        title: y => `Újhold ${y} – dátumok és időpontok`,
        h1: y => `Újholdak – ${y}`,
        description: (y, n, first) => `Az összes újhold (${y}): ${n} dátum pontos magyar idővel. Az első: ${first}.`,
        intro: c => `Az újholdak száma a ${c.year}. évben: ${c.n}. Az első: ${c.first}, az utolsó: ${c.last}. Az újhold a hónap legsötétebb éjszakája, a legjobb alkalom a csillagok és ködök megfigyelésére. Az időpontok magyar idő szerintiek.`,
        sub: 'Újhold'
      },
      cols: { n: 'Ssz.', date: 'Dátum', day: 'Nap', time: 'Időpont', distance: 'Távolság', note: 'Megjegyzés' },
      superMoon: 'szuperhold', blueMoon: 'kék hold', km: 'km',
      otherKind: { full: 'Újholdak', new: 'Teliholdak' },
      listNote: 'A távolság a Föld és a Hold középpontja között értendő a fázis pillanatában. Számítva Jean Meeus algoritmusával; az időpontokat az USNO adataival ellenőriztük.',
      faqH: 'Gyakori kérdések a Holdról',
      faq: c => [
        ['Mikor lesz a következő telihold és újhold?', `A következő telihold: ${c.full}, a következő újhold: ${c.fresh} (magyar idő szerint).`],
        ['Mennyi ideig tart egy holdciklus?', 'Az újholdtól újholdig átlagosan 29 nap, 12 óra és 44 perc telik el. Ez a szinodikus hónap. Két újhold között néhány órával több vagy kevesebb is lehet, mert a Hold pályája ellipszis.'],
        ['Miért vannak a Holdnak fázisai?', 'A Holdnak nincs saját fénye, a Nap fényét veri vissza. Miközben a Föld körül kering, megvilágított félgömbjének más-más részét látjuk: a keskeny sarlótól az első negyeden és a teliholdon át az utolsó negyedig, majd újra az újholdig.'],
        ['Mi az a szuperhold?', 'A szuperhold olyan telihold, amely közel esik a földközelponthoz (körülbelül 356 000 km a földtávoli 406 000 km-rel szemben). Akár 14 %-kal nagyobbnak és 30 %-kal fényesebbnek látszik, mint a legtávolabbi telihold.'],
        ['Mi az a kék hold?', `Kék holdnak egy naptári hónap második teliholdját nevezzük. A színe nem kék. ${c.blue ? `A következő: ${c.blue}.` : 'Ebben a két évben nincs kék hold.'}`]
      ],
      subscribe: {
        h: 'Holdnaptár a saját naptárában',
        text: years => `Iratkozzon fel, és a Hold minden fázisa (${years}) megjelenik a Google, az Apple vagy az Outlook naptárában, a saját időzónája szerint. A naptár minden évben bővül.`,
        btn: '📅 Feliratkozás',
        download: '.ics letöltése',
        how: 'Google Naptár: „További naptárak” → „URL-címmel”, majd illessze be a címet:'
      },
      share: { btn: '📤 Megosztás', copied: '✓ A hivatkozás a vágólapra került' },
      cal: 'Holdnaptár',
      ics: { name: 'Holdfázisok', super: 'szuperhold', blue: 'kék hold' }
    },
    pt: {
      listFull: {
        title: y => `Lua cheia ${y} – datas e horas`,
        h1: y => `Luas cheias em ${y}`,
        description: (y, n, first) => `Todas as luas cheias de ${y}: ${n} datas com a hora exata de Portugal, superluas e lua azul. A primeira é a ${first}.`,
        intro: c => `Em ${c.year} há ${c.n} luas cheias. A primeira é a ${c.first} e a última a ${c.last}.${c.blue ? ` A lua cheia de ${c.blue} é uma «lua azul».` : ''}${c.super ? ` Superluas: ${c.super}.` : ''} As horas são de Portugal continental.`,
        sub: 'Lua cheia'
      },
      listNew: {
        title: y => `Lua nova ${y} – datas e horas`,
        h1: y => `Luas novas em ${y}`,
        description: (y, n, first) => `Todas as luas novas de ${y}: ${n} datas com a hora exata de Portugal. A primeira é a ${first}.`,
        intro: c => `Em ${c.year} há ${c.n} luas novas. A primeira é a ${c.first} e a última a ${c.last}. A lua nova é a noite mais escura do mês e a melhor para observar estrelas e nebulosas. As horas são de Portugal continental.`,
        sub: 'Lua nova'
      },
      cols: { n: 'N.º', date: 'Data', day: 'Dia', time: 'Hora', distance: 'Distância', note: 'Nota' },
      superMoon: 'superlua', blueMoon: 'lua azul', km: 'km',
      otherKind: { full: 'Luas novas', new: 'Luas cheias' },
      listNote: 'A distância é do centro da Terra ao centro da Lua no momento da fase. Calculado com o algoritmo de Jean Meeus; as horas foram verificadas com os dados do USNO.',
      faqH: 'Perguntas frequentes sobre a Lua',
      faq: c => [
        ['Quando é a próxima lua cheia e a próxima lua nova?', `A próxima lua cheia é a ${c.full} e a próxima lua nova a ${c.fresh} (hora de Portugal continental).`],
        ['Quanto dura um ciclo lunar?', 'De lua nova a lua nova passam em média 29 dias, 12 horas e 44 minutos. É o mês sinódico. O intervalo entre duas luas novas pode ser algumas horas mais curto ou mais longo, porque a órbita da Lua é uma elipse.'],
        ['Porque é que a Lua tem fases?', 'A Lua não tem luz própria, reflete a luz do Sol. À medida que gira à volta da Terra, vemos uma parte diferente da sua metade iluminada: de um fino crescente ao quarto crescente, à lua cheia, ao quarto minguante e de novo à lua nova.'],
        ['O que é uma superlua?', 'Uma superlua é uma lua cheia perto do perigeu, o ponto da órbita mais próximo da Terra (cerca de 356 000 km, contra 406 000 km no apogeu). Parece até 14 % maior e 30 % mais brilhante do que a lua cheia mais distante.'],
        ['O que é a lua azul?', `A lua azul é a segunda lua cheia do mesmo mês. Não é azul. ${c.blue ? `A próxima é a ${c.blue}.` : 'Nestes dois anos não há lua azul.'}`]
      ],
      subscribe: {
        h: 'O calendário lunar no seu calendário',
        text: years => `Subscreva e todas as fases da Lua de ${years} aparecem no seu calendário Google, Apple ou Outlook, à hora exata do seu fuso horário. O calendário é prolongado todos os anos.`,
        btn: '📅 Subscrever',
        download: 'Transferir .ics',
        how: 'Google Calendar: «Outros calendários» → «A partir do URL» e cole o endereço:'
      },
      share: { btn: '📤 Partilhar', copied: '✓ Ligação copiada' },
      cal: 'Calendário lunar',
      ics: { name: 'Fases da Lua', super: 'superlua', blue: 'lua azul' }
    }

  }
};
