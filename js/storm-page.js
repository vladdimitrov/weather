// "Magnetic storms" page (/magnitni-buri/): live Kp, 3-day forecast in 3-hour
// steps, solar wind and NOAA's 27-day outlook, plus storm notifications (the
// check itself runs in /sw.js). The page is written in Bulgarian (for search
// engines); the texts below translate it to the other site languages.
(function () {
  const KP_FORECAST_URL = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json';
  const SPEED_URL = 'https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json';
  const FIELD_URL = 'https://services.swpc.noaa.gov/products/summary/solar-wind-mag-field.json';
  const OUTLOOK_URL = 'https://services.swpc.noaa.gov/text/27-day-outlook.txt';
  const FLARES_URL = 'https://services.swpc.noaa.gov/json/goes/primary/xray-flares-7-day.json';
  const ALERTS_KEY = 'stormAlerts';

  const months = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  const locales = { en: 'en-GB', bg: 'bg-BG', de: 'de-DE', it: 'it-IT', es: 'es-ES', fr: 'fr-FR', nl: 'nl-NL', ro: 'ro-RO', pl: 'pl-PL', uk: 'uk-UA' };
  const $ = id => document.getElementById(id);

  // ---- Texts of the page (data-i18n="key"); Bulgarian is in the HTML ----
  const PAGE = {
    title: {
      en: 'Magnetic storms today – Kp index and 3-day forecast | Weather Pulse',
      de: 'Sonnensturm & Magnetsturm heute – Kp-Index und Polarlichter | Weather Pulse',
      it: 'Tempeste magnetiche oggi – indice Kp e previsione a 3 giorni | Weather Pulse',
      es: 'Tormentas magnéticas hoy – índice Kp y pronóstico de 3 días | Weather Pulse',
      fr: 'Tempêtes magnétiques aujourd’hui – indice Kp et prévision à 3 jours | Weather Pulse',
      nl: 'Magnetische stormen vandaag – Kp-index en 3-daagse verwachting | Weather Pulse',
      ro: 'Furtuni magnetice azi – indicele Kp și prognoza pe 3 zile | Weather Pulse',
      pl: 'Burze magnetyczne dziś – indeks Kp na żywo i prognoza na 3 dni | Weather Pulse',
      uk: 'Магнітні бурі сьогодні – індекс Kp онлайн і прогноз на 3 дні | Weather Pulse'
    },
    // <meta name="description"> of the translated pages (build-main.js); not shown on the page
    description: {
      en: 'Magnetic storms today, tomorrow and for the next 3 days: live Kp index, solar wind and the NOAA forecast. Updates automatically. Storm alerts.',
      de: 'Gibt es heute einen Sonnensturm? Kp-Index in Echtzeit, die 3-Tage-Vorhersage der NOAA und wann Polarlichter in Deutschland, Österreich und der Schweiz möglich sind. Benachrichtigung bei Sturm.',
      it: 'Tempeste magnetiche oggi, domani e nei prossimi 3 giorni: indice Kp in tempo reale, vento solare e previsione NOAA. Aggiornamento automatico. Avviso in caso di tempesta.',
      es: 'Tormentas magnéticas hoy, mañana y en los próximos 3 días: índice Kp en tiempo real, viento solar y pronóstico de la NOAA. Actualización automática. Aviso de tormenta.',
      fr: 'Tempêtes magnétiques aujourd’hui, demain et pour les 3 prochains jours : indice Kp en direct, vent solaire et prévision de la NOAA. Mise à jour automatique. Alertes de tempête.',
      nl: 'Magnetische stormen vandaag, morgen en de komende 3 dagen: live Kp-index, zonnewind en de verwachting van de NOAA. Automatisch bijgewerkt. Stormwaarschuwingen.',
      ro: 'Furtuni magnetice azi, mâine și în următoarele 3 zile: indicele Kp în timp real, vântul solar și prognoza NOAA. Actualizare automată. Alerte la furtună.',
      pl: 'Czy dziś jest burza magnetyczna? Indeks Kp na żywo, prognoza NOAA na dziś, jutro i 3 dni, wiatr słoneczny i kiedy zorza polarna jest widoczna w Polsce. Powiadomienie o burzy.',
      uk: 'Чи є сьогодні магнітна буря? Індекс Kp онлайн, прогноз NOAA на сьогодні, завтра і 3 дні, сонячний вітер і коли полярне сяйво видно в Україні. Сповіщення про бурю.'
    },
    h1: { en: 'Magnetic storms today and tomorrow', de: 'Sonnensturm und Magnetsturm heute und morgen', it: 'Tempeste magnetiche oggi e domani', es: 'Tormentas magnéticas hoy y mañana', fr: 'Tempêtes magnétiques aujourd’hui et demain', nl: 'Magnetische stormen vandaag en morgen', ro: 'Furtuni magnetice azi și mâine', pl: 'Burze magnetyczne dziś i jutro', uk: 'Магнітні бурі сьогодні і завтра' },
    intro: {
      en: 'Forecast of magnetic storms (geomagnetic activity) for today and the next 3 days, based on NOAA data. The data update automatically.',
      de: 'Ein Sonnensturm – ein Plasmaauswurf der Sonne – löst auf der Erde einen Magnetsturm aus. Vorhersage der geomagnetischen Aktivität für heute und die nächsten 3 Tage nach Daten der NOAA, automatisch aktualisiert.',
      it: 'Previsione delle tempeste magnetiche (attività geomagnetica) per oggi e i prossimi 3 giorni, con i dati della NOAA. I dati si aggiornano automaticamente.',
      es: 'Pronóstico de tormentas magnéticas (actividad geomagnética) para hoy y los próximos 3 días, con datos de la NOAA. Los datos se actualizan automáticamente.',
      fr: 'Prévision des tempêtes magnétiques (activité géomagnétique) pour aujourd’hui et les 3 prochains jours, d’après les données de la NOAA. Les données se mettent à jour automatiquement.',
      nl: 'Verwachting van magnetische stormen (geomagnetische activiteit) voor vandaag en de komende 3 dagen, op basis van gegevens van de NOAA. De gegevens worden automatisch bijgewerkt.',
      ro: 'Prognoza furtunilor magnetice (activitatea geomagnetică) pentru azi și următoarele 3 zile, pe baza datelor NOAA. Datele se actualizează automat.',
      pl: 'Prognoza burz magnetycznych (aktywności geomagnetycznej) na dziś i kolejne 3 dni według danych NOAA. Dane aktualizują się automatycznie.',
      uk: 'Прогноз магнітних бур (геомагнітної активності) на сьогодні та наступні 3 дні за даними NOAA. Дані оновлюються автоматично.'
    },
    kpNow: { en: 'Kp index now', de: 'Kp-Index aktuell', it: 'Indice Kp ora', es: 'Índice Kp ahora', fr: 'Indice Kp actuel', nl: 'Kp-index nu', ro: 'Indicele Kp acum', pl: 'Indeks Kp teraz', uk: 'Індекс Kp зараз' },
    loading: { en: 'Loading…', de: 'Wird geladen…', it: 'Caricamento…', es: 'Cargando…', fr: 'Chargement…', nl: 'Laden…', ro: 'Se încarcă…', pl: 'Ładowanie…', uk: 'Завантаження…' },
    alertsTitle: { en: 'Magnetic storm alert', de: 'Benachrichtigung bei Magnetsturm', it: 'Avviso di tempesta magnetica', es: 'Aviso de tormenta magnética', fr: 'Alerte tempête magnétique', nl: 'Waarschuwing voor magnetische storm', ro: 'Alertă de furtună magnetică', pl: 'Powiadomienie o burzy magnetycznej', uk: 'Сповіщення про магнітну бурю' },
    alertsText: {
      en: 'Get a notification on your phone when a storm (Kp 5 or more) is expected in the next 24 hours.',
      de: 'Erhalten Sie eine Benachrichtigung auf dem Handy, wenn in den nächsten 24 Stunden ein Sturm (Kp 5 oder mehr) erwartet wird.',
      it: 'Ricevi una notifica sul telefono quando è prevista una tempesta (Kp 5 o più) nelle prossime 24 ore.',
      es: 'Recibe un aviso en el móvil cuando se espere una tormenta (Kp 5 o más) en las próximas 24 horas.',
      fr: 'Recevez une notification sur votre téléphone quand une tempête (Kp 5 ou plus) est attendue dans les 24 heures.',
      nl: 'Ontvang een melding op uw telefoon wanneer er in de komende 24 uur een storm (Kp 5 of meer) wordt verwacht.',
      ro: 'Primește o notificare pe telefon când în următoarele 24 de ore este așteptată o furtună (Kp 5 sau mai mult).',
      pl: 'Otrzymaj powiadomienie na telefon, gdy w ciągu 24 godzin spodziewana jest burza (Kp 5 lub więcej).',
      uk: 'Отримайте сповіщення на телефон, коли впродовж 24 годин очікується буря (Kp 5 або більше).'
    },
    q1: { en: 'What is a magnetic storm?', de: 'Was ist ein Magnetsturm?', it: "Che cos'è una tempesta magnetica?", es: '¿Qué es una tormenta magnética?', fr: 'Qu’est-ce qu’une tempête magnétique ?', nl: 'Wat is een magnetische storm?', ro: 'Ce este o furtună magnetică?', pl: 'Co to jest burza magnetyczna?', uk: 'Що таке магнітна буря?' },
    a1: {
      en: "A magnetic storm is a disturbance of the Earth's magnetic field. It is caused by the solar wind and by plasma ejections from the Sun (CMEs). When such a cloud reaches the Earth, its magnetic field is “shaken”. This can affect satellites, GPS and radio links, and in strong storms the aurora can be seen far to the south.",
      de: 'Ein Magnetsturm ist eine Störung des Erdmagnetfelds. Er wird durch den Sonnenwind und durch Plasmaauswürfe der Sonne (CME) ausgelöst. Erreicht eine solche Wolke die Erde, wird ihr Magnetfeld „durchgeschüttelt“. Das kann Satelliten, GPS und Funkverbindungen beeinträchtigen, und bei starken Stürmen sind Polarlichter weit im Süden zu sehen.',
      it: "Una tempesta magnetica è una perturbazione del campo magnetico terrestre. È causata dal vento solare e dalle espulsioni di plasma dal Sole (CME). Quando una di queste nubi raggiunge la Terra, il suo campo magnetico viene “scosso”. Ciò può influire su satelliti, GPS e collegamenti radio, e durante le tempeste forti l'aurora è visibile molto più a sud.",
      es: 'Una tormenta magnética es una perturbación del campo magnético de la Tierra. La provocan el viento solar y las eyecciones de plasma del Sol (CME). Cuando una de estas nubes llega a la Tierra, su campo magnético se «sacude». Esto puede afectar a los satélites, al GPS y a las comunicaciones por radio, y en las tormentas fuertes la aurora se ve mucho más al sur.',
      fr: 'Une tempête magnétique est une perturbation du champ magnétique terrestre. Elle est provoquée par le vent solaire et par les éjections de plasma du Soleil (CME). Quand un tel nuage atteint la Terre, son champ magnétique est « secoué ». Cela peut perturber les satellites, le GPS et les liaisons radio, et lors de fortes tempêtes, des aurores peuvent être vues loin au sud.',
      nl: 'Een magnetische storm is een verstoring van het magnetisch veld van de aarde. Die wordt veroorzaakt door de zonnewind en door plasma-uitbarstingen van de zon (CME’s). Wanneer zo’n wolk de aarde bereikt, wordt het magnetisch veld ‘door elkaar geschud’. Dat kan satellieten, gps en radioverbindingen storen, en bij zware stormen is het noorderlicht ver naar het zuiden te zien.',
      ro: 'O furtună magnetică este o perturbare a câmpului magnetic al Pământului. Este provocată de vântul solar și de ejecțiile de plasmă de la Soare (CME). Când un astfel de nor ajunge la Pământ, câmpul magnetic este „zguduit”. Acest lucru poate afecta sateliții, GPS-ul și legăturile radio, iar la furtunile puternice aurora poate fi văzută mult spre sud.',
      pl: 'Burza magnetyczna to zaburzenie pola magnetycznego Ziemi. Wywołują ją wiatr słoneczny i wyrzuty plazmy ze Słońca (CME). Gdy taki obłok dociera do Ziemi, jej pole magnetyczne zostaje „wstrząśnięte”. Może to wpływać na satelity, GPS i łączność radiową, a przy silnych burzach zorzę polarną widać daleko na południu.',
      uk: 'Магнітна буря – це збурення магнітного поля Землі. Її спричиняють сонячний вітер і викиди плазми із Сонця (CME). Коли така хмара досягає Землі, її магнітне поле «струшується». Це може впливати на супутники, GPS і радіозв’язок, а під час сильних бур полярне сяйво видно далеко на півдні.'
    },
    q2: { en: 'What does the Kp index mean?', de: 'Was bedeutet der Kp-Index?', it: "Che cosa significa l'indice Kp?", es: '¿Qué significa el índice Kp?', fr: 'Que signifie l’indice Kp ?', nl: 'Wat betekent de Kp-index?', ro: 'Ce înseamnă indicele Kp?', pl: 'Co oznacza indeks Kp?', uk: 'Що означає індекс Kp?' },
    a2: {
      en: "The Kp index shows how disturbed the Earth's magnetic field is, on a scale from 0 to 9:",
      de: 'Der Kp-Index zeigt auf einer Skala von 0 bis 9, wie stark das Erdmagnetfeld gestört ist:',
      it: "L'indice Kp indica quanto è perturbato il campo magnetico terrestre, su una scala da 0 a 9:",
      es: 'El índice Kp indica cuánto está perturbado el campo magnético de la Tierra, en una escala de 0 a 9:',
      fr: 'L’indice Kp indique à quel point le champ magnétique terrestre est perturbé, sur une échelle de 0 à 9 :',
      nl: 'De Kp-index geeft aan hoe verstoord het magnetisch veld van de aarde is, op een schaal van 0 tot 9:',
      ro: 'Indicele Kp arată cât de perturbat este câmpul magnetic al Pământului, pe o scară de la 0 la 9:',
      pl: 'Indeks Kp pokazuje, jak bardzo zaburzone jest pole magnetyczne Ziemi, w skali od 0 do 9:',
      uk: 'Індекс Kp показує, наскільки збурене магнітне поле Землі, за шкалою від 0 до 9:'
    },
    thLevel: { en: 'Level', de: 'Stufe', it: 'Livello', es: 'Nivel', fr: 'Niveau', nl: 'Niveau', ro: 'Nivel', pl: 'Poziom', uk: 'Рівень' },
    thMeaning: { en: 'What it means', de: 'Bedeutung', it: 'Che cosa significa', es: 'Qué significa', fr: 'Signification', nl: 'Wat het betekent', ro: 'Ce înseamnă', pl: 'Co to oznacza', uk: 'Що це означає' },
    l0: { en: 'Calm', de: 'Ruhig', it: 'Calmo', es: 'Tranquilo', fr: 'Calme', nl: 'Rustig', ro: 'Calm', pl: 'Spokojnie', uk: 'Спокійно' },
    m0: { en: 'Normal conditions', de: 'Normaler Zustand', it: 'Condizioni normali', es: 'Condiciones normales', fr: 'Conditions normales', nl: 'Normale omstandigheden', ro: 'Condiții normale', pl: 'Normalne warunki', uk: 'Звичайні умови' },
    l4: { en: 'Active', de: 'Aktiv', it: 'Attivo', es: 'Activo', fr: 'Actif', nl: 'Actief', ro: 'Activ', pl: 'Aktywnie', uk: 'Активно' },
    m4: { en: 'Increased activity, not a storm', de: 'Erhöhte Aktivität, kein Sturm', it: 'Attività elevata, non è una tempesta', es: 'Actividad elevada, no es una tormenta', fr: 'Activité accrue, pas de tempête', nl: 'Verhoogde activiteit, geen storm', ro: 'Activitate crescută, nu este furtună', pl: 'Podwyższona aktywność, to jeszcze nie burza', uk: 'Підвищена активність, ще не буря' },
    l5: { en: 'G1 — minor storm', de: 'G1 — schwacher Sturm', it: 'G1 — tempesta debole', es: 'G1 — tormenta débil', fr: 'G1 — tempête faible', nl: 'G1 — lichte storm', ro: 'G1 — furtună slabă', pl: 'G1 — słaba burza', uk: 'G1 — слабка буря' },
    m5: { en: 'Aurora in northern Scandinavia', de: 'Polarlicht in Nordskandinavien', it: 'Aurora nella Scandinavia settentrionale', es: 'Auroras en el norte de Escandinavia', fr: 'Aurores dans le nord de la Scandinavie', nl: 'Noorderlicht in Noord-Scandinavië', ro: 'Auroră în nordul Scandinaviei', pl: 'Zorza w północnej Skandynawii', uk: 'Сяйво на півночі Скандинавії' },
    l6: { en: 'G2 — moderate storm', de: 'G2 — mäßiger Sturm', it: 'G2 — tempesta moderata', es: 'G2 — tormenta moderada', fr: 'G2 — tempête modérée', nl: 'G2 — matige storm', ro: 'G2 — furtună moderată', pl: 'G2 — umiarkowana burza', uk: 'G2 — помірна буря' },
    m6: { en: 'Aurora in southern Scandinavia', de: 'Polarlicht in Südskandinavien', it: 'Aurora nella Scandinavia meridionale', es: 'Auroras en el sur de Escandinavia', fr: 'Aurores dans le sud de la Scandinavie', nl: 'Noorderlicht in Zuid-Scandinavië', ro: 'Auroră în sudul Scandinaviei', pl: 'Zorza w południowej Skandynawii, czasem nad Bałtykiem', uk: 'Сяйво на півдні Скандинавії' },
    l7: { en: 'G3 — strong storm', de: 'G3 — starker Sturm', it: 'G3 — tempesta forte', es: 'G3 — tormenta fuerte', fr: 'G3 — forte tempête', nl: 'G3 — sterke storm', ro: 'G3 — furtună puternică', pl: 'G3 — silna burza', uk: 'G3 — сильна буря' },
    m7: { en: 'Aurora in northern Europe', de: 'Polarlicht in Nordeuropa', it: 'Aurora nel nord Europa', es: 'Auroras en el norte de Europa', fr: 'Aurores dans le nord de l’Europe', nl: 'Noorderlicht in Noord-Europa', ro: 'Auroră în nordul Europei', pl: 'Zorza w północnej Polsce', uk: 'Сяйво в Північній Європі' },
    l8: { en: 'G4 — severe storm', de: 'G4 — sehr starker Sturm', it: 'G4 — tempesta molto forte', es: 'G4 — tormenta muy fuerte', fr: 'G4 — tempête sévère', nl: 'G4 — zware storm', ro: 'G4 — furtună foarte puternică', pl: 'G4 — bardzo silna burza', uk: 'G4 — дуже сильна буря' },
    m8: { en: 'Aurora in central Europe', de: 'Polarlicht in Mitteleuropa', it: "Aurora nell'Europa centrale", es: 'Auroras en Europa central', fr: 'Aurores en Europe centrale', nl: 'Noorderlicht in Midden-Europa', ro: 'Auroră în centrul Europei', pl: 'Zorza w całej Polsce', uk: 'Сяйво можливе в Україні' },
    l9: { en: 'G5 — extreme storm', de: 'G5 — extremer Sturm', it: 'G5 — tempesta estrema', es: 'G5 — tormenta extrema', fr: 'G5 — tempête extrême', nl: 'G5 — extreme storm', ro: 'G5 — furtună extremă', pl: 'G5 — ekstremalna burza', uk: 'G5 — екстремальна буря' },
    m9: { en: 'Aurora may be visible even in Bulgaria', de: 'Polarlicht in ganz Deutschland, Österreich und der Schweiz möglich', it: "L'aurora può essere visibile anche in Italia", es: 'La aurora puede verse incluso en Bulgaria', fr: 'Aurores visibles parfois même en Bulgarie', nl: 'Noorderlicht in heel Nederland en België mogelijk', ro: 'Aurora poate fi văzută chiar și în România și Bulgaria', pl: 'Zorza widoczna nawet w południowej Europie', uk: 'Сяйво видно навіть на півдні Європи' },
    q3: { en: 'How is the forecast made?', de: 'Wie entsteht die Vorhersage?', it: 'Come viene fatta la previsione?', es: '¿Cómo se hace el pronóstico?', fr: 'Comment la prévision est-elle faite ?', nl: 'Hoe wordt de verwachting gemaakt?', ro: 'Cum se face prognoza?', pl: 'Jak powstaje prognoza?', uk: 'Як складають прогноз?' },
    a3: {
      en: 'The forecast comes from the NOAA Space Weather Prediction Center, the US space weather service. The SOHO and STEREO satellites photograph the Sun and detect plasma ejections. The DSCOVR satellite, 1.5 million km from the Earth towards the Sun, measures the solar wind 30–60 minutes before it reaches us. A computer model calculates when the cloud will arrive, and forecasters issue the 3-day Kp forecast. It is good for today and tomorrow and indicative for the third day, because the arrival time is uncertain by about ±7–12 hours.',
      de: 'Die Vorhersage stammt vom NOAA Space Weather Prediction Center, dem Weltraumwetterdienst der USA. Die Satelliten SOHO und STEREO fotografieren die Sonne und erkennen Plasmaauswürfe. Der Satellit DSCOVR, 1,5 Millionen km von der Erde in Richtung Sonne, misst den Sonnenwind 30–60 Minuten, bevor er uns erreicht. Ein Computermodell berechnet, wann die Wolke ankommt, und Meteorologen erstellen die Kp-Vorhersage für 3 Tage. Sie ist für heute und morgen zuverlässig und für den dritten Tag eine Orientierung, da die Ankunftszeit um etwa ±7–12 Stunden schwankt.',
      it: "La previsione è del NOAA Space Weather Prediction Center, il servizio statunitense per il meteo spaziale. I satelliti SOHO e STEREO fotografano il Sole e rilevano le espulsioni di plasma. Il satellite DSCOVR, a 1,5 milioni di km dalla Terra in direzione del Sole, misura il vento solare 30–60 minuti prima che ci raggiunga. Un modello al computer calcola quando arriverà la nube e i previsori preparano la previsione del Kp per 3 giorni. È affidabile per oggi e domani e indicativa per il terzo giorno, perché l'orario di arrivo ha un'incertezza di circa ±7–12 ore.",
      es: 'El pronóstico es del NOAA Space Weather Prediction Center, el servicio de meteorología espacial de EE. UU. Los satélites SOHO y STEREO fotografían el Sol y detectan las eyecciones de plasma. El satélite DSCOVR, a 1,5 millones de km de la Tierra en dirección al Sol, mide el viento solar 30–60 minutos antes de que nos alcance. Un modelo informático calcula cuándo llegará la nube y los meteorólogos elaboran el pronóstico de Kp para 3 días. Es fiable para hoy y mañana y orientativo para el tercer día, porque la hora de llegada tiene una incertidumbre de unas ±7–12 horas.',
      fr: 'La prévision vient du NOAA Space Weather Prediction Center, le service américain de météo spatiale. Les satellites SOHO et STEREO photographient le Soleil et détectent les éjections de plasma. Le satellite DSCOVR, à 1,5 million de km de la Terre en direction du Soleil, mesure le vent solaire 30 à 60 minutes avant qu’il ne nous atteigne. Un modèle informatique calcule l’heure d’arrivée du nuage, et les prévisionnistes publient la prévision du Kp à 3 jours. Elle est fiable pour aujourd’hui et demain et indicative pour le troisième jour, car l’heure d’arrivée est incertaine d’environ ±7 à 12 heures.',
      nl: 'De verwachting komt van het NOAA Space Weather Prediction Center, de Amerikaanse dienst voor ruimteweer. De satellieten SOHO en STEREO fotograferen de zon en zien plasma-uitbarstingen. De satelliet DSCOVR, op 1,5 miljoen km van de aarde in de richting van de zon, meet de zonnewind 30–60 minuten voordat die ons bereikt. Een computermodel berekent wanneer de wolk aankomt, en meteorologen geven de Kp-verwachting voor 3 dagen uit. Die is goed voor vandaag en morgen en een indicatie voor de derde dag, omdat de aankomsttijd ongeveer ±7–12 uur onzeker is.',
      ro: 'Prognoza vine de la Centrul de Predicție a Vremii Spațiale NOAA, serviciul american de vreme spațială. Sateliții SOHO și STEREO fotografiază Soarele și detectează ejecțiile de plasmă. Satelitul DSCOVR, aflat la 1,5 milioane de km de Pământ spre Soare, măsoară vântul solar cu 30–60 de minute înainte să ajungă la noi. Un model pe calculator estimează când va sosi norul, iar prognoziștii emit prognoza Kp pe 3 zile. Este bună pentru azi și mâine și orientativă pentru a treia zi, deoarece ora sosirii este incertă cu aproximativ ±7–12 ore.',
      pl: 'Prognoza pochodzi z Centrum Prognoz Pogody Kosmicznej NOAA, amerykańskiej służby pogody kosmicznej. Satelity SOHO i STEREO fotografują Słońce i wykrywają wyrzuty plazmy. Satelita DSCOVR, oddalony o 1,5 mln km od Ziemi w stronę Słońca, mierzy wiatr słoneczny 30–60 minut, zanim do nas dotrze. Model komputerowy oblicza, kiedy obłok przybędzie, a synoptycy wydają prognozę Kp na 3 dni. Jest dobra na dziś i jutro, a na trzeci dzień orientacyjna, bo czas przybycia jest niepewny o około ±7–12 godzin.',
      uk: 'Прогноз складає Центр прогнозування космічної погоди NOAA, американська служба космічної погоди. Супутники SOHO і STEREO фотографують Сонце й виявляють викиди плазми. Супутник DSCOVR, за 1,5 млн км від Землі в напрямку Сонця, вимірює сонячний вітер за 30–60 хвилин до того, як він досягне нас. Комп’ютерна модель обчислює, коли прибуде хмара, а синоптики видають прогноз Kp на 3 дні. Він добрий на сьогодні й завтра, а на третій день орієнтовний, бо час прибуття відомий із точністю близько ±7–12 годин.'
    },
    q4: { en: 'Do magnetic storms affect health?', de: 'Beeinflussen Magnetstürme die Gesundheit?', it: 'Le tempeste magnetiche influiscono sulla salute?', es: '¿Afectan las tormentas magnéticas a la salud?', fr: 'Les tempêtes magnétiques ont-elles un effet sur la santé ?', nl: 'Hebben magnetische stormen invloed op de gezondheid?', ro: 'Afectează furtunile magnetice sănătatea?', pl: 'Czy burze magnetyczne wpływają na zdrowie?', uk: 'Чи впливають магнітні бурі на здоров’я?' },
    a4: {
      en: 'Research shows no clear effect on most people. Some weather-sensitive people report headaches, fatigue or poor sleep on storm days. If you have health complaints, consult a doctor.',
      de: 'Studien zeigen bei den meisten Menschen keine eindeutige Wirkung. Manche wetterfühlige Menschen berichten an Sturmtagen von Kopfschmerzen, Müdigkeit oder schlechtem Schlaf. Bei gesundheitlichen Beschwerden wenden Sie sich an einen Arzt.',
      it: 'Gli studi non mostrano un effetto chiaro sulla maggior parte delle persone. Alcune persone meteosensibili riferiscono mal di testa, stanchezza o sonno disturbato nei giorni di tempesta. In caso di disturbi, consultate un medico.',
      es: 'Los estudios no muestran un efecto claro en la mayoría de las personas. Algunas personas sensibles al tiempo refieren dolor de cabeza, cansancio o mal sueño en días de tormenta. Si tiene molestias de salud, consulte a un médico.',
      fr: 'La recherche ne montre pas d’effet net sur la plupart des gens. Certaines personnes sensibles à la météo signalent des maux de tête, de la fatigue ou un mauvais sommeil les jours de tempête. En cas de problème de santé, consultez un médecin.',
      nl: 'Onderzoek laat bij de meeste mensen geen duidelijk effect zien. Sommige weergevoelige mensen melden hoofdpijn, vermoeidheid of slecht slapen op stormdagen. Raadpleeg bij gezondheidsklachten een arts.',
      ro: 'Cercetările nu arată un efect clar asupra majorității oamenilor. Unele persoane sensibile la vreme raportează dureri de cap, oboseală sau somn slab în zilele cu furtună. Dacă aveți probleme de sănătate, consultați un medic.',
      pl: 'Badania nie wykazują wyraźnego wpływu na większość ludzi. Niektóre osoby wrażliwe na pogodę zgłaszają w dni burz bóle głowy, zmęczenie lub gorszy sen. Jeśli masz dolegliwości, skonsultuj się z lekarzem.',
      uk: 'Дослідження не показують чіткого впливу на більшість людей. Деякі чутливі до погоди люди повідомляють про головний біль, втому або гірший сон у дні бур. Якщо вас щось турбує, зверніться до лікаря.'
    },
    q5: { en: 'Can the aurora be seen in Bulgaria?', de: 'Kann man in Deutschland, Österreich und der Schweiz Polarlichter sehen?', it: "Si può vedere l'aurora in Italia?", es: '¿Se puede ver la aurora en Bulgaria?', fr: 'Peut-on voir des aurores en Bulgarie ?', nl: 'Is het noorderlicht in Nederland en België te zien?', ro: 'Poate fi văzută aurora în România?', pl: 'Czy zorzę polarną widać w Polsce?', uk: 'Чи видно полярне сяйво в Україні?' },
    a5: {
      en: 'Rarely, only in extreme storms with Kp 8–9. That happened in May 2024, when the aurora was seen across Bulgaria low above the northern horizon.',
      de: 'Ja, bei starken Stürmen. Als Faustregel: in Norddeutschland ab etwa Kp 6–7, in Mittel- und Süddeutschland, Österreich und der Schweiz ab etwa Kp 7–8, meist tief über dem nördlichen Horizont und auf Fotos deutlicher als mit bloßem Auge. Im Mai 2024 (Kp 9) war das Polarlicht im ganzen deutschsprachigen Raum zu sehen, im Oktober 2024 (Kp 8) in weiten Teilen davon. Am besten fern vom Stadtlicht, mit freiem Blick nach Norden und bei klarem Himmel.',
      it: "Raramente, di solito solo durante tempeste molto forti con Kp 8–9 e soprattutto al nord, bassa sull'orizzonte settentrionale e più evidente in foto che a occhio nudo. È successo nel maggio 2024 (Kp 9), quando l'aurora è stata vista in molte zone d'Italia. Meglio lontano dalle luci della città, con la vista libera verso nord.",
      es: 'Pocas veces, solo en tormentas extremas con Kp 8–9. Así ocurrió en mayo de 2024, cuando la aurora se vio en toda Bulgaria, baja sobre el horizonte norte.',
      fr: 'Rarement, seulement lors de tempêtes extrêmes avec un Kp de 8 à 9. C’est arrivé en mai 2024, quand des aurores ont été vues dans toute la Bulgarie, basses au-dessus de l’horizon nord.',
      nl: 'Ja, maar niet vaak. Meestal is het noorderlicht pas vanaf ongeveer Kp 7 te zien, laag boven de noordelijke horizon en op foto’s duidelijker dan met het blote oog; in het noorden van Nederland soms al iets eerder. In mei 2024 (Kp 9) was het in heel Nederland en België te zien. Kies een donkere plek met vrij zicht op het noorden en een heldere hemel.',
      ro: 'Rar, doar la furtuni extreme cu Kp 8–9. Așa s-a întâmplat în mai 2024, când aurora a fost văzută în toată România și Bulgaria, jos deasupra orizontului de nord.',
      pl: 'Tak, ale rzadko. Na północy Polski, nad Bałtykiem, zorzę widać nisko nad północnym horyzontem od około Kp 6–7, w całym kraju zwykle dopiero przy Kp 8–9 – z dala od świateł miast. Tak było w maju i październiku 2024 roku, gdy zorzę widziano w całej Polsce.',
      uk: 'Так, але рідко. Зазвичай потрібна дуже сильна буря – близько Kp 8–9, темне небо й відкритий північний горизонт. На півночі країни шанс більший, ніж на півдні. Так було в травні та жовтні 2024 року, коли сяйво бачили в багатьох областях України.'
    },
    flaresTitle: { en: 'Solar flares today', de: 'Sonneneruptionen heute', it: 'Brillamenti solari oggi', es: 'Fulguraciones solares hoy', fr: 'Éruptions solaires aujourd’hui', nl: 'Zonnevlammen vandaag', ro: 'Erupții solare azi', pl: 'Rozbłyski słoneczne dziś', uk: 'Спалахи на Сонці сьогодні' },
    flaresIntro: {
      en: 'A solar flare is a sudden flash of X-rays from the Sun, measured by NOAA’s GOES satellites. Flares are graded A, B, C, M and X, each class ten times stronger than the one before. M and X flares disturb shortwave radio on the sunlit side of the Earth for minutes to hours (NOAA R scale). A flare alone does not cause a magnetic storm: if it throws a cloud of plasma (CME) towards the Earth, the storm comes 1–3 days later and is in the NOAA forecast above.',
      de: 'Eine Sonneneruption ist ein plötzlicher Röntgenblitz der Sonne, gemessen von den GOES-Satelliten der NOAA. Eruptionen werden in die Klassen A, B, C, M und X eingeteilt, jede zehnmal stärker als die vorige. M- und X-Eruptionen stören den Kurzwellenfunk auf der Tagseite der Erde für Minuten bis Stunden (NOAA-R-Skala). Eine Eruption allein verursacht keinen Magnetsturm: Schleudert sie eine Plasmawolke (CME) zur Erde, kommt der Sturm 1–3 Tage später und steht in der NOAA-Vorhersage oben.',
      it: 'Un brillamento è un improvviso lampo di raggi X dal Sole, misurato dai satelliti GOES della NOAA. I brillamenti sono classificati A, B, C, M e X, ogni classe dieci volte più forte della precedente. I brillamenti M e X disturbano le radio a onde corte sul lato illuminato della Terra per minuti od ore (scala R della NOAA). Un brillamento da solo non provoca una tempesta magnetica: se lancia una nube di plasma (CME) verso la Terra, la tempesta arriva 1–3 giorni dopo ed è nella previsione NOAA qui sopra.',
      es: 'Una fulguración es un destello repentino de rayos X del Sol, medido por los satélites GOES de la NOAA. Se clasifican en A, B, C, M y X, cada clase diez veces más fuerte que la anterior. Las de clase M y X perturban la radio de onda corta en el lado diurno de la Tierra durante minutos u horas (escala R de la NOAA). Una fulguración sola no provoca una tormenta magnética: si lanza una nube de plasma (CME) hacia la Tierra, la tormenta llega 1–3 días después y está en el pronóstico de la NOAA de arriba.',
      fr: 'Une éruption solaire est un brusque éclair de rayons X du Soleil, mesuré par les satellites GOES de la NOAA. Les éruptions sont classées A, B, C, M et X, chaque classe dix fois plus forte que la précédente. Les éruptions M et X perturbent la radio en ondes courtes sur la face éclairée de la Terre pendant des minutes ou des heures (échelle R de la NOAA). Une éruption seule ne provoque pas de tempête magnétique : si elle projette un nuage de plasma (CME) vers la Terre, la tempête arrive 1 à 3 jours plus tard et figure dans la prévision de la NOAA ci-dessus.',
      nl: 'Een zonnevlam is een plotselinge flits van röntgenstraling van de zon, gemeten door de GOES-satellieten van de NOAA. Zonnevlammen worden ingedeeld in A, B, C, M en X, elke klasse tien keer sterker dan de vorige. M- en X-vlammen storen de kortegolfradio aan de dagzijde van de aarde gedurende minuten tot uren (R-schaal van de NOAA). Een zonnevlam alleen veroorzaakt geen magnetische storm: als er een plasmawolk (CME) naar de aarde komt, volgt de storm 1–3 dagen later en staat hij in de NOAA-verwachting hierboven.',
      ro: 'O erupție solară este un fulger brusc de raze X de la Soare, măsurat de sateliții GOES ai NOAA. Erupțiile sunt clasificate A, B, C, M și X, fiecare clasă de zece ori mai puternică decât precedenta. Erupțiile M și X perturbă radioul pe unde scurte pe partea luminată a Pământului timp de minute sau ore (scala R a NOAA). O erupție singură nu provoacă o furtună magnetică: dacă aruncă un nor de plasmă (CME) spre Pământ, furtuna vine după 1–3 zile și apare în prognoza NOAA de mai sus.',
      pl: 'Rozbłysk słoneczny to nagły błysk promieniowania rentgenowskiego ze Słońca, mierzony przez satelity GOES agencji NOAA. Rozbłyski dzieli się na klasy A, B, C, M i X, każda dziesięć razy silniejsza od poprzedniej. Rozbłyski M i X zakłócają łączność krótkofalową na oświetlonej stronie Ziemi na minuty lub godziny (skala R NOAA). Sam rozbłysk nie wywołuje burzy magnetycznej: jeśli wyrzuci w stronę Ziemi obłok plazmy (CME), burza przychodzi po 1–3 dniach i pojawia się w prognozie NOAA powyżej.',
      uk: 'Сонячний спалах – це раптовий спалах рентгенівського випромінювання Сонця, який вимірюють супутники GOES агентства NOAA. Спалахи поділяють на класи A, B, C, M і X, кожен удесятеро сильніший за попередній. Спалахи M і X порушують короткохвильовий радіозв’язок на денному боці Землі на хвилини або години (шкала R NOAA). Сам спалах не спричиняє магнітної бурі: якщо він викине в бік Землі хмару плазми (CME), буря приходить через 1–3 дні й з’являється в прогнозі NOAA вище.'
    },
    widgetTitle: { en: 'Add the forecast to your website', de: 'Die Vorhersage auf Ihrer Website', it: 'Aggiungi la previsione al tuo sito', es: 'Añade el pronóstico a tu web', fr: 'Ajoutez la prévision à votre site', nl: 'Zet de verwachting op uw website', ro: 'Adaugă prognoza pe site-ul tău', pl: 'Dodaj prognozę na swoją stronę', uk: 'Додайте прогноз на свій сайт' },
    widgetText: {
      en: 'A free card with the Kp index and the 3-day forecast. Copy the code into your website or blog:',
      de: 'Eine kostenlose Karte mit dem Kp-Index und der 3-Tage-Vorhersage. Kopieren Sie den Code in Ihre Website oder Ihren Blog:',
      it: "Una scheda gratuita con l'indice Kp e la previsione a 3 giorni. Copia il codice nel tuo sito o blog:",
      es: 'Una tarjeta gratuita con el índice Kp y el pronóstico de 3 días. Copia el código en tu web o blog:',
      fr: 'Une carte gratuite avec l’indice Kp et la prévision à 3 jours. Copiez le code dans votre site ou votre blog :',
      nl: 'Een gratis kaart met de Kp-index en de 3-daagse verwachting. Kopieer de code naar uw website of blog:',
      ro: 'Un card gratuit cu indicele Kp și prognoza pe 3 zile. Copiază codul în site-ul sau blogul tău:',
      pl: 'Bezpłatna karta z indeksem Kp i prognozą na 3 dni. Skopiuj kod na swoją stronę lub bloga:',
      uk: 'Безкоштовна картка з індексом Kp і прогнозом на 3 дні. Скопіюйте код на свій сайт або блог:'
    }
  };

  // ---- Texts written by this script ----
  const T = {
    kpNow: { bg: 'Kp индекс сега', ...PAGE.kpNow },
    updated: { bg: 'Обновено', en: 'Updated', de: 'Aktualisiert', it: 'Aggiornato', es: 'Actualizado', fr: 'Mis à jour', nl: 'Bijgewerkt', ro: 'Actualizat', pl: 'Aktualizacja', uk: 'Оновлено' },
    noData: { bg: 'Данните не могат да се заредят в момента.', en: 'The data cannot be loaded right now.', de: 'Die Daten können gerade nicht geladen werden.', it: 'Al momento non è possibile caricare i dati.', es: 'No se pueden cargar los datos en este momento.', fr: 'Impossible de charger les données pour le moment.', nl: 'De gegevens kunnen nu niet worden geladen.', ro: 'Datele nu pot fi încărcate acum.', pl: 'Nie można teraz wczytać danych.', uk: 'Зараз не вдається завантажити дані.' },
    extreme: { bg: 'Изключителна магнитна буря', en: 'Extreme magnetic storm', de: 'Extremer Magnetsturm', it: 'Tempesta magnetica estrema', es: 'Tormenta magnética extrema', fr: 'Tempête magnétique extrême', nl: 'Extreme magnetische storm', ro: 'Furtună magnetică extremă', pl: 'Ekstremalna burza magnetyczna', uk: 'Екстремальна магнітна буря' },
    severe: { bg: 'Много силна магнитна буря', en: 'Severe magnetic storm', de: 'Sehr starker Magnetsturm', it: 'Tempesta magnetica molto forte', es: 'Tormenta magnética muy fuerte', fr: 'Tempête magnétique sévère', nl: 'Zware magnetische storm', ro: 'Furtună magnetică foarte puternică', pl: 'Bardzo silna burza magnetyczna', uk: 'Дуже сильна магнітна буря' },
    strong: { bg: 'Силна магнитна буря', en: 'Strong magnetic storm', de: 'Starker Magnetsturm', it: 'Tempesta magnetica forte', es: 'Tormenta magnética fuerte', fr: 'Forte tempête magnétique', nl: 'Sterke magnetische storm', ro: 'Furtună magnetică puternică', pl: 'Silna burza magnetyczna', uk: 'Сильна магнітна буря' },
    moderate: { bg: 'Умерена магнитна буря', en: 'Moderate magnetic storm', de: 'Mäßiger Magnetsturm', it: 'Tempesta magnetica moderata', es: 'Tormenta magnética moderada', fr: 'Tempête magnétique modérée', nl: 'Matige magnetische storm', ro: 'Furtună magnetică moderată', pl: 'Umiarkowana burza magnetyczna', uk: 'Помірна магнітна буря' },
    minor: { bg: 'Слаба магнитна буря', en: 'Minor magnetic storm', de: 'Schwacher Magnetsturm', it: 'Tempesta magnetica debole', es: 'Tormenta magnética débil', fr: 'Tempête magnétique faible', nl: 'Lichte magnetische storm', ro: 'Furtună magnetică slabă', pl: 'Słaba burza magnetyczna', uk: 'Слабка магнітна буря' },
    active: { bg: 'Повишена активност', en: 'Increased activity', de: 'Erhöhte Aktivität', it: 'Attività elevata', es: 'Actividad elevada', fr: 'Activité accrue', nl: 'Verhoogde activiteit', ro: 'Activitate crescută', pl: 'Podwyższona aktywność', uk: 'Підвищена активність' },
    calm: { bg: 'Спокойно', en: 'Calm', de: 'Ruhig', it: 'Calmo', es: 'Tranquilo', fr: 'Calme', nl: 'Rustig', ro: 'Calm', pl: 'Spokojnie', uk: 'Спокійно' },
    forecastTitle: { bg: 'Прогноза за 3 дни', en: '3-day forecast', de: '3-Tage-Vorhersage', it: 'Previsione a 3 giorni', es: 'Pronóstico de 3 días', fr: 'Prévision à 3 jours', nl: '3-daagse verwachting', ro: 'Prognoza pe 3 zile', pl: 'Prognoza na 3 dni', uk: 'Прогноз на 3 дні' },
    today: { bg: 'Днес', en: 'Today', de: 'Heute', it: 'Oggi', es: 'Hoy', fr: 'Aujourd’hui', nl: 'Vandaag', ro: 'Azi', pl: 'Dziś', uk: 'Сьогодні' },
    tomorrow: { bg: 'Утре', en: 'Tomorrow', de: 'Morgen', it: 'Domani', es: 'Mañana', fr: 'Demain', nl: 'Morgen', ro: 'Mâine', pl: 'Jutro', uk: 'Завтра' },
    chartLabel: { bg: 'Kp индекс на всеки 3 часа', en: 'Kp index every 3 hours', de: 'Kp-Index alle 3 Stunden', it: 'Indice Kp ogni 3 ore', es: 'Índice Kp cada 3 horas', fr: 'Indice Kp toutes les 3 heures', nl: 'Kp-index elke 3 uur', ro: 'Indicele Kp la fiecare 3 ore', pl: 'Indeks Kp co 3 godziny', uk: 'Індекс Kp кожні 3 години' },
    legend: {
      bg: 'Kp на всеки 3 часа · зелено — спокойно, жълто — буря G1–G2, червено — силна буря',
      en: 'Kp every 3 hours · green — calm, yellow — G1–G2 storm, red — strong storm',
      de: 'Kp alle 3 Stunden · grün — ruhig, gelb — Sturm G1–G2, rot — starker Sturm',
      it: 'Kp ogni 3 ore · verde — calmo, giallo — tempesta G1–G2, rosso — tempesta forte',
      es: 'Kp cada 3 horas · verde — tranquilo, amarillo — tormenta G1–G2, rojo — tormenta fuerte',
      fr: 'Kp toutes les 3 heures · vert — calme, jaune — tempête G1–G2, rouge — forte tempête',
      nl: 'Kp elke 3 uur · groen — rustig, geel — storm G1–G2, rood — sterke storm',
      ro: 'Kp la fiecare 3 ore · verde — calm, galben — furtună G1–G2, roșu — furtună puternică',
      pl: 'Kp co 3 godziny · zielony — spokojnie, żółty — burza G1–G2, czerwony — silna burza',
      uk: 'Kp кожні 3 години · зелений — спокійно, жовтий — буря G1–G2, червоний — сильна буря'
    },
    windTitle: { bg: 'Слънчев вятър сега', en: 'Solar wind now', de: 'Sonnenwind aktuell', it: 'Vento solare ora', es: 'Viento solar ahora', fr: 'Vent solaire en ce moment', nl: 'Zonnewind nu', ro: 'Vântul solar acum', pl: 'Wiatr słoneczny teraz', uk: 'Сонячний вітер зараз' },
    speed: { bg: 'Скорост', en: 'Speed', de: 'Geschwindigkeit', it: 'Velocità', es: 'Velocidad', fr: 'Vitesse', nl: 'Snelheid', ro: 'Viteză', pl: 'Prędkość', uk: 'Швидкість' },
    windCalm: { bg: 'Спокойно, без буря в следващия час', en: 'Quiet, no storm expected in the next hour', de: 'Ruhig, kein Sturm in der nächsten Stunde erwartet', it: 'Calmo, nessuna tempesta prevista nella prossima ora', es: 'Tranquilo, sin tormenta en la próxima hora', fr: 'Calme, pas de tempête attendue dans l’heure', nl: 'Rustig, geen storm verwacht in het komende uur', ro: 'Liniște, nu se așteaptă furtună în următoarea oră', pl: 'Spokojnie, w ciągu godziny nie spodziewamy się burzy', uk: 'Спокійно, протягом години буря не очікується' },
    windWatch: { bg: 'Възможна повишена активност до час', en: 'Increased activity possible within the hour', de: 'Erhöhte Aktivität innerhalb einer Stunde möglich', it: "Possibile aumento dell'attività entro un'ora", es: 'Posible aumento de actividad en la próxima hora', fr: 'Activité accrue possible dans l’heure', nl: 'Verhoogde activiteit mogelijk binnen een uur', ro: 'Posibilă activitate crescută în următoarea oră', pl: 'Możliwa podwyższona aktywność w ciągu godziny', uk: 'Протягом години можлива підвищена активність' },
    windStorm: { bg: 'Възможна магнитна буря до час', en: 'Magnetic storm possible within the hour', de: 'Magnetsturm innerhalb einer Stunde möglich', it: "Possibile tempesta magnetica entro un'ora", es: 'Posible tormenta magnética en la próxima hora', fr: 'Tempête magnétique possible dans l’heure', nl: 'Magnetische storm mogelijk binnen een uur', ro: 'Posibilă furtună magnetică în următoarea oră', pl: 'Możliwa burza magnetyczna w ciągu godziny', uk: 'Протягом години можлива магнітна буря' },
    windNote: {
      bg: 'Измерено от спътника DSCOVR на 1,5 млн. км от Земята; достига до нас за 30–60 минути. Бърз вятър с отрицателно (южно) Bz предизвиква бури. Обновява се на всеки 5 минути.',
      en: 'Measured by the DSCOVR satellite 1.5 million km from the Earth; it reaches us in 30–60 minutes. Fast wind with negative (southward) Bz causes storms. Updated every 5 minutes.',
      de: 'Gemessen vom Satelliten DSCOVR, 1,5 Mio. km von der Erde entfernt; der Wind erreicht uns in 30–60 Minuten. Schneller Wind mit negativem (südlichem) Bz löst Stürme aus. Alle 5 Minuten aktualisiert.',
      it: 'Misurato dal satellite DSCOVR a 1,5 milioni di km dalla Terra; ci raggiunge in 30–60 minuti. Il vento veloce con Bz negativo (verso sud) provoca le tempeste. Aggiornato ogni 5 minuti.',
      es: 'Medido por el satélite DSCOVR a 1,5 millones de km de la Tierra; nos llega en 30–60 minutos. El viento rápido con Bz negativo (hacia el sur) provoca tormentas. Se actualiza cada 5 minutos.',
      fr: 'Mesuré par le satellite DSCOVR à 1,5 million de km de la Terre ; il nous atteint en 30 à 60 minutes. Un vent rapide avec un Bz négatif (vers le sud) provoque des tempêtes. Mis à jour toutes les 5 minutes.',
      nl: 'Gemeten door de satelliet DSCOVR op 1,5 miljoen km van de aarde; de wind bereikt ons in 30–60 minuten. Snelle wind met negatieve (zuidelijke) Bz veroorzaakt stormen. Elke 5 minuten bijgewerkt.',
      ro: 'Măsurat de satelitul DSCOVR, la 1,5 milioane de km de Pământ; ajunge la noi în 30–60 de minute. Vântul rapid cu Bz negativ (spre sud) provoacă furtuni. Actualizat la fiecare 5 minute.',
      pl: 'Pomiar satelity DSCOVR, 1,5 mln km od Ziemi; wiatr dociera do nas w 30–60 minut. Szybki wiatr z ujemnym (południowym) Bz wywołuje burze. Aktualizacja co 5 minut.',
      uk: 'Вимірювання супутника DSCOVR, за 1,5 млн км від Землі; вітер досягає нас за 30–60 хвилин. Швидкий вітер із від’ємним (південним) Bz спричиняє бурі. Оновлення кожні 5 хвилин.'
    },
    flaresTitle: { bg: 'Слънчеви изригвания днес', ...PAGE.flaresTitle },
    // {n} flares of class {c}; {max} the strongest class, {time} its peak, {r} the radio effect
    flaresDay: { bg: 'Последните 24 часа: {list}. Най-силното е {max} в {time}.', en: 'Last 24 hours: {list}. The strongest was {max} at {time}.', de: 'Letzte 24 Stunden: {list}. Die stärkste war {max} um {time}.', it: 'Ultime 24 ore: {list}. Il più forte è stato {max} alle {time}.', es: 'Últimas 24 horas: {list}. La más fuerte fue {max} a las {time}.', fr: 'Dernières 24 heures : {list}. La plus forte était {max} à {time}.', nl: 'Laatste 24 uur: {list}. De sterkste was {max} om {time}.', ro: 'Ultimele 24 de ore: {list}. Cea mai puternică a fost {max} la {time}.', pl: 'Ostatnie 24 godziny: {list}. Najsilniejszy był {max} o {time}.', uk: 'Останні 24 години: {list}. Найсильніший – {max} о {time}.' },
    flaresCount: { bg: '{n} от клас {c}', en: '{n} of class {c}', de: '{n} der Klasse {c}', it: '{n} di classe {c}', es: '{n} de clase {c}', fr: '{n} de classe {c}', nl: '{n} van klasse {c}', ro: '{n} de clasă {c}', pl: '{n} klasy {c}', uk: '{n} класу {c}' },
    flaresQuiet: { bg: 'Последните 24 часа няма изригвания от клас C и по-силни – Слънцето е спокойно.', en: 'No flares of class C or stronger in the last 24 hours – the Sun is quiet.', de: 'Keine Eruptionen der Klasse C oder stärker in den letzten 24 Stunden – die Sonne ist ruhig.', it: 'Nessun brillamento di classe C o superiore nelle ultime 24 ore: il Sole è calmo.', es: 'Ninguna fulguración de clase C o superior en las últimas 24 horas: el Sol está tranquilo.', fr: 'Aucune éruption de classe C ou plus forte ces dernières 24 heures : le Soleil est calme.', nl: 'Geen zonnevlammen van klasse C of sterker in de laatste 24 uur – de zon is rustig.', ro: 'Nicio erupție de clasă C sau mai puternică în ultimele 24 de ore – Soarele este liniștit.', pl: 'W ostatnich 24 godzinach nie było rozbłysków klasy C ani silniejszych – Słońce jest spokojne.', uk: 'За останні 24 години не було спалахів класу C або сильніших – Сонце спокійне.' },
    flaresWeek: { bg: 'Изригвания от клас M и X през последните 7 дни', en: 'M and X flares in the last 7 days', de: 'M- und X-Eruptionen der letzten 7 Tage', it: 'Brillamenti M e X negli ultimi 7 giorni', es: 'Fulguraciones M y X en los últimos 7 días', fr: 'Éruptions M et X des 7 derniers jours', nl: 'M- en X-vlammen in de laatste 7 dagen', ro: 'Erupții M și X în ultimele 7 zile', pl: 'Rozbłyski klasy M i X w ostatnich 7 dniach', uk: 'Спалахи класів M і X за останні 7 днів' },
    flaresWeekNone: { bg: 'Няма изригвания от клас M и X през последните 7 дни.', en: 'No M or X flares in the last 7 days.', de: 'Keine M- oder X-Eruptionen in den letzten 7 Tagen.', it: 'Nessun brillamento M o X negli ultimi 7 giorni.', es: 'Ninguna fulguración M o X en los últimos 7 días.', fr: 'Aucune éruption M ou X ces 7 derniers jours.', nl: 'Geen M- of X-vlammen in de laatste 7 dagen.', ro: 'Nicio erupție M sau X în ultimele 7 zile.', pl: 'W ostatnich 7 dniach nie było rozbłysków klasy M ani X.', uk: 'За останні 7 днів не було спалахів класів M і X.' },
    thTime: { bg: 'Връх', en: 'Peak', de: 'Maximum', it: 'Picco', es: 'Pico', fr: 'Pic', nl: 'Piek', ro: 'Vârf', pl: 'Maksimum', uk: 'Максимум' },
    thClass: { bg: 'Клас', en: 'Class', de: 'Klasse', it: 'Classe', es: 'Clase', fr: 'Classe', nl: 'Klasse', ro: 'Clasă', pl: 'Klasa', uk: 'Клас' },
    thEffect: { bg: 'Последици (NOAA)', en: 'Effect (NOAA)', de: 'Auswirkung (NOAA)', it: 'Effetti (NOAA)', es: 'Efecto (NOAA)', fr: 'Effet (NOAA)', nl: 'Gevolg (NOAA)', ro: 'Efect (NOAA)', pl: 'Skutki (NOAA)', uk: 'Наслідки (NOAA)' },
    r1: { bg: 'R1: слаби смущения в късовълновите радиовръзки на дневната страна', en: 'R1: minor shortwave radio disturbance on the dayside', de: 'R1: leichte Störung des Kurzwellenfunks auf der Tagseite', it: 'R1: lievi disturbi alle radio a onde corte sul lato diurno', es: 'R1: leves perturbaciones de la radio de onda corta en el lado diurno', fr: 'R1 : légères perturbations de la radio en ondes courtes côté jour', nl: 'R1: lichte storing van de kortegolfradio aan de dagzijde', ro: 'R1: perturbări ușoare ale radioului pe unde scurte pe partea de zi', pl: 'R1: słabe zakłócenia łączności krótkofalowej po dziennej stronie Ziemi', uk: 'R1: слабкі перешкоди короткохвильового радіозв’язку на денному боці Землі' },
    r2: { bg: 'R2: прекъсвания на късовълновите радиовръзки за десетки минути', en: 'R2: shortwave radio outages for tens of minutes', de: 'R2: Ausfälle des Kurzwellenfunks für einige zehn Minuten', it: 'R2: interruzioni delle radio a onde corte per decine di minuti', es: 'R2: cortes de la radio de onda corta durante decenas de minutos', fr: 'R2 : coupures de la radio en ondes courtes pendant des dizaines de minutes', nl: 'R2: uitval van de kortegolfradio gedurende tientallen minuten', ro: 'R2: întreruperi ale radioului pe unde scurte timp de zeci de minute', pl: 'R2: przerwy w łączności krótkofalowej na kilkadziesiąt minut', uk: 'R2: перерви короткохвильового радіозв’язку на десятки хвилин' },
    r3: { bg: 'R3: прекъсване на късовълновите радиовръзки за около час', en: 'R3: shortwave radio blackout for about an hour', de: 'R3: Ausfall des Kurzwellenfunks für etwa eine Stunde', it: "R3: blackout delle radio a onde corte per circa un'ora", es: 'R3: apagón de la radio de onda corta durante una hora', fr: 'R3 : coupure de la radio en ondes courtes pendant environ une heure', nl: 'R3: uitval van de kortegolfradio gedurende ongeveer een uur', ro: 'R3: întreruperea radioului pe unde scurte timp de aproximativ o oră', pl: 'R3: zanik łączności krótkofalowej na około godzinę', uk: 'R3: зникнення короткохвильового радіозв’язку приблизно на годину' },
    r4: { bg: 'R4–R5: прекъсване на късовълновите радиовръзки за часове', en: 'R4–R5: shortwave radio blackout for hours', de: 'R4–R5: Ausfall des Kurzwellenfunks für Stunden', it: 'R4–R5: blackout delle radio a onde corte per ore', es: 'R4–R5: apagón de la radio de onda corta durante horas', fr: 'R4–R5 : coupure de la radio en ondes courtes pendant des heures', nl: 'R4–R5: uitval van de kortegolfradio gedurende uren', ro: 'R4–R5: întreruperea radioului pe unde scurte timp de ore', pl: 'R4–R5: zanik łączności krótkofalowej na wiele godzin', uk: 'R4–R5: зникнення короткохвильового радіозв’язку на кілька годин' },
    flaresNote: { bg: 'Данни: спътниците GOES на NOAA; обновява се на всеки 10 минути. Часовете са по часовата зона на устройството ви.', en: 'Data: NOAA GOES satellites; updated every 10 minutes. Times are in the time zone of your device.', de: 'Daten: GOES-Satelliten der NOAA; alle 10 Minuten aktualisiert. Uhrzeiten in der Zeitzone Ihres Geräts.', it: 'Dati: satelliti GOES della NOAA; aggiornati ogni 10 minuti. Gli orari sono nel fuso orario del tuo dispositivo.', es: 'Datos: satélites GOES de la NOAA; se actualizan cada 10 minutos. Las horas están en la zona horaria de tu dispositivo.', fr: 'Données : satellites GOES de la NOAA ; mises à jour toutes les 10 minutes. Heures dans le fuseau horaire de votre appareil.', nl: 'Gegevens: GOES-satellieten van de NOAA; elke 10 minuten bijgewerkt. Tijden in de tijdzone van uw apparaat.', ro: 'Date: sateliții GOES ai NOAA; actualizate la fiecare 10 minute. Orele sunt în fusul orar al dispozitivului tău.', pl: 'Dane: satelity GOES agencji NOAA; aktualizacja co 10 minut. Godziny w strefie czasowej Twojego urządzenia.', uk: 'Дані: супутники GOES агентства NOAA; оновлення кожні 10 хвилин. Час – у часовому поясі вашого пристрою.' },
    outlookTitle: { bg: 'Прогноза за 27 дни (NOAA)', en: '27-day outlook (NOAA)', de: '27-Tage-Prognose (NOAA)', it: 'Previsione a 27 giorni (NOAA)', es: 'Pronóstico de 27 días (NOAA)', fr: 'Prévision à 27 jours (NOAA)', nl: '27-daagse vooruitblik (NOAA)', ro: 'Prognoza pe 27 de zile (NOAA)', pl: 'Prognoza na 27 dni (NOAA)', uk: 'Прогноз на 27 днів (NOAA)' },
    outlookNote: {
      bg: 'Очакван най-висок Kp за всеки ден, по 27-дневното въртене на Слънцето. Ориентировъчно.',
      en: "Expected highest Kp for each day, based on the Sun's 27-day rotation. Indicative only.",
      de: 'Erwarteter höchster Kp für jeden Tag, nach der 27-tägigen Sonnenrotation. Nur zur Orientierung.',
      it: 'Kp massimo previsto per ogni giorno, in base alla rotazione di 27 giorni del Sole. Solo indicativo.',
      es: 'Kp máximo previsto para cada día, según la rotación de 27 días del Sol. Solo orientativo.',
      fr: 'Kp maximal attendu pour chaque jour, d’après la rotation de 27 jours du Soleil. À titre indicatif.',
      nl: 'Verwachte hoogste Kp voor elke dag, op basis van de draaiing van de zon in 27 dagen. Alleen een indicatie.',
      ro: 'Kp maxim așteptat pentru fiecare zi, pe baza rotației Soarelui de 27 de zile. Doar orientativ.',
      pl: 'Spodziewany najwyższy Kp na każdy dzień, według 27-dniowego obrotu Słońca. Tylko orientacyjnie.',
      uk: 'Очікуваний найвищий Kp на кожен день, за 27-денним обертанням Сонця. Лише орієнтовно.'
    },
    alertsOn: { bg: 'Включи известията', en: 'Turn on alerts', de: 'Benachrichtigungen einschalten', it: 'Attiva gli avvisi', es: 'Activar avisos', fr: 'Activer les alertes', nl: 'Waarschuwingen inschakelen', ro: 'Activează alertele', pl: 'Włącz powiadomienia', uk: 'Увімкнути сповіщення' },
    alertsOff: { bg: 'Изключи известията', en: 'Turn off alerts', de: 'Benachrichtigungen ausschalten', it: 'Disattiva gli avvisi', es: 'Desactivar avisos', fr: 'Désactiver les alertes', nl: 'Waarschuwingen uitschakelen', ro: 'Dezactivează alertele', pl: 'Wyłącz powiadomienia', uk: 'Вимкнути сповіщення' },
    unsupported: { bg: 'Вашият браузър не поддържа известия.', en: 'Your browser does not support notifications.', de: 'Ihr Browser unterstützt keine Benachrichtigungen.', it: 'Il tuo browser non supporta le notifiche.', es: 'Tu navegador no admite notificaciones.', fr: 'Votre navigateur ne prend pas en charge les notifications.', nl: 'Uw browser ondersteunt geen meldingen.', ro: 'Browserul tău nu acceptă notificări.', pl: 'Twoja przeglądarka nie obsługuje powiadomień.', uk: 'Ваш браузер не підтримує сповіщень.' },
    off: { bg: 'Известията са изключени.', en: 'Alerts are off.', de: 'Benachrichtigungen sind ausgeschaltet.', it: 'Gli avvisi sono disattivati.', es: 'Los avisos están desactivados.', fr: 'Les alertes sont désactivées.', nl: 'Waarschuwingen staan uit.', ro: 'Alertele sunt dezactivate.', pl: 'Powiadomienia są wyłączone.', uk: 'Сповіщення вимкнено.' },
    denied: {
      bg: 'Известията не са разрешени. Можете да ги разрешите от настройките на браузъра за weatherpulse.eu.',
      en: 'Notifications are not allowed. You can allow them in the browser settings for weatherpulse.eu.',
      de: 'Benachrichtigungen sind nicht erlaubt. Sie können sie in den Browsereinstellungen für weatherpulse.eu erlauben.',
      it: 'Le notifiche non sono consentite. Puoi consentirle nelle impostazioni del browser per weatherpulse.eu.',
      es: 'Las notificaciones no están permitidas. Puedes permitirlas en la configuración del navegador para weatherpulse.eu.',
      fr: 'Les notifications ne sont pas autorisées. Vous pouvez les autoriser dans les réglages du navigateur pour weatherpulse.eu.',
      nl: 'Meldingen zijn niet toegestaan. U kunt ze toestaan in de browserinstellingen voor weatherpulse.eu.',
      ro: 'Notificările nu sunt permise. Le poți permite din setările browserului pentru weatherpulse.eu.',
      pl: 'Powiadomienia nie są dozwolone. Możesz na nie zezwolić w ustawieniach przeglądarki dla weatherpulse.eu.',
      uk: 'Сповіщення не дозволені. Їх можна дозволити в налаштуваннях браузера для weatherpulse.eu.'
    },
    onBackground: {
      bg: 'Включени. Ще получите известие и когато сайтът е затворен.',
      en: 'On. You will get an alert even when the site is closed.',
      de: 'Eingeschaltet. Sie erhalten auch bei geschlossener Website eine Benachrichtigung.',
      it: 'Attivi. Riceverai un avviso anche quando il sito è chiuso.',
      es: 'Activados. Recibirás un aviso incluso con la web cerrada.',
      fr: 'Activées. Vous recevrez une alerte même quand le site est fermé.',
      nl: 'Aan. U krijgt ook een waarschuwing als de site gesloten is.',
      ro: 'Activate. Vei primi o alertă chiar și când site-ul este închis.',
      pl: 'Włączone. Otrzymasz powiadomienie nawet przy zamkniętej stronie.',
      uk: 'Увімкнено. Ви отримаєте сповіщення навіть із закритим сайтом.'
    },
    onForeground: {
      bg: 'Включени. Ще получите известие, когато отворите сайта и се очаква буря. За известия и при затворен сайт инсталирайте сайта като приложение (Chrome на Android).',
      en: 'On. You will get an alert when you open the site and a storm is expected. For alerts while the site is closed, install the site as an app (Chrome on Android).',
      de: 'Eingeschaltet. Sie erhalten eine Benachrichtigung, wenn Sie die Website öffnen und ein Sturm erwartet wird. Für Benachrichtigungen bei geschlossener Website installieren Sie sie als App (Chrome auf Android).',
      it: 'Attivi. Riceverai un avviso quando apri il sito e si prevede una tempesta. Per gli avvisi a sito chiuso, installa il sito come app (Chrome su Android).',
      es: 'Activados. Recibirás un aviso al abrir la web si se espera una tormenta. Para avisos con la web cerrada, instala la web como aplicación (Chrome en Android).',
      fr: 'Activées. Vous recevrez une alerte en ouvrant le site si une tempête est attendue. Pour recevoir des alertes site fermé, installez le site comme application (Chrome sur Android).',
      nl: 'Aan. U krijgt een waarschuwing als u de site opent en er een storm wordt verwacht. Voor waarschuwingen terwijl de site gesloten is, installeert u de site als app (Chrome op Android).',
      ro: 'Activate. Vei primi o alertă când deschizi site-ul și este așteptată o furtună. Pentru alerte cu site-ul închis, instalează site-ul ca aplicație (Chrome pe Android).',
      pl: 'Włączone. Otrzymasz powiadomienie, gdy otworzysz stronę, a spodziewana będzie burza. Aby dostawać powiadomienia przy zamkniętej stronie, zainstaluj ją jako aplikację (Chrome na Androidzie).',
      uk: 'Увімкнено. Ви отримаєте сповіщення, коли відкриєте сайт, а очікується буря. Щоб отримувати їх із закритим сайтом, установіть його як застосунок (Chrome на Android).'
    },
    onBody: { bg: 'Известията за магнитни бури са включени.', en: 'Magnetic storm alerts are on.', de: 'Benachrichtigungen bei Magnetstürmen sind eingeschaltet.', it: 'Gli avvisi di tempesta magnetica sono attivi.', es: 'Los avisos de tormentas magnéticas están activados.', fr: 'Les alertes de tempête magnétique sont activées.', nl: 'Waarschuwingen voor magnetische stormen staan aan.', ro: 'Alertele de furtună magnetică sunt activate.', pl: 'Powiadomienia o burzach magnetycznych są włączone.', uk: 'Сповіщення про магнітні бурі увімкнено.' },
    alreadyOn: { bg: 'Известията са включени на това устройство.', en: 'Alerts are on for this device.', de: 'Benachrichtigungen sind auf diesem Gerät eingeschaltet.', it: 'Gli avvisi sono attivi su questo dispositivo.', es: 'Los avisos están activados en este dispositivo.', fr: 'Les alertes sont activées sur cet appareil.', nl: 'Waarschuwingen staan aan op dit apparaat.', ro: 'Alertele sunt activate pe acest dispozitiv.', pl: 'Powiadomienia są włączone na tym urządzeniu.', uk: 'Сповіщення увімкнено на цьому пристрої.' },
    error: { bg: 'Възникна грешка при включването на известията.', en: 'Something went wrong while turning on alerts.', de: 'Beim Einschalten der Benachrichtigungen ist ein Fehler aufgetreten.', it: "Si è verificato un errore durante l'attivazione degli avvisi.", es: 'Se produjo un error al activar los avisos.', fr: 'Une erreur s’est produite lors de l’activation des alertes.', nl: 'Er ging iets mis bij het inschakelen van de waarschuwingen.', ro: 'A apărut o eroare la activarea alertelor.', pl: 'Nie udało się włączyć powiadomień.', uk: 'Не вдалося увімкнути сповіщення.' },
    copy: { bg: 'Копирай кода', en: 'Copy code', de: 'Code kopieren', it: 'Copia il codice', es: 'Copiar código', fr: 'Copier le code', nl: 'Code kopiëren', ro: 'Copiază codul', pl: 'Kopiuj kod', uk: 'Копіювати код' },
    copied: { bg: '✓ Копирано', en: '✓ Copied', de: '✓ Kopiert', it: '✓ Copiato', es: '✓ Copiado', fr: '✓ Copié', nl: '✓ Gekopieerd', ro: '✓ Copiat', pl: '✓ Skopiowano', uk: '✓ Скопійовано' },
    ctrlC: { bg: 'Копирайте с Ctrl+C', en: 'Copy with Ctrl+C', de: 'Mit Strg+C kopieren', it: 'Copia con Ctrl+C', es: 'Copia con Ctrl+C', fr: 'Copiez avec Ctrl+C', nl: 'Kopieer met Ctrl+C', ro: 'Copiază cu Ctrl+C', pl: 'Skopiuj przez Ctrl+C', uk: 'Скопіюйте через Ctrl+C' },
    widgetName: { bg: 'Магнитни бури — Weather Pulse', en: 'Magnetic storms — Weather Pulse', de: 'Magnetstürme — Weather Pulse', it: 'Tempeste magnetiche — Weather Pulse', es: 'Tormentas magnéticas — Weather Pulse', fr: 'Tempêtes magnétiques — Weather Pulse', nl: 'Magnetische stormen — Weather Pulse', ro: 'Furtuni magnetice — Weather Pulse', pl: 'Burze magnetyczne — Weather Pulse', uk: 'Магнітні бурі — Weather Pulse' }
  };

  const lang = () => (locales[document.documentElement.lang] ? document.documentElement.lang : 'en');
  const t = key => T[key][lang()] || T[key].en;
  const locale = () => locales[lang()];

  // ---- Static texts: the Bulgarian original is kept to switch back ----
  const original = new Map();
  function translatePage() {
    const language = lang();
    if (!original.has('title')) original.set('title', document.title);
    document.title = language === 'bg' ? original.get('title') : (PAGE.title[language] || PAGE.title.en);
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.dataset.i18n;
      if (!original.has(element)) original.set(element, element.textContent);
      const texts = PAGE[key];
      element.textContent = language === 'bg' || !texts ? original.get(element) : (texts[language] || texts.en);
    });
  }

  // "Kp every 3 hours · green — calm, yellow — G1–G2 storm, red — strong storm" as coloured chips
  function legendHtml() {
    const [head, rest] = t('legend').split(' · ');
    if (!rest) return t('legend');
    const keys = ['calm', 'active', 'storm'];
    const chips = rest.split(', ').map((part, i) => `<span class="chart-key key-${keys[i] || 'calm'}">${(part.split(' — ')[1] || part).trim()}</span>`).join('');
    return `<span class="chart-legend-head">${head}</span>${chips}`;
  }

  // Kp comes in thirds (4.67 = "5-"): the level of the rounded value, as NOAA counts G1 from 5- (same on every page)
  function level(kp) {
    kp = Math.round(kp);
    return kp >= 7 ? 'storm' : kp >= 5 ? 'active' : 'calm';
  }

  function gScale(kp) {
    kp = Math.round(kp);
    return kp >= 5 ? 'G' + Math.min(5, kp - 4) : '';
  }

  function statusText(kp) {
    kp = Math.round(kp);
    if (kp >= 9) return t('extreme');
    if (kp >= 8) return t('severe');
    if (kp >= 7) return t('strong');
    if (kp >= 6) return t('moderate');
    if (kp >= 5) return t('minor');
    if (kp >= 4) return t('active');
    return t('calm');
  }

  function kpScale(kp) {
    let segments = '';
    for (let i = 0; i < 10; i++) segments += `<span class="${i <= Math.round(kp) ? 'on' : ''}"></span>`;
    return `<span class="kp-scale" role="img" aria-label="Kp ${kp} / 9">${segments}</span>`;
  }

  function gBadge(kp) {
    const g = gScale(kp);
    return g ? ` <span class="kp-g-scale">${g}</span>` : '';
  }

  async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return response.json();
  }

  // The last data, so a language change can redraw without loading again
  const data = { now: null, nowFailed: false, nowStale: false, forecast: null, wind: null, outlook: null, flares: null };

  // ---- Kp now ----
  // The premium look (html.premium, all storm pages): an arc 0–9 in the colours of the NOAA levels with a
  // marker at the Kp and the thin number in the middle, instead of the ring and the bar
  const premium = document.documentElement.classList.contains('premium');
  const LEVELS = [[0, 4, '#34c77b'], [4, 5, '#f5c84c'], [5, 6, '#f39a3d'], [6, 7, '#e5553f'], [7, 9, '#9b59d0']];
  const levelColor = kp => (LEVELS.find(([from, to]) => kp >= from && kp < to) || LEVELS[LEVELS.length - 1])[2];
  // 9 segments, one per Kp unit, each in the colour of its NOAA level; the segments above the Kp are dim.
  // Behind the arc a soft aurora glow (a CSS gradient, no picture) in the colour of the level, stronger in a storm.
  function gauge(kp) {
    const cx = 130, cy = 130, r = 100, gap = 0.07;
    const at = (value, radius = r) => { const a = Math.PI * (1 - Math.min(9, Math.max(0, value)) / 9); return [cx + radius * Math.cos(a), cy - radius * Math.sin(a)]; };
    const five = at(5, r + 20);
    let arcs = '';
    for (let i = 0; i < 9; i++) {
      const [x1, y1] = at(i + gap);
      const [x2, y2] = at(i + 1 - gap);
      const lit = kp > i || (i === 0);
      arcs += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${levelColor(i + 0.5)}" stroke-width="14" stroke-linecap="butt" opacity="${lit ? 1 : 0.28}"/>`;
    }
    const [mx, my] = at(kp);
    const rounded = Math.round(kp);
    const color = levelColor(rounded);
    const glow = rounded >= 5 ? 0.42 : rounded >= 4 ? 0.3 : 0.22;
    const rgba = hex => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${glow})`;
    return `<div class="storm-gauge" style="background:radial-gradient(closest-side at 50% 62%, ${rgba(color)}, transparent)"><svg viewBox="0 0 260 150" role="img" aria-label="Kp ${kp} / 9">${arcs}` +
      `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="9" fill="#0b1226" stroke="#f4f6fb" stroke-width="3"/>` +
      `<text x="24" y="148">0</text><text x="${five[0].toFixed(1)}" y="${(five[1] + 4).toFixed(1)}" text-anchor="middle">5</text><text x="230" y="148">9</text></svg>` +
      `<div class="storm-gauge-value">${kp}</div></div>`;
  }
  function renderNow() {
    const box = $('stormNow');
    if (data.nowFailed) {
      box.innerHTML = `<h2>${t('kpNow')}</h2><p>${t('noData')}</p>`;
      return;
    }
    if (!data.now) return;
    const { kp, time } = data.now;
    box.innerHTML =
      `<h2>${t('kpNow')}</h2>` +
      (premium ? gauge(kp) :
      `<div class="storm-now-value kp-${level(kp)}">${kp}</div>` +
      `<div>${kpScale(kp)}${gBadge(kp)}</div>`) +
      `<div class="storm-now-status"${premium ? ` style="color:${levelColor(kp)}"` : ''}>${statusText(kp)}${premium ? gBadge(kp) : ''}</div>` +
      `<div class="storm-updated">${t('updated')}: ${time.toLocaleString(locale(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}${data.nowStale ? ' · ' + t('noData') : ''}</div>`;
  }

  function startLiveKp() {
    KpCurrent.poll(sample => {
      data.now = sample;
      data.nowFailed = false;
      data.nowStale = false;
      renderNow();
    }, err => {
      console.error('Error loading Kp:', err);
      data.nowFailed = !data.now;
      data.nowStale = Boolean(data.now);
      renderNow();
    });
  }

  // ---- 3-day forecast, per day and in 3-hour steps ----
  function renderForecast() {
    const box = $('stormForecast');
    if (!data.forecast) return;
    const { points, days } = data.forecast;
    const dayName = (day, index) => index === 0 ? t('today') : index === 1 ? t('tomorrow') : day.date.toLocaleDateString(locale(), { weekday: 'long' });
    const dayCards = days.map((day, index) => {
      const kp = Math.round(day.kp * 10) / 10;
      return `<div class="kp-day"><div class="kp-day-name">${dayName(day, index)}</div>` +
        `<div>Kp ${kp}${kpScale(kp)}</div><div class="kp-day-status">${statusText(kp)}${gBadge(kp)}</div></div>`;
    }).join('');

    // Bars for every 3 hours
    const shown = points.filter(point => days.some(day => day.key === point.dayKey));
    const width = 720, height = 170, pad = { left: 24, right: 6, top: 10, bottom: 34 };
    const barWidth = (width - pad.left - pad.right) / Math.max(1, shown.length);
    const y = kp => pad.top + (9 - kp) * (height - pad.top - pad.bottom) / 9;
    const colors = { calm: '#2ecc71', active: '#f1c40f', storm: '#e74c3c' };
    const barColor = kp => (premium ? levelColor(kp) : colors[level(kp)]);
    const bars = shown.map((point, i) => {
      const x = pad.left + i * barWidth;
      const label = point.time.toLocaleString(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' });
      return `<rect x="${(x + 1).toFixed(1)}" y="${y(point.kp).toFixed(1)}" width="${(barWidth - 2).toFixed(1)}" height="${(height - pad.bottom - y(point.kp)).toFixed(1)}" fill="${barColor(point.kp)}" opacity="${point.kind === 'predicted' ? 0.75 : 1}"><title>${label}: Kp ${point.kp}</title></rect>`;
    }).join('');
    const separators = shown.map((point, i) => {
      if (i === 0 || point.time.getHours() >= 3) return '';
      const x = pad.left + i * barWidth;
      return `<line x1="${x}" x2="${x}" y1="${pad.top}" y2="${height - pad.bottom + 18}" class="chart-grid"/>`;
    }).join('');
    const dayLabels = days.map((day, index) => {
      const first = shown.findIndex(point => point.dayKey === day.key);
      const count = shown.filter(point => point.dayKey === day.key).length;
      const x = pad.left + (first + count / 2) * barWidth;
      return `<text x="${x.toFixed(1)}" y="${height - 8}" text-anchor="middle">${dayName(day, index)}</text>`;
    }).join('');
    const grid = [0, 5, 9].map(kp => `<line x1="${pad.left}" x2="${width - pad.right}" y1="${y(kp)}" y2="${y(kp)}" class="chart-grid"/><text x="${pad.left - 6}" y="${y(kp) + 4}" text-anchor="end">${kp}</text>`).join('');
    const stormLine = premium ? `<line x1="${pad.left}" x2="${width - pad.right}" y1="${y(5)}" y2="${y(5)}" class="chart-storm-line"/>` : '';

    // the links of the static block (today, tomorrow, the month, the Kp index, the hourly forecast) stay under
    // the live chart: before Dec 2026 the chart replaced them and the page had no link to the month forecast
    if (box.dataset.links === undefined) {
      // the links under the table and the block "next days" of the Bulgarian page (build-storms.js, the 27-day outlook)
      box.dataset.links = [...box.querySelectorAll('.storm-next, p.city-actions, p.storm-updated')]
        .filter(el => el.classList.contains('storm-next') || (el.querySelector('a') && !el.closest('.storm-next')))
        .map(el => el.outerHTML).join('');
    }
    box.innerHTML =
      `<h3>${t('forecastTitle')}</h3>` +
      `<div class="kp-days">${dayCards}</div>` +
      `<div class="hourly-chart storm-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${t('chartLabel')}">${grid}${separators}${bars}${stormLine}${dayLabels}</svg>` +
      `<div class="chart-legend">${legendHtml()}</div></div>` + box.dataset.links;
    box.hidden = false;
  }

  async function loadForecast() {
    try {
      const list = await getJson(KP_FORECAST_URL);
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      // Local calendar day of each point
      const dayKey = date => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      const points = list
        .map(entry => ({ time: new Date(String(entry.time_tag) + 'Z'), kp: parseFloat(entry.kp), kind: entry.observed }))
        .filter(point => !isNaN(point.kp) && point.time >= startOfToday)
        .map(point => ({ ...point, dayKey: dayKey(point.time) }));

      // Highest Kp per local day, for the next 3 days
      const days = [];
      points.forEach(point => {
        let day = days.find(d => d.key === point.dayKey);
        if (!day) {
          if (days.length === 3) return;
          day = { key: point.dayKey, date: point.time, kp: 0 };
          days.push(day);
        }
        day.kp = Math.max(day.kp, point.kp);
      });
      data.forecast = { points, days };
      renderForecast();
    } catch (err) {
      console.error('Error loading Kp forecast:', err);
    }
  }

  // ---- Solar wind now ----
  function renderWind() {
    const box = $('stormWind');
    if (!data.wind) return;
    const { v, bz } = data.wind;
    const status = (bz <= -10 && v >= 500) ? 'storm' : ((bz <= -5 && v >= 400) || v >= 600) ? 'watch' : 'calm';
    const statusKey = { calm: 'windCalm', watch: 'windWatch', storm: 'windStorm' }[status];
    box.innerHTML =
      `<div class="solar-wind"><h3>${t('windTitle')}</h3>` +
      `<div class="solar-wind-values"><span>${t('speed')}: <b>${Math.round(v)} km/s</b></span><span>Bz: <b>${bz > 0 ? '+' : ''}${bz} nT</b></span></div>` +
      `<div class="solar-wind-status wind-${status}">${t(statusKey)}</div>` +
      `<p class="outlook-note">${t('windNote')}</p></div>`;
    box.hidden = false;
  }

  async function loadWind() {
    try {
      const [[speed], [field]] = await Promise.all([getJson(SPEED_URL), getJson(FIELD_URL)]);
      data.wind = { v: Number(speed.proton_speed), bz: Number(field.bz_gsm) };
      renderWind();
    } catch (err) {
      console.error('Error loading solar wind:', err);
    }
  }

  // ---- Solar flares (GOES X-rays) ----
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (m, key) => (key in values ? values[key] : m));
  // A flare class as a number on one scale: C1 = 1, M1 = 10, X1 = 100
  const flareSize = cls => ({ C: 1, M: 10, X: 100 }[cls[0]] || 0) * (parseFloat(cls.slice(1)) || 1);
  function flareEffect(cls) {
    const size = flareSize(cls);
    return size >= 1000 ? t('r4') : size >= 100 ? t('r3') : size >= 50 ? t('r2') : size >= 10 ? t('r1') : '';
  }
  function renderFlares() {
    const box = $('stormFlares');
    if (!box || !data.flares) return;
    const time = iso => new Date(iso).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const dayAgo = Date.now() - 24 * 3600 * 1000;
    const day = data.flares.filter(f => new Date(f.time).getTime() >= dayAgo);
    let summary = t('flaresQuiet');
    if (day.length) {
      const list = ['X', 'M', 'C'].map(c => [c, day.filter(f => f.cls[0] === c).length]).filter(([, n]) => n)
        .map(([c, n]) => fill(t('flaresCount'), { n, c })).join(', ');
      const max = day.reduce((a, b) => (flareSize(b.cls) > flareSize(a.cls) ? b : a));
      summary = fill(t('flaresDay'), { list, max: `<b>${max.cls}</b>`, time: time(max.time) });
    }
    const big = data.flares.filter(f => flareSize(f.cls) >= 10).sort((a, b) => b.time.localeCompare(a.time));
    const table = big.length
      ? `<div class="table-scroll"><table class="kp-table"><thead><tr><th>${t('thTime')}</th><th>${t('thClass')}</th><th>${t('thEffect')}</th></tr></thead><tbody>` +
        big.map(f => `<tr><td>${time(f.time)}</td><td><b>${f.cls}</b></td><td>${flareEffect(f.cls)}</td></tr>`).join('') + '</tbody></table></div>'
      : `<p>${t('flaresWeekNone')}</p>`;
    box.innerHTML = `<p class="flares-summary">${summary}</p>` +
      (big.length ? `<h3>${t('flaresWeek')}</h3>` : '') + table +
      `<p class="outlook-note">${t('flaresNote')}</p>`;
  }

  async function loadFlares() {
    try {
      const list = await getJson(FLARES_URL);
      data.flares = list.filter(f => f.max_class && /^[CMX]/.test(f.max_class))
        .map(f => ({ cls: f.max_class, time: f.max_time.endsWith('Z') ? f.max_time : f.max_time + 'Z' }));
      renderFlares();
    } catch (err) {
      console.error('Error loading solar flares:', err);
      // no data: say so, as the other blocks do, instead of "loading" for ever
      const box = $('stormFlares');
      if (box && !data.flares) box.innerHTML = `<p>${t('noData')}</p>`;
    }
  }

  // ---- 27-day outlook ----
  function renderOutlook() {
    const box = $('stormOutlook');
    // the Bulgarian page has the outlook as a table in its HTML (build-storms.js): no second strip of the same days
    if (!data.outlook || document.querySelector('.storm-next')) return;
    const strip = data.outlook.map(day => {
      const label = day.date.toLocaleDateString(locale(), { day: 'numeric', month: 'short', timeZone: 'UTC' });
      return `<span class="outlook-day kp-${level(day.kp)}" title="${label}: Kp ${day.kp}"><span class="outlook-kp">${day.kp}</span><span class="outlook-date">${day.date.getUTCDate()}</span></span>`;
    }).join('');
    box.innerHTML = `<div class="kp-outlook"><h3>${t('outlookTitle')}</h3>` +
      `<div class="outlook-days">${strip}</div>` +
      `<p class="outlook-note">${t('outlookNote')}</p></div>`;
    box.hidden = false;
  }

  async function loadOutlook() {
    try {
      const response = await fetch(OUTLOOK_URL);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const today = new Date().toISOString().slice(0, 10);
      data.outlook = (await response.text()).split('\n')
        .map(line => line.match(/^(\d{4}) (\w{3}) (\d{2})\s+\d+\s+\d+\s+(\d+)/))
        .filter(match => match && match[2] in months)
        .map(match => ({ date: new Date(Date.UTC(+match[1], months[match[2]], +match[3])), kp: Number(match[4]) }))
        .filter(day => day.date.toISOString().slice(0, 10) >= today);
      renderOutlook();
    } catch (err) {
      console.error('Error loading 27-day outlook:', err);
    }
  }

  // ---- Storm notifications ----
  let alertsMessage = ''; // key in T of the message under the button

  function alertsOn() {
    try { return localStorage.getItem(ALERTS_KEY) === 'on'; } catch (e) { return false; }
  }

  function setAlerts(on) {
    try { localStorage.setItem(ALERTS_KEY, on ? 'on' : 'off'); } catch (e) { /* storage blocked */ }
  }

  function renderAlerts(messageKey) {
    if (messageKey !== undefined) alertsMessage = messageKey;
    $('stormAlertsButton').textContent = t(alertsOn() ? 'alertsOff' : 'alertsOn');
    $('stormAlertsStatus').textContent = alertsMessage ? t(alertsMessage) : '';
  }

  async function toggleAlerts() {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      renderAlerts('unsupported');
      return;
    }
    const registration = await navigator.serviceWorker.ready;

    if (alertsOn()) {
      setAlerts(false);
      if ('periodicSync' in registration) {
        try { await registration.periodicSync.unregister('storm-check'); } catch (e) { /* not registered */ }
      }
      renderAlerts('off');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      renderAlerts('denied');
      return;
    }
    setAlerts(true);

    let inBackground = false;
    if ('periodicSync' in registration) {
      try {
        await registration.periodicSync.register('storm-check', { minInterval: 6 * 60 * 60 * 1000 });
        inBackground = true;
      } catch (e) { /* only for installed apps, browser decides */ }
    }
    registration.showNotification('Weather Pulse', {
      body: t('onBody'),
      icon: '/images/icons/icon-192.png',
      tag: 'storm-alerts-on'
    });
    renderAlerts(inBackground ? 'onBackground' : 'onForeground');
  }

  function initAlerts() {
    const button = $('stormAlertsButton');
    if (!button) return;
    button.addEventListener('click', () => toggleAlerts().catch(err => {
      console.error('Storm alerts:', err);
      renderAlerts('error');
    }));
    renderAlerts(alertsOn() ? 'alreadyOn' : '');
  }

  // ---- Widget: code and preview in the page language ----
  function renderWidget() {
    const code = $('widgetCode');
    const preview = $('widgetPreview');
    const button = $('copyWidgetCode');
    const language = lang();
    const query = language === 'bg' ? '' : `?lang=${language}`;
    // the iframe and under it a plain link with the brand as its text: a link inside an iframe is not a link of the page
    // that embeds it (same code as build-main.js writes into the HTML)
    const hub = { bg: '/magnitni-buri/', fr: '/fr/tempetes-magnetiques/', nl: '/nl/magnetische-stormen/', ro: '/ro/furtuni-magnetice/', pl: '/pl/burze-magnetyczne/', uk: '/uk/magnitni-buri/' }[language] || `/${language}/magnitni-buri/`;
    const data = { bg: 'Данни', en: 'Data', de: 'Daten', it: 'Dati', es: 'Datos', fr: 'Données', nl: 'Gegevens', ro: 'Date', pl: 'Dane', uk: 'Дані' }[language] || 'Data';
    if (code) code.value = `<div style="max-width:320px"><iframe src="https://weatherpulse.eu/widget/kp.html${query}" width="320" height="190" style="border:0;max-width:100%" title="${t('widgetName')}" loading="lazy"></iframe><p style="margin:4px 0 0;font:12px/1.4 sans-serif">${data}: <a href="https://weatherpulse.eu${hub}">WeatherPulse</a></p></div>`;
    if (preview) {
      const src = `/widget/kp.html${query}`;
      if (preview.getAttribute('src') !== src) preview.setAttribute('src', src);
      preview.title = t('widgetName');
    }
    if (button) button.textContent = t('copy');
  }

  function initWidgetCopy() {
    const button = $('copyWidgetCode');
    const code = $('widgetCode');
    if (!button || !code) return;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.value);
        button.textContent = t('copied');
      } catch (e) {
        code.select();
        button.textContent = t('ctrlC');
      }
      setTimeout(() => { button.textContent = t('copy'); }, 2000);
    });
  }

  function renderAll() {
    translatePage();
    renderNow();
    renderForecast();
    renderWind();
    renderOutlook();
    renderFlares();
    renderAlerts();
    renderWidget();
  }

  document.addEventListener('change', event => {
    if (event.target && event.target.id === 'language') renderAll();
  });

  translatePage();
  renderWidget();
  startLiveKp();
  loadForecast();
  loadWind();
  loadOutlook();
  loadFlares();
  setInterval(loadFlares, 10 * 60 * 1000);
  setInterval(loadWind, 5 * 60 * 1000);
  initAlerts();
  initWidgetCopy();
})();
