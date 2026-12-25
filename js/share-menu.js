// The share menu on a computer: Facebook, Viber, WhatsApp, Telegram, X, e-mail and "copy the link". Phones have their own
// share sheet (navigator.share); a computer browser has none (Firefox) or one without the social networks, and the button only
// copied the address (24 Dec 2026, owner). Loaded on the first click by js/share.js and weather/ui-extras.js; plain links,
// no scripts of the networks, nothing is sent until the visitor picks one.
(function () {
  if (window.ShareMenu) return;
  const T = {
    bg: ['Сподели във', 'Имейл', 'Копирай връзката', 'Връзката е копирана'], en: ['Share on', 'E-mail', 'Copy the link', 'Link copied'],
    de: ['Teilen auf', 'E-Mail', 'Link kopieren', 'Link kopiert'], it: ['Condividi su', 'E-mail', 'Copia il link', 'Link copiato'],
    es: ['Compartir en', 'Correo', 'Copiar el enlace', 'Enlace copiado'], fr: ['Partager sur', 'E-mail', 'Copier le lien', 'Lien copié'],
    ro: ['Distribuie pe', 'E-mail', 'Copiază linkul', 'Link copiat'], nl: ['Delen op', 'E-mail', 'Link kopiëren', 'Link gekopieerd'],
    pl: ['Udostępnij na', 'E-mail', 'Kopiuj link', 'Link skopiowany'],
    hu: ['Megosztás:', 'E-mail', 'Link másolása', 'Link másolva'], pt: ['Partilhar em', 'E-mail', 'Copiar a ligação', 'Ligação copiada']
  };
  const CHAT = 'M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5z';
  const ICONS = {
    facebook: ['#1877f2', '<path d="M13.6 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21z" fill="currentColor" stroke="none"/>'],
    viber: ['#7360f2', `<path d="${CHAT}"/><path d="M9 8.5c-.8.8-.6 2.3 1 4.1s3.400 2.300 4.300 1.500l.6-.8-1.900-1.300-.8.7c-.9-.4-1.500-1-1.900-1.900l.7-.8L9.800 8z" fill="currentColor" stroke="none"/><path d="M13 7.600a3.400 3.400 0 0 1 3.200 3.200"/>`],
    whatsapp: ['#1fa855', `<path d="${CHAT}"/><path d="M9 8.300c-.9.900-.6 2.500 1 4.200s3.500 2.500 4.500 1.600l.6-.9-2-1.200-.8.800c-.9-.4-1.600-1.100-2-2l.8-.8L9.900 7.900z" fill="currentColor" stroke="none"/>`],
    telegram: ['#229ed9', '<path d="M20.500 4.500L3.500 11.200l5 1.800m12-8.500l-2.700 14.500-6.300-4.700m9-9.800L8.500 13l.8 5.500 2.200-4.200"/>'],
    x: ['#000000', '<path d="M5 4.500l14 15M19 4.500L5 19.500"/>'],
    email: ['#46598f', '<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>'],
    copy: ['#46598f', '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>']
  };
  const style = document.createElement('style');
  style.textContent = `
    .share-menu { position: absolute; z-index: 10002; box-sizing: border-box; width: 268px; max-width: calc(100vw - 16px); padding: 12px; border-radius: 16px; background: #071530; border: 1px solid rgba(234, 199, 107, 0.55); box-shadow: 0 14px 34px rgba(0, 6, 24, 0.6); color: #eef3ff; font-family: Inter, "Segoe UI", Arial, sans-serif; text-align: left; }
    .share-menu .sm-title { margin: 0 4px 6px; font-size: 0.85rem; color: #aab8d8; }
    .share-menu .sm-item { display: flex; align-items: center; gap: 12px; box-sizing: border-box; width: 100%; min-height: 42px; margin: 0; padding: 4px; border: 0; border-radius: 10px; background: none; box-shadow: none; color: #eef3ff; font: inherit; font-size: 0.97rem; text-align: left; text-decoration: none; cursor: pointer; }
    .share-menu .sm-item:hover, .share-menu .sm-item:focus-visible { background: rgba(90, 120, 190, 0.28); outline: none; }
    .share-menu .sm-icon { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; color: #fff; }
    .share-menu .sm-icon svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }`;
  document.head.appendChild(style);

  let menu = null, opener = null;
  function close(focus) {
    if (!menu) return;
    menu.remove();
    menu = null;
    if (opener) { opener.setAttribute('aria-expanded', 'false'); if (focus) opener.focus(); }
  }
  // `text` without the address; the networks that take one field get both
  function open(anchor, { title, text, url }) {
    if (menu) { const same = opener === anchor; close(); if (same) return; }
    const [head, email, copy, copied] = T[document.documentElement.lang] || T.en;
    const e = encodeURIComponent;
    const words = text || title;
    const items = [
      ['facebook', 'Facebook', `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`],
      ['viber', 'Viber', `viber://forward?text=${e(`${words}\n${url}`)}`],
      ['whatsapp', 'WhatsApp', `https://wa.me/?text=${e(`${words}\n${url}`)}`],
      ['telegram', 'Telegram', `https://t.me/share/url?url=${e(url)}&text=${e(words)}`],
      ['x', 'X', `https://twitter.com/intent/tweet?text=${e(title)}&url=${e(url)}`],
      ['email', email, `mailto:?subject=${e(title)}&body=${e(`${words}\n${url}`)}`],
      ['copy', copy]
    ];
    opener = anchor;
    menu = document.createElement('div');
    menu.className = 'share-menu';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', head);
    const label = document.createElement('p');
    label.className = 'sm-title';
    label.textContent = `${head}:`;
    menu.appendChild(label);
    items.forEach(([key, name, href]) => {
      const item = document.createElement(href ? 'a' : 'button');
      item.className = 'sm-item';
      item.dataset.share = key;
      const [color, body] = ICONS[key];
      item.innerHTML = `<span class="sm-icon" style="background:${color}"><svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg></span><span class="sm-name"></span>`;
      const words = item.querySelector('.sm-name');
      words.textContent = name;
      if (href) {
        item.href = href;
        if (/^https/.test(href)) { item.target = '_blank'; item.rel = 'noopener'; }
        item.addEventListener('click', () => setTimeout(close, 0));
      } else {
        item.type = 'button';
        item.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(url);
            words.textContent = `✓ ${copied}`;
            const mine = menu;
            setTimeout(() => { if (menu === mine) close(true); }, 1400);
          } catch (err) { window.prompt('', url); }
        });
      }
      menu.appendChild(item);
    });
    document.body.appendChild(menu);
    // under the button, above it when there is no room, never outside the screen
    const at = anchor.getBoundingClientRect(), box = menu.getBoundingClientRect(), wide = document.documentElement.clientWidth;
    const left = Math.max(8, Math.min(at.left + at.width / 2 - box.width / 2, wide - box.width - 8));
    const below = at.bottom + 8 + box.height <= window.innerHeight || at.top - box.height - 8 < 70;
    const origin = document.body.getBoundingClientRect(), positioned = getComputedStyle(document.body).position !== 'static';
    menu.style.left = `${left - (positioned ? origin.left : -window.scrollX)}px`;
    menu.style.top = `${(below ? at.bottom + 8 : at.top - box.height - 8) - (positioned ? origin.top : -window.scrollY)}px`;
    anchor.setAttribute('aria-expanded', 'true');
    menu.querySelector('.sm-item').focus({ preventScroll: true });
  }
  document.addEventListener('pointerdown', event => { if (menu && !menu.contains(event.target) && !(opener && opener.contains(event.target))) close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu) close(true); });
  window.ShareMenu = { open, close };
})();
