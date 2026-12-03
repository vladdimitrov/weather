// /vremeto/kachestvo-na-vazduha/: refreshes the line of the day, the table and the time of the data
// with the live Open-Meteo answer (js/air-core.js). The page already holds the values written in the
// morning (build-air.js); on an error it stays as it is.
(function () {
  if (typeof Air === 'undefined') return;
  const table = document.getElementById('airTable');
  if (!table) return;
  let cities;
  try { cities = JSON.parse(table.dataset.cities); } catch (e) { return; }
  const summary = document.getElementById('airSummary');
  const time = document.getElementById('airTime');
  fetch(Air.url(cities))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(answer => {
      const rows = Air.rows(cities, answer);
      if (rows.length < cities.length / 2) throw new Error('partial');
      table.tBodies[0].innerHTML = Air.body(rows);
      if (summary) summary.innerHTML = Air.summary(rows);
      if (time) time.textContent = `Прогноза: CAMS (Copernicus) чрез Open-Meteo за ${Air.timeWords(rows.map(r => r.time).sort().pop())}, обновена при отваряне на страницата.`;
    })
    .catch(() => {
      // nothing written yet (first day): say so instead of a pulse line that never ends
      if (summary && summary.querySelector('.storm-loading')) summary.textContent = 'Данните не могат да се заредят в момента. Опитайте отново по-късно.';
    });
})();
