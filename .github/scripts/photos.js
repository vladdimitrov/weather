// A real picture in the content of the Moon and storm pages, for the thumbnail Google may show next to
// the result (14 Dec 2026, owner: the results around ours had pictures, ours none: the Moon of the page is
// an SVG, the title picture a CSS background, the share image a banner with text). The owner's pictures of
// the home tiles, cropped square around the subject; marked as illustrations. Bulgarian pages, the German
// Moon calendar (14 Dec 2026) and, since 15 Dec 2026, the translated storm pages: the texts of a language under its code.
const SITE = 'https://weatherpulse.eu';
const PHOTOS = {
  moon: { src: '/images/photo/moon-full.webp', width: 540, height: 540, position: '41% 30%', alt: 'Пълна Луна в звездното небе над облаците', caption: 'Пълнолуние (илюстрация)', en: { alt: 'Full moon in the starry sky above the clouds', caption: 'Full moon (illustration)' },
    de: { alt: 'Voller Mond am Sternenhimmel über den Wolken', caption: 'Vollmond (Illustration)' },
    fr: { alt: 'Pleine lune dans le ciel étoilé au-dessus des nuages', caption: 'Pleine lune (illustration)' },
    es: { alt: 'Luna llena en el cielo estrellado sobre las nubes', caption: 'Luna llena (ilustración)' },
    it: { alt: 'Luna piena nel cielo stellato sopra le nuvole', caption: 'Luna piena (illustrazione)' },
    nl: { alt: 'Volle maan aan de sterrenhemel boven de wolken', caption: 'Volle maan (illustratie)' },
    pl: { alt: 'Pełnia Księżyca na rozgwieżdżonym niebie nad chmurami', caption: 'Pełnia (ilustracja)' },
    ro: { alt: 'Lună plină pe cerul înstelat, deasupra norilor', caption: 'Lună plină (ilustrație)' },
    cs: { alt: 'Úplněk na hvězdné obloze nad mraky', caption: 'Úplněk (ilustrace)' },
    el: { alt: 'Πανσέληνος στον έναστρο ουρανό πάνω από τα σύννεφα', caption: 'Πανσέληνος (εικονογράφηση)' },
    hu: { alt: 'Telihold a csillagos égen a felhők felett', caption: 'Telihold (illusztráció)' },
    pt: { alt: 'Lua cheia no céu estrelado sobre as nuvens', caption: 'Lua cheia (ilustração)' } },
  // the same picture for the year pages and the lists of new moons, where "full moon" would be wrong
  moonCal: { src: '/images/photo/moon-full.webp', width: 540, height: 540, position: '41% 30%', alt: 'Луната в звездното небе над облаците', caption: 'Луната (илюстрация)', en: { alt: 'The Moon in the starry sky above the clouds', caption: 'The Moon (illustration)' },
    de: { alt: 'Der Mond am Sternenhimmel über den Wolken', caption: 'Der Mond (Illustration)' },
    fr: { alt: 'La Lune dans le ciel étoilé au-dessus des nuages', caption: 'La Lune (illustration)' },
    es: { alt: 'La Luna en el cielo estrellado sobre las nubes', caption: 'La Luna (ilustración)' },
    it: { alt: 'La Luna nel cielo stellato sopra le nuvole', caption: 'La Luna (illustrazione)' },
    nl: { alt: 'De maan aan de sterrenhemel boven de wolken', caption: 'De maan (illustratie)' },
    pl: { alt: 'Księżyc na rozgwieżdżonym niebie nad chmurami', caption: 'Księżyc (ilustracja)' },
    ro: { alt: 'Luna pe cerul înstelat, deasupra norilor', caption: 'Luna (ilustrație)' },
    cs: { alt: 'Měsíc na hvězdné obloze nad mraky', caption: 'Měsíc (ilustrace)' },
    el: { alt: 'Η Σελήνη στον έναστρο ουρανό πάνω από τα σύννεφα', caption: 'Η Σελήνη (εικονογράφηση)' },
    hu: { alt: 'A Hold a csillagos égen a felhők felett', caption: 'A Hold (illusztráció)' },
    pt: { alt: 'A Lua no céu estrelado sobre as nuvens', caption: 'A Lua (ilustração)' } },
  eclipse: { src: '/images/photo/eclipse.webp', width: 540, height: 540, position: '50% 50%', alt: 'Частично слънчево затъмнение', caption: 'Частично слънчево затъмнение (илюстрация)',
    en: { alt: 'Partial solar eclipse', caption: 'Partial solar eclipse (illustration)' }, de: { alt: 'Partielle Sonnenfinsternis', caption: 'Partielle Sonnenfinsternis (Illustration)' },
    fr: { alt: 'Éclipse partielle de Soleil', caption: 'Éclipse partielle de Soleil (illustration)' }, es: { alt: 'Eclipse solar parcial', caption: 'Eclipse solar parcial (ilustración)' },
    it: { alt: 'Eclissi solare parziale', caption: 'Eclissi solare parziale (illustrazione)' }, nl: { alt: 'Gedeeltelijke zonsverduistering', caption: 'Gedeeltelijke zonsverduistering (illustratie)' } },
  winter: { src: '/images/photo/winter.webp', width: 540, height: 540, position: '50% 50%', alt: 'Снеговалеж в планината', caption: 'Зима в планината (илюстрация)' },
  earth: { src: '/images/photo/earth.webp', width: 540, height: 540, position: '50% 40%', alt: 'Земята, гледана от космоса', caption: 'Земята от космоса (илюстрация)' },
  aurora: { src: '/images/photo/aurora.webp', width: 540, height: 540, position: '50% 35%', alt: 'Полярно сияние над заснежени планини', caption: 'Полярно сияние – при силни магнитни бури, в България се вижда рядко (илюстрация)',
    en: { alt: 'Aurora over snowy mountains', caption: 'Aurora – seen during strong geomagnetic storms (illustration)' },
    de: { alt: 'Polarlicht über verschneiten Bergen', caption: 'Polarlicht – bei starken Magnetstürmen (Illustration)' },
    ro: { alt: 'Auroră boreală deasupra munților înzăpeziți', caption: 'Auroră boreală – la furtuni magnetice puternice (ilustrație)' },
    it: { alt: 'Aurora boreale sopra montagne innevate', caption: 'Aurora boreale – durante forti tempeste magnetiche (illustrazione)' },
    es: { alt: 'Aurora boreal sobre montañas nevadas', caption: 'Aurora boreal – durante tormentas magnéticas fuertes (ilustración)' },
    fr: { alt: 'Aurore boréale au-dessus de montagnes enneigées', caption: 'Aurore boréale – lors de fortes tempêtes magnétiques (illustration)' },
    nl: { alt: 'Noorderlicht boven besneeuwde bergen', caption: 'Noorderlicht – bij sterke magnetische stormen (illustratie)' },
    pl: { alt: 'Zorza polarna nad ośnieżonymi górami', caption: 'Zorza polarna – przy silnych burzach magnetycznych (ilustracja)' } }
};

// shown as a wide strip (object-fit), the file itself is square with the subject in it
function figure(key, lang = 'bg') {
  const p = { ...PHOTOS[key], ...(lang !== 'bg' && PHOTOS[key][lang] || {}) };
  return `<figure class="page-photo" style="margin:18px auto;max-width:620px;padding:0 16px">
      <img src="${p.src}" width="${p.width}" height="${p.height}" alt="${p.alt}" loading="lazy" decoding="async" style="display:block;width:100%;height:clamp(170px,28vw,260px);object-fit:cover;object-position:${p.position};border-radius:16px">
      <figcaption class="storm-updated" style="text-align:center;margin-top:6px">${p.caption}</figcaption>
    </figure>`;
}

const imageObject = key => ({ '@type': 'ImageObject', url: SITE + PHOTOS[key].src, width: PHOTOS[key].width, height: PHOTOS[key].height });

// a WebPage with the picture as its main image, for pages that have no WebPage JSON-LD of their own
const webPageJson = (key, url, name, lang = 'bg') => `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name, url: SITE + url, inLanguage: lang, primaryImageOfPage: imageObject(key) })}</script>\n`;

module.exports = { PHOTOS, figure, imageObject, webPageJson };
