import './styles/style.css';
import axios from 'axios';
import logoSrc from './assets/logo-saint-romain-le-puy.png';

/* ========================================
   SELECTEURS DOM
   ======================================== */
const pageLoader = document.getElementById('page-loader');
const logoPlaceholder = document.getElementById('logo-placeholder');
const currentEl = document.getElementById('current');
const hourlyContainer = document.querySelector('.hourly-container');
const dailyContainer = document.querySelector('.daily-container');
const extraContainer = document.querySelector('.extra-container');
const currentDateEl = document.getElementById('current-date');
const currentTimeEl = document.getElementById('current-time');
const moodOptionsEl = document.getElementById('mood-options');
const weatherScoreEl = document.getElementById('weather-score');
const scoreFillEl = document.getElementById('score-fill');
const sunInfoEl = document.getElementById('sun-info');
const miniChartEl = document.getElementById('mini-chart');
const comfortEl = document.getElementById('comfort');
const weatherParticles = document.getElementById('weather-particles');
const errorMessage = document.getElementById('error-message');
const retryButton = document.getElementById('retry-button');

/* ========================================
   CONFIG API
   ======================================== */
const latitude = 45.583;
const longitude = 4.083;
const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=temperature_2m,apparent_temperature,weathercode,windspeed_10m,winddirection_10m,relativehumidity_2m,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,uv_index_max,sunrise,sunset,weathercode&timezone=auto`;

/* ========================================
   UTILS
   ======================================== */
const round = v => Math.round(v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Descriptions météo en français
const weatherDescriptions = {
  0: 'Ciel dégagé',
  1: 'Principalement dégagé',
  2: 'Partiellement nuageux',
  3: 'Couvert',
  45: 'Brouillard',
  48: 'Brouillard givrant',
  51: 'Bruine légère',
  53: 'Bruine modérée',
  55: 'Bruine dense',
  61: 'Pluie légère',
  63: 'Pluie modérée',
  65: 'Pluie forte',
  71: 'Chute de neige légère',
  73: 'Chute de neige modérée',
  75: 'Chute de neige forte',
  77: 'Grains de neige',
  80: 'Averses légères',
  81: 'Averses modérées',
  82: 'Averses violentes',
  95: 'Orage',
  96: 'Orage avec grêle légère',
  99: 'Orage avec grêle forte'
};

function getWeatherIcon(code, hour = 12) {
  if (code === 0) return hour >= 21 || hour <= 6 ? '🌙' : '☀️';
  if (code === 1 || code === 2) return '🌤️';
  if (code === 3) return '☁️';
  if ([45, 48].includes(code)) return '🌫️';
  if ([51, 53, 55, 61, 63, 65].includes(code)) return '🌧️';
  if ([71, 73, 75, 77].includes(code)) return '❄️';
  if ([80, 81, 82].includes(code)) return '🌦️';
  if ([95, 96, 99].includes(code)) return '⛈️';
  return '🌤️';
}

function getWeatherDescription(code) {
  return weatherDescriptions[code] || 'Conditions inconnues';
}

function formatDayLabel(date) {
  const d = new Date(date);
  const options = { weekday: 'short', day: '2-digit', month: '2-digit' };
  return d.toLocaleDateString('fr-FR', options);
}

/* ========================================
   INJECT LOGO
   ======================================== */
function injectLogo() {
  const img = document.createElement('img');
  img.src = logoSrc;
  img.alt = 'Logo Saint-Romain-le-Puy';
  img.className = 'city-logo';
  logoPlaceholder.appendChild(img);
}

/* ========================================
   DATE / HEURE EN TEMPS RÉEL
   ======================================== */
function updateDateTime() {
  const now = new Date();
  currentDateEl.textContent = now.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  currentTimeEl.textContent = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

setInterval(updateDateTime, 1000); // Update every second
updateDateTime();

/* ========================================
   MOOD SELECTOR
   ======================================== */
const moods = [
  { id: 'love', icon: '😍', label: 'Génial' },
  { id: 'happy', icon: '🙂', label: 'Bien' },
  { id: 'meh', icon: '😐', label: 'Moyen' },
  { id: 'sad', icon: '😕', label: 'Pas top' }
];

function renderMoodOptions() {
  moodOptionsEl.innerHTML = '';
  const saved = localStorage.getItem('myMood') || null;
  
  moods.forEach(m => {
    const btn = document.createElement('button');
    btn.className = 'mood-btn';
    btn.innerText = m.icon;
    btn.title = m.label;
    btn.setAttribute('aria-label', m.label);
    
    if (saved === m.id) btn.classList.add('active');
    
    btn.addEventListener('click', () => {
      localStorage.setItem('myMood', m.id);
      renderMoodOptions();
      // Animation feedback
      btn.style.transform = 'scale(1.3)';
      setTimeout(() => btn.style.transform = '', 200);
    });
    
    moodOptionsEl.appendChild(btn);
  });
}

/* ========================================
   THÈME MÉTÉO + PARTICULES
   ======================================== */
function applyTheme(code) {
  const body = document.body;
  body.classList.remove('theme-sun', 'theme-rain', 'theme-snow', 'theme-cloud', 'theme-fog');
  
  // Clear existing particles
  weatherParticles.innerHTML = '';
  
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    body.classList.add('theme-rain');
    createParticles('rain', 100);
  } else if ([71, 73, 75, 77].includes(code)) {
    body.classList.add('theme-snow');
    createParticles('snow', 50);
  } else if (code === 3) {
    body.classList.add('theme-cloud');
  } else if ([45, 48].includes(code)) {
    body.classList.add('theme-fog');
  } else {
    body.classList.add('theme-sun');
  }
}

function createParticles(type, count) {
  for (let i = 0; i < count; i++) {
    const particle = document.createElement('div');
    particle.className = `particle ${type}`;
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.animationDuration = `${Math.random() * 2 + 1}s`;
    particle.style.animationDelay = `${Math.random() * 2}s`;
    particle.style.opacity = Math.random() * 0.5 + 0.3;
    weatherParticles.appendChild(particle);
  }
}

/* ========================================
   GRAPHIQUE SVG AMÉLIORÉ
   ======================================== */
function drawMiniChart(hours, temps) {
  miniChartEl.innerHTML = '';
  
  const svgNS = 'http://www.w3.org/2000/svg';
  const width = 300;
  const height = 100;
  const padding = 20;
  
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', height);
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  
  const tMin = Math.min(...temps);
  const tMax = Math.max(...temps);
  const range = tMax - tMin || 1;
  
  // Gradient fill
  const defs = document.createElementNS(svgNS, 'defs');
  const gradient = document.createElementNS(svgNS, 'linearGradient');
  gradient.setAttribute('id', 'tempGradient');
  gradient.setAttribute('x1', '0%');
  gradient.setAttribute('y1', '0%');
  gradient.setAttribute('x2', '0%');
  gradient.setAttribute('y2', '100%');
  
  const stop1 = document.createElementNS(svgNS, 'stop');
  stop1.setAttribute('offset', '0%');
  stop1.setAttribute('stop-color', '#0776b8');
  stop1.setAttribute('stop-opacity', '0.4');
  
  const stop2 = document.createElementNS(svgNS, 'stop');
  stop2.setAttribute('offset', '100%');
  stop2.setAttribute('stop-color', '#0776b8');
  stop2.setAttribute('stop-opacity', '0.05');
  
  gradient.appendChild(stop1);
  gradient.appendChild(stop2);
  defs.appendChild(gradient);
  svg.appendChild(defs);
  
  // Line path
  let linePath = '';
  let areaPath = '';
  
  temps.forEach((t, i) => {
    const x = padding + (i * ((width - padding * 2) / (temps.length - 1)));
    const y = padding + ((1 - (t - tMin) / range) * (height - padding * 2 - 10));
    
    if (i === 0) {
      linePath = `M ${x} ${y}`;
      areaPath = `M ${x} ${height - 5} L ${x} ${y}`;
    } else {
      linePath += ` L ${x} ${y}`;
      areaPath += ` L ${x} ${y}`;
    }
  });
  
  // Close area path
  const lastX = padding + ((temps.length - 1) * ((width - padding * 2) / (temps.length - 1)));
  areaPath += ` L ${lastX} ${height - 5} Z`;
  
  // Area
  const area = document.createElementNS(svgNS, 'path');
  area.setAttribute('d', areaPath);
  area.setAttribute('fill', 'url(#tempGradient)');
  svg.appendChild(area);
  
  // Line
  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('d', linePath);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', '#0776b8');
  path.setAttribute('stroke-width', '3');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  
  // Points with tooltips
  temps.forEach((t, i) => {
    const x = padding + (i * ((width - padding * 2) / (temps.length - 1)));
    const y = padding + ((1 - (t - tMin) / range) * (height - padding * 2 - 10));
    
    const circle = document.createElementNS(svgNS, 'circle');
    circle.setAttribute('cx', x);
    circle.setAttribute('cy', y);
    circle.setAttribute('r', 4);
    circle.setAttribute('fill', '#fff');
    circle.setAttribute('stroke', '#0776b8');
    circle.setAttribute('stroke-width', '2');
    circle.style.cursor = 'pointer';
    
    // Tooltip on hover
    circle.addEventListener('mouseenter', (e) => {
      const hourLabel = new Date(hours[i]).getHours().toString().padStart(2, '0') + 'h';
      circle.setAttribute('r', 6);
      
      // Create tooltip
      const tooltip = document.createElementNS(svgNS, 'text');
      tooltip.setAttribute('x', x);
      tooltip.setAttribute('y', y - 12);
      tooltip.setAttribute('text-anchor', 'middle');
      tooltip.setAttribute('fill', '#0776b8');
      tooltip.setAttribute('font-weight', 'bold');
      tooltip.setAttribute('font-size', '12');
      tooltip.setAttribute('id', `tooltip-${i}`);
      tooltip.textContent = `${t}°C`;
      svg.appendChild(tooltip);
    });
    
    circle.addEventListener('mouseleave', () => {
      circle.setAttribute('r', 4);
      const tooltip = svg.querySelector(`#tooltip-${i}`);
      if (tooltip) tooltip.remove();
    });
    
    svg.appendChild(circle);
  });
  
  miniChartEl.appendChild(svg);
  
  // Add title
  const title = document.createElement('div');
  title.style.textAlign = 'center';
  title.style.marginTop = '8px';
  title.style.fontSize = '0.85rem';
  title.style.color = 'var(--muted)';
  title.style.fontWeight = '600';
  title.textContent = 'Évolution température (12h)';
  miniChartEl.appendChild(title);
}

/* ========================================
   COMFORT INDEX
   ======================================== */
function computeComfort(humidity, wind, cloudCode) {
  let score = 100;
  score -= clamp(humidity * 0.3, 0, 35);
  score -= clamp(wind * 0.7, 0, 35);
  
  if ([3].includes(cloudCode)) score -= 10;
  if ([61, 63, 65, 80, 81, 82].includes(cloudCode)) score -= 25;
  if ([71, 73, 75].includes(cloudCode)) score -= 20;
  
  return clamp(Math.round(score), 0, 100);
}

function updateComfortScore(score) {
  scoreFillEl.style.width = `${score}%`;
  
  // Color based on score
  if (score >= 80) {
    scoreFillEl.style.background = 'linear-gradient(90deg, #6bcf7f, #57d177)';
  } else if (score >= 50) {
    scoreFillEl.style.background = 'linear-gradient(90deg, #ffd93d, #f9ca24)';
  } else {
    scoreFillEl.style.background = 'linear-gradient(90deg, #ff6b6b, #ee5a6f)';
  }
}

/* ========================================
   HIDE PAGE LOADER
   ======================================== */
function hideLoader() {
  setTimeout(() => {
    pageLoader.classList.add('hidden');
  }, 800);
}

/* ========================================
   ERROR HANDLING
   ======================================== */
function showError() {
  errorMessage.classList.remove('hidden');
  hideLoader();
}

function hideError() {
  errorMessage.classList.add('hidden');
}

retryButton.addEventListener('click', () => {
  hideError();
  pageLoader.classList.remove('hidden');
  fetchWeather();
});

/* ========================================
   FETCH + RENDER MÉTÉO
   ======================================== */
async function fetchWeather() {
  try {
    const res = await axios.get(apiUrl);
    const data = res.data;
    
    // --- CURRENT WEATHER ---
    const nowIndex = 0;
    const nowISO = data.hourly.time[nowIndex];
    const currentTemp = round(data.hourly.temperature_2m[nowIndex]);
    const apparent = round(data.hourly.apparent_temperature?.[nowIndex] || currentTemp);
    const code = data.hourly.weathercode[nowIndex];
    const icon = getWeatherIcon(code, new Date(nowISO).getHours());
    const description = getWeatherDescription(code);
    const humidity = round(data.hourly.relativehumidity_2m?.[nowIndex] || 0);
    const windSpeed = round(data.hourly.windspeed_10m?.[nowIndex] || 0);
    const windDir = round(data.hourly.winddirection_10m?.[nowIndex] || 0);
    const precipProb = round(data.hourly.precipitation_probability?.[nowIndex] || 0);
    const uvMax = data.daily.uv_index_max?.[0] || 0;
    const sunrise = data.daily.sunrise ? new Date(data.daily.sunrise[0]).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}) : '—';
    const sunset = data.daily.sunset ? new Date(data.daily.sunset[0]).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}) : '—';
    
    // Apply theme
    applyTheme(code);
    
    // Render current weather
    currentEl.innerHTML = `
      <div class="current-card">
        <div class="current-left">
          <h3>Météo Actuelle</h3>
          <div class="current-temp">${currentTemp}°C</div>
          <div class="current-meta">
            <span style="font-size:1.8rem">${icon}</span>
            <strong style="color: var(--accent)">${description}</strong>
          </div>
          <div class="current-meta">Ressenti ${apparent}°C · ${precipProb}% précip.</div>
        </div>
        <div class="current-right">
          <div class="current-meta"><strong>💧 Humidité:</strong> ${humidity}%</div>
          <div class="current-meta"><strong>💨 Vent:</strong> ${windSpeed} km/h (${windDir}°)</div>
          <div class="current-meta"><strong>☀️ UV max:</strong> ${uvMax}</div>
        </div>
      </div>
    `;
    
    // Sun info
    sunInfoEl.innerHTML = `
      <strong style="color: var(--accent)">☀️ Lever:</strong> ${sunrise}
      <br>
      <strong style="color: var(--accent)">🌙 Coucher:</strong> ${sunset}
    `;
    
    // Mini chart: next 12 hours
    const times = data.hourly.time;
    const tempsArr = data.hourly.temperature_2m;
    const now = new Date();
    let startIndex = 0;
    
    for (let i = 0; i < times.length; i++) {
      if (new Date(times[i]) >= now) {
        startIndex = i;
        break;
      }
    }
    
    const chartTemps = [];
    const chartTimes = [];
    
    for (let k = 0; k < 12 && (startIndex + k) < tempsArr.length; k++) {
      chartTemps.push(round(tempsArr[startIndex + k]));
      chartTimes.push(times[startIndex + k]);
    }
    
    drawMiniChart(chartTimes, chartTemps);
    
    // Comfort score
    const comfort = computeComfort(humidity, windSpeed, code);
    weatherScoreEl.textContent = `Indice météo: ${comfort}/100`;
    updateComfortScore(comfort);
    
    // Comfort description
    let comfortText = '';
    if (comfort >= 80) comfortText = '✨ Conditions excellentes !';
    else if (comfort >= 60) comfortText = '👍 Conditions agréables';
    else if (comfort >= 40) comfortText = '😐 Conditions moyennes';
    else comfortText = '😕 Conditions difficiles';
    
    comfortEl.innerHTML = `
      <div style="text-align:center; font-size:1.1rem;">
        <div style="margin-bottom:6px; font-weight:700; color:var(--accent)">Confort</div>
        <div style="font-size:1.6rem; margin:8px 0;">${comfortText.split(' ')[0]}</div>
        <div style="color:var(--muted); font-size:0.9rem;">${comfortText.split(' ').slice(1).join(' ')}</div>
      </div>
    `;
    
    // --- HOURLY: 7 entries every 2h ---
    hourlyContainer.innerHTML = '';
    let taken = 0;
    let i = startIndex;
    
    while (taken < 7 && i < times.length) {
      const dateI = new Date(times[i]);
      const hourLabel = dateI.getHours().toString().padStart(2, '0') + 'h';
      const t = round(tempsArr[i]);
      const iconH = getWeatherIcon(data.hourly.weathercode[i], dateI.getHours());
      const pProb = data.hourly.precipitation_probability?.[i] !== undefined 
        ? round(data.hourly.precipitation_probability[i]) + '%' 
        : '—';
      
      const card = document.createElement('div');
      card.className = 'hourly-card';
      card.style.animationDelay = `${taken * 0.1}s`;
      card.innerHTML = `
        <div class="hourly-time">${hourLabel}</div>
        <div class="weather-icon">${iconH}</div>
        <div class="hourly-temp">${t}°C</div>
        <div class="hourly-meta">💧 ${pProb}</div>
      `;
      hourlyContainer.appendChild(card);
      
      taken++;
      i += 2;
    }
    
    // --- DAILY: 7 days ---
    dailyContainer.innerHTML = '';
    const minTemps = data.daily.temperature_2m_min || [];
    const maxTemps = data.daily.temperature_2m_max || [];
    const dailyCodes = data.daily.weathercode || [];
    
    for (let d = 0; d < 7; d++) {
      const dayDate = new Date(Date.now() + d * 24 * 60 * 60 * 1000);
      const dayLabel = formatDayLabel(dayDate);
      const minT = minTemps[d] !== undefined ? round(minTemps[d]) + '°C' : '—';
      const maxT = maxTemps[d] !== undefined ? round(maxTemps[d]) + '°C' : '—';
      const iconD = getWeatherIcon(dailyCodes[d] !== undefined ? dailyCodes[d] : 1);
      const descD = getWeatherDescription(dailyCodes[d] || 1);
      
      const card = document.createElement('div');
      card.className = 'daily-card';
      card.style.animationDelay = `${d * 0.1}s`;
      card.innerHTML = `
        <div>
          <div class="daily-day">${dayLabel}</div>
          <div class="daily-temps">Min ${minT} · Max ${maxT}</div>
          <div style="color:var(--muted); font-size:0.85rem; margin-top:4px;">${descD}</div>
        </div>
        <div style="font-size:2rem">${iconD}</div>
      `;
      dailyContainer.appendChild(card);
    }
    
    // --- EXTRA INFO ---
    extraContainer.innerHTML = '';
    const windNow = windSpeed + ' km/h';
    const maxPrecip = data.hourly.precipitation_probability 
      ? Math.max(...data.hourly.precipitation_probability.map(v => v || 0)) 
      : 0;
    
    const extraCard = document.createElement('div');
    extraCard.className = 'extra-card';
    extraCard.innerHTML = `
      <div><strong>💨 Vent actuel :</strong> ${windNow} (direction ${windDir}°)</div>
      <div><strong>💧 Prob. précip. max (24h) :</strong> ${maxPrecip}%</div>
      <div><strong>☀️ UV max (jour) :</strong> ${uvMax}</div>
      <div><strong>💦 Humidité :</strong> ${humidity}%</div>
    `;
    extraContainer.appendChild(extraCard);
    
    // Hide loader and error
    hideLoader();
    hideError();
    
  } catch (err) {
    console.error('Erreur météo:', err);
    showError();
  }
}

/* ========================================
   INITIALIZATION
   ======================================== */
injectLogo();
renderMoodOptions();
fetchWeather();

// Refresh every 30 minutes
setInterval(fetchWeather, 30 * 60 * 1000);