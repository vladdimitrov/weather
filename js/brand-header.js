// The new brand header (preview): the tagline under "WeatherPulse" and, in Bulgarian, short links in a fixed order.
// Used by the new home page and /weather/ (html.brand2, css/brand2.css). No search button: both pages have the field.
(function () {
  var TAGS = { bg: 'Метео · Небе · Земя', en: 'Weather · Sky · Earth', de: 'Wetter · Himmel · Erde', it: 'Meteo · Cielo · Terra',
    es: 'Tiempo · Cielo · Tierra', fr: 'Météo · Ciel · Terre', nl: 'Weer · Hemel · Aarde', ro: 'Vreme · Cer · Pământ' };
  function dress() {
    var header = document.querySelector('.nav-header');
    var brand = header && header.querySelector('.nav-brand');
    if (!brand || brand.querySelector('.nb-tag')) return !!brand;
    var lang = document.documentElement.lang || 'bg';
    var tag = document.createElement('span');
    tag.className = 'nb-tag';
    tag.textContent = (document.getElementById('brand-tag') || {}).textContent || TAGS[lang] || TAGS.bg;
    brand.appendChild(tag);
    if (lang === 'bg') {
      var short = { '/': 'Начало', '/weather/': 'Времето', '/luna/': 'Луна', '/magnitni-buri/': 'Магнитни бури', '/kurorti/': 'Курорти', '/maps/': 'Карти', '/praznici/': 'Празници' };
      header.querySelectorAll('.nav-links .nav-link').forEach(function (a) { var t = short[a.getAttribute('href')]; if (t) a.textContent = t; });
      var box = header.querySelector('.nav-links');
      ['/', '/weather/', '/luna/', '/magnitni-buri/', '/kurorti/', '/maps/', '/praznici/'].forEach(function (h) { var a = box && box.querySelector('a[href="' + h + '"]'); if (a) box.appendChild(a); });
    }
    return true;
  }
  if (!dress()) new MutationObserver(function (_, observer) { if (dress()) observer.disconnect(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
