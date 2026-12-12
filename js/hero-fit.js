// The picture behind the title (css/hero.css) of the pages with a fixed picture (html[data-sky="tile"]):
// it covers the breadcrumbs, the title and "Сподели" and ends above the first text, like js/city-forecast.js
(function () {
  const root = document.documentElement;
  const main = document.getElementById('main-content');
  if (!main || !root.classList.contains('hero')) return;
  const fit = () => {
    const stop = [...main.children].find(n => !n.hidden && n.offsetHeight && n.matches('.storm-intro, .city-actions, section, .city-grid, .info-card'));
    if (stop) root.style.setProperty('--hero-h', `${Math.max(80, stop.offsetTop - 12)}px`);
  };
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(main);
  else window.addEventListener('resize', fit, { passive: true });
})();
