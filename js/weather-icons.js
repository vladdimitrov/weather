// Weather icons for the forecast tables: round medallions with a coloured
// background and a gold rim. Used by weather-fixed.js (daily),
// weather-hourly.js (hourly) and forecast-extras.js (warning badges).
window.WeatherIcons = (function () {
  // Glyphs on a 48x48 grid
  const GLYPHS = {
    sun: '<circle cx="24" cy="24" r="9" fill="#FFD54A"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11.5 11.5l3.5 3.5M33 33l3.5 3.5M36.5 11.5L33 15M15 33l-3.5 3.5" stroke="#F39C12" stroke-width="3" stroke-linecap="round"/>',
    cloudSun: '<circle cx="17" cy="16" r="7" fill="#FFD54A"/><path d="M17 5v2M7 16h2M9 8l1.4 1.4M25 8l-1.4 1.4" stroke="#F39C12" stroke-width="2.5" stroke-linecap="round"/><path d="M19 36h17a6 6 0 0 0 0-12 8 8 0 0 0-15-2A5 5 0 0 0 19 36z" fill="#EAF2F8" stroke="#AED6F1" stroke-width="1.5"/>',
    cloud: '<path d="M14 34h20a7 7 0 0 0 0-14 9 9 0 0 0-17.5 2.5A6 6 0 0 0 14 34z" fill="#EAF2F8" stroke="#AED6F1" stroke-width="1.5"/>',
    rain: '<path d="M14 28h20a6 6 0 0 0 0-12 8 8 0 0 0-15.4 2.2A5 5 0 0 0 14 28z" fill="#AEB6BF"/><path d="M18 33l-2 5M26 33l-2 5M34 33l-2 5" stroke="#3498DB" stroke-width="2.5" stroke-linecap="round"/>',
    drizzle: '<path d="M14 28h20a6 6 0 0 0 0-12 8 8 0 0 0-15.4 2.2A5 5 0 0 0 14 28z" fill="#AEB6BF"/><circle cx="18" cy="35" r="1.8" fill="#85C1E9"/><circle cx="26" cy="38" r="1.8" fill="#85C1E9"/><circle cx="34" cy="35" r="1.8" fill="#85C1E9"/>',
    snow: '<path d="M14 28h20a6 6 0 0 0 0-12 8 8 0 0 0-15.4 2.2A5 5 0 0 0 14 28z" fill="#AEB6BF"/><circle cx="18" cy="36" r="2.2" fill="#D6EAF8"/><circle cx="26" cy="39" r="2.2" fill="#D6EAF8"/><circle cx="34" cy="36" r="2.2" fill="#D6EAF8"/>',
    fog: '<path d="M8 19h32M6 25h36M10 31h28M8 37h32" stroke="#D5DBDB" stroke-width="3.5" stroke-linecap="round"/>',
    thunder: '<path d="M14 26h20a6 6 0 0 0 0-12 8 8 0 0 0-15.4 2.2A5 5 0 0 0 14 26z" fill="#7F8C8D"/><path d="M25 29l-5 8h5l-3 6 8-9h-5l3-5z" fill="#F4D03F"/>',
    frost: '<path d="M24 6v36M9.8 14l28.4 20M38.2 14L9.8 34" stroke="#2E86C1" stroke-width="3" stroke-linecap="round"/><path d="M20 9l4 3 4-3M20 39l4-3 4 3" stroke="#85C1E9" stroke-width="3" stroke-linecap="round" fill="none"/>',
    wind: '<path d="M6 18h22a5 5 0 1 0-5-5M6 26h30a5 5 0 1 1-5 5M6 34h14" stroke="#AEB6BF" stroke-width="3.2" stroke-linecap="round" fill="none"/>',
    heat: '<path d="M20 9a4 4 0 0 1 8 0v21a7 7 0 1 1-8 0z" fill="#EC7063"/><circle cx="24" cy="37" r="5" fill="#E74C3C"/>',
    sunrise: '<path d="M7 37h34" stroke="#FFF3C4" stroke-width="3" stroke-linecap="round"/><path d="M14 37a10 10 0 0 1 20 0z" fill="#FFD54A"/><path d="M9 30h3M36 30h3M13.5 24l2 2M34.5 24l-2 2" stroke="#FFD54A" stroke-width="2.4" stroke-linecap="round"/><path d="M24 17V7M19.5 11.5L24 7l4.5 4.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    sunset: '<path d="M7 37h34" stroke="#FFF3C4" stroke-width="3" stroke-linecap="round"/><path d="M14 37a10 10 0 0 1 20 0z" fill="#FF8A5C"/><path d="M9 30h3M36 30h3M13.5 24l2 2M34.5 24l-2 2" stroke="#FFB38A" stroke-width="2.4" stroke-linecap="round"/><path d="M24 7V17M19.5 12.5L24 17l4.5-4.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    moonNew: '<circle cx="6" cy="9" r="1.2" fill="#FFF8D0"/><circle cx="42" cy="7" r="1" fill="#FFF8D0"/><circle cx="43" cy="41" r="1.2" fill="#FFF8D0"/><path d="M5 40v4M3 42h4" stroke="#FFF8D0" stroke-width="1" stroke-linecap="round"/><circle cx="24" cy="24" r="18" fill="#1E2B52" stroke="#F7DC6F" stroke-width="1.2"/>',
    moonWaxCrescent: '<circle cx="6" cy="9" r="1.2" fill="#FFF8D0"/><circle cx="42" cy="7" r="1" fill="#FFF8D0"/><circle cx="43" cy="41" r="1.2" fill="#FFF8D0"/><path d="M5 40v4M3 42h4" stroke="#FFF8D0" stroke-width="1" stroke-linecap="round"/><circle cx="24" cy="24" r="18" fill="#1E2B52" stroke="#F7DC6F" stroke-width="1.2"/><path d="M24 6A18 18 0 0 1 24 42A9 18 0 0 0 24 6Z" fill="#FFF0A8"/><circle cx="19" cy="18" r="2.6" fill="#B8963A" opacity="0.45"/><circle cx="29" cy="27" r="3.2" fill="#B8963A" opacity="0.45"/><circle cx="21" cy="32" r="1.9" fill="#B8963A" opacity="0.45"/><circle cx="30" cy="17" r="1.6" fill="#B8963A" opacity="0.45"/>',
    moonFirstQ: '<circle cx="6" cy="9" r="1.2" fill="#FFF8D0"/><circle cx="42" cy="7" r="1" fill="#FFF8D0"/><circle cx="43" cy="41" r="1.2" fill="#FFF8D0"/><path d="M5 40v4M3 42h4" stroke="#FFF8D0" stroke-width="1" stroke-linecap="round"/><circle cx="24" cy="24" r="18" fill="#1E2B52" stroke="#F7DC6F" stroke-width="1.2"/><path d="M24 6A18 18 0 0 1 24 42Z" fill="#FFF0A8"/><circle cx="19" cy="18" r="2.6" fill="#B8963A" opacity="0.45"/><circle cx="29" cy="27" r="3.2" fill="#B8963A" opacity="0.45"/><circle cx="21" cy="32" r="1.9" fill="#B8963A" opacity="0.45"/><circle cx="30" cy="17" r="1.6" fill="#B8963A" opacity="0.45"/>',
    moonWaxGibbous: '<circle cx="6" cy="9" r="1.2" fill="#FFF8D0"/><circle cx="42" cy="7" r="1" fill="#FFF8D0"/><circle cx="43" cy="41" r="1.2" fill="#FFF8D0"/><path d="M5 40v4M3 42h4" stroke="#FFF8D0" stroke-width="1" stroke-linecap="round"/><circle cx="24" cy="24" r="18" fill="#1E2B52" stroke="#F7DC6F" stroke-width="1.2"/><path d="M24 6A18 18 0 0 1 24 42A9 18 0 0 1 24 6Z" fill="#FFF0A8"/><circle cx="19" cy="18" r="2.6" fill="#B8963A" opacity="0.45"/><circle cx="29" cy="27" r="3.2" fill="#B8963A" opacity="0.45"/><circle cx="21" cy="32" r="1.9" fill="#B8963A" opacity="0.45"/><circle cx="30" cy="17" r="1.6" fill="#B8963A" opacity="0.45"/>',
    moonFull: '<circle cx="6" cy="9" r="1.2" fill="#FFF8D0"/><circle cx="42" cy="7" r="1" fill="#FFF8D0"/><circle cx="43" cy="41" r="1.2" fill="#FFF8D0"/><path d="M5 40v4M3 42h4" stroke="#FFF8D0" stroke-width="1" stroke-linecap="round"/><circle cx="24" cy="24" r="18" fill="#1E2B52" stroke="#F7DC6F" stroke-width="1.2"/><circle cx="24" cy="24" r="18" fill="#FFF0A8"/><circle cx="19" cy="18" r="2.6" fill="#B8963A" opacity="0.45"/><circle cx="29" cy="27" r="3.2" fill="#B8963A" opacity="0.45"/><circle cx="21" cy="32" r="1.9" fill="#B8963A" opacity="0.45"/><circle cx="30" cy="17" r="1.6" fill="#B8963A" opacity="0.45"/>',
    moonWaneGibbous: '<circle cx="6" cy="9" r="1.2" fill="#FFF8D0"/><circle cx="42" cy="7" r="1" fill="#FFF8D0"/><circle cx="43" cy="41" r="1.2" fill="#FFF8D0"/><path d="M5 40v4M3 42h4" stroke="#FFF8D0" stroke-width="1" stroke-linecap="round"/><circle cx="24" cy="24" r="18" fill="#1E2B52" stroke="#F7DC6F" stroke-width="1.2"/><path d="M24 6A18 18 0 0 0 24 42A9 18 0 0 0 24 6Z" fill="#FFF0A8"/><circle cx="19" cy="18" r="2.6" fill="#B8963A" opacity="0.45"/><circle cx="29" cy="27" r="3.2" fill="#B8963A" opacity="0.45"/><circle cx="21" cy="32" r="1.9" fill="#B8963A" opacity="0.45"/><circle cx="30" cy="17" r="1.6" fill="#B8963A" opacity="0.45"/>',
    moonLastQ: '<circle cx="6" cy="9" r="1.2" fill="#FFF8D0"/><circle cx="42" cy="7" r="1" fill="#FFF8D0"/><circle cx="43" cy="41" r="1.2" fill="#FFF8D0"/><path d="M5 40v4M3 42h4" stroke="#FFF8D0" stroke-width="1" stroke-linecap="round"/><circle cx="24" cy="24" r="18" fill="#1E2B52" stroke="#F7DC6F" stroke-width="1.2"/><path d="M24 6A18 18 0 0 0 24 42Z" fill="#FFF0A8"/><circle cx="19" cy="18" r="2.6" fill="#B8963A" opacity="0.45"/><circle cx="29" cy="27" r="3.2" fill="#B8963A" opacity="0.45"/><circle cx="21" cy="32" r="1.9" fill="#B8963A" opacity="0.45"/><circle cx="30" cy="17" r="1.6" fill="#B8963A" opacity="0.45"/>',
    moonWaneCrescent: '<circle cx="6" cy="9" r="1.2" fill="#FFF8D0"/><circle cx="42" cy="7" r="1" fill="#FFF8D0"/><circle cx="43" cy="41" r="1.2" fill="#FFF8D0"/><path d="M5 40v4M3 42h4" stroke="#FFF8D0" stroke-width="1" stroke-linecap="round"/><circle cx="24" cy="24" r="18" fill="#1E2B52" stroke="#F7DC6F" stroke-width="1.2"/><path d="M24 6A18 18 0 0 0 24 42A9 18 0 0 1 24 6Z" fill="#FFF0A8"/><circle cx="19" cy="18" r="2.6" fill="#B8963A" opacity="0.45"/><circle cx="29" cy="27" r="3.2" fill="#B8963A" opacity="0.45"/><circle cx="21" cy="32" r="1.9" fill="#B8963A" opacity="0.45"/><circle cx="30" cy="17" r="1.6" fill="#B8963A" opacity="0.45"/>',
    meteor: '<circle cx="9" cy="12" r="1.1" fill="#FFF8D0"/><circle cx="40" cy="38" r="1.2" fill="#FFF8D0"/><circle cx="26" cy="41" r="0.9" fill="#FFF8D0"/><path d="M41 5L20 26" stroke="#FFD54A" stroke-width="5" stroke-linecap="round" opacity="0.28"/><path d="M41 5L20 26" stroke="#FFE9A0" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/><path d="M42 17L28 31" stroke="#FFF3C4" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/><path d="M30 5L21 14" stroke="#FFF3C4" stroke-width="1.6" stroke-linecap="round" opacity="0.5"/><circle cx="16" cy="31" r="7" fill="#FF9F43" opacity="0.5"/><circle cx="16" cy="31" r="4.6" fill="#FFE08A"/><circle cx="15" cy="30" r="2.4" fill="#FFFFFF"/>',
    eclipse: '<circle cx="24" cy="24" r="19" fill="none" stroke="#FFE9A0" stroke-width="1.2" opacity="0.5"/><path d="M8 37l4-3M40 37l-4-3M6 24h4M38 24h4M11 11l3.5 3.5M37 11l-3.5 3.5M24 4v4" stroke="#F7B731" stroke-width="2.4" stroke-linecap="round"/><circle cx="24" cy="24" r="13" fill="#FFD54A"/><circle cx="29.5" cy="20" r="12.2" fill="#161233"/><circle cx="29.5" cy="20" r="12.2" fill="none" stroke="#FFF3C4" stroke-width="0.8" opacity="0.45"/>',
    moonSuper: '<circle cx="6" cy="9" r="1.2" fill="#FFF8D0"/><circle cx="42" cy="7" r="1" fill="#FFF8D0"/><circle cx="43" cy="41" r="1.2" fill="#FFF8D0"/><circle cx="24" cy="24" r="22" fill="none" stroke="#FFE9A0" stroke-width="1.4" opacity="0.55"/><circle cx="24" cy="24" r="19" fill="#FFF0A8" stroke="#F7DC6F" stroke-width="1.2"/><circle cx="18" cy="17" r="2.8" fill="#B8963A" opacity="0.45"/><circle cx="29" cy="27" r="3.4" fill="#B8963A" opacity="0.45"/><circle cx="20" cy="32" r="2" fill="#B8963A" opacity="0.45"/><circle cx="31" cy="15" r="1.7" fill="#B8963A" opacity="0.45"/><path d="M38 4v6M35 7h6" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>',
    aurora: '<circle cx="8" cy="9" r="1" fill="#FFF8D0"/><circle cx="40" cy="7" r="1.2" fill="#FFF8D0"/><circle cx="25" cy="5" r="0.9" fill="#FFF8D0"/><path d="M5 40C7 28 5 18 11 7c4 10 3 21 5 33z" fill="#58D68D" opacity="0.8"/><path d="M15 40C17 28 16 15 23 5c5 10 4 22 6 35z" fill="#48C9B0" opacity="0.85"/><path d="M27 40C29 30 28 19 35 9c3 9 4 21 6 31z" fill="#A569BD" opacity="0.8"/><path d="M2 43l9-9 6 5 8-9 8 8 7-5 6 10z" fill="#08111f"/>',
    hourly: '<path d="M15 9h18M15 39h18" stroke="#F7DC6F" stroke-width="3" stroke-linecap="round"/><path d="M18 12h12C30 18 25 20 24 24C23 20 18 18 18 12Z" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/><path d="M24 24C25 28 30 30 30 36H18C18 30 23 28 24 24Z" fill="#F7DC6F"/><path d="M24 17.5V21" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>'
  };

  // Background of each medallion
  const BACKGROUNDS = {
    sun: 'radial-gradient(circle at 50% 35%, #ffe07a, #e67e22 45%, #1b3a5c 100%)',
    cloudSun: 'radial-gradient(circle at 40% 30%, #fff3c4, #5dade2 55%, #1b3a5c 100%)',
    cloud: 'radial-gradient(circle at 50% 30%, #d6eaf8, #5d7b99 60%, #1b2a4a 100%)',
    rain: 'radial-gradient(circle at 50% 30%, #85c1e9, #2e4a6b 60%, #0f1b30 100%)',
    drizzle: 'radial-gradient(circle at 50% 30%, #aed6f1, #34495e 60%, #0f1b30 100%)',
    snow: 'radial-gradient(circle at 50% 30%, #ffffff, #aed6f1 55%, #34495e 100%)',
    fog: 'radial-gradient(circle at 50% 30%, #e5e8e8, #7f8c8d 60%, #2c3e50 100%)',
    thunder: 'radial-gradient(circle at 50% 25%, #a569bd, #4a235a 55%, #0b0716 100%)',
    frost: 'radial-gradient(circle at 50% 30%, #d4f1f9, #48c9b0 40%, #0e3a4f 100%)',
    wind: 'radial-gradient(circle at 50% 30%, #d5dbdb, #5d6d7e 60%, #1c2833 100%)',
    heat: 'radial-gradient(circle at 50% 30%, #ffb07a, #c0392b 55%, #3b0d0d 100%)',
    moon: 'radial-gradient(circle at 40% 30%, #3a4f8c, #14204a 60%, #070d22 100%)',
    meteor: 'radial-gradient(circle at 65% 25%, #4a5fa8, #19275a 55%, #070d22 100%)',
    eclipse: 'radial-gradient(circle at 50% 30%, #ffcf70, #8a4a22 50%, #130b1c 100%)',
    aurora: 'radial-gradient(circle at 50% 85%, #27ae60, #0e4f5a 50%, #050c1c 100%)',
    sunrise: 'radial-gradient(circle at 50% 70%, #ffd27a, #e8745a 45%, #2b2d5c 100%)',
    sunset: 'radial-gradient(circle at 50% 70%, #ff9d6c, #b03a6b 50%, #1d1338 100%)',
    hourly: 'radial-gradient(circle at 40% 30%, #3a4a6b, #1b2a4a 65%, #0d1830 100%)'
  };

  function glyph(key) {
    const body = GLYPHS[key] || GLYPHS.cloud;
    return `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
  }

  // Thin line icons for the premium look (html.premium: home and /weather/, css/premium.css); the other
  // keys (Moon, sunrise ...) keep their medallion
  const SUN_RAYS = 'M24 7v4M24 37v4M7 24h4M37 24h4M12 12l2.8 2.8M33.2 33.2 36 36M12 36l2.8-2.8M33.2 14.8 36 12';
  const CLOUD = 'M15 33h18.5a7 7 0 0 0 .7-14 9.5 9.5 0 0 0-18.4 2.2A5.9 5.9 0 0 0 15 33z';
  const LOW_CLOUD = 'M15 28h18.5a6.5 6.5 0 0 0 .7-13 9 9 0 0 0-17.6 2A5.5 5.5 0 0 0 15 28z';
  const stroke = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width || 2.4}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const LINES = {
    sun: `<circle cx="24" cy="24" r="7.5" fill="none" stroke="#ffd54f" stroke-width="2.4"/>${stroke(SUN_RAYS, '#ffd54f')}`,
    cloudSun: `<circle cx="18" cy="17" r="6" fill="none" stroke="#ffd54f" stroke-width="2.2"/>${stroke('M18 5v2.5M6 17h2.5M9.5 8.5l1.8 1.8M26.5 8.5l-1.8 1.8', '#ffd54f', 2.2)}${stroke('M20 37h14a6 6 0 0 0 .5-12 8 8 0 0 0-15.4 1.8A5 5 0 0 0 20 37z', '#d5dbea')}`,
    cloud: stroke(CLOUD, '#d5dbea'),
    // night (the hourly strip of the home page): a crescent instead of the sun
    night: stroke('M27 10.5A14 14 0 1 0 37.5 31 11 11 0 0 1 27 10.5z', '#ffe08a'),
    cloudNight: `${stroke('M20 6.5A9 9 0 1 0 28.5 19 7 7 0 0 1 20 6.5z', '#ffe08a', 2.2)}${stroke('M20 37h14a6 6 0 0 0 .5-12 8 8 0 0 0-15.4 1.8A5 5 0 0 0 20 37z', '#d5dbea')}`,
    rain: stroke(LOW_CLOUD, '#d5dbea') + stroke('M18 33l-2 5M25 33l-2 5M32 33l-2 5', '#6fb7ff'),
    drizzle: stroke(LOW_CLOUD, '#d5dbea') + stroke('M18 34v.1M25 37v.1M32 34v.1', '#8fc4ff', 3.2),
    snow: stroke(LOW_CLOUD, '#d5dbea') + stroke('M18 34v.1M25 38v.1M32 34v.1M21.5 40v.1M28.5 40v.1', '#e6f0ff', 3.4),
    fog: stroke('M9 18h30M7 24h34M9 30h30M13 36h22', '#b9c3da'),
    thunder: stroke('M15 27h18.5a6.5 6.5 0 0 0 .7-13 9 9 0 0 0-17.6 2A5.5 5.5 0 0 0 15 27z', '#d5dbea') + stroke('M25 29l-5 7h5l-3 6', '#ffd54f'),
    frost: stroke('M24 8v32M10.1 16l27.8 16M37.9 16 10.1 32M20 11l4 3 4-3M20 37l4-3 4 3', '#8fd3ff', 2.2),
    wind: stroke('M7 18h20a5 5 0 1 0-5-5M7 26h28a5 5 0 1 1-5 5M7 34h13', '#b9c3da'),
    heat: stroke('M20.5 9a3.5 3.5 0 0 1 7 0v20.5a7 7 0 1 1-7 0z', '#ff8a6c') + stroke('M24 18v13', '#ff8a6c', 3)
  };

  // Coloured, glossy icons for the new home page (html.home2): gradients shared through one hidden <defs>
  const DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    '<radialGradient id="wxg-sun" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF3B0"/><stop offset=".55" stop-color="#FFC62E"/><stop offset="1" stop-color="#FF9419"/></radialGradient>' +
    '<linearGradient id="wxg-cloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#DCE8FA"/><stop offset="1" stop-color="#A9BEE2"/></linearGradient>' +
    '<linearGradient id="wxg-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D6EE"/><stop offset=".6" stop-color="#8FA3C9"/><stop offset="1" stop-color="#6D82AB"/></linearGradient>' +
    '<radialGradient id="wxg-moon" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#FFFBE6"/><stop offset=".6" stop-color="#FFE394"/><stop offset="1" stop-color="#E8B84E"/></radialGradient>' +
    '<linearGradient id="wxg-drop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9BDAFF"/><stop offset="1" stop-color="#2D86EA"/></linearGradient>' +
    '<linearGradient id="wxg-bolt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6A8"/><stop offset="1" stop-color="#FFB000"/></linearGradient>' +
    '</defs></svg>';
  const C_CLOUD = 'M14 37h20.5a7.500 7.500 0 0 0 .8-15 10 10 0 0 0-19.200 2.500A6.300 6.300 0 0 0 14 37z';
  const C_LOW = 'M14 30h20.500a7 7 0 0 0 .8-14 9.500 9.500 0 0 0-18.400 2.200A5.900 5.900 0 0 0 14 30z';
  const SUN_C = (cx, cy, r) => `<g stroke="#FFC62E" stroke-width="2.600" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a => { const t = a * Math.PI / 180, c = Math.cos(t), n = Math.sin(t); return `<path d="M${(cx + c * (r + 3)).toFixed(1)} ${(cy + n * (r + 3)).toFixed(1)}L${(cx + c * (r + 6)).toFixed(1)} ${(cy + n * (r + 6)).toFixed(1)}"/>`; }).join('')}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#wxg-sun)"/>`;
  const CLOUD_FILL = d => `<path d="${d}" fill="url(#wxg-cloud)" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>`;
  const DARK_FILL = d => `<path d="${d}" fill="url(#wxg-dark)" stroke="#E6EEFB" stroke-opacity=".6" stroke-width="1"/>`;
  const MOON_C = 'M26 5a15 15 0 1 0 15 21 12 12 0 0 1-15-21z';
  const DROP = (x, y) => `<path d="M${x} ${y}c2.500 3.500 3.500 5 3.500 6.800a3.500 3.500 0 0 1-7 0C${x - 3.500} ${y + 5} ${x - 2.500} ${y + 3.500} ${x} ${y}z" fill="url(#wxg-drop)"/>`;
  const COLOR = {
    sun: SUN_C(24, 24, 9),
    cloud: CLOUD_FILL(C_CLOUD),
    cloudSun: `${SUN_C(17, 16, 7)}${CLOUD_FILL('M17 40h19a6.500 6.500 0 0 0 .7-13 9 9 0 0 0-17.400 2.200A5.700 5.700 0 0 0 17 40z')}`,
    night: `<path d="${MOON_C}" fill="url(#wxg-moon)"/>`,
    cloudNight: `<path d="M20 4a11 11 0 1 0 11 15.500 9 9 0 0 1-11-15.500z" fill="url(#wxg-moon)"/>${CLOUD_FILL('M17 40h19a6.500 6.500 0 0 0 .7-13 9 9 0 0 0-17.400 2.200A5.700 5.700 0 0 0 17 40z')}`,
    rain: `${DARK_FILL(C_LOW)}${DROP(18, 33)}${DROP(26, 35)}${DROP(34, 33)}`,
    drizzle: `${DARK_FILL(C_LOW)}${DROP(19, 35)}${DROP(30, 36)}`,
    snow: `${DARK_FILL(C_LOW)}<g fill="#fff" stroke="#BFE3FF" stroke-width=".8"><circle cx="18" cy="36" r="2.400"/><circle cx="26" cy="40" r="2.400"/><circle cx="34" cy="36" r="2.400"/><circle cx="22" cy="43" r="1.800"/><circle cx="30" cy="44" r="1.800"/></g>`,
    thunder: `${DARK_FILL(C_LOW)}<path d="M26 29l-6 9h5l-3 8 10-11h-6l4-6z" fill="url(#wxg-bolt)" stroke="#FFE27A" stroke-width=".8" stroke-linejoin="round"/>`,
    fog: `${CLOUD_FILL('M14 28h20.500a6 6 0 0 0 .6-12 8 8 0 0 0-15.600 2A5 5 0 0 0 14 28z')}<g stroke="#C5D2EA" stroke-width="3" stroke-linecap="round"><path d="M9 33h30M13 39h22"/></g>`
  };
  const home2 = () => document.documentElement.classList.contains('home2');
  let defsAdded = false;
  const premium = () => document.documentElement.classList.contains('premium');

  // A medallion: size is 'lg' (table) or 'sm' (inside a warning badge)
  function medal(key, title, size) {
    const bg = BACKGROUNDS[key] || (key.startsWith('moon') ? BACKGROUNDS.moon : BACKGROUNDS.cloud);
    const cls = size === 'sm' ? 'wx-medal wx-medal-sm' : size === 'md' ? 'wx-medal wx-medal-md' : size === 'xl' ? 'wx-medal wx-medal-xl' : 'wx-medal';
    const titleAttr = title ? ` role="img" title="${title}" aria-label="${title}"` : '';
    if (home2() && COLOR[key]) {
      if (!defsAdded && document.body) { defsAdded = true; document.body.insertAdjacentHTML('afterbegin', DEFS); }
      return `<span class="${cls} wx-line wx-color"${titleAttr}><svg viewBox="0 0 48 48" aria-hidden="true">${COLOR[key]}</svg></span>`;
    }
    if (premium() && LINES[key]) return `<span class="${cls} wx-line"${titleAttr}><svg viewBox="0 0 48 48" aria-hidden="true">${LINES[key]}</svg></span>`;
    return `<span class="${cls}" style="--bg:${bg}"${titleAttr}>${glyph(key)}</span>`;
  }

  // The same medallion as a DOM element (for pages that build their content
  // with DOM methods). className is added to the medallion.
  function node(className, key, title, size) {
    const wrapper = document.createElement('span');
    wrapper.innerHTML = medal(key, title ? escapeText(title) : '', size);
    const element = wrapper.firstElementChild;
    if (className) element.classList.add(...className.split(' ').filter(Boolean));
    return element;
  }

  function escapeText(text) {
    return String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  // The sky from the sunshine, not from the cloud cover. Open-Meteo's cloud cover counts every layer, so
  // thin high cloud or scattered cumulus give 90-100 % while the sun is out (Sofia, 21 Nov 2026: 92 % and
  // a cloud icon in full sun). sunSeconds of sunshine in periodSeconds (an hour, 15 minutes, the daylight):
  // 'sun', 'cloudSun', or null when there is too little sun to say (then the cloud cover decides).
  // lowCloud (%): low cloud is thick, so above LOW_CLOUD_MAX the sunshine of the models is not believed
  // (Dragovishtitsa, 26 Dec 2026: sunny icons at 14 and 15 h under 80-90 % low cloud).
  const LOW_CLOUD_MAX = 70;
  function skyFromSun(sunSeconds, periodSeconds, lowCloud) {
    if (typeof sunSeconds !== 'number' || !(periodSeconds > 0)) return null;
    if (typeof lowCloud === 'number' && lowCloud > LOW_CLOUD_MAX) return null;
    const share = sunSeconds / periodSeconds;
    if (share >= 0.6) return 'sun';
    if (share >= 0.25) return 'cloudSun';
    return null;
  }

  // The one rule for the sky part of a day/hour icon (cards, hourly table) and of the text under it:
  // 'sun', 'cloudSun' or 'cloud' (null: nothing to say, e.g. dry and cloud cover 30 % is 'sun', rain with
  // little cloud has no sky icon). sky is the result of skyFromSun (or null).
  function skyKey(cloudcover, precipitation, sky) {
    if (sky) return sky === 'sun' && !(precipitation > 0) ? 'sun' : 'cloudSun';
    if (cloudcover > 70) return 'cloud';
    if (cloudcover > 30) return 'cloudSun';
    return precipitation > 0 ? null : 'sun';
  }

  return { medal, glyph, node, skyFromSun, skyKey };
})();
