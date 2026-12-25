// /nebeto/zatamnenie/: the chosen city fills the small table (its numbers are in the value of the option)
(function () {
  const select = document.getElementById('eclipseCity');
  const cells = document.querySelectorAll('#eclipseFacts td');
  if (!select || !cells.length) return;
  const show = () => select.value.split('|').forEach((text, i) => { cells[i].textContent = text; });
  select.addEventListener('change', show);
  show(); // the browser may keep the last choice after "back"
})();
