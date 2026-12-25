// Cookie consent banner. Google Analytics is loaded only after the visitor accepts.
// The choice is stored in localStorage; the link "Бисквитки" in the footer (after "Поверителност")
// lets the visitor change it later. No floating button: it covered the cards on phones.
(function () {
  // /weather/index.html -> /weather/ (query and hash kept), before Analytics reads the address,
  // so one page is one address in the reports and in shared links
  try {
    if (/\/index\.html$/.test(location.pathname)) {
      history.replaceState(history.state, '', location.pathname.replace(/index\.html$/, '') + location.search + location.hash);
    }
  } catch (e) { /* the address stays as it is */ }

  const GA_ID = 'G-YT10DVQBCC';
  const STORAGE_KEY = 'cookieConsent'; // 'accepted' | 'rejected'

  const texts = {
    en: {
      link: 'Cookies',
      more: 'Privacy policy',
      message: 'We use analytics cookies (Google Analytics) to understand how the site is used. They are only set if you accept.',
      accept: 'Accept',
      reject: 'Reject',
      settings: 'Cookie settings'
    },
    bg: {
      link: 'Бисквитки',
      more: 'Политика за поверителност',
      message: 'Използваме бисквитки за анализ (Google Analytics), за да разберем как се използва сайтът. Те се записват само ако ги приемете.',
      accept: 'Приемам',
      reject: 'Отказвам',
      settings: 'Настройки за бисквитки'
    },
    de: {
      link: 'Cookies',
      more: 'Datenschutzerklärung',
      message: 'Wir verwenden Analyse-Cookies (Google Analytics), um zu verstehen, wie die Website genutzt wird. Sie werden nur gesetzt, wenn Sie zustimmen.',
      accept: 'Akzeptieren',
      reject: 'Ablehnen',
      settings: 'Cookie-Einstellungen'
    },
    it: {
      link: 'Cookie',
      more: 'Informativa sulla privacy',
      message: 'Utilizziamo cookie analitici (Google Analytics) per capire come viene utilizzato il sito. Vengono impostati solo se accetti.',
      accept: 'Accetta',
      reject: 'Rifiuta',
      settings: 'Impostazioni cookie'
    },
    es: {
      link: 'Cookies',
      more: 'Política de privacidad',
      message: 'Usamos cookies analíticas (Google Analytics) para entender cómo se usa el sitio. Solo se instalan si las aceptas.',
      accept: 'Aceptar',
      reject: 'Rechazar',
      settings: 'Configuración de cookies'
    },
    fr: {
      link: 'Cookies',
      more: 'Politique de confidentialité',
      message: 'Nous utilisons des cookies de mesure d’audience (Google Analytics) pour comprendre comment le site est utilisé. Ils ne sont déposés que si vous acceptez.',
      accept: 'Accepter',
      reject: 'Refuser',
      settings: 'Réglages des cookies'
    },
    ro: {
      link: 'Cookie-uri',
      more: 'Politica de confidențialitate',
      message: 'Folosim cookie-uri de analiză (Google Analytics) pentru a înțelege cum este folosit site-ul. Ele sunt plasate numai dacă sunteți de acord.',
      accept: 'Accept',
      reject: 'Refuz',
      settings: 'Setări cookie'
    },
    pl: {
      link: 'Pliki cookie',
      more: 'Polityka prywatności',
      message: 'Używamy analitycznych plików cookie (Google Analytics), aby zrozumieć, jak korzystasz ze strony. Zapisujemy je tylko po Twojej zgodzie.',
      accept: 'Akceptuję',
      reject: 'Odrzucam',
      settings: 'Ustawienia cookie'
    },
    nl: {
      link: 'Cookies',
      more: 'Privacybeleid',
      message: 'We gebruiken analytische cookies (Google Analytics) om te begrijpen hoe de site wordt gebruikt. Ze worden alleen geplaatst als u akkoord gaat.',
      accept: 'Accepteren',
      reject: 'Weigeren',
      settings: 'Cookie-instellingen'
    },
    hu: {
      link: 'Sütik',
      more: 'Adatvédelmi tájékoztató',
      message: 'Elemző sütiket (Google Analytics) használunk, hogy megértsük, hogyan használják az oldalt. Csak akkor helyezzük el őket, ha elfogadja.',
      accept: 'Elfogadom',
      reject: 'Elutasítom',
      settings: 'Süti-beállítások'
    },
    pt: {
      link: 'Cookies',
      more: 'Política de privacidade',
      message: 'Usamos cookies de análise (Google Analytics) para perceber como o site é utilizado. Só são guardados se aceitar.',
      accept: 'Aceitar',
      reject: 'Recusar',
      settings: 'Definições de cookies'
    }
  };

  function getConsent() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function setConsent(value) {
    try { localStorage.setItem(STORAGE_KEY, value); } catch (e) { /* private mode */ }
  }

  // The language of the page wins (the page is already in the visitor's language);
  // the saved choice is only a fallback, and English the last one
  function pageLanguage() {
    const fromPage = (document.documentElement.lang || '').slice(0, 2);
    if (texts[fromPage]) return fromPage;
    try {
      const saved = localStorage.getItem('selectedLanguage');
      if (texts[saved]) return saved;
    } catch (e) { /* ignore */ }
    return 'en';
  }

  function t() {
    return texts[pageLanguage()];
  }

  function privacyUrl() {
    const lang = pageLanguage();
    // Romanian and Polish have no privacy page: the English one
    return lang === 'bg' ? '/poveritelnost/' : '/' + (['ro', 'pl', 'cs', 'el', 'hu', 'pt'].includes(lang) ? 'en' : lang) + '/poveritelnost/';
  }

  // Clicks on the buttons to our Telegram/Viber channels (.github/scripts/channels.js): sent to Google Analytics only when
  // the visitor has accepted the cookies (gtag exists only then)
  document.addEventListener('click', function (event) {
    const link = event.target.closest && event.target.closest('[data-channel]');
    if (link && typeof window.gtag === 'function') {
      window.gtag('event', 'channel_click', { channel: link.getAttribute('data-channel'), page_path: location.pathname, transport_type: 'beacon' });
    }
  });

  let gaLoaded = false;
  function loadAnalytics() {
    if (gaLoaded) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(script);
  }

  // Remove GA cookies (_ga, _ga_XXXX) for this domain and its parent domain
  function deleteAnalyticsCookies() {
    const host = location.hostname;
    const domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      const name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid' || name === '_gat') {
        domains.forEach(function (d) {
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  function addStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .cc-banner {
        position: fixed;
        left: 50%;
        transform: translateX(-50%);
        bottom: calc(var(--footer-height, 50px) + 12px);
        width: calc(100% - 32px);
        max-width: 640px;
        box-sizing: border-box;
        padding: 16px 20px;
        background: rgba(10, 25, 60, 0.95);
        border: 1px solid #FFD700;
        border-radius: 12px;
        box-shadow: 0 0 20px rgba(255, 215, 0, 0.35);
        color: #fff;
        font-family: 'Exo 2', sans-serif;
        font-size: 13px;
        line-height: 1.5;
        z-index: 10000;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .cc-banner p {
        margin: 0;
        flex: 1 1 260px;
      }
      .cc-buttons {
        display: flex;
        gap: 8px;
        flex: 0 0 auto;
      }
      .cc-btn {
        font-family: inherit;
        font-size: 13px;
        padding: 8px 16px;
        border-radius: 20px;
        border: 2px solid #FFD700;
        cursor: pointer;
      }
      .cc-accept {
        background: #FFD700;
        color: #0a193c;
      }
      .cc-reject {
        background: transparent;
        color: #FFD700;
      }
      .cc-btn:hover {
        filter: brightness(1.15);
      }
      @media (max-width: 600px) {
        /* a smaller banner: it covered a third of the first screen on phones */
        .cc-banner { padding: 12px 14px; gap: 8px; font-size: 12.5px; line-height: 1.4; }
        .cc-banner p { flex: 1 1 100%; }
        .cc-buttons { flex: 1 1 100%; }
        .cc-btn { flex: 1 1 0; min-height: 44px; padding: 8px 12px; }
      }
      @media print {
        .cc-banner { display: none; }
      }
    `;
    document.head.appendChild(style);
  }

  // "· Бисквитки" after the privacy link of the footer; any [data-cookie-settings] element opens the banner too
  function addFooterLink() {
    if (document.querySelector('.cc-link')) return;
    const privacy = document.querySelector('footer a[data-nav="privacy"]');
    if (!privacy) return;
    const link = document.createElement('a');
    link.href = privacyUrl();
    link.className = 'footer-link cc-link';
    link.setAttribute('data-cookie-settings', '');
    link.textContent = t().link;
    link.title = t().settings;
    privacy.after(document.createTextNode(' · '), link);
  }

  let openBanner = null;
  document.addEventListener('click', function (event) {
    const trigger = event.target.closest && event.target.closest('[data-cookie-settings]');
    if (!trigger) return;
    event.preventDefault();
    if (!openBanner || !openBanner.isConnected) showBanner();
  });

  function showBanner() {
    const text = t();
    const banner = document.createElement('div');
    openBanner = banner;
    banner.className = 'cc-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', text.settings);

    const message = document.createElement('p');
    message.textContent = text.message + ' ';
    const more = document.createElement('a');
    more.href = privacyUrl();
    more.textContent = text.more;
    more.style.color = 'inherit';
    message.appendChild(more);

    const buttons = document.createElement('div');
    buttons.className = 'cc-buttons';

    const reject = document.createElement('button');
    reject.type = 'button';
    reject.className = 'cc-btn cc-reject';
    reject.textContent = text.reject;
    reject.addEventListener('click', function () {
      const wasAccepted = getConsent() === 'accepted';
      setConsent('rejected');
      deleteAnalyticsCookies();
      banner.remove();
      // GA is already running on this page - reload so it stops
      if (wasAccepted && gaLoaded) location.reload();
    });

    const accept = document.createElement('button');
    accept.type = 'button';
    accept.className = 'cc-btn cc-accept';
    accept.textContent = text.accept;
    accept.addEventListener('click', function () {
      setConsent('accepted');
      loadAnalytics();
      banner.remove();
    });

    buttons.appendChild(reject);
    buttons.appendChild(accept);
    banner.appendChild(message);
    banner.appendChild(buttons);
    document.body.appendChild(banner);
    // the language can change after the banner is shown (first visit: the browser's language)
    document.addEventListener('change', function (event) {
      if (event.target && event.target.id === 'language' && banner.isConnected) {
        setTimeout(function () { if (banner.isConnected) { banner.remove(); showBanner(); } }, 0);
      }
    }, { once: true });
  }

  function init() {
    addStyles();
    const consent = getConsent();
    addFooterLink();
    if (consent === 'accepted') loadAnalytics();
    else if (consent !== 'rejected') showBanner();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
