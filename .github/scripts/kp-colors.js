// The colours of the Kp index in the storm tables (build-storms.js, build-storm-pages.js), by the NOAA G scale:
// quiet green, active yellow, G1 orange, G2 red, G3 dark red, G4–G5 purple; and a small bar 0–9 beside the number.
// Inline styles: the tables are in many pages and theme.css is cached by version.
const COLORS = [[9, '#7d3c98'], [8, '#8e44ad'], [7, '#c0392b'], [6, '#e74c3c'], [5, '#e67e22'], [4, '#f1c40f'], [0, '#2ecc71']];
const kpColor = kp => COLORS.find(([min]) => Math.round(kp) >= min)[1];
// "5.3" in its colour and a bar of its length
const kpCell = (kp, text) => {
  const c = kpColor(kp);
  const width = Math.max(4, Math.min(100, Math.round(kp / 9 * 100)));
  return `<b style="color:${c}">${text}</b><span aria-hidden="true" style="display:inline-block;width:56px;height:6px;margin-left:8px;border-radius:3px;background:rgba(255,255,255,0.15);vertical-align:middle"><span style="display:block;height:100%;width:${width}%;border-radius:3px;background:${c}"></span></span>`;
};
module.exports = { kpColor, kpCell };
