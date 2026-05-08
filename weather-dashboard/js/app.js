const BASE_URL     = 'https://api.openweathermap.org/data/2.5/weather';
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast';
const RECENT_KEY   = 'weather_recent';
const MAX_RECENT   = 5;

const cityInput   = document.getElementById('city-input');
const searchBtn   = document.getElementById('search-btn');
const weatherCard = document.getElementById('weather-card');
const errorMsg    = document.getElementById('error-message');
const loading     = document.getElementById('loading');
const unitToggle  = document.getElementById('unit-toggle');
const recentList  = document.getElementById('recent-searches');
const forecastEl  = document.getElementById('forecast');

let isCelsius   = false;
let lastData     = null;
let lastForecast = null;

searchBtn.addEventListener('click', handleSearch);
cityInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleSearch(); });
unitToggle.addEventListener('click', toggleUnit);

renderRecentSearches();

function handleSearch() {
  const city = cityInput.value.trim();
  if (!city) return;
  fetchWeather(city);
}

async function fetchWeather(city) {
  setUIState('loading');
  try {
    const [weatherRes, forecastRes] = await Promise.all([
      fetch(`${BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`),
      fetch(`${FORECAST_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`),
    ]);

    if (!weatherRes.ok) {
      const err = await weatherRes.json();
      throw new Error(err.message || 'City not found.');
    }

    lastData     = await weatherRes.json();
    lastForecast = await forecastRes.json();

    renderWeather(lastData);
    renderForecast(lastForecast);
    saveRecentSearch(lastData.name);
    renderRecentSearches();
    setUIState('success');
  } catch (err) {
    showError(err.message);
    setUIState('error');
  }
}

function renderWeather(data) {
  const { name, sys, main, weather, wind, visibility } = data;

  document.getElementById('city-name').textContent           = `${name}, ${sys.country}`;
  document.getElementById('weather-date').textContent        = formatDate(new Date());
  document.getElementById('temperature').textContent         = displayTemp(main.temp);
  document.getElementById('weather-description').textContent = weather[0].description;
  document.getElementById('feels-like').textContent          = `${displayTemp(main.feels_like)}°${isCelsius ? 'C' : 'F'}`;
  document.getElementById('humidity').textContent            = `${main.humidity}%`;
  document.getElementById('wind-speed').textContent          = displayWind(wind.speed);
  document.getElementById('visibility').textContent          = `${(visibility / 1000).toFixed(1)} km`;

  const icon = document.getElementById('weather-icon');
  icon.src = `https://openweathermap.org/img/wn/${weather[0].icon}@2x.png`;
  icon.alt = weather[0].description;
}

function renderForecast(data) {
  const days = processForecast(data);
  forecastEl.innerHTML = '';
  days.forEach(day => {
    const date    = new Date(day.date + 'T12:00:00');
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });

    const card = document.createElement('div');
    card.className = 'forecast-day';
    card.innerHTML = `
      <span class="forecast-day-name">${dayName}</span>
      <img src="https://openweathermap.org/img/wn/${day.icon}.png" alt="${day.description}" />
      <span class="forecast-desc">${day.description}</span>
      <div class="forecast-temps">
        <span class="forecast-high">${displayTemp(day.max)}°</span>
        <span class="forecast-low">${displayTemp(day.min)}°</span>
      </div>
    `;
    forecastEl.appendChild(card);
  });
}

function processForecast(data) {
  const today = new Date().toISOString().split('T')[0];
  const days = {};
  data.list.forEach(entry => {
    const date = entry.dt_txt.split(' ')[0];
    if (date === today) return;
    if (!days[date]) days[date] = { entries: [], min: Infinity, max: -Infinity };
    days[date].entries.push(entry);
    days[date].min = Math.min(days[date].min, entry.main.temp_min);
    days[date].max = Math.max(days[date].max, entry.main.temp_max);
  });

  return Object.keys(days).sort().slice(0, 5).map(date => {
    const d      = days[date];
    const midday = d.entries.find(e => e.dt_txt.includes('12:00:00')) || d.entries[0];
    return { date, icon: midday.weather[0].icon, description: midday.weather[0].description, min: d.min, max: d.max };
  });
}

function toggleUnit() {
  isCelsius = !isCelsius;
  unitToggle.textContent = isCelsius ? '°F' : '°C';
  document.getElementById('unit-label').textContent = isCelsius ? '°C' : '°F';
  if (lastData) {
    renderWeather(lastData);
    if (lastForecast) renderForecast(lastForecast);
  }
}

function displayTemp(celsius) {
  return Math.round(isCelsius ? celsius : (celsius * 9 / 5) + 32);
}

function displayWind(metersPerSecond) {
  return isCelsius
    ? `${metersPerSecond.toFixed(1)} m/s`
    : `${(metersPerSecond * 2.237).toFixed(1)} mph`;
}

function setUIState(state) {
  weatherCard.classList.add('hidden');
  errorMsg.classList.add('hidden');
  loading.classList.add('hidden');
  forecastEl.classList.add('hidden');

  if (state === 'loading') loading.classList.remove('hidden');
  if (state === 'success') {
    weatherCard.classList.remove('hidden');
    forecastEl.classList.remove('hidden');
  }
  if (state === 'error') errorMsg.classList.remove('hidden');
}

function showError(message) {
  errorMsg.textContent = `Error: ${message}`;
}

function saveRecentSearch(city) {
  const recent = getRecentSearches().filter(c => c.toLowerCase() !== city.toLowerCase());
  recent.unshift(city);
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
}

function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch {
    return [];
  }
}

function renderRecentSearches() {
  const recent = getRecentSearches();
  recentList.innerHTML = '';
  if (recent.length === 0) {
    recentList.classList.add('hidden');
    return;
  }
  recentList.classList.remove('hidden');
  recent.forEach(city => {
    const btn = document.createElement('button');
    btn.className   = 'recent-chip';
    btn.textContent = city;
    btn.addEventListener('click', () => {
      cityInput.value = city;
      fetchWeather(city);
    });
    recentList.appendChild(btn);
  });
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year:    'numeric',
    month:   'long',
    day:     'numeric',
  });
}
