const NASA_API_KEY = 'DEMO_KEY';
const planetOrder = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const localImages = {
  mercury: 'assets/images/mercury.png',
  venus: 'assets/images/venus.png',
  earth: 'assets/images/earth.png',
  mars: 'assets/images/mars.png',
  jupiter: 'assets/images/jupiter.png',
  saturn: 'assets/images/saturn.png',
  uranus: 'assets/images/uranus.png',
  neptune: 'assets/images/neptune.png'
};

let launchesLoaded = false;
let planetsLoaded = false;
let planetsData = [];
let selectedPlanet = null;

const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.app-section');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('sidebar-overlay');
const dateInput = document.getElementById('apod-date');
const currentDate = new Date();
const today = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;

dateInput.max = today;
dateInput.value = today;

navLinks.forEach(link => {
  link.addEventListener('click', () => {
    navLinks.forEach(item => item.classList.remove('active'));
    sections.forEach(section => section.classList.add('hidden'));
    link.classList.add('active');
    document.getElementById(link.dataset.section).classList.remove('hidden');
    closeSidebar();

    if (link.dataset.section === 'launches-section' && !launchesLoaded) {
      loadLaunches();
    }

    if (link.dataset.section === 'planets-section' && !planetsLoaded) {
      loadPlanets();
    }
  });
});

document.getElementById('menu-button').addEventListener('click', () => {
  sidebar.classList.add('open');
  overlay.classList.add('show');
});

overlay.addEventListener('click', closeSidebar);

document.getElementById('load-date').addEventListener('click', () => {
  if (!dateInput.value) {
    showMessage('Please choose a date first.');
    return;
  }
  loadApod(dateInput.value);
});

document.getElementById('load-today').addEventListener('click', () => {
  dateInput.value = today;
  loadApod();
});

function closeSidebar() {
  sidebar.classList.remove('open');
  overlay.classList.remove('show');
}

function showMessage(text) {
  const message = document.getElementById('message');
  message.textContent = text;
  message.classList.add('show');
  clearTimeout(showMessage.timer);
  showMessage.timer = setTimeout(() => message.classList.remove('show'), 3500);
}

function formatNumber(value, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 'N/A';
  }
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: digits });
}

function formatDate(value, longDate = false) {
  if (!value) {
    return 'Unknown';
  }
  const options = longDate
    ? { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
    : { year: 'numeric', month: 'short', day: 'numeric' };
  return new Date(value).toLocaleDateString('en-US', options);
}

function formatTime(value) {
  if (!value) {
    return 'Unknown';
  }
  return new Date(value).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC'
  }) + ' UTC';
}

function safeText(value, fallback = 'Unknown') {
  return value || fallback;
}

async function loadApod(date = '') {
  const loading = document.getElementById('apod-loading');
  const image = document.getElementById('apod-image');
  const video = document.getElementById('apod-video');
  const fullButton = document.getElementById('full-image');

  loading.classList.add('show');
  fullButton.disabled = true;

  try {
    const url = `https://api.nasa.gov/planetary/apod?api_key=${NASA_API_KEY}${date ? `&date=${date}` : ''}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('NASA data could not be loaded.');
    }

    const data = await response.json();
    const displayDate = formatDate(data.date);

    document.getElementById('apod-heading-date').textContent = displayDate;
    document.getElementById('apod-title').textContent = safeText(data.title, 'Astronomy Picture of the Day');
    document.getElementById('apod-detail-date').textContent = displayDate;
    document.getElementById('image-date').textContent = displayDate;
    document.getElementById('apod-explanation').textContent = safeText(data.explanation, 'No explanation is available.');
    document.getElementById('apod-copyright').textContent = data.copyright ? `© ${data.copyright}` : '© Public Domain';
    document.getElementById('media-type').textContent = safeText(data.media_type, 'Unknown');

    if (data.media_type === 'video') {
      image.style.display = 'none';
      video.style.display = 'block';
      video.src = data.url;
    } else {
      video.style.display = 'none';
      video.src = '';
      image.style.display = 'block';
      image.src = data.url || 'assets/images/placeholder.webp';
      image.alt = safeText(data.title, 'NASA space image');
    }

    const fullUrl = data.hdurl || data.url;
    fullButton.disabled = !fullUrl;
    fullButton.onclick = () => {
      if (fullUrl) {
        window.open(fullUrl, '_blank');
      }
    };
  } catch (error) {
    image.style.display = 'block';
    image.src = 'assets/images/placeholder.webp';
    video.style.display = 'none';
    document.getElementById('apod-title').textContent = 'Data Not Available';
    document.getElementById('apod-explanation').textContent = 'The NASA image could not be loaded. Please try again later or use another date.';
    showMessage(error.message);
  } finally {
    loading.classList.remove('show');
  }
}

async function loadLaunches() {
  launchesLoaded = true;

  try {
    const response = await fetch('https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=10');

    if (!response.ok) {
      throw new Error('Upcoming launches could not be loaded.');
    }

    const data = await response.json();
    const launches = data.results || [];

    if (launches.length === 0) {
      throw new Error('No upcoming launches were found.');
    }

    document.getElementById('launch-count').textContent = `${launches.length} Launches`;
    renderFeaturedLaunch(launches[0]);
    renderLaunchCards(launches.slice(1));
  } catch (error) {
    launchesLoaded = false;
    document.getElementById('launch-grid').innerHTML = `<div class="error-box">${error.message}</div>`;
    document.getElementById('featured-name').textContent = 'Launch data is not available';
    document.getElementById('featured-description').textContent = 'Please check your internet connection and try again.';
    showMessage(error.message);
  }
}

function renderFeaturedLaunch(launch) {
  const launchDate = new Date(launch.net);
  const days = Math.ceil((launchDate - new Date()) / 86400000);
  const detailsButton = document.getElementById('featured-details');

  document.getElementById('featured-name').textContent = safeText(launch.name);
  document.getElementById('featured-status').textContent = safeText(launch.status?.abbrev, 'TBD');
  document.getElementById('featured-provider').textContent = safeText(launch.launch_service_provider?.name);
  document.getElementById('featured-rocket').textContent = safeText(launch.rocket?.configuration?.full_name);
  document.getElementById('featured-date').textContent = formatDate(launch.net, true);
  document.getElementById('featured-time').textContent = formatTime(launch.net);
  document.getElementById('featured-location').textContent = safeText(launch.pad?.location?.name);
  document.getElementById('featured-country').textContent = safeText(launch.pad?.country?.name, safeText(launch.pad?.country_code));
  document.getElementById('featured-description').textContent = safeText(launch.mission?.description, 'No mission description is available.');
  document.getElementById('featured-countdown').textContent = days > 0 ? `${days} Days Until Launch` : 'Launch Day';
  document.getElementById('featured-image').src = launch.image?.image_url || 'assets/images/launch-placeholder.png';
  document.getElementById('featured-image').alt = safeText(launch.name, 'Space launch');

  detailsButton.onclick = () => window.open(launch.url, '_blank');
}

function renderLaunchCards(launches) {
  const grid = document.getElementById('launch-grid');
  grid.innerHTML = '';

  launches.forEach(launch => {
    const card = document.createElement('article');
    card.className = 'launch-card';
    card.innerHTML = `
      <div class="launch-card-image">
        <img src="${launch.image?.image_url || 'assets/images/launch-placeholder.png'}" alt="${safeText(launch.name)}">
        <span class="launch-status">${safeText(launch.status?.abbrev, 'TBD')}</span>
      </div>
      <div class="launch-card-body">
        <h5>${safeText(launch.name)}</h5>
        <p class="provider"><i class="fa-solid fa-building"></i> ${safeText(launch.launch_service_provider?.name)}</p>
        <ul class="launch-meta">
          <li><i class="fa-regular fa-calendar"></i><span>${formatDate(launch.net)}</span></li>
          <li><i class="fa-regular fa-clock"></i><span>${formatTime(launch.net)}</span></li>
          <li><i class="fa-solid fa-rocket"></i><span>${safeText(launch.rocket?.configuration?.full_name)}</span></li>
          <li><i class="fa-solid fa-location-dot"></i><span>${safeText(launch.pad?.location?.name)}</span></li>
        </ul>
        <button class="card-details">Details</button>
      </div>
    `;

    card.querySelector('.card-details').addEventListener('click', () => window.open(launch.url, '_blank'));
    grid.appendChild(card);
  });
}

async function loadPlanets() {
  planetsLoaded = true;

  try {
    const response = await fetch('https://solar-system-opendata-proxy.vercel.app/api/planets');

    if (!response.ok) {
      throw new Error('Planet data could not be loaded.');
    }

    const data = await response.json();
    const allPlanets = data.bodies || [];

    planetsData = planetOrder
      .map(name => allPlanets.find(planet => planet.englishName === name))
      .filter(Boolean)
      .map(planet => ({
        ...planet,
        image: localImages[planet.englishName.toLowerCase()]
      }));

    if (planetsData.length === 0) {
      throw new Error('No planet data was found.');
    }

    renderPlanetSelector();
    renderPlanetTable();
    selectPlanet(planetsData[0]);
  } catch (error) {
    planetsLoaded = false;
    document.getElementById('planet-selector').innerHTML = `<div class="error-box">${error.message}</div>`;
    showMessage(error.message);
  }
}

function renderPlanetSelector() {
  const selector = document.getElementById('planet-selector');
  selector.innerHTML = '';

  planetsData.forEach(planet => {
    const button = document.createElement('button');
    button.className = 'planet-button';
    button.dataset.planet = planet.englishName;
    button.innerHTML = `
      <img src="${planet.image}" alt="${planet.englishName}">
      <strong>${planet.englishName}</strong>
      <span>${formatNumber(planet.semimajorAxis / 149597870.7)} AU</span>
    `;
    button.addEventListener('click', () => selectPlanet(planet));
    selector.appendChild(button);
  });
}

function selectPlanet(planet) {
  selectedPlanet = planet;
  document.querySelectorAll('.planet-button').forEach(button => {
    button.classList.toggle('active', button.dataset.planet === planet.englishName);
  });

  document.getElementById('planet-image').src = planet.image;
  document.getElementById('planet-image').alt = planet.englishName;
  document.getElementById('planet-name').textContent = planet.englishName;
  document.getElementById('planet-description').textContent = planet.description || `${planet.englishName} is one of the eight planets in our Solar System.`;
  document.getElementById('planet-axis').textContent = `${formatNumber(planet.semimajorAxis / 1000000)}M km`;
  document.getElementById('planet-radius').textContent = `${formatNumber(planet.meanRadius)} km`;
  document.getElementById('planet-mass').innerHTML = planet.mass ? `${formatNumber(planet.mass.massValue)} × 10<sup>${planet.mass.massExponent}</sup> kg` : 'N/A';
  document.getElementById('planet-density').textContent = `${formatNumber(planet.density)} g/cm³`;
  document.getElementById('planet-orbit').textContent = `${formatNumber(planet.sideralOrbit)} days`;
  document.getElementById('planet-rotation').textContent = `${formatNumber(planet.sideralRotation)} hours`;
  document.getElementById('planet-moons').textContent = planet.moons ? planet.moons.length : 0;
  document.getElementById('planet-gravity').textContent = `${formatNumber(planet.gravity)} m/s²`;
  document.getElementById('planet-discoverer').textContent = safeText(planet.discoveredBy, 'Known since antiquity');
  document.getElementById('planet-discovery-date').textContent = safeText(planet.discoveryDate, 'Ancient times');
  document.getElementById('planet-type').textContent = safeText(planet.type, 'Planet');
  document.getElementById('planet-volume').innerHTML = planet.vol ? `${formatNumber(planet.vol.volValue)} × 10<sup>${planet.vol.volExponent}</sup> km³` : 'N/A';
  document.getElementById('planet-perihelion').textContent = `${formatNumber(planet.perihelion / 1000000)}M km`;
  document.getElementById('planet-aphelion').textContent = `${formatNumber(planet.aphelion / 1000000)}M km`;
  document.getElementById('planet-eccentricity').textContent = formatNumber(planet.eccentricity, 5);
  document.getElementById('planet-inclination').textContent = `${formatNumber(planet.inclination)}°`;
  document.getElementById('planet-tilt').textContent = `${formatNumber(planet.axialTilt)}°`;
  document.getElementById('planet-temperature').textContent = planet.avgTemp ? `${formatNumber(planet.avgTemp)} K` : 'N/A';
  document.getElementById('planet-escape').textContent = planet.escape ? `${formatNumber(planet.escape / 1000)} km/s` : 'N/A';

  const facts = [
    `Mass: ${planet.mass ? `${formatNumber(planet.mass.massValue)} × 10^${planet.mass.massExponent} kg` : 'N/A'}`,
    `Surface gravity: ${formatNumber(planet.gravity)} m/s²`,
    `Density: ${formatNumber(planet.density)} g/cm³`,
    `Axial tilt: ${formatNumber(planet.axialTilt)}°`
  ];

  document.getElementById('planet-facts').innerHTML = facts.map(fact => `<li><i class="fa-solid fa-check"></i>${fact}</li>`).join('');
}

document.getElementById('learn-more').addEventListener('click', () => {
  if (selectedPlanet) {
    window.open(`https://en.wikipedia.org/wiki/${selectedPlanet.englishName}`, '_blank');
  }
});

function renderPlanetTable() {
  const body = document.getElementById('planet-table');
  body.innerHTML = planetsData.map(planet => `
    <tr>
      <td><div class="planet-table-name"><img src="${planet.image}" alt="${planet.englishName}">${planet.englishName}</div></td>
      <td>${formatNumber(planet.semimajorAxis / 1000000)}</td>
      <td>${formatNumber(planet.meanRadius * 2)}</td>
      <td>${planet.mass ? `${formatNumber(planet.mass.massValue)} × 10^${planet.mass.massExponent}` : 'N/A'}</td>
      <td>${formatNumber(planet.sideralOrbit)} days</td>
      <td>${planet.moons ? planet.moons.length : 0}</td>
      <td><span class="type-badge">${safeText(planet.type, 'Planet')}</span></td>
    </tr>
  `).join('');
}

loadApod();
