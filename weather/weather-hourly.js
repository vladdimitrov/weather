function getDayName(dateString) {
  const language = document.getElementById("language").value;
  const date = new Date(dateString.substring(0, 10));
  const options = { weekday: 'long' };
  return date.toLocaleDateString(language, options);
}

function showHourlyForecast(date) {
  const hourlyTableBlock = document.getElementById("hourlyTableBlock");
  if (hourlyTableBlock) {
    hourlyTableBlock.style.display = "block";
    // Add smooth scrolling to the hourly table
    setTimeout(() => {
      hourlyTableBlock.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }
  
  // Update table title immediately if date is provided
  if (date) {
    const dayName = getDayName(date);
    const tableTitle = document.querySelector("#hourlyTableBlock h2");
    if (tableTitle) {
      tableTitle.textContent = `${_t("hourlyForecastFor")} ${dayName} ${date}`;
    }
  }
  
  // Check if hourly table headers are being affected
  const hourlyHeaders = document.querySelectorAll("#hourlyTable thead tr th");
  if (hourlyHeaders.length > 1) {
  }
  
  updateHourlyForecast(date);
}

function updateHourlyForecast(selectedDate) {
  // Ensure selectedDate is in the correct format (YYYY-MM-DD)
  if (selectedDate) {
    // If the date is not in YYYY-MM-DD format, try to convert it
    if (!/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      try {
        const dateObj = new Date(selectedDate);
        selectedDate = dateObj.toISOString().substring(0, 10);
      } catch (e) {
        console.error("Error converting date:", e);
      }
    }
  }

  const city = document.getElementById("city").value.trim();
  let days, hours;

  // If a specific date is selected, we only need data for one day (24 hours)
  if (selectedDate) {
    days = 1;
    hours = 24;
  } else {
    days = 1;
    hours = 24;
  }
  
  const tbody = document.querySelector("#hourlyTable tbody");
  // Use translations for loading message
  const loadingMessage = pickText({ en: "Loading...", bg: "Зареждане...", de: "Wird geladen...", it: "Caricamento...", es: "Cargando...", fr: "Chargement...", nl: "Laden..." });
  tbody.innerHTML = `<tr><td colspan='6'>${loadingMessage}</td></tr>`;

  if ((!city && (!currentCoords.latitude || !currentCoords.longitude))) {
    // Use translations for error message
    const errorMessage = pickText({ en: "Please enter a city or enable location.", bg: "Моля, въведете град или активирайте местоположението.", de: "Bitte geben Sie eine Stadt ein oder aktivieren Sie den Standort.", it: "Inserisci una città o attiva la posizione.", es: "Introduce una ciudad o activa la ubicación.", fr: "Saisissez une ville ou activez la localisation.", nl: "Voer een stad in of schakel locatie in." });
    tbody.innerHTML = `<tr><td colspan='6'>${errorMessage}</td></tr>`;
    return;
  }

  (async () => {
    try {
      let lat, lon;
      let geoData;
      let timezone;
      if (currentCoords.latitude && currentCoords.longitude) {
        lat = currentCoords.latitude;
        lon = currentCoords.longitude;
      } else {
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&format=json`);
        geoData = await geoRes.json();
        if (!geoData.results || geoData.results.length === 0) {
          // Use translations for error message
          const errorMessage = pickText({ en: "City not found.", bg: "Градът не е намерен.", de: "Stadt nicht gefunden.", it: "Città non trovata.", es: "Ciudad no encontrada.", fr: "Ville introuvable.", nl: "Stad niet gevonden." });
          tbody.innerHTML = `<tr><td colspan='6'>${errorMessage}</td></tr>`;
          return;
        }
        lat = geoData.results[0].latitude;
        lon = geoData.results[0].longitude;
        updateMap(lat, lon);
        const city = geoData.results[0].name;
      }
      let country = "";
       if (geoData && geoData.results && geoData.results[0] && geoData.results[0].country) {
         country = geoData.results[0].country;
       }
      let region = "";
      if (geoData && geoData.results && geoData.results[0] && geoData.results[0].admin1) {
        region = geoData.results[0].admin1;
      }

      let now = new Date();
      const today = now.toISOString().slice(0, 10);
      const numDays = Math.ceil(hours / 24);
      let allTimes = [];
      let allTemperatures = [];
      let allCloudcovers = [];
      let allPrecipitations = [];
      let allPrecipitationProbabilities = [];
      let allWindspeeds = [];
      let allGusts = [];

      let currentHour = now.getHours();
      let totalHours = 0;

      let i = 0;
      let allWeatherCodes = []; // Declare weatherCodes here
      let allSunshines = [], allLowClouds = [], allIsDays = [], allSnowModels = [], allProbMax = [];
      while (allTimes.length < hours) {
        let currentDate;
        
        // If a specific date is selected, use that date instead of the current date
        if (selectedDate) {
          currentDate = new Date(selectedDate);
        } else {
          currentDate = new Date(now);
          currentDate.setDate(now.getDate() + i);
        }
        const startDate = currentDate.toISOString().slice(0, 10);
        let endDate = new Date(currentDate);
        endDate.setDate(currentDate.getDate() + 1);
        const endDateString = endDate.toISOString().slice(0, 10);

        const interval = document.getElementById("interval").value;
        let parsedInterval;
        parsedInterval = parseInt(document.getElementById("interval").value);
        let hourlyURL;
        if (parsedInterval <= 30) {
          hourlyURL = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&minutely_15=temperature_2m,cloudcover,precipitation,precipitation_probability,windspeed_10m,wind_gusts_10m,weather_code,sunshine_duration,cloud_cover_low,is_day&temperature_unit=celsius&windspeed_unit=kmh&timezone=auto&start_date=${startDate}&end_date=${endDateString}&interval=${parsedInterval}`;
        } else {
          hourlyURL = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,cloudcover,precipitation,precipitation_probability,windspeed_10m,wind_gusts_10m,weather_code,sunshine_duration,cloud_cover_low,is_day&temperature_unit=celsius&windspeed_unit=kmh&timezone=auto&start_date=${startDate}&end_date=${endDateString}&interval=${parsedInterval}`;
        }
        
        const hourlyRes = null;
        const hourlyData = window.ForecastCore ? await ForecastCore.load(hourlyURL) : await (await fetch(hourlyURL)).json();
        const timezone = hourlyData.timezone;
        parsedInterval = parseInt(document.getElementById("interval").value);
        // The 30- and 15-minute tables come from the 15-minute data (4 points an hour)
        const dataPointsPerDay = 24 * (parsedInterval <= 30 ? 4 : 1);
        const totalDataPoints = days * dataPointsPerDay;
        let times, temperatures, cloudcovers, precipitations, precipitationProbabilities, windspeeds, gusts;
        let weatherCodes; // Declare weatherCodes here
        let sunshines, lowClouds, isDays, snowModels, probMax;
        if (parsedInterval <= 30) {
          times = hourlyData.minutely_15.time.slice(0, Math.min(totalDataPoints, hourlyData.minutely_15.time.length));
          temperatures = hourlyData.minutely_15.temperature_2m.slice(0, Math.min(totalDataPoints, hourlyData.minutely_15.temperature_2m.length));
          cloudcovers = hourlyData.minutely_15.cloudcover.slice(0,  Math.min(totalDataPoints, hourlyData.minutely_15.cloudcover.length));
          precipitations = hourlyData.minutely_15.precipitation.slice(0, Math.min(totalDataPoints, hourlyData.minutely_15.precipitation.length));
          precipitationProbabilities = hourlyData.minutely_15.precipitation_probability ? hourlyData.minutely_15.precipitation_probability.slice(0, Math.min(totalDataPoints, hourlyData.minutely_15.precipitation_probability.length)) : Array(times.length).fill(0);
          windspeeds = hourlyData.minutely_15.windspeed_10m.slice(0, Math.min(totalDataPoints, hourlyData.minutely_15.windspeed_10m.length));
          gusts = hourlyData.minutely_15.wind_gusts_10m ? hourlyData.minutely_15.wind_gusts_10m.slice(0, totalDataPoints) : Array(times.length).fill(null);
          weatherCodes = hourlyData.minutely_15.weather_code ? hourlyData.minutely_15.weather_code.slice(0, Math.min(totalDataPoints, hourlyData.minutely_15.weather_code.length)) : Array(times.length).fill(0);
          sunshines = hourlyData.minutely_15.sunshine_duration ? hourlyData.minutely_15.sunshine_duration.slice(0, totalDataPoints) : Array(times.length).fill(null);
          lowClouds = hourlyData.minutely_15.cloud_cover_low || [];
          isDays = hourlyData.minutely_15.is_day ? hourlyData.minutely_15.is_day.slice(0, totalDataPoints) : Array(times.length).fill(null);
          snowModels = []; probMax = [];
        } else {
          times = hourlyData.hourly.time.slice(0, Math.min(totalDataPoints, hourlyData.hourly.time.length));
          temperatures = hourlyData.hourly.temperature_2m.slice(0, Math.min(totalDataPoints, hourlyData.hourly.temperature_2m.length));
          cloudcovers = hourlyData.hourly.cloudcover.slice(0,  Math.min(totalDataPoints, hourlyData.hourly.cloudcover.length));
          precipitations = hourlyData.hourly.precipitation.slice(0, Math.min(totalDataPoints, hourlyData.hourly.precipitation.length));
          precipitationProbabilities = hourlyData.hourly.precipitation_probability ? hourlyData.hourly.precipitation_probability.slice(0, Math.min(totalDataPoints, hourlyData.hourly.precipitation_probability.length)) : Array(times.length).fill(0);
          windspeeds = hourlyData.hourly.windspeed_10m.slice(0, Math.min(totalDataPoints, hourlyData.hourly.windspeed_10m.length));
          gusts = hourlyData.hourly.wind_gusts_10m ? hourlyData.hourly.wind_gusts_10m.slice(0, totalDataPoints) : Array(times.length).fill(null);
          weatherCodes = hourlyData.hourly.weather_code ? hourlyData.hourly.weather_code.slice(0, Math.min(totalDataPoints, hourlyData.hourly.weather_code.length)) : Array(times.length).fill(0);
          sunshines = hourlyData.hourly.sunshine_duration ? hourlyData.hourly.sunshine_duration.slice(0, totalDataPoints) : Array(times.length).fill(null);
          lowClouds = hourlyData.hourly.cloud_cover_low || [];
          isDays = hourlyData.hourly.is_day ? hourlyData.hourly.is_day.slice(0, totalDataPoints) : Array(times.length).fill(null);
          snowModels = hourlyData.hourly.snow_models || [];
          probMax = hourlyData.hourly.precipitation_probability_max || [];
        }
        
        for (let j = 0; j < times.length; j++) {
          if (parsedInterval === 30 && j % 2 !== 0) {
            continue; // Skip every other data point for 30-minute interval
          }
          // a whole day of rows: 24 at 60 min, 48 at 30 min, 96 at 15 min
          if (allTimes.length < hours * (60 / parsedInterval)) {
            allTimes.push(times[j]);
            allTemperatures.push(temperatures[j]);
            allCloudcovers.push(cloudcovers[j]);
            allPrecipitations.push(precipitations[j]);
            allPrecipitationProbabilities.push(precipitationProbabilities[j]);
            allWindspeeds.push(windspeeds[j]);
            allGusts.push(gusts[j]);
            allWeatherCodes.push(weatherCodes[j]); // Corrected: push to allWeatherCodes
            allSunshines.push(sunshines[j]);
            allLowClouds.push(lowClouds[j]);
            allIsDays.push(isDays[j]);
            allSnowModels.push(snowModels[j] || 0);
            allProbMax.push(probMax[j]);
            totalHours++;
          }
        }
        if (!(times && times.length > 0)) {
          break; // No more data available
        }
        i++;
      }

      // minutes per row of the table (parsedInterval above lives only inside the loop over the days)
      const stepMinutes = parseInt(document.getElementById("interval").value, 10);
      const rows = allTimes.map((date, i) => {
        const datePart = date.substring(0, 10);
        
        // Debug the date comparison
        if (selectedDate) {
        }
        
        if (selectedDate && datePart !== selectedDate) {
          return null;
        }
        const timePart = date.substring(11, 16);
        const cloudcover = allCloudcovers[i];
        const precipitation = allPrecipitations[i];
        // Set precipitation probability to 0 if cloudcover is 0
        const temperature = allTemperatures[i];
        // The median of the models says 0 mm, but a model sees snow: light snow is possible (flurries the median hides)
        const snowPossible = !(allPrecipitations[i] > 0) && allSnowModels[i] > 0 && temperature <= 1;
        const precipitationProbability = snowPossible ? Math.max(allPrecipitationProbabilities[i] || 0, allProbMax[i] || 0)
          : cloudcover === 0 ? 0 : allPrecipitationProbabilities[i] || 0;
        const windspeed = allWindspeeds[i];
        const gust = allGusts[i];
        const weatherCode = allWeatherCodes[i]; // Use allWeatherCodes here
        // sunshine_duration is per data point: 15 minutes in the 15/30 minute tables, an hour otherwise
        const sky = allIsDays[i] === 0 || !WeatherIcons.skyFromSun ? null : WeatherIcons.skyFromSun(allSunshines[i], stepMinutes <= 30 ? 900 : 3600, allLowClouds[i]);
        const weatherIcon = getWeatherIcon(cloudcover, precipitation, temperature, sky, snowPossible, allIsDays[i] === 0, weatherCode);
        // Create precipitation probability bar for print view
        const precipProbBar = createPrecipProbabilityBar(precipitationProbability);
        
        return `
          <tr>
            <td>${timePart}</td>
            <td>${weatherIcon}${window.ForecastExtras ? ForecastExtras.hourWarnings({ weatherCode, windspeed, gust, precipitation, temperature }) : ''}</td>
            <td class="hour-temp">${temperature}</td>
            <td>${cloudcover}</td>
            <td>${precipitation}</td>
            <td>${precipitationProbability}%${precipProbBar}</td>
            <td><span class="wind-value">${windspeed}</span>${typeof gust === 'number' ? `<span class="wind-gust${gust >= 60 ? ' wind-gust-strong' : ''}" title="${window.ForecastExtras ? ForecastExtras.gustLabel() : ''}"> (${Math.round(gust)})</span>` : ''}</td>
          </tr>
        `;
      });
     const filteredRows = rows.filter(row => row !== null);
     tbody.innerHTML = filteredRows.join("");
     drawHourLine(tbody);

     // The chart for the same hours (js/hour-chart.js)
     if (window.HourChart) {
       const chartPoints = allTimes
         .map((time, i) => ({ date: time.substring(0, 10), time: time.substring(11, 16), temperature: allTemperatures[i], rainChance: allCloudcovers[i] === 0 ? 0 : (allPrecipitationProbabilities[i] || 0), rain: allPrecipitations[i], wind: allWindspeeds[i], gust: allGusts[i], clouds: allCloudcovers[i], sun: HourChart.sunMinutes(allSunshines[i], stepMinutes <= 30 ? 900 : 3600, allCloudcovers[i], allLowClouds[i]) }))
         .filter(point => !selectedDate || point.date === selectedDate);
       HourChart.day(chartPoints);
     }
     
     // Update table title with day name and date
     if (allTimes.length > 0) {
       const firstDate = allTimes[0].substring(0, 10);
       const dayName = getDayName(firstDate);
       const tableTitle = document.querySelector("#hourlyTableBlock h2");
       if (tableTitle) {
         tableTitle.textContent = `${_t("hourlyForecastFor")} ${dayName} ${firstDate}`;
       }
       
       // Check if headers are still translated after data load
       const hourlyHeaders = document.querySelectorAll("#hourlyTable thead tr th");
       if (hourlyHeaders.length > 1) {
       }
     }
     document.getElementById("location").textContent = `${city}, ${region}, ${country}`;
     // Get the current time in the specified timezone
      const locales = { en: "en-GB", bg: "bg-BG", de: "de-DE", it: "it-IT", es: "es-ES", fr: "fr-FR", nl: "nl-NL" };
      const currentTime = new Date().toLocaleString(locales[document.documentElement.lang] || "en-GB", {
        timeZone: timezone, dateStyle: "short", timeStyle: "short"
      });
      const clock = document.getElementById("local-time");
      // only when the place's clock differs from the visitor's (forecast-extras.js)
      const same = window.sameClock && window.sameClock(timezone);
      clock.textContent = same ? "" : `${_t("localTime")}: ${currentTime}`;
      clock.style.display = same ? "none" : "";
    } catch (err) {
      console.error("Error:", err);
      // Use translations for error message
      const errorMessage = pickText({ en: "Error loading data.", bg: "Грешка при зареждане на данните.", de: "Fehler beim Laden der Daten.", it: "Errore nel caricamento dei dati.", es: "Error al cargar los datos.", fr: "Erreur lors du chargement des données.", nl: "Fout bij het laden van de gegevens." });
      tbody.innerHTML = `<tr><td colspan='6'>${errorMessage}</td></tr>`;
    }
  })();
}

function isThunderstorm(weatherCode) {
  return weatherCode === 95 || weatherCode === 96 || weatherCode === 99;
}

// sky: 'sun' or 'cloudSun' when the sunshine of the period says so (WeatherIcons.skyFromSun), else null
// night: is_day is 0, so a clear or partly cloudy sky gets the Moon, not the Sun (premium line icons only,
// the old medallions have no Moon)
// weatherCode: the hour's weather symbol. Snow by the symbol too (71-77, 85, 86), not only at 0° or below:
// at +1° in Simeonovo (owner, 10 Dec 2026) the badge said "Сняг" and the icon showed rain.
const HOURLY_SNOW_CODES = [71, 73, 75, 77, 85, 86];
function getWeatherIcon(cloudcover, precipitation, temperature, sky, snowPossible, night, weatherCode) {
  let icons = [];
  
  // Snow icon if there's precipitation and temperature is at or below 0°C
  if (precipitation > 0 && (temperature <= 0 || HOURLY_SNOW_CODES.includes(weatherCode))) {
    icons.push(WeatherIcons.medal('snow', _t('iconSnow')));
  }
  else if (snowPossible) {
    icons.push(WeatherIcons.medal('snow', _t('iconSnowPossible')));
  }
  // Rain icon if there's precipitation and temperature is above 0°C
  else if (precipitation > 0 && temperature > 0) {
    icons.push(WeatherIcons.medal('rain', _t('iconRain')));
  }

  // The sky: the same rule as the text under the day cards (WeatherIcons.skyKey)
  const skyKey = WeatherIcons.skyKey(cloudcover, precipitation, sky);
  const moon = night && document.documentElement.classList.contains('premium');
  if (moon && skyKey === 'sun') icons.push(WeatherIcons.medal('night', _t('iconClearNight')));
  else if (moon && skyKey === 'cloudSun') icons.push(WeatherIcons.medal('cloudNight', _t('iconCloudNight')));
  else if (skyKey === 'sun') icons.push(WeatherIcons.medal('sun', _t('iconSun')));
  else if (skyKey === 'cloudSun') icons.push(WeatherIcons.medal('cloudSun', _t('iconSunCloud')));
  else if (skyKey === 'cloud') icons.push(WeatherIcons.medal('cloud', _t('iconCloud')));

  return icons.join(' ');
}

// The temperature of the hour cards as one line through them (owner, 9 Dec 2026, after a mock-up): each
// number sits higher or lower in its card by its temperature (--t, 0 = the warmest of the day), and a thin
// line joins the dots under the numbers. Screen only (hourly-mobile.css); the printed table is unchanged.
function drawHourLine(tbody) {
  const cells = [...tbody.querySelectorAll('td.hour-temp')];
  const old = tbody.querySelector('.hour-line');
  if (old) old.remove();
  const temps = cells.map(cell => parseFloat(cell.textContent));
  if (cells.length < 2 || temps.some(t => !isFinite(t))) return;
  const max = Math.max(...temps), min = Math.min(...temps), span = Math.max(max - min, 4);
  cells.forEach((cell, i) => cell.style.setProperty('--t', ((max - temps[i]) / span).toFixed(3)));
  if (!window.matchMedia || !matchMedia('screen').matches || getComputedStyle(tbody).display !== 'flex') return;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'hour-line');
  svg.setAttribute('aria-hidden', 'true');
  tbody.appendChild(svg);
  const place = () => {
    const box = tbody.getBoundingClientRect();
    const points = cells.map(cell => {
      const r = cell.getBoundingClientRect();
      const bottom = parseFloat(getComputedStyle(cell).paddingBottom) || 0;
      return [r.left + r.width / 2 - box.left + tbody.scrollLeft, r.bottom - bottom + 7 - box.top];
    });
    svg.setAttribute('width', tbody.scrollWidth);
    svg.setAttribute('height', tbody.scrollHeight);
    svg.innerHTML = `<polyline points="${points.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}"/>` +
      points.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5"/>`).join('');
  };
  place();
  if (window.ResizeObserver) {
    if (tbody._hourLine) tbody._hourLine.disconnect();
    tbody._hourLine = new ResizeObserver(place);
    tbody._hourLine.observe(tbody);
  }
}

// Function to create a visual representation of precipitation probability
function createPrecipProbabilityBar(probability) {
  // Scale probability from 0-100 to 0-10 for the graph
  const scaledValue = Math.round(probability / 10);
  
  // Create a visual bar representation for print view
  let barHtml = '<div class="precip-prob-bar-container">';
  
  // Add filled and empty blocks to represent the probability
  for (let i = 1; i <= 10; i++) {
    if (i <= scaledValue) {
      barHtml += '<div class="precip-prob-bar filled"></div>';
    } else {
      barHtml += '<div class="precip-prob-bar empty"></div>';
    }
  }
  
  barHtml += '</div>';
  return barHtml;
}

document.addEventListener('DOMContentLoaded', function() {
  const showHourlyBtn = document.getElementById("showHourly");
  const hourlyTableBlock = document.getElementById("hourlyTableBlock");
  if (showHourlyBtn) {
    // Remove existing event listener to prevent duplicates
    showHourlyBtn.removeEventListener("click", updateHourlyForecastOnClick);

    // Add the event listener
    showHourlyBtn.addEventListener("click", updateHourlyForecastOnClick);
  }

  function updateHourlyForecastOnClick() {
    const hourlyTableBlock = document.getElementById("hourlyTableBlock");
    if (hourlyTableBlock) {
      const wasHidden = hourlyTableBlock.style.display === "none";
      hourlyTableBlock.style.display = wasHidden ? "block" : "none";
      
      // If the table is being displayed, scroll to it
      if (wasHidden) {
        setTimeout(() => {
          hourlyTableBlock.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
      
      updateHourlyForecast();
    }
  }
  if (hourlyTableBlock) {
    hourlyTableBlock.style.display = "none";
  }
});