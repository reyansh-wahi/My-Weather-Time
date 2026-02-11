// Clean Open-Meteo implementation (no API key needed)

const dom = {
  useMyLocationBtn: document.getElementById("useMyLocationBtn"),
  cityInput: document.getElementById("cityInput"),
  searchCityBtn: document.getElementById("searchCityBtn"),
  locationDisplay: document.getElementById("locationDisplay"),
  statusMessage: document.getElementById("statusMessage"),
  timeDisplay: document.getElementById("timeDisplay"),
  tempDisplay: document.getElementById("tempDisplay"),
  conditionsDisplay: document.getElementById("conditionsDisplay"),
  forecastGrid: document.getElementById("forecastGrid"),
};

let timezoneOffsetSeconds = 0;
let currentLat = null;
let currentLon = null;
let timeIntervalId = null;

function setStatus(message, isError = false) {
  dom.statusMessage.textContent = message || "";
  dom.statusMessage.classList.toggle("error", Boolean(isError));
}

function formatTimeFromOffset(offsetSeconds) {
  const utcNow = new Date();
  const localTimeMs = utcNow.getTime() + offsetSeconds;
  const localDate = new Date(localTimeMs);
  return localDate.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function startClock() {
  if (timeIntervalId) clearInterval(timeIntervalId);
  if (!timezoneOffsetSeconds) {
    dom.timeDisplay.textContent = "--:--:--";
    return;
  }
  dom.timeDisplay.textContent = formatTimeFromOffset(timezoneOffsetSeconds);
  timeIntervalId = setInterval(
    () => (dom.timeDisplay.textContent = formatTimeFromOffset(timezoneOffsetSeconds)),
    1000
  );
}

function describeWeatherCode(code) {
  const table = [
    { codes: [0], text: "Clear sky" },
    { codes: [1, 2, 3], text: "Mainly clear / partly cloudy" },
    { codes: [45, 48], text: "Foggy" },
    { codes: [51, 53, 55], text: "Drizzle" },
    { codes: [56, 57], text: "Freezing drizzle" },
    { codes: [61, 63, 65], text: "Rain" },
    { codes: [66, 67], text: "Freezing rain" },
    { codes: [71, 73, 75, 77], text: "Snowfall" },
    { codes: [80, 81, 82], text: "Rain showers" },
    { codes: [85, 86], text: "Snow showers" },
    { codes: [95], text: "Thunderstorm" },
    { codes: [96, 99], text: "Thunderstorm with hail" },
  ];
  for (const row of table) if (row.codes.includes(code)) return row.text;
  return "Unknown conditions";
}

function renderCurrentWeather(current) {
  if (!current) return;
  dom.tempDisplay.textContent = `${Math.round(current.temperature)} °C`;
  dom.conditionsDisplay.textContent = describeWeatherCode(current.weathercode ?? 0);
}

function renderForecast(daily) {
  dom.forecastGrid.innerHTML = "";
  if (!daily || !Array.isArray(daily.time)) return;
  const days = Math.min(7, daily.time.length);
  for (let i = 0; i < days; i++) {
    const d = new Date(daily.time[i]);
    const dayName = d.toLocaleDateString(undefined, { weekday: "short" });
    const max = Math.round(daily.temperature_2m_max[i]);
    const min = Math.round(daily.temperature_2m_min[i]);
    const code = daily.weathercode[i];

    const card = document.createElement("div");
    card.className = "forecast-card";
    card.innerHTML = `
      <div class="forecast-day">${dayName}</div>
      <div class="forecast-temp">
        <span><strong>${max}°</strong> /</span><span>${min}°C</span>
      </div>
      <div class="forecast-desc">${describeWeatherCode(code)}</div>
    `;
    dom.forecastGrid.appendChild(card);
  }
}

async function fetchWeather(lat, lon) {
  setStatus("Loading weather data...");
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", lat);
    url.searchParams.set("longitude", lon);
    url.searchParams.set("current_weather", "true");
    url.searchParams.set("daily", "temperature_2m_max,temperature_2m_min,weathercode");
    url.searchParams.set("timezone", "auto");

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Weather request failed (${res.status})`);
    const data = await res.json();

    timezoneOffsetSeconds = data.utc_offset_seconds ?? 0;
    startClock();
    renderCurrentWeather(data.current_weather);
    renderForecast(data.daily);
    setStatus("Weather updated.");
  } catch (e) {
    console.error(e);
    setStatus(
      e instanceof Error ? e.message : "Could not fetch weather data. Check network.",
      true
    );
  }
}

async function fetchLocationName(lat, lon) {
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/reverse");
    url.searchParams.set("latitude", lat);
    url.searchParams.set("longitude", lon);
    url.searchParams.set("count", "1");
    url.searchParams.set("language", "en");
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    const loc = data.results?.[0];
    if (loc) dom.locationDisplay.textContent = `${loc.name}, ${loc.country}`;
  } catch (e) {
    console.error(e);
  }
}

async function lookupCityAndFetch(city) {
  if (!city) {
    setStatus("Please enter a city name.", true);
    return;
  }
  setStatus("Looking up city...");
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", city);
    url.searchParams.set("count", "1");
    url.searchParams.set("language", "en");
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);
    const data = await res.json();
    const loc = data.results?.[0];
    if (!loc) {
      setStatus("City not found. Try a different name.", true);
      return;
    }
    currentLat = loc.latitude;
    currentLon = loc.longitude;
    dom.locationDisplay.textContent = `${loc.name}, ${loc.country}`;
    await fetchWeather(currentLat, currentLon);
  } catch (e) {
    console.error(e);
    setStatus("Could not look up that city.", true);
  }
}

function handleUseMyLocation() {
  if (!navigator.geolocation) {
    setStatus("Geolocation is not supported by this browser.", true);
    return;
  }
  setStatus("Requesting your location...");
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      const { latitude, longitude } = coords;
      currentLat = latitude;
      currentLon = longitude;
      dom.locationDisplay.textContent = `Lat ${latitude.toFixed(
        3
      )}, Lon ${longitude.toFixed(3)} (resolving place name...)`;
      await fetchWeather(latitude, longitude);
      await fetchLocationName(latitude, longitude);
    },
    (err) => {
      console.error(err);
      setStatus("Could not get your location. Check permissions and try again.", true);
    }
  );
}

function init() {
  dom.useMyLocationBtn.addEventListener("click", handleUseMyLocation);
  dom.searchCityBtn.addEventListener("click", () =>
    lookupCityAndFetch(dom.cityInput.value.trim())
  );
  dom.cityInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") lookupCityAndFetch(dom.cityInput.value.trim());
  });
  setStatus(
    "Click 'Use My Location' or type a city name to see local time and weather."
  );
}

document.addEventListener("DOMContentLoaded", init);