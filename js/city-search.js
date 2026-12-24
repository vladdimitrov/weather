// City search with suggestions, shared by the Weather, Maps and Holidays pages.
// CitySearch.search() looks places up with the Open-Meteo geocoding API;
// CitySearch.attach() adds the suggestion list to a text field and calls
// onSelect(place) when the visitor picks a place.
(function () {
  const API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
  const DEBOUNCE_MS = 250;
  const MIN_LENGTH = 2;
  const cache = new Map();

  const noResultsText = {
    en: 'No places found',
    bg: 'Няма намерени места',
    de: 'Keine Orte gefunden',
    it: 'Nessuna località trovata',
    es: 'No se encontraron lugares',
    fr: 'Aucun lieu trouvé',
    ro: 'Nu au fost găsite locuri',
    nl: 'Geen plaatsen gevonden'
  };

  const transliterationTable = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sht', 'ъ': 'a', 'ь': 'y', 'ю': 'yu', 'я': 'ya'
  };

  function transliterate(text) {
    return [...text.toLowerCase()].map(char => transliterationTable[char] || char).join('');
  }

  function currentLanguage() {
    return document.documentElement.lang || 'en';
  }

  async function fetchPlaces(name, language, count, signal) {
    const url = `${API_URL}?name=${encodeURIComponent(name)}&count=${count}&language=${language}&format=json`;
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    return data.results || [];
  }

  // ---- The Bulgarian places with a page on this site (/js/site-places.json, built by
  // .github/scripts/build-site-places.js): the geocoder misses many mountain places ----
  let sitePlacesData = null;
  function loadSitePlaces() {
    if (!sitePlacesData) {
      sitePlacesData = fetch('/js/site-places.json')
        .then(response => (response.ok ? response.json() : []))
        .catch(() => { sitePlacesData = null; return []; });
    }
    return sitePlacesData;
  }

  const wordsOf = text => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

  // Every typed word starts a word of the name: "рилски ез" finds "Рилските езера".
  // exact: the whole name was typed.
  function matchSitePlaces(all, query, language) {
    const typed = wordsOf(query);
    if (!typed.length) return [];
    return all.filter(place => !place.kind).map(place => {
      const names = [...Object.values(place.names), ...(place.also || [])].map(wordsOf);
      const found = names.some(words => typed.every(word => words.some(other => other.startsWith(word))));
      return found && {
        name: place.names[language] || place.names.en,
        latitude: place.latitude,
        longitude: place.longitude,
        exact: names.some(words => words.join(' ') === typed.join(' '))
      };
    }).filter(Boolean).sort((a, b) => b.exact - a.exact);
  }

  // Our places and the geocoder's: the same place (same name within 6 km) once. Ours first on the Bulgarian
  // pages, for a Cyrillic query or when the whole name was typed; elsewhere after the others ("Bu" is Budapest before Burgas)
  function mergeSitePlaces(own, found, ownFirst) {
    const same = (a, b) => distanceKm(a.latitude, a.longitude, b.latitude, b.longitude) < 6 &&
      transliterate(a.name) === transliterate(b.name);
    const entry = place => {
      const twin = found.find(other => same(place, other));
      return twin ? Object.assign(twin, { own: true }) : {
        own: true, name: place.name, country: countryName('BG'), countryCode: 'BG', region: '',
        latitude: place.latitude, longitude: place.longitude
      };
    };
    const first = own.filter(place => ownFirst || place.exact).map(entry);
    const last = own.filter(place => !(ownFirst || place.exact)).map(entry);
    return [...new Set([...first, ...found, ...last])];
  }

  // ---- Peaks and huts (in the same file, .github/scripts/bg-outdoor.js): no pages, only the forecast ----
  // The words for the kind are not part of the name: "вр. Ботев", "връх Ботев" and "Ботев" are one search
  const KIND_WORDS = {
    'връх': 'peak', 'вр': 'peak', peak: 'peak', vrah: 'peak', mount: 'peak', mt: 'peak',
    'хижа': 'hut', 'х': 'hut', hut: 'hut', hizha: 'hut', 'заслон': 'shelter', shelter: 'shelter'
  };
  const bare = words => words.filter(word => !Object.hasOwn(KIND_WORDS, word));

  // tier 0: the whole name; 1: the beginning of it; 2: only the mountain ("връх Пирин": the peaks of Pirin)
  function matchOutdoor(all, query, language) {
    const words = wordsOf(query), typed = bare(words);
    const kind = words.map(word => (Object.hasOwn(KIND_WORDS, word) ? KIND_WORDS[word] : null)).find(Boolean);
    if (typed.join('').length < 2) return [];
    const starts = (list, word) => list.some(other => other.startsWith(word));
    return all.filter(place => place.kind && (!kind || place.kind === kind)).map(place => {
      const names = [...Object.values(place.names), ...(place.also || [])].map(name => bare(wordsOf(name)));
      const area = Object.values(place.area).map(wordsOf);
      const tier = names.some(list => list.join(' ') === typed.join(' ')) ? 0
        : names.some(list => typed.every(word => starts(list, word))) ? 1
        : area.some(list => typed.join('').length > 3 && typed.every(word => starts(list, word))) ? 2 : -1;
      const pick = texts => texts[language] || texts.en;
      return {
        tier, kind, typed: typed.join(' '), bareName: names[0].join(' '),
        place: {
          name: pick(place.names), country: countryName('BG'), countryCode: 'BG',
          region: pick(place.area) + (place.height ? `, ${place.height} ${language === 'bg' ? 'м' : 'm'}` : ''),
          latitude: place.latitude, longitude: place.longitude
        }
      };
    }).filter(item => item.tier >= 0).sort((a, b) => a.tier - b.tier);
  }

  // The places and the peaks and huts in one list. First what was named whole or with "връх" / "хижа"; a town of
  // the same name (a page of ours or 3000 people) stays before them: "Плевен", but not the village Вихрен, and so do all places when only the beginning was typed
  function mergeOutdoor(outdoor, places) {
    const nameOf = place => transliterate(bare(wordsOf(place.name)).join(' '));
    const near = (a, b) => distanceKm(a.latitude, a.longitude, b.latitude, b.longitude) < 6;
    // the geocoder's own point of the same peak (it has no page and no height)
    const rest = places.filter(place => place.own || !outdoor.some(item =>
      item.tier < 2 && nameOf(place) === transliterate(item.bareName) && near(place, item.place)));
    const namesake = item => rest.some(place => place.countryCode === 'BG' && (place.own || place.population >= 3000) &&
      nameOf(place) === transliterate(item.typed));
    const isFirst = item => item.tier < 2 && (item.kind || (item.tier === 0 && !namesake(item)));
    return [
      ...outdoor.filter(isFirst).map(item => item.place),
      ...rest,
      ...outdoor.filter(item => !isFirst(item)).map(item => item.place)
    ];
  }

  // Names come back in the site language where available. The API only
  // matches names in the requested language plus some common ones: Cyrillic
  // works only with "bg", and a Latin query on a non-English page can miss
  // places ("Veliko Tarnovo" in bg finds only the old town). So such queries
  // also ask in that other language, in parallel, and the results are merged.
  async function search(query, { count = 10, signal } = {}) {
    const name = query.trim();
    const language = currentLanguage();
    const key = `${language}|${count}|${name.toLowerCase()}`;
    if (cache.has(key)) return cache.get(key);

    const cyrillic = /[Ѐ-ӿ]/.test(name);
    const extraLanguage = cyrillic ? (language !== 'bg' ? 'bg' : null) : (language !== 'en' ? 'en' : null);
    const [sitePlaces, primary, extra] = await Promise.all([
      loadSitePlaces(),
      fetchPlaces(name, language, count, signal),
      extraLanguage ? fetchPlaces(name, extraLanguage, count, signal) : []
    ]);
    // Site-language names win for places found in both; biggest places first
    const byId = new Map();
    [...primary, ...extra].forEach(place => { if (!byId.has(place.id)) byId.set(place.id, place); });
    let results = [...byId.values()]
      .sort((a, b) => (b.population || 0) - (a.population || 0))
      .slice(0, count);

    const own = matchSitePlaces(sitePlaces, name, language);
    const outdoor = matchOutdoor(sitePlaces, name, language);
    if (results.length === 0 && cyrillic && own.length === 0 && outdoor.length === 0) {
      results = await fetchPlaces(transliterate(name), language, count, signal);
    }

    const found = results.map(place => ({
      name: place.name,
      country: place.country || '',
      countryCode: (place.country_code || '').toUpperCase(),
      region: place.admin1 && place.admin1 !== place.name ? place.admin1 : '',
      latitude: place.latitude,
      longitude: place.longitude,
      population: place.population || 0
    }));
    const places = mergeOutdoor(outdoor, mergeSitePlaces(own, found, language === 'bg' || cyrillic))
      .slice(0, count).map(({ own: ours, population, ...place }) => place);
    cache.set(key, places);
    return places;
  }

  function distanceKm(lat1, lon1, lat2, lon2) {
    const toRad = deg => deg * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function addStyles() {
    if (document.getElementById('city-search-styles')) return;
    const style = document.createElement('style');
    style.id = 'city-search-styles';
    style.textContent = `
      #citySuggestions,
      #homeCitySuggestions {
        font-family: 'Exo 2', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        max-height: 250px;
        overflow-y: auto;
        border-radius: 0 0 8px 8px;
        box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
        border: 1px solid rgba(255, 215, 0, 0.3);
        background-color: rgba(28, 46, 74, 0.97);
        z-index: 1100;
      }
      .city-suggestion {
        padding: 12px 15px;
        cursor: pointer;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        color: #ffffff;
        transition: background 0.2s ease;
      }
      .city-suggestion:hover,
      .city-suggestion.active {
        background-color: rgba(255, 215, 0, 0.2);
        color: #FFD700;
      }
      .city-suggestion .place-region {
        font-size: 0.85em;
        opacity: 0.75;
      }
      .city-suggestion .place-distance {
        color: #FFD700;
        font-size: 0.9em;
        margin-left: 5px;
      }
      .city-suggestion { position: relative; padding-right: 56px; }
      .city-suggestion .fav-star { position: absolute; top: 0; right: 0; bottom: 0; width: 48px; height: auto; }
      .fav-star {
        display: inline-flex;
        vertical-align: middle;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        min-width: 0;
        min-height: 0;
        margin: 0;
        padding: 0;
        border: 0;
        background: none;
        box-shadow: none;
        color: var(--gold, #FFD700);
        cursor: pointer;
      }
      .fav-star svg { box-sizing: border-box; width: 36px; height: 36px; padding: 6px; border: 1px solid currentColor; border-radius: 50%; background: rgba(234, 199, 107, 0.14); fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linejoin: round; }
      .fav-hint { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 12px; font-size: 0.88rem; color: var(--gold, #FFD700); border-bottom: 1px solid rgba(255, 255, 255, 0.1); }
      .fav-hint svg { flex: none; width: 16px; height: 16px; fill: currentColor; }
      .now-fav { order: 1; flex: 1 0 100%; width: 100%; margin-top: 6px; text-align: center; }
      .fav-star.fav-labelled { width: auto; min-height: 44px; gap: 8px; padding: 0 18px 0 14px; border: 1px solid currentColor; border-radius: 999px; background: rgba(234, 199, 107, 0.12); font: inherit; font-size: 0.98rem; font-weight: 500; }
      .fav-star.fav-labelled svg { width: 22px; height: 22px; padding: 0; border: 0; border-radius: 0; background: none; }
      .fav-star[aria-pressed="true"] svg { fill: currentColor; }
      .city-suggestion-empty {
        padding: 12px 15px;
        color: rgba(255, 255, 255, 0.7);
        font-style: italic;
      }
      @media (max-width: 768px) {
        #citySuggestions, #homeCitySuggestions { max-height: 200px; }
        .city-suggestion { padding: 14px 56px 14px 15px; font-size: 16px; }
      }
    `;
    document.head.appendChild(style);
  }

  // Options:
  //   onSelect(place)  called with { name, country, region, latitude, longitude }
  //   getOrigin()      optional, returns { latitude, longitude } to show and sort by distance
  //   destinations     false to hide the main places of the selected country
  function attach(input, list, { onSelect, getOrigin, destinations = true } = {}) {
    if (!input || !list) return;
    addStyles();
    input.setAttribute('autocomplete', 'off');
    list.setAttribute('role', 'listbox');

    let places = [];
    let activeIndex = -1;
    let debounceTimer = null;
    let controller = null;

    function hide() {
      list.style.display = 'none';
      list.innerHTML = '';
      places = [];
      activeIndex = -1;
    }

    function setActive(index) {
      const items = list.querySelectorAll('.city-suggestion');
      activeIndex = index;
      items.forEach((item, i) => item.classList.toggle('active', i === index));
      if (items[index]) items[index].scrollIntoView({ block: 'nearest' });
    }

    function pick(place) {
      input.value = place.name;
      hide();
      rememberPlace(place);
      setUrlPlace(place);
      renderRow();
      if (onSelect) onSelect(place);
      // the page has saved the new place by now
      setTimeout(() => refresh(), 0);
    }

    function select(index) {
      if (places[index]) pick(places[index]);
    }

    // Favorites (★), the main places of the selected country and recently picked
    // places: one row of one-tap buttons, favorites first, no repeats
    const placeRow = document.createElement('div');
    placeRow.className = 'recent-places destination-places';
    placeRow.hidden = true;
    // In the page forms (a grid of fields) the row spans the whole form, above
    // the buttons; elsewhere it goes under the field
    const formGroup = input.closest('.form-group');
    // ✕ inside the field: clears it and puts the cursor back
    if (formGroup) {
      const clear = document.createElement('button');
      clear.type = 'button';
      clear.className = 'city-clear';
      clear.textContent = '✕';
      clear.setAttribute('aria-label', 'Clear');
      clear.hidden = true;
      const place = () => {
        clear.hidden = !input.value;
        clear.style.top = (input.offsetTop + (input.offsetHeight - 24) / 2) + 'px';
      };
      clear.addEventListener('click', () => {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        place();
        input.focus();
      });
      input.addEventListener('input', place);
      input.addEventListener('change', place);
      window.addEventListener('resize', place);
      setTimeout(place, 300);
      setTimeout(place, 1500);
      formGroup.appendChild(clear);
    }
    const buttonRow = formGroup && formGroup.parentElement && formGroup.parentElement.querySelector(':scope > .buttons-container');
    if (buttonRow) {
      placeRow.classList.add('destination-row');
      buttonRow.insertAdjacentElement('beforebegin', placeRow);
    } else {
      input.insertAdjacentElement('afterend', placeRow);
    }

    function placeButton(place, favorite, removable) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = favorite ? 'recent-place favorite-place' : 'recent-place';
      button.textContent = favorite ? `★ ${place.name}` : place.name;
      button.title = place.country ? `${place.name}, ${place.country}` : place.name;
      button.addEventListener('click', () => pick(place));
      if (!removable) return button;
      const chip = document.createElement('span');
      chip.className = 'place-chip';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'place-remove';
      remove.textContent = '✕';
      const label = removeTexts[currentLanguage()] || removeTexts.en;
      remove.title = label;
      remove.setAttribute('aria-label', `${label}: ${place.name}`);
      remove.addEventListener('click', () => {
        if (favorite) toggleFavorite(place);
        else forgetRecent(place);
      });
      chip.append(button, remove);
      return chip;
    }

    let popular = [];
    let popularFor = null;

    function renderRow() {
      const current = `${input.value}`.trim();
      const favorites = favoritePlaces();
      const nodes = [];
      const shown = [];
      const sameName = (a, b) => `${a.name}`.trim().toLowerCase() === `${b.name}`.trim().toLowerCase() &&
        (a.countryCode || '').toUpperCase() === (b.countryCode || '').toUpperCase();
      const notShown = place => !shown.some(other => samePlace(other, place) || sameName(other, place));
      favorites.forEach(place => {
        if (!notShown(place)) return;
        shown.push(place);
        nodes.push(placeButton(place, true, true));
      });
      const popularNodes = [];
      popular.forEach(place => {
        if (!notShown(place)) return;
        shown.push(place);
        popularNodes.push(placeButton(place, false));
      });
      if (popularNodes.length) {
        const label = document.createElement('span');
        label.className = 'destination-title';
        const country = countryName(popularFor);
        // Bulgarian "във" before В/Ф: "във Франция"
        label.textContent = (destinationTexts[currentLanguage()] || destinationTexts.en)
          .replace('{in}', /^[ВФвф]/.test(country) ? 'във' : 'в')
          .replace('{country}', country);
        nodes.push(label, ...popularNodes);
      }
      // recently picked places, after a divider when there are other places
      const recentNodes = [];
      recentPlaces().filter(place => place.name !== current).forEach(place => {
        if (!notShown(place)) return;
        shown.push(place);
        recentNodes.push(placeButton(place, false, true));
      });
      if (recentNodes.length && nodes.length) {
        const divider = document.createElement('span');
        divider.className = 'places-divider';
        divider.setAttribute('aria-hidden', 'true');
        nodes.push(divider);
      }
      if (recentNodes.length) {
        const label = document.createElement('span');
        label.className = 'destination-title';
        label.textContent = recentTexts[currentLanguage()] || recentTexts.en;
        nodes.push(label, ...recentNodes);
      }
      placeRow.replaceChildren(...nodes);
      placeRow.hidden = nodes.length === 0;
    }

    // Popular places follow the country of the selected place
    async function refresh(force) {
      const countryCode = (startPlace().countryCode || '').toUpperCase();
      if (force || countryCode !== popularFor) {
        popularFor = countryCode;
        popular = destinations && countryCode ? await popularPlaces(countryCode) : [];
      }
      renderRow();
    }

    document.addEventListener('favoriteschange', renderRow);
    document.addEventListener('recentplaceschange', renderRow);
    window.addEventListener('storage', event => {
      if (event.key === FAVORITES_KEY || event.key === RECENT_KEY) renderRow();
    });
    // After the page has filled in its start place
    setTimeout(() => refresh(), 600);
    // The place also changes through the location button and the map
    setInterval(() => {
      if ((startPlace().countryCode || '').toUpperCase() !== popularFor) refresh(true);
    }, 1500);
    document.addEventListener('change', event => {
      if (event.target && event.target.id === 'language') refresh(true);
    });

    function render(found) {
      const origin = getOrigin ? getOrigin() : null;
      const hasOrigin = origin && isFinite(origin.latitude) && isFinite(origin.longitude);
      // Keep the API order (best match and biggest places first); sorting by
      // distance put neighbourhoods ahead of the city itself
      places = found.map(place => ({
        ...place,
        distance: hasOrigin ? distanceKm(origin.latitude, origin.longitude, place.latitude, place.longitude) : null
      }));

      list.innerHTML = '';
      activeIndex = -1;
      if (places.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'city-suggestion-empty';
        empty.textContent = noResultsText[currentLanguage()] || noResultsText.en;
        list.appendChild(empty);
      }
      // what the stars are for: until the visitor has marked a first place
      if (places.length && !favoritePlaces().length) {
        const hint = document.createElement('div');
        hint.className = 'fav-hint';
        hint.innerHTML = STAR;
        hint.appendChild(document.createTextNode(favoriteHints[currentLanguage()] || favoriteHints.en));
        list.appendChild(hint);
      }
      places.forEach((place, index) => {
        const item = document.createElement('div');
        item.className = 'suggestion city-suggestion';
        item.setAttribute('role', 'option');
        item.dataset.index = index;

        const name = document.createElement('span');
        name.textContent = place.country ? `${place.name}, ${place.country}` : place.name;
        item.appendChild(name);

        if (place.region) {
          const region = document.createElement('span');
          region.className = 'place-region';
          region.textContent = ` (${place.region})`;
          item.appendChild(region);
        }
        if (place.distance !== null) {
          const distance = document.createElement('span');
          distance.className = 'place-distance';
          distance.textContent = `${place.distance.toFixed(1)} km`;
          item.appendChild(distance);
        }
        item.appendChild(favoriteStar(() => place));
        list.appendChild(item);
      });
      list.style.display = 'block';
    }

    async function runSearch(query) {
      if (controller) controller.abort();
      controller = new AbortController();
      const ownController = controller;
      try {
        const found = await search(query, { signal: ownController.signal });
        // Ignore answers to older queries
        if (ownController !== controller || input.value.trim() !== query) return;
        render(found);
      } catch (err) {
        if (err.name === 'AbortError') return;
        const errorMessage = pickText({ en: "Error searching for city:", bg: "Грешка при търсене на град:", de: "Fehler bei der Stadtsuche:", it: "Errore nella ricerca della città:", es: "Error al buscar la ciudad:", fr: "Erreur lors de la recherche de la ville :", ro: "Eroare la căutarea orașului:", nl: "Fout bij het zoeken naar de stad:" });
        console.error(errorMessage, err);
      }
    }

    input.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      const query = input.value.trim();
      if (query.length < MIN_LENGTH) {
        if (controller) controller.abort();
        hide();
        return;
      }
      debounceTimer = setTimeout(() => runSearch(query), DEBOUNCE_MS);
    });

    input.addEventListener('keydown', event => {
      if (list.style.display !== 'block' || places.length === 0) {
        if (event.key === 'Escape') hide();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActive(Math.min(places.length - 1, activeIndex + 1));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActive(Math.max(0, activeIndex - 1));
      } else if (event.key === 'Enter') {
        event.preventDefault();
        select(activeIndex >= 0 ? activeIndex : 0);
      } else if (event.key === 'Escape') {
        hide();
      }
    });

    // mousedown instead of click, so the field doesn't lose focus first
    list.addEventListener('mousedown', event => {
      const item = event.target.closest('.city-suggestion');
      if (!item) return;
      event.preventDefault();
      if (event.target.closest('.fav-star')) return;   // the star keeps the list open
      select(Number(item.dataset.index));
    });

    input.addEventListener('blur', () => setTimeout(hide, 150));
  }

  // True when the latitude/longitude fields still hold this place's
  // coordinates, so pages can reuse its name and country instead of asking
  // a reverse-geocoding service again
  function isAt(place, latitude, longitude) {
    return !!place &&
      Math.abs(place.latitude - parseFloat(latitude)) < 1e-6 &&
      Math.abs(place.longitude - parseFloat(longitude)) < 1e-6;
  }

  // ---- Main destinations per country (/js/destinations.json, built by
  // .github/scripts/build-destinations.js) ----
  let destinationsData = null;
  function loadDestinations() {
    if (!destinationsData) {
      destinationsData = fetch('/js/destinations.json?v=2')
        .then(response => (response.ok ? response.json() : {}))
        .catch(() => ({}));
    }
    return destinationsData;
  }

  const destinationTexts = {
    en: 'Popular in {country}:',
    bg: 'Популярни места {in} {country}:',
    de: 'Beliebt in {country}:',
    it: 'Popolari in {country}:',
    es: 'Populares en {country}:',
    fr: 'Populaires – {country} :',
    ro: 'Populare în {country}:',
    nl: 'Populair in {country}:'
  };

  const recentTexts = {
    en: 'Recently picked:',
    bg: 'Последно избрани:',
    de: 'Zuletzt gewählt:',
    it: 'Scelti di recente:',
    es: 'Elegidos recientemente:',
    fr: 'Choisis récemment :',
    ro: 'Alese recent:',
    nl: 'Recent gekozen:'
  };

  const removeTexts = {
    en: 'Remove',
    bg: 'Премахни',
    de: 'Entfernen',
    it: 'Rimuovi',
    es: 'Quitar',
    fr: 'Retirer',
    ro: 'Șterge',
    nl: 'Verwijderen'
  };

  function countryName(code) {
    try {
      return new Intl.DisplayNames([currentLanguage()], { type: 'region' }).of(code);
    } catch (e) {
      return code;
    }
  }

  // The main places of a country, as places in the site language ([] when unknown)
  async function popularPlaces(countryCode) {
    const all = await loadDestinations();
    return (all[countryCode] || []).map(place => ({
      name: place.name[currentLanguage()] || place.name.en,
      country: countryName(countryCode),
      countryCode,
      latitude: place.latitude,
      longitude: place.longitude
    }));
  }

  // ---- Form choices kept between visits: fields with data-remember="key" ----
  function allowedValue(field, value) {
    if (field.tagName === 'SELECT') return [...field.options].some(option => option.value === value);
    if (field.type === 'number') {
      const number = Number(value);
      return value !== '' && isFinite(number) &&
        (field.min === '' || number >= Number(field.min)) &&
        (field.max === '' || number <= Number(field.max));
    }
    return true;
  }

  function rememberFields() {
    document.querySelectorAll('[data-remember]').forEach(field => {
      const key = 'field:' + field.dataset.remember;
      try {
        const saved = localStorage.getItem(key);
        if (saved !== null && allowedValue(field, saved)) field.value = saved;
      } catch (e) { /* storage blocked */ }
      const save = () => {
        if (!allowedValue(field, field.value)) return;
        try { localStorage.setItem(key, field.value); } catch (e) { /* storage blocked */ }
      };
      field.addEventListener('change', save);
      field.addEventListener('input', save);
    });
  }

  // The selected place, read back by startPlace() on every page
  function saveLastPlace(place) {
    if (!place || !isFinite(place.latitude) || !isFinite(place.longitude)) return;
    try {
      localStorage.setItem('lastLocation', JSON.stringify({
        city: place.name || '',
        latitude: place.latitude,
        longitude: place.longitude,
        country: place.country || '',
        countryCode: (place.countryCode || '').toUpperCase()
      }));
    } catch (e) { /* storage blocked */ }
  }

  // ---- Recently picked places (shared by all pages through localStorage) ----
  const RECENT_KEY = 'recentPlaces';
  const RECENT_MAX = 5;

  function recentPlaces() {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_KEY));
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function rememberPlace(place) {
    const same = other => Math.abs(other.latitude - place.latitude) < 0.01 && Math.abs(other.longitude - place.longitude) < 0.01;
    const entry = {
      name: place.name,
      country: place.country || '',
      countryCode: place.countryCode || '',
      latitude: place.latitude,
      longitude: place.longitude
    };
    const list = [entry, ...recentPlaces().filter(other => !same(other))].slice(0, RECENT_MAX);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
  }

  // Removes a place from the recently picked list
  function forgetRecent(place) {
    const list = recentPlaces().filter(other =>
      !(Math.abs(other.latitude - place.latitude) < 0.01 && Math.abs(other.longitude - place.longitude) < 0.01));
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
    document.dispatchEvent(new CustomEvent('recentplaceschange'));
  }

  // ---- Favorite places, shared by all pages ----
  // Same storage as the Maps favorites panel (maps/js/favorites-manager.js),
  // so both show one list. Changes are announced with a "favoriteschange"
  // event on document.
  const FAVORITES_KEY = 'weatherMapsFavorites';
  const FAVORITES_MAX = 10;

  const samePlace = (a, b) => Math.abs(a.latitude - b.latitude) < 0.01 && Math.abs(a.longitude - b.longitude) < 0.01;

  function favoritePlaces() {
    try {
      const list = JSON.parse(localStorage.getItem(FAVORITES_KEY));
      return Array.isArray(list) ? list.filter(place => isFinite(place.latitude) && isFinite(place.longitude)) : [];
    } catch (e) {
      return [];
    }
  }

  function saveFavorites(list) {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
    document.dispatchEvent(new CustomEvent('favoriteschange'));
  }

  function isFavorite(place) {
    return !!place && favoritePlaces().some(other => samePlace(other, place));
  }

  // Adds the place, or removes it when it is already a favorite.
  // Returns false when the list is full.
  function toggleFavorite(place) {
    const list = favoritePlaces();
    if (list.some(other => samePlace(other, place))) {
      saveFavorites(list.filter(other => !samePlace(other, place)));
      return true;
    }
    if (list.length >= FAVORITES_MAX) return false;
    const now = new Date().toISOString();
    list.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name: place.name || `${Number(place.latitude).toFixed(4)}, ${Number(place.longitude).toFixed(4)}`,
      country: place.country || '',
      countryCode: place.countryCode || '',
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
      dateAdded: now,
      lastUsed: now
    });
    saveFavorites(list);
    return true;
  }

  // The star that marks a place (every suggestion of the search, the "now" block of /weather/):
  // since the search line of 10 Dec 2026 the old "Add to favorites" link sits in the folded form
  // `labelled`: a button with the words "Add to favorites" / "Favorite" beside the star
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>';
  function favoriteStar(getPlace, labelled) {
    const star = document.createElement('button');
    star.type = 'button';
    star.className = labelled ? 'fav-star fav-labelled' : 'fav-star';
    star.innerHTML = STAR;
    const words = labelled && star.appendChild(document.createElement('span'));
    star.updateStar = () => {
      const place = getPlace();
      const active = isFavorite(place);
      const t = favoriteTexts[currentLanguage()] || favoriteTexts.en;
      const label = active ? t.remove : t.off.replace('☆ ', '');
      star.title = label;
      if (words) words.textContent = (active ? t.on : t.off).replace(/^[☆★] /, '');
      star.setAttribute('aria-label', place && place.name ? `${label}: ${place.name}` : label);
      star.setAttribute('aria-pressed', String(active));
    };
    star.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      const place = getPlace();
      if (place && !toggleFavorite(place)) window.alert((favoriteTexts[currentLanguage()] || favoriteTexts.en).full);
    });
    star.updateStar();
    return star;
  }
  const updateStars = () => document.querySelectorAll('.fav-star').forEach(star => star.updateStar && star.updateStar());
  document.addEventListener('favoriteschange', updateStars);
  window.addEventListener('storage', event => { if (event.key === FAVORITES_KEY) updateStars(); });

  // ---- Links to a place: ?city=Пловдив, optionally with &lat=..&lon=.. ----
  // The page address follows the picked place, so it can be shared or bookmarked
  function setUrlPlace(place) {
    if (!place || !place.name) return;
    const url = new URL(location.href);
    url.search = '';
    url.searchParams.set('city', place.name);
    url.searchParams.set('lat', Number(place.latitude).toFixed(4));
    url.searchParams.set('lon', Number(place.longitude).toFixed(4));
    if (place.countryCode) url.searchParams.set('cc', place.countryCode);
    history.replaceState(history.state, '', url);
  }

  // The place given in the page address, or null
  async function placeFromUrl() {
    const params = new URLSearchParams(location.search);
    const name = (params.get('city') || '').trim();
    const latitude = parseFloat(params.get('lat'));
    const longitude = parseFloat(params.get('lon'));
    if (isFinite(latitude) && isFinite(longitude)) {
      return { name, country: '', countryCode: (params.get('cc') || '').toUpperCase(), latitude, longitude };
    }
    if (!name) return null;
    try {
      const [place] = await search(name, { count: 1 });
      return place || null;
    } catch (e) {
      return null;
    }
  }

  // Where a page opens: a place in the address first, then the last picked
  // place, then Sofia. The address is updated to match.
  async function openingPlace() {
    const fromUrl = await placeFromUrl();
    const place = fromUrl || startPlace();
    if (fromUrl && fromUrl.name) saveLastPlace(fromUrl);
    setUrlPlace(place);
    return place;
  }

  const defaultNames = {
    en: ['Sofia', 'Bulgaria'],
    bg: ['София', 'България'],
    de: ['Sofia', 'Bulgarien'],
    it: ['Sofia', 'Bulgaria'],
    es: ['Sofía', 'Bulgaria'],
    fr: ['Sofia', 'Bulgarie'],
    ro: ['Sofia', 'Bulgaria'],
    nl: ['Sofia', 'Bulgarije']
  };

  // The place a page opens with: the last one picked (saved in localStorage
  // as "lastLocation"), or Sofia on a first visit
  function startPlace() {
    try {
      const saved = JSON.parse(localStorage.getItem('lastLocation'));
      if (saved && saved.latitude && saved.longitude) {
        // Sofia saved while the site was in another language ("Sofia") is shown in the page's language
        const isDefault = Math.abs(saved.latitude - 42.6977) < 0.05 && Math.abs(saved.longitude - 23.3219) < 0.05 &&
          Object.values(defaultNames).some(names => names[0] === saved.city);
        return {
          name: isDefault ? (defaultNames[currentLanguage()] || defaultNames.en)[0] : saved.city || '',
          country: saved.country || '',
          countryCode: saved.countryCode || '',
          latitude: parseFloat(saved.latitude),
          longitude: parseFloat(saved.longitude)
        };
      }
    } catch (e) { /* storage blocked or invalid data */ }
    const [name, country] = defaultNames[currentLanguage()] || defaultNames.en;
    return { name, country, countryCode: 'BG', latitude: 42.6977, longitude: 23.3219 };
  }

  const favoriteHints = {
    en: 'Tap the star to save a place to favorites',
    bg: 'Натисни звездата за любимо място',
    de: 'Stern antippen, um einen Ort als Favorit zu speichern',
    it: 'Tocca la stella per salvare un luogo nei preferiti',
    es: 'Toca la estrella para guardar un lugar en favoritos',
    fr: 'Touchez l’étoile pour ajouter un lieu aux favoris',
    ro: 'Atinge steaua ca să salvezi un loc la favorite',
    nl: 'Tik op de ster om een plaats als favoriet te bewaren'
  };
  const favoriteTexts = {
    en: { off: '☆ Add to favorites', on: '★ Favorite', remove: 'Remove from favorites', full: 'You can keep up to 10 favorite places. Remove one first.', title: 'Favorite places' },
    bg: { off: '☆ Добави в любими', on: '★ Любимо', remove: 'Премахни от любими', full: 'Може да имате до 10 любими места. Първо премахнете едно.', title: 'Любими места' },
    de: { off: '☆ Zu Favoriten', on: '★ Favorit', remove: 'Aus Favoriten entfernen', full: 'Sie können bis zu 10 Lieblingsorte speichern. Entfernen Sie zuerst einen.', title: 'Lieblingsorte' },
    it: { off: '☆ Aggiungi ai preferiti', on: '★ Preferito', remove: 'Rimuovi dai preferiti', full: 'Puoi salvare fino a 10 località preferite. Rimuovine prima una.', title: 'Località preferite' },
    es: { off: '☆ Añadir a favoritos', on: '★ Favorito', remove: 'Quitar de favoritos', full: 'Puedes guardar hasta 10 lugares favoritos. Quita uno primero.', title: 'Lugares favoritos' },
    fr: { off: '☆ Ajouter aux favoris', on: '★ Favori', remove: 'Retirer des favoris', full: 'Vous pouvez garder jusqu’à 10 lieux favoris. Retirez-en un d’abord.', title: 'Lieux favoris' },
    ro: { off: '☆ Adaugă la favorite', on: '★ Favorit', remove: 'Elimină din favorite', full: 'Puteți păstra cel mult 10 locuri favorite. Eliminați mai întâi unul.', title: 'Locuri favorite' },
    nl: { off: '☆ Toevoegen aan favorieten', on: '★ Favoriet', remove: 'Verwijderen uit favorieten', full: 'U kunt maximaal 10 favoriete plaatsen bewaren. Verwijder er eerst een.', title: 'Favoriete plaatsen' }
  };

  const shareTexts = {
    en: ['🔗 Share', '✓ Link copied'],
    bg: ['🔗 Сподели', '✓ Линкът е копиран'],
    de: ['🔗 Teilen', '✓ Link kopiert'],
    it: ['🔗 Condividi', '✓ Link copiato'],
    es: ['🔗 Compartir', '✓ Enlace copiado'],
    fr: ['🔗 Partager', '✓ Lien copié'],
    ro: ['🔗 Distribuie', '✓ Link copiat'],
    nl: ['🔗 Delen', '✓ Link gekopieerd']
  };

  const coordinatesToggleText = {
    en: ['📐 Enter coordinates', '📐 Hide coordinates'],
    bg: ['📐 Въведи координати', '📐 Скрий координатите'],
    de: ['📐 Koordinaten eingeben', '📐 Koordinaten ausblenden'],
    it: ['📐 Inserisci coordinate', '📐 Nascondi coordinate'],
    es: ['📐 Introducir coordenadas', '📐 Ocultar coordenadas'],
    fr: ['📐 Saisir des coordonnées', '📐 Masquer les coordonnées'],
    ro: ['📐 Introdu coordonate', '📐 Ascunde coordonatele'],
    nl: ['📐 Coördinaten invoeren', '📐 Coördinaten verbergen']
  };

  // Most visitors search by city, so the latitude/longitude fields are hidden
  // behind a small link under the city field. They are still filled in (and
  // used) when a city is picked.
  function addCoordinatesToggle() {
    const latitude = document.getElementById('latitude');
    const cityGroup = document.querySelector('.form-group.city');
    const form = latitude && latitude.closest('.form-container');
    if (!form || !cityGroup || document.getElementById('coordinatesToggle')) return;

    const style = document.createElement('style');
    style.textContent = `
      .form-container.coords-hidden .form-group.latitude,
      .form-container.coords-hidden .form-group.longitude {
        display: none !important;
      }
      .coords-toggle {
        display: inline-block;
        margin-top: 6px;
        padding: 4px 0;
        border: none;
        background: none;
        color: #FFD700;
        font-family: inherit;
        font-size: 0.85em;
        text-decoration: underline dotted;
        cursor: pointer;
        opacity: 0.85;
      }
      .coords-toggle:hover { opacity: 1; }
      .coords-toggle + .coords-toggle { margin-left: 14px; }
      .coords-toggle[hidden] { display: none; }
    `;
    document.head.appendChild(style);

    // The links (coordinates, share, favorite) share one row. In the Weather
    // form (two columns: city and days) the row spans the form under both.
    const actions = document.createElement('div');
    actions.className = 'place-actions';
    const daysGroup = form.classList.contains('weather-form') && form.querySelector(':scope > .form-group.days');
    if (daysGroup) daysGroup.insertAdjacentElement('afterend', actions);
    else cityGroup.appendChild(actions);

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'coordinatesToggle';
    toggle.className = 'coords-toggle';
    actions.appendChild(toggle);
    form.classList.add('coords-hidden');

    function updateText() {
      const [showText, hideText] = coordinatesToggleText[currentLanguage()] || coordinatesToggleText.en;
      const hidden = form.classList.contains('coords-hidden');
      toggle.textContent = hidden ? showText : hideText;
      toggle.setAttribute('aria-expanded', String(!hidden));
    }
    updateText();

    toggle.addEventListener('click', () => {
      form.classList.toggle('coords-hidden');
      updateText();
    });

    // Share the page address (it follows the picked place, see setUrlPlace)
    const share = document.createElement('button');
    share.type = 'button';
    share.className = 'coords-toggle';
    actions.appendChild(share);
    const shareText = () => {
      share.textContent = (shareTexts[currentLanguage()] || shareTexts.en)[0];
    };
    shareText();
    share.addEventListener('click', async () => {
      const url = location.href;
      if (navigator.share) {
        try { await navigator.share({ title: document.title, url }); } catch (e) { /* cancelled */ }
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        share.textContent = (shareTexts[currentLanguage()] || shareTexts.en)[1];
        setTimeout(shareText, 2000);
      } catch (e) {
        window.prompt('', url);
      }
    });

    // Add / remove the current place (city field + coordinates) as a favorite
    const favorite = document.createElement('button');
    favorite.type = 'button';
    favorite.className = 'coords-toggle favorite-toggle';
    actions.appendChild(favorite);

    function currentPlace() {
      const lat = parseFloat(latitude.value);
      const lon = parseFloat(document.getElementById('longitude').value);
      if (!isFinite(lat) || !isFinite(lon)) return null;
      const params = new URLSearchParams(location.search);
      const sameAsUrl = Math.abs(parseFloat(params.get('lat')) - lat) < 0.001 && Math.abs(parseFloat(params.get('lon')) - lon) < 0.001;
      return {
        name: (document.getElementById('city').value || '').trim(),
        countryCode: sameAsUrl ? (params.get('cc') || '') : '',
        latitude: lat,
        longitude: lon
      };
    }

    let shownState = '';
    function favoriteText(force) {
      const place = currentPlace();
      const active = isFavorite(place);
      const state = `${currentLanguage()}|${active}|${place ? place.latitude + ',' + place.longitude : ''}`;
      if (state === shownState && !force) return;
      shownState = state;
      const t = favoriteTexts[currentLanguage()] || favoriteTexts.en;
      favorite.hidden = !place;
      favorite.textContent = active ? t.on : t.off;
      favorite.title = active ? t.remove : t.off.replace('☆ ', '');
      favorite.setAttribute('aria-pressed', String(active));
    }
    favoriteText(true);
    favorite.addEventListener('click', () => {
      const place = currentPlace();
      if (!place) return;
      if (!toggleFavorite(place)) {
        window.alert((favoriteTexts[currentLanguage()] || favoriteTexts.en).full);
      }
      favoriteText(true);
    });
    document.addEventListener('favoriteschange', () => favoriteText(true));
    // The place changes from several page scripts (search, map, buttons):
    // check it once a second instead of hooking each of them
    setInterval(favoriteText, 1000);

    const languageSelect = document.getElementById('language');
    if (languageSelect) {
      languageSelect.addEventListener('change', updateText);
      languageSelect.addEventListener('change', shareText);
      languageSelect.addEventListener('change', () => favoriteText(true));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addCoordinatesToggle);
    document.addEventListener('DOMContentLoaded', rememberFields);
  } else {
    addCoordinatesToggle();
    rememberFields();
  }

  window.CitySearch = { search, attach, isAt, startPlace, openingPlace, setUrlPlace, saveLastPlace, popularPlaces, countryName, favoritePlaces, favoriteStar, favoriteTitle: () => (favoriteTexts[currentLanguage()] || favoriteTexts.en).title };
})();
