// /luna/: the Moon today (the drawn Moon, illumination, age, distance, the next phases and
// the next 14 days), computed in the browser with /js/moon.js and drawn by /js/moon-view.js.
// The page already contains the same block for the day it was built; this script replaces
// it with the values of now, in the time zone of the visitor or of the picked place.
(function () {
  const target = document.getElementById('moonToday');
  if (!target || typeof Moon === 'undefined' || typeof MoonView === 'undefined') return;

  // Time zone: the page's home (the HTML is written in Sofia time, the German pages in Berlin time,
  // as /js/luna-local.js), or that of the place picked on the forecast page (/js/place-context.js).
  // Not the browser's: Googlebot renders in US Pacific time and showed the full moon of
  // 24 Dec 03:28 as "23 Dec 17:28" (15 Dec 2026).
  // German, French, Spanish, Italian and Dutch pages: the capital (as the HTML, HOMES in build-luna.js), else Sofia
  const HOMES = {
    en: { latitude: 51.5074, longitude: -0.1278, name: 'London', zone: 'Europe/London' },
    de: { latitude: 52.52, longitude: 13.405, name: 'Berlin', zone: 'Europe/Berlin' },
    fr: { latitude: 48.8566, longitude: 2.3522, name: 'Paris', zone: 'Europe/Paris' },
    es: { latitude: 40.4168, longitude: -3.7038, name: 'Madrid', zone: 'Europe/Madrid' },
    it: { latitude: 41.9028, longitude: 12.4964, name: 'Roma', zone: 'Europe/Rome' },
    nl: { latitude: 52.3676, longitude: 4.9041, name: 'Amsterdam', zone: 'Europe/Amsterdam' },
    pl: { latitude: 52.2297, longitude: 21.0122, name: 'Warszawa', zone: 'Europe/Warsaw' },
    ro: { latitude: 44.4268, longitude: 26.1025, name: 'București', zone: 'Europe/Bucharest' },
    cs: { latitude: 50.0755, longitude: 14.4378, name: 'Praha', zone: 'Europe/Prague' },
    el: { latitude: 37.9838, longitude: 23.7275, name: 'Αθήνα', zone: 'Europe/Athens' },
    hu: { latitude: 47.4979, longitude: 19.0402, name: 'Budapest', zone: 'Europe/Budapest' },
    pt: { latitude: 38.7223, longitude: -9.1393, name: 'Lisboa', zone: 'Europe/Lisbon' }
  };
  const HOME_SKY = HOMES[document.documentElement.lang] || null;
  const HOME_ZONE = HOME_SKY ? HOME_SKY.zone : 'Europe/Sofia';
  let zone = HOME_ZONE;

  // Moonrise and moonset are for the picked place (Sofia by default), in that place's time zone
  let skyPlace = HOME_SKY;
  function render() {
    target.innerHTML = MoonView.today(document.documentElement.lang, new Date(), zone, skyPlace);
  }

  function useZone() {
    if (typeof PlaceContext === 'undefined') return;
    const place = PlaceContext.get();
    if (place.isDefault) { zone = HOME_ZONE; skyPlace = HOME_SKY; render(); return; }
    PlaceContext.timeZone(place).then(value => {
      zone = value;
      skyPlace = { latitude: place.latitude, longitude: place.longitude, name: place.name, zone: value };
      render();
    });
  }

  // Share: the system share sheet where there is one, else the link is copied
  const share = document.getElementById('moonShare');
  if (share) {
    const label = share.textContent;
    share.addEventListener('click', async () => {
      const url = location.origin + location.pathname;
      if (navigator.share) {
        try { await navigator.share({ title: document.title, url }); } catch (e) { /* cancelled */ }
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        share.textContent = share.dataset.copied || '✓';
        setTimeout(() => { share.textContent = label; }, 2000);
      } catch (e) {
        window.prompt('', url);
      }
    });
  }

  render();
  useZone();
  document.addEventListener('placechange', useZone);
  document.addEventListener('change', event => { if (event.target && event.target.id === 'language') render(); });
})();
