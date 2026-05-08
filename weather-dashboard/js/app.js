const API_KEY = 'da2150e93fe2f162bdc9bc046751137f';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

const cityInput   = document.getElementById('city-input');
const searchBtn   = document.getElementById('search-btn');
const weatherCard = document.getElementById('weather-card');
const errorMsg    = document.getElementById('error-message');
const loading     = document.getElementById('loading');

searchBtn.addEventListener('click', handleSearch);
cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleSearch();
});

function handleSearch() {
  const city = cityInput.value.trim();
  if (!city) return;
  fetchWeather(city);
}

async function fetchWeather(city) {
  setUIState('loading');

  try {
    const url = `${BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=imperial`;
    const response = await fetch(url);

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || 'City not found.');
    }

    const data = await response.json();
    renderWeather(data);
    setUIState('success');
  } catch (err) {
    showError(err.message);
    setUIState('error');
  }
}

function renderWeather(data) {
  const { name, sys, main, weather, wind, visibility } = data;

  document.getElementById('city-name').textContent        = `${name}, ${sys.country}`;
  document.getElementById('weather-date').textContent     = formatDate(new Date());
  document.getElementById('temperature').textContent      = Math.round(main.temp);
  document.getElementById('weather-description').textContent = weather[0].description;
  document.getElementById('feels-like').textContent       = `${Math.round(main.feels_like)}°F`;
  document.getElementById('humidity').textContent         = `${main.humidity}%`;
  document.getElementById('wind-speed').textContent       = `${wind.speed} m/s`;
  document.getElementById('visibility').textContent       = `${(visibility / 1000).toFixed(1)} km`;

  const icon = document.getElementById('weather-icon');
  icon.src = `https://openweathermap.org/img/wn/${weather[0].icon}@2x.png`;
  icon.alt = weather[0].description;
}

function setUIState(state) {
  weatherCard.classList.add('hidden');
  errorMsg.classList.add('hidden');
  loading.classList.add('hidden');

  if (state === 'loading') loading.classList.remove('hidden');
  if (state === 'success') weatherCard.classList.remove('hidden');
  if (state === 'error')   errorMsg.classList.remove('hidden');
}

function showError(message) {
  errorMsg.textContent = `Error: ${message}`;
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
