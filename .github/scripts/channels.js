// The channels of our own audience: the block "Получавай известие за магнитна буря и пълнолуние" with buttons to the Telegram and
// Viber channels (Dec 2026, owner). The owner fills the addresses in CHANNELS below; a channel without an address has no
// button, and with no address at all the block is not written (nothing is shown until a channel exists). Bulgarian pages only
// (the channels write in Bulgarian): /magnitni-buri/, /luna/ and the home page. No Web Push: the site is static and has no
// server to send it. The click is sent to Google Analytics as "channel_click" (parameter channel) by cookie-consent.js,
// only when the visitor has accepted the cookies.
// What the channels send (CLAUDE.md, tools/social/wp_social/channels.py): magnetic storms of Kp 5 and more, the phases of the
// Moon, the approved orange and red codes of NIMH, the morning forecast and the evening picture.
const CHANNELS = {
  telegram: 'https://t.me/weatherpulse_bg',
  viber: ''       // empty until the posts arrive there (since 25 Dec 2026 or earlier each fails with "webhookNotSet"); e.g. 'https://invite.viber.com/?g2=<code>' or 'viber://pa?chatURI=<uri>'
};
const NAME = { telegram: 'Telegram', viber: 'Viber' };
const LABEL = { telegram: 'Канал в Telegram →', viber: 'Канал във Viber →' };

for (const [name, url] of Object.entries(CHANNELS)) {
  if (url && !/^(https:\/\/|viber:\/\/)/.test(url)) throw new Error(`channels.js: the address of ${name} must start with https:// or viber://`);
}

// cls: the classes of the section on that page (the cards of the page); the markers let the build scripts rewrite the block
const MARKS = /[ \t]*<!-- channels:start -->[\s\S]*?<!-- channels:end -->/;
function block(cls, indent = '    ') {
  const buttons = Object.entries(CHANNELS).filter(([, url]) => url)
    .map(([name, url]) => `<a class="btn" href="${url}" target="_blank" rel="noopener" data-channel="${name}">${LABEL[name]}</a>`);
  const names = Object.keys(CHANNELS).filter((name) => CHANNELS[name]).map((name) => NAME[name]).join(' и ');
  const inner = buttons.length ? `
${indent}<section class="${cls} channels-block" id="channels">
${indent}  <h2>Получавай известие за магнитна буря и пълнолуние</h2>
${indent}  <p>Безплатно, в ${names}: магнитна буря (Kp 5 и повече), фазите на Луната, оранжевите и червените кодове на НИМХ и прогнозата всяка сутрин.</p>
${indent}  <p class="city-actions">${buttons.join(' ')}</p>
${indent}</section>
${indent}` : '';
  return `<!-- channels:start -->${inner}<!-- channels:end -->`;
}
module.exports = { CHANNELS, block, MARKS };
