const API_KEY = '31a42eed41d399489e05e4d9014533fb';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast';
const AIR_URL = 'https://api.openweathermap.org/data/2.5/air_pollution';

const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const cityInput = document.getElementById('city-input');
const nowTemp = document.getElementById('now-temp');
const nowDesc = document.getElementById('now-desc');
const nowDate = document.getElementById('now-date');
const cityNameEl = document.getElementById('city-name');
const weatherIconEl = document.getElementById('weather-icon');
const forecastList = document.getElementById('forecast-list');
const hourlyList = document.getElementById('hourly-list');
const aqiMain = document.getElementById('aqi-main');
const aqiStatus = document.getElementById('aqi-status');
const aqiPollutants = document.getElementById('aqi-pollutants');
const sunriseEl = document.getElementById('sunrise');
const sunsetEl = document.getElementById('sunset');
const humidityEl = document.getElementById('humidity');
const pressureEl = document.getElementById('pressure');
const visibilityEl = document.getElementById('visibility');
const windEl = document.getElementById('wind');
const feelslikeEl = document.getElementById('feelslike');
const rainfallChartCanvas = document.getElementById('rainfallChart');
let rainfallChartInstance = null;

function showLoading(show) {
    loadingAlert.style.display = show ? 'block' : 'none';
}
function showError(message) {
    errorAlert.textContent = message;
    errorAlert.style.display = 'block';
    setTimeout(() => errorAlert.style.display = 'none', 3000);
}

function updateGreeting() {
    const hour = new Date().getHours();
    let greeting = 'Morning', icon = '☀️';
    if (hour >= 12 && hour < 18) { greeting = 'Afternoon'; icon = '🌤️'; }
    else if (hour >= 18 || hour < 5) { greeting = 'Evening'; icon = '🌙'; }
    greetingTime.textContent = greeting;
    document.getElementById('greeting-icon').textContent = icon;
}

function updateDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDate.textContent = now.toLocaleDateString(undefined, options);
}

function setNowCardBackground(main) {
    const nowCard = document.querySelector('.now-card');
    let img = 'sunny.jpg';
    let isLightBg = false;
    if (main.toLowerCase().includes('cloud')) img = 'cloudy.jpg';
    else if (main.toLowerCase().includes('rain')) img = 'rain.jpg';
    if (img === 'sunny.jpg') isLightBg = true;
    nowCard.style.backgroundImage = `url('images/${img}')`;
    nowCard.style.backgroundSize = 'cover';
    nowCard.style.backgroundPosition = 'center';
    nowCard.style.backgroundRepeat = 'no-repeat';
    if (isLightBg) {
        nowCard.style.color = '#222';
        nowCard.querySelectorAll('span, div').forEach(el => el.style.color = '#222');
    } else {
        nowCard.style.color = '#fff';
        nowCard.querySelectorAll('span, div').forEach(el => el.style.color = '#fff');
    }
}

function displayWeather(data) {
    nowTemp.innerHTML = `${Math.round(data.main.temp)}°C <span class='weather-icon'>${getWeatherEmoji(data.weather[0].main)}</span>`;
    nowDesc.textContent = data.weather[0].description;
    nowDate.textContent = new Date(data.dt * 1000).toLocaleString([], {weekday: 'long', year: 'numeric', month: 'short', day: 'numeric'});
    cityNameEl.textContent = data.name;
    humidityEl.textContent = `${data.main.humidity}%`;
    pressureEl.textContent = `${data.main.pressure}hPa`;
    visibilityEl.textContent = `${(data.visibility / 1000).toFixed(1)}km`;
    windEl.textContent = `${data.wind.speed} m/s`;
    feelslikeEl.textContent = `${Math.round(data.main.feels_like)}°C`;
    sunriseEl.textContent = new Date(data.sys.sunrise * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    sunsetEl.textContent = new Date(data.sys.sunset * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    setNowCardBackground(data.weather[0].main);

    // Update map iframe based on city coordinates
    const mapIframe = document.getElementById('weather-map');
    if (mapIframe && data.coord && typeof data.coord.lat === 'number' && typeof data.coord.lon === 'number') {
        // Calculate a small bounding box around the city center
        const lat = data.coord.lat;
        const lon = data.coord.lon;
        const delta = 0.03; // ~3km zoom
        const bbox = [
            (lon - delta).toFixed(4),
            (lat - delta).toFixed(4),
            (lon + delta).toFixed(4),
            (lat + delta).toFixed(4)
        ].join(',');
        mapIframe.src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
    }
}

function getWeatherEmoji(main) {
    switch(main.toLowerCase()) {
        case 'clear': return '☀️';
        case 'clouds': return '☁️';
        case 'rain': return '🌧️';
        case 'drizzle': return '🌦️';
        case 'thunderstorm': return '⛈️';
        case 'snow': return '❄️';
        case 'mist':
        case 'fog': return '🌫️';
        case 'haze': return '🌁';
        default: return '🌡️';
    }
}

function displayForecast(forecast) {
    // 5 distinct days (one per day, closest to 12:00)
    forecastList.innerHTML = '';
    const dayMap = {};
    forecast.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dayKey = date.toLocaleDateString();
        if (!dayMap[dayKey]) dayMap[dayKey] = [];
        dayMap[dayKey].push(item);
    });
    const days = Object.keys(dayMap).slice(0, 5);
    days.forEach(dayKey => {
        // Find the item closest to 12:00
        const items = dayMap[dayKey];
        let closest = items[0];
        let minDiff = Math.abs(new Date(items[0].dt * 1000).getHours() - 12);
        items.forEach(item => {
            const hour = new Date(item.dt * 1000).getHours();
            const diff = Math.abs(hour - 12);
            if (diff < minDiff) {
                closest = item;
                minDiff = diff;
            }
        });
        const date = new Date(closest.dt * 1000);
        forecastList.innerHTML += `<li>
            <img src="https://openweathermap.org/img/wn/${closest.weather[0].icon}.png" alt="icon">
            <span>${Math.round(closest.main.temp)}°C</span>
            <span>${date.toLocaleDateString([], {day: 'numeric', month: 'short', weekday: 'long'})}</span>
            <span>${closest.weather[0].description}</span>
        </li>`;
    });

    // Hourly forecast for today, show every hour from current hour onwards (interpolated)
    hourlyList.innerHTML = '';
    const todayKey = days[0];
    if (dayMap[todayKey]) {
        const now = new Date();
        const currentHour = now.getHours();
        const items = dayMap[todayKey];
        // Build an array of {hour, temp, icon, description} for each 3-hour forecast
        const points = items.map(item => {
            const date = new Date(item.dt * 1000);
            return {
                hour: date.getHours(),
                temp: item.main.temp,
                icon: item.weather[0].icon,
                description: item.weather[0].description
            };
        });
        // For each hour from currentHour to 23, interpolate
        for (let h = currentHour; h <= 23; h++) {
            // Find the two points to interpolate between
            let prev = null, next = null;
            for (let i = 0; i < points.length; i++) {
                if (points[i].hour === h) {
                    prev = next = points[i];
                    break;
                } else if (points[i].hour < h) {
                    prev = points[i];
                } else if (points[i].hour > h && !next) {
                    next = points[i];
                    break;
                }
            }
            if (!prev && next) prev = next;
            if (!next && prev) next = prev;
            // Linear interpolation for temp
            let temp, icon, description;
            if (prev && next && prev !== next) {
                const ratio = (h - prev.hour) / (next.hour - prev.hour);
                temp = prev.temp + (next.temp - prev.temp) * ratio;
                // Use icon/description from the closer point
                if (ratio < 0.5) {
                    icon = prev.icon;
                    description = prev.description;
                } else {
                    icon = next.icon;
                    description = next.description;
                }
            } else if (prev) {
                temp = prev.temp;
                icon = prev.icon;
                description = prev.description;
            } else {
                continue; // No data
            }
            // Format hour label
            let hourLabel;
            if (h === 0) hourLabel = '12 AM';
            else if (h < 12) hourLabel = h + ' AM';
            else if (h === 12) hourLabel = '12 PM';
            else hourLabel = (h - 12) + ' PM';
            hourlyList.innerHTML += `<li>
                <span>${hourLabel}</span>
                <img src="https://openweathermap.org/img/wn/${icon}.png" alt="icon">
                <span>${Math.round(temp)}°C</span>
                <span>${description}</span>
            </li>`;
        }
    }
}

function displayRainfallChart(forecast) {
    // Monthly rainfall: sum rain for each day in forecast (next 5 days)
    const days = {};
    forecast.list.forEach(item => {
        const date = new Date(item.dt * 1000).toLocaleDateString();
        const rain = item.rain ? item.rain['3h'] || 0 : 0;
        days[date] = (days[date] || 0) + rain;
    });
    const labels = Object.keys(days);
    const data = Object.values(days);
    if (rainfallChartInstance) {
        rainfallChartInstance.destroy(); // Destroy previous chart
    }
    rainfallChartInstance = new Chart(rainfallChartCanvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Rainfall (mm)',
                data,
                backgroundColor: '#2193b0',
            }]
        },
        options: {
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } }
        }
    });
}

function displayAQI(aqiData) {
    const aqi = aqiData.list[0].main.aqi;
    let status = '', color = '';
    switch(aqi) {
        case 1: status = 'Good'; color = '#4caf50'; break;
        case 2: status = 'Fair'; color = '#8bc34a'; break;
        case 3: status = 'Moderate'; color = '#ffeb3b'; break;
        case 4: status = 'Poor'; color = '#ff9800'; break;
        case 5: status = 'Very Poor'; color = '#f44336'; break;
        default: status = '--'; color = '#fff';
    }
    aqiMain.textContent = aqi;
    aqiStatus.textContent = status;
    aqiStatus.style.color = color;
    // Show pollutants
    const p = aqiData.list[0].components;
    aqiPollutants.innerHTML = `PM2.5: ${p.pm2_5} | PM10: ${p.pm10} | CO: ${p.co} | NO: ${p.no} | NO2: ${p.no2} | O3: ${p.o3} | SO2: ${p.so2} | NH3: ${p.nh3}`;
}

async function fetchWeather(city) {
    try {
        // Current weather
        const url = `${BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('City not found');
        const data = await response.json();
        displayWeather(data);

        // Forecast
        const forecastUrl = `${FORECAST_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
        const forecastRes = await fetch(forecastUrl);
        const forecastData = await forecastRes.json();
        displayForecast(forecastData);
        displayRainfallChart(forecastData);

        // Air Quality
        const { coord } = data;
        const airUrl = `${AIR_URL}?lat=${coord.lat}&lon=${coord.lon}&appid=${API_KEY}`;
        const airRes = await fetch(airUrl);
        const airData = await airRes.json();
        displayAQI(airData);
    } catch (error) {
        alert(error.message);
    }
}

searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) fetchWeather(city);
});

cityInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city) fetchWeather(city);
    }
});

locationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async pos => {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            // Reverse geocode to get city name
            const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}`);
            const data = await res.json();
            fetchWeather(data.name);
        });
    } else {
        alert('Geolocation not supported');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    fetchWeather('London');
});
